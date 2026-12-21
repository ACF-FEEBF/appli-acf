/* Données de démonstration : Église FICTIVE du CHEMIN, noms inventés. Aucune donnée réelle. */
ACF.seed = async function () {
  const S = ACF.SETTINGS, st = ACF.store;
  const deja = await st.list("users");
  for (const u of S.demo.comptes) if (!deja.some(x => x.id === u.id)) await st.put("users", Object.assign({ structure: S.demo.structure.id }, u));   // comptes de démo ajoutés depuis : on les complète sur les anciennes données
  if (deja.length) return;
  for (const u of S.demo.comptes) await st.put("users", Object.assign({ structure: S.demo.structure.id }, u));
  await st.put("structures", Object.assign({ objectifPct: S.participation.objectifPct, attendues: S.demo.attendues, ouverte: true }, S.demo.structure));
  let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647, pick = a => a[Math.floor(rnd() * a.length)];
  const pren = ["Alice", "Bruno", "Camille", "Daniel", "Élise", "Fabien", "Gaëlle", "Hugo", "Irène", "Jonas", "Karine", "Louis", "Marion", "Noé", "Océane", "Paul", "Quentin", "Rachel", "Samuel", "Tiphaine", "Ugo", "Valérie", "William", "Yasmine", "Zoé", "Adrien", "Bénédicte", "Clément", "Delphine", "Étienne", "Florence", "Gabriel", "Hélène", "Isaac", "Judith", "Kévin", "Lucie", "Mathieu", "Nadège", "Olivier"];
  const noms = ["Martel", "Duval", "Lemaire", "Garnier", "Rousseau", "Perrin", "Colin", "Masson", "Leclerc", "Fontaine", "Giraud", "Bonnet", "Chevalier", "Roche", "Marchand", "Dupuis"];
  const M = S.modeles.fiche_individuelle, Q = {}; M.sections.forEach(x => x.questions.forEach(q => Q[q.id] = q));
  const poids = (opts, w) => { let t = w.reduce((a, b) => a + b, 0), r = rnd() * t; for (let i = 0; i < opts.length; i++) { r -= w[i]; if (r <= 0) return opts[i]; } return opts[0]; };
  const nb = 46, SERV = Q.services.options.filter(x => x !== "aucun"), COMP = Q.competences.options.filter(x => x !== "rien de spécial");
  for (let i = 0; i < nb; i++) {
    const naiss = Math.round(1940 + Math.pow(rnd(), 0.9) * 66), age = 2026 - naiss;
    const retr = age >= 65, jeune = age < 18, etu = !jeune && age < 26;
    const r = {
      nom: noms[i % noms.length], prenom: pren[i % pren.length], sexe: rnd() < 0.52 ? "Masculin" : "Féminin", naissance: naiss,
      statut: poids(Q.statut.options, [58, 38, 4]),
      secteur: retr || jeune ? "Sans activité" : pick(Q.secteur.options.slice(0, 11)),
      emploi: jeune ? "Ecolier, collégien, lycéen" : etu ? "Etudiant" : retr ? "Retraité" : pick(["Emploi à temps plein", "Emploi à temps plein", "Emploi à temps partiel", "Chomage", "Sans emploi ( mère ou père au foyer)"]),
      lieu: poids(Q.lieu.options, [3, 5, 9, 8, 4, 10, 28, 16, 12, 3]),
      services: rnd() < 0.4 ? ["aucun"] : Array.from(new Set([pick(SERV), pick(SERV), pick(SERV)].slice(0, 1 + Math.floor(rnd() * 3)))),
      engagement: jeune || age > 85 ? 1 : 1 + Math.floor(rnd() * 6), dispo: 1 + Math.floor(Math.pow(rnd(), 1.4) * 6),
      competences: rnd() < 0.4 ? ["rien de spécial"] : Array.from(new Set([pick(COMP), pick(COMP)])),
      temps_ext: rnd() < 0.6 ? 1 + Math.floor(rnd() * 6) : "", bapteme: rnd() < 0.7 ? Math.min(2025, naiss + 14 + Math.floor(rnd() * 40)) : ""
    };
    if (r.engagement !== 1 || r.services[0] !== "aucun") { if (r.services[0] === "aucun" && r.engagement > 1) r.engagement = 1; }
    if (i % 6 === 2) { r.secteur = ""; r.secteur_autre = pick(["Artisan d'art", "Fonctionnaire (eaux et forêts)", "Métiers du sport"]); }
    if (i % 9 === 4) { r.emploi = ""; r.emploi_autre = pick(["Service civique", "Congé parental"]); }
    if (i % 11 === 6) { r.lieu = ""; r.lieu_autre = pick(["27 km", "Ville voisine, 25 minutes en voiture"]); }
    if (i % 7 === 3) r.services_autre = pick(["Régie son et image", "Décoration des locaux", "Sécurité à la porte"]);
    if (i % 8 === 5) r.competences_autre = pick(["Piano et chant", "Anglais et espagnol", "Couture et cuisine"]);
    if (i % 4 === 1) r.benevolat = pick(["Trésorier d'une association locale", "Club de lecture", "Soutien scolaire bénévole"]);
    if (i === 5) r.naissance = 1890;                       // incohérence volontaire (démo des alertes)
    if (i === 9) { r.prenom = pren[3]; r.nom = noms[3]; }   // doublon volontaire
    if (i === 14) r.bapteme = r.naissance - 3;             // baptême avant la naissance
    await st.put("fiches", { id: "f" + i, structure: "chemin", token: st.uid() + st.uid(), reponses: r, le: new Date(Date.now() - (nb - i) * 86400000 * 0.9).toISOString() });
  }
  await st.put("fiches_eglise", { id: S.demo.structure.id, le: new Date().toISOString(), reponses: {
    foyers: 24, monoparentaux: 3, seules: 7, mineurs_hors_lien: 4,
    act_culte: "Environ 45 personnes en moyenne chaque dimanche.", act_repas: "Repas fraternel un dimanche par mois, une trentaine de personnes ; une sortie annuelle.",
    act_priere: "Une réunion par semaine, 8 personnes.", act_etude: "Une fois par mois, 12 personnes.", act_maison: "2 groupes, tous les 15 jours, 8 personnes par groupe.",
    act_dames: "Une fois par mois, 9 personnes.", act_hommes: "Pas de groupe pour le moment.", act_chorale: "Répétition hebdomadaire, 10 personnes.",
    act_garderie: "5 enfants de 0 à 3 ans.", act_ecole: "2 classes, 11 enfants.", act_ados: "Rencontre mensuelle, 4 ados.", act_jeunes: "Pas de groupe pour le moment.", act_formation: "Préparation au baptême à la demande.", act_autre: "Aucune.",
    ext_activites: ["parcours Alpha", "sorties, repas, fêtes"], ext_nouveaux: 6, implantation: "non", ext_social: ["vestiaire", "repas pour personnes en difficulté"],
    mib: ["informations régulièrement données", "offrande spéciale"], ebm: ["informations régulièrement données"],
    budget: 78000, repartition: "Pasteur 55 %, locaux 20 %, vie d'église 10 %, FEEBF 12 %, autre 3 %.", donateurs: 28, top2: 18, top4: 31, top6: 42, top10: 60,
    habitants: 52000, dynamisme: "stable", eglises_evang: 4 } });
};
