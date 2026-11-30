/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v920) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* =====================================================================================================
   v920 · A PAGAR DIRETO NA CÓPIA DE TESTE — A CONTA NASCE NA APROVAÇÃO DA COMPRA; A NOTA FISCAL É OPCIONAL
   (30/11/2026 · é o v243 do protótipo, encaixado no v907 “A pagar e receber”)
   Bruno (29/11): “Não deveria pedir NF no A pagar. Deveria ser como o A receber: a gente só aperta e vai para o Lançamento
    automaticamente. Quanto à NF, eles decidem se vão fazer a NF ou não. A pagar e a receber.”
   “Também não precisamos de: ‘Compras aprovadas — comprometido, ainda sem nota (1)’. Apague/remova isso.”
   · APROVAR A COMPRA já cria o título a pagar do pedido, pelo MESMO caminho que a entrada da NF rodava
     (FI.titulizarEntrada): valor do pedido, fornecedor, vencimento combinado, obra e unidade. Ele nasce em
     A pagar e receber › A pagar › Em aberto, com o código 201.1; “Pagar” manda para Lançamentos.
   · A NOTA É OPCIONAL E SEPARADA: dar entrada no estoque, com ou sem nota, NÃO cria um segundo título. Se a nota
     for informada, o número fica anotado no(s) título(s) que já existem. Título já pago (ou pago em parte) não tem o
     valor mexido pela entrada. A nota informada é conferida sozinha na entrada.
   · O cartão “Compras aprovadas — comprometido, ainda sem nota” saiu (A pagar e Fluxo de caixa). A compra aprovada
     agora É título: aparece uma vez só (em A pagar / nas 13 semanas).
   · Compra aprovada ANTES desta regra e ainda sem título: no Modo treino o título é criado sozinho; na base real
     nada é criado em lote — aparece um aviso em A pagar com um botão por compra.
   Nenhuma fórmula nova: o título é o que a entrada da NF criaria. Idempotente: rodar duas vezes não duplica nada.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v920)return;window.__v920=true;
const V=window.V920={auto:true,falhas:{},falhasNota:{}};
const PAGS=['Transferência','Boleto','PIX','Cartão','Cheque'];
const r2=v=>Math.round((+v||0)*100)/100;
const nBR=v=>(+v||0).toLocaleString('pt-BR');
const brl=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pronto=()=>typeof S==='object'&&!!S&&!!S.db&&Array.isArray(S.db.lancamentos)&&typeof FI==='object'&&typeof FI.titulizarEntrada==='function';
const ped=pd=>{try{return typeof pd==='string'?get('pedidos',pd):pd}catch(e){return null}};
const ped_prop=pd=>{try{return pd&&pd.proposta_id?get('propostas',pd.proposta_id):null}catch(e){return null}};
/* todos os títulos a pagar de um pedido (o original e os saldos de pagamento parcial) */
function titulos(pdid){return (S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&l.origem==='pedido'&&l.origem_id===pdid)}
/* “sem nota”: vazio, “—” ou o “NF —” que a entrada grava quando ninguém digitou o número */
const semNF=nf=>!String(nf==null?'':nf).replace(/^\s*NF/i,'').replace(/[\s—–-]/g,'');
/* um pedido pode chegar em mais de uma nota: o título guarda todas, sem repetir */
const juntaNF=(a,b)=>{const xs=[];[a,b].forEach(v=>String(v==null?'':v).split(/\s*,\s*/).forEach(x=>{x=x.trim();if(!semNF(x)&&!xs.includes(x))xs.push(x)}));return xs.join(', ')};
function comprDoPedido(pdid){return (S.db.compromissos||[]).filter(k=>k.pedido_id===pdid)}
/* compras aprovadas (mercadoria ainda não recebida) que não têm título — só existem para pedidos de antes desta regra */
function pendentes(){try{if(!pronto())return [];
  return (S.db.pedidos||[]).filter(pd=>pd&&(['aprovado','a_receber'].includes(pd.estado)||comprDoPedido(pd.id).some(k=>k.estado==='aberto'))&&!titulos(pd.id).length)}catch(e){return []}}
V.pendentes=pendentes;V.titulos=titulos;

/* 1 · o título do pedido, pelo caminho da entrada da NF (FI.titulizarEntrada), sem nota */
function cria(pdid){
  const pd=ped(pdid);if(!pd||!pronto())return null;
  if(titulos(pd.id).length)return null;                                 /* um pedido = os títulos dele, uma vez só */
  try{
    if(!FI.compromissoDoPedido(pd))FI.abrirCompromisso(pd,'pedido aprovado');
    const k=FI.compromissoDoPedido(pd);
    /* o mesmo vencimento que a tela de entrada já propunha: o combinado no pedido; sem ele, o prazo do fornecedor */
    const venc=(k&&k.previsao)||FI.vencimentoDoFornecedor(pd.fornecedor);
    const orc=(pd.orcamentos||[]).find(x=>x.id===pd.orc_aprovado)||(pd.orcamentos||[])[0]||{};
    const pag=PAGS.find(p=>new RegExp(p.slice(0,5),'i').test(String(orc.pagamento||'')))||PAGS[0];
    let l=null;V.__aprov=true;
    try{l=FI.titulizarEntrada(pd,{vencimento:venc,pagamento:pag})}finally{V.__aprov=false}
    if(!l)throw new Error('o título não foi criado');
    l.v920='aprovacao';l.fi_entrada=false;
    if(!l.cdc)l.cdc='201.1';                                             /* o mesmo código que o título teria ao ser pago (compra de equipamento) */
    if(!l.descricao)l.descricao='Compra '+pd.id+(pd.proposta_id?' · proposta '+((ped_prop(pd)||{}).numero||''):'');
    l.confirmado_fin=true;l.confirmado_em=l.confirmado_em||new Date().toISOString();l.confirmado_por='regra: a conta nasce na aprovação da compra';
    put('lancamentos',l,'conta a pagar criada na aprovação da compra (a nota fiscal é opcional)');
    comprDoPedido(pd.id).forEach(x=>{if(x.titulo_id===l.id||x.estado==='aberto'){x.estado='convertido';x.titulo_id=l.id;x.convertido_em=x.convertido_em||today();x.v920='aprovacao';x.aguarda_mercadoria=true}});
    try{save()}catch(e){}
    delete V.falhas[pd.id];return l}
  catch(e){V.falhas[pd.id]=String((e&&e.message)||e);return null}}
V.cria=cria;

/* 2 · APROVAR A COMPRA cria o título na hora. A aprovação passa por duas portas encadeadas (aprovarOrcamento chama
   aprovarCotacao): o título que este arquivo criou na primeira não pode ser desfeito pela segunda. */
if(typeof FI==='object'&&typeof FI.aprovacaoVirouCompromisso==='function'&&!FI.aprovacaoVirouCompromisso.__v920){
  const _av=FI.aprovacaoVirouCompromisso;
  FI.aprovacaoVirouCompromisso=function(pdid,idsAntes){
    let ids=idsAntes;
    try{ids=new Set(idsAntes||[]);titulos(pdid).forEach(l=>{if(l.v920)ids.add(l.id)})}catch(e){ids=idsAntes}
    const r=_av.call(this,pdid,ids);
    if(V.auto)cria(pdid);
    return r};
  FI.aprovacaoVirouCompromisso.__v920=1}

/* 3 · A ENTRADA NO ESTOQUE não cria segundo título e não desfaz o que o Financeiro já fez.
   · sem título (compra antiga na base real): o caminho antigo cria o título — um só.
   · com título: a nota (se informada) fica anotada. O valor/vencimento só seguem a nota quando o título está intacto
     (não pago, sem pagamento parcial) e o pedido chegou inteiro nesta entrada, com nota informada. */
if(typeof FI==='object'&&typeof FI.titulizarEntrada==='function'&&!FI.titulizarEntrada.__v920){
  const _te=FI.titulizarEntrada;
  FI.titulizarEntrada=function(pd,fin){
    if(V.__aprov)return _te.apply(this,arguments);
    const p=ped(pd);const l0=p?FI.tituloDoPedido(p):null;
    if(!p||!l0)return _te.apply(this,arguments);
    const ts=titulos(p.id);const f=fin||{};
    const antes={valor:l0.valor,vencimento:l0.vencimento,pagamento:l0.pagamento,cartao_parcelas:l0.cartao_parcelas,nf:l0.nf};
    const mexido=ts.length>1||ts.some(t=>t.pago_em||t.parcial||t.parcial_de);
    const nEnt=(S.db.entradas||[]).filter(e=>e.pedido_id===p.id).length;
    const inteiro=p.estado==='recebido'&&nEnt<=1;
    const comNota=!semNF(f.nf);
    const l=_te.apply(this,arguments);
    try{if(l){
      if(mexido||!comNota||!inteiro){l.valor=antes.valor;l.vencimento=antes.vencimento}
      if(mexido){l.pagamento=antes.pagamento;l.cartao_parcelas=antes.cartao_parcelas}
      l.nf=juntaNF(antes.nf,l.nf);
      l.fi_entrada=true;
      put('lancamentos',l,comNota?'nota fiscal anotada no título que já existia (nenhum título novo)':'entrada no estoque sem nota: o título continua o mesmo');
      if(comNota)titulos(p.id).forEach(t=>{if(t!==l&&t.id!==l.id&&t.nf!==l.nf){t.nf=juntaNF(t.nf,l.nf);t.nf_serie=l.nf_serie||t.nf_serie||'';put('lancamentos',t,'nota fiscal anotada no saldo do mesmo pedido')}});
      comprDoPedido(p.id).forEach(k=>{if(k.aguarda_mercadoria){k.aguarda_mercadoria=false;k.chegou_em=today()}});
      try{save()}catch(e){}}}catch(e){}
    return l};
  FI.titulizarEntrada.__v920=1}

/* 4 · a nota informada na entrada é conferida sozinha (o antigo botão “Aprovar” do cartão de notas em A pagar) */
function lancaNotas(pdid){let n=0;
  try{(S.db.entradas||[]).filter(e=>e&&e.pedido_id===pdid&&e.fin&&!e.fin.lancada&&!semNF(e.nf)).forEach(e=>{
    const ts=titulos(pdid);if(!ts.length)return;
    const guarda=ts.map(t=>({id:t.id,valor:t.valor,vencimento:t.vencimento,pago_em:t.pago_em,nf:t.nf}));
    try{A.lancarNota(e.id);n++;delete V.falhasNota[e.id];
      /* conferir a nota não muda o que já foi pago nem o valor de título pago em parte */
      const mexido=guarda.length>1||guarda.some(g=>g.pago_em);
      if(mexido)guarda.forEach(g=>{const t=get('lancamentos',g.id);if(t&&(r2(t.valor)!==r2(g.valor)||t.vencimento!==g.vencimento)){t.valor=g.valor;t.vencimento=g.vencimento;put('lancamentos',t,'título já pago/parcial: a conferência da nota não muda valor nem vencimento')}});
      titulos(pdid).forEach(t=>{const g=guarda.find(x=>x.id===t.id);const nf=juntaNF(g?g.nf:t.nf,e.nf);if(t.nf!==nf){t.nf=nf;put('lancamentos',t,'nota fiscal anotada no título')}})}
    catch(x){V.falhasNota[e.id]=String((x&&x.message)||x)}})}catch(e){}
  return n}
V.lancaNotas=lancaNotas;
if(typeof A==='object'&&typeof A.receberPedido==='function'&&!A.receberPedido.__v920){
  const _rp=A.receberPedido;
  A.receberPedido=function(pdid){const r=_rp.apply(this,arguments);
    if(V.auto){try{lancaNotas(pdid)}catch(e){}}
    return r};
  A.receberPedido.__v920=1}
/* entrada sem nota de um pedido que já tem título não fica esperando ninguém em A pagar */
if(typeof FN==='object'&&typeof FN.notasPend==='function'&&!FN.notasPend.__v920){
  const _np=FN.notasPend;
  const g=function(){const r=_np.apply(this,arguments);
    try{return Array.isArray(r)?r.filter(e=>!(e&&e.pedido_id&&semNF(e.nf)&&titulos(e.pedido_id).length)):r}catch(e){return r}};
  Object.keys(_np).forEach(k=>{try{g[k]=_np[k]}catch(e){}});g.__v920=1;FN.notasPend=g}

/* 5 · varredura — só no MODO TREINO (fotos antigas): compra aprovada sem título ganha o título; nota parada é conferida.
   Na BASE REAL nada é criado em lote: o aviso em A pagar tem um botão por compra. */
function varre(){if(!V.auto||!window.__TREINO||!pronto())return 0;let n=0;
  try{pendentes().forEach(pd=>{if(V.falhas[pd.id]&&V.__rota!=='pagar')return;if(cria(pd.id))n++});
    const vistos={};(S.db.entradas||[]).forEach(e=>{if(e&&e.pedido_id&&e.fin&&!e.fin.lancada&&!semNF(e.nf)&&!vistos[e.pedido_id]&&!(V.falhasNota[e.id]&&V.__rota!=='pagar')){vistos[e.pedido_id]=1;n+=lancaNotas(e.pedido_id)}})}catch(e){}
  return n}
V.varre=varre;
try{const _rm=window.renderMain;if(typeof _rm==='function'){window.renderMain=function(){try{V.__rota=(typeof route==='function'?(route()||{}).k:'')||'';varre()}catch(e){}return _rm.apply(this,arguments)}}}catch(e){}

/* 6 · o “comprometido sem nota” deixou de existir como número à parte */
if(typeof FI==='object'){
  /* o cartão roxo (A pagar e Fluxo de caixa) saiu */
  FI.cardCompromissos=function(){return ''};
  /* o cartão de notas: a conta já existe; o botão só confere a nota */
  if(typeof FI.cardNotas==='function'&&!FI.cardNotas.__v920){
    const _cn=FI.cardNotas;
    FI.cardNotas=function(){let h=_cn.apply(this,arguments);if(typeof h!=='string'||!h)return h;
      return h.replace('Notas que o Estoque recebeu e ainda não viraram conta','Notas que o Estoque recebeu — conferir a nota')
        .replace('O Financeiro <b>aprova</b> — e depois paga em “A pagar”.','A conta a pagar <b>já existe</b> na lista abaixo e pode ser paga sem esperar por isto: “Aprovar” só confere a nota fiscal.')
        .replace(/Nota aprovada — a conta a pagar está pronta/g,'Nota conferida')};
    FI.cardNotas.__v920=1}}
/* Fluxo de caixa / Hoje: a linha “Compromisso total da empresa” só existe enquanto houver compra antiga sem título */
if(typeof FC==='object'&&typeof FC.ponteCompromisso==='function'){
  FC.cardCompromissoPonte=function(){
    const ps=pendentes();if(!ps.length)return '';
    const aPagar=r2(FN.aPagar());const comp=r2(ps.reduce((a,pd)=>a+FI.custoPedido(pd),0));
    const nPagar=(S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&!l.pago_em).length;
    return '<div class="card p-3 mb-3" id="fc_comp_ponte" data-apagar="'+aPagar+'" data-comp="'+comp+'" data-total="'+r2(aPagar+comp)+'"><h6 class="mb-0">Compromisso total da empresa</h6>'+
      '<div style="font-size:13.5px;line-height:2">a pagar (títulos em aberto) <b>'+brl(aPagar)+'</b> <a href="#/pagar">('+nBR(nPagar)+')</a> + compras aprovadas antes de a conta nascer na aprovação, ainda sem título <b>'+brl(comp)+'</b> <a href="#/pagar">('+nBR(ps.length)+')</a> = compromisso total <b>'+brl(r2(aPagar+comp))+'</b></div>'+
      '<div class="sub mt-1" style="font-size:12px">Compra aprovada hoje já nasce como título a pagar e entra nas 13 semanas. Só estas compras antigas ainda estão fora — crie o título de cada uma em <a href="#/pagrec/pagar">A pagar e receber › A pagar</a> e esta linha some.</div></div>'}}
/* quadro da obra: Comprometido = compra aprovada cuja MERCADORIA ainda não chegou (o título dela está em A pagar; o
   quadro é custo, não caixa — cada compra entra uma vez em cada um) */
function aguardando(oid){return r2((S.db.compromissos||[]).filter(k=>k.obra_id===oid&&k.estado==='convertido'&&k.aguarda_mercadoria===true&&['aprovado','a_receber'].includes((ped(k.pedido_id)||{}).estado)).reduce((a,k)=>a+(+k.valor||0),0))}
V.aguardando=aguardando;
try{if(typeof FX2==='object'&&typeof FX2.buckets==='function'&&!FX2.buckets.__v920){
  const _b=FX2.buckets;
  const f=function(o){const b=_b.apply(this,arguments);
    try{const x=o?aguardando(o.id):0;
      if(x>0&&b&&Array.isArray(b.B)&&b.B[0]){const e=b.B[0];e.com=r2(e.com+x);e.ac=Math.max(0,r2(e.orc-e.real-e.com));e.prev=r2(Math.max(e.orc,e.real+e.com));
        const t=k=>r2(b.B.reduce((a,y)=>a+(+y[k]||0),0));b.com=t('com');b.ac=t('ac');b.prev=t('prev')}}catch(e){}
    return b};
  Object.keys(_b).forEach(k=>{try{f[k]=_b[k]}catch(e){}});f.__v920=1;FX2.buckets=f}}catch(e){}
/* a ponte “Comprometido desta obra”: sem a parcela “compromissos sem nota” quando ela é zero */
if(typeof FC==='object'&&typeof FC.cardPonteObra==='function'&&!FC.cardPonteObra.__v920){
  const _cp=FC.cardPonteObra;
  FC.cardPonteObra=function(){let h=_cp.apply(this,arguments);if(typeof h!=='string')return h;
    return h.replace(/ \+ compromissos de pedido aprovado sem nota <b>([^<]*)<\/b> <a href="#\/fluxo">\(([^)]*)\)<\/a>/,(m,v,n)=>String(n).trim()==='0'?'':' + compras aprovadas antigas ainda sem título <b>'+v+'</b> <a href="#/pagar">('+n+')</a>')};
  FC.cardPonteObra.__v920=1}

/* 7 · telas */
function aviso(){const ps=pendentes();if(!ps.length)return '';
  return '<div class="card p-3 mb-3" id="v920-sem-titulo" data-n="'+ps.length+'" style="border-left:4px solid #dc3545"><h6 class="mb-1">'+nBR(ps.length)+' compra'+(ps.length===1?'':'s')+' aprovada'+(ps.length===1?'':'s')+' sem título a pagar</h6>'+
    '<div class="sub mb-1" style="font-size:12.5px">O título nasce sozinho quando a compra é aprovada. Estas foram aprovadas antes dessa regra — crie o título de cada uma (a nota fiscal é opcional e pode vir depois).</div>'+
    ps.map(pd=>'<div style="font-size:13px;display:flex;gap:8px;align-items:center;padding:2px 0"><span><a href="#/cotacao/'+escH(pd.id)+'"><b>'+escH(pd.id)+'</b></a> · '+escH(pd.fornecedor||'—')+' · <b>'+brl(FI.custoPedido(pd))+'</b>'+(V.falhas[pd.id]?' — '+escH(V.falhas[pd.id]):'')+'</span><button type="button" class="btn-soft" style="font-size:12px" onclick="run(()=>{if(!V920.cria(\''+escH(pd.id)+'\'))throw new RuleError(V920.falhas[\''+escH(pd.id)+'\']||\'Não foi possível criar o título.\')},\'Título a pagar criado\')">Criar o título desta compra</button></div>').join('')+'</div>'}
function tiraCartao(h,id){if(typeof h!=='string'||h.indexOf('id="'+id+'"')<0)return h;
  try{const t=document.createElement('template');t.innerHTML=h;t.content.querySelectorAll('#'+id).forEach(x=>x.remove());return t.innerHTML}catch(e){return h}}
function envolve(){try{if(typeof SCREENS!=='object')return;
  /* v907: A pagar e receber é a tela de verdade nesta cópia — o aviso das compras aprovadas antigas entra nela (lado A pagar) */
  if(typeof SCREENS.pagrec==='function'&&!SCREENS.pagrec.__v920){const _pr=SCREENS.pagrec;
    const g=function(){try{V.__rota='pagar';varre()}catch(e){}let h=_pr.apply(this,arguments);if(typeof h!=='string')return h;
      try{const dir=(window.V907&&V907.dir)||'pagar';const a=dir==='pagar'?aviso():'';
        if(a&&h.indexOf('v920-sem-titulo')<0){const t=document.createElement('template');t.innerHTML=h;const root=t.content.querySelector('.v907root');
          if(root){const alvo=[...root.children].find(e=>e.classList&&e.classList.contains('card'));const box=document.createElement('template');box.innerHTML=a;if(alvo)alvo.before(box.content);else root.appendChild(box.content);h=t.innerHTML}}}catch(e){}
      return h};
    Object.keys(_pr).forEach(k=>{try{g[k]=_pr[k]}catch(e){}});g.__v920=1;SCREENS.pagrec=g}
  if(typeof SCREENS.pagar==='function'&&!SCREENS.pagar.__v920){const _p=SCREENS.pagar;
    SCREENS.pagar=function(){V.__rota='pagar';varre();let h=_p.apply(this,arguments);if(typeof h!=='string')return h;
      h=tiraCartao(h,'fi_compr');
      h=h.replace('Fornecedores vêm das notas do Estoque;','Fornecedores vêm das compras aprovadas (o título nasce na aprovação; a nota fiscal é opcional);');
      const a=aviso();
      if(a){const i=h.indexOf('<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2"><div class="tabs mb-0" id="fs_pag_pills">');h=i>0?h.slice(0,i)+a+h.slice(i):a+h}
      return h};
    SCREENS.pagar.__v920=1}
  if(typeof SCREENS.fluxo==='function'&&!SCREENS.fluxo.__v920){const _f=SCREENS.fluxo;
    SCREENS.fluxo=function(){const h=_f.apply(this,arguments);return tiraCartao(h,'fi_compr')};SCREENS.fluxo.__v920=1}
  /* entrada no estoque: a nota é opcional e a conta já existe */
  if(typeof SCREENS.darentrada==='function'&&!SCREENS.darentrada.__v920){const _d=SCREENS.darentrada;
    SCREENS.darentrada=function(){let h=_d.apply(this,arguments);if(typeof h!=='string')return h;
      return h.replace('A NOTA FISCAL — DIGITADA UMA VEZ, AQUI','A NOTA FISCAL — OPCIONAL (SE VEIO COM A MERCADORIA)')
        .replace('O Financeiro não pergunta nada disto de novo: a conta a pagar nasce preenchida com estes dados, ligada ao pedido','A conta a pagar deste pedido <b>já nasceu quando a compra foi aprovada</b>. Se informar a nota, ela fica anotada nessa mesma conta (nenhuma conta nova); sem nota, a entrada no estoque acontece do mesmo jeito. Pedido')};
    SCREENS.darentrada.__v920=1}
  /* ficha da obra no Financeiro */
  if(typeof SCREENS.fobras==='function'&&!SCREENS.fobras.__v920){const _o=SCREENS.fobras;
    const g=function(arg){let h=_o.apply(this,arguments);if(typeof h!=='string'||!arg)return h;
      try{
        h=h.replace(/<b>Comprometido sem nota: ([^<]*)<\/b><div class="sub">([^<]*?) pedido\(s\) aprovado\(s\) — já contam no custo projetado desta obra, mas ainda não são conta a pagar\. <a href="#\/pagar">Ver em A pagar<\/a>/,
          '<b>Compras aprovadas ainda sem título: $1</b><div class="sub">$2 pedido(s) aprovado(s) antes de a conta nascer na aprovação — já contam no custo projetado desta obra. <a href="#/pagar">Criar o título em A pagar</a>');
        h=h.replace('Comprometido = pedido aprovado cuja NF ainda não chegou + contas em aberto','Comprometido = compra aprovada cuja mercadoria ainda não chegou (o título dela já está em A pagar) + contas em aberto');
        h=h.replace(/ As NFs de equipamento já recebidas \([^)]*? em A pagar\) são caixa a pagar, não custo novo: essas unidades já estão no Realizado \(ou no estoque, esperando a saída\)\./,()=>{
          const v=r2((S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&!l.pago_em&&l.obra_id===arg&&l.origem==='pedido'&&!comprDoPedido(l.origem_id).some(k=>k.aguarda_mercadoria===true)&&!['aprovado','a_receber'].includes((ped(l.origem_id)||{}).estado)).reduce((a,l)=>a+(+l.valor||0),0));
          return v?' As compras de equipamento já recebidas ('+brl(v)+' em A pagar) são caixa a pagar, não custo novo: essas unidades já estão no Realizado (ou no estoque, esperando a saída).':''})}catch(e){}
      return h};
    Object.keys(_o).forEach(k=>{try{g[k]=_o[k]}catch(e){}});g.__v920=1;SCREENS.fobras=g}
  /* Notas fiscais › início: a nota não é mais o que cria a conta */
  if(typeof SCREENS.nf==='function'&&!SCREENS.nf.__v920){const _n=SCREENS.nf;
    const g=function(){let h=_n.apply(this,arguments);if(typeof h!=='string')return h;
      return h.replace('o Financeiro aprova e ela vira conta a pagar.','a nota fica anotada na conta a pagar, que já nasceu quando a compra foi aprovada (a nota é opcional).')
        .replace('VIRA CONTA A PAGAR','NOTA ANOTADA NA CONTA A PAGAR').replace(' aguardando aprovação',' para conferir').replace('aprovar em A pagar','nada para conferir')};
    Object.keys(_n).forEach(k=>{try{g[k]=_n[k]}catch(e){}});g.__v920=1;SCREENS.nf=g}
}catch(e){}}
envolve();

/* 8 · GUIA — os passos do fluxo antigo (aprova → entrada da NF → a conta nasce → o Financeiro aprova a nota): só o texto muda
   (este fork não tem passo “Vi ✓”; a condição de cada passo continua a mesma e já fica verdadeira sozinha) */
const P={
 c3p15:{porque:'Aprovada, a cotação vira pedido e a conta a pagar nasce na mesma hora: R$ 32.310,00 à FOCAL DISTRIBUIDORA DEMO já estão em Financeiro › A pagar e receber › A pagar. A nota fiscal é opcional e vem depois, se vier.'},
 c3p17:{porque:'Cada unidade ganha série, custo e prateleira. A conta a pagar já existia desde a aprovação da compra: a NF 004521 só fica anotada nela — não nasce um segundo título.'},
 c5p05:{tela:'#/pagrec/pagar',menu:'Financeiro › A pagar e receber › A pagar',digite:[],
   faca:'Veja em A pagar › Em aberto a linha “FOCAL DISTRIBUIDORA DEMO” (R$ 32.310,00). Não há nada para aprovar: a conta nasceu quando a compra foi aprovada e a nota do Estoque ficou anotada nela.',
   alvo:{css:'.v907root table tbody tr',texto:'FOCAL DISTRIBUIDORA DEMO',frame:null},
   porque:'Não existe mais “aprovar a nota” para a conta existir: aprovar a COMPRA já cria o título a pagar. A nota fiscal é opcional — quando o Estoque informa, ela só fica anotada no título. O Financeiro paga e o pagamento vai para Lançamentos.'},
 c7p14:{porque:'Aprovado = pedido de compra, e a conta a pagar de R$ 9.540,00 à FOCAL nasce na mesma hora em Financeiro › A pagar e receber. A nota fiscal é opcional.'},
 c7p16:{porque:'As 2 Theva entram na prateleira com série e NF. A conta a pagar de R$ 9.540,00 à FOCAL já existia desde a aprovação: a nota só fica anotada nela.'}
};
function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  if(!caps.some(c=>(c.passos||[]).some(p=>P[p.id])))return false;
  caps.forEach(c=>{if(c.__v920)return;const tem=(c.passos||[]).some(p=>P[p.id]);if(!tem)return;c.__v920=true;c.__v243=true; /* v248: o v246 espera a marca do v243, que este arquivo substitui */
    c.passos.forEach(p=>{const x=P[p.id];if(x)Object.keys(x).forEach(k=>{p[k]=x[k]})});
    if(typeof c.objetivo==='string')c.objetivo=c.objetivo.replace('receber com NF (que vira conta a pagar)','aprovar a compra (que já vira conta a pagar), receber a mercadoria').replace('aprovar e pagar parte do fornecedor','pagar parte do fornecedor');
    if(Array.isArray(c.aprendeu))c.aprendeu=c.aprendeu.map(a=>/Pedido aprovado é compromisso; vira conta a pagar só quando a NF chega/.test(a)?'Compra aprovada já é conta a pagar; a nota fiscal é opcional e só fica anotada no título.':a)});
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>50)clearInterval(t)},200)}

/* 9 · a Base já carregada: no treino, cria o que estiver pendente e redesenha se mudou algo */
function primeira(){try{envolve();if(varre()>0&&typeof renderMain==='function')renderMain()}catch(e){}}
primeira();setTimeout(primeira,1500);setTimeout(primeira,5000);
})();
