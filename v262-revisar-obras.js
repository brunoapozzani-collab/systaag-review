/* =====================================================================================================
   v262 · REVISAR AS OBRAS DE "A COMPRAR" COM O IZAQUE (Bruno, 30/11/2026)
   “i will sit down with Izaque and go one by one to know if this proposal was concluded or not … i need to have a
    button to basically say concluded so that it doesn't have to show in that screen anymore.”
   Decisões dele (30/11):
   · "Concluída" fecha a OBRA INTEIRA — igual à Entrega Técnica: obra Concluída (vira cliente do Pós-venda) e todas as
     propostas dela que ainda estavam vendida/em obra passam a concluída. Venda sem obra: a própria proposta fica concluída.
   · Antes da conversa, sai sozinho o que a Planilha Mestra (Painel de Controle) já diz que acabou: status "concluido"
     → obra concluída; "cancelada" → propostas perdidas (motivo: obra cancelada no Painel). O Painel vence (regra de 13/09).
   · (30/11 22:28) a tela de revisão "uma por uma" foi REMOVIDA a pedido dele — só complicava.
   · (30/11 22:35) é POR PROPOSTA, não por obra: o cartão de cima sai de Obras & Compras e o botão "Concluída" fica em
     cada linha de proposta da lista de baixo.
   · Os botões "Criar cotação do que falta" saem de Obras & Compras (a cotação é feita de dentro da proposta);
     o menu Cotações continua, para as cotações que já existem.
   · Cada fechamento guarda o "antes" (V262.reabrir desfaz), sem botão na tela.
   Não mexe em código antigo: embrulha SCREENS (obrascompras/epainel/oc) e cria a tela revisarobras.
   ===================================================================================================== */
(function(){
  'use strict';
  if(window.V262)return;
  var V=window.V262={};
  var T=function(f,d){try{var v=f();return v===undefined?d:v}catch(e){return d}};
  var E=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;')};
  var J=function(s){return String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'")};
  var N=function(v){return (+v||0).toLocaleString('pt-BR',{maximumFractionDigits:1})};
  var R$=function(v){return T(function(){return fmt(v)},'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}))};
  var dBRx=function(d){var m=String(d||'').match(/^(\d{4})-(\d{2})-(\d{2})/);return m?m[3]+'/'+m[2]+'/'+m[1]:String(d||'')};
  var hoje=function(){return T(function(){return today()},new Date().toISOString().slice(0,10))};
  var quem=function(){return T(function(){return (window.S&&S.user)||localStorage.getItem('systaag_quem')||''},'')};
  var treino=function(){return T(function(){return !!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1'},false)};
  var norm=function(s){return String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim()};
  var ABERTA=['vendida','em_obra'];
  var props=function(){return (S.db.propostas||[])};
  var propsDaObra=function(oid){return props().filter(function(p){return p.obra_id===oid})};
  var abertasDaObra=function(oid){return propsDaObra(oid).filter(function(p){return ABERTA.indexOf(p.estado)>=0})};

  /* a decisão mora no registro: obra (ou a proposta, quando é venda sem obra) → revisaoCompras */
  var alvo=function(key){if(String(key).indexOf('pr:')===0)return {t:'propostas',r:get('propostas',String(key).slice(3))};return {t:'obras',r:get('obras',key)}};
  var decisao=function(key){var a=alvo(key);return a.r&&a.r.revisaoCompras||null};

  /* ---------- fechar / reabrir (guarda o "antes" para poder desfazer) ---------- */
  function fotoObra(o){return {situacao:o.situacao||'',estado:o.estado||'',entrega:JSON.parse(JSON.stringify(o.entrega||{})),fase:JSON.parse(JSON.stringify(((o.fases||{}).entrega)||null)),finalizada_em:o.finalizada_em||''}}
  function fecharObra(oid,modo,origem){
    var o=get('obras',oid);if(!o)return false;
    var abertas=abertasDaObra(oid);
    var rev={d:modo,em:hoje(),por:origem==='mestra'?'Planilha Mestra (Painel de Controle)':quem()||'—',origem:origem||'revisao',
      antes:{obra:fotoObra(o),propostas:abertas.map(function(p){return {id:p.id,estado:p.estado,motivo_perda:p.motivo_perda||''}})}};
    if(modo==='concluida'){
      T(function(){window.__s62_concluirObra(oid,hoje())});
      abertas.forEach(function(p){var x=get('propostas',p.id);if(x&&ABERTA.indexOf(x.estado)>=0){x.estado='concluida';x.concluida_em=hoje();put('propostas',x,origem==='mestra'?'Painel de Controle diz concluído — proposta concluída':'revisão com o Estoque — obra concluída')}});
    }else if(modo==='cancelada'){
      abertas.forEach(function(p){var x=get('propostas',p.id);if(x&&ABERTA.indexOf(x.estado)>=0){x.estado='perdida';x.motivo_perda='Obra cancelada (Painel de Controle)';put('propostas',x,'Painel de Controle diz cancelada — proposta perdida')}});
    }
    var o2=get('obras',oid);if(modo==='cancelada'&&o2.situacao!=='Cancelada')o2.situacao='Cancelada';
    o2.revisaoCompras=rev;put('obras',o2,modo==='concluida'?'obra concluída (revisão de compras)':'obra cancelada (Painel de Controle)');
    return true;
  }
  function fecharVenda(pid){
    var p=get('propostas',pid);if(!p)return false;
    var rev={d:'concluida',em:hoje(),por:quem()||'—',origem:'revisao',antes:{propostas:[{id:p.id,estado:p.estado}]}};
    if(ABERTA.indexOf(p.estado)>=0){p.estado='concluida';p.concluida_em=hoje()}
    p.revisaoCompras=rev;put('propostas',p,'venda concluída (revisão de compras)');return true;
  }
  V.reabrir=function(key){reabrir(key)};   /* desfazer, se um dia for preciso (sem botão na tela) */
  function reabrir(key){
    var a=alvo(key);if(!a.r||!a.r.revisaoCompras)return;var rv=a.r.revisaoCompras,an=rv.antes||{};
    (an.propostas||[]).forEach(function(s){var p=get('propostas',s.id);if(!p)return;p.estado=s.estado;if(s.motivo_perda!=null)p.motivo_perda=s.motivo_perda;delete p.concluida_em;if(a.t==='propostas')delete p.revisaoCompras;put('propostas',p,'reaberta (revisão de compras desfeita)')});
    if(a.t==='obras'){var o=get('obras',a.r.id);if(an.obra){o.situacao=an.obra.situacao;o.estado=an.obra.estado;o.entrega=an.obra.entrega;o.finalizada_em=an.obra.finalizada_em;o.fases=Object.assign({},o.fases||{});if(an.obra.fase)o.fases.entrega=an.obra.fase;else delete o.fases.entrega}
      delete o.revisaoCompras;put('obras',o,'obra reaberta (revisão de compras desfeita)')}
  }

  /* ---------- 1 · o que o Painel de Controle já fechou sai sozinho ---------- */
  var mestraFeita=false;
  V.aplicaMestra=function(){
    if(mestraFeita||treino())return 0;
    if(!(S.db.obras||[]).length||!props().length)return 0;   /* base ainda não chegou: tenta na próxima tela */
    /* só depois da primeira leitura da nuvem (v172): antes disso as gravações não sobem e a sincronização as apaga */
    if(window.NUVEM_BASE&&!window.__v172pronto)return 0;
    mestraFeita=true;var n=0;
    /* só as obras que estão na lista de compras (o pedido dele: tirar desta tela o que o Painel já fechou) */
    var naLista={};T(function(){FI.faltaPorDestino().forEach(function(x){if(x.oid)naLista[x.oid]=1})});
    (S.db.obras||[]).forEach(function(o){
      if(!naLista[o.id])return;
      if(o.merged_into||o.inativo)return;var st=norm(o.statusPlanilha);
      if(st!=='concluido'&&st!=='cancelada')return;
      if(!abertasDaObra(o.id).length)return;
      T(function(){if(fecharObra(o.id,st==='concluido'?'concluida':'cancelada','mestra'))n++});
    });
    if(n){T(function(){save()});setTimeout(function(){T(function(){render()})},0)}
    V.mestraN=n;return n;
  };

  /* venda sem obra mostrava "13379 · cliente": o nome do cliente está na própria proposta (cliente_nome / nome) */
  var nomeVenda=function(p){var c=T(function(){return get('clientes',p.cliente_id).nome},'')||p.cliente_nome||p.client_name||String(p.nome||'').split(' — ')[0]||'cliente';
    var tipo=String(p.nome||'').split(' — ')[1]||'';return p.numero+' · '+c+(tipo?' — '+tipo:'')+(p.filial?' ('+p.filial+')':'')+' · venda sem obra'};
  T(function(){if(FI.faltaPorDestino&&!FI.faltaPorDestino.__v262){var f=FI.faltaPorDestino;FI.faltaPorDestino=function(){var r=f.apply(this,arguments);
    return Array.isArray(r)?r.map(function(x){if(x.oid||!x.pr)return x;var p=get('propostas',x.pr);return p?Object.assign({},x,{nome:nomeVenda(p)}):x}):r};FI.faltaPorDestino.__v262=1}});

  /* ---------- a lista a revisar = a mesma lista de Obras & Compras ---------- */
  V.lista=function(){
    var rows=T(function(){return FI.faltaPorDestino()},[]);
    return rows.map(function(x){return {key:x.key,oid:x.oid,pr:x.pr,nome:x.nome,un:x.un,itens:x.itens,custo:x.custo,n:x.n,dec:decisao(x.key)}});
  };
  V.fechadas=function(){
    var out=[];
    (S.db.obras||[]).forEach(function(o){var r=o.revisaoCompras;if(r&&(r.d==='concluida'||r.d==='cancelada'))out.push({key:o.id,nome:o.nome,r:r})});
    props().forEach(function(p){var r=p.revisaoCompras;if(r&&r.d==='concluida'&&!p.obra_id)out.push({key:'pr:'+p.id,nome:nomeVenda(p),r:r})});
    return out;
  };

  /* ---------- o botão Concluída — POR PROPOSTA (30/11 22:35) ----------
     ele: "it should be by proposal not by obra … the top should be deleted … we already have one by one (proposal) on the
     bottom". O cartão de cima (por obra) some de Obras & Compras; cada linha de PROPOSTA da lista de baixo ganha "Concluída".
     Concluir = a proposta passa a concluída (sai da lista e do A COMPRAR). A obra não é tocada. Guarda o "antes". */
  V.concluirProposta=function(pid){
    var p=get('propostas',pid);if(!p)return;
    var nome='nº '+p.numero+' — '+(p.nome||'');
    var faz=function(){run(function(){var x=get('propostas',pid);if(!x||ABERTA.indexOf(x.estado)<0)return;
      x.revisaoCompras={d:'concluida',em:hoje(),por:quem()||'—',origem:'proposta',antes:{propostas:[{id:x.id,estado:x.estado}]}};
      x.estado='concluida';x.concluida_em=hoje();put('propostas',x,'proposta concluída (Obras & Compras, com o Estoque)')},'Proposta concluída — saiu de Obras & Compras')};
    var msg='<b>'+E(nome)+'</b> está concluída?<div class="sub mt-1">A proposta sai desta lista e do A COMPRAR. A obra continua como está.</div>';
    if(typeof window.confirmModal==='function')window.confirmModal(msg,faz);else if(confirm('Concluir '+nome+'?'))faz();
  };
  /* a tela de revisão não existe mais: quem tiver o endereço antigo cai em Obras & Compras */
  SCREENS.revisarobras=function(){setTimeout(function(){location.hash='#/obrascompras'},0);return ''};
  window.addEventListener('v172-pronta',function(){setTimeout(function(){T(function(){if(route().k==='obrascompras')render()})},300)});

  /* ---------- Obras & Compras: sem o cartão de cima; botão Concluída em cada proposta ---------- */
  function semCartao(h){var a=h.indexOf('<div class="card p-3 mb-3" id="fi_falta"');if(a<0)return h;
    var b=h.indexOf('</tbody></table></div></div>',a);if(b<0)return h;return h.slice(0,a)+h.slice(b+'</tbody></table></div></div>'.length)}
  function botoes(h){
    /* o botão vai DENTRO da primeira célula (embaixo do nº da proposta): numa coluna própria ele ficava escondido na rolagem lateral */
    var re=/<tr class="rowlink" onclick="location\.hash='#\/ocprop\/([^']+)'"><td style="padding-left:28px">/g,out='',last=0,m;
    while((m=re.exec(h))){var fim=h.indexOf('</td>',m.index);if(fim<0)break;
      var cel='<div class="mt-1"><button type="button" class="btn-soft" style="font-size:12px;padding:3px 10px;white-space:nowrap" onclick="event.stopPropagation();V262.concluirProposta(\''+J(m[1])+'\')"><i class="bi bi-check2-circle me-1"></i>Concluída</button></div>';
      out+=h.slice(last,fim)+cel;last=fim;re.lastIndex=fim}
    return out+h.slice(last);
  }
  /* ---------- (30/11 23:04) Reabrir + concluir sozinho as 100% enviadas ----------
     ele: "yes i want the reabrir. I also want you to press for me the concluidas so that i don't have to press it the
     ones that are obviously concluidas. if izaque wants to reopen them he is more than welcome to do so".
     · "obviamente concluída" = tudo o que a proposta deve já está no cliente (no cliente ≥ vendido > 0, pela planilha do Izaque).
     · Obras & Compras ganha a aba "Concluídas": as propostas fechadas aqui (à mão ou por estarem 100% enviadas), cada uma
       com "Reabrir" — volta ao estado de antes e à lista. */
  V.concluirEnviadas=function(seco){
    var lista=props().filter(function(p){if(ABERTA.indexOf(p.estado)<0)return false;var t=T(function(){return tPropostaB(p.id)},null);return t&&t.req>0&&t.cliente>=t.req});
    if(seco)return lista.map(function(p){return p.numero});
    lista.forEach(function(x){x.revisaoCompras={d:'concluida',em:hoje(),por:'Claude, a pedido do Bruno',origem:'100% enviado',antes:{propostas:[{id:x.id,estado:x.estado}]}};
      x.estado='concluida';x.concluida_em=hoje();put('propostas',x,'proposta concluída — 100% enviada ao cliente (planilha do Izaque 30/11)')});
    save();T(function(){render()});return lista.length};
  V.reabrirProposta=function(pid){var p=get('propostas',pid);if(!p)return;
    var faz=function(){run(function(){var x=get('propostas',pid);var a=T(function(){return x.revisaoCompras.antes.propostas[0].estado},'')||'em_obra';
      x.estado=a;delete x.concluida_em;delete x.revisaoCompras;put('propostas',x,'proposta reaberta (Obras & Compras)')},'Reaberta — voltou para Obras & Compras')};
    if(typeof window.confirmModal==='function')window.confirmModal('Reabrir a proposta <b>nº '+E(p.numero)+'</b>? Ela volta para a lista de Obras & Compras.',faz);else faz()};
  V.concluidas=function(){return props().filter(function(p){return p.estado==='concluida'&&p.revisaoCompras&&p.revisaoCompras.d==='concluida'})
    .sort(function(a,b){return String(b.revisaoCompras.em).localeCompare(String(a.revisaoCompras.em))||String(a.numero).localeCompare(String(b.numero))})};
  function abaConcluidas(h){
    var L=V.concluidas(),ativa=T(function(){return S.ocTab==='concluidas'},false);
    var btn='<button type="button" class="'+(ativa?'btn-apple':'btn-soft')+'" onclick="S.ocTab=\'concluidas\';renderMain()"><i class="bi bi-check2-all me-1"></i>Concluídas ('+N(L.length)+')</button>';
    h=h.replace(/(<i class="bi bi-cart me-1"><\/i>Produto a comprar<\/button>)/,'$1'+btn);
    if(!ativa)return h;
    /* com a aba Concluídas ativa, a tela original não sabe o que mostrar: "Por obra" e "Produto a comprar" voltam ao normal */
    h=h.replace(/class="btn-apple"(\s+onclick="S\.ocTab='(obra|comprar)')/g,'class="btn-soft"$1');
    var i=h.indexOf('id="ocLista"');var j=i>=0?h.indexOf('<div class="card p-3">',i):-1;if(j<0)return h;
    var ORI={'100% enviado':'100% enviada ao cliente — fechada automaticamente','proposta':'fechada à mão','revisao':'fechada à mão'};
    var rows=L.map(function(p){var r=p.revisaoCompras;var cli=T(function(){return get('clientes',p.cliente_id).nome},'')||p.cliente_nome||'';
      return '<tr><td><a href="#/ocprop/'+E(p.id)+'">'+E(p.numero)+'</a> <span class="sub">'+E(p.nome||cli)+'</span></td><td>'+E(dBRx(r.em))+'</td><td class="sub">'+E(ORI[r.origem]||r.origem||'')+(r.por?' · '+E(r.por):'')+'</td>'+
        '<td class="text-end"><button type="button" class="btn-soft" style="font-size:12px;padding:3px 10px" onclick="V262.reabrirProposta(\''+J(p.id)+'\')"><i class="bi bi-arrow-counterclockwise me-1"></i>Reabrir</button></td></tr>'}).join('')||'<tr><td colspan="4" class="sub">Nenhuma proposta concluída por aqui ainda.</td></tr>';
    var corpo='<div class="card p-3"><div class="sub mb-2">Propostas concluídas em Obras & Compras. "Reabrir" devolve a proposta para a lista.</div><div class="tblwrap"><table class="tbl"><thead><tr><th>Proposta</th><th>Concluída em</th><th>Como</th><th></th></tr></thead><tbody>'+rows+'</tbody></table></div></div>';
    return h.slice(0,j)+corpo;
  }
  function ajusta(h,k){
    if(typeof h!=='string')return h;
    h=semCartao(h);   /* o cartão por obra não tem mais propósito em nenhuma tela */
    if(k==='obrascompras'){h=botoes(h);h=abaConcluidas(h)}
    return h;
  }
  /* (30/11 22:50) ele: "Hide them" — propostas SEM NENHUM PRODUTO (na maioria Pós-venda AT 104xxx/106xxx/110-xxx e linhas
     do Painel sem itens) não entram em Obras & Compras: não há o que comprar nem enviar. Nada é apagado — só esta tela não as mostra.
     Truque: durante a montagem da tela, S.db.propostas fica sem essas propostas; depois volta igual. A ponte aparece no topo. */
  var semProdutos=function(p){return T(function(){var t=tPropostaB(p.id);return !((t.rows||[]).length)},false)};
  V.vazias=function(){return props().filter(function(p){return ABERTA.indexOf(p.estado)>=0&&semProdutos(p)})};
  function semVazias(f,self,args){
    var todas=S.db.propostas,vaz=V.vazias(),fora={};vaz.forEach(function(p){fora[p.id]=1});
    var ativas=todas.filter(function(p){return ABERTA.indexOf(p.estado)>=0}).length;
    var h;try{S.db.propostas=todas.filter(function(p){return !fora[p.id]});h=f.apply(self,args)}finally{S.db.propostas=todas}
    if(typeof h==='string'&&vaz.length){
      var ponte='<div class="sub mb-2" style="font-size:12.5px">'+N(ativas)+' propostas em andamento = <b>'+N(ativas-vaz.length)+' com produtos</b> (abaixo) + '+N(vaz.length)+' sem nenhum produto (Pós-venda AT e linhas do Painel sem itens), que não aparecem aqui.</div>';
      var i=h.indexOf('<div class="row g-3 mb-3">');h=i>=0?h.slice(0,i)+ponte+h.slice(i):ponte+h}
    return h;
  }
  ['obrascompras','epainel','oc'].forEach(function(k){var f=SCREENS[k];if(typeof f!=='function')return;
    SCREENS[k]=function(){if(k==='obrascompras')T(function(){V.aplicaMestra()});var h=k==='obrascompras'?semVazias(f,this,arguments):f.apply(this,arguments);return ajusta(h,k)}});
})();
