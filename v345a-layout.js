/* =====================================================================================================
   v345a · LAYOUT QUE AGUENTA QUALQUER FONTE, NÚMERO QUE NÃO PARTE, COR QUE SE LÊ (auditoria 21/12/2026)
   O que estava errado (prototype-audit em origin/main 2ffe73a):
   1. Camada 29, regra "proposta-passos-sem-nome-cortado" (Bruno, 17/12/2026): 599 propostas quebradas. Os passos da
      proposta eram uma grade de colunas fixas (minmax(136px,1fr)); com uma fonte mais larga (a do runner do GitHub,
      DejaVu Sans) "Pagamento" não cabia nos ~77 px que sobravam ao lado do número e o nome vazava do botão.
   2. Camadas 14-15 (layout): 2 selects cortados no Pipeline ("100%", "Aguardando apresentação") e 11 números/códigos
      partidos no meio ("MG-PTANKS-4-GBMW-NO-1200W" quebrava no hífen antes de "1200W", "REINSTALAR MDA-8140",
      "R$ 2.039.743,81" no celular…).
   3. Camada 27 (acessibilidade WCAG 2.2 AA): 984 textos com contraste abaixo de 4,5:1 em 19 telas (chips .info/.bad
      apagados, cartões coloridos com texto branco, cores fixas #fd7e14/#0dcaf0/#4ade80 sobre branco…) e 19 links da
      Carteira (TAAG Care) com 14 px de altura — alvo de toque menor que 24 px.
   Regras:
   - Os passos da proposta nunca cortam o nome: viram uma fileira que quebra linha (flex-wrap); cada passo tem no
     mínimo a largura da sua maior palavra, com QUALQUER fonte. Palavra normal nunca é partida.
   - Número e código de produto nunca partem no meio: o trecho "R$ 1.234,56" / "MDA-8140" fica inteiro numa linha
     (white-space:nowrap só no trecho). Se um código não couber, ganha reticências com o nome completo no title.
   - Todo texto se lê: abaixo de 4,5:1 (3:1 para texto grande), com folga de 10% (o fundo real pode ser um tom diferente
     do que o HTML diz), a cor do texto escurece (ou clareia, em fundo escuro)
     mantendo o tom; texto branco sobre cor clara escurece o FUNDO do cartão, mantendo o tom. Uma função só, para
     todas as telas, aplicada a cada render.
   - Links em tabela têm alvo de toque de 24 px.
   O que mudou: este arquivo (CSS + um observador que corrige cada pedaço de tela que nasce, na hora, antes de a tela
   ser pintada). O contraste da v300 (que corria "quando sobrava tempo" e media o fundo pelo HTML, não pelo que está
   atrás do texto — ex.: "necessário" do medidor da proposta ficava escuro sobre o cartão escuro) agora entrega a
   tarefa para esta função: uma regra só, sem duas camadas brigando pela mesma cor. Nenhum dado é tocado.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345aLayout)return;window.__v345aLayout=true;

/* ---------- CSS central ---------- */
var CSS=[
/* 1 · passos da proposta: fileira que quebra linha, cada passo >= a sua maior palavra */
'html body .np .np-steps{display:flex!important;flex-wrap:wrap;grid-template-columns:none!important;overflow-x:visible}',
'html body .np .np-steps>.step{flex:1 1 9.5em;min-width:min-content;max-width:100%;box-sizing:border-box}',
'html body .np .np-steps .step>span:not(.n){min-width:0;flex:1 1 auto}',
'html body .np .np-steps .step b{white-space:normal;word-break:normal;overflow-wrap:break-word;hyphens:manual}',
'html body .np .np-steps .step span span{display:block;word-break:normal;overflow-wrap:break-word}',
/* 2 · selects do Pipeline cabem a opção mais longa */
'html body select.v305-cell{min-width:max-content;padding-right:24px}',
/* 2 · trecho de número/código marcado pela função nobreak() */
'.v345n{white-space:nowrap}',
'.v345n.v345c{display:inline-block;max-width:100%;overflow:hidden;text-overflow:ellipsis;vertical-align:bottom}',
/* 3 · alvo de toque dos links em tabela (>= 24 px) */
'html body #main td a[href]{display:inline-block;min-height:24px;min-width:24px;line-height:24px}'
].join('\n');
function css(){if(document.getElementById('v345a-css'))return;var s=document.createElement('style');s.id='v345a-css';s.textContent=CSS;(document.head||document.documentElement).appendChild(s)}
css();

/* ---------- cores ---------- */
function parse(c){if(!c)return null;var m=c.match(/^rgba?\(\s*([\d.]+)[,\s]+([\d.]+)[,\s]+([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);if(!m)return null;
  var a=m[4]===undefined?1:(/%$/.test(m[4])?parseFloat(m[4])/100:parseFloat(m[4]));return [+m[1],+m[2],+m[3],a]}
function over(f,b){var a=f[3];return [f[0]*a+b[0]*(1-a),f[1]*a+b[1]*(1-a),f[2]*a+b[2]*(1-a),1]}
function lum(c){var v=[c[0],c[1],c[2]].map(function(x){x/=255;return x<=0.03928?x/12.92:Math.pow((x+0.055)/1.055,2.4)});return 0.2126*v[0]+0.7152*v[1]+0.0722*v[2]}
function ratio(a,b){var x=lum(a),y=lum(b);return (Math.max(x,y)+0.05)/(Math.min(x,y)+0.05)}
function hsl(c){var r=c[0]/255,g=c[1]/255,b=c[2]/255,mx=Math.max(r,g,b),mn=Math.min(r,g,b),h=0,s=0,l=(mx+mn)/2,d=mx-mn;
  if(d){s=l>0.5?d/(2-mx-mn):d/(mx+mn);h=mx===r?(g-b)/d+(g<b?6:0):mx===g?(b-r)/d+2:(r-g)/d+4;h/=6}return [h,s,l]}
function rgb(h,s,l){function f(p,q,t){if(t<0)t+=1;if(t>1)t-=1;if(t<1/6)return p+(q-p)*6*t;if(t<1/2)return q;if(t<2/3)return p+(q-p)*(2/3-t)*6;return p}
  if(!s){var v=Math.round(l*255);return [v,v,v,1]}var q=l<0.5?l*(1+s):l+s-l*s,p=2*l-q;return [Math.round(f(p,q,h+1/3)*255),Math.round(f(p,q,h)*255),Math.round(f(p,q,h-1/3)*255),1]}
function css4(c){return 'rgb('+Math.round(c[0])+','+Math.round(c[1])+','+Math.round(c[2])+')'}
/* anda a luminosidade (mantendo matiz e saturação) até o contraste com o outro lado bater */
function walk(c,dir,ok){var x=hsl(c),l=x[2];for(var i=0;i<60;i++){l=Math.max(0,Math.min(1,l+dir*0.02));var n=rgb(x[0],x[1],l);if(ok(n))return n;if(l<=0||l>=1)break}return null}

var SKIP=/^(SCRIPT|STYLE|NOSCRIPT|TEMPLATE|OPTION|SELECT|TEXTAREA|INPUT|svg|SVG|text|tspan|CANVAS|IFRAME)$/;
function directText(el){for(var n=el.firstChild;n;n=n.nextSibling)if(n.nodeType===3&&/\S/.test(n.nodeValue))return true;return false}

/* fundo efetivo: sobe pelos pais compondo cores semitransparentes; imagem/gradiente => desconhecido (não mexe) */
/* fundo efetivo (memorizado por elemento): cor do próprio fundo composta sobre a do pai; imagem/gradiente => desconhecido */
function bgAt(p,cache,bgNovo){if(!p||p.nodeType!==1)return {c:[255,255,255,1],owner:null};if(cache.has(p))return cache.get(p);
  var cs=getComputedStyle(p),r;
  if(cs.backgroundImage&&cs.backgroundImage!=='none')r=null;
  else{var b=bgNovo.get(p)||parse(cs.backgroundColor);
    if(b&&b[3]>=1)r={c:b,owner:p};
    else{var pr=bgAt(p.parentElement,cache,bgNovo);r=pr&&b&&b[3]>0?{c:over(b,pr.c),owner:pr.owner}:pr}}
  cache.set(p,r);return r}
/* texto posicionado (absolute/fixed): só conta o fundo dos pais cuja caixa está mesmo atrás do texto */
function bgPosicionado(el,bgNovo){var rr=el.getBoundingClientRect(),x=rr.left+rr.width/2,y=rr.top+rr.height/2,layers=[],owner=null;
  for(var p=el;p&&p.nodeType===1;p=p.parentElement){var cs=getComputedStyle(p);if(cs.backgroundImage&&cs.backgroundImage!=='none')return null;
    var b=bgNovo.get(p)||parse(cs.backgroundColor);
    if(b&&p!==el){var q=p.getBoundingClientRect();if(!(x>=q.left&&x<=q.right&&y>=q.top&&y<=q.bottom))b=null}
    if(b&&b[3]>0){layers.push(b);if(b[3]>=1){owner=p;break}}}
  var acc=[255,255,255,1];for(var j=layers.length-1;j>=0;j--)acc=over(layers[j],acc);return {c:acc,owner:owner}}
function fundo(el,cache,bgNovo){var cs=getComputedStyle(el),pp=el.parentElement,ps=pp?getComputedStyle(pp).position:'';
  if(/^(absolute|fixed)$/.test(cs.position)||/^(absolute|fixed)$/.test(ps))return bgPosicionado(el,bgNovo);
  return bgAt(el,cache,bgNovo)}
function opac(p,om){if(!p||p.nodeType!==1)return 1;if(om.has(p))return om.get(p);var v=parseFloat(getComputedStyle(p).opacity);var r=(v<1?v:1)*opac(p.parentElement,om);om.set(p,r);return r}

function restore(el){var o=el.__v345;if(!o)return;for(var k in o)el.style.setProperty(k,o[k][0],o[k][1]);el.__v345=null}
function setp(el,k,v){if(!el.__v345)el.__v345={};if(!(k in el.__v345))el.__v345[k]=[el.style.getPropertyValue(k),el.style.getPropertyPriority(k)];el.style.setProperty(k,v,'important')}

var OKSIG=new Set();
function assina(e){var k='',n=0;for(var q=e;q&&q.nodeType===1&&n<5;q=q.parentElement,n++){k+=q.tagName+'.'+(typeof q.className==='string'?q.className:'')+'#'+(q.getAttribute('style')||'')+'|'}return k}
function contraste(root){
  var els=[];if(root.nodeType!==1)return;
  if(!SKIP.test(root.tagName)&&directText(root))els.push(root);
  var all=root.getElementsByTagName('*');for(var i=0;i<all.length;i++){var e=all[i];if(!SKIP.test(e.tagName)&&!(e.closest&&e.closest('svg'))&&directText(e))els.push(e)}
  if(!els.length)return;V345A.els+=els.length;
  els.forEach(restore);
  var cache=new Map(),bgNovo=new Map(),om=new Map(),fixes=[];
  for(var j=0;j<els.length;j++){var el=els[j];
    /* v345 velocidade (21/12): a mesma "assinatura" (tag + classe + estilo do elemento e de 4 pais) já medida como
       legível não é medida de novo — numa tabela de 6.000 elementos quase todas as linhas repetem a assinatura, e
       getComputedStyle por elemento era metade do tempo de desenho do Estoque. */
    var sig=assina(el);if(OKSIG.has(sig))continue;
    /* mede também o que ainda está escondido (aba/painel fechado): quando abrir por estilo, já está legível */
    var cs=getComputedStyle(el);
    var fg=parse(cs.color);if(!fg||fg[3]===0)continue;
    if(el.closest('[disabled],[aria-disabled="true"],.disabled'))continue;
    var f=fundo(el,cache,bgNovo);if(!f)continue;
    /* opacidade do próprio elemento e dos pais até o dono do fundo */
    var op=opac(el,om)/(f.owner?opac(f.owner.parentElement,om)||1:1);
    if(op<0.35)op=1; /* quase transparente = painel entrando/saindo em transição: mede como ele fica quando aparecer */
    var px=parseFloat(cs.fontSize)||14,bold=(parseInt(cs.fontWeight,10)||400)>=700,thr=(px>=24||(bold&&px>=18.66))?3:4.5,need=thr*1.15;
    var bg=f.c,fa=fg[3]*op,eff=over([fg[0],fg[1],fg[2],fa],bg);
    if(ratio(eff,bg)>=thr*1.1){if(op>=1&&OKSIG.size<20000)OKSIG.add(sig);continue} /* folga: cor no limite exato (4,50) cai abaixo com qualquer arredondamento do fundo */
    var selfOp=parseFloat(cs.opacity)||1,a2=fa;if(selfOp<1){a2=fa/selfOp}
    var okF=function(n){return ratio(over([n[0],n[1],n[2],a2],bg),bg)>=need};
    var escuro=lum(bg)<lum(eff)?1:-1; /* 1 = texto deve clarear (fundo escuro) */
    /* a tela pediu uma cor no próprio elemento (style="color:#000") e uma regra !important a venceu: vale a da tela, se ela se lê */
    var pedida=parse(el.style.color);
    if(pedida&&!el.style.getPropertyPriority('color')&&ratio(over([pedida[0],pedida[1],pedida[2],a2],bg),bg)>=need){fixes.push([el,'color',css4(pedida)]);if(selfOp<1)fixes.push([el,'opacity','1']);continue}
    var nf=walk(fg,escuro,okF);
    if(/(all|color)/.test(cs.transitionProperty)&&parseFloat(cs.transitionDuration)>0)fixes.push([el,'transition-property','background-color,border-color,box-shadow,transform,opacity']); /* a cor nova vale na hora, sem animar a partir da antiga */
    if(nf){fixes.push([el,'color',css4(nf)]);if(selfOp<1)fixes.push([el,'opacity','1']);continue}
    if(escuro===-1){ /* nem o preto basta por causa da transparência dos pais: firma a opacidade do caminho */
      var nf2=walk(fg,-1,function(n){return ratio(n,bg)>=need})||[0,0,0,1];fixes.push([el,'color',css4(nf2)]);
      for(var e2=el;e2&&e2.nodeType===1&&e2!==f.owner;e2=e2.parentElement){var oe=parseFloat(getComputedStyle(e2).opacity);if(oe<1&&oe>=0.35&&!e2.closest('#taag-chat-window,#um-win,[role=dialog]'))fixes.push([e2,'opacity','1'])}
      continue}
    /* texto já no extremo (ex.: branco sobre cor clara) => escurece o fundo do dono, mantendo o tom */
    if(escuro===1&&f.owner&&f.owner!==document.body&&f.owner!==document.documentElement){
      var ob=bgNovo.get(f.owner)||parse(getComputedStyle(f.owner).backgroundColor);
      var full=over([fg[0],fg[1],fg[2],1],[0,0,0,1]);
      /* camadas semitransparentes entre o texto e o dono (ex.: chip rgba(255,255,255,.25) sobre o cartão) */
      var cam=[];for(var q=el;q&&q!==f.owner;q=q.parentElement){var qb=bgNovo.get(q)||parse(getComputedStyle(q).backgroundColor);if(qb&&qb[3]>0)cam.push(qb)}
      var sob=function(n){var acc=n;for(var z=cam.length-1;z>=0;z--)acc=over(cam[z],acc);return acc};
      var nb=walk(ob,-1,function(n){var b2=sob(n);return ratio(over([fg[0],fg[1],fg[2],a2],b2),b2)>=need&&ratio(full,n)>=need});
      if(nb){bgNovo.set(f.owner,nb);fixes.push([f.owner,'background-color',css4(nb)]);fixes.push([f.owner,'transition-property','border-color,box-shadow,transform,opacity']);if(selfOp<1)fixes.push([el,'opacity','1']);
        /* o fundo mudou: invalida o cache dos que já foram medidos sobre ele */
        cache=new Map()}
    }
  }
  for(var k=0;k<fixes.length;k++)setp(fixes[k][0],fixes[k][1],fixes[k][2]);
}

/* ---------- número / código inteiro numa linha ---------- */
var TOK=/[A-Za-z0-9]+(?:[-\/][A-Za-z0-9]+)+|(R\$\s?)?-?\d[\d.,]*\d%?/g;
function precisa(t){return /\d/.test(t)&&t.replace(/^R\$\s?/,'').length>=4&&(/[-.,\/]/.test(t)||/^R\$/.test(t))}
function nobreak(root){
  if(root.nodeType!==1)return;
  var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null),nodes=[],n;
  while((n=w.nextNode())){var pe=n.parentElement;if(!pe||SKIP.test(pe.tagName)||pe.classList.contains('v345n')||pe.isContentEditable||(pe.closest&&pe.closest('svg,[contenteditable],.v345n,#abrindo-sistema')))continue;
    var t=n.nodeValue;if(t.length<4||!/\d/.test(t))continue;TOK.lastIndex=0;var m,has=false;while((m=TOK.exec(t))){if(precisa(m[0])){has=true;break}}if(has)nodes.push(n)}
  nodes.forEach(function(tn){var t=tn.nodeValue,frag=document.createDocumentFragment(),last=0,m,mexeu=false;TOK.lastIndex=0;
    /* texto que já é só o número (um nó, nada mais no pai) => nowrap no pai, sem criar span */
    var pe=tn.parentElement;TOK.lastIndex=0;var m0=TOK.exec(t);
    if(m0&&m0[0]===t.trim()&&precisa(m0[0])&&pe.childNodes.length===1&&!/^(TD|TH|LI|P|DIV)$/.test(pe.tagName)){pe.classList.add('v345n');return}
    TOK.lastIndex=0;
    while((m=TOK.exec(t))){if(!precisa(m[0]))continue;if(m.index>last)frag.appendChild(document.createTextNode(t.slice(last,m.index)));
      var s=document.createElement('span');s.className='v345n'+(/[A-Za-z]/.test(m[0].replace(/^R\$/,''))?' v345c':'');s.textContent=m[0];if(/ v345c/.test(s.className))s.title=m[0];frag.appendChild(s);last=m.index+m[0].length;mexeu=true}
    if(!mexeu)return;if(last<t.length)frag.appendChild(document.createTextNode(t.slice(last)));tn.parentNode.replaceChild(frag,tn)});
}

/* ---------- aplica a cada pedaço de tela que nasce ---------- */
var busy=false;
function trata(roots){busy=true;var t0=performance.now();try{roots.forEach(function(r){if(!r.isConnected)return;var a=performance.now();try{nobreak(r)}catch(e){}var b=performance.now();V345A.tn+=b-a;try{contraste(r)}catch(e){}V345A.tc+=performance.now()-b})}finally{busy=false;try{mo.takeRecords()}catch(e){}var dt=performance.now()-t0;V345A.ms+=dt;V345A.n++;if(dt>V345A.max)V345A.max=dt}}
function topo(list){var set=new Set(list.filter(function(r){return r.nodeType===1}));var out=[];set.forEach(function(r){for(var p=r.parentElement;p;p=p.parentElement)if(set.has(p))return;out.push(r)});return out}
var mo=new MutationObserver(function(recs){if(busy)return;var roots=[];
  recs.forEach(function(r){if(r.type==='childList'){var t=r.target;if(t&&t.nodeType===1&&t.closest&&t.closest('svg'))return;
      for(var i=0;i<r.addedNodes.length;i++){var a=r.addedNodes[i];if(a.nodeType===1&&a.id!=='v345a-css')roots.push(a);else if(a.nodeType===3&&t.nodeType===1)roots.push(t)}}
    else if(r.type==='attributes'&&r.target.nodeType===1)roots.push(r.target)});
  if(roots.length)trata(topo(roots))});
function liga(){css();trata([document.body]);mo.observe(document.body,{childList:true,subtree:true,attributes:true,attributeFilter:['class']})}
window.V345A={ms:0,max:0,n:0,els:0,tn:0,tc:0,contraste:contraste,nobreak:nobreak};
if(document.body)liga();else document.addEventListener('DOMContentLoaded',liga);
})();
