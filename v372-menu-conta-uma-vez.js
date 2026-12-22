/* v372 — O MENU CONTA UMA VEZ POR DESENHO (auditoria camada 26 · velocidade, 22/12/2026)
   Medido com o profiler do Chrome em 248 telas seguidas: 28 % de todo o tempo de desenho era counts() — os números ao lado
   dos itens do menu (CEP, Cotações, Separação, Pipeline, Gestão, Para revisão…). Cada chamada refaz a conta da base inteira
   (para cada proposta, varre todas as unidades; soma o valor de todas as vendidas; reexpande os lançamentos do Financeiro) e
   ela era chamada várias vezes no MESMO desenho: uma por item com número no menu do Financeiro (v248-fin-menu), e esse menu
   era remontado 9 vezes a cada troca de tela (3 agendamentos × 3 avisos da mesma navegação).
   Regra: nenhum número muda. Só se deixa de refazer a mesma conta dentro do mesmo desenho.
   1. counts() sem argumentos: a resposta vale até o desenho terminar (fim da tarefa síncrona) e cai em qualquer gravação
      (carimbo da v153) ou troca de base. Quem chama recebe uma cópia (as camadas escrevem nela).
   2. O índice de um instante de D.unidadesDe (unidades por proposta) está no index (__IDX), junto do D que é dono da conta.
   3. O menu do Financeiro (v248-fin-menu.js) agenda UMA remontagem por prazo (0 / 120 / 450 ms) por navegação — a última
      pedida, que é a que valia — em vez de três de cada. Corrigido no próprio arquivo. */
(function(){
'use strict';
if(window.__v372MenuContaUmaVez)return;window.__v372MenuContaUmaVez=true;
let val=null,db=null,st=null,vivo=false;
const morre=()=>{vivo=false;val=null};
function liga(){const f=window.counts;if(typeof f!=='function'||f.__v372)return;
  const w=function(){if(arguments.length||!window.__v153_stamp)return f.apply(this,arguments);
    let d=null;try{d=S.db}catch(e){}
    const c=window.__v153_stamp();
    if(vivo&&val&&d&&db===d&&st===c)return Object.assign({},val);
    const v=f.apply(this,arguments);
    if(v&&typeof v==='object'&&d){val=Object.assign({},v);db=d;st=window.__v153_stamp();if(!vivo){vivo=true;Promise.resolve().then(morre)}}
    return v};
  w.__v372=true;try{Object.keys(f).forEach(k=>{if(!(k in w))w[k]=f[k]})}catch(e){}
  try{window.counts=w}catch(e){}try{counts=w}catch(e){}}
liga();
/* uma camada que embrulhe counts depois desta continua certa (chama esta por dentro); a memória volta para fora na próxima tela */
window.addEventListener('hashchange',liga,true);
})();
