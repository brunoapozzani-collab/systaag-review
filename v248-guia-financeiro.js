/* =====================================================================================================
   v248 · APRENDER FAZENDO ENSINA O FINANCEIRO NOVO (30/11/2026)
   Bruno: “update Aprender fazendo whenever a fix changes how a step is done”.
   O Financeiro mudou (menu Operacional · Análise · Cadastros; A pagar e receber numa tela só; Lançamento ligado;
   Saldos das contas; DRE em que todo número abre os lançamentos; Resultado por obra) — o guia muda junto:
   · capítulo FINANCEIRO: reescrito para as telas novas, um gesto por passo —
       A receber (Receber manda para Lançamentos; a nota fiscal é opcional) → A pagar (a conta nasceu na compra) →
       Lançamentos (novo lançamento com o código por busca e Unidade → Cliente → Proposta; estorno; filtro) →
       Análise (Geral, Saldos das contas, Fluxo de caixa, DRE e o clique no número, Resultado por obra) →
       Cadastros (Ativos) → O que falta.
     Saem os passos de telas que não existem mais: “NF” e “Parcial…” das listas antigas, Apontamento de obra no menu
     do Financeiro, Despesas a aprovar como tela própria, Empréstimos.
   · passos de Financeiro em outros capítulos (Contas: Comissões no menu novo · Comercial: os títulos que nascem no
     Vendido · Obra: o apontamento é aberto pela ficha da obra) apontam para o menu e as telas novas.
   · “Me mostre onde” abre o grupo do menu (Análise, Cadastros) quando o item pedido está num grupo fechado.
   Só dados do guia — nada é gravado na Base. Roda depois do v246 (espera a marca dele).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v248g)return;window.__v248g=true;

/* ───── pedaços de condição (texto: o guia avalia na hora) ───── */
const PR1="((S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''))||{})";
const TIT=re=>"((S.db.lancamentos||[]).find(l=>l.tipo==='receber'&&l.origem_id==="+PR1+".id&&"+re+".test(l.categoria||'')&&!l.parcial_de)||{})";
const SIN=TIT('/^Sinal/'),P1=TIT('/^Parcela 1\\//');
const FT="((S.db.lancamentos||[]).find(l=>l.tipo==='pagar'&&/004521/.test(l.nf||'')&&!l.parcial_de)||{})";
const ERR="(((S.db.fin&&S.db.fin.lancamentos)||[]).find(l=>l.tipo==='saida'&&l.cdc==='201.4'&&+l.valor===250&&!l.estorno_de)||{})";
const ESTORNADO="(!!"+ERR+".id&&((S.db.fin&&S.db.fin.lancamentos)||[]).some(l=>l.estorno_de==="+ERR+".id))";
const PAGREC="/^#\\/pagrec/.test(location.hash)";
const V7=(dir,passo)=>"(typeof V907==='object'&&"+PAGREC+"&&V907.dir==='"+dir+"'"+(passo?"&&V907.passo==='"+passo+"'":"")+")";
/* a lista certa na tela (lado, “Em aberto”, período “Tudo”) antes de procurar a linha */
const LISTA=dir=>"if(typeof V907==='object'&&(V907.dir!=='"+dir+"'||V907.passo!=='aberto'||V907.per!=='tudo')){V907.dir='"+dir+"';V907.passo='aberto';V907.set('per','tudo')}";
const DLG=re=>"(()=>{const d=document.getElementById('__dlg');return !!d&&"+re+".test(d.textContent||'')})()";
const DLGV=(re,v)=>"(()=>{const d=document.getElementById('__dlg'),i=document.getElementById('__dlg_in');return !!d&&!!i&&"+re+".test(d.textContent||'')&&i.value.trim()==='"+v+"'})()";
const VISIVEL=sel=>"(()=>{const a=document.querySelector('"+sel+"');return !!a&&a.getBoundingClientRect().height>1})()";
const FORM="!!document.getElementById('v917_cdc_q')";
const CDC="((document.getElementById('f_cdc')||{}).value==='201.4')";
const MENU=href=>({css:"#subnav a[href='"+href+"']",texto:'',frame:null});
const VI=id=>"GUIA.vi('"+id+"')";

/* ───── o capítulo Financeiro, inteiro ───── */
function financeiro(ant){
  const velho=id=>(ant.find(p=>p.id===id)||null);
  const P=[
  /* A receber */
  {id:'c5p01',secao:'A receber',tela:'#/pagrec',menu:'Financeiro › A pagar e receber',digite:[],
   faca:'Abra Financeiro › A pagar e receber e, no alto da tela, clique em “A receber”.',
   alvo:{css:".v907root button[onclick=\"V907.set('dir','receber')\"]",texto:'A receber',frame:null},
   porque:'A pagar e A receber são uma tela só, com dois passos: ① Em aberto → ② Pago / Recebido. Não existe “Confirmar”: o que o Comercial vendeu já está aqui.',
   pronto:"("+V7('receber')+"||!!"+SIN+".pago_em)"},
  {id:'c5p02',secao:'A receber',tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber',digite:[],
   faca:'Na linha do “Sinal 30%” (R$ 30.000,00), clique em “Receber”.',
   alvo:{css:'.v907root table tbody tr button',linha:'Sinal 30%',texto:'Receber',exato:true,frame:null},prepara:LISTA('receber'),
   porque:'“Receber” registra que o dinheiro entrou: os R$ 30.000,00 saem de Em aberto e viram um lançamento de entrada, com o código x · Receita, na unidade e na obra da venda.',
   pronto:"!!"+SIN+".pago_em"},
  {id:'c5p03a',secao:'A receber',tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber',digite:[],
   faca:'Clique na linha da “Parcela 1/2” (R$ 35.000,00) para abrir a conta.',
   alvo:{css:'.v907root table tbody tr',texto:'Parcela 1/2',exato:true,frame:null},prepara:LISTA('receber'),
   porque:'Clicar numa linha abre a conta inteira: código, unidade, conta do banco, obra, vencimento, valor — e a nota fiscal.',
   pronto:"(()=>{const d=document.getElementById('v907dr');return (!!d&&d.getAttribute('data-v919-id')==="+P1+".id)||/1001/.test("+P1+".nf||'')||!!"+P1+".pago_em})()"},
  {id:'c5p03',secao:'A receber',tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber › a conta',
   faca:'No campo “Nota fiscal”, digite 1001 e clique em “Salvar”.',
   digite:[{campo:'Nota fiscal (opcional — pode ficar em branco ou vir depois)',valor:'1001'}],
   alvo:{css:'#v907dr button.btn-apple',texto:'Salvar',frame:null},
   porque:'A nota fiscal é opcional, dos dois lados: preencher só anota o número na conta — nunca cria outra conta. Pode ficar em branco ou vir depois.',
   pronto:"(/1001/.test("+P1+".nf||'')||!!"+P1+".pago_em)"},
  {id:'c5p04',secao:'A receber',tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber',digite:[],
   faca:'Agora, na linha da “Parcela 1/2” (R$ 35.000,00), clique em “Receber”.',
   alvo:{css:'.v907root table tbody tr button',linha:'Parcela 1/2',texto:'Receber',exato:true,frame:null},prepara:LISTA('receber'),
   porque:'Recebido R$ 30.000,00 + R$ 35.000,00 = R$ 65.000,00 de uma venda de R$ 100.000,00. Em aberto fica a Parcela 2/2, de R$ 35.000,00.',
   pronto:"!!"+P1+".pago_em"},
  {id:'c5p04v',secao:'A receber',tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber',digite:[],
   faca:'Clique em “② Recebido” para ver o que já entrou.',
   alvo:{css:".v907root button[onclick=\"V907.set('passo','pago')\"]",texto:'Recebido',frame:null},
   porque:'② Recebido mostra os lançamentos de entrada do período: os dois recebimentos, R$ 65.000,00. É a mesma lista que aparece em Lançamentos.',
   pronto:V7('receber','pago')},
  /* A pagar */
  {id:'c5p05a',secao:'A pagar',tela:'#/pagrec',menu:'Financeiro › A pagar e receber',digite:[],
   faca:'No alto da tela, clique em “A pagar”.',
   alvo:{css:".v907root button[onclick=\"V907.set('dir','pagar')\"]",texto:'A pagar',frame:null},
   porque:'O mesmo desenho do outro lado: o que a empresa deve, em aberto e pago.',
   pronto:"("+V7('pagar')+"||!!"+FT+".pago_em)"},
  {id:'c5p05b',secao:'A pagar',tela:'#/pagrec/pagar',menu:'Financeiro › A pagar e receber › A pagar',digite:[],
   faca:'Clique em “① Em aberto”.',
   alvo:{css:".v907root button[onclick=\"V907.set('passo','aberto')\"]",texto:'Em aberto',frame:null},
   porque:'① Em aberto = contas que ainda não foram pagas.',
   pronto:"("+V7('pagar','aberto')+"||!!"+FT+".pago_em)"},
  {id:'c5p05',secao:'A pagar',tela:'#/pagrec/pagar',menu:'Financeiro › A pagar e receber › A pagar',digite:[],ver:true,
   faca:'Veja a linha “FOCAL DISTRIBUIDORA DEMO” (R$ 32.310,00). Não há nada para aprovar: a conta nasceu quando a compra foi aprovada e a nota do Estoque ficou anotada nela. Depois clique em “Vi ✓”.',
   alvo:{css:'.v907root table tbody tr',texto:'FOCAL DISTRIBUIDORA DEMO',exato:true,frame:null},prepara:LISTA('pagar'),
   porque:'Aprovar a COMPRA já cria a conta a pagar. A nota fiscal é opcional — quando o Estoque informa, ela só fica anotada na conta.',
   pronto:VI('c5p05')},
  {id:'c5p06',secao:'A pagar',tela:'#/pagrec/pagar',menu:'Financeiro › A pagar e receber › A pagar',digite:[],
   faca:'Na linha “FOCAL DISTRIBUIDORA DEMO” (R$ 32.310,00), clique em “Pagar”.',
   alvo:{css:'.v907root table tbody tr button',linha:'FOCAL DISTRIBUIDORA DEMO',texto:'Pagar',exato:true,frame:null},prepara:LISTA('pagar'),
   porque:'“Pagar” é igual a “Receber”: um clique e o pagamento vira lançamento de saída, com o código 201.1 (compra de equipamento), na obra da compra.',
   pronto:"!!"+FT+".pago_em"},
  /* Lançamentos */
  {id:'c5p07a',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',digite:[],
   faca:'No menu do Financeiro, clique em “Lançamentos”.',
   alvo:MENU('#/finlanc'),
   porque:'Lançamentos é o livro do dinheiro: tudo o que entrou e saiu, uma linha por movimento. Os dois recebimentos e o pagamento da FOCAL já estão aqui.',
   pronto:"(location.hash==='#/finlanc'||"+FORM+"||!!"+ERR+".id)"},
  {id:'c5p07b',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',digite:[],
   faca:'Clique em “Novo lançamento”.',
   alvo:{css:"#main button[onclick='FUI.novo()']",texto:'Novo lançamento',frame:null},
   porque:'Despesa ou receita que não veio de uma venda nem de uma compra é lançada aqui, pelo próprio Financeiro.',
   pronto:"("+FORM+"||!!"+ERR+".id)"},
  {id:'c5p07c',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos › Novo lançamento',semGuarda:true,
   faca:'No campo “Código (plano de contas)”, digite: alimentação',
   digite:[{campo:'Código (plano de contas)',valor:'alimentação'}],
   alvo:{css:'#v917_cdc_q',texto:'',frame:null},
   porque:'Ninguém precisa decorar os códigos: escreva o que é e a lista mostra os códigos do plano de contas, agrupados por família.',
   pronto:"((()=>{const i=document.getElementById('v917_cdc_q');return !!i&&/aliment/i.test(i.value)})()||"+CDC+"||!!"+ERR+".id)"},
  {id:'c5p07d',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos › Novo lançamento',digite:[],
   faca:'Na lista que abriu, clique em “201.4 · Locomoção - Alimentação”.',
   alvo:{css:'#v917_cdc_list .v917-i[data-c="201.4"]',texto:'',frame:null},
   prepara:"setTimeout(()=>{const i=document.getElementById('v917_cdc_q');const b=document.getElementById('v917_cdc_list');if(i&&b&&b.hidden){if(!/aliment/i.test(i.value))i.value='alimentação';i.focus()}},320)",
   porque:'O código decide em que linha da DRE o dinheiro cai. 201.4 fica na família 201 · Custo de Produção.',
   pronto:"("+CDC+"||!!"+ERR+".id)"},
  {id:'c5p07',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos › Novo lançamento',
   faca:'Preencha o lançamento (ele está ERRADO de propósito: vamos desfazer em seguida) e clique em “Salvar”.',
   digite:[{campo:'Valor (R$)',valor:'250'},{campo:'Favorecido / cliente',valor:'Restaurante Exemplo'},{campo:'Descrição',valor:'Almoço da equipe'},
           {campo:'Unidade de negócio',valor:'TAAG'},{campo:'Cliente',valor:'Cliente Exemplo'},{campo:'Proposta',valor:'1 · Obra 1001'}],
   alvo:{css:'button[onclick="FUI.salvar(null)"]',texto:'Salvar',frame:null},
   porque:'Tudo se liga: a unidade filtra os clientes, o cliente filtra as propostas vendidas, e a proposta traz a obra. A despesa entra no custo real da Obra 1001.',
   pronto:"!!"+ERR+".id"},
  {id:'c5p08',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',semGuarda:true,
   faca:'No filtro “Família (plano de contas)”, escolha “201 · Custo de Produção”.',
   digite:[{campo:'Família (plano de contas)',valor:'201 · Custo de Produção'}],
   alvo:{css:"#main select[onchange*=\"LX.set('tdesp'\"]",texto:'',frame:null},
   porque:'A lista fica só com os custos de produção: Uber, hotel e o almoço de R$ 250,00. Cada filtro aceita mais de um valor — cada escolha vira uma etiqueta com ×.',
   pronto:"((()=>{try{return [].concat(LX.f.tdesp||[]).includes('201 · Custo de Produção')}catch(e){return false}})()||"+ESTORNADO+")"},
  {id:'c5p09a',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',digite:[],
   faca:'Na linha “Almoço da equipe” (−250,00), clique em “Estornar” (na última coluna).',
   alvo:{css:'#main button[data-v124-estorno]',linha:'Almoço da equipe',texto:'Estornar',exato:true,frame:null},
   porque:'Dinheiro lançado errado não se apaga: estorna-se. O sistema cria o lançamento contrário e os dois ficam no histórico.',
   pronto:"("+DLG('/Motivo do estorno/')+"||"+ESTORNADO+")"},
  {id:'c5p09b',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',semGuarda:true,
   faca:'Na janela “Motivo do estorno”, escreva: era de outra obra',
   digite:[{campo:'Motivo',valor:'era de outra obra'}],
   alvo:{css:'#__dlg_in',texto:'',frame:null},
   porque:'O motivo fica gravado no estorno: quem desfez e por quê.',
   pronto:"("+DLGV('/Motivo do estorno/','era de outra obra')+"||"+ESTORNADO+")"},
  {id:'c5p09',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',digite:[],
   faca:'Clique em “OK”, na mesma janela.',
   alvo:{css:'#__dlg_ok',texto:'OK',frame:null},
   porque:'Os dois lançamentos (o errado e o estorno) somam zero: o custo da obra volta ao que era.',
   pronto:ESTORNADO},
  {id:'c5p10',secao:'Lançamentos',tela:'#/finlanc',menu:'Financeiro › Lançamentos',digite:[],
   faca:'Veja os dois lado a lado (“estornado” e “estorno”) e depois clique em “limpar todos”, ao lado da etiqueta do filtro.',
   alvo:{css:'#v914chips a[onclick="V914.limpar()"]',texto:'limpar todos',frame:null},
   porque:'Sem filtro, a lista volta a mostrar todos os lançamentos do período.',
   pronto:"(()=>{try{return location.hash==='#/finlanc'&&![].concat(LX.f.tdesp||[]).length&&"+ESTORNADO+"}catch(e){return false}})()"},
  /* Análise */
  {id:'c5p10a',secao:'Análise',tela:null,menu:'Financeiro › Análise',digite:[],
   faca:'No menu do Financeiro, clique no grupo “Análise” para abri-lo.',
   alvo:{css:'#subnav .v912h',texto:'Análise',exato:true,frame:null},
   porque:'O menu tem três grupos: Operacional (o dia a dia), Análise (o que se olha) e Cadastros (quase nunca).',
   pronto:VISIVEL('#subnav a[href="#/fhoje"]')},
  {id:'c5p10g',secao:'Análise',tela:'#/fhoje',menu:'Financeiro › Análise › Geral',digite:[],
   faca:'Clique em “Geral”.',
   alvo:MENU('#/fhoje'),
   porque:'Geral é a visão de cima: Caixa, A pagar 30 dias, A receber 30 dias e o Total (caixa + a receber − a pagar), o caixa das 13 semanas e o saldo de cada conta.',
   pronto:"location.hash==='#/fhoje'"},
  {id:'c5p10s',secao:'Análise',tela:'#/fsaldos',menu:'Financeiro › Análise › Saldos das contas',digite:[],
   faca:'No menu, clique em “Saldos das contas”.',
   alvo:MENU('#/fsaldos'),
   porque:'Cada conta do banco: saldo inicial + entradas − saídas ± transferências = hoje. Clicar num número abre os lançamentos daquela conta.',
   pronto:"location.hash==='#/fsaldos'"},
  {id:'c5p11',secao:'Análise',tela:'#/fluxo',menu:'Financeiro › Análise › Fluxo de caixa',digite:[],
   faca:'No menu, clique em “Fluxo de caixa”.',
   alvo:MENU('#/fluxo'),
   porque:'As próximas 13 semanas: o saldo de hoje, mais o que está a receber, menos o que está a pagar — na semana do vencimento.',
   pronto:"location.hash==='#/fluxo'"},
  {id:'c5p11v',secao:'Análise',tela:'#/fluxo',menu:'Financeiro › Análise › Fluxo de caixa',digite:[],ver:true,
   faca:'No fim da tela, abra “Conferir cada número” e veja que cada linha fecha (✓ igual): o que a tela mostra é a soma dos registros. Depois clique em “Vi ✓”.',
   alvo:{css:'#fluxor_conf > summary',texto:'',frame:null},
   porque:'Nenhuma estimativa entra no saldo: tudo vem de um lançamento ou de uma conta em aberto. Por isso o Fluxo, o Geral e Lançamentos dizem sempre a mesma coisa.',
   pronto:VI('c5p11v')},
  {id:'c5p12',secao:'Análise',tela:'#/dre',menu:'Financeiro › Análise › DRE',digite:[],
   faca:'No menu, clique em “DRE”.',
   alvo:MENU('#/dre'),
   porque:'A DRE é o resultado: receita, custos, despesas e o que sobra. A obra vendida entra quando acontece: a receita pelo avanço da obra, o equipamento quando sai do estoque, as diárias no dia trabalhado, o hotel e o Uber quando gastos — por isso a DRE e o Resultado por obra dão o mesmo resultado. O dinheiro que o cliente pagou está no Fluxo de caixa.',
   pronto:"location.hash==='#/dre'"},
  Object.assign({},velho('c5p13')||{id:'c5p13',digite:[],faca:'Nas abas de unidade, clique em “TAAG”.',alvo:{css:"#main button[onclick=\"FS.dreSet('u','TAAG')\"]",texto:'TAAG',frame:null},pronto:"location.hash==='#/dre'&&!!document.querySelector(\"#main button.on[onclick=\\\"FS.dreSet('u','TAAG')\\\"]\")"},
    {secao:'Análise',tela:'#/dre',menu:'Financeiro › Análise › DRE',porque:'A DRE se abre por unidade de negócio: TAAG · Acústica · Focal · Pós-venda · Administração. O Consolidado é a soma delas.'}),
  {id:'c5p13b',secao:'Análise',tela:'#/dre',menu:'Financeiro › Análise › DRE',digite:[],
   faca:'Na tabela da DRE, clique na linha “Receita bruta”.',
   alvo:{css:'#fs_dre tbody tr[onclick*="V914.dre"]',texto:'Receita bruta',exato:true,frame:null},
   porque:'Todo número da DRE é uma porta: o clique abre Lançamentos já filtrado exatamente nos lançamentos que somam aquele número.',
   pronto:"(()=>{try{return location.hash==='#/finlanc'&&Array.isArray(LX.f.ids)&&!!LX.f.idsInfo&&/Receita bruta/.test(LX.f.idsInfo.label||'')}catch(e){return false}})()"},
  {id:'c5p13c',secao:'Análise',tela:'#/fobras',menu:'Financeiro › Análise › Resultado por obra',digite:[],
   faca:'No menu, clique em “Resultado por obra”.',
   alvo:MENU('#/fobras'),
   porque:'Uma linha por obra: contratado (o que o Comercial vendeu), recebido, custo real e lucro.',
   pronto:"location.hash==='#/fobras'"},
  {id:'c5p13e',secao:'Análise',tela:'#/fobras',menu:'Financeiro › Análise › Resultado por obra',digite:[],
   faca:'A Obra 1001 já foi entregue, mas ainda tem dinheiro a receber. Na linha de baixo (“O Financeiro acompanha …”), clique no número: a lista fica só com as obras em que o dinheiro ainda anda.',
   alvo:{css:"#fs_obras_aberto span.t",texto:'obras em que o dinheiro ainda anda',frame:null},
   porque:'O Financeiro olha toda obra em que o dinheiro ainda anda: as em andamento + as entregues que ainda têm algo a receber ou a pagar. A linha de cima mostra o total de obras por situação; cada parcela é um filtro.',
   pronto:"((!!"+PR1+".obra_id&&!!document.querySelector('#fs_obras tbody tr[onclick*=\"'+"+PR1+".obra_id+'\"]'))||(!!"+PR1+".obra_id&&location.hash==='#/fobras/'+"+PR1+".obra_id))"},
  {id:'c5p13d',secao:'Análise',tela:'#/fobras',menu:'Financeiro › Análise › Resultado por obra',digite:[],
   faca:'Clique na linha da “Obra 1001 — Cliente Exemplo”.',
   alvo:{css:'#fs_obras tbody tr',texto:'Cliente Exemplo',exato:true,frame:null},
   porque:'A obra responde uma pergunta: esta obra dá dinheiro? Em cima, quanto fica com a TAAG ao lado do que a proposta prometeu e da meta; depois o que fazer hoje, por quê o número mudou, o que cada setor já registrou (venda, equipamentos, mão de obra, impostos, RT, despesas, comissões) e, fechados, os títulos, a linha do tempo e as notas.',
   pronto:"(!!"+PR1+".obra_id&&location.hash==='#/fobras/'+"+PR1+".obra_id)"},
  /* Cadastros */
  {id:'c5p14a',secao:'Cadastros',tela:null,menu:'Financeiro › Cadastros',digite:[],
   faca:'No menu do Financeiro, clique no grupo “Cadastros” para abri-lo.',
   alvo:{css:'#subnav .v912h',texto:'Cadastros',exato:true,frame:null},
   porque:'Cadastros guarda o que quase nunca muda: contas bancárias, dívidas e ativos.',
   pronto:"("+VISIVEL('#subnav a[href="#/fcativos"]')+"||location.hash.indexOf('#/fcativos')===0)"},
  {id:'c5p14',secao:'Cadastros',tela:'#/fcativos',menu:'Financeiro › Cadastros › Ativos',digite:[],
   faca:'Clique em “Ativos”.',
   alvo:MENU('#/fcativos'),
   porque:'Ativos são os bens da empresa (ferramentas, veículos, equipamentos de uso próprio).',
   pronto:"(location.hash.indexOf('#/fcativos')===0||!!((S.db.fac&&S.db.fac.ativos)||[]).find(function(a){return a.nome==='Escada de alumínio 7 degraus'}))"},
  Object.assign({},velho('c5p15')||{},{id:'c5p15',secao:'Cadastros',tela:'#/fcativos',menu:'Financeiro › Cadastros › Ativos'}),
  Object.assign({},velho('c5p15b')||{},{id:'c5p15b',secao:'Cadastros',tela:'#/fcativos',menu:'Financeiro › Cadastros › Ativos'}),
  {id:'c5p19',secao:'O que falta',tela:'#/ffalta',menu:'Financeiro › O que falta',digite:[],
   faca:'No fim do menu do Financeiro, clique em “O que falta”.',
   alvo:MENU('#/ffalta'),
   porque:'Uma conferência só com números: lançamentos sem código ou sem unidade, vendas sem contas a receber, compras sem conta a pagar… Verde = pronto; vermelho = falta alguém completar. Cada cartão abre a tela onde se resolve.',
   pronto:"location.hash==='#/ffalta'"}
  ];
  return P.filter(p=>p&&p.id&&p.faca&&p.alvo);
}

const VIAGEM={1:'uber',2:'hotel',3:'diarias',4:'terceiros',5:'frete'};
/* ───── passos de Financeiro em outros capítulos ───── */
const OUTROS={
 c1p06b:{menu:'Financeiro › Operacional › Comissões',faca:'No menu do Financeiro, no grupo “Operacional”, clique em “Comissões”.'},
 c1p06:{menu:'Financeiro › Comissões › Comissões & RT › Indicadores (RT)'},
 c1p07:{menu:'Financeiro › Comissões › Comissões & RT › Indicadores (RT)'},
 c1p08:{menu:'Financeiro › Comissões › Comissões & RT › Indicadores (RT) › cadastro'},
 c1p09:{menu:'Financeiro › Comissões › Comissões & RT › Indicadores (RT)'},
 c1p44:{tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber',digite:[],ver:true,
   faca:'Abra Financeiro › A pagar e receber › A receber e veja as 3 contas da PROP-DEMO-001 (Cliente Exemplo): Sinal 30% de R$ 30.000,00 e duas parcelas de R$ 35.000,00. Elas nasceram sozinhas no VENDIDO — ninguém precisa confirmar. Depois clique em “Vi ✓”.',
   alvo:{css:'.v907root table tbody tr',texto:'Cliente Exemplo',exato:true,frame:null},prepara:LISTA('receber'),
   porque:'Não existe “Confirmar”: o VENDIDO do Comercial já cria as contas a receber com o plano do Fechamento (R$ 30.000,00 + R$ 35.000,00 + R$ 35.000,00 = R$ 100.000,00). O Financeiro só registra o recebimento quando o dinheiro entra — aí ele vai para Lançamentos.',
   pronto:VI('c1p44')},
 c4p08:{menu:'Operação › Obras e clientes › ficha da obra › “Apontar diárias e despesas desta obra”'},
 c4p09:{menu:'Operação › Obras e clientes › ficha da obra › “Apontar diárias e despesas desta obra”'},
 c4p23:{menu:'Operação › Obras e clientes › ficha da obra › “Apontar diárias e despesas desta obra”'},
 c4p24:{menu:'Operação › Obras e clientes › ficha da obra › “Apontar diárias e despesas desta obra”'}
};

function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  if(!caps.some(c=>(c.passos||[]).some(p=>p.id==='c5p05')))return false;
  /* espera o v246 (que reescreve os mesmos capítulos pelo id) — este arquivo é o último */
  if(window.__v246g&&!caps.some(c=>c.__v246))return false;
  caps.forEach(c=>{if(c.__v248||!Array.isArray(c.passos))return;c.__v248=true;
    if(c.passos.some(p=>p.id==='c5p05')&&c.passos.some(p=>p.id==='c5p13')){
      c.passos=financeiro(c.passos);
      c.objetivo='Receber o sinal e a 1ª parcela, anotar uma nota fiscal (opcional), pagar o fornecedor, lançar e estornar uma despesa, e ler Geral, Saldos das contas, Fluxo de caixa, DRE e Resultado por obra.';
      c.aprendeu=['Vendido R$ 100.000,00 ≠ recebido R$ 65.000,00: o que falta receber fica em Em aberto.',
        'Receber e Pagar são um clique — e o dinheiro vai para Lançamentos. A nota fiscal é opcional.',
        'Erro não se apaga: estorna-se, e os dois lançamentos ficam no histórico.',
        'Todo número da Análise (Geral, Saldos, Fluxo, DRE, Obra) vem dos mesmos registros — e abre os lançamentos que o somam.'];
      return}
    c.passos.forEach(p=>{const x=OUTROS[p.id];if(x)Object.keys(x).forEach(k=>{p[k]=x[k]});
      /* as despesas de viagem não têm mais os códigos 204.x: o apontamento guarda o TIPO (uber, hotel, diárias…) e o lançamento
         leva o código do plano da Thaís (201.4…) + o tipo no campo “viagem” — a condição do passo aceita os três jeitos */
      if(typeof p.pronto==='string'&&p.pronto.indexOf("cdc==='204.")>=0)p.pronto=p.pronto.replace(/([A-Za-z_$][\w$]*)\.cdc==='204\.(\d)'/g,(m,v,n)=>{const k=VIAGEM[n];return k?"("+v+".cdc==='204."+n+"'||"+v+".cdc==='"+k+"'||"+v+".viagem==='"+k+"')":m})})});
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>150)clearInterval(t)},200)}

/* ───── “Me mostre onde”: se o item do menu pedido está num grupo fechado (Análise, Cadastros), abre o grupo antes ───── */
function abreGrupo(){try{if(typeof GUIA!=='object'||!window.V912||typeof V912.abre!=='function')return;const s=GUIA.estado();if(!s||!s.on||s.lista)return;
  const c=(window.GUIA_CAPS||[])[s.cap];const p=c&&c.passos&&c.passos[s.passo];if(!p)return;
  const m=/#subnav a\[href=['"]([^'"]+)['"]\]/.exec((p.alvo&&p.alvo.css)||'');const href=m?m[1]:(p.tela&&/^#\/[a-z]+/.test(p.tela)?p.tela:null);
  if(href)V912.abre(href)}catch(e){}}
function ligaMostra(){if(typeof GUIA!=='object'||typeof GUIA.mostra!=='function')return false;if(GUIA.mostra.__v248)return true;
  const _m=GUIA.mostra;const w=function(){abreGrupo();return _m.apply(this,arguments)};w.__v248=1;GUIA.mostra=w;return true}
if(!ligaMostra()){let n=0;const t=setInterval(()=>{if(ligaMostra()||++n>100)clearInterval(t)},200)}
})();
