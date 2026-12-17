/* =====================================================================================================
   v327 · APRENDER FAZENDO — A ADMISSÃO EM 7 PASSOS (Bruno, 17/12/2026)
   O capítulo “Cadastros” ensinava “Novo colaborador” (ficha) e, à parte, o perfil de acesso na tabela — 8 vezes a mesma coisa.
   As duas portas viraram uma só: a admissão. O capítulo passa a fazer UMA pessoa inteira (Mariana Costa), passo por passo, e
   as outras seis da história entram com um botão que só existe no treino. Os passos seguintes (fornecedor, trocar pessoa,
   catálogo) ficam como estavam. Só dados do guia (window.GUIA_CAPS); tudo acontece no Modo treino.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v327g)return;window.__v327g=true;
var M="((S.db.pessoas||[]).find(function(p){return p.nome==='Mariana Costa'}))";
var ATIVA="(!!"+M+"&&"+M+".ativo!==false&&(S.db.folha||[]).some(function(f){return f.pessoa_id==="+M+".id}))";
var OK=function(i){return "(!!"+M+"&&ADM7.ok("+M+","+i+"))"};
var USA=['.a7-q input','.a7-q select','.a7-q button','.a7-q a'];
var GO={css:'#a7-go',texto:'Continuar',frame:null};
var MENU='Pessoas › Admitir pessoa';
function wz(id,i,faca,digite,porque){return {id:id,secao:'Admissão',tela:'#/pcadmissao',menu:MENU+' › passo '+(i+1),faca:faca+' Depois clique em “Continuar”.',digite:digite||[],semGuarda:true,usa:USA,alvo:GO,porque:porque,
  pronto:OK(i)+"&&(!document.querySelector('#a7-st button:nth-child("+(i+1)+").on')||"+ATIVA+")",
  alt:[{alvo:{css:'[data-a7p] ',texto:'Mariana Costa',frame:null},diz:'Você saiu da admissão: em Pessoas, clique na Mariana para continuar de onde parou.'}]}}
function aplica(){var caps=window.GUIA_CAPS;if(!Array.isArray(caps)||!window.ADM7)return false;
  var c=caps.find(function(x){return (x.passos||[]).some(function(p){return p.id==='cAp01a'||p.id==='cA7a'})});if(!c)return false;if(c.__v327)return true;
  if(!c.__v304&&!(aplica.n>40))return false;                       /* espera os consertos de 14/12 passarem primeiro */
  c.__v327=true;
  var novos=[
   {id:'cA7a',secao:'Admissão',tela:'#/pcpessoas',menu:'Pessoas › Pessoas',faca:'Clique em “Admitir pessoa”. Se aparecer “Tela do RH”, digite a senha que está escrita ali.',digite:[],alvo:{css:'[data-a7="nova"]',texto:'Admitir pessoa',frame:null},
    porque:'É a única porta para alguém entrar na empresa. Base, RH e Entrada abrem esta mesma tela.',pronto:"location.hash.indexOf('#/pcadmissao')===0||!!"+M},
   wz('cA7b',0,'Preencha nome, CPF e celular (tudo de mentira: estamos no treino).',[{campo:'Nome completo',valor:'Mariana Costa'},{campo:'CPF',valor:'111.222.333-44'},{campo:'Celular',valor:'(11) 90000-0000'}],'Estes dados são digitados uma vez só. A pessoa só nasce com nome, e o sistema avisa se ela já existe.'),
   wz('cA7c',1,'Escolha o setor e o gestor, escreva o cargo e o primeiro dia (use a data de hoje).',[{campo:'Setor',valor:'Comercial'},{campo:'Cargo',valor:'Consultora comercial'},{campo:'Quem é o gestor',valor:'Bruno Pozzani'}],'Comercial + cargo de consultora = a Mariana entra sozinha na lista do Comercial: é ela que aparece na Nova oportunidade e na proposta.'),
   wz('cA7d',2,'Toque em “CLT”, deixe “Tem salário fixo?” em “Sim” e escreva o salário.',[{campo:'Salário fixo por mês (R$)',valor:'6.000,00'}],'Aqui nasce a ficha de RH. No sistema de verdade o salário só aparece com a senha do RH.'),
   wz('cA7e',3,'Em “Ela ganha comissão?”, toque em “Não”.',[],'A comissão da Mariana tem um capítulo só dela, mais adiante. Aqui basta a resposta: sem ela o cadastro não fecha.'),
   wz('cA7f',4,'Em “Vale-transporte”, toque em “Não usa”. Em “Camiseta”, toque em “M”.',[],'O VR entra sozinho para CLT. O que você marca aqui entra no pedido do mês e na entrega de uniforme.'),
   wz('cA7g',5,'No Contrato e no ASO, clique em “Já tenho em papel”. No Termo de confidencialidade, clique em “Dar prazo”.',[],'A lista muda com o contrato e o setor. O que falta ganha um prazo e vira lembrete para o RH. O ASO não aceita prazo: é obrigatório antes do primeiro dia.'),
   wz('cA7h',6,'Clique em “Usar o sugerido: Comercial”.',[],'O acesso decide o que ela vê. Só um gestor escolhe; o RH usa “Pedir à Gestão”.'),
   {id:'cA7i',secao:'Admissão',tela:'#/pcadmissao',menu:MENU+' › Revisar',faca:'Confira e clique em “Ativar pessoa”.',digite:[],alvo:{css:'#a7-go',texto:'Ativar pessoa',frame:null},usa:USA,
    porque:'Antes disto ela está “em admissão”: não entra em conta, agenda nem lista. Um toque e todos os departamentos recebem.',pronto:ATIVA},
   {id:'cA7j',secao:'Admissão',tela:'#/pcpessoas',menu:'Pessoas › Pessoas',faca:'Volte para Pessoas e clique em “Trazer o resto da equipe do treino”.',digite:[],alvo:{css:'[data-a7="equipe"]',texto:'Trazer o resto da equipe do treino',frame:null},
    porque:'Carla, Marcos, Cleiton, Izaque, Thaís e Rodolfo entram completos, para a história seguir. Este botão só existe no treino.',pronto:"['Carla Mendes','Marcos','Cleiton','Izaque Ventura','Thaís Andreazzi','Rodolfo Liviero'].every(function(n){return (S.db.folha||[]).some(function(f){return f.nome===n&&f.pessoa_id})})"},
   {id:'cA7k',secao:'Admissão',tela:'#/pcpessoas',menu:'Pessoas › Pessoas',faca:'Clique no filtro “Papel com prazo”.',digite:[],alvo:{css:".a7-f button",texto:'Papel com prazo',frame:null},
    porque:'A Mariana aparece com a data do papel que falta. Assim ninguém some entre a Base e o RH.',pronto:"!!document.querySelector('.a7-f button[aria-pressed=\"true\"][onclick*=\"prazo\"]')"}];
  var fica=c.passos.filter(function(p){return !/^cAp(01|02|03|04|06|07|08|09|10|11|12)[a-z]*$/.test(p.id)});
  var i=fica.findIndex(function(p){return /^cAp13/.test(p.id)});if(i<0)i=0;c.passos=fica.slice(0,i).concat(novos,fica.slice(i));
  c.objetivo='Admitir uma pessoa do começo ao fim, em 7 passos, e ver que Base, RH e acesso leem o mesmo cadastro. Depois, o fornecedor.';
  c.aprendeu=['Uma porta só: “Admitir pessoa”. São 7 passos e dá para parar e voltar.','Em admissão a pessoa ainda não conta; ativada, todos os departamentos recebem.','Papel que falta ganha prazo. O ASO não, e técnico só entra em obra com NR-10 e NR-35.','O acesso decide o que cada um pode ver e aprovar.','O fornecedor também é uma conta: as compras escolhem ele numa lista.'];
  return true}
aplica.n=0;
if(!aplica()){var t=setInterval(function(){aplica.n++;if(aplica()||aplica.n>120)clearInterval(t)},250)}
})();
