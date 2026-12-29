/* Stockage : un « aiguilleur » choisit entre la démonstration (navigateur, localStorage) et la base réelle (Firebase, fichier fb.js).
   Même interface partout : uid, token, list, get, find, byToken, put, remove, reset. */
ACF.store = (function () {
  const P = "acf:demo:";
  const read = c => { try { return JSON.parse(localStorage.getItem(P + c) || "[]"); } catch (e) { return []; } };
  const write = (c, a) => localStorage.setItem(P + c, JSON.stringify(a));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  const token = () => { const a = new Uint8Array(24); crypto.getRandomValues(a); return Array.from(a, b => b.toString(36).padStart(2, "0")).join("").slice(0, 40); };
  const demo = {
    async list(c) { return read(c); },
    async get(c, id) { return read(c).find(x => x.id === id) || null; },
    async find(c, fn) { return read(c).filter(fn); },
    async byToken(c, tk) { return read(c).find(x => x.token === tk) || null; },
    async patch(c, id, vals) { const all = read(c), x = all.find(y => y.id === id); if (x) { Object.assign(x, vals); write(c, all); } },
    async put(c, obj, par) {
      const all = read(c); const i = all.findIndex(x => x.id === obj.id);
      if (i >= 0 && c === "fiches") {                       // trace des corrections : qui, quand, avant, après
        const avant = all[i].reponses || {}, apres = obj.reponses || {}, trace = read("audit");
        Object.keys(Object.assign({}, avant, apres)).forEach(k => {
          if (JSON.stringify(avant[k]) !== JSON.stringify(apres[k]))
            trace.push({ id: uid(), fiche: obj.id, structure: obj.structure, champ: k, avant: avant[k] == null ? "" : avant[k], apres: apres[k] == null ? "" : apres[k], par: par || "inconnu", le: new Date().toISOString() });
        });
        write("audit", trace);
      }
      if (i >= 0) all[i] = obj; else all.push(obj);
      write(c, all); return obj;
    },
    async remove(c, id) { write(c, read(c).filter(x => x.id !== id)); },
    async reset() { Object.keys(localStorage).filter(k => k.indexOf(P) === 0).forEach(k => localStorage.removeItem(k)); }
  };
  const B = { demo }; let cur = "demo";
  return {
    uid, token,
    register(nom, b) { B[nom] = b; },
    use(nom) { cur = B[nom] ? nom : "demo"; }, get mode() { return cur; },
    list: c => B[cur].list(c),
    get: (c, id) => B[cur].get(c, id),
    find: (c, fn, sid) => B[cur].find(c, fn, sid),                    // sid (facultatif) : limite la lecture à une Église
    async byToken(c, tk, sid) { const x = tk ? await B[cur].byToken(c, tk) : null; return x && (!sid || x.structure === sid) ? x : null; },
    put: (c, obj, par) => B[cur].put(c, obj, par),
    patch: (c, id, vals) => B[cur].patch(c, id, vals),               // modifie seulement les champs donnés
    remove: (c, id) => B[cur].remove(c, id),
    reset: () => demo.reset()
  };
})();
