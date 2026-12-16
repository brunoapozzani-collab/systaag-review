/* =====================================================================================================
   v320 · UMA RÉGUA DE MARGEM SÓ: 30% DEPOIS DO DESCONTO (Bruno, 16/12/2026)
   Havia duas réguas na Base: "Margem alvo — final, após a negociação" = 30% (o verde/vermelho da proposta, regra de 09/12)
   e "Margem mínima para pagar participações (trava)" = 15%, medida por outra conta (FN24.margemReal). A maquete
   "a Base ideal" apontou o conflito (15 ≠ 30). Decisões do Bruno em 16/12:
     1. vale a regra dos 30% depois do desconto, agora — uma régua só para todas as telas;
     2. o que já foi vendido abaixo de 30% foi aceito pela gestão: "it is what it is" — nada do passado fica retido.
   O que esta camada faz:
     · a trava da comissão/RT (título nasce RETIDO até um gestor liberar) passa a usar a MESMA conta do semáforo da proposta:
       margem depois do desconto (M.resumo → mgAposDesc) < Margem alvo da Base (regras.margem_alvo, hoje 30%);
     · só para vendas feitas a partir de 16/12/2026. Venda anterior (ou histórica da planilha) nunca nasce retida;
     · só mexe no título no momento em que ele NASCE — título que já existia (retido ou liberado por um gestor) não é tocado;
     · a linha "Margem mínima para pagar participações" sai de Base › Listas & regras (v123-partners): fica só a Margem alvo.
   A chave "Trava de margem" (regras.trava_margem) continua mandando: desligada, nada é retido.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v320trava)return;window.__v320trava=true;
if(typeof S==='undefined'||!S.db||typeof A!=='object')return;
var CAT='Comissão / RT', DESDE='2026-12-16';
var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
var alvo=function(){return (+T(function(){return S.db.regras.margem_alvo},30)||30)/100};
/* a venda entra na regra nova? (feita a partir de 16/12/2026 e não é histórica da planilha) */
function vendaNova(p){if(!p||(p.fin&&p.fin.historico))return false;
  var d=String(p.vendida_em||(p.fin&&(p.fin.confirmada_em||p.fin.chegou_em))||'').slice(0,10);return !!d&&d>=DESDE}
/* true = retém · false = não retém · null = não dá para medir (não mexe) */
function deveReter(p){if(!T(function(){return S.db.regras.trava_margem},false))return false;
  if(!vendaNova(p))return false;
  var mg=margemDe(p);if(mg==null)return null;
  return mg<alvo()-1e-9}
/* v321 (Bruno, 16/12: "make sure it's done to the new one — the rules are there for a reason"): a régua vale para TODAS as unidades.
   A margem é a MESMA que a tela da proposta pinta de verde/vermelho:
     · Focal (loja): Margem 1 depois do desconto ÷ venda dos produtos — a conta da v301 (V301.contaP(p).mg1);
     · TAAG, Acústica e as demais: margem depois do desconto do editor (M.resumo(p).mgAposDesc). */
function margemDe(p){
  if(p&&p.linha==='focal'){var f=T(function(){return window.V301.contaP(p).mg1},null);if(typeof f==='number'&&isFinite(f))return f}
  var R=T(function(){return M.resumo(p)},null);if(!R||typeof R.mgAposDesc!=='number'||!isFinite(R.mgAposDesc)||!(+R.tot>0))return null;
  return R.mgAposDesc}
var V=window.V320T={margemDe:margemDe,deveReter:deveReter,vendaNova:vendaNova,alvo:alvo,desde:DESDE};
function aplica(desde){var n=0;T(function(){var L=S.db.lancamentos||[];for(var i=desde;i<L.length;i++){var l=L[i];
    if(!l||l.categoria!==CAT||l.origem!=='proposta'||l.pago_em||l.v320)continue;
    var p=T(function(){return get('propostas',l.origem_id)},null);var r=deveReter(p);if(r===null)continue;
    l.retido=r;l.v320=r?'retido: margem depois do desconto abaixo de '+Math.round(alvo()*100)+'%':'régua de 30% depois do desconto';n++}});
  if(n)setTimeout(function(){T(function(){save()})},0);return n}
/* roda logo depois de cada ação que faz nascer participações — só olha os títulos criados naquela ação */
['receber','receberParcial','confirmarVenda','vendido','aditivo'].forEach(function(nome){var f=A[nome];if(typeof f!=='function'||f.__v320)return;
  A[nome]=function(){var antes=(S.db.lancamentos||[]).length;var r=f.apply(this,arguments);aplica(antes);return r};A[nome].__v320=1});
/* a mensagem ao tentar pagar um título retido diz a régua certa */
T(function(){var f=A.pagar;if(typeof f!=='function'||f.__v320)return;
  A.pagar=function(lid){var l=T(function(){return get('lancamentos',lid)},null);
    if(l&&l.categoria===CAT&&l.retido&&/^retido/.test(String(l.v320||'')))throw new RuleError('Participação retida: a margem da proposta depois do desconto ficou abaixo de '+Math.round(alvo()*100)+'% (Margem alvo da Base). Um gestor pode liberar.');
    return f.apply(this,arguments)};A.pagar.__v320=1});
})();
