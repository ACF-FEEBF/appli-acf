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
const baseUrl = () => location.origin + location.pathname;

/* ---------- récolte d'informations : dates de début et de fin, fermeture automatique, bandeaux ---------- */
const FUSEAU = S.recolte.fuseau;
const ymdParis = (d) => new Intl.DateTimeFormat("en-CA", { timeZone: FUSEAU, year: "numeric", month: "2-digit", day: "2-digit" }).format(d || new Date());
const nbJours = (a, b) => { const A = a.split("-").map(Number), B = b.split("-").map(Number); return Math.round((Date.UTC(B[0], B[1] - 1, B[2]) - Date.UTC(A[0], A[1] - 1, A[2])) / 864e5); };
const jourSuivant = ymd => { const A = ymd.split("-").map(Number), d = new Date(Date.UTC(A[0], A[1] - 1, A[2] + 1)); return d.toISOString().slice(0, 10); };
const dateLongue = ymd => ymd ? new Date(ymd + "T12:00:00Z").toLocaleDateString("fr-FR", { weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).replace(/(^|\s)1 (?=[a-zéèû])/, "$11er ") : "";
const dateCourte = ymd => ymd ? new Date(ymd + "T12:00:00Z").toLocaleDateString("fr-FR", { day: "numeric", month: "long", timeZone: "UTC" }).replace(/(^|\s)1 (?=[a-zéèû])/, "$11er ") : "";
function minuitParis(ymd) {                                    // instant (ms) du minuit de cette date à Paris, heure d'été comprise
  const A = ymd.split("-").map(Number), t = Date.UTC(A[0], A[1] - 1, A[2]);
  const dec = ms => { const o = {}; new Intl.DateTimeFormat("en-US", { timeZone: FUSEAU, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", second: "2-digit" }).formatToParts(new Date(ms)).forEach(x => o[x.type] = x.value); return Date.UTC(+o.year, o.month - 1, +o.day, +o.hour, +o.minute, +o.second) - ms; };
  let ms = t - dec(t); ms = t - dec(ms); return ms; }
function recolteTs(x) { return { debut: x && x.recolteDebut ? minuitParis(x.recolteDebut) : null, fin: x && x.recolteFin ? minuitParis(jourSuivant(x.recolteFin)) : null }; }   // la fin est « exclusive » : la récolte se ferme au minuit qui suit le dernier jour
function recolte(x, auj) {
  auj = auj || ymdParis(); const d = x && x.recolteDebut || "", f = x && x.recolteFin || "";
  if (!d && !f) return { etat: "libre" };
  const etat = f && auj > f ? "fermee" : d && auj < d ? "avenir" : "ouverte";
  const pr = x.recolteProlongee || null;
  return { etat, debut: d, fin: f, reste: f ? nbJours(auj, f) : null, avant: d ? nbJours(auj, d) : null, depuis: f ? nbJours(f, auj) : null, prolong: pr && f && pr.ancienne && f > pr.ancienne ? pr : null }; }
function bandeauxRecolte(x) {                                    // bandeaux affichés à chaque ouverture de l'appli (Églises, équipe, administrateur, membres)
  const r = recolte(x), B = [], mot = "récolte d'informations", bn = (cls, ico, titre, txt) => h("div", { class: "bn " + cls, role: "status" }, pico(ico), h("div", null, h("b", null, titre), txt));
  if (r.etat === "libre") return null;
  if (r.etat === "avenir") B.push(bn("avenir", "calendrier", "La " + mot + " commence " + (r.avant === 1 ? "demain" : r.avant <= S.recolte.rappelJours ? "dans " + r.avant + " jours" : "bientôt"), "Elle ouvrira le " + dateLongue(r.debut) + (r.fin ? " et se terminera le " + dateLongue(r.fin) + "." : ".")));
  if (r.etat === "ouverte") {
    if (r.prolong) B.push(bn("prolong", "reveil", "La " + mot + " est prolongée", "Nouvelle date limite : " + dateLongue(r.fin) + " (au lieu du " + dateLongue(r.prolong.ancienne) + "). Il est encore temps de remplir votre fiche."));
    if (r.fin && r.reste <= S.recolte.rappelJours) B.push(bn("alerte", "sablier", r.reste === 0 ? "Dernier jour de la " + mot + " !" : "Plus que " + r.reste + " jour" + (r.reste > 1 ? "s" : "") + " pour la " + mot + " !", "Elle se termine le " + dateLongue(r.fin) + " (dernier jour). Après cette date, il ne sera plus possible de remplir de nouvelle fiche."));
    else if (!r.prolong) B.push(bn("ok", "nuage", "La " + mot + " est ouverte", (r.debut ? "Depuis le " + dateLongue(r.debut) : "En cours") + (r.fin ? ", jusqu'au " + dateLongue(r.fin) + " (dernier jour)." : ".")));
  }
  if (r.etat === "fermee") B.push(bn("fin", "archives", "La " + mot + " est terminée", "Elle s'est achevée le " + dateLongue(r.fin) + ". Il n'est plus possible de remplir de nouvelle fiche."));
  return h("div", { class: "bandeaux" }, B); }
function pastilleRecolte(x) {
  const r = recolte(x), P = { libre: ["ok", "Ouverte"], ouverte: ["ok", "Ouverte"], avenir: ["avenir", "À venir"], fermee: ["ferme", "Fermée"] }[r.etat];
  const sous = r.etat === "libre" ? "sans date limite" : r.etat === "avenir" ? (r.avant === 1 ? "ouvre demain" : "ouvre dans " + r.avant + " jours") : r.etat === "fermee" ? "depuis le " + dateCourte(jourSuivant(r.fin)) : !r.fin ? "" : r.reste === 0 ? "se ferme ce soir" : "se ferme dans " + r.reste + " jour" + (r.reste > 1 ? "s" : "");
  return h("div", null, h("span", { class: "etat " + P[0] }, h("i"), P[1]), h("div", { class: "petit-gris" }, sous)); }


/* ---------- sauvegarde avant fermeture, conservation des données ---------- */
const ajouteMois = (ymd, n) => { const A = ymd.split("-").map(Number), t = new Date(Date.UTC(A[0], A[1] - 1 + n, A[2])); if (t.getUTCDate() !== A[2]) t.setUTCDate(0); return t.toISOString().slice(0, 10); };
function conservation(x, auj) {                                  // date jusqu'à laquelle les fiches sont gardées : fixée par l'administrateur, sinon fin de récolte + durée par défaut (réglages)
  auj = auj || ymdParis(); if (x.donneesSupprimeesLe) return { etat: "supprimee", le: x.donneesSupprimeesLe };
  const fs = Math.max.apply(null, S.suivi.echeancesMois), base = x.planValideLe ? "suivi" : "recolte", fin = x.conservationFin || (x.planValideLe ? ajouteMois(x.planValideLe, fs) : x.recolteFin ? ajouteMois(x.recolteFin, S.conservation.moisParDefaut) : ""); if (!fin) return { etat: "aucune" };
  const reste = nbJours(auj, fin); return { etat: reste < 0 ? "echue" : reste <= S.conservation.rappelJours ? "proche" : "ok", fin, reste, parDefaut: !x.conservationFin, base }; }
function rappelSauvegarde(x) {                                   // équipe et administrateur : penser à exporter les réponses avant la fermeture (ou juste après)
  if (!x || !droit("documents")) return null; const r = recolte(x);
  const bientot = r.etat === "ouverte" && r.fin && r.reste <= S.recolte.rappelJours, apres = r.etat === "fermee" && r.depuis <= 30;
  if ((!bientot && !apres) || localStorage.getItem("acf:sauv:" + x.id + ":" + (x.recolteFin || ""))) return null;
  return h("div", { class: "bandeaux" }, h("div", { class: "bn alerte", role: "status" }, pico("usb"),
    h("div", null, h("b", null, "Pensez à sauvegarder les réponses"), bientot ? "La récolte d'informations se termine bientôt : faites une copie Excel des réponses reçues. " : "La récolte d'informations est terminée : gardez une copie Excel des réponses. ",
      h("button", { class: "btn petit", style: "margin-top:8px", onclick: async () => { exporter(await st.find("fiches", f => f.structure === x.id, x.id), x); route(); } }, ic("excel", "bi"), "Sauvegarder maintenant (Excel)")))); }
async function alerteConservation() {                            // administrateur : les fiches d'une Église arrivent au terme de leur durée de conservation
  if (!session || session.role !== "admin") return null;
  const L = (session.mode === "demo" ? [structure] : await st.list("structures")).filter(Boolean), B = [];
  L.forEach(x => { const c = conservation(x); if (c.etat !== "proche" && c.etat !== "echue") return;
    B.push(h("div", { class: "bn " + (c.etat === "echue" ? "fin" : "alerte"), role: "status" }, pico("bouclier"),
      h("div", null, h("b", null, (c.etat === "echue" ? "Durée de conservation dépassée : " : "Conservation des données bientôt échue : ") + x.nom),
        c.etat === "echue" ? "Les fiches devaient être supprimées le " + dateLongue(c.fin) + ". " : "Les fiches seront à supprimer le " + dateLongue(c.fin) + " (dans " + c.reste + " jour" + (c.reste > 1 ? "s" : "") + "). ", h("a", { class: "lien", href: "#/admin" }, "Ouvrir l'Administration")))); });
  return B.length ? h("div", { class: "bandeaux" }, B) : null; }

/* ---------- en-tête ---------- */
function entete(titreAide) {
  const logo = structure && structure.feebf !== false, lien = session && !/^#\/(f|s)\//.test(location.hash);
  return h("div", { class: "top" },
    h(lien ? "a" : "div", { class: "brand", href: lien ? "#/accueil" : null, title: lien ? "Retour à l'accueil" : null, "aria-label": lien ? "Retour à l'accueil" : null },
      logo ? h("img", { class: "lg", src: "img/logo-blanc.png", alt: "FEEBF" }) : null,
      h("div", { class: "marque" }, S.app.nom, h("small", null, S.app.devise))), h("div", { class: "sp" }),
    structure ? (session && session.mode === "fb" && session.role !== "responsable" ? h("a", { class: "pastille", href: "#/eglises", title: "Changer d'Église" }, structure.nom + " ▾") : h("span", { class: "pastille" }, structure.nom)) : null,
    h("button", { class: "btn-theme", "aria-label": ACFTheme.libelle(), title: ACFTheme.libelle(), onclick: e => { ACFTheme.suivant(); e.currentTarget.textContent = ACFTheme.icone(); e.currentTarget.title = e.currentTarget.ariaLabel = ACFTheme.libelle(); window.dispatchEvent(new Event("hashchange")); } }, ACFTheme.icone()),
    h("button", { class: "aplus", onclick: () => { tailleIdx = (tailleIdx + 1) % S.fiches.tailleTexte.length; localStorage.setItem("acf:taille", tailleIdx); document.documentElement.style.fontSize = S.fiches.tailleTexte[tailleIdx] + "%"; } }, "A+ Texte"),
    h("button", { class: "btn-aide", "aria-label": "Aide", onclick: aide }, "?"));
}
const pico = n => h("span", { class: "pi", "aria-hidden": "true" }, /^[a-z]+$/.test(n) ? h("img", { class: "pic", src: "img/ic-" + n + ".png", alt: "" }) : n);
const ic = (n, c) => h("img", { class: c || "ic", src: "img/ic-" + n + ".png", alt: "", "aria-hidden": "true" });
function ban(rub) { const b = S.bandeaux && S.bandeaux[rub]; return b ? h("div", { class: "gban" }, h("img", { src: "img/" + b.f + ".webp", alt: "", style: "object-position:" + (b.pos || "50% 40%") })) : null; }
function menu(actif) {
  document.body.classList.add("mb");
  const D = S.menu.rubriques, ok = k => !D[k][1] || droit(D[k][1]);
  const G = S.menu.groupes.map(g => ({ t: g.t, it: g.it.filter(ok) })).filter(g => g.it.length);
  const lien = k => h("a", { href: "#/" + k, "data-rub": k, class: actif === k ? "on" : "" }, ic(D[k][2], "ni"), D[k][0]);
  const deco = h("a", { href: "#/login", "data-rub": "deconnexion", onclick: async e => { e.preventDefault(); const reel = session && session.mode === "fb"; sessionStorage.removeItem("acf:session"); sessionStorage.removeItem("acf:struct"); if (reel) await ACF.fb.signOut(); location.hash = "#/login"; } }, ic("deconnexion", "ni"), "Se déconnecter");
  const nav = h("nav", { class: "nav nav-b", "aria-label": "Menu principal" }, lien("accueil"), G.map(g => [h("div", { class: "gh" }, g.t), g.it.map(lien)]), h("div", { class: "gh" }, "Aide"), lien("guide"), h("div", { class: "sp" }), deco);
  const btn = h("button", { class: "menu-btn", "aria-expanded": "false", onclick: () => { const o = wrap.classList.toggle("ouvert"); btn.setAttribute("aria-expanded", o ? "true" : "false"); } }, h("span", { class: "mb-i", "aria-hidden": "true" }, "☰"), " Menu", D[actif] ? h("span", { class: "mb-r" }, " · " + D[actif][0]) : null);
  const POS = "acf:tabbar"; const pos = () => { try { return localStorage.getItem(POS) === "haut" ? "haut" : "bas"; } catch (e) { return "bas"; } };
  const poser = () => document.documentElement.classList.toggle("tb-haut", pos() === "haut");
  poser();
  const fermer = () => { wrap.classList.remove("ouvert"); btn.setAttribute("aria-expanded", "false"); mbtn.setAttribute("aria-expanded", "false"); };
  const onglets = ["accueil", "suivi", ok("resultats") ? "resultats" : "eglise", "phase2"].filter((k, n, a) => D[k] && ok(k) && a.indexOf(k) === n);
  const court = { accueil: "Accueil", suivi: "Fiches", resultats: "Résultats", eglise: "Fiche Église", phase2: "Plan d'action" };
  const mbtn = h("button", { class: "tab tab-menu", type: "button", "aria-expanded": "false", "aria-label": "Ouvrir le menu complet", onclick: () => { const o = wrap.classList.toggle("ouvert"); mbtn.setAttribute("aria-expanded", o ? "true" : "false"); btn.setAttribute("aria-expanded", o ? "true" : "false"); } }, h("span", { class: "tab-i", "aria-hidden": "true" }, "☰"), h("span", { class: "tab-t" }, "Menu"));
  const tabbar = h("nav", { class: "tabbar", "aria-label": "Barre de navigation rapide" },
    onglets.map(k => h("a", { class: "tab" + (actif === k ? " on" : ""), href: "#/" + k, "aria-current": actif === k ? "page" : null, onclick: fermer }, ic(D[k][2], "tab-ic"), h("span", { class: "tab-t" }, court[k] || D[k][0]))), mbtn);
  const place = h("a", { href: "#", class: "nav-place", onclick: e => { e.preventDefault(); try { localStorage.setItem(POS, pos() === "bas" ? "haut" : "bas"); } catch (x) { } poser(); e.currentTarget.lastChild.textContent = pos() === "bas" ? "Placer la barre en haut" : "Placer la barre en bas"; } }, h("span", { class: "ni", "aria-hidden": "true" }, "⇅"), h("span", null, pos() === "bas" ? "Placer la barre en haut" : "Placer la barre en bas"));
  nav.insertBefore(place, nav.querySelector(".sp"));
  document.title = (D[actif] ? D[actif][0] + " · " : "") + S.app.nom;
  const wrap = h("div", { class: "navwrap" }, btn, nav, tabbar); return wrap;
}
function piedVersion() { return session && session.role === "admin" && st.mode === "fb" ? h("div", { class: "version" }, "outil v" + S.app.version + " · aide v" + S.app.versionAide) : h("div", { class: "version" }, " "); }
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
  const cle = "acf:tour:" + session.id, cleV = "acf:tourv:" + session.id, vue = localStorage.getItem(cle), vv = localStorage.getItem(cleV);
  const maj = !force && vue && vv !== S.app.versionBulles;                       // visite déjà faite : on ne montre que les nouveautés
  if (!force && vue && !maj) return; let i = 0;
  const B = S.aide.bulles.filter(b => (!maj || b.nouveau) && (!b.droit || droit(b.droit)) && (!b.cible || document.querySelector(b.cible)));
  if (!B.length) { localStorage.setItem(cleV, S.app.versionBulles); return; }
  const voile = h("div", { class: "voile2" }), anneau = h("div", { class: "anneau" }); document.body.append(voile, anneau);
  const page = location.hash, quitter = () => { if (location.hash === page) return; removeEventListener("hashchange", quitter); voile.remove(); anneau.remove(); document.querySelectorAll(".bulle2").forEach(x => x.remove()); };   // changement de page : on ferme la visite, elle reviendra à l'accueil
  addEventListener("hashchange", quitter);
  const fin = () => { document.querySelectorAll(".navwrap").forEach(x => x.classList.remove("ouvert")); voile.remove(); anneau.remove(); document.querySelectorAll(".bulle2").forEach(x => x.remove()); localStorage.setItem(cle, "1"); localStorage.setItem(cleV, S.app.versionBulles); };
  const montrer = () => { document.querySelectorAll(".bulle2").forEach(x => x.remove()); if (i >= B.length) return fin();
    const b = B[i], cib = b.cible && document.querySelector(b.cible); const nw = document.querySelector(".navwrap"); if (nw) nw.classList.toggle("ouvert", !!(cib && nw.contains(cib)) && getComputedStyle(nw.querySelector(".tabbar")).display !== "none"); if (cib) cib.scrollIntoView({ block: "nearest" });
    const fl = h("div", { class: "fleche" });
    const bu = h("div", { class: "bulle2" }, fl, (maj ? h("div", { class: "nouv" }, "Nouveau") : null), h("h4", null, b.titre), h("p", null, b.texte),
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
  const entrerDemo = u => { sessionStorage.setItem("acf:session", u.id); location.hash = "#/accueil"; };
  const em = h("input", { class: "champ-i", type: "email", id: "cx-mail", placeholder: "Adresse e-mail", autocomplete: "username", inputmode: "email", "aria-label": "Adresse e-mail" });
  const pw = h("input", { class: "champ-i", type: "password", id: "cx-pw", placeholder: "Mot de passe", autocomplete: "current-password", "aria-label": "Mot de passe" });
  const err = h("div", { class: "err", role: "alert" }), info = h("div", { class: "msg", style: "display:none" });
  const bt = h("button", { class: "btn", type: "submit" }, "Se connecter");
  const IC = { voir: '<path d="M10 12a2 2 0 1 0 4 0a2 2 0 0 0 -4 0"/><path d="M21 12c-2.4 4 -5.4 6 -9 6c-3.6 0 -6.6 -2 -9 -6c2.4 -4 5.4 -6 9 -6c3.6 0 6.6 2 9 6"/>',
    cacher: '<path d="M10.585 10.587a2 2 0 0 0 2.829 2.828"/><path d="M16.681 16.673a8.717 8.717 0 0 1 -4.681 1.327c-3.6 0 -6.6 -2 -9 -6c1.272 -2.12 2.712 -3.678 4.32 -4.674m2.86 -1.146a9.055 9.055 0 0 1 1.82 -.18c3.6 0 6.6 2 9 6c-.666 1.11 -1.379 2.067 -2.138 2.87"/><path d="M3 3l18 18"/>' };
  const svg = k => '<svg viewBox="0 0 24 24" width="24" height="24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + IC[k] + '</svg>';
  const ico = h("span", { class: "mdp-i", html: svg("voir") }), mot = h("span", { class: "mdp-t" }, "Afficher");
  const voir = h("button", { type: "button", class: "mdp-b", "aria-label": "Afficher le mot de passe", "aria-pressed": "false", onclick: () => { const v = pw.type === "password"; pw.type = v ? "text" : "password"; ico.innerHTML = svg(v ? "cacher" : "voir"); mot.textContent = v ? "Masquer" : "Afficher"; voir.setAttribute("aria-label", v ? "Masquer le mot de passe" : "Afficher le mot de passe"); voir.setAttribute("aria-pressed", v ? "true" : "false"); pw.focus(); } }, ico, mot);
  const champPw = h("div", { class: "mdp" }, pw, voir);
  [em, pw].forEach(x => x.addEventListener("input", () => { err.textContent = ""; }));
  const entrer = async ev => { ev.preventDefault(); err.textContent = ""; info.style.display = "none";
    if (!em.value.trim() || !pw.value) { err.textContent = "Saisissez votre adresse e-mail et votre mot de passe."; return; }
    bt.disabled = true; bt.textContent = "Connexion…";
    try { await ACF.fb.signIn(em.value, pw.value); sessionStorage.removeItem("acf:session"); sessionStorage.removeItem("acf:struct"); pw.value = ""; if (location.hash === "#/accueil") route(); else location.hash = "#/accueil"; }
    catch (e) { err.textContent = ACF.fb.erreur(e); bt.disabled = false; bt.textContent = "Se connecter"; } };
  const oubli = async ev => { ev.preventDefault(); err.textContent = "";
    if (!em.value.trim()) { err.textContent = "Saisissez d'abord votre adresse e-mail ci-dessus."; em.focus(); return; }
    try { await ACF.fb.reset(em.value); } catch (e) { if (e && (e.code === "auth/invalid-email" || e.code === "auth/network-request-failed")) { err.textContent = ACF.fb.erreur(e); return; } }
    info.textContent = "Si cette adresse correspond à un compte, un message vient d'être envoyé pour choisir un nouveau mot de passe. Pensez à regarder dans les courriers indésirables."; info.style.display = ""; };
  $app.replaceChildren(h("div", { class: "top" }, h("img", { class: "lg", src: "img/logo-blanc.png", alt: "FEEBF" }),
    h("div", { class: "marque" }, S.app.nom, h("small", null, S.app.devise)), h("div", { class: "sp" }),
    h("button", { class: "btn-aide", onclick: aide, "aria-label": "Aide" }, "?")),
    h("div", { class: "wrap" }, h("div", { class: "fond" }, h("picture", { class: "ph" }, h("source", { media: "(max-width:760px)", srcset: "img/login-tel.webp" }), h("img", { src: "img/login-port.webp", alt: "" })),
      h("div", { class: "log", id: "log-boite" }, h("img", { class: "logo-t", src: "img/logo-turquoise.png", alt: "" }),
        h("h1", { html: "Bienvenue sur<br>l'" + S.app.nom }), h("div", { class: "devise" }, S.app.devise),
        h("div", { class: "sous" }, "Connexion à l'outil"),
        h("form", { class: "carte-ident", onsubmit: entrer }, em, champPw, err, bt, h("a", { class: "lien", href: "#", onclick: oubli, style: "display:block;margin-top:10px" }, "Mot de passe oublié ?"), info),
        h("div", { class: "sous", style: "margin-top:18px" }, "Ou essayez la démonstration (Église fictive, données inventées)"),
        h("div", { class: "profils-gros" }, prenoms.map(u => h("button", { class: "btn", type: "button", onclick: () => entrerDemo(u) }, S.roles[u.role].nom))),
        h("button", { class: "cta", type: "button", onclick: () => { const f = $app.querySelector(".fond"); f.classList.add("ouvert"); $app.querySelector("#log-boite").classList.add("ouvert"); setTimeout(() => em.focus(), 50); } }, "Se connecter"),
        h("a", { class: "cta2", href: "#", onclick: ev => { ev.preventDefault(); $app.querySelector("#log-boite").classList.add("ouvert", "demo-ouverte"); $app.querySelector(".fond").classList.add("ouvert"); } }, "Essayer la démonstration"),
        h("div", { class: "signa" }, S.app.comite + " · " + S.app.federation))),
      h("div", { class: "version" }, " ")));
}
function vueSansDroits(s, texte) {
  $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Votre compte n'a pas encore de droits"),
    h("div", { class: "carte" }, h("p", null, texte || ("Vous êtes bien connecté·e avec " + (s.email || "votre adresse") + ", mais l'administrateur ne vous a pas encore ouvert l'accès à l'outil. Écrivez-lui pour qu'il règle vos droits.")),
      h("p", null, h("button", { class: "btn", onclick: async () => { await ACF.fb.signOut(); location.hash = "#/login"; } }, "Se déconnecter")))));
}
async function vueEglises() {
  const L = (await st.list("structures")).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  $app.replaceChildren(entete(), menu("eglises"), h("div", { class: "wrap" }, h("h2", { class: "t" }, "Quelle Église accompagnée ?"),
    L.length ? h("div", { class: "accgrid" }, L.map(x => h("a", { class: "acc p-eglise", href: "#/accueil", onclick: () => sessionStorage.setItem("acf:struct", x.id) }, h("span", { class: "ico" }, ic("eglise", "ico-i")), h("b", null, x.nom), h("span", { class: "d" }, x.adresse || ""))))
      : h("div", { class: "carte" }, h("p", null, "Aucune Église n'est encore enregistrée."), droit("administration") ? h("p", null, h("a", { class: "btn petit", href: "#/admin" }, "Créer une Église dans l'administration")) : h("p", null, "Demandez à l'administrateur d'en créer une.")), piedVersion()));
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

function formulaire(mid, init, onSend, libelle, cleBrouillon) {
  const M = modele(mid), steps = M.sections, all = []; let cur = 0; const r0 = Object.assign({}, init || {});
  const KB = cleBrouillon ? "acf:brouillon:" + cleBrouillon : null; let repris = false, touche = false, tmr, bqi = 0;      // brouillon : gardé sur l'appareil, jamais envoyé avant le clic final
  if (KB) { try { const b = JSON.parse(localStorage.getItem(KB) || "null"); if (b && b.r) { Object.assign(r0, b.r); cur = Math.min(b.step || 0, steps.length - 1); bqi = b.qi || 0; repris = true; } } catch (e) { } }
  const zone = h("div"), prog = h("div", { class: "etapes" }); const barre = h("div", { class: "barre" }, h("i"));
  const secs = steps.map(sec => sec.questions.map(q => { const c = champ(q, r0[q.id], r0[q.id + "_autre"]); all.push(c); return c; }));
  const pas = matchMedia("(max-width:600px)").matches;      // téléphone : une question par écran
  const pages = []; steps.forEach((sec, si) => { if (pas) secs[si].forEach((c, qi) => pages.push({ si, qi, qs: [c] })); else pages.push({ si, qi: 0, qs: secs[si] }); });
  cur = Math.max(0, pages.findIndex(x => x.si === cur && x.qi === (pas ? Math.min(bqi, secs[cur].length - 1) : 0)));
  const suivant = () => { if (verifier(pages[cur].qs)) { cur++; afficher(); scrollTo(0, 0); } };
  function afficher() { const pg = pages[cur], der = cur === pages.length - 1;
    zone.replaceChildren(pas ? h("div", { class: "kick" }, steps[pg.si].titre) : h("h3", { class: "t" }, steps[pg.si].titre), ...pg.qs.map(c => c.el),
      h("div", { class: "nav-fiche" }, cur > 0 ? h("button", { class: "btn sec", onclick: () => { cur--; afficher(); scrollTo(0, 0); } }, "← Retour") : h("span"),
        !der ? h("button", { class: "btn", onclick: suivant }, "Suivant →") : h("button", { class: "btn vert", onclick: () => { if (verifier(pg.qs)) Promise.resolve(onSend(lire(all))).then(() => { if (KB) localStorage.removeItem(KB); }); else toast("Une question attend votre réponse"); } }, libelle || "Envoyer")));
    document.body.classList.toggle("q-focus", pas && cur > 0); prog.replaceChildren((pas ? "Question " : "Étape ") + (cur + 1) + " sur " + pages.length, barre); barre.firstChild.style.width = ((cur + 1) / pages.length * 100) + "%"; if (touche) garder(); if (pas) { const f = zone.querySelector("input[type=text],input[type=number],textarea"); if (f && cur > 0) f.focus({ preventScroll: true }); } }
  const garder = () => { if (!KB) return; try { localStorage.setItem(KB, JSON.stringify({ r: lire(all), step: pages[cur].si, qi: pages[cur].qi, le: Date.now() })); } catch (e) { } };
  const info = KB ? h("div", { class: "brouillon", role: "note" }, pico("usb"),
    h("div", null, repris ? [h("b", null, "Brouillon retrouvé. "), "Vous reprenez là où vous vous étiez arrêté(e). "] : null, "Vos réponses sont gardées automatiquement ", h("b", null, "sur cet appareil"), " pendant que vous écrivez. Pour les retrouver plus tard, rouvrez ce même lien sur ", h("b", null, "le même téléphone ou ordinateur"), ". Elles ne sont envoyées qu'au clic final."),
    repris ? h("button", { class: "btn petit sec", onclick: () => { if (confirm("Effacer ce brouillon et recommencer à zéro ?")) { localStorage.removeItem(KB); route(); } } }, "Effacer et recommencer") : null) : null;
  const racine = h("div", null, info, prog, zone);
  const noter = () => { touche = true; clearTimeout(tmr); tmr = setTimeout(garder, 500); };
  racine.addEventListener("input", noter); racine.addEventListener("change", noter);
  if (pas) {
    racine.addEventListener("keydown", e => { if (e.key === "Enter" && e.target.matches("input[type=text],input[type=number],input[type=date]")) { e.preventDefault(); if (cur < pages.length - 1) suivant(); } });
    racine.addEventListener("change", e => { const q = pages[cur].qs[0].q; if (e.target.type === "radio" && cur < pages.length - 1 && q.type !== "grille" && q.type !== "actions_plan" && q.type !== "choix_multiple" && !q.autre) setTimeout(() => { if (document.body.contains(e.target)) suivant(); }, 320); });
  }
  afficher(); return racine;
}
const css_etapes = document.createElement("style"); css_etapes.textContent = "body.q-focus .fiche>.hero,body.q-focus .fiche>.avert,body.q-focus .brouillon{display:none}.kick{font-weight:800;letter-spacing:.06em;text-transform:uppercase;font-size:.8rem;color:var(--indigo2);margin:14px 4px 4px}@media(max-width:600px){.fiche .q>.lab,.fiche .q>label{font-size:1.25rem}.fiche .q{min-height:30vh}}.etapes{display:flex;gap:10px;align-items:center;margin:14px 4px 6px;font-weight:800;color:var(--nuit2)}.barre{flex:1;height:14px;background:#fff;border-radius:99px;box-shadow:inset 0 0 0 2px var(--ligne);overflow:hidden}.barre i{display:block;height:100%;border-radius:99px;background:linear-gradient(90deg,#FF8FB1,#F59E42)}"; document.head.append(css_etapes);

/* ---------- fiche membre (publique) ---------- */
async function vueFiche(sid, token) {
  structure = await st.get("structures", sid);
  if (!structure) { $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Lien introuvable"), h("p", null, "Ce lien ne correspond à aucune Église. Demandez-le à votre responsable."))); return; }
  const exist = token ? await st.byToken("fiches", token, sid) : null;
  if (token && !exist) { $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Lien personnel introuvable"))); return; }
  const rc = recolte(structure);                                              // une nouvelle fiche n'est possible que pendant la récolte ; la correction par lien personnel reste toujours possible
  if (!exist && (rc.etat === "fermee" || rc.etat === "avenir")) {
    const fer = rc.etat === "fermee";
    $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("div", { class: "carte", style: "text-align:center;padding:26px 20px" }, h("div", { style: "font-size:2.4rem", "aria-hidden": "true" }, fer ? "⛔" : "📅"),
      h("h2", { class: "t", style: "margin:6px 0" }, fer ? "La récolte d'informations est terminée" : "La récolte d'informations n'a pas encore commencé"),
      h("p", null, fer ? "La fiche de l'Église " : "La fiche de l'Église ", h("b", null, structure.nom), fer ? " ne peut plus être remplie depuis le " + dateLongue(jourSuivant(rc.fin)) + "." : " pourra être remplie à partir du " + dateLongue(rc.debut) + "."),
      h("p", null, fer ? "Si vous avez un empêchement, contactez le responsable de votre Église." : "Revenez à cette date avec le même lien."))));
    return; }
  const f = formulaire("fiche_individuelle", exist ? exist.reponses : null, async r => {
    const nom = (r.prenom + " " + r.nom).trim();
    const obj = exist ? Object.assign({}, exist, { reponses: r, modifieLe: new Date().toISOString() }) : (tk => ({ id: tk, structure: sid, token: tk, reponses: r, le: new Date().toISOString() }))(st.token());
    await st.put("fiches", obj, exist ? nom + " (lien personnel)" : nom); merci(obj, !!exist);
  }, exist ? "Enregistrer mes corrections" : "Envoyer ma fiche", exist ? null : "fiche:" + sid);
  $app.replaceChildren(entete(), h("div", { class: "fiche" }, bandeauxRecolte(structure), h("div", { class: "hero court" }, h("img", { src: "img/accueil-l.webp", alt: "" }),
    h("div", { class: "txt" }, h("div", { class: "sur" }, structure.nom + " est accompagnée"), h("h1", null, exist ? "Corriger ma fiche" : "Faisons connaissance"), h("p", null, "Quelques questions simples. Environ 5 minutes."))), modele("fiche_individuelle").intro ? h("p", { class: "avert" }, modele("fiche_individuelle").intro) : null, f), piedVersion());
}
function merci(obj, corr) {
  const lien = baseUrl() + "#/f/" + obj.structure + "/" + obj.token;
  $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, corr ? "Corrections enregistrées" : "Merci, votre fiche est envoyée !"),
    h("div", { class: "carte" }, h("p", null, "Vous pouvez à tout moment corriger vos réponses avec votre lien personnel. Gardez-le pour vous : il est secret."),
      h("div", { class: "msg" }, lien), h("p", null, h("button", { class: "btn", onclick: () => copier(lien, "Lien copié !") }, ic("lien", "bi"), "Copier mon lien personnel")))), piedVersion());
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
/* Question posée au responsable : sa réponse fait foi, et il peut la corriger à tout moment. */
function carteAttendus() {
  const Q = S.questionAttendus, deja = !!structure.attenduesResp;
  const ch = h("input", { id: "nb-attendus", class: "champ-i", type: "number", min: 1, max: 2000, inputmode: "numeric", value: ACF.attendus(structure) || "", "aria-describedby": "aide-attendus" });
  return h("form", { class: "carte attendus", onsubmit: async e => { e.preventDefault(); const n = Math.round(+ch.value);
      if (!(n >= 1 && n <= 2000)) return toast("Indiquez un nombre entre 1 et 2000");
      try { await st.patch("structures", structure.id, { attenduesResp: n }); } catch (err) { return toast("Enregistrement impossible. Vérifiez la connexion et réessayez."); }
      structure.attenduesResp = n; toast("Merci, c'est enregistré : " + n + (n > 1 ? " personnes" : " personne")); vueSuivi(); } },
    h("label", { for: "nb-attendus" }, Q.question), h("p", { id: "aide-attendus", class: "petit-gris" }, Q.aide),
    h("div", { class: "ligne" }, ch, h("button", { class: "btn petit", type: "submit" }, "Enregistrer")),
    h("p", { class: "nb-etat" + (deja ? " ok" : "") }, deja ? "✓ Nombre enregistré par le responsable de l'Église." : structure.attendues ? "Chiffre proposé par l'équipe AcF : confirmez-le ou corrigez-le, puis enregistrez." : ""));
}

function nomResp(users, sid) {
  const beau = t => String(t || "").trim().toLowerCase().replace(/(^|[\s'-])(\p{L})/gu, (m, a, b) => a + b.toUpperCase());
  const L = users.filter(u => u.role === "responsable" && (u.structures || []).includes(sid)).map(u => (beau(u.prenom) + " " + beau(u.nom)).trim()).filter(Boolean);
  return L.length ? L.join(" ou ") : "le responsable";
}

async function vueSuivi() {
  const fiches = (await st.find("fiches", f => f.structure === structure.id, structure.id)).sort((a, b) => b.le.localeCompare(a.le));
  const att = ACF.attendus(structure), pct = att ? Math.round(fiches.length / att * 100) : 0, obj = structure.objectifPct, al = alertes(fiches);
  const lienFiche = baseUrl() + "#/f/" + structure.id;
  const nf = fiches.length, modele_ = nf === 0 ? S.messageInvitation : nf === 1 ? S.messageRelance.replace("fiches reçues sur", "fiche reçue sur") : S.messageRelance;
  const msg = modele_.replace("{lien}", lienFiche).replace("{recues}", fiches.length).replace("{attendues}", att).replace("{objectif}", obj).replace("{periode}", structure.recolteFin ? " La récolte d'informations se termine le " + dateLongue(structure.recolteFin) + "." : "");
  const alertIds = new Set(al.map(a => a.f.id));
  $app.replaceChildren(entete(), menu("suivi"), h("div", { class: "wrap" }, ban("suivi"), bandeauxRecolte(structure), rappelSauvegarde(structure), h("h2", { class: "t" }, "Suivi des fiches"),
    h("p", null, h("a", { class: "lien", href: "docs/3-gestes-responsable.pdf", target: "_blank", rel: "noopener" }, "Besoin d'aide ? Les 3 gestes (PDF, 1 page)")),
    session.role === "responsable" ? carteAttendus() : null,
    h("div", { class: "cartes4" }, h("div", { class: "kpi a" }, h("b", null, String(fiches.length)), h("span", null, fiches.length > 1 ? "fiches reçues" : "fiche reçue")), h("div", { class: "kpi b" }, h("b", null, att + ""), h("span", null, "personnes attendues")),
      h("div", { class: "kpi c" }, h("b", null, pct + " %"), h("span", null, "de participation")), h("div", { class: "kpi d" }, h("b", null, String(al.length)), h("span", null, "alertes à voir"))),
    (att > 0 && fiches.length >= att ? setTimeout(fete, 400) : 0, null), h("div", { class: "carte" }, h("b", null, "Objectif de participation : " + obj + " %"), h("div", { class: "jauge" }, h("i", { style: "width:" + Math.min(100, pct) + "%" }), h("div", { class: "obj", style: "left:" + obj + "%" })),
      pct >= obj ? h("span", { class: "badge ok" }, "Objectif atteint, bravo !") : h("span", { class: "badge alerte" }, "Encore " + (Math.ceil(att * obj / 100) - fiches.length) + (Math.ceil(att * obj / 100) - fiches.length > 1 ? " fiches" : " fiche") + " pour atteindre l'objectif")),
    h("h3", { class: "t" }, nf === 0 ? "Inviter les membres" : "Relancer"), h("div", { class: "carte" }, h("p", null, "Message prêt à copier pour WhatsApp, SMS ou e-mail :"), h("div", { class: "msg" }, msg),
      h("p", { style: "margin-top:12px;display:flex;gap:10px;flex-wrap:wrap" }, h("a", { class: "btn petit wa", href: "https://wa.me/?text=" + encodeURIComponent(msg), target: "_blank", rel: "noopener" }, ic("envoyer", "bi"), "Envoyer par WhatsApp"), h("button", { class: "btn petit sec", onclick: () => copier(msg, "Message copié !") }, ic("copier", "bi"), "Copier le message"), h("button", { class: "btn petit sec", onclick: () => copier(lienFiche, "Lien copié !") }, ic("lien", "bi"), "Copier le lien de la fiche"), h("button", { class: "btn petit sec", onclick: () => location.hash = "#/affiche" }, ic("imprimer", "bi"), "Affiche à imprimer (QR code)"))),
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
  const fiches = await st.find("fiches", f => f.structure === structure.id, structure.id); const grafs = [];
  $app.replaceChildren(entete(), menu("resultats"), h("div", { class: "wrap" }, ban("resultats"), h("h2", { class: "t" }, "Résultats graphiques"),
    h("p", { class: "avert" }, "« Tendance » : répartition à interpréter. « Résultat » : simple décompte. Basé sur " + fiches.length + " fiches reçues sur " + ACF.attendus(structure) + " attendues."),
    h("div", { class: "carte", style: "display:flex;gap:10px;flex-wrap:wrap" }, h("button", { class: "btn petit vert", onclick: () => exporter(fiches) }, ic("excel", "bi"), "Exporter les réponses brutes (Excel)"),
      droit("documents") ? [h("button", { class: "btn petit", onclick: () => ACF.docs.pdfResultats() }, ic("pdf", "bi"), "PDF Résultats graphiques"), h("button", { class: "btn petit", onclick: () => ACF.docs.wordEglise() }, ic("word", "bi"), "Word Fiche Église (2 colonnes)"), h("button", { class: "btn petit", onclick: () => ACF.docs.wordAutres() }, ic("word", "bi"), "Word Liste des « autres » réponses")] : null),
    h("div", { class: "grafs", id: "g" }), piedVersion()));
  const g = document.getElementById("g");
  questions("fiche_individuelle").filter(q => q.graph && q.graph !== "tranches_age" || q.graph === "tranches_age").forEach(q => {
    const c = comptages(fiches, q), horiz = graphConfig(q, c).horiz, cv = h("canvas", { height: horiz ? c.lab.length * 26 + 40 : 220, role: "img", "aria-label": q.label });
    const typeBadge = q.graph === "resultat" ? ["res", "Résultat"] : ["tend", "Tendance"];
    g.append(h("div", { class: "graf" }, h("h4", null, q.label.replace(/\s*\(plusieurs.*\)/, "")), h("div", { class: "sub" }, h("span", { class: "badge " + typeBadge[0] }, typeBadge[1]), q.type === "echelle" ? "  " + q.min + " = " + q.labelMin + " · " + q.max + " = " + q.labelMax : ""), cv));
    new Chart(cv, graphConfig(q, c).cfg);
  });
}
function exporter(fiches, x) {
  x = x || structure;
  const Q = questions("fiche_individuelle"), head = ["Reçue le"]; Q.forEach(q => { head.push(q.label); if (q.autre) head.push(q.label + " : autre"); });
  const rows = fiches.map(f => { const r = f.reponses, l = [new Date(f.le).toLocaleDateString("fr-FR")]; Q.forEach(q => { const v = r[q.id]; l.push(Array.isArray(v) ? v.join(", ") : v == null ? "" : v); if (q.autre) l.push(r[q.id + "_autre"] || ""); }); return l; });
  const wb = XLSX.utils.book_new(); wb.Props = { Author: "Philippe PEM", Title: "Réponses brutes - " + x.nom }; XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet([head].concat(rows)), "Réponses");
  XLSX.writeFile(wb, "Reponses brutes - " + x.nom.replace(/[^\wÀ-ÿ -]/g, "") + ".xlsx"); try { localStorage.setItem("acf:sauv:" + x.id + ":" + (x.recolteFin || ""), "1"); } catch (er) { } toast("Fichier Excel créé");
}


/* ---------- affiche à imprimer avec le QR code du lien des membres ---------- */
function vueAffiche() {
  document.body.classList.add("mode-affiche");
  const lien = baseUrl() + "#/f/" + structure.id, r = recolte(structure), q = qrcode(0, "M"); q.addData(lien); q.make();
  $app.replaceChildren(entete(), menu("suivi"), h("div", { class: "fiche affiche-page" },
    h("div", { class: "aff-barre" }, h("a", { class: "lien", href: "#/suivi" }, "← Retour au suivi"), h("button", { class: "btn petit", onclick: () => print() }, ic("imprimer", "bi"), "Imprimer l'affiche")),
    h("p", { class: "avert" }, "Aperçu de l'affiche : imprimez-la (A4, de préférence en noir et blanc) et placez-la à l'entrée de l'église. Le QR code ouvre la fiche des membres."),
    h("div", { class: "affiche" }, h("div", { class: "aff-sur" }, structure.nom), h("h1", null, "Faisons connaissance !"), h("p", { class: "aff-lead" }, "Remplissez votre fiche en 5 minutes, avec votre téléphone."),
      h("div", { class: "aff-qr", role: "img", "aria-label": "QR code du lien de la fiche", html: q.createSvgTag({ cellSize: 10, margin: 0, scalable: true }) }),
      h("p", { class: "aff-scan" }, "Scannez avec l'appareil photo de votre téléphone"), h("p", { class: "aff-lien" }, "ou tapez dans votre navigateur : ", h("b", null, lien.replace(/^https?:\/\//, ""))),
      r.fin ? h("p", { class: "aff-dates" }, "Récolte d'informations " + (r.debut ? "du " + dateCourte(r.debut) + " " : "") + "jusqu'au " + dateLongue(r.fin) + " (dernier jour)") : null,
      h("ul", { class: "aff-pts" }, h("li", null, "Une fiche par personne, même dans une famille"), h("li", null, "Environ 5 minutes, sur téléphone, tablette ou ordinateur"), h("li", null, "Vos réponses sont confidentielles")),
      structure.feebf ? h("div", { class: "aff-pied" }, h("img", { src: "img/logo-turquoise.png", alt: "" }), h("div", null, h("b", null, S.app.comite), h("br"), S.app.devise)) : null)), piedVersion());
}



/* ---------- réglages modifiables par l'équipe AcF et l'administrateur (sans toucher au code) ---------- */
const DEFREG = {}; let regMode = "";
function appliquerReglages(R) {
  if (!DEFREG.ech) Object.assign(DEFREG, { ech: S.suivi.echeancesMois.slice(), rap: S.recolte.rappelJours, cr: S.conservation.rappelJours, cm: S.conservation.moisParDefaut, ob: S.participation.objectifPct });
  R = R || {}; const n = (v, a, b, d) => (isFinite(+v) && v !== "" && v !== null && +v >= a && +v <= b) ? Math.round(+v) : d, dur = n(R.dureeSuiviMois, 6, 60, 0);
  S.suivi.echeancesMois = dur ? Array.from({ length: Math.floor(dur / 3) }, (_, i) => 3 * (i + 1)) : DEFREG.ech;
  S.recolte.rappelJours = n(R.recolteRappelJours, 1, 30, DEFREG.rap); S.conservation.rappelJours = n(R.conservationRappelJours, 1, 180, DEFREG.cr);
  S.conservation.moisParDefaut = n(R.conservationMoisParDefaut, 6, 120, DEFREG.cm); S.participation.objectifPct = n(R.objectifPct, 10, 100, DEFREG.ob); }
async function chargerReglages(force) {
  const m = st.mode; if (!force && regMode === m) return; regMode = m;
  let R = null; try { R = await st.get("reglages", "global"); } catch (e) { R = null; } appliquerReglages(R); return R; }
async function vueReglages() {
  const R = (await chargerReglages(true)) || {}, v = (k, d) => R[k] != null && R[k] !== "" ? R[k] : d;
  const champ = (id, lib, aide, val, min, max) => h("div", { class: "reg-l" }, h("label", { for: id }, lib), h("input", { id, class: "champ-i", type: "number", min, max, value: val, style: "max-width:120px" }), h("div", { class: "petit-gris" }, aide));
  const dur = h("select", { id: "r-dur", class: "champ-i", style: "max-width:200px" }, [12, 18, 24, 30, 36].map(m => h("option", { value: m, selected: m === +v("dureeSuiviMois", Math.max.apply(null, DEFREG.ech || S.suivi.echeancesMois)) }, m + " mois")));
  const a = champ("r-rec", "Rappel avant la fin de la récolte (jours)", "Le bandeau « Plus que N jours » apparaît à partir de ce nombre de jours.", v("recolteRappelJours", S.recolte.rappelJours), 1, 30),
    b = champ("r-cr", "Alerte avant la fin de conservation (jours)", "L'administrateur est alerté ce nombre de jours avant la date de suppression des données.", v("conservationRappelJours", S.conservation.rappelJours), 1, 180),
    c = champ("r-cm", "Conservation sans plan validé (mois après la récolte)", "Valable seulement tant que le plan d'action n'est pas validé ; ensuite, les données sont gardées jusqu'à la fin du suivi.", v("conservationMoisParDefaut", S.conservation.moisParDefaut), 6, 120),
    d = champ("r-ob", "Objectif de participation par défaut (%)", "Proposé à la création d'une nouvelle Église (modifiable pour chaque Église).", v("objectifPct", S.participation.objectifPct), 10, 100);
  const val = id => $app.querySelector("#" + id).value;
  const enr = h("button", { class: "btn", onclick: async () => {
    const o = { id: "global", dureeSuiviMois: +val("r-dur"), recolteRappelJours: +val("r-rec"), conservationRappelJours: +val("r-cr"), conservationMoisParDefaut: +val("r-cm"), objectifPct: +val("r-ob"), modifieLe: new Date().toISOString() };
    try { await st.put("reglages", o); await chargerReglages(true); toast("Réglages enregistrés"); vueReglages(); } catch (e) { toast("Enregistrement impossible : droits insuffisants ou connexion perdue"); } } }, "Enregistrer les réglages");
  const raz = h("button", { class: "btn sec", onclick: async () => { if (!confirm("Revenir aux valeurs d'origine de l'application ?")) return; try { await st.put("reglages", { id: "global", modifieLe: new Date().toISOString() }); await chargerReglages(true); toast("Valeurs d'origine rétablies"); vueReglages(); } catch (e) { toast("Opération impossible"); } } }, "Revenir aux valeurs d'origine");
  $app.replaceChildren(entete(), menu("reglages"), h("div", { class: "wrap" }, ban("reglages"), h("h2", { class: "t" }, "Réglages"),
    h("p", { class: "avert" }, "Ces réglages s'appliquent à toutes les Églises, y compris celles dont le suivi est en cours. Ils sont partagés par toute l'équipe AcF et l'administrateur."),
    h("div", { class: "carte" }, h("h3", null, "Plan d'action (phase 2)"), h("div", { class: "reg-l" }, h("label", { for: "r-dur" }, "Durée du suivi"), dur, h("div", { class: "petit-gris" }, "Durée indicative, utilisée pour calculer les échéances et la conservation des données ; la durée réelle du suivi est décidée d'un commun accord avec chaque Église."))),
    h("div", { class: "carte" }, h("h3", null, "Récolte d'informations"), a, d),
    h("div", { class: "carte" }, h("h3", null, "Conservation des données"), b, c),
    h("div", { class: "carte" }, enr, " ", raz, R.modifieLe ? h("div", { class: "petit-gris", style: "margin-top:10px" }, "Dernière modification le " + dateCourte(R.modifieLe.slice(0, 10)) + " " + R.modifieLe.slice(0, 4)) : null),
    piedVersion())); }

/* ---------- parcours des Églises : historique des étapes de l'accompagnement, sans aucune donnée personnelle ---------- */
function etapesParcours(x) {
  const auj = ymdParis(), E = [], pas = d => d && d < auj ? "fait" : d && d === auj ? "ajd" : "avenir", r = recolte(x), cree = x.creeLe ? x.creeLe.slice(0, 10) : "", ech = S.suivi.echeancesMois, dernier = Math.max.apply(null, ech);
  if (cree) E.push({ d: cree, t: "Accompagnement ouvert dans l'appli", e: "fait" });
  if (x.recolteDebut) E.push({ d: x.recolteDebut, t: "Début de la récolte d'informations", e: pas(x.recolteDebut) });
  if (x.recolteProlongee && r.fin) E.push({ d: x.recolteProlongee.le.slice(0, 10), t: "Récolte prolongée jusqu'au " + dateCourte(r.fin) + " " + r.fin.slice(0, 4), e: "fait" });
  if (x.recolteFin) E.push({ d: x.recolteFin, t: "Fin de la récolte d'informations (dernier jour)", e: r.etat === "fermee" ? "fait" : pas(x.recolteFin) });
  E.push({ d: x.journeeEglise || "", t: "Journée d'Église", e: pas(x.journeeEglise) });
  const p = x.planValideLe || "";                                    // phase 2 : toujours listée, la date se calcule dès que le plan d'action est validé
  E.push({ d: p, t: "Plan d'action validé" + (p ? "" : " (début de la phase 2)"), e: pas(p) });
  ech.forEach(n => { const d = p ? ajouteMois(p, n) : ""; E.push({ d, t: "Suivi à " + n + " mois" + (n === dernier ? " (fin de la phase de suivi)" : ""), e: pas(d) }); });
  (x.etapesExtra || []).forEach((z, i) => E.push({ d: z.d, t: z.t, e: pas(z.d), extra: i }));
  if (x.donneesSupprimeesLe) E.push({ d: x.donneesSupprimeesLe.slice(0, 10), t: "Données personnelles supprimées (le parcours est conservé)", e: "fait" });
  const dat = E.filter(e => e.d).sort((a, b) => a.d.localeCompare(b.d)), sans = E.filter(e => !e.d);
  return dat.concat(sans); }
async function vueParcours() {
  const adm = droit("administration"), L = (session.mode === "demo" ? [structure] : await st.list("structures")).filter(Boolean).sort((a, b) => a.nom.localeCompare(b.nom, "fr"));
  const cartes = L.map(x => { const E = etapesParcours(x), D = E.filter(e => e.d), deb = D.length ? D[0].d : "", fin = x.planValideLe ? ajouteMois(x.planValideLe, Math.max.apply(null, S.suivi.echeancesMois)) : (D.length ? D[D.length - 1].d : "");
    const mois = deb && fin ? Math.max(1, Math.round(nbJours(deb, fin) / 30.44)) : null, jr = h("input", { type: "date", value: x.journeeEglise || "", "aria-label": "Date de la journée d'Église, " + x.nom }), dX = h("input", { type: "date", "aria-label": "Date exceptionnelle, " + x.nom }), tX = h("input", { type: "text", class: "champ-i", maxlength: 80, placeholder: "Ex. : visite complémentaire, réunion avec le conseil…", "aria-label": "Intitulé de la date exceptionnelle, " + x.nom });
    return h("div", { class: "carte parcours" }, h("div", { class: "p-tete" }, h("b", { class: "p-nom" }, x.nom), deb ? h("span", { class: "badge" }, x.planValideLe ? "du " + dateCourte(deb) + " " + deb.slice(0, 4) + " au " + dateCourte(fin) + " " + fin.slice(0, 4) + (mois ? " · environ " + mois + " mois" : "") : "depuis le " + dateCourte(deb) + " " + deb.slice(0, 4) + " · fin à préciser") : null),
      E.length ? h("ol", { class: "frise2" }, E.map(e => h("li", { class: e.e }, h("span", { class: "pt", "aria-hidden": "true" }), h("span", { class: "dt" + (e.d ? "" : " nd") }, e.d ? dateCourte(e.d) + " " + e.d.slice(0, 4) : "date à fixer"), " ", e.t, e.extra !== undefined ? h("button", { class: "btn petit sec", style: "margin-left:10px;padding:2px 10px", "aria-label": "Retirer cette date : " + e.t, onclick: async () => { if (!confirm("Retirer cette date du parcours ?")) return; x.etapesExtra.splice(e.extra, 1); await st.put("structures", x); vueParcours(); } }, "Retirer") : null))) : h("p", { class: "petit-gris" }, "Aucune étape datée pour l'instant."),
      h("div", { class: "dts" }, h("div", null, h("label", null, "Date de la journée d'Église"), jr), h("button", { class: "btn petit sec", onclick: async () => { if (jr.value) x.journeeEglise = jr.value; else delete x.journeeEglise; await st.put("structures", x); toast("Date enregistrée"); vueParcours(); } }, "Enregistrer")),
      h("div", { class: "dts" }, h("div", null, h("label", null, "Ajouter une date exceptionnelle"), dX), h("div", { style: "flex:1;min-width:220px" }, h("label", null, "Intitulé (sans nom de personne)"), tX), h("button", { class: "btn petit sec", onclick: async () => { if (!dX.value || !tX.value.trim()) return toast("Indiquez une date et un intitulé"); (x.etapesExtra = x.etapesExtra || []).push({ d: dX.value, t: tX.value.trim().slice(0, 80) }); await st.put("structures", x); toast("Date ajoutée au parcours"); vueParcours(); } }, "Ajouter"))); });
  $app.replaceChildren(entete(), menu("parcours"), h("div", { class: "wrap" }, ban("parcours"), h("h2", { class: "t" }, "Parcours des Églises"),
    h("p", { class: "avert" }, "L'historique des étapes de l'accompagnement de chaque Église : quelles Églises ont été accompagnées, et pendant combien de temps. Aucune donnée personnelle ici : cet historique reste visible, même après la suppression des fiches. Réservé à l'équipe de l'AcF et à l'administrateur."),
    cartes.length ? cartes : h("p", null, "Aucune Église pour l'instant."), piedVersion())); }

/* ---------- fiche Église ---------- */
/* Ce que le responsable a saisi : lui seul l'écrit ; l'AcF le consulte, avec son prénom, son nom et la date. */
const monNom = () => ((session.prenom || "") + " " + (session.nom || "")).trim();
async function nomSaisie(doc) {
  if (doc && doc.par) return doc.par;
  let users = []; try { users = await st.find("users", () => true); } catch (e) { }       // seul l'administrateur peut lire la liste des comptes
  return nomResp(users, structure.id);
}
async function lectureSeule(mid, doc) {
  const nom = await nomSaisie(doc), qui = nom === "le responsable" ? "le responsable de l'Église" : nom + ", responsable de l'Église";
  if (!doc) return h("div", null, h("p", { class: "lu-par attente" }, "Pas encore remplie. Seul " + qui + ", peut la remplir."));
  const val = (q, R) => { const v = R[q.id]; let t = "";
    if (Array.isArray(v)) t = v.join(", ");
    else if (v && typeof v === "object") t = Object.entries(v).map(([k, x]) => k + " : " + (x && typeof x === "object" ? [x.statut, x.pct !== "" && x.pct != null ? x.pct + " %" : "", x.obstacle && "obstacle : " + x.obstacle, x.aide && "aide souhaitée : " + x.aide, x.echeance && "échéance : " + dateLongue(x.echeance)].filter(Boolean).join(" · ") : x)).join("\n");
    else if (v != null) t = q.type === "date" && v ? dateLongue(v) : String(v);
    if (R[q.id + "_autre"]) t += (t ? " · " : "") + R[q.id + "_autre"];
    return t || "—"; };
  return h("div", null, h("p", { class: "lu-par" }, "Remplie par " + qui + ", enregistrée le " + dateLongue(String(doc.le).slice(0, 10)) + "."),
    modele(mid).sections.map(sec => [h("h3", { class: "t" }, sec.titre), h("div", { class: "carte" }, h("dl", { class: "lu" }, sec.questions.map(q => [h("dt", null, q.label), h("dd", null, val(q, doc.reponses))])))]));
}

async function vueEglise() {
  const ex = await st.get("fiches_eglise", structure.id);
  if (!droit("fiche_eglise_saisie")) return $app.replaceChildren(entete(), menu("eglise"), h("div", { class: "fiche" }, ban("eglise"), h("h2", { class: "t" }, "Fiche Église"), await lectureSeule("fiche_eglise", ex), piedVersion()));
  const f = formulaire("fiche_eglise", ex ? ex.reponses : null, async r => { await st.put("fiches_eglise", { id: structure.id, reponses: r, le: new Date().toISOString(), par: monNom() }); toast("Fiche Église enregistrée"); location.hash = "#/suivi"; }, "Enregistrer la fiche Église", "eglise:" + structure.id);
  $app.replaceChildren(entete(), menu("eglise"), h("div", { class: "fiche" }, ban("eglise"), h("h2", { class: "t" }, "Fiche Église"), modele("fiche_eglise").intro ? h("p", { class: "avert" }, modele("fiche_eglise").intro) : null, f), piedVersion());
}

/* ---------- administration ---------- */

function datesRecolte(x) {                                       // saisie des dates par l'administrateur ; prolonger = repousser la date de fin
  const d = h("input", { type: "date", value: x.recolteDebut || "", "aria-label": "Début de la récolte, " + x.nom }), f = h("input", { type: "date", value: x.recolteFin || "", "aria-label": "Fin de la récolte, " + x.nom });
  const ok = h("button", { class: "btn petit sec", onclick: async () => {
    if (d.value && f.value && f.value < d.value) return toast("La date de fin doit être après la date de début");
    const avant = x.recolteFin || "";
    if (f.value && avant && f.value > avant) x.recolteProlongee = { ancienne: avant, le: new Date().toISOString() };
    else if (!f.value || (x.recolteProlongee && f.value <= x.recolteProlongee.ancienne)) delete x.recolteProlongee;
    x.recolteDebut = d.value; x.recolteFin = f.value; if (!d.value) delete x.recolteDebut; if (!f.value) delete x.recolteFin;
    await st.put("structures", x); toast("Dates enregistrées"); vueAdmin(); } }, "Enregistrer");
  return h("div", null, h("div", { class: "dts" }, h("div", null, h("label", null, "Début"), d), h("div", null, h("label", null, "Fin (dernier jour)"), f), ok),
    recolte(x).etat === "fermee" ? h("div", { class: "petit-gris" }, "Pour rouvrir : repoussez la date de fin.") : null); }

function conservationAdmin(x) {                                  // durée de conservation (à valider par l'AcF) et suppression des données en fin de durée
  const c = conservation(x), d = h("input", { type: "date", value: x.conservationFin || c.fin || "", "aria-label": "Conserver les fiches jusqu'au, " + x.nom });
  const enr = h("button", { class: "btn petit sec", onclick: async () => { if (d.value) x.conservationFin = d.value; else delete x.conservationFin; await st.put("structures", x); toast("Date de conservation enregistrée"); vueAdmin(); } }, "Enregistrer");
  const sup = h("button", { class: "btn petit danger", onclick: () => supprimerDonnees(x) }, "Supprimer les données…");
  return h("div", null, c.etat === "supprimee" ? h("div", { class: "petit-gris" }, "Données supprimées le " + dateCourte(c.le.slice(0, 10))) : [h("div", { class: "dts" }, h("div", null, h("label", null, "Conserver jusqu'au"), d), enr),
    h("div", { class: "petit-gris" }, c.etat === "aucune" ? "Se calcule dès qu'une date de fin de récolte ou un plan d'action validé existe" : (c.parDefaut ? (c.base === "suivi" ? "Par défaut : à la fin du suivi (plan d'action validé + " + Math.max.apply(null, S.suivi.echeancesMois) + " mois), à valider par l'AcF" : "En attendant la validation du plan d'action : " + S.conservation.moisParDefaut + " mois après la fin de la récolte ; ensuite, fin du suivi (à valider par l'AcF)") : "Date fixée par l'administrateur")),
    c.etat === "echue" || c.etat === "proche" ? h("div", { class: "petit-gris", style: "color:" + (c.etat === "echue" ? "#B3261E" : "#9A5B00") + ";font-weight:800" }, c.etat === "echue" ? "Échéance dépassée" : "Échéance dans " + c.reste + " jour" + (c.reste > 1 ? "s" : "")) : null, h("div", { style: "margin-top:6px" }, sup)]); }
async function supprimerDonnees(x) {
  const fiches = await st.find("fiches", f => f.structure === x.id, x.id);
  if (fiches.length) exporter(fiches, x);                                          // une copie Excel est toujours téléchargée avant toute suppression
  const rep = prompt("SUPPRESSION DÉFINITIVE des données de « " + x.nom + " » :\n• " + fiches.length + " fiche(s) individuelle(s)\n• la fiche Église\n• le suivi des membres et du responsable (phase 2)\n• les traces de corrections\n\n" + (fiches.length ? "Une copie Excel des fiches vient d'être téléchargée : conservez-la.\n\n" : "") + "Cette action est irréversible.\n\nPour confirmer, tapez le mot SUPPRIMER (en majuscules) puis validez.");
  if (rep === null) return; if (rep.trim() !== "SUPPRIMER") return toast("Le mot SUPPRIMER n'a pas été tapé : rien n'a été supprimé");
  let n = 0, ko = 0; const del = async (c, id) => { try { await st.remove(c, id); n++; } catch (e) { ko++; } };
  for (const f of fiches) await del("fiches", f.id);
  await del("fiches_eglise", x.id);
  for (const s of await st.find("suivi_rep", s => s.structure === x.id && s.kind !== "acf", x.id)) await del("suivi_rep", s.id);
  for (const a of await st.find("audit", a => a.structure === x.id, x.id)) await del("audit", a.id);
  x.donneesSupprimeesLe = new Date().toISOString(); await st.put("structures", x);       // seul le parcours (dates, sans donnée personnelle) est conservé
  toast(ko ? "Données supprimées, sauf " + ko + " élément(s) protégé(s) par les règles de la base" : "Données supprimées (" + n + " éléments)"); vueAdmin(); }
async function tableauBord(L) {                                  // administrateur : toutes les Églises sur un seul écran
  const toutes = await st.find("fiches", () => true), N = { ouverte: 0, avenir: 0, fermee: 0 };
  const rows = L.map(x => { const F = toutes.filter(f => f.structure === x.id), att = ACF.attendus(x), pct = att ? Math.round(F.length / att * 100) : 0, al = alertes(F).length, der = F.map(f => f.le).sort().pop(), r = recolte(x), c = conservation(x);
    N[r.etat === "libre" ? "ouverte" : r.etat]++;
    return h("tr", null, h("td", null, h("b", null, x.nom), h("div", { class: "petit-gris" }, x.id)), h("td", null, pastilleRecolte(x)),
      h("td", null, r.etat === "libre" ? "—" : (r.debut ? dateCourte(r.debut) : "") + " → " + (r.fin ? dateCourte(r.fin) + " " + r.fin.slice(0, 4) : "")),
      h("td", null, h("b", null, F.length + " / " + att)), h("td", { style: "min-width:130px" }, h("div", { class: "jauge mini" }, h("i", { style: "width:" + Math.min(100, pct) + "%" }), h("div", { class: "obj", style: "left:" + (x.objectifPct || S.participation.objectifPct) + "%" })), h("span", { class: "petit-gris" }, pct + " % (objectif " + (x.objectifPct || S.participation.objectifPct) + " %)")),
      h("td", null, al ? h("span", { class: "badge alerte" }, al + " à voir") : h("span", { class: "badge ok" }, "0")), h("td", { class: "cache" }, der ? new Date(der).toLocaleDateString("fr-FR") : "—"),
      h("td", { class: "cache" }, c.etat === "supprimee" ? "Supprimées le " + dateCourte(c.le.slice(0, 10)) : c.etat === "aucune" ? "—" : h("span", { style: c.etat === "echue" ? "color:#B3261E;font-weight:800" : c.etat === "proche" ? "color:#9A5B00;font-weight:800" : "" }, "jusqu'au " + dateCourte(c.fin) + " " + c.fin.slice(0, 4)))); });
  return [h("p", null, h("b", null, L.length + " Église" + (L.length > 1 ? "s" : "")), " · ", N.ouverte + " récolte(s) ouverte(s) · " + N.avenir + " à venir · " + N.fermee + " fermée(s). Chaque Église a sa propre récolte, indépendante des autres."),
    h("div", { class: "carte", style: "overflow:auto" }, L.length ? h("table", { class: "liste" }, h("tr", null, h("th", null, "Église"), h("th", null, "Récolte des données"), h("th", null, "Dates"), h("th", null, "Fiches"), h("th", null, "Participation"), h("th", null, "Alertes"), h("th", { class: "cache" }, "Dernière fiche"), h("th", { class: "cache" }, "Conservation")), rows) : h("p", null, "Aucune Église pour l'instant."))]; }
async function vueAdmin() {
  const reel = st.mode === "fb", adm = session.role === "admin", sts = reel ? (await st.list("structures")).sort((a, b) => a.nom.localeCompare(b.nom, "fr")) : [];
  const users = reel ? await st.list("users") : await st.find("users", u => u.structure === structure.id);
  const I = ph => h("input", { class: "champ-i", placeholder: ph });
  const nom = I(reel ? "Nom" : "Nom"), prenom = I("Prénom"), mail = h("input", { class: "champ-i", type: "email", placeholder: "Adresse e-mail" }), role = h("select", { class: "champ-i" }, Object.entries(S.roles).map(r => h("option", { value: r[0] }, r[1].nom)));
  const egl = h("select", { class: "champ-i" }, sts.map(x => h("option", { value: x.id }, x.nom)));
  const sNom = I("Nom de l'Église (ex. Centre Chrétien Biscarrosse – Église Évangélique Baptiste)"), sId = I("Identifiant court, sans espace (ex. biscarrosse)"), sAdr = I("Adresse"), sAtt = h("input", { class: "champ-i", type: "number", placeholder: "Nombre de fiches attendues (membres)" });
  const ligneUsers = reel
    ? users.map(u => h("tr", null, h("td", null, ((u.prenom || "") + " " + (u.nom || "")).trim()), h("td", null, u.email || u.id), h("td", null, (S.roles[u.role] || {}).nom || u.role), h("td", { class: "cache" }, (u.structures || []).join(", ")),
        h("td", null, u.id === session.id ? "" : h("button", { class: "btn petit sec", onclick: async () => { if (confirm("Retirer les droits de " + (u.email || u.id) + " ? (Pour supprimer aussi son compte, utilisez la console Firebase.)")) { await st.remove("users", u.id); vueAdmin(); } } }, "Retirer"))))
    : users.map(u => h("tr", null, h("td", null, u.nom), h("td", null, u.email), h("td", null, S.roles[u.role].nom), h("td", { class: "cache" }, S.roles[u.role].droits.join(", "))));
  const blocUser = reel
    ? h("div", { class: "carte" }, h("div", { class: "q" }, prenom), h("div", { class: "q" }, nom), h("div", { class: "q" }, mail), h("div", { class: "q" }, role), h("div", { class: "q" }, h("label", null, "Église (pour un responsable d'Église)"), egl),
        h("button", { class: "btn petit", onclick: async () => { const e = mail.value.trim().toLowerCase(); if (!prenom.value.trim() || !nom.value.trim() || !/^\S+@\S+\.\S+$/.test(e)) return toast("Prénom, nom et adresse e-mail valide requis");
          const o = { id: e, email: e, prenom: prenom.value.trim(), nom: nom.value.trim(), role: role.value }; if (role.value === "responsable") { if (!egl.value) return toast("Choisissez l'Église"); o.structures = [egl.value]; }
          await st.put("users", o); toast("Droits enregistrés"); vueAdmin(); } }, "Enregistrer les droits"),
        h("p", { class: "aide" }, "Ici, vous réglez les droits. Le compte lui-même (adresse e-mail et mot de passe provisoire) se crée dans la console Firebase, rubrique Authentication. Ensuite, la personne choisit son mot de passe grâce au lien reçu par e-mail."))
    : h("div", { class: "carte" }, h("div", { class: "q" }, nom), h("div", { class: "q" }, mail), h("div", { class: "q" }, role),
        h("button", { class: "btn petit", onclick: async () => { if (!nom.value || !mail.value) return toast("Nom et e-mail requis"); await st.put("users", { id: "u" + st.uid(), nom: nom.value, email: mail.value, role: role.value, structure: structure.id }); toast("Compte ajouté (démo)"); vueAdmin(); } }, "Ajouter"),
        h("p", { class: "aide" }, "En mode démo, aucune invitation n'est envoyée."));
  /* Ajout de plusieurs personnes d'un coup : la liste est collée ici, jamais écrite dans le code (dépôt public). */
  const lot = h("textarea", { class: "champ-i", rows: 9, placeholder: "Une personne par ligne :\nPrénom ; Nom ; adresse e-mail ; rôle ; identifiant de l'Église (responsable seulement)\nRôles possibles : admin, equipe, responsable" });
  const apercu = h("div", null); let pret = [];
  const lireLot = () => {
    const vus = new Set(), noms = { admin: "admin", equipe: "equipe", "équipe": "equipe", responsable: "responsable" };
    return lot.value.split(/\r?\n/).map(l => l.trim()).filter(Boolean).map(l => {
      const c = l.split(/\s*[;\t]\s*/), o = { prenom: (c[0] || "").trim(), nom: (c[1] || "").trim(), email: (c[2] || "").trim().toLowerCase(), role: noms[(c[3] || "equipe").trim().toLowerCase()], eglise: (c[4] || "").trim().toLowerCase() };
      o.id = o.email; let err = "";
      if (!o.prenom || !o.nom) err = "prénom ou nom manquant"; else if (!/^\S+@\S+\.\S+$/.test(o.email)) err = "adresse e-mail non valide";
      else if (!o.role) err = "rôle inconnu (admin, equipe ou responsable)"; else if (vus.has(o.email)) err = "adresse en double dans la liste";
      else if (o.email === session.id) err = "c'est votre compte : il n'est pas modifié ici";
      else if (o.role === "responsable" && !sts.some(x => x.id === o.eglise)) err = "Église introuvable (" + (o.eglise || "non précisée") + ")";
      vus.add(o.email); o.err = err; o.deja = users.some(u => u.id === o.email); return o; });
  };
  const blocLot = reel ? h("div", { class: "carte" }, h("div", { class: "q" }, lot),
    h("button", { class: "btn petit sec", onclick: () => { pret = lireLot(); const ok = pret.filter(p => !p.err);
      apercu.replaceChildren(pret.length ? h("div", null, h("table", { class: "liste" }, h("tr", null, h("th", null, "Prénom Nom"), h("th", null, "E-mail"), h("th", null, "Rôle"), h("th", null, "Église"), h("th", null, "État")),
        pret.map(p => h("tr", null, h("td", null, p.prenom + " " + p.nom), h("td", null, p.email), h("td", null, p.role ? S.roles[p.role].nom : "?"), h("td", null, p.role === "responsable" ? p.eglise : ""), h("td", { style: p.err ? "color:#b3261e" : "" }, p.err || (p.deja ? "Déjà présente : mise à jour" : "Nouvelle"))))),
        h("button", { class: "btn petit", disabled: !ok.length, onclick: async () => { for (const p of ok) { const o = { id: p.id, email: p.email, prenom: p.prenom, nom: p.nom, role: p.role }; if (p.role === "responsable") o.structures = [p.eglise]; await st.put("users", o); } toast(ok.length + " personne(s) enregistrée(s)"); vueAdmin(); } }, "Enregistrer " + ok.length + " personne(s)" + (ok.length < pret.length ? " (les lignes en erreur sont ignorées)" : ""))) : h("p", null, "Rien à vérifier : la liste est vide.")); } }, "Vérifier la liste"),
    apercu, h("p", { class: "aide" }, "Rien n'est enregistré avant que vous cliquiez sur « Enregistrer ». Cet outil ne crée pas les comptes de connexion (console Firebase) : il règle seulement les droits.")) : null;
  const blocEglises = reel && adm ? [h("h3", { class: "t" }, "Églises accompagnées"),
    h("div", { class: "carte", style: "overflow:auto" }, sts.length ? h("table", { class: "liste" }, h("tr", null, h("th", null, "Église"), h("th", null, "Identifiant"), h("th", null, "Attendues"), h("th", null, "Récolte d'informations"), h("th", null, "Dates (début → fin)"), h("th", null, "Conservation des données"), h("th", null, "Lien des membres")),
      sts.map(x => { const lien = baseUrl() + "#/f/" + x.id;
        const att = h("input", { class: "champ-i", type: "number", min: 0, value: x.attendues || 0, "aria-label": "Fiches attendues pour " + x.nom, style: "width:96px;min-height:44px;padding:4px 10px;margin:0" });
        const enr = h("button", { class: "btn petit sec", onclick: async () => { const n = Math.max(0, Math.round(+att.value) || 0); x.attendues = n; await st.put("structures", x); toast("Fiches attendues : " + n); vueAdmin(); } }, "Enregistrer");
        return h("tr", null, h("td", null, x.nom), h("td", null, x.id), x.attenduesResp ? h("td", null, h("b", null, String(x.attenduesResp)), h("div", { class: "petit-gris" }, "renseigné par " + nomResp(users, x.id))) : h("td", { style: "white-space:nowrap" }, att, " ", enr),
        h("td", null, pastilleRecolte(x)), h("td", null, datesRecolte(x)), h("td", null, conservationAdmin(x)),
        h("td", null, h("button", { class: "btn petit sec", onclick: () => copier(lien, "Lien copié !") }, ic("lien", "bi"), "Copier le lien"))); })) : h("p", null, "Aucune Église pour l'instant.")),
    h("h3", { class: "t" }, "Créer une Église"), h("div", { class: "carte" }, h("div", { class: "q" }, sNom), h("div", { class: "q" }, sId), h("div", { class: "q" }, sAdr), h("div", { class: "q" }, sAtt),
      h("button", { class: "btn petit", onclick: async () => { const id = sId.value.trim().toLowerCase();
        if (!sNom.value.trim() || !/^[a-z0-9-]{3,30}$/.test(id)) return toast("Nom requis, et identifiant de 3 à 30 lettres minuscules, chiffres ou tirets");
        if (sts.some(x => x.id === id)) return toast("Cet identifiant existe déjà");
        await st.put("structures", { id, nom: sNom.value.trim(), adresse: sAdr.value.trim(), feebf: true, attendues: Math.max(0, +sAtt.value || 0), objectifPct: S.participation.objectifPct, plan: [], planValideLe: "", creeLe: new Date().toISOString() });
        toast("Église créée"); vueAdmin(); } }, "Créer l'Église"),
      h("p", { class: "aide" }, "Les données de cette Église seront réelles : elles ne se mélangent jamais avec la démonstration."))] : [];
  $app.replaceChildren(entete(), menu("admin"), h("div", { class: "wrap" }, ban("admin"), h("h2", { class: "t" }, "Administration"), adm ? [h("h3", { class: "t" }, "Vue d'ensemble des Églises"), h("div", { id: "tdb" }, h("p", { class: "petit-gris" }, "Chargement…"))] : null, await alerteConservation(), blocEglises,
    h("h3", { class: "t" }, "Comptes et droits"), h("div", { class: "carte", style: "overflow:auto" }, h("table", { class: "liste" }, h("tr", null, h("th", null, "Nom"), h("th", null, "E-mail"), h("th", null, "Rôle"), h("th", { class: "cache" }, reel ? "Église" : "Droits"), reel ? h("th", null, "") : null), ligneUsers)),
    reel ? [h("h3", { class: "t" }, "Ajouter plusieurs personnes d'un coup"), blocLot] : null,
    h("h3", { class: "t" }, reel ? "Donner des droits à une personne" : "Ajouter un compte"), blocUser,
    h("h3", { class: "t" }, "Traces des corrections"), h("div", { class: "carte", id: "trace", style: "overflow:auto" }),
    st.mode === "demo" ? [h("h3", { class: "t" }, "Démonstration"), h("div", { class: "carte" }, h("p", null, "Remet les données fictives de l'Église du CHEMIN à zéro."), h("button", { class: "btn petit sec", onclick: async () => { await st.reset(); sessionStorage.removeItem("acf:session"); location.hash = "#/login"; location.reload(); } }, "Réinitialiser la démo"))] : null, piedVersion()));
  if (adm) tableauBord(reel ? sts : [structure]).then(el => { const z = document.getElementById("tdb"); if (z) z.replaceChildren(...el); });
  const sid = structure ? structure.id : undefined, tr = (await st.find("audit", () => true, sid)).sort((a, b) => String(b.le).localeCompare(String(a.le))).slice(0, 8), fiches = await st.find("fiches", () => true, sid);
  document.getElementById("trace").append(tr.length ? h("table", { class: "liste" }, h("tr", null, h("th", null, "Quand"), h("th", null, "Fiche"), h("th", null, "Champ"), h("th", null, "Avant → après"), h("th", null, "Par")),
    tr.map(t => { const f = fiches.find(x => x.id === t.fiche); return h("tr", null, h("td", null, new Date(t.le).toLocaleString("fr-FR")), h("td", null, f ? f.reponses.prenom + " " + f.reponses.nom : ""), h("td", null, t.champ), h("td", null, JSON.stringify(t.avant) + " → " + JSON.stringify(t.apres)), h("td", null, t.par)); })) : h("p", null, "Aucune correction pour l'instant."));
}

/* ---------- installation sur l'appareil et mises à jour ---------- */
let invite = null; addEventListener("beforeinstallprompt", e => { e.preventDefault(); invite = e; });
const estInstallee = () => matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
function plateforme() { const u = navigator.userAgent; if (/android/i.test(u)) return "android"; if (/iphone|ipad|ipod/i.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1)) return "ios"; if (/Macintosh/.test(u)) return "mac"; if (/Windows|CrOS|Linux/.test(u)) return "windows"; return "autre"; }
function installer() {
  const I = S.installation, mon = plateforme(), fermer = () => { v.remove(); d.remove(); }, v = h("div", { class: "voile2", onclick: fermer });
  const d = h("div", { class: "drawer" }, h("h3", null, "Installer l'appli"), h("p", null, I.intro),
    invite ? h("p", null, h("button", { class: "btn vert", onclick: async () => { invite.prompt(); await invite.userChoice; invite = null; fermer(); } }, ic("installer", "bi"), "Installer maintenant")) : null,
    I.plateformes.slice().sort((a, b) => (b.id === mon) - (a.id === mon)).map(pf => h("details", { open: pf.id === mon }, h("summary", null, pf.titre + (pf.id === mon ? "  ← votre appareil" : "")),
      h("ol", null, pf.etapes.map(e => h("li", null, e))), pf.note ? h("p", { class: "fl" }, pf.note) : null)),
    h("h3", { style: "margin-top:20px" }, I.maj.titre), h("p", null, I.maj.texte),
    h("details", null, h("summary", null, I.maj.cacheTitre), h("ul", null, I.maj.cache.map(e => h("li", null, e))), h("p", { class: "fl" }, I.maj.precaution), h("p", { class: "fl" }, h("b", null, I.maj.exigence))),
    h("p", null, h("button", { class: "btn petit", onclick: fermer }, "Fermer")));
  document.body.append(v, d);
}
if ("serviceWorker" in navigator && (location.protocol === "https:" || location.hostname === "localhost")) {
  const avait = !!navigator.serviceWorker.controller;
  navigator.serviceWorker.register("sw.js").catch(() => { });
  navigator.serviceWorker.addEventListener("controllerchange", () => { if (!avait || document.querySelector(".maj-ban")) return;
    document.body.append(h("div", { class: "maj-ban", role: "status" }, h("span", null, "Une nouvelle version de l'appli est disponible."), h("button", { class: "btn petit", onclick: () => location.reload() }, "Actualiser"))); });
}

/* ---------- accueil ---------- */
async function vueAccueil() {
  const R = S.aide.bulles.filter(b => b.rub && droit(b.droit)), alC = await alerteConservation();
  $app.replaceChildren(entete(), menu("accueil"), h("div", { class: "wrap" }, bandeauxRecolte(structure), rappelSauvegarde(structure), alC,
    h("div", { class: "hero court acc-hero" }, h("img", { src: "img/accueil-l.webp", alt: "" }), h("div", { class: "txt" }, h("div", { class: "sur" }, structure.nom), h("h1", null, (S.roles[session.role].salutation || "Bonjour !").replace("{prenom}", session.nom.split(" ")[0])), h("p", null, S.roles[session.role].nom + " · " + S.app.nom))),
    h("h2", { class: "t" }, "Où voulez-vous aller ?"),
    h("div", { class: "accgrid" }, R.map(b => h("a", { class: "acc p-" + b.rub, href: "#/" + b.rub }, h("span", { class: "ico" }, ic(b.icone, "ico-i")), h("b", null, b.titre), h("span", { class: "d" }, b.texte)))),
    h("div", { class: "carte", id: "carte-installer", style: "margin-top:18px" }, h("h3", { class: "t", style: "margin-top:0" }, ic("installer", "ni"), "Installer l'appli sur mon appareil"),
      h("p", null, estInstallee() ? "L'appli est déjà installée sur cet appareil. Voici tout de même la marche à suivre pour les autres appareils, et pour les mises à jour." : S.installation.intro),
      h("p", { style: "display:flex;gap:10px;flex-wrap:wrap" }, h("button", { class: "btn petit", onclick: installer }, "Marche à suivre selon mon appareil"), invite ? h("button", { class: "btn petit vert", onclick: async () => { invite.prompt(); await invite.userChoice; invite = null; vueAccueil(); } }, ic("installer", "bi"), "Installer maintenant") : null)),
    h("div", { class: "carte", style: "margin-top:14px;display:flex;gap:12px;align-items:center;flex-wrap:wrap" }, h("span", null, "Envie de revoir les explications ?"), h("button", { class: "btn petit sec", onclick: () => visite(true) }, ic("visite", "bi"), "Revoir la visite guidée"),
      st.mode === "demo" ? [h("span", { style: "flex:1" }), h("button", { class: "btn petit sec", title: "Efface les fiches ajoutées sur cet appareil et recrée l'Église fictive", onclick: async () => { if (confirm("Remettre la démonstration à zéro sur cet appareil ? Les fiches que vous avez ajoutées seront effacées.")) { await st.reset(); sessionStorage.removeItem("acf:session"); location.hash = "#/login"; location.reload(); } } }, "Remettre la démonstration à zéro")] : null),
    piedVersion()));
  visite();
}


/* ---------- mode d'emploi (un guide par type de compte, même texte que les documents Word et PDF) ---------- */
function vueGuide() {
  const G = ACF.GUIDES, g = session.role === "responsable" ? G.responsable : G.equipe, nom = session.role === "responsable" ? "responsable" : "equipe";
  const gras = t => { const f = document.createDocumentFragment(); String(t).split("**").forEach((x, i) => { if (x) f.append(i % 2 ? h("b", null, x) : document.createTextNode(x)); }); return f; };
  const corps = []; let n = 0;
  g.blocs.forEach(b => {
    if (b.h === 1) corps.push(h("h2", { class: "g1", id: "g" + (++n) }, b.t));
    else if (b.h === 2) corps.push(h("h3", { class: "g2" }, b.t));
    else if (b.p && !b.photo) corps.push(h("p", null, gras(b.p)));
    else if (b.ul) corps.push(h("ul", null, b.ul.map(x => h("li", null, gras(x)))));
    else if (b.ol) corps.push(h("ol", null, b.ol.map(x => h("li", null, gras(x)))));
    else if (b.code) corps.push(h("p", { class: "gcode" }, b.code));
    else if (b.note) corps.push(h("div", { class: "gnote " + b.kind }, h("b", null, b.kind === "construction" ? "En construction — " : b.kind === "alerte" ? "À retenir — " : "Conseil — "), gras(b.note)));
    else if (b.img) corps.push(h("figure", { class: "gfig", style: "max-width:" + Math.min(100, Math.round(b.w * 6.4)) + "%" }, h("img", { src: b.img, alt: b.cap, loading: "lazy" }), h("figcaption", null, b.cap)));
    else if (b.photo) corps.push(h("div", { class: "gphoto" }, h("img", { src: b.photo, alt: "", loading: "lazy" }), h("p", null, gras(b.p))));
  });
  const fich = "docs/mode-emploi-" + nom;
  $app.replaceChildren(entete(), menu("guide"), h("div", { class: "fiche guide" },
    ban("guide"),
    h("h2", { class: "t" }, g.titre), h("p", { class: "gsous" }, g.sousTitre),
    h("div", { class: "docs2" },
      h("section", { class: "carte doc fiche1" }, h("img", { class: "mini", src: "img/guide/mini-fiche.webp", alt: "" }),
        h("div", null, h("span", { class: "etiq" }, "Fiche courte · 1 page"), h("h3", null, "Les 3 gestes"), h("p", null, nom === "responsable" ? "Me connecter, envoyer le lien aux membres, relancer." : "Pour le responsable de l'Église : se connecter, envoyer le lien, relancer."),
          h("div", { class: "gbtn" }, h("a", { class: "btn petit", href: "docs/3-gestes-responsable.pdf", target: "_blank", rel: "noopener" }, "Fiche en PDF"),
            h("a", { class: "btn petit sec", href: "docs/3-gestes-responsable.docx", download: "" }, "Fiche en Word")))),
      h("section", { class: "carte doc complet" }, h("img", { class: "mini", src: "img/guide/mini-" + nom + ".webp", alt: "" }),
        h("div", null, h("span", { class: "etiq" }, "Guide complet · " + (nom === "responsable" ? 10 : 11) + " pages"), h("h3", null, "Le mode d'emploi"), h("p", null, "Tous les écrans expliqués pas à pas, avec des images. C'est aussi le texte de cette page."),
          h("div", { class: "gbtn" }, h("a", { class: "btn petit violet", href: fich + ".pdf", target: "_blank", rel: "noopener" }, "Guide en PDF"),
            h("a", { class: "btn petit sec", href: fich + ".docx", download: "" }, "Guide en Word"),
            h("button", { class: "btn petit sec", onclick: () => print() }, "Imprimer le guide"))))),
    h("p", { class: "gint" }, g.intro),
    h("div", { class: "gtoc carte" }, h("b", null, "Dans ce guide"), h("ol", null, g.blocs.filter(b => b.h === 1).map((b, i) => h("li", null, h("a", { href: "#", onclick: e => { e.preventDefault(); document.getElementById("g" + (i + 1)).scrollIntoView({ behavior: "smooth", block: "start" }); } }, b.t))))),
    corps, h("div", { class: "version", style: "text-align:left" }, "aide v" + G.version)));
  scrollTo(0, 0);
}

/* ---------- routeur ---------- */
function squelette() {
  const b = (c, st) => h("div", { class: "sq " + (c || ""), style: st || "" });
  return h("div", { class: "wrap sq-wrap", "aria-busy": "true", "aria-label": "Chargement en cours" }, b("sq-ban"), b("sq-t"), h("div", { class: "cartes4" }, b("sq-k"), b("sq-k"), b("sq-k"), b("sq-k")), b("sq-c"), b("sq-c", "height:120px"));
}
function fete() {
  if (matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const cle = "acf:fete:" + (structure && structure.id); try { if (sessionStorage.getItem(cle)) return; sessionStorage.setItem(cle, "1"); } catch (e) { }
  const cols = ["#FFD36E", "#FF8FB1", "#0F8F83", "#5B3FD0", "#F59E42"], box = h("div", { class: "fete", "aria-hidden": "true" });
  for (let i = 0; i < 28; i++) box.appendChild(h("i", { style: "left:" + (Math.random() * 100) + "%;background:" + cols[i % 5] + ";animation-delay:" + (Math.random() * .5) + "s;--dx:" + Math.round(Math.random() * 120 - 60) + "px" }));
  document.body.appendChild(box); setTimeout(() => box.remove(), 3200);
}
async function route() {
  document.body.classList.remove("mode-affiche", "mb", "q-focus");
  { const rep = $app.firstChild; setTimeout(() => { if ($app.firstChild === rep && !sessionStorage.getItem("acf:session")) $app.replaceChildren(squelette()); }, 200); }
  const p = location.hash.replace(/^#\/?/, "").split("/");
  if (p[0] === "f" || p[0] === "s") {                  // pages publiques (membres) : la démonstration reste dans le navigateur, les vraies Églises vont dans la base
    const sid = p[1] || S.demo.structure.id, dem = sid === S.demo.structure.id;
    if (dem) { st.use("demo"); await ACF.seed(); }
    else { st.use("fb"); if (!ACF.fb.init()) { $app.replaceChildren(entete(), h("div", { class: "fiche" }, h("h2", { class: "t" }, "Connexion impossible"), h("p", null, "Vérifiez votre connexion Internet puis rechargez la page."))); return; } }
    session = null; structure = null; await chargerReglages();
    return p[0] === "f" ? vueFiche(sid, p[2]) : ACF.p2.publique(sid, +p[2], p[3]);
  }
  const dsid = sessionStorage.getItem("acf:session");
  if (dsid) { st.use("demo"); await ACF.seed(); session = await st.get("users", dsid); if (session) session.mode = "demo"; }
  else { st.use("fb"); session = await ACF.fb.session(); }
  structure = null; if (session) await chargerReglages();
  if (session && session.sansDroits) return vueSansDroits(session);
  if (!p[0] || p[0] === "login" || !session) { if (p[0] && p[0] !== "login") location.hash = "#/login"; return vueConnexion(); }
  const sid = session.mode === "demo" ? session.structure : session.role === "responsable" ? (session.structures || [])[0] : sessionStorage.getItem("acf:struct");
  structure = sid ? await st.get("structures", sid) : null;
  if (!structure && sid && session.mode !== "demo") sessionStorage.removeItem("acf:struct");
  session.structure = structure ? structure.id : null;
  if (p[0] === "guide") return vueGuide();
  if (p[0] === "eglises" && session.mode === "fb" && session.role !== "responsable") return vueEglises();
  if (!structure) {
    if (session.role === "responsable") return vueSansDroits(session, "Aucune Église ne vous est encore attribuée. Écrivez à l'administrateur.");
    if (p[0] === "admin" && droit("administration")) return vueAdmin();
    if ((p[0] === "reglages" || p[0] === "parcours") && droit("suivi_acf")) return p[0] === "reglages" ? vueReglages() : vueParcours();
    location.hash = "#/eglises"; return;
  }
  const need = { reglages: "suivi_acf", parcours: "suivi_acf", affiche: "suivi_fiches", suivi: "suivi_fiches", resultats: "analyse", eglise: "fiche_eglise", admin: "administration", phase2: "suivi_phase2" };
  if (need[p[0]] && !droit(need[p[0]])) { toast("Cette rubrique n'est pas dans vos droits"); return location.hash = "#/accueil"; }
  if (p[0] === "phase2") return ACF.p2.vue(p[1], +p[2]);
  ({ accueil: vueAccueil, reglages: vueReglages, parcours: vueParcours, affiche: vueAffiche, suivi: vueSuivi, resultats: vueResultats, eglise: vueEglise, admin: vueAdmin }[p[0]] || vueAccueil)();
}
addEventListener("hashchange", route); addEventListener("load", route);
ACF.debug = { route };
ACF.recolteTs = recolteTs; ACF.api = { lectureSeule, monNom, S, st, h, ic, ban, squelette, chantier, $app, formulaire, entete, menu, piedVersion, copier, baseUrl, droit, visite, get session() { return session; }, comptages, graphConfig, questions, modele, get structure() { return structure; }, set structure(v) { structure = v; }, toast, YEAR, COUL };
})();
