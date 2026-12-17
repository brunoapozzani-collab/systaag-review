/* =====================================================================================================
   v295 · APRENDER FAZENDO — CRM FOCAL (Bruno, 09/12/2026)
   Capítulo novo, no fim: a vida de um cliente da loja Focal — contato → visita → proposta pelo carrinho → venda —
   e onde isso aparece (Comercial › Gestão › Boutique). Só dados do guia (window.GUIA_CAPS); tudo no Modo treino.
   Foto do treino: treino-snaps/cap13.json = a mesma base do cap12 (o capítulo só precisa de produtos com preço).
   ===================================================================================================== */
(function(){'use strict';
if(window.__v295g)return;window.__v295g=true;
/* 14/12/2026: o nome era “Marina (treino)”. Para o guia, parênteses no fim de um valor são uma dica (“6000 (sem pontos)”), então
   ele marcava ✓ em quem digitava só “Marina” — e depois nunca dava o passo por feito (só o nome com parênteses contava).
   Agora o nome não tem parênteses; quem já tinha salvo “Marina” ou “Marina (treino)” no treino também segue. */
var NOME='Marina Treino';
var C="((window.V295&&V295._dados.c)||[]).find(function(c){return /^marina( treino| \\(treino\\))?$/i.test(String(c.nome||'').trim())})";
var TEM_C="!!"+C;
var TEM_V="(function(){var c="+C+";return !!c&&((window.V295&&V295._dados.v)||[]).some(function(v){return v.cid===c.id})})()";
var PROP="(function(){var c="+C+";return !!c&&(S.db.propostas||[]).some(function(p){return p.focal_contato===c.id})})()";
var VEND="(function(){var c="+C+";return !!c&&(S.db.propostas||[]).some(function(p){return p.focal_contato===c.id&&['vendida','em_obra','concluida'].indexOf(p.estado)>=0})})()";
function aplica(){var caps=window.GUIA_CAPS;if(!Array.isArray(caps)||!window.V295)return false;
  if(caps.some(function(c){return c.__v295}))return true;
  caps.push({__v295:true,titulo:'CRM Focal — da conversa à venda na loja',depto:'CRM',
   objetivo:'Cadastrar quem chamou a loja Focal, registrar a visita, mandar a proposta pelo carrinho da loja, fechar a venda e ver tudo aparecer em Comercial › Gestão › Boutique.',
   passos:[
    {id:'cFc01',tela:'#/fcpainel',menu:'CRM › Focal (CRM) › Painel',faca:'No menu do CRM, abra o grupo “Focal (CRM)” e clique em “Clientes”.',digite:[],alvo:{css:"#subnav a[href='#/fcclientes']",texto:'Clientes',frame:null},
     porque:'O CRM tem dois grupos que abrem e fecham: Relacionamento (parceiros) e Focal (a loja). Quem só usa um pode fechar o outro.',pronto:"location.hash.indexOf('#/fcclientes')===0||"+TEM_C},
    {id:'cFc02',tela:'#/fcclientes',menu:'CRM › Focal (CRM) › Clientes',faca:'Clique em “Novo contato”.',digite:[],alvo:{css:"#main [data-fact='novo']",texto:'Novo contato',frame:null},
     porque:'Toda pessoa que chama a loja (Instagram, WhatsApp, Facebook, telefone) vira um card. É o que alimenta todos os números.',pronto:"!!document.getElementById('fcfn')||"+TEM_C},
    {id:'cFc03',tela:'#/fcclientes',menu:'CRM › Focal (CRM) › Novo contato',faca:'Digite o nome “'+NOME+'”, escolha o canal Instagram e clique em “Salvar contato”.',digite:[{campo:'Nome',valor:NOME},{campo:'Canal',valor:'Instagram'}],alvo:{css:'#fcfn button.pri',texto:'Salvar contato',frame:null},
     porque:'O canal diz de onde vem quem compra; “O que procura” (opcional — marque Kanta, se quiser) alimenta os produtos mais procurados. Mesmo telefone ou mesmo nome não entra duas vezes.',pronto:TEM_C},
    /* 14/12/2026: um clique por passo. Antes o passo pedia “Visitas e depois Registrar visita”, apontava só para o menu e, já na tela
       Visitas, dizia “Você está em outra tela” — sem nunca mostrar o botão. O mesmo com “card e depois Fazer proposta” e “+ e depois Carrinho”. */
    {id:'cFc04a',tela:'#/fcclientes',menu:'CRM › Focal (CRM) › Clientes',faca:'No menu do CRM, no grupo “Focal (CRM)”, clique em “Visitas”.',digite:[],alvo:{css:"#subnav a[href='#/fcvisitas']",texto:'Visitas',frame:null},
     porque:'Quem vem à loja é registrado na hora: quem atendeu, quanto tempo ficou, o que ouviu.',pronto:"location.hash.indexOf('#/fcvisitas')===0||!!document.getElementById('fcfv')||"+TEM_V},
    {id:'cFc04',tela:'#/fcvisitas',menu:'CRM › Focal (CRM) › Visitas',faca:'Clique em “Registrar visita”.',digite:[],alvo:{css:"#main [data-fact='visita']",texto:'Registrar visita',frame:null},
     porque:'O formulário abre ao lado, com a lista de todos os clientes da base.',pronto:"!!document.getElementById('fcfv')||"+TEM_V},
    {id:'cFc05',tela:'#/fcvisitas',menu:'CRM › Focal (CRM) › Visitas › Registrar visita',faca:'Em “Cliente”, escolha “'+NOME+'”; em “Tempo na loja”, 1h; e clique em “Salvar visita”.',digite:[{campo:'Cliente',valor:NOME},{campo:'Tempo na loja',valor:'1h'}],alvo:{css:'#fcfv button.pri',texto:'Salvar visita',frame:null},
     porque:'Todo cliente da base aparece na lista; quem é novo entra pelo próprio formulário. O card anda sozinho para “Visitou a loja”.',pronto:TEM_V},
    {id:'cFc06',tela:'#/fcclientes',menu:'CRM › Focal (CRM) › Clientes',faca:'Em Clientes, clique no card de “'+NOME+'”.',digite:[],alvo:{css:'#main .cc',texto:'Marina',frame:null,exato:true},
     porque:'O card abre a ficha da pessoa: etapa, o que procura, visitas, propostas e o histórico.',pronto:"!!document.querySelector('#fcx-dr.on [data-fprop]')||(location.hash.indexOf('#/focal')===0&&!!S.fcrm)||"+PROP},
    {id:'cFc06b',tela:'#/fcclientes',menu:'CRM › Focal (CRM) › Clientes › ficha',faca:'Na ficha, clique em “Fazer proposta”.',digite:[],alvo:{css:'#fcx-dr.on [data-fprop]',texto:'Fazer proposta',frame:null},
     alt:[{alvo:{css:'#main .cc',texto:'Marina',frame:null,exato:true},diz:'Antes, abra a ficha: clique no card da Marina.'}],
     porque:'A proposta não é feita no CRM: ela abre o carrinho da loja (Comercial › Focal) já com a cliente escolhida, e vira uma proposta Focal normal (F-…).',pronto:"(location.hash.indexOf('#/focal')===0&&!!S.fcrm)||"+PROP},
    {id:'cFc07',tela:'#/focal',menu:'Comercial › Focal (loja)',faca:'Clique no “+” de um produto.',digite:[],alvo:{css:"#main [onclick^=\"cartAdd(\"]",texto:'',frame:null},
     porque:'A faixa azul no alto lembra para quem é a proposta. Os preços são os da tabela da loja.',pronto:"Object.keys(S.cart||{}).length>0||"+PROP},
    {id:'cFc07b',tela:'#/focal',menu:'Comercial › Focal (loja)',faca:'No alto, clique em “Carrinho”.',digite:[],alvo:{css:"#main [onclick=\"S.fview='checkout';render()\"]",texto:'Carrinho',frame:null},
     porque:'No carrinho você dá o desconto (% ou R$), calcula o frete dos Correios pelo CEP (PAC ou SEDEX — o cliente escolhe), o seguro entra sozinho (0,5% do preço dos produtos) e você escolhe o pagamento; o resumo mostra o total a pagar e as duas margens.',pronto:"(Object.keys(S.cart||{}).length>0&&S.fview==='checkout')||"+PROP},
    {id:'cFc08',tela:'#/focal',menu:'Comercial › Focal (loja) › Carrinho',faca:'Clique em “Enviar proposta (o cliente decide depois)”.',digite:[],alvo:{css:"#main [data-floja='enviar']",texto:'Enviar proposta',frame:null},
     alt:[{alvo:{css:"#main [onclick=\"S.fview='checkout';render()\"]",texto:'Carrinho',frame:null},diz:'Antes, abra o Carrinho.'}],
     porque:'“Enviar proposta” cria a proposta em Propostas e uma negociação Focal no Pipeline, sem mandar nada ao Financeiro. “Fechar venda agora” é o checkout de sempre. Na proposta, em Valores e margem, o cartão “Focal · o que o cliente paga” muda desconto, frete, seguro e pagamento, guarda o link de pagamento e gera o documento para o cliente assinar.',pronto:PROP},
    {id:'cFc09',tela:'#/fcclientes',menu:'CRM › Focal (CRM) › Clientes › ficha',faca:'Na ficha da Marina, clique em “Cliente aceitou: fechar venda”.',digite:[],alvo:{css:"#fcx-dr.on [data-fvender]",texto:'fechar venda',frame:null},
     alt:[{alvo:{css:'#main .cc',texto:'Marina',frame:null,exato:true},diz:'Antes, abra a ficha: clique no card da Marina.'}],
     porque:'A venda é registrada como no checkout: Vendido, Financeiro e reserva de estoque. O card vai sozinho para “Venda fechada”. Para vender mais, “Fazer outra proposta”: as compras se somam.',pronto:VEND},
    {id:'cFc10',tela:'#/gestao',menu:'Comercial › Gestão › Boutique',faca:'Em Comercial › Gestão, clique na aba “Boutique”.',digite:[],alvo:{css:"#main [onclick*=\"gSub='boutique'\"]",texto:'Boutique',frame:null},
     porque:'Visitas, status, origem, consultor e tempo na loja vêm do CRM Focal; a meta e o vendido são os mesmos do Painel da Focal.',pronto:"location.hash.indexOf('#/gestao')===0&&S.gSub==='boutique'"}
   ],
   aprendeu:['O CRM tem dois grupos: Relacionamento (CRM) e Focal (CRM). Cada um abre e fecha.','Contato → visita → proposta → venda: cada número do Painel abre os clientes por trás dele.','A proposta sai do carrinho da loja: Enviar proposta (fica em aberto) ou Fechar venda agora.','Uma pessoa pode ter várias propostas; as compras se somam.','Base › Focal (CRM) é onde se sobe a planilha, se lançam os números da semana por rede, os eventos e as listas — e o único lugar para excluir.','Comercial › Gestão › Boutique lê do CRM Focal.']});
  return true}
if(!aplica()){var n=0,t=setInterval(function(){if(aplica()||++n>80)clearInterval(t)},300)}
})();
