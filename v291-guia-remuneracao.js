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
  var USA=['.card:has(#v290_av) button','.card:has(#v290_av) select','.card:has(#v290_av) input','.card:has(#v290_av) label'];
  caps.push({__v291:true,titulo:'Pessoas — remuneração e comissão',depto:'Pessoas & Cultura',
   objetivo:'Configurar quanto um vendedor ganha: status, degrau, unidade, % por frente (mão de obra e equipamentos), salário fixo — e ver numa proposta quem ganha o quê.',
   passos:[
    {id:'cRc01',tela:'#/rh',menu:'Pessoas › RH',faca:'Em Pessoas › RH, clique na aba “Remuneração e comissão”.',digite:[],alvo:{css:"#main a[href='#/rh/comissoes']",texto:'Remuneração e comissão',frame:null},
     porque:'É aqui que Pessoas & Cultura e a gestão definem quanto cada pessoa ganha. O Financeiro só escolhe como pagar.',pronto:"location.hash.indexOf('#/rh/comissoes')===0"},
    {id:'cRc02',tela:T,menu:M,faca:'Clique em “Configurar uma pessoa”.',digite:[],alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},
     porque:'A escada começa sempre vazia: nada vem pré-determinado.',pronto:'!!'+W+'||'+SALVO},
    /* 14/12/2026: um clique por passo (antes: “escolha a pessoa, toque no status e clique em Continuar” num passo só, com o contorno
       na lista de pessoas e o painel do guia em cima do cartão “Vendedores” e do botão “Continuar”). */
    {id:'cRc03a',tela:T,menu:M+' › passo 1',faca:'Em “Pessoa”, abra a lista e escolha alguém do Comercial (no treino: Mariana Costa).'+FECHOU,digite:[{campo:'Pessoa',valor:'Mariana Costa'}],semGuarda:true,alvo:{css:'#v290_fid',texto:'',frame:null},usa:USA,
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'A lista é o cadastro único de Base › Pessoas: ninguém é digitado de novo aqui.',pronto:"(!!(document.getElementById('v290_fid')||{}).value)||("+W+'&&'+W+".step>=2)||"+SALVO},
    {id:'cRc03b',tela:T,menu:M+' › passo 1',faca:'Toque no status da pessoa (no exemplo, o cartão “Vendedores”).'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) button',texto:'Vendedores',frame:null,exato:true,igual:true},usa:USA,
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'Primeiro o status: quanto mais alto, mais benefícios (Sócios › Gestores › Gerentes › Vendedores).',pronto:'('+W+'&&!!'+W+".nivel)||("+W+'&&'+W+".step>=2)||"+SALVO},
    {id:'cRc03',tela:T,menu:M+' › passo 1',faca:'Clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},usa:USA,
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'A escada tem 7 passos curtos; “Voltar” desfaz um passo sem perder o que foi escolhido.',pronto:'('+W+'&&'+W+".step>=2)||"+SALVO},
    {id:'cRc04',usa:USA,tela:T,menu:M+' › passo 2',faca:'Toque no degrau da pessoa (no exemplo, “Vendedor pleno”). Ele fica preto quando escolhido.'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) button',texto:'Vendedor pleno',frame:null,exato:true,igual:true},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'Dentro de Vendedores há três degraus: júnior, pleno e sênior. O degrau é só a posição — os percentuais vêm depois, em branco. (Só aparece para quem é Vendedor.)',pronto:'('+W+'&&!!'+W+'.degrau)||'+'('+W+'&&'+W+".nivel!=='vend')||"+'('+W+'&&'+W+'.step>=3)||'+SALVO},
    {id:'cRc04b',usa:USA,tela:T,menu:M+' › passo 2',faca:'Agora clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'O “Continuar” guarda o degrau e vai para as unidades.',pronto:'('+W+'&&'+W+".nivel!=='vend')||"+'('+W+'&&'+W+'.step>=3)||'+SALVO},
    {id:'cRc05',usa:USA,tela:T,menu:M+' › passo 3',faca:'Toque na unidade em que a pessoa participa (no exemplo, o cartão “TAAG”). Ele fica preto e diz “Marcada”.'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) button',texto:'TAAG',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'Só as unidades marcadas geram ganho para a pessoa. Um vendedor da TAAG, por exemplo, não ganha nas vendas da Focal. Pode marcar mais de uma.',pronto:'('+W+'&&'+W+'.unidades.length>0)||('+W+'&&'+W+'.step>=4)||'+SALVO},
    {id:'cRc05b',usa:USA,tela:T,menu:M+' › passo 3',faca:'Agora clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'O “Continuar” guarda as unidades e pergunta sobre a equipe.',pronto:'('+W+'&&'+W+'.step>=4)||'+SALVO},
    {id:'cRc06',usa:USA,tela:T,menu:M+' › passo 4',faca:'A tela pergunta “Tem uma equipe?”. Toque em “Não” (no exemplo, a Mariana vende sozinha).'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) button',texto:'Não',frame:null,exato:true,igual:true},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'Quem lidera uma equipe ganha também um % das vendas da equipe. Quem vende sozinho responde “Não” e ganha só nas próprias vendas.',pronto:'('+W+'&&'+W+'.equipe!==null&&'+W+'.equipe!==undefined)||('+W+'&&'+W+'.step>=5)||'+SALVO},
    {id:'cRc06b',usa:USA,tela:T,menu:M+' › passo 4',faca:'Agora clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'O “Continuar” vai para a tela dos percentuais.',pronto:'('+W+'&&'+W+'.step>=5)||'+SALVO},
    {id:'cRc07',usa:USA,tela:T,menu:M+' › passo 5',faca:'Na tabela da TAAG, na coluna “Vendas próprias (%)”, digite 5 na linha “Mão de obra”.'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) tr:first-child input[aria-label*="vendas próprias"]',texto:'',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'“Vendas próprias” = só quando a própria pessoa vende. “Todas as vendas da unidade” = qualquer venda da TAAG (para gerentes e sócios). Mão de obra é a instalação e a programação que a TAAG cobra.',pronto:"(function(){var e=document.querySelector('.card:has(#v290_av) tr:first-child input[aria-label*=\"vendas próprias\"]');return !!(e&&+String(e.value).replace(',','.')>0)})()||("+W+'&&'+W+'.step>=6)||'+SALVO},
    {id:'cRc07b',usa:USA,tela:T,menu:M+' › passo 5',faca:'Na mesma coluna “Vendas próprias (%)”, digite 5 na linha “Equipamentos”.'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) tr:nth-child(2) input[aria-label*="vendas próprias"]',texto:'',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'Equipamentos é o valor dos produtos vendidos (caixas, amplificadores…). Cada parte pode ter um % diferente; o que ficar em branco não gera ganho.',pronto:"(function(){var e=document.querySelector('.card:has(#v290_av) tr:nth-child(2) input[aria-label*=\"vendas próprias\"]');return !!(e&&+String(e.value).replace(',','.')>0)})()||("+W+'&&'+W+'.step>=6)||'+SALVO},
    {id:'cRc07c',usa:USA,tela:T,menu:M+' › passo 5',faca:'Agora clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'O “Continuar” guarda os percentuais e pergunta sobre o salário fixo.',pronto:'('+W+'&&'+W+'.step>=6)||'+SALVO},
    {id:'cRc08',usa:USA,tela:T,menu:M+' › passo 6',faca:'A tela pergunta “Tem salário fixo?”. Toque em “Sim”.'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) button',texto:'Sim',frame:null,exato:true,igual:true},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'Salário fixo é o valor que a pessoa recebe todo mês, vendendo ou não. Quem ganha só comissão responde “Não”.',pronto:'('+W+'&&'+W+'.sal===true)||('+W+'&&'+W+'.step>=7)||'+SALVO},
    {id:'cRc08b',usa:USA,tela:T,menu:M+' › passo 6',faca:'Em “Salário fixo mensal (R$)”, digite 3000.'+FECHOU,digite:[{campo:'Salário fixo mensal (R$)',valor:'3000'}],semGuarda:true,alvo:{css:'.card:has(#v290_av) input[aria-label="Salário fixo mensal (R$)"]',texto:'',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'É o valor do salário fixo por mês. No treino é só um exemplo; na vida real o valor fica guardado só para Pessoas & Cultura e a gestão.',pronto:"(function(){var w=window.V290H&&V290H.w();return !!(w&&+w.salValor>0)})()||("+W+'&&'+W+'.step>=7)||'+SALVO},
    {id:'cRc08c',usa:USA,tela:T,menu:M+' › passo 6',faca:'Em “Como a comissão entra no mês?”, toque no cartão “Recebe o maior”.'+FECHOU,digite:[],alvo:{css:'.card:has(#v290_av) button',texto:'Recebe o maior',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'“Recebe o maior”: no fim do mês o sistema compara — se a comissão passar do salário fixo, a pessoa recebe a comissão; senão, recebe o salário. “Salário + comissão” paga os dois somados.',pronto:'('+W+'&&!!'+W+'.salModo)||('+W+'&&'+W+'.step>=7)||'+SALVO},
    {id:'cRc08d',usa:USA,tela:T,menu:M+' › passo 6',faca:'Agora clique em “Continuar”.'+FECHOU,digite:[],alvo:{css:'#v290_av',texto:'Continuar',frame:null},
     alt:[{alvo:{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},diz:'A escada fechou: clique de novo em “Configurar uma pessoa”.'}],
     porque:'O “Continuar” leva ao último passo: conferir tudo numa tabela antes de salvar.',pronto:'('+W+'&&'+W+'.step>=7)||'+SALVO},
    {id:'cRc09',usa:USA,tela:T,menu:M+' › passo 7',faca:'Confira a tabela e clique em “Salvar regras”.',digite:[],alvo:{css:'#v290_av',texto:'Salvar regras',frame:null},
     porque:'A revisão mostra tudo o que foi digitado, unidade por unidade. Ao salvar, vale para as vendas que ainda não foram confirmadas.',pronto:SALVO},
    {id:'cRc10',tela:T,menu:M+' › Testar numa proposta',faca:'Em “Testar numa proposta”, escolha uma proposta de uma unidade da pessoa.',digite:[],alvo:{css:'#v290_teste',texto:'',frame:null},
     porque:'O teste usa a margem por frente da própria proposta e mostra quem ganha o quê, sem gravar nada: margem = comissões + o que fica com a unidade.',pronto:"!!(window.V290H&&V290H.t().pid)"},
    /* 14/12/2026: a “tela” deste passo era um texto (“Comercial › Propostas › …”), não um endereço: o guia dizia para sempre “Você está em
       outra tela” e “Me mostre onde” apontava de volta para a lista do teste. Agora o passo sabe abrir a proposta testada, no passo
       “Valores e margem”, e contorna o quadro “Comissões desta proposta”. */
    {id:'cRc11',tela:'#/editor/',irAbre:true,ir:"'#/editor/'+((window.V290H&&V290H.t().pid)||((S.db.propostas||[]).find(function(p){return ['cancelada','perdida'].indexOf(p.estado)<0})||{}).id)",
     prepara:"(function(){try{var id=location.hash.split('/')[2];if(id&&window.NP&&S.np&&S.np.passo&&S.np.passo[id]!=='val')NP.go(id,'val')}catch(e){}})()",
     menu:'Comercial › Propostas › (a proposta do teste) › 4 Valores e margem',faca:'Clique em “Me mostre onde”: o guia abre a proposta que você testou, em “Valores e margem”. Desça até o quadro “Quem ganha com esta venda”.',digite:[],alvo:{css:'#v290_prop',texto:'',frame:null},
     porque:'A mesma venda paga a vendedora e, com uma parte menor, os chefes dos outros setores. A barra mostra a margem inteira: o verde é o que fica para a TAAG. A bonificação (4,5%) nunca aparece aqui: ela é despesa administrativa, não comissão.',pronto:"/^#\\/editor\\//.test(location.hash)&&!!document.getElementById('v290_prop')"}
   ],
   aprendeu:['Status → degrau → unidades → % por frente: nada vem preenchido.','Tudo é sobre a margem de cada venda (mão de obra × equipamentos); Pós-venda é sobre o contrato inteiro.','O % de equipe conta uma vez por venda.','Salário fixo: “recebe o maior” ou “salário + comissão”.','Quem define é Pessoas & Cultura e a gestão; quem escolhe como pagar é o Financeiro (Financeiro › Comissões).','Bônus por meta não é regra: o Financeiro lança no Bônus do mês.']});
  return true}
if(!aplica()){var n=0,t=setInterval(function(){if(aplica()||++n>60)clearInterval(t)},300)}
})();
