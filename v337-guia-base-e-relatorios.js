/* =====================================================================================================
   v337 · APRENDER FAZENDO — PRIMEIRO A BASE; DEPOIS CADA DEPARTAMENTO, COM OS RELATÓRIOS SE MEXENDO (Bruno, 17/12/2026)
   Bruno: “beginning = register the most important information; middle = formulas and packages of that information; end = the
   reports of every department” e, com os desenhos: “middle and end together, because while we are going through the department
   the reports start changing and moving”.
   · COMEÇO (a Base, cadastrada uma vez, um lugar para cada coisa): Pessoas · Parceiros (RT) · Clientes (a estrutura) ·
     Fornecedores e produtos · Regras de dinheiro (contas, códigos, impostos, margem, metas).
   · MEIO + FIM (cada departamento registra o próprio evento; o Financeiro não redigita): Pessoas · CRM · Comercial · Projetos ·
     Estoque · Operação · Financeiro — e no painel os 5 relatórios ao vivo: A receber, A pagar, Caixa 13 semanas, DRE, Resultado por obra.
     No fim de cada capítulo: antes → depois de cada um.
   · Depois, a mesma corrente para as outras vendas (Pós-venda, Ret/Troc, Focal) e, por último, quem dirige lê tudo.
   Os passos que já existiam são os MESMOS (achados pelo id), só mudam de lugar; entram os cadastros que faltavam.
   Os 5 números vêm das funções das próprias telas (nada é calculado à parte). Só dados do guia; tudo no Modo treino.
   Fotos do treino: treino-snaps/capN.json seguem ESTA ordem — mudou a ordem, tem de gravar as fotos de novo.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v337)return;window.__v337=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=v=>Math.round((+v||0)*100)/100;

/* ───────── os cadastros e as leituras que faltavam ───────── */
/* 26/12 (Bruno: "go step by step"): um clique por passo — 1) digitar a senha no campo contornado, 2) clicar em “Abrir” */
const senhaA=(id,tela,menu)=>({id:id+'a',tela:tela,menu:menu,faca:'A tela do RH pede senha. Clique no campo contornado e digite 12345 (a senha do treino).',digite:[],
  alvo:{css:'#srh',texto:'',frame:null},usa:['#srh'],
  porque:'Salário e dados pessoais só abrem com a senha do RH. No treino a senha é 12345.',
  pronto:"!window.SENHARH||SENHARH.aberto()||((document.getElementById('srh')||{}).value||'').length>=5"});
const senha=(id,tela,menu)=>({id:id,tela:tela,menu:menu,faca:'Agora clique em “Abrir”.',digite:[],
  alvo:{css:'form[data-srh] button[type="submit"]',texto:'Abrir',frame:null},usa:['#srh'],
  porque:'A senha vale até fechar a aba do navegador ou trocar de pessoa — não precisa digitar de novo a cada tela.',
  pronto:"!window.SENHARH||SENHARH.aberto()"});
const PR1="((S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''))||{})";
const av=(n,nome,pq,ok)=>({id:'cAv'+n,secao:'Aprovação',tela:'#/editor',ir:"'#/editor/'+"+PR1+".id",irAbre:true,menu:'Comercial › Proposta (quadro Fluxo, no topo)',faca:'No quadro “Fluxo”, em “'+nome+'”, clique em “Aprovar”.',digite:[],
  alvo:{css:'.v315-chain button[onclick*=",'+n+')"]',texto:'Aprovar',frame:null},porque:pq,pronto:ok});
const IT=i=>"((()=>{const o=get('obras',"+PR1+".obra_id);const r=o&&window.V324&&V324.daObra(o.id);return (r&&r.itens["+i+"])||{}})())";
const FORM="!!document.querySelector('form[id^=\"copf\"]')",GRAVA={css:'form[id^="copf"] button[type="submit"]',texto:'',frame:null};
const pj=(id,m,faca,dig,alvo,pq,ok)=>({id:id,tela:'#/prjobras',irAbre:true,ir:"'#/prjobras/'+"+PR1+".obra_id",menu:'Projetos › Projetos por obra › a obra › '+m,faca:faca,digite:dig,alvo:alvo,porque:pq,pronto:ok});
const PV="((S.db.propostas||[]).find(p=>p.linha==='posvenda'&&/Revis[aã]o do [aá]udio da sala/i.test(p.nome||''))||{})";
const pv=(n,m,faca,alvo,pq,ok,prep)=>({id:'cPv'+n,secao:'Serviço pago',tela:'#/editor',irAbre:true,ir:"'#/editor/'+"+PV+".id",prepara:prep,menu:'Comercial › Proposta (linha Pós-venda) › '+m,faca:faca,digite:[],alvo:alvo,porque:pq,pronto:ok});
const dp=(id,faca,fn,tx,pq,ok)=>({id:id,secao:'Despesas da equipe',tela:'#/pagrec',irAbre:true,ir:"'#/pagrec/pagar'",prepara:"try{if(V907.dir!=='pagar'||V907.passo!=='aberto'){V907.dir='pagar';V907.passo='aberto';renderMain()}}catch(e){}",menu:'Financeiro › A pagar e receber › A pagar',faca:faca,digite:[],
  alvo:{css:'#main button[onclick*="'+fn+'"]',texto:tx,frame:null},porque:pq,pronto:'(()=>{const DA=((S.db.fin&&S.db.fin.despAprov)||[]).filter(x=>x.obra_id==='+PR1+'.obra_id);return '+ok+'})()'});
const SAIRAM=['c2p06','c2p07','c2p08','c2p09g','c2p09','c1p35','c1p36','c1p37','c1p38','c1p39','c1p41','c1p42','c1p43','c11p99'];   /* c11p99 (Sair do zero) não existe mais fora do treino: o zero só acontece no Modo treino (27/11) */   /* trocados pela cadeia de aprovação nova */
const NOVOS={
 cSn1a:senhaA('cSn1','#/pcadmissao','Pessoas › Admitir pessoa'),
 cSn1:senha('cSn1','#/pcadmissao','Pessoas › Admitir pessoa'),
 cRc0:{id:'cRc0',tela:'#/rh',menu:'Pessoas › RH · folha e colaboradores',faca:'Na barra da esquerda, abra “Pessoas” e, no menu, clique em “RH · folha e colaboradores”.',digite:[],
  alvo:{css:'#subnav a[href="#/rh"]',texto:'',frame:null},
  porque:'A pessoa já está cadastrada. Agora o departamento de Pessoas diz quanto ela ganha.',
  pronto:"location.hash.indexOf('#/rh')===0"},
 cSn2a:senhaA('cSn2','#/rh','Pessoas › RH'),
 cSn2:senha('cSn2','#/rh','Pessoas › RH'),
 cSn3a:senhaA('cSn3','#/rh/comissoes','Pessoas › RH › Remuneração e comissão'),
 cSn3:senha('cSn3','#/rh/comissoes','Pessoas › RH › Remuneração e comissão'),
 /* 23/12: os chefes dos outros setores ganham em toda venda (v373) */
 ...(()=>{const W="(window.V290H&&V290H.w())",OK="(S.db.pessoas||[]).some(p=>p.id==='pes_ch_fin'&&p.com_nivel&&(p.com_regras||[]).length)",M='Pessoas › RH › Remuneração e comissão',U=['.card:has(#v290_av) button','.card:has(#v290_av) select','.card:has(#v290_av) input','.card:has(#v290_av) label'],o={};
  const g=(id,m,faca,alvo,pq,ok,dig)=>{o[id]={id,secao:'Os chefes dos outros setores',tela:'#/rh/comissoes',menu:M+(m?' › '+m:''),faca,digite:dig||[],usa:U,alvo:alvo||{css:'#v290_av',texto:'Continuar',frame:null},porque:pq,pronto:ok+'||'+OK}};
  g('cGe1','','Clique em “Configurar uma pessoa”.',{css:'#v290_novo',texto:'Configurar uma pessoa',frame:null},'Quem vende não entrega sozinho. Financeiro, operação, projetos e estoque também decidem se a obra dá certo, por isso o chefe de cada setor ganha uma parte pequena de toda venda.','!!'+W);
  /* 26/12 (Bruno: "go step by step… make it easy"): um clique por passo, cada um com o seu contorno e o seu porquê */
  g('cGe2a','passo 1','Em “Pessoa”, abra a lista e escolha Beatriz Nunes.',{css:'#v290_fid',texto:'',frame:null},'A Beatriz é a gerente financeira do treino (uma pessoa inventada). A lista vem do cadastro único de Base › Pessoas.',"(!!(document.getElementById('v290_fid')||{}).value)||("+W+'&&'+W+'.step>=2)',[{campo:'Pessoa',valor:'Beatriz Nunes'}]);
  g('cGe2b','passo 1','Toque no cartão “Gestores”.',{css:'.card:has(#v290_av) button',texto:'Gestores',frame:null,exato:true,igual:true},'Ela não vende, então o status dela é Gestores: ganha uma parte pequena de toda venda da unidade, não comissão de vendedor.','('+W+'&&!!'+W+'.nivel)||('+W+'&&'+W+'.step>=2)');
  g('cGe2','passo 1','Agora clique em “Continuar”.',null,'Gestores não têm degrau, por isso a escada pula direto para as unidades.','('+W+'&&'+W+'.step>=3)');
  g('cGe3a','passo 3','Toque no cartão “TAAG”. Ele fica preto e diz “Marcada”.',{css:'.card:has(#v290_av) button',texto:'TAAG',frame:null},'Ela ganha nas vendas desta unidade. As outras unidades ficam sem marcar.','('+W+'&&'+W+'.unidades.length>0)||('+W+'&&'+W+'.step>=4)');
  g('cGe3','passo 3','Agora clique em “Continuar”.',null,'O “Continuar” guarda a unidade e pergunta sobre a equipe.','('+W+'&&'+W+'.step>=4)');
  g('cGe4a','passo 4','A tela pergunta “tem uma equipe?”. Toque em “Não”.',{css:'.card:has(#v290_av) button',texto:'Não',frame:null,exato:true,igual:true},'O ganho dela não depende de quem vendeu: ela ganha em todas as vendas da TAAG, não só nas de uma equipe.','('+W+'&&'+W+'.equipe!==null&&'+W+'.equipe!==undefined)||('+W+'&&'+W+'.step>=5)');
  g('cGe4','passo 4','Agora clique em “Continuar”.',null,'O “Continuar” vai para a tela dos percentuais.','('+W+'&&'+W+'.step>=5)');
  g('cGe5a','passo 5','Na coluna “Todas as vendas da unidade (%)”, digite 1 na linha “Mão de obra”.',{css:'.card:has(#v290_av) tr:first-child input[aria-label*="todas as vendas"]',texto:'',frame:null},'“Todas as vendas da unidade” = qualquer venda da TAAG, de qualquer vendedor. A vendedora ganha 5% só do que ela vende; a chefe ganha 1% de tudo. Os números são de exemplo.',"(function(){var e=document.querySelector('.card:has(#v290_av) tr:first-child input[aria-label*=\"todas as vendas\"]');return !!(e&&+String(e.value).replace(',','.')>0)})()||("+W+'&&'+W+'.step>=6)');
  g('cGe5b','passo 5','Na mesma coluna, digite 1 na linha “Equipamentos”.',{css:'.card:has(#v290_av) tr:nth-child(2) input[aria-label*="todas as vendas"]',texto:'',frame:null},'Mão de obra e equipamentos têm % separados porque a margem de cada um é diferente.',"(function(){var e=document.querySelector('.card:has(#v290_av) tr:nth-child(2) input[aria-label*=\"todas as vendas\"]');return !!(e&&+String(e.value).replace(',','.')>0)})()||("+W+'&&'+W+'.step>=6)');
  g('cGe5','passo 5','Agora clique em “Continuar”.',null,'O “Continuar” guarda os percentuais e pergunta sobre o salário fixo.','('+W+'&&'+W+'.step>=6)');
  g('cGe6a','passo 6','A tela pergunta “Tem salário fixo?”. Toque em “Não”.',{css:'.card:has(#v290_av) button',texto:'Não',frame:null,exato:true,igual:true},'Só no exemplo, para a comissão aparecer sozinha. Um chefe de verdade teria “Salário + comissão”.','('+W+'&&'+W+'.sal===false)||('+W+'&&'+W+'.step>=7)');
  g('cGe6','passo 6','Agora clique em “Continuar”.',null,'O último passo mostra tudo numa tabela para conferir antes de salvar.','('+W+'&&'+W+'.step>=7)');
  g('cGe7','passo 7','Confira e clique em “Salvar regras”.',{css:'#v290_av',texto:'Salvar regras',frame:null},'Os chefes de Operação, Projetos e Estoque já vêm com a mesma regra, para você não repetir.','false');
  const F=(id,faca,alvo,pq,ok,ver)=>{o[id]=Object.assign({id,tela:'#/fcontas/folha',menu:'Financeiro › Folha',faca,digite:[],alvo,porque:pq,pronto:ok},ver?{ver:true}:{})};
  F('cDq1','Abra Financeiro › Folha e veja quem recebe: a vendedora e os quatro chefes. Depois clique em “Vi ✓”.',{css:'#dp-card',texto:'',frame:null},'Cada venda pagou um pedaço para cada um. É aqui que os pedaços do mês se juntam.',"GUIA.vi('cDq1')",1);
  F('cDq2','Clique em “Liberar comissões”.',{css:'#dp-liberar',texto:'Liberar comissões',frame:null},'Venda com margem abaixo de 30% segura a comissão até um gestor liberar.',"!(S.db.lancamentos||[]).some(l=>l.categoria==='Comissão / RT'&&l.papel!=='rt'&&l.retido&&!l.pago_em)");
  F('cDq3','Clique em “Fechar a folha”.',{css:'#dp-go',texto:'',frame:null},'Fechar trava o mês: compara salário e comissão e cria a conta em A pagar.',"(S.db.lancamentos||[]).some(l=>l.ffo_term==='salarios')");
  F('cDq4','Clique em “Ir para” o dia do pagamento.',{css:'#dp-go',texto:'',frame:null},'Só o treino pode pular dias. No sistema de verdade você espera a data chegar.',"!!window.DIAPAG&&DIAPAG.passo(DIAPAG.foco())>=2||(S.db.lancamentos||[]).some(l=>l.ffo_term==='salarios'&&l.pago_em)");
  F('cDq5','Clique em “Pagar”.',{css:'#dp-go',texto:'',frame:null},'Agora o dinheiro sai do caixa.',"(S.db.lancamentos||[]).some(l=>l.ffo_term==='salarios'&&l.pago_em)");
  o.cDq6={id:'cDq6',ver:true,tela:'#/finlanc',menu:'Financeiro › Lançamentos',faca:'Clique em “Lançamentos” e ache a comissão de cada pessoa, com o nome e o código 203.2. Depois clique em “Vi ✓”.',digite:[],alvo:{css:'#subnav a[href="#/finlanc"]',texto:'Lançamentos',frame:null},porque:'Cada um recebeu a sua parte, e ela ficou registrada no livro da empresa.',pronto:"GUIA.vi('cDq6')"};
  o.cDq7={id:'cDq7',ver:true,tela:'#/fobras',irAbre:true,ir:"'#/fobras/'+"+PR1+".obra_id",menu:'Financeiro › Obras › a obra',faca:'Abra a obra e veja quanto ficou para a TAAG depois de pagar todo mundo. Depois clique em “Vi ✓”.',digite:[],alvo:{css:'#main',texto:'',frame:null},porque:'As comissões saem da margem. O que sobra é o lucro da empresa nesta obra.',pronto:"GUIA.vi('cDq7')"};
  return o})(),
 /* Clientes: a estrutura */
 cCl0:{id:'cCl0',tela:null,menu:'Barra da esquerda › Base',faca:'Na barra da esquerda, clique em “Base”.',digite:[],
  alvo:{css:'#rail button[title="Base de dados"]',texto:'',frame:null},
  porque:'A Base é onde tudo é cadastrado. Os departamentos só leem daqui.',
  pronto:"SEC_OF[location.hash.replace(/^#\\/?/,'').split('/')[0]]==='bd'"},
 cCl1:{id:'cCl1',tela:'#/bclientes',menu:'Base de dados › Clientes',faca:'No menu da Base, clique em “Clientes”.',digite:[],
  alvo:{css:'#subnav a[href="#/bclientes"]',texto:'Clientes',frame:null},
  porque:'É aqui que todo cliente mora, de qualquer unidade. Ainda está vazio: o primeiro cliente entra no capítulo do CRM, quando o parceiro indicar.',
  pronto:"location.hash.indexOf('#/bclientes')===0"},
 cCl2:{id:'cCl2',ver:true,tela:'#/bvendas',menu:'Base de dados › Unidades de venda',faca:'No menu da Base, clique em “Unidades de venda” e veja as quatro: TAAG, Pós-venda, Focal e Acústica. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'#subnav a[href="#/bvendas"]',texto:'Unidades de venda',frame:null},
  porque:'As quatro guardam do mesmo jeito: Cliente → Obra → Proposta. Um cliente pode ter várias obras, e uma obra várias propostas. Muda onde se vende, não como se guarda.',
  pronto:"GUIA.vi('cCl2')"},
 /* Produto */
 cPr1:{id:'cPr1',secao:'Produto',tela:'#/dbprodutos',menu:'Base de dados › Produtos',faca:'Clique em “Novo produto”.',digite:[],
  alvo:{css:'#main button[onclick="produtoForm()"]',texto:'Novo produto',frame:null},
  porque:'Cadastro à mão é para o produto que ainda não está na Tabela de preços.',
  pronto:"!!document.querySelector('body > .card [id$=\"_nome\"]')||(S.db.produtos||[]).some(p=>p.nome==='Caixa Treino 100')"},
 cPr2:{id:'cPr2',secao:'Produto',tela:'#/dbprodutos',menu:'Base de dados › Produtos › Novo produto',faca:'Preencha e clique em “Salvar”, no fim da janela.',
  digite:[{campo:'Nome (modelo e o que é)',valor:'Caixa Treino 100'},{campo:'Marca',valor:'Focal'},{campo:'Categoria',valor:'Áudio'},{campo:'Preço de tabela (R$)',valor:'1800'},{campo:'Quanto custa para a TAAG (R$)',valor:'900'},{campo:'Fornecedor',valor:'FOCAL DISTRIBUIDORA DEMO'}],
  alvo:{css:'body > .card button.btn-apple',texto:'Salvar',frame:null},
  porque:'Custo e preço moram no produto. A proposta usa o preço, a compra usa o custo e o fornecedor: a margem nasce da diferença.',
  pronto:"(S.db.produtos||[]).some(p=>p.nome==='Caixa Treino 100'&&+p.preco===1800&&+p.custo===900)"},
 /* Regras de dinheiro */
 cRg1:{id:'cRg1',secao:'Contas',tela:'#/bempresa',menu:'Base de dados › Empresas, contas e metas',faca:'No menu da Base, clique em “Empresas, contas e metas”.',digite:[],
  alvo:{css:'#subnav a[href="#/bempresa"]',texto:'',frame:null},
  porque:'De quem é a venda, onde o dinheiro cai e quanto queremos vender: três cadastros que todo relatório usa.',
  pronto:"location.hash.indexOf('#/bempresa')===0||location.hash.indexOf('#/fcontas')===0"},
 cRg2:{id:'cRg2',secao:'Contas',tela:'#/fcontas/contas',menu:'Financeiro › Contas bancárias',faca:'Abra as contas bancárias: em Financeiro, grupo “Cadastros”, clique em “Contas bancárias”.',digite:[],
  alvo:{css:'#subnav a[href="#/fcontas/contas"]',texto:'Contas bancárias',frame:null},
  porque:'A lista de contas já vem pronta. Falta dizer quanto há em cada uma no primeiro dia.',
  pronto:"/^#\\/(fcontas|fincontas)/.test(location.hash)"},
 cRg3:{id:'cRg3',secao:'Contas',tela:'#/fcontas/contas',menu:'Financeiro › Contas bancárias',faca:'Na linha “TAAG VALVERDE”, coluna “Saldo inicial”, digite 50000 e saia do campo (Tab).',digite:[{campo:'Saldo inicial (TAAG VALVERDE)',valor:'50000'}],semGuarda:true,
  alvo:{css:'#main input[onchange*="\'TAAG VALVERDE\',\'saldoInicial\'"]',texto:'',frame:null},
  porque:'Sem o saldo do primeiro dia o caixa começa em zero e nunca bate com o banco. Daqui em diante ele só anda com lançamentos.',
  pronto:"(S.db.contas||[]).some(c=>c.nome==='TAAG VALVERDE'&&+c.saldoInicial===50000)"},
 cRg4:{id:'cRg4',secao:'Regras',ver:true,tela:'#/bregras',ir:"'#/bregras/Plano%20de%20contas'",irAbre:true,menu:'Base de dados › Regras › Plano de contas',faca:'Na Base, abra “Regras” e clique em “Plano de contas”. Veja os códigos e clique em “Vi ✓”.',digite:[],
  alvo:{css:'#main a.bn-pill[href="#/bregras/Plano%20de%20contas"]',texto:'Plano de contas',frame:null},
  porque:'Todo dinheiro que entra ou sai leva um código: 100 receita, 102 imposto, 201 produção, 203 comissão e RT. É o código que põe cada linha no relatório certo.',
  pronto:"GUIA.vi('cRg4')"},
 cRg5:{id:'cRg5',secao:'Regras',ver:true,tela:'#/bregras',ir:"'#/bregras/Impostos'",irAbre:true,menu:'Base de dados › Regras › Impostos',faca:'Clique em “Impostos” e veja os dois que entram em toda venda: equipamento e serviço. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'#main a.bn-pill[href="#/bregras/Impostos"]',texto:'Impostos',frame:null},
  porque:'A proposta desconta estes percentuais sozinha. Mudou aqui, muda em toda proposta nova.',
  pronto:"GUIA.vi('cRg5')"},
 cRg6:{id:'cRg6',secao:'Regras',ver:true,tela:'#/bregras',ir:"'#/bregras/Venda%20e%20margem'",irAbre:true,menu:'Base de dados › Regras › Venda e margem',faca:'Clique em “Venda e margem” e veja a margem mínima e a bonificação. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'#main a.bn-pill[href="#/bregras/Venda%20e%20margem"]',texto:'Venda e margem',frame:null},
  porque:'São as regras que deixam uma proposta verde ou vermelha. Elas moram aqui, e a proposta só lê.',
  pronto:"GUIA.vi('cRg6')"},
 /* a cadeia de aprovação de 16/12 (v315): Pré-venda → Gerente → Financeiro, papéis e não nomes. Os passos antigos (Enviar para
    Proposta, Reprovar, Rodolfo assina, Thaís assina, Guilherme validou, Sim, VENDIDO) clicavam em botões que saíram da tela. */
 cAv1:av(1,'Pré-venda','Enviou? Agora a Pré-venda confere os equipamentos e o diagrama antes de qualquer dinheiro. No treino você faz os três papéis.',"!!"+PR1+".validado_por"),
 cAv2:av(2,'Gerente','O gerente olha margem e desconto. Qualquer gerente pode aprovar: é o papel que conta, não o nome.',"(("+PR1+".aprov||{}).status==='aprovada')"),
 cAv3:av(3,'Financeiro','O Financeiro aprovar É a venda: na mesma hora nascem a obra, o que comprar e as 3 contas a receber. Olhe o painel: A receber saiu do zero.',"['vendida','em_obra','concluida'].includes("+PR1+".estado)&&!!("+PR1+".fin&&"+PR1+".fin.confirmada)"),
 /* Projetos, 1.1: “Chegou” abre a janela e “Gravar” salva — eram dois cliques num passo, e “Me mostre onde” apontava para outro botão */
 cPj1:{id:'cPj1',tela:'#/prjobras',irAbre:true,ir:"'#/prjobras/'+"+PR1+".obra_id",menu:'Projetos › Projetos por obra › a obra › Cronograma › 1.1',faca:'No cartão azul “Cronograma de projetos”, na linha 1.1 (Anteprojeto), clique em “Chegou”.',digite:[],
  alvo:{css:'#main [data-v324card] button,#main button',texto:'Chegou',frame:null,exato:true},
  porque:'Cada entrega só começa quando chega aquilo de que ela depende. “Chegou” diz que o projeto do arquiteto está na mão.',
  pronto:"!!document.querySelector('form[id^=\"copf\"]')||(()=>{const o=get('obras',"+PR1+".obra_id);const r=o&&window.V324&&V324.daObra(o.id);return !!r&&!!(r.itens[0]||{}).depRecebida})()"},
 /* Projetos depois do Cronograma novo (v324, 17/12): a lista dos 12 entregáveis com lápis, a aba Prazos e o “+ revisão” ensinavam a tela antiga */
 cPj2:pj('cPj2','Cronograma › 1.1 › Concluir','O anteprojeto ficou pronto: na linha 1.1, clique em “Concluir”.',[],{css:'#main button[onclick*="V324.concluir("][onclick*=",0)"]',texto:'Concluir',frame:null},'Uma entrega concluída libera a próxima. O contador passa a 1 de 5.',IT(0)+".status==='Concluído'"),
 cPj3:pj('cPj3','Cronograma › 1.2','Na linha 1.2 (Projeto Executivo), clique em “Chegou”.',[],{css:'#main button[onclick*="V324.chegou("][onclick*=",1)"]',texto:'Chegou',frame:null},'A arquitetura aprovou o anteprojeto: é disso que o executivo dependia.',FORM+'||!!'+IT(1)+'.depRecebida'),
 cPj4:pj('cPj4','Cronograma › 1.2 › Chegou','Confira a data (hoje) e os 15 dias úteis e clique em “Gravar”.',[{campo:'Chegou em',valor:'hoje (já vem preenchida)'},{campo:'Duração (dias úteis)',valor:'15'}],GRAVA,'O executivo começa hoje e ganha a data de entrega sozinho.','!!'+IT(1)+'.depRecebida'),
 cPj5:pj('cPj5','Cronograma › 1.2','O cliente pediu mais prazo: na linha 1.2, clique em “Editar”.',[],{css:'#main button[onclick*="V324.editar("][onclick*=",1)"]',texto:'Editar',frame:null},'Data de projeto pode mudar. O que não pode é mudar sem dizer por quê.',FORM+'||+'+IT(1)+'.dias===20'),
 cPj6:pj('cPj6','Cronograma › 1.2 › Editar','Troque a duração para 20, marque “Calcular a entrega pelo início + dias úteis”, escreva o motivo e clique em “Salvar”.',[{campo:'Duração (dias úteis)',valor:'20'},{campo:'Por que as datas mudaram',valor:'Arquitetura pediu mais prazo'}],GRAVA,'A data velha fica guardada no histórico e o cronograma ganha uma revisão nova. Preço, estoque e dinheiro nem se mexem: olhe os 5 relatórios no painel.','+'+IT(1)+'.dias===20'),
 /* hotel e Uber: o apontamento manda para aprovação (v184); sem estes dois passos o gasto nunca chegava ao resultado da obra */
 cDp1:dp('cDp1','A equipe gastou R$ 3.596,30 em hotel e Uber. Abra Financeiro › A pagar e receber › A pagar e clique em “Aprovar” nas duas despesas.','V184.aprovar(','Aprovar','O técnico só aponta. Quem diz “pode pagar” é o gestor dele. No treino você faz os dois papéis.',"DA.length>1&&DA.every(x=>x.status!=='gestor')"),
 cDp2:dp('cDp2','Agora como Financeiro: clique em “Conferir e lançar” nas duas.','conferirDesp(','Conferir e lançar','Só agora o hotel e o Uber viram lançamento e entram no custo da obra. Veja o painel mexer.',"DA.length>1&&DA.every(x=>x.status==='lancada')"),
 /* Pós-venda: o aceite sozinho não cria dinheiro a receber; quem cria é o VENDIDO, como nas outras vendas */
 cPv1:pv(1,'quadro de status, no topo','No topo da proposta, clique em “Enviar para Proposta”.',{css:'#main button[onclick*="A.enviarAprovacao("]',texto:'Enviar para Proposta',frame:null},'O cliente aceitou, mas toda venda precisa da aprovação do gerente, também no Pós-venda.',"['aguardando','aprovada'].includes(("+PV+".aprov||{}).status)"),
 cPv2:pv(2,'Pagamento e NF › Assinaturas do fechamento','No passo “Pagamento e NF”, em “Assinaturas do fechamento”, clique em “Aprovar”.',{css:'#main button[onclick*="A.aprovarInterno("]',texto:'Aprovar',frame:null},'O gerente confere preço e pagamento. No treino você faz esse papel.',"("+PV+".aprov||{}).status==='aprovada'","(function(){var p="+PV+";if(p.id)NP.go(p.id,'pag')})()"),
 cPv3:pv(3,'quadro Fluxo, no topo','No quadro “Fluxo”, clique no botão verde “VENDIDO”.',{css:'#main button[onclick*="A.vendido("]',texto:'VENDIDO',frame:null},'Agora é venda: o serviço vira dinheiro a receber da unidade Pós-venda. Olhe A receber no painel.',"['vendida','em_obra','concluida'].includes("+PV+".estado)"),
 /* leituras: o relatório que o departamento acabou de mexer */
 cRl1:{id:'cRl1',secao:'O relatório mexeu',ver:true,tela:'#/fluxo',menu:'Financeiro › Análise › Fluxo de caixa',faca:'Abra Financeiro › Análise › Fluxo de caixa: as parcelas que você vendeu já estão nas semanas do vencimento. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'#subnav a[href="#/fluxo"]',texto:'Fluxo de caixa',frame:null},
  porque:'Você não lançou nada no Financeiro. O VENDIDO do Comercial criou as contas a receber, e o caixa das 13 semanas leu dali.',
  pronto:"GUIA.vi('cRl1')"},
 cRl5:{id:'cRl5',secao:'O relatório mexeu',ver:true,tela:'#/frelat',menu:'Financeiro › Relatórios',faca:'No Financeiro, clique em “Relatórios” e veja cinco quadros que a sua venda já mexeu: comissões, RT, diárias, parcelas e a comprar. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'#subnav a[href="#/frelat"]',texto:'Relatórios',frame:null},
  porque:'É o que os departamentos mandam para o Financeiro, um quadro para cada. Impostos continua em zero: ele entra quando sai a nota.',
  pronto:"GUIA.vi('cRl5')"},
 cRl2:{id:'cRl2',secao:'O relatório mexeu',ver:true,tela:'#/pagrec',ir:"'#/pagrec/pagar'",irAbre:true,prepara:"try{V907.dir='pagar';V907.passo='aberto';if(V907.per!=='tudo'){V907.per='tudo'}renderMain()}catch(e){}",menu:'Financeiro › A pagar e receber › A pagar',faca:'Abra Financeiro › A pagar e receber › A pagar e veja a compra que você aprovou: R$ 32.310,00, da FOCAL DISTRIBUIDORA DEMO. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'.v907root table tbody tr',texto:'FOCAL DISTRIBUIDORA DEMO',frame:null},
  porque:'Aprovar a compra no Estoque já criou a dívida. O Financeiro só paga no dia.',
  pronto:"GUIA.vi('cRl2')"},
 cRl3:{id:'cRl3',secao:'O relatório mexeu',ver:true,tela:'#/fobras',ir:"'#/fobras/'+"+PR1+".obra_id",irAbre:true,menu:'Financeiro › Análise › Resultado por obra › Obra 1001',faca:'Abra Financeiro › Análise › Resultado por obra e clique na Obra 1001 (“Me mostre onde” abre para você). Veja Vendido, Gasto até agora e Sobra hoje. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'#main h1,#main h2,#main h3,#main h4,#main .card',texto:'Gasto até agora',frame:null},
  porque:'Vendido − gasto = o que sobra. O equipamento que saiu do Estoque, os dias da equipe, o hotel e o Uber: ninguém redigitou nada.',
  pronto:"GUIA.vi('cRl3')"},
 cRl4:{id:'cRl4',secao:'O relatório mexeu',ver:true,tela:'#/pagrec',ir:"'#/pagrec/receber'",irAbre:true,prepara:"try{V907.dir='receber';V907.passo='aberto';if(V907.per!=='tudo'){V907.per='tudo'}renderMain()}catch(e){}",menu:'Financeiro › A pagar e receber › A receber',faca:'Abra Financeiro › A pagar e receber › A receber e veja a diferença da troca: R$ 8.906,40. Depois clique em “Vi ✓”.',digite:[],
  alvo:{css:'.v907root table tbody tr',texto:'8.906,40',frame:null},
  porque:'A troca virou um aditivo, e o aditivo virou dinheiro a receber. A compra das 2 caixas novas virou dinheiro a pagar.',
  pronto:"GUIA.vi('cRl4')"}
};

/* ───────── a ordem ───────── */
const F1='COMEÇO · A Base: cadastre uma vez',F2='MEIO + FIM · Os departamentos trabalham, os relatórios mexem',F3='MEIO + FIM · As outras vendas, a mesma corrente',F4='QUEM DIRIGE · Lê tudo';
const ORDEM=[
 {k:'pes',fase:F1,titulo:'Pessoas',depto:'Base',objetivo:'Admitir uma pessoa do começo ao fim e ver que cada um enxerga só o que pode.',
  ids:'cA7a cSn1a cSn1 cA7b cA7c cA7d cA7e cA7f cA7g cA7h cA7i cA7j cA7k cAp14 cAp15 cAp16 cAp17a cAp17b cAp17',
  aprendeu:['Uma porta só: “Admitir pessoa”. São 7 passos e dá para parar e voltar.','Em admissão a pessoa ainda não conta; ativada, todos os departamentos recebem.','Papel que falta ganha prazo. O ASO não, e técnico só entra em obra com NR-10 e NR-35.','O acesso decide o que cada um pode ver e aprovar.']},
 {k:'par',fase:F1,titulo:'Parceiros (RT)',depto:'Base',objetivo:'Cadastrar o escritório que indica clientes, as pessoas dele, quanto ele recebe de RT e como é pago.',
  ids:'c1p01 c1p02 c1p03 c1p04 c1p05 c1p05n1 c1p05n2 c1p05a c1p05b1 c1p05b c1p05c c1p05d c1p06a c1p06b c1p06 c1p07 c1p08 c1p09',
  aprendeu:['O parceiro é um registro só: o CRM, a Base e o Comercial leem o mesmo.','O tipo de parceria decide o % da RT. Ninguém digita RT na proposta.','Pessoa é contato, não parceiro: quem trabalha num escritório já cadastrado entra como contato dele.']},
 {k:'cli',fase:F1,titulo:'Clientes: onde eles vão morar',depto:'Base',objetivo:'Ver a estrutura pronta antes do primeiro cliente: Cliente → Obra → Proposta, igual nas quatro unidades de venda.',
  ids:'cCl0 cCl1 cCl2',
  aprendeu:['Um cliente, um registro, para TAAG, Focal, Acústica e Pós-venda.','Cliente → Obra → Proposta: todo o resto do sistema se pendura nesta corrente.','O primeiro cliente entra no capítulo do CRM, já com quem indicou.']},
 {k:'pro',fase:F1,titulo:'Fornecedores e produtos',depto:'Base',objetivo:'Cadastrar de quem a TAAG compra, o que ela vende (custo e preço) e a prateleira onde cada peça vai morar.',
  ids:'cAp13a cAp13b cAp99 cPr1 cPr2 c1n01 c3p01 c3p02 c3p03 c3p04',
  aprendeu:['O fornecedor dá o prazo e a condição de pagamento de toda compra.','O produto guarda o custo e o preço: a margem de toda proposta sai daqui.','Cada peça tem endereço: inventário › lugar › área › prateleira.']},
 {k:'reg',fase:F1,titulo:'Regras de dinheiro',depto:'Base',objetivo:'Contas, códigos, impostos, margem e metas: o que decide cada número dos relatórios.',
  ids:'cRg1 cRg2 cRg3 cRg4 cRg5 cRg6 c8p07',
  aprendeu:['O caixa começa no saldo que você informou.','Todo dinheiro leva um código do plano de contas; é ele que separa os relatórios.','Imposto, margem e bonificação moram na Base. A proposta só lê.','A Base está pronta. Daqui em diante ninguém cadastra de novo: cada departamento só usa.']},

 {k:'rem',fase:F2,titulo:'Pessoas: quanto cada um ganha',depto:'Pessoas',manda:'folha comissao',objetivo:'Dizer quanto cada um ganha em cada venda: a vendedora e, com uma parte menor, os chefes dos outros setores.',
  nada:'Ainda nada, e está certo: a comissão só nasce quando há uma venda, e a folha quando o mês fecha.',
  ids:'cRc0 cSn2a cSn2 cRc01 cRc02 cRc03a cRc03b cRc03 cRc04 cRc04b cRc05 cRc05b cRc06 cRc06b cRc07 cRc07b cRc07c cRc08 cRc08b cRc08c cRc08d cRc09 cGe1 cGe2a cGe2b cGe2 cGe3a cGe3 cGe4a cGe4 cGe5a cGe5b cGe5 cGe6a cGe6 cGe7',
  aprendeu:['Status → degrau → unidades → % por frente: nada vem preenchido.','Tudo é sobre a margem de cada venda (mão de obra × equipamentos); Pós-venda é sobre o contrato inteiro.','Quem vende ganha mais; o chefe de cada setor ganha um pouco de toda venda, porque o trabalho dele também decide se ela dá lucro.','Salário fixo: “recebe o maior” ou “salário + comissão”.','Quem define é Pessoas & Cultura e a gestão; quem escolhe como pagar é o Financeiro.']},
 {k:'crm',fase:F2,titulo:'CRM: quem indicou o cliente',depto:'CRM',manda:'rt',objetivo:'Cadastrar o primeiro cliente já ligado a quem indicou, registrar a visita e criar a oportunidade.',
  nada:'Ainda nada, e está certo: a RT só vira dinheiro a pagar quando a venda fecha e o cliente paga.',
  ids:'c1p10 c1p11 c1p12 c1p13 c1p14 c1p15 c1p16 c1p17 c1p18a c1p18',
  aprendeu:['O cliente entra uma vez (CEX) e já fica ligado ao arquiteto que o trouxe.','A interação e a próxima ação mostram quem cuida de cada parceiro e o que falta fazer.','A oportunidade criada no CRM é a mesma que o Comercial vê no Pipeline.']},
 {k:'com',fase:F2,titulo:'Comercial: da proposta ao VENDIDO',depto:'Comercial',manda:'parcelas impostos',
  objetivo:'Juntar o que está na Base (produto, preço, RT, imposto, margem) numa proposta de R$ 100.000,00, aprovar, vender e ver as parcelas nascerem no Financeiro.',
  aprendeu:['A proposta não inventa nada: produto, preço, imposto, RT e margem vêm da Base.','Pré-venda → Gerente → Financeiro: três aprovações, sempre pelo papel, nunca pelo nome.','O Financeiro aprovar é a venda: nascem a obra, as compras a fazer e as 3 contas a receber.','Vendido não é recebido: o dinheiro só entra quando o Financeiro registra.'],
  ids:'c1p19 c1p20 c1p21 c1p22 c1p23 c1p24 c1p25 c1n02 c1p26a c1p26 c1p27a c1p27b c1p27 c1p28 c1p29 c1n03 c1p30 c1n04 c1n05 c1p31a c1p31 c1n06 c1n07 c1n08 c1n09 c1n10 c1n11 c1n18 c1n19 c1n12 c1n13 c1n14 c1n15 c1n16a c1n16 c1p32 c1p33 c1p34 c1p40 cAv1 cAv2 cAv3 c1n17 c1p44 cRl1 cRl5 cSn3a cSn3 cRc10 cRc11'},
 {k:'prj',fase:F2,titulo:'Projetos: a venda vira projeto',depto:'Projetos',nada:'Nada, e é assim que tem de ser: Projetos mexe em prazo, nunca em preço, estoque ou dinheiro.',ids:'c2p01 c2p02 c2p03 c2p04 cPj1 c2p05 cPj2 cPj3 cPj4 cPj5 cPj6 c2p10 c2p11',aprendeu:['A obra nasce da venda: ninguém redigita cliente ou produtos.','São 5 entregas, e cada uma espera a sua dependência chegar.','Mudou a data? Fica o motivo e a revisão anterior.','Mudar prazo não mexe em preço, estoque ou dinheiro.']},
 {k:'est',fase:F2,titulo:'Estoque e compras: só se compra o que falta',depto:'Estoque',manda:'comprar',objetivo:'Guardar o que já existe na prateleira, comprar só o que falta, aprovar a compra (que já vira conta a pagar), receber e separar para a proposta.',
  ids:'c3p05 c3p06 c3p07 c3p08 c3p11 c3p12 c3p13 c3p14 c3p15 cRl2 c3p16 c3p17a c3p17b c3p17c c3p17d c3p17e c3p17 c3p18 c3p19 c3p20 c3p21 c3p22 c3p23a c3p23'},
 {k:'ope',fase:F2,titulo:'Operação: a equipe entrega',depto:'Operação',manda:'diarias despesas',ids:'c4* cDp1 cDp2 cRl3'},
 {k:'fin',fase:F2,titulo:'Financeiro: um livro só',depto:'Financeiro',objetivo:'Receber, pagar e desfazer um erro; depois ler os relatórios, todos do mesmo livro (Lançamentos).',ids:'c5*'},

 {k:'pos',fase:F3,titulo:'Pós-venda: garantia e serviço pago',depto:'Pós-venda',manda:'parcelas diarias',ids:'c6p00 c6p01 c6p02 c6p03 c6p04 c6p05 c6p06 c6p07 c6p08 c6p09 c6p10 c6p11 c6p12a c6p12b c6p12 c6p13 c6p14 c6p15 cPv1 cPv2 cPv3 c6*'},
 {k:'ret',fase:F3,aprendeu:['A proposta original continua rastreável; a troca vira um aditivo.','O cliente paga a diferença, R$ 8.906,40, e a tela mostra a margem antes e depois.','Diretoria e Financeiro aprovam antes de qualquer mudança.'],titulo:'Ret/Troc: o cliente troca 2 caixas',depto:'Comercial',manda:'parcelas comprar',ids:'c7* cRl4'},
 {k:'foc',fase:F3,titulo:'Focal: da conversa à venda na loja',depto:'CRM Focal',manda:'parcelas',ids:'cFc*'},

 {k:'ava',fase:F4,titulo:'Pessoas: a avaliação de desempenho',depto:'Pessoas',ids:'cPp*'},
 {k:'ceo',fase:F4,titulo:'Diretoria: a empresa numa página',depto:'Diretoria',objetivo:'Ver tudo o que você montou aparecer nos números da Diretoria, e abrir cada número até o registro de origem.',ids:'c8*'},
 {k:'pag',fase:F4,semRel:true,titulo:'Dia do pagamento: cada um recebe a sua parte',depto:'Financeiro',manda:'folha comissao',objetivo:'Fechar o mês, ir até o dia do pagamento, pagar a vendedora e os chefes e conferir que a TAAG ainda ficou com lucro.',ids:'cDq1 cDq2 cDq3 cDq4 cDq5 cDq6 cDq7',
  aprendeu:['Uma venda paga várias pessoas: quem vendeu e os chefes de cada setor.','A comissão nasce quando o cliente paga, espera a folha fechar e sai no dia do pagamento.','Tudo sai da margem, e o que sobra é o lucro da TAAG.']}
];
/* textos que falavam da ordem antiga */
const TXT={
 cA7e:p=>{p.porque='A comissão da Mariana tem um capítulo só dela, o primeiro depois da Base. Aqui basta a resposta: sem ela o cadastro não fecha.'},
 cAp99:p=>{p.secao='Produto';p.porque=String(p.porque).replace('ninguém digita preço no sistema','no dia a dia ninguém digita preço')},
 c1p18a:p=>{p.porque=String(p.porque).replace('você o criou no capítulo anterior','você o criou no começo deste capítulo')},
 c2p11:p=>{p.porque='Projetos mexeu em prazos e em uma revisão, e o preço, as quantidades, as compras e as contas continuam iguais.'},
 c2p05:p=>{p.faca='Na janela que abriu, confira a data (hoje) e os 5 dias úteis e clique em “Gravar”.'},
 c7p05:p=>{p.porque=String(p.porque).replace(/e a margem vai de 17,64% para 17,46%/,'e a tela mostra a margem antes e depois')},
 c3p07:p=>{p.porque=String(p.porque).replace('no capítulo 6','no capítulo do Pós-venda')},
 c3p23:p=>{p.porque=String(p.porque).replace('(capítulo 4)','(capítulo da Operação)')},
 c4p05:p=>{p.porque=String(p.porque).replace('no capítulo 3','no capítulo do Estoque')},
 c4p19:p=>{p.porque=String(p.porque).replace('(capítulo 7)','(capítulo do Ret/Troc)')},
 c8p07:p=>{p.secao='Metas';p.porque='A meta vive na Base, num lugar só; Início e Comercial › Gestão leem daqui. Com 3 milhões, a venda que você vai fazer aparece como um percentual fácil de ver.'},
 c8p08:p=>{p.porque=String(p.porque).replace('A meta que você acabou de salvar na Base','A meta que você salvou na Base, lá no começo,')}
};

/* valores que vêm da Tabela de preços (muda sozinha todo dia): o texto do guia lê o número de agora, em vez de um número escrito
   em novembro que já não bate com a tela (dizia R$ 32.310,00; a tela mostrava R$ 28.732,50) */
const custo=id=>+T(()=>get('produtos',id).custo,0)||0,din=v=>r2(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const VIVO=[['32.310,00',()=>din(4*custo('c218')+5*custo('c181'))],['4.770,00',()=>din(custo('c181'))],['2.115,00',()=>din(custo('c218'))],['9.540,00',()=>din(2*custo('c181'))]];
const vivo=t=>{let x=String(t);VIVO.forEach(([a,f])=>{if(x.indexOf(a)>=0)x=x.split(a).join(T(f,a))});return x};
function avivar(p){['faca','porque'].forEach(k=>{const v=p[k];if(typeof v!=='string'||!VIVO.some(x=>v.indexOf(x[0])>=0))return;Object.defineProperty(p,k,{configurable:true,enumerable:true,get:()=>vivo(v),set(n){Object.defineProperty(p,k,{configurable:true,enumerable:true,writable:true,value:n})}})})}

/* ───────── os 5 relatórios, lidos das funções das próprias telas ───────── */
const soma=a=>r2(a.reduce((x,l)=>x+(+l.valor||0),0));
const conf=l=>!!(l.confirmado_fin||l.origem==='manual'||l.origem==='planilha');   /* a mesma regra de A pagar e receber (v907) */
const mes=()=>T(()=>today(),new Date().toISOString().slice(0,10)).slice(0,7);
const REL=[
 {k:'rec',curto:'A receber',nome:'A receber',tela:'#/pagrec/receber',v:()=>soma(S.db.lancamentos.filter(l=>l.tipo==='receber'&&!l.pago_em&&conf(l)))},
 {k:'pag',curto:'A pagar',nome:'A pagar',tela:'#/pagrec/pagar',v:()=>soma(S.db.lancamentos.filter(l=>l.tipo==='pagar'&&!l.pago_em&&conf(l)))},
 {k:'cx',curto:'Caixa 13 s.',nome:'Caixa na semana 13',tela:'#/fluxo',v:()=>{const s=FS.fluxo13().sem;return r2(s[s.length-1].saldoFinal)}},
 {k:'dre',curto:'DRE do mês',nome:'DRE · resultado do mês',tela:'#/dre',v:()=>{const w=window.__DRE_REAL;window.__DRE_REAL=true;try{return r2(FS.dre(mes(),'').res)}finally{window.__DRE_REAL=w}}},
 {k:'obra',curto:'Por obra',nome:'Resultado por obra · lucro real',tela:'#/fobras',v:()=>{/* 22/12: igual à tela (v342, regra de 06/11 "the system must never lie"): Lucro real só das obras concluídas; nenhuma concluída = "aguardando custos" (—) */const rs=FS.obras().map(FS.obraRow);const c=rs.filter(x=>x.v342Concluida===undefined||x.v342Concluida);if(!c.length)return NaN;return r2(c.reduce((a,x)=>a+(+x.lucroReal||0),0))}}
];
/* o que cada departamento manda ao Financeiro: os 8 relatórios de Financeiro › Relatórios (v334-relatorios-financeiro) */
const MANDA={folha:'folha',comissao:'comissão',rt:'RT',parcelas:'parcelas',impostos:'impostos',comprar:'a comprar',diarias:'diárias',despesas:'despesas'};
const KEY='systaag_guia_rel';
let INI=T(()=>JSON.parse(localStorage.getItem(KEY)||'{}'),{})||{},AGORA=null,LIDO=0;
const grava=()=>{try{localStorage.setItem(KEY,JSON.stringify(INI))}catch(e){}};
const ligado=()=>!!window.__TREINO;
function le(forca){if(!ligado())return null;if(!forca&&AGORA&&Date.now()-LIDO<2500)return AGORA;
  const o={};let ok=true;REL.forEach(r=>{try{const v=r.v();if(!isFinite(v))throw new Error('sem número');o[r.k]=v}catch(e){ok=false;o[r.k]=null}});LIDO=Date.now();AGORA=o;if(!ok&&!le.avisou){le.avisou=1;console.warn('v337: relatório sem leitura',o)}return o}
const R=v=>v==null?'—':(v<0?'−':'')+'R$ '+Math.abs(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const C=v=>{if(v==null)return '—';const a=Math.abs(v),s=v<0?'−':'';if(a<1000)return s+Math.round(a).toLocaleString('pt-BR');if(a<1e6)return s+(a/1000).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil';return s+(a/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi'};
const capDe=s=>(window.GUIA_CAPS||[])[s.cap]||null;
const mostra=c=>!!(c&&c.v337&&!c.semRel/* o dia muda no meio: comparar o mês de antes com o de depois mentiria */&&c.fase!==F1&&ligado());
/* o “antes” do capítulo: guardado uma vez, quando ele começa */
function inicio(s){const c=capDe(s);if(!mostra(c))return null;if(!INI[c.v337]){INI[c.v337]=Object.assign({},le(true));grava()}return INI[c.v337]}
const GR=window.GUIAREL={
  zera(){INI={};grava();AGORA=null},
  comeca(i){const c=(window.GUIA_CAPS||[])[i];if(c&&c.v337){delete INI[c.v337];grava();AGORA=null}},
  sig(s){const c=capDe(s);if(!mostra(c))return '';inicio(s);const a=le();return a?REL.map(r=>a[r.k]).join('/'):''},
  faixa(s){const c=capDe(s);if(!mostra(c))return '';const b=inicio(s)||{},a=le()||{};
    return '<div class="rel" role="group" aria-label="Os cinco relatórios agora">'+REL.map(r=>{const d=a[r.k]!=null&&b[r.k]!=null?r2(a[r.k]-b[r.k]):0;
      return '<button type="button" class="'+(d?'mx':'')+'" title="'+E(r.nome+': '+R(a[r.k])+(d?' · neste capítulo: '+(d>0?'+':'')+R(d):''))+'" onclick="GUIAREL.abre(\''+r.k+'\')"><span>'+E(r.curto)+'</span><b>'+C(a[r.k])+'</b><i>'+(d?(d>0?'▲ ':'▼ ')+C(Math.abs(d)):'·')+'</i></button>'}).join('')+'</div>'},
  fim(s){const c=capDe(s);if(!c||!c.v337)return s.cap===0?GR.mapa():'';if(!mostra(c))return '';const b=inicio(s)||{},a=le(true)||{};const mx=REL.filter(r=>a[r.k]!=null&&r2(a[r.k]-(b[r.k]||0))!==0);
    return '<div class="relfim"><div class="n">O que mudou nos relatórios</div>'+(c.manda?'<div class="manda">'+E(c.depto)+' → Financeiro: '+c.manda.split(' ').map(k=>'<a href="#/frelat/'+k+'">'+E(MANDA[k]||k)+'</a>').join(' + ')+'</div>':'')+
      (mx.length?mx.map(r=>'<button type="button" onclick="GUIAREL.abre(\''+r.k+'\')"><span>'+E(r.nome)+'</span><em>'+R(b[r.k])+' → <b>'+R(a[r.k])+'</b></em></button>').join('')+(mx.length<5?'<div class="pq" style="margin:6px 0 0">Sem mudança: '+REL.filter(r=>!mx.includes(r)).map(r=>E(r.nome)).join(' · ')+'.</div>':'')
        :'<div class="pq" style="margin:4px 0 0">'+E(c.nada||'Nenhum dos cinco mudou neste capítulo: aqui só se lê.')+'</div>')+'</div>'},
  /* o caminho inteiro, no fim do primeiro capítulo */
  mapa(){const l=(t,a,x)=>'<div class="mp '+x+'"><small>'+t+'</small><div>'+a.map(y=>'<span>'+y+'</span>').join('')+'</div></div>';
    return '<div class="mapa">'+l('1 · A Base: cadastre uma vez',['Pessoas','Parceiros (RT)','Clientes','Produtos','Regras de dinheiro'],'b')+'<u>↓</u>'+l('2 · Cada departamento registra o seu',['Pessoas','CRM','Comercial','Estoque','Operação'],'d')+'<u>↓</u>'+l('3 · O Financeiro: um livro só',['Lançamentos'],'f')+'<u>↓</u>'+l('4 · Os relatórios mexem sozinhos',['A receber','A pagar','Caixa','DRE','Por obra'],'f')+'</div>'},
  abre(k){const r=REL.find(x=>x.k===k);if(!r)return;
    /* abre a tela mostrando o MESMO número: sem o corte de 30 dias, no mês de hoje, com todas as obras */
    T(()=>{if(k==='rec'||k==='pag'){V907.dir=k==='rec'?'receber':'pagar';V907.passo='aberto';V907.per='tudo';V907.uni='';V907.q=''}
      if(k==='dre'){FS.dreSet('m',mes());FS.dreSet('u','')}if(k==='obra'){FS.obF('status','');FS.obF('uni','')}});
    location.hash=r.tela;setTimeout(()=>T(()=>renderMain()),60)},
  _rel:REL,_le:()=>le(true),_ini:()=>INI
};
const CSS='#g124 .rel{display:grid;grid-template-columns:repeat(5,1fr);gap:4px;padding:8px 12px;border-top:1px solid rgba(120,120,128,.15);flex:0 0 auto}'+
 '#g124 .rel button{border:0;background:rgba(120,120,128,.08);color:inherit;border-radius:9px;padding:5px 3px;display:flex;flex-direction:column;align-items:center;gap:1px;cursor:pointer;min-width:0}'+
 '#g124 .rel span{font-size:11px;opacity:.75;white-space:nowrap}#g124 .rel b{font-size:13px;font-variant-numeric:tabular-nums;white-space:nowrap}#g124 .rel i{font-style:normal;font-size:11px;opacity:.45;white-space:nowrap}'+
 '#g124 .rel button.mx{background:rgba(22,163,74,.14)}#g124 .rel button.mx i{opacity:1;color:#15803d;font-weight:700}'+
 '#g124.min .rel,#g124.fino .rel{display:none}'+
 '#g124 .relfim{margin:4px 0 12px;padding:10px 12px;border-radius:12px;background:rgba(22,163,74,.08)}#g124 .relfim .manda{font-size:13px;margin:2px 0 8px}#g124 .relfim .manda a{font-weight:700;color:#15803d;text-decoration:underline}'+
 '#g124 .relfim button{display:block;width:100%;text-align:left;border:0;background:var(--card,#fff);color:inherit;border-radius:9px;padding:7px 10px;margin-top:5px;font-size:13px;cursor:pointer}#g124 .relfim button span{display:block;opacity:.75;font-size:12px}#g124 .relfim em{font-style:normal;font-variant-numeric:tabular-nums}'+
 '#g124 .caps h5{font-size:12px;font-weight:800;letter-spacing:.01em;margin:10px 0 2px;color:#2563eb}#g124 .caps h5:first-child{margin-top:0}'+
 '#g124 .mapa{margin:6px 0 12px;text-align:center}#g124 .mapa u{text-decoration:none;display:block;line-height:1.1;opacity:.5}#g124 .mp{border-radius:12px;padding:7px 8px}#g124 .mp small{display:block;font-size:12px;font-weight:700;margin-bottom:5px}#g124 .mp div{display:flex;flex-wrap:wrap;gap:4px;justify-content:center}#g124 .mp span{font-size:12px;border-radius:7px;padding:3px 7px;background:var(--card,#fff)}'+
 '#g124 .mp.b{background:rgba(124,58,237,.12)}#g124 .mp.d{background:rgba(37,99,235,.12)}#g124 .mp.f{background:rgba(22,163,74,.14)}';
try{const st=document.createElement('style');st.id='v337-css';st.textContent=CSS;document.head.appendChild(st)}catch(e){}

/* ───────── montar ───────── */
const PRECISA=['__v246','__v248','__v265','__v324','__v175pes','__v291','__v295','__v304','__v327'];
let faltou=null;
function pronto(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps)||!caps.length)return false;
  const f=PRECISA.filter(k=>!caps.some(c=>c[k]));const p=id=>caps.some(c=>(c.passos||[]).some(x=>x.id===id));
  faltou=f.concat(['c1n18','c1n01','c2p09g'].filter(x=>!p(x)));return !faltou.length}
function monta(){const velho=window.GUIA_CAPS;const antes=velho.map(c=>(c.passos||[]).map(p=>p.id));const por={},de={};
  velho.forEach((c,i)=>{if(i===0)return;(c.passos||[]).forEach(p=>{por[p.id]=p;de[p.id]=c})});
  const usado=new Set();const nasc=ORDEM.map(o=>{const passos=[];const fontes=new Set();
    o.ids.split(' ').forEach(t=>{const l=/\*$/.test(t)?velho.slice(1).flatMap(c=>(c.passos||[]).map(p=>p.id)).filter(id=>id.indexOf(t.slice(0,-1))===0&&!ORDEM.some(q=>q.ids.split(' ').includes(id))):[t];
      l.forEach(id=>{const p=NOVOS[id]||por[id];if(!p||usado.has(id)){if(!p)console.error('v337: passo não encontrado',id);return}usado.add(id);if(TXT[id])T(()=>TXT[id](p));avivar(p);if(de[id])fontes.add(de[id]);passos.push(p)})});
    const f=[...fontes],pr=f[0]||{};const c={v337:o.k,fase:o.fase,titulo:o.titulo,depto:o.depto,manda:o.manda,nada:o.nada,semRel:o.semRel,objetivo:o.objetivo||pr.objetivo||'',aprendeu:o.aprendeu||pr.aprendeu,passos};
    f.forEach(s=>Object.keys(s).forEach(k=>{if(/^__/.test(k)&&k!=='__v148')c[k]=s[k]}));return c});
  /* nenhum passo some: o que não estiver na ordem fica no capítulo de onde veio a maioria dos vizinhos (e avisa) */
  Object.keys(por).filter(id=>!usado.has(id)&&!SAIRAM.includes(id)).forEach(id=>{console.error('v337: passo sem lugar na ordem',id);const v=de[id];const c=nasc.find(n=>n.passos.some(p=>de[p.id]===v))||nasc[nasc.length-1];c.passos.push(por[id])});
  velho[0].fase=F1;
  velho.splice(1,velho.length-1,...nasc.filter(c=>c.passos.length));
  window.__v337ok=true;T(()=>GUIA._ordem(antes.map(l=>l.map(id=>SAIRAM.includes(id)?(/^c2/.test(id)?'cPj2':id==='c1p43'||id==='c1p42'?'cAv3':id==='c1p41'?'cAv1':'c1p40'):id))));T(()=>GUIA._redesenha())}
let n=0;const t=setInterval(()=>{n++;if(pronto()||n>300){clearInterval(t);if(faltou&&faltou.length)console.error('v337: montado sem',faltou.join(','));T(monta);if(!window.__v337ok){window.__v337ok=true;console.error('v337: não montou')}}},150);
})();
