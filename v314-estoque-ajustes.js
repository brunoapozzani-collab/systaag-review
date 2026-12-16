/* v314b · ESTOQUE — dois ajustes achados na auditoria do departamento — 16/12/2026 (Bruno, 14:32: "make sure that
   everything is working accordingly")
   1. QUEM VÊ A LISTA DE PRODUTOS ABRE A FICHA DO PRODUTO. O perfil "Estoque e compras" (Izaque, Robson) tem a lista
      (Base › Produtos) mas a ficha (#/produto/…) respondia "Sem acesso" — e é para ela que as linhas do Estoque, do
      Cortar Rolo e da página da unidade levam. Regra geral, para qualquer perfil: se a tela "dbprodutos" está liberada
      e ninguém escreveu um valor para "produto", a ficha recebe o mesmo nível da lista. Um valor escrito pelo gestor em
      Usuários e permissões (inclusive 0) continua mandando.
   2. NÚMEROS DO ESTOQUE › ENTRADAS À BRASILEIRA (regra de 15/09: milhar com ponto, decimal com vírgula). O resumo no
      alto da tela mostrava "5328 unidades", "4435 no cliente", "A comprar 4009.9" → 5.328 · 4.435 · 4.009,9.
      Só os números do resumo (as etiquetas do alto); séries, propostas e datas da tabela não são tocadas.
   Guarda própria (__v314estajustes). */
(function(){
'use strict';
if(window.__v314estajustes)return;window.__v314estajustes=true;
var V=window.V314EA={acessos:0,numeros:0};
var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};

/* ---------- 1 · a ficha do produto segue a lista de produtos ---------- */
V.acesso=function(){
  var n=0,P=T(function(){return S.db.perfisAcesso},null);if(!Array.isArray(P))return 0;
  P.forEach(function(p){var t=p&&p.regra&&p.regra.tela;if(!t)return;
    if(t.dbprodutos!=null&&+t.dbprodutos>=1&&t.produto==null){t.produto=+t.dbprodutos;n++}});
  V.acessos+=n;return n;
};
V.acesso();
try{window.addEventListener('v172-pronta',function(){V.acesso()})}catch(e){}

/* ---------- 2 · números do resumo de Entradas em pt-BR ---------- */
var br=function(txt){
  return String(txt).replace(/(^|[^\d.,\/-])(\d{1,3}(?:\d{3})+|\d+)(\.\d+)?(?![\d.,\/-])/g,function(m,a,i,d){
    if(i.length<4&&!d)return m;
    if(d&&d.length===4)return m;            /* 5.328 já está à brasileira (ponto de milhar) */
    var v=parseFloat(i+(d||''));if(!isFinite(v))return m;
    return a+v.toLocaleString('pt-BR',{maximumFractionDigits:2});
  });
};
V.br=br;
V.numeros=function(){
  if(T(function(){return route().k},'')!=='entradas')return 0;
  var m=document.getElementById('main');if(!m)return 0;var n=0;
  var alvo=m.querySelectorAll('.eq .k, .eq .sub, h1 .chip, span.chip.rowlink > b');
  for(var i=0;i<alvo.length;i++){var el=alvo[i];if(el.closest('table'))continue;
    for(var j=0;j<el.childNodes.length;j++){var nd=el.childNodes[j];if(nd.nodeType!==3)continue;
      var a=nd.nodeValue,b=br(a);if(a!==b){nd.nodeValue=b;n++}}}
  V.numeros.n=(V.numeros.n||0)+n;return n;
};
try{
  if(typeof window.renderMain==='function'&&!window.renderMain.__v314ea){
    var _m=window.renderMain;
    window.renderMain=function(){try{V.acesso()}catch(e){}var r=_m.apply(this,arguments);
      try{V.numeros();setTimeout(V.numeros,0);setTimeout(V.numeros,350)}catch(e){}return r};
    window.renderMain.__v314ea=1;
  }
}catch(e){}
})();
