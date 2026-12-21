/* v345f — VELOCIDADE DAS TELAS (auditoria camada 26, 21/12/2026)
   A auditoria de velocidade (perfaudit, desktop) mediu 38 telas acima do limite de 500 ms para desenhar (bom ≤ 200 ms):
   #/home 5022 ms · #/clientes 3431 · #/dbclientes 3296 (+3,7 s de tela travada) · #/estoque 1932 · #/epainel 1705 ·
   #/dbparceiros 1284 · #/obrasboard 1233 · #/gestao 1180 · #/cep 1125 · #/fobras 1082 … e #/dbcrm "travou > 35 s".
   Regra: só deixar o desenho mais rápido — nenhum número muda de significado e nenhuma tela mostra registros diferentes.
   Cada lista longa continua com a sua busca/filtro e a contagem.

   1. #/dbcrm não travava: a página ficou parada (53 ms de trabalho em 30 s). O que acontecia: a tela antiga
      CRM › Configurações (#/crmconfig, aposentada em 01/11 — mora em Base › Relacionamento) redirecionava com
      location.hash='#/dbcrm' DE DENTRO do próprio desenho (uma segunda navegação, que chega fora de ordem); e o aviso do
      iframe do CRM (crmFrameRendered, v124/v161) ainda reescrevia o endereço, sem desenhar, para '#/crmconfig' quando o
      iframe continuava na vista "config". O próximo desenho qualquer (ex.: depois de uma gravação) caía no redirecionamento
      e a tela pulava sozinha para Base › Relacionamento — quem estava em #/crmparceiro via outra página, e um clique em
      #/dbcrm não fazia nada (o endereço já era esse). Agora: (a) #/crmconfig desenha a Base › Relacionamento direto e só
      troca o endereço (replaceState, sem segunda navegação); (b) o endereço nunca é reescrito para a tela aposentada.
   2. #/clientes e #/dbclientes (a árvore Cliente → Obra → Proposta, arvoreHtml no index): para CADA proposta, o seletor
      "mover para outra obra" procurava o cliente da proposta de novo para CADA obra da empresa (propostas × obras × clientes,
      ~90 % do tempo da tela no profiler). A busca do cliente saiu de dentro do laço — corrigido no próprio index (linha
      do propRow de arvoreHtml), porque a função é interna e uma camada não a alcança; o resultado é idêntico.
      (A árvore já é paginada pela v283 — "Mostrando 100 de N" — não foi criada uma segunda paginação.)
   4. #/dbparceiros: o link "relacionamento ↗" de cada parceiro era encaixado procurando e recortando o HTML INTEIRO da
      página uma vez por parceiro (≈1.500 parceiros × ~1 MB de HTML — 11 s no profiler sob carga). Agora é uma passada só
      pelo HTML, com o mesmo resultado — corrigido no próprio v123-partners.js (função interna do wrapDbparceiros).
   5. TODAS as telas: antes de cada desenho, a sincronização das obras (v123-flow syncTudo → mirror) procurava, para cada etapa
      de cada obra, a atividade espelho varrendo todas as atividades (e mais uma varredura por obra). Agora um índice por
      obra / obra+etapa, válido por um instante e conferido a cada achado — mesmo resultado, corrigido no v123-flow.js
      (mirror é interna ao arquivo).
   6. TODAS as telas: depois de cada desenho, __noBreakCodes (index) pedia o estilo calculado (getComputedStyle) de CADA
      elemento da tela para achar textos cortados com "…" (até 9.000 elementos em #/finplano). Agora mede primeiro se o
      elemento transborda (leitura barata depois do layout) e só então pergunta o estilo — mesmas duas condições, mesma
      ordem de efeito (title com o texto inteiro; códigos sem quebra de linha).
*/
(function(){
'use strict';
if(window.__v345fVelocidade)return;window.__v345fVelocidade=true;

/* ---------- 1a. #/crmconfig (aposentada) → Base › Relacionamento sem segunda navegação ---------- */
try{
  if(typeof SCREENS==='object'&&typeof SCREENS.dbcrm==='function'){
    SCREENS.crmconfig=function(){
      try{if(/^#\/crmconfig(\/|$)/.test(location.hash||''))history.replaceState(history.state,'','#/dbcrm')}catch(e){}
      setTimeout(()=>{try{if(typeof renderNav==='function')renderNav()}catch(e){}},0);
      return SCREENS.dbcrm()};
  }
}catch(e){console.warn('v345f crmconfig',e)}

/* ---------- 1b. o aviso do iframe do CRM nunca põe no endereço a tela aposentada ---------- */
function ligaAviso(){const R=window.crmFrameRendered;if(typeof R!=='function')return false;if(R.__v345f)return true;
  const W=function(){const antes=location.hash;const r=R.apply(this,arguments);
    try{if(antes!==location.hash&&/^#\/crmconfig(\/|$)/.test(location.hash||''))history.replaceState(history.state,'',antes||'#/crmhome')}catch(e){}
    return r};
  W.__v345f=true;try{Object.keys(R).forEach(k=>{if(!(k in W))W[k]=R[k]})}catch(e){}
  window.crmFrameRendered=W;return true}
/* camadas antigas reembrulham o aviso quando o iframe nasce: fica sempre por fora */
ligaAviso();let n=0;const iv=setInterval(()=>{ligaAviso();if(++n>60)clearInterval(iv)},1000);
window.addEventListener('hashchange',()=>setTimeout(ligaAviso,0));

/* ---------- 3. memória de um instante para o motor do estoque ---------- */
let tick=0,armado=false;const arma=()=>{if(armado)return;armado=true;setTimeout(()=>{armado=false;tick++},0)};
const DB=()=>{try{return S.db||null}catch(e){return null}};
const carimbo=()=>{let g='';try{g=window.__v153_stamp?window.__v153_stamp():''}catch(e){}return g+'|'+tick};
const copia=v=>Array.isArray(v)?v.slice():(v&&typeof v==='object')?Object.assign({},v):v;
const simples=x=>x==null||typeof x==='string'||typeof x==='number'||typeof x==='boolean';
/* chave: só chamadas com argumentos simples (texto/número); qualquer outra vai direto à função original */
const chave=(max)=>function(){if(arguments.length>max)return undefined;const a=[];for(let i=0;i<arguments.length;i++){if(!simples(arguments[i]))return undefined;a.push(arguments[i]===undefined?'\u0000u':String(arguments[i]))}while(a.length&&a[a.length-1]==='\u0000u')a.pop();return a.join('\u0001')};
function memo(name,max){const f=window[name];if(typeof f!=='function'||f.__v345f)return false;
  const keyOf=chave(max);let m=new Map(),st=null,db=null;
  const w=function(){const k=keyOf.apply(null,arguments);if(k===undefined)return f.apply(this,arguments);
    const c=carimbo(),d=DB();if(c!==st||d!==db){m=new Map();st=c;db=d}
    if(m.has(k))return copia(m.get(k));const v=f.apply(this,arguments);m.set(k,v);arma();return copia(v)};
  try{Object.keys(f).forEach(k=>{if(!(k in w))w[k]=f[k]})}catch(e){}
  w.__v345f=true;w.__v345fOrig=f;window[name]=w;return true}
try{memo('prodInv',2);memo('invDemand',1);memo('nodeStats',1);memo('T8',0);memo('auditReal',0)}catch(e){console.warn('v345f memo',e)}

/* ---------- 6. __noBreakCodes: estilo calculado só de quem transborda ---------- */
try{if(typeof window.__noBreakCodes==='function'&&!window.__noBreakCodes.__v345f){
  const nb=function(){document.querySelectorAll('#main *').forEach(e=>{if(e.children.length>2||e.title)return;
      if(e.scrollWidth>e.clientWidth+1&&getComputedStyle(e).textOverflow==='ellipsis')e.title=(e.innerText||'').trim()});
    document.querySelectorAll('#main td,#main span,#main b,#main div').forEach(e=>{if(e.children.length)return;const t=(e.textContent||'').trim();if(t.length>=4&&t.length<=14&&/^[#A-Z]{0,4}[-‑]?\d[\d.\-]*$/.test(t))e.style.whiteSpace='nowrap'})};
  nb.__v345f=true;window.__noBreakCodes=nb}}catch(e){console.warn('v345f noBreak',e)}
})();
