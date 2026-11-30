/* v248 · FINANCEIRO RÁPIDO (o v904 da cópia de teste, 20/11/2026)
   Par da mudança no getter FST.lancamentos (index.html): a lista dos lançamentos fica guardada enquanto nada muda.
   Toda gravação (save / put / del) invalida a lista guardada, para nenhuma tela ler número velho. */
(function(){
'use strict';
const bump=()=>{window.__finVer=(window.__finVer||0)+1; if(window.FST)FST.__m=null;};
['save','put','del'].forEach(n=>{ try{ const f=window[n]; if(typeof f!=='function'||f.__v904)return; const g=function(){ bump(); const r=f.apply(this,arguments); bump(); return r; }; Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}}); g.__v904=1; window[n]=g; }catch(e){} });
})();
