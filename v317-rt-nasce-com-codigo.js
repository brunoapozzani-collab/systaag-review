/* =====================================================================================================
   v317 · A RT E A COMISSÃO NASCEM COM O CÓDIGO DO PLANO DE CONTAS (Bruno, 16/12/2026 — "a Base não conversa como uma teia")
   Achado (reproduzido vendendo a proposta da história no Modo treino, com o sistema publicado em 16/12):
     o título a receber da venda nasce com 100.1 e a conta do pedido de compra com 201.1 (v919/v920), mas o título de
     RT do parceiro e o de comissão (categoria "Comissão / RT") nasciam SEM código e SEM descrição. Sem código o
     Financeiro tinha de adivinhar na hora de pagar, a DRE não separava RT de comissão e o Resultado por obra
     (que lê a linha pelo código: 203.1 = RT, 203.x = comissões) não via nada.
   Regra (plano de contas da Thaís, aba PLANO DE CONTAS):
     · RT de parceiro/arquiteto ............ 203.1  Comissões - Arquitetos
     · comissão de pessoa da casa ........... 203.2  Comissão - Vendedores  (203.4 Comissões - PJs quando a ficha de RH diz PJ — v318)
   O que esta camada faz — nada além disto:
     1. todo título "Comissão / RT" sem código ganha o código acima e uma descrição que diz de quem, de qual proposta e
        de qual parcela ("RT · PRADO ARQUITETURA · proposta 13401 · Sinal 30%");
     2. roda quando o título nasce (cliente pagou uma parcela, venda confirmada) e antes de pagar — o que já existia sem
        código ganha o mesmo, uma vez.
   Não muda valor, vencimento, pessoa nem regra de ninguém. Título que já tem código não é tocado.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v317rtcod)return;window.__v317rtcod=true;
if(typeof S==='undefined'||!S.db||typeof A!=='object')return;
var CAT='Comissão / RT';
var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
var ehRT=function(l){return l.sub==='rt'||l.papel==='rt'};
/* v318 (Bruno, 16/12): "se a Thaís tem dois códigos, tem um motivo" — 203.2 = Comissão - Vendedores · 203.4 = Comissões - PJs.
   A pessoa cuja ficha de RH diz regime PJ recebe a comissão em 203.4; as demais (CLT ou sem ficha de RH) em 203.2. */
var ehPJ=function(l){return T(function(){var f=(S.db.folha||[]).filter(function(x){return x&&(x.nome===l.pessoa||(l.pessoa_id&&(x.id===l.pessoa_id||x.pessoa_id===l.pessoa_id)))})[0];return !!f&&String(f.regime||'').toUpperCase()==='PJ'},false)};
var codigoDe=function(l){return ehRT(l)?'203.1':(ehPJ(l)?'203.4':'203.2')};
function descricaoDe(l){
  var num=T(function(){return get('propostas',l.origem_id).numero},'');
  var quem=l.pessoa||String(l.quem||'').replace(/\s*·\s*RT\s*$/,'');
  return [(ehRT(l)?'RT':'Comissão'),quem,num?('proposta '+num):'',l.parcela||''].filter(Boolean).join(' · ')}
function carimba(){var n=0;
  T(function(){(S.db.lancamentos||[]).forEach(function(l){
    if(!l||l.categoria!==CAT)return;
    if(!l.cdc){l.cdc=codigoDe(l);l.v317='codigo';n++}
    if(!l.descricao){l.descricao=descricaoDe(l);n++}})});
  if(n)setTimeout(function(){T(function(){save()})},0);
  return n}
var V=window.V317RT={carimba:carimba,codigoDe:codigoDe,descricaoDe:descricaoDe};
/* depois de cada ação que faz nascer uma participação; e ANTES de pagar, para o lançamento sair com o código */
function depois(nome){var f=A[nome];if(typeof f!=='function'||f.__v317rt)return;
  A[nome]=function(){var r=f.apply(this,arguments);carimba();return r};A[nome].__v317rt=1}
function antes(nome){var f=A[nome];if(typeof f!=='function'||f.__v317rt)return;
  A[nome]=function(){carimba();return f.apply(this,arguments)};A[nome].__v317rt=1}
['receber','receberParcial','confirmarVenda','vendido','aditivo'].forEach(depois);
['pagar','pagarParcial'].forEach(antes);
/* o que já existia sem código (uma passada ao abrir e a cada troca de tela — barato: só olha a categoria) */
setTimeout(carimba,1500);
window.addEventListener('hashchange',function(){setTimeout(carimba,0)});
})();
