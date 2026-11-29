/* =====================================================================================================
   v244 · FORNECEDOR CADASTRADO DE DENTRO DA COTAÇÃO (Bruno, 29/11/2026)
   “supplier register from the quote. we need to have this ability from the quote area.”
   · Estoque › Cotações › (uma cotação) › “Adicionar orçamento” / “Editar”: o campo Fornecedor ganhou
       – o botão “+ Novo fornecedor” logo abaixo da lista, e
       – a última opção da própria lista: “+ Novo fornecedor…”.
     Os dois abrem O MESMO formulário da Base (window.fornForm — Base de dados › Fornecedores › “Novo Fornecedor”),
     que grava na MESMA tabela (S.db.fornecedores) pelo MESMO put('fornecedores', …). Não existe segunda lista nem
     texto livre: o orçamento continua guardando o fornecedor que está na Base.
   · Ao salvar: o fornecedor passa a existir na Base, a lista do orçamento já vem com ele escolhido, e o que já estava
     digitado no orçamento (prazo, validade, pagamento, moeda, observações, itens) continua lá — o rascunho do orçamento
     (S.cqEdit.o) não é tocado, só o campo fornecedor.
   · Duplicata impossível: se já existe fornecedor com o mesmo nome (maiúsculas, acentos e espaços a mais não contam) ou
     com o mesmo CNPJ, nada é criado — o que já existe é escolhido e o sistema avisa. A mesma regra passa a valer no
     formulário da Base (put('fornecedores')), porque a regra mora no cadastro, não na tela.
   · Quem pode cadastrar é quem já podia na Base (papel Gestor — a regra é a do próprio formulário).
   · Nenhum botão de excluir aqui: excluir fornecedor continua só na Base.
   Não mexe em código antigo: embrulha SCREENS.cotacao (HTML do formulário), CQ.ed (a opção da lista) e put (duplicata).
   ===================================================================================================== */
(function(){
  'use strict';
  if(window.V244)return;
  var NOVO='__v244_novo_fornecedor__';
  var V=window.V244={NOVO:NOVO};

  /* ---------- comparação: caixa, acentos e espaços a mais não contam ---------- */
  var nz=V.nz=function(s){return String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim()};
  var soDig=V.soDig=function(s){return String(s==null?'':s).replace(/\D+/g,'')};
  var cnpjOk=function(s){return soDig(s).length>=11};   /* CNPJ (14) ou CPF (11) completos; pedaço digitado não vale como identidade */
  var E=function(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/"/g,'&quot;')};
  var lista=function(){return (S.db.fornecedores=S.db.fornecedores||[])};
  /* devolve {f, por:'nome'|'cnpj'} do fornecedor que já ocupa este nome ou este CNPJ (ignorando o próprio registro) */
  var acha=V.acha=function(nome,cnpj,foraId){
    var n=nz(nome),c=cnpjOk(cnpj)?soDig(cnpj):'';var L=lista(),i,f;
    if(n)for(i=0;i<L.length;i++){f=L[i];if(f.id!==foraId&&nz(f.nome)===n)return {f:f,por:'nome'}}
    if(c)for(i=0;i<L.length;i++){f=L[i];if(f.id!==foraId&&cnpjOk(f.cnpj)&&soDig(f.cnpj)===c)return {f:f,por:'cnpj'}}
    return null};

  /* ---------- a regra mora no cadastro: put('fornecedores') não aceita nome/CNPJ repetido ----------
     (só confere o que é novo ou o que mudou — editar prazo/contato de um cadastro antigo nunca é barrado) */
  var _put=window.put;
  if(typeof _put==='function')window.put=function(t,row){
    if(t==='fornecedores'&&row){
      var antes=lista().find(function(f){return f.id===row.id})||null;
      var nomeMudou=!antes||nz(antes.nome)!==nz(row.nome);
      var cnpjMudou=!antes||soDig(antes.cnpj)!==soDig(row.cnpj);
      var d=acha(nomeMudou?row.nome:'',cnpjMudou?row.cnpj:'',row.id);
      if(d)throw new RuleError(d.por==='cnpj'
        ?'O CNPJ '+E(row.cnpj)+' já é do fornecedor “'+E(d.f.nome)+'” — use o cadastro que está lá.'
        :'Fornecedor “'+E(d.f.nome)+'” já existe — use o cadastro que está lá.')}
    return _put.apply(this,arguments)};

  /* ---------- o orçamento em edição ---------- */
  var rascunho=function(){return (S.cqEdit&&S.cqEdit.o)||null};
  var escolhe=function(nome){var o=rascunho();if(o)o.fornecedor=nome;try{renderMain()}catch(e){}};
  /* o que está sendo digitado num campo do orçamento só entra no rascunho quando o campo perde o foco: garante isso antes de abrir o diálogo */
  var guardaDigitado=function(){try{var a=document.activeElement;if(a&&a!==document.body&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&a.closest('#main'))a.blur()}catch(e){}};

  /* ---------- abrir o formulário da Base por cima do orçamento ---------- */
  V.novo=function(){
    if(!rascunho())return;
    if(typeof window.fornForm!=='function'){toast('O cadastro de fornecedores não está disponível nesta tela — abra Base de dados › Fornecedores.',true);return}
    guardaDigitado();
    var antes=[].slice.call(document.querySelectorAll('body > .card'));
    window.fornForm();                                                    /* O formulário da Base — o mesmo, sem cópia */
    var card=[].slice.call(document.querySelectorAll('body > .card')).filter(function(c){return antes.indexOf(c)<0}).pop();
    if(!card)return;
    card.setAttribute('data-v244','1');
    var h=card.querySelector('h6');
    if(h)h.insertAdjacentHTML('afterend','<div class="sub mb-2" style="font-size:12px">Fica gravado em <b>Base de dados › Fornecedores</b> e já volta escolhido neste orçamento. O que você digitou no orçamento continua lá.</div>');
    var btn=card.querySelector('button.btn-apple[onclick^="__save_"]');
    if(!btn)return;
    var salvarDaBase=btn.getAttribute('onclick');                          /* __save_<id>(this) — o salvar do formulário da Base */
    btn.removeAttribute('onclick');
    var campo=function(k){return card.querySelector('[id$="_'+k+'"]')};
    btn.addEventListener('click',function(){
      var nome=(campo('nome')||{}).value||'',cnpj=(campo('cnpj')||{}).value||'';
      var d=nz(nome)?acha(nome,cnpj):null;
      if(d){                                                               /* já existe: não cria outro — escolhe o que está lá e avisa */
        card.remove();escolhe(d.f.nome);
        toast(d.por==='cnpj'
          ?'O CNPJ '+E(cnpj)+' já é do fornecedor <b>'+E(d.f.nome)+'</b> — não criei outro: escolhi o que já está na Base.'
          :'Fornecedor <b>'+E(d.f.nome)+'</b> já está cadastrado — não criei outro: escolhi o que já está na Base.');
        return}
      var fn=window[String(salvarDaBase).replace(/\(.*$/,'')];
      if(typeof fn!=='function')return;
      fn(btn);                                                             /* valida (nome obrigatório, papel) e grava com put('fornecedores') */
      if(document.body.contains(card))return;                              /* recusado: o diálogo fica aberto com o aviso do formulário */
      var novo=acha(nome,'');
      if(novo)escolhe(novo.f.nome)});
    var x=card.querySelector('button.btn-soft[onclick*="closest(\'.card\').remove()"]');
    if(x)x.addEventListener('click',function(){try{renderMain()}catch(e){}})};

  /* ---------- a opção “+ Novo fornecedor…” dentro da lista ---------- */
  if(typeof CQ==='object'&&CQ&&typeof CQ.ed==='function'){
    var _ed=CQ.ed;
    CQ.ed=function(k,v){
      if(k==='fornecedor'&&v===NOVO){try{renderMain()}catch(e){}V.novo();return}   /* a lista volta ao que estava; nada é gravado no orçamento */
      return _ed.apply(this,arguments)}}

  /* ---------- o campo Fornecedor do orçamento ganha a opção e o botão ---------- */
  var RE=/(<select[^>]*onchange="CQ\.ed\('fornecedor',this\.value\)"[^>]*>)([\s\S]*?)(<\/select>)/g;
  var BOTAO='<button type="button" class="btn-soft mt-1" data-v244-novo style="font-size:12px;padding:2px 10px" title="Cadastrar um fornecedor novo sem sair da cotação" onmousedown="event.preventDefault()" onclick="V244.novo()"><i class="bi bi-plus-lg me-1"></i>Novo fornecedor</button>';
  var enfeita=V.enfeita=function(html){
    if(typeof html!=='string'||html.indexOf("CQ.ed('fornecedor'")<0||html.indexOf('data-v244-novo')>=0)return html;
    return html.replace(RE,function(_,a,meio,z){return a+meio+'<option value="'+NOVO+'">+ Novo fornecedor…</option>'+z+BOTAO})};
  if(typeof SCREENS==='object'&&typeof SCREENS.cotacao==='function'){
    var _cot=SCREENS.cotacao;
    SCREENS.cotacao=function(){return enfeita(_cot.apply(this,arguments))}}
})();
