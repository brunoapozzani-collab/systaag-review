/* =====================================================================================================
   v360 · PAGAMENTO INFORMADO NA COTAÇÃO — QUANDO, COMO E QUANTO (Bruno, 22/12/2026)
   "whenever we buy something … we need to know when it needs to be paid, how it will be paid and what will be paid …
    informed when we are creating the quote … doesn't need to be mandatory … vencimento was automatically 19/01/2027,
    but it wasn't something that the person that created the quote informed the finance team."
   · COTAÇÃO › orçamento: bloco "Para o Financeiro (opcional)" — como, em quantas vezes, quando, quanto (e cada parcela).
     Fica gravado no próprio orçamento (o.pag); quem aprova vê no cartão do orçamento e no e-mail.
   · APROVAR: o título a pagar nasce com o que foi informado NO ORÇAMENTO APROVADO. Mais de uma parcela = um título por
     parcela (a soma é o valor informado). Antes, o vencimento era sempre "hoje + 28 dias", escrito no código, sem avisar.
   · NÃO INFORMOU: tudo segue igual, mas o Financeiro vê "estimado" ao lado do vencimento e pode completar no painel.
     A data estimada continua existindo para a conta não sumir do Fluxo de caixa.
   · ENTRADA NO ESTOQUE: não troca um valor que a cotação informou, a não ser que alguém digite outro valor da nota.
   Origem do vencimento (l.pag_info.venc): 'cotacao' · 'condicao' (calculado de "28 dias"/"à vista") · 'estimado' ·
   'financeiro' (ajustado no painel) · 'nota' (mudou na entrada). Título antigo sem pag_info: só é chamado de estimado
   se o vencimento for exatamente a data automática (aprovação + 28 dias).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v360pagcot)return;window.__v360pagcot=true;
if(typeof S==='undefined'||typeof A!=='object'||typeof CQ!=='object'||typeof SCREENS!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=v=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const brl=v=>((+v||0)<0?'−':'')+'R$ '+num(Math.abs(+v||0));
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const lerNum=s=>{s=String(s==null?'':s).replace(/[^\d.,-]/g,'');if(!s)return '';if(s.indexOf(',')>=0)s=s.replace(/\./g,'').replace(',','.');else if(/^\d{1,3}(\.\d{3})+$/.test(s))s=s.replace(/\./g,'');const n=+s;return isFinite(n)?r2(n):''};
const FORMAS=['PIX','Boleto','Transferência','Cartão','Cheque'];
const QUANDO={antes:'Antes de o produto chegar',chegada:'Quando o produto chegar',data:'Em uma data combinada'};
const DIAS_AUTO=28;                                              /* o prazo automático antigo de A.aprovarCotacao */
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const maisDias=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return iso(x)};
const maisMeses=(d,n)=>{const x=new Date(d+'T12:00:00'),dia=x.getDate();x.setDate(1);x.setMonth(x.getMonth()+n);x.setDate(Math.min(dia,new Date(x.getFullYear(),x.getMonth()+1,0).getDate()));return iso(x)};
const totOrc=o=>r2((o.itens||[]).reduce((a,i)=>a+(o.moeda==='USD'?r2((+i.preco||0)*(+o.taxa||0)):(+i.preco||0))*(+i.qtd||0),0));
const V=window.V360PAG={FORMAS};

/* ── o plano do orçamento: UMA função (formulário, cartão, aprovação) ── */
V.plano=function(o){const g=(o&&o.pag)||{};const n=Math.max(1,Math.min(24,parseInt(g.n)||1));const total=totOrc(o||{});
  const alvo=g.valor!==''&&g.valor!=null&&+g.valor>0?r2(g.valor):total;const cada=Math.floor(alvo/n*100+1e-6)/100;const P=[];
  for(let i=0;i<n;i++){const auto=i===n-1?r2(alvo-cada*(n-1)):cada;const v=(g.valores||{})[i];
    P.push({i:i+1,n,venc:(g.datas||{})[i]||(g.venc?maisMeses(g.venc,i):''),valor:v!=null&&v!==''?r2(v):auto})}
  const soma=r2(P.reduce((a,p)=>a+p.valor,0));
  return {forma:g.forma||'',quando:g.quando||'',n,parcelas:P,alvo,total,soma,temVenc:P.some(p=>p.venc),temValor:(g.valor!==''&&g.valor!=null&&+g.valor>0)||Object.keys(g.valores||{}).length>0,
    vazio:!(g.forma||g.quando||g.venc||n>1||(g.valor!==''&&g.valor!=null)||Object.keys(g.datas||{}).length||Object.keys(g.valores||{}).length)}};
/* a condição escrita ("28 dias", "à vista") também diz quando — só quando é uma data só */
V.daCondicao=function(txt,base){const t=String(txt||'').trim().toLowerCase();if(/^(à|a) vista\b/.test(t))return base;const m=/^(\d{1,3})\s*(dias?|d)\b\.?$/.exec(t);return m?maisDias(base,+m[1]):''};
const formaDe=o=>{const g=(o&&o.pag)||{};if(g.forma)return g.forma;const t=String((o&&o.pagamento)||'');return FORMAS.find(f=>new RegExp(f.slice(0,5),'i').test(t))||''};

/* ── formulário do orçamento ── */
const rasc=()=>S.cqEdit&&S.cqEdit.o;
V.ed=(k,v)=>{const o=rasc();if(!o)return;const g=o.pag=Object.assign({},o.pag||{});g[k]=k==='valor'?lerNum(v):v;if(k==='quando'&&v==='chegada'){delete g.venc;delete g.datas}
  if(k==='n'||k==='valor')delete g.valores;if(k==='n'||k==='venc')delete g.datas;renderMain()};
V.edP=(i,k,v)=>{const o=rasc();if(!o)return;const g=o.pag=Object.assign({},o.pag||{});g[k]=Object.assign({},g[k]||{},{[i]:k==='valores'?lerNum(v):v});if(g[k][i]==='')delete g[k][i];renderMain()};
V.limpa=()=>{const o=rasc();if(o){delete o.pag;renderMain()}};
function form(o){const g=o.pag||{},p=V.plano(o);const lb=(id,t)=>`<label class="sub" for="${id}" style="font-size:11px">${t}</label>`;
  const dif=r2(p.alvo-p.total),falta=r2(p.alvo-p.soma);
  return `<div class="mt-3 p-3" id="v360form" style="border:1px solid rgba(127,127,127,.3);border-radius:12px"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><b style="font-size:13px"><i class="bi bi-cash-coin me-1"></i>Para o Financeiro <span class="sub" style="font-weight:400">(opcional)</span></b>${p.vazio?'':'<button type="button" class="btn-soft" style="font-size:12px;padding:2px 10px" onclick="V360PAG.limpa()">Limpar</button>'}</div>
  <div class="sub mb-2" style="font-size:12px">Se já combinou com o fornecedor, informe. Se não, deixe em branco.</div>
  <div class="row g-2"><div class="col-12 col-md-4">${lb('v360_quando','Quando pagar')}<select id="v360_quando" class="form-select form-select-sm" onchange="V360PAG.ed('quando',this.value)">${[['','Não informado']].concat(Object.entries(QUANDO)).map(([k,t])=>`<option value="${k}" ${(g.quando||'')===k?'selected':''}>${t}</option>`).join('')}</select></div>
  ${g.quando==='chegada'?'':`<div class="col-6 col-md-2">${lb('v360_venc',p.n>1?'Data (1ª parcela)':'Data')}<input type="date" id="v360_venc" class="form-control form-control-sm" value="${E(g.venc||'')}" onchange="V360PAG.ed('venc',this.value)"></div>`}
  <div class="col-6 col-md-2">${lb('v360_forma','Como vai ser pago')}<select id="v360_forma" class="form-select form-select-sm" onchange="V360PAG.ed('forma',this.value)"><option value="">Não informado</option>${FORMAS.map(f=>`<option ${g.forma===f?'selected':''}>${f}</option>`).join('')}</select></div>
  <div class="col-6 col-md-2">${lb('v360_n','Quantas vezes')}<select id="v360_n" class="form-select form-select-sm" onchange="V360PAG.ed('n',this.value)">${Array.from({length:24},(_,i)=>`<option value="${i+1}" ${p.n===i+1?'selected':''}>${i?(i+1)+' vezes':'1 vez'}</option>`).join('')}</select></div>
  <div class="col-6 col-md-2">${lb('v360_valor','Quanto (R$)')}<input id="v360_valor" inputmode="decimal" class="form-control form-control-sm" placeholder="${num(p.total)} (total)" value="${g.valor!==''&&g.valor!=null?num(g.valor):''}" onchange="V360PAG.ed('valor',this.value)"></div></div>
  ${dif?`<div class="sub mt-1" style="font-size:12px">${brl(p.alvo)} a pagar = ${brl(p.total)} do orçamento ${dif>0?'+':'−'} ${brl(Math.abs(dif))} de diferença</div>`:''}
  ${p.n>1?`<div class="mt-2">${p.parcelas.map((x,i)=>`<div class="d-flex gap-2 align-items-center mt-1"><span class="sub" style="font-size:12px;width:44px">${x.i} de ${x.n}</span>${g.quando==='chegada'?`<span class="sub" style="font-size:12px;width:170px">${i?i+(i>1?' meses':' mês')+' depois de chegar':'quando chegar'}</span>`:''}<input type="date" ${g.quando==='chegada'?'hidden ':''}aria-label="Data da parcela ${x.i}" class="form-control form-control-sm" style="max-width:170px" value="${E(x.venc)}" onchange="V360PAG.edP(${i},'datas',this.value)"><input inputmode="decimal" aria-label="Valor da parcela ${x.i}" class="form-control form-control-sm" style="max-width:150px" value="${num(x.valor)}" onchange="V360PAG.edP(${i},'valores',this.value)"></div>`).join('')}
   <div class="mt-1" style="font-size:12px${falta?';color:#b42318':''}">${falta?`As parcelas somam ${brl(p.soma)} — ${falta>0?'faltam':'sobram'} ${brl(Math.abs(falta))}`:`Soma das parcelas: <b>${brl(p.soma)}</b>`}</div></div>`:''}</div>`}
/* ── cartão do orçamento (quem aprova lê aqui) ── */
function resumo(o){const p=V.plano(o),f=formaDe(o);
  const cond=!p.temVenc&&V.daCondicao(o.pagamento,'2000-01-01')?String(o.pagamento).trim():'';
  if(p.vazio&&!f&&!cond)return `<div class="mt-2" data-v360-resumo="vazio" style="font-size:13px"><b>Para o Financeiro:</b> <span class="sub">quando e como pagar não informado</span></div>`;
  const ch=p.quando==='chegada',an=p.quando==='antes';
  const quando=ch?'pagar quando o produto chegar'+(p.n>1?' · '+p.n+' vezes':''):(an?'pagar antes de o produto chegar · ':'')+(p.n===1?(p.temVenc?'vence '+dBR(p.parcelas[0].venc):cond?'vence conforme “'+E(cond)+'”, a partir da aprovação':an?'<span class="sub">sem data</span>':'<span class="sub">vencimento não informado</span>'):p.n+' vezes');
  return `<div class="mt-2" data-v360-resumo="1" style="font-size:13px"><b>Para o Financeiro:</b> ${quando} · ${f?E(f):'<span class="sub">forma não informada</span>'} · <b>${brl(p.alvo)}</b>${p.alvo!==p.total?` <span class="sub">(${brl(Math.abs(r2(p.alvo-p.total)))} ${p.alvo>p.total?'a mais':'a menos'} que o orçamento)</span>`:''}${p.n>1?`<div class="sub" style="font-size:12.5px">${p.parcelas.map(x=>x.i+'ª '+(ch?'':(x.venc?dBR(x.venc):'sem data')+' ')+brl(x.valor)).join(' · ')}</div>`:''}</div>`}
const _cot=SCREENS.cotacao;
SCREENS.cotacao=function(){const h=_cot.apply(this,arguments);if(typeof h!=='string')return h;
  return T(()=>{const id=location.hash.split('/')[2],pd=get('pedidos',id);if(!pd)return h;
    const t=document.createElement('template');t.innerHTML=h;
    const sv=t.content.querySelector('button[onclick*="A.salvarOrcamento("]');
    if(sv&&rasc()&&!t.content.querySelector('#v360form'))sv.parentElement.insertAdjacentHTML('beforebegin',form(rasc()));
    /* os cartões saem na ordem de pd.orcamentos; o que está em edição é o formulário */
    const os=(pd.orcamentos||[]).filter(o=>!(S.cqEdit&&S.cqEdit.pd===id&&S.cqEdit.o.id===o.id));
    const cards=[...t.content.querySelectorAll('.card')].filter(c=>[...c.querySelectorAll('b')].some(b=>b.textContent==='Validade:'));
    if(cards.length===os.length)cards.forEach((c,i)=>{const b=[...c.querySelectorAll('b')].find(b=>b.textContent==='Validade:');const l=b.closest('.d-flex');if(l)l.insertAdjacentHTML('afterend',resumo(os[i]))});
    return t.innerHTML},h)};
Object.keys(_cot).forEach(k=>{try{SCREENS.cotacao[k]=_cot[k]}catch(e){}});

/* ── salvar: só recusa o que não fecha; em branco passa sempre ── */
const _so=A.salvarOrcamento;
A.salvarOrcamento=function(pd,o){let oo=o;
  if(o&&o.pag){const p=V.plano(o);if(p.vazio){oo=Object.assign({},o);delete oo.pag}
    else{if(p.parcelas.some(x=>!(x.valor>0)))throw new RuleError('Para o Financeiro: cada parcela precisa de um valor maior que zero.');
      if(p.soma!==p.alvo)throw new RuleError('Para o Financeiro: as parcelas somam '+brl(p.soma)+', mas o valor a pagar é '+brl(p.alvo)+'.');
      oo=Object.assign({},o,{pag:Object.assign({},o.pag,{por:T(()=>me().login,'')||o.pag.por||'',em:today()})})}}
  return _so.call(this,pd,oo)};

/* ── aprovar: o título nasce com o que foi informado no orçamento APROVADO ── */
const titulos=pdid=>(S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&l.origem==='pedido'&&l.origem_id===pdid);
const orcAprov=pd=>pd&&(pd.orcamentos||[]).find(o=>o.id===pd.orc_aprovado)||null;
V.aplica=function(pdid){const pd=get('pedidos',pdid),o=orcAprov(pd);if(!o)return 0;const ts=titulos(pdid);
  if(ts.length!==1||ts[0].pago_em||ts[0].parcial||ts[0].pag_info)return 0;      /* uma vez só, e nunca em conta já mexida */
  const l=ts[0],p=V.plano(o),base=String(pd.aprovado_em||today()).slice(0,10),forma=formaDe(o);
  const cond=V.daCondicao(o.pagamento,base),auto=cond||maisDias(base,DIAS_AUTO);
  const ch=p.quando==='chegada';
  const info=x=>({modo:p.quando,venc:ch?'chegada':x.venc?'cotacao':cond?'condicao':'estimado',forma:!!forma,valor:p.temValor,por:(o.pag&&o.pag.por)||pd.criado_por||'',condicao:o.pagamento||'',parcela:x.i,de:x.n});
  const data=x=>ch?maisMeses(pd.previsao||auto,x.i-1):x.venc||maisMeses(auto,x.i-1);
  const extras=[];const p1=p.parcelas[0],d1=data(p1);
  const antes=JSON.parse(JSON.stringify(l));
  try{const comp=l.data_competencia===l.vencimento||!l.data_competencia?d1:l.data_competencia;
    Object.assign(l,{vencimento:d1,data_caixa:d1,data_competencia:comp,pag_info:info(p1)});
    if(p.temValor||p.n>1)l.valor=p1.valor;if(forma)l.pagamento=forma;
    const desc=l.descricao||'Compra '+pdid;if(p.n>1)l.descricao=desc+' ('+p1.i+'/'+p.n+')';
    p.parcelas.slice(1).forEach(x=>{const c=JSON.parse(JSON.stringify(l));['id','pago_em','fc_selo','fc_selado_em','parcial'].forEach(k=>delete c[k]);const d=data(x);
      extras.push(FC.novoLancamento(Object.assign(c,{valor:x.valor,vencimento:d,data_caixa:d,descricao:desc+' ('+x.i+'/'+x.n+')',pag_info:info(x),motivo:'parcela '+x.i+'/'+x.n+' informada na cotação'})).id)});
    put('lancamentos',l,p.vazio?'conta a pagar: pagamento não informado na cotação':'conta a pagar com o pagamento informado na cotação');
    (S.db.compromissos||[]).filter(k=>k.pedido_id===pdid&&k.titulo_id===l.id).forEach(k=>{k.previsao=d1});
    window.__finVer=(window.__finVer||0)+1;save();return p.n}
  catch(e){S.db.lancamentos=S.db.lancamentos.filter(z=>!extras.includes(z.id));Object.keys(l).forEach(k=>delete l[k]);Object.assign(l,antes);T(()=>save());
    T(()=>toast('A compra foi aprovada, mas o pagamento informado não pôde ser aplicado: '+E(e.message||e)+' Ajuste em A pagar.',true));return 0}};
const _ap=A.aprovarOrcamento;
A.aprovarOrcamento=function(pd){const r=_ap.apply(this,arguments);T(()=>V.aplica(pd));return r};
if(window.V920&&typeof V920.cria==='function'){const _c=V920.cria;V920.cria=function(pd){const l=_c.apply(this,arguments);if(l)T(()=>V.aplica(typeof pd==='string'?pd:pd.id));return l}}

/* pagar uma parcela não é pagar o pedido inteiro */
const _pg=A.pagar;
A.pagar=function(lid){const l=T(()=>get('lancamentos',lid),null);const pdid=l&&l.origem==='pedido'?l.origem_id:null;
  const et=pdid?(S.db.entradas||[]).filter(e=>e.pedido_id===pdid&&e.fin).map(e=>[e,e.fin]):[];
  const r=_pg.apply(this,arguments);
  if(pdid)T(()=>{const pd=get('pedidos',pdid);if(pd&&pd.pago_titulo===lid&&titulos(pdid).some(t=>!t.pago_em)){delete pd.pago_em;delete pd.pago_titulo;put('pedidos',pd,'parcela paga — ainda há parcelas em aberto');
    et.forEach(([e,f])=>{e.fin=f;put('entradas',e,'parcela paga — ainda há parcelas em aberto')});save()}});
  return r};

/* ── entrada no estoque: não troca o valor que a cotação informou ── */
if(typeof FI==='object'&&FI.leEntrada){const _le=FI.leEntrada;FI.leEntrada=function(){const f=_le.apply(this,arguments);const i=document.getElementById('rx_valor');f.valor_digitado=!!(i&&i.dataset.tocado);return f}}
if(typeof FI==='object'&&FI.titulizarEntrada){const _te=FI.titulizarEntrada;
  FI.titulizarEntrada=function(pd,fin){const p=typeof pd==='string'?get('pedidos',pd):pd;const l0=p?FI.tituloDoPedido(p):null;
    const a=l0&&l0.pag_info?{valor:l0.valor,venc:l0.vencimento}:null;const l=_te.apply(this,arguments);
    if(a&&l&&!(window.V920&&V920.__aprov))T(()=>{let m=false;
      if(l.pag_info.valor&&!(fin&&fin.valor_digitado)&&r2(l.valor)!==r2(a.valor)){l.valor=a.valor;m=true}
      if(l.vencimento!==a.venc&&l.pag_info.venc!=='chegada'){l.pag_info=Object.assign({},l.pag_info,{venc:'nota'});l.data_caixa=l.vencimento;m=true}
      if(m){put('lancamentos',l,'entrada no estoque: pagamento combinado na cotação mantido');save()}});
    return l}}
const _de=SCREENS.darentrada;
if(typeof _de==='function'){SCREENS.darentrada=function(){const h=_de.apply(this,arguments);if(typeof h!=='string')return h;
  return T(()=>{const id=location.hash.split('/')[2],l=titulos(id)[0];const o=l&&V.origem(l);if(!o)return h;const ts=titulos(id);
    const t=document.createElement('template');t.innerHTML=h;const f=t.content.querySelector('#rx_venc_fonte');
    if(f)f.textContent=ts.length>1?ts.length+' parcelas já em A pagar — não mudam aqui':o.curto;
    const s=t.content.querySelector('#rx_pag');if(s&&l.pagamento)[...s.options].forEach(x=>{if(x.textContent===l.pagamento)x.setAttribute('selected','');else x.removeAttribute('selected')});
    return t.innerHTML},h)};Object.keys(_de).forEach(k=>{try{SCREENS.darentrada[k]=_de[k]}catch(e){}})}

/* ── Financeiro: de onde veio o vencimento ── */
V.origem=function(l){if(!l||l.tipo!=='pagar'||l.origem!=='pedido')return null;const pd=get('pedidos',l.origem_id);let i=l.pag_info;
  if(!i){if(l.pago_em||!pd)return null;const ap=String(pd.aprovado_em||'').slice(0,10);if(!ap||l.vencimento!==maisDias(ap,DIAS_AUTO))return null;
    const c=(orcAprov(pd)||{}).pagamento||'';i={venc:V.daCondicao(c,ap)===l.vencimento?'condicao':'estimado',condicao:c,forma:!!formaDe(orcAprov(pd)),valor:false,por:pd.criado_por||'',parcela:1,de:1}}
  const q=T(()=>(S.db.usuarios||[]).find(u=>u.login===i.por).nome,'')||i.por;
  const tx={cotacao:['informado na cotação','Informado na cotação'+(q?' por '+q:'')],condicao:['conforme “'+i.condicao+'”','Calculado pela condição “'+i.condicao+'” da cotação, a partir da aprovação'],
    estimado:['estimado','Estimado pelo sistema: '+DIAS_AUTO+' dias após a aprovação'+(i.de>1?' e depois mês a mês':'')+'. A cotação não informou quando pagar — confirme e ajuste abaixo.'],
    chegada:['quando o produto chegar','Pagar quando o produto chegar — informado na cotação'+(q?' por '+q:'')+'. A data abaixo é a previsão de chegada.'],chegou:['o produto chegou','O produto chegou'+(i.chegou_em?' em '+dBR(i.chegou_em):'')+' — liberado para pagar (combinado na cotação: pagar na chegada)'],
    financeiro:['definido pelo Financeiro','Definido pelo Financeiro'],nota:['da nota fiscal','Definido na entrada da nota']}[i.venc]||['',''];
  return {i,pd,curto:tx[0],longo:tx[1],estimado:i.venc==='estimado'}};
const chip='<span class="chip warn" data-v360-est style="font-size:10px" title="A cotação não informou quando pagar">estimado</span>';
const _pr=SCREENS.pagrec;
if(typeof _pr==='function'){SCREENS.pagrec=function(){const h=_pr.apply(this,arguments);if(typeof h!=='string'||T(()=>V907.dir,'')!=='pagar'||T(()=>V907.passo,'')!=='aberto')return h;
  return T(()=>{const t=document.createElement('template');t.innerHTML=h;const M=new Map(S.db.lancamentos.map(l=>[l.id,l]));
    t.content.querySelectorAll('tr[onclick^="V907.abrir("]').forEach(tr=>{const m=/V907\.abrir\('([^']+)'/.exec(tr.getAttribute('onclick'));const l=m&&M.get(m[1]);const o=l&&V.origem(l);if(!o)return;
      if(o.estimado)tr.cells[0].insertAdjacentHTML('beforeend','<div>'+chip+'</div>');
      if(o.i.forma){const s=tr.cells[2].querySelector('.sub');if(s)s.insertAdjacentText('beforeend',' · '+l.pagamento)}});
    return t.innerHTML},h)};Object.keys(_pr).forEach(k=>{try{SCREENS.pagrec[k]=_pr[k]}catch(e){}})}
if(window.V907&&V907.abrir){const _a=V907.abrir;
  V907.abrir=function(id){const r=_a.apply(this,arguments);T(()=>{const l=S.db.lancamentos.find(x=>x.id===id),o=V.origem(l),dr=document.getElementById('v907dr');if(!o||!dr)return;
    const h5=dr.querySelector('h5');const venc=[...dr.querySelectorAll('.sub')].find(e=>/^vence /.test(e.textContent));if(!h5||!venc)return;
    const kv=(k,v)=>`<div class="d-flex justify-content-between gap-3" style="padding:5px 0;border-bottom:1px solid rgba(127,127,127,.15);font-size:13.5px"><span class="sub">${k}</span><span style="text-align:right">${v}</span></div>`;
    const nao='<span class="sub">não informado</span>';
    venc.insertAdjacentHTML('afterend',`<div id="v360info">${o.estimado&&!l.pago_em?`<div class="mb-2" style="background:rgba(245,166,35,.14);border-radius:10px;padding:8px 12px;font-size:13px">${E(o.longo)}</div>`:kv('Vencimento',E(o.longo))}${kv('Como pagar',o.i.forma?E(l.pagamento):nao)}${o.i.de>1?kv('Parcela',o.i.parcela+' de '+o.i.de):''}${o.i.condicao&&o.i.venc!=='condicao'?kv('Condição do fornecedor',E(o.i.condicao)):''}${kv('Cotação',`<a href="#/cotacao/${E(o.pd.id)}" onclick="V907.fechar()">${E(o.pd.nome||o.pd.id)}</a>`)}</div>`);
    const v=document.getElementById('v907venc');const row=v&&v.closest('.row');
    if(row)row.insertAdjacentHTML('afterend',`<div class="mt-2"><label class="sub" for="v360fin" style="font-size:12px">Como pagar</label><select id="v360fin" class="form-select form-select-sm"><option value="">Não informado</option>${FORMAS.map(f=>`<option ${o.i.forma&&l.pagamento===f?'selected':''}>${f}</option>`).join('')}</select></div>`)});
    return r};
  const _s=V907.salvarTit;
  V907.salvarTit=function(id){const l=S.db.lancamentos.find(x=>x.id===id),o=l&&V.origem(l),s=document.getElementById('v360fin');const forma=s?s.value:null,v0=l&&l.vencimento;
    /* CONSERTO ACHADO NO CAMINHO: "Salvar" não fazia NADA em título com código de obra (201.x…) e sem obra — toda compra
       para o estoque. A tela antiga fazia uma pergunta (confirm) que este botão não consegue mostrar, e parava calada.
       Regra do Bruno (21/11): obra nunca é obrigatória. Salva direto. */
    const c0=window.confirm;window.confirm=()=>true;let r;try{r=_s.apply(this,arguments)}finally{window.confirm=c0}
    if(o&&forma!==null&&!document.getElementById('v907dr'))T(()=>{     /* painel aberto = o formulário recusou */
      const i=Object.assign({},o.i,{forma:!!forma});if(l.vencimento!==v0||o.estimado){if(i.venc==='chegada')i.modo='data';i.venc='financeiro';l.data_caixa=l.vencimento}   /* salvar = o Financeiro conferiu a data */
      l.pag_info=i;if(forma)l.pagamento=forma;put('lancamentos',l,'pagamento conferido pelo Financeiro');window.__finVer=(window.__finVer||0)+1;save();renderMain()});
    return r}}

/* ═════════ FINANCEIRO ⇄ ESTOQUE NA MESMA PÁGINA (Bruno, 22/12, 15:54) ═════════
   "we need to communicate between the finance department, which is going to be paid, and the product arriving — in sync".
   UMA leitura (V.sinc) do pedido: quanto já foi pago e quanto já chegou. O Financeiro vê o produto; o Estoque vê o pagamento.
   · pago e não chegou → aviso em Estoque › A receber (quem comprou cobra o fornecedor);
   · combinado "pagar quando chegar" e chegou → o título é liberado (vence no dia da chegada) e aparece no aviso de A pagar. */
const dias=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
V.sinc=function(pd){pd=typeof pd==='string'?get('pedidos',pd):pd;if(!pd)return null;const ts=titulos(pd.id);const L=T(()=>CQ.linhas(pd),[]);
  const rec=L.reduce((a,l)=>a+l.rec,0),pend=L.reduce((a,l)=>a+l.pend,0);const chegou=pd.estado==='recebido'||(L.length>0&&pend===0);
  const pg=ts.filter(t=>t.pago_em),ab=ts.filter(t=>!t.pago_em).sort((a,b)=>String(a.vencimento).localeCompare(String(b.vencimento)));
  const som=a=>r2(a.reduce((x,t)=>x+(+t.valor||0),0));const h=today();
  return {pd,ts,chegou,parcial:!chegou&&rec>0,chegouEm:pd.recebido_em||T(()=>(S.db.entradas||[]).filter(e=>e.pedido_id===pd.id).slice(-1)[0].data,''),previsao:pd.previsao||'',
    atraso:!chegou&&pd.previsao&&pd.previsao<h?dias(pd.previsao,h):0,nPago:pg.length,nTit:ts.length,pago:som(pg),aberto:som(ab),total:som(ts),quitado:ts.length>0&&!ab.length,prox:ab[0]||null,ultPago:pg.map(t=>t.pago_em).sort().pop()||'',
    modo:(ts.map(t=>t.pag_info&&t.pag_info.modo).find(Boolean))||T(()=>orcAprov(pd).pag.quando,'')||''}};
const ch_=(c,t,tt)=>`<span class="chip ${c}" style="font-size:10.5px;white-space:nowrap"${tt?` title="${E(tt)}"`:''}>${t}</span>`;
V.chipProduto=s=>s.chegou?ch_('ok','<i class="bi bi-box-seam me-1"></i>produto chegou'+(s.chegouEm?' '+dBR(s.chegouEm):'')):s.atraso?ch_('bad','<i class="bi bi-truck me-1"></i>produto atrasado '+s.atraso+(s.atraso===1?' dia':' dias'),'previsto para '+dBR(s.previsao)):
  s.parcial?ch_('info','<i class="bi bi-truck me-1"></i>chegou em parte'):ch_('','<i class="bi bi-truck me-1"></i>produto a caminho'+(s.previsao?' · previsto '+dBR(s.previsao):' · sem previsão'));
V.chipPag=s=>!s.nTit?'':s.quitado?ch_(s.chegou?'ok':'bad','<i class="bi bi-cash-coin me-1"></i>pago '+dBR(s.ultPago)+(s.chegou?'':' · não chegou')):
  s.nPago?ch_(s.chegou?'info':'warn','<i class="bi bi-cash-coin me-1"></i>pago '+s.nPago+' de '+s.nTit+(s.chegou?'':' · não chegou')):
  s.modo==='chegada'?ch_(s.chegou?'warn':'','<i class="bi bi-cash-coin me-1"></i>'+(s.chegou?'chegou · falta pagar':'paga quando chegar')):
  ch_(s.modo==='antes'?'warn':'','<i class="bi bi-cash-coin me-1"></i>'+(s.modo==='antes'?'pagar antes de chegar · ':'a pagar · ')+'vence '+dBR(s.prox.vencimento));
const abertosAReceber=()=>T(()=>CQ.aReceber(),[]).map(V.sinc).filter(Boolean);
V.pagosSemChegar=()=>abertosAReceber().filter(s=>s.pago>0);
V.chegouSemPagar=()=>(S.db.pedidos||[]).filter(p=>p.estado==='recebido').map(V.sinc).filter(s=>s&&s.modo==='chegada'&&s.aberto>0);

/* pagar na chegada: a previsão de chegada move a data estimada; a chegada libera o título */
const noModoChegada=pdid=>titulos(pdid).filter(t=>!t.pago_em&&t.pag_info&&t.pag_info.venc==='chegada');
const reagenda=(pdid,base,chegou)=>{const ts=noModoChegada(pdid);ts.forEach(t=>{const d=maisMeses(base,(t.pag_info.parcela||1)-1);t.vencimento=d;t.data_caixa=d;
  if(chegou)t.pag_info=Object.assign({},t.pag_info,{venc:'chegou',chegou_em:base});put('lancamentos',t,chegou?'produto chegou — título liberado para pagar':'previsão de chegada mudou — data estimada do pagamento acompanha')});
  if(ts.length){window.__finVer=(window.__finVer||0)+1;save()}};
if(typeof A.previsaoChegada==='function'){const _pv=A.previsaoChegada;A.previsaoChegada=function(pd){const r=_pv.apply(this,arguments);T(()=>{const p=get('pedidos',pd);if(p&&p.previsao)reagenda(pd,p.previsao,false)});return r}}
const _rc=A.receberPedido;
A.receberPedido=function(pd){const r=_rc.apply(this,arguments);T(()=>{const p=get('pedidos',pd);if(p&&p.estado==='recebido')reagenda(pd,String(p.recebido_em||today()).slice(0,10),true)});return r};
const _ap2=A.aprovarOrcamento;   /* a previsão de chegada só existe depois de aprovar */
A.aprovarOrcamento=function(pd){const r=_ap2.apply(this,arguments);T(()=>{const p=get('pedidos',pd);if(p&&p.previsao)reagenda(pd,p.previsao,false)});return r};

/* Estoque vê o pagamento */
const _tr=CQ.tabelaReceber;
CQ.tabelaReceber=function(){const h=_tr.apply(this,arguments);if(typeof h!=='string')return h;
  return T(()=>{const t=document.createElement('template');t.innerHTML=h;
    t.content.querySelectorAll('a.btn-apple[href^="#/darentrada/"]').forEach(a=>{const s=V.sinc(a.getAttribute('href').split('/')[2]);const tr=a.closest('tr');const c=s&&V.chipPag(s);if(c&&tr&&tr.cells[1])tr.cells[1].insertAdjacentHTML('beforeend','<div class="mt-1" data-v360-pag>'+c+'</div>')});
    const th=t.content.querySelector('thead th:nth-child(2)');if(th)th.textContent='Fornecedor · pagamento';
    return t.innerHTML},h)};
const _ar=SCREENS.areceber;
if(typeof _ar==='function'){SCREENS.areceber=function(){const h=_ar.apply(this,arguments);if(typeof h!=='string')return h;
  return T(()=>{const ps=V.pagosSemChegar();if(!ps.length)return h;const tot=r2(ps.reduce((a,s)=>a+s.pago,0));
    const card=`<div class="card p-3 mb-2" id="v360-pago-sem-chegar" data-n="${ps.length}" data-total="${tot}" style="border-left:4px solid #dc3545"><b>${ps.length} pedido${ps.length===1?'':'s'} já pago${ps.length===1?'':'s'} que ainda não ${ps.length===1?'chegou':'chegaram'} · ${brl(tot)}</b><div class="sub mb-1" style="font-size:12.5px">O Financeiro já pagou. Quem comprou confirma com o fornecedor onde está o produto.</div>${ps.map(s=>`<div style="font-size:13px;padding:2px 0"><a href="#/cotacao/${E(s.pd.id)}"><b>${E(s.pd.nome||s.pd.id)}</b></a> · ${E(s.pd.fornecedor||'—')} · pago <b>${brl(s.pago)}</b>${s.aberto?' de '+brl(s.total):''} em ${dBR(s.ultPago)} · ${V.chipProduto(s)}</div>`).join('')}</div>`;
    const i=h.indexOf('<div class="sub mb-2" style="font-size:13px">O que já foi comprado');return i>0?h.slice(0,i)+card+h.slice(i):h+card},h)};Object.keys(_ar).forEach(k=>{try{SCREENS.areceber[k]=_ar[k]}catch(e){}})}
const _cot2=SCREENS.cotacao;
SCREENS.cotacao=function(){const h=_cot2.apply(this,arguments);if(typeof h!=='string')return h;
  return T(()=>{const s=V.sinc(location.hash.split('/')[2]);if(!s||s.pd.estado==='cotacao'||!s.nTit)return h;
    const a='<i class="bi bi-box-arrow-in-down me-1"></i>RECEBIMENTO';const i=h.indexOf(a);if(i<0)return h;const j=h.lastIndexOf('<div class="card p-3 mb-3">',i);
    const linha=`<div class="card p-3 mb-3" id="v360-sinc"><div class="sub mb-2" style="font-size:11px;letter-spacing:.06em;font-weight:700"><i class="bi bi-arrow-left-right me-1"></i>FINANCEIRO E ESTOQUE</div><div class="d-flex flex-wrap gap-2 align-items-center" style="font-size:13px">${V.chipPag(s)} ${V.chipProduto(s)} <span class="sub">${brl(s.total)} = ${brl(s.pago)} pago + ${brl(s.aberto)} a pagar</span> <a href="#/pagrec/pagar">ver em A pagar</a></div></div>`;
    return h.slice(0,j)+linha+h.slice(j)},h)};
Object.keys(_cot2).forEach(k=>{try{SCREENS.cotacao[k]=_cot2[k]}catch(e){}});

/* Financeiro vê o produto */
const _pr2=SCREENS.pagrec;
if(typeof _pr2==='function'){SCREENS.pagrec=function(){const h=_pr2.apply(this,arguments);if(typeof h!=='string'||T(()=>V907.dir,'')!=='pagar'||T(()=>V907.passo,'')!=='aberto')return h;
  return T(()=>{const t=document.createElement('template');t.innerHTML=h;const M=new Map(S.db.lancamentos.map(l=>[l.id,l]));
    t.content.querySelectorAll('tr[onclick^="V907.abrir("]').forEach(tr=>{const m=/V907\.abrir\('([^']+)'/.exec(tr.getAttribute('onclick'));const l=m&&M.get(m[1]);if(!l||l.origem!=='pedido')return;const s=V.sinc(l.origem_id);if(!s)return;
      tr.cells[2].insertAdjacentHTML('beforeend','<div class="mt-1" data-v360-prod>'+V.chipProduto(s)+(l.pag_info&&l.pag_info.venc==='chegada'?' '+ch_('','paga quando chegar'):l.pag_info&&l.pag_info.modo==='antes'?' '+ch_('warn','pagar antes de chegar'):'')+'</div>')});
    const cs=V.chegouSemPagar();
    if(cs.length){const tot=r2(cs.reduce((a,s)=>a+s.aberto,0));const root=t.content.querySelector('.v907root');const alvo=root&&[...root.children].find(e=>e.classList&&e.classList.contains('card'));
      const box=document.createElement('template');box.innerHTML=`<div class="card p-3 mb-2" id="v360-chegou-pagar" data-n="${cs.length}" data-total="${tot}" style="border-left:4px solid #1a7f37"><b>${cs.length} compra${cs.length===1?'':'s'} que já ${cs.length===1?'chegou':'chegaram'} e espera${cs.length===1?'':'m'} pagamento · ${brl(tot)}</b><div class="sub mb-1" style="font-size:12.5px">O combinado na cotação foi pagar quando o produto chegasse. O Estoque já deu entrada.</div>${cs.map(s=>`<div style="font-size:13px;padding:2px 0"><a href="#" onclick="event.preventDefault();V907.abrir('${E(s.prox.id)}')"><b>${E(s.pd.fornecedor||'—')}</b> · ${E(s.pd.nome||s.pd.id)}</a> · <b>${brl(s.aberto)}</b> · chegou ${dBR(s.chegouEm)}</div>`).join('')}</div>`;
      if(alvo)alvo.before(box.content);else if(root)root.appendChild(box.content)}
    return t.innerHTML},h)};Object.keys(_pr2).forEach(k=>{try{SCREENS.pagrec[k]=_pr2[k]}catch(e){}})}
if(window.V907&&V907.abrir){const _a2=V907.abrir;V907.abrir=function(id){const r=_a2.apply(this,arguments);T(()=>{const l=S.db.lancamentos.find(x=>x.id===id);const s=l&&l.origem==='pedido'&&V.sinc(l.origem_id);const alvo=document.getElementById('v360info')||[...document.querySelectorAll('#v907dr .sub')].find(e=>/^vence /.test(e.textContent));
  if(s&&alvo&&!document.getElementById('v360prod'))alvo.insertAdjacentHTML('afterend',`<div id="v360prod" class="d-flex justify-content-between gap-3 align-items-center" style="padding:6px 0;border-bottom:1px solid rgba(127,127,127,.15);font-size:13.5px"><span class="sub">Produto (Estoque)</span><span>${V.chipProduto(s)}</span></div>`)});return r}}

/* ── Aprender fazendo: os dois passos do orçamento contam que o bloco existe e é opcional ── */
function guia(){const c=window.GUIA_CAPS;if(!Array.isArray(c))return false;let n=0;
  c.forEach(x=>(x.passos||[]).forEach(p=>{if(p.id!=='c3p14'&&p.id!=='c7p13')return;n++;if(p.__v360)return;p.__v360=1;
    (p.digite||[]).forEach(d=>{if(d.campo==='Pagamento')d.campo='Condições de pagamento'});
    p.porque=(p.porque||'')+' O bloco “Para o Financeiro” (quando, como e quanto) é opcional: o que você informar já nasce preenchido em A pagar.'}));return n>0}
if(!guia()){let k=0;const t=setInterval(()=>{if(guia()||++k>50)clearInterval(t)},200)}
})();
