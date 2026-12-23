/* =====================================================================================================
   v341 · NOMES DAS LINHAS DE VENDA (Bruno, 21/12/2026): "everywhere that says Taag São Paulo it should say Taag Brasil,
   and everywhere the way it is sold says Pós-venda it should say Taag Care".
   Os rótulos das linhas foram trocados na fonte (Gestão, Início, Visão executiva, Base › Metas, Pipeline, Exportar,
   Financeiro, guia). As CHAVES gravadas na base não mudam (linha 'posvenda', unidade 'Pós-venda', meta taag_sp) —
   só o que a pessoa lê. Esta camada pega o que sobrou: telas que usam a mesma palavra como valor e como rótulo
   (listas de unidade de negócio do Financeiro, tile de rentabilidade). (21/12, mais tarde: a v344 troca TAMBÉM o departamento — menu, telas, guia — para TAAG Care.)
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v341nomesLinha)return;window.__v341nomesLinha=true;
const DEPTO=/^#\/(pos|at|os|chamado|fechos|posvisao|posfield|posclientes)/i;
const TAGS={OPTION:1,TH:1,TD:1,BUTTON:1,B:1,SPAN:1,LABEL:1,A:1,STRONG:1,SMALL:1,DIV:1};
const FORA='nav,#sidebar,.sn,.sidebar,.side,.menu,[data-menu],header,.topbar,h1,h2,h3,h4,h5,h6';
function troca(root){try{
  if(DEPTO.test(location.hash||''))return;
  const w=document.createTreeWalker(root||document.body,NodeFilter.SHOW_TEXT);let n;const mud=[];
  while((n=w.nextNode())){const t=n.nodeValue;if(!t||t.length>300)continue;
    if(/TAAG · São Paulo|Pós-venda \(AT\)|Propostas do Pós-venda|Pipeline Pós-venda|Pipeline · Pós-venda|o que o Pós-venda vendeu|Pós-venda R\$|R\$ [\d.,]+ Pós-venda|linha AT\b/.test(t)){
      mud.push([n,t.replace(/TAAG · São Paulo/g,'TAAG Brasil').replace(/Pós-venda \(AT\)/g,'TAAG Care').replace(/Propostas do Pós-venda/g,'Propostas da TAAG Care').replace(/Pipeline Pós-venda/g,'Pipeline TAAG Care').replace(/Pipeline · Pós-venda/g,'Pipeline · TAAG Care').replace(/o que o Pós-venda vendeu/g,'o que a TAAG Care vendeu').replace(/Pós-venda R\$/g,'TAAG Care R$').replace(/(R\$ [\d.,]+) Pós-venda/g,'$1 TAAG Care').replace(/linha AT\b/g,'linha TAAG Care')]);continue}
    if(t.length>40)continue;
    const tr=t.trim();if(tr!=='Pós-venda'&&tr!=='Pós-vendas')continue;
    const el=n.parentElement;if(!el||!TAGS[el.tagName])continue;if(el.closest(FORA))continue;
    if(el.tagName==='DIV'&&el.children.length)continue;
    mud.push([n,t.replace(tr,'TAAG Care')])}
  mud.forEach(([x,v])=>{/* v368: a opção sem value guarda a chave antes de o texto mudar */try{const o=x.parentElement;if(o&&o.tagName==='OPTION'&&!o.hasAttribute('value'))o.setAttribute('value',o.value)}catch(e){}x.nodeValue=v})}catch(e){}}
let pend=false;const agenda=()=>{if(pend)return;pend=true;requestAnimationFrame(()=>{pend=false;troca(document.getElementById('main')||document.body)})};
const liga=()=>{const m=document.getElementById('main')||document.body;try{new MutationObserver(agenda).observe(m,{childList:true,subtree:true})}catch(e){}agenda()};
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',liga);else liga();
window.addEventListener('hashchange',()=>setTimeout(agenda,50));
window.V341={troca};
})();
