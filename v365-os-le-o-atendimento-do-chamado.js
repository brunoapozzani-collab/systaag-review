/* v365 · O CHAMADO LEVA AS HORAS DO ATENDIMENTO PARA O "FECHAR OS" (auditoria 22/12, camada 13 — jornada TAAG Care)
   Na jornada: Chamados › Abrir chamado (garantia) → Agendar atendimento (Bruno Gomes do Amaral) → Field Service:
   check-in 09:00, check-out 12:30 → relatório enviado → o chamado fica "concluído".
   Ao abrir "Fechar OS" (Ver OS), a caixa dizia "Horas: nenhum apontamento ainda" e Garantia "R$ 0,00 de custo":
   as 3,5 h do técnico sumiam, e a DRE do mês não via a visita.
   Causa: o Fechar OS procura o atendimento pela proposta AT gravada na OS (at_proposta_id); a tela Chamados liga
   a OS ao atendimento por outro campo (atendimento_id) e nunca grava a proposta AT na OS.
   Conserto (só leitura, nada é regravado): quando a OS não tem at_proposta_id mas tem atendimento_id, o Fechar OS
   usa a proposta AT desse atendimento — as horas do check-in/check-out e o custo do técnico aparecem na caixa,
   e a página da obra recalcula a garantia pela mesma conta que foi para o livro e a DRE (R$ 210,00 nos dois). */
(function(){
  if(window.__v365osat)return;window.__v365osat=true;
  function liga(){
    if(typeof FPV!=='object'||!FPV||typeof FPV.atDaOS!=='function')return false;
    if(FPV.atDaOS.__v365)return true;
    var orig=FPV.atDaOS;
    var f=function(os){
      var r=orig.apply(this,arguments);
      if(r||!os||os.at_proposta_id||!os.atendimento_id)return r;
      try{
        var c=((S.db&&S.db.at_atendimentos)||[]).find(function(x){return x&&x.id===os.atendimento_id});
        if(!c||!c.proposal_id)return r;
        return orig.call(this,Object.assign({},os,{at_proposta_id:c.proposal_id}));
      }catch(e){return r}
    };
    f.__v365=true;FPV.atDaOS=f;
    /* o custo de uma OS já fechada é recalculado pela obra (Resultado da obra · "TAAG Care em garantia"): ele também
       precisa achar o atendimento — senão a obra mostrava R$ 472,50 (3,5 h × custo-hora) e o livro e a DRE R$ 210,00 */
    if(typeof FPV.custoDoFecho==='function'&&!FPV.custoDoFecho.__v365){
      var oc=FPV.custoDoFecho;
      var g=function(rec){
        try{
          if(rec&&!rec.at_proposta_id&&rec.mo_fonte==='FSR do atendimento (techCost)'){
            var os=get('os',rec.os_id),at=os&&f(os);
            if(at)return oc.call(this,Object.assign({},rec,{at_proposta_id:at.id}));
          }
        }catch(e){}
        return oc.apply(this,arguments);
      };
      g.__v365=true;FPV.custoDoFecho=g;
    }
    return true;
  }
  if(!liga()){var n=0,t=setInterval(function(){if(liga()||++n>120)clearInterval(t)},500)}
  window.V365OSAT=true;
})();
