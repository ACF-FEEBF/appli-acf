/* Phase 2 : suivi tous les 3 mois pendant 24 mois. Tout vient des réglages (échéances, textes, droits). Données de démo FICTIVES. */
ACF.p2 = (function () {
const A = ACF.api, S = A.S, st = A.st, h = A.h, $app = A.$app;
const NIV = () => S.suivi.niveauxSignes, score = n => NIV().length - NIV().indexOf(n);
const nomNiv = m => NIV()[NIV().length - Math.max(1, Math.min(NIV().length, Math.round(m)))];
const COLS = ["#F8D4D4", "#FCE8C8", "#DDF1E4", "#B5E3C9"];
const addMois = (iso, n) => { const d = new Date(iso + "T12:00:00"); d.setMonth(d.getMonth() + n); return d.toISOString().slice(0, 10); };
const fr = iso => iso ? new Date(iso + "T12:00:00").toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric" }).replace(/(^|\s)1 (?=[a-zéèû])/, "$11er ") : "—";
const auj = () => new Date().toISOString().slice(0, 10);
const signes = () => A.questions("suivi_membres").find(q => q.id === "signes").lignes;
const moy = a => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;

async function seed(s) {
  let r = 11; const rnd = () => (r = (r * 16807) % 2147483647) / 2147483647;
  const fiches = (await st.find("fiches", f => f.structure === s.id)).slice(0, 46);
  const base = [3, 3, 2, 3, 3, 3, 2, 2, 2], avN = ["pas commencé", "démarré", "bien avancé", "réalisé"];
  const profil = { 3: [[1, 1, 0, 0, 1], 40], 6: [[2, 1, 1, 0, 1], 36] };
  for (const n of S.suivi.echeancesMois) {
    if (addMois(s.planValideLe, n) > auj() || !profil[n]) continue;
    const [pa, nb] = profil[n];
    for (const f of fiches.slice(0, nb)) {
      const rep = { prenom: f.reponses.prenom, nom: f.reponses.nom, avancement: {}, signes: {} };
      s.plan.forEach((a, i) => { const k = Math.max(0, Math.min(3, pa[i] + (rnd() < .25 ? 1 : 0) - (rnd() < .2 ? 1 : 0))); rep.avancement[a.titre] = rnd() < .08 ? "je ne sais pas" : avN[k]; });
      signes().forEach((g, i) => { const sc = Math.max(1, Math.min(4, base[i] + (n === 6 && [0, 3, 5].includes(i) ? 1 : 0) + (rnd() < .3 ? 1 : 0) - (rnd() < .3 ? 1 : 0))); rep.signes[g] = NIV()[NIV().length - sc]; });
      if (rnd() < .5) rep.encourage = ["Les repas partagés après le culte.", "L'arrivée de nouvelles familles.", "La prière du mercredi soir.", "Les jeunes qui s'impliquent."][Math.floor(rnd() * 4)];
      if (rnd() < .35) rep.freine = ["Le manque de bénévoles.", "Un emploi du temps trop chargé.", "La salle devenue trop petite."][Math.floor(rnd() * 3)];
      if (rnd() < .3) rep.besoin = ["Plus de temps de prière ensemble.", "Un responsable pour les jeunes."][Math.floor(rnd() * 2)];
      await st.put("suivi_rep", { id: "m" + st.uid(), structure: s.id, mois: n, kind: "membre", reponses: rep, le: addMois(s.planValideLe, n) + "T10:00:00", v: 1 });
    }
    const st3 = [["en cours", 40], ["en cours", 20], ["pas commencée", 0], ["pas commencée", 0], ["en cours", 10]], st6 = [["réalisée", 100], ["en cours", 50], ["en cours", 25], ["pas commencée", 0], ["en cours", 30]], P = n === 3 ? st3 : st6, ac = {};
    s.plan.forEach((a, i) => ac[a.titre] = { statut: P[i][0], pct: P[i][1], obstacle: i === 2 ? "Peu de candidats disponibles" : i === 3 ? "Devis non encore reçu" : "", aide: i === 2 ? "Une formation proposée par l'ACF" : "", echeance: i === 3 ? addMois(s.planValideLe, 9) : "" });
    await st.put("suivi_rep", { id: "r" + st.uid(), structure: s.id, mois: n, kind: "resp", reponses: { actions: ac, faits: n === 3 ? "Premier accueil des nouveaux venus après le culte." : "Le groupe de jeunes s'est réuni quatre fois.", frequentation: n === 3 ? 44 : 47, nouveaux: n === 3 ? 2 : 3, baptemes: n === 6 ? 1 : 0, echange: "Oui" }, le: addMois(s.planValideLe, n) + "T12:00:00", v: 1 });
    await st.put("suivi_rep", { id: "a" + st.uid(), structure: s.id, mois: n, kind: "acf", reponses: { date: addMois(s.planValideLe, n), mode: n === 3 ? "téléphone" : "visioconférence", presents: "Équipe ACF (fictif)", points: n === 3 ? "Encourager le démarrage de la formation des responsables." : "Soutenir le groupe de jeunes, relancer le devis de rénovation.", prochaine: "Point téléphonique", prochaine_date: addMois(s.planValideLe, n + 3) }, le: addMois(s.planValideLe, n) + "T14:00:00", v: 1 });
  }
}
async function ensure(s) {
  let ch = false; const demo = s.id === S.demo.structure.id;
  if (!s.plan) { s.plan = demo ? S.demo.structure.plan : []; ch = true; }
  if (!s.planValideLe && demo) { const d = new Date(); d.setMonth(d.getMonth() - 7); s.planValideLe = d.toISOString().slice(0, 10); ch = true; }
  if (!s.p2seed && demo) { await seed(s); s.p2seed = true; ch = true; }
  if (ch) { try { await st.put("structures", s); } catch (e) { /* lecture seule : on garde les valeurs en mémoire */ } }
  return s;
}

function badgeEch(n, s, nbM, resp, acf) {
  const d = addMois(s.planValideLe, n), ouvert = d <= auj();
  return h("div", { class: "ech" + (ouvert ? "" : " fut") }, h("h4", null, n + " mois"), h("div", { class: "dt" }, fr(d)),
    ouvert ? h("div", null, h("span", { class: "badge ok" }, nbM + " réponses"), " ", resp ? h("span", { class: "badge ok" }, "Responsable ✓") : h("span", { class: "badge alerte" }, "Responsable à faire")) : h("span", { class: "badge res" }, "À venir"),
    ouvert ? h("div", { class: "btns" },
      h("button", { class: "btn petit sec", onclick: () => A.copier(A.baseUrl() + "#/s/" + s.id + "/" + n, "Lien du suivi à " + n + " mois copié") }, "Lien pour les membres"),
      A.droit("suivi_resp") ? h("a", { class: "btn petit", href: "#/phase2/resp/" + n }, "Section responsable") : null,
      A.droit("suivi_acf") ? h("a", { class: "btn petit sec", href: "#/phase2/acf/" + n }, acf ? "Notes ACF ✓" : "Notes ACF") : null) : null);
}

async function vue(p1, p2) {
  const s = await ensure(A.structure);
  if (p1 === "resp" || p1 === "acf") return vueForm(p1, p2, s);
  const R = await st.find("suivi_rep", r => r.structure === s.id, s.id), E = S.suivi.echeancesMois, ouv = s.planValideLe ? E.filter(n => addMois(s.planValideLe, n) <= auj()) : [];
  const mem = n => R.filter(r => r.kind === "membre" && r.mois === n), get = (k, n) => R.find(r => r.kind === k && r.mois === n);
  const sel = E.includes(p1 ? +p1 : 0) ? +p1 : (ouv.filter(n => mem(n).length).pop() || E[0]);
  const plan = s.plan.map(a => a.titre);

  /* tableau d'avancement */
  const tabPlan = h("table", { class: "liste" }, h("tr", null, h("th", null, "Priorité du plan d'action"), ouv.map(n => h("th", null, n + " mois"))),
    plan.map(t => h("tr", null, h("td", null, t), ouv.map(n => { const a = (get("resp", n) || { reponses: { actions: {} } }).reponses.actions[t]; const ms = mem(n).map(r => r.reponses.avancement[t]).filter(x => x && x !== "je ne sais pas"); const c = {}; ms.forEach(x => c[x] = (c[x] || 0) + 1); const top = Object.entries(c).sort((x, y) => y[1] - x[1])[0];
      return h("td", null, a ? h("div", null, h("b", null, a.statut + (a.pct !== "" && a.pct != null ? " · " + a.pct + " %" : ""))) : h("div", { class: "fl" }, "—"), top ? h("div", { class: "fl" }, "Membres : " + top[0] + " (" + top[1] + "/" + ms.length + ")") : null); }))));
  /* évolution des signes */
  const M = {}; signes().forEach(g => M[g] = ouv.map(n => moy(mem(n).map(r => score(r.reponses.signes[g])).filter(x => x))));
  const tabSignes = h("table", { class: "liste" }, h("tr", null, h("th", null, "Signe de croissance"), ouv.map(n => h("th", null, n + " mois"))),
    signes().map(g => h("tr", null, h("td", null, g), M[g].map((m, i) => { const prev = i ? M[g][i - 1] : null, fl = m == null || prev == null ? "" : m > prev + .05 ? " ▲" : m < prev - .05 ? " ▼" : " ="; return h("td", { class: "chaud", style: m == null ? "" : "background:" + COLS[Math.round(m) - 1] }, m == null ? "—" : nomNiv(m) + " (" + m.toFixed(1).replace(".", ",") + ")" + fl); }))));
  const cv = h("canvas", { height: 360, role: "img", "aria-label": "Évolution des signes de croissance" });
  /* texte libre + obstacles */
  const libres = mem(sel).filter(r => r.reponses.encourage || r.reponses.freine || r.reponses.besoin);
  const resp = get("resp", sel), acf = get("acf", sel);
  const obs = resp ? plan.map(t => [t, resp.reponses.actions[t]]).filter(x => x[1] && (x[1].obstacle || x[1].aide)) : [];

  $app.replaceChildren(A.entete(), A.menu("phase2"), h("div", { class: "wrap" }, h("h2", { class: "t" }, "Suivi de la phase 2"), A.chantier("phase2"), 
    h("p", { class: "avert" }, "La phase 2 commence le jour où l'Église valide son plan d'action. Les échéances sont calculées à partir de cette date."),
    h("div", { class: "carte" }, h("b", null, "Plan d'action validé le : "), h("input", { class: "champ-i", style: "max-width:220px;display:inline-block", type: "date", value: s.planValideLe || "", disabled: !A.droit("suivi_acf"), onchange: async e => { s.planValideLe = e.target.value; await st.put("structures", s); A.toast("Date enregistrée"); vue(); } }),
      h("span", { class: "fl", style: "margin-left:10px" }, "Échéances de suivi : " + E.join(", ") + " mois")),
    s.planValideLe ? h("div", { class: "frise" }, E.map(n => badgeEch(n, s, mem(n).length, get("resp", n), get("acf", n)))) : h("p", { class: "avert" }, "Le plan d'action n'est pas encore validé : les dates des suivis seront calculées dès que vous aurez saisi sa date de validation ci-dessus."),
    ouv.length ? [h("h3", { class: "t" }, "Où en est le plan d'action ?"), h("div", { class: "carte", style: "overflow:auto" }, tabPlan),
      h("h3", { class: "t" }, "Évolution des 9 signes de croissance"), h("div", { class: "carte", style: "overflow:auto" }, h("p", { class: "fl" }, "Moyenne des réponses des membres. ▲ progrès · ▼ recul · = stable."), h("p", { class: "fl" }, "Les 9 signes et leurs quatre niveaux (de « Très fort » à « Très faible ») reprennent l'Annexe 5 de la Méthodologie visiteurs de l'Accompagnement fédératif." + (s.id === S.demo.structure.id ? " Dans cette démonstration, les réponses des membres sont fictives." : "")), tabSignes, cv),
      obs.length ? [h("h3", { class: "t" }, "Obstacles et aides souhaitées (" + sel + " mois)"), h("div", { class: "carte", style: "overflow:auto" }, h("table", { class: "liste" }, h("tr", null, h("th", null, "Priorité"), h("th", null, "Obstacle"), h("th", null, "Aide souhaitée"), h("th", null, "Nouvelle échéance")),
        obs.map(x => h("tr", null, h("td", null, x[0]), h("td", null, x[1].obstacle || "—"), h("td", null, x[1].aide || "—"), h("td", null, fr(x[1].echeance))))))] : null,
      resp ? h("div", { class: "carte" }, h("b", null, "Vie de l'Église (" + sel + " mois)"), h("p", null, resp.reponses.faits || ""), h("p", { class: "fl" }, "Fréquentation moyenne : " + (resp.reponses.frequentation ?? "—") + " · Nouvelles personnes : " + (resp.reponses.nouveaux ?? "—") + " · Baptêmes : " + (resp.reponses.baptemes ?? "—") + " · Échange souhaité avec l'ACF : " + (resp.reponses.echange || "—"))) : null,
      libres.length ? [h("h3", { class: "t" }, "Ce que disent les membres (" + sel + " mois)"), h("div", { class: "carte", style: "overflow:auto" }, h("table", { class: "liste" }, h("tr", null, h("th", null, "Nom"), h("th", null, "Encouragement"), h("th", null, "Frein"), h("th", null, "Besoin")),
        libres.map(r => h("tr", null, h("td", null, r.reponses.prenom + " " + r.reponses.nom), h("td", null, r.reponses.encourage || ""), h("td", null, r.reponses.freine || ""), h("td", null, r.reponses.besoin || "")))))] : null,
      A.droit("suivi_acf") && acf ? h("div", { class: "carte" }, h("b", null, "Notes de l'ACF (" + sel + " mois) — invisibles pour l'Église"), h("p", null, fr(acf.reponses.date) + " · " + acf.reponses.mode + " · " + (acf.reponses.presents || "")), h("p", null, acf.reponses.points || ""), h("p", { class: "fl" }, "Prochaine étape : " + (acf.reponses.prochaine || "—") + " (" + fr(acf.reponses.prochaine_date) + ")")) : null] : h("div", { class: "carte" }, "Aucune échéance n'est encore ouverte."),
    A.piedVersion()));
  if (ouv.length) new Chart(cv, { type: "bar", data: { labels: signes(), datasets: ouv.filter(n => mem(n).length).map((n, i) => ({ label: n + " mois", data: signes().map(g => +(M[g][ouv.indexOf(n)] || 0).toFixed(2)), backgroundColor: A.COUL[i] })) },
    options: { indexAxis: "y", animation: false, scales: { x: { min: 0, max: 4, ticks: { stepSize: 1, callback: v => v ? nomNiv(v) : "" } } }, plugins: { legend: { position: "bottom" } } } });
}

async function vueForm(kind, mois, s) {
  const need = kind === "resp" ? "suivi_resp" : "suivi_acf";
  if (!A.droit(need) || !S.suivi.echeancesMois.includes(mois)) { A.toast("Cette rubrique n'est pas dans vos droits"); location.hash = "#/phase2"; return; }
  const mid = kind === "resp" ? "suivi_responsable" : "suivi_acf", M = A.modele(mid);
  const ex = (await st.find("suivi_rep", r => r.structure === s.id && r.mois === mois && r.kind === kind, s.id))[0];
  const f = A.formulaire(mid, ex ? ex.reponses : null, async r => { await st.put("suivi_rep", { id: ex ? ex.id : "r" + st.uid(), structure: s.id, mois, kind, reponses: r, le: new Date().toISOString(), v: M.version }); A.toast("Enregistré"); location.hash = "#/phase2/" + mois; }, "Enregistrer");
  $app.replaceChildren(A.entete(), A.menu("phase2"), h("div", { class: "wrap" }, A.chantier("phase2"), h("h2", { class: "t" }, M.titre + " — " + mois + " mois"), M.intro ? h("p", { class: "avert" }, M.intro) : null, f, A.piedVersion()));
}

async function publique(sid, mois, token) {
  const s = await st.get("structures", sid); A.structure = s;
  if (!s || !S.suivi.echeancesMois.includes(mois)) { $app.replaceChildren(A.entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Lien introuvable"))); return; }
  await ensure(s); const M = A.modele("suivi_membres");
  const ex = token ? await st.byToken("suivi_rep", token, sid) : null;
  if (token && (!ex || ex.mois !== mois)) { $app.replaceChildren(A.entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Lien personnel introuvable"))); return; }
  const f = A.formulaire("suivi_membres", ex ? ex.reponses : null, async r => {
    const obj = ex ? Object.assign({}, ex, { reponses: r, modifieLe: new Date().toISOString() }) : (tk => ({ id: tk, token: tk, structure: sid, mois, kind: "membre", reponses: r, le: new Date().toISOString(), v: M.version }))(st.token());
    await st.put("suivi_rep", obj); const lien = A.baseUrl() + "#/s/" + sid + "/" + mois + "/" + obj.token;
    $app.replaceChildren(A.entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, ex ? "Corrections enregistrées" : "Merci, votre réponse est envoyée !"),
      h("div", { class: "carte" }, h("p", null, "Votre regard aide votre Église à avancer ensemble. Vous pouvez corriger vos réponses avec votre lien personnel. Gardez-le pour vous : il est secret."),
        h("div", { class: "msg" }, lien), h("p", null, h("button", { class: "btn", onclick: () => A.copier(lien, "Lien copié !") }, A.ic("lien", "bi"), "Copier mon lien personnel")))), A.piedVersion());
  }, ex ? "Enregistrer mes corrections" : "Envoyer");
  $app.replaceChildren(A.entete(), h("div", { class: "fiche" }, h("div", { class: "hero court" }, h("img", { src: "img/accueil-l.webp", alt: "" }),
    h("div", { class: "txt" }, h("div", { class: "sur" }, s.nom + " · suivi à " + mois + " mois"), h("h1", null, ex ? "Corriger ma réponse" : M.titre), h("p", null, "Environ 5 minutes."))), M.intro ? h("p", { class: "avert" }, M.intro) : null, f), A.piedVersion());
}
return { vue, publique };
})();
