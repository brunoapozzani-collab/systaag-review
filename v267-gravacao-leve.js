/* =====================================================================================================
   v267 · GRAVAR UM CAMPO SEM CONGELAR A TELA (Bruno, 01/12/2026 — “salvar um campo trava a tela 3–4 s”)
   Medido na build de produção (proposta TESTE, 1.593 propostas na Base): cada campo gravado segurava a tela ≈2,0 s —
   1,2 s na hora (save + redesenho) e mais ≈0,8 s meio segundo depois (base inteira comprimida + comparada para a nuvem).
   Quase tudo eram sincronizações sobre a BASE INTEIRA que rodavam a cada campo, embrulhadas no save() e no render():
     · v123-partners  varredura de parceiros/duplicados (sweepAll → autoMerge → scoreRec/dbJson)   ~0,4–0,7 s
     · v123-flow      syncTudo (mirror/vinculos de TODAS as obras e propostas)                    ~0,3–0,4 s
     · index          uma-obra (números/cliente de todas as obras), parceiros-do-negócio
                      (syncTodos/syncCliente), regra da árvore (repair + foto)                     ~0,3 s
     · gravação local da base inteira (systaag_erp1z) + comparação para a fila da nuvem            ~0,7 s
   Agora:
     · o campo grava só o registro que mudou: put() já sincroniza o próprio registro (v123-flow: a obra e a proposta dele) e o
       desenho da tela é o mesmo de antes;
     · as sincronizações sobre a base inteira e a gravação local ficam PENDENTES e rodam uma vez só quando a pessoa para
       (3 s sem tecla, clique ou rolagem; no máximo a cada 60 s se ela não parar), ao trocar de tela (endereço) e ao sair da aba
       (pagehide / aba oculta — a gravação é síncrona nessa hora, como sempre foi);
     · trocar de tela continua rodando tudo antes de desenhar (a tela nova abre com a base sincronizada);
     · antes de aplicar mudanças que chegam da nuvem, o que mudou aqui e ainda não foi comparado entra na fila (v172), para nada
       se perder entre uma gravação adiada e a chegada de dados de outro computador.
   Cada rotina pesada pergunta a __SINC.adia(nome[, fn, 'tela']) se pode ficar para depois; sem esta camada (ou durante a
   abertura) tudo roda como antes.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__SINC)return;
const P=new Map();            /* pendentes: nome → função (rotina do desenho) ou null (rotina do save: roda no save() completo) */
const ROTA={};                /* por rotina do desenho: o endereço em que ela rodou inteira pela última vez */
let ativo=false,cheio=false,timer=null,desde=0,ultimaAtividade=0,ultimoPedido=0,salvouCheio=false,rodando=false;
const QUIETO=3000,MAX=60000;
const log=[];const anota=(o)=>{log.push(Object.assign({t:Date.now()},o));if(log.length>50)log.shift()};
function agenda(){if(!desde)desde=Date.now();ultimoPedido=Date.now();if(!timer&&!rodando)timer=setTimeout(tenta,QUIETO)}
function tenta(){timer=null;if(!pendente())return;const ag=Date.now();const quieto=ag-Math.max(ultimaAtividade,ultimoPedido);
  if(quieto<QUIETO&&ag-desde<MAX){timer=setTimeout(tenta,QUIETO-quieto+50);return}
  descarrega('ocioso',true)}
function pendente(){return P.size>0||!!(window.__gravacao&&__gravacao.pendente())}
/* os passos de uma sincronização completa: cada rotina do desenho, o save() inteiro (se alguma rotina do save ficou
   pendente e nenhuma rotina do desenho já o chamou) e a gravação local */
function passos(){const fs=[...P.entries()];P.clear();salvouCheio=false;const temSave=fs.some(([,f])=>!f);
  const L=fs.filter(([,f])=>typeof f==='function').map(([n,f])=>[n,()=>{try{f()}catch(e){console.error('v267 sincronização '+n,e)}}]);
  L.push(['save',()=>{if(temSave&&!salvouCheio){try{window.save()}catch(e){console.error('v267 save completo',e)}}}]);
  L.push(['gravação',()=>{try{if(window.__gravacao)__gravacao.flush()}catch(e){console.error('v267 gravação',e)}}]);
  return L}
function roda(fn){const c0=cheio;cheio=true;try{fn()}finally{cheio=c0}}
/* emPartes=true (pessoa parada): um passo por tarefa do navegador, para a tela nunca ficar presa num bloco só */
let FILA=[];                  /* passos de uma sincronização em partes ainda por rodar */
function descarrega(motivo,emPartes){
  clearTimeout(timer);timer=null;
  if(cheio)return false;
  if(!emPartes){/* agora, tudo: o que ficou de uma rodada em partes e o que está pendente */
    if(!FILA.length&&!pendente()){desde=0;return false}
    const t0=performance.now();const nomes=[...P.keys()];const L=FILA.splice(0).concat(pendente()?passos():[]);rodando=false;desde=0;
    L.forEach(([,f])=>roda(f));anota({motivo,nomes,ms:Math.round(performance.now()-t0)});return true}
  if(rodando||!pendente()){desde=0;return false}
  const nomes=[...P.keys()];FILA=passos();desde=0;rodando=true;const ms=[];
  const proximo=()=>{if(!rodando)return;const x=FILA.shift();if(!x){rodando=false;anota({motivo,nomes,ms:Math.round(ms.reduce((a,b)=>a+b,0)),partes:ms.map(Math.round)});if(pendente())agenda();return}
    const a=performance.now();try{roda(x[1])}finally{ms.push(performance.now()-a)}setTimeout(proximo,0)};
  if(typeof requestIdleCallback==='function')requestIdleCallback(proximo,{timeout:1500});else setTimeout(proximo,0);
  return true}
function adia(nome,fn,tipo){
  if(!ativo||cheio)return false;
  if(tipo==='tela'){const h=location.hash;if(h!==ROTA[nome]){ROTA[nome]=h;P.delete(nome);return false}}
  P.set(nome,fn||null);agenda();return true}
window.__SINC={
  adia,descarrega,pendente,agenda,
  /* a gravação local da base inteira também espera a pessoa parar */
  adiaGravacao(){if(cheio){salvouCheio=true;return false}if(!ativo)return false;agenda();return true},
  ativo:()=>ativo,
  /* ms desde a última tecla/clique/rolagem da pessoa (v268: a nuvem não redesenha a tela no meio da digitação) */
  quietoHa:()=>Date.now()-ultimaAtividade,
  /* roda fn com tudo na hora (dados que chegam da nuvem: as sincronizações entram na foto, como antes) */
  semAdiar(fn){const c0=cheio;cheio=true;try{return fn()}finally{cheio=c0}},
  /* houve gravação pedida há pouco (ainda pode não ter sido comparada para a nuvem) */
  recente:()=>pendente()||Date.now()-ultimoPedido<15000,
  estado:()=>({ativo,pendentes:[...P.keys()],gravacaoPendente:!!(window.__gravacao&&__gravacao.pendente()),log:log.slice(-10)})
};
const mexeu=()=>{ultimaAtividade=Date.now()};
['keydown','pointerdown','input','wheel','touchstart'].forEach(ev=>window.addEventListener(ev,mexeu,{capture:true,passive:true}));
/* trocar de tela: o desenho da tela nova já roda tudo (rota mudou); o que sobrou do save() roda junto */
window.addEventListener('hashchange',()=>setTimeout(()=>descarrega('troca de tela'),0));
/* sair da aba: tudo agora, antes da gravação síncrona de saída */
const sai=()=>{try{descarrega('saída')}catch(e){}};
window.addEventListener('pagehide',sai,{capture:true});window.addEventListener('beforeunload',sai,{capture:true});
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='hidden')sai()},{capture:true});
/* liga depois da abertura (a abertura grava e sincroniza como sempre) */
function liga(){if(ativo)return;ativo=true}
if(document.readyState==='complete')setTimeout(liga,2000);else window.addEventListener('load',()=>setTimeout(liga,2000));
})();
