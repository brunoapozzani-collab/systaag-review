/* v248 · O FINANCEIRO NO TELEFONE (30/11/2026 — Bruno abriu no iPhone, 390 px)
   O defeito: no telefone o menu do departamento fica escondido; o botão ☰ do topo o mostrava como uma COLUNA ao lado da
   tela — o menu tomava quase toda a largura e a tela ficava numa tira estreita, uma palavra por linha.
   Agora, no Financeiro, em tela estreita (até 900 px):
   · em cima de cada tela há uma barra "☰ Financeiro › <tela>" — tocar abre o menu;
   · o menu abre POR CIMA da tela, na largura toda, com os três grupos (Operacional · Análise · Cadastros) e itens grandes
     para o dedo; tocar num item abre a tela e fecha o menu; "Fechar" ou tocar de novo no ☰ fecha;
   · tabelas largas rolam para o lado dentro do próprio cartão (a página nunca passa da largura do telefone).
   Em tela larga nada muda. Só aparência: nenhum número, regra ou rota muda. */
(function(){
'use strict';
if(window.__v248tel)return; window.__v248tel=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const estreita=()=>T_(()=>window.matchMedia('(max-width:900px)').matches,false);
const ehFin=()=>T_(()=>SEC_OF[route().k]==='fin',false);
const css=`
.v248mb{display:none}
@media (max-width:900px){
  body.v248fin .v248mb{display:flex;align-items:center;gap:10px;width:100%;box-sizing:border-box;margin:0 0 12px;padding:11px 14px;border:1px solid rgba(127,127,127,.25);border-radius:12px;background:var(--bs-body-bg,#fff);color:inherit;font-size:15px;font-weight:600;text-align:left;cursor:pointer}
  body.v248fin .v248mb .s{font-weight:400;opacity:.65}
  body.v248fin .v248mb .t{flex:1;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
  body.v248fin #subnav{display:none!important}
  body.v248fin.v248menu #subnav{display:block!important;position:fixed!important;left:0;right:0;bottom:0;top:var(--v248top,60px);width:auto!important;max-width:none!important;height:auto!important;z-index:1500;overflow-y:auto;-webkit-overflow-scrolling:touch;background:var(--bs-body-bg,#fff);padding:14px 16px calc(96px + env(safe-area-inset-bottom,0px));margin:0;border:0}
  body.v248fin.v248menu #subnav h6{font-size:13px;margin:0 0 6px;display:flex;align-items:center;justify-content:space-between}
  body.v248fin.v248menu #subnav .v912h{font-size:13.5px;padding:13px 14px;margin:14px 0 6px}
  body.v248fin.v248menu #subnav a.v912i{font-size:16px!important;padding:13px 12px!important;border-radius:10px}
  body.v248fin.v248menu #subnav .v912b{margin-left:6px;padding-left:8px}
  body.v248fin.v248menu{overflow:hidden}
  body.v248fin .v248fechar{all:unset;cursor:pointer;font-size:14px;font-weight:600;padding:6px 12px;border-radius:999px;background:rgba(127,127,127,.14);letter-spacing:0;text-transform:none}
  /* a tela nunca passa da largura do telefone: tabela larga rola dentro do cartão */
  body.v248fin main{padding:14px 12px!important;min-width:0;overflow-x:hidden}
  body.v248fin main .tblwrap,body.v248fin main .card:has(> table),body.v248fin main .table-responsive{overflow-x:auto;-webkit-overflow-scrolling:touch;max-width:100%}
  body.v248fin main #lx_tbl{min-width:1040px}
  body.v248fin main .tblwrap:has(#lx_tbl),body.v248fin main div:has(> #lx_tbl){overflow-x:auto}
  body.v248fin main .card{max-width:100%}
  /* A pagar e receber: cada conta vira um cartão — data e valor em cima, quem e o botão embaixo; unidade, obra e conta ficam no detalhe (toque na linha) */
  body.v248fin .v907root .tblwrap table thead{display:none}
  body.v248fin .v907root .tblwrap table,body.v248fin .v907root .tblwrap table tbody{display:block;width:100%}
  body.v248fin .v907root .tblwrap table tbody tr{display:grid;grid-template-columns:minmax(0,1fr) auto;column-gap:10px;row-gap:3px;padding:11px 12px;border-bottom:1px solid rgba(127,127,127,.18);align-items:center}
  body.v248fin .v907root .tblwrap table tbody td{display:block;padding:0!important;border:0!important;min-width:0}
  body.v248fin .v907root .tblwrap table tbody td:nth-child(1){grid-column:1;grid-row:1;font-size:12.5px;opacity:.8}
  body.v248fin .v907root .tblwrap table tbody td:nth-child(7){grid-column:2;grid-row:1}
  body.v248fin .v907root .tblwrap table tbody td:nth-child(2){grid-column:1;grid-row:2;font-weight:600}
  body.v248fin .v907root .tblwrap table tbody td:nth-child(8){grid-column:2;grid-row:2 / span 2;align-self:center}
  body.v248fin .v907root .tblwrap table tbody td:nth-child(3){grid-column:1;grid-row:3}
  body.v248fin .v907root .tblwrap table tbody td:nth-child(4),body.v248fin .v907root .tblwrap table tbody td:nth-child(5),body.v248fin .v907root .tblwrap table tbody td:nth-child(6){display:none}
  body.v248fin .v907root .tblwrap table tbody td div{max-width:100%!important}
  body.v248fin .v907root .tblwrap table tbody td button{padding:8px 14px!important;font-size:13.5px!important}
  body.v248fin main h4,body.v248fin main h5{overflow-wrap:anywhere}
}
@media (min-width:901px){ body.v248fin .v248fechar{display:none} }`;
T_(()=>{ const st=document.createElement('style'); st.id='v248tel'; st.textContent=css; document.head.appendChild(st); });
const fechar=()=>document.body.classList.remove('v248menu');
const abrir=()=>{ const tb=document.querySelector('header.topbar,.topbar'); const top=tb?Math.round(tb.getBoundingClientRect().bottom):60; document.body.style.setProperty('--v248top',top+'px'); document.body.classList.add('v248menu');
  T_(()=>{ const sn=document.getElementById('subnav'); if(sn)sn.scrollTop=0; botaoFechar(); }); };
const alterna=()=>{ document.body.classList.contains('v248menu')?fechar():abrir(); };
window.V248TEL={abrir,fechar,alterna};
function botaoFechar(){ const sn=document.getElementById('subnav'); if(!sn)return; const h6=sn.querySelector('h6'); if(!h6||h6.querySelector('.v248fechar'))return;
  const b=document.createElement('button'); b.type='button'; b.className='v248fechar'; b.textContent='Fechar'; b.setAttribute('onclick','V248TEL.fechar()'); h6.appendChild(b); }
function barra(){ const fin=ehFin(); document.body.classList.toggle('v248fin',fin); if(!fin){ fechar(); return; }
  botaoFechar();
  const m=document.getElementById('main')||document.querySelector('main'); if(!m)return;
  const k=T_(()=>route().k,''); let lb=T_(()=>LABEL[k],'')||'';
  T_(()=>{ const on=document.querySelector('#subnav a.v912i.on span'); if(on&&on.textContent.trim())lb=on.textContent.trim(); });
  let b=m.querySelector(':scope > .v248mb');
  if(!b){ b=document.createElement('button'); b.type='button'; b.className='v248mb no-print'; b.setAttribute('onclick','V248TEL.alterna()'); b.setAttribute('aria-label','Abrir o menu do Financeiro'); m.prepend(b); }
  const h='<i class="bi bi-list" style="font-size:18px"></i><span class="t"><span class="s">Financeiro › </span>'+String(lb||'Menu').replace(/[&<>]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;'}[c]))+'</span><i class="bi bi-chevron-down" style="opacity:.6"></i>';
  if(b.innerHTML!==h)b.innerHTML=h; }
const agenda=()=>{ [0,160,520].forEach(t=>setTimeout(()=>T_(barra),t)); };
T_(()=>{ const rm=window.renderMain; if(typeof rm==='function'&&!rm.__v248tel){ const w=function(){ const r=rm.apply(this,arguments); agenda(); return r; }; Object.keys(rm).forEach(k=>{try{w[k]=rm[k]}catch(e){}}); w.__v248tel=true; window.renderMain=w; } });
window.addEventListener('hashchange',()=>{ fechar(); agenda(); });
window.addEventListener('resize',()=>{ if(!estreita())fechar(); });
/* o ☰ do topo: no Financeiro em tela estreita abre o menu por cima (antes punha o menu como coluna e espremia a tela) */
T_(()=>{ const tg=document.getElementById('toggleSub'); if(!tg)return; tg.addEventListener('click',ev=>{ if(!estreita()||!ehFin())return; ev.stopImmediatePropagation(); ev.preventDefault(); alterna(); },true); });
/* tocar num item do menu fecha o menu (mesmo quando a rota é a mesma) */
document.addEventListener('click',ev=>{ if(!document.body.classList.contains('v248menu'))return; const a=ev.target&&ev.target.closest&&ev.target.closest('#subnav a[href^="#/"]'); if(a)setTimeout(fechar,0); },true);
agenda();
})();
