/* /api/frete-correios — estimativa de frete dos Correios (PAC e SEDEX) para a Focal (14/12/2026)
   Pedido do Bruno (14/12): "we need to know how much it will be the cost of frete (if we deliver to the client)".
   O Financeiro indicou a calculadora pública https://www2.correios.com.br/sistemas/precosPrazos/ (e-mail de 30/11).
   A TAAG não tem contrato com os Correios, então a API oficial (CWS) não serve: esta rota preenche a MESMA calculadora
   pública, um volume por vez, para PAC (04510) e SEDEX (04014), e devolve preço e prazo. É uma ESTIMATIVA — o próprio
   site diz que o preço "é meramente informativo, devendo ser confirmado no ato da postagem".
   POST { cepDestino, cepOrigem?, volumes:[{peso,alt,larg,comp,qtd}] }
   → { ok, origem, destino, pac:{ok,valor,prazo,erro}, sedex:{ok,valor,prazo,erro}, volumes:[…], quando }
   Nada é gravado; nenhum dado de cliente além do CEP sai daqui. */
const URL_CALC = 'https://www2.correios.com.br/sistemas/precosPrazos/prazos.cfm';
const SERV = { pac: '04510', sedex: '04014' };
const ORIGEM_PADRAO = '01442000'; /* Boutique Focal — Al. Gabriel Monteiro da Silva, 334 */
const NS = [31, 32, 33, 34, 1, 2, 3, 4, 5, 6, 7, 14, 15, 16, 17, 18, 19, 20, 8, 9, 10, 11, 12, 13, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30];
const TIPO = [31, 32, 33, 34, 8, 12, 22];
const PESOS = [0.3, ...Array.from({ length: 30 }, (_, i) => i + 1)];

const soDig = s => String(s == null ? '' : s).replace(/\D/g, '');
const cepFmt = c => c.slice(0, 5) + '-' + c.slice(5);
const hojeBR = () => { const d = new Date(Date.now() - 3 * 36e5); const p = n => String(n).padStart(2, '0'); return p(d.getUTCDate()) + '/' + p(d.getUTCMonth() + 1) + '/' + d.getUTCFullYear(); };
const num = s => { const v = parseFloat(String(s).replace(/\./g, '').replace(',', '.')); return isFinite(v) ? v : null; };

/* limites da caixa dos Correios: cada lado até 100 cm, soma até 200 cm, até 30 kg; mínimos 16 × 11 × 2 cm */
export function normaliza(v) {
  let dims = [+v.alt || 0, +v.larg || 0, +v.comp || 0].map(x => Math.ceil(x)).sort((a, b) => a - b);
  let [alt, larg, comp] = dims; alt = Math.max(alt, 2); larg = Math.max(larg, 11); comp = Math.max(comp, 16);
  const peso = +v.peso || 0; const qtd = Math.max(1, Math.round(+v.qtd || 1));
  let erro = '';
  if (!(peso > 0)) erro = 'sem peso';
  else if (peso > 30) erro = 'acima de 30 kg (limite dos Correios)';
  else if (comp > 100 || larg > 100 || alt > 100) erro = 'lado maior que 100 cm (limite dos Correios)';
  else if (alt + larg + comp > 200) erro = 'soma dos lados acima de 200 cm (limite dos Correios)';
  const pesoTab = PESOS.find(x => x >= peso - 1e-9) || 30;
  return { alt, larg, comp, peso, pesoTab, qtd, erro };
}

function corpo(origem, destino, servico, v) {
  const b = new URLSearchParams(); const hoje = hojeBR();
  b.append('data', hoje); b.append('dataAtual', hoje); b.append('cepOrigem', cepFmt(origem)); b.append('cepDestino', cepFmt(destino));
  b.append('servico', servico); b.append('Selecao', ''); b.append('Formato', '1'); b.append('embalagem1', 'outraEmbalagem1'); b.append('embalagem2', '');
  b.append('Altura', String(v.alt)); b.append('Largura', String(v.larg)); b.append('Comprimento', String(v.comp)); b.append('Diametro', '');
  NS.forEach(n => { b.append('Selecao' + n, ''); b.append('proCod_in_' + n, ''); if (n === 31) b.append('nomeEmbalagemCaixa', ''); if (n === 8) b.append('nomeEmbalagemEnvelope', ''); if (TIPO.includes(n)) b.append('TipoEmbalagem' + n, ''); });
  b.append('valorDeclarado', ''); b.append('peso', String(v.pesoTab)); b.append('Calcular', 'Calcular');
  return b;
}

export function leResposta(html) {
  const t = String(html).replace(/<script[\s\S]*?<\/script>/gi, ' ').replace(/<style[\s\S]*?<\/style>/gi, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ');
  const mv = t.match(/Valor total[^R]{0,40}R\$\s*([\d.]+,\d{2})/i) || t.match(/Pre[çc]o do servi[çc]o:?\s*R\$\s*([\d.]+,\d{2})/i);
  const mp = t.match(/Dia da Postagem\s*\+\s*(\d+)\s*dias?\s*[úu]te?i?s?/i);
  if (mv) return { ok: true, valor: num(mv[1]), prazo: mp ? +mp[1] : null };
  const me = t.match(/\((?:PAC|SEDEX)[^)]*\)\s*-\s*([^.]{3,160}\.)/i) || t.match(/(ERP-\d+:[^.]{3,160}\.)/i);
  if (me) return { ok: false, erro: me[1].trim() };
  if (/P[ÁA]GINA COM ERRO/i.test(t)) return { ok: false, erro: 'a calculadora dos Correios respondeu com erro' };
  return { ok: false, erro: 'não foi possível ler a resposta dos Correios' };
}

async function consulta(origem, destino, servico, v) {
  const ctl = new AbortController(); const tm = setTimeout(() => ctl.abort(), 12000);
  try {
    const r = await fetch(URL_CALC, { method: 'POST', signal: ctl.signal, headers: { 'content-type': 'application/x-www-form-urlencoded', 'user-agent': 'Mozilla/5.0 (SYSTAAG; estimativa de frete)', referer: 'https://www2.correios.com.br/sistemas/precosPrazos/' }, body: corpo(origem, destino, servico, v) });
    if (!r.ok) return { ok: false, erro: 'Correios respondeu ' + r.status };
    const txt = new TextDecoder('iso-8859-1').decode(await r.arrayBuffer());
    return leResposta(txt);
  } catch (e) { return { ok: false, erro: e && e.name === 'AbortError' ? 'os Correios demoraram a responder' : 'sem resposta dos Correios' }; }
  finally { clearTimeout(tm); }
}

export default async function handler(req, res) {
  res.setHeader('cache-control', 'no-store');
  if (req.method !== 'POST') { res.status(405).json({ ok: false, erro: 'use POST' }); return; }
  let b = req.body; if (typeof b === 'string') { try { b = JSON.parse(b); } catch (e) { b = {}; } } b = b || {};
  const destino = soDig(b.cepDestino); const origem = soDig(b.cepOrigem) || ORIGEM_PADRAO;
  if (destino.length !== 8 || origem.length !== 8) { res.status(400).json({ ok: false, erro: 'CEP precisa ter 8 dígitos' }); return; }
  const vols = (Array.isArray(b.volumes) ? b.volumes : []).slice(0, 12).map(normaliza);
  if (!vols.length) { res.status(400).json({ ok: false, erro: 'nenhum volume' }); return; }
  const fora = vols.filter(v => v.erro);
  if (fora.length) { res.status(200).json({ ok: false, foraDoLimite: true, erro: fora[0].erro, volumes: vols, origem, destino }); return; }
  const out = { ok: true, origem, destino, volumes: vols, quando: new Date().toISOString() };
  await Promise.all(Object.entries(SERV).map(async ([k, cod]) => {
    const rs = await Promise.all(vols.map(v => consulta(origem, destino, cod, v)));
    const ruim = rs.find(r => !r.ok);
    if (ruim) { out[k] = { ok: false, erro: ruim.erro }; return; }
    out[k] = { ok: true, valor: Math.round(rs.reduce((a, r, i) => a + r.valor * vols[i].qtd, 0) * 100) / 100, prazo: Math.max(...rs.map(r => r.prazo || 0)) || null, porVolume: rs.map(r => r.valor) };
  }));
  if (!out.pac.ok && !out.sedex.ok) out.ok = false, out.erro = out.pac.erro || out.sedex.erro;
  res.status(200).json(out);
}
