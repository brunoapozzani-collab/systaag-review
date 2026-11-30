/* v248 · O PLANO DE CONTAS VOLTA (o v902 da cópia de teste, 20/11/2026)
   A v143 (03/11, "tirar o dinheiro de demonstração") zerou também o plano de contas do Financeiro (fin.plano = []).
   Sem plano, todo lançamento com código cai em "Para revisão — código não existe" e a DRE não sabe onde pôr nada.
   O plano não é dado de demonstração: é a tabela código → linha da DRE → seção do caixa. Aqui volta o plano-semente do
   motor, só quando está vazio (nunca sobrescreve um plano editado); em seguida o v248-fin-plano-thais.js põe os códigos
   e os nomes do plano de contas da Thaís por cima, herdando desta tabela a linha da DRE de cada família. */
(function(){
'use strict';
if(typeof S==='undefined'||!S.db||!S.db.fin||!window.FinCore)return;
const F=S.db.fin;
if(!Array.isArray(F.plano)||!F.plano.length){
  F.plano=FinCore.PLANO_SEED.map(p=>({...p}));
  F.plano_restaurado={quando:new Date().toISOString().slice(0,10),n:F.plano.length,motivo:'v143 tinha zerado o plano'};
  try{save()}catch(e){}
}
})();
