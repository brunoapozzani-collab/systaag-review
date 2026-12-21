/* =====================================================================================================
   v265 · ESTOQUE › PAINEL GERAL EM REAIS (Bruno, 01/12/2026 13:47)
   "How much in reais? it needs to show in reais and on the bottom the unidade (products)" — os três cartões
   O QUE DEVEMOS AOS CLIENTES · ESTOQUE LIVRE · SEM PROPÓSITO passam a ter o VALOR em R$ como número grande e as unidades
   logo embaixo. Regra de custo dele (01/11): o que vendemos → custo de catálogo; o que temos no estoque → custo de compra
   (unidade sem custo de compra entra pelo custo de catálogo, dito assim). Números em pt-BR (4.032,9 — nunca 4032.8999999).
   Mesmos números das telas: devemos = Σ (vendido − no cliente) das linhas das propostas em andamento (= o número do cartão);
   vendável = unidades livres + separadas, sem consignado e patrimônio (= o número do cartão).
   As outras camadas redesenham estes cartões depois de nós, então a troca é feita na tela já desenhada.
   ===================================================================================================== */
(function(){
  'use strict';
  if(window.V265)return;
  var V=window.V265={};
  var T=function(f,d){try{var v=f();return v===undefined?d:v}catch(e){return d}};
  var N=function(v){return (+v||0).toLocaleString('pt-BR',{maximumFractionDigits:1})};
  var R$=function(v){return 'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:0})};
  var cat=function(pid){return +((get('produtos',pid)||{}).custo)||0};

  /* v347 (21/12): o cartão deixava de fora o que é vendido por medida (cabo por metro, painel por m²) e dizia 3.651,7 un.
     logo acima de "3.721,7 vendidas = 0 já no cliente + 3.721,7 que as propostas ainda pedem" — dois números sem ponte no
     mesmo cartão. Regra dele (06/11 e 07/12): medido também é devido e também se compra. Agora entra, e o cartão diz quanto é. */
  V.devemos=function(){var q=0,v=0,sem=0,med=0;T(function(){Q.compute().rows.forEach(function(r){var p=Math.max(0,r.qtd-r.ent);if(!p)return;q+=p;if(T(function(){return isMedido(r.pid)},false))med+=p;var c=cat(r.pid);if(c)v+=p*c;else sem+=p})});return {q:Math.round(q*10)/10,v:v,sem:sem,med:Math.round(med*10)/10}};
  V.vendavel=function(){var us=T(function(){return S.db.unidades.filter(function(u){return ['livre','alocado'].indexOf(bucketOf(u))>=0&&u.natureza!=='consignado'&&u.natureza!=='patrimonio'})},[]);
    var vc=0,nc=0,vk=0,nk=0,sem=0;us.forEach(function(u){if(+u.custo>0){vc+=+u.custo;nc++}else{var c=cat(u.produto_id);if(c){vk+=c;nk++}else sem++}});return {q:us.length,vc:vc,nc:nc,vk:vk,nk:nk,sem:sem}};

  /* números soltos no texto (5285.9 · 4078.9 · 4032.8999999999996 · 4087) → pt-BR; só nos textos, nunca em atributos;
     "630.241" (já pt-BR, ponto de milhar com 3 dígitos) não é tocado */
  function brNo(el){var w=document.createTreeWalker(el,NodeFilter.SHOW_TEXT),n,L=[];while((n=w.nextNode()))L.push(n);
    L.forEach(function(t){t.nodeValue=t.nodeValue.replace(/(^|[^\d.,])(\d+\.(?:\d{1,2}|\d{4,})|\d{4,})(?![\d.,])/g,function(m,a,x){return a+N(parseFloat(x))})})}
  function grande(card,valor,unid){var big=card.children[1];if(!big)return;big.innerHTML=valor;
    var u=document.createElement('div');u.className='v265u';u.style.cssText='font-size:15px;font-weight:700;margin:2px 0 4px';u.innerHTML=unid;big.after(u)}
  function aplica(){T(function(){
    if(T(function(){return route().k},'')!=='epainel')return;var m=document.getElementById('main');if(!m)return;
    [].slice.call(m.querySelectorAll('.card')).forEach(function(c){var tx=(c.innerText||'').trim();if(c.dataset.v265)return;
      if(/^O QUE DEVEMOS AOS CLIENTES/i.test(tx)){c.dataset.v265=1;var d=V.devemos();
        grande(c,R$(d.v),N(d.q)+' un.'+(d.med?' <span class="sub" style="font-weight:400;font-size:12px">· inclui '+N(d.med)+' vendidos por medida (m / m²)</span>':'')+(d.sem?' <span class="sub" style="font-weight:400;font-size:12px">· '+N(d.sem)+' sem custo de catálogo (fora do valor)</span>':'')+'<div class="sub" style="font-size:11px;font-weight:400">ao custo de catálogo (o que a venda considerou)</div>')}
      else if(/^ESTOQUE LIVRE/i.test(tx)){c.dataset.v265=1;var e=V.vendavel();
        grande(c,R$(e.vc+e.vk),N(e.q)+' un.'+'<div class="sub" style="font-size:11px;font-weight:400">'+R$(e.vc)+' ao custo de compra ('+N(e.nc)+' un.)'+(e.nk?' + '+R$(e.vk)+' ao custo de catálogo ('+N(e.nk)+' un. sem custo de compra)':'')+(e.sem?' · '+N(e.sem)+' sem custo nenhum':'')+'</div>')}
      else if(/^SEM PROPÓSITO/i.test(tx)){c.dataset.v265=1;var mm=/R\$\s*([\d.]+)\s*parados/.exec(tx),qq=/SEM PROPÓSITO\s*([\d.]+)\s*un/i.exec(tx),sc=/([\d.]+)\s*sem custo/.exec(tx);
        if(mm&&qq)grande(c,'R$ '+mm[1],qq[1]+' un.'+(sc?' <span class="sub" style="font-weight:400;font-size:12px">· '+sc[1]+' sem custo de compra (fora do valor)</span>':''))}
      else return;
      var sub=c.querySelector(':scope > .sub:last-child');if(sub)brNo(sub);
    })})}
  var obs=new MutationObserver(function(){aplica()});
  var liga=function(){var m=document.getElementById('main');if(m){obs.observe(m,{childList:true,subtree:true});aplica()}else setTimeout(liga,500)};liga();
})();
