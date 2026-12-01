/* v267 · gravar um campo não congela mais a tela (01/12/2026)
   Cada camada do sistema embrulha o save() com uma sincronização sobre a base INTEIRA (espelho de etapas, vínculos, parceiros,
   pontuação de cadastro, CRM, cliente, equipamento real…). Cada campo gravado rodava tudo: 1,4–1,6 s de tela parada.
   Agora o save() de uma ação grava só o que mudou — o núcleo marca “mudou” e grava meio segundo depois (base local e fila da
   nuvem, que compara registro a registro) — e a sincronização inteira roda UMA vez:
     · quando a pessoa para (2 s sem gravar, no ocioso do navegador);
     · antes de trocar de tela (troca de endereço);
     · antes de a página fechar/esconder, e em save.agora() (quem pede gravação imediata).
   Nada da sincronização mudou: é a mesma corrente de camadas, só que fora do clique. */
(function(){
'use strict';
if(window.__v267)return;window.__v267=true;
const nucleo=window.__saveNucleo;
if(typeof nucleo!=='function'||typeof window.save!=='function')return;
let cheia=null;              /* a corrente inteira (todas as camadas) — fixada no fim da abertura */
let pendente=false,timer=null,rodando=false,desde=0;
const adiadas=new Map();   /* varreduras que as camadas faziam a cada desenho de tela (v123 fluxo, v123 parceiros) */
const ESPERA=2000,MAX=30000;  /* 2 s sem gravar; no máximo 30 s de atraso para quem grava sem parar */
const invalida=()=>{try{window.__v153_invalida&&window.__v153_invalida()}catch(e){}try{window.DIR_PESSOAS&&DIR_PESSOAS.invalidar&&DIR_PESSOAS.invalidar()}catch(e){}};
function sincroniza(){
  if(timer){clearTimeout(timer);timer=null}
  if(!pendente||rodando||!cheia)return false;
  pendente=false;rodando=true;const t0=performance.now();
  const fs=[...adiadas.values()];adiadas.clear();
  try{fs.forEach(f=>{try{f()}catch(e){console.error('v267 varredura',e)}});cheia()}catch(e){console.error('v267 sincronização',e)}finally{rodando=false}
  V267.ultima={ms:Math.round(performance.now()-t0),em:new Date().toISOString()};V267.n++;
  return true}
function agenda(){
  if(timer)clearTimeout(timer);
  const atraso=Math.max(0,Math.min(ESPERA,MAX-(Date.now()-desde)));
  timer=setTimeout(()=>{timer=null;const vai=()=>sincroniza();if(window.requestIdleCallback)requestIdleCallback(vai,{timeout:1500});else vai()},atraso)}
function leve(){
  if(!cheia||rodando||window.__gravarJa)return (cheia||nucleo).apply(this,arguments);
  invalida();
  const r=nucleo.apply(this,arguments);
  if(!pendente){pendente=true;desde=Date.now()}
  agenda();
  return r}
/* uma camada pergunta antes de varrer a base no desenho da tela: true = fica para o ocioso (ela não varre agora) */
function adia(nome,f){if(!cheia||rodando||typeof f!=='function')return false;adiadas.set(nome,f);if(!pendente){pendente=true;desde=Date.now()}agenda();return true}
const V267=window.V267={sincroniza,adia,n:0,ultima:null,pendente:()=>pendente};
function arma(){
  if(cheia)return;const s0=window.save;if(typeof s0!=='function')return;
  cheia=s0;
  leve.agora=function(){sincroniza();const a=cheia&&cheia.agora;if(typeof a==='function')return a.apply(this,arguments);try{nucleo.agora&&nucleo.agora()}catch(e){}};
  leve.__v267=true;
  Object.keys(s0).forEach(k=>{if(k!=='agora'&&!(k in leve))try{leve[k]=s0[k]}catch(e){}});
  window.save=leve}
/* troca de tela: a sincronização roda ANTES de a tela nova se desenhar (ouvinte de captura dispara primeiro) */
window.addEventListener('hashchange',()=>{sincroniza()},true);
window.addEventListener('pagehide',()=>{if(sincroniza())try{nucleo.agora&&nucleo.agora()}catch(e){}},true);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden'&&sincroniza())try{nucleo.agora&&nucleo.agora()}catch(e){}},true);
window.addEventListener('beforeunload',()=>{if(sincroniza())try{nucleo.agora&&nucleo.agora()}catch(e){}},true);
/* a abertura continua como era (cada camada grava ao montar): a gravação leve só entra depois que o sistema terminou de abrir */
const tenta=()=>{if(document.readyState==='complete')setTimeout(arma,0);else window.addEventListener('load',()=>setTimeout(arma,0))};
tenta();
})();
