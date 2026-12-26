/* =====================================================================================================
   v240 · DATAS NO JEITO DO BRASIL, NO SISTEMA INTEIRO (Bruno, 29/11/2026)
   Bruno: “The dates are in the wrong format… day, month, year (brazilian calendar way)”. Na tela apareciam três jeitos:
   2026-11-29 (como a data é guardada), 11/29/2026 (campo de data do navegador em inglês) e 29/11/2026.
   A data continua GUARDADA como sempre (aaaa-mm-dd — contas, filtros e ordenação dependem disso). O que muda é só o que se LÊ:
   1 · todo texto na tela que tenha aaaa-mm-dd (com ou sem hora) aparece dd/mm/aaaa; aaaa-mm aparece mm/aaaa. Vale para
       qualquer tela, de hoje e futura, porque é feito num lugar só, na hora em que o texto chega à tela;
   2 · os campos de data (calendário) mostram dd/mm/aaaa mesmo com o navegador em inglês; o valor do campo não muda;
   3 · datas e números formatados “no idioma do navegador” passam a sair em pt-BR mesmo num navegador em inglês.
   Não mexe em campos de digitar, nem no que é gravado, nem em arquivos exportados a partir dos dados.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v240d)return;window.__v240d=true;
/* 3 · idioma padrão = pt-BR quando o código não diz qual */
try{
  const BR='pt-BR';
  ['toLocaleDateString','toLocaleTimeString','toLocaleString'].forEach(k=>{const o=Date.prototype[k];Date.prototype[k]=function(l,op){return o.call(this,l===undefined?BR:l,op)}});
  /* 26/12 (velocidade): o formatador é montado uma vez por idioma+opções — é o mesmo que o navegador monta a cada chamada */
  const on=Number.prototype.toLocaleString,NF=Intl.NumberFormat,FM=new Map();Number.prototype.toLocaleString=function(l,op){if(l===undefined)l=BR;
    if(typeof this.valueOf()!=='number'||typeof l!=='string'||(op!=null&&(typeof op!=='object'||Object.values(op).some(v=>v!==null&&typeof v==='object'))))return on.call(this,l,op);
    let k=l;if(op)for(const x in op)k+='|'+x+':'+typeof op[x]+op[x];let f=FM.get(k);if(!f){if(FM.size>200)return on.call(this,l,op);f=new NF(l,op||undefined);FM.set(k,f)}return f.format(this.valueOf())};
  ['DateTimeFormat','NumberFormat'].forEach(k=>{const O=Intl[k];const W=function(l,op){return new O(l===undefined?BR:l,op)};W.prototype=O.prototype;W.supportedLocalesOf=O.supportedLocalesOf.bind(O);Intl[k]=W});
}catch(e){}
/* 1 · texto: aaaa-mm-dd[ hh:mm[:ss]] → dd/mm/aaaa[ hh:mm] ; aaaa-mm → mm/aaaa */
const RD=/(^|[^\d\/.-])((?:19|20)\d{2})-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])(?:[T ]([01]\d|2[0-3]):([0-5]\d)(?::[0-5]\d(?:\.\d+)?)?Z?)?(?![\d-])/g;
const RM=/(^|[^\d\/.-])(20\d{2})-(0[1-9]|1[0-2])(?![\d-])/g;
function br(t){if(t.indexOf('-')<0)return t;return t.replace(RD,(m,a,y,mo,d,h,mi)=>a+d+'/'+mo+'/'+y+(h?' '+h+':'+mi:'')).replace(RM,(m,a,y,mo)=>a+mo+'/'+y)}
window.dataBR=s=>br(String(s==null?'':s));
const FORA={SCRIPT:1,STYLE:1,TEXTAREA:1,CODE:1,PRE:1,NOSCRIPT:1};
function texto(n){const v=n.nodeValue;if(!v||v.length<7||v.indexOf('-')<0)return;const p=n.parentNode;if(!p||FORA[p.nodeName]||(p.closest&&p.closest('[contenteditable],[data-iso]')))return;const x=br(v);if(x!==v)n.nodeValue=x}
/* 2 · campos de data */
const fmt=(v,tipo)=>{if(!v)return tipo==='month'?'mm/aaaa':'dd/mm/aaaa';const m=String(v).match(/^(\d{4})-(\d{2})(?:-(\d{2}))?/);return m?(m[3]?m[3]+'/':'')+m[2]+'/'+m[1]:v};
function campo(e){if(e.type!=='date'&&e.type!=='month')return;const t=fmt(e.value,e.type);if(e.getAttribute('data-br')!==t)e.setAttribute('data-br',t);e.classList.toggle('v240vazio',!e.value)}
function varre(root){if(!root)return;if(root.nodeType===3){texto(root);return}if(root.nodeType!==1||FORA[root.nodeName])return;
  if(root.nodeName==='INPUT'){campo(root);return}
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);let n;const l=[];while((n=w.nextNode()))l.push(n);l.forEach(texto);
  root.querySelectorAll('input[type=date],input[type=month]').forEach(campo)}
function liga(){
  const st=document.createElement('style');st.textContent=
   'input[type=date],input[type=month]{position:relative}'+
   'input[type=date]::-webkit-datetime-edit,input[type=month]::-webkit-datetime-edit{color:transparent!important;-webkit-text-fill-color:transparent}'+
   'input[type=date]::-webkit-datetime-edit-fields-wrapper,input[type=month]::-webkit-datetime-edit-fields-wrapper{opacity:0}'+
   'input[type=date]::before,input[type=month]::before{content:attr(data-br);position:absolute;left:.75em;top:50%;transform:translateY(-50%);pointer-events:none;color:inherit;white-space:nowrap;font:inherit}'+
   'input.form-control-sm[type=date]::before,input.form-control-sm[type=month]::before{left:.55em}'+
   'input.v240vazio::before{opacity:.5}';
  (document.head||document.documentElement).appendChild(st);
  varre(document.body);
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')texto(m.target);else if(m.type==='attributes')campo(m.target);else m.addedNodes.forEach(varre)}})
    .observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:['value']});
  const ev=e=>{const t=e.target;if(t&&t.nodeName==='INPUT')campo(t)};
  document.addEventListener('input',ev,true);document.addEventListener('change',ev,true);
  /* o valor posto por código (el.value = …) não avisa ninguém: confere os campos visíveis de vez em quando */
  setInterval(()=>{document.querySelectorAll('input[type=date],input[type=month]').forEach(campo)},700);
  /* clique no campo abre o calendário (o texto mostrado é o nosso, dd/mm/aaaa) */
  document.addEventListener('click',e=>{const t=e.target;if(t&&t.nodeName==='INPUT'&&(t.type==='date'||t.type==='month')&&!t.disabled&&!t.readOnly){try{t.showPicker()}catch(x){}}},true);
}
/* a página pode ser escrita por inteiro pela porta de entrada (loader): espera o corpo existir, do jeito que for */
(function espera(){if(document.body)liga();else setTimeout(espera,30)})();
})();
