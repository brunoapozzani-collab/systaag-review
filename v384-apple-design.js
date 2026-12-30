/* =====================================================================================================
   v384 · O SISTEMA INTEIRO NO MESMO PADRÃO, COM O TOQUE DA APPLE (Bruno, 29/12/2026)
   "make the entire Systaag better. Every tab, every page" · regras do apple-design (Emil Kowalski, MIT):
   resposta na hora do toque, movimento de mola que pode ser interrompido, cada painel sai por onde entrou,
   material translúcido no que flutua, letra ajustada ao tamanho, e respeito a quem pede menos movimento.
   SÓ APARÊNCIA E MOVIMENTO. Nenhum número, nenhuma conta, nenhum dado, nenhum texto de tela muda.
   §1 As telas que ainda estavam no desenho antigo entram no kit do visual novo (v377)
   §2 O toque: letra, resposta ao apertar, foco, material do topo, molas
   §3 Painéis e janelas: nascem de onde foram chamados e saem pelo mesmo caminho
   §4 Troca de tela, tema e rolagem
   §5 Acertos das telas antigas dentro do kit
   ===================================================================================================== */
(function(){'use strict';
if(window.__v384apple)return;window.__v384apple=true;
if(typeof SCREENS!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const H=document.documentElement;
const menos=()=>T(()=>matchMedia('(prefers-reduced-motion: reduce)').matches,false);

/* ═════════ §1 todas as telas no kit ═════════
   Ficam de fora, de propósito: Início (o globo e a marca, 04/11), Pipeline ("keep the board's design exactly as it
   was", 05/11), a loja da Focal (tem a marca dela), o Fluxo de caixa (é o modelo) e o CRM (já vestido na v383). */
const FORA=/^(home|pipeline|focal|fluxo|np|propxl|editor|ajuda|blackbox|crm.*|rp|mkt)$/;
T(()=>{const TL=window.NOVOV&&NOVOV.TELAS;if(!TL||TL.ap)return;const ja=new Set(Object.values(TL).flat());
  TL.ap=Object.keys(SCREENS).filter(k=>!ja.has(k)&&!FORA.test(k))});

/* ═════════ molas ═════════
   Apple: amortecimento 1,0 (sem quique) e "resposta" em segundos. Aqui a curva exata da mola vira uma linear() do CSS:
   a transição continua sendo do navegador, então parte sempre do valor que está NA TELA e pode ser invertida no meio. */
function mola(resp,amort){const w=2*Math.PI/resp,z=amort,n=30;
  const x=t=>{if(z>=1)return 1-(1+w*t)*Math.exp(-w*t);const wd=w*Math.sqrt(1-z*z);return 1-Math.exp(-z*w*t)*(Math.cos(wd*t)+z*w/wd*Math.sin(wd*t))};
  let fim=resp;while(fim<3){let ok=true;for(let t=fim;t<fim+resp;t+=resp/20)if(Math.abs(1-x(t))>.0015){ok=false;break}if(ok)break;fim+=resp/10}
  const p=[];for(let i=0;i<=n;i++)p.push(+x(fim*i/n).toFixed(4));p[n]=1;
  return {curva:'linear('+p.join(',')+')',dur:Math.round(fim*1000)}}
const M1=mola(.35,1),M2=mola(.3,.8);
const temLinear=T(()=>CSS.supports('transition-timing-function','linear(0,1)'),false);
const C1=temLinear?M1.curva:'cubic-bezier(.2,.9,.25,1)',C2=temLinear?M2.curva:'cubic-bezier(.3,1.3,.5,1)';

const css=document.createElement('style');css.id='ap-css';css.textContent=`
:root{--ap:#5266eb;--ap-m:${C1};--ap-d:${M1.dur}ms;--ap-mq:${C2};--ap-dq:${M2.dur}ms}
/* §2 letra: aperto pelo tamanho (título grande fecha, texto fica em 0), entrelinha inversa ao tamanho */
html{-webkit-font-smoothing:antialiased;-moz-osx-font-smoothing:grayscale;text-rendering:optimizeLegibility;font-optical-sizing:auto;-webkit-text-size-adjust:100%}
#main :is(h1,h2){text-wrap:balance}
html[data-nv] #main h1{font-size:clamp(25px,2.5vw,32px);font-weight:600;letter-spacing:-.022em;line-height:1.12}
html[data-nv] #main h2{letter-spacing:-.018em;line-height:1.18}html[data-nv] #main :is(h3,h4,h5,h6){letter-spacing:-.011em;line-height:1.25}
html[data-nv] #main :is(.sub,p,td,li){letter-spacing:0}
html[data-nv] #main :is(.lb,th,label,.form-label):where([style*="uppercase"],.up){letter-spacing:.04em}
::selection{background:color-mix(in srgb,var(--ap) 26%,transparent)}
input,textarea,select{caret-color:var(--ap)}
/* §2 resposta: o botão responde quando o dedo encosta, não quando solta */
html{-webkit-tap-highlight-color:transparent;touch-action:manipulation}
:where(button,[role=button],.btn,a[class*=btn],#subnav a,.chip[onclick],a.pc-k,a.lin,a.cic,.tabs button,summary){transition:scale .1s ease-out}
:where(button,[role=button],.btn,a[class*=btn],.chip[onclick],.tabs button):where(:not(:disabled)):active{scale:.97}
:where(#rail button,#taag-chat-bubble,#um-bubble):active{scale:.93}
:where(#subnav a,a.pc-k,a.lin,a.cic,.card[onclick],a.card,.stat[onclick],.tipo):active{scale:.985}
tr[onclick]:active>td{background:color-mix(in srgb,var(--ap) 9%,transparent)}
:where(.card[onclick],a.card,.stat[onclick]){transition:scale .12s ease-out}
:where(button,a,[role=button],[tabindex],summary):focus-visible{outline:2px solid var(--ap);outline-offset:2px;border-radius:8px}
:where(input:not([type=checkbox]):not([type=radio]):not([type=range]),select,textarea):focus-visible{outline:0;box-shadow:0 0 0 4px color-mix(in srgb,var(--ap) 20%,transparent)!important;border-color:var(--ap)!important}
:where(input,select,textarea){transition:box-shadow .18s ease}
/* §2 material: o topo flutua, o conteúdo passa por baixo; a borda dura vira sombra só quando há conteúdo embaixo */
.topbar{background:rgba(14,14,18,.93)!important;-webkit-backdrop-filter:blur(22px) saturate(180%);backdrop-filter:blur(22px) saturate(180%);border-bottom:1px solid rgba(255,255,255,.08)!important;transition:box-shadow .25s ease}
html[data-ap-rol] .topbar{box-shadow:0 10px 28px -14px rgba(0,0,0,.5)}
:is(#taag-chat-bubble,#um-bubble){transition:scale .12s ease-out,box-shadow .2s ease}
/* §3 painéis e janelas */
[data-ap-ov]{animation:none!important;transition:background-color .26s ease,-webkit-backdrop-filter .26s ease,backdrop-filter .26s ease!important;-webkit-backdrop-filter:blur(10px) saturate(140%);backdrop-filter:blur(10px) saturate(140%)}
[data-ap-ov=pre]{background-color:transparent!important;-webkit-backdrop-filter:blur(0);backdrop-filter:blur(0)}
[data-ap-pn]{animation:none!important}
[data-ap-pn=gaveta]{box-shadow:-24px 0 60px -20px rgba(0,0,0,.35)}
.ap-f{position:fixed;pointer-events:none;z-index:2147483000;transition:translate .24s cubic-bezier(.4,0,1,1),scale .2s ease-in,opacity .2s ease-in,background-color .22s ease}
.ap-solto{animation:ap-janela var(--ap-d) var(--ap-m) both}
@keyframes ap-janela{from{opacity:0;scale:.94;filter:blur(6px)}}
.tst{animation:ap-aviso var(--ap-d) var(--ap-m) both;-webkit-backdrop-filter:blur(18px) saturate(160%);backdrop-filter:blur(18px) saturate(160%)}
@keyframes ap-aviso{from{opacity:0;translate:0 14px;scale:.96}}
.dropdown-menu.show{animation:ap-menu .26s var(--ap-m) both;transform-origin:top center}
@keyframes ap-menu{from{opacity:0;scale:.95 .9;filter:blur(4px)}}
details[open]>:not(summary){animation:ap-abre .3s var(--ap-m) both}
@keyframes ap-abre{from{opacity:0;translate:0 -6px}}
/* §4 tema: o claro↔escuro não pisca */
/* só a moldura suaviza: suavizar cada elemento da tela travava a troca de tema em tela grande (Estoque: 10 s) */
html.ap-tema :is(body,.topbar,#rail,#subnav,#main){transition:background-color .3s ease,color .3s ease,border-color .3s ease!important}
/* gráficos nascem do zero do eixo */
html[data-nv] #main :is(.nvb i,.set i){transform-origin:left bottom;animation:ap-barra .6s var(--ap-m) both}
html[data-nv] #main .nvb i{animation-name:ap-coluna}
@keyframes ap-barra{from{scale:0 1}}@keyframes ap-coluna{from{scale:1 0}}
/* §5 acertos das telas antigas dentro do kit: uma cor de ação só, botões e campos da mesma família */
html[data-nv]{--apple:#5266eb}
html[data-nv] #main .bn-btn{border-radius:40px;min-height:38px;padding:0 18px;font-weight:600;font-size:14px}
html[data-nv] #main .bn-btn:not(.bn-g){background:var(--nv);border-color:transparent;color:#fff}
html[data-nv] #main .bn-btn.bn-g{background:var(--nvl);border-color:transparent;color:var(--nvt)}
html[data-nv] #main .bn-card{border-radius:14px;border-color:var(--nvb);box-shadow:none}
html[data-nv] #main .bn-search{border-radius:22px}
/* a árvore de locais continua com a letra dela: nó em tinta, raiz em branco sobre o verde */
html[data-nv] #main .bn-root a.bn-node{color:var(--ink)}html[data-nv] #main .bn-root a.bn-node.bn-raiz,html[data-nv] #main .bn-root a.bn-node.bn-raiz b{color:#fff!important}
html[data-nv] #main .bn-li:active{background:color-mix(in srgb,var(--nv) 9%,transparent)}
html[data-nv] #main .bn-root{--blue:#5266eb;--quem:#5266eb}html[data-nv] #main .bn-btn{white-space:nowrap}
/* a Base nova não tinha tema escuro: cartão branco em fundo escuro (ofuscava) */
html[data-theme=dark] #main .bn-root{--ink:#ededf3;--mut:#a5a5b4;--line:#2c2c3b;--card:#1b1b26;--bg:transparent;--blue:#8f9bff;--quem:#8f9bff;background:none}
html[data-theme=dark] #main .bn-root :is(.bn-kpi,.bn-pill,.bn-tile,.bn-search,.bn-btn.bn-g,input,select,textarea){background:#1b1b26;color:#ededf3;border-color:#2c2c3b}
html[data-theme=dark] #main .bn-root :is(.bn-fh,.bn-srcb,.bn-warnc,code){background:#1b1b26;color:#ededf3;border-color:#2c2c3b}
html[data-theme=dark] #main .bn-root a.bn-node:not(.bn-raiz){background:#1b1b26;border-color:#2c2c3b;color:#c5ccff}
html[data-theme=dark] #main .bn-root .bn-av{background:#2a2f55;color:#c5ccff}
html[data-theme=dark] #main .bn-root .bn-pill.bn-on{background:#ededf3;color:#171721;border-color:#ededf3}
html[data-theme=dark] #main .bn-root :is(.bn-bridge,.bn-ph,.bn-chips span){background:#22222f;border-color:#34344a;color:#c9c9d6}
html[data-theme=dark] #main .bn-root .bn-tag{background:color-mix(in srgb,var(--c,#64748b) 24%,#1b1b26);color:color-mix(in srgb,var(--c,#94a3b8) 55%,#fff)}
html[data-theme=dark] #main .bn-root :is(.bn-leg,.bn-row){color:#c9c9d6;border-color:#2c2c3b}html[data-theme=dark] #main .bn-root .bn-bars .bn-b{background:#2c2c3b}
html[data-theme=dark] #main .bn-root :is(a.bn-r:hover,.bn-li:hover){background:rgba(255,255,255,.05)}
html[data-nv] #main :is(.a7-b.p,.fbtn.pri,.fbtn.primary){background:var(--nv);border-color:transparent;color:#fff;border-radius:40px;min-height:38px;padding:0 18px;font-weight:600;font-size:14px;white-space:nowrap}
html[data-nv] #main .fbtn:not(.pri):not(.primary){border-radius:40px}
/* barra de rolagem fina */
@media(pointer:fine){html{scrollbar-width:thin;scrollbar-color:rgba(127,127,140,.5) transparent}}
/* §14 menos movimento, menos transparência, mais contraste */
@media(prefers-reduced-motion:reduce){
  :where(button,[role=button],.btn,a[class*=btn],#subnav a,a.pc-k,a.lin,.card,.stat,.chip,.tipo,#rail button):active{scale:none!important}
  .tst,.dropdown-menu.show,details[open]>:not(summary),.ap-solto{animation:ap-some .2s ease both!important}
  html[data-nv] #main :is(.nvb i,.set i){animation:none!important}
  .ap-f{transition:opacity .2s ease!important}}
@keyframes ap-some{from{opacity:0}}
@media(prefers-reduced-transparency:reduce),(prefers-contrast:more){
  .topbar{background:#0e0e12!important;-webkit-backdrop-filter:none;backdrop-filter:none}
  [data-ap-ov],.tst{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}}
@media(prefers-contrast:more){:where(button,a,[role=button],[tabindex],summary):focus-visible{outline-width:3px}html[data-nv] #main .card{border-color:currentColor}}
`;document.head.appendChild(css);

/* ═════════ §3 painéis e janelas ═════════
   Qualquer camada que cubra a tela (gaveta à direita ou janela no centro) ganha a mesma entrada: o fundo escurece e
   desfoca, a gaveta vem da direita, a janela cresce a partir do ponto que foi tocado. Ao fechar, a superfície sai pelo
   mesmo caminho. O fechamento de verdade acontece na hora, como sempre: o que sai animado é só um contorno sem conteúdo. */
let px=innerWidth/2,py=innerHeight/2;
addEventListener('pointerdown',e=>{px=e.clientX;py=e.clientY},{capture:true,passive:true});
const alfa=c=>{const m=/rgba?\(([^)]+)\)/.exec(c||'');if(!m)return 0;const p=m[1].split(/[,/ ]+/).filter(Boolean);return p.length>3?parseFloat(p[3]):1};
function cobre(e){if(!e||e.nodeType!==1||e.hasAttribute('data-ap-ov')||e.classList.contains('ap-f'))return false;
  if(/^(SCRIPT|STYLE|LINK|IFRAME|CANVAS)$/.test(e.tagName)||/abrindo|boot|v148-frame|g124|toasts|^rc$/.test(e.id))return false;
  const s=getComputedStyle(e);if(s.position!=='fixed'||s.display==='none'||s.pointerEvents==='none')return false;
  const r=e.getBoundingClientRect();if(r.width<innerWidth*.9||r.height<innerHeight*.9)return false;
  let a=alfa(s.backgroundColor);
  /* a camada pode nascer no primeiro quadro da animação dela (fundo ainda transparente): lê a cor sem a animação */
  if(a<=.05&&T(()=>e.getAnimations().length,0)){e.setAttribute('data-ap-ov','x');a=alfa(getComputedStyle(e).backgroundColor);e.removeAttribute('data-ap-ov')}
  return a>.05&&a<.95}
const GEO=new WeakMap();
function entra(e){const pn=[...e.children].find(k=>k.getClientRects().length&&!/^(SCRIPT|STYLE)$/.test(k.tagName));if(!pn)return;
  pn.setAttribute('data-ap-pn','x');                                   /* tira a animação antiga antes de medir */
  const s=getComputedStyle(e),p=getComputedStyle(pn),r=pn.getBoundingClientRect();
  const gav=r.right>=innerWidth-2&&r.height>=innerHeight*.8&&r.width<innerWidth*.9;
  pn.setAttribute('data-ap-pn',gav?'gaveta':'janela');
  let orig='';if(!gav){orig=Math.max(0,Math.min(r.width,px-r.left))+'px '+Math.max(0,Math.min(r.height,py-r.top))+'px';pn.style.transformOrigin=orig}
  GEO.set(e,{z:s.zIndex,fundo:s.backgroundColor,gav,r,cor:p.backgroundColor,raio:p.borderRadius,orig});
  /* a entrada é uma animação do navegador que parte do que está na tela; fechar no meio não espera por ela */
  T(()=>{if(menos())pn.animate([{opacity:0},{opacity:1}],{duration:200,easing:'ease'});
    else if(gav)pn.animate([{translate:'104% 0'},{translate:'0 0'}],{duration:M1.dur,easing:C1});
    else pn.animate([{opacity:0,scale:'.93',filter:'blur(8px)'},{opacity:1,scale:'1',filter:'blur(0)'}],{duration:M1.dur,easing:C1})});
  e.setAttribute('data-ap-ov','pre');void e.offsetWidth;requestAnimationFrame(()=>requestAnimationFrame(()=>{if(e.getAttribute('data-ap-ov')==='pre')e.setAttribute('data-ap-ov','in')}))}
function limpa(e){e.removeAttribute('data-ap-ov');e.querySelectorAll(':scope>[data-ap-pn]').forEach(k=>k.removeAttribute('data-ap-pn'))}
function fantasma(g){if(!g||!g.r.width||!g.r.height)return;const f=document.createElement('div'),c=document.createElement('div');f.className=c.className='ap-f';f.setAttribute('aria-hidden','true');c.setAttribute('aria-hidden','true');
  f.style.cssText='inset:0;background-color:'+g.fundo;
  c.style.cssText='left:'+g.r.left+'px;top:'+g.r.top+'px;width:'+g.r.width+'px;height:'+g.r.height+'px;background:'+g.cor+';border-radius:'+g.raio+';opacity:.92;transform-origin:'+(g.orig||'50% 50%')+(g.gav?';box-shadow:-24px 0 60px -20px rgba(0,0,0,.35)':';box-shadow:0 24px 70px -20px rgba(0,0,0,.4)');
  document.body.append(f,c);void c.offsetWidth;
  f.style.backgroundColor='transparent';if(g.gav&&!menos())c.style.translate='104% 0';else{c.style.opacity='0';if(!menos())c.style.scale='.94'}
  setTimeout(()=>{f.parentNode&&f.parentNode.removeChild(f);c.parentNode&&c.parentNode.removeChild(c)},300)}
/* há camadas que nascem escondidas e só trocam de classe para aparecer: cada filha direta do corpo é vigiada */
function muda(e){const m=e.getAttribute('data-ap-ov');
  if(!m){if(cobre(e))entra(e);return}
  if(!e.getClientRects().length){const g=GEO.get(e);limpa(e);if(m==='in')fantasma(g)}}
function vigia(e){if(!e||e.nodeType!==1||e.__ap384||e.parentNode!==document.body||/^(SCRIPT|STYLE|LINK|HEADER|MAIN|NAV)$/.test(e.tagName)||e.classList.contains('ap-f')||e.classList.contains('layout'))return;e.__ap384=1;
  T(()=>new MutationObserver(()=>T(()=>muda(e))).observe(e,{childList:true,attributes:true,attributeFilter:['class','style','hidden']}));
  if(cobre(e)){T(()=>entra(e));return}
  /* a janela solta (um cartão fixo no meio da tela, sem fundo) também materializa */
  if(e.classList.contains('card')&&e.style.position==='fixed'&&!menos())e.classList.add('ap-solto')}
T(()=>{new MutationObserver(L=>{for(const m of L)for(const n of m.addedNodes)T(()=>vigia(n))}).observe(document.body,{childList:true});[...document.body.children].forEach(n=>T(()=>vigia(n)))});
T(()=>{const tira=Element.prototype.remove;if(tira.__ap)return;
  const nova=function(){let g=null,id='';
    if(this.nodeType===1&&this.parentNode===document.body&&this.getAttribute('data-ap-ov')==='in'){id=this.id;g=GEO.get(this)}
    const r=tira.apply(this,arguments);
    /* se a mesma janela volta no mesmo instante (redesenho), não há saída a mostrar */
    if(g)requestAnimationFrame(()=>{if(id&&document.getElementById(id))return;T(()=>fantasma(g))});
    return r};
  nova.__ap=true;Element.prototype.remove=nova});

/* ═════════ §4 troca de tela, tema e rolagem ═════════ */
let ultima=T(()=>route().k,'');
function chegou(){const k=T(()=>route().k,'');if(k===ultima)return;ultima=k;
  if(menos()||k==='home'||!document.getElementById('main'))return;
  const m=document.getElementById('main');
  /* tela pesada (tabela grande) entra direto: animar milhares de linhas custaria a resposta, que vem primeiro */
  if(m.getElementsByTagName('*').length>2500)return;
  const F=[...m.children].filter(c=>c.getClientRects().length).slice(0,7);
  /* só deslocamento, sem esmaecer: texto meio transparente, mesmo por um instante, é texto sem contraste */
  F.forEach((c,i)=>T(()=>c.animate([{translate:'0 10px'},{translate:'0 0'}],{duration:M1.dur,delay:i*28,easing:C1,fill:'backwards'})))}
T(()=>{const f=window.renderMain;if(typeof f!=='function')return;const w=function(){const r=f.apply(this,arguments);T(chegou);return r};Object.assign(w,f);window.renderMain=w});
addEventListener('hashchange',()=>setTimeout(()=>T(chegou),0));
let rol=false;const rola=()=>{const a=scrollY>6;if(a!==rol){rol=a;a?H.setAttribute('data-ap-rol',''):H.removeAttribute('data-ap-rol')}};
addEventListener('scroll',rola,{passive:true});T(rola);
let tt=0;T(()=>new MutationObserver(()=>{if(menos())return;H.classList.add('ap-tema');clearTimeout(tt);tt=setTimeout(()=>H.classList.remove('ap-tema'),420)}).observe(H,{attributes:true,attributeFilter:['data-theme']}));

window.APPLE384={mola,M1,M2,telas:()=>T(()=>NOVOV.TELAS.ap.slice(),[])};
T(()=>{if(window.NOVOV)NOVOV.veste()});
})();
