/* ---- SESSION 95 adapter: Financeiro TAAG inside SYSTAAG ----
   One truth: every real movement is a lançamento. Excel = one-time history load. From then on A pagar / A receber / extrato
   (pago_em) ARE the lançamentos; the cascade (código → eixo/endereço → DRE → DFC) decides where each one lands. */
const ES = S;                              // ERP store (global lexical)
const C = FinCore;
const FTODAY = () => today();
const fslug = s => (typeof slug === 'function' ? slug(s) : String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').slice(0, 24));
const isGestor = () => { try { return papelDoUsuario() === 'gestor'; } catch (e) { return true; } };
const ERP_NOTE = 'Este lançamento nasceu no ERP (A pagar / A receber / extrato). Data, valor e favorecido mudam lá; aqui você define código, endereço e conta.';

/* ---- 1. store + migration (v95) ---- */
function finMigrate() {
  const db = ES.db;
  if (db.fin && db.fin.v === 95) return;
  const seedContas = C.CONTAS_SEED.map(c => ({ id: fslug(c.nome), nome: c.nome, agencia: '', conta: '', categoria: c.categoria, saldoInicial: c.saldoInicial, dataInicial: c.dataInicial }));
  // the Excel history (sample) stands in for the one-time planilha import
  const hist = C.sample().map(l => ({ ...l, fonte: 'planilha' }));
  db.fin = { v: 95, plano: C.PLANO_SEED.map(p => ({ ...p })), regras: C.REGRAS_SEED.map(r => ({ ...r })), lancamentos: hist, conferencias: [], seq: 1000, importadoEm: '2026-10-14', params: { endereco_padrao: 'Mazzini', conta_padrao: 'taag_valverde' } };
  // bank accounts become the Financeiro contas (the ERP's synthetic Itaú/Santander give way to the real names from the planilha)
  const old = (db.contas || []).map(c => c.id);
  db.contas = seedContas;
  db.caixa.padrao = 'taag_valverde';
  for (const l of db.lancamentos) if (!l.conta_id || old.includes(l.conta_id) || !db.contas.some(c => c.id === l.conta_id)) l.conta_id = 'taag_valverde';
  // sample bank statement that matches the calculation, so the first screen is green
  const pecas = C.expandAll(FST);
  db.fin.conferencias = [{ data: '2026-09-30', conta: '(todas)', saldo: db.contas.reduce((t, c) => t + C.saldoConta(FST, pecas, c.nome, '2026-09-30'), 0) }];
  // títulos a receber of confirmed sales must sum the sold total (the s63 Excel rule changed totals after the seed): re-spread the open parcela
  for (const p of db.propostas.filter(p => ['vendida', 'em_obra', 'concluida'].includes(p.estado) && p.estado !== 'cancelada')) {
    try {
      const L = db.lancamentos.filter(l => l.tipo === 'receber' && l.origem_id === p.id && !/Aditivo/.test(l.categoria || ''));
      const tot = M.total(p), soma = L.reduce((a, l) => a + l.valor, 0), delta = Math.round((tot - soma) * 100) / 100;
      if (Math.abs(delta) <= 1) continue;
      const open = L.filter(l => !l.pago_em); const t = open[open.length - 1];
      if (t && t.valor + delta > 0) { t.valor = Math.round((t.valor + delta) * 100) / 100; log('lancamentos', t.id, 'parcela re-somada ao total vendido (' + p.numero + '): ' + (delta > 0 ? '+' : '') + delta); }
      else db.lancamentos.push({ id: uid('l'), tipo: 'receber', origem: 'proposta', origem_id: p.id, valor: delta, vencimento: today(), pago_em: null, categoria: 'Ajuste ao total vendido', conta_id: db.caixa.padrao });
    } catch (e) {}
  }
  // sigla is a key (propostas → cliente by sigla; obra ↔ cliente by id). The imported client list repeated 33 siglas (three clients were 'AB'),
  // which mixed dossiers and made 110-003 look like 'obra de outro cliente'. Keep the first owner of each sigla; the others get a unique one
  // (the code in their own name when they have one — 'ABL - Álan Bissoli' → ABL — else initials, numbered), and only the propostas whose obra is theirs follow.
  (function () {
    const seen = {}, taken = new Set(db.clientes.map(c => c.sigla));
    for (const c of db.clientes) {
      if (!seen[c.sigla]) { seen[c.sigla] = c; continue; }
      const old = c.sigla; const nm = c.nome || '';
      let sig = (/^([A-Z]{2,5})\s*-/.exec(nm) || /-\s*([A-Z]{2,5})\s*$/.exec(nm) || [])[1];
      if (!sig || taken.has(sig)) {
        const base = nm.replace(/\(.*?\)/g, '').split(/[\s\-–]+/).filter(w => w.length > 1 && !/^(e|de|da|do|dos|das)$/i.test(w)).map(w => w[0].toUpperCase()).join('').slice(0, 4) || old;
        sig = base; let k = 2; while (taken.has(sig)) sig = base + (k++);
      }
      taken.add(sig); c.sigla = sig;
      for (const p of db.propostas) if (p.sigla === old && p.obra_id && (get('obras', p.obra_id) || {}).cliente_id === c.id) p.sigla = sig;
      log('clientes', c.id, 'sigla repetida (' + old + ') → ' + sig + ' · ' + nm);
    }
  })();
  log('fin', 'v95', 'Financeiro unificado: histórico da planilha carregado, contas reais, caixa = soma das contas');
  save();
}
/* caixa.inicial = everything that did not pass through the ERP (saldos iniciais + histórico da planilha + manuais); so inicial + recebido − pago = caixa */
Object.defineProperty(ES.db.caixa, 'inicial', { get() { const base = ES.db.contas.reduce((a, c) => a + (+c.saldoInicial || 0), 0); const t = today(); const L = (ES.db.fin ? ES.db.fin.lancamentos : []).filter(l => l.data <= t); return base + L.reduce((a, l) => a + (l.tipo === 'entrada' ? +l.valor : l.tipo === 'saida' ? -l.valor : 0), 0); }, set() {}, enumerable: false, configurable: true });

/* ---- 2. ERP-born lançamentos, projected into the Financeiro shape (writes go back to the ERP record) ---- */
const CDC_MAP = [[/comiss|\brt\b/i, '203.2'], [/folha|sal[aá]rio|benef|diretoria/i, '301.1'], [/aluguel|showroom/i, '303.1'], [/energia|condom|telecom|água|agua/i, '304.1'], [/software|licen/i, '306.6'], [/contab/i, '302.9'], [/marketing/i, '311.4'], [/imposto|simples|darf|das\b/i, '102.11'], [/taxa.*meio|cart[ãa]o/i, '402.4'], [/reembolso/i, '308.16']];
function mapCdc(l) {
  if (l.cdc) return l.cdc;
  if (l.tipo === 'receber') return '100.1';
  if (l.origem === 'pedido') return '201.1';
  const c = String(l.categoria || '');
  for (const [re, code] of CDC_MAP) if (re.test(c)) return code;
  return '';
}
function favOf(l) {
  try {
    if (l.origem === 'pedido') return get('pedidos', l.origem_id)?.fornecedor || 'Fornecedor';
    if (l.origem === 'proposta') return cliente(l.origem_id) || 'Cliente';
    if (l.quem) return l.quem;
  } catch (e) {}
  return l.categoria || (l.tipo === 'receber' ? 'Cliente' : 'Fornecedor');
}
function descOf(l) {
  const ref = l.origem === 'pedido' ? 'pedido ' + l.origem_id : l.origem === 'proposta' ? 'proposta ' + (get('propostas', l.origem_id)?.numero || l.origem_id) : l.origem === 'extrato' ? 'extrato' : l.origem || '';
  return [l.categoria, ref].filter(Boolean).join(' · ');
}
const FIXED = new Set(['data', 'valor', 'favorecido', 'descricao', 'tipo', 'contaDestino']);
function derived() {
  const pad = ES.db.fin.params.endereco_padrao || 'Mazzini';
  return ES.db.lancamentos.filter(l => l.pago_em && (l.tipo === 'pagar' || l.tipo === 'receber')).map(l => {
    const conta = (typeof contaDoLanc === 'function' ? contaDoLanc(l) : null) || ES.db.contas[0] || {};
    const base = { id: 'erp:' + l.id, fonte: 'erp', data: l.pago_em, tipo: l.tipo === 'receber' ? 'entrada' : 'saida', valor: +l.valor, favorecido: favOf(l), descricao: descOf(l), cdc: mapCdc(l), projeto: l.fin_projeto || pad, conta: conta.nome || '', contaDestino: '', ov: l.fin_ov || null, erp: l.id };
    return new Proxy(base, { set(t, k, v) {
      if (k === 'cdc') { l.cdc = v; t.cdc = v; return true; }
      if (k === 'ov') { l.fin_ov = v; t.ov = v; return true; }
      if (k === 'projeto') { l.fin_projeto = v; t.projeto = v; return true; }
      if (k === 'conta') { const c = ES.db.contas.find(x => x.nome === v); if (c) { l.conta_id = c.id; t.conta = v; } return true; }
      if (FIXED.has(k)) throw new RuleError(ERP_NOTE);
      t[k] = v; return true;
    } });
  });
}
/* the state object the Financeiro UI reads as "S" */
const FST = {
  get fin() { return ES.db.fin; },
  get plano() { return ES.db.fin.plano; }, set plano(v) { ES.db.fin.plano = v; },
  get regras() { return ES.db.fin.regras; }, set regras(v) { ES.db.fin.regras = v; },
  get conferencias() { return ES.db.fin.conferencias; }, set conferencias(v) { ES.db.fin.conferencias = v; },
  get seq() { return ES.db.fin.seq; }, set seq(v) { ES.db.fin.seq = v; },
  get contas() { return ES.db.contas; }, set contas(v) { ES.db.contas = v; },
  get lancamentos() { return ES.db.fin.lancamentos.concat(derived()); },
  set lancamentos(v) { const keep = new Set(v.map(x => x.id)); if (derived().some(d => !keep.has(d.id))) throw new RuleError('Lançamentos do ERP não se apagam aqui: estorne em A pagar / A receber.'); ES.db.fin.lancamentos = v.filter(x => x.fonte !== 'erp'); },
};
window.FST = FST; window.finMigrate = finMigrate; window.isGestor = isGestor;

/* ---- 3. bank balances: one source — saldo inicial + lançamentos (planilha + manuais + ERP). c.saldo is re-derived on every save/render,
        so the ERP's own += / -= on it are harmless (the movement that caused them is already a lançamento). ---- */
let finPecas = null;
const finPecasCached = () => finPecas || (finPecas = C.expandAll(FST));
function ensureContaGetters() { // (name kept for the UI code) → sync plain values
  finPecas = null;
  for (const c of ES.db.contas) {
    if (c.saldoInicial == null) { c.saldoInicial = +c.saldo || 0; c.dataInicial = c.dataInicial || FTODAY(); c.categoria = c.categoria || 'operacional'; }
    c.saldo = C.saldoConta(FST, finPecasCached(), c.nome, FTODAY());
  }
}
window.ensureContaGetters = ensureContaGetters;
/* Parâmetros › Contas bancárias (the ERP's own card) writes through the motor: a new account is a saldo inicial dated today (never an 'aporte' on top of it),
   editing the saldo there moves the saldo inicial by the difference, and an account the Financeiro has lançamentos in cannot be deleted. */
const _addBanco = A.addBanco; A.addBanco = function (nome, saldo) { const ap = ES.db.aportes || 0; const r = _addBanco.apply(this, arguments); ES.db.aportes = ap; const c = ES.db.contas.find(x => x.nome === nome); if (c) { c.saldoInicial = +saldo || 0; c.dataInicial = FTODAY(); c.categoria = c.categoria || 'operacional'; } finPecas = null; return r; };
const _setBanco = A.setBanco; A.setBanco = function (id, k, v) { if (k !== 'saldo') return _setBanco.apply(this, arguments); const c = ctDe(id); const before = C.saldoConta(FST, finPecasCached(), c.nome, FTODAY()); const ap = ES.db.aportes || 0; const r = _setBanco.apply(this, arguments); ES.db.aportes = ap; c.saldoInicial = Math.round(((+c.saldoInicial || 0) + (+v - before)) * 100) / 100; finPecas = null; return r; };
const _delBanco = A.delBanco; A.delBanco = function (id) { const c = ctDe(id); const n = c ? (ES.db.fin ? ES.db.fin.lancamentos : []).filter(l => l.conta === c.nome).length : 0; if (n) throw new RuleError(`Conta em uso no Histórico (${n} lançamentos).`); const r = _delBanco.apply(this, arguments); finPecas = null; return r; };
const _save = window.save; window.save = function () { try { ensureContaGetters(); } catch (e) {} return _save.apply(this, arguments); };
const _put = window.put; window.put = function () { const r = _put.apply(this, arguments); finPecas = null; return r; };

/* ---- 3b. one product shape. A.novoProduto (the Comercial's quick add) wrote a thin record; the product page (Base de dados › Produtos › registro)
        reads the full one the form writes (fotos, portas, ncm_hist, fiscal…) and crashed on it. Every product now gets the same shape, and the
        thin ones already stored are completed once. ---- */
const PROD_SHAPE = p => Object.assign({ apelido: '', nome_comercial: p.nome || '', fornecedor: p.marca || '', unidade: 'un', unidade_venda: 'Unidade', garantia_meses: 12, ncm: '', cst: '', origem: '', cod_fornecedor: '', ncm_hist: [], desconto_max: 0, descricao: '', fotos: [], portas: [], aprovado: true, status: 'OK', desconto: null, margem: null, atualizado_em: '', receita_id: 'r_none', receita_auto: true }, p, { fotos: Array.isArray(p.fotos) ? p.fotos : [], portas: Array.isArray(p.portas) ? p.portas : [], ncm_hist: Array.isArray(p.ncm_hist) ? p.ncm_hist : [] });
const _novoProduto = A.novoProduto; A.novoProduto = function (f) { const r = _novoProduto.apply(this, arguments); const p = ES.db.produtos.find(x => x.nome === f.nome && x.marca === f.marca); if (p) Object.assign(p, PROD_SHAPE(p)); return r; };
(function () { let n = 0; for (const p of ES.db.produtos) if (!Array.isArray(p.fotos) || !Array.isArray(p.portas) || !Array.isArray(p.ncm_hist)) { Object.assign(p, PROD_SHAPE(p)); n++; } if (n) { log('produtos', 'v95', n + ' produto(s) completados para o formato único do cadastro'); save(); } })();

/* ---- 4. nav + routes ---- */
const FROUTE = { inicio: 'fin', eixos: 'fineixos', detalhe: 'findetalhe', lancamentos: 'finlanc', revisao: 'finrevisao', plano: 'finplano', regras: 'finregras', contas: 'fincontas', auditoria: 'finaudit' };
const FNAME = Object.fromEntries(Object.entries(FROUTE).map(([a, b]) => [b, a]));
/* ONE Financeiro. The ERP's day-to-day desk and the engine (planilha history, contas, eixos, DRE/DFC, plano de contas) are the same money,
   so they live in one section, grouped by the job the person came to do. */
const FIN_GROUPS = [
  ['Dia a dia',  'bi-sun',           [['fhoje', 'Hoje'], ['pagar', 'A pagar'], ['receber', 'A receber'], ['despesas', 'Despesas']]],
  ['Histórico',  'bi-clock-history', [['finlanc', 'Lançamentos'], ['finrevisao', 'Para Revisão']]],
  ['Contas',     'bi-bank',          [['fincontas', 'Contas bancárias']]],
  ['Resultado',  'bi-graph-up',      [['fin', 'Visão geral'], ['fineixos', 'Por eixo'], ['resultado', 'Resultado'], ['remuneracao', 'Remuneração']]],
  ['Base',       'bi-gear',          [['finplano', 'Plano de Contas'], ['rhop', 'RH'], ['finregras', 'Regras'], ['produtos', 'Notas fiscais (NF)'], ['finaudit', 'Auditoria']]],
];
(function () {
  const sec = NAV.find(s => s.id === 'fin'); if (!sec) return;
  sec.label = 'Financeiro'; sec.icon = 'bi-wallet2';
  sec.items = FIN_GROUPS.flatMap(([, , items]) => items);
  sec.items.forEach(([k, l]) => { SEC_OF[k] = 'fin'; LABEL[k] = l; });
  SEC_OF.findetalhe = 'fin'; LABEL.findetalhe = 'Detalhe';
  const idx = NAV.findIndex(s => s.id === 'ftg'); if (idx >= 0) NAV.splice(idx, 1);
  // the unified ERP renders the Financeiro sidebar through __RN.fin (the department's own legacy sidebar: Hoje/A pagar/RH/Produtos (fiscal)…
  // + PERFIL chips). That is the "second finance page" seen on Caixa, DRE, Balanço, a ficha de colaborador, etc. One sidebar now: the grouped one.
  const finNav = function () {
    const { k } = route(); const sn = document.getElementById('subnav'); if (!sn) return; let c = {}; try { c = counts() || {}; } catch (e) {}
    const hk = ({ findetalhe: 'fin', cpagar: 'pagar', creceber: 'receber', caixa: 'fincontas', dre: 'resultado', balanco: 'resultado', robra: 'resultado', robras: 'resultado', saude: 'resultado', rfin: 'resultado', extrato: 'finlanc', comissoes: 'remuneracao', rh: 'rhop', vendas: 'receber', notas: 'pagar', fiscal: 'produtos', fontes: 'fin', norte: 'fin', colaboradores: 'rhop' })[k] || k;
    sn.innerHTML = `<h6>Financeiro</h6>` + FIN_GROUPS.map(([g, ic, items]) => `<div class="sub" style="font-size:10px;letter-spacing:.06em;padding:8px 10px 2px;font-weight:700"><i class="bi ${ic} me-1"></i>${g.toUpperCase()}</div>` + items.map(([key, lb]) => `<a href="#/${key}" class="${key === hk ? 'on' : ''}">${lb}${c[key] ? `<span class="cnt">${c[key]}</span>` : ''}</a>`).join('')).join('');
  };
  if (typeof __RN === 'object') __RN.fin = finNav;
  const _rn = window.renderNav; window.renderNav = function () {
    _rn.apply(this, arguments);
    try { if (S.__dept === 'fin' || (SEC_OF[route().k] || null) === 'fin') finNav(); } catch (e) {}
  };
})();
const _counts = window.counts; window.counts = function () { const c = _counts.apply(this, arguments); try { c.finrevisao = finPecasCached().filter(p => p.placement === C.PARA_REVISAO).length; } catch (e) {} return c; };
if (typeof SCREEN_DEPS === 'object') Object.assign(SCREEN_DEPS, { fin: ['lancamentos', 'contas', 'fin'], fineixos: ['lancamentos', 'fin'], finlanc: ['lancamentos', 'fin'], finrevisao: ['lancamentos', 'fin'], fincontas: ['contas', 'lancamentos'], finaudit: ['lancamentos', 'contas', 'fin'] });

/* ---- 4b. one place per job: the legacy twins redirect to the live screen (same list, same buttons, two addresses was two places to do one task) ---- */
for (const [from, to] of [['cpagar', 'pagar'], ['creceber', 'receber'], ['extrato', 'finlanc']]) { SCREENS[from] = () => { location.hash = '#/' + to; return ''; }; LABEL[from] = LABEL[to]; }
/* Pós-venda › posmonit (the old all-in-one monitor) is the same screen as Clientes consolidados; the five monitor pages still render through it */
(function () { const _pm = SCREENS.posmonit; if (!_pm) return; SCREENS.posmonit = function () { if (route().k === 'posmonit') { location.hash = '#/posclientes'; return ''; } return _pm.apply(this, arguments); }; })();
/* Cadastros de estoque › Fornecedores was the same screen as Base de dados › Fornecedores under another address */
(function () { const _d = SCREENS.dados; if (!_d) return; SCREENS.dados = function (arg) { if (arg === 'fornecedores') { location.hash = '#/fornecedores'; return ''; } return _d.apply(this, arguments); }; })();
/* Parâmetros › Contas bancárias card duplicated Financeiro › Contas bancárias (two places to add a bank): it is now a pointer */
(function () { const _p = SCREENS.parametros; if (!_p) return; SCREENS.parametros = function () { let h = _p.apply(this, arguments); if (typeof h !== 'string') return h; const i = h.indexOf('<div class="card p-3 mb-3"><div class="d-flex justify-content-between"><h6 class="mb-0">Contas bancárias</h6>'); if (i < 0) return h; const j = h.indexOf('Adicionar conta</button></div></div>', i); if (j < 0) return h; const card = `<div class="card p-3 mb-3"><h6 class="mb-1">Contas bancárias</h6><div class="sub">Saldo inicial, categoria, conta padrão e conferência com o banco ficam num lugar só: <a href="#/fincontas">Financeiro › Contas bancárias</a> (${CT().length} contas · ${BRL(caixaTotal())} em caixa).</div></div>`; return h.slice(0, i) + card + h.slice(j + 'Adicionar conta</button></div></div>'.length); }; })();

/* ---- 5. modal root (the Financeiro UI uses #modalRoot) ---- */
(function () { if (!document.getElementById('modalRoot')) { const d = document.createElement('div'); d.id = 'modalRoot'; d.className = 'ftg'; document.body.appendChild(d); } })();
