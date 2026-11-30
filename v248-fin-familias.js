/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v909) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v909 · A LISTA DA THAÍS EM TODO O FINANCEIRO (20/11/2026)
   As famílias do plano de contas (Cód. Despesa da planilha: 102 Imposto … 504 Pró-Labore TAAG) passam a ser
   o "tipo" de cada lançamento: coluna Tipo · código, filtro "Família" e o Fluxo de caixa usam a mesma lista. */
(function(){
'use strict';
if(window.__v909)return; window.__v909=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const FAMS=window.FAM909||[];
const FAMN=Object.fromEntries(FAMS);
const ROT=k=>k==='100'?'x · Receita Serviços/Produtos':k+' · '+(FAMN[k]||'');
const V=window.V909={};
V.familia=l=>{ if(!l)return ''; if(l.tipo==='transferencia')return 'Transferência'; const c=String(l.cdc||'').trim().slice(0,3);
  if(c==='100')return ROT('100'); if(FAMN[c])return ROT(c); return 'Sem código'; };
const instala=()=>{ const FIL=window.FIL; if(!FIL||FIL.__v909)return !!FIL; FIL.__v909=true;
  FIL.TIPOS=[ROT('100'),...FAMS.filter(([k])=>k!=='204').map(([k])=>ROT(k)),'Transferência','Sem código'];
  FIL.tipoDesp=V.familia;
  const _pl=FIL.plano; FIL.plano=()=>{ const P=T_(()=>FST.plano,[])||[]; return [['100.1','x · Receita Serviços/Produtos'],...FAMS.map(([k,n])=>[k,k+' · '+n+' (família inteira)']),...P.filter(p=>String(p.code).includes('.')&&!/^100/.test(p.code)).map(p=>[p.code,p.code+' · '+p.nome])]; };
  return true; };
if(!instala()){ let n=0; const t=setInterval(()=>{ if(instala()||++n>60)clearInterval(t); },250); }
/* clique numa família do Fluxo de caixa → Lançamentos já filtrado nela, este ano */
V.abrirFam=k=>{ T_(()=>{ LX.f.tdesp=k==='semcod'?'Sem código':k==='fixosEst'?'':ROT(k); LX.f.tipo=k==='fixosEst'?'':'saida'; LX.f.uni=''; }); T_(()=>LX.per('ano')); location.hash='#/finlanc'; };
})();
