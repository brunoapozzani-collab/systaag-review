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

/* ───── janela de pergunta do sistema (#__dlg): clicar no botão → digitar na caixa → OK = três passos ───── */
const DLG=re=>"(()=>{const d=document.getElementById('__dlg');return !!d&&"+re+".test(d.textContent||'')})()";
const DLGV=(re,v)=>"(()=>{const d=document.getElementById('__dlg'),i=document.getElementById('__dlg_in');return !!d&&!!i&&"+re+".test(d.textContent||'')&&i.value.trim()==='"+v+"'})()";
const pergunta=o=>ant=>[
  {id:ant.id+'a',faca:o.clique,digite:[],alvo:o.alvo||ant.alvo,porque:o.pq1||ant.porque,pronto:DLG(o.re)+'||'+ant.pronto},
  {id:ant.id+'b',faca:o.digita,digite:[{campo:o.campo,valor:o.valor}],alvo:{css:'#__dlg_in',texto:'',frame:null},semGuarda:true,porque:o.pq2||ant.porque,pronto:DLGV(o.re,o.valor)+'||'+ant.pronto},
  {id:ant.id,faca:'Clique em “OK”, na mesma janela.',digite:[],alvo:{css:'#__dlg_ok',texto:'OK',frame:null}}];
/* ───── Financeiro: a despesa do apontamento passa pelo gestor e pelo Financeiro (v184) antes de virar lançamento ───── */
const PR1="((S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''))||{})";
const ERR="(((S.db.fin&&S.db.fin.lancamentos)||[]).find(l=>l.obra_id==="+PR1+".obra_id&&l.cdc==='204.3'&&l.tipo==='saida'&&+l.valor===250&&!l.estorno_de))";
const D250="(((S.db.fin&&S.db.fin.despAprov)||[]).find(x=>+x.valor===250&&x.lanc&&x.lanc.cdc==='204.3'&&x.obra_id==="+PR1+".obra_id&&x.status!=='recusada')||{})";
const ST250=lista=>"("+JSON.stringify(lista)+".includes("+D250+".status)||!!"+ERR+")";
const MENUU="!!document.querySelector('#uq-menu.open')";
/* “Me mostre onde” fecha o menu do nome (clique fora); o passo reabre o menu para poder contornar “Trocar pessoa” */
const ABREMENU="setTimeout(()=>{const m=document.getElementById('uq-menu');if(m&&!m.classList.contains('open')&&!document.getElementById('qv')){const p=document.querySelector('.userpill');if(p)p.click()}},90)";
const QV="!!document.getElementById('qv')";
const TILE=nome=>({css:'#qv button.qv-t',texto:nome,frame:null,exato:true});
const SOU=u=>"((typeof me==='function'?me().login:S.user)==='"+u+"'&&S.user==='"+u+"')";
/* ───── Ret/Troc ───── */
const DOMV=(sel,teste)=>"(()=>{const e=document.querySelector('"+sel+"');return !!e&&("+teste+")})()";
/* caixa de texto livre: conta quando há texto e a pessoa saiu da caixa (não anda no meio da digitação) */
const ESCRITO=sel=>DOMV(sel,"e.value.trim().length>=3&&document.activeElement!==e");
const decide=(obs,botao,pq)=>ant=>[
  {id:ant.id+'a',faca:'Na caixa “observação (opcional)”, ao lado dos botões, escreva: '+obs+' — e saia da caixa (Tab).',
   digite:[{campo:'observação (opcional)',valor:obs}],alvo:{css:'#rt_obs',texto:'',frame:null},semGuarda:true,
   porque:'A observação fica no histórico da aprovação: quem aprovou e por quê.',pronto:ESCRITO('#rt_obs')+'||'+ant.pronto},
  {id:ant.id,faca:'Clique no botão verde “'+botao+'”.',digite:[],alvo:{css:'#main button.btn-apple[onclick*="A.rtDecidir"][onclick*=",true,"]',texto:botao,frame:null}}];
/* ───── CRM (dentro do iframe) ───── */
const FR="((document.getElementById('crmFrame')||{}).contentDocument||document.implementation.createHTMLDocument(''))";
const PRADO="((S.db.parceiros||[]).find(function(x){return x.nome==='PRADO ARQUITETURA'&&!x.inativo})||{})";
const RAFC="((window.CRM_T||{}).contatos||[]).some(function(c){return /RAFAEL LIMA/i.test(c.nome||'')&&+c.parceiro_id===+"+PRADO+".crm_id})";
const CRMF=(css,texto,extra)=>Object.assign({css:css,texto:texto||'',frame:'crmFrame'},extra||{});
const NOCRM="/^#\\/crm/.test(location.hash)";
/* data “daqui a N dias” escrita por extenso (dd/mm/aaaa), calculada na hora — assim o campo de data ganha ✓/✗ de verdade */
const DAQUI=(campo,n)=>{const o={campo:campo};Object.defineProperty(o,'valor',{enumerable:true,get(){const x=new Date();x.setDate(x.getDate()+n);return String(x.getDate()).padStart(2,'0')+'/'+String(x.getMonth()+1).padStart(2,'0')+'/'+x.getFullYear()}});return o};
/* Retornar uma saída: a lista “Qual saída” mostra data · proposta · quantidade — o guia lê na tela a opção de 2 unidades */
const SAIDA2=(()=>{const o={campo:'Qual saída'};Object.defineProperty(o,'valor',{enumerable:true,get(){try{const s=document.getElementById('rt_sa');const x=s&&[...s.options].find(o=>/·\s*2 un\.\s*$/.test(o.text));if(x)return x.text.replace(/\s+/g,' ').trim()}catch(e){}return 'a que termina em “· 2 un.”'}});return o})();
const NCONF="[...document.querySelectorAll('#rt_box select.rtmot')].filter(function(x){return x.value==='conferir'}).length";
const RTMOT={css:'#rt_box select.rtmot:not(:has(> option[value="conferir"]:checked))',texto:'',frame:null};
/* ───── Pós-venda: a proposta de serviço abre no passo “Cadastro” da tela nova de proposta ───── */
const PV="((S.db.propostas||[]).find(function(p){return p.linha==='posvenda'&&/Revis[aã]o do [aá]udio da sala/i.test(p.nome||'')})||{})";
const IRPV="'#/editor/'+"+PV+".id";
const NAPV="(function(){var p="+PV+";if(p.id&&S.np&&S.np.passo&&S.np.passo[p.id]!=='pv')NP.go(p.id,'pv')})()";
/* ───── Visão CEO: “Feche a gaveta (×) e clique no cartão…” — dois gestos; com a gaveta aberta o cartão fica atrás dela ───── */
const GAV="!document.getElementById('v155-ov')";
const fechaGaveta=ant=>[
  {id:ant.id+'a',faca:'Feche a gaveta: clique no “✕” redondo, no canto de cima dela (ou aperte Esc).',digite:[],alvo:{css:'#v155-ov button.v155-x',texto:'',frame:null},
   porque:'A gaveta mostra os registros por trás do número; fechada, você volta ao resumo.',pronto:'('+GAV+'||'+ant.pronto+')'},
  {id:ant.id,faca:ant.faca.replace(/^Feche a gaveta( \(×\))? e, /,'').replace(/^./,function(c){return c.toUpperCase()})}];
/* ───── Pessoas › Avaliação de desempenho: cada caixa e cada botão num passo ───── */
const QS=sel=>sel.replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const DOMQ=(sel,teste)=>"(function(){var e=document.querySelector('"+QS(sel)+"');return !!e&&("+teste+")})()";
/* último dia do quadrimestre de hoje (n=0) ou do próximo (n=1), por extenso */
const FIMQ=(campo,n,css)=>{const o={campo:campo};Object.defineProperty(o,'valor',{enumerable:true,get(){/* 26/12: o quadrimestre é o da folha aberta (o campo traz min/max) — no fim do ano a folha já é do quadrimestre seguinte e o relógio dava uma data que o campo recusa */let e=null;try{e=css&&document.querySelector(css)}catch(x){}if(e&&(e.min||e.max)){const b=new Date((e.max||e.min)+'T12:00:00');const fim=e.max?b:new Date(b.getFullYear(),(Math.floor(b.getMonth()/4)+1)*4,0);return String(fim.getDate()).padStart(2,'0')+'/'+String(fim.getMonth()+1).padStart(2,'0')+'/'+fim.getFullYear()}const h=new Date();const fim=new Date(h.getFullYear(),(Math.floor(h.getMonth()/4)+1+n)*4,0);return String(fim.getDate()).padStart(2,'0')+'/'+String(fim.getMonth()+1).padStart(2,'0')+'/'+fim.getFullYear()}});return o};
const ORDM=['1ª','2ª','3ª','4ª'];
function avdLinhas(ant,pre,sel,itens,n,pq){const out=[];itens.forEach((m,i)=>{
  out.push({id:ant.id+pre+(i+1)+'t',faca:'Na linha '+(i+1)+', na caixa “Meta”, escreva: '+m[0]+' — e saia da caixa (Tab).',digite:[{campo:ORDM[i]+' meta',valor:m[0]}],alvo:{css:sel(i,'t'),texto:'',frame:null},semGuarda:true,porque:pq,
    pronto:DOMQ(sel(i,'t'),"e.value.trim().length>=3&&document.activeElement!==e")+'||'+ant.pronto});
  out.push({id:ant.id+pre+(i+1)+'i',faca:'Na mesma linha, na caixa do indicador (“como se mede”), escreva: '+m[1]+' — e saia da caixa.',digite:[{campo:'Indicador da '+ORDM[i]+' meta',valor:m[1]}],alvo:{css:sel(i,'ind'),texto:'',frame:null},semGuarda:true,porque:'Meta sem indicador é vaga: o indicador diz como se mede.',
    pronto:DOMQ(sel(i,'ind'),"e.value.trim().length>=3&&document.activeElement!==e")+'||'+ant.pronto});
  out.push({id:ant.id+pre+(i+1)+'p',faca:'Ainda na linha '+(i+1)+', no campo de data (prazo), ponha a data do quadro abaixo.',digite:[FIMQ('Prazo da '+ORDM[i]+' meta',n,sel(i,'prazo'))],alvo:{css:sel(i,'prazo'),texto:'',frame:null},semGuarda:true,porque:'Toda meta tem prazo: aqui, o último dia do quadrimestre.',
    pronto:DOMQ(sel(i,'prazo'),"!!e.value")+'||'+ant.pronto})});return out}
const avdPick=(ant,fn,escolhas,nomes,rot)=>escolhas.map((v,i,a)=>{const sel='#avd-sheet button[onclick="AVD.'+fn+'('+i+','+v+')"]';
  const p={id:i===a.length-1?ant.id:ant.id+'r'+(i+1),faca:'Na '+ORDM[i]+' linha do bloco “'+rot+'”, clique em “'+nomes[v]+'”.',digite:[],alvo:{css:sel,texto:nomes[v],frame:null}};
  if(i<a.length-1){p.porque=ant.porque;p.pronto=DOMQ(sel,"e.classList.contains('s"+v+"')")+'||'+ant.pronto}return p});
const SEP1="(()=>{const pr=(S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''));if(!pr)return false;const u=S.db.unidades.filter(x=>x.proposta_id===pr.id&&x.estado==='separado');return u.filter(x=>x.produto_id==='c218').length===8&&u.filter(x=>x.produto_id==='c181').length===5})()";
const TROCA={
 cPp12:ant=>[
  {id:'cPp12a',faca:'Feche a folha da Carla: clique no “×”, no canto de cima dela.',digite:[],alvo:{css:'#avd-sheet .avd-x',texto:'',frame:null},
   porque:'A avaliação está fechada e guardada; a folha pode ser reaberta pela linha da Carla.',pronto:'(!AVD._aberta()||'+ant.pronto+')'},
  {id:'cPp12',faca:'No alto da tela, clique na aba “Calibração”.',digite:[],alvo:{css:'#main .avd-tabs button[onclick="AVD.tab(\'calib\')"]',texto:'Calibração',frame:null}}],
 /* Pessoas › Avaliação: “Escreva as 3 metas, cada uma com indicador e prazo, e clique…” — dez gestos num passo, sem nada para copiar */
 cPp06:ant=>avdLinhas(ant,'m',(i,k)=>"#avd-sheet input[oninput=\"AVD.dm("+i+",'"+k+"',this.value)\"]",
   [['Entregar 8 projetos executivos no prazo','projetos entregues'],['Zerar o retrabalho de projeto em obra','retrabalhos por obra'],['Concluir o curso de automação','certificado do curso']],0,
   'São 3 metas por quadrimestre — nem mais, nem menos.').concat([
  {id:'cPp06',faca:'Com as 3 linhas preenchidas, clique em “Registrar metas”.',digite:[]}]),
 cPp08:ant=>avdPick(ant,'pickR',[0,1,1],['Superou','Atingiu','Abaixo'],'1 · Entregas e metas'),
 cPp09:ant=>avdPick(ant,'pickB',[0,1,1,1],['Referência','Adequado','Precisa desenvolver'],'2 · Comportamento e cultura'),
 cPp10:ant=>avdLinhas(ant,'n',(i,k)=>'#avd-sheet input[data-f="novas"][data-i="'+i+'"][data-j="'+k+'"]',
   [['Entregar 10 projetos executivos no prazo','projetos entregues'],['Padronizar o caderno de detalhes','caderno publicado'],['Treinar um projetista júnior','horas de mentoria']],1,
   'No bloco 3 já nascem as 3 metas do próximo quadrimestre.').concat([
  {id:'cPp10h',faca:'Em “PDI · uma habilidade a desenvolver”, escreva: Gestão de prazos — e saia da caixa.',digite:[{campo:'PDI · uma habilidade a desenvolver',valor:'Gestão de prazos'}],
   alvo:{css:'#avd-sheet input[data-f="pdi_hab"]',texto:'',frame:null},semGuarda:true,porque:'O PDI é uma habilidade só, com uma ação concreta.',
   pronto:DOMQ('#avd-sheet input[data-f="pdi_hab"]',"e.value.trim().length>=3&&document.activeElement!==e")+'||'+ant.pronto},
  {id:'cPp10',faca:'Em “Ação concreta (curso, mentoria, projeto)”, escreva: Curso de planejamento do catálogo de Treinamentos — e saia da caixa. O rodapé passa a dizer “Tudo preenchido”.',
   digite:[{campo:'Ação concreta (curso, mentoria, projeto)',valor:'Curso de planejamento do catálogo de Treinamentos'}],alvo:{css:'#avd-sheet input[data-f="pdi_acao"]',texto:'',frame:null},semGuarda:true}]),
 /* o cartão “Caixa daqui a 30 dias” hoje abre a gaveta (v155); quem leva ao Fluxo de caixa é o botão azul dela */
 c8p06:ant=>[
  {id:'c8p06a',faca:'No Início, bloco “Financeiro”, clique no cartão “Caixa daqui a 30 dias”.',digite:[],alvo:ant.alvo,
   porque:'Abre a gaveta do número: os registros que formam o caixa previsto.',
   pronto:"((function(){var o=document.getElementById('v155-ov');return !!o&&/Caixa daqui a 30 dias/.test(o.textContent||'')})()||"+ant.pronto+')'},
  {id:'c8p06',faca:'Na gaveta, clique no botão azul “Abrir na tela, já filtrado” (Financeiro › Fluxo de caixa).',digite:[],
   alvo:{css:'#v155-ov button.v155-go',texto:'',frame:null}}],
 c8p03:fechaGaveta,c8p04:fechaGaveta,c8p05:fechaGaveta,
 /* Novo atendimento: “Marcos — marcado” era uma caixinha de marcar listada como campo de digitar */
 c6p19:ant=>[
  {id:'c6p19a',faca:'No formulário “Novo atendimento”, marque a caixinha do técnico “Marcos”.',digite:[],
   alvo:{css:'form[id^="copf"] label.d-flex:has(> input[type="checkbox"])',texto:'Marcos',exato:true,frame:null},porque:'O atendimento entra na agenda do técnico marcado.',
   pronto:"[].slice.call(document.querySelectorAll('form[id^=\"copf\"] label')).some(function(l){var i=l.querySelector('input[type=checkbox]');return !!i&&i.checked&&l.textContent.trim()==='Marcos'})||"+ant.pronto},
  {id:'c6p19',faca:'Escolha a “Cobrança”, descreva os “Serviços a serem executados” e clique em “Criar atendimento”, no fim do formulário.',
   digite:[{campo:'Cobrança',valor:'Cobrável'},{campo:'Serviços a serem executados',valor:'Revisar o áudio da sala e trocar o amplificador'}]}],
 /* Pós-venda › proposta de serviço: “No passo Atendimento, em Novo ambiente, digite e clique em Criar” — a proposta abre no passo
    Cadastro; eram três gestos e o contorno não mostrava o primeiro */
 c6p12:ant=>[
  {id:'c6p12a',ir:IRPV,faca:'Na proposta que abriu, clique no passo “2 Atendimento” (na fileira de passos, no alto).',digite:[],
   alvo:{css:'#main button.step[onclick*="\'pv\'"]',texto:'Atendimento',frame:null},porque:'Na linha Pós-venda o passo “Atendimento” é onde entram as visitas, as peças e as diárias.',
   pronto:'((function(){var p='+PV+";return !!p.id&&!!S.np&&!!S.np.passo&&S.np.passo[p.id]==='pv'&&/^#\\/editor\\//.test(location.hash)})()||"+ant.pronto+')'},
  {id:'c6p12b',ir:IRPV,prepara:NAPV,faca:'Em “Novo ambiente”, na caixa “ex.: Sala de estar”, digite Sala de estar.',
   digite:[{campo:'Novo ambiente',valor:'Sala de estar'}],alvo:{css:'#np-nb',texto:'',frame:null},semGuarda:true,porque:ant.porque,
   pronto:'('+DOMV('#np-nb',"e.value.trim()==='Sala de estar'")+'||'+ant.pronto+')'},
  {id:'c6p12',ir:IRPV,prepara:NAPV,faca:'Clique em “Criar”, ao lado da caixa.',digite:[],alvo:{css:'#main button[onclick*="A.addBloco("]',texto:'Criar',frame:null}}],
 /* Saídas › Retornar: três listas sem rótulo próprio + o botão num passo só (o contorno ia direto no “Confirmar”) */
 c4p19:ant=>[
  {id:'c4p19a',faca:'Na janela “Retornar uma saída”, em “Qual saída”, escolha a saída de 2 unidades (a opção que termina em “· 2 un.”).',
   digite:[SAIDA2],alvo:{css:'#rt_sa',texto:'',frame:null},semGuarda:true,porque:'Há duas saídas no cliente: a de 13 unidades (fica lá) e a de 2 caixas, que é a que voltou.',
   pronto:"(function(){var s=document.getElementById('rt_sa');var o=s&&s.options[s.selectedIndex];return !!o&&/·\\s*2 un\\.\\s*$/.test(o.text)})()||"+ant.pronto},
  {id:'c4p19b',faca:'Na 1ª caixa 300-ICW6, abra a lista e troque “Não voltou — continua no cliente” por “Voltou do cliente — conferir”.',
   digite:[{campo:'Por que a 1ª caixa voltou',valor:'Voltou do cliente — conferir'}],alvo:RTMOT,semGuarda:true,porque:'Cada unidade diz por que voltou: “conferir” manda a caixa para a Doca em conferência.',
   pronto:'('+NCONF+'>=1)||'+ant.pronto},
  {id:'c4p19c',faca:'Faça o mesmo na 2ª caixa 300-ICW6: escolha “Voltou do cliente — conferir”.',
   digite:[{campo:'Por que a 2ª caixa voltou',valor:'Voltou do cliente — conferir'}],alvo:RTMOT,semGuarda:true,porque:'As duas caixas voltaram inteiras, sem uso.',
   pronto:'('+NCONF+'>=2)||'+ant.pronto},
  {id:'c4p19',faca:'Clique em “Confirmar”.',digite:[]}],
 /* CRM › Criar oportunidade: “Cliente” é uma bolinha (o guia a listava como campo de digitar) e a lista do cliente só aparece
    depois de marcá-la; “Cliente (lista)” e “Observação” não eram os rótulos da tela */
 c1p18:ant=>[
  {id:'c1p18a',faca:'Na janela “Criar oportunidade”, em “Cliente”, marque a bolinha “Cliente que já existe”.',digite:[],
   alvo:{css:'#crmModal input[name="modo"][value="ex"]',texto:'',frame:null},porque:'O cliente CEX já está na Base (você o criou no capítulo anterior): a oportunidade se liga a ele, sem cadastrar de novo.',
   pronto:DOMV('#crmModal input[name="modo"][value="ex"]','e.checked')+'||'+ant.pronto},
  {id:'c1p18',faca:'Preencha a oportunidade (a lista “Cliente” apareceu logo abaixo das bolinhas) e clique em “Criar oportunidade”.',
   digite:[{campo:'Parceiro que indicou (Indicador)',valor:'PRADO ARQUITETURA'},{campo:'Papel deste parceiro',valor:'Arquitetura (e indicador)'},{campo:'Cliente',valor:'CEX — Cliente Exemplo — Residência São Paulo'},
     {campo:'Tipo',valor:'SISTEMA'},{campo:'Consultor',valor:'Mariana Costa'},{campo:'Primeira ação — data',valor:'daqui a 3 dias (já vem preenchida)'},{campo:'Primeira ação',valor:'Visitar a obra com a Helena'},
     {campo:'Observação (gerenciamento de vendas)',valor:'Residência em São Paulo — áudio distribuído na sala'}]}],
 /* CRM › “Arquitetos do escritório”: desde a v189 (18/11 — “pessoa é contato, não parceiro”) o botão “Novo arquiteto deste escritório”
    virou “Novo contato deste escritório”: os 4 passos que cadastravam o Rafael como PARCEIRO não tinham mais como ser feitos.
    Agora ensinam a regra de hoje: a pessoa de um escritório já cadastrado entra como CONTATO dele, por CRM › Parceiros › “Novo contato”. */
 c1p05a:ant=>[
  {id:'c1p05n1',secao:'Contato do escritório',tela:null,menu:'Barra da esquerda › CRM',faca:'Na barra da esquerda, clique em “CRM”.',digite:[],
   alvo:{css:'#rail button[title="Relacionamento (CRM)"]',texto:'',frame:null},porque:'Vamos guardar mais uma pessoa do escritório PRADO ARQUITETURA.',pronto:'('+NOCRM+'||'+RAFC+')'},
  {id:'c1p05n2',secao:'Contato do escritório',tela:null,menu:'Relacionamento (CRM) › Parceiros',faca:'No alto do CRM, clique em “Parceiros”.',digite:[],
   alvo:CRMF('button[onclick="go(\'parceiros\')"]','Parceiros'),porque:'A lista de parceiros (escritórios e empresas) mora aqui.',
   pronto:'(('+NOCRM+'&&!!'+FR+".querySelector('button.v189-nc'))||!!"+FR+".getElementById('v189_p')||!!"+FR+".getElementById('c_nome')||"+RAFC+')'},
  {id:'c1p05a',secao:'Contato do escritório',tela:null,menu:'Relacionamento (CRM) › Parceiros',faca:'Clique em “Novo contato” (ao lado de “Novo parceiro”).',digite:[],
   alvo:CRMF('button.v189-nc','Novo contato'),porque:'Pessoa é contato, não parceiro: parceiro é o escritório ou a empresa. Quem trabalha num escritório já cadastrado é guardado dentro dele.',
   pronto:'(!!'+FR+".getElementById('v189_p')||!!"+FR+".getElementById('c_nome')||"+RAFC+')'}],
 c1p05b:ant=>[
  {id:'c1p05b1',secao:'Contato do escritório',tela:null,menu:'Relacionamento (CRM) › Parceiros › Novo contato',faca:'Em “Escritório / parceiro do contato”, digite PRADO ARQUITETURA (a lista sugere o nome).',
   digite:[{campo:'Escritório / parceiro do contato',valor:'PRADO ARQUITETURA'}],alvo:CRMF('#v189_p',''),semGuarda:true,porque:'O contato fica guardado na aba Contatos do escritório dele.',
   pronto:'((function(){var e='+FR+".getElementById('v189_p');return !!e&&/^\\s*prado arquitetura\\s*$/i.test(e.value)})()||!!"+FR+".getElementById('c_nome')||"+RAFC+')'},
  {id:'c1p05b',secao:'Contato do escritório',tela:null,menu:'Relacionamento (CRM) › Parceiros › Novo contato',faca:'Clique em “Continuar”.',digite:[],
   alvo:CRMF('button[onclick="v189Segue()"]','Continuar'),porque:'Abre a ficha de contato, já ligada ao PRADO ARQUITETURA.',
   pronto:'(!!'+FR+".getElementById('c_nome')||"+RAFC+')'}],
 c1p05c:ant=>[
  {id:'c1p05c',secao:'Contato do escritório',tela:null,menu:'Relacionamento (CRM) › Parceiros › Novo contato · PRADO ARQUITETURA',faca:'Preencha o contato e clique em “Salvar”.',
   digite:[{campo:'Nome',valor:'Arq. Rafael Lima'},{campo:'Cargo',valor:'Arquiteto'},{campo:'Telefone / WhatsApp',valor:'(11) 90000-0002'},{campo:'E-mail',valor:'rafael@pradoarquitetura.exemplo.com'}],
   alvo:CRMF('button.btn.primary[onclick^="salvarContato("]','Salvar'),porque:'O Rafael passa a ser um contato do PRADO ARQUITETURA — o escritório continua sendo um parceiro só.',pronto:RAFC}],
 c1p05d:ant=>[
  {id:'c1p05d',secao:'Contato do escritório',tela:null,menu:'Relacionamento (CRM) › Parceiros',faca:'Na lista de parceiros, clique na linha “PRADO ARQUITETURA” e veja a aba “Contatos (2)”: Helena e Rafael.',digite:[],
   alvo:CRMF('tr.click','PRADO ARQUITETURA',{exato:true}),porque:'Um parceiro, várias pessoas: os contatos ficam todos na ficha do escritório.',
   pronto:'('+RAFC+'&&[].slice.call('+FR+".querySelectorAll('.tabs button')).some(function(b){return /Contatos \\(2\\)/.test(b.textContent)}))"}],
 /* “Abra Financeiro › Contas & Pessoas › Comissões & RT › Indicadores (RT)”: três cliques num passo; o contorno só mostrava o 1º */
 c1p06:ant=>[
  {id:'c1p06a',tela:null,menu:'Barra da esquerda › Financeiro',faca:'Na barra da esquerda, clique em “Financeiro”.',digite:[],
   alvo:{css:'#rail button[title="Financeiro"]',texto:'',frame:null},porque:ant.porque,
   pronto:"(!!document.querySelector('#subnav a[href=\"#/fcontas/comissoes\"]')||/^#\\/fcontas/.test(location.hash))"},
  {id:'c1p06b',tela:null,menu:'Financeiro › Contas & Pessoas › Comissões',faca:'No menu do Financeiro, debaixo de “Contas & Pessoas”, clique em “Comissões”.',digite:[],
   alvo:{css:'#subnav a[href="#/fcontas/comissoes"]',texto:'',frame:null},porque:ant.porque,
   pronto:"/^#\\/fcontas\\/comissoes/.test(location.hash)"},
  {id:'c1p06',faca:'No alto da tela, na segunda fileira de abas, clique em “Indicadores (RT)”.',digite:[],
   alvo:{css:'#main button[onclick*="#/fcontas/comissoes/indicadores"]',texto:'Indicadores (RT)',frame:null}}],
 /* Ret/Troc: a janela “Novo Ret/Troc formal” não tem rótulos (o guia listava “Proposta / Motivo / Justificativa” como campos) */
 c7p02:ant=>[
  {id:'c7p02a',faca:'Na janela “Novo Ret/Troc formal”, a proposta (1 · Cliente Exemplo) e o motivo (Decisão estratégica) já vêm escolhidos. Na caixa “justificativa”, escreva o texto abaixo e saia da caixa (Tab).',
   digite:[{campo:'justificativa',valor:'Cliente trocou 2 caixas embutidas 300 ICW6 por 2 caixas de piso Theva N2 na sala (as 2 ICW6 voltaram da obra sem uso).'}],
   alvo:{css:'#nr_j',texto:'',frame:null},semGuarda:true,porque:'Todo Ret/Troc formal precisa dizer por que a proposta vendida vai mudar.',pronto:ESCRITO('#nr_j')+'||'+ant.pronto},
  {id:'c7p02b',faca:'Marque a caixinha “o cliente participa (crédito ou cobrança)”.',digite:[],
   alvo:{css:'#nr_c',texto:'',frame:null},porque:'A troca muda o valor: o cliente vai pagar a diferença, então ele entra nas aprovações.',pronto:DOMV('#nr_c','e.checked')+'||'+ant.pronto},
  {id:'c7p02',faca:'Clique em “Abrir”.',digite:[]}],
 c7p03:ant=>[
  {id:'c7p03a',faca:'Em “Linhas vigentes”, na linha do 300-ICW6, troque o número da caixinha (ao lado de “Retirar”) de 1 para 2.',
   digite:[{campo:'Quantidade a reduzir (300-ICW6)',valor:'2'}],alvo:{css:'#main input[id^="rq_"]',texto:'',linha:'300-ICW6',exato:true,frame:null},semGuarda:true,
   porque:'O cliente devolve 2 das 10 caixas de embutir.',
   pronto:"[...document.querySelectorAll('#main input[id^=\"rq_\"]')].some(i=>/300-ICW6/.test((i.closest('tr')||{}).innerText||'')&&+i.value===2)||"+ant.pronto},
  {id:'c7p03',faca:'Na mesma linha do 300-ICW6, clique em “Reduzir”.',digite:[],alvo:{css:'#main button[onclick*="acao:\'reduzir\'"]',texto:'Reduzir',linha:'300-ICW6',exato:true,frame:null}}],
 c7p04:ant=>[
  {id:'c7p04a',faca:'No quadro “+ Adicionar item”, na caixa “buscar produto…”, digite Theva.',
   digite:[{campo:'buscar produto…',valor:'Theva'}],alvo:{css:'#ra_q',texto:'',frame:null},semGuarda:true,
   porque:'A busca filtra a lista de produtos logo abaixo.',pronto:"/theva/i.test(S.rtQ||'')||"+DOMV('#ra_q','/theva/i.test(e.value)')+'||'+ant.pronto},
  {id:'c7p04b',faca:'Na lista logo abaixo da busca, escolha “THEVA N2 - Dark Wood — FLOORSTAND SPEAKER”.',
   digite:[{campo:'Produto (lista abaixo da busca)',valor:'THEVA N2 - Dark Wood — FLOORSTAND SPEAKER'}],alvo:{css:'#ra_p',texto:'',frame:null},semGuarda:true,
   porque:'É a mesma caixa de chão que já está na proposta.',pronto:DOMV('#ra_p',"e.value==='c181'")+'||'+ant.pronto},
  {id:'c7p04c',faca:'Na caixinha de quantidade, ao lado da lista, troque 1 por 2.',
   digite:[{campo:'Quantidade (ao lado da lista)',valor:'2'}],alvo:{css:'#ra_n',texto:'',frame:null},semGuarda:true,
   porque:'Entram 2 caixas de chão no lugar das 2 de embutir.',pronto:'('+DOMV('#ra_n','+e.value===2')+'&&'+DOMV('#ra_p',"e.value==='c181'")+')||'+ant.pronto},
  {id:'c7p04',faca:'Confira o ambiente “Sala de estar” na lista ao lado e clique em “Adicionar”.',digite:[]}],
 c7p07:decide('Cliente assinou o aditivo','Cliente aceita'),
 c7p08:decide('Rodolfo: aprovado','Diretoria aprova'),
 c7p09:decide('Thaís: aprovado — aditivo a receber','Financeiro libera'),
 /* Ret/Troc › Dar entrada das 2 THEVA: mesmo defeito do c3p17 (local + NF + séries + botão num passo só) */
 c7p16:ant=>[
  {id:'c7p16a',faca:'No quadro “Para todas as linhas”, em “Local (onde as peças ficam)”, troque a 3ª lista (Área) de “Recebimento” para “Corredor A”.',
   digite:[{campo:'Área',valor:'Corredor A'}],alvo:{css:'#rx_loc select.lp[data-n="3"]',texto:'',frame:null},semGuarda:true,
   porque:'As 2 THEVA vão para a mesma prateleira das outras.',pronto:RXLOC('Corredor A')+'||'+ant.pronto},
  {id:'c7p16b',faca:'Na 4ª lista que apareceu ao lado (Prateleira), escolha “CA.E1.P1”.',
   digite:[{campo:'Prateleira',valor:'CA.E1.P1'}],alvo:{css:'#rx_loc select.lp[data-n="4"]',texto:'',frame:null},semGuarda:true,
   porque:'As 2 THEVA vão para a mesma prateleira das outras.',pronto:RXLOC('CA.E1.P1')+'||'+ant.pronto},
  {id:'c7p16c',faca:'Logo abaixo, no campo “Nota fiscal”, digite NF 004688.',
   digite:[{campo:'Nota fiscal',valor:'NF 004688'}],alvo:{css:'#rx_nf',texto:'',frame:null},semGuarda:true,
   porque:'A nota é opcional (a conta a pagar nasceu na aprovação da compra), mas aqui ela veio com a mercadoria: fica anotada nas unidades e no título.',
   pronto:"/004688/.test((document.getElementById('rx_nf')||{}).value||'')||"+ant.pronto},
  {id:'c7p16d',faca:'Na tabela, coluna “Recebimento”: digite a série de cada uma das 2 unidades do THEVA N2. O contorno mostra a próxima caixa vazia.',
   digite:[{campo:'1ª unidade do THEVA N2',valor:'DEMO2-C181-001'},{campo:'2ª unidade do THEVA N2',valor:'DEMO2-C181-002'}],alvo:SERIE('THEVA N2'),semGuarda:true,
   porque:'Cada caixa entra com a própria série.',pronto:RXSER('c181',['DEMO2-C181-001','DEMO2-C181-002'])+'||'+ant.pronto},
  {id:'c7p16',faca:'Desça até o fim da tela e clique no botão verde “Dar entrada no estoque”.',digite:[]}],
 /* “Volte a ser você: seu nome › Entrar como… › bruno.pozzani” eram três cliques num passo só, com nomes que não existem mais */
 cAp17:[
  {id:'cAp17a',menu:'Canto superior direito (o nome do Rodolfo)',faca:'Volte a ser você: clique no nome “Rodolfo Liviero”, no canto de cima à direita.',digite:[],
   alvo:{css:'.userpill',texto:'',frame:null},porque:'Você viu o sistema como o Rodolfo; agora volta ao seu usuário.',
   pronto:'('+MENUU+'||'+QV+"||S.user==='bruno.pozzani')"},
  {id:'cAp17b',menu:'Nome › Trocar pessoa',faca:'No menu que abriu, clique em “Trocar pessoa”.',digite:[],
   alvo:{css:'#uq-switch',texto:'Trocar pessoa',frame:null},prepara:ABREMENU,porque:'Você viu o sistema como o Rodolfo; agora volta ao seu usuário.',
   pronto:'('+QV+"||S.user==='bruno.pozzani')"},
  {id:'cAp17',menu:'Nome › Trocar pessoa › Quem é você?',faca:'Na tela “Quem é você?”, clique em “Bruno Pozzani”.',digite:[],alvo:TILE('Bruno Pozzani')}],
 /* Financeiro › Apontamento: desde a v184 a despesa NÃO vira lançamento na hora — o gestor aprova e o Financeiro confere, e quem
    lançou não aprova a própria despesa. O passo antigo esperava o lançamento para sempre. */
 c5p07:ant=>[
  Object.assign({},ant,{id:'c5p07a',faca:'Preencha o apontamento com a despesa ERRADA (de propósito): em “Obra”, escolha na lista ao lado da caixa de filtro; deixe “Diárias” em branco e a Data de hoje. Depois clique em “Salvar apontamento”.',
   porque:'Simula um erro real: uma alimentação de R$ 250,00 apontada na obra errada. Ela ainda NÃO é paga: vai para “Despesas a aprovar”.',
   pronto:'(!!'+D250+'.id||!!'+ERR+')'}),
  {id:'c5p07b',tela:null,menu:'Canto superior direito (seu nome)',faca:'Quem lançou não aprova a própria despesa. Entre como o diretor: clique no seu nome, no canto de cima à direita.',digite:[],
   alvo:{css:'.userpill',texto:'',frame:null},porque:'A despesa precisa de duas pessoas: o gestor aprova e o Financeiro confere. O Rodolfo (Diretoria) pode fazer as duas coisas.',
   pronto:'('+MENUU+'||'+QV+"||S.user==='rodolfo.liviero'||"+ST250(['financeiro','lancada'])+')'},
  {id:'c5p07c',tela:null,menu:'Seu nome › Trocar pessoa',faca:'No menu que abriu, clique em “Trocar pessoa”.',digite:[],
   alvo:{css:'#uq-switch',texto:'Trocar pessoa',frame:null},prepara:ABREMENU,porque:'No treino você troca de pessoa para ver o que cada uma vê e pode fazer.',
   pronto:'('+QV+"||S.user==='rodolfo.liviero'||"+ST250(['financeiro','lancada'])+')'},
  {id:'c5p07d',tela:null,menu:'Seu nome › Trocar pessoa › Quem é você?',faca:'Na tela “Quem é você?”, clique em “Rodolfo Liviero”.',digite:[],
   alvo:TILE('Rodolfo Liviero'),porque:'Agora você é o Rodolfo, da Diretoria.',
   pronto:"(S.user==='rodolfo.liviero'||"+ST250(['financeiro','lancada'])+')'},
  {id:'c5p07e',tela:'#/despaprov',menu:'Financeiro › Despesas a aprovar',faca:'Abra Financeiro › Despesas a aprovar. No quadro “1 · Aguardando o gestor”, na linha “Diárias / alimentação · Marcos” (R$ 250,00), clique em “Aprovar”.',digite:[],
   alvo:{css:'#main button[onclick^="V184.aprovar("]',texto:'',linha:'alimentação',exato:true,frame:null},porque:'1ª assinatura: o gestor responsável aprova a despesa. Ela desce para o quadro “2 · Aguardando a conferência do Financeiro”.',
   pronto:ST250(['financeiro','lancada'])},
  {id:'c5p07f',tela:'#/despaprov',menu:'Financeiro › Despesas a aprovar',faca:'Agora no quadro “2 · Aguardando a conferência do Financeiro”, na mesma despesa, clique em “Conferir e lançar”.',digite:[],
   alvo:{css:'#main button[onclick^="V184.conferir("]',texto:'',linha:'alimentação',exato:true,frame:null},porque:'2ª assinatura: o Financeiro confere. Só agora a despesa vira lançamento e entra no custo real da obra.',
   pronto:'!!'+ERR},
  {id:'c5p07g',tela:null,menu:'Canto superior direito (o nome do Rodolfo)',faca:'Volte a ser você: clique no nome “Rodolfo Liviero”, no canto de cima à direita.',digite:[],
   alvo:{css:'.userpill',texto:'',frame:null},porque:'O resto do capítulo é feito com o seu usuário.',
   pronto:'(!!'+ERR+'&&('+MENUU+'||'+QV+'||'+SOU('bruno.pozzani')+'))'},
  {id:'c5p07h',tela:null,menu:'Nome › Trocar pessoa',faca:'Clique em “Trocar pessoa”.',digite:[],
   alvo:{css:'#uq-switch',texto:'Trocar pessoa',frame:null},prepara:ABREMENU,porque:'O resto do capítulo é feito com o seu usuário.',
   pronto:'(!!'+ERR+'&&('+QV+'||'+SOU('bruno.pozzani')+'))'},
  {id:'c5p07',tela:null,menu:'Nome › Trocar pessoa › Quem é você?',faca:'Na tela “Quem é você?”, clique em “Bruno Pozzani”.',digite:[],
   alvo:TILE('Bruno Pozzani'),porque:'Pronto: a despesa errada virou lançamento, com as duas assinaturas. Agora vamos achá-la e estorná-la.',
   pronto:'(!!'+ERR+'&&'+SOU('bruno.pozzani')+')'}],
 c5p09:pergunta({re:'/Motivo do estorno/',campo:'Motivo',valor:'era de outra obra',
   clique:'Na linha da alimentação (−250,00), clique em “Estornar” (ao lado do lápis, na última coluna).',digita:'Na janela “Motivo do estorno”, escreva: era de outra obra',
   pq1:'Lançamento errado não se apaga: estorna-se. O sistema cria o movimento contrário e os dois ficam no histórico.'}),
 /* Financeiro: “clique em Parcial…, digite e clique em OK” — três gestos, e o valor é digitado numa janela que só abre depois */
 c5p04:pergunta({re:'/Quanto o cliente pagou agora/',campo:'Valor pago agora (R$)',valor:'20000',
   clique:'Na linha da “Parcela 1/2” (R$ 35.000,00), clique em “Parcial…”.',digita:'Na janela “Quanto o cliente pagou agora? (R$)”, digite 20000.',
   pq1:'O cliente pagou só uma parte da parcela: “Parcial…” registra o que entrou e deixa o resto em aberto.'}),
 c5p06:pergunta({re:'/Quanto foi pago agora ao fornecedor/',campo:'Valor pago agora (R$)',valor:'12310',
   clique:'Na linha “FOCAL DISTRIBUIDORA DEMO” (R$ 32.310,00), clique em “Parcial…”.',digita:'Na janela “Quanto foi pago agora ao fornecedor? (R$)”, digite 12310.'}),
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
 /* escolher numa lista sem dizer o valor no quadro de copiar */
 cPp03:{semGuarda:true,digite:[{campo:'Gestor da área “Projetos”',valor:'Rodolfo Liviero'}]},
 c8p07:{semGuarda:true},
 c8p08:{ver:true,faca:'Volte ao Início e, em “Comercial”, veja a barra “TAAG Brasil”: meta, realizado no ano, % e o que falta. Depois clique em “Vi ✓”.'},
 c6p13:{ver:true,ir:IRPV,prepara:NAPV,faca:'No ambiente “Sala de estar”, veja o quadro de diárias: o que for digitado ali é o que vale. Depois clique em “Vi ✓”.'},
 c6p14:{ir:IRPV,prepara:NAPV,semGuarda:true},
 c6p15:{ir:IRPV},
 /* Checklist de campo: “Status” é o título da coluna (o guia conferia a lista de outra linha) */
 c4p11:{semGuarda:true,digite:[{campo:'Status da linha “Vistoria Inicial”',valor:'Finalizado'}]},
 c4p12:{semGuarda:true,digite:[{campo:'Status da linha “Cabeamento”',valor:'Finalizado'}]},
 c4p26:{semGuarda:true,digite:[{campo:'Status de cada linha que falta (15)',valor:'Finalizado'}]},
 c4p15:{digite:[],faca:'No quadro azul “Separar…”, confira que a quantidade do 300-ICW6 é 2 e clique em “Confirmar separação”.'},
 /* o guia mostrava “hoje + 25 dias (ex.: 23/11/2026)” — um exemplo velho, sem conferência. Agora mostra a data certa do dia */
 c2p07:{faca:'Mude o “Prazo de entrega” para daqui a 25 dias (a data exata está no quadro abaixo), escreva o “Motivo da alteração” e clique em “Salvar”.',
   digite:[DAQUI('Prazo de entrega',25),{campo:'Motivo da alteração',valor:'Arquitetura pediu mais prazo para o executivo'}]},
 /* “Deixe 2 e clique…”: nada para digitar — o campo listado não tinha rótulo na tela */
 c7p20:{digite:[],faca:'No quadro azul “Separar…”, confira que a quantidade do THEVA N2 é 2 e clique em “Confirmar separação”.'},
 c7p05:{semGuarda:true,faca:'No quadro “O que muda”, na linha ADICIONA · THEVA N2, abra a listinha debaixo do preço (“tabela hoje…”) e escolha a opção que começa com “histórico da venda”.',
   digite:[{campo:'Base de preço (THEVA N2)',valor:'histórico da venda R$ 8.253'}]},
 /* passo de olhar: contava sozinho assim que a tela abria (antes de a pessoa ler) */
 cAp99:{ver:true,faca:'Abra Base de dados › Produtos e leia a nota azul no alto da página. Depois clique em “Vi ✓”.'},
 /* a lista “Ativo” mostra o código na frente do nome (sem isso o campo ficava sem ✓/✗) */
 c5p17b:{faca:'No formulário, em “Ativo” escolha a escada (AT-001) e em “Quem pegou” escolha Marcos. Depois clique em “Salvar”.',
   digite:[{campo:'Ativo',valor:'AT-001 · Escada de alumínio 7 degraus'},{campo:'Quem pegou',valor:'Marcos'}]},
 /* Trocar de pessoa: o botão chama “Trocar pessoa” e abre a tela “Quem é você?” (o guia dizia “Entrar como…” e uma lista de logins) */
 cAp14:{pronto:'('+MENUU+'||'+QV+"||S.user==='rodolfo.liviero')"},
 cAp15:{menu:'Seu nome › Trocar pessoa',faca:'No menu que abriu, clique em “Trocar pessoa”.',alvo:{css:'#uq-switch',texto:'Trocar pessoa',frame:null},prepara:ABREMENU,pronto:'('+QV+"||S.user==='rodolfo.liviero')"},
 cAp16:{menu:'Seu nome › Trocar pessoa › Quem é você?',faca:'Na tela “Quem é você?”, clique em “Rodolfo Liviero”.',alvo:TILE('Rodolfo Liviero'),pronto:"S.user==='rodolfo.liviero'"},
 /* o campo na tela chama “Condições de pagamento” (o guia dizia “Pagamento”: sem ✓/✗) */
 c3p14:{faca:'No orçamento aberto: escolha o Fornecedor, digite o “Prazo de entrega” e as “Condições de pagamento”, confira os itens (4 × R$ 2.115,00 + 5 × R$ 4.770,00 = R$ 32.310,00) e clique em “Salvar orçamento”, no fim do quadro.',
   digite:[{campo:'Fornecedor',valor:'FOCAL DISTRIBUIDORA DEMO'},{campo:'Prazo de entrega',valor:'7 dias'},{campo:'Condições de pagamento',valor:'28 dias'}]}
};

/* Base › Pessoas › coluna “Acesso (perfil do login)”: o rótulo é o título da COLUNA — o guia conferia a lista da 1ª linha da tabela
   (✓ falso) — e os perfis mudaram de nome (“Consultor comercial” hoje é “Comercial”; “Técnico / Programador” é “Técnico”; “Diretoria” é “Gestor · Diretoria”). O nome agora é descritivo e o alvo é a lista da linha da pessoa. */
[['cAp06','Mariana Costa','Comercial'],['cAp07','Carla Mendes','Projetos'],['cAp08','Marcos','Técnico'],['cAp09','Cleiton','Técnico'],['cAp10c','Izaque Ventura','Estoque e compras'],['cAp11c','Thaís Andreazzi','Financeiro'],['cAp12c','Rodolfo Liviero','Gestor · Diretoria']].forEach(([id,nome,perfil])=>{
  AJUSTE[id]={semGuarda:true,faca:'Na tabela de pessoas, na linha de '+nome+', coluna “Acesso (perfil do login)”, abra a lista e escolha “'+perfil+'”.',
    digite:[{campo:'Perfil de acesso de '+nome,valor:perfil}]}});
/* troca só o NOME de um campo em “digite” (o rótulo da tela mudou) */
const RENOMEIA={
 c1p02:{'Tipo de parceria':'Tipo de parceria (define a RT)'},
 c1p05:{'Telefone':'Telefone / WhatsApp'},
 c1p15:{'Resumo da ação':'Resumo da ação (o que foi feito e o resultado)','Sugestão de ação':'Sugestão de ação (o que deverá fazer?)'},
 c4p08:{'Diárias':'Diárias (0,5 · 1 · 1,5)'},c4p09:{'Diárias':'Diárias (0,5 · 1 · 1,5)'},c4p23:{'Diárias':'Diárias (0,5 · 1 · 1,5)'},c4p24:{'Diárias':'Diárias (0,5 · 1 · 1,5)'},
 c1p11:{'Sigla':'Sigla (3–4 letras)','Arquitetura':'Arquitetura (parceiro que trouxe o cliente)'}
};
/* telas de UM registro (“#/obras/”, “#/ocprop/”…): “Me mostre onde” abre a ficha certa em vez de parar no menu */
const IRS={'#/obras/':"'#/obras/'+"+PR1+".obra_id",'#/ocprop/':"'#/ocprop/'+"+PR1+".id",'#/apontamento/':"'#/apontamento/'+"+PR1+".obra_id",'#/prjobras/{obra}':"'#/prjobras/'+"+PR1+".obra_id",'#/obras/{obra}':"'#/obras/'+"+PR1+".obra_id"};
function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  if(!caps.some(c=>(c.passos||[]).some(p=>p.id==='c5p05')))return false;
  /* espera as camadas que escrevem nos mesmos passos */
  if((window.__v239g&&!caps.some(c=>c.__v239))||!caps.some(c=>c.__v243)||!caps.some(c=>c.__v241))return false;
  caps.forEach(c=>{if(c.__v246||!Array.isArray(c.passos))return;c.__v246=true;
    Object.keys(TROCA).forEach(id=>{const i=c.passos.findIndex(p=>p.id===id);if(i<0)return;const ant=c.passos[i];
      /* o último passo herda o que não foi reescrito (pronto, porque, tela…); os outros herdam tela/menu/secao/ir */
      const lista=typeof TROCA[id]==='function'?TROCA[id](ant):TROCA[id];
      const novos=lista.map((n,k,a)=>k===a.length-1?Object.assign({},ant,n):Object.assign({tela:ant.tela,menu:ant.menu,secao:ant.secao},ant.ir?{ir:ant.ir}:{},n));
      c.passos.splice(i,1,...novos)});
    if(c.passos.some(p=>p.id==='c1p05n1')){
      if(typeof c.objetivo==='string')c.objetivo=c.objetivo.replace('ligar um arquiteto ao escritório dele','guardar as pessoas do escritório como contatos dele');
      if(Array.isArray(c.aprendeu))c.aprendeu=c.aprendeu.map(a=>/Arquiteto e escritório são parceiros diferentes/.test(a)?'Pessoa é contato, não parceiro: quem trabalha num escritório já cadastrado entra como contato dele (CRM › Parceiros › “Novo contato”).':a)}
    c.passos.forEach(p=>{if(!p.ir&&p.tela&&IRS[p.tela]){p.ir=IRS[p.tela];p.irAbre=true}const rn=RENOMEIA[p.id];if(rn&&Array.isArray(p.digite))p.digite=p.digite.map(d=>rn[d.campo]?Object.assign({},d,{campo:rn[d.campo]}):d);
      const x=AJUSTE[p.id];if(x){Object.keys(x).forEach(k=>{if(k.slice(0,2)!=='__')p[k]=x[k]});if(x.ver)p.pronto="GUIA.vi('"+p.id+"')"}})});
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>100)clearInterval(t)},200)}
})();
