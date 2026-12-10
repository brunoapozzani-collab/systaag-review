/* ======== v299 · MARGEM MÍNIMA ÚNICA (auditoria macro, 09/12/2026) ========
   Ruling (Bruno, 09/12/2026): a proposal is GREEN when its margin AFTER the
   negotiation discount is >= margem_final (30%). Before the discount the target is
   margem_final + margem_fator_desc × discount (35% for 10%, 32,5% for 5%) — that is
   the existing margemAlvo(p) on the proposal screen.

   Before this layer, four settings each held a separate "minimum margin":
     S.db.params.margem_final      30  proposal screen (after discount)
     S.db.params.fin.margemMin     15  Início profitability colours, obra alerts, commission lock
     S.db.params.fin.margemMinima  30  Diretoria "vendas abaixo da margem mínima"
     S.db.regras.margem_alvo       30  approval needed to confirm a sale below it
   NOT unified on purpose: S.db.regras.margem_min (commission lock, 15%) — it measures the margin AFTER the
   commissions, so tying it to 30% would hold the commission of sales sitting right at target. Pending Bruno's ruling.
   Now there is ONE number for green: S.db.params.margem_final. The other three always mirror it.
   An edit made on any of the old fields (Parâmetros, Diretoria) is taken as an edit of
   the single number and copied to all four places, so every screen says the same thing.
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
      var vals={final:num(P.margem_final),min:num(P.fin.margemMin),minima:num(P.fin.margemMinima),alvoVenda:num(R.margem_alvo)};
      var alvo=vals.final;
      if(last!=null){ /* a field that moved away from the last synced value is the user's edit */
        ['min','minima','alvoVenda','final'].forEach(function(k){if(vals[k]!=null&&vals[k]!==last)alvo=vals[k]});
      }
      if(alvo==null)alvo=30;
      var mudou=P.margem_final!==alvo||P.fin.margemMin!==alvo||P.fin.margemMinima!==alvo||R.margem_alvo!==alvo;
      P.margem_final=alvo;P.fin.margemMin=alvo;P.fin.margemMinima=alvo;R.margem_alvo=alvo;last=alvo;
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
