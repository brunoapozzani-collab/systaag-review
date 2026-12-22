/* v366 · MATERIAL DE ACÚSTICA EM m² / ml NÃO É BOBINA DE CABO (auditoria 22/12, camada 13 — jornada Acústica)
   Na jornada: proposta Acústica para cliente que já existe (Adriana Contrucci) com 20 m² de FORRO FOCUS DS e
   10 m² de NEXACUSTIC 16 → aprovada nos 3 passos → vendida.
   O motor de compras tratou os dois como cabo em bobina: "20 m → 1 bobina de 305 m a comprar" (e o mesmo para os
   10 m²) — pediria ao comprador 2 bobinas de 305 m em vez de 30 m²; e Obras & Compras › Proposta escreveu
   "0 itens vendidos": a venda não aparecia em lugar nenhum da operação.
   Causa: tudo que é rastreado "medido" virou bobina (regra dos cabos, v161d), mas no cadastro há 19 produtos em m²
   e 6 em ml (forros, painéis, tecidos — Acústica) que se compram na própria medida.
   Conserto: para produto medido cuja unidade é m², m2, m³ ou ml, a demanda é a medida vendida na própria unidade
   (20 m² vendidos = no cliente + separado + livre no estoque + a chegar + a comprar, em m²) — sem bobina de 305 m. Cabos (Bobina, pç) seguem
   como antes. Em Obras & Compras › Proposta essas linhas aparecem num quadro próprio "Vendido por medida", fora da
   conta de itens (m² não se soma com peças), e "Criar cotação do que falta" abre a cotação desses m²/ml no fornecedor
   do produto (antes dizia "Nada a comprar"). Ao vivo (22/12) nenhuma venda tem esses produtos ainda. */
(function(){
  if(window.__v366medida)return;window.__v366medida=true;
  var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
  var AREA=/^(m²|m2|m³|m3|ml)$/i;
  function prod(pid){try{return get('produtos',pid)}catch(e){return null}}
  function ehArea(pid){var p=prod(pid);return !!(p&&p.rastreio==='medido'&&AREA.test(String(p.tipo||'').trim()))}
  function vendido(pr,pid){var m=0;try{blocosDe(get('propostas',pr)).forEach(function(b){(b.itens||[]).forEach(function(l){if((l.substituto||l.produto_id)===pid)m+=+l.qtd||0})})}catch(e){}return Math.round(m*100)/100}
  function esc(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
  function n(x){try{return (+x).toLocaleString('pt-BR',{maximumFractionDigits:2})}catch(e){return String(x)}}
  function liga(){
    if(typeof Q!=='object'||!Q||typeof Q.compute!=='function'||!Q.compute.__v161d)return false;
    if(Q.compute.__v366)return true;
    var oc=Q.compute;
    var f=function(){
      var r=oc.apply(Q,arguments);
      try{
        if(!r||!Array.isArray(r.rows)||r.__v366)return r;
        var pool={};
        r.rows.forEach(function(x){
          if(!ehArea(x.pid))return;
          var u=String(prod(x.pid).tipo||'').trim(),q=vendido(x.pr,x.pid),inv=T(function(){return invDe(x.pr)},'');
          var entregueMotor=/entregue/.test(String(x.bobTxt||''))||(+x.ent||0)>0;
          var dela=(S.db.unidades||[]).filter(function(un){return un.produto_id===x.pid&&un.proposta_id===x.pr&&un.estado!=='baixado'});
          var noCliente=0,separado=0;dela.forEach(function(un){var m=+un.metros||0;if(/entreg|cliente|fora/.test(String(un.estado)))noCliente+=m;else separado+=m});
          /* o que saiu pelo Cortar rolo para esta venda (a saída guarda os metros/m² usados) */
          (S.db.saidas||[]).forEach(function(sa){if(sa.proposta_id!==x.pr||sa.tipo==='devolucao'||!(+sa.metros>0))return;var ids=sa.unidade_ids||(sa.unidade_id?[sa.unidade_id]:[]);if(ids.some(function(id){var un=T(function(){return get('unidades',id)},null);return un&&un.produto_id===x.pid}))noCliente+=+sa.metros});
          if(entregueMotor&&!dela.length&&!noCliente)noCliente=q;
          noCliente=Math.min(q,noCliente);separado=Math.min(q-noCliente,separado);
          /* o que está livre no estoque (já recebido) cobre antes de comprar — na ordem da demanda */
          var pk=x.pid+'|'+inv;if(!pool[pk])pool[pk]=(S.db.unidades||[]).filter(function(un){return un.produto_id===x.pid&&!un.proposta_id&&un.estado!=='baixado'&&(+un.metros||0)>0&&T(function(){return bucketOf(un)},un.estado)==='livre'&&!T(function(){return naoVenda(un)},false)&&(!inv||T(function(){return invDeUnit(un)},inv)===inv)}).reduce(function(a,un){return a+(+un.metros||0)},0);
          var resta=Math.max(0,q-noCliente-separado);var rsv=Math.min(resta,pool[pk]);pool[pk]-=rsv;resta-=rsv;
          var ag=0;(S.db.pedidos||[]).forEach(function(pd){if(['a_receber','aprovado','parcial','transito'].indexOf(pd.estado)<0)return;if((pd.proposta_origem||pd.proposta_id)!==x.pr)return;(pd.itens||[]).forEach(function(i){if(i.produto_id===x.pid)ag+=Math.max(0,(+i.qtd||0)-(+i.recebido||0))})});
          ag=Math.min(resta,ag);resta-=ag;
          var R=function(v){return Math.round(v*100)/100};
          x.qtd=q;x.metros=q;x.bobinas=[];x.medidaArea=u;x.ent=R(noCliente);x.alo=R(separado);x.rsv=R(rsv);x.ag=R(ag);x.falta=R(resta);
          var partes=[];if(x.ent)partes.push(n(x.ent)+' '+u+' no cliente');if(x.alo)partes.push(n(x.alo)+' '+u+' separado');if(x.rsv)partes.push(n(x.rsv)+' '+u+' no estoque');if(x.ag)partes.push(n(x.ag)+' '+u+' a chegar');if(x.falta)partes.push(n(x.falta)+' '+u+' a comprar');
          x.bobTxt=n(q)+' '+u+' → '+(partes.join(' + ')||'nada');
        });
        r.__v366=true;
      }catch(e){console.error('v366',e)}
      return r};
    f.__v161d=true;f.__v366=true;Q.compute=f;
    if(typeof SCREENS==='object'&&typeof SCREENS.ocprop==='function'&&!SCREENS.ocprop.__v366){
      var so=SCREENS.ocprop;
      var g=function(id){
        var h=so.apply(this,arguments);
        try{
          if(typeof h!=='string'||!id)return h;
          var rows=(Q.porProposta(id).rows||[]).filter(function(x){return x.medidaArea});
          if(!rows.length)return h;
          var tr=rows.map(function(x){var p=prod(x.pid)||{};return '<tr><td><b>'+esc(p.nome||x.pid)+'</b></td><td>'+n(x.qtd)+' '+esc(x.medidaArea)+'</td><td>'+(x.ent>0?n(x.ent)+' '+esc(x.medidaArea):'—')+'</td><td>'+esc(String(x.bobTxt||'').split(' → ')[1]||'—')+'</td></tr>'}).join('');
          var card='<div class="card p-3 mb-2"><div style="font-weight:700;margin-bottom:6px">Vendido por medida <span class="sub" style="font-weight:400;font-size:12px">— fora da conta de itens acima (m² e ml não se somam com peças)</span></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Produto</th><th>Vendido</th><th>No cliente</th><th>Onde está</th></tr></thead><tbody>'+tr+'</tbody></table></div></div>';
          var i=h.indexOf('<div class="card p-3 mb-2"><div class="eq">');
          if(i<0)return h+card;
          var j=h.indexOf('</div></div>',i);if(j<0)return h+card;j+=12;
          return h.slice(0,j)+card+h.slice(j);
        }catch(e){return h}
      };
      g.__v366=true;Object.keys(so).forEach(function(k){try{g[k]=so[k]}catch(e){}});SCREENS.ocprop=g;
    }
    return true;
  }
  if(!liga()){var c=0,t=setInterval(function(){if(liga()||++c>120)clearInterval(t)},500)}
  /* "Criar cotação do que falta" lia só as peças (os cabos ficam no Cortar Rolo) e dizia "Nada a comprar" para a venda
     de Acústica: agora o que é vendido por medida e ainda falta entra numa cotação própria, do fornecedor do produto. */
  function ligaCot(){
    if(typeof window.cotarFaltantes!=='function')return false;
    if(window.cotarFaltantes.__v366)return true;
    var cf=window.cotarFaltantes;
    var h=function(pr){
      var med0=T(function(){return (Q.porProposta(pr).rows||[]).some(function(x){return x.medidaArea&&x.falta>0})},false);
      var pecas=T(function(){return (tPropostaB(pr).rows||[]).some(function(x){return x.pend>0})},true);
      /* só medida a comprar: não chama a cotação de peças (ela diria "Nada a comprar") */
      var r=(med0&&!pecas)?undefined:cf.apply(this,arguments);
      try{
        var med=(Q.porProposta(pr).rows||[]).filter(function(x){return x.medidaArea&&x.falta>0});
        if(!med.length)return r;
        var abertas=(S.db.pedidos||[]).filter(function(p){return p.estado==='cotacao'&&(p.proposta_id===pr||p.proposta_origem===pr)});
        var nela={};abertas.forEach(function(p){(p.itens||[]).forEach(function(i){nela[i.produto_id]=(nela[i.produto_id]||0)+(+i.qtd||0)})});
        var falta=med.map(function(x){return {pid:x.pid,qtd:Math.round(((+x.falta||0)-(nela[x.pid]||0))*100)/100}}).filter(function(a){return a.qtd>0});
        if(!falta.length)return r;
        var pp=get('propostas',pr)||{};var dest={tipo:'proposta',proposta_id:pr};
        var byF={};falta.forEach(function(a){var pd=prod(a.pid)||{};var f=pd.fornecedor_id&&T(function(){return (get('fornecedores',pd.fornecedor_id)||{}).nome},'')||'a cotar';(byF[f]=byF[f]||[]).push({produto_id:a.pid,qtd:a.qtd,custo:+pd.custo||0,destino:dest})});
        var quem=T(function(){return (me()||{}).login},'')||'sem login';var hoje=T(function(){return today()},new Date().toISOString().slice(0,10));
        var ult=null;
        Object.keys(byF).forEach(function(f){
          var id=uid('pd');ult=id;
          put('pedidos',{id:id,fornecedor:f,itens:byF[f],motivo:'proposta',proposta_id:pr,inventario:T(function(){return invDe(pr)},'SP'),estado:'cotacao',analise:'em_analise',criado_por:quem,previsao:T(function(){return dplus(10)},hoje),prazo:10,fase:1,criado:hoje,nome:'Compra por medida - '+(pp.numero||pr),
            orcamentos:[{id:uid('o'),fornecedor:f,prazo:'',validade:'7 dias',pagamento:'',obs:'',fob:false,moeda:'BRL',taxa:1,itens:byF[f].map(function(i){return {id:uid('it'),produto_id:i.produto_id,qtd:i.qtd,preco:i.custo,destino:dest}})}]},'cotação do que é vendido por medida');
        });
        try{save()}catch(e){}
        if(typeof toast==='function')toast('Cotação criada com o que é vendido por medida: '+falta.map(function(a){var pd=prod(a.pid)||{};return n(a.qtd)+' '+(pd.tipo||'')+' '+String(pd.nome||a.pid).split(' — ')[0]}).join(' · '));
        if(ult)location.hash='#/cotacao/'+ult;
      }catch(e){console.error('v366 cotar',e)}
      return r};
    h.__v366=true;window.cotarFaltantes=h;return true;
  }
  if(!ligaCot()){var c2=0,t2=setInterval(function(){if(ligaCot()||++c2>120)clearInterval(t2)},500)}
  window.V366MEDIDA=true;
})();
