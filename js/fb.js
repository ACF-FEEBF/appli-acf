/* Connexion et base réelles (Firebase Authentication + Cloud Firestore). Aucune donnée secrète dans ce fichier. */
ACF.fb = (function () {
  const S = ACF.SETTINGS; let app, auth, db, ok = false, scope = { role: null, structures: [] }, cache = null, pret = null;
  function init() {
    if (ok) return true;
    try { if (!window.firebase) return false; app = firebase.initializeApp(S.firebase.config); auth = firebase.auth(); auth.languageCode = "fr"; db = firebase.firestore(); ok = true; return true; }
    catch (e) { return false; }
  }
  function ready() {                                                     // attend que Firebase ait retrouvé l'utilisateur déjà connecté
    if (!init()) return Promise.resolve(null);
    if (!pret) pret = new Promise(res => { const un = auth.onAuthStateChanged(u => { un(); res(u); }); });
    return pret.then(() => auth.currentUser);
  }
  const col = c => db.collection(c), dat = d => Object.assign({}, d.data(), { id: d.id });
  const propre = o => JSON.parse(JSON.stringify(o));
  const SANS_SID = ["users", "structures", "fiches_eglise"];
  const nomCol = (c, o) => c === "suivi_rep" && o && o.kind === "acf" ? "suivi_acf" : c;     // les notes de l'ACF restent dans un espace réservé à l'équipe
  async function lire(c, sid) {
    if (!ok || !auth.currentUser) return [];
    if (scope.role === "responsable") {
      if (c === "users" || c === "suivi_acf") return [];
      if (SANS_SID.includes(c)) { const a = await Promise.all(scope.structures.map(s => col(c).doc(s).get())); return a.filter(d => d.exists).map(dat); }
      const ids = sid ? scope.structures.filter(s => s === sid) : scope.structures;
      return (await Promise.all(ids.map(s => col(c).where("structure", "==", s).get()))).flatMap(q => q.docs.map(dat));
    }
    if (sid && !SANS_SID.includes(c)) return (await col(c).where("structure", "==", sid).get()).docs.map(dat);
    return (await col(c).get()).docs.map(dat);
  }
  const backend = {
    async list(c) { return c === "suivi_rep" ? (await lire("suivi_rep")).concat(await lire("suivi_acf")) : lire(c); },
    async get(c, id) { try { const d = await col(c).doc(id).get(); return d.exists ? dat(d) : null; } catch (e) { return null; } },
    async find(c, fn, sid) { const a = c === "suivi_rep" ? (await lire("suivi_rep", sid)).concat(await lire("suivi_acf", sid)) : await lire(c, sid); return a.filter(fn); },
    async byToken(c, tk) { return backend.get(c, tk); },                // le lien secret est l'identifiant du document
    async patch(c, id, vals) { await col(c).doc(id).update(vals); },
    async put(c, obj, par) {
      const o = propre(obj), nc = nomCol(c, o);
      if (c === "structures") {                                         // le nombre donné par le responsable n'est jamais écrasé par l'enregistrement d'une page restée ouverte
        const cur = await col(c).doc(o.id).get(), v = cur.exists ? cur.data().attenduesResp : undefined; if (v == null) delete o.attenduesResp; else o.attenduesResp = v; }
      if (c === "structures") {                                         // dates de récolte en horodatages serveur : les règles Firestore s'en servent pour fermer la récolte toutes seules
        const T = firebase.firestore.Timestamp, t = ACF.recolteTs(o); delete o.recolteDebutTs; delete o.recolteFinTs;
        if (t.debut != null) o.recolteDebutTs = T.fromMillis(t.debut); if (t.fin != null) o.recolteFinTs = T.fromMillis(t.fin); }
      if (c === "fiches") {
        try {
          const ex = await col(c).doc(o.id).get();
          if (ex.exists) {
            const avant = ex.data().reponses || {}, apres = o.reponses || {}, jobs = [];
            Object.keys(Object.assign({}, avant, apres)).forEach(k => {
              if (JSON.stringify(avant[k]) !== JSON.stringify(apres[k])) { const id = ACF.store.uid(); jobs.push(col("audit").doc(id).set({ id, fiche: o.id, structure: o.structure, champ: k, avant: avant[k] == null ? "" : avant[k], apres: apres[k] == null ? "" : apres[k], par: par || "inconnu", le: new Date().toISOString() })); }
            });
            await Promise.all(jobs);
          }
        } catch (e) { /* la trace ne doit jamais empêcher d'enregistrer */ }
      }
      await col(nc).doc(o.id).set(o); return obj;
    },
    async remove(c, id) { await col(c).doc(id).delete(); },
    async reset() { }
  };
  ACF.store.register("fb", backend);
  const MSG = { "auth/invalid-credential": "Adresse e-mail ou mot de passe incorrect.", "auth/wrong-password": "Adresse e-mail ou mot de passe incorrect.", "auth/user-not-found": "Adresse e-mail ou mot de passe incorrect.",
    "auth/invalid-email": "Cette adresse e-mail n'est pas valide.", "auth/user-disabled": "Ce compte est désactivé. Contactez l'administrateur.", "auth/too-many-requests": "Trop d'essais. Patientez quelques minutes, ou utilisez « Mot de passe oublié ».",
    "auth/network-request-failed": "Pas de connexion à Internet. Réessayez.", "auth/missing-password": "Saisissez votre mot de passe." };
  return {
    init, ready,
    erreur: e => MSG[e && e.code] || "Connexion impossible. Réessayez, ou utilisez « Mot de passe oublié ».",
    async signIn(email, pw) { if (!init()) throw { code: "auth/network-request-failed" }; cache = null; return auth.signInWithEmailAndPassword(email.trim(), pw); },
    async signOut() { cache = null; scope = { role: null, structures: [] }; if (init()) { try { await auth.signOut(); } catch (e) { } } },
    async reset(email) { if (!init()) throw { code: "auth/network-request-failed" }; return auth.sendPasswordResetEmail(email.trim()); },
    async session() {                                                    // profil de l'utilisateur connecté : ses droits sont dans la base (collection users), jamais dans le code
      const u = await ready(); if (!u) return null;
      if (cache && cache.email === u.email) return cache;
      let p = null; try { const d = await col("users").doc(u.email.toLowerCase()).get(); p = d.exists ? dat(d) : null; } catch (e) { }
      if (!p || !S.roles[p.role]) { scope = { role: null, structures: [] }; return { sansDroits: true, email: u.email, mode: "fb" }; }
      scope = { role: p.role, structures: p.structures || [] };
      cache = { id: u.email.toLowerCase(), email: u.email, nom: ((p.prenom || "") + " " + (p.nom || "")).trim() || u.email, role: p.role, structures: p.structures || [], structure: null, mode: "fb" };
      return cache;
    }
  };
})();
