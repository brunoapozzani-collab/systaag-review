/* v364 · VENDA CONCLUÍDA CONTINUA MOSTRANDO O QUE FOI ENTREGUE (auditoria 22/12, camada 13 — jornada Focal)
   Na jornada: pedido da loja Focal (1 HUB16 + 2 SIG-L8, retirada na loja), separado e despachado → venda CONCLUÍDA.
   Em Obras & Compras › Proposta a conta virou "0 itens vendidos = 0 no cliente + 0 separado + 0 pendente": as 3 peças
   entregues sumiram da própria proposta, porque a demanda (Q) só olha vendas em aberto (vendida / em obra).
   A demanda continua igual (venda concluída não pede compra nenhuma). Só a página da proposta passa a ler o que foi
   vendido e o que saiu: para uma venda concluída, cada produto vendido aparece com o que já está no cliente,
   e a conta fecha (3 vendidos = 3 no cliente + 0 + 0). Só nessa página: os totais das outras telas não mudam. */
(function(){
  if(window.__v364concl)return;window.__v364concl=true;
  if(typeof Q==='undefined'||typeof Q.porProposta!=='function')return;
  var _pp=Q.porProposta;
  Q.porProposta=function(pr){
    var r=_pp.apply(this,arguments);
    try{
      if(window.__v364tela===pr&&r&&Array.isArray(r.rows)&&!r.rows.length){
        var p=get('propostas',pr);
        if(p&&p.estado==='concluida'){
          var by={};blocosDe(p).forEach(function(b){(b.itens||[]).forEach(function(l){var pid=l.substituto||l.produto_id;if(pid)by[pid]=(by[pid]||0)+(+l.qtd||0)})});
          var rows=Object.keys(by).map(function(pid){
            var ent=(S.db.unidades||[]).filter(function(u){return u.proposta_id===pr&&u.produto_id===pid&&(u.estado==='entregue'||u.fora==='cliente')}).length;
            return {pr:pr,pid:pid,qtd:by[pid],need:null,ent:Math.min(ent,by[pid]),alo:0,rsv:0,ag:0,falta:0,concluida:true};
          });
          var t=function(k){return rows.reduce(function(a,x){return a+(+x[k]||0)},0)};
          return {rows:rows,req:t('qtd'),ent:t('ent'),alo:0,rsv:0,ag:0,falta:0,concluida:true};
        }
      }
    }catch(e){}
    return r;
  };
  /* só a página da própria proposta muda: totais e listas das outras telas continuam lendo a demanda como antes */
  var _sc=SCREENS.ocprop;
  if(typeof _sc==='function'){SCREENS.ocprop=function(id){var ant=window.__v364tela;window.__v364tela=id;try{return _sc.apply(this,arguments)}finally{window.__v364tela=ant}}}
  window.V364CONCL=true;
})();
