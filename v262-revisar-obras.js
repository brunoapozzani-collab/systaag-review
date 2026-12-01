/* =====================================================================================================
   v262 · REVISAR AS OBRAS DE "A COMPRAR" COM O IZAQUE (Bruno, 30/11/2026)
   “i will sit down with Izaque and go one by one to know if this proposal was concluded or not … i need to have a
    button to basically say concluded so that it doesn't have to show in that screen anymore.”
   Decisões dele (30/11):
   · "Concluída" fecha a OBRA INTEIRA — igual à Entrega Técnica: obra Concluída (vira cliente do Pós-venda) e todas as
     propostas dela que ainda estavam vendida/em obra passam a concluída. Venda sem obra: a própria proposta fica concluída.
   · Antes da conversa, sai sozinho o que a Planilha Mestra (Painel de Controle) já diz que acabou: status "concluido"
     → obra concluída; "cancelada" → propostas perdidas (motivo: obra cancelada no Painel). O Painel vence (regra de 13/09).
   · Revisão UMA OBRA POR TELA: #/revisarobras — Concluída / Ainda aberta / Não sei → próxima.
   · Os botões "Criar cotação do que falta" saem de Obras & Compras (a cotação é feita de dentro da proposta);
     o menu Cotações continua, para as cotações que já existem.
   · Tudo é reversível: cada fechamento guarda o "antes" e o resumo tem "Reabrir".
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
  function marcar(key,d){var a=alvo(key);if(!a.r)return;a.r.revisaoCompras={d:d,em:hoje(),por:quem()||'—',origem:'revisao'};put(a.t,a.r,d==='aberta'?'revisão de compras: ainda aberta':'revisão de compras: não sei')}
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

  /* ---------- ações dos botões ---------- */
  V.decide=function(key,d){
    var ok=function(){V.depois=key;location.hash='#/revisarobras';T(function(){render()})};
    if(d==='concluida'){
      var a=alvo(key);var nome=a.t==='obras'?a.r.nome:('a venda '+a.r.numero);
      var faz=function(){run(function(){if(a.t==='obras')fecharObra(a.r.id,'concluida','revisao');else fecharVenda(a.r.id)},'Concluída — saiu de Obras & Compras');ok()};
      var msg='<b>'+E(nome)+'</b> está concluída?<div class="sub mt-1">A obra fecha como na Entrega Técnica (vira cliente do Pós-venda) e as propostas dela saem da lista de compras. Dá para reabrir no resumo.</div>';
      if(typeof window.confirmModal==='function')window.confirmModal(msg,faz);else if(confirm('Concluir '+nome+'?'))faz();
      return;
    }
    run(function(){marcar(key,d)},d==='aberta'?'Anotado: ainda aberta':'Anotado: não sei — fica no resumo');ok();
  };
  V.reabrir=function(key){var faz=function(){run(function(){reabrir(key)},'Reaberta — voltou para a lista')};
    if(typeof window.confirmModal==='function')window.confirmModal('Reabrir esta obra/venda? Ela volta para Obras & Compras.',faz);else faz()};
  V.rever=function(key){V.foco=key;location.hash='#/revisarobras'};

  /* ---------- 2 · a tela: uma obra por vez ---------- */
  var CSS='<style>#v262 .big{font-size:44px;font-weight:700;line-height:1}#v262 .bar{height:10px;border-radius:6px;background:rgba(127,127,127,.18);overflow:hidden}#v262 .bar>i{display:block;height:100%;background:#0d6efd}'+
    '#v262 .opt{flex:1;min-width:180px;padding:18px 12px;border-radius:14px;border:0;font-size:17px;font-weight:600;color:#fff}#v262 .opt small{display:block;font-weight:400;font-size:12px;opacity:.9;margin-top:4px}'+
    '#v262 .ok{background:#198754}#v262 .ab{background:#0d6efd}#v262 .ns{background:#6c757d}#v262 .pill{display:inline-block;padding:3px 10px;border-radius:20px;font-size:12px;font-weight:600;background:rgba(127,127,127,.15)}</style>';
  function proximo(L){
    if(V.foco){var f=L.find(function(x){return x.key===V.foco});V.foco=null;if(f)return f}
    var pend=L.filter(function(x){return !x.dec});if(!pend.length)return null;
    if(V.depois){var i=L.findIndex(function(x){return x.key===V.depois});V.depois=null;
      for(var k=1;k<=L.length;k++){var y=L[(i+k)%L.length];if(y&&!y.dec)return y}}
    return pend[0];
  }
  function cartao(x,L){
    var o=x.oid?get('obras',x.oid):null;
    var ps=(x.oid?abertasDaObra(x.oid):[get('propostas',x.pr)]).filter(Boolean);
    var st=o?(o.statusPlanilha||'sem linha no Painel'):'venda sem obra';
    var prsHtml=ps.map(function(p){return '<a class="pill me-1 mb-1" href="#/ocprop/'+E(p.id)+'">nº '+E(p.numero)+' · '+E(p.estado==='em_obra'?'em obra':p.estado)+'</a>'}).join('');
    var feitas=L.filter(function(y){return y.dec}).length,tot=L.length,pos=L.indexOf(x)+1;
    var dec=x.dec?'<div class="mt-2"><span class="pill">já marcada: '+E(x.dec.d==='aberta'?'ainda aberta':'não sei')+' · '+E(dBRx(x.dec.em))+'</span></div>':'';
    return '<div class="sub mb-1">Obra '+N(pos)+' de '+N(tot)+' · decididas '+N(feitas)+' · faltam '+N(tot-feitas)+'</div><div class="bar mb-3"><i style="width:'+(tot?Math.round(feitas/tot*100):0)+'%"></i></div>'+
      '<div class="card p-4 mb-3"><div class="sub" style="letter-spacing:1px;font-weight:700;font-size:11px">'+(o?'OBRA · PAINEL DE CONTROLE: '+E(String(st).toUpperCase()):'VENDA SEM OBRA · NÃO ESTÁ NO PAINEL DE CONTROLE')+'</div>'+
      '<h3 class="mt-1 mb-2">'+E(x.nome)+'</h3><div class="mb-3">'+prsHtml+'</div>'+
      '<div class="d-flex gap-4 flex-wrap mb-1"><div><div class="big">'+N(x.un)+'</div><div class="sub">unidades que faltam</div></div><div><div class="big">'+N(x.itens)+'</div><div class="sub">produtos</div></div><div><div class="big" style="font-size:30px;padding-top:12px">'+E(R$(x.custo))+'</div><div class="sub">custo a comprar</div></div></div>'+dec+
      '<div class="d-flex gap-2 flex-wrap mt-4">'+
        '<button class="opt ok" onclick="V262.decide(\''+J(x.key)+'\',\'concluida\')"><i class="bi bi-check2-circle me-1"></i>Concluída<small>sai da lista de compras</small></button>'+
        '<button class="opt ab" onclick="V262.decide(\''+J(x.key)+'\',\'aberta\')"><i class="bi bi-hourglass-split me-1"></i>Ainda aberta<small>continua a comprar</small></button>'+
        '<button class="opt ns" onclick="V262.decide(\''+J(x.key)+'\',\'nao_sei\')"><i class="bi bi-question-circle me-1"></i>Não sei<small>fica no resumo para ver depois</small></button>'+
      '</div></div>';
  }
  function resumo(L){
    var ab=L.filter(function(x){return x.dec&&x.dec.d==='aberta'}),ns=L.filter(function(x){return x.dec&&x.dec.d==='nao_sei'});
    var fe=V.fechadas(),fm=fe.filter(function(x){return x.r.origem==='mestra'}),fr=fe.filter(function(x){return x.r.origem!=='mestra'});
    var lin=function(xs,btn){return xs.length?'<div class="tblwrap"><table class="tbl"><tbody>'+xs.map(function(x){return '<tr><td><b>'+E(x.nome)+'</b>'+(x.r?'<div class="sub">'+E(x.r.d==='cancelada'?'cancelada':'concluída')+' em '+E(dBRx(x.r.em))+' · '+E(x.r.por)+'</div>':'<div class="sub">'+N(x.un)+' unidades · '+E(R$(x.custo))+'</div>')+'</td><td class="text-end">'+btn(x)+'</td></tr>'}).join('')+'</tbody></table></div>':'<div class="sub">Nenhuma.</div>'};
    var reb=function(x){return '<button class="btn-soft" onclick="V262.reabrir(\''+J(x.key)+'\')">Reabrir</button>'};
    var rev=function(x){return '<button class="btn-soft" onclick="V262.rever(\''+J(x.key)+'\')">Rever</button>'};
    return '<div class="row g-3">'+
      '<div class="col-md-6"><div class="card p-3 h-100"><h6>Concluídas na revisão ('+N(fr.length)+')</h6>'+lin(fr,reb)+'</div></div>'+
      '<div class="col-md-6"><div class="card p-3 h-100"><h6>Não sei ('+N(ns.length)+')</h6>'+lin(ns,rev)+'</div></div>'+
      '<div class="col-md-6"><div class="card p-3 h-100"><h6>Ainda abertas ('+N(ab.length)+')</h6>'+lin(ab,rev)+'</div></div>'+
      '<div class="col-md-6"><div class="card p-3 h-100"><h6>Fechadas pela Planilha Mestra ('+N(fm.length)+')</h6><div class="sub mb-2">O Painel de Controle já dizia concluído/cancelada — saíram antes da revisão.</div>'+lin(fm,reb)+'</div></div>'+
    '</div>';
  }
  SCREENS.revisarobras=function(){
    V.aplicaMestra();
    var L=V.lista(),x=proximo(L);
    var feitas=L.filter(function(y){return y.dec}).length;
    var topo='<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3"><div><h2 class="mb-0">Revisar obras com o Estoque</h2>'+
      '<div class="sub">'+N(L.length)+' na lista de compras = '+N(L.filter(function(y){return y.oid}).length)+' obras + '+N(L.filter(function(y){return !y.oid}).length)+' vendas sem obra · decididas '+N(feitas)+' · faltam '+N(L.length-feitas)+'</div></div>'+
      '<a class="btn-soft" href="#/obrascompras"><i class="bi bi-arrow-left me-1"></i>Obras & Compras</a></div>';
    var corpo=x?cartao(x,L):'<div class="card p-4 mb-3 text-center"><div style="font-size:40px">✓</div><h4>Todas revisadas</h4><div class="sub">Nada mais para decidir. Abaixo o resumo — dá para reabrir ou rever qualquer uma.</div></div>';
    return CSS+'<div id="v262">'+topo+corpo+'<h5 class="mt-4 mb-2">Resumo</h5>'+resumo(L)+'</div>';
  };
  T(function(){if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.revisarobras=['propostas','obras','unidades','pedidos']});
  T(function(){if(typeof SEC_OF==='object')SEC_OF.revisarobras=SEC_OF.obrascompras||'est'});
  T(function(){if(typeof LABEL==='object')LABEL.revisarobras='Revisar obras'});

  /* ---------- 3 · Obras & Compras: sem botões de cotação, com a revisão ---------- */
  var reBtn=/<td><button class="btn-apple" onclick="FI\.cotar\('([^']+)'\)"><i class="bi bi-cart me-1"><\/i>Criar cotação do que falta<\/button><\/td>/g;
  function ajusta(h){
    if(typeof h!=='string'||h.indexOf('id="fi_falta"')<0)return h;
    h=h.replace(reBtn,function(m,key){var d=decisao(key);
      var chip=d?'<span class="pill" style="display:inline-block;padding:2px 8px;border-radius:20px;font-size:11px;background:rgba(127,127,127,.15);margin-right:6px">'+(d.d==='aberta'?'aberta ✓':'não sei')+'</span>':'';
      return '<td class="text-end" style="white-space:nowrap">'+chip+'<button class="btn-soft" onclick="V262.rever(\''+J(key)+'\')"><i class="bi bi-check2-square me-1"></i>Revisar</button></td>'});
    h=h.replace(/ O botão abre a cotação já preenchida com os itens, o fornecedor padrão da marca, a obra, a unidade e a proposta\./,' A cotação é feita de dentro de cada proposta.');
    h=h.replace(/(<h6 class="mb-0">(?:<i class="bi bi-cart me-1"><\/i>)?A comprar — )crie a cotação do que falta/,'$1o que falta');
    /* o botão da revisão, no topo do cartão */
    var L=V.lista(),f=L.filter(function(x){return x.dec}).length;
    var btn='<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2"><div class="sub">Revisão com o Estoque: <b>'+N(f)+'</b> de <b>'+N(L.length)+'</b> decididas'+(V.mestraN?' · '+N(V.mestraN)+' já fechadas pela Planilha Mestra':'')+'</div>'+
      '<a class="btn-apple" href="#/revisarobras"><i class="bi bi-list-check me-1"></i>Revisar uma por uma</a></div>';
    h=h.replace(/(<div class="card p-3 mb-3" id="fi_falta"[^>]*>)/,'$1'+btn);
    return h;
  }
  window.addEventListener('v172-pronta',function(){setTimeout(function(){T(function(){var k=route().k;if(k==='obrascompras'||k==='revisarobras')render()})},300)});
  ['obrascompras','epainel','oc'].forEach(function(k){var f=SCREENS[k];if(typeof f!=='function')return;
    SCREENS[k]=function(){if(k==='obrascompras')T(function(){V.aplicaMestra()});return ajusta(f.apply(this,arguments))}});
})();
