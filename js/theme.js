/* Thème clair / sombre / automatique + position de la barre d'onglets (v1.6.3). Chargé dans <head> pour éviter tout clignotement. */
(function () {
  var K = "acf:theme", mq = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
  function pref() { try { return localStorage.getItem(K) || "auto"; } catch (e) { return "auto"; } }
  function sombre() { var p = pref(); return p === "sombre" || (p === "auto" && mq && mq.matches); }
  function appliquer() {
    var s = sombre(); document.documentElement.classList.toggle("sombre", s);
    var m = document.querySelector('meta[name="theme-color"]'); if (m) m.setAttribute("content", s ? "#150F45" : "#231B66");
    if (window.Chart) { Chart.defaults.color = s ? "#EDEAFB" : "#666"; Chart.defaults.borderColor = s ? "rgba(255,255,255,.12)" : "rgba(0,0,0,.1)"; }
  }
  window.ACFTheme = {
    pref: pref, sombre: sombre, appliquer: appliquer,
    suivant: function () { var o = ["auto", "sombre", "clair"], n = o[(o.indexOf(pref()) + 1) % 3]; try { localStorage.setItem(K, n); } catch (e) { } appliquer(); return n; },
    libelle: function () { var p = pref(); return p === "auto" ? "Thème : automatique" : p === "sombre" ? "Thème : sombre" : "Thème : clair"; },
    icone: function () { var p = pref(); return p === "auto" ? "Auto" : p === "sombre" ? "☾" : "☀"; }
  };
  if (mq) (mq.addEventListener ? mq.addEventListener("change", appliquer) : mq.addListener(appliquer));
  appliquer();
})();
