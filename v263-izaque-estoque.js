/* =====================================================================================================
   v263 · OBRAS & COMPRAS = PLANILHA DO IZAQUE (Status de compras 30/11/2026) — Bruno, 30/11/2026
   Decisões dele (30/11 ~22:50):
   · recarregar todas as propostas em andamento a partir da planilha de 30/11 (o que foi vendido + o que foi Entregue);
   · "Entregue" = está no CLIENTE (enviado);
   · "i don't want to have anything inside the inventory of sp even though it might say alocado … I want to only have the
     progress" — nada entra no Inventário SP por esta carga; Alocado conta só como vendido-ainda-não-enviado;
   · quando a proposta tem a lista do Comercial (arquivo da proposta, com preços), a PLANILHA DO IZAQUE VENCE para o
     progresso do Estoque. A proposta do Comercial (blocos, preços) NÃO é tocada — o Estoque lê p.estoqueIzaque.
   Como:
   · p.estoqueIzaque = {fonte, em, linhas:[{pid, qtd, st, modelo}]} — st: E entregue · C a comprar · A alocado ·
     N não comprar · R retorno de obra. N e R ficam na proposta (lista completa) mas NÃO entram no que o Estoque deve.
   · Q.demanda: para essas propostas, as linhas vêm de p.estoqueIzaque (não dos blocos do Comercial).
   · Enviado ao cliente: unidades "entregue" com lote IZAQUE-3011 completam o que a planilha diz; unidades reais (saídas
     registradas por Izaque/Robson, séries do Render) nunca são removidas; só sobras das nossas cargas (IZAQUE-*) saem.
   · produto que não está no catálogo é criado com o nome da planilha, marcado "criado da planilha Izaque 30/11", sem preço.
   · Desfazer: V263.desfazer() — tudo desta carga tem marca (lote IZAQUE-3011, p.estoqueIzaque, produto.criado_planilha)
     e o que foi removido fica em localStorage 'systaag_undo_izaque3011'.
   ===================================================================================================== */
(function(){
  'use strict';
  if(window.V263)return;
  var V=window.V263={LOTE:'IZAQUE-3011',FONTE:'Planilha Izaque — Status de compras 30/11/2026'};
  var T=function(f,d){try{var v=f();return v===undefined?d:v}catch(e){return d}};
  var z=function(s){return String(s||'').toUpperCase().normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Z0-9]/g,'')};
  var mdl=function(n){return z(String(n||'').split(' — ')[0])};
  var hoje=function(){return T(function(){return today()},new Date().toISOString().slice(0,10))};
  var CONTA={E:1,C:1,A:1};           /* o que o Estoque deve à proposta; N e R não */

  /* ---------- 1 · o Estoque lê a lista do Izaque ---------- */
  function instala(){
    if(typeof Q!=='object'||typeof Q.demanda!=='function'||Q.demanda.__v263)return;
    var f=Q.demanda;
    Q.demanda=function(){
      var r=f.apply(Q,arguments);if(!Array.isArray(r))return r;
      var iz={};(S.db.propostas||[]).forEach(function(p){if(p.estoqueIzaque&&['vendida','em_obra'].indexOf(p.estado)>=0)iz[p.id]=p});
      if(!Object.keys(iz).length)return r;
      var out=r.filter(function(d){return !iz[d.pr]});
      Object.keys(iz).forEach(function(id){var p=iz[id],by={};
        (p.estoqueIzaque.linhas||[]).forEach(function(l){if(!CONTA[l.st]||!l.pid)return;by[l.pid]=(by[l.pid]||0)+(+l.qtd||0)});
        Object.keys(by).forEach(function(pid){if(by[pid]>0)out.push({pr:id,pid:pid,qtd:by[pid],need:T(function(){return Q.needDate(id,pid)},'')})})});
      return out.sort(function(a,b){return (a.need||'9').localeCompare(b.need||'9')});
    };
    Q.demanda.__v263=1;
  }
  instala();

  /* ---------- 2 · a carga (roda uma vez, à mão, no computador do Bruno) ---------- */
  function catalogo(){var byZ={},byM={};(S.db.produtos||[]).forEach(function(x){(byZ[z(x.nome)]=byZ[z(x.nome)]||[]).push(x);(byM[mdl(x.nome)]=byM[mdl(x.nome)]||[]).push(x)});return {byZ:byZ,byM:byM}}
  function acha(cat,mod){var k=z(mod);if(!k)return null;var c=cat.byZ[k]||cat.byM[k];if(c&&c.length)return c[0];
    if(k.length>=6){var hit=(S.db.produtos||[]).filter(function(x){var m=mdl(x.nome);return m.length>=6&&(m===k||m.indexOf(k)===0||k.indexOf(m)===0)});if(hit.length===1)return hit[0]}
    return null}
  function cliOf(p){return z(T(function(){return get('clientes',p.cliente_id).nome},'')||p.cliente_nome||String(p.nome||'').split(' — ')[0])}
  V.dados=function(){if(window.IZAQUE_3011)return Promise.resolve(window.IZAQUE_3011);
    /* a publicação reescreve o arquivo como JavaScript (não é JSON): carrega como <script> */
    return new Promise(function(ok,ko){var s=document.createElement('script');s.src='/v263-izaque-3011-data.js?t='+Date.now();
      s.onload=function(){window.IZAQUE_3011?ok(window.IZAQUE_3011):ko(new Error('dados não carregaram'))};s.onerror=function(){ko(new Error('dados não carregaram'))};document.head.appendChild(s)})};

  V.carregar=async function(seco,maxRemover){
    /* a base compartilhada bloqueia mais de 150 exclusões numa passada (v197): removemos no máximo 140 por rodada */
    var cap=maxRemover==null?140:maxRemover,removidasNesta=0;
    if(window.NUVEM_BASE&&!window.__v172pronto)throw new Error('a base da nuvem ainda não carregou');
    var D=await V.dados(),cat=catalogo(),R={propostas:0,linhas:0,produtosNovos:[],unidadesNovas:0,unidadesRemovidas:0,semProposta:[],numeroDuplo:[],sobraEnviada:[]};
    var izBy={};D.forEach(function(r){(izBy[r[0]]=izBy[r[0]]||[]).push(r)});
    var ativas=(S.db.propostas||[]).filter(function(p){return ['vendida','em_obra'].indexOf(p.estado)>=0});
    var byNum={};ativas.forEach(function(p){(byNum[String(p.numero)]=byNum[String(p.numero)]||[]).push(p)});
    var novosProd={},undo={em:new Date().toISOString(),removidas:[],produtos:[],unidades:[],propostas:[]};
    var prodDe=function(mod,marca){var x=acha(cat,mod);if(x)return x.id;var k=z(mod);if(!k)return null;
      if(novosProd[k])return novosProd[k].id;var id='piz_'+k.slice(0,24).toLowerCase();
      var np={id:id,nome:String(mod).trim(),marca:marca||'',categoria:'',custo:0,preco:0,criado_planilha:'Izaque 30/11/2026',origem:V.FONTE};
      /* v314 (16/12/2026): o produto nasce com a forma completa do cadastro (rastreio, fase, tipo, listas…) — sem isso Estoque › Entradas quebrava */
      try{if(window.V314PC&&V314PC.forma)V314PC.forma(np);else{np.rastreio='serial';np.tipo='pç';np.fase='instalacao';np.fotos=[];np.portas=[];np.ncm_hist=[]}}catch(e){}
      novosProd[k]=np;R.produtosNovos.push(np.nome);return id};
    Object.keys(izBy).forEach(function(n){
      var rows=izBy[n],ps=byNum[n]||[];if(!ps.length){R.semProposta.push(n);return}
      /* número repetido = duas vendas (número + cliente): separa as linhas pelo cliente */
      var grupos=[];
      if(ps.length===1)grupos=[{p:ps[0],rows:rows}];
      else{var porCli={};rows.forEach(function(r){(porCli[z(r[1])]=porCli[z(r[1])]||[]).push(r)});
        Object.keys(porCli).forEach(function(ck){var hit=ps.filter(function(p){var c=cliOf(p);return c&&ck&&(c.indexOf(ck.slice(0,8))>=0||ck.indexOf(c.slice(0,8))>=0)});
          if(hit.length===1)grupos.push({p:hit[0],rows:porCli[ck]});else R.numeroDuplo.push(n+' · '+porCli[ck][0][1])})}
      grupos.forEach(function(g){
        var p=g.p,linhas=[];
        g.rows.forEach(function(r){if(/MISCEL/i.test(r[2]))return;var pid=prodDe(r[2],'');if(!pid)return;linhas.push({pid:pid,qtd:+r[4]||0,st:r[6],modelo:r[2],tipo:r[5]})});
        R.propostas++;R.linhas+=linhas.length;
        /* enviado ao cliente por produto (só peças; cabo/bobina não vira unidade) */
        var env={},deve={};linhas.forEach(function(l){var med=T(function(){return isMedido(l.pid)},false);   /* rolo/bobina de produto contado por peça também vira unidade (Izaque conta rolos) */if(med)return;if(CONTA[l.st])deve[l.pid]=(deve[l.pid]||0)+l.qtd;if(l.st==='E')env[l.pid]=(env[l.pid]||0)+l.qtd});
        var mexe=[];
        Object.keys(deve).forEach(function(pid){
          var us=(S.db.unidades||[]).filter(function(u){return u.proposta_id===p.id&&u.produto_id===pid&&u.estado==='entregue'});
          var nossas=us.filter(function(u){return /^IZAQUE-/.test(u.lote_import||'')}),reais=us.length-nossas.length;
          var alvo=Math.max(Math.floor(env[pid]||0),reais);
          if(alvo>Math.floor(deve[pid]))R.sobraEnviada.push(n+' · '+((T(function(){return get('produtos',pid).nome},'')||pid))+' · enviado '+alvo+' de '+deve[pid]);
          mexe.push({pid:pid,d:alvo-us.length,nossas:nossas})});
        /* unidades que o Estoque mandou para produtos que a planilha não tem mais nesta proposta: só as nossas saem */
        (S.db.unidades||[]).forEach(function(u){if(u.proposta_id===p.id&&u.estado==='entregue'&&/^IZAQUE-/.test(u.lote_import||'')&&!deve[u.produto_id])mexe.push({pid:u.produto_id,d:-1,nossas:[u]})});
        mexe.forEach(function(m){
          if(m.d>0)R.unidadesNovas+=m.d;else if(m.d<0)R.unidadesRemovidas+=Math.min(-m.d,m.nossas.length);
          if(seco)return;
          if(m.d>0)for(var i=0;i<m.d;i++){var id='uIZ3_'+String(p.numero).replace(/\W/g,'')+'_'+m.pid+'_'+Math.random().toString(36).slice(2,7);
            var u={id:id,produto_id:m.pid,proposta_id:p.id,estado:'entregue',fora:'cliente',natureza:'venda',serie:'—',local:'Cliente — '+(p.nome||p.numero),loc_id:null,
              origem:V.FONTE,lote_import:V.LOTE,verificado:false,responsavel:T(function(){return S.user},'')||'bruno.pozzani',
              hist:[{em:hoje(),por:'importação',tipo:'saida',titulo:'Enviado para o cliente ('+V.FONTE+')'}]};
            S.db.unidades.push(u);undo.unidades.push(id)}
          else if(m.d<0){var tira=m.nossas.slice(0,Math.max(0,Math.min(-m.d,cap-removidasNesta)));removidasNesta+=tira.length;tira.forEach(function(u){undo.removidas.push(u);var i=S.db.unidades.indexOf(u);if(i>=0)S.db.unidades.splice(i,1)})}
        });
        if(!seco){undo.propostas.push({id:p.id,antes:p.estoqueIzaque||null});p.estoqueIzaque={fonte:V.FONTE,em:hoje(),linhas:linhas};put('propostas',p,'Estoque: lista e progresso da planilha do Izaque (30/11)')}
      });
    });
    if(!seco){
      Object.keys(novosProd).forEach(function(k){var np=novosProd[k];if(!get('produtos',np.id)){S.db.produtos.push(np);undo.produtos.push(np.id)}});
      try{var all=JSON.parse(localStorage.getItem('systaag_undo_izaque3011_lista')||'[]');all.push(undo);localStorage.setItem('systaag_undo_izaque3011_lista',JSON.stringify(all))}catch(e){console.error('v263 undo',e)}
      save();T(function(){render()});
    }
    R.produtosNovos=R.produtosNovos.length;return R;
  };

  /* desfaz todas as rodadas, da última para a primeira (a 1ª rodada de 30/11 ficou em 'systaag_undo_izaque3011') */
  V.desfazer=function(){var L=JSON.parse(localStorage.getItem('systaag_undo_izaque3011_lista')||'[]');var um=JSON.parse(localStorage.getItem('systaag_undo_izaque3011')||'null');if(um)L.unshift(um);if(!L.length)throw new Error('sem desfazer guardado');
    L.reverse().forEach(function(u){
      var cria=new Set(u.unidades);S.db.unidades=S.db.unidades.filter(function(x){return !cria.has(x.id)});
      (u.removidas||[]).forEach(function(x){if(!get('unidades',x.id))S.db.unidades.push(x)});
      var np=new Set(u.produtos);S.db.produtos=S.db.produtos.filter(function(x){return !np.has(x.id)});
      (u.propostas||[]).forEach(function(s){var p=get('propostas',s.id);if(!p)return;if(s.antes)p.estoqueIzaque=s.antes;else delete p.estoqueIzaque;put('propostas',p,'desfeito: carga Izaque 30/11')})});
    save();T(function(){render()});return true};
})();
