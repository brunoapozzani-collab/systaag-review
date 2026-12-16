/* v314 · TODO PRODUTO TEM A FORMA COMPLETA DO CADASTRO — 16/12/2026 (Bruno, 14:32)
   "why is the estoque department not working. I just went to entradas and it didn't work."
   O que era: a carga da planilha do Izaque de 30/11 (v263) criou 111 produtos só com nome/marca/categoria/custo/preço —
   sem "rastreio" (e sem fase, tipo, ncm, unidade, fotos…). Estoque › Entradas escreve o rastreio de cada produto que tem
   unidade (p.rastreio.toUpperCase()) e a página do produto também: no primeiro desses produtos a tela quebrava e o
   sistema voltava para o Painel Geral. As outras 15 telas do Estoque não leem esse campo, por isso só Entradas caía.
   O conserto (na função, não na tela):
   · V314PC.forma(p) = UMA forma para todo produto. Só PREENCHE o que falta (undefined/null) — nunca troca um valor
     que alguém já pôs. Rastreio que falta = 'serial', a mesma regra de todo produto criado de planilha no sistema
     (v140 inventário, v141 tabela de preços, v165/v169 propostas, A.novoProduto). Muda-se em Base › Produtos.
   · roda ao abrir, quando a base da nuvem chega (v172-pronta) e antes de cada tela ser desenhada — um produto magro
     que chegue de qualquer carga futura, de qualquer computador, nunca mais derruba uma tela.
   · a v263 passa a criar o produto já completo.
   · esta camada NÃO grava sozinha: o que ela completa segue junto na próxima gravação normal da base.
   Guarda própria (__v314prodcompleto). */
(function(){
'use strict';
if(window.__v314prodcompleto)return;window.__v314prodcompleto=true;
var V=window.V314PC={completados:0,ids:{}};
var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
var falta=function(v){return v===undefined||v===null};
var LISTAS=['fotos','portas','ncm_hist'];

/* devolve as chaves que preencheu (lista vazia = o produto já estava completo) */
V.forma=function(p){
  var add=[];if(!p||typeof p!=='object')return add;
  var poe=function(k,v){if(falta(p[k])){p[k]=v;add.push(k)}};
  poe('nome','');poe('marca','');poe('categoria','');
  poe('rastreio','serial');
  poe('custo',0);poe('preco',0);
  poe('tipo','pç');
  poe('fase',T(function(){return FASE_PRODUTO[p.categoria]},null)||'instalacao');
  poe('unidade','un');poe('unidade_venda','Unidade');
  poe('ncm','');poe('cst','');poe('cod_fornecedor','');
  poe('apelido','');poe('nome_comercial',String(p.nome||''));poe('fornecedor','');
  poe('descricao','');poe('garantia_meses',12);poe('desconto_max',0);
  poe('receita_id','r_none');
  LISTAS.forEach(function(k){if(!Array.isArray(p[k])){p[k]=[];add.push(k)}});
  return add;
};
/* o teste barato: só entra em forma() quem não tem um dos campos que as telas leem sem perguntar */
var magro=function(p){return !p||falta(p.rastreio)||falta(p.categoria)||falta(p.marca)||falta(p.nome)||!Array.isArray(p.fotos)||!Array.isArray(p.portas)||!Array.isArray(p.ncm_hist)||falta(p.tipo)||falta(p.fase)};
V.magros=function(){return T(function(){return S.db.produtos.filter(magro)},[])};
V.passa=function(){
  var n=0,ps=T(function(){return S.db.produtos},null);if(!Array.isArray(ps))return 0;
  for(var i=0;i<ps.length;i++){var p=ps[i];if(p&&magro(p)){var a=V.forma(p);if(a.length){n++;V.ids[p.id]=a}}}
  if(n){V.completados+=n;try{console.info('v314: '+n+' produto(s) completados para a forma única do cadastro')}catch(e){}}
  return n;
};

/* 1 · já */
V.passa();
/* 2 · quando a base da nuvem chega */
try{window.addEventListener('v172-pronta',function(){V.passa()})}catch(e){}
/* 3 · antes de cada tela ser desenhada (o que chega dos colegas em tempo real cai aqui) */
try{
  if(typeof window.render==='function'&&!window.render.__v314pc){
    var _r=window.render;
    window.render=function(){try{V.passa()}catch(e){}return _r.apply(this,arguments)};
    window.render.__v314pc=1;
  }
  if(typeof window.renderMain==='function'&&!window.renderMain.__v314pc){
    var _m=window.renderMain;
    window.renderMain=function(){try{V.passa()}catch(e){}return _m.apply(this,arguments)};
    window.renderMain.__v314pc=1;
  }
}catch(e){}
})();
