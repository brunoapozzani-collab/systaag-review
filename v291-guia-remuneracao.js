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
/* 09/12 auditoria: o capítulo segue a escada de verdade — qualquer pessoa, qualquer status (o exemplo é só exemplo) */
var SALVO="(!(window.V290H&&V290H.w())&&(S.db.pessoas||[]).some(function(p){return !!p.com_nivel&&(p.com_regras||[]).length>0}))";
var FECHOU=' (Se a escada fechou, clique de novo em “Configurar uma pessoa”.)';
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
    {id:'cRc03',tela:T,menu:M+' › passo 1',faca:'Escolha a pessoa e toque no status dela (no exemplo: alguém do Comercial, card “Vendedores”) e clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_fid',texto:'',frame:null},
     porque:'Primeiro o status: quanto mais alto, mais benefícios (Sócios › Gestores › Gerentes › Vendedores).',pronto:'('+W+'&&'+W+".step>=2)||"+SALVO},
    {id:'cRc04',tela:T,menu:M+' › passo 2',faca:'Se escolheu Vendedores, toque no degrau (no exemplo, “Vendedor pleno”) e clique em “Continuar”. Nos outros status este passo é pulado.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'Dentro de Vendedores há degraus: júnior, pleno e sênior. O degrau é só a posição.',pronto:'('+W+'&&'+W+".step>=3)||"+SALVO},
    {id:'cRc05',tela:T,menu:M+' › passo 3',faca:'Marque as unidades em que a pessoa participa (no exemplo, “TAAG”) e clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'Só as unidades marcadas geram ganho. Um sócio pode ser só do Pós-venda, por exemplo.',pronto:'('+W+'&&'+W+".step>=4)||"+SALVO},
    {id:'cRc06',tela:T,menu:M+' › passo 4',faca:'Em “Tem uma equipe?”, responda (no exemplo, “Não”) e clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'Quem tem equipe ganha um % das vendas dela — uma vez só por venda, nunca 1% + 1%.',pronto:'('+W+'&&'+W+'.step>=5)||'+SALVO},
    {id:'cRc07',tela:T,menu:M+' › passo 5',faca:'Digite os % de cada unidade (no exemplo, 5 em “Vendas próprias” para Mão de obra e para Equipamentos) e clique em “Continuar”.'+FECHOU,digite:[{campo:'Mão de obra · Vendas próprias (%)',valor:'5'},{campo:'Equipamentos · Vendas próprias (%)',valor:'5'}],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'A margem de cada unidade vem de duas frentes: mão de obra e equipamentos — cada uma com o seu %.',pronto:'('+W+'&&'+W+'.step>=6)||'+SALVO},
    {id:'cRc08',tela:T,menu:M+' › passo 6',faca:'Em “Tem salário fixo?”, responda (no exemplo: “Sim”, 3000, “Recebe o maior”) e clique em “Continuar”.'+FECHOU,digite:[{campo:'Salário fixo mensal (R$)',valor:'3000'}],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     porque:'“Recebe o maior”: no fim do mês, se a comissão passar do salário fixo, a pessoa recebe a comissão; senão, o salário.',pronto:'('+W+'&&'+W+".step>=7)||"+SALVO},
    {id:'cRc09',tela:T,menu:M+' › passo 7',faca:'Confira a tabela e clique em “Salvar regras”.',digite:[],alvo:{css:'#v290_av',texto:'Salvar regras',frame:null},
     porque:'A revisão mostra tudo o que foi digitado, unidade por unidade. Ao salvar, vale para as vendas que ainda não foram confirmadas.',pronto:SALVO},
    {id:'cRc10',tela:T,menu:M+' › Testar numa proposta',faca:'Em “Testar numa proposta”, escolha uma proposta de uma unidade da pessoa.',digite:[],alvo:{css:'#v290_teste',texto:'',frame:null},
     porque:'O teste usa a margem por frente da própria proposta e mostra quem ganha o quê, sem gravar nada: margem = comissões + o que fica com a unidade.',pronto:"!!(window.V290H&&V290H.t().pid)"},
    {id:'cRc11',tela:'Comercial › Propostas › (a proposta) › Valores e margem',menu:'Comercial › Propostas › abra uma proposta da pessoa › 4 Valores e margem',faca:'Abra uma proposta dessa pessoa, vá em “4 · Valores e margem” e desça até “Comissões desta proposta”.',digite:[],alvo:{css:'#v290_prop',texto:'',frame:null},
     porque:'É aqui que a proposta mostra quem recebe, quanto (em % da Margem TAAG, depois de custo, impostos, RT e bonificação) e o que fica para a TAAG. A bonificação (4,5%) nunca aparece aqui: ela é despesa administrativa, não comissão.',pronto:"!!document.getElementById('v290_prop')"}
   ],
   aprendeu:['Status → degrau → unidades → % por frente: nada vem preenchido.','Tudo é sobre a margem de cada venda (mão de obra × equipamentos); Pós-venda é sobre o contrato inteiro.','O % de equipe conta uma vez por venda.','Salário fixo: “recebe o maior” ou “salário + comissão”.','Quem define é Pessoas & Cultura e a gestão; quem escolhe como pagar é o Financeiro (Financeiro › Comissões).','Bônus por meta não é regra: o Financeiro lança no Bônus do mês.']});
  return true}
if(!aplica()){var n=0,t=setInterval(function(){if(aplica()||++n>60)clearInterval(t)},300)}
})();
