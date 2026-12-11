/* =====================================================================================================
   v300 · AUDITORIA COMPLETA 10/12/2026 (27 camadas, 265 telas) — correções que valem para o sistema inteiro
   1 · PESSOAS — UM NÚMERO SÓ (Base › Pessoas)
       O menu da Base mostrava ao lado de "Pessoas" quantas pessoas aparecem em 2+ tabelas (40 no ar), sem dizer isso,
       e a tela dizia "70 pessoas" contando também o ARQUIVO de mesclas (pessoas_mescladas: registros que já foram
       unidos a outro — cada um aponta merged_into). Agora:
       · o arquivo de mesclas não é mais contado como gente (uma pessoa = um registro);
       · o número do menu = pessoas ATIVAS na Base (a mesma conta da tela), com a dica "N ativas · M desligadas";
       · a tela abre com a ponte: total = ativas + desligadas + nomes que só existem fora da Base (cada termo clicável).
   2 · ACESSIBILIDADE (camada 27) — uma regra para todas as telas, aplicada a cada desenho:
       · campo/seleção sem nome → recebe o nome do rótulo ao lado, do placeholder, do título da coluna ou da 1ª opção;
       · botão só com ícone → recebe o nome do ícone (Editar, Excluir, Fechar…) ou do title;
       · "porta só de mouse" (algo clicável que não é botão/link) → vira botão para o teclado: role, tabindex=0,
         Enter/Espaço clicam.
   Nada muda nos dados nem no que as telas calculam.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v300)return;window.__v300=true;
if(typeof S==='undefined'||!S.db)return;
var H=window.__H||function(v){return String(v==null?'':v).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};

/* ---------- 1 · Pessoas ---------- */
var ehArquivoDeMesclas=function(t){var v=S.db[t];return t==='pessoas_mescladas'||(Array.isArray(v)&&v.length&&v.every(function(r){return r&&r.merged_into}))};
try{if(window.ASM&&typeof ASM.peopleTables==='function'&&!ASM.peopleTables.__v300){
  var _pt=ASM.peopleTables;ASM.peopleTables=function(){return (_pt.apply(this,arguments)||[]).filter(function(t){return !ehArquivoDeMesclas(t)})};ASM.peopleTables.__v300=1}}catch(e){}
function contaPessoas(){
  /* conta a MESMA lista que a tabela da tela mostra (pessoas distintas), para os números baterem na tela */
  var P=S.db.pessoas||[];var L=[];try{L=ASM.pessoas().lista}catch(e){}
  var inBase=L.filter(function(p){return p.em&&p.em.pessoas});
  var at=inBase.filter(function(p){return p.em.pessoas.some(function(x){return !x.desligado&&x.ativo!==false})}).length;
  return {total:L.length,ativas:at,desl:inBase.length-at,fora:L.length-inBase.length,base:P.length,repetidos:Math.max(0,P.length-inBase.length)}}
window.V300={contaPessoas:contaPessoas};
function badge(){try{var a=document.querySelector('#subnav a[href="#/dbpessoas"]');if(!a)return;var c=contaPessoas();
  var sp=a.querySelector('.cnt');if(!sp){sp=document.createElement('span');sp.className='cnt';a.appendChild(sp)}
  if(sp.textContent!==String(c.ativas))sp.textContent=String(c.ativas);
  a.title=c.ativas+' ativas · '+c.desl+' desligadas'+(c.fora?' · '+c.fora+' só fora da Base':'')}catch(e){}}
try{var _rn=typeof renderNav==='function'?renderNav:window.renderNav;if(typeof _rn==='function'&&!_rn.__v300){
  var g=function(){var r=_rn.apply(this,arguments);badge();return r};g.__v300=1;window.renderNav=g;try{renderNav=g}catch(e){}}}catch(e){}
if(typeof SCREENS==='object'&&typeof SCREENS.dbpessoas==='function'&&!SCREENS.dbpessoas.__v300){
  var _dp=SCREENS.dbpessoas;SCREENS.dbpessoas=function(arg){var h=_dp.apply(this,arguments);
    try{var c=contaPessoas();
      var ponte='<div class="card p-2 mb-3" id="v300_ponte" style="display:block;font-size:13px"><b>'+c.total+' pessoas no sistema</b> = '+
        '<a href="#/dbpessoas/ficha"><b>'+c.ativas+'</b> ativas</a> + <a href="#/dbpessoas/ficha"><b>'+c.desl+'</b> desligadas</a>'+
        (c.fora?' + <a href="#/dbpessoas/papeis"><b>'+c.fora+'</b> só em outra tabela (sem cadastro na Base)</a>':'')+
        ' <span class="sub">('+c.ativas+' + '+c.desl+(c.fora?' + '+c.fora:'')+' = '+c.total+') · o número ao lado de "Pessoas" no menu é o das ativas'+
        (c.repetidos?' · a Base tem '+c.base+' registros: '+c.repetidos+' com nome repetido de outra pessoa (veja Possíveis duplicados)':'')+'</span></div>';
      var i=h.indexOf('</h1>');if(i>=0){var j=h.indexOf('</div>',i);if(j>=0)return h.slice(0,j+6)+ponte+h.slice(j+6)}
      return ponte+h}catch(e){return h}};
  SCREENS.dbpessoas.__v300=1}

/* ---------- 2 · Acessibilidade ---------- */
var ICON={'plus-lg':'Adicionar','plus':'Adicionar','pencil':'Editar','pencil-square':'Editar','trash':'Excluir','trash3':'Excluir','x-lg':'Fechar','x':'Fechar','x-circle':'Fechar',
 'eye':'Ver','arrow-left':'Voltar','upload':'Enviar arquivo','download':'Baixar','printer':'Imprimir','search':'Buscar','chevron-right':'Abrir','chevron-down':'Expandir','chevron-up':'Recolher',
 'arrow-counterclockwise':'Desfazer','arrow-repeat':'Atualizar','send':'Enviar','paperclip':'Anexar','check2':'Confirmar','check2-circle':'Confirmar','info-circle':'Informações',
 'box-arrow-up-right':'Abrir em nova aba','arrows-move':'Mover','scissors':'Separar','calendar3':'Calendário','clock-history':'Histórico','geo-alt':'Local','lock':'Travar','three-dots':'Mais ações','three-dots-vertical':'Mais ações','gear':'Configurar','funnel':'Filtrar','copy':'Copiar','clipboard':'Copiar','star':'Favorito','list':'Menu'};
var txt=function(e){return (e&&(e.innerText||e.textContent)||'').replace(/\s+/g,' ').trim()};
function nomeDoIcone(el){var i=el.querySelector('i[class*="bi-"],svg');if(!i)return '';var m=(i.getAttribute('class')||'').match(/bi-([a-z0-9-]+)/);return m?(ICON[m[1]]||m[1].replace(/-/g,' ')):''}
function nomeDoCampo(el){
  if(el.placeholder)return el.placeholder;
  var lb=el.closest('label');if(lb&&txt(lb))return txt(lb).slice(0,80);
  var p=el.previousElementSibling;for(var k=0;k<2&&p;k++,p=p.previousElementSibling){if(/^(LABEL|SPAN|B|SMALL|DIV)$/.test(p.tagName)&&txt(p)&&txt(p).length<60&&!p.querySelector('input,select,textarea'))return txt(p)}
  var par=el.parentElement;if(par&&par.children.length<=3){var l=par.querySelector('label,.sub,small,b');if(l&&l!==el&&txt(l)&&txt(l).length<60)return txt(l)}
  var td=el.closest('td');if(td){var tr=td.parentElement,tb=td.closest('table');if(tb&&tr){var idx=[].indexOf.call(tr.children,td);var th=tb.querySelector('thead tr');if(th&&th.children[idx]&&txt(th.children[idx]))return txt(th.children[idx])}}
  if(el.tagName==='SELECT'&&el.options&&el.options[0]&&txt(el.options[0]))return txt(el.options[0]).replace(/[…:]+$/,'');
  if(el.title)return el.title;
  if(el.type==='checkbox'){var row=el.closest('tr,label,.card');if(row&&txt(row))return 'Selecionar '+txt(row).slice(0,50)}
  return el.name||el.id||(el.type==='search'?'Buscar':'Campo')}
var ROLEOK=/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL|OPTION|DETAILS|IFRAME|VIDEO|AUDIO|FORM|BODY|HTML)$/;
function arruma(root){
  root=root||document;
  try{root.querySelectorAll('input:not([type=hidden]):not([aria-label]):not([aria-labelledby]),select:not([aria-label]):not([aria-labelledby]),textarea:not([aria-label]):not([aria-labelledby])').forEach(function(el){
    if(el.id&&document.querySelector('label[for="'+(window.CSS&&CSS.escape?CSS.escape(el.id):el.id)+'"]'))return;if(el.closest('label')&&txt(el.closest('label')))return;
    el.setAttribute('aria-label',nomeDoCampo(el))})}catch(e){}
  try{root.querySelectorAll('button:not([aria-label]),a[href]:not([aria-label]),[role=button]:not([aria-label])').forEach(function(el){
    if(txt(el))return;var n=el.title||nomeDoIcone(el);if(n)el.setAttribute('aria-label',n)})}catch(e){}
  try{root.querySelectorAll('[onclick]:not([tabindex])').forEach(function(el){
    if(ROLEOK.test(el.tagName))return;
    var oc=el.getAttribute('onclick')||'';if(/^\s*event\.stopPropagation\(\)\s*;?\s*$/.test(oc))return;
    if(!el.getAttribute('role'))el.setAttribute('role',/location\.hash\s*=/.test(oc)?'link':'button');el.setAttribute('tabindex','0')})}catch(e){}
  /* todo controle (botão/link de verdade ou de papel) sem texto recebe um nome: title, ícone, ou o nome de quem o contém */
  try{root.querySelectorAll('[role=button]:not([aria-label]),[role=link]:not([aria-label])').forEach(function(el){
    if(txt(el))return;var c=el.closest('[title],[aria-label]');var n=el.title||nomeDoIcone(el)||(c&&c!==el?(c.getAttribute('aria-label')||c.title):'');
    el.setAttribute('aria-label',n||'Abrir')})}catch(e){}}
/* 15 · número nunca quebra no meio (Início no telefone: "R$ 36.020.000" partido em duas linhas). Causa: overflow-wrap:anywhere
   nos blocos de número do Início, em caixas de 88 px. Os números desses blocos não quebram por dentro, e no telefone a letra
   diminui um pouco para caber. */
try{var st2=document.createElement('style');st2.textContent='.vx-tile b,.vx-tile u,.vx-ponte u,.vx149-bar b{overflow-wrap:normal;word-break:normal}@media (max-width:700px){.vx-tile b{font-size:clamp(11px,3.4vw,17px)!important;letter-spacing:-.01em}.vx-ponte u,.vx149-bar b{font-size:clamp(10.5px,3.1vw,13.5px)}}';document.head.appendChild(st2)}catch(e){}
try{var st=document.createElement('style');st.textContent='.opt[aria-current]{cursor:default}';document.head.appendChild(st)}catch(e){}
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Enter'&&ev.key!==' ')return;var el=ev.target;if(!el||!el.getAttribute)return;
  var r=el.getAttribute('role');if((r==='button'||r==='link')&&el.hasAttribute('onclick')&&!ROLEOK.test(el.tagName)){ev.preventDefault();el.click()}},true);
var fila=[],pend=false;
var mo=new MutationObserver(function(muts){for(var i=0;i<muts.length;i++){var a=muts[i].addedNodes;for(var j=0;j<a.length;j++)if(a[j].nodeType===1)fila.push(a[j])}
  if(pend||!fila.length)return;pend=true;Promise.resolve().then(function(){pend=false;var q=fila;fila=[];
    for(var k=0;k<q.length;k++){var n=q[k];if(!n.isConnected)continue;arruma(n);if(n.matches&&n.matches('[onclick],input,select,textarea,button,a'))arruma(n.parentElement||n)}badge()})});
try{mo.observe(document.documentElement,{childList:true,subtree:true})}catch(e){}
try{arruma(document);badge()}catch(e){}
})();
