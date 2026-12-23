/* v376 · GRANDE UTOPIA EVO — as duas caixas do par são CONSIGNADO (Bruno, 23/12/2026: "I am not sure … make your best guess")
   A planilha Inventario_Showroom_Taag_e_Focal tem três linhas para as duas caixas: 162 (as duas séries · Consignado),
   362 (A1BUCH01000064 · Consignado) e 346 (A1BUDH01000063 · À venda). O sistema tinha uma caixa consignada e a outra livre:
   um par não pode ser metade nosso. Decisão por melhor palpite: consignado (2 de 3 linhas; fornecedor Audiogene; e vender
   uma caixa que não é nossa é o erro mais caro). SE FOR NOSSO: V376.desfazer() devolve como estava.
   Só mexe na peça de série A1BUDH01000063 (inflow 41905), uma vez por Base, e só se ela ainda estiver livre e sem proposta. */
(function(){
'use strict';
if(window.__v376utopia)return;window.__v376utopia=true;
if(window.__TREINO)return;
const V=window.V376={};const SERIE='A1BUDH01000063',INFLOW='41905';
const peca=()=>(S.db.unidades||[]).find(u=>u&&String(u.serie||'').toUpperCase()===SERIE&&String(u.inflow_id)===INFLOW);
const grava=()=>{try{save()}catch(e){console.error('v376 save',e)}try{renderMain()}catch(e){}};
V.aplica=function(){try{
  if(typeof S==='undefined'||!S.db||S.db._v376)return false;
  if(window.NUVEM_CONFIG&&window.NUVEM_CONFIG.somenteLeitura)return false; /* cópia de teste: não grava */
  const u=peca();if(!u||u.natureza!=='venda'||u.estado!=='livre'||u.proposta_id)return false;
  const antes={id:u.id,natureza:u.natureza,estado:u.estado,dono:u.dono===undefined?null:u.dono};
  (u.hist=u.hist||[]).push({em:new Date().toISOString().slice(0,10),por:'v376',tipo:'ajuste',titulo:'Natureza: à venda → consignado (o par Grande Utopia EVO é consignado em 2 das 3 linhas da planilha) · a confirmar com a Audiogene',de:'à venda · livre',para:'consignado · consignado'});
  u.natureza='consignado';u.estado='consignado';if(!u.dono)u.dono=u.fornecedor||'AUDIOGENE';
  S.db._v376={em:new Date().toISOString(),motivo:'melhor palpite, a confirmar',antes};
  grava();return true}catch(e){console.error('v376',e);return false}};
V.desfazer=function(){const r=S.db._v376,a=r&&r.antes;if(!a)return false;const u=(S.db.unidades||[]).find(x=>x.id===a.id);if(!u)return false;
  u.natureza=a.natureza;u.estado=a.estado;if(a.dono===null)delete u.dono;else u.dono=a.dono;u.hist=(u.hist||[]).filter(h=>h.por!=='v376');
  S.db._v376={desfeito:new Date().toISOString()};grava();return true};
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(V.aplica,4000);
else if(window.__v172pronto)setTimeout(V.aplica,2500);
else window.addEventListener('v172-pronta',()=>setTimeout(V.aplica,2500),{once:true});
})();
