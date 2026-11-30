/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v910) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v910 · O PLANO DE CONTAS É O DA THAÍS (21/11/2026, pedido do Bruno)
   · o plano do sistema passa a ser exatamente a aba "PLANO DE CONTAS" da planilha dela (204 códigos, nomes dela);
     receita = "x · Receita Serviços/Produtos" (por dentro continua 100.1, que o motor usa)
   · sai a família 204 que o sistema tinha inventado: Uber/Hotel/Diárias → 201.4 · Terceiros → 201.5 · Frete → 201.2
     (o tipo da despesa de viagem fica guardado no campo "viagem", então o resultado da obra continua separando Uber, Hotel…)
   · os códigos "a confirmar com a Thaís" somem — a carga da planilha já os trocou (v901 › codThais) */
(function(){
'use strict';
if(window.__v910)return; window.__v910=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const PT=window.PLANO_THAIS||[]; const TK=window.TRAVEL_K||{}, TO=window.TRAVEL_OLD||{};
const REC='Receita Serviços/Produtos';
function novoPlano(old){
  const pm={}; (old||[]).forEach(p=>{ if(p&&p.code)pm[p.code]=p; });
  const base=(code)=>{ const f=code.split('.')[0]; const o=pm[code]||pm[f]||(old||[]).find(p=>String(p.code).startsWith(f+'.'))||{};
    const out={fixo:pm[code]?!!pm[code].fixo:false,eixo:o.eixo??null,dre:o.dre??null,dfc:o.dfc||'operacional'};
    if(f==='701'){out.dre=null;out.dfc='financiamento';}
    /* v913: linha da DRE pela família do plano da Thaís */
    if(f==='202'){out.dre='custos_servicos';}
    if(f==='201'&&code!=='201'){out.dre='custos_servicos';}
    if(f==='203'){out.dre='comerciais';}
    if(f==='311'){out.dre='comerciais';}
    if(code==='201.1'||code==='201.9'){out.dre=null;out.eixo=null;out.estoque=true;} /* compra de equipamento vai para o estoque; o custo entra na DRE pela saída para a obra (Bruno, 21/11) */
    return out; };
  const P=[{code:'100.1',nome:REC,...base('100.1'),dre:'receita_bruta',dfc:'operacional',fonte:'planilha Thaís (x)'}];
  PT.forEach(([code,nome])=>P.push({code,nome,...base(code),fonte:'planilha Thaís'}));
  return P;
}
const sig=pl=>(pl||[]).map(p=>p.code+'='+p.nome+'='+(p.dre||'')+'='+(p.eixo||'')).join('|');
function aplicaPlano(){
  const F=T_(()=>S.db.fin,null); if(!F||!PT.length)return false;
  const nv=novoPlano(F.plano); if(sig(F.plano)===sig(nv))return false;
  F.plano=nv; return true;
}
/* despesas de viagem antigas (204.x) → código da Thaís, guardando o tipo */
function remap(arr){ let n=0; (arr||[]).forEach(l=>{ if(!l)return; const c=String(l.cdc||'').trim(); const k=TO[c]; if(k&&TK[k]){ l.viagem=l.viagem||k; l.cdc=TK[k].cdc; n++; } }); return n; }
function remapAll(){
  let n=0; T_(()=>{ n+=remap(S.db.fin.lancamentos); n+=remap(S.db.lancamentos); n+=remap(S.db.fin.despAprov); n+=remap((S.db.fin.despAprov||[]).map(x=>x&&x.lanc));
    /* v248: as linhas do APONTAMENTO (registro da Operação) ficam como a Operação gravou — a cópia de teste trocava o código pelo tipo
       (“hotel”) e a tela do apontamento da obra, que aqui continua existindo, deixava de abrir depois de salvar (ia para o Financeiro) */ });
  return n;
}
function tudo(){ const a=aplicaPlano(), n=remapAll(); if(a||n){ window.__finVer=(window.__finVer||0)+1; T_(()=>{ if(window.FST)FST.__m=null; }); } return a||n; }
window.V910={tudo,novoPlano};
const go=()=>{ if(tudo()){ T_(()=>save()); T_(()=>renderMain()); } };
go(); let k=0; const t=setInterval(()=>{ go(); if(++k>40)clearInterval(t); },1500);
/* o que nascer depois com 204.x (algum caminho antigo) é trocado antes de gravar */
T_(()=>{ const _s=window.save; if(typeof _s==='function'&&!_s.__v910){ const w=function(){ T_(remapAll); return _s.apply(this,arguments); }; w.__v910=true; window.save=w; } });
})();
