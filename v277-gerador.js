/* =====================================================================================================
   v277 · GERADOR DA PROPOSTA COMERCIAL (modelo TAAG 2026, A4) — Bruno, 03/12/2026
   A proposta comercial (.pptx, 55 páginas do modelo "Proposta Taag 2026") é um subproduto da planta:
   ambientes + produtos colocados na planta + listas/valores da proposta → o modelo preenchido.
   Porte fiel do gerador aprovado no chat (gen.py), editando o OOXML do modelo com JSZip:
     · páginas de sistemas não usados saem; planta de cada sistema com recorte automático aos ambientes usados
       (mín. 45% da largura, margem 4%, quadro 18×13,5 cm em (1,5 ; 6,5) cm), símbolos do próprio modelo (0,75 cm),
       legenda em 2 colunas com contagem, "CAV RACK" para itens de rack, ZONA nn no som ambiente;
     · Iluminação: uma página por área (Área Social, Suíte Master, Área de Serviço, Demais Áreas);
     · capa, Visão do projeto, Soluções, escopos (XX → números), nomes de marca trocados por genéricos;
     · Keypads e circuitos, Quadro de investimento e Listas de equipamentos A/B/C como tabelas nativas;
     · recorte da planta por <a:srcRect> (a imagem original vai inteira, cortada na exibição).
   Uso: GERADOR_TAAG.gerar(job[, opts]) → Promise<{nome, blob, paginas}>.  job = ver INTERFACE (cliente, numero, data, floors, items,
   listas?, quadro?, extras…). opts (testes/Node): {template, catalogo, simbolos, loadBytes, base, JSZip, DOMParser,
   XMLSerializer, type}.
   ===================================================================================================== */
(function (root) {
'use strict';
const NS = {
  a: 'http://schemas.openxmlformats.org/drawingml/2006/main',
  p: 'http://schemas.openxmlformats.org/presentationml/2006/main',
  r: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships',
  rel: 'http://schemas.openxmlformats.org/package/2006/relationships',
  ct: 'http://schemas.openxmlformats.org/package/2006/content-types',
};
const RT = {
  slide: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/slide',
  image: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/image',
  notes: 'http://schemas.openxmlformats.org/officeDocument/2006/relationships/notesSlide',
};
const CT_SLIDE = 'application/vnd.openxmlformats-officedocument.presentationml.slide+xml';
const XMLDECL = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n';
const INK = '231F20', ACC = 'B57A50', GRP = 'B5795A', PAPER = 'F6F3EE', WHITE = 'FFFFFF', RED = 'C0392B';
const LEG = { cx_front: 'Caixa acústica frontal', sub: 'Subwoofer ativo', receiver: 'Receiver multicanal', cx_int: 'Caixa acústica interna', tv_cli: 'TV — cliente' };
const BRAND = [['automação Savant', 'automação'], ['controle por Savant', 'controle por automação'], ['Sistema Savant de integração', 'Sistema de integração'],
  [' — Sonance', ''], [' — Série 300', ''], [' — Série 100', ''], ['interface Coolmaster', 'interface de integração dedicada'],
  ['(DK-32 Daikin)', '(módulo dedicado)'], ['interface DTA116A51', 'interface específica do fabricante'], ['Apple TV', 'streaming box'],
  ['Floorstanding ARIA', 'Floorstanding'], ['Bookshelf ARIA', 'Bookshelf']];
const BLOCK = { cinema: [4, 5, 6], som: [7, 8, 9], proj: [13, 14], tv: [15, 16], flap: [17, 18], luz: [19, 20, 21], rede: [25, 26], cam: [27, 28], integ: [32, 33] };
const PLANTA = { cinema: 5, som: 8, proj: 14, tv: 16, flap: 18, luz: 21, rede: 26, cam: 28, integ: 33 };
const SYS_ORDER = ['cinema', 'som', 'proj', 'tv', 'flap', 'luz', 'rede', 'cam'];

/* python-pptx units: Cm → int(cm*360000); font Pt → centipoints int(int(pt*12700)/127) */
const Cm = v => Math.trunc(v * 360000);
const SZ = pt => Math.floor(Math.trunc(pt * 12700) / 127);
const esc = s => String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const fmtInt = n => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.');
function money(v) {
  if (v == null || v === '') return '—';
  if (typeof v === 'string') return v;
  const neg = v < 0; const s = Math.abs(v).toFixed(2); const [i, d] = s.split('.');
  return (neg ? '-' : '') + 'R$ ' + i.replace(/\B(?=(\d{3})+(?!\d))/g, '.') + ',' + d;
}
function Counter() { const m = new Map(); m.add = k => m.set(k, (m.get(k) || 0) + 1); return m; }

/* ───── image size from bytes (PNG / JPEG / GIF / WEBP) ───── */
function imgSize(b) {
  if (b[0] === 0x89 && b[1] === 0x50) return { w: (b[16] << 24 | b[17] << 16 | b[18] << 8 | b[19]) >>> 0, h: (b[20] << 24 | b[21] << 16 | b[22] << 8 | b[23]) >>> 0, ext: 'png' };
  if (b[0] === 0xFF && b[1] === 0xD8) {
    let i = 2;
    while (i < b.length) {
      if (b[i] !== 0xFF) { i++; continue; }
      const m = b[i + 1];
      if (m === 0xD8 || m === 0x01 || (m >= 0xD0 && m <= 0xD7)) { i += 2; continue; }
      const len = b[i + 2] << 8 | b[i + 3];
      if ((m >= 0xC0 && m <= 0xC3) || (m >= 0xC5 && m <= 0xC7) || (m >= 0xC9 && m <= 0xCB) || (m >= 0xCD && m <= 0xCF))
        return { h: b[i + 5] << 8 | b[i + 6], w: b[i + 7] << 8 | b[i + 8], ext: 'jpeg' };
      i += 2 + len;
    }
  }
  if (b[0] === 0x47 && b[1] === 0x49) return { w: b[6] | b[7] << 8, h: b[8] | b[9] << 8, ext: 'gif' };
  throw new Error('Formato de imagem não suportado (use PNG ou JPEG).');
}
function dataUrlBytes(u) {
  const i = u.indexOf(','); const meta = u.slice(5, i); const body = u.slice(i + 1);
  if (/;base64/.test(meta)) {
    if (typeof atob === 'function') { const s = atob(body); const a = new Uint8Array(s.length); for (let k = 0; k < s.length; k++) a[k] = s.charCodeAt(k); return a; }
    return new Uint8Array(Buffer.from(body, 'base64'));
  }
  return new TextEncoder().encode(decodeURIComponent(body));
}
const fit = (w, h, bw, bh) => { const sc = Math.min(bw / w, bh / h); return [w * sc, h * sc]; };

/* ═════════════════════════════════════ GERAR ═════════════════════════════════════ */
async function gerar(job, opts) {
  opts = opts || {};
  const JSZip = opts.JSZip || root.JSZip;
  const DP = opts.DOMParser || root.DOMParser, XS = opts.XMLSerializer || root.XMLSerializer;
  if (!JSZip) throw new Error('JSZip não carregado.');
  const base = opts.base || 'modelo/';
  const fetchBuf = async u => { const r = await fetch(u); if (!r.ok) throw new Error('Não consegui baixar ' + u + ' (' + r.status + ')'); return new Uint8Array(await r.arrayBuffer()); };
  const loadBytes = opts.loadBytes || (async src => (typeof src === 'string' && src.startsWith('data:')) ? dataUrlBytes(src) : fetchBuf(src));
  const [tplBuf, CAT, SYM] = await Promise.all([
    opts.template || fetchBuf(base + 'proposta-taag-2026.pptx'),
    opts.catalogo || fetchBuf(base + 'catalogo-planta.json').then(b => JSON.parse(new TextDecoder().decode(b))),
    opts.simbolos || fetchBuf(base + 'simbolos.json').then(b => JSON.parse(new TextDecoder().decode(b))),
  ]);
  const P = CAT.products, SYS = {}; CAT.systems.forEach(s => SYS[s.id] = s); const AREAS = CAT.areas;
  const gname = (p, o) => { const g = P[p].g; return g[Math.min(o || 0, g.length - 1)]; };
  const legname = p => LEG[p] || gname(p);

  /* ───── package ───── */
  const zip = await JSZip.loadAsync(tplBuf);
  const docs = new Map();      // path -> Document (dirty, serialized at the end)
  const parse = s => new DP().parseFromString(s, 'application/xml');
  async function doc(path) {
    if (docs.has(path)) return docs.get(path);
    const f = zip.file(path); if (!f) return null;
    const d = parse(await f.async('string')); docs.set(path, d); return d;
  }
  const relsPath = path => { const i = path.lastIndexOf('/'); return path.slice(0, i) + '/_rels/' + path.slice(i + 1) + '.rels'; };
  const resolve = (from, target) => { const parts = from.split('/'); parts.pop(); target.split('/').forEach(s => { if (s === '..') parts.pop(); else if (s !== '.') parts.push(s); }); return parts.join('/'); };
  const kids = (el, ns, name) => Array.from(el.childNodes).filter(n => n.nodeType === 1 && (!ns || n.namespaceURI === ns) && (!name || n.localName === name));
  const first = (el, ns, name) => el.getElementsByTagNameNS(ns, name)[0] || null;
  const all = (el, ns, name) => Array.from(el.getElementsByTagNameNS(ns, name));
  const WRAP = '<w xmlns:a="' + NS.a + '" xmlns:p="' + NS.p + '" xmlns:r="' + NS.r + '">';
  const frag = (d, xml) => { const w = parse(WRAP + xml + '</w>').documentElement; return kids(w).map(n => d.importNode(n, true)); };

  const pres = await doc('ppt/presentation.xml');
  const presRels = await doc('ppt/_rels/presentation.xml.rels');
  const ctDoc = await doc('[Content_Types].xml');
  const relMap = d => { const m = {}; kids(d.documentElement, NS.rel, 'Relationship').forEach(r => m[r.getAttribute('Id')] = r); return m; };
  const nextRid = d => { let mx = 0; kids(d.documentElement, NS.rel, 'Relationship').forEach(r => { const n = +(r.getAttribute('Id') || '').replace(/\D/g, ''); if (n > mx) mx = n; }); return 'rId' + (mx + 1); };
  const addRel = (d, type, target) => { const id = nextRid(d); const r = d.createElementNS(NS.rel, 'Relationship'); r.setAttribute('Id', id); r.setAttribute('Type', type); r.setAttribute('Target', target); d.documentElement.appendChild(r); return id; };
  const sldIdLst = first(pres.documentElement, NS.p, 'sldIdLst');
  const pr = relMap(presRels);
  const tplSlides = [];   // template order, 0-based
  for (const s of kids(sldIdLst, NS.p, 'sldId')) {
    const rid = s.getAttributeNS(NS.r, 'id');
    const path = resolve('ppt/presentation.xml', pr[rid].getAttribute('Target'));
    tplSlides.push({ path, rid, el: s });
  }
  /* pristine copies (duplicates are made from the untouched template page) */
  const pristine = new Map();
  await Promise.all(tplSlides.map(async s => { const rf = zip.file(relsPath(s.path));
    const [xml, rels] = await Promise.all([zip.file(s.path).async('string'), rf ? rf.async('string') : null]);
    pristine.set(s.path, { xml, rels }); docs.set(s.path, parse(xml)); if (rels != null) docs.set(relsPath(s.path), parse(rels)); }));
  const T = n => tplSlides[n - 1];
  const sdoc = s => doc(s.path);

  /* ───── content types ───── */
  const ensureDefault = ext => {
    const ex = kids(ctDoc.documentElement, NS.ct, 'Default').some(d => (d.getAttribute('Extension') || '').toLowerCase() === ext);
    if (ex) return;
    const d = ctDoc.createElementNS(NS.ct, 'Default'); d.setAttribute('Extension', ext); d.setAttribute('ContentType', ext === 'png' ? 'image/png' : ext === 'gif' ? 'image/gif' : 'image/jpeg');
    ctDoc.documentElement.insertBefore(d, ctDoc.documentElement.firstChild);
  };
  const addOverride = (part, type) => { const o = ctDoc.createElementNS(NS.ct, 'Override'); o.setAttribute('PartName', '/' + part); o.setAttribute('ContentType', type); ctDoc.documentElement.appendChild(o); };
  const dropOverride = part => kids(ctDoc.documentElement, NS.ct, 'Override').forEach(o => { if (o.getAttribute('PartName') === '/' + part) ctDoc.documentElement.removeChild(o); });

  /* ───── slide shapes ───── */
  const tree = d => first(d.documentElement, NS.p, 'spTree');
  /* new shapes go before an spTree-level <p:extLst> (schema order) */
  const addShape = (d, n) => { const t = tree(d); const ext = kids(t, NS.p, 'extLst')[0]; if (ext) t.insertBefore(n, ext); else t.appendChild(n); };
  const shapesOf = d => kids(tree(d)).filter(n => !(n.namespaceURI === NS.p && (n.localName === 'nvGrpSpPr' || n.localName === 'grpSpPr' || n.localName === 'extLst')));
  const nameOf = el => { const c = first(el, NS.p, 'cNvPr'); return c ? c.getAttribute('name') : ''; };
  const offOf = el => { const xf = first(el, NS.a, 'xfrm') || first(el, NS.p, 'xfrm'); return xf ? first(xf, NS.a, 'off') : null; };
  const topCm = el => { const o = offOf(el); return o ? +o.getAttribute('y') / 360000 : null; };
  const shape = (d, name) => shapesOf(d).find(e => nameOf(e) === name) || null;
  const shapesNamed = (d, name) => shapesOf(d).filter(e => nameOf(e) === name);
  const remove = el => el && el.parentNode && el.parentNode.removeChild(el);
  const txBody = el => kids(el, NS.p, 'txBody')[0] || null;
  const isOle = el => el.localName === 'graphicFrame' && (first(el, NS.p, 'oleObj') || /\/ole$/.test((first(el, NS.a, 'graphicData') || { getAttribute: () => '' }).getAttribute('uri') || ''));
  let nextIds = new WeakMap();
  const newId = d => { let n = nextIds.get(d); if (!n) { n = 0; all(d.documentElement, NS.p, 'cNvPr').forEach(c => { const v = +c.getAttribute('id'); if (v > n) n = v; }); } n++; nextIds.set(d, n); return n; };
  const setT = (r, text) => { let t = kids(r, NS.a, 't')[0]; if (!t) { t = r.ownerDocument.createElementNS(NS.a, 'a:t'); r.appendChild(t); } t.textContent = text; };

  /* set_text: keep the first run's formatting; '\n' = new paragraph with the same format (python set_text) */
  function setText(el, text) {
    const tb = txBody(el); if (!tb) return;
    const ps = kids(tb, NS.a, 'p'); const p0 = ps[0];
    let r0 = kids(p0, NS.a, 'r')[0];
    if (!r0) { r0 = tb.ownerDocument.createElementNS(NS.a, 'a:r'); const end = kids(p0, NS.a, 'endParaRPr')[0]; if (end) p0.insertBefore(r0, end); else p0.appendChild(r0); }
    ps.slice(1).forEach(remove);
    kids(p0, NS.a, 'r').slice(1).forEach(remove);
    const lines = String(text).split('\n'); setT(r0, lines[0]);
    for (const ln of lines.slice(1)) {
      const np = p0.cloneNode(true); tb.appendChild(np);
      kids(np, NS.a, 'r').slice(1).forEach(remove);
      setT(kids(np, NS.a, 'r')[0], ln);
    }
  }
  /* replace_runs: substring replacement inside single runs of the top-level shapes */
  function replaceRuns(d, pairs) {
    for (const sh of shapesOf(d)) {
      const tb = txBody(sh); if (!tb) continue;
      for (const p of kids(tb, NS.a, 'p')) for (const r of kids(p, NS.a, 'r')) {
        const t = kids(r, NS.a, 't')[0]; if (!t) continue;
        let s = t.textContent; for (const [a, b] of pairs) s = s.split(a).join(b);
        if (s !== t.textContent) t.textContent = s;
      }
    }
  }
  const textOf = el => { const tb = txBody(el); return tb ? kids(tb, NS.a, 'p').map(p => all(p, NS.a, 't').map(t => t.textContent).join('')).join('\n') : ''; };

  /* textbox (python tb) */
  function tb(d, x, y, w, h, text, size, color, bold, align, anchor) {
    const id = newId(d);
    const xml = '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="TextBox ' + (id - 1) + '"/><p:cNvSpPr txBox="1"/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + Cm(x) + '" y="' + Cm(y) + '"/><a:ext cx="' + Cm(w) + '" cy="' + Cm(h) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom><a:noFill/></p:spPr>' +
      '<p:txBody><a:bodyPr wrap="square" lIns="0" rIns="0" tIns="0" bIns="0"' + (anchor ? ' anchor="' + anchor + '"' : '') + '><a:spAutoFit/></a:bodyPr><a:lstStyle/>' +
      '<a:p>' + (align ? '<a:pPr algn="' + align + '"/>' : '') + '<a:r><a:rPr sz="' + SZ(size) + '" b="' + (bold ? 1 : 0) + '"><a:solidFill><a:srgbClr val="' + (color || INK) + '"/></a:solidFill><a:latin typeface="Inter"/></a:rPr><a:t>' + esc(text) + '</a:t></a:r></a:p></p:txBody></p:sp>';
    frag(d, xml).forEach(n => addShape(d, n));
  }
  /* pictures (deduplicated media parts) */
  const media = new Map(); let mediaN = 0;
  const slideRels = new Map();
  async function relsDoc(path) {
    if (slideRels.has(path)) return slideRels.get(path);
    let d = await doc(relsPath(path));
    if (!d) { d = parse('<Relationships xmlns="' + NS.rel + '"/>'); docs.set(relsPath(path), d); }
    slideRels.set(path, d); return d;
  }
  function mediaPart(key, bytes) {
    if (media.has(key)) return media.get(key);
    const info = imgSize(bytes); const ext = info.ext === 'jpeg' ? 'jpeg' : info.ext;
    const part = 'ppt/media/g277_' + (++mediaN) + '.' + ext; zip.file(part, bytes); ensureDefault(ext);
    const m = { part, w: info.w, h: info.h }; media.set(key, m); return m;
  }
  async function pic(slide, d, m, x, y, w, h, crop) {
    const rd = await relsDoc(slide.path);
    const rid = addRel(rd, RT.image, '../media/' + m.part.split('/').pop());
    const id = newId(d);
    const src = crop ? '<a:srcRect l="' + crop.l + '" t="' + crop.t + '" r="' + crop.r + '" b="' + crop.b + '"/>' : '';
    const xml = '<p:pic><p:nvPicPr><p:cNvPr id="' + id + '" name="Picture ' + (id - 1) + '" descr="image"/><p:cNvPicPr><a:picLocks noChangeAspect="1"/></p:cNvPicPr><p:nvPr/></p:nvPicPr>' +
      '<p:blipFill><a:blip r:embed="' + rid + '"/>' + src + '<a:stretch><a:fillRect/></a:stretch></p:blipFill>' +
      '<p:spPr><a:xfrm><a:off x="' + Cm(x) + '" y="' + Cm(y) + '"/><a:ext cx="' + Cm(w) + '" cy="' + Cm(h) + '"/></a:xfrm><a:prstGeom prst="rect"><a:avLst/></a:prstGeom></p:spPr></p:pic>';
    frag(d, xml).forEach(n => addShape(d, n));
  }
  function cavTag(d, x, y) {
    const id = newId(d);
    const run = t => '<a:r><a:rPr sz="650" b="1"><a:solidFill><a:srgbClr val="' + INK + '"/></a:solidFill></a:rPr><a:t>' + t + '</a:t></a:r>';
    const xml = '<p:sp><p:nvSpPr><p:cNvPr id="' + id + '" name="Rounded Rectangle ' + (id - 1) + '"/><p:cNvSpPr/><p:nvPr/></p:nvSpPr>' +
      '<p:spPr><a:xfrm><a:off x="' + Cm(x) + '" y="' + Cm(y) + '"/><a:ext cx="' + Cm(1.0) + '" cy="' + Cm(.8) + '"/></a:xfrm><a:prstGeom prst="roundRect"><a:avLst/></a:prstGeom>' +
      '<a:solidFill><a:srgbClr val="E88A4B"/></a:solidFill><a:ln><a:solidFill><a:srgbClr val="' + INK + '"/></a:solidFill></a:ln></p:spPr>' +
      '<p:style><a:lnRef idx="1"><a:schemeClr val="accent1"/></a:lnRef><a:fillRef idx="3"><a:schemeClr val="accent1"/></a:fillRef><a:effectRef idx="2"><a:schemeClr val="accent1"/></a:effectRef><a:fontRef idx="minor"><a:schemeClr val="lt1"/></a:fontRef></p:style>' +
      '<p:txBody><a:bodyPr rtlCol="0" anchor="ctr" lIns="0" rIns="0"/><a:lstStyle/><a:p><a:pPr algn="ctr"/>' + run('CAV') + '<a:br><a:rPr sz="650" b="1"/></a:br>' + run('RACK') + '</a:p></p:txBody></p:sp>';
    frag(d, xml).forEach(n => addShape(d, n));
  }
  /* native table (python table) — rows: [kind, cells]; kind head|grp|row|total */
  function table(d, x, y, w, cols, rows, size, rowh) {
    const id = newId(d); const n = cols.length; let t = '';
    rows.forEach(([kind, cells], r) => {
      t += '<a:tr h="' + Cm(rowh) + '">';
      for (let k = 0; k < n; k++) {
        if (kind === 'grp' && k > 0) { t += '<a:tc hMerge="1"><a:txBody><a:bodyPr/><a:lstStyle/><a:p/></a:txBody><a:tcPr/></a:tc>'; continue; }
        const bg = kind === 'head' || kind === 'total' ? INK : kind === 'grp' ? GRP : (r % 2 ? WHITE : PAPER);
        const fg = kind === 'row' ? INK : WHITE; const bold = kind !== 'row';
        const ctr = k > 0 && kind !== 'grp' && n > 2;
        t += '<a:tc' + (kind === 'grp' ? ' gridSpan="' + n + '"' : '') + '><a:txBody><a:bodyPr wrap="square"/><a:lstStyle/><a:p>' + (ctr ? '<a:pPr algn="ctr"/>' : '') +
          '<a:r><a:rPr sz="' + SZ(size) + '" b="' + (bold ? 1 : 0) + '"><a:solidFill><a:srgbClr val="' + fg + '"/></a:solidFill><a:latin typeface="Inter"/></a:rPr><a:t>' + esc(cells[k]) + '</a:t></a:r></a:p></a:txBody>' +
          '<a:tcPr marL="' + Cm(.15) + '" marR="' + Cm(.15) + '" marT="' + Cm(.05) + '" marB="' + Cm(.05) + '" anchor="ctr"><a:solidFill><a:srgbClr val="' + bg + '"/></a:solidFill></a:tcPr></a:tc>';
      }
      t += '</a:tr>';
    });
    const xml = '<p:graphicFrame><p:nvGraphicFramePr><p:cNvPr id="' + id + '" name="Table ' + (id - 1) + '"/><p:cNvGraphicFramePr><a:graphicFrameLocks noGrp="1"/></p:cNvGraphicFramePr><p:nvPr/></p:nvGraphicFramePr>' +
      '<p:xfrm><a:off x="' + Cm(x) + '" y="' + Cm(y) + '"/><a:ext cx="' + Cm(w) + '" cy="' + Cm(rowh * rows.length) + '"/></p:xfrm>' +
      '<a:graphic><a:graphicData uri="http://schemas.openxmlformats.org/drawingml/2006/table"><a:tbl><a:tblPr firstRow="0" bandRow="0"><a:tableStyleId>{5940675A-B579-460E-94D1-54222C63F5DA}</a:tableStyleId></a:tblPr>' +
      '<a:tblGrid>' + cols.map(c => '<a:gridCol w="' + Cm(c) + '"/>').join('') + '</a:tblGrid>' + t + '</a:tbl></a:graphicData></a:graphic></p:graphicFrame>';
    frag(d, xml).forEach(nd => addShape(d, nd));
  }
  const dropOle = d => shapesOf(d).filter(isOle).forEach(remove);

  /* duplicate a template page (from its pristine XML); new slide is appended, reordered at the end */
  let slideNo = 0; zip.forEach(p => { const m = /^ppt\/slides\/slide(\d+)\.xml$/.exec(p); if (m && +m[1] > slideNo) slideNo = +m[1]; });
  let sldMax = 0; kids(sldIdLst, NS.p, 'sldId').forEach(s => { const v = +s.getAttribute('id'); if (v > sldMax) sldMax = v; });
  async function duplicate(src) {
    const path = 'ppt/slides/slide' + (++slideNo) + '.xml';
    const pz = pristine.get(src.path);
    docs.set(path, parse(pz.xml));
    const rd = parse(pz.rels || '<Relationships xmlns="' + NS.rel + '"/>');
    kids(rd.documentElement, NS.rel, 'Relationship').forEach(r => { if (r.getAttribute('Type') === RT.notes) rd.documentElement.removeChild(r); });
    docs.set(relsPath(path), rd);
    addOverride(path, CT_SLIDE);
    const rid = addRel(presRels, RT.slide, path.replace('ppt/', ''));
    const el = pres.createElementNS(NS.p, 'p:sldId'); el.setAttribute('id', String(++sldMax)); el.setAttributeNS(NS.r, 'r:id', rid); sldIdLst.appendChild(el);
    return { path, rid, el };
  }

  /* ───── job model ───── */
  const floors = new Map(); (job.floors || []).forEach(f => floors.set(f.id, f));
  function roomAt(fid, x, y) {
    const rooms = (floors.get(fid) || { rooms: [] }).rooms || []; let best = null;
    for (const r of rooms) if (r.x <= x && x <= r.x + r.w && r.y <= y && y <= r.y + r.h && (!best || r.w * r.h < best.w * best.h)) best = r;
    if (best) return best;
    const dist = r => { const dx = Math.max(r.x - x, 0, x - r.x - r.w), dy = Math.max(r.y - y, 0, y - r.y - r.h); return Math.sqrt(dx * dx + dy * dy); };
    let near = null, nd = Infinity; for (const r of rooms) { const v = dist(r); if (v < nd) { nd = v; near = r; } }
    return near && nd <= 4 ? near : null;
  }
  const items = (job.items || []).filter(it => P[it.p]).map(it => { const r = roomAt(it.f, it.x, it.y); /* v307: a planta nova já diz o ambiente e a área de cada produto (área pintada) */ if (it.room !== undefined || it.area !== undefined) return Object.assign({}, it, { room: it.room || null, area: it.area || 'Demais Áreas' }); return Object.assign({}, it, { room: r ? r.n : null, area: r ? (r.area || 'Demais Áreas') : 'Demais Áreas' }); });
  /* systems of the proposal: job.sistemas (from its blocos — a kit system may have no planta symbol) ∪ systems with planta items */
  const pedidos = Array.isArray(job.sistemas) ? job.sistemas.filter(s => SYS[s]) : [];
  const used = CAT.systems.map(s => s.id).filter(sid => pedidos.includes(sid) || items.some(i => P[i.p].s === sid));
  if (!used.includes('integ')) used.push('integ');
  const extras = job.extras || {};

  /* floor images: bytes + size */
  const floorImg = new Map();
  for (const [fid, f] of floors) {
    if (!items.some(i => i.f === fid)) continue;
    const b = await loadBytes(f.img); floorImg.set(fid, mediaPart('floor:' + fid, b));
  }
  const symMedia = key => mediaPart('sym:' + key, dataUrlBytes(SYM[key]));

  /* ───── planta page (python fill_planta) ───── */
  const BOX = [1.5, 6.5, 18.0, 13.5];
  async function fillPlanta(slide, title, fid, its, rack, zones) {
    const d = await sdoc(slide);
    setText(shape(d, 'Título'), title);
    remove(shape(d, 'Campo da planta'));
    shapesOf(d).forEach(sh => { const tp = topCm(sh); if (tp != null && tp >= 21.0 && tp < 28.0 && !['Rodapé', 'Número da página'].includes(nameOf(sh))) remove(sh); });
    const fl = floors.get(fid); const fm = floorImg.get(fid); const W = fm.w, H = fm.h;
    const rects = its.map(it => { const r = roomAt(fid, it.x, it.y); return r ? [r.x, r.y, r.x + r.w, r.y + r.h] : [it.x - 3, it.y - 3, it.x + 3, it.y + 3]; });
    let x0 = Math.min(...rects.map(r => r[0])) / 100 * W, y0 = Math.min(...rects.map(r => r[1])) / 100 * H;
    let x1 = Math.max(...rects.map(r => r[2])) / 100 * W, y1 = Math.max(...rects.map(r => r[3])) / 100 * H;
    const pad = 0.04 * Math.max(W, H); x0 -= pad; y0 -= pad; x1 += pad; y1 += pad;
    const mw = 0.45 * W; if (x1 - x0 < mw) { const dd = mw - (x1 - x0); x0 -= dd / 2; x1 += dd / 2; }
    const asp = BOX[2] / BOX[3]; const cw = x1 - x0, ch = y1 - y0;
    if (cw / ch < asp) { const dd = ch * asp - cw; x0 -= dd / 2; x1 += dd / 2; } else { const dd = cw / asp - ch; y0 -= dd / 2; y1 += dd / 2; }
    if (fl.rec) { x0 = 0; y0 = 0; x1 = W; y1 = H; } /* v305: imagem recortada/colada pelo consultor entra inteira */
    if (x1 - x0 > W) { x0 = 0; x1 = W; }
    if (y1 - y0 > H) { y0 = 0; y1 = H; }
    if (x0 < 0) { x1 -= x0; x0 = 0; }
    if (y0 < 0) { y1 -= y0; y0 = 0; }
    if (x1 > W) { x0 -= x1 - W; x1 = W; }
    if (y1 > H) { y0 -= y1 - H; y1 = H; }
    x0 = Math.max(0, x0); y0 = Math.max(0, y0);
    const cx0 = Math.trunc(x0), cy0 = Math.trunc(y0), cx1 = Math.trunc(x1), cy1 = Math.trunc(y1);
    const crop = { l: Math.round(cx0 / W * 100000), t: Math.round(cy0 / H * 100000), r: Math.round((W - cx1) / W * 100000), b: Math.round((H - cy1) / H * 100000) };
    const [pw, ph] = fit(x1 - x0, y1 - y0, BOX[2] - .2, BOX[3] - .2);
    const px = BOX[0] + (BOX[2] - pw) / 2, py = BOX[1] + (BOX[3] - ph) / 2;
    await pic(slide, d, fm, px, py, pw, ph, crop);
    const sx = x => px + (x / 100 * W - x0) / (x1 - x0) * pw;
    const sy = y => py + (y / 100 * H - y0) / (y1 - y0) * ph;
    if (!fl.flat) for (const [z, rn] of zones) { /* v307: no desenho achatado, zonas e produtos já estão na imagem */
      const r = fl.rooms.find(m => m.n === rn);
      tb(d, sx(r.x + r.w / 2) - 1.2, sy(r.y + 3), 2.4, .5, 'ZONA ' + String(z).padStart(2, '0'), 8, RED, true, 'ctr');
    }
    const M = 0.75;
    if (!fl.flat) for (const it of its) {
      const mz = M * Math.max(.2, Math.min(4, +it.z || 1)); /* v305: o tamanho que o consultor deu ao símbolo */ const sm = symMedia(P[it.p].sym); const [w, h] = fit(sm.w, sm.h, mz, mz);
      await pic(slide, d, sm, sx(it.x) - w / 2, sy(it.y) - h / 2, w, h);
    }
    const cnt = Counter(); its.forEach(it => cnt.add(it.p));
    const rows = [...cnt].map(([p, n]) => [p, n, false]).concat([...rack].map(([p, n]) => [p, n, true]));
    for (let k = 0; k < Math.min(rows.length, 10); k++) {
      const [p, n, rk] = rows[k]; const cx = 1.5 + (k % 2) * 9.2, cy = 21.9 + Math.floor(k / 2) * 1.2;
      if (rk) cavTag(d, cx, cy);
      else { const sm = symMedia(P[p].sym); const [w, h] = fit(sm.w, sm.h, 1.0, .85); await pic(slide, d, sm, cx + (1.0 - w) / 2, cy + (.85 - h) / 2, w, h); }
      tb(d, cx + 1.4, cy + .2, 5.8, .6, legname(p), 9.2, INK, false, null, 'ctr');
      tb(d, cx + 7.2, cy + .15, 1.2, .6, fmtInt(n), 12, ACC, true, 'r');
    }
  }
  function plantaGroups(sid) {
    const its = items.filter(i => P[i.p].s === sid && !P[i.p].rack); const g = [];
    if (sid === 'luz') { for (const a of AREAS) for (const f of floors.keys()) { const sel = its.filter(i => i.area === a && i.f === f); if (sel.length) g.push([a, f, sel]); } }
    else for (const f of floors.keys()) { const sel = its.filter(i => i.f === f); if (sel.length) g.push([null, f, sel]); }
    return g;
  }

  /* ───── page plan ───── */
  const order = [T(1), T(2), T(3)];
  const zoneRooms = []; const zoneKeys = [];
  for (const sid of SYS_ORDER) {
    if (!used.includes(sid)) continue;
    for (const n of BLOCK[sid]) {
      const s = T(n);
      if (n !== PLANTA[sid]) { order.push(s); continue; }
      const groups = plantaGroups(sid);
      const rack = Counter(); items.filter(i => P[i.p].s === sid && P[i.p].rack).forEach(i => rack.add(i.p));
      const floorsUsed = new Set(groups.map(g => g[1]));
      const areasMulti = Counter(); groups.forEach(g => areasMulti.add(g[0]));
      for (let k = 0; k < groups.length; k++) {
        const [a, f, its] = groups[k];
        const page = k === 0 ? s : await duplicate(s);
        let title = a || SYS[sid].planta;
        if ((a && areasMulti.get(a) > 1) || (!a && floorsUsed.size > 1)) title += ' — ' + floors.get(f).n;
        const zones = [];
        if (sid === 'som') for (const i of its) if (i.room && !zones.some(z => z[1] === i.room) && (i.p === 'cx_int' || i.p === 'cx_ext')) { /* v305: o mesmo ambiente na planta inteira e numa imagem recortada é UMA zona só */ const zk = ((floors.get(f) || {}).pav || f) + '|' + i.room; let zi = zoneKeys.indexOf(zk); if (zi < 0) { zoneKeys.push(zk); zoneRooms.push(i.room); zi = zoneRooms.length - 1; } zones.push([zi + 1, i.room]); }
        await fillPlanta(page, title, f, its, k === 0 ? rack : new Map(), zones);
        order.push(page);
      }
    }
  }
  if (extras.ar === 'coolmaster') order.push(T(29));
  if (extras.ar === 'dk32') order.push(T(30));
  if (extras.energia) order.push(T(31));
  order.push(T(32));
  if (items.some(i => P[i.p].s === 'integ')) {
    const s = T(33); const g = plantaGroups('integ');
    for (let k = 0; k < g.length; k++) { const [, f, its] = g[k]; const page = k === 0 ? s : await duplicate(s); await fillPlanta(page, SYS.integ.planta, f, its, new Map(), []); order.push(page); }
  }
  for (let n = 34; n <= 55; n++) order.push(T(n));

  /* ───── capa / visão / soluções ───── */
  { const d = await sdoc(T(1));
    setText(shape(d, 'Identificação da proposta'), 'PROPOSTA COMERCIAL  /  N° ' + job.numero + '  /  ' + String(job.data || '').slice(-4));
    setText(shape(d, 'Cliente'), 'Cliente: ' + job.cliente); }
  const names = SYS_ORDER.filter(s => used.includes(s)).map(s => SYS[s].n);
  if (extras.ar) names.push('Controle de Ar Condicionado');
  if (extras.energia) names.push('Gerenciamento Remoto de Energia');
  names.push('Integração de Sistema e Controle');
  { const d = await sdoc(T(2));
    const fl = (job.floors || []).filter(f => !f.rec); const nrooms = job.nAmbientes != null ? job.nAmbientes : fl.reduce((a, f) => a + (f.rooms || []).length, 0);
    setText(shape(d, 'Descrição O PROJETO'), job.projeto || (job.cliente + ' — ' + nrooms + ' ambientes em ' + fl.length + ' pavimentos (' + fl.map(f => f.n).join(' e ') + ').'));
    if (job.prioridades) setText(shape(d, 'Descrição SUAS PRIORIDADES'), job.prioridades);
    const nz = zoneRooms.length; const summ = [];
    for (const sid of SYS_ORDER) {
      if (!used.includes(sid)) continue;
      if (sid === 'som') summ.push('som ambiente em ' + nz + ' zonas');
      else if (sid === 'cam') summ.push(items.filter(i => P[i.p].s === 'cam').length + ' câmeras de monitoramento');
      else summ.push(SYS[sid].n.toLowerCase());
    }
    summ.push('integração de todos os sistemas em um único controle');
    const txt = summ.join(', '); setText(shape(d, 'Descrição A SOLUÇÃO PROPOSTA'), txt[0].toUpperCase() + txt.slice(1) + '.'); }
  { const d = await sdoc(T(3));
    const byTop = arr => arr.sort((a, b) => (topCm(a) || 0) - (topCm(b) || 0));
    const idx = byTop(shapesNamed(d, 'Índice')), sol = byTop(shapesNamed(d, 'Solução'));
    const lines = byTop(shapesOf(d).filter(e => nameOf(e).startsWith('Retângulo') && nameOf(e) !== 'Retângulo 3'));
    for (let k = 0; k < idx.length; k++) {
      if (k < names.length) { setText(idx[k], String(k + 1).padStart(2, '0')); setText(sol[k], names[k]); }
      else { remove(idx[k]); remove(sol[k]); if (k < lines.length) remove(lines[k]); }
    } }

  /* ───── escopo numbers + brand strip (client pages 1–39; contract/briefing untouched) ───── */
  const nCam = Counter(); items.filter(i => P[i.p].s === 'cam').forEach(i => nCam.add(i.p));
  const camTot = [...nCam.values()].reduce((a, b) => a + b, 0);
  const nStr = items.filter(i => i.p === 'streamer').length; const nz = zoneRooms.length;
  const p2 = n => String(n).padStart(2, '0');
  replaceRuns(await sdoc(T(7)), [['até XX Zonas', 'até ' + p2(nz) + ' zonas'], ['Sistema com XX streaming', 'Sistema com ' + p2(nStr) + ' streaming']]);
  replaceRuns(await sdoc(T(27)), [['até XX câmeras', 'até ' + p2(camTot) + ' câmeras'], ['XX câmeras internas', p2(nCam.get('cam_int') || 0) + ' câmeras internas'], ['XX câmeras externas', p2(nCam.get('cam_ext') || 0) + ' câmeras externas']]);
  for (let n = 1; n < 40; n++) replaceRuns(await sdoc(T(n)), BRAND);
  for (const s of order) if (!tplSlides.includes(s)) replaceRuns(await sdoc(s), BRAND); /* duplicated planta pages come from pristine copies */

  /* ───── keypads e circuitos (slide 20) ───── */
  { const d = await sdoc(T(20)); dropOle(d);
    const luz = items.filter(i => P[i.p].s === 'luz');
    const areasUsed = AREAS.filter(a => luz.some(i => i.area === a));
    const rows = [['head', ['Equipamento'].concat(areasUsed.map(a => a.toUpperCase()), ['TOTAL'])]];
    for (const p of [...new Set(luz.map(i => i.p))]) {
      const c = Counter(); luz.filter(i => i.p === p).forEach(i => c.add(i.area));
      rows.push(['row', [gname(p)].concat(areasUsed.map(a => c.get(a) ? fmtInt(c.get(a)) : '—'), [fmtInt([...c.values()].reduce((x, y) => x + y, 0))])]);
    }
    for (const lab of ['Circuitos ON/OFF', 'Circuitos dimerizáveis (Triac / DALI)']) rows.push(['row', [lab].concat(areasUsed.map(() => '—'), ['—'])]);
    const cw = 18.0 - 6.4, k = areasUsed.length + 1;
    table(d, 1.5, 8.6, 18.0, [6.4].concat(Array(k).fill(cw / k)), rows, 8, .7); }

  /* ───── quadro de investimento (slide 34) ───── */
  { const d = await sdoc(T(34)); dropOle(d);
    let rows = [['head', ['DESCRIÇÃO DE VALORES', 'Opção A', 'Opção B', 'Opção C']]];
    if (job.quadro && Array.isArray(job.quadro.rows)) {
      for (const r of job.quadro.rows) {
        if (r.k === 'grp') rows.push(['grp', [r.label]]);
        else rows.push([r.k === 'total' ? 'total' : 'row', [r.label].concat([0, 1, 2].map(i => money((r.vals || [])[i])))]);
      }
    } else {
      const VAL = job.valores || {};
      const vrow = (rid, label) => ['row', [label].concat((VAL[rid] || [null, null, null]).map(money))];
      const luzAreas = AREAS.filter(a => items.some(i => P[i.p].s === 'luz' && i.area === a));
      if (used.includes('cinema')) rows.push(['grp', ['HOME CINEMA']], vrow('cinema', 'Home Cinema (equipamentos, instalação, programação e configuração)'));
      if (used.includes('proj')) rows.push(['grp', ['SISTEMA DE PROJEÇÃO (PROJETOR NÃO INCLUSO)']], vrow('proj', 'Sistema de projeção (equipamentos, instalação, programação e configuração)'));
      for (const a of AREAS) if (items.some(i => i.area === a && P[i.p].s === 'som' && !P[i.p].rack)) rows.push(['grp', ['SOM AMBIENTE — ' + a.toUpperCase()]], vrow('som:' + a, 'Som ambiente — ' + a + ' (equipamentos, instalação, programação e configuração)'));
      for (const a of luzAreas) rows.push(['grp', ['CONTROLE DE ILUMINAÇÃO — ' + a.toUpperCase()]], vrow('luz:' + a, 'Controle de iluminação — ' + a + ' (equipamentos, instalação, programação e configuração)'));
      if (extras.ar) rows.push(['grp', ['CONTROLE DE AR CONDICIONADO']], vrow('ar', 'Controle de ar condicionado (interface de controle, instalação, programação e configuração)'));
      rows.push(['grp', ['INTEGRAÇÃO E CONTROLE DE SISTEMA, REDE WI-FI E CABEADA, CÂMERAS E PONTOS DE TV']], vrow('integ', 'Integração e controle do sistema (hardware, software, análise e desenvolvimento de programação)'));
      if (used.includes('rede') || used.includes('cam')) rows.push(['row', ['Rede Wi-Fi e cabeada e câmeras de monitoramento (ativos: switches, roteador, access points, gravador e câmeras)', 'COMPRA DIRETA NO SITE', 'COMPRA DIRETA NO SITE', 'COMPRA DIRETA NO SITE']],
        vrow('rede', 'Rede Wi-Fi, cabeada e câmeras (passivos: cabeamento estruturado, rack, réguas de energia, acessórios e conectores)'));
      if (used.includes('tv')) rows.push(vrow('tv', 'Pontos de TV (cabeamento estruturado, suporte, instalação, programação e configuração)'));
      const keys = Object.keys(VAL);
      const tot = [0, 1, 2].map(k => keys.length ? keys.reduce((a, x) => a + (VAL[x][k] != null ? VAL[x][k] : 0), 0) : null);
      rows.push(['total', ['TOTAL'].concat(tot.map(money))]);
      if (extras.energia) rows.push(['grp', ['GERENCIAMENTO REMOTO']], vrow('energia', 'Gerenciamento remoto de energia (nobreak gerenciável para suporte remoto ao sistema)'));
      rows.push(['total', ['TOTAL SOLUÇÃO'].concat(tot.map(money))]);
    }
    table(d, 1.5, 6.6, 18.0, [10.8, 2.4, 2.4, 2.4], rows, 7, .62); }

  /* ───── itens adicionais (slide 35): only with projection; otherwise lift the payment block ───── */
  if (!used.includes('proj')) {
    const d = await sdoc(T(35)); dropOle(d);
    const ti = shape(d, 'Título'); setText(ti, 'Condições de pagamento'); remove(shape(d, 'Pagamento'));
    const xf = first(ti, NS.a, 'xfrm'); const ext = xf && first(xf, NS.a, 'ext'); if (ext) ext.setAttribute('cx', String(Cm(18)));
    const cx = shape(d, 'CaixaDeTexto 15'); const off = cx && offOf(cx); if (off) off.setAttribute('y', String(Cm(5.6)));
  }

  /* ───── listas de equipamentos A/B/C (slides 36–38) ───── */
  let listas = job.listas;
  if (!Array.isArray(listas) || !listas.length) {
    listas = [0, 1, 2].map(o => {
      const out = [];
      for (const sid of SYS_ORDER) {
        const its = items.filter(i => P[i.p].s === sid); if (!its.length) continue;
        for (const p of [...new Set(its.map(i => i.p))]) {
          const sel = its.filter(i => i.p === p); let where;
          if (P[p].rack) where = 'Rack de equipamentos';
          else { const c = Counter(); sel.forEach(i => c.add(i.room || 'A definir')); where = [...c].map(([r, q]) => q > 1 ? r + ' (' + q + ')' : r).join(', '); }
          out.push({ sis: sid, nome: gname(p, o), ambientes: where, qtd: sel.length });
        }
      }
      return out;
    });
  }
  const sysOrderAll = SYS_ORDER.concat(CAT.systems.map(s => s.id).filter(s => !SYS_ORDER.includes(s)));
  const LISTA = [36, 37, 38];
  for (let o = 0; o < 3; o++) {
    const s = T(LISTA[o]); const d = await sdoc(s);
    if (o >= listas.length) { const ix = order.indexOf(s); if (ix >= 0) order.splice(ix, 1); continue; }
    remove(shape(d, 'Lista de equipamentos — substituir')); remove(shape(d, 'Campo da lista'));
    const rows = [['head', ['Equipamento', 'Ambientes', 'Qtd']]];
    const L = listas[o] || [];
    const sisList = sysOrderAll.filter(sid => L.some(x => x.sis === sid)).concat([...new Set(L.map(x => x.sis))].filter(sid => !sysOrderAll.includes(sid)));
    for (const sid of sisList) {
      rows.push(['grp', [((SYS[sid] && SYS[sid].n) || String(sid || 'Outros')).toUpperCase()]]);
      for (const x of L.filter(x => x.sis === sid)) rows.push(['row', [x.nome, x.ambientes || '', typeof x.qtd === 'number' ? fmtInt(x.qtd) : String(x.qtd)]]);
    }
    table(d, 1.5, 6.6, 18.0, [6.6, 10.0, 1.4], rows, 7, .55);
  }

  /* ───── próximos passos ───── */
  { const d = await sdoc(T(39)); const sh = shape(d, 'Consultor');
    if (sh) setText(sh, 'Consultor responsável: ' + (job.consultor || '') + '\nContato: ' + (job.contato || '')); }

  /* ───── v325: briefing técnico (slides 53–54) preenchido com as respostas do passo Briefing ───── */
  if (job.briefing && Array.isArray(job.briefing.secoes) && job.briefing.secoes.length) {
    const d0 = await sdoc(T(53));
    const pS = shape(d0, 'Seção do briefing'), pC = shape(d0, 'Campo editável');
    if (pS && pC) {
      const protoS = pS.cloneNode(true), protoC = pC.cloneNode(true);
      const TOP = 6.75, BOT = 27.7, W = 18.0, LH = 0.405, CPL = 100, FS = 950, HS = 1250;
      const lines = t => Math.max(1, String(t).split('\n').reduce((a, l) => a + Math.max(1, Math.ceil(l.length / CPL)), 0));
      /* blocos: um título + suas linhas; um bloco não se parte entre páginas (cabe sempre numa página) */
      const blocks = job.briefing.secoes.map(sc => ({ t: sc.t, ls: (sc.linhas || []).map(String) }));
      const hOf = b => 0.62 + 0.14 + b.ls.reduce((a, l) => a + lines(l) * LH + 0.1, 0) + 0.32;
      const pages = [[]]; let y = TOP;
      for (const b of blocks) { const h = hOf(b); if (y + h > BOT && pages[pages.length - 1].length) { pages.push([]); y = TOP; } pages[pages.length - 1].push(b); y += h; }
      const slides = [T(53), T(54)];
      const at = order.indexOf(T(54));
      for (let k = 2; k < pages.length; k++) { const np = await duplicate(T(54)); slides.push(np); order.splice(at + k - 1, 0, np); }
      if (pages.length < 2) { const ix = order.indexOf(T(54)); if (ix >= 0) order.splice(ix, 1); }
      const fix = (el, x, yy, w, h, sz) => {
        const c = first(el, NS.p, 'cNvPr'); const d = el.ownerDocument; c.setAttribute('id', String(newId(d)));
        all(c, NS.a, 'extLst').forEach(remove);
        const xf = first(el, NS.a, 'xfrm'); const off = first(xf, NS.a, 'off'), ext = first(xf, NS.a, 'ext');
        off.setAttribute('x', String(Cm(x))); off.setAttribute('y', String(Cm(yy))); ext.setAttribute('cx', String(Cm(w))); ext.setAttribute('cy', String(Cm(h)));
        all(el, NS.a, 'rPr').concat(all(el, NS.a, 'defRPr')).forEach(r => r.setAttribute('sz', String(sz)));
      };
      for (let k = 0; k < pages.length; k++) {
        const d = await sdoc(slides[k]);
        shapesNamed(d, 'Seção do briefing').concat(shapesNamed(d, 'Campo editável')).forEach(remove);
        const ti = shape(d, 'Título'); if (ti) setText(ti, 'Arquitetura do Sistema (' + (k + 1) + '/' + pages.length + ')');
        let yy = TOP;
        for (const b of pages[k]) {
          const hs = d.importNode(protoS, true); setText(hs, b.t); fix(hs, 1.5, yy, W, 0.62, HS); addShape(d, hs); yy += 0.62 + 0.14;
          for (const l of b.ls) { const h = lines(l) * LH; const cf = d.importNode(protoC, true); setText(cf, l); fix(cf, 1.5, yy, W, h + 0.05, FS); addShape(d, cf); yy += h + 0.1; }
          yy += 0.32;
        }
      }
    }
  }

  /* ───── reorder, delete unused pages, renumber ───── */
  const keep = new Set(order.map(s => s.path));
  const allSlides = tplSlides.concat([...docs.keys()].filter(p => /^ppt\/slides\/slide\d+\.xml$/.test(p) && !tplSlides.some(t => t.path === p)).map(p => ({ path: p })));
  for (const s of tplSlides) {
    if (keep.has(s.path)) continue;
    sldIdLst.removeChild(s.el);
    const r = relMap(presRels)[s.rid]; if (r) presRels.documentElement.removeChild(r);
    // its notes page goes with it
    const rd = await doc(relsPath(s.path));
    if (rd) for (const r of kids(rd.documentElement, NS.rel, 'Relationship')) if (r.getAttribute('Type') === RT.notes) {
      const np = resolve(s.path, r.getAttribute('Target')); zip.remove(np); zip.remove(relsPath(np)); dropOverride(np); docs.delete(np); docs.delete(relsPath(np));
    }
    zip.remove(s.path); zip.remove(relsPath(s.path)); docs.delete(s.path); docs.delete(relsPath(s.path)); dropOverride(s.path);
  }
  order.forEach(s => { sldIdLst.removeChild(s.el); sldIdLst.appendChild(s.el); });
  for (let k = 0; k < order.length; k++) {
    const d = await sdoc(order[k]); const sh = shape(d, 'Número da página');
    if (sh) setText(sh, p2(k + 1));
  }
  /* app.xml slide count */
  const app = await doc('docProps/app.xml');
  if (app) { const sl = app.getElementsByTagName('Slides')[0]; if (sl) sl.textContent = String(order.length); }

  /* ───── write back + drop media/embeddings no page uses any more ───── */
  const ser = new XS();
  for (const [path, d] of docs) {
    if (!zip.file(path) && !/^ppt\/slides\//.test(path) && !/\.rels$/.test(path)) continue;
    let s = ser.serializeToString(d); if (!/^<\?xml/.test(s)) s = XMLDECL + s;
    zip.file(path, s);
  }
  const usedTargets = new Set();
  const relFiles = []; zip.forEach(p => { if (/\.rels$/.test(p)) relFiles.push(p); });
  const relTxt = await Promise.all(relFiles.map(rp => zip.file(rp).async('string')));
  for (let ri = 0; ri < relFiles.length; ri++) {
    const rp = relFiles[ri], txt = relTxt[ri];
    const owner = rp.replace(/_rels\/([^/]+)\.rels$/, '$1');
    const re = /Target="([^"]+)"([^>]*)/g; let m;
    while ((m = re.exec(txt))) { if (/TargetMode="External"/.test(m[2])) continue; usedTargets.add(m[1].startsWith('/') ? m[1].slice(1) : resolve(owner, m[1])); }
  }
  const drop = []; zip.forEach((p, f) => { if (!f.dir && /^ppt\/(media|embeddings)\/[^/]+$/.test(p) && !usedTargets.has(p)) drop.push(p); });
  drop.forEach(p => zip.remove(p));
  /* photos are already compressed: store them as-is (recompressing them is what made the browser slow) */
  const mediaFiles = []; zip.forEach((p, f) => { if (!f.dir && /^ppt\/media\/.+\.(png|jpe?g|gif|wdp|emf)$/i.test(p)) mediaFiles.push(p); });
  const mediaBytes = await Promise.all(mediaFiles.map(p => zip.file(p).async('uint8array')));
  mediaFiles.forEach((p, i) => zip.file(p, mediaBytes[i], { compression: 'STORE' }));

  const blob = await zip.generateAsync({ type: opts.type || 'blob', compression: 'DEFLATE', compressionOptions: { level: 6 },
    mimeType: 'application/vnd.openxmlformats-officedocument.presentationml.presentation' });
  const limpa = s => String(s == null ? '' : s).normalize('NFC').replace(/[\\/:*?"<>|\u0000-\u001f]+/g, '').trim().replace(/\s+/g, '_');
  const nome = [limpa(job.numero), limpa(job.cliente), 'Proposta_2026'].filter(Boolean).join('_') + '.pptx';
  return { nome, blob, paginas: order.length };
}

root.GERADOR_TAAG = { gerar, versao: 'v277' };
})(typeof window !== 'undefined' ? window : globalThis);
