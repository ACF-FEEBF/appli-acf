/* Service worker de l'appli AcF : fonctionne hors ligne et se met à jour tout seul.
   Stratégie « réseau d'abord » : en ligne, on prend toujours la dernière version ; sans réseau, la copie gardée. */
const VERSION = "1.2.4", CACHE = "acf-" + VERSION;
const FICHIERS = [
  "./css/style.css",
  "./fonts/dm-serif-display-latin-400-normal.woff2",
  "./fonts/nunito-latin-400-normal.woff2",
  "./fonts/nunito-latin-600-normal.woff2",
  "./fonts/nunito-latin-800-normal.woff2",
  "./fonts/nunito-latin-ext-400-normal.woff2",
  "./fonts/nunito-latin-ext-600-normal.woff2",
  "./fonts/nunito-latin-ext-800-normal.woff2",
  "./img/accueil-l.webp",
  "./img/accueil-s.webp",
  "./img/apple-touch-icon.png",
  "./img/batiment-l.webp",
  "./img/batiment-s.webp",
  "./img/cafe-l.webp",
  "./img/cafe-s.webp",
  "./img/icon-192.png",
  "./img/icon-512.png",
  "./img/icon-maskable-512.png",
  "./img/lecture-l.webp",
  "./img/lecture-s.webp",
  "./img/logo-blanc.png",
  "./img/logo-turquoise.png",
  "./img/louange-l.webp",
  "./img/louange-s.webp",
  "./img/service-l.webp",
  "./img/service-s.webp",
  "./index.html",
  "./js/app.js",
  "./js/docs.js",
  "./js/fb.js",
  "./js/phase2.js",
  "./js/seed.js",
  "./js/settings.js",
  "./js/store.js",
  "./manifest.webmanifest",
  "./vendor/chart.umd.js",
  "./vendor/docx.umd.js",
  "./vendor/firebase-app-compat.js",
  "./vendor/firebase-auth-compat.js",
  "./vendor/firebase-firestore-compat.js",
  "./vendor/jspdf.umd.min.js",
  "./vendor/xlsx.full.min.js"
];
self.addEventListener("install", e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(FICHIERS)).then(() => self.skipWaiting())); });
self.addEventListener("activate", e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k.startsWith("acf-") && k !== CACHE).map(k => caches.delete(k)))).then(() => self.clients.claim())); });
self.addEventListener("fetch", e => {
  const r = e.request; if (r.method !== "GET" || new URL(r.url).origin !== location.origin) return;
  e.respondWith(fetch(r, { cache: "no-cache" }).then(res => { if (res.ok) { const c = res.clone(); caches.open(CACHE).then(k => k.put(r, c)); } return res; })
    .catch(() => caches.match(r, { ignoreSearch: true }).then(m => m || (r.mode === "navigate" ? caches.match("./index.html") : undefined))));
});
