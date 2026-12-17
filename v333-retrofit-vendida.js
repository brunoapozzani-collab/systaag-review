/* =====================================================================================================
   v333 · PROPOSTA 13412 (LEONARDO E BARBARA — RETROFIT) VOLTA A "VENDIDA" (Bruno, 17/12/2026, 15:35: "vendida")
   O que aconteceu: a 13412 está na METAS 2026 (São Paulo, linha 72) — vendida em 22/10/2026, R$ 35.545. Ela morava na obra
   ARBO 1036; quando o Painel de Controle cancelou essa obra (30/11, revisão de obras v262), a regra marcou as propostas
   abertas dela como "perdida" — motivo "Obra cancelada (Painel de Controle)". A própria obra guardou o "antes": vendida.
   A v332 deu ao Retrofit a obra própria "LG - Leonardo Galvão (Retrofit)" (em andamento). O Bruno confirmou: vendida.
   O que faz (UMA vez por base, nunca no treino, depois da v332): devolve a 13412 a "vendida" e tira o motivo da perda.
   Nada mais muda: data da venda, valor, financeiro (histórico da METAS, não é "venda a confirmar") e aprovação ficam como
   estavam — o mesmo formato das outras 60 vendidas da METAS. A 13240 (a obra ARBO original, cancelada) NÃO é mexida.
   Desfazer: V333.desfazer() devolve o estado e o motivo que a proposta tinha antes. */
(function(){
'use strict';
if(window.__v333retrofit)return;window.__v333retrofit=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
function aplica(){try{
  if(treino()||typeof S==='undefined'||!S||!S.db)return true;
  if(S.db.__v333retrofit)return true;
  if(!S.db.__v332ajustes)return false; /* espera a v332 dar a obra própria ao Retrofit */
  const p=(S.db.propostas||[]).find(x=>x&&String(x.numero||'')==='13412');
  const reg={em:new Date().toISOString()};
  if(!p){reg.pulado='proposta 13412 não encontrada'}
  else if(p.estado!=='perdida'){reg.pulado='a 13412 já não está perdida (está "'+p.estado+'") — nada mudou'}
  else{const o=T(()=>(S.db.obras||[]).find(x=>x.id===p.obra_id),null);
    if(!o||/cancel/i.test(String(o.situacao||''))){reg.pulado='a 13412 ainda está numa obra cancelada — nada mudou'}
    else{reg.antes={id:p.id,estado:p.estado,motivo_perda:p.motivo_perda==null?null:p.motivo_perda};
      p.estado='vendida';delete p.motivo_perda;
      if(typeof put==='function')T(()=>put('propostas',p,'Retrofit 13412 volta a vendida (Bruno, 17/12) — tinha virado perdida pelo cancelamento da obra ARBO'),null);
      T(()=>log('propostas',p.id,'v333: 13412 voltou a vendida (estava perdida por "Obra cancelada (Painel de Controle)"); obra própria '+o.id));
      reg.feito='13412 → vendida (obra '+o.id+')'}}
  S.db.__v333retrofit=reg;T(()=>save());console.info('v333',reg);T(()=>renderMain());return true;
}catch(e){console.error('v333',e);return true}}
window.V333={aplica,desfazer(){const m=S.db.__v333retrofit;if(!m||!m.antes)return false;const p=(S.db.propostas||[]).find(x=>x.id===m.antes.id);if(!p)return false;
  p.estado=m.antes.estado;if(m.antes.motivo_perda!=null)p.motivo_perda=m.antes.motivo_perda;m.desfeito=new Date().toISOString();delete m.antes;T(()=>save());T(()=>renderMain());return true}};
function tenta(){let n=0;const t=setInterval(()=>{if(aplica()||++n>60)clearInterval(t)},1000)}
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(tenta,4000);
else if(window.__v172pronto)setTimeout(tenta,2500);
else window.addEventListener('v172-pronta',()=>setTimeout(tenta,2500),{once:true});
})();
