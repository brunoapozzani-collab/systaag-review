/* v363 · ROLO RECEBIDO NÃO PASSA DO QUE FOI PEDIDO (auditoria 22/12, camada 13 — jornada TAAG)
   Na jornada: a venda pedia 1 m de cabo; a cotação comprou 1 m a R$ 850 (total aprovado R$ 850). Na entrada chegou um rolo
   de 305 m e o sistema aceitou sem dizer nada — e a conta a pagar do fornecedor nasceu com R$ 259.250 (305 × R$ 850),
   305 vezes o valor aprovado. Para peças contáveis o recebimento já recusa ("chegaram X mas só Y estão pendentes");
   para rolos não havia essa trava.
   Agora o rolo segue a mesma regra: se a metragem que chegou passa do que está pendente no pedido, nada é recebido e a
   tela diz quanto chegou, quanto foi pedido e o que fazer (corrigir a quantidade na cotação antes de dar entrada). */
(function(){
  if(window.__v363rolo)return;window.__v363rolo=true;
  if(typeof A==='undefined'||typeof A.receberPedido!=='function')return;
  var _rp=A.receberPedido;
  var fmt=function(n){try{return (+n).toLocaleString('pt-BR',{maximumFractionDigits:2})}catch(e){return String(n)}};
  A.receberPedido=function(pdid,pay){
    var p=(S.db.pedidos||[]).find(function(x){return x.id===pdid});
    var rows=((pay&&pay.rows)||[]).filter(function(r){return r&&r.tipo==='rolo'&&!r.naoChegou&&+r.metros>0});
    if(p&&rows.length&&typeof CQ!=='undefined'&&typeof CQ.linhas==='function'){
      var lin=[];try{lin=CQ.linhas(p)||[]}catch(e){}
      var soma={};rows.forEach(function(r){soma[r.pid]=(soma[r.pid]||0)+(+r.metros||0)});
      var err=[];
      Object.keys(soma).forEach(function(pid){
        var l=lin.find(function(x){return x.produto_id===pid});if(!l)return;
        var pend=+l.pend;if(!(pend>=0))return;
        if(soma[pid]>pend+1e-9){
          var nome=pid;try{nome=(get('produtos',pid)||{}).nome||pid}catch(e){}
          err.push(nome+': chegaram '+fmt(soma[pid])+' m mas o pedido tem só '+fmt(pend)+' m pendente(s) — corrija a quantidade na cotação (o custo é por metro) antes de dar entrada');
        }
      });
      if(err.length){var E=typeof RuleError==='function'?RuleError:Error;throw new E('Nada foi recebido. '+err.join(' · '))}
    }
    return _rp.apply(this,arguments);
  };
  window.V363ROLO=true;
})();
