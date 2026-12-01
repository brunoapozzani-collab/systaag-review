/* v268 · METAS 2026 REVISADAS (Bruno, 01/12/2026)
   Fonte: "Planejamento de Vendas 2026 — a meta por divisão, frente ao histórico real da TAAG" (Renata Campos, PDF
   VENDAS-METAS_2026-GRUPO_TAAG). O Bruno: "the goal changed and the goal in SYSTAAG was wrong" — vale a META PROPOSTA
   por divisão do PDF (slide "Meta por divisão: original vs. proposta"):
     SP 28.200.000 · RJ 4.100.000 · Acústica 520.000 · Focal 1.200.000 · Pós-venda 2.000.000 = Grupo TAAG 36.020.000
   (antes no sistema: SP 33M · RJ 5M · Acústica 5M · Focal 5M · Pós-venda 3M = 51M).
   Um lugar só: grava em S.db.metas (a Base › Regras & metas) — Início, Gestão, Propostas e Pós-venda leem dali.
   Aplica UMA vez por base (marca metas._v268, que sobe para a nuvem junto); com nuvem, só depois da primeira leitura dela,
   senão a cópia da nuvem passaria por cima. Guarda o "antes" em metas._v268_antes. Nunca roda no Modo treino. */
(function(){
'use strict';
if(window.__v268)return;window.__v268=true;
const NOVAS={taag_sp:28200000,taag_rj:4100000,acustica:520000,focal:1200000,posvenda:2000000};
const ORIGEM='Planejamento de Vendas 2026 (Renata Campos) — meta proposta por divisão, R$ 36.020.000';
const treino=()=>{try{return !!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1'}catch(e){return false}};
function recalc(){const m=S.db.metas;m.taag_sp=+m.taag_sp||0;m.taag_rj=+m.taag_rj||0;m.taag=m.taag_sp+m.taag_rj;
  m.empresa=m.taag+(+m.acustica||0)+(+m.focal||0)+(+m.posvenda||0);S.db.meta=S.db.meta||{};S.db.meta.valor=m.empresa}
function aplica(){try{
  if(treino()||typeof S==='undefined'||!S.db)return;
  const m=S.db.metas=S.db.metas||{};if(m._v268)return;
  m._v268_antes={taag_sp:+m.taag_sp||0,taag_rj:+m.taag_rj||0,acustica:+m.acustica||0,focal:+m.focal||0,posvenda:+m.posvenda||0,empresa:+m.empresa||0};
  Object.assign(m,NOVAS);m.ano=2026;S.db.meta=S.db.meta||{};S.db.meta.ano=2026;
  m.fonte=ORIGEM;m._v268={em:new Date().toISOString()};recalc();
  try{log('metas','v268','Metas 2026 revisadas ('+ORIGEM+'): SP 28,2M · RJ 4,1M · Acústica 520 mil · Focal 1,2M · Pós-venda 2,0M = 36,02M (antes 51M)')}catch(e){}
  try{save()}catch(e){console.error('v268 save',e)}
  console.info('v268: metas 2026 revisadas →',m.empresa);
  try{renderMain()}catch(e){}
}catch(e){console.error('v268',e)}}
window.V268={NOVAS,aplica,desfazer(){const m=S.db.metas,a=m&&m._v268_antes;if(!a)return false;Object.assign(m,a);delete m._v268_antes;m._v268={desfeito:new Date().toISOString()};recalc();try{save()}catch(e){}try{renderMain()}catch(e){}return true}};
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url){setTimeout(aplica,2500)}
else if(window.__v172pronto)setTimeout(aplica,600);
else window.addEventListener('v172-pronta',()=>setTimeout(aplica,600),{once:true});
})();
