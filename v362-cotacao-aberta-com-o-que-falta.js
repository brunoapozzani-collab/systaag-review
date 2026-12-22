/* v362 · "CRIAR COTAÇÃO DO QUE FALTA" NUNCA ABRE UMA COTAÇÃO SEM O QUE FALTA (auditoria 22/12, camada 13 — jornada TAAG)
   Na jornada: proposta 344034 vendida com 5 SIG-L8 + 3 NSC 222 sem nenhuma peça livre. A venda abriu sozinha uma cotação
   só com a caixa de cabo. Em Obras & Compras o comprador clicou "Criar cotação do que falta" e o sistema abriu essa
   cotação ("esta venda já tem uma cotação aberta — abrimos ela") — sem nenhuma das 8 peças que faltavam. Quem aprovasse
   aquela cotação achando que comprou o que faltava deixaria a obra sem os equipamentos.
   Regra mantida (uma compra só por venda): se já existe cotação aberta para a venda, o que ainda falta ENTRA NELA
   (nos itens e em cada orçamento, ao custo do produto) antes de abrir; a tela avisa quantas peças entraram. */
(function(){
  if(window.__v362cotfalta)return;window.__v362cotfalta=true;
  if(typeof window.cotarFaltantes!=='function'||typeof S==='undefined')return;
  var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
  var _cf=window.cotarFaltantes;
  window.cotarFaltantes=function(pr){
    try{
      var aberta=(S.db.pedidos||[]).filter(function(p){return p.estado==='cotacao'&&(p.proposta_id===pr||p.proposta_origem===pr)});
      var pd=aberta[aberta.length-1];
      if(pd){
        var rows=T(function(){return Q.porProposta(pr).rows},[]);
        var nela={};(pd.itens||[]).forEach(function(i){nela[i.produto_id]=(nela[i.produto_id]||0)+(+i.qtd||0)});
        var add=[];
        rows.forEach(function(r){var f=(+r.falta||0)-(nela[r.pid]||0);if(f>0)add.push({pid:r.pid,qtd:f})});
        if(add.length){
          var dest={tipo:'proposta',proposta_id:pr};var n=0;
          add.forEach(function(a){
            var custo=T(function(){return +get('produtos',a.pid).custo||0},0);
            (pd.itens=pd.itens||[]).push({produto_id:a.pid,qtd:a.qtd,custo:custo,destino:dest});
            (pd.orcamentos||[]).forEach(function(o){(o.itens=o.itens||[]).push({id:uid('it'),produto_id:a.pid,qtd:a.qtd,preco:custo,destino:dest})});
            n+=a.qtd});
          put('pedidos',pd,'o que falta entrou na cotação aberta');
          T(function(){toast(n+' peça(s) que faltavam entraram na cotação aberta desta venda — confira os orçamentos.')});
        }
      }
    }catch(e){}
    return _cf.apply(this,arguments);
  };
  window.V362COTFALTA=true;
})();
