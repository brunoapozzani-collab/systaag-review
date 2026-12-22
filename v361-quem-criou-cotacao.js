/* v361 · QUEM CRIOU A COTAÇÃO = QUEM ESTÁ LOGADO (auditoria 22/12, camada 13 — jornada TAAG)
   Na jornada da venda, o Financeiro aprovou a proposta e a cotação do que faltava nasceu sozinha — e a tela dizia
   "Criada por —". O mesmo acontecia nos botões "Criar cotação do que falta" (Obras & Compras) e "Criar cotação"
   (Reposição): cinco lugares criavam o pedido sem dizer quem.
   Regra (v10 da auditoria): "quem fez" nunca é literal nem vazio — é a pessoa logada, ou "sem login".
   Conserto na função, não na tela: todo pedido NOVO que entra na base sem criado_por recebe quem está logado.
   Pedidos antigos ficam como estão (o histórico não inventa autor). */
(function(){
  if(window.__v361quemcot)return;window.__v361quemcot=true;
  if(typeof put!=='function'||typeof S==='undefined')return;
  function quem(){
    try{var l=S.user||localStorage.getItem('systaag_quem');if(l)return l}catch(e){}
    return 'sem login';
  }
  var _put=put;
  put=function(t,row){
    try{
      if(t==='pedidos'&&row&&typeof row==='object'&&!row.criado_por&&!(row.id&&(S.db.pedidos||[]).some(function(p){return p.id===row.id}))){
        row=Object.assign({},row,{criado_por:quem()});
        arguments[1]=row;
      }
    }catch(e){}
    return _put.apply(this,arguments);
  };
  window.V361QUEMCOT={quem:quem};
})();
