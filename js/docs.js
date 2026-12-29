/* Documents PDF et Word. Auteur : Philippe PEM. Logo et devise toujours accolés. */
ACF.docs = (function () {
  const A = () => ACF.api, S = ACF.SETTINGS, AUTEUR = "Philippe PEM";
  const NUIT = [35, 27, 102], TEAL = [10, 143, 156], GRIS = [94, 88, 115];
  const imgData = async url => { const b = await (await fetch(url)).blob(); return await new Promise(r => { const f = new FileReader(); f.onload = () => r(f.result); f.readAsDataURL(b); }); };
  const imgBytes = async url => new Uint8Array(await (await fetch(url)).arrayBuffer());
  const sauver = (blob, nom) => { const a = document.createElement("a"); a.href = URL.createObjectURL(blob); a.download = nom; document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 500); };
  const propre = s => String(s).replace(/[^\wÀ-ÿ \-]/g, "").trim();
  const dateFr = () => new Date().toLocaleDateString("fr-FR", { day: "numeric", month: "long", year: "numeric", timeZone: "Europe/Paris" }).replace(/(^|\s)1 (?=[a-zéèû])/, "$11er ");
  const fiches = () => A().st.find("fiches", f => f.structure === A().structure.id, A().structure.id);
  const nomComplet = f => (f.reponses.prenom + " " + f.reponses.nom).trim();

  /* ---------- PDF Résultats graphiques ---------- */
  async function pdfResultats() {
    const api = A(), st = api.structure, F = await fiches(), { jsPDF } = window.jspdf;
    const doc = new jsPDF({ unit: "mm", format: "a4", compress: true }); doc.setProperties({ title: "Résultats graphiques - " + st.nom, author: AUTEUR, creator: AUTEUR, subject: S.app.nom });
    const blanc = await imgData("img/logo-blanc.png"), turq = await imgData("img/logo-turquoise.png"), W = 210;
    // page de garde économe en encre : fond blanc, logo turquoise + devise accolés, filet orange
    doc.addImage(turq, "PNG", 20, 16, 22, 22);
    doc.setFont("helvetica", "bold"); doc.setFontSize(14); doc.setTextColor(...NUIT); doc.text(S.app.nom, 46, 25);
    doc.setFont("helvetica", "bolditalic"); doc.setFontSize(10); doc.setTextColor(...TEAL); doc.text(S.app.devise, 46, 32);
    doc.setFillColor(245, 158, 66); doc.rect(20, 44, W - 40, 0.8, "F");
    doc.setTextColor(...NUIT); doc.setFontSize(28); doc.text("Résultats graphiques", W / 2, 95, { align: "center" });
    doc.setFont("helvetica", "bold"); doc.setFontSize(16); doc.setTextColor(...GRIS); doc.text(st.nom, W / 2, 108, { align: "center" });
    doc.setFont("helvetica", "normal"); doc.setFontSize(11); doc.text("Établi le " + dateFr() + " d'après " + F.length + " fiches reçues sur " + ACF.attendus(st) + " attendues.", W / 2, 120, { align: "center" });
    doc.setFontSize(8); doc.setTextColor(138, 132, 163); doc.text(S.app.comite + " · " + S.app.federation, W / 2, 285, { align: "center" });
    // graphiques, 2 par page
    const Q = api.questions("fiche_individuelle").filter(q => q.graph), tot = Math.ceil(Q.length / 2);
    for (let k = 0; k < Q.length; k++) {
      if (k % 2 === 0) { doc.addPage(); const p = doc.getNumberOfPages();
        doc.addImage(turq, "PNG", 15, 8, 11, 11); doc.setFont("helvetica", "bold"); doc.setFontSize(10); doc.setTextColor(...NUIT); doc.text(S.app.nom, 28, 12.5);
        doc.setFont("helvetica", "bolditalic"); doc.setFontSize(8); doc.setTextColor(...TEAL); doc.text(S.app.devise, 28, 17); doc.setDrawColor(239, 227, 211); doc.setLineWidth(0.4); doc.line(15, 22, 195, 22);
        doc.setFont("helvetica", "normal"); doc.setFontSize(8); doc.setTextColor(138, 132, 163); doc.text(st.nom + " · Confidentiel", 15, 289); doc.text("Page " + (p - 1) + " sur " + tot, 195, 289, { align: "right" }); }
      const q = Q[k], c = api.comptages(F, q), gc = api.graphConfig(q, c), cv = document.createElement("canvas");
      const hpx = gc.horiz ? Math.max(380, c.lab.length * 34 + 70) : 460; cv.width = 1000; cv.height = hpx; gc.cfg.options.responsive = false; gc.cfg.options.maintainAspectRatio = false; gc.cfg.options.animation = false;
      gc.cfg.options.devicePixelRatio = 1; gc.cfg.options.font = { size: 18 }; gc.cfg.options.color = "#241F3A"; if (gc.cfg.type !== "doughnut" && gc.cfg.type !== "pie") { const x = (gc.cfg.options.scales = gc.cfg.options.scales || {}); for (const a of ["x", "y"]) { x[a] = x[a] || {}; x[a].ticks = Object.assign({ color: "#241F3A" }, x[a].ticks); x[a].grid = Object.assign({ color: "rgba(0,0,0,.1)" }, x[a].grid); } } new Chart(cv, gc.cfg);
      const top = 28 + (k % 2) * 132, hmm = Math.min(96, 180 * hpx / 1000);
      doc.setFont("helvetica", "bold"); doc.setFontSize(12); doc.setTextColor(...NUIT); doc.text(q.label.replace(/\s*\(plusieurs.*\)\.?/, "").replace(/\.$/, ""), 15, top, { maxWidth: 140 });
      const badge = q.graph === "resultat" ? "Résultat" : "Tendance"; doc.setFont("helvetica", "bold"); doc.setFontSize(9); doc.setTextColor(...(q.graph === "resultat" ? [11, 107, 99] : [63, 54, 181])); doc.text(badge, 195, top, { align: "right" });
      if (q.type === "echelle") { doc.setFont("helvetica", "normal"); doc.setFontSize(8.5); doc.setTextColor(...GRIS); doc.text(q.min + " = " + q.labelMin + "  ·  " + q.max + " = " + q.labelMax, 15, top + 5.5); }
      doc.addImage(cv.toDataURL("image/png"), "PNG", 15, top + 8, 180, hmm, undefined, "FAST");
    }
    doc.save("Résultats graphiques - " + propre(st.nom) + ".pdf"); api.toast("PDF créé");
  }

  /* ---------- Word ---------- */
  const D = () => window.docx;
  async function enteteWord() {
    const d = D(), logo = await imgBytes("img/logo-turquoise.png");
    return new d.Header({ children: [new d.Paragraph({ border: { bottom: { style: d.BorderStyle.SINGLE, size: 6, color: "EFE3D3", space: 4 } }, children: [
      new d.ImageRun({ type: "png", data: logo, transformation: { width: 28, height: 28 } }), new d.TextRun({ text: "  " + S.app.nom + "   ", bold: true, color: "3A2C91", size: 22 }),
      new d.TextRun({ text: S.app.devise, italics: true, bold: true, color: "0A8F9C", size: 17 })] })] });
  }
  const pied = (txt) => { const d = D(); return new d.Footer({ children: [new d.Paragraph({ alignment: d.AlignmentType.RIGHT, children: [new d.TextRun({ text: txt + " · Confidentiel · Page ", size: 16, color: "8A84A3" }), new d.TextRun({ children: [d.PageNumber.CURRENT], size: 16, color: "8A84A3" })] })] }); };
  async function garde(titre, sous) {
    const d = D(), logo = await imgBytes("img/logo-turquoise.png"), nb = { style: d.BorderStyle.NONE, size: 0, color: "FFFFFF" };
    return [new d.Table({ width: { size: 9638, type: d.WidthType.DXA }, columnWidths: [1300, 8338], rows: [new d.TableRow({ children: [
      new d.TableCell({ width: { size: 1300, type: d.WidthType.DXA }, borders: { top: nb, bottom: { style: d.BorderStyle.SINGLE, size: 12, color: "F59E42" }, left: nb, right: nb }, children: [new d.Paragraph({ spacing: { after: 80 }, children: [new d.ImageRun({ type: "png", data: logo, transformation: { width: 60, height: 60 } })] })] }),
      new d.TableCell({ width: { size: 8338, type: d.WidthType.DXA }, verticalAlign: d.VerticalAlign.CENTER, borders: { top: nb, bottom: { style: d.BorderStyle.SINGLE, size: 12, color: "F59E42" }, left: nb, right: nb }, children: [
        new d.Paragraph({ children: [new d.TextRun({ text: S.app.nom, bold: true, color: "231B66", size: 30 })] }),
        new d.Paragraph({ spacing: { after: 80 }, children: [new d.TextRun({ text: S.app.devise, italics: true, bold: true, color: "0A8F9C", size: 22 })] })] })] })] }),
    new d.Paragraph({ spacing: { before: 1600, after: 120 }, alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ text: titre, bold: true, size: 56, color: "231B66", font: "Arial" })] }),
    new d.Paragraph({ alignment: d.AlignmentType.CENTER, spacing: { after: 120 }, children: [new d.TextRun({ text: sous, bold: true, size: 32, color: "5E5873" })] }),
    new d.Paragraph({ alignment: d.AlignmentType.CENTER, children: [new d.TextRun({ text: "Établi le " + dateFr(), size: 22, color: "5E5873" })] }),
    new d.Paragraph({ children: [new d.PageBreak()] })];
  }
  const cell = (d, w, kids, fill, span) => new d.TableCell({ width: { size: w, type: d.WidthType.DXA }, columnSpan: span, margins: { top: 70, bottom: 70, left: 110, right: 110 },
    borders: ["top", "bottom", "left", "right"].reduce((o, k) => (o[k] = { style: d.BorderStyle.SINGLE, size: 4, color: "D9D2C3" }, o), {}), shading: fill ? { type: d.ShadingType.CLEAR, fill, color: "auto" } : undefined, children: kids });
  const para = (d, t, o) => new d.Paragraph({ spacing: { after: 40 }, children: [new d.TextRun(Object.assign({ text: String(t), size: 21, font: "Arial" }, o || {}))] });
  const valeur = (r, q) => { const v = r[q.id]; const a = Array.isArray(v) ? v.join(", ") : (v == null ? "" : String(v)); const au = r[q.id + "_autre"]; return a + (au ? (a ? " ; autre : " : "autre : ") + au : ""); };
  async function construire(titre, sous, enfants, nomFichier, pdfTitre) {
    const d = D(), api = A(), corps = (await garde(titre, sous)).concat(enfants);
    const docum = new d.Document({ creator: AUTEUR, lastModifiedBy: AUTEUR, title: pdfTitre, description: S.app.nom, styles: { default: { document: { run: { font: "Arial", size: 22 } } } },
      sections: [{ properties: { titlePage: true, page: { size: { width: 11906, height: 16838 }, margin: { top: 1300, right: 1134, bottom: 1134, left: 1134 } } }, headers: { default: await enteteWord(), first: new d.Header({ children: [new d.Paragraph("")] }) }, footers: { default: pied(api.structure.nom) }, children: corps }] });
    sauver(await d.Packer.toBlob(docum), nomFichier + ".docx"); api.toast("Document Word créé");
  }
  async function wordEglise() {
    const d = D(), api = A(), st = api.structure, ex = await api.st.get("fiches_eglise", st.id);
    if (!ex) return api.toast("Remplissez d'abord la fiche Église");
    const M = api.modele("fiche_eglise"), rows = [];
    M.sections.forEach(sec => { rows.push(new d.TableRow({ tableHeader: false, children: [cell(d, 9638, [para(d, sec.titre, { bold: true, color: "231B66", size: 23 })], "E6E1F5", 2)] }));
      sec.questions.forEach(q => rows.push(new d.TableRow({ cantSplit: true, children: [cell(d, 3900, [para(d, q.label, { bold: true, color: "231B66" })].concat(q.aide ? [para(d, q.aide, { size: 17, color: "5E5873", italics: true })] : []), "F7F2FF"), cell(d, 5738, [para(d, valeur(ex.reponses, q) || "—")])] }))); });
    await construire("Fiche Église", st.nom, [new d.Paragraph({ spacing: { after: 160 }, children: [new d.TextRun({ text: "Fiche Église sur 2 colonnes", bold: true, size: 30, color: "231B66" })] }),
      new d.Table({ width: { size: 9638, type: d.WidthType.DXA }, columnWidths: [3900, 5738], rows })], "Fiche Église sur 2 colonnes - " + propre(st.nom), "Fiche Église - " + st.nom);
  }
  async function wordAutres() {
    const d = D(), api = A(), st = api.structure, F = (await fiches()).sort((a, b) => a.reponses.nom.localeCompare(b.reponses.nom)), kids = [];
    const Q = api.questions("fiche_individuelle").filter(q => F.some(f => f.reponses[q.id + "_autre"] || (q.type === "texte_long" && f.reponses[q.id])));
    kids.push(new d.Paragraph({ spacing: { after: 100 }, children: [new d.TextRun({ text: "Liste des « autres » réponses", bold: true, size: 30, color: "231B66" })] }));
    kids.push(para(d, "Réponses libres des fiches individuelles, regroupées par question (données nominatives, confidentielles).", { color: "5E5873" }));
    Q.forEach(q => { const lignes = F.map(f => [nomComplet(f), q.type === "texte_long" ? f.reponses[q.id] : f.reponses[q.id + "_autre"]]).filter(x => x[1]);
      kids.push(new d.Paragraph({ spacing: { before: 280, after: 100 }, keepNext: true, children: [new d.TextRun({ text: q.autreLabel || q.label, bold: true, size: 25, color: "3A2C91" }), new d.TextRun({ text: "   " + lignes.length + " réponse(s)", size: 18, color: "8A84A3" })] }));
      kids.push(new d.Table({ width: { size: 9638, type: d.WidthType.DXA }, columnWidths: [3000, 6638], rows: lignes.map(l => new d.TableRow({ cantSplit: true, children: [cell(d, 3000, [para(d, l[0], { bold: true })], "F7F2FF"), cell(d, 6638, [para(d, l[1])])] })) })); });
    await construire("Liste des « autres » réponses", st.nom, kids, "Liste des autres reponses - " + propre(st.nom), "Liste des autres réponses - " + st.nom);
  }
  return { pdfResultats, wordEglise, wordAutres };
})();
