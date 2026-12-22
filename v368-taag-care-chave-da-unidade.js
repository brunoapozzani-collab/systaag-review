/* =====================================================================================================
   v368 · TAAG CARE É UMA UNIDADE SÓ NO FINANCEIRO (auditoria 22/12/2026, Financeiro › Lançamentos)
   O que estava errado: desde a troca do nome (v341, 21/12) a lista de unidades de negócio tinha DUAS linhas para a mesma
   unidade ("TAAG Care" e a antiga "Pós-venda", que na tela também lê "TAAG Care"). O lançamento feito à mão e a conta nova de
   A pagar e receber saíam gravados com a unidade "TAAG Care" — um nome que nenhuma tela soma: a pastilha "TAAG Care" dos
   Lançamentos ficava em 0 com o lançamento na lista, e a DRE mostrava "TAAG Care" duas vezes.
   A regra (v341/v344): só o NOME na tela mudou; a chave gravada da unidade continua 'Pós-venda'.
   O conserto da lista e dos formulários está nos donos (v123-partners.js, v248-fin-form-ligado.js, v248-fin-laco-obra.js,
   v341 e v344). Esta camada só acerta o que JÁ FOI gravado com o nome errado: unidade "TAAG Care" → 'Pós-venda' em
   lançamentos, títulos e obras. Não cria nem apaga nada; rodar de novo não muda nada.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v368unidadeCareChave)return;window.__v368unidadeCareChave=true;
const NOME_NA_TELA='TAAG Care',CHAVE='Pós-venda';
function acerta(){let n=0;
  try{if(typeof S==='undefined'||!S||!S.db)return 0;const db=S.db;
    [db.lancamentos,db.fin&&db.fin.lancamentos].forEach(a=>{if(Array.isArray(a))a.forEach(l=>{if(l&&l.unidade===NOME_NA_TELA){l.unidade=CHAVE;n++}})});
    if(Array.isArray(db.obras))db.obras.forEach(o=>{if(o&&o.unidade_negocio===NOME_NA_TELA){o.unidade_negocio=CHAVE;n++}});
  }catch(e){console.error('v368 unidade TAAG Care',e)}
  if(n){try{if(typeof save==='function')save()}catch(e){}}
  return n}
window.V368care={acerta};
let t=0;const iv=setInterval(()=>{if(typeof S!=='undefined'&&S&&S.db){acerta();if(++t>=3)clearInterval(iv)}else if(++t>120)clearInterval(iv)},1500);
window.addEventListener('hashchange',()=>{acerta()});
})();
