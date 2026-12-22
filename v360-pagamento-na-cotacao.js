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

/* ── o visual: mesma linguagem da tela da obra aprovada em 21/12 (cartões de 12px, cápsulas, um só destaque índigo, sem sombra) ── */
if(!document.getElementById('v360-css'))document.head.insertAdjacentHTML('beforeend',`<style id="v360-css">
.p6{--p-card:var(--card,#fff);--p-ink:var(--tx,#28253b);--p-ink2:var(--mut,#554e7b);--p-pri:#5266eb;--p-prit:#3b4bc8;--p-good:#12784f;--p-bad:#c0304a;--p-warn:#8a5a0a;
 --p-lav:color-mix(in srgb,#5266eb 8%,var(--p-card));--p-good2:color-mix(in srgb,#16895c 13%,var(--p-card));--p-bad2:color-mix(in srgb,#cf3f58 11%,var(--p-card));--p-warn2:color-mix(in srgb,#d99a1f 18%,var(--p-card));--p-nt:color-mix(in srgb,var(--p-ink2) 12%,var(--p-card));font-variant-numeric:tabular-nums}
[data-theme=dark] .p6{--p-good:#5fd3a6;--p-bad:#ff9aad;--p-warn:#f0c36a;--p-prit:#b3bcff}
.p6-st{display:inline-flex;align-items:center;gap:2px;font-size:12px;font-weight:500;line-height:1.4;border-radius:40px;padding:3px 10px;white-space:nowrap;background:var(--p-nt);color:var(--p-ink)}
.p6-st *{white-space:nowrap}
.p6-st.ok{background:var(--p-good2);color:var(--p-good)}.p6-st.no{background:var(--p-bad2);color:var(--p-bad)}.p6-st.at{background:var(--p-warn2);color:var(--p-warn)}.p6-st.wt{background:var(--p-lav);color:var(--p-prit)}
.p6-eye{display:block;font-size:11.5px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--p-ink2);margin:0}
.p6-h{font-size:18px;font-weight:600;letter-spacing:-.005em;line-height:1.25;color:var(--p-ink)}
.p6-m{color:var(--p-ink2)}b.p6-m{font-weight:500}
.p6-lk{background:none;border:0;padding:0;font-size:13px;color:var(--p-prit);text-decoration:underline;text-underline-offset:3px;cursor:pointer}
.p6-box{background:var(--p-lav);border-radius:12px;padding:18px 20px;margin-top:14px;color:var(--p-ink)}
.p6-box.at{background:var(--p-warn2)}
.p6-seg{display:flex;flex-wrap:wrap;gap:8px;margin:12px 0 16px}
.p6-seg button{border:0;border-radius:40px;min-height:38px;padding:0 16px;font-size:13.5px;font-weight:500;background:var(--p-card);color:var(--p-ink);cursor:pointer}
.p6-seg button.on{background:var(--p-pri);color:#fff}
.p6-seg button:focus-visible,.p6-lk:focus-visible{outline:2px solid var(--p-pri);outline-offset:2px}
.p6-grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px 16px}
.p6-grid .p6-eye{margin-bottom:5px}
.p6-bridge{font-size:13px;color:var(--p-ink);margin-top:12px;line-height:1.5}
.card .p6-bridge{background:var(--p-lav);border-radius:12px;padding:11px 14px}
.p6-parc{margin-top:14px;display:flex;flex-direction:column;gap:8px}.p6-parc>div{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.p6-sum{font-size:13px;color:var(--p-ink2)}.p6-sum.no{color:var(--p-bad);font-weight:500}
.p6-facts{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:12px 28px;margin-top:10px}
.p6-fact b{display:block;font-size:18px;font-weight:600;line-height:1.25;margin-top:3px}.p6-fact small,.p6-tl small{display:block;font-size:12.5px;color:var(--p-ink2)}
.p6-tl{display:grid;grid-template-columns:repeat(auto-fit,minmax(120px,1fr));gap:10px;margin-top:14px;padding-top:14px;border-top:1px solid color-mix(in srgb,var(--p-ink2) 16%,transparent)}
.p6-tl b{display:block;font-size:15px;font-weight:600;margin-top:5px}
.p6-note{display:grid;grid-template-columns:auto minmax(0,1fr);gap:6px 32px;align-items:center;border-radius:12px;padding:20px 22px;margin-bottom:14px;color:var(--p-ink)}
.p6-note.no{background:var(--p-bad2)}.p6-note.ok{background:var(--p-good2)}
.p6-stat{font-size:30px;font-weight:600;letter-spacing:-.015em;line-height:1.15;white-space:nowrap;margin-top:2px}
.p6-rows{grid-column:1/-1;margin-top:8px}.p6-rows>div{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;padding:9px 0;border-top:1px solid color-mix(in srgb,var(--p-ink2) 16%,transparent);font-size:13.5px}
.p6-rows a{color:var(--p-ink);text-decoration:underline;text-underline-offset:3px}
.p6-two{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:18px 40px;margin-top:12px}
.p6-bar{position:relative;height:10px;border-radius:9px;background:var(--p-nt);overflow:hidden;margin-top:8px;max-width:340px}.p6-bar i{position:absolute;left:0;top:0;bottom:0;border-radius:9px;background:linear-gradient(90deg,#5266eb,#9cb4e8)}
@media(max-width:560px){.p6-note{grid-template-columns:1fr}.p6-stat{font-size:26px}.p6-rows .p6-st,.p6-rows .p6-st *{white-space:normal}}
</style>`);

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
function form(o){const g=o.pag||{},p=V.plano(o);const lb=(id,t)=>`<label class="p6-eye" for="${id}">${t}</label>`;
  const dif=r2(p.alvo-p.total),falta=r2(p.alvo-p.soma),ch=g.quando==='chegada';
  const seg=[['','Não informado']].concat(Object.entries(QUANDO)).map(([k,t])=>`<button type="button" class="${(g.quando||'')===k?'on':''}" aria-pressed="${(g.quando||'')===k}" onclick="V360PAG.ed('quando','${k}')">${t}</button>`).join('');
  return `<div class="p6 p6-box" id="v360form"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><div><div class="p6-eye"><i class="bi bi-cash-coin me-1"></i>Para o Financeiro · opcional</div><div class="p6-h">Quando pagar?</div></div>${p.vazio?'':'<button type="button" class="p6-lk" onclick="V360PAG.limpa()">Limpar</button>'}</div>
  <div class="p6-seg" role="group" aria-label="Quando pagar">${seg}</div>
  <div class="p6-grid">${ch?'':`<div>${lb('v360_venc',p.n>1?'Data da 1ª parcela':'Data')}<input type="date" id="v360_venc" class="form-control form-control-sm" value="${E(g.venc||'')}" onchange="V360PAG.ed('venc',this.value)"></div>`}
  <div>${lb('v360_forma','Como')}<select id="v360_forma" class="form-select form-select-sm" onchange="V360PAG.ed('forma',this.value)"><option value="">Não informado</option>${FORMAS.map(f=>`<option ${g.forma===f?'selected':''}>${f}</option>`).join('')}</select></div>
  <div>${lb('v360_n','Quantas vezes')}<select id="v360_n" class="form-select form-select-sm" onchange="V360PAG.ed('n',this.value)">${Array.from({length:24},(_,i)=>`<option value="${i+1}" ${p.n===i+1?'selected':''}>${i?(i+1)+' vezes':'1 vez'}</option>`).join('')}</select></div>
  <div>${lb('v360_valor','Quanto (R$)')}<input id="v360_valor" inputmode="decimal" class="form-control form-control-sm" placeholder="${num(p.total)}" value="${g.valor!==''&&g.valor!=null?num(g.valor):''}" onchange="V360PAG.ed('valor',this.value)"></div></div>
  ${dif?`<div class="p6-bridge">${brl(p.alvo)} a pagar = ${brl(p.total)} do orçamento ${dif>0?'+':'−'} ${brl(Math.abs(dif))} de diferença</div>`:''}
  ${p.n>1?`<div class="p6-parc">${p.parcelas.map((x,i)=>`<div><span class="p6-st nt">${x.i} de ${x.n}</span>${ch?`<span class="p6-m" style="width:170px">${i?i+(i>1?' meses':' mês')+' depois de chegar':'quando chegar'}</span>`:''}<input type="date" ${ch?'hidden ':''}aria-label="Data da parcela ${x.i}" class="form-control form-control-sm" style="max-width:170px" value="${E(x.venc)}" onchange="V360PAG.edP(${i},'datas',this.value)"><input inputmode="decimal" aria-label="Valor da parcela ${x.i}" class="form-control form-control-sm" style="max-width:150px" value="${num(x.valor)}" onchange="V360PAG.edP(${i},'valores',this.value)"></div>`).join('')}
   <div class="p6-sum${falta?' no':''}">${falta?`As parcelas somam ${brl(p.soma)} — ${falta>0?'faltam':'sobram'} ${brl(Math.abs(falta))}`:`Soma das parcelas: <b>${brl(p.soma)}</b>`}</div></div>`:''}</div>`}
/* ── cartão do orçamento (quem aprova lê aqui) ── */
function resumo(o){const p=V.plano(o),f=formaDe(o);
  const cond=!p.temVenc&&V.daCondicao(o.pagamento,'2000-01-01')?String(o.pagamento).trim():'';
  const nao='<b class="p6-m">não informado</b>';const fato=(k,v)=>`<div class="p6-fact"><span class="p6-eye">${k}</span>${v}</div>`;
  if(p.vazio&&!f&&!cond)return `<div class="p6 p6-box" data-v360-resumo="vazio"><div class="p6-eye"><i class="bi bi-cash-coin me-1"></i>Para o Financeiro</div><div class="p6-m" style="font-size:14px;margin-top:4px">Quando e como pagar não informado</div></div>`;
  const ch=p.quando==='chegada',an=p.quando==='antes';
  const quando=ch?'<b>Quando o produto chegar</b>':p.n>1?`<b>${an?'Antes de chegar · ':''}${p.n} vezes</b>`:p.temVenc?`<b>${an?'Antes de chegar · ':''}${dBR(p.parcelas[0].venc)}</b>`:cond?`<b>“${E(cond)}”</b><small>a partir da aprovação</small>`:an?'<b>Antes de o produto chegar</b><small>sem data</small>':nao;
  const dif=r2(p.alvo-p.total);
  return `<div class="p6 p6-box" data-v360-resumo="1"><div class="p6-eye"><i class="bi bi-cash-coin me-1"></i>Para o Financeiro</div><div class="p6-facts">${fato('Quando',quando)}${fato('Como',f?`<b>${E(f)}</b>`:nao)}${fato('Quanto',`<b>${brl(p.alvo)}</b>${dif?`<small>${brl(Math.abs(dif))} ${dif>0?'a mais':'a menos'} que o orçamento</small>`:''}`)}</div>${p.n>1?`<div class="p6-tl">${p.parcelas.map(x=>`<div><span class="p6-st nt">${x.i}ª</span><b>${brl(x.valor)}</b><small>${ch?(x.i>1?(x.i-1)+(x.i>2?' meses':' mês')+' depois':'na chegada'):(x.venc?dBR(x.venc):'sem data')}</small></div>`).join('')}</div>`:''}</div>`}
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
const chip='<span class="p6 p6-st at" data-v360-est title="A cotação não informou quando pagar">estimado</span>';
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
    venc.insertAdjacentHTML('afterend',`<div id="v360info">${o.estimado&&!l.pago_em?`<div class="p6 p6-box at" style="margin:0 0 10px"><div class="p6-eye"><i class="bi bi-exclamation-circle me-1"></i>Vencimento estimado</div><div style="font-size:13.5px;margin-top:4px">${E(o.longo)}</div></div>`:kv('Vencimento',E(o.longo))}${kv('Como pagar',o.i.forma?E(l.pagamento):nao)}${o.i.de>1?kv('Parcela',o.i.parcela+' de '+o.i.de):''}${o.i.condicao&&o.i.venc!=='condicao'?kv('Condição do fornecedor',E(o.i.condicao)):''}${kv('Cotação',`<a href="#/cotacao/${E(o.pd.id)}" onclick="V907.fechar()">${E(o.pd.nome||o.pd.id)}</a>`)}</div>`);
    const v=document.getElementById('v907venc');const row=v&&v.closest('.row');
    if(row)row.insertAdjacentHTML('afterend',`<div class="mt-2"><label class="sub" for="v360fin" style="font-size:12px">Como pagar</label><select id="v360fin" class="form-select form-select-sm"><option value="">Não informado</option>${FORMAS.map(f=>`<option ${o.i.forma&&l.pagamento===f?'selected':''}>${f}</option>`).join('')}</select></div>`)});
    return r};
  const _s=V907.salvarTit;
  V907.salvarTit=function(id){const l=S.db.lancamentos.find(x=>x.id===id),o=l&&V.origem(l),s=document.getElementById('v360fin');const forma=s?s.value:null,v0=l&&l.vencimento;
    const r=_s.apply(this,arguments);   /* a pergunta "salvar sem obra?" agora aparece (v369) */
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
const ch_=(c,t,tt)=>`<span class="p6 p6-st ${({ok:'ok',bad:'no',warn:'at',info:'wt'})[c]||'nt'}"${tt?` title="${E(tt)}"`:''}>${t}</span>`;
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
    const card=`<div class="p6 p6-note no" id="v360-pago-sem-chegar" data-n="${ps.length}" data-total="${tot}"><div><div class="p6-eye"><i class="bi bi-truck me-1"></i>Pago e não chegou</div><div class="p6-stat">${brl(tot)}</div></div><div><div class="p6-h">${ps.length} pedido${ps.length===1?'':'s'} já pago${ps.length===1?'':'s'} que ainda não ${ps.length===1?'chegou':'chegaram'}</div><div class="p6-m" style="font-size:13.5px">O Financeiro já pagou. Quem comprou confirma com o fornecedor onde está o produto.</div></div><div class="p6-rows">${ps.map(s=>`<div><a href="#/cotacao/${E(s.pd.id)}"><b>${E(s.pd.nome||s.pd.id)}</b></a><span class="p6-m">${E(s.pd.fornecedor||'—')}</span><span>pago <b>${brl(s.pago)}</b>${s.aberto?' de '+brl(s.total):''} em ${dBR(s.ultPago)}</span>${V.chipProduto(s)}</div>`).join('')}</div></div>`;
    const i=h.indexOf('<div class="sub mb-2" style="font-size:13px">O que já foi comprado');return i>0?h.slice(0,i)+card+h.slice(i):h+card},h)};Object.keys(_ar).forEach(k=>{try{SCREENS.areceber[k]=_ar[k]}catch(e){}})}
const _cot2=SCREENS.cotacao;
SCREENS.cotacao=function(){const h=_cot2.apply(this,arguments);if(typeof h!=='string')return h;
  return T(()=>{const s=V.sinc(location.hash.split('/')[2]);if(!s||s.pd.estado==='cotacao'||!s.nTit)return h;
    const a='<i class="bi bi-box-arrow-in-down me-1"></i>RECEBIMENTO';const i=h.indexOf(a);if(i<0)return h;const j=h.lastIndexOf('<div class="card p-3 mb-3">',i);
    const pct=s.total?Math.round(s.pago/s.total*100):0;
    const linha=`<div class="card p-3 mb-3 p6" id="v360-sinc"><div class="p6-eye"><i class="bi bi-arrow-left-right me-1"></i>Financeiro e Estoque</div><div class="p6-two"><div><div class="p6-m" style="font-size:12.5px">Pagamento</div><div class="p6-h">${pct}% pago</div><div class="p6-bar" role="img" aria-label="${pct}% pago"><i style="width:${pct}%"></i></div><div style="margin-top:8px">${V.chipPag(s)}</div></div><div><div class="p6-m" style="font-size:12.5px">Produto</div><div class="p6-h">${s.chegou?'Chegou':s.parcial?'Chegou em parte':s.atraso?'Atrasado':'A caminho'}</div><div style="margin-top:8px">${V.chipProduto(s)}</div></div></div><div class="p6-bridge">${brl(s.total)} = ${brl(s.pago)} pago + ${brl(s.aberto)} a pagar · <a href="#/pagrec/pagar">ver em A pagar</a></div></div>`;
    return h.slice(0,j)+linha+h.slice(j)},h)};
Object.keys(_cot2).forEach(k=>{try{SCREENS.cotacao[k]=_cot2[k]}catch(e){}});

/* Financeiro vê o produto */
const _pr2=SCREENS.pagrec;
if(typeof _pr2==='function'){SCREENS.pagrec=function(){const h=_pr2.apply(this,arguments);if(typeof h!=='string'||T(()=>V907.dir,'')!=='pagar'||T(()=>V907.passo,'')!=='aberto')return h;
  return T(()=>{const t=document.createElement('template');t.innerHTML=h;const M=new Map(S.db.lancamentos.map(l=>[l.id,l]));
    t.content.querySelectorAll('tr[onclick^="V907.abrir("]').forEach(tr=>{const m=/V907\.abrir\('([^']+)'/.exec(tr.getAttribute('onclick'));const l=m&&M.get(m[1]);if(!l||l.origem!=='pedido')return;const s=V.sinc(l.origem_id);if(!s)return;
      if(V.travado(l)){const b=tr.querySelector('button[onclick*="V907.pagar("]');if(b)b.outerHTML='<span class="p6 p6-st nt" data-v360-trava title="Paga quando o produto chegar — o Estoque ainda não deu entrada"><i class="bi bi-lock"></i>&nbsp;aguarda o produto</span>'}
      tr.cells[2].insertAdjacentHTML('beforeend','<div class="mt-1" data-v360-prod>'+V.chipProduto(s)+(l.pag_info&&l.pag_info.venc==='chegada'?' '+ch_(l.pag_info.liberado_em?'warn':'',l.pag_info.liberado_em?'liberado antes de chegar':'paga quando chegar'):l.pag_info&&l.pag_info.modo==='antes'?' '+ch_('warn','pagar antes de chegar'):'')+'</div>')});
    const cs=V.chegouSemPagar();
    if(cs.length){const tot=r2(cs.reduce((a,s)=>a+s.aberto,0));const root=t.content.querySelector('.v907root');const alvo=root&&[...root.children].find(e=>e.classList&&e.classList.contains('card'));
      const box=document.createElement('template');box.innerHTML=`<div class="p6 p6-note ok" id="v360-chegou-pagar" data-n="${cs.length}" data-total="${tot}"><div><div class="p6-eye"><i class="bi bi-box-seam me-1"></i>Chegou · falta pagar</div><div class="p6-stat">${brl(tot)}</div></div><div><div class="p6-h">${cs.length} compra${cs.length===1?'':'s'} que já ${cs.length===1?'chegou':'chegaram'} e espera${cs.length===1?'':'m'} pagamento</div><div class="p6-m" style="font-size:13.5px">O combinado na cotação foi pagar quando o produto chegasse. O Estoque já deu entrada.</div></div><div class="p6-rows">${cs.map(s=>`<div><a href="#" onclick="event.preventDefault();V907.abrir('${E(s.prox.id)}')"><b>${E(s.pd.fornecedor||'—')}</b> · ${E(s.pd.nome||s.pd.id)}</a><b>${brl(s.aberto)}</b><span class="p6-m">chegou ${dBR(s.chegouEm)}</span></div>`).join('')}</div></div>`;
      if(alvo)alvo.before(box.content);else if(root)root.appendChild(box.content)}
    return t.innerHTML},h)};Object.keys(_pr2).forEach(k=>{try{SCREENS.pagrec[k]=_pr2[k]}catch(e){}})}
if(window.V907&&V907.abrir){const _a2=V907.abrir;V907.abrir=function(id){const r=_a2.apply(this,arguments);T(()=>{const l=S.db.lancamentos.find(x=>x.id===id);const s=l&&l.origem==='pedido'&&V.sinc(l.origem_id);const alvo=document.getElementById('v360info')||[...document.querySelectorAll('#v907dr .sub')].find(e=>/^vence /.test(e.textContent));
  if(s&&alvo&&!document.getElementById('v360prod'))alvo.insertAdjacentHTML('afterend',`<div id="v360prod" class="d-flex justify-content-between gap-3 align-items-center" style="padding:6px 0;border-bottom:1px solid rgba(127,127,127,.15);font-size:13.5px"><span class="sub">Produto (Estoque)</span><span>${V.chipProduto(s)}</span></div>`)});return r}}

/* ═════════ "PAGAR QUANDO CHEGAR" É TRAVA, NÃO SÓ ETIQUETA (Bruno, 22/12, 17:40) ═════════
   Combinado na cotação: pagar quando o produto chegar → o título não pode ser pago enquanto o Estoque não der entrada no
   pedido inteiro. Sai da trava de dois jeitos: o produto chega (entrada no estoque), ou alguém do Financeiro LIBERA no
   título (fica gravado quem e quando). A trava mora em A.pagar — vale para qualquer botão de qualquer tela. */
V.travado=function(l){l=typeof l==='string'?T(()=>get('lancamentos',l),null):l;if(!l||l.pago_em||!l.pag_info||l.pag_info.venc!=='chegada'||l.pag_info.liberado_em)return false;const s=V.sinc(l.origem_id);return !!s&&!s.chegou};
const MSG_TRAVA='Combinado na cotação: pagar quando o produto chegar. O Estoque ainda não deu entrada — para pagar antes, abra o título e libere o pagamento.';
const _pgT=A.pagar;A.pagar=function(lid){if(V.travado(lid))throw new RuleError(MSG_TRAVA);return _pgT.apply(this,arguments)};
V.liberar=function(id){const l=get('lancamentos',id);if(!l||!V.travado(l))return;const q=T(()=>me().login,'')||'sem login';
  l.pag_info=Object.assign({},l.pag_info,{liberado_em:today(),liberado_por:q});put('lancamentos',l,'pagamento liberado antes da chegada do produto por '+q);save();renderMain();
  T(()=>toast('Liberado — já pode pagar. Ficou registrado: '+E(q)+', '+dBR(today())+'.'));T(()=>V907.abrir(id))};
if(window.V907&&V907.pagar){const _vp=V907.pagar;V907.pagar=function(id){if(V.travado(id)){T(()=>toast(MSG_TRAVA,true));T(()=>V907.abrir(id));return}return _vp.apply(this,arguments)}}
if(window.V907&&V907.abrir){const _a3=V907.abrir;V907.abrir=function(id){const r=_a3.apply(this,arguments);T(()=>{const dr=document.getElementById('v907dr');if(!dr)return;const l=get('lancamentos',id);
  if(V.travado(l)){const b=dr.querySelector('button[onclick*="V907.pagar("]');if(b)b.outerHTML=`<button type="button" class="btn-soft" id="v360liberar" onclick="V360PAG.liberar('${E(id)}')"><i class="bi bi-unlock me-1"></i>Liberar pagamento antes da chegada</button>`;
    const inf=document.getElementById('v360prod');if(inf)inf.insertAdjacentHTML('afterend','<div class="p6 p6-box" id="v360trava" style="margin:10px 0 0"><div class="p6-eye"><i class="bi bi-lock me-1"></i>Aguardando o produto</div><div style="font-size:13.5px;margin-top:4px">Este título só pode ser pago depois que o Estoque der entrada. Se o Financeiro decidir pagar antes, use “Liberar pagamento antes da chegada” — fica registrado quem liberou.</div></div>')}
  else if(l&&l.pag_info&&l.pag_info.liberado_em&&!l.pago_em){const inf=document.getElementById('v360prod');if(inf)inf.insertAdjacentHTML('afterend',`<div class="d-flex justify-content-between gap-3" style="padding:5px 0;border-bottom:1px solid rgba(127,127,127,.15);font-size:13.5px"><span class="sub">Liberado antes da chegada</span><span>${E(l.pag_info.liberado_por||'')} · ${dBR(l.pag_info.liberado_em)}</span></div>`)}});return r}}

/* ── Aprender fazendo: os dois passos do orçamento contam que o bloco existe e é opcional ── */
function guia(){const c=window.GUIA_CAPS;if(!Array.isArray(c))return false;let n=0;
  c.forEach(x=>(x.passos||[]).forEach(p=>{if(p.id!=='c3p14'&&p.id!=='c7p13')return;n++;if(p.__v360)return;p.__v360=1;
    (p.digite||[]).forEach(d=>{if(d.campo==='Pagamento')d.campo='Condições de pagamento'});
    p.porque=(p.porque||'')+' O bloco “Para o Financeiro” (quando, como e quanto) é opcional: o que você informar já nasce preenchido em A pagar.'}));return n>0}
if(!guia()){let k=0;const t=setInterval(()=>{if(guia()||++k>50)clearInterval(t)},200)}
})();
