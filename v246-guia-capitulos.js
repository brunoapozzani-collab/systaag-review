/* =====================================================================================================
   v246 · APRENDER FAZENDO — OS OUTROS CAPÍTULOS, CONFERIDOS CLICANDO COMO APRENDIZ (Bruno, 29/11/2026)
   Bruno: “Make sure everything is working.” Depois do capítulo Comercial (v239), cada capítulo foi percorrido do começo ao
   fim seguindo SÓ o texto e o contorno azul. Onde o guia ensinava errado, o passo foi consertado aqui, pelo id:
   · um gesto por passo (o passo que pedia vários vira vários passos; o ÚLTIMO guarda o id antigo);
   · nomes em “digite” iguais ao rótulo da tela (✓/✗ funciona) ou descritivos de propósito (só para ler/copiar);
   · campo de uma linha da tabela: alvo.linha + exato; passo cujo alvo é o próprio campo de digitar: semGuarda.
   Só dados do guia — nada é gravado na Base.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v246g)return;window.__v246g=true;

/* pedido de compra da PROP-DEMO-001 (o último) */
const PD1="(()=>{const pr=(S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''));return pr?(S.db.pedidos||[]).filter(x=>x.proposta_id===pr.id).pop():null})()";
const RECEBIDO1="(()=>{const pd="+PD1+";return !!(pd&&pd.estado==='recebido'&&(S.db.lancamentos||[]).some(l=>l.tipo==='pagar'&&l.origem_id===pd.id&&/004521/.test(l.nf||'')))})()";
/* tela “Dar entrada”: o que já está digitado na tela (ainda não gravado) */
const RXLOC=nome=>"(()=>{try{const b=document.getElementById('rx_loc');const v=b&&b.dataset.val;return !!v&&L.path(v).some(x=>x.nome==='"+nome+"')}catch(e){return false}})()";
const RXSER=(pid,lista)=>"(()=>{const v=[...document.querySelectorAll('#main tr[data-rx][data-pid=\""+pid+"\"] [data-f=serie]')].map(i=>i.value.trim());return "+JSON.stringify(lista)+".every(s=>v.includes(s))})()";
const SERIE=(linha)=>({css:'#main tr[data-rx] input[data-f=serie]:placeholder-shown',texto:'',linha:linha,exato:true,frame:null});
const ser=(pre,a,b)=>{const o=[];for(let n=a;n<=b;n++)o.push(pre+String(n).padStart(3,'0'));return o};
const S218=ser('DEMO-C218-',1,4),S181=ser('DEMO-C181-',5,9);
const ORD=['1ª','2ª','3ª','4ª','5ª'];

const SEP1="(()=>{const pr=(S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''));if(!pr)return false;const u=S.db.unidades.filter(x=>x.proposta_id===pr.id&&x.estado==='separado');return u.filter(x=>x.produto_id==='c218').length===8&&u.filter(x=>x.produto_id==='c181').length===5})()";
const TROCA={
 /* Separar: “troque a quantidade e clique em Confirmar” — o contorno ia direto no botão e separava as 10 (o passo travava) */
 c3p23:[
  {id:'c3p23a',faca:'No quadro azul “Separar 2 produto(s) para a proposta 1”, na linha do 300-ICW6, troque o número 10 para 8. (O THEVA N2 fica com 5.)',
   digite:[{campo:'Quantidade a separar do 300-ICW6',valor:'8'}],alvo:{css:'#main input[data-sep="c218"]',texto:'',frame:null},semGuarda:true,
   porque:'8 caixas + 5 THEVA vão na 1ª saída para a obra; as outras 2 caixas ficam livres para a 2ª ida.',
   pronto:"(()=>{const v=k=>+((document.querySelector('#main input[data-sep=\"'+k+'\"]')||{}).value);return v('c218')===8&&v('c181')===5})()||"+SEP1},
  {id:'c3p23',faca:'Confira: 300-ICW6 = 8 e THEVA N2 = 5. Clique em “Confirmar separação”.',digite:[]}],
 /* Estoque › Dar entrada: um passo pedia local + NF + 9 séries + série da NF + forma de pagamento + o botão */
 c3p17:[
  {id:'c3p17a',faca:'No quadro “Para todas as linhas”, em “Local (onde as peças ficam)”, troque a 3ª lista (Área) de “Recebimento” para “Corredor A”.',
   digite:[{campo:'Área',valor:'Corredor A'}],alvo:{css:'#rx_loc select.lp[data-n="3"]',texto:'',frame:null},semGuarda:true,
   porque:'A mercadoria vai direto para a prateleira do Corredor A. O local de cima vale para todas as linhas que não tiverem um local próprio.',
   pronto:RXLOC('Corredor A')+'||'+RECEBIDO1},
  {id:'c3p17b',faca:'Na 4ª lista que apareceu ao lado (Prateleira), escolha “CA.E1.P1”.',
   digite:[{campo:'Prateleira',valor:'CA.E1.P1'}],alvo:{css:'#rx_loc select.lp[data-n="4"]',texto:'',frame:null},semGuarda:true,
   porque:'É a mesma prateleira onde já estão as 6 caixas da entrada manual.',
   pronto:RXLOC('CA.E1.P1')+'||'+RECEBIDO1},
  {id:'c3p17c',faca:'Logo abaixo, no campo “Nota fiscal”, digite NF 004521.',
   digite:[{campo:'Nota fiscal',valor:'NF 004521'}],alvo:{css:'#rx_nf',texto:'',frame:null},semGuarda:true,
   porque:'A nota de cima vale para todas as linhas. Ela é opcional: a conta a pagar já nasceu na aprovação da compra — a nota só fica anotada nela.',
   pronto:"/004521/.test((document.getElementById('rx_nf')||{}).value||'')||"+RECEBIDO1},
  {id:'c3p17d',faca:'Na tabela, coluna “Recebimento”: digite a série de cada uma das 4 unidades do 300-ICW6 (linhas 1 a 4). O contorno mostra a próxima caixa vazia; Enter pula para a de baixo.',
   digite:S218.map((s,i)=>({campo:ORD[i]+' unidade do 300-ICW6',valor:s})),alvo:SERIE('300-ICW6'),semGuarda:true,
   porque:'Cada caixa é uma unidade com série própria — é por ela que o sistema sabe onde cada peça está. No dia a dia você bipa o código de barras.',
   pronto:RXSER('c218',S218)+'||'+RECEBIDO1},
  {id:'c3p17e',faca:'Agora as 5 unidades do THEVA N2 (linhas 5 a 9): digite a série de cada uma na coluna “Recebimento”.',
   digite:S181.map((s,i)=>({campo:ORD[i]+' unidade do THEVA N2',valor:s})),alvo:SERIE('THEVA N2'),semGuarda:true,
   porque:'Com as 9 séries a entrada fica completa: 4 caixas de embutir + 5 de chão.',
   pronto:RXSER('c181',S181)+'||'+RECEBIDO1},
  {id:'c3p17',faca:'No quadro “Nota fiscal — opcional”, preencha “Série da NF” e “Forma de pagamento”. Depois desça até o fim da tela e clique no botão verde “Dar entrada no estoque”.',
   digite:[{campo:'Série da NF',valor:'1'},{campo:'Forma de pagamento',valor:'Boleto'}],
   alvo:{css:'#main button.btn-apple[onclick*="A.receberPedido"]',texto:'Dar entrada no estoque',frame:null}}]
};
const AJUSTE={
 /* o campo na tela chama “Condições de pagamento” (o guia dizia “Pagamento”: sem ✓/✗) */
 c3p14:{faca:'No orçamento aberto: escolha o Fornecedor, digite o “Prazo de entrega” e as “Condições de pagamento”, confira os itens (4 × R$ 2.115,00 + 5 × R$ 4.770,00 = R$ 32.310,00) e clique em “Salvar orçamento”, no fim do quadro.',
   digite:[{campo:'Fornecedor',valor:'FOCAL DISTRIBUIDORA DEMO'},{campo:'Prazo de entrega',valor:'7 dias'},{campo:'Condições de pagamento',valor:'28 dias'}]}
};

function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  if(!caps.some(c=>(c.passos||[]).some(p=>p.id==='c5p05')))return false;
  /* espera as camadas que escrevem nos mesmos passos */
  if((window.__v239g&&!caps.some(c=>c.__v239))||!caps.some(c=>c.__v243)||!caps.some(c=>c.__v241))return false;
  caps.forEach(c=>{if(c.__v246||!Array.isArray(c.passos))return;c.__v246=true;
    Object.keys(TROCA).forEach(id=>{const i=c.passos.findIndex(p=>p.id===id);if(i<0)return;const ant=c.passos[i];
      /* o último passo herda o que não foi reescrito (pronto, porque, tela…); os outros herdam tela/menu/secao/ir */
      const novos=TROCA[id].map((n,k,a)=>k===a.length-1?Object.assign({},ant,n):Object.assign({tela:ant.tela,menu:ant.menu,secao:ant.secao,frame:ant.frame},ant.ir?{ir:ant.ir}:{},n));
      c.passos.splice(i,1,...novos)});
    c.passos.forEach(p=>{const x=AJUSTE[p.id];if(x){Object.keys(x).forEach(k=>{p[k]=x[k]});if(x.ver)p.pronto="GUIA.vi('"+p.id+"')"}})});
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>100)clearInterval(t)},200)}
})();
