/* v346 · PORTA SEM ACESSO (auditoria camada 30d, 21/12/2026)
   Na base real, cada perfil via links nas próprias telas que levavam a uma tela que ele não pode abrir
   (ex.: Izaque em Cotações → "ver no Financeiro"; o Técnico na Ajuda → 13 telas da Operação).
   Clicar levava a "Sem acesso" ou de volta ao Início: uma porta morta.
   Agora, depois de cada tela desenhada, todo link para uma tela que a pessoa não pode abrir vira texto
   (o número e as palavras continuam lá) com a explicação ao passar o mouse. O Gestor continua vendo tudo. */
(function(){
  if(window.__v346porta)return;window.__v346porta=true;
  function pode(k){
    if(!k||k==='home')return true;
    try{if(k==='equipe')return !!(window.QUEM&&QUEM.isGestor())}catch(e){}
    try{return UQ.nivel(k)>=1}catch(e){return true}
  }
  function apaga(){
    try{
      var m=document.getElementById('main');if(!m||!window.UQ)return;
      var as=m.querySelectorAll('a[href^="#/"]');
      for(var i=0;i<as.length;i++){
        var a=as[i];var k=(a.getAttribute('href')||'').slice(2).split(/[/?]/)[0];
        if(pode(k))continue;
        var s=document.createElement('span');
        s.className=(a.className||'')+' v346-sem-porta';
        s.innerHTML=a.innerHTML;
        if(a.getAttribute('style'))s.setAttribute('style',a.getAttribute('style'));
        s.style.cursor='default';
        s.title='Esta tela não faz parte do seu acesso. Peça ao gestor se precisar.';
        s.setAttribute('data-v346',k);
        a.parentNode.replaceChild(s,a);
      }
    }catch(e){}
  }
  window.V346PORTA={apaga:apaga,pode:pode};
  var _rm=window.renderMain;
  if(typeof _rm==='function'){
    window.renderMain=function(){var r=_rm.apply(this,arguments);apaga();try{setTimeout(apaga,0)}catch(e){}return r};
  }
  /* telas que se redesenham sozinhas depois (abas, filtros) */
  try{new MutationObserver(function(){if(window.__v346t)return;window.__v346t=setTimeout(function(){window.__v346t=0;apaga()},60)})
    .observe(document.getElementById('main')||document.body,{childList:true,subtree:true})}catch(e){}
})();
