/* v368 · A "LINHA 354" DO PAINEL TEM NOME: MIGUEL MOFARREJ (PEDRALVA) (Bruno, 22/12: "so do it")
   A obra OBR-M0354 entrou da Planilha Mestra (Painel de Controle, 04/11) sem cliente e se chamava
   "(sem nome na planilha) · Linha 354". A linha tem a proposta 11342 (consultor Edson, concluída). No Drive, os PDFs
   da proposta 11342 (11342_PROP_PEDRALVA_26-01-21 e 28-01-21) dizem: Cliente: Miguel Mofarrej (Pedralva) · consultor
   Edson Freitas · cabeamento de infra e quadro de automação.
   Conserto: a obra passa a se chamar "Miguel Mofarrej (Pedralva)", ligada ao cliente Miguel Mofarrej que já existe na
   Base (uma pessoa = um cadastro), e a proposta 11342 leva o mesmo cliente. O nome antigo fica guardado em nome_v368
   (desfazer = voltar esse campo). Só mexe nesse registro, que veio da nossa importação da Mestra. */
(function(){
  if(window.__v368linha354)return;window.__v368linha354=true;
  var NOME='Miguel Mofarrej (Pedralva)';
  function g(t,id){try{return get(t,id)}catch(e){return null}}
  function faz(){
    try{
      if(typeof S==='undefined'||!S.db||!Array.isArray(S.db.obras))return false;
      var o=g('obras','OBR-M0354');if(!o)return false; /* a obra da Mestra entra depois do resto: espera por ela */
      if(o.nome===NOME)return true;
      if(!/sem nome na planilha|^Linha 354 da planilha$/.test(String(o.nome||'')))return true;
      var c=(S.db.clientes||[]).find(function(x){return x&&x.id==='CLI-0224'})||(S.db.clientes||[]).find(function(x){return /Miguel Mofarrej/i.test(String(x.nome||''))});
      o.nome_v368=o.nome;o.nome=NOME;if(c&&!o.cliente_id)o.cliente_id=c.id;
      try{put('obras',o,'v368: nome da linha 354 (proposta 11342 · Pedralva)')}catch(e){}
      (S.db.propostas||[]).forEach(function(p){
        if(!p||p.obra_id!=='OBR-M0354')return;
        p.v368_antes={cliente_id:p.cliente_id||null,cliente_nome:p.cliente_nome||'',nome:p.nome||''};
        if(c&&!p.cliente_id)p.cliente_id=c.id;
        p.cliente_nome=c?c.nome:NOME;
        p.nome=String(p.nome||'').replace(/Linha 354 da planilha/,NOME);
        try{put('propostas',p,'v368: cliente da proposta 11342')}catch(e){}
      });
      try{save()}catch(e){}
      return true;
    }catch(e){console.error('v368',e);return false}
  }
  /* a base da nuvem pode chegar depois: confere por 10 min e para quando o nome já está certo 3 vezes seguidas */
  var ok=0,n=0,t=setInterval(function(){n++;if(faz())ok++;else ok=0;if(ok>=3||n>200)clearInterval(t)},3000);
  window.V368LINHA354=true;
})();
