/* =====================================================================================================
   v239 · APRENDER FAZENDO — CAPÍTULO COMERCIAL, UM GESTO POR PASSO (Bruno, 29/11/2026)
   Bruno: “Comercial is wrong the way it is teaching… I can't even learn how to do a proposal.”
   Reproduzido clicando como aprendiz: o passo “acrescente o THEVA N2” era IMPOSSÍVEL de terminar —
   · pedia quatro gestos de uma vez (categoria, busca, clicar no produto, quantidade);
   · o guia lia “Produto” e “Qtd” como campos e os procurava pelo rótulo: caía na QUANTIDADE da primeira linha da tabela
     (“Produto ✗ agora: 10”) e, por isso, SEGURAVA o clique no produto da lista (“Ainda não salvei: Produto está 5”);
   · “Me mostre onde” apontava para a categoria do passo anterior (“Som ambiente”), a errada.
   Agora cada passo é um gesto só, com o alvo certo, e o que se digita na busca aparece como “Buscar” (para copiar), sem conferência
   falsa. Só dados do guia — nada é gravado na Base.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v239g)return;window.__v239g=true;
const CEX="((S.db.propostas||[]).find(x=>x.sigla==='CEX'&&x.estado!=='cancelada'&&!x.opcao_de)||{})";
const LINHA=id=>"(("+CEX+".id?blocosDe("+CEX+").flatMap(b=>b.itens||[]).find(l=>l.produto_id==='"+id+"'):null)||null)";
const NA="(()=>{const p="+CEX+";if(p.id&&S.np&&S.np.passo&&S.np.passo[p.id]!=='sis')NP.go(p.id,'sis')})()";
const BUSCA={css:'.np input[placeholder^="+ acrescentar produto"]',texto:'',frame:null};
const base={tela:'#/editor',menu:'Comercial › Proposta › Sistemas › Sala de estar',prepara:NA};
const novo=(o)=>Object.assign({},base,o);
const TROCA={
 c1p26:[
  novo({id:'c1p26a',faca:'Com “Som ambiente” marcada, digite 300 icw6 na busca (“+ acrescentar produto”) e clique em “300-ICW6 — 300ICW6- IN-WALL SPEAKER” na lista que aparece embaixo.',
   digite:[{campo:'Buscar',valor:'300 icw6'}],alvo:{css:'.np .res div[onclick*="A.addLinha("]',texto:'300-ICW6',frame:null,exato:true},
   alt:{alvo:BUSCA,diz:'Digite 300 icw6 nesta caixa — o produto aparece na lista logo abaixo; aí clique nele.'},
   porque:'A busca aceita pedaços do nome, da marca ou do modelo. Um clique no produto cria a linha dele no sistema.',
   pronto:'!!'+LINHA('c218')}),
  novo({id:'c1p26',faca:'Na linha do 300-ICW6 (na tabela, em cima), troque a quantidade para 10 e saia do campo.',
   digite:[{campo:'Quantidade',valor:'10'}],alvo:{css:'.np table.np-prod tbody > tr input[onchange*="\'qtd\'"]',texto:'',linha:'300-ICW6 —',exato:true,frame:null},
   porque:'São 10 caixas de embutir no teto da sala: o total da linha é quantidade × preço.',
   pronto:'('+LINHA('c218')+'||{}).qtd===10'})],
 c1p27:[
  novo({id:'c1p27a',faca:'Agora clique na categoria “Áudio Hi-Fi” (a lista de produtos troca para essa categoria).',
   digite:[],alvo:{css:'.np .cats button[onclick*="NP.busca("]',texto:'Áudio Hi-Fi',frame:null},
   porque:'Cada produto mora numa categoria comercial; a caixa de chão THEVA N2 é de Áudio Hi-Fi.',
   pronto:"Object.values((S.np&&S.np.busca)||{}).some(b=>b&&b.c==='Áudio Hi-Fi')||!!"+LINHA('c181')}),
  novo({id:'c1p27b',faca:'Digite theva n2 na busca e clique em “THEVA N2 - Dark Wood — FLOORSTAND SPEAKER” na lista (há três cores: escolha a Dark Wood).',
   digite:[{campo:'Buscar',valor:'theva n2'}],alvo:{css:'.np .res div[onclick*="A.addLinha("]',texto:'THEVA N2 - Dark Wood',frame:null,exato:true},
   alt:{alvo:BUSCA,diz:'Digite theva n2 nesta caixa — as três cores aparecem na lista logo abaixo; clique na Dark Wood.'},
   porque:'As 5 caixas de chão completam o sistema da sala.',
   pronto:'!!'+LINHA('c181')}),
  novo({id:'c1p27',faca:'Na linha do THEVA N2 - Dark Wood (na tabela, em cima), troque a quantidade para 5 e saia do campo.',
   digite:[{campo:'Quantidade',valor:'5'}],alvo:{css:'.np table.np-prod tbody > tr input[onchange*="\'qtd\'"]',texto:'',linha:'THEVA N2 - Dark Wood',exato:true,frame:null},
   porque:'O sistema da sala fica com 10 caixas de teto e 5 de chão.',
   pronto:'('+LINHA('c181')+'||{}).qtd===5'})]
,
 c1p31:[
  novo({id:'c1p31a',faca:'No quadro “Mão de obra” do sistema Sala de estar, na linha “Diárias”, coluna “Instalação”, digite 12 e saia do campo.',
   digite:[{campo:'Diárias de Instalação',valor:'12'}],alvo:{css:'input[onchange*="A.setDias("][onchange*="\'instalacao\'"]',texto:'',frame:null},semGuarda:true,
   porque:'O que você digita aqui é o que vale: 12 diárias de instalação para este sistema.',
   pronto:"(()=>{const p="+CEX+";return !!p.id&&blocosDe(p).some(b=>+((b.servicos_adj||{}).instalacao)===12)})()"}),
  novo({id:'c1p31',faca:'Na mesma linha “Diárias”, coluna “Programação”, digite 2 e saia do campo. O total da proposta vai a R$ 100.000,00.',
   digite:[{campo:'Diárias de Programação',valor:'2'}],alvo:{css:'input[onchange*="A.setDias("][onchange*="\'programacao\'"]',texto:'',frame:null},semGuarda:true,
   porque:'14 diárias (12 + 2) = a mão de obra que fecha o total em R$ 100.000,00.',
   pronto:"!!"+CEX+".id&&M.total("+CEX+")===100000"})]
,
 c1n16:[
  {id:'c1n16a',tela:'#/editor',menu:'Comercial › Proposta › Comparar opções',faca:'Feche a comparação: clique em “fechar”.',digite:[],
   alvo:{css:'#np-ov button',texto:'fechar',frame:null},porque:'A comparação é só para olhar as duas opções lado a lado; nada muda na proposta.',
   pronto:"!document.getElementById('np-ov')"},
  {id:'c1n16',tela:'#/editor',menu:'Comercial › Proposta (topo)',faca:'No topo da proposta, clique na aba “Opção A” — a venda segue com a Opção A; a B fica guardada como alternativa.',digite:[],
   alvo:{css:'.np .opt',texto:'Opção A',frame:null},porque:'Cada opção é uma proposta com número próprio; vender uma não mexe na outra.',
   pronto:"(()=>{const p="+CEX+";return !!p.id&&location.hash==='#/editor/'+p.id&&!document.getElementById('np-ov')})()"}]
};
/* passos que ficam, com os nomes dos campos iguais aos da tela (para o ✓/✗ funcionar) */
const AJUSTE={
 c1p28:{alvo:{css:'.np table.np-prod tbody > tr input[onchange*="\'preco\'"]',texto:'',linha:'300-ICW6 —',exato:true,frame:null},faca:'Na linha do 300-ICW6, troque o preço unitário para 3.800,00 e saia do campo.',semGuarda:true},
 c1p29:{alvo:{css:'.np table.np-prod tbody > tr input[onchange*="\'preco\'"]',texto:'',linha:'THEVA N2 - Dark Wood',exato:true,frame:null},faca:'Na linha do THEVA N2 - Dark Wood, troque o preço unitário para 8.253,20 e saia do campo.',semGuarda:true},
 c1p34:{faca:'Em “Pagamento”, preencha: Forma, Método, Sinal %, Nº parcelas e o 1º vencimento (cada campo salva quando você sai dele).',semGuarda:true,
  digite:[{campo:'Forma',valor:'Parcelado'},{campo:'Método',valor:'PIX'},{campo:'Sinal %',valor:'30'},{campo:'Nº parcelas',valor:'2'},{campo:'1º vencimento (parcela 1)',valor:'daqui a 30 dias'}]}
};
function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;const c=caps.find(x=>(x.passos||[]).some(p=>p.id==='c1p27'));if(!c)return false;if(c.__v239)return true;
  /* espera a v236 (ela escreve nos mesmos passos) */
  if(!c.__v236&&window.__v236g)return false;c.__v239=true;
  Object.keys(TROCA).forEach(id=>{const i=c.passos.findIndex(p=>p.id===id);if(i<0)return;const ant=c.passos[i];
    c.passos.splice(i,1,...TROCA[id].map(n=>Object.assign({},n,{secao:ant.secao})))});
  c.passos.forEach(p=>{const x=AJUSTE[p.id];if(x)Object.keys(x).forEach(k=>{p[k]=x[k]})});
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>80)clearInterval(t)},200)}
})();
