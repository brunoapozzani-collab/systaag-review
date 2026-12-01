/* =====================================================================================================
   v264 · LIMPEZAS COM TRAVA (Bruno, 30/11/2026 23:11)
   1. "remove all 721 products that are located in SP inventory … we will upload all the products that are in inventory SP
      and they need to be flawless" — as 721 unidades do Estoque Principal SP são TODAS da nossa carga "Alocado" da planilha
      do Izaque de 25/11 (lote IZAQUE-2511-ALOC), não de Izaque/Robson. A base compartilhada bloqueia mais de 150 exclusões
      de uma vez (v197) — com razão. Então a remoção é um botão em Base (exclusões só na Base, regra de 05/11), só para
      Gestor, que pede para DIGITAR o número de unidades antes; uma cópia completa fica guardada antes de apagar.
   2. "make it a little bit hard to just limpar … limpar something can't be so simple as simply press a button" —
      "Limpar seleção" (na proposta, Estoque) vira "Desmarcar tudo" e pede confirmação. (Ele só desmarca as caixas; não
      apaga nada — conferido em 30/11: a proposta 13.132 continua 304 vendidos · 59 no cliente.)
   ===================================================================================================== */
(function(){
  'use strict';
  if(window.V264)return;
  var V=window.V264={LOTE:'IZAQUE-2511-ALOC'};
  var T=function(f,d){try{var v=f();return v===undefined?d:v}catch(e){return d}};
  var N=function(v){return (+v||0).toLocaleString('pt-BR')};
  var gestor=function(){return T(function(){return QUEM.isGestor()},false)};
  V.alvo=function(){return (S.db.unidades||[]).filter(function(u){return u.lote_import===V.LOTE&&u.estado!=='entregue'})};

  /* ---------- 1 · remover a carga "Alocado 25/11" do Estoque Principal SP ---------- */
  V.abrir=function(){
    var n=V.alvo().length;if(!n)return toast('Nada para remover.');
    if(!gestor())return toast('Só Gestor pode remover em massa.',true);
    var id='v264_'+Math.random().toString(36).slice(2,7);var c=document.createElement('div');c.className='card p-3 shadow';
    c.style.cssText='position:fixed;left:50%;top:18%;transform:translateX(-50%);z-index:9999;min-width:380px;max-width:540px';
    c.innerHTML='<div style="font-size:14px"><b>Remover '+N(n)+' unidades do Estoque Principal SP</b><div class="sub mt-1">Todas vieram da nossa carga "Alocado" da planilha do Izaque de 25/11 — nenhuma foi lançada por Izaque ou Robson. O inventário SP será carregado de novo, inteiro, depois da conferência com o Izaque. Uma cópia completa fica guardada neste computador antes de apagar.</div>'+
      '<div class="mt-2">Para confirmar, digite <b>'+n+'</b>:</div><input id="'+id+'_i" class="form-control form-control-sm mt-1" autocomplete="off"></div>'+
      '<div class="d-flex justify-content-end gap-2 mt-3"><button class="btn-soft" id="'+id+'_n">Cancelar</button><button class="btn-apple" id="'+id+'_y" disabled style="background:#b42318">Remover '+N(n)+'</button></div>';
    document.body.appendChild(c);var inp=c.querySelector('#'+id+'_i'),y=c.querySelector('#'+id+'_y');
    inp.oninput=function(){y.disabled=inp.value.trim()!==String(n)};
    c.querySelector('#'+id+'_n').onclick=function(){c.remove()};
    y.onclick=function(){c.remove();V.remover(n)};
    setTimeout(function(){inp.focus()},50);
  };
  V.remover=function(esperado){
    var alvo=V.alvo();if(alvo.length!==esperado)return toast('O número mudou ('+alvo.length+'). Nada foi removido.',true);
    try{localStorage.setItem('systaag_backup_principalSP',JSON.stringify({em:new Date().toISOString(),por:S.user||'',unidades:alvo}))}catch(e){return toast('Não consegui guardar a cópia de segurança — nada foi removido.',true)}
    var ids={};alvo.forEach(function(u){ids[u.id]=1});
    window.__v172ApagarEmMassa=true;   /* liberado só para esta remoção, pedida e confirmada pelo Gestor */
    run(function(){S.db.unidades=S.db.unidades.filter(function(u){return !ids[u.id]})},N(alvo.length)+' unidades removidas do Estoque Principal SP');
    var t0=Date.now(),iv=setInterval(function(){var f=T(function(){return NUVEM_BASE.estado().fila},0);if(!f||Date.now()-t0>120000){clearInterval(iv);window.__v172ApagarEmMassa=false}},1500);
  };
  V.desfazer=function(){var b=JSON.parse(localStorage.getItem('systaag_backup_principalSP')||'null');if(!b)throw new Error('sem cópia');
    run(function(){b.unidades.forEach(function(u){if(!get('unidades',u.id))S.db.unidades.push(u)})},'Unidades devolvidas ao Estoque Principal SP');return b.unidades.length};

  var cartao=function(){var n=V.alvo().length;if(!n)return '';
    return '<div class="card p-3 mb-3" style="border-left:4px solid #b42318"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><div><b>Estoque Principal SP: '+N(n)+' unidades da carga "Alocado" (planilha do Izaque, 25/11)</b><div class="sub">Pedido do Bruno (30/11): sair do inventário até a contagem real do SP ser carregada.</div></div>'+
      '<button type="button" class="btn-soft" style="color:#b42318" onclick="V264.abrir()"><i class="bi bi-trash3 me-1"></i>Remover '+N(n)+'…</button></div></div>'};
  /* o cartão aparece na Base (Base de dados e Base › Produtos — onde a Base abre). Outras camadas re-embrulham essas telas
     depois de nós, então o cartão entra na tela já desenhada (depois de cada renderMain), não no HTML. */
  function poeCartao(){T(function(){var k=route().k;if(k!=='dbprodutos'&&k!=='basedados')return;if(!gestor())return;var m=document.getElementById('main');if(!m||m.querySelector('#v264card'))return;
    var c=cartao();if(!c)return;var d=document.createElement('div');d.id='v264card';d.innerHTML=c;var h=m.querySelector('h1,h2,.page-head');if(h&&h.parentElement===m)h.after(d);else m.prepend(d)})}
  var rm=window.renderMain;if(typeof rm==='function')window.renderMain=function(){var r=rm.apply(this,arguments);setTimeout(poeCartao,0);return r};
  window.addEventListener('hashchange',function(){setTimeout(poeCartao,300)});

  /* ---------- 2 · "Limpar seleção" → "Desmarcar tudo", com confirmação ---------- */
  V.desmarcar=function(){var n=T(function(){return (S.opSel&&(S.opSel.length||Object.keys(S.opSel).length))||0},0);
    var faz=function(){S.opSel=null;S.opF=null;renderMain()};
    if(typeof window.confirmModal==='function')window.confirmModal('Desmarcar '+(n?N(n)+' produto(s) marcados':'todos os produtos marcados')+'?<div class="sub mt-1">Só tira as marcas das caixas — nada é apagado.</div>',faz);else if(confirm('Desmarcar tudo?'))faz()};
  /* outras camadas re-embrulham a tela da proposta depois de nós: troca o botão na tela já desenhada (observador do #main) */
  function trocaBotao(){T(function(){var m=document.getElementById('main');if(!m)return;
    [].slice.call(m.querySelectorAll('button')).forEach(function(b){if(b.dataset.v264||!/^\s*Limpar seleção\s*$/.test(b.textContent||''))return;
      if(!/S\.opSel=null/.test(b.getAttribute('onclick')||''))return;b.dataset.v264='1';b.textContent='Desmarcar tudo';b.setAttribute('onclick','V264.desmarcar()')})})}
  var obs=new MutationObserver(function(){trocaBotao()});
  var liga=function(){var m=document.getElementById('main');if(m){obs.observe(m,{childList:true,subtree:true});trocaBotao()}else setTimeout(liga,500)};liga();
})();
