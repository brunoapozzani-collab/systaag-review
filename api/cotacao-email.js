/* /api/cotacao-email — e-mail das cotações para os aprovadores (07/12/2026)
   Pedido do Bruno (07/12): "a Catarina passa a receber as notificações de aprovação de compras do Izaque" — no Render
   ela já recebia; aqui no protótipo não saía e-mail nenhum de cotação. Agora saem, para Rodolfo + Catarina:
     · aguardando  → a cotação ganhou o 1º orçamento: já dá para o aprovador decidir
     · reenviada   → o comprador reenviou para análise (depois de ajuste/reprovação)
     · aprovada    → orçamento aprovado (vai para A receber)
     · reprovada   → reprovada, com o motivo
     · ajuste      → o aprovador pediu ajuste, com a nota
   POST { evento, id, por }  — o servidor NÃO confia no que o navegador manda: lê a cotação na base compartilhada
   (Supabase, base:pedidos) e só envia se o estado dela bater com o evento. Os destinatários são fixos aqui
   (ou na variável COTACAO_EMAILS da Vercel) — ninguém consegue usar esta rota para mandar e-mail a outra pessoa.
   Remetente: SMTP_USER / SMTP_PASS (as mesmas do Fechamento semanal). */
import nodemailer from 'nodemailer';
import { SUPA_URL, SUPA_KEY, fmtBR } from './_fech/core.js';

const H = { apikey: SUPA_KEY, Authorization: 'Bearer ' + SUPA_KEY };
const LINK = 'https://systaag-review-tau.vercel.app/#/cotacao/';
const PADRAO = ['rodolfo@taagbrasil.com.br', 'catarina@taagbrasil.com.br'];
const destinos = () => { const e = String(process.env.COTACAO_EMAILS || '').split(/[;,\s]+/).map(x => x.trim().toLowerCase()).filter(x => x.indexOf('@') > 0); return e.length ? e : PADRAO; };

const EVENTOS = {
  aguardando: { titulo: 'Cotação aguardando aprovação', cor: '#1f6feb', ok: p => p.estado === 'cotacao' && (p.orcamentos || []).length > 0 && p.analise !== 'reprovada' && p.analise !== 'ajuste' },
  reenviada: { titulo: 'Cotação reenviada para aprovação', cor: '#1f6feb', ok: p => p.estado === 'cotacao' && (!p.analise || p.analise === 'em_analise') },
  aprovada: { titulo: 'Cotação APROVADA', cor: '#1a7f37', ok: p => p.estado !== 'cotacao' && (p.analise === 'aprovada' || !!p.aprovado_em) },
  reprovada: { titulo: 'Cotação REPROVADA', cor: '#b42318', ok: p => p.analise === 'reprovada' },
  ajuste: { titulo: 'Cotação precisa de ajuste', cor: '#b76e00', ok: p => p.analise === 'ajuste' }
};

const E = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const BRL = v => 'R$ ' + (+v || 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const N = v => (+v || 0).toLocaleString('pt-BR');
const brlOf = (o, v) => (o.moeda === 'USD' ? (+v || 0) * (+o.taxa || 0) : (+v || 0));
const totOrc = o => (o.itens || []).reduce((a, i) => a + brlOf(o, i.preco) * (+i.qtd || 0), 0);
/* v360: o que o comprador informou para o Financeiro (opcional) — quando, como e quanto */
const pagFin = o => {
  const g = o.pag; if (!g) return '';
  const n = Math.max(1, parseInt(g.n) || 1);
  const t = [g.venc ? (n > 1 ? '1ª em ' : 'vence ') + fmtBR(g.venc) : '', g.forma || '', n > 1 ? n + ' vezes' : '', +g.valor > 0 ? BRL(g.valor) : ''].filter(Boolean).join(' · ');
  return t ? '<br><span style="font-size:12px;color:#555;font-weight:400">Financeiro: ' + E(t) + '</span>' : '';
};
const espera = ms => new Promise(r => setTimeout(r, ms));

async function ler(tabela, ids) {
  ids = [...new Set(ids.filter(x => x != null && x !== '').map(String))];
  if (!ids.length) return {};
  const lista = ids.map(x => '"' + x.replace(/"/g, '') + '"').join(',');
  const q = `${SUPA_URL}/rest/v1/crm_registros?select=id,dados,apagado&tabela=eq.${encodeURIComponent(tabela)}&id=in.(${encodeURIComponent(lista)})`;
  const r = await fetch(q, { headers: H });
  if (!r.ok) throw new Error('Supabase ' + r.status + ' ' + (await r.text()).slice(0, 200));
  const out = {}; (await r.json()).forEach(x => { if (!x.apagado) out[String(x.id)] = x.dados || {}; });
  return out;
}

/* a gravação na nuvem sai do navegador logo depois da ação — espera até ~12 s ela chegar */
async function cotacaoNoEstado(id, ev) {
  let p = null;
  for (let i = 0; i < 9; i++) { p = (await ler('base:pedidos', [id]))[String(id)] || null; if (p && ev.ok(p)) return { p, ok: true }; await espera(1500); }
  return { p, ok: false };
}

/* a mesma cotação + evento não sai duas vezes em 10 minutos (por instância do servidor) */
const enviados = new Map();
function jaEnviado(chave) { const t = enviados.get(chave); const agora = Date.now(); for (const [k, v] of enviados) if (agora - v > 6e5) enviados.delete(k); if (t && agora - t < 6e5) return true; enviados.set(chave, agora); return false; }

function corpo(evento, ev, p, prods, prop, por) {
  const orcs = p.orcamentos || [];
  const aprovado = orcs.find(o => o.id === p.orc_aprovado);
  const nomeProd = id => (prods[String(id)] && (prods[String(id)].nome || prods[String(id)].modelo)) || id || '—';
  const linhaOrc = o => {
    const destaque = aprovado && o.id === aprovado.id;
    return `<tr style="${destaque ? 'background:#e9f7ee;font-weight:700' : ''}"><td style="padding:8px;border-bottom:1px solid #eee">${E(o.fornecedor || '—')}${destaque ? ' ✔ aprovado' : ''}</td>` +
      `<td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${N((o.itens || []).length)}</td>` +
      `<td style="padding:8px;border-bottom:1px solid #eee">${E(o.prazo ? o.prazo + (/^\d+$/.test(String(o.prazo)) ? ' dias' : '') : '—')}</td>` +
      `<td style="padding:8px;border-bottom:1px solid #eee">${E(o.pagamento || '—')}${pagFin(o)}</td>` +
      `<td style="padding:8px;border-bottom:1px solid #eee;text-align:right">${BRL(totOrc(o))}${o.moeda === 'USD' ? '<br><span style="font-size:11px;color:#777">em US$ · taxa ' + E(String(o.taxa || '').replace('.', ',')) + '</span>' : ''}</td></tr>`;
  };
  const itensDe = aprovado || orcs.slice().sort((a, b) => totOrc(a) - totOrc(b))[0];
  const itens = itensDe ? (itensDe.itens || []).map(i => `<tr><td style="padding:6px 8px;border-bottom:1px solid #f0f0f0">${E(nomeProd(i.produto_id))}</td><td style="padding:6px 8px;border-bottom:1px solid #f0f0f0;text-align:right">${N(i.qtd)}</td><td style="padding:6px 8px;border-bottom:1px solid #f0f0f0;text-align:right">${BRL(brlOf(itensDe, i.preco))}</td></tr>`).join('') : '';
  const nota = evento === 'reprovada' ? (p.reprovada_motivo || p.motivo_reprova) : evento === 'ajuste' ? (p.ajuste_nota || p.motivo_reprova) : '';
  const quem = evento === 'aprovada' ? p.aprovado_por : evento === 'reprovada' ? p.reprovada_por : evento === 'ajuste' ? p.ajuste_por : (por || p.criado_por);
  const frase = {
    aguardando: `A cotação abaixo já tem orçamento e está esperando a decisão do aprovador.`,
    reenviada: `O comprador reenviou a cotação abaixo para análise.`,
    aprovada: `A cotação abaixo foi aprovada${aprovado ? ' com o orçamento de <b>' + E(aprovado.fornecedor) + '</b> (' + BRL(totOrc(aprovado)) + ')' : ''} e seguiu para A receber.`,
    reprovada: `A cotação abaixo foi reprovada.`,
    ajuste: `O aprovador pediu um ajuste na cotação abaixo.`
  }[evento];
  const dado = (k, v) => v ? `<tr><td style="padding:4px 12px 4px 0;color:#777;white-space:nowrap">${k}</td><td style="padding:4px 0"><b>${v}</b></td></tr>` : '';
  return `<div style="font-family:Arial,Helvetica,sans-serif;background:#f4f5f7;padding:24px"><div style="max-width:640px;margin:0 auto;background:#fff;border-radius:12px;overflow:hidden;border:1px solid #e5e7eb">
  <div style="background:${ev.cor};color:#fff;padding:18px 24px"><div style="font-size:12px;letter-spacing:.08em;opacity:.85">SYSTAAG · COTAÇÕES</div><div style="font-size:20px;font-weight:700;margin-top:4px">${E(ev.titulo)}</div></div>
  <div style="padding:20px 24px;color:#333;font-size:14px;line-height:1.5">
   <p style="margin:0 0 14px">Olá, Rodolfo e Catarina! ${frase}</p>
   <table style="font-size:14px;border-collapse:collapse;margin-bottom:14px">
    ${dado('Cotação', E(p.nome || p.id))}${dado('Pedido', E(p.pc || ''))}${dado('Proposta', prop ? E(prop.numero || '') + (prop.cliente ? ' · ' + E(prop.cliente) : '') : '')}
    ${dado('Inventário', E(p.inventario || ''))}${dado('Criada por', E(p.criado_por || '') + (p.criado ? ' em ' + fmtBR(p.criado) : ''))}${dado(evento === 'aguardando' || evento === 'reenviada' ? 'Enviada por' : 'Decidida por', E(quem || ''))}
   </table>
   ${nota ? `<div style="background:${evento === 'ajuste' ? '#fff4e0' : '#fdecea'};border-radius:8px;padding:10px 12px;margin-bottom:14px"><b>${evento === 'ajuste' ? 'Ajuste pedido' : 'Motivo'}:</b> ${E(nota)}</div>` : ''}
   ${orcs.length ? `<div style="font-size:12px;letter-spacing:.06em;color:#777;font-weight:700;margin:6px 0">ORÇAMENTOS (${orcs.length})</div>
   <table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:#f7f7f8"><th style="padding:8px;text-align:left">Fornecedor</th><th style="padding:8px;text-align:right">Itens</th><th style="padding:8px;text-align:left">Prazo</th><th style="padding:8px;text-align:left">Pagamento</th><th style="padding:8px;text-align:right">Total</th></tr>${orcs.map(linhaOrc).join('')}</table>` : ''}
   ${itens ? `<div style="font-size:12px;letter-spacing:.06em;color:#777;font-weight:700;margin:16px 0 6px">ITENS ${aprovado ? 'DO ORÇAMENTO APROVADO' : 'DO MENOR ORÇAMENTO'}</div>
   <table style="width:100%;border-collapse:collapse;font-size:13px"><tr style="background:#f7f7f8"><th style="padding:6px 8px;text-align:left">Produto</th><th style="padding:6px 8px;text-align:right">Qtd</th><th style="padding:6px 8px;text-align:right">Preço un.</th></tr>${itens}</table>` : ''}
   <div style="text-align:center;margin:24px 0 6px"><a href="${LINK}${encodeURIComponent(p.id)}" style="background:${ev.cor};color:#fff;padding:12px 26px;border-radius:8px;text-decoration:none;font-weight:700;display:inline-block">Abrir a cotação no SYSTAAG</a></div>
  </div></div></div>`;
}

async function lerCorpo(req) { if (req.body && typeof req.body === 'object') return req.body; let s = ''; for await (const c of req) s += c; try { return JSON.parse(s || '{}'); } catch (e) { return {}; } }

export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'no-store');
  if (req.method === 'GET') return res.status(200).json({ ok: true, para: destinos(), remetente_ok: !!(process.env.SMTP_USER && process.env.SMTP_PASS), eventos: Object.keys(EVENTOS) });
  if (req.method !== 'POST') return res.status(405).json({ ok: false, erro: 'Use POST' });
  try {
    const b = await lerCorpo(req);
    const evento = String(b.evento || ''); const ev = EVENTOS[evento]; const id = String(b.id || '').slice(0, 80); const por = String(b.por || '').slice(0, 60);
    if (!ev || !id) return res.status(400).json({ ok: false, erro: 'evento/id inválido' });
    if (!process.env.SMTP_USER || !process.env.SMTP_PASS) return res.status(200).json({ ok: false, enviado: false, motivo: 'Remetente não configurado na Vercel (SMTP_USER / SMTP_PASS)' });
    const { p, ok } = await cotacaoNoEstado(id, ev);
    if (!p) return res.status(404).json({ ok: false, enviado: false, motivo: 'Cotação não encontrada na base compartilhada' });
    if (!ok) return res.status(409).json({ ok: false, enviado: false, motivo: 'A cotação não está no estado "' + evento + '" na base compartilhada' });
    const marca = evento === 'aprovada' ? (p.orc_aprovado || p.aprovado_em) : evento === 'reprovada' ? p.reprovada_motivo : evento === 'ajuste' ? p.ajuste_nota : '';
    if (jaEnviado(id + '|' + evento + '|' + (marca || ''))) return res.status(200).json({ ok: true, enviado: false, motivo: 'Já enviado há pouco' });
    const pids = []; (p.orcamentos || []).forEach(o => (o.itens || []).forEach(i => pids.push(i.produto_id)));
    const [prods, props] = await Promise.all([ler('base:produtos', pids), ler('base:propostas', [p.proposta_id])]);
    const html = corpo(evento, ev, p, prods, props[String(p.proposta_id)], por);
    const para = destinos();
    const tx = nodemailer.createTransport({ host: 'smtp.gmail.com', port: 465, secure: true, auth: { user: process.env.SMTP_USER, pass: process.env.SMTP_PASS } });
    const info = await tx.sendMail({ from: { name: 'SYSTAAG - Cotações', address: process.env.SMTP_USER }, to: para.join(', '), subject: `[SYSTAAG] ${ev.titulo}: ${p.nome || p.id}`, text: ev.titulo + ' — ' + (p.nome || p.id) + '\n' + LINK + p.id, html });
    return res.status(200).json({ ok: true, enviado: true, para, evento, id, id_mensagem: info && info.messageId });
  } catch (e) {
    return res.status(500).json({ ok: false, erro: String(e && e.message || e).slice(0, 300) });
  }
}
