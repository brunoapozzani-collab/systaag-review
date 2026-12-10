/* v304 — APRENDER FAZENDO NA ORDEM DO DINHEIRO + limpezas do Financeiro (auditoria macro 09/12/2026, F5)
   Regra do dono (09/12): o treino segue a cadeia do dinheiro —
     1 Base & Pessoas → 2 CRM → 3 Proposta → 4 Fechamento/NF → 5 Projetos → 6 Estoque → 7 Operação → 8 Financeiro
     → Depois da venda (Pós-venda, Ret/Troc) → 9 Resultado (o último; c11p99 é o último passo do guia).
   · Espera TODAS as camadas que montam capítulos (v148…v295) terminarem; acha cada passo pelo ID (nunca pela posição);
     corta "Contas" em c1p10 e "Comercial" em c1p32; reescreve o MESMO array (GUIA_CAPS.splice) — quem guardou a
     referência continua vendo o guia certo. IDs dos passos não mudam. Idempotente; um vigia refaz se alguém empurrar
     capítulo depois (ex.: v291 tarde).
   · Progresso salvo (systaag_guia124) migra pelo ID do passo em que a pessoa estava (não pelo número do capítulo).
   · v148 (treino) tirava o c11p99 do ÚLTIMO capítulo: aqui ele sai de onde estiver.
   · "Pular para o capítulo" (fotos treino-snaps/capN.json, gravadas na ordem antiga) fica desligado do capítulo 2 em
     diante até as fotos serem regravadas — a lista diz isso numa linha.
   · D#15: passos de Empréstimos/Contratos (c5p16–c5p18, c5p17b) e qualquer passo do Apontamento do MENU do Financeiro
     saem do guia. (O apontamento de UMA obra, em Operação, continua: é de lá que vêm as diárias da obra.)
   · D#11: Lançamentos não importam planilha — "Importar" some e FUI.importar/importOk só avisam.
   · D#13: título novo do ERP não ganha mais centro de custo (nem cai em revisão por isso).
   · A#14: A.setModoPart (forma de pagamento por proposta) só para o Financeiro/dono — mesma trava do v290modo. */
(function(){
'use strict';
if(window.__v304)return;window.__v304=true;
var T0=Date.now(),ON=!!window.__TREINO,REC='systaag_guia_ordem';
function tst(m,bad){try{toast(m,bad)}catch(e){console.log(m)}}
function caps(){return Array.isArray(window.GUIA_CAPS)?window.GUIA_CAPS:null}

/* ═════════ 1 · a ordem nova ═════════ */
var PLANO=[
 {k:'bp',num:1,segs:['bp_cad','bp_rem','bp_rt','bp_aval'],titulo:'1 · Base & Pessoas — quem trabalha, quanto ganha e quem indica',depto:'Pessoas & Cultura + Base de dados + Financeiro',
  objetivo:'Antes de vender, a empresa existe: cada pessoa com a sua ficha e o seu login, as regras de remuneração e comissão do vendedor, o parceiro arquiteto com a RT que vem do tipo de parceria e a avaliação de desempenho. Tudo o que vem depois lê daqui.',
  aprendeu:['Cada pessoa tem um cadastro só, em Base › Pessoas: a ficha, os papéis e o login nascem na mesma linha.','O perfil do login decide o que cada um pode ver e aprovar.','O fornecedor também é uma conta: as compras escolhem ele numa lista.','Comissão: status → degrau → unidades → % por frente (mão de obra × equipamentos), sobre a margem da venda. Nada vem preenchido.','As regras vêm ANTES da venda: o VENDIDO já nasce com quem ganha o quê.','O parceiro é um registro só; a RT vem do tipo de parceria e é paga conforme o cliente paga.','Pessoa é contato, não parceiro: quem trabalha num escritório já cadastrado entra como contato dele.','Avaliação: meta sem indicador e prazo não entra; fechar já registra as metas do ciclo seguinte.']},
 {k:'crm',num:2,segs:['crm','crm_focal'],titulo:'2 · CRM — o cliente e a oportunidade',depto:'Relacionamento (CRM) + Base de dados',
  objetivo:'Criar o cliente ligado ao arquiteto que o trouxe, registrar a visita ao parceiro e a próxima ação, criar a oportunidade — e, na loja Focal, ir da conversa à venda.',
  aprendeu:['O cliente tem sigla própria (CEX) e já fica ligado ao arquiteto que trouxe ele.','A interação e a próxima ação mostram quem cuida de cada parceiro e o que falta fazer.','A oportunidade criada no CRM é a mesma que o Comercial vê no Pipeline.','Focal: contato → visita → proposta → venda; Comercial › Gestão › Boutique lê do CRM Focal.']},
 {k:'prop',num:3,segs:['prop'],titulo:'3 · Proposta — do Pipeline à proposta pronta',depto:'Comercial',
  objetivo:'Montar a proposta de R$ 100.000,00: cadastro, sistemas e produtos, diárias digitadas, valores e margem, plantas, modo cliente, arquivos gerados e a Opção B com kit.',
  aprendeu:['A RT da proposta vem do parceiro — ninguém digita o percentual.','As diárias digitadas valem mais que a calculadora.','O modo cliente mostra só o nome genérico.','A Opção B fica guardada como alternativa; a venda segue com uma opção.']},
 {k:'fech',num:4,segs:['fech'],titulo:'4 · Fechamento — pagamento, assinaturas, venda e parcelas',depto:'Comercial + Financeiro',
  objetivo:'Escolher a filial e o pagamento no fechamento, passar pelas assinaturas (reprovar, revisar, aprovar), vender e ver as parcelas nascerem em A receber.',
  aprendeu:['Filial e condições de pagamento vêm do fechamento — nunca inventadas.','Reprovada não cria obra, compra nem título.','Rodolfo e Thaís assinam antes de a proposta ir ao cliente.','O VENDIDO já cria os títulos a receber e congela a margem vendida; dinheiro mesmo só quando o Financeiro registra o recebimento.']},
 {k:'proj',num:5,segs:['proj']},
 {k:'est',num:6,segs:['est']},
 {k:'op',num:7,segs:['op'],titulo:'7 · Operação — a equipe vai ao cliente e entrega'},
 {k:'fin',num:8,segs:['fin'],
  objetivo:'Receber o sinal e a 1ª parcela, anotar uma nota fiscal (opcional), pagar o fornecedor, lançar e estornar uma despesa, e ler Geral, Saldos das contas e Fluxo de caixa.',
  aprendeu:['Vendido R$ 100.000,00 ≠ recebido R$ 65.000,00: o que falta receber fica em Em aberto.','Receber e Pagar são um clique — e o dinheiro vai para Lançamentos. A nota fiscal é opcional.','Erro não se apaga: estorna-se, e os dois lançamentos ficam no histórico.','Só movimentos feitos no SYSTAAG contam: Lançamentos não importam planilha.']},
 {k:'pos',num:null,segs:['pos']},
 {k:'ret',num:null,segs:['ret']},
 {k:'res',num:9,segs:['res_fin','res_rc','res_ceo'],titulo:'9 · Resultado — quanto a venda deu e quem ganha o quê',depto:'Financeiro + Pessoas & Cultura + Diretoria',
  objetivo:'Fechar a história: a DRE e o Resultado por obra da venda que você montou, a comissão de cada um calculada na proposta vendida e a Visão CEO, abrindo cada número até o registro de origem.',
  aprendeu:['Todo número da Análise (DRE, Resultado por obra) vem dos mesmos lançamentos — e abre os lançamentos que o somam.','A comissão é sobre a margem vendida, congelada na venda: estouro de obra é custo da empresa.','Cada número da Visão CEO abre as linhas que o somam.','Vendido, receita reconhecida e dinheiro recebido são três coisas diferentes.']}
];
var PREFIXO={proj:'5 · ',est:'6 · ',fin:'8 · ',pos:'Depois da venda · ',ret:'Depois da venda · '};
var DROP={c5p16:1,c5p17:1,c5p17b:1,c5p18:1};
function largar(p){if(!p||!p.id)return false;if(DROP[p.id])return true;if(ON&&p.id==='c11p99')return true;
  try{var s=JSON.stringify(p);if(/fcemprest|fccontratos/.test(s))return true;
    /* só o Apontamento do MENU do Financeiro (sem obra) — o de uma obra é da Operação e continua */
    if(p.tela==='#/apontamento'||/Financeiro › Apontamento/.test(p.menu||''))return true}catch(e){}
  return false}
function seg(id,prev){var m;
  if(/^c0p/.test(id))return 'zero';
  if(/^cAp/.test(id))return 'bp_cad';
  if((m=/^cRc(\d+)/.exec(id)))return +m[1]<=9?'bp_rem':'res_rc';
  if(/^cPp/.test(id))return 'bp_aval';
  if((m=/^c1p(\d\d)/.exec(id))){var n=+m[1];return n<=9?'bp_rt':n<=18?'crm':n<=31?'prop':'fech'}
  if(/^c1n/.test(id))return (prev==='prop'||prev==='fech')?prev:'prop';
  if(/^cFc/.test(id))return 'crm_focal';
  if(/^c2/.test(id))return 'proj';if(/^c3/.test(id))return 'est';if(/^c4/.test(id))return 'op';
  if(/^c5p13/.test(id))return 'res_fin';if(/^c5/.test(id))return 'fin';
  if(/^c6/.test(id))return 'pos';if(/^c7/.test(id))return 'ret';
  if(/^c8/.test(id)||/^c11/.test(id))return 'res_ceo';
  return prev||null}
function flags(dst,src){Object.keys(src).forEach(function(k){if(k.slice(0,2)==='__'&&k!=='__v304k'&&k!=='__v304n')dst[k]=src[k]})}
function idDe(st,arr){try{var c=arr[st.cap];if(!c||!c.passos)return null;var p=c.passos[st.passo]||c.passos[c.passos.length-1];return p?p.id:null}catch(e){return null}}
function assinatura(arr){return arr.map(function(c){return (c.passos||[]).map(function(p){return p.id}).join(',')}).join('|')}

/* reconstrói GUIA_CAPS na ordem nova; devolve true se mudou algo */
function reordena(){var arr=caps();if(!arr||!arr.length)return false;
  var antes=assinatura(arr);
  var zero=null,buckets={},origem={},meta={},resto=[];
  arr.forEach(function(c){
    if(!zero&&(c.__v148||(c.passos||[]).some(function(p){return /^c0p/.test(p.id)}))&&!(c.passos||[]).some(function(p){return !/^c0p/.test(p.id)})){zero=c;return}
    if(c.__v304k)meta[c.__v304k]=c;
    var prev=null;for(var i=0;i<(c.passos||[]).length&&!prev;i++)prev=seg(c.passos[i].id,null);
    var orfaos=[];
    (c.passos||[]).forEach(function(p){if(largar(p))return;var s=seg(p.id,prev);if(!s){orfaos.push(p);return}prev=s;
      (buckets[s]=buckets[s]||[]).push(p);(origem[s]=origem[s]||[]).push(c)});
    if(orfaos.length)resto.push({c:c,passos:orfaos})});
  var nova=zero?[zero]:[];
  PLANO.forEach(function(pl){var passos=[],src=[];pl.segs.forEach(function(s){(buckets[s]||[]).forEach(function(p){passos.push(p)});(origem[s]||[]).forEach(function(c){if(src.indexOf(c)<0)src.push(c)})});
    if(!passos.length)return;
    var obj=meta[pl.k];
    if(!obj){var base=src[0]||{};obj={titulo:base.titulo,depto:base.depto,objetivo:base.objetivo,aprendeu:base.aprendeu};
      if(pl.titulo)obj.titulo=pl.titulo;else if(PREFIXO[pl.k]&&obj.titulo&&obj.titulo.indexOf(PREFIXO[pl.k])!==0)obj.titulo=PREFIXO[pl.k]+obj.titulo;
      if(pl.depto)obj.depto=pl.depto;if(pl.objetivo)obj.objetivo=pl.objetivo;if(pl.aprendeu)obj.aprendeu=pl.aprendeu.slice()}
    src.forEach(function(c){if(c!==obj)flags(obj,c)});
    obj.__v304k=pl.k;obj.__v304n=pl.num;obj.passos=passos;nova.push(obj)});
  /* passo que nenhuma regra reconhece: fica no fim, no capítulo de onde veio (nada se perde) */
  resto.forEach(function(r){var o={};Object.keys(r.c).forEach(function(k){if(k!=='passos')o[k]=r.c[k]});o.passos=r.passos;nova.push(o)});
  /* c11p99 é o ÚLTIMO passo do guia */
  var ult=null;nova.forEach(function(c){var k=(c.passos||[]).findIndex(function(p){return p.id==='c11p99'});if(k>=0)ult=c.passos.splice(k,1)[0]});
  if(ult){var res=nova[nova.length-1];res.passos.push(ult)}
  if(assinatura(nova)===antes&&nova.length===arr.length&&nova.every(function(c,i){return c===arr[i]}))return false;
  arr.splice.apply(arr,[0,arr.length].concat(nova));
  return true}

/* ═════════ 2 · esperar todas as camadas do guia ═════════ */
function cap(id){var a=caps()||[];return a.find(function(c){return (c.passos||[]).some(function(p){return p.id===id})})||null}
function faltam(){var f=[],a=caps();if(!a)return ['GUIA_CAPS'];
  function q(marca,ok,nome){if(window[marca]&&!ok)f.push(nome)}
  function tem(id,fl){var c=cap(id);return !!(c&&c[fl])}
  q('__v175',a.some(function(c){return c.__v175pes})&&tem('c5p01','__v175'),'v175');
  q('__v291',a.some(function(c){return c.__v291}),'v291');
  q('__v295g',a.some(function(c){return c.__v295}),'v295');
  q('__v149guia',tem('c8p02','__v149'),'v149');
  q('__v179',tem('c1p01','__v179'),'v179');
  q('__v236g',tem('c1p19','__v236'),'v236');
  q('__v239g',tem('c1p27','__v239'),'v239');
  q('__v246g',tem('c1p01','__v246'),'v246');
  q('__v248g',tem('c5p01','__v248'),'v248');
  q('__v265p',tem('c2p01','__v265'),'v265');
  q('__v919',tem('c1p44','__v919'),'v248-fin-direto');
  q('__v920',tem('c3p01','__v920'),'v248-fin-pagar-direto');
  if(ON&&!(a[0]&&a[0].__v148))f.push('v148');
  return f}

/* ═════════ 3 · progresso: pelo ID do passo ═════════ */
function lerRec(){try{return JSON.parse(localStorage.getItem(REC)||'null')}catch(e){return null}}
function gravaRec(){try{if(!window.GUIA||!GUIA.estado)return;var st=GUIA.estado();var a=caps()||[];
  var v=JSON.stringify({v:304,id:idDe(st,a),on:!!st.on,cap:st.cap,passo:st.passo});if(v!==gravaRec.u){gravaRec.u=v;localStorage.setItem(REC,v)}}catch(e){}}
var REC0=lerRec(),ST0=null,PAUSA=false;
try{ST0=window.GUIA&&GUIA.estado?GUIA.estado():null}catch(e){}
/* já migrado antes: o progresso salvo está na ordem NOVA, mas até a ordem ser refeita o array está na antiga —
   pausa o guia (para nenhum "pronto" de outro passo avançar sozinho) e volta pelo ID depois */
var CONFIA=!!(REC0&&ST0&&REC0.v===304&&REC0.cap===ST0.cap&&!!REC0.on===!!ST0.on&&(+ST0.passo||0)>=(+REC0.passo||0));
if(CONFIA&&ST0.on){try{GUIA.fechar();PAUSA=true}catch(e){}}
var PRONTO=false,ultimaAss='',estavel=0;
function volta(id,on){try{if(id&&GUIA._ir)GUIA._ir(id);if(!on&&GUIA.fechar)GUIA.fechar()}catch(e){}}
function aplica(){var a=caps();if(!a||!window.GUIA)return false;
  var f=faltam(),ass=assinatura(a);
  if(ass!==ultimaAss){ultimaAss=ass;estavel=Date.now()}
  var tarde=Date.now()-T0>45000;
  if(!tarde&&(f.length||Date.now()-estavel<1200))return false;
  if(f.length)console.warn('v304: reordenei sem esperar por',f.join(', '));
  var alvo=null,on=false;
  if(CONFIA){alvo=REC0.id;on=!!REC0.on}
  else{try{var st=GUIA.estado();if(st.on||st.cap>0||st.passo>0){alvo=idDe(st,a);on=!!st.on}}catch(e){}}
  reordena();
  if(alvo)volta(alvo,on);else if(PAUSA)try{GUIA.continuar()}catch(e){}
  PRONTO=true;gravaRec();ultimaAss=assinatura(caps());
  return true}
/* vigia: se alguma camada empurrar capítulo/passo depois, refaz (sem perder o passo atual) */
function vigia(){if(!PRONTO)return;var a=caps();if(!a)return;var ass=assinatura(a);
  if(ass!==ultimaAss){var st={},id=null;try{st=GUIA.estado();id=idDe(st,a)}catch(e){}
    if(reordena()&&id){var b=caps();if(idDe(st,b)!==id)volta(id,!!st.on)}ultimaAss=assinatura(caps())}
  gravaRec()}
(function espera(){if(!aplica())setTimeout(espera,250);else setInterval(vigia,2000)})();

/* ═════════ 4 · números da cadeia na tela do guia ═════════ */
function rotulo(i){var c=(caps()||[])[i];if(!c)return 'Capítulo '+(i+1);if(i===0&&!c.__v304k)return 'Antes de começar';
  return c.__v304n?('Capítulo '+c.__v304n+' de 9'):'Depois da venda'}
function numera(){var g=document.getElementById('g124');if(!g||!PRONTO)return;
  try{g.querySelectorAll('.caps button').forEach(function(b,i){var t=b.firstChild;if(t&&t.nodeType===3&&/^\d+\.\s/.test(t.nodeValue)){var c=(caps()||[])[i];t.nodeValue=t.nodeValue.replace(/^\d+\.\s/,(i===0&&c&&!c.__v304k)?'0 · ':'')}})}catch(e){}
  try{var h=g.querySelector('.hd span:nth-child(2)');if(h&&h.__v304!==h.textContent){var m=/Capítulo (\d+) de \d+/.exec(h.textContent);if(m){h.textContent=h.textContent.replace(m[0],rotulo(+m[1]-1))}h.__v304=h.textContent}}catch(e){}
  try{var n=g.querySelector('.bd.fim .n');if(n&&/^Capítulo \d+ concluído$/.test(n.textContent)){var k=+/\d+/.exec(n.textContent)[0]-1;n.textContent=rotulo(k).replace(/ de 9$/,'')+' — concluído'}}catch(e){}
  try{var caixa=g.querySelector('.caps');if(caixa&&!g.querySelector('.v304-nota')){var d=document.createElement('div');d.className='pq v304-nota';d.style.cssText='margin:6px 0 0;padding:8px 10px;border-radius:10px;background:rgba(255,122,0,.1);font-size:12.5px';
      d.textContent='Do capítulo 2 em diante, o capítulo abre sem os anteriores já feitos: as fotos do treino estão sendo regravadas na ordem nova.';caixa.insertAdjacentElement('afterend',d)}
    g.querySelectorAll('.caps + .pq:not(.v304-nota), .v304-nota + .pq').forEach(function(x){if(!x.classList.contains('v304-nota'))x.style.display='none'})}catch(e){}
  try{var dl=document.getElementById('v149-dlg');var h5=dl&&dl.querySelector('h5');if(h5&&/Pular para o capítulo \d+/.test(h5.textContent)){var j=+/capítulo (\d+)/.exec(h5.textContent)[1]-1;h5.lastChild.nodeValue=h5.lastChild.nodeValue.replace(/Pular para o capítulo \d+/,'Pular para: '+rotulo(j).replace(/ de 9$/,''))}}catch(e){}}
var OBS=null;
function liga(){var g=document.getElementById('g124');if(g&&!g.__v304){g.__v304=true;try{OBS=new MutationObserver(numera);OBS.observe(g,{childList:true,subtree:true,characterData:false})}catch(e){}}numera()}
setInterval(liga,400);

/* ═════════ 5 · "Pular para o capítulo": desligado do capítulo 2 em diante ═════════ */
function enganchaCap(){try{if(!window.GUIA||!GUIA.cap||GUIA.cap.__v304)return;var inner=GUIA.cap;
  var w=function(i){var st={};try{st=GUIA.estado()}catch(e){}
    if(st.lista&&i>=2){
      if(ON){try{GUIA.lista(false)}catch(e){}return inner.apply(this,arguments)}     /* no treino: só abre o capítulo */
      if(window.V148&&V148._pergunta&&V148._zeroCom){V148._pergunta('Abrir “'+(((caps()||[])[i]||{}).titulo||'')+'” no Modo treino',
        'O treino abre vazio e o guia começa neste capítulo — os capítulos anteriores <b>não</b> vêm feitos (as fotos do treino estão sendo regravadas na ordem nova). A base real não muda.','Entrar no modo treino',function(){V148._zeroCom(i)});return}
      try{GUIA.lista(false)}catch(e){}return inner.apply(this,arguments)}
    return inner.apply(this,arguments)};
  w.__v304=true;w.__v149=true;GUIA.cap=w}catch(e){}}
enganchaCap();setInterval(enganchaCap,800);
/* o "Entendi" da faixa do treino fala do capítulo pela cadeia */
function entendi(){try{if(window.V148&&V148.entendi&&!V148.entendi.__v304){var f=function(){window.__v148_ok=true;try{document.getElementById('v148-ok').style.display='none'}catch(e){}tst('Certo. Agora o guia segue para o capítulo 1 — Base & Pessoas.')};f.__v304=true;V148.entendi=f}}catch(e){}}
entendi();setInterval(entendi,1500);

/* ═════════ 6 · D#11 — Lançamentos não importam planilha ═════════ */
var MSG_IMP='Só movimentos feitos no SYSTAAG contam — Lançamentos não importam planilha.';
function semImport(){try{if(window.FUI&&!FUI.__v304){FUI.importar=function(){tst(MSG_IMP,true)};FUI.importOk=function(){tst(MSG_IMP,true);try{fcloseModal()}catch(e){}};FUI.__v304=true}}catch(e){}}
semImport();setInterval(semImport,2000);
try{var st=document.createElement('style');st.id='v304-css';st.textContent='button[onclick="FUI.importar()"],button[onclick="FUI.importOk()"]{display:none!important}';document.head.appendChild(st)}catch(e){}

/* ═════════ 7 · D#13 — título novo sem centro de custo ═════════ */
/* stampTitulo mora dentro de um bloco fechado do index.html; o único caminho de título novo é o put('lancamentos') que
   ele envolve. Este invólucro roda depois do carimbo e desfaz só o que o carimbo escreveu de centro de custo. */
function semCC(){try{var _p=window.put;if(typeof _p!=='function'||_p.__v304)return;
  var w=function(t,row){var tinha=!!(row&&typeof row==='object'&&row.centro_custo),novo=!!(row&&typeof row==='object'&&!row.fd1);
    var r=_p.apply(this,arguments);
    try{if(t==='lancamentos'&&novo&&row&&row.fd1){if(!tinha)delete row.centro_custo;
      row.revisao=!row.unidade||(!row.obra_id&&!row.sem_obra);
      row.revisao_motivo=row.revisao?[!row.unidade?'sem unidade':'',(!row.obra_id&&!row.sem_obra)?'sem obra':''].filter(Boolean).join(' · '):''}}catch(e){}
    return r};
  Object.keys(_p).forEach(function(k){try{w[k]=_p[k]}catch(e){}});w.__v304=true;window.put=w}catch(e){console.error('v304 semCC',e)}}
semCC();setInterval(semCC,3000);

/* ═════════ 8 · A#14 — forma de pagamento por proposta: só o Financeiro ═════════ */
function trava(){try{if(typeof A!=='object'||!A||typeof A.setModoPart!=='function'||A.setModoPart.__v304)return;var _s=A.setModoPart;
  var w=function(){if(!(typeof FS==='object'&&FS.isOwner&&FS.isOwner()))throw new Error('Só o Financeiro escolhe a forma de pagamento.');return _s.apply(this,arguments)};
  w.__v304=true;A.setModoPart=w}catch(e){}}
trava();setInterval(trava,2000);

window.V304={reordena:reordena,faltam:faltam,pronto:function(){return PRONTO},seg:seg};
})();
