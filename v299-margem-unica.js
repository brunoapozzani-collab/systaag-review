/* ======== v299 · MARGEM MÍNIMA ÚNICA (auditoria macro, 09/12/2026) ========
   Ruling (Bruno, 09/12/2026): a proposal is GREEN when its margin AFTER the
   negotiation discount is >= margem_final (30%). Before the discount the target is
   margem_final + margem_fator_desc × discount (35% for 10%, 32,5% for 5%) — that is
   the existing margemAlvo(p) on the proposal screen.

   What the code had (10/12/2026, after reading v123-partners RULE_ALIAS):
     · margem_final = params.fin.margemMinima = regras.margem_alvo  → already one value (30%) through aliases
     · params.fin.margemMin = regras.margem_min (15%)               → the COMMISSION LOCK (trava). The owner kept it (10/12).
     · But Início profitability colours, obra alerts and the Focal card used margemMin (15%) to decide GREEN.
   Fix: those readers now use margem_final (index.html obra alerts, v161 and v296 tiles). The lock keeps its own 15%.
   This layer keeps margem_final / margemMinima / margem_alvo equal even if a stale copy of the base arrives.
   Margins of sold work are already after the discount, so comparing them with
   margem_final flat is the same rule A. */
(function(){
  var last=null,lastDb=null;
  function num(v){v=+v;return isFinite(v)?v:null}
  function sync(){
    try{
      if(typeof S==='undefined'||!S||!S.db)return;
      if(S.db!==lastDb){last=null;lastDb=S.db;} /* base recarregada (nuvem/treino): margem_final manda */
      var P=S.db.params=S.db.params||{};P.fin=P.fin||{};var R=S.db.regras=S.db.regras||{};
      if(P.margem_final==null)P.margem_final=30;
      var vals={final:num(P.margem_final),minima:num(P.fin.margemMinima),alvoVenda:num(R.margem_alvo)};
      var alvo=vals.final;
      if(last!=null){ /* a field that moved away from the last synced value is the user's edit */
        ['minima','alvoVenda','final'].forEach(function(k){if(vals[k]!=null&&vals[k]!==last)alvo=vals[k]});
      }
      if(alvo==null)alvo=30;
      var mudou=P.margem_final!==alvo||P.fin.margemMinima!==alvo||R.margem_alvo!==alvo;
      P.margem_final=alvo;P.fin.margemMinima=alvo;R.margem_alvo=alvo;last=alvo;
      if(mudou&&typeof window.save==='function'){try{save()}catch(e){}}
    }catch(e){}
  }
  window.margemVerde=function(p){ /* single rule for any screen that needs it */
    var after=(typeof S!=='undefined'&&S.db&&S.db.params)?num(S.db.params.margem_final):null||30;
    return {aposDesconto:after/100,antesDoDesconto:(typeof window.margemAlvo==='function'?margemAlvo(p):after)/100};
  };
  sync();
  setInterval(sync,2000);
  document.addEventListener('change',function(){setTimeout(sync,50)},true);
})();
