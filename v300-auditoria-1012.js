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
  /* registros da Base (a mesma conta de Usuários e permissões: ativas + desligadas) e a ponte até as linhas da tabela (nomes distintos) */
  var P=S.db.pessoas||[];var L=[];try{L=ASM.pessoas().lista}catch(e){}
  var inBase=L.filter(function(p){return p.em&&p.em.pessoas});
  var at=P.filter(function(p){return !p.desligado&&p.ativo!==false}).length;
  return {base:P.length,ativas:at,desl:P.length-at,linhas:L.length,fora:L.length-inBase.length,repetidos:Math.max(0,P.length-inBase.length),total:L.length}}
window.V300AUD={contaPessoas:contaPessoas};
function badge(){try{var a=document.querySelector('#subnav a[href="#/dbpessoas"]');if(!a)return;var c=contaPessoas();
  var sp=a.querySelector('.cnt');if(!sp){sp=document.createElement('span');sp.className='cnt';a.appendChild(sp)}
  if(sp.textContent!==String(c.ativas))sp.textContent=String(c.ativas);
  a.title=c.ativas+' ativas · '+c.desl+' desligadas'+(c.fora?' · '+c.fora+' só fora da Base':'')}catch(e){}}
try{var _rn=typeof renderNav==='function'?renderNav:window.renderNav;if(typeof _rn==='function'&&!_rn.__v300){
  var g=function(){var r=_rn.apply(this,arguments);badge();return r};g.__v300=1;window.renderNav=g;try{renderNav=g}catch(e){}}}catch(e){}
if(typeof SCREENS==='object'&&typeof SCREENS.dbpessoas==='function'&&!SCREENS.dbpessoas.__v300){
  var _dp=SCREENS.dbpessoas;SCREENS.dbpessoas=function(arg){var h=_dp.apply(this,arguments);
    try{var c=contaPessoas();
      var ponte='<div class="card p-2 mb-3" id="v300_ponte" style="display:block;font-size:13px"><b>'+c.base+' pessoas na Base</b> = '+
        '<a href="#/dbpessoas/ficha"><b>'+c.ativas+'</b> ativas</a> + <a href="#/dbpessoas/ficha"><b>'+c.desl+'</b> desligadas</a> <span class="sub">(a mesma conta de Usuários e permissões; o número ao lado de "Pessoas" no menu é o das ativas)</span>'+
        '<div class="sub" style="margin-top:3px">A tabela abaixo tem '+c.linhas+' linhas = '+c.base+' registros'+(c.repetidos?' − '+c.repetidos+' com nome repetido de outra pessoa (veja Possíveis duplicados)':'')+(c.fora?' + '+c.fora+' só em outra tabela (sem cadastro na Base)':'')+' ✓</div></div>';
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
var FOCO='a[href],button,input,select,textarea,[tabindex]:not([tabindex="-1"]),[onclick]';
function papel(el,oc){if(el.tagName==='TD')return 'cell';if(el.tagName==='TH')return 'columnheader';if(el.tagName==='LI')return 'listitem';if(el.querySelector(FOCO))return el.tagName==='TR'?'row':'group';if(el.tagName==='TR')return 'row';return /location\.hash\s*=/.test(oc)?'link':'button'}
function nzA(x){return String(x||'').toLowerCase().replace(/[^\p{L}\p{N}]+/gu,' ').trim()}
function nomeConfere(el){try{var t=(el.innerText||'').replace(/\s+/g,' ').trim();if(!t||t.length>120)return;var l=el.getAttribute('aria-label')||'';if(!l||l.indexOf(t)===0||/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)||!/\p{L}{3}/u.test(t))return;/* com texto visível, o nome é o próprio texto; a explicação fica no title */if(!el.title)el.title=l;el.removeAttribute('aria-label')}catch(e){}}
var ROLEOK=/^(BUTTON|A|INPUT|SELECT|TEXTAREA|SUMMARY|LABEL|OPTION|DETAILS|IFRAME|VIDEO|AUDIO|FORM|BODY|HTML)$/;
function arruma(root){arrumaLote([root||document])}
/* 22/12/2026 · uma passada para MUITOS pedaços de tela de uma vez (antes: uma passada inteira por pedaço).
   Ordem: 1) LÊ os nomes de todos os pedaços; 2) ESCREVE os atributos; 3) confere os nomes (lê todos, depois escreve).
   Ler texto (innerText) logo depois de escrever um atributo obriga o navegador a refazer o desenho da tela inteira; com uma
   passada por linha nova, "Mostrar todas" de Base › Clientes (2.900 linhas, 82 mil elementos) congelava a página por mais de 90 s.
   O que cada elemento recebe é exatamente o mesmo de antes; só a ordem das leituras e escritas mudou. */
function arrumaLote(lista){
  var set=new Set();for(var a=0;a<lista.length;a++){var r0=lista[a];if(r0&&(r0===document||(r0.nodeType===1&&r0.isConnected)))set.add(r0)}
  /* um pedaço que está dentro de outro da mesma lista já é coberto por ele */
  var roots=[];set.forEach(function(r){if(r!==document){if(set.has(document))return;for(var p=r.parentElement;p;p=p.parentElement)if(set.has(p))return}roots.push(r)});
  if(!roots.length)return;
  var nomes=[],visto=new Set();
  roots.forEach(function(root){
  try{root.querySelectorAll('input:not([type=hidden]):not([aria-label]):not([aria-labelledby]),select:not([aria-label]):not([aria-labelledby]),textarea:not([aria-label]):not([aria-labelledby])').forEach(function(el){
    if(visto.has(el))return;visto.add(el);
    if(el.id&&document.querySelector('label[for="'+(window.CSS&&CSS.escape?CSS.escape(el.id):el.id)+'"]'))return;if(el.closest('label')&&txt(el.closest('label')))return;
    nomes.push([el,nomeDoCampo(el)])})}catch(e){}
  try{root.querySelectorAll('button:not([aria-label]),a[href]:not([aria-label]),[role=button]:not([aria-label])').forEach(function(el){
    if(visto.has(el))return;visto.add(el);
    if(txt(el))return;var n=el.title||nomeDoIcone(el);if(n)nomes.push([el,n])})}catch(e){}});
  for(var ni=0;ni<nomes.length;ni++){try{nomes[ni][0].setAttribute('aria-label',nomes[ni][1])}catch(e){}}
  roots.forEach(function(root){
  try{root.querySelectorAll('[onclick]:not([tabindex])').forEach(function(el){
    if(ROLEOK.test(el.tagName))return;
    var oc=el.getAttribute('onclick')||'';if(/^\s*event\.stopPropagation\(\)\s*;?\s*$/.test(oc)){/* não é porta: só impede o clique de chegar à linha — o mesmo efeito, sem fingir ser um botão */el.removeAttribute('onclick');el.addEventListener('click',function(ev){ev.stopPropagation()});return}
    if(!el.getAttribute('role'))el.setAttribute('role',papel(el,oc));el.setAttribute('tabindex','0')})}catch(e){}
  /* um controle nunca fica dentro de outro (WCAG nested-interactive): a linha/caixa que contém botões ou links vira "row"/"group",
     continua abrindo com clique e com Enter, e os botões de dentro seguem sendo botões */
  try{root.querySelectorAll('[role=button][onclick],[role=link][onclick]').forEach(function(el){
    if(ROLEOK.test(el.tagName))return;if(/^T[DH]$/.test(el.tagName)){el.setAttribute('role',el.tagName==='TD'?'cell':'columnheader');return}if(el.tagName==='LI'){el.setAttribute('role','listitem');return}if(el.querySelector(FOCO))el.setAttribute('role',el.tagName==='TR'?'row':'group')})}catch(e){}
  /* tabela com rolagem própria: dá para chegar nela com o teclado (WCAG 2.1.1) */
  try{root.querySelectorAll('.tblwrap:not([tabindex]),.table-responsive:not([tabindex])').forEach(function(el){var cs=getComputedStyle(el);if(/(auto|scroll)/.test(cs.overflowY+cs.overflowX)&&(el.scrollHeight>el.clientHeight+2||el.scrollWidth>el.clientWidth+2)){el.setAttribute('tabindex','0');el.setAttribute('role','region');if(!el.getAttribute('aria-label'))el.setAttribute('aria-label','Tabela (role para ver tudo)')}})}catch(e){}
  });
  /* o nome lido em voz alta começa pelo texto que se vê (WCAG 2.5.3) */
  var rot=[];roots.forEach(function(root){try{Array.prototype.push.apply(rot,Array.prototype.slice.call(root.querySelectorAll('[aria-label]')))}catch(e){}});
  try{nomeConfereLote(rot)}catch(e){}
  roots.forEach(function(root){
  /* as fatias da barra empilhada repetiam as portas da legenda logo abaixo, em alvos de poucos pixels: a porta fica na legenda (número + nome), a fatia só mostra o valor ao passar o mouse */
  try{root.querySelectorAll('.vx149-stack > i[onclick],.vx149-stack > i[role]').forEach(function(el){el.removeAttribute('onclick');el.removeAttribute('role');el.removeAttribute('tabindex');el.removeAttribute('aria-label');el.style.cursor='default'})}catch(e){}
  /* todo controle (botão/link de verdade ou de papel) sem texto recebe um nome: title, ícone, ou o nome de quem o contém */
  });
  var sem=[];roots.forEach(function(root){
  try{root.querySelectorAll('[role=button]:not([aria-label]),[role=link]:not([aria-label])').forEach(function(el){
    if(txt(el))return;sem.push(el)})}catch(e){}});
  /* na ordem do documento, um de cada vez: o nome de um pode vir do aria-label que o anterior acabou de receber (como antes) */
  for(var si=0;si<sem.length;si++){try{var el=sem[si];if(el.hasAttribute('aria-label'))continue;var c=el.closest('[title],[aria-label]');var n=el.title||nomeDoIcone(el)||(c&&c!==el?(c.getAttribute('aria-label')||c.title):'');
    el.setAttribute('aria-label',n||'Abrir')}catch(e){}}}
/* 15 · número nunca quebra no meio (Início no telefone: "R$ 36.020.000" partido em duas linhas). Causa: overflow-wrap:anywhere
   nos blocos de número do Início, em caixas de 88 px. Os números desses blocos não quebram por dentro, e no telefone a letra
   diminui um pouco para caber. */
try{var st2=document.createElement('style');st2.textContent='.vx-tile b,.vx-tile u,.vx-ponte u,.vx149-bar b{overflow-wrap:normal;word-break:normal}@media (max-width:700px){.vx-tile b{font-size:clamp(11px,3.4vw,17px)!important;letter-spacing:-.01em}.vx-ponte u,.vx149-bar b{font-size:clamp(10.5px,3.1vw,13.5px)}}';document.head.appendChild(st2)}catch(e){}
try{var st3=document.createElement('style');st3.textContent=':root{--mut:#4b5563}.sub,.text-muted,.inicio-greet-label,.hello,.lead,.v161-deonde,.v161d-dif{color:#4b5563}.chip.ok{color:#11612f}.chip.warn{color:#8a4006}.chip.info{color:#1f5f8b}.chip.bad{color:#a3202d}span.chip[style*="#ffa41c"],span.chip[style*="#fd7e14"]{color:#2b1700!important}.vx-door,.v167-mais{color:#0a58ca}.v161-bad{color:#b02a37}#main a.chip{min-height:24px;line-height:18px}#main span[role=link]{text-decoration:underline dotted}.v155-tr,a[aria-label^="caret"]{min-width:24px;min-height:24px;display:inline-flex;align-items:center;justify-content:center}#main a.sub[href],#main .v138-door{display:inline-block;min-height:24px;line-height:24px}#main td.v138-door,#main th.v138-door{display:table-cell;line-height:inherit}.vx149-dot{box-sizing:content-box!important;border:8px solid transparent!important;background-clip:padding-box!important;margin:-8px!important}';document.head.appendChild(st3)}catch(e){}
try{var st=document.createElement('style');st.textContent='.opt[aria-current]{cursor:default}';document.head.appendChild(st)}catch(e){}
document.addEventListener('keydown',function(ev){
  if(ev.key!=='Enter'&&ev.key!==' ')return;var el=ev.target;if(!el||!el.getAttribute)return;
  var r=el.getAttribute('role');if((r==='button'||r==='link'||r==='row'||r==='group'||r==='cell'||r==='columnheader'||r==='listitem')&&el.hasAttribute('onclick')&&!ROLEOK.test(el.tagName)){ev.preventDefault();el.click()}},true);
/* 27a · contraste: todo texto da tela precisa ler bem (WCAG AA: 4,5 : 1; letra grande 3 : 1). Muitas telas usam cinza claro
   ou cor com transparência sobre fundo cinza. Em vez de corrigir cor por cor em 300 arquivos, a tela confere o texto que
   acabou de aparecer e escurece só o que não passa — a cor continua a mesma família, só mais firme. */
function rgb(s){var m=/rgba?\(([^)]+)\)/.exec(s||'');if(!m)return null;var p=m[1].split(/[ ,\/]+/).filter(Boolean).map(parseFloat);return [p[0],p[1],p[2],p.length>3?p[3]:1]}
function lu(c){var a=[c[0],c[1],c[2]].map(function(v){v/=255;return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)});return .2126*a[0]+.7152*a[1]+.0722*a[2]}
function mix(a,b,t){return [a[0]*t+b[0]*(1-t),a[1]*t+b[1]*(1-t),a[2]*t+b[2]*(1-t),1]}
function ratio(f,b){var x=lu(f),y=lu(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05)}
var MB=new Map(),MO=new Map();
function fundo(el){if(!el||el.nodeType!==1)return [255,255,255,1];if(MB.has(el))return MB.get(el);var st=getComputedStyle(el),r;
  if(st.backgroundImage&&st.backgroundImage!=='none')r=null;else{var c=rgb(st.backgroundColor);if(c&&c[3]>=1)r=c;else{var p=fundo(el.parentElement);r=p&&c&&c[3]>0?mix(c,p,c[3]):p}}MB.set(el,r);return r}
function opac(el){if(!el||el.nodeType!==1)return 1;if(MO.has(el))return MO.get(el);var v=parseFloat(getComputedStyle(el).opacity);var r=(v<1?v:1)*opac(el.parentElement);MO.set(el,r);return r}
function temTexto(el){for(var n=el.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&/\S/.test(n.nodeValue))return true;return false}
function contraste(el){try{if(!temTexto(el))return;var r=el.getBoundingClientRect();if(!r.width||!r.height)return;var st=getComputedStyle(el);if(st.visibility==='hidden')return;
  var f=rgb(st.color),b=fundo(el);if(!f||!b)return;if(opac(el)<.35)return;/* v302: quase transparente = escondido de propósito (janela fechada, painel em transição) — não mexe */var o=opac(el)*f[3];var fs=parseFloat(st.fontSize),bold=+st.fontWeight>=700;var need=(fs>=24||(fs>=18.66&&bold))?3:4.5;
  if(el.closest('[disabled],[aria-disabled="true"],.disabled'))return;var ef=mix(f,b,o);if(ratio(ef,b)>=need)return;var claro=ratio([0,0,0,1],b)>=ratio([255,255,255,1],b),alvo=claro?[0,0,0,1]:[255,255,255,1];
  for(var t=.9;t>=0;t-=.1){var c=mix(f,alvo,t);if(ratio(mix(c,b,o),b)>=need+.15){el.style.setProperty('color','rgb('+c.slice(0,3).map(Math.round).join(',')+')','important');return}}
  el.style.setProperty('color',claro?'#000':'#fff','important');if(o<1){for(var e=el;e&&e.nodeType===1&&e.id!=='main';e=e.parentElement){var oe=parseFloat(getComputedStyle(e).opacity);if(oe<1&&oe>=.35&&!e.closest('#taag-chat-window,#um-win,[role=dialog]'))e.style.setProperty('opacity','1','important')}}}catch(e){}}
var cfila=[],cagend=false,RIC=window.requestIdleCallback||function(f){return setTimeout(f,60)};
function contrasteDe(root){if(window.__v345aLayout)return;/* v345a (21/12/2026): o contraste passou para uma função só, síncrona e que mede o fundo real atrás do texto */if(!root||!root.querySelectorAll)return;cfila.push(root);if(cagend)return;cagend=true;Promise.resolve().then(function(){passo(150)})}
var lote=null,li=0;
function passo(lim){var t0=Date.now(),L=typeof lim==='number'?lim:25;MB=new Map();MO=new Map();
  while(Date.now()-t0<L){if(!lote||li>=lote.length){if(!cfila.length){lote=null;cagend=false;return}var r0=cfila.shift();if(!r0.isConnected)continue;lote=[r0].concat([].slice.call(r0.querySelectorAll('*')));li=0}
    for(var k=0;k<200&&li<lote.length;k++,li++)contraste(lote[li])}
  RIC(passo)}
window.__V300contraste=function(){contrasteDe(document.body)};
var fila=[],pend=false;
/* 22/12/2026: o mesmo teste de nomeConfere para MUITOS elementos — lê o texto de todos primeiro, escreve depois.
   Um por um (ler, escrever, ler…) o navegador redesenhava a tela inteira a cada elemento: era quase metade do tempo de "Mostrar todas". */
function nomeConfereLote(els){var vistos=new Set(),mudar=[];
  for(var i=0;i<els.length;i++){var el=els[i];if(!el||vistos.has(el)||!el.isConnected)continue;vistos.add(el);
    try{var t=(el.innerText||'').replace(/\s+/g,' ').trim();if(!t||t.length>120)continue;var l=el.getAttribute('aria-label')||'';if(!l||l.indexOf(t)===0||/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)||!/\p{L}{3}/u.test(t))continue;mudar.push([el,l])}catch(e){}}
  for(var j=0;j<mudar.length;j++){try{var e2=mudar[j][0];if(!e2.title)e2.title=mudar[j][1];e2.removeAttribute('aria-label')}catch(e){}}}
var mo=new MutationObserver(function(muts){var conf=[];for(var i=0;i<muts.length;i++){if(muts[i].type==='attributes'){if(muts[i].attributeName==='aria-label'){conf.push(muts[i].target);continue}fila.push(muts[i].target.parentElement||muts[i].target);continue}var a=muts[i].addedNodes;for(var j=0;j<a.length;j++)if(a[j].nodeType===1)fila.push(a[j])}
  if(conf.length)nomeConfereLote(conf);
  if(pend||!fila.length)return;pend=true;Promise.resolve().then(function(){pend=false;var q=fila;fila=[];
    var rs=[];for(var k=0;k<q.length;k++){var n=q[k];if(!n.isConnected)continue;rs.push(n);if(n.matches&&n.matches('[onclick],input,select,textarea,button,a'))rs.push(n.parentElement||n)}
    arrumaLote(rs);
    for(var k2=0;k2<q.length;k2++){if(q[k2].isConnected)contrasteDe(q[k2])}badge()})});
try{mo.observe(document.documentElement,{childList:true,subtree:true,attributes:true,attributeFilter:['onclick','aria-label']})}catch(e){}
try{arruma(document);badge();contrasteDe(document.body)}catch(e){}
})();
/* v300 · 11/12 · propostas reais (importadas da METAS/planilha) não têm o bloco de aprovação. "Enviar para aprovação", "Aprovar",
   "Assinar", "Pedir ajuste", "Reprovar", "Cancelar" e o RT da diretoria quebravam nelas ("Cannot read … 'hist'"). Antes de cada uma
   dessas ações, a proposta ganha o bloco vazio (status em branco, sem assinaturas, sem histórico) — só a proposta tocada, nada mais. */
(function(){function liga(){if(typeof A!=='object'||!A||A.__v300aprov)return !!(A&&A.__v300aprov);
  ['enviarAprovacao','assinar','aprovarInterno','pedirAjuste','reprovar','cancelarProp','rtDiretoria'].forEach(function(k){var f=A[k];if(typeof f!=='function')return;
    A[k]=function(pr){try{var p=get('propostas',pr);if(p&&(!p.aprov||typeof p.aprov!=='object'))p.aprov={status:'',rodolfo:null,thais:null,hist:[]};else if(p&&!Array.isArray(p.aprov.hist))p.aprov.hist=[]}catch(e){}return f.apply(this,arguments)}});
  A.__v300aprov=true;return true}
 if(!liga()){var n=0,iv=setInterval(function(){if(liga()||++n>120)clearInterval(iv)},500)}})();

/* v300 · 11/12 · busca simples para tabelas pequenas sem filtro (ex.: Comercial › O que já aconteceu, por consultor): esconde as linhas
   que não contêm o texto; a linha Total fica sempre, e a contagem "Mostrando N de M" aparece abaixo da busca */
window.V300filtraTabela=function(inp){try{var w=inp.nextElementSibling;if(w&&!w.querySelector('tbody'))w=w.nextElementSibling;var tb=w&&w.querySelector('tbody');if(!tb)return;var q=String(inp.value||'').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'');var n=0,t=0;
  [].forEach.call(tb.rows,function(r){var tot=/^Total/.test((r.cells[0]&&r.cells[0].textContent)||'');if(tot)return;t++;var ok=!q||r.textContent.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').indexOf(q)>=0;r.style.display=ok?'':'none';if(ok)n++});
  var c=inp.__cont;if(!c){c=document.createElement('div');c.className='sub mb-1';c.style.fontSize='12px';inp.after(c);inp.__cont=c;w=c.nextElementSibling}c.textContent='Mostrando '+n+' de '+t}catch(e){}};
