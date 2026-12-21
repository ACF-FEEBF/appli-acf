(function () {
const S = ACF.SETTINGS, st = ACF.store, $app = document.getElementById("app");
const h = (tag, a, ...kids) => { const e = document.createElement(tag); a = a || {};
  for (const k in a) { if (k === "class") e.className = a[k]; else if (k.slice(0, 2) === "on") e.addEventListener(k.slice(2), a[k]); else if (k === "html") e.innerHTML = a[k]; else if (a[k] !== false && a[k] != null) e.setAttribute(k, a[k] === true ? "" : a[k]); }
  kids.flat(Infinity).forEach(c => c != null && e.append(c.nodeType ? c : document.createTextNode(c))); return e; };
const esc = s => String(s == null ? "" : s);
const YEAR = new Date().getFullYear();
let session = null, structure = null, tailleIdx = +(localStorage.getItem("acf:taille") || 0);
document.documentElement.style.fontSize = S.fiches.tailleTexte[tailleIdx] + "%";
const toast = m => { const t = h("div", { class: "toast" }, m); document.body.append(t); setTimeout(() => t.remove(), 2200); };
const copier = async (txt, ok) => { try { await navigator.clipboard.writeText(txt); } catch (e) { const t = h("textarea"); t.value = txt; document.body.append(t); t.select(); document.execCommand("copy"); t.remove(); } toast(ok || "Copié !"); };
const droit = d => session && S.roles[session.role].droits.includes(d);
const modele = id => S.modeles[id] || S.modeles_suivi[id];
const questions = id => modele(id).sections.flatMap(x => x.questions);
const baseUrl = () => location.href.split("#")[0];

/* ---------- en-tête ---------- */
function entete(titreAide) {
  const logo = structure && structure.feebf !== false, lien = session && !/^#\/(f|s)\//.test(location.hash);
  return h("div", { class: "top" },
    h(lien ? "a" : "div", { class: "brand", href: lien ? "#/accueil" : null, title: lien ? "Retour à l'accueil" : null, "aria-label": lien ? "Retour à l'accueil" : null },
      logo ? h("img", { class: "lg", src: "img/logo-blanc.png", alt: "FEEBF" }) : null,
      h("div", { class: "marque" }, S.app.nom, h("small", null, S.app.devise))), h("div", { class: "sp" }),
    structure ? h("span", { class: "pastille" }, structure.nom) : null,
    h("button", { class: "aplus", onclick: () => { tailleIdx = (tailleIdx + 1) % S.fiches.tailleTexte.length; localStorage.setItem("acf:taille", tailleIdx); document.documentElement.style.fontSize = S.fiches.tailleTexte[tailleIdx] + "%"; } }, "A+ Texte"),
    h("button", { class: "btn-aide", "aria-label": "Aide", onclick: aide }, "?"));
}
function menu(actif) {
  const it = [["accueil", "🏠 Accueil", null], ["suivi", "Collecte (phase 1)", "suivi_fiches"], ["resultats", "Résultats", "analyse"], ["eglise", "Fiche Église", "fiche_eglise"], ["phase2", "Suivi (phase 2)", "suivi_phase2"], ["admin", "Administration", "administration"]].filter(x => !x[2] || droit(x[2]));
  return h("div", { class: "nav" }, it.map(x => h("a", { href: "#/" + x[0], "data-rub": x[0], class: actif === x[0] ? "on" : "" }, x[1])), h("div", { class: "sp" }),
    h("a", { href: "#/login", "data-rub": "deconnexion", onclick: () => { sessionStorage.removeItem("acf:session"); } }, "Se déconnecter"));
}
function piedVersion() { return session && session.role === "admin" ? h("div", { class: "version" }, "outil v" + S.app.version + " · aide v" + S.app.versionAide) : h("div", { class: "version" }, " "); }
function aide() {
  const v = h("div", { class: "voile2", onclick: () => { v.remove(); d.remove(); } });
  const d = h("div", { class: "drawer" }, h("h3", null, "Aide"), h("p", null, "Une réponse courte à vos questions."),
    S.aide.faq.map(f => h("details", null, h("summary", null, f.q), h("p", null, f.r))),
    h("p", { style: "margin-top:16px;color:var(--gris)" }, S.app.nom + " : " + S.app.devise + "."),
    h("button", { class: "btn petit", onclick: () => { v.remove(); d.remove(); } }, "Fermer"));
  document.body.append(v, d);
}
function chantier(cle) { return S.chantiers && S.chantiers[cle] ? h("div", { class: "chantier", role: "note" }, h("span", { class: "pic" }, "🚧"), h("div", null, h("b", null, "Page en construction"), " — " + S.chantiers[cle].replace(/^Page en construction\s*:\s*/, ""))) : null; }
function visite(force) {                               // bulles d'accueil façon BD : une flèche pointe la rubrique expliquée, une seule fois par compte
  const cle = "acf:tour:" + session.id; if (!force && localStorage.getItem(cle)) return; let i = 0;
  const B = S.aide.bulles.filter(b => (!b.droit || droit(b.droit)) && (!b.cible || document.querySelector(b.cible)));
  const voile = h("div", { class: "voile2" }), anneau = h("div", { class: "anneau" }); document.body.append(voile, anneau);
  const fin = () => { voile.remove(); anneau.remove(); document.querySelectorAll(".bulle2").forEach(x => x.remove()); localStorage.setItem(cle, "1"); };
  const montrer = () => { document.querySelectorAll(".bulle2").forEach(x => x.remove()); if (i >= B.length) return fin();
    const b = B[i], cib = b.cible && document.querySelector(b.cible); if (cib) cib.scrollIntoView({ block: "nearest" });
    const fl = h("div", { class: "fleche" });
    const bu = h("div", { class: "bulle2" }, fl, h("h4", null, b.titre), h("p", null, b.texte),
      h("div", { class: "bas" }, h("span", { style: "color:var(--gris);font-weight:800" }, (i + 1) + " sur " + B.length),
        h("a", { class: "lien", href: "#", onclick: e => { e.preventDefault(); fin(); } }, "Passer"),
        h("button", { class: "btn petit", onclick: () => { i++; montrer(); } }, i + 1 < B.length ? "Suivant" : "Terminer")));
    document.body.append(bu);
    if (!cib) { anneau.style.display = "none"; bu.style.cssText += "top:50%;left:50%;transform:translate(-50%,-50%)"; fl.style.display = "none"; return; }
    const r = cib.getBoundingClientRect(), pad = 6; anneau.style.cssText = "display:block;left:" + (r.left - pad) + "px;top:" + (r.top - pad) + "px;width:" + (r.width + 2 * pad) + "px;height:" + (r.height + 2 * pad) + "px";
    const W = Math.min(360, innerWidth - 24); bu.style.width = W + "px"; const H = bu.offsetHeight, ax = b.pointe === "debut" ? r.left + Math.min(60, r.width / 2) : r.left + r.width / 2;
    const left = Math.max(12, Math.min(ax - W / 2, innerWidth - W - 12)), dessous = r.bottom + pad + 22 + H < innerHeight - 8;
    bu.style.left = left + "px"; bu.style.top = (dessous ? r.bottom + pad + 22 : Math.max(8, r.top - pad - 22 - H)) + "px";
    fl.style.left = Math.max(18, Math.min(ax - left - 15, W - 48)) + "px"; fl.className = "fleche " + (dessous ? "haut" : "bas"); };
  montrer();
}

/* ---------- connexion ---------- */
async function vueConnexion() {
  session = null; const prenoms = S.demo.comptes;
  const entrer = async u => { sessionStorage.setItem("acf:session", u.id); location.hash = "#/accueil"; };
  const email = h("input", { class: "champ-i", type: "email", value: "responsable@demo.acf", "aria-label": "Adresse e-mail" });
  $app.replaceChildren(h("div", { class: "top" }, h("img", { class: "lg", src: "img/logo-blanc.png", alt: "FEEBF" }),
    h("div", { class: "marque" }, S.app.nom, h("small", null, S.app.devise)), h("div", { class: "sp" }),
    h("button", { class: "btn-aide", onclick: aide, "aria-label": "Aide" }, "?")),
    h("div", { class: "wrap" }, h("div", { class: "fond" }, h("img", { src: "img/batiment-l.webp", alt: "" }),
      h("div", { class: "log" }, h("img", { class: "logo-t", src: "img/logo-turquoise.png", alt: "" }),
        h("h1", { html: "Bienvenue sur<br>l'" + S.app.nom }), h("div", { class: "devise" }, S.app.devise),
        h("div", { class: "sous" }, "Connectez-vous pour accéder à votre espace"),
        h("label", null, "Votre adresse e-mail"), email,
        h("label", null, "Votre mot de passe"), h("input", { class: "champ-i", type: "password", placeholder: "démonstration : mot de passe non demandé", disabled: true }),
        h("button", { class: "btn", onclick: async () => { const u = (await st.list("users")).find(x => x.email === email.value.trim()); u ? entrer(u) : toast("Compte inconnu en démonstration"); } }, "Se connecter"),
        h("div", { class: "profils" }, h("small", null, "Démonstration : entrer directement comme"),
          prenoms.map(u => h("button", { class: "btn sec petit", onclick: () => entrer(u) }, S.roles[u.role].nom))),
        h("div", { class: "signa" }, S.app.comite + " · " + S.app.federation))),
      h("div", { class: "version" }, "Aperçu de démonstration · données fictives")));
}

/* ---------- moteur de formulaires ---------- */
function champ(q, val, autre) {
  const id = "q_" + q.id; const lab = () => h("label", { for: id }, q.label, q.obligatoire ? h("span", { class: "oblig" }, " *") : null);
  const aide = q.aide ? h("div", { class: "aide" }, q.aide) : null;
  const err = h("div", { class: "err", role: "alert" }); let ctl, get;
  if (q.type === "texte" || q.type === "annee" || q.type === "nombre") {
    ctl = h("input", { class: "champ-i", id, type: q.type === "texte" ? "text" : "number", inputmode: q.type === "texte" ? "text" : "numeric", value: val == null ? "" : val, autocomplete: "off" });
    get = () => ctl.value.trim() === "" ? "" : (q.type === "texte" ? ctl.value.trim() : Number(ctl.value));
    return { el: h("div", { class: "q", "data-q": q.id }, lab(), aide, ctl, err), get, err, q };
  }
  if (q.type === "texte_long") { ctl = h("textarea", { class: "champ-i", id }, val || ""); get = () => ctl.value.trim(); return { el: h("div", { class: "q" }, lab(), aide, ctl, err), get, err, q }; }
  if (q.type === "echelle") {
    const nom = "r_" + q.id, ins = []; for (let n = q.min; n <= q.max; n++) ins.push(h("label", null, h("input", { type: "radio", name: nom, value: n, checked: val === n }), String(n)));
    let elE; get = () => { const c = elE.querySelector('input[name="' + nom + '"]:checked'); return c ? Number(c.value) : ""; };
    elE = h("div", { class: "q" }, h("div", { class: "lab" }, q.label, q.obligatoire ? h("span", { class: "oblig" }, " *") : null), aide, h("div", { class: "echelle", role: "radiogroup" }, ins), h("div", { class: "extr" }, h("span", null, q.min + " = " + q.labelMin), h("span", null, q.max + " = " + q.labelMax)), err);
    return { el: elE, get, err, q };
  }
  if (q.type === "date") { ctl = h("input", { class: "champ-i", id, type: "date", value: val || "" }); get = () => ctl.value; return { el: h("div", { class: "q" }, lab(), aide, ctl, err), get, err, q }; }
  if (q.type === "grille") {
    const rows = q.lignes === "plan" ? (structure.plan || []).map(x => x.titre) : q.lignes, nm = "g_" + q.id; let elG;
    const blocs = rows.map((r, i) => h("div", { class: "lignegr" }, h("div", { class: "lgt" }, r), h("div", { class: "niveaux" }, q.niveaux.map(n => h("label", null, h("input", { type: "radio", name: nm + i, value: n, checked: (val || {})[r] === n }), n)))));
    elG = h("div", { class: "q" }, h("div", { class: "lab" }, q.label, q.obligatoire ? h("span", { class: "oblig" }, " *") : null), aide, blocs, err);
    get = () => { const o = {}; rows.forEach((r, i) => { const c = elG.querySelector('input[name="' + nm + i + '"]:checked'); if (c) o[r] = c.value; }); return o; };
    return { el: elG, get, err, q, nbLignes: rows.length };
  }
  if (q.type === "actions_plan") {
    const rows = (structure.plan || []).map(x => x.titre); let elA; const sts = S.suivi.statutsActions, v0 = val || {}, refs = {};
    const blocs = rows.map(r => { const a = v0[r] || {}; const sel = h("select", { class: "champ-i" }, h("option", { value: "" }, "— choisir —"), sts.map(x => h("option", { value: x, selected: a.statut === x }, x)));
      const pct = h("input", { class: "champ-i", type: "number", min: 0, max: 100, placeholder: "Avancement en %", value: a.pct == null ? "" : a.pct }), obs = h("textarea", { class: "champ-i", placeholder: "Obstacle rencontré" }, a.obstacle || ""), aid = h("textarea", { class: "champ-i", placeholder: "Aide souhaitée de la part de l'ACF" }, a.aide || ""), ech = h("input", { class: "champ-i", type: "date", value: a.echeance || "" });
      refs[r] = { sel, pct, obs, aid, ech };
      return h("div", { class: "carte actionp" }, h("b", null, r), h("label", null, "Statut"), sel, h("label", null, "Avancement (%)"), pct, h("label", null, "Obstacle rencontré"), obs, h("label", null, "Aide souhaitée de la part de l'ACF"), aid, h("label", null, "Nouvelle échéance"), ech); });
    elA = h("div", { class: "q" }, h("div", { class: "lab" }, q.label, q.obligatoire ? h("span", { class: "oblig" }, " *") : null), blocs, err);
    get = () => { const o = {}; rows.forEach(r => { const x = refs[r]; o[r] = { statut: x.sel.value, pct: x.pct.value === "" ? "" : Number(x.pct.value), obstacle: x.obs.value.trim(), aide: x.aid.value.trim(), echeance: x.ech.value }; }); return o; };
    return { el: elA, get, err, q, nbLignes: rows.length };
  }
  const multi = q.type === "choix_multiple", nom = "c_" + q.id, vals = multi ? (val || []) : [val];
  const opts = q.options.slice(); const autreIn = h("input", { class: "champ-i", type: "text", placeholder: q.autreLabel || "Précisez", value: autre || "", style: autre ? "" : "display:none;margin-top:8px" });
  const rows = opts.map(o => h("label", null, h("input", { type: multi ? "checkbox" : "radio", name: nom, value: o, checked: vals.includes(o), onchange: maj }), o));
  if (q.autre) rows.push(h("label", null, h("input", { type: multi ? "checkbox" : "radio", name: nom, value: "__autre", checked: !!autre, onchange: maj }), "Autre"));
  let elC; function maj(e) { const cs = [...elC.querySelectorAll('input[name="' + nom + '"]')];
    if (multi && q.exclusif && e && e.target.checked) { if (e.target.value === q.exclusif) cs.forEach(c => { if (c !== e.target) c.checked = false; }); else cs.forEach(c => { if (c.value === q.exclusif) c.checked = false; }); }
    const a = cs.find(c => c.value === "__autre"); autreIn.style.display = a && a.checked ? "" : "none"; if (a && a.checked) autreIn.focus(); }
  get = () => { const cs = [...elC.querySelectorAll('input[name="' + nom + '"]:checked')].map(c => c.value); const a = cs.includes("__autre"); const v = cs.filter(x => x !== "__autre");
    return { v: multi ? v : (v[0] || ""), autre: a ? autreIn.value.trim() : "" }; };
  elC = h("div", { class: "q" }, h("div", { class: "lab" }, q.label, q.obligatoire ? h("span", { class: "oblig" }, " *") : null), aide, h("div", { class: "choix" }, rows), autreIn, err);
  return { el: elC, get, err, q, complexe: true };
}
function verifier(cs) { let ok = true;
  cs.forEach(c => { const q = c.q; let v = c.get(); if (c.complexe) v = v.v; let m = "";
    if (q.obligatoire && (v === "" || (Array.isArray(v) && !v.length))) m = "Merci de répondre à cette question.";
    if (!m && q.type === "grille" && Object.keys(v).length < c.nbLignes) m = "Merci de répondre à chaque ligne.";
    if (!m && q.type === "actions_plan" && Object.values(v).some(a => !a.statut)) m = "Merci d'indiquer le statut de chaque priorité.";
    if (!m && q.type === "annee" && v !== "" && (v < S.coherence.naissanceMin || v > YEAR)) m = "Vérifiez cette année.";
    if (!m && v !== "" && q.id === "naissance" && YEAR - v < S.coherence.ageMinFiche) m = "Vérifiez votre année de naissance.";
    c.err.textContent = m; if (m) ok = false; });
  return ok; }
function lire(cs) { const r = {}; cs.forEach(c => { const v = c.get(); if (c.complexe) { r[c.q.id] = v.v; if (v.autre) r[c.q.id + "_autre"] = v.autre; } else r[c.q.id] = v; }); return r; }

function formulaire(mid, init, onSend, libelle) {
  const M = modele(mid), steps = M.sections, all = []; let cur = 0; const r0 = init || {};
  const zone = h("div"), prog = h("div", { class: "etapes" }); const barre = h("div", { class: "barre" }, h("i"));
  const secs = steps.map(sec => sec.questions.map(q => { const c = champ(q, r0[q.id], r0[q.id + "_autre"]); all.push(c); return c; }));
  function afficher() { zone.replaceChildren(h("h3", { class: "t" }, steps[cur].titre), ...secs[cur].map(c => c.el),
      h("div", { class: "nav-fiche" }, cur > 0 ? h("button", { class: "btn sec", onclick: () => { cur--; afficher(); scrollTo(0, 0); } }, "← Retour") : h("span"),
        cur < steps.length - 1 ? h("button", { class: "btn", onclick: () => { if (verifier(secs[cur])) { cur++; afficher(); scrollTo(0, 0); } } }, "Suivant →") : h("button", { class: "btn vert", onclick: () => { if (verifier(secs[cur])) onSend(lire(all)); else toast("Une question attend votre réponse"); } }, libelle || "Envoyer")));
    prog.replaceChildren("Étape " + (cur + 1) + " sur " + steps.length, barre); barre.firstChild.style.width = ((cur + 1) / steps.length * 100) + "%"; }
  afficher(); return h("div", null, prog, zone);
}
const css_etapes = document.createElement("style"); css_etapes.textContent = ".etapes{display:flex;gap:10px;align-items:center;margin:14px 4px 6px;font-weight:800;color:var(--nuit2)}.barre{flex:1;height:14px;background:#fff;border-radius:99px;box-shadow:inset 0 0 0 2px var(--ligne);overflow:hidden}.barre i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF8FB1,#F59E42)}"; document.head.append(css_etapes);

/* ---------- fiche membre (publique) ---------- */
async function vueFiche(sid, token) {
  structure = await st.get("structures", sid);
  if (!structure) { $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Lien introuvable"), h("p", null, "Ce lien ne correspond à aucune Église. Demandez-le à votre responsable."))); return; }
  const exist = token ? (await st.find("fiches", f => f.token === token))[0] : null;
  if (token && !exist) { $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Lien personnel introuvable"))); return; }
  const f = formulaire("fiche_individuelle", exist ? exist.reponses : null, async r => {
    const nom = (r.prenom + " " + r.nom).trim();
    const obj = exist ? Object.assign({}, exist, { reponses: r, modifieLe: new Date().toISOString() }) : { id: "f" + st.uid(), structure: sid, token: st.uid() + st.uid(), reponses: r, le: new Date().toISOString() };
    await st.put("fiches", obj, exist ? nom + " (lien personnel)" : nom); merci(obj, !!exist);
  }, exist ? "Enregistrer mes corrections" : "Envoyer ma fiche");
  $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("div", { class: "hero court" }, h("img", { src: "img/accueil-l.webp", alt: "" }),
    h("div", { class: "txt" }, h("div", { class: "sur" }, structure.nom + " est accompagnée"), h("h1", null, exist ? "Corriger ma fiche" : "Faisons connaissance"), h("p", null, "Quelques questions simples. Environ 5 minutes."))), modele("fiche_individuelle").intro ? h("p", { class: "avert" }, modele("fiche_individuelle").intro) : null, f), piedVersion());
}
function merci(obj, corr) {
  const lien = baseUrl() + "#/f/" + obj.structure + "/" + obj.token;
  $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, corr ? "Corrections enregistrées" : "Merci, votre fiche est envoyée !"),
    h("div", { class: "carte" }, h("p", null, "Vous pouvez à tout moment corriger vos réponses avec votre lien personnel. Gardez-le pour vous : il est secret."),
      h("div", { class: "msg" }, lien), h("p", null, h("button", { class: "btn", onclick: () => copier(lien, "Lien copié !") }, "Copier mon lien personnel")))), piedVersion());
}

/* ---------- cohérence ---------- */
function alertes(fiches) { const A = [], vus = {};
  fiches.forEach(f => { const r = f.reponses, nom = (r.prenom + " " + r.nom).trim();
    if (r.naissance && (r.naissance < S.coherence.naissanceMin || YEAR - r.naissance < S.coherence.ageMinFiche)) A.push({ f, msg: "Année de naissance improbable (" + r.naissance + ")" });
    if (r.bapteme && r.naissance && r.bapteme - r.naissance < S.coherence.ageMinPourBapteme) A.push({ f, msg: "Baptême (" + r.bapteme + ") trop proche ou antérieur à la naissance (" + r.naissance + ")" });
    if (r.engagement > 1 && (r.services || [])[0] === "aucun") A.push({ f, msg: "Engagement " + r.engagement + " mais aucun service déclaré" });
    const cle = (r.prenom + "|" + r.nom).toLowerCase().normalize("NFD").replace(/[\u0300-\u036f\s]/g, ""); if (vus[cle]) A.push({ f, msg: "Doublon possible avec la fiche de " + vus[cle] }); else vus[cle] = nom; });
  return A; }

/* ---------- suivi ---------- */
async function vueSuivi() {
  const fiches = (await st.find("fiches", f => f.structure === structure.id)).sort((a, b) => b.le.localeCompare(a.le));
  const att = structure.attendues, pct = Math.round(fiches.length / att * 100), obj = structure.objectifPct, al = alertes(fiches);
  const lienFiche = baseUrl() + "#/f/" + structure.id;
  const msg = S.messageRelance.replace("{lien}", lienFiche).replace("{recues}", fiches.length).replace("{attendues}", att).replace("{objectif}", obj);
  const alertIds = new Set(al.map(a => a.f.id));
  $app.replaceChildren(entete(), menu("suivi"), h("div", { class: "wrap" }, h("h2", { class: "t" }, "Suivi des fiches"),
    h("div", { class: "cartes4" }, h("div", { class: "kpi a" }, h("b", null, String(fiches.length)), h("span", null, "fiches reçues")), h("div", { class: "kpi b" }, h("b", null, att + ""), h("span", null, "personnes attendues")),
      h("div", { class: "kpi c" }, h("b", null, pct + " %"), h("span", null, "de participation")), h("div", { class: "kpi d" }, h("b", null, String(al.length)), h("span", null, "alertes à voir"))),
    h("div", { class: "carte" }, h("b", null, "Objectif de participation : " + obj + " %"), h("div", { class: "jauge" }, h("i", { style: "width:" + Math.min(100, pct) + "%" }), h("div", { class: "obj", style: "left:" + obj + "%" })),
      pct >= obj ? h("span", { class: "badge ok" }, "Objectif atteint, bravo !") : h("span", { class: "badge alerte" }, "Encore " + (Math.ceil(att * obj / 100) - fiches.length) + " fiches pour atteindre l'objectif")),
    h("h3", { class: "t" }, "Relancer"), h("div", { class: "carte" }, h("p", null, "Message prêt à copier pour WhatsApp, SMS ou e-mail :"), h("div", { class: "msg" }, msg),
      h("p", { style: "margin-top:12px;display:flex;gap:10px;flex-wrap:wrap" }, h("button", { class: "btn petit", onclick: () => copier(msg, "Message copié !") }, "Copier le message"), h("button", { class: "btn petit sec", onclick: () => copier(lienFiche, "Lien copié !") }, "Copier le lien de la fiche"))),
    al.length ? [h("h3", { class: "t" }, "Alertes de cohérence"), h("div", { class: "carte" }, h("table", { class: "liste" }, h("tr", null, h("th", null, "Personne"), h("th", null, "Alerte"), h("th", null, "Correction")),
      al.map(a => h("tr", null, h("td", null, a.f.reponses.prenom + " " + a.f.reponses.nom), h("td", null, a.msg), h("td", null, h("button", { class: "btn petit sec", onclick: () => copier(baseUrl() + "#/f/" + structure.id + "/" + a.f.token, "Lien personnel copié : à envoyer à la personne") }, "Lien personnel"), " ", h("a", { class: "lien", href: "#/f/" + structure.id + "/" + a.f.token }, "Corriger"))))))] : null,
    h("h3", { class: "t" }, "Fiches reçues"), h("div", { class: "carte", style: "overflow:auto" }, h("table", { class: "liste" }, h("tr", null, h("th", null, "Nom"), h("th", { class: "cache" }, "Statut"), h("th", { class: "cache" }, "Reçue le"), h("th", null, "État")),
      fiches.map(f => h("tr", null, h("td", null, f.reponses.prenom + " " + f.reponses.nom), h("td", { class: "cache" }, f.reponses.statut), h("td", { class: "cache" }, new Date(f.le).toLocaleDateString("fr-FR")),
        h("td", null, alertIds.has(f.id) ? h("span", { class: "badge alerte" }, "À vérifier") : h("span", { class: "badge ok" }, "OK")))))),
    piedVersion()));
}

/* ---------- résultats ---------- */
const COUL = ["#5B4FE0", "#EA580C", "#0F8F83", "#C0325A", "#FFB547", "#3A2C91", "#8E8BE8", "#0B6B63", "#F59E42", "#E8A6B8"];
function comptages(fiches, q) {
  const R = fiches.map(f => f.reponses); let lab, val;
  if (q.graph === "tranches_age") { const b = [[0, 14, "moins de 15"], [15, 24, "15–24"], [25, 34, "25–34"], [35, 44, "35–44"], [45, 54, "45–54"], [55, 64, "55–64"], [65, 74, "65–74"], [75, 200, "75 et +"]];
    lab = b.map(x => x[2]); val = b.map(x => R.filter(r => r.naissance && YEAR - r.naissance >= x[0] && YEAR - r.naissance <= x[1]).length); }
  else if (q.type === "echelle") { lab = []; val = []; for (let n = q.min; n <= q.max; n++) { lab.push(String(n)); val.push(R.filter(r => r[q.id] === n).length); } }
  else { const m = {}; R.forEach(r => { const v = r[q.id]; (Array.isArray(v) ? v : (v === "" || v == null ? [] : [v])).forEach(x => m[x] = (m[x] || 0) + 1); if (r[q.id + "_autre"]) m["Autre"] = (m["Autre"] || 0) + 1; });
    const e = Object.entries(m).sort((a, b) => b[1] - a[1]); lab = e.map(x => x[0]); val = e.map(x => x[1]); }
  return { lab, val };
}
function graphConfig(q, c) {
  const horiz = q.type !== "echelle" && (c.lab.length > 6 || c.lab.some(l => l.length > 16)), pie = q.graph === "resultat" && c.lab.length <= 3;
  return { horiz, pie, cfg: { type: pie ? "doughnut" : "bar", data: { labels: c.lab, datasets: [{ data: c.val, backgroundColor: pie ? COUL : COUL[0], borderRadius: 6 }] },
    options: { indexAxis: horiz ? "y" : "x", layout: { padding: { right: 8 } }, plugins: { legend: { display: pie, position: "bottom" } },
      scales: pie ? {} : (horiz ? { x: { beginAtZero: true, ticks: { precision: 0 } }, y: { ticks: { callback: function (v) { const l = this.getLabelForValue(v); return l.length > 34 ? l.slice(0, 33) + "…" : l; } } } } : { y: { beginAtZero: true, ticks: { precision: 0 } } }),
      animation: false, maintainAspectRatio: !horiz } } };
}
async function vueResultats() {
  const fiches = await st.find("fiches", f => f.structure === structure.id); const grafs = [];
  $app.replaceChildren(entete(), menu("resultats"), h("div", { class: "wrap" }, h("h2", { class: "t" }, "Résultats graphiques"),
    h("p", { class: "avert" }, "« Tendance » : répartition à interpréter. « Résultat » : simple décompte. Basé sur " + fiches.length + " fiches reçues sur " + structure.attendues + " attendues."),
    h("div", { class: "carte", style: "display:flex;gap:10px;flex-wrap:wrap" }, h("button", { class: "btn petit vert", onclick: () => exporter(fiches) }, "Exporter les réponses brutes (Excel)"),
      droit("documents") ? [h("button", { class: "btn petit", onclick: () => ACF.docs.pdfResultats() }, "PDF Résultats graphiques"), h("button", { class: "btn petit", onclick: () => ACF.docs.wordEglise() }, "Word Fiche Église (2 colonnes)"), h("button", { class: "btn petit", onclick: () => ACF.docs.wordAutres() }, "Word Liste des « autres » réponses")] : null),
    h("div", { class: "grafs", id: "g" }), piedVersion()));
  const g = document.getElementById("g");
  questions("fiche_individuelle").filter(q => q.graph && q.graph !== "tranches_age" || q.graph === "tranches_age").forEach(q => {
    const c = comptages(fiches, q), horiz = graphConfig(q, c).horiz, cv = h("canvas", { height: horiz ? c.lab.length * 26 + 40 : 220, role: "img", "aria-label": q.label });
    const typeBadge = q.graph === "resultat" ? ["res", "Résultat"] : ["tend", "Tendance"];
    g.append(h("div", { class: "graf" }, h("h4", null, q.label.replace(/\s*\(plusieurs.*\)/, "")), h("div", { class: "sub" }, h("span", { class: "badge " + typeBadge[0] }, typeBadge[1]), q.type === "echelle" ? "  " + q.min + " = " + q.labelMin + " · " + q.max + " = " + q.labelMax : ""), cv));
    new Chart(cv, graphConfig(q, c).cfg);
  });
}
function exporter(fiches) {
  const Q = questions("fiche_individuelle"), head = ["Reçue le"]; Q.forEach(q => { head.push(q.label); if (q.autre) head.push(q.label + " : autre"); });
  const rows = fiches.map(f => { const r = f.reponses, l = [new Date(f.le).toLocaleDateString("fr-FR")]; Q.forEach(q => { const v = r[q.id]; l.push(Array.isArray(v) ? v.join(", ") : v == null ? "" : v); if (q.autre) l.push(r[q.id + "_autre"] || ""); }); return l; });
  const wb = XLSX.utils.book_new(); wb.Props = { Author: "Philippe PEM", Title: "Réponses brutes - " + structure.nom }; XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head].concat(rows)), "Réponses");
  XLSX.writeFile(wb, "Reponses brutes - " + structure.nom.replace(/[^\wÀ-ÿ -]/g, "") + ".xlsx"); toast("Fichier Excel créé");
}

/* ---------- fiche Église ---------- */
async function vueEglise() {
  const ex = await st.get("fiches_eglise", structure.id);
  const f = formulaire("fiche_eglise", ex ? ex.reponses : null, async r => { await st.put("fiches_eglise", { id: structure.id, reponses: r, le: new Date().toISOString() }); toast("Fiche Église enregistrée"); location.hash = "#/suivi"; }, "Enregistrer la fiche Église");
  $app.replaceChildren(entete(), menu("eglise"), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Fiche Église"), modele("fiche_eglise").intro ? h("p", { class: "avert" }, modele("fiche_eglise").intro) : null, f), piedVersion());
}

/* ---------- administration ---------- */
async function vueAdmin() {
  const users = await st.find("users", u => u.structure === structure.id);
  const nom = h("input", { class: "champ-i", placeholder: "Nom" }), mail = h("input", { class: "champ-i", type: "email", placeholder: "Adresse e-mail" }), role = h("select", { class: "champ-i" }, Object.entries(S.roles).map(r => h("option", { value: r[0] }, r[1].nom)));
  $app.replaceChildren(entete(), menu("admin"), h("div", { class: "wrap" }, h("h2", { class: "t" }, "Administration"),
    h("h3", { class: "t" }, "Comptes et droits"), h("div", { class: "carte", style: "overflow:auto" }, h("table", { class: "liste" }, h("tr", null, h("th", null, "Nom"), h("th", null, "E-mail"), h("th", null, "Rôle"), h("th", { class: "cache" }, "Droits")),
      users.map(u => h("tr", null, h("td", null, u.nom), h("td", null, u.email), h("td", null, S.roles[u.role].nom), h("td", { class: "cache" }, S.roles[u.role].droits.join(", ")))))),
    h("h3", { class: "t" }, "Ajouter un compte"), h("div", { class: "carte" }, h("div", { class: "q" }, nom), h("div", { class: "q" }, mail), h("div", { class: "q" }, role),
      h("button", { class: "btn petit", onclick: async () => { if (!nom.value || !mail.value) return toast("Nom et e-mail requis"); await st.put("users", { id: "u" + st.uid(), nom: nom.value, email: mail.value, role: role.value, structure: structure.id }); toast("Compte ajouté (démo)"); vueAdmin(); } }, "Ajouter"),
      h("p", { class: "aide" }, "En mode démo, aucune invitation n'est envoyée. Avec Firebase, la personne recevra un lien pour choisir son mot de passe.")),
    h("h3", { class: "t" }, "Traces des corrections"), h("div", { class: "carte", id: "trace", style: "overflow:auto" }),
    h("h3", { class: "t" }, "Démonstration"), h("div", { class: "carte" }, h("p", null, "Remet les données fictives de l'Église du CHEMIN à zéro."), h("button", { class: "btn petit sec", onclick: async () => { await st.reset(); location.hash = "#/login"; location.reload(); } }, "Réinitialiser la démo")), piedVersion()));
  const tr = (await st.list("audit")).slice(-8).reverse(), fiches = await st.list("fiches");
  document.getElementById("trace").append(tr.length ? h("table", { class: "liste" }, h("tr", null, h("th", null, "Quand"), h("th", null, "Fiche"), h("th", null, "Champ"), h("th", null, "Avant → après"), h("th", null, "Par")),
    tr.map(t => { const f = fiches.find(x => x.id === t.fiche); return h("tr", null, h("td", null, new Date(t.le).toLocaleString("fr-FR")), h("td", null, f ? f.reponses.prenom + " " + f.reponses.nom : ""), h("td", null, t.champ), h("td", null, JSON.stringify(t.avant) + " → " + JSON.stringify(t.apres)), h("td", null, t.par)); })) : h("p", null, "Aucune correction pour l'instant."));
}

/* ---------- accueil ---------- */
async function vueAccueil() {
  const R = S.aide.bulles.filter(b => b.rub && droit(b.droit));
  $app.replaceChildren(entete(), menu("accueil"), h("div", { class: "wrap" },
    h("div", { class: "hero court acc-hero" }, h("img", { src: "img/accueil-l.webp", alt: "" }), h("div", { class: "txt" }, h("div", { class: "sur" }, structure.nom), h("h1", null, "Bonjour " + session.nom.split(" ")[0] + " !"), h("p", null, S.roles[session.role].nom + " · " + S.app.nom))),
    h("h2", { class: "t" }, "Où voulez-vous aller ?"),
    h("div", { class: "accgrid" }, R.map(b => h("a", { class: "acc", href: "#/" + b.rub }, h("span", { class: "ico" }, b.icone), h("b", null, b.titre), h("span", { class: "d" }, b.texte)))),
    h("div", { class: "carte", style: "margin-top:18px;display:flex;gap:12px;align-items:center;flex-wrap:wrap" }, h("span", null, "Envie de revoir les explications ?"), h("button", { class: "btn petit sec", onclick: () => visite(true) }, "Revoir la visite guidée")),
    piedVersion()));
  visite();
}

/* ---------- routeur ---------- */
async function route() {
  await ACF.seed();
  const p = location.hash.replace(/^#\/?/, "").split("/"); const sid = sessionStorage.getItem("acf:session");
  session = sid ? await st.get("users", sid) : null; structure = null;
  if (p[0] === "f") return vueFiche(p[1] || S.demo.structure.id, p[2]);
  if (p[0] === "s") return ACF.p2.publique(p[1] || S.demo.structure.id, +p[2], p[3]);
  if (!p[0] || p[0] === "login" || !session) { if (p[0] && p[0] !== "login") location.hash = "#/login"; return vueConnexion(); }
  structure = await st.get("structures", session.structure);
  const need = { suivi: "suivi_fiches", resultats: "analyse", eglise: "fiche_eglise", admin: "administration", phase2: "suivi_phase2" };
  if (need[p[0]] && !droit(need[p[0]])) { toast("Cette rubrique n'est pas dans vos droits"); return location.hash = "#/accueil"; }
  if (p[0] === "phase2") return ACF.p2.vue(p[1], +p[2]);
  ({ accueil: vueAccueil, suivi: vueSuivi, resultats: vueResultats, eglise: vueEglise, admin: vueAdmin }[p[0]] || vueAccueil)();
}
addEventListener("hashchange", route); addEventListener("load", route);
ACF.debug = { route };
ACF.api = { S, st, h, chantier, $app, formulaire, entete, menu, piedVersion, copier, baseUrl, droit, visite, get session() { return session; }, comptages, graphConfig, questions, modele, get structure() { return structure; }, set structure(v) { structure = v; }, toast, YEAR, COUL };
})();
