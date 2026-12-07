/* =====================================================================================================
   v280 · COTAÇÕES — E-MAIL PARA RODOLFO + CATARINA (Bruno, 07/12/2026)
   Um gestor pediu: "a Catarina passa a receber as notificações de aprovações de compras do Izaque no e-mail".
   No Render (SysTaag) ela já recebia; no protótipo nenhuma cotação gerava e-mail. Agora, depois da ação dar certo
   neste computador, o servidor (/api/cotacao-email) manda um e-mail para Rodolfo + Catarina quando:
     · a cotação recebe o 1º orçamento (já dá para decidir)  · o comprador reenvia para análise
     · o aprovador aprova · reprova · pede ajuste
   O servidor confere a cotação na base compartilhada antes de enviar (não confia no navegador).
   No Modo treino (Aprender fazendo) NADA sai — treino não manda e-mail de verdade.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v280)return;window.__v280=true;
const treino=()=>{try{return !!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1'}catch(e){return false}};
const quem=()=>{try{const u=me();return (u&&(u.login||u.nome))||''}catch(e){return ''}};
function avisa(evento,id){
  if(treino()||!id)return;
  try{fetch('/api/cotacao-email',{method:'POST',keepalive:true,headers:{'content-type':'application/json'},body:JSON.stringify({evento,id:String(id),por:quem()})})
    .then(r=>r.json()).then(j=>{if(j&&j.enviado)console.log('[v280] e-mail "'+evento+'" enviado para',j.para.join(', '));else console.log('[v280] e-mail "'+evento+'" não enviado:',j&&(j.motivo||j.erro))})
    .catch(e=>console.warn('[v280] falha ao pedir o e-mail',e))}catch(e){}
}
const feito={};   /* cada ação é embrulhada UMA vez só — embrulhar de novo mandaria o e-mail em dobro */
function embrulha(nome,fn){
  if(feito[nome]||typeof A!=='object'||typeof A[nome]!=='function')return;
  const orig=A[nome];A[nome]=function(){return fn.call(this,orig,arguments)};feito[nome]=1;
}
let dentroDoAprovarOrcamento=false;
function liga(){
  if(typeof A!=='object')return false;
  /* 1º orçamento de uma cotação em análise → o aprovador já pode decidir */
  embrulha('salvarOrcamento',function(orig,args){const pd=args[0];let antes=0;try{antes=((get('pedidos',pd)||{}).orcamentos||[]).length}catch(e){}
    const r=orig.apply(A,args);if(antes===0)avisa('aguardando',pd);return r});
  embrulha('reenviarCotacao',function(orig,args){const r=orig.apply(A,args);avisa('reenviada',args[0]);return r});
  embrulha('aprovarOrcamento',function(orig,args){dentroDoAprovarOrcamento=true;let r;try{r=orig.apply(A,args)}finally{dentroDoAprovarOrcamento=false}avisa('aprovada',args[0]);return r});
  /* telas antigas aprovam direto pela cotação (sem orçamento escolhido) */
  embrulha('aprovarCotacao',function(orig,args){const r=orig.apply(A,args);if(!dentroDoAprovarOrcamento)avisa('aprovada',args[0]);return r});
  embrulha('reprovarCotacao',function(orig,args){const r=orig.apply(A,args);avisa('reprovada',args[0]);return r});
  embrulha('ajusteCotacao',function(orig,args){const r=orig.apply(A,args);avisa('ajuste',args[0]);return r});
  return Object.keys(feito).length===6;
}
/* se alguma ação ainda não existir (tela carregada depois), tenta de novo ao abrir a tela — sem nunca embrulhar duas vezes */
if(!liga()){document.addEventListener('DOMContentLoaded',liga);window.addEventListener('hashchange',liga)}
})();
