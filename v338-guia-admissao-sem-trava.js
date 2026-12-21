/* =====================================================================================================
   v338 · APRENDER FAZENDO — A ADMISSÃO NÃO TRAVA MAIS (Bruno, 20/12/2026)
   Bruno: “The training is stuck in this step, I can't go forward. Make sure the training is not stuck nowhere.”
   O que travava no capítulo Pessoas, passo 4 (“Escolha o setor e o gestor…”):
   · O guia pedia setor, cargo e gestor, mas o passo 2 da admissão também exige o “Primeiro dia”. Sem a data o botão
     dizia “Pular por agora” (não “Continuar”); quem clicava pulava o passo e o guia ficava esperando para sempre.
   · “Me mostre onde” abria #/pcadmissao sem pessoa = uma admissão NOVA, em branco — a Mariana sumia da tela.
   Agora:
   · Na admissão, quando falta algo, aparece embaixo do botão “Falta: …” com o nome de cada campo (fora do treino também).
   · No treino, com o guia aberto, “Pular por agora” não deixa sair do passo que o guia espera: diz o que falta.
   · “Me mostre onde” nos passos da admissão abre a admissão DA MARIANA, no passo certo.
   · O passo 4 do guia mostra também o “Primeiro dia” na lista do que preencher.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v338)return;window.__v338=true;
var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
var dg=function(s){return String(s==null?'':s).replace(/\D/g,'')};
var E=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
/* passos do guia que são passos da admissão: id → índice do passo na tela (0 = Quem é … 6 = Acesso) */
var WZ={cA7b:0,cA7c:1,cA7d:2,cA7e:3,cA7f:4,cA7g:5,cA7h:6};
var mariana=function(){return T(function(){return (S.db.pessoas||[]).find(function(p){return p.nome==='Mariana Costa'})},null)};
var pesDe=function(id){return T(function(){return (S.db.pessoas||[]).find(function(p){return p&&p.id===id})},null)};
/* em que passo a tela da admissão está (o botão ligado na lista da esquerda) e de quem */
function telaAgora(){if(!/^#\/pcadmissao/.test(location.hash))return null;var a=[].slice.call(document.querySelectorAll('#a7-st button'));var i=a.findIndex(function(b){return b.classList.contains('on')});
  var id=T(function(){return decodeURIComponent(location.hash.split('/')[2]||'')},'');return {i:i,p:id&&id!=='nova'?pesDe(id):null}}
/* o que falta em cada passo, com o nome do campo na tela */
function falta(p,i){var A=window.ADM7;if(!A)return [];
  if(!p){if(i!==0)return [];var v=function(s){return T(function(){return document.querySelector(s).value},'')};var f=[];if(!String(v('#a7-nome')).trim())f.push('Nome completo');if(dg(v('#a7-cpf')).length!==11)f.push('CPF (11 números)');if(dg(v('#a7-tel')).length<10)f.push('Celular');return f}
  if(T(function(){return A.ok(p,i)},false))return [];
  var r=T(function(){return A.linha(p)},null)||{},c=r.cad||{},t=c.tamanhos||{},f=[];
  switch(i){
   case 0:if(!String(p.nomeCompleto||p.nome||'').trim())f.push('Nome completo');if(dg(c.cpf).length!==11)f.push('CPF (11 números)');if(dg(p.telefone).length<10)f.push('Celular');break;
   case 1:if(!p.dep)f.push('Setor');if(!p.cargo)f.push('Cargo');if(!(p.gestor_id||p.sem_gestor))f.push('Quem é o gestor');if(!p.dataAdmissao)f.push('Primeiro dia');break;
   case 2:if(!r.regime)f.push('CLT ou PJ');else f.push('Salário fixo por mês');break;
   case 3:f.push(p.com_nivel?'a porcentagem da comissão':'“Sim” ou “Não”');break;
   case 4:if(!r.regime)f.push('CLT ou PJ (passo 3)');else{if(!t.camiseta)f.push('Camiseta');if(r.classe==='cmv'){if(!t.calca)f.push('Calça');if(!t.calcado)f.push('Calçado')}if(r.regime==='CLT'&&!c.vt_nao&&!T(function(){return r.ben.vt.operador},''))f.push('Vale-transporte');else if(T(function(){return r.ben.vt.operador},'')&&!T(function(){return r.ben.vt.trechos.length},0))f.push('os trechos do vale-transporte')}break;
   case 5:if(!r.regime)f.push('CLT ou PJ (passo 3)');else T(function(){return A.falta(p)},[]).forEach(function(x){f.push(T(function(){return DOC_LB[x]},x)||x)});if(r.regime&&!f.length)f.push('um prazo para cada papel que falta');break;
   default:f.push('Perfil de acesso (ou “Vai usar o sistema?” = Não)')}
  return f}
/* “Falta: …” embaixo do botão */
function pintaFalta(){var g=document.getElementById('a7-go');if(!g)return;var w=telaAgora();if(!w||w.i<0||w.i>6)return;var f=falta(w.p,w.i);
  var el=document.getElementById('a7-falta');if(!f.length){if(el)el.remove();return}
  var tx='Falta: '+f.join(' · ');if(el&&el.textContent===tx)return;if(!el){el=document.createElement('p');el.id='a7-falta';el.setAttribute('role','status');el.style.cssText='flex-basis:100%;margin:6px 0 0;text-align:right;font-size:13px;color:#b45309';g.parentElement.appendChild(el)}el.textContent=tx}
setInterval(function(){if(/^#\/pcadmissao/.test(location.hash))T(pintaFalta)},400);
/* o passo da admissão que o guia espera agora (null se o guia está em outra coisa) */
function guiaEspera(){if(!window.__TREINO||!window.GUIA)return null;var st=T(function(){return GUIA.estado()},null);if(!st||!st.on)return null;var c=(window.GUIA_CAPS||[])[st.cap],q=c&&c.passos[st.passo];
  return q&&WZ.hasOwnProperty(q.id)?{id:q.id,i:WZ[q.id],q:q}:null}
/* 1) no treino, “Pular por agora” não sai do passo que o guia espera */
function engancha(){var A=window.ADM7;if(!A||A.ir.__v338)return !!A;var ir=A.ir;
  A.ir=function(i){var g=guiaEspera(),w=telaAgora();
    if(g&&w&&w.i===g.i&&i>w.i){var f=falta(w.p,w.i);if(f.length){try{toast('Antes de seguir, preencha: '+f.join(' · ')+'. O guia espera este passo pronto.',true)}catch(e){}T(pintaFalta);return}}
    return ir.apply(this,arguments)};A.ir.__v338=true;A.faltaNoPasso=falta;return true}
/* 2) “Me mostre onde” nos passos da admissão: abre a admissão da Mariana no passo certo */
function enganchaGuia(){if(!window.GUIA||!GUIA.mostra||GUIA.mostra.__v338)return !!(window.GUIA&&GUIA.mostra&&GUIA.mostra.__v338);var m0=GUIA.mostra;
  GUIA.mostra=function(){var g=guiaEspera(),m=mariana(),w=telaAgora();
    if(g&&g.i>0&&m&&window.ADM7&&!(T(function(){return ADM7.ok(m,g.i)},false))&&(!w||!w.p||w.p.id!==m.id||w.i!==g.i)){ADM7.abrir(m.id,g.i);var a=arguments,self=this;return new Promise(function(res){setTimeout(function(){res(m0.apply(self,a))},450)})}
    return m0.apply(this,arguments)};GUIA.mostra.__v338=true;return true}
/* 3) o passo 4 do guia lista também o “Primeiro dia”, e todos os passos da admissão sabem voltar para a Mariana */
function ajustaCaps(){var caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;var ach=false;
  caps.forEach(function(c){(c.passos||[]).forEach(function(p){if(!WZ.hasOwnProperty(p.id))return;ach=true;if(p.__v338)return;p.__v338=true;
    p.ir="(function(){var m=(S.db.pessoas||[]).find(function(x){return x.nome==='Mariana Costa'});return m?'#/pcadmissao/'+encodeURIComponent(m.id):'#/pcadmissao/nova'})()";
    if(p.id==='cA7c'){p.faca='Escolha o setor e o gestor, escreva o cargo e, em “Primeiro dia”, escolha a data de hoje. Depois clique em “Continuar”.';
      p.digite=(p.digite||[]).filter(function(d){return d.campo!=='Primeiro dia'}).concat([{campo:'Primeiro dia',valor:'a data de hoje'}])}
    p.porque=String(p.porque||'').replace(/\s*Se o botão disser “Pular por agora”.*$/,'')+' Se o botão disser “Pular por agora”, ainda falta algo: está escrito embaixo dele.'})});return ach}
/* 4) outros passos que só passavam com um texto exato da Base (achados pelo robô que roda o guia inteiro, 20/12/2026) */
var PRONTO={
 /* Modo cliente: o guia exigia “Caixa embutida” e “CAIXA ACÚSTICA” escritos; o nome genérico vem da Base e pode ser outro
    (ex.: “Caixa Hi-Fi (gabinete)”). O que importa: a vista do cliente abriu e não mostra marca nem modelo. */
 c1n09:"(()=>{const m=document.getElementById('np-ov');if(!m)return false;const t=m.innerText||'';return /\\d+\\s*×/.test(t)&&!/Focal|300-ICW6|THEVA/i.test(t)})()"
};
function ajustaPronto(){var caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;var n=0;caps.forEach(function(c){(c.passos||[]).forEach(function(p){if(PRONTO[p.id]&&!p.__v338p){p.__v338p=true;p.pronto=PRONTO[p.id];n++}})});return n>=Object.keys(PRONTO).length}
var n=0,t=setInterval(function(){n++;var a=engancha(),b=enganchaGuia(),d=ajustaPronto(),c=d&&ajustaCaps()&&T(function(){return GUIA_CAPS.some(function(c){return c.__v327})},false);if((a&&b&&c)||n>160)clearInterval(t)},250);
})();
