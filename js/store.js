/* Stockage : mode démo = navigateur (localStorage). Même interface prévue pour Firebase. */
ACF.store = (function () {
  const P = "acf:demo:";
  const read = c => { try { return JSON.parse(localStorage.getItem(P + c) || "[]"); } catch (e) { return []; } };
  const write = (c, a) => localStorage.setItem(P + c, JSON.stringify(a));
  const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
  return {
    uid,
    async list(c) { return read(c); },
    async get(c, id) { return read(c).find(x => x.id === id) || null; },
    async find(c, fn) { return read(c).filter(fn); },
    async put(c, obj, par) {
      const all = read(c); const i = all.findIndex(x => x.id === obj.id);
      if (i >= 0 && c === "fiches") {                       // trace des corrections : qui, quand, avant, après
        const avant = all[i].reponses || {}, apres = obj.reponses || {}, trace = read("audit");
        Object.keys(Object.assign({}, avant, apres)).forEach(k => {
          if (JSON.stringify(avant[k]) !== JSON.stringify(apres[k]))
            trace.push({ id: uid(), fiche: obj.id, champ: k, avant: avant[k] == null ? "" : avant[k], apres: apres[k] == null ? "" : apres[k], par: par || "inconnu", le: new Date().toISOString() });
        });
        write("audit", trace);
      }
      if (i >= 0) all[i] = obj; else all.push(obj);
      write(c, all); return obj;
    },
    async remove(c, id) { write(c, read(c).filter(x => x.id !== id)); },
    async reset() { Object.keys(localStorage).filter(k => k.indexOf(P) === 0).forEach(k => localStorage.removeItem(k)); }
  };
})();
