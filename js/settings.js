/* ===== RÉGLAGES : tout ce qui peut évoluer est ici, rien n'est codé en dur ailleurs ===== */
window.ACF = window.ACF || {};
ACF.SETTINGS = {
  app: { nom: "appli AcF", devise: "une équipe pour marcher ensemble", version: "1.6.12", versionAide: "2.2", versionBulles: "1.6.4",
         comite: "Accompagnement fédératif", federation: "Fédération des Églises Évangéliques Baptistes de France", logo: true },
  mode: "demo",                      // mode de départ ; la connexion réelle (Firebase) est proposée sur l'écran d'accueil
  firebase: {                         // configuration publique du projet Firebase (ce n'est pas un secret : la protection vient des règles de sécurité)
    config: { apiKey: "AIzaSyB14Isd3O5rf4WoQ85KhmA9Kw2ntweiDuM", authDomain: "appli-acf-feebf.firebaseapp.com", projectId: "appli-acf-feebf",
              storageBucket: "appli-acf-feebf.firebasestorage.app", messagingSenderId: "629954506032", appId: "1:629954506032:web:a821837c0e1c247468acf5" }
  },
  participation: { objectifPct: 80 },
  conservation: { moisParDefaut: 24, rappelJours: 30 },   // durée de conservation des fiches après la fin de la récolte : valeur à valider par l'AcF ; l'administrateur peut fixer une autre date pour chaque Église
  recolte: { rappelJours: 5, fuseau: "Europe/Paris" },     // récolte d'informations : rappel 5 jours avant la fin ; les dates se règlent par Église, dans Administration
  coherence: { naissanceMin: 1900, ageMinPourBapteme: 5, ageMinFiche: 8 },
  fiches: { tailleTexte: [100, 125, 150] },
  suivi: { echeancesMois: [3, 6, 9, 12, 15, 18, 21, 24] },          // phase 2
  menu: {                                                  // menu de gauche : rubriques (libellé, droit requis, icône) et groupes
    rubriques: { accueil: ["Accueil", null, "accueil"], suivi: ["Suivi des fiches", "suivi_fiches", "collecte"], resultats: ["Résultats", "analyse", "resultats"], eglise: ["Fiche Église", "fiche_eglise", "eglise"], phase2: ["Plan d'action", "suivi_phase2", "suivi"], parcours: ["Parcours des Églises", "suivi_acf", "boussole"], reglages: ["Réglages", "suivi_acf", "reglages"], admin: ["Administration", "administration", "admin"], guide: ["Mode d'emploi", null, "guide"] },
    groupes: [{ t: "Phase 1 · Données de l'Église", it: ["suivi", "resultats", "eglise"] }, { t: "Phase 2 · Suivi", it: ["phase2"] }, { t: "Équipe AcF", it: ["parcours", "reglages", "admin"] }]
  },
  bandeaux: { suivi: { f: "ban-recolte", pos: "30% 30%" }, resultats: { f: "ban-resultats", pos: "60% 30%" }, eglise: { f: "ban-eglise", pos: "45% 35%" }, phase2: { f: "ban-phase2", pos: "50% 45%" }, parcours: { f: "ban-parcours", pos: "35% 40%" }, reglages: { f: "ban-reglages", pos: "55% 50%" }, admin: { f: "ban-admin", pos: "50% 40%" }, guide: { f: "guide-l", pos: "78% 40%" } },   // photo en haut de chaque page (null = pas de photo)
  roles: {                                           // droits modifiables
    admin:       { nom: "Administrateur", salutation: "Bonjour {prenom} !", droits: ["lecture", "analyse", "documents", "administration", "suivi_fiches", "fiche_eglise", "suivi_phase2", "suivi_acf"] },
    equipe:      { nom: "Équipe AcF", salutation: "Bonjour à toute l'équipe AcF !", droits: ["lecture", "analyse", "documents", "suivi_fiches", "fiche_eglise", "suivi_phase2", "suivi_acf"] },
    responsable: { nom: "Responsable de l'Église", salutation: "Bonjour et merci de votre engagement !", droits: ["suivi_fiches", "fiche_eglise", "fiche_eglise_saisie", "suivi_phase2", "suivi_resp"] }
  },
  questionAttendus: { question: "Combien de personnes de votre Église vont remplir une fiche individuelle ?", aide: "Une estimation suffit. Ce nombre sert à calculer la participation, et vous pourrez le corriger à tout moment." },
  messageInvitation: "Chers amis, pour préparer l'accompagnement de notre Église, merci de remplir votre fiche individuelle : {lien}\nEnviron 5 minutes, sans compte ni mot de passe. Vos réponses sont confidentielles. Une seule fiche par personne.{periode} Merci !",
  messageRelance: "Bonjour à tous ! Pour préparer l'accompagnement de notre Église, il nous manque encore des fiches. Si vous ne l'avez pas encore fait, merci de remplir la vôtre : {lien}  (environ 5 minutes). Déjà {recues} fiches reçues sur {attendues} : objectif {objectif} %. Merci !",
  aide: {
    bulles: [
      { titre: "Besoin d'aide ? Je suis là !", texte: "Touchez ce point d'interrogation à tout moment : une aide courte s'affiche tout de suite. Pour le guide complet, utilisez « Mode d'emploi » dans le menu.", cible: ".btn-aide", nouveau: true },
      { titre: "Lire plus confortablement", texte: "Le bouton « A+ Texte » agrandit les caractères. Essayez-le !", cible: ".aplus" },
      { titre: "Accueil", texte: "Cliquez ici, ou sur le logo en haut à gauche, pour revenir à cet écran d'accueil à tout moment.", cible: "[data-rub=accueil]", pointe: "debut" },
      { rub: "suivi", icone: "collecte", titre: "Récolte des données de l'Église", texte: "Suivez l'arrivée des fiches des membres, relancez ceux qui n'ont pas répondu et traitez les alertes de cohérence.", cible: "[data-rub=suivi]", droit: "suivi_fiches", pointe: "debut" },
      { rub: "resultats", icone: "resultats", titre: "Résultats", texte: "Les graphiques de l'Église, avec leurs étiquettes « Tendance » ou « Résultat », l'export Excel et, selon vos droits, les documents PDF et Word à imprimer.", cible: "[data-rub=resultats]", droit: "analyse", pointe: "debut" },
      { rub: "eglise", icone: "eglise", titre: "Fiche Église", texte: "Les questions sur l'Église elle-même : foyers, activités, finances, environnement. Elles s'enregistrent étape par étape.", cible: "[data-rub=eglise]", droit: "fiche_eglise", pointe: "debut" },
      { rub: "phase2", icone: "suivi", titre: "Plan d'action (phase 2)", texte: "Après le plan d'action : un accompagnement qui se poursuit pour aider l'Église à mettre en œuvre son plan d'action (rythme et durée décidés d'un commun accord), avec l'avancement des priorités et l'évolution des signes de croissance.", cible: "[data-rub=phase2]", droit: "suivi_phase2", pointe: "debut" },
      { rub: "parcours", icone: "boussole", titre: "Parcours des Églises", texte: "L'historique, sans aucune donnée personnelle, de l'accompagnement de chaque Église : dates de la récolte, du plan d'action et des suivis, et durée totale.", cible: "[data-rub=parcours]", droit: "suivi_acf", pointe: "debut", nouveau: true },
      { rub: "reglages", icone: "reglages", titre: "Réglages", texte: "La durée du suivi, les rappels, la durée de conservation des données et l'objectif de participation : ils valent pour toutes les Églises.", cible: "[data-rub=reglages]", droit: "suivi_acf", pointe: "debut", nouveau: true },
      { rub: "admin", icone: "admin", titre: "Administration", texte: "Créez les comptes et choisissez leurs droits, consultez la trace des corrections.", cible: "[data-rub=admin]", droit: "administration", pointe: "debut" },
      { titre: "Votre mode d'emploi", texte: "Un guide pas à pas, avec des images, rédigé pour votre type de compte. Lisez-le quand vous voulez, imprimez-le ou téléchargez-le en PDF ou en Word.", cible: "[data-rub=guide]", pointe: "debut", nouveau: true },
      { titre: "Installer l'appli", texte: "Installez l'appli sur votre téléphone, votre tablette ou votre ordinateur : elle s'ouvre comme une application et se met à jour toute seule. Cliquez ici pour la marche à suivre selon votre appareil.", cible: "#carte-installer" },
      { titre: "Se déconnecter", texte: "Pensez à vous déconnecter en fin de séance, surtout sur un ordinateur partagé.", cible: "[data-rub=deconnexion]" }
    ],
    faq: [
      { q: "J'ai oublié mon mot de passe", r: "Sur l'écran de connexion, saisissez votre adresse e-mail puis cliquez sur « Mot de passe oublié ? ». Vous recevez un message pour en choisir un nouveau (regardez dans les courriers indésirables). Si rien n'arrive, écrivez à l'administrateur." },
      { q: "Je suis connecté(e) mais je ne vois rien", r: "Votre compte existe, mais l'administrateur doit encore vous donner vos droits. Écrivez-lui en indiquant l'adresse e-mail utilisée." },
      { q: "Qui voit mes réponses ?", r: "Seules les personnes de l'équipe d'accompagnement qui y ont droit. Les fiches sont nominatives et confidentielles." },
      { q: "Puis-je corriger une réponse ?", r: "Oui. Utilisez le lien personnel que vous avez reçu après l'envoi de votre fiche." },
      { q: "Je suis très jeune ou très âgé(e) : que faire pour l'engagement ?", r: "Mettez 1 si vous ne pouvez pas vous engager dans un service." },
      { q: "Comment installer l'appli sur mon téléphone ou mon ordinateur ?", r: "Depuis l'écran d'accueil, ouvrez la carte « Installer l'appli » : la marche à suivre s'adapte à votre appareil (Android, iPhone, iPad, Windows, Mac)." },
      { q: "Combien de temps faut-il ?", r: "Environ 5 minutes. Rien n'est enregistré tant que vous n'avez pas appuyé sur « Envoyer »." }
    ]
  },
  /* ---- Modèles de formulaires : libellés relus mot pour mot dans les formulaires Google actuels (21/12/2026) ---- */
  modeles: {
    fiche_individuelle: { titre: "Fiche individuelle", version: 1,
      intro: "Pour les familles, merci de remplir un formulaire par personne vivant au foyer.",
      sections: [
      { titre: "Vous", questions: [
        { id: "nom", type: "texte", label: "Nom", obligatoire: true },
        { id: "prenom", type: "texte", label: "Prénom", obligatoire: true },
        { id: "sexe", type: "choix_unique", label: "Sexe", options: ["Masculin", "Féminin"], obligatoire: true, graph: "resultat" },
        { id: "naissance", type: "annee", label: "Année de naissance", aide: "Ne mettre que l'année de naissance", obligatoire: true, graph: "tranches_age" },
        { id: "statut", type: "choix_unique", label: "Statut", aide: "Être membre de l'Église signifie être sur la liste officielle votée en AG ; toute autre personne (de 0 à 99 ans) a le statut d'ami(e). Choisir dans la liste ci-dessous.", options: ["Membre", "Ami(e) de l'église", "Je ne sais pas"], obligatoire: true, graph: "resultat" }
      ]},
      { titre: "Votre vie professionnelle", questions: [
        { id: "secteur", type: "choix_unique", label: "Secteur d'activité", autre: true, obligatoire: true, graph: "tendance", autreLabel: "Autre secteur d'activité",
          options: ["Santé", "Enseignement", "Batiment", "Agriculture", "Restauration", "Informatique", "Gestion-Management-Direction", "Finances-comptabilité", "Social (assitante sociale, éducateur..)", "Service (assistante maternelle, aide à la personne, maison de retraite..)", "Travailleur indépendant", "Sans activité"] },
        { id: "emploi", type: "choix_unique", label: "Emploi", autre: true, obligatoire: true, graph: "tendance",
          options: ["Emploi à temps plein", "Emploi à temps partiel", "Chomage", "Sans emploi ( mère ou père au foyer)", "Retraité", "Etudiant", "Travail en week end", "Ecolier, collégien, lycéen", "Travail de nuit"] },
        { id: "lieu", type: "choix_unique", label: "Lieu d'habitation situé à :", aide: "À quelle distance du lieu de culte se trouve votre lieu d'habitation. Répondre soit en distance, soit en temps.", autre: true, obligatoire: true, graph: "tendance", autreLabel: "Autre lieu d'habitation",
          options: ["à moins d'un kilomètre (km)", "de 1 à 2 km", "de 2 à 5 km", "plus de 5 km", "moins de 5 minutes (mn)", "de 5 à 10 mn", "environ 1/4 d'heure (h)", "environ 30 min", "plus de 30 min", "plus de une heure"] }
      ]},
      { titre: "Dans votre Église", questions: [
        { id: "services", type: "choix_multiple", label: "Service dans l'Église : ce que vous faites actuellement (plusieurs réponses possibles).", aide: "Si très jeunes ou trop âgés, cocher « aucun ».", autre: true, exclusif: "aucun", obligatoire: true, graph: "tendance", autreLabel: "Autre service dans l'Église, si vous n'avez pas trouvé dans la liste ci-dessus",
          options: ["garderie", "enseignement des enfants", "enseignement des ados, jeunes", "ménage", "prédication", "enseignement en étude biblique", "présidence de culte", "conducteur de louange", "accompagnement musical au culte", "chorale", "entretien des locaux", "enseignement dans un groupe de maison", "accueil d'un groupe de maison", "la prière", "évangélisation (stand au marché, distribution de tracts, etc.)", "action sociale (ABEJ, ...)", "accompagnement à la personne", "hospitalité, visites", "aucun"] },
        { id: "engagement", type: "echelle", label: "Degré d'engagement actuel dans un ou plusieurs services dans l'Église", min: 1, max: 6, labelMin: "pas engagé(e)", labelMax: "très engagé(e)", aide: "Si très jeunes ou trop âgés, mettre 1.", obligatoire: true, graph: "tendance" },
        { id: "dispo", type: "echelle", label: "Disponibilité restante pour un engagement dans l'Église", min: 1, max: 6, labelMin: "non disponible", labelMax: "très disponible", aide: "Si très jeunes ou trop âgés, mettre 1.", obligatoire: true, graph: "tendance" },
        { id: "competences", type: "choix_multiple", label: "Compétence et/ou formation en", autre: true, exclusif: "rien de spécial", obligatoire: true, graph: "tendance", autreLabel: "Autre compétence et/ou formation (vous pouvez aussi signaler l'instrument musical que vous maîtrisez, ou les instruments)",
          options: ["musique", "théologie", "biblique", "danse / théâtre", "comptabilité", "bricolage", "enseignement des enfants (AEE par ex)", "BAFA / BAFD", "informatique / traitement de texte", "rien de spécial"] }
      ]},
      { titre: "En dehors de l'Église", questions: [
        { id: "benevolat", type: "texte_long", label: "Engagement(s) bénévole(s) extérieur(s) à l'Église" },
        { id: "temps_ext", type: "echelle", label: "Temps consacré à cet engagement extérieur", min: 1, max: 6, labelMin: "peu", labelMax: "beaucoup", graph: "tendance" },
        { id: "bapteme", type: "annee", label: "Année de baptême", aide: "Laissez vide si vous n'êtes pas baptisé(e)." }
      ]}
    ]},
    fiche_eglise: { titre: "Fiche Église", version: 1,
      intro: "Le pasteur (voire un ou deux membres du conseil) remplit cette fiche « Église » à partir des fiches individuelles recueillies, et toutes autres sources d'informations utiles.",
      note: "Libellés repris des 34 questions de la fiche Église actuelle. Regroupement en rubriques proposé pour la lecture à l'écran.",
      sections: [
      { titre: "Foyers et personnes", questions: [
        { id: "foyers", type: "nombre", label: "Combien de foyers", obligatoire: true },
        { id: "monoparentaux", type: "nombre", label: "Combien de foyers monoparentaux", obligatoire: true },
        { id: "seules", type: "nombre", label: "Combien de personnes seules", obligatoire: true },
        { id: "mineurs_hors_lien", type: "nombre", label: "Combien de mineurs dont les parents n'ont pas de lien avec l'Église", obligatoire: true }
      ]},
      { titre: "Les activités de l'Église", questions: [
        { id: "act_culte", type: "texte_long", label: "Activités de l'Église : le culte", aide: "Nombre de personnes présentes en moyenne à chaque culte. Ajoutez un commentaire si nécessaire.", obligatoire: true },
        { id: "act_repas", type: "texte_long", label: "Activités de l'Église : repas fraternel, fêtes, sorties...", aide: "Types de rencontres, fréquence et nombre de personnes présentes.", obligatoire: true },
        { id: "act_priere", type: "texte_long", label: "Activités de l'Église : réunion de prière", aide: "Nombre de réunions, fréquence et nombre de personnes par réunion.", obligatoire: true },
        { id: "act_etude", type: "texte_long", label: "Activités de l'Église : groupe d'étude biblique (accent sur l'enseignement)", aide: "Fréquence et nombre de personnes.", obligatoire: true },
        { id: "act_maison", type: "texte_long", label: "Activités de l'Église : groupes de maison (accent sur le partage)", aide: "Nombre de groupes, fréquence et nombre de personnes par groupe, découpage type de la rencontre, ...", obligatoire: true },
        { id: "act_dames", type: "texte_long", label: "Activités de l'Église : groupe de dames", aide: "Fréquence, nombre de personnes.", obligatoire: true },
        { id: "act_hommes", type: "texte_long", label: "Activités de l'Église : groupe d'hommes", aide: "Fréquence et nombre de personnes.", obligatoire: true },
        { id: "act_chorale", type: "texte_long", label: "Activités de l'Église : chorale", aide: "Fréquence et nombre de personnes.", obligatoire: true },
        { id: "act_garderie", type: "texte_long", label: "Activités de l'Église : garderie", aide: "Nombre d'enfants 0-3 ans (comparez avec le nombre total recensé).", obligatoire: true },
        { id: "act_ecole", type: "texte_long", label: "Activités de l'Église : école du dimanche", aide: "Nombre de classes, nombre d'enfants 4-13 ans (comparez avec le nombre total recensé).", obligatoire: true },
        { id: "act_ados", type: "texte_long", label: "Activités de l'Église : groupe d'ados", aide: "Types d'activités, nombre d'ados (comparez avec le nombre total recensé).", obligatoire: true },
        { id: "act_jeunes", type: "texte_long", label: "Activités de l'Église : groupe de jeunes", aide: "Types d'activités, nombre de jeunes (comparez avec le nombre total recensé).", obligatoire: true },
        { id: "act_formation", type: "texte_long", label: "Activités de l'Église : la formation (cours bibliques, préparation au baptême, ...)", aide: "Fréquence, nombre de personnes.", obligatoire: true },
        { id: "act_autre", type: "texte_long", label: "Activités de l'Église : autre", obligatoire: true }
      ]},
      { titre: "Vers l'extérieur et la mission", questions: [
        { id: "ext_activites", type: "choix_multiple", label: "Activités en direction de l'extérieur", aide: "Plusieurs réponses possibles.", autre: true, obligatoire: true,
          options: ["parcours Alpha", "séries de réunions saisonnières", "concerts / spectacles / conférences", "émissions de radio", "distribution de tracts, porte-à-porte", "site internet / forum", "café-bar", "sorties, repas, fêtes", "prisons, hôpitaux, maisons de retraite", "culte festif"] },
        { id: "ext_nouveaux", type: "nombre", label: "Combien de personnes se sont-elles rajoutées à l'Église dans les 3 dernières années, par conversion, suite aux actions d'évangélisation", obligatoire: true },
        { id: "implantation", type: "choix_unique", label: "Avez-vous un projet d'implantation d'Église", options: ["oui", "non"], obligatoire: true, graph: "resultat" },
        { id: "ext_social", type: "choix_multiple", label: "Activités en direction de l'extérieur : actions sociales", aide: "Plusieurs réponses possibles.", autre: true, obligatoire: true,
          options: ["permanence d'écoute, aide aux sans papiers", "repas pour personnes en difficulté", "banque alimentaire", "vestiaire", "soutien scolaire"] },
        { id: "mib", type: "choix_multiple", label: "Activités en direction de la Mission Intérieure Baptiste (MIB)", aide: "Plusieurs réponses possibles.", autre: true, obligatoire: true,
          options: ["informations régulièrement données", "venue d'un missionnaire", "offrande spéciale"] },
        { id: "ebm", type: "choix_multiple", label: "Activités en direction de la Mission Baptiste Européenne (EBM)", aide: "Plusieurs réponses possibles.", autre: true, obligatoire: true,
          options: ["informations régulièrement données", "nouvelles affichées", "offrande(s) spéciale(s)", "venue d'un missionnaire EBM pour une présentation du travail", "l'église soutient-elle ses propres missionnaires ou travaille-t-elle avec d'autres missions"] }
      ]},
      { titre: "Finances", questions: [
        { id: "budget", type: "nombre", label: "Finances : budget annuel", aide: "Indiquer la somme votée en AG.", obligatoire: true },
        { id: "repartition", type: "texte_long", label: "Finances : répartition du budget", aide: "Pourcentage du budget consacré à : rémunération du pasteur, locaux, vie d'église, FEEBF (participations fédératives, MIB, EBM, offrande vocation), autre.", obligatoire: true },
        { id: "donateurs", type: "nombre", label: "Finances : donateurs", aide: "Nombre de reçus fiscaux." },
        { id: "top2", type: "nombre", label: "Comment sont réparties les ressources financières de l'Église : les 2 premières valeurs couvrent quel % du budget", aide: "Commencer par trier les reçus fiscaux par ordre décroissant de montant.", obligatoire: true },
        { id: "top4", type: "nombre", label: "Les 4 premières valeurs couvrent quel % du budget", obligatoire: true },
        { id: "top6", type: "nombre", label: "Les 6 premières valeurs couvrent quel % du budget", obligatoire: true },
        { id: "top10", type: "nombre", label: "Les 10 premières valeurs couvrent quel % du budget", obligatoire: true }
      ]},
      { titre: "Votre environnement", questions: [
        { id: "habitants", type: "nombre", label: "Nombre d'habitants dans la ville ou dans la zone de présence de l'Église", obligatoire: true },
        { id: "dynamisme", type: "choix_unique", label: "Dynamisme économique local", aide: "Choisir dans la liste ci-dessous.", options: ["en développement", "stable", "en déclin"], obligatoire: true, graph: "resultat" },
        { id: "eglises_evang", type: "nombre", label: "Nombre d'Églises évangéliques dans le secteur", obligatoire: true }
      ]}
    ]}
  },
  /* ---- Installation sur les appareils et mises à jour (marche à suivre affichée dans l'appli) ---- */
  installation: {
    intro: "L'appli s'installe en quelques secondes, sans boutique d'applications. Elle s'ouvre ensuite comme une application, avec son icône, et se met à jour toute seule.",
    plateformes: [
      { id: "android", titre: "Android (téléphone ou tablette)", etapes: ["Ouvrez le site avec Chrome.", "Touchez le menu ⋮ en haut à droite.", "Touchez « Installer l'application » (ou « Ajouter à l'écran d'accueil »).", "Confirmez avec « Installer ». L'icône apparaît sur votre écran d'accueil."], note: "Avec Samsung Internet : menu ☰, puis « Ajouter la page à », puis « Écran d'accueil »." },
      { id: "ios", titre: "iPhone et iPad", etapes: ["Ouvrez le site avec Safari.", "Touchez le bouton Partager (un carré avec une flèche vers le haut).", "Faites défiler et touchez « Sur l'écran d'accueil ».", "Touchez « Ajouter » en haut à droite. L'icône apparaît sur votre écran d'accueil."], note: "Selon la version d'iOS, d'autres navigateurs proposent aussi « Sur l'écran d'accueil » dans leur menu Partager. Safari reste le plus sûr." },
      { id: "windows", titre: "Ordinateur Windows ou Chromebook (Chrome ou Edge)", etapes: ["Ouvrez le site avec Chrome ou Edge.", "Cliquez sur l'icône « Installer » à droite de la barre d'adresse (un écran avec une flèche).", "Si vous ne la voyez pas : sous Chrome, menu ⋮ puis « Enregistrer et partager » puis « Installer… » ; sous Edge, menu ⋯ puis « Applications » puis « Installer ce site en tant qu'application ».", "Confirmez. L'appli s'ouvre dans sa propre fenêtre."] },
      { id: "mac", titre: "Mac (Safari, Chrome ou Edge)", etapes: ["Avec Chrome ou Edge : même marche à suivre que sur Windows.", "Avec Safari : menu « Fichier » puis « Ajouter au Dock », puis « Ajouter »."], note: "Safari demande une version récente (Safari 17 ou plus, macOS Sonoma)." },
      { id: "autre", titre: "Autre navigateur (Firefox…)", etapes: ["Firefox sur ordinateur ne permet pas d'installer l'appli : utilisez Chrome ou Edge, ou ajoutez simplement le site à vos favoris.", "Sur Android, Firefox propose « Installer » dans son menu ⋮."] }
    ],
    maj: {
      titre: "Mises à jour",
      texte: "Les mises à jour sont automatiques. À l'ouverture de l'appli, si une nouvelle version est disponible, un bandeau vous propose d'actualiser en un clic. Vous n'avez rien à réinstaller.",
      cacheTitre: "Si l'ancienne version s'affiche encore (rare)",
      cache: ["Fermez complètement l'appli, puis rouvrez-la.", "Sur ordinateur : appuyez sur Ctrl + F5 (Cmd + Maj + R sur Mac).", "Android : Réglages > Applications > Chrome > Stockage > Vider le cache.", "iPhone et iPad : Réglages > Safari (ou Réglages > Apps > Safari) > Avancé > Données de sites web, puis supprimez celles du site. Ou retirez l'icône et réinstallez l'appli.", "Ordinateur : Ctrl + Maj + Suppr, puis cochez « Images et fichiers en cache »."],
      precaution: "En mode démonstration, vider les données du site efface les fiches fictives de votre appareil, sans conséquence. Quand l'outil sera ouvert aux Églises, les données seront sur le serveur et ne seront pas effacées.",
      exigence: "Quand une version exige vraiment ce vidage, l'administrateur vous l'indique dans son message de mise à jour."
    }
  },
  /* Pages en construction : un bandeau jaune à traitillés rouges s'affiche sur ces rubriques (clé = nom de la rubrique) */
  chantiers: { phase2: "Page en construction : à travailler, compléter et valider par l'équipe de l'AcF. Les textes, questions et échéances sont une base de départ ; les données sont fictives." },
  /* ---- Phase 2 : suivi tous les 3 mois pendant 24 mois (base générique, à valider avec l'ACF) ---- */
  suivi: { echeancesMois: [3, 6, 9, 12, 15, 18, 21, 24], niveauxSignes: ["Très fort", "Fort", "Faible", "Très faible"], statutsActions: ["pas commencée", "en cours", "réalisée", "abandonnée"] },
  modeles_suivi: {
    suivi_membres: { titre: "Suivi de l'Église", version: 1, intro: "Quelques minutes pour dire où en est votre Église depuis sa journée d'Église.", sections: [
      { titre: "Vous", questions: [
        { id: "nom", type: "texte", label: "Nom", obligatoire: true }, { id: "prenom", type: "texte", label: "Prénom", obligatoire: true } ] },
      { titre: "Le plan d'action", questions: [
        { id: "avancement", type: "grille", lignes: "plan", niveaux: ["pas commencé", "démarré", "bien avancé", "réalisé", "je ne sais pas"], label: "Pour chaque priorité du plan d'action : « Où en est l'Église, selon vous ? »", obligatoire: true } ] },
      { titre: "Les signes de croissance", questions: [
        { id: "signes", type: "grille", niveaux: ["Très fort", "Fort", "Faible", "Très faible"], label: "Aujourd'hui, comment évaluez-vous chacun de ces signes de croissance dans votre Église ?", obligatoire: true,
          lignes: ["Une spiritualité vivante", "Une direction efficace", "Formation de disciples", "Une vision claire et revendiquée", "Un culte « intégral »", "Un authentique amour fraternel", "L'évangélisation", "Engagement dans la société", "Ouvert au changement"] } ] },
      { titre: "Votre regard", questions: [
        { id: "encourage", type: "texte_long", label: "Qu'est-ce qui vous encourage le plus depuis la journée d'Église ?" },
        { id: "freine", type: "texte_long", label: "Qu'est-ce qui vous freine ou vous préoccupe ?" },
        { id: "besoin", type: "texte_long", label: "De quoi l'Église a-t-elle le plus besoin maintenant ?" } ] } ] },
    suivi_responsable: { titre: "Section du responsable", version: 1, intro: "Faites le point sur l'avancement du plan d'action, puis donnez quelques repères sur la vie de l'Église.", sections: [
      { titre: "Avancement du plan d'action", questions: [ { id: "actions", type: "actions_plan", label: "Pour chaque priorité du plan d'action", obligatoire: true } ] },
      { titre: "Vie de l'Église", questions: [
        { id: "faits", type: "texte_long", label: "Faits marquants depuis la dernière échéance" },
        { id: "frequentation", type: "nombre", label: "Fréquentation moyenne au culte" },
        { id: "nouveaux", type: "nombre", label: "Personnes nouvelles depuis la dernière échéance" },
        { id: "baptemes", type: "nombre", label: "Baptêmes depuis la dernière échéance" },
        { id: "echange", type: "choix_unique", label: "Souhaitez-vous un échange avec l'ACF ?", options: ["Oui", "Pas pour l'instant"], obligatoire: true } ] } ] },
    suivi_acf: { titre: "Notes de l'ACF", version: 1, intro: "Visible uniquement des comptes de l'ACF. Le compte rendu de séance reste en dehors de l'outil.", sections: [
      { titre: "Échange avec l'Église", questions: [
        { id: "date", type: "date", label: "Date de l'échange", obligatoire: true },
        { id: "mode", type: "choix_unique", label: "Mode", options: ["téléphone", "visioconférence", "visite sur place"], obligatoire: true },
        { id: "presents", type: "texte", label: "Membre(s) de l'ACF présent(s)" },
        { id: "points", type: "texte_long", label: "Points d'attention" },
        { id: "prochaine", type: "texte", label: "Prochaine étape" },
        { id: "prochaine_date", type: "date", label: "Date de la prochaine étape" } ] } ] }
  },
  demo: {
    structure: { id: "chemin", nom: "Église du CHEMIN (fictive)", feebf: true, plan: [ { id: "p1", titre: "Renforcer l'accueil des nouveaux venus" }, { id: "p2", titre: "Mettre en place un groupe de jeunes" }, { id: "p3", titre: "Former de nouveaux responsables de groupe de maison" }, { id: "p4", titre: "Rénover la salle de réunion" }, { id: "p5", titre: "Organiser une action d'évangélisation chaque année" } ] },
    comptes: [
      { id: "u-admin", nom: "Philippe PEM", role: "admin" },
      { id: "u-equipe", nom: "Équipe AcF", role: "equipe" },
      { id: "u-resp", nom: "Responsable CHEMIN (démo)", role: "responsable" }
    ],
    attendues: 52
  }
};

/* Nombre de fiches attendues : la réponse du responsable de l'Église prime sur le chiffre saisi par l'équipe. */
ACF.attendus = x => (x && (x.attenduesResp || x.attendues)) || 0;
