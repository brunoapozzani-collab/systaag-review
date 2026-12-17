/* =====================================================================================================
   v334 · METRAGEM DOS ROLOS DO INVENTÁRIO DE 02/11 (Bruno, 17/12/2026)
   Até aqui essa correção morava no v141-rolos.js, que NUNCA rodou: dividia a trava window.__v141 com o v141-tabela.js
   (achado pela auditoria, camada 28). Bruno autorizou reescrever os rolos "desde que a auditoria passe".
   Só a parte dos rolos sobrevive aqui; as outras partes do v141-rolos já não tinham o que fazer na base real
   (séries já certas, showroom já livre, sem unidades de demonstração; os links da tabela do Estoque já funcionam).
   Regra: rolo (produto medido) do inventário de 02/11 que entrou com 1 m (o arquivo dizia "1 cx", sem metros) recebe a
   metragem do nome do produto (ex.: "… 300mts" → 300 m), com registro no histórico do rolo. Só mexe em quem está em 1 m.
   Base real em 17/12/2026: 3 rolos (ROLO-C1196-1/2/3, CAT-6e 300 m). Desfazer: .github/desfazer/v334-rolos-metragem-antes.csv
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v334rolos)return;window.__v334rolos=true;
if(typeof S==='undefined'||!S||!S.db)return;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
function corrige(){try{let n=0;
  (S.db.unidades||[]).forEach(u=>{if(!T_(()=>isMedido(u.produto_id),false))return;if(!/02\/11\/2026/.test(u.origem||''))return;
    const p=T_(()=>get('produtos',u.produto_id),null)||{};const m=String(p.nome||'').match(/(\d{2,4})\s*(m|mts|metros)\b/i);if(!m)return;const real=+m[1];
    if(+u.metros_ini===1&&+u.metros<=1&&real>1){u.metros=real;u.metros_ini=real;
      (u.hist=u.hist||[]).push({em:T_(()=>today(),''),por:'v334',tipo:'ajuste',titulo:'Metragem corrigida: 1 m → '+real+' m (o arquivo do inventário de 02/11 trazia "1 cx" sem metros; a metragem vem do nome do produto)'});
      T_(()=>{u.atualizadoEm=new Date().toISOString()});n++}});
  if(n){S.db._v334_rolos={em:T_(()=>today(),''),corrigidos:((S.db._v334_rolos||{}).corrigidos||0)+n};
    T_(()=>log('unidades','v334','Rolos do inventário de 02/11 com metragem corrigida: '+n));T_(()=>save());
    T_(()=>{if(['estoque','epainel','lugar'].includes(route().k))renderMain()})}
  return n}catch(e){console.error('v334 rolos',e);return 0}}
window.V334ROLOS={corrige};
corrige();document.addEventListener('DOMContentLoaded',()=>setTimeout(corrige,0));setTimeout(corrige,1500);
/* a base compartilhada chega depois: corrige de novo quando ela termina de chegar (só mexe em quem ainda está em 1 m) */
window.addEventListener('v172-pronta',()=>setTimeout(corrige,300));document.addEventListener('v172-pronta',()=>setTimeout(corrige,300));
})();
