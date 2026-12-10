/* =====================================================================================================
   v296 · RENTABILIDADE · FOCAL (LOJA E CRM) — Bruno, 09/12/2026
   "create one similar to CRM for relationship 'Profitability card on Início'"
   O cartão "Rentabilidade em andamento" (v161) continua exatamente como está: conta só as propostas reais da planilha
   (METAS 2026 / Painel de Controle / Controle de AT). Ao lado dele nasce um cartão próprio para a Focal, como o CRM
   ganhou dois grupos (Relacionamento e Focal): as vendas que a loja e o CRM Focal fecham dentro do SYSTAAG.
   • Vendas = propostas linha 'focal' vendidas no ano da meta (vendida / em obra / concluída), nunca demonstração,
     e que NÃO são da planilha (essas já estão no cartão de cima).
   • Duas linhas: clientes do CRM Focal (proposta ligada a um contato) · loja sem contato no CRM (checkout direto).
   • Custo = custo de catálogo dos itens vendidos (regra do Bruno: equipamento vendido → custo de catálogo)
     + comissão / RT já lançada. Resultado = venda − custo. Cor: verde ≥ margem mínima (Base), amarelo, vermelho.
   • Ponte: Focal vendido no ano (o mesmo de Gestão › Boutique) = este cartão + as vendas da planilha.
   • Clicar abre a lista das vendas; cada linha abre a proposta.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v296)return;window.__v296=true;
const T=(fn,d)=>{try{const v=fn();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=v=>Math.round((+v||0)*100)/100;
const N0=v=>(+v||0).toLocaleString('pt-BR');
const R$=v=>{v=r2(v);return (v<0?'−':'')+'R$ '+Math.abs(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})};
const P1=v=>(v<0?'−':'')+Math.abs(v*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const BR=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):(d||'—');
const plural=(n,a,b)=>N0(n)+' '+(+n===1?a:b);
const VEND=['vendida','em_obra','concluida'];
const REAL=/METAS 2026|Planilha Mestra|Painel de Controle|Controle de AT/i;
const daPlanilha=p=>REAL.test(String(p.fonte||p.origem||''));
const ano=()=>String(T(()=>S.db.meta.ano,'')||new Date().getFullYear());
/* 10/12/2026: verde = margem após desconto ≥ margem_final (regra A do dono, 30%); a trava de comissão (margem_min) é outra coisa */ const margemMin=()=>{const v=T(()=>+S.db.params.margem_final,NaN);return isFinite(v)?v/100:0.30};
const contato=id=>T(()=>(S.db.focal_contatos||[]).find(c=>c.id===id),null);
const nomeCli=p=>T(()=>(get('clientes',p.cliente_id)||{}).nome,'')||p.cliente_nome||p.nome||'';

function custoCatalogo(p){return r2(T(()=>blocosDe(p).flatMap(b=>b.itens||[]).reduce((a,l)=>{const pr=T(()=>get('produtos',l.produto_id),null);const c=l.custo_unit!=null?+l.custo_unit:(pr?+pr.custo:0);return a+(c||0)*(+l.qtd||0)},0),0))}
const comissao=p=>r2((S.db.lancamentos||[]).filter(l=>l.origem_id===p.id&&/^comiss/i.test(String(l.categoria||''))).reduce((a,l)=>a+(+l.valor||0),0));
function linha(p){const v=r2(T(()=>M.total(p),0));const cc=custoCatalogo(p),cm=comissao(p);const custo=r2(cc+cm),res=r2(v-custo);const c=p.focal_contato&&contato(p.focal_contato);
 return {p,v,cc,cm,custo,res,marg:v?res/v:0,crm:!!c,quem:c?c.nome:nomeCli(p),data:p.vendida_em||''}}
const cor=(res,marg,v)=>!v?'nd':res<0?'rd':marg<margemMin()?'am':'gn';
const CHIP={gn:['no lucro · acima da margem mínima','v161-gn'],am:['lucro abaixo da margem mínima','v161-am'],rd:['dando prejuízo','v161-rd'],nd:['nenhuma venda ainda','v161-nd']};
const chip=k=>`<span class="v161-chip ${CHIP[k][1]}">${CHIP[k][0]}</span>`;
function calc(){const a=ano();const all=(S.db.propostas||[]).filter(p=>p&&p.linha==='focal'&&VEND.includes(p.estado)&&!p.demo&&!p.seed&&String(p.vendida_em||'').slice(0,4)===a);
 const meus=all.filter(p=>!daPlanilha(p)).map(linha),plan=all.filter(daPlanilha);
 const g=xs=>{const v=r2(xs.reduce((s,x)=>s+x.v,0)),cu=r2(xs.reduce((s,x)=>s+x.custo,0));return {xs:xs.sort((x,y)=>String(y.data).localeCompare(x.data)),n:xs.length,v,custo:cu,res:r2(v-cu),marg:v?(v-cu)/v:0}};
 return {crm:g(meus.filter(x=>x.crm)),loja:g(meus.filter(x=>!x.crm)),tot:g(meus.slice()),plan:{n:plan.length,v:r2(plan.reduce((s,p)=>s+T(()=>M.total(p),0),0))},ano:a}}
window.V296={calc};

const ROWS=[['crm','Clientes do CRM Focal','proposta ligada a um contato do CRM'],['loja','Loja sem contato no CRM','checkout direto em Comercial › Focal (loja)']];
function tile(){const R=calc();const mx=Math.max(1,R.tot.v);
 const rows=ROWS.map(([k,lb,sub])=>{const x=R[k];const c=cor(x.res,x.marg,x.v);
  return `<div class="v161-row" role="button" tabindex="0" data-v296="${k}" onclick="V296.abrir('${k}')"><div class="l"><b>${lb}</b><span>${x.n?plural(x.n,'venda','vendas')+' em '+R.ano:sub}</span></div>
   <div class="t" title="parte do vendido da Focal fora da planilha: ${E(R$(x.v))} de ${E(R$(R.tot.v))}"><i style="width:${(x.v/mx*100).toFixed(1)}%;background:#a67c3a"></i></div>
   <div class="r">${x.n?`<b>${R$(x.v)}</b><span>custo ${R$(x.custo)} · resultado ${R$(x.res)} (${P1(x.marg)}) ${chip(c)}</span>`:`<b>—</b><span>${chip('nd')}</span>`}</div></div>`}).join('');
 const gs=r2(R.tot.v+R.plan.v);
 const ponte=`<div class="vx-ponte" id="v296_ponte">Ponte: Focal vendido em ${R.ano} ${R$(gs)} (o mesmo de Comercial › Gestão › Boutique) = <u role="button" tabindex="0" onclick="V296.abrir('*')">${R$(R.tot.v)}</u> deste cartão (${N0(R.crm.n)} do CRM + ${N0(R.loja.n)} da loja) + ${R$(R.plan.v)} de ${plural(R.plan.n,'venda da planilha','vendas da planilha')} de metas (essas ficam no cartão Rentabilidade em andamento) · custo = custo de catálogo dos itens + comissão / RT lançada${R.tot.n?'':' · aparece sozinho quando a loja ou o CRM Focal fecharem a primeira venda'}</div>`;
 return `<div class="vx149-box v161" id="v296_tile" data-total="${R.tot.v}" style="margin-top:14px"><h4 role="button" tabindex="0" style="cursor:pointer" onclick="V296.abrir('*')">Rentabilidade · Focal (loja e CRM) <span class="v161-mm">vendas fechadas no SYSTAAG · ${R.ano} · venda − custo de catálogo</span> <span class="vx149-h4go">›</span></h4>${rows}</div>`+ponte}

/* a lista (gaveta) */
function gaveta(k){const R=calc();const x=k==='*'?R.tot:R[k];const lb=k==='*'?'Focal (loja e CRM)':ROWS.find(r=>r[0]===k)[1];
 const tr=x.xs.map(L=>`<tr data-v138="no" style="cursor:pointer" onclick="V296.ir('${E(L.p.id)}')"><td><b>${E(L.p.numero)}</b><div style="font-size:12px;opacity:.75">${E(L.quem)} · ${BR(L.data)}${k==='*'?' · '+(L.crm?'CRM':'loja'):''}</div></td><td class="text-end">${R$(L.v)}</td><td class="text-end">${R$(L.cc)}</td><td class="text-end">${R$(L.cm)}</td><td class="text-end">${R$(L.res)}<div style="font-size:12px;opacity:.75">${P1(L.marg)}</div></td></tr>`).join('');
 return `<button class="x" onclick="V296.fechar()" aria-label="Fechar">×</button><div class="lead">Comercial · Focal · ${R.ano}</div><h3>Rentabilidade · ${E(lb)}</h3><div class="big">${R$(x.v)}</div>
 <div class="lead">${plural(x.n,'venda','vendas')} · custo ${R$(x.custo)} · resultado ${R$(x.res)} (${P1(x.marg)}) · margem mínima ${P1(margemMin())} (Base › Parâmetros financeiros)</div>
 <div class="vx149-fonte"><b>De onde vem:</b> propostas Focal vendidas em ${R.ano} fechadas no SYSTAAG — pelo carrinho da loja ou pela ficha do CRM Focal. Custo = custo de catálogo de cada item vendido + comissão / RT já lançada no Financeiro. As vendas da planilha de metas não entram aqui (estão em Rentabilidade em andamento).</div>
 ${x.n?`<div class="tw"><table class="no-filter"><thead><tr><th>Proposta · cliente</th><th class="text-end">Venda</th><th class="text-end">Custo de catálogo</th><th class="text-end">Comissão / RT</th><th class="text-end">Resultado</th></tr></thead><tbody>${tr}<tr data-v138="no" class="tot"><td>Total</td><td class="text-end">${R$(x.v)}</td><td class="text-end">${R$(r2(x.xs.reduce((s,L)=>s+L.cc,0)))}</td><td class="text-end">${R$(r2(x.xs.reduce((s,L)=>s+L.cm,0)))}</td><td class="text-end">${R$(x.res)}</td></tr></tbody></table></div>`:'<div class="note">Nenhuma venda ainda. Aparece sozinha quando a loja (Comercial › Focal) ou o CRM Focal fecharem uma venda.</div>'}
 <a class="btnl" href="javascript:void 0" onclick="V296.propostas()">Abrir Comercial › Propostas (Focal) ›</a>`}
let DR=null;
function fecharDr(){DR=null;['v296-ov','v296-dr'].forEach(id=>{const e=document.getElementById(id);if(e)e.remove()})}
V296.abrir=k=>{fecharDr();DR=k;const ov=document.createElement('div');ov.id='v296-ov';ov.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.38);z-index:1050';ov.onclick=fecharDr;
 const d=document.createElement('aside');d.id='v296-dr';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','Rentabilidade Focal');
 d.style.cssText='position:fixed;top:0;right:0;bottom:0;width:min(640px,100%);background:var(--card,#fff);color:var(--tx,inherit);z-index:1051;box-shadow:-12px 0 40px rgba(0,0,0,.2);overflow-y:auto;padding:22px 22px 40px';
 d.innerHTML=`<style>#v296-dr .x{position:absolute;right:14px;top:14px;width:40px;height:40px;border-radius:50%;border:1px solid rgba(127,127,127,.3);background:transparent;cursor:pointer;font-size:20px;color:inherit}#v296-dr h3{font-size:20px;font-weight:700;margin:4px 0}#v296-dr .big{font-size:30px;font-weight:800;margin:4px 0}#v296-dr .lead{font-size:13px;color:#4e5a6b}#v296-dr .vx149-fonte{font-size:12.5px;background:rgba(127,127,127,.07);border-radius:10px;padding:10px 12px;margin:12px 0}#v296-dr table{width:100%;border-collapse:collapse;font-size:13px}#v296-dr td,#v296-dr th{padding:7px 6px;border-bottom:1px solid rgba(127,127,127,.18)}#v296-dr th{font-size:11.5px;color:#4e5a6b;text-align:left}#v296-dr .text-end{text-align:right}#v296-dr tr.tot td{font-weight:800}#v296-dr .btnl{display:inline-block;margin-top:14px;font-weight:700;color:#0062c4}#v296-dr tbody tr:not(.tot):hover{background:rgba(0,113,227,.06)}</style>`+gaveta(k);
 document.body.appendChild(ov);document.body.appendChild(d);setTimeout(()=>{const x=d.querySelector('.x');if(x)x.focus()},30)};
V296.fechar=fecharDr;
V296.ir=id=>{fecharDr();location.hash='#/editor/'+id};
V296.propostas=()=>{fecharDr();try{S.propF={st:'',fr:'focal',q:'',cons:'',ym:''}}catch(e){}location.hash='#/propostas'};
window.addEventListener('hashchange',fecharDr);
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&DR)fecharDr()});

/* Início: logo abaixo do cartão Rentabilidade em andamento (mesmo acesso: quem vê o Financeiro) */
const can=()=>T(()=>{const AC=(window.V130API||{}).AC||{};return AC.fin?AC.fin():true},true);
function liga(){const H0=SCREENS.home;if(typeof H0!=='function'||H0.__v296)return;
 const g=function(){let h=H0.apply(this,arguments);if(typeof h!=='string'||h.indexOf('id="v130_root"')<0)return h;
  try{if(can()&&h.indexOf('id="v296_tile"')<0){const i=h.indexOf('id="v161_ponte"');let ok=false;
    if(i>=0){const j=h.indexOf('</div>',i);if(j>0){h=h.slice(0,j+6)+tile()+h.slice(j+6);ok=true}}
    if(!ok){const f=h.indexOf('<div class="vx-foot">');if(f>=0)h=h.slice(0,f)+`<section class="sec vx-s vx149" id="v296_sec"><div class="rx"><div class="card wide">${tile()}</div></div></section>`+h.slice(f)}}
  }
  catch(e){console.error('v296 home',e)}return h};
 Object.keys(H0).forEach(k=>{try{g[k]=H0[k]}catch(e){}});g.__v296=true;SCREENS.home=g}
liga();
try{if(/^#\/(home)?$|^#?$/.test(location.hash)){if(typeof renderMain==='function')renderMain()}}catch(e){}
})();
