/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v903) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v903 · DRE: REALIZADO × GERENCIAL lado a lado + RECEBIDO da planilha nas Obras (20/11/2026, cópia de teste)
   Regra do Bruno (20/11): a DRE mostra as duas coisas — o REALIZADO (o que de fato entrou e saiu, pela competência de cada
   lançamento, linha do plano de contas) e o GERENCIAL (o modelo atual: propostas confirmadas × avanço físico + orçamento fixo) —
   e a diferença entre elas. O gerencial é uma fotografia de hoje (acumulado), por isso a comparação é com o realizado ACUMULADO no ano.
   Obras: o recebido que veio da planilha (lançamento com obra) entra no "Recebido" da obra — antes só os títulos do ERP contavam. */
(function(){
'use strict';
if(window.__v903||typeof FS==='undefined'||!window.FinCore||typeof SCREENS==='undefined')return; window.__v903=true;
const C=window.FinCore, T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const fmt=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const lb=m=>MES[+m.slice(5,7)-1]+'/'+m.slice(2,4);
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')};
const comp=p=>(p.l&&p.l.competencia)||String(p.data||'').slice(0,7);

function realizado(sel){
  const P=C.expandAll(FST).filter(p=>p.tipo!=='transferencia'&&sel(comp(p))&&(!window.LX_naDRE||!p.l||window.LX_naDRE(p.l)!==false)); /* v915: respeita a chave "mostrar na DRE" (contas do dono) — a mesma regra da DRE de cima */
  const L={receita:0,deducoes:0,cmv:0,diretos:0,comissao:0,fixas:0,financeiro:0,fora:0,rev:0,raw:0,n:P.length};
  for(const p of P){ const sv=p.tipo==='entrada'?+p.valor:-p.valor; L.raw+=sv;
    if(p.placement===C.PARA_REVISAO){L.rev+=sv;continue}
    /* v915: a mesma regra da DRE gerencial (V914.linha) — 311 marketing não é comissão; variável marcado pela Thaís não é fixo */
    const k=(window.V914&&V914.linha)?V914.linha(p):null;
    if(k){ switch(k){ case 'receita':L.receita+=sv;break; case 'deducoes':L.deducoes-=sv;break; case 'cmv':L.cmv-=sv;break; case 'tecnicos':case 'viagens':case 'terceiros':L.diretos-=sv;break;
      case 'comissao':case 'rt':case 'varop':L.comissao-=sv;break; case 'fixas':L.fixas-=sv;break; case 'financeiro':L.financeiro-=sv;break; default:L.fora+=sv; } continue; }
    switch(p.dre){ case 'receita_bruta':L.receita+=sv;break; case 'deducoes':L.deducoes-=sv;break; case 'cmv':L.cmv-=sv;break; case 'custos_servicos':L.diretos-=sv;break;
      case 'comerciais':L.comissao-=sv;break; case 'pessoal':case 'administrativas':case 'gerais':L.fixas-=sv;break; case 'resultado_financeiro':case 'ir_csll':L.financeiro-=sv;break; default:L.fora+=sv; } }
  Object.keys(L).forEach(k=>L[k]=r2(L[k]));
  L.recLiq=r2(L.receita-L.deducoes); L.mc=r2(L.recLiq-L.cmv-L.diretos-L.comissao); L.ebitda=r2(L.mc-L.fixas); L.res=r2(L.ebitda-L.financeiro);
  L.fecha=Math.abs(L.res+L.fora+L.rev-L.raw)<0.05; return L;
}
function gerencial(){ const d=T_(()=>(FS.dreModelo||FS.dre)(hoje(),''),null); if(!d)return null; /* v248: o modelo (propostas confirmadas × avanço físico + orçamento fixo), não a DRE dos lançamentos */
  return {receita:d.receita,deducoes:d.deducoes,cmv:d.cmv,diretos:r2((d.tecnicos||0)+(d.viagens||0)+(d.terceiros||0)),comissao:r2(d.variaveis!=null?d.variaveis:(d.comissao||0)+(d.rt||0)),fixas:d.fixas,financeiro:d.financeiro,recLiq:d.recLiq,mc:d.mc,ebitda:d.ebitda,res:d.res}; }
function meses(){ const s=new Set([hoje()]); /* v248: o mês atual sempre aparece — com o Financeiro vazio o quadro mostra Realizado R$ 0,00 × Gerencial */ (S.db.fin.lancamentos||[]).forEach(l=>{const m=l.competencia||String(l.data||'').slice(0,7); if(m&&m<=hoje())s.add(m)}); return [...s].sort(); }
window.V903={m:null,set(m){V903.m=m;renderMain()}};
function card(){
  const ms=meses(); if(!ms.length)return '';
  const m=V903.m&&ms.includes(V903.m)?V903.m:ms[ms.length-1];
  const ano=m.slice(0,4);
  const RM=realizado(c=>c===m), RA=realizado(c=>c>=ano+'-01'&&c<=m), G=gerencial();
  const linhas=[['Receita bruta','receita',0],['(−) Deduções / impostos sobre venda','deducoes',0],['= Receita líquida','recLiq',1],['(−) CMV (equipamentos)','cmv',0],['(−) Custos diretos (técnicos, viagens, terceiros)','diretos',0],['(−) Despesas variáveis (comissão, RT e operacionais)','comissao',0],['= Margem de contribuição','mc',1],['(−) Despesas fixas (só o marcado FIXO)','fixas',0],['= EBITDA','ebitda',1],['(−) Financeiro e impostos sobre o lucro','financeiro',0],['= Resultado','res',1]];
  const td=(v,b)=>`<td class="text-end" style="${b?'font-weight:800;':''}color:${v<0?'#dc3545':'inherit'};white-space:nowrap">${fmt(v)}</td>`;
  const rows=linhas.map(([t,k,b])=>`<tr style="${b?'background:rgba(127,127,127,.06)':''}"><td style="${b?'font-weight:800':''}">${t}</td>${td(RM[k],b)}${td(RA[k],b)}${G?td(G[k],b):'<td>—</td>'}${G?td(r2(RA[k]-G[k]),b):'<td>—</td>'}</tr>`).join('');
  const ponte=(R,nome)=>`${nome}: entradas − saídas <b>${fmt(R.raw)}</b> = resultado <b>${fmt(R.res)}</b> + fora da DRE ${fmt(R.fora)} + ainda sem lugar (Para Revisão) <b>${fmt(R.rev)}</b> ${R.fecha?'<span class="pos">✓ fecha</span>':'<span class="neg">✗ não fecha</span>'}`;
  return `<div class="card p-3 mt-3" id="v903"><div class="d-flex flex-wrap justify-content-between align-items-center gap-2"><h6 class="mb-0">Realizado × Gerencial</h6>
   <select class="form-select form-select-sm" style="width:auto" onchange="V903.set(this.value)">${ms.map(x=>`<option value="${__H(x)}" ${x===m?'selected':''}>competência ${lb(x)}</option>`).join('')}</select></div>
   <div class="sub mb-2">Realizado = o que entrou e saiu de verdade (os Lançamentos), pela competência de cada lançamento e pela linha do plano de contas. Gerencial = o modelo de hoje: propostas confirmadas × avanço físico + orçamento fixo — é uma fotografia acumulada, por isso a diferença é contra o realizado acumulado no ano.</div>
   <div class="tblwrap"><table class="tbl table table-sm"><thead><tr><th>Linha</th><th class="text-end">Realizado · ${lb(m)}</th><th class="text-end">Realizado · jan–${lb(m)}</th><th class="text-end">Gerencial · hoje</th><th class="text-end">Diferença (acumulado − gerencial)</th></tr></thead><tbody>${rows}</tbody></table></div>
   <div class="sub mt-2">${ponte(RM,'Mês '+lb(m))}<br>${ponte(RA,'Acumulado jan–'+lb(m))}</div></div>`;
}
V903.card=card;
const _dre=SCREENS.dre; SCREENS.dre=function(){ const h=_dre.apply(this,arguments); let c=''; try{c=card()}catch(e){console.error('v903',e);c='<div class="card p-3 mt-3 neg">Realizado × Gerencial: erro '+String(e&&e.message||e)+'</div>'} return typeof h==='string'?h+c:h; };
/* Obras: o recebido lançado direto em Lançamentos (entrada já ligada à obra) soma no Recebido — antes só os títulos contavam */
if(typeof FS.obraRow==='function'){ const _or=FS.obraRow; FS.obraRow=function(o){ const x=_or.apply(this,arguments);
  T_(()=>{ const v=r2((S.db.fin.lancamentos||[]).filter(l=>l.tipo==='entrada'&&!l.estorno_de&&!l.estornado_por&&o&&l.obra_id===o.id).reduce((a,l)=>a+(+l.valor||0),0));
    if(v&&x){ x.recebido_lanc=v; x.recebido=r2((+x.recebido||0)+v); if(typeof x.custoReal==='number')x.lucroReal=r2(x.recebido-x.custoReal); } }); return x; }; }
})();
