/* =====================================================================================================
   v291 · APRENDER FAZENDO — RH: REMUNERAÇÃO E COMISSÃO (Bruno, 09/12/2026)
   “Make sure we have this as part of the training of RH as well.”
   Capítulo novo, no fim: configurar a remuneração de uma pessoa na escada da v290 (status → degrau → unidades → equipe →
   % por frente → salário fixo → salvar) e testar numa proposta. Só dados do guia (window.GUIA_CAPS); tudo no Modo treino
   (cofre treino:*): a base real nunca é tocada.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v291)return;window.__v291=true;
var W="(window.V290H&&V290H.w())";
var SALVO="(S.db.pessoas||[]).some(function(p){return p.com_nivel==='vend'&&p.com_degrau==='pleno'&&(p.com_regras||[]).some(function(r){return r.un==='taag'&&r.de==='own'})&&p.com_sal&&p.com_sal.modo==='maior'})";
function aplica(){var caps=window.GUIA_CAPS;if(!Array.isArray(caps)||!window.V290H)return false;
  if(caps.some(function(c){return c.__v291}))return true;
  var T='#/rh/comissoes',M='Pessoas › RH › Remuneração e comissão';
  caps.push({__v291:true,titulo:'Pessoas — remuneração e comissão',depto:'Pessoas & Cultura',
   objetivo:'Configurar quanto um vendedor ganha: status, degrau, unidade, % por frente (mão de obra e equipamentos), salário fixo — e ver numa proposta quem ganha o quê.',
   passos:[
    {id:'cRc01',tela:'#/rh',menu:'Pessoas › RH',faca:'Em Pessoas › RH, clique na aba “Remuneração e comissão”.',digite:[],alvo:{css:"#main a[href='#/rh/comissoes']",texto:'Remuneração e comissão',frame:null},
     porque:'É aqui que Pessoas & Cultura e a gestão definem quanto cada pessoa ganha. O Financeiro só escolhe como pagar.',pronto:"location.hash.indexOf('#/rh/comissoes')===0"},
    {id:'cRc02',tela:T,menu:M,faca:'Clique em “Configurar uma pessoa”.',digite:[],alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},
     porque:'A escada começa sempre vazia: nada vem pré-determinado.',pronto:'!!'+W+'||'+SALVO},
    {id:'cRc03',tela:T,menu:M+' › passo 1',faca:'Escolha uma pessoa do Comercial, toque no card “Vendedores” e clique em “Continuar”.',digite:[],alvo:{css:'#v290_fid',texto:'',frame:null},
     porque:'Primeiro o status: quanto mais alto, mais benefícios (Sócios › Gestores › Gerentes › Vendedores).',pronto:'('+W+'&&'+W+".step>=2&&"+W+".nivel==='vend')||"+SALVO},
    {id:'cRc04',tela:T,menu:M+' › passo 2',faca:'Toque em “Vendedor pleno” e clique em “Continuar”.',digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'Dentro de Vendedores há degraus: júnior, pleno e sênior. O degrau é só a posição.',pronto:'('+W+'&&'+W+".step>=3&&"+W+".degrau==='pleno')||"+SALVO},
    {id:'cRc05',tela:T,menu:M+' › passo 3',faca:'Marque a unidade “TAAG” e clique em “Continuar”.',digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'Só as unidades marcadas geram ganho. Um sócio pode ser só do Pós-venda, por exemplo.',pronto:'('+W+'&&'+W+".step>=4&&"+W+".unidades.indexOf('taag')>=0)||"+SALVO},
    {id:'cRc06',tela:T,menu:M+' › passo 4',faca:'Em “Tem uma equipe?”, toque em “Não” e clique em “Continuar”.',digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'Quem tem equipe ganha um % das vendas dela — uma vez só por venda, nunca 1% + 1%.',pronto:'('+W+'&&'+W+'.step>=5)||'+SALVO},
    {id:'cRc07',tela:T,menu:M+' › passo 5',faca:'Em TAAG, digite 5 em “Vendas próprias” para Mão de obra e para Equipamentos, e clique em “Continuar”.',digite:[{campo:'Mão de obra · Vendas próprias (%)',valor:'5'},{campo:'Equipamentos · Vendas próprias (%)',valor:'5'}],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'A margem de cada unidade vem de duas frentes: mão de obra e equipamentos — cada uma com o seu %.',pronto:'('+W+'&&'+W+'.step>=6)||'+SALVO},
    {id:'cRc08',tela:T,menu:M+' › passo 6',faca:'Em “Tem salário fixo?”, toque em “Sim”, digite 3000, escolha “Recebe o maior” e clique em “Continuar”.',digite:[{campo:'Salário fixo mensal (R$)',valor:'3000'}],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'“Recebe o maior”: no fim do mês, se a comissão passar do salário fixo, a pessoa recebe a comissão; senão, o salário.',pronto:'('+W+'&&'+W+".step>=7&&"+W+".salModo==='maior')||"+SALVO},
    {id:'cRc09',tela:T,menu:M+' › passo 7',faca:'Confira a tabela e clique em “Salvar regras”.',digite:[],alvo:{css:'#v290_av',texto:'Salvar regras',frame:null},
     porque:'A revisão mostra tudo o que foi digitado, unidade por unidade. Ao salvar, vale para as vendas que ainda não foram confirmadas.',pronto:SALVO},
    {id:'cRc10',tela:T,menu:M+' › Testar numa proposta',faca:'Em “Testar numa proposta”, escolha uma proposta da TAAG.',digite:[],alvo:{css:'#v290_teste',texto:'',frame:null},
     porque:'O teste usa a margem por frente da própria proposta e mostra quem ganha o quê, sem gravar nada: margem = comissões + o que fica com a unidade.',pronto:"!!(window.V290H&&V290H.t().pid)"}
   ],
   aprendeu:['Status → degrau → unidades → % por frente: nada vem preenchido.','Tudo é sobre a margem de cada venda (mão de obra × equipamentos); Pós-venda é sobre o contrato inteiro.','O % de equipe conta uma vez por venda.','Salário fixo: “recebe o maior” ou “salário + comissão”.','Quem define é Pessoas & Cultura e a gestão; quem escolhe como pagar é o Financeiro (Financeiro › Comissões).','Bônus por meta não é regra: o Financeiro lança no Bônus do mês.']});
  return true}
if(!aplica()){var n=0,t=setInterval(function(){if(aplica()||++n>60)clearInterval(t)},300)}
})();
