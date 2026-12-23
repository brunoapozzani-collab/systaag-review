/* =====================================================================================================
   v369 · A PERGUNTA SEMPRE APARECE (22/12/2026 — achado ao construir o v360)
   O sistema troca confirm()/prompt() por um diálogo próprio, mas só para os botões cujo onclick tem um dos nomes de uma
   lista fixa (confirm, ask, bdDel, excluirCliente…). Um botão que chama uma função que, lá dentro, pergunta alguma coisa
   — e cujo nome não está na lista — NÃO FAZIA NADA: a pergunta não aparecia, a ação parava calada. Caso real: "Salvar"
   no painel de um título a pagar de compra sem obra (Financeiro › A pagar e receber).
   Agora: quando qualquer botão para por causa de uma pergunta que não pôde ser mostrada, a pergunta é mostrada (o mesmo
   diálogo do sistema) e, com a resposta, o botão roda de novo. Nada muda para os botões que já funcionavam.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v369pergunta)return;window.__v369pergunta=true;
var ultimo=null;                                   /* o último botão clicado: {el, ev} */
document.addEventListener('click',function(e){var el=e.target&&e.target.closest&&e.target.closest('[onclick]');if(el)ultimo={el:el,ev:e}},true);
var ehPergunta=function(x){return !!x&&typeof x==='object'&&(x.k==='confirm'||x.k==='prompt')&&'m' in x};
var NOMES=['confirm','askConfirm','prompt','ask'];
function roda(el,ev,respostas){
  var fila=respostas.slice(),orig={};
  NOMES.forEach(function(n){orig[n]=window[n];window[n]=function(){if(fila.length)return fila.shift();return orig[n].apply(this,arguments)}});
  var falta=null;
  try{new Function('event',el.getAttribute('onclick')||'').call(el,ev)}
  catch(x){if(ehPergunta(x))falta=x;else{try{console.error(x)}catch(e){}try{toast('Erro: '+(x&&x.message||x),true)}catch(e){}}}
  finally{NOMES.forEach(function(n){window[n]=orig[n]})}
  if(falta)mostra(el,ev,respostas,falta)}
function mostra(el,ev,respostas,p){
  var velho=document.getElementById('__dlg');if(velho)velho.remove();
  var esc=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
  var w=document.createElement('div');w.id='__dlg';w.setAttribute('data-v369','1');w.style.cssText='position:fixed;inset:0;background:rgba(0,0,0,.45);z-index:9999;display:flex;align-items:center;justify-content:center';
  w.innerHTML='<div class="card p-3" role="dialog" aria-modal="true" style="width:min(440px,92vw);box-shadow:0 20px 60px rgba(0,0,0,.4)"><div style="font-weight:600;white-space:pre-wrap;margin-bottom:10px">'+esc(p.m)+'</div>'+(p.k==='prompt'?'<input id="__dlg_in" class="form-control" aria-label="Resposta" value="'+esc(p.d)+'">':'')+'<div class="d-flex gap-2 justify-content-end mt-3"><button type="button" class="btn-soft" id="__dlg_no">Cancelar</button><button type="button" class="btn-apple" id="__dlg_ok">'+(p.k==='prompt'?'OK':'Confirmar')+'</button></div></div>';
  document.body.appendChild(w);
  var inp=w.querySelector('#__dlg_in');
  var ok=function(){var v=p.k==='prompt'?inp.value:true;w.remove();roda(el,ev,respostas.concat([v]))};
  var no=function(){w.remove();if(p.k==='confirm')roda(el,ev,respostas.concat([false]))};
  w.querySelector('#__dlg_ok').onclick=ok;w.querySelector('#__dlg_no').onclick=no;
  w.addEventListener('click',function(e){if(e.target===w)no()});
  if(inp){inp.focus();inp.select();inp.addEventListener('keydown',function(e){if(e.key==='Enter')ok();if(e.key==='Escape')no()})}else w.querySelector('#__dlg_ok').focus()}
/* a pergunta que ninguém mostrou chega aqui como erro não tratado do clique */
window.addEventListener('error',function(e){var x=e&&e.error;if(!ehPergunta(x)||!ultimo||!document.body.contains(ultimo.el))return;
  e.preventDefault();var u=ultimo;setTimeout(function(){mostra(u.el,u.ev,[],x)},0)});
})();
