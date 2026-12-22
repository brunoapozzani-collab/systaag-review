/* =====================================================================================================
   v344 · NINGUÉM COMPRA MEIA PEÇA (auditoria completa 21/12/2026: "A comprar 4.008,9 unidades", linhas "93,5", "7,5", "4,5")
   Propostas vendem frações de bobina (0,5 de um Cresnet 150 m, 1,5 de uma fibra de 1 km). O "a comprar" somava as frações
   e mostrava unidades quebradas — um número que ninguém consegue comprar. Regra do Bruno (06/11): cabo vendido por metro
   reserva BOBINAS INTEIRAS. Então o que falta comprar de cada produto, em cada obra/venda, sobe para a peça inteira
   (0,5 → 1; 1,5 → 2), e o custo acompanha a peça inteira. O que a proposta vendeu (0,5) não muda — só a compra.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v344compraInteira)return;window.__v344compraInteira=true;
const up=x=>{const n=+x||0;return n>0?Math.ceil(n-1e-9):n};
/* 22/12/2026 (auditoria, camada 5): material de Acústica vendido em m² / ml (v366) compra-se na própria medida — 24,03 m² não
   sobe para "25 peças". Antes o motor por produto (prodInv) e a lista por obra (FI.faltaRows) subiam os m² para o inteiro e o
   motor das linhas (Q.compute) não: o mesmo "a comprar" dava 3.532 num lugar e 3.530,04 no outro. Peça e bobina continuam inteiras. */
const AREA=/^(m²|m2|m³|m3|ml)$/i;
const ehArea=pid=>{try{const p=get('produtos',pid);return !!(p&&p.rastreio==='medido'&&AREA.test(String(p.tipo||'').trim()))}catch(e){return false}};
try{if(typeof FI!=='undefined'&&FI&&typeof FI.faltaRows==='function'&&!FI.faltaRows.__v344){const _f=FI.faltaRows;
  FI.faltaRows=function(){const rows=_f.apply(this,arguments);try{return (rows||[]).map(r=>(r&&typeof r.falta==='number'&&r.falta!==up(r.falta)&&!r.medidaArea&&!ehArea(r.pid))?Object.assign({},r,{falta:up(r.falta),falta_vendida:r.falta}):r)}catch(e){return rows}};
  FI.faltaRows.__v344=true}}catch(e){console.error('v344 faltaRows',e)}
try{if(typeof prodInv==='function'&&!prodInv.__v344){const _p=prodInv;
  const g=function(pid){const r=_p.apply(this,arguments);try{if(r&&typeof r.acomprar==='number'&&r.acomprar!==up(r.acomprar)&&!ehArea(pid))return Object.assign({},r,{acomprar:up(r.acomprar)})}catch(e){}return r};
  g.__v344=true;try{prodInv=g}catch(e){}window.prodInv=g}}catch(e){console.error('v344 prodInv',e)}
try{if(typeof Q!=='undefined'&&Q&&typeof Q.compute==='function'&&!Q.compute.__v344){const _c=Q.compute;
  const g=function(){const r=_c.apply(this,arguments);try{(r&&r.rows||[]).forEach(x=>{if(x&&typeof x.falta==='number'&&!x.medidaArea&&!ehArea(x.pid)){const u=up(x.falta);if(u!==x.falta){if(x.falta_vendida===undefined)x.falta_vendida=x.falta;x.falta=u}}})}catch(e){}return r};
  Object.keys(_c).forEach(k=>{try{g[k]=_c[k]}catch(e){}});g.__v344=true;Q.compute=g}}catch(e){console.error('v344 Q.compute',e)}

/* Ponte no Painel Geral (auditoria 21/12): "3.721,7 vendidas = 0 já no cliente + 3.724 que as propostas ainda pedem" não fechava
   depois do arredondamento. A frase passa a mostrar a diferença como ponte: o que as propostas pedem (3.721,7) e, ao lado,
   quanto o arredondamento para peças inteiras acrescenta à compra (+2,3). */
const P=s=>+(String(s||'').replace(/\./g,'').replace(',','.'))||0;
const F1=x=>(+x).toLocaleString('pt-BR',{maximumFractionDigits:1});
function ponte(){try{if(!/^#\/epainel/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  const dev=[...m.querySelectorAll('.sub')].find(e=>/vendidas =/.test(e.textContent||'')&&/que as propostas ainda pedem/.test(e.textContent||''));
  if(!dev||dev.__v344)return;const t=dev.textContent;
  const req=P((t.match(/^\s*([\d.,]+)\s+vendidas/)||[])[1]),ent=P((t.match(/=\s*([\d.,]+)\s+já no cliente/)||[])[1]),
        sep=P((t.match(/\+\s*([\d.,]+)\s+separados/)||[])[1]);
  const b=[...dev.querySelectorAll('b')].find(x=>/que as propostas ainda pedem/.test(x.textContent));if(!b)return;
  const pede=P((b.textContent.match(/([\d.,]+)\s+que as propostas/)||[])[1]);const real=Math.round((req-ent-sep)*10)/10;const dif=Math.round((pede-real)*10)/10;
  dev.__v344=1;if(!(dif>0.05))return;
  b.textContent=F1(real)+' que as propostas ainda pedem';
  const ac=[...dev.querySelectorAll('b')].find(x=>/a comprar/.test(x.textContent));
  const span=document.createElement('span');span.className='v344-ponte';span.textContent=' · a compra sobe '+F1(dif)+' para fechar peças inteiras (0,5 bobina → 1)';
  (ac||b).after(span)}catch(e){console.error('v344 ponte',e)}}
try{new MutationObserver(()=>ponte()).observe(document.body,{childList:true,subtree:true});window.addEventListener('hashchange',()=>setTimeout(ponte,50))}catch(e){}

/* Sobra = livre que nenhuma proposta pede, contada produto a produto (a mesma conta da tela Sem propósito).
   A auditoria de 21/12 achou "441 livre … 37 pedidos por propostas e 407 sobram" (37+407=444): o motor da demanda
   somava as bobinas que o livre cobre no "cobre", mas não as tirava da "sobra". Agora: sobra = Σ por produto (livre − cobre). */
try{if(typeof invDemand==='function'&&!invDemand.__v344){const _d=invDemand;invDemand=function(inv){const d=_d.apply(this,arguments);
    try{if(d&&typeof d==='object'&&typeof semPropositoList==='function'){const sp=semPropositoList(inv);if(Array.isArray(sp)){const n=sp.reduce((a,x)=>a+(+x.sobra||0),0);if(typeof d.sem_proposito==='number')d.sem_proposito=n;if(typeof d.sobra==='number')d.sobra=n}}}catch(e){console.error('v344 sobra',e)}return d};
  invDemand.__v344=true;try{window.invDemand=invDemand}catch(e){}}}catch(e){console.error('v344 invDemand',e)}

/* Tabela POR INVENTÁRIO (auditoria 21/12): "SP pedem 3.385,5 = 33 cobre + 0 + 3.354 a comprar" (33+3.354 = 3.387). A legenda
   ganha a ponte do arredondamento por inventário, para a linha fechar na leitura. */
function ponteInv(){try{if(!/^#\/epainel/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  if(m.querySelector('.v344-ponte-inv'))return;const RX=/Propostas pedem = o livre cobre \+ aguardando \+ a comprar/;
  const el=[...m.querySelectorAll('div,span,p')].filter(e=>RX.test(e.textContent||'')).find(e=>![...e.children].some(c=>RX.test(c.textContent||'')));
  if(!el||typeof invDemand!=='function'||typeof INVS!=='function')return;el.__v344i=1;
  const parts=INVS().map(i=>{const d=invDemand(i)||{};const real=(+d.pedido||0)-(+d.cobre||0)-(+d.aguardando||0);const dif=Math.round(((+d.acomprar||0)-real)*10)/10;return dif>0.05?'+'+F1(dif)+' '+i:''}).filter(Boolean);
  if(!parts.length)return;const sp=document.createElement('span');sp.className='v344-ponte-inv';
  sp.textContent=' A comprar já sobe para peças inteiras (0,5 bobina → 1): '+parts.join(' · ')+' — por isso o livre cobre + aguardando + a comprar passa um pouco do que as propostas pedem.';el.appendChild(sp)}catch(e){console.error('v344 ponteInv',e)}}
try{new MutationObserver(()=>ponteInv()).observe(document.body,{childList:true,subtree:true})}catch(e){}

/* O invariante da auditoria (auditReal) dizia "pedido = cobre + aguardando + a comprar" — exato antes das peças inteiras.
   Agora a comprar pode passar o pedido só pelo arredondamento (menos de 1 peça por linha fracionada). auditReal continua
   falso para qualquer outra diferença. */
try{if(typeof auditReal==='function'&&!auditReal.__v344){const _a=auditReal;auditReal=function(){const a=_a.apply(this,arguments);
  try{if(a&&a.ok===false){const arv=!(a.tree&&((a.tree.orfas||[]).length||(a.tree.obrasSemCliente||[]).length));
    const c=CANON();const idOk=c.inv===c.livre+c.alocado+c.nao_venda&&c.inv===INVS().reduce((x,i)=>x+c.por[i].total,0);
    const rows=(Q.compute().rows||[]);
    const idOk2=INVS().every(i=>{const d=c.por[i];const frac=rows.filter(r=>r.falta_vendida!==undefined&&(()=>{try{return invDe(r.pr)===i}catch(e){return false}})()).length+ (typeof isMedido==='function'?new Set(rows.filter(r=>isMedido(r.pid)).map(r=>r.pid)).size:0);
      const dif=(d.cobre+d.aguardando+d.acomprar)-d.pedido;return dif>-1e-6&&dif<frac+1e-6&&d.livre===d.cobre+d.sem_proposito});
    a.contas_fecham=idOk&&idOk2;if(idOk&&idOk2&&arv&&!(a.bad||[]).length){a.ok=true;a.arredondamento=true}}}catch(e){console.error('v344 auditReal',e)}return a};
  auditReal.__v344=true;try{window.auditReal=auditReal}catch(e){}}}catch(e){console.error('v344 auditReal wrap',e)}

/* 21/12: com as peças inteiras o "a comprar" ficou inteiro e aparecia cru (3778, 4011, Sem fornecedor 3315) — regra do Bruno:
   todo número com separador pt-BR. No Painel Geral, um texto que é só um inteiro de 4+ dígitos ganha o ponto de milhar. */
function milhar(){try{if(!/^#\/epainel/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let n;const L=[];while((n=w.nextNode()))L.push(n);
  L.forEach(t=>{const v=t.nodeValue;const mm=v&&v.match(/^(\s*)(\d{4,})(\s*)$/);if(!mm)return;const x=+mm[2];if(x>=1900&&x<=2100&&/ano|20\d\d/.test((t.parentElement&&t.parentElement.className)||''))return;
    t.nodeValue=mm[1]+x.toLocaleString('pt-BR')+mm[3]});
  m.querySelectorAll('[title]').forEach(e=>{const v=e.getAttribute('title');if(/^\d{4,}$/.test(v||''))e.setAttribute('title',(+v).toLocaleString('pt-BR'))})}catch(e){console.error('v344 milhar',e)}}
try{let tm=null;new MutationObserver(()=>{clearTimeout(tm);tm=setTimeout(milhar,30)}).observe(document.body,{childList:true,subtree:true})}catch(e){}
window.V344CI={up,ponte,ponteInv,milhar};
})();
