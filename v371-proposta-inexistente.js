/* v371 · ação numa proposta que não existe recusa com uma frase, em vez de quebrar.
   22/12/2026 — auditoria (camada 8, laços): A.validar('pr4') numa base onde a pr4 não existe respondia
   "Cannot read properties of undefined (reading 'versoes')" — um erro de programa em inglês no aviso da tela.
   As ações do fluxo da proposta partem todas de get('propostas',id); se a proposta não está na Base
   (foi apagada na Base, é de outra base, o link é antigo), a ação agora RECUSA com uma frase clara e não muda nada.
   Nada muda para uma proposta que existe. */
(function(){'use strict';
if(window.__v371propostaInexistente)return;window.__v371propostaInexistente=true;
var ACOES=['enviarPrevendas','validar','novaVersao','clienteAprovou','pedirAjuste','enviarAprovacao','aprovarInterno','reprovar','assinar','vendido','confirmarVenda','cancelarProp','duplicar'];
function recusa(id){var E=(typeof RuleError==='function')?RuleError:Error;
  return new E('Esta proposta não existe mais na Base'+(id!=null&&id!==''?' (código '+String(id).slice(0,40)+')':'')+'. Atualize a tela e abra a proposta pela lista de Propostas.')}
function existe(id){try{return !!(S&&S.db&&Array.isArray(S.db.propostas)&&S.db.propostas.some(function(p){return p.id===id}))}catch(e){return true}}
function liga(){if(typeof A!=='object'||!A)return false;
  ACOES.forEach(function(k){var f=A[k];if(typeof f!=='function'||f.__v371pi)return;
    var g=function(pr){if(!existe(pr))throw recusa(pr);return f.apply(this,arguments)};
    try{Object.keys(f).forEach(function(x){g[x]=f[x]})}catch(e){}
    g.__v371pi=true;A[k]=g});
  return true}
window.V371_PI={acoes:ACOES,liga:liga};
/* outras camadas embrulham estas ações mais tarde (depois da base da nuvem, por temporizador): a recusa tem de ficar por fora */
liga();var n=0,iv=setInterval(function(){liga();if(++n>40)clearInterval(iv)},500);
window.addEventListener('v172-pronta',function(){setTimeout(liga,2000);setTimeout(liga,6000)});
})();
