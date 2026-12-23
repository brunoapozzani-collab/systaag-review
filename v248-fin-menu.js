/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v912) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v912 · MENU DO FINANCEIRO ORGANIZADO (21/11/2026, escolha do Bruno: "Dia a dia / Análise")
   DIA A DIA = o que a Thaís faz · ANÁLISE = o que se olha · CADASTROS = quase nunca.
   Saem: Empréstimos e Contratos (apagados), Apontamento de obra (tudo se faz em Lançamentos), RH (vai para Pessoas). */
(function(){
'use strict';
if(window.__v912)return; window.__v912=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const N=n=>(+n||0).toLocaleString('pt-BR');
const GRUPOS=[
 ['Operacional','',[
   ['#/pagrec','A pagar e receber','bi-arrow-left-right'],
   ['#/finlanc','Lançamentos','bi-clock-history'],
   ['#/finlanc/revisao','Para revisão','bi-exclamation-circle','rev'],
   ['#/nf','Notas fiscais','bi-receipt'],
   ['#/impostos','Impostos','bi-percent','impostos'],
   ['#/ffolha','Folha','bi-person-badge'],
   ['#/fcontas/comissoes','Comissões','bi-award'] ]],
 ['Análise','',[
   ['#/fhoje','Geral','bi-grid','fhoje'],
   ['#/fsaldos','Saldos das contas','bi-wallet2'],
   ['#/fluxo','Fluxo de caixa','bi-calendar3'],
   ['#/dre','DRE','bi-graph-up'],
   ['#/fobras','Resultado por obra','bi-building'] ]],
 ['Cadastros','',[
   ['#/fcontas/contas','Contas bancárias','bi-bank'],
   ['#/fcontas/dividas','Dívidas','bi-credit-card'],
   ['#/fcativos','Ativos','bi-box-seam'] ]]
];
const TODOS=GRUPOS.flatMap(g=>g[2]).concat([['#/ffalta','O que falta','bi-list-check'],['#/frelat','Relatórios','bi-file-earmark-bar-graph']]);
const ABERTO={}; window.V912={tog:t=>{ const g=GRUPOS.find(x=>x[0]===t); const cur=ativo(); const ab=ABERTO[t]!==undefined?ABERTO[t]:(t==='Operacional'||(g&&g[2].some(x=>x[0]===cur))); ABERTO[t]=!ab; const sn=document.getElementById('subnav'); if(sn)delete sn.dataset.v912; build(); }};
window.V912.abre=href=>{ const g=GRUPOS.find(x=>x[2].some(it=>it[0]===href||String(href).indexOf(it[0]+'/')===0)); if(!g||ABERTO[g[0]]===true)return false; if(ABERTO[g[0]]===undefined&&g[0]==='Operacional')return false; ABERTO[g[0]]=true; const sn=document.getElementById('subnav'); if(sn)delete sn.dataset.v912; build(); return true; };
function ativo(){ const h=location.hash||''; let best=null; TODOS.forEach(it=>{ const r=it[0]; if((h===r||h.startsWith(r+'/'))&&(!best||r.length>best.length))best=r; }); return best; }
function conta(k){ if(k==='rev')return T_(()=>V911.lista().length,0); const c=T_(()=>counts(),{})||{}; return c[k]||0; }
function ehFin(){ const k=T_(()=>route().k,''); return T_(()=>SEC_OF[k],'')==='fin'; }
function build(){ const sn=document.getElementById('subnav'); if(!sn||!ehFin())return;
  if(sn.dataset.v912===location.hash&&sn.querySelector('.v912g'))return;
  const h6=sn.querySelector('h6'); const cur=ativo();
  const it=([href,lb,ic,ck])=>{ const n=ck?conta(ck):0; return `<a href="${href}" class="v912i ${href===cur?'on':''}"><i class="bi ${ic}" style="opacity:.7"></i><span>${lb}</span>${n?`<span class="cnt">${N(n)}</span>`:''}</a>`; };
  const grpDe=GRUPOS.find(g=>g[2].some(x=>x[0]===cur)); if(grpDe&&ABERTO[grpDe[0]]===undefined)ABERTO[grpDe[0]]=true;
  sn.innerHTML=(h6?h6.outerHTML:'<h6>Financeiro</h6>')+/* v334 (Bruno, 17/12/2026): os relatórios ficam no topo do menu, sempre à vista */it(['#/frelat','Relatórios','bi-file-earmark-bar-graph'])+GRUPOS.map(([t,s,items])=>{ const ab=ABERTO[t]!==undefined?ABERTO[t]:t==='Operacional'; const tem=items.some(x=>x[0]===cur);
    return `<button type="button" class="v912h" onclick="V912.tog('${t}')"><span>${t}</span><i class="bi bi-chevron-${ab?'down':'right'}"></i></button><div class="v912b" style="${ab?'':'display:none'}">${items.map(it).join('')}</div>${!ab&&tem?'':''}`; }).join('')
    +`<div class="v912f"><a href="#/ffalta" class="v912i ${cur==='#/ffalta'?'on':''}"><i class="bi bi-list-check" style="opacity:.7"></i><span>O que falta</span></a></div>`;
  sn.dataset.v912=location.hash; }
function pes(){ const sn=document.getElementById('subnav'); if(!sn)return; const k=T_(()=>route().k,''); if(T_(()=>SEC_OF[k],'')!=='pes')return;
  if(sn.querySelector('a[href="#/rh"]'))return; const ref=[...sn.querySelectorAll('a')].find(a=>a.textContent.trim()==='Pessoas'); const a=document.createElement('a'); a.href='#/rh'; a.className=(k==='rh'||k==='rhop'||k==='colaboradores')?'on':''; a.textContent='RH · folha e colaboradores'; if(ref&&ref.className)a.className=a.className; if(ref)ref.after(a); else sn.appendChild(a);
  if(a.className==='on')sn.querySelectorAll('a.on').forEach(x=>{ if(x!==a)x.classList.remove('on'); }); }
T_(()=>{ const st=document.createElement('style'); st.textContent='#subnav a.v912i{display:flex!important;align-items:center;justify-content:flex-start!important;gap:8px;text-align:left!important}#subnav a.v912i .cnt{margin-left:auto}#subnav .v912h{all:unset;box-sizing:border-box;display:flex;width:100%;align-items:center;justify-content:space-between;cursor:pointer;font-size:12.5px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:var(--bs-emphasis-color,#111);background:rgba(127,127,127,.10);border-radius:8px;padding:9px 12px;margin:12px 0 4px}#subnav .v912h:hover{background:rgba(127,127,127,.18)}#subnav .v912h i{font-size:12px;opacity:.8}#subnav .v912b{margin-left:10px;padding-left:6px;border-left:2px solid rgba(127,127,127,.18)}#subnav .v912b a.v912i{font-size:13.5px;font-weight:400}#subnav .v912f{border-top:1px solid rgba(127,127,127,.2);margin:14px 0 0;padding-top:8px}'; document.head.appendChild(st); });
/* v372 (velocidade, 22/12/2026): uma remontagem por prazo — a navegação chamava agenda() 3 vezes (menu, tela, endereço) e o menu era refeito 9 vezes; vale o último pedido */
const AG={}; const agenda=()=>{ [0,120,450].forEach(t=>{ clearTimeout(AG[t]); AG[t]=setTimeout(()=>{ T_(()=>{ const sn=document.getElementById('subnav'); if(sn&&t)delete sn.dataset.v912; }); T_(build); T_(pes); },t); }); };
T_(()=>{ const rn=window.renderNav; if(typeof rn==='function'&&!rn.__v912){ const w=function(){ const r=rn.apply(this,arguments); const sn=document.getElementById('subnav'); if(sn)delete sn.dataset.v912; T_(pes);/* v300 11/12: o RH entra no menu de Pessoas já no desenho (não um instante depois) */ agenda(); return r; }; w.__v912=true; window.renderNav=w; } });
T_(()=>{ const rm=window.renderMain; if(typeof rm==='function'&&!rm.__v912){ const w=function(){ const r=rm.apply(this,arguments); const sn=document.getElementById('subnav'); if(sn)delete sn.dataset.v912; agenda(); return r; }; w.__v912=true; window.renderMain=w; } });
window.addEventListener('hashchange',()=>{ const sn=document.getElementById('subnav'); if(sn)delete sn.dataset.v912; agenda(); });
/* o que saiu do Financeiro */
const vai=(k,dest)=>{ SCREENS[k]=function(){ setTimeout(()=>{ location.hash=dest; },0); return '<div class="p-4 sub">…</div>'; }; };
T_(()=>{ vai('fcemprest','#/fcativos'); vai('fccontratos','#/fcativos'); });
/* v248: "Apontamento de obra" sai do MENU do Financeiro (#/apontamento sem obra → Lançamentos); o apontamento de UMA obra
   (#/apontamento/<obra>, aberto pela ficha da obra em Operação) continua como é — é da Operação, não do Financeiro */
T_(()=>{ const f=SCREENS.apontamento; if(typeof f!=='function'||f.__v912)return; const w=function(arg){ if(arg)return f.apply(this,arguments); setTimeout(()=>{ if(/^#\/apontamento\/?$/.test(location.hash))location.hash='#/finlanc'; },0); return '<div class="p-4 sub">…</div>'; }; Object.keys(f).forEach(k=>{try{w[k]=f[k]}catch(e){}}); w.__v912=true; SCREENS.apontamento=w; });
T_(()=>{ const f=SCREENS.fcativos; if(f&&!f.__v912){ const w=function(){ const h=f.apply(this,arguments); if(typeof h!=='string')return h; return T_(()=>{ const d=__DIV(); d.innerHTML=h; d.querySelectorAll('a[href^="#/fcemprest"],a[href^="#/fccontratos"],button[onclick*="fcemprest"],button[onclick*="fccontratos"]').forEach(e=>e.remove()); return d.innerHTML; },h); }; w.__v912=true; SCREENS.fcativos=w; } });
/* links para o Apontamento em outras telas do Financeiro → Lançamentos */
T_(()=>{ const st=document.createElement('style'); st.textContent='#subnav a[href="#/apontamento"],a[href^="#/fcemprest"],a[href^="#/fccontratos"]{display:none!important}'; /* v248: o link do apontamento só some do menu — dentro de um texto (ex.: Pessoas › Política) ele continua, senão a frase ficava com um buraco */ document.head.appendChild(st); });
/* RH vai para Pessoas & Cultura */
function rhParaPessoas(){ T_(()=>{ ['ffolha','fsaldos','pagrec','ffalta','nf','impostos','fcativos','fcontas','fobras'].forEach(k=>{ if(!SEC_OF[k]||SEC_OF[k]==='home')SEC_OF[k]='fin'; }); ['rh','rhop','colaboradores'].forEach(k=>{ SEC_OF[k]='pes'; if(window.OWNER)OWNER[k]='pes'; });
  /* v300 (11/12/2026, auditoria camada 24): UM lugar e UM nome para o RH no menu de Pessoas — logo depois de Pessoas (o mesmo que a correção de tela abaixo fazia tarde demais, em outro lugar) */ const pes=NAV.find(s=>s.id==='pes'); if(pes&&!pes.items.some(i=>i[0]==='rh')){const ip=pes.items.findIndex(i=>i[0]==='pcpessoas');pes.items.splice(ip>=0?ip+1:pes.items.length-1,0,['rh','RH · folha e colaboradores'])}
  if(typeof FS==='object'&&Array.isArray(FS.MENU)){ for(const k of ['rh','fobras','apontamento']){} const i=FS.MENU.findIndex(([k])=>k==='rh'); if(i>=0)FS.MENU.splice(i,1); } }); }
T_(()=>{ LABEL.fhoje='Geral'; const m=FS.MENU.find(([k])=>k==='fhoje'); if(m)m[1]='Geral'; });
rhParaPessoas(); setTimeout(rhParaPessoas,1500); setTimeout(rhParaPessoas,5000);
/* v248 · a tela “Hoje” do Financeiro chama-se “Geral”: os textos do sistema que ainda a chamavam pelo nome antigo (no Fluxo, em
   Dívidas, no Início e na Visão executiva) passam a dizer o nome que está no menu. Lista fechada de frases — só rótulos do sistema. */
const FR912=[[/Financeiro › Hoje/g,'Financeiro › Geral'],[/Mesmo cálculo da tela Hoje\./g,'Mesmo cálculo da tela Geral.'],[/Patrimônio no Hoje = caixa \+ estoque a custo − este total\./g,'']];
function fr912(n){ const v=n.nodeValue; if(!v||v.indexOf('Hoje')<0)return; const p=n.parentNode; if(!p||/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName))return; let x=v; FR912.forEach(([re,para])=>{ re.lastIndex=0; x=x.replace(re,para); }); if(x!==v)n.nodeValue=x; }
function frs912(root){ if(!root)return; if(root.nodeType===3){ fr912(root); return; } if(root.nodeType!==1)return; const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null); let n; const l=[]; while((n=w.nextNode()))l.push(n); l.forEach(fr912); }
T_(()=>{ const liga=()=>{ frs912(document.body); new MutationObserver(ms=>{ for(const m of ms){ if(m.type==='characterData')fr912(m.target); else m.addedNodes.forEach(frs912); } }).observe(document.body,{childList:true,subtree:true,characterData:true}); };
  (function espera(){ if(document.body)liga(); else setTimeout(espera,30); })(); });
agenda();
})();
