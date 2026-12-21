/* =====================================================================================================
   v343 · EQUIPAMENTO COM SÉRIE NÃO É INSUMO (Bruno, 21/12/2026: "the first thing I see is an insumo asking a serial code")
   O que acontecia: na cotação, "Para quê?" = Insumo aceitava QUALQUER produto. Um HUB16 (controlador de cenas Roehn,
   rastreado por série) foi comprado "como insumo" → o recebimento mostrava o selo "Insumo" e, com razão, pedia a série
   — duas verdades brigando na mesma linha. A peça ainda nascia com finalidade "insumo".
   Regra a partir de agora: Insumo = produto de consumo (categoria marcada como insumo na Base — Cabos, Infra, Energia,
   Suporte, Rede — e que NÃO é rastreado por série). Equipamento com série escolhido como Insumo vira "Estoque" na hora,
   com aviso; pedidos já abertos e peças já recebidas são corrigidos (o histórico da peça diz o que mudou).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v343insumoSemSerie)return;window.__v343insumoSemSerie=true;
if(typeof S==='undefined'||!S||!S.db)return;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const hoje=()=>T_(()=>today(),new Date().toISOString().slice(0,10));
const CATS_PADRAO=['Cabos','Infra','Energia','Suporte','Rede'];
function prod(id){return T_(()=>get('produtos',id),null)||(S.db.produtos||[]).find(p=>p.id===id)||null}
function ehInsumo(pid){const p=prod(pid);if(!p)return true; /* sem produto ainda: não decide */
  if(p.rastreio==='serial')return false;
  const c=(S.db.categorias||[]).find(x=>x&&(x.nome===p.categoria||x.id===p.categoria));
  if(c&&typeof c.insumo==='boolean')return c.insumo;
  return (typeof INSUMO_CATS!=='undefined'?INSUMO_CATS:CATS_PADRAO).includes(p.categoria)}
const nome=pid=>(prod(pid)||{}).nome||pid;

/* pedidos abertos + peças já recebidas */
function corrige(){try{
    if(!window.__TREINO&&(typeof window.__v172==='undefined'||!window.__v172pronto))return null;
    let it=0,un=0;
    (S.db.pedidos||[]).forEach(pd=>{if(pd.estado==='recebido')return;let m=false;
      (pd.itens||[]).forEach(i=>{if(i&&i.destino&&i.destino.tipo==='insumo'&&i.produto_id&&!ehInsumo(i.produto_id)){i.destino={tipo:'estoque'};i.v342='insumo→estoque';m=true;it++}});
      if(m)T_(()=>{pd.atualizadoEm=new Date().toISOString()})});
    (S.db.unidades||[]).forEach(u=>{if(u.finalidade==='insumo'&&!ehInsumo(u.produto_id)){u.finalidade=null;u.insumo=false;
      (u.hist=u.hist||[]).push({em:hoje(),por:'v342',tipo:'ajuste',titulo:'Finalidade corrigida: "insumo" → estoque ('+nome(u.produto_id)+' é equipamento com série, não insumo)'});un++}
      else if(u.insumo===true&&!ehInsumo(u.produto_id)){u.insumo=false;un++}});
    if(it||un){S.db._v342=Object.assign(S.db._v342||{},{em:hoje(),itens:((S.db._v342||{}).itens||0)+it,unidades:((S.db._v342||{}).unidades||0)+un});
      T_(()=>log('pedidos','v342',`Insumo só para produto de consumo: ${it} linha(s) de pedido e ${un} peça(s) corrigidas para estoque`));T_(()=>save());
      T_(()=>{if(['darentrada','cotacao','cotacoes','areceber','entradas','unidade','estoque'].includes(route().k))renderMain()})}
    return {it,un}}catch(e){console.error('v342',e);return null}}

/* na cotação: escolher Insumo para equipamento com série vira Estoque, com aviso */
function guarda(){if(!window.CQ||!CQ.edIt||CQ.edIt.__v342)return;const _e=CQ.edIt;
  const g=function(i,k,v){const r=_e.apply(this,arguments);try{const o=S.cqEdit&&S.cqEdit.o;const x=o&&o.itens&&o.itens[i];
      if(x&&x.destino&&x.destino.tipo==='insumo'&&x.produto_id&&!ehInsumo(x.produto_id)){x.destino={tipo:'estoque'};
        T_(()=>toast(`${nome(x.produto_id)} tem série — é equipamento, não insumo. Vai como Estoque.`,true));T_(()=>renderMain())}}catch(e){}return r};
  g.__v342=true;CQ.edIt=g;
  if(CQ.addIt&&!CQ.addIt.__v342){const _a=CQ.addIt;const a=function(){const r=_a.apply(this,arguments);return r};a.__v342=true;CQ.addIt=a}}

window.V343INS={ehInsumo,corrige};
guarda();document.addEventListener('DOMContentLoaded',()=>{guarda();setTimeout(corrige,0)});setTimeout(()=>{guarda();corrige()},1500);
window.addEventListener('v172-pronta',()=>setTimeout(corrige,500));document.addEventListener('v172-pronta',()=>setTimeout(corrige,500));
})();
