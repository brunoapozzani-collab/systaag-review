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
try{if(typeof FI!=='undefined'&&FI&&typeof FI.faltaRows==='function'&&!FI.faltaRows.__v344){const _f=FI.faltaRows;
  FI.faltaRows=function(){const rows=_f.apply(this,arguments);try{return (rows||[]).map(r=>(r&&typeof r.falta==='number'&&r.falta!==up(r.falta))?Object.assign({},r,{falta:up(r.falta),falta_vendida:r.falta}):r)}catch(e){return rows}};
  FI.faltaRows.__v344=true}}catch(e){console.error('v344 faltaRows',e)}
try{if(typeof prodInv==='function'&&!prodInv.__v344){const _p=prodInv;
  const g=function(){const r=_p.apply(this,arguments);try{if(r&&typeof r.acomprar==='number'&&r.acomprar!==up(r.acomprar))return Object.assign({},r,{acomprar:up(r.acomprar)})}catch(e){}return r};
  g.__v344=true;try{prodInv=g}catch(e){}window.prodInv=g}}catch(e){console.error('v344 prodInv',e)}
try{if(typeof Q!=='undefined'&&Q&&typeof Q.compute==='function'&&!Q.compute.__v344){const _c=Q.compute;
  const g=function(){const r=_c.apply(this,arguments);try{(r&&r.rows||[]).forEach(x=>{if(x&&typeof x.falta==='number'){const u=up(x.falta);if(u!==x.falta){if(x.falta_vendida===undefined)x.falta_vendida=x.falta;x.falta=u}}})}catch(e){}return r};
  Object.keys(_c).forEach(k=>{try{g[k]=_c[k]}catch(e){}});g.__v344=true;Q.compute=g}}catch(e){console.error('v344 Q.compute',e)}
window.V344CI={up};
})();
