/* =====================================================================================================
   v367 · SALÁRIO OU COMISSÃO + O DIA DO PAGAMENTO (Bruno, 22/12/2026)
   "I don't know how to get to the day that is payment day, so I can see if the commission actually goes through inside the
    finance, and make sure the way the salary is being done will reflect correctly with its rules for that specific employee."

   O que estava errado (reproduzido no Modo treino, Mariana Costa, salário fixo × 5% da margem):
     1. "Recebe o maior (salário ou comissão)" era só uma frase em Comissões. A folha somava os dois:
        a tela dizia "recebe o salário" e a folha pagava salário + comissão.
     2. O salário tinha dois valores: o da ficha (folha) e o da regra (Remuneração e comissão). Mudar um não mudava o outro.
     3. O bônus do mês de quem é CLT entrava duas vezes: como título próprio em A pagar e dentro da folha.
     4. Folha não fechada até o dia 31 ficava sem tela para fechar, e um mês já fechado era conferido com a comissão do mês
        seguinte (o motor lia sempre o mês de hoje).
     5. A comissão paga na folha sumia dentro de "Salários" nos Lançamentos (301.1); agora sai em linha própria, 203.2, com o nome.
     6. Comissão presa pela margem (abaixo de 30%, regra de 10/12) era paga pela folha mesmo presa. Agora espera o gestor liberar.
     7. No treino não havia como chegar ao dia do pagamento.

   A regra, num lugar só (decide): no fechamento da folha do mês compara a comissão do mês com o salário fixo.
     comissão > salário  → recebe a comissão; o salário fixo daquele mês não é pago.
     senão               → recebe o salário; a comissão do mês fica coberta por ele (título com R$ 0,00, marcado).
     "salário + comissão" não muda. RT de parceiro e bônus do mês não entram na comparação.
   O valor do salário NÃO é gravado em lugar novo: só quem ganhou, 'salario' ou 'comissao' (pessoas.com_maior[mês]).
   O relógio do treino (Date) mora no primeiro script do index.html e só existe com o Modo treino ligado.
   ===================================================================================================== */
(function(){'use strict';
if(window.__diaPagamento)return;window.__diaPagamento=true;
if(typeof S==='undefined'||!S.db||!window.FFO||!window.V123C||typeof FN!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dBR=d=>String(d||'').slice(0,10).split('-').reverse().join('/');
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mLb=m=>MES[+m.slice(5,7)-1]+'/'+m.slice(0,4);
const CAT='Comissão / RT';
const ymDe=l=>String(l.gerado_em||l.vencimento||'').slice(0,7);
const fechada=ym=>!!T(()=>S.db.fin.ffo.fech[ym],null)||T(()=>FFO.fechada(ym),false)===true;
const pessoaDaLinha=p=>(S.db.pessoas||[]).find(f=>f&&((p.pessoa_id&&f.id===p.pessoa_id)||f.nome===p.nome))||null;
const linhaDaPessoa=f=>(S.db.folha||[]).find(p=>p&&((p.pessoa_id&&p.pessoa_id===f.id)||p.nome===f.nome))||null;
const ehMaior=f=>!!(f&&f.com_sal&&f.com_sal.tem&&f.com_sal.modo==='maior');
/* os títulos de comissão de uma pessoa num mês (sem RT, sem bônus) */
const titulos=(nome,ym)=>(S.db.lancamentos||[]).filter(l=>l&&l.categoria===CAT&&l.pessoa===nome&&l.papel!=='rt'&&l.sub!=='rt'&&l.sub!=='bonus'&&!(l.retido&&!l.pago_em)&&ymDe(l)===ym);
const presas=nome=>(S.db.lancamentos||[]).filter(l=>l&&l.categoria===CAT&&l.pessoa===nome&&l.papel!=='rt'&&l.sub!=='rt'&&l.sub!=='bonus'&&l.retido&&!l.pago_em);
const ganhou=(nome,ym)=>r2(titulos(nome,ym).reduce((a,l)=>a+(+l.valor||0)+(+l.coberta_salario||0),0));
const salario=f=>+T(()=>COFRE.val(f.id),0)||+T(()=>linhaDaPessoa(f).salario,0)||0;
/* {quem:'salario'|'comissao'|null, com, sal, fixo} — null = a regra não se aplica ou falta saber o salário */
function decide(f,ym){if(!ehMaior(f))return {quem:null,com:0,sal:0};const com=ganhou(f.nome,ym),sal=salario(f),g=(f.com_maior||{})[ym];
  if(g)return {quem:g,com,sal,fixo:true};
  if(!com)return {quem:'salario',com,sal};
  return sal>0?{quem:com>sal?'comissao':'salario',com,sal}:{quem:null,com,sal,falta:true}}

/* ───── de que mês é a folha que está na tela: o mais antigo com comissão esperando a folha; senão, o de hoje ───── */
let CTX=null;
const hojeYm=()=>today().slice(0,7);
const esperaFolha=l=>l&&l.categoria===CAT&&!l.pago_em&&!l.retido&&l.papel!=='rt'&&l.sub!=='bonus'&&(l.tipo==='folha_part'||ehMaior((S.db.pessoas||[]).find(f=>f&&f.nome===l.pessoa)));
function mesFolha(){const h=hojeYm();let m=h;(S.db.lancamentos||[]).forEach(l=>{if(!esperaFolha(l))return;const y=ymDe(l);if(/^\d{4}-\d{2}$/.test(y)&&y<m&&!fechada(y)&&!T(()=>FC.mesFechado(y),false))m=y});
  /* treino com o calendário adiantado: pular para o dia do pagamento não pode deixar para trás a folha que ficou aberta (23/12: "I couldn't find the way to make Mariana get paid") */
  const n=window.__TREINO?window.__TREINO_DIAS||0:0;
  if(n>0){let y=new Date(Date.now()-n*864e5);y=y.getFullYear()+'-'+String(y.getMonth()+1).padStart(2,'0');(S.db.propostas||[]).forEach(q=>{const c=q&&q.fin&&q.fin.confirmada&&!q.fin.historico&&String(q.fin.confirmada_em||'').slice(0,7);if(c&&/^\d{4}-\d{2}$/.test(c)&&c<y)y=c});
    for(let k=0;y<m&&k<40;k++){if(!fechada(y)&&!T(()=>FC.mesFechado(y),false)){m=y;break}const t=+y.slice(0,4)*12+ +y.slice(5,7);y=Math.floor(t/12)+'-'+String(t%12+1).padStart(2,'0')}}
  return m}
/* o mês da tela: folha fechada esperando pagamento → a que acabou de ser paga (até a pessoa passar para a próxima) → a que falta fechar */
let VISTO='';
const titSal=ym=>(S.db.lancamentos||[]).find(l=>l&&l.ffo_ym===ym&&l.ffo_term==='salarios');
function foco(){const f=(S.db.lancamentos||[]).filter(l=>l&&l.ffo_term==='salarios'&&l.ffo_ym).map(l=>l.ffo_ym).filter((y,i,v)=>v.indexOf(y)===i&&fechada(y)).sort(),a=f.find(y=>{const t=titSal(y);return t&&!t.pago_em});if(a)return a;
  const u=f[f.length-1],t=u&&titSal(u);if(t&&u!==VISTO&&String(t.pago_em).slice(0,7)===hojeYm())return u;return mesFolha()}
const com=(ym,fn)=>{const a=CTX;CTX=ym;try{return fn()}finally{CTX=a}};

/* ───── o motor: a linha da folha de cada pessoa ───── */
const _fl=FN.folhaLinha;
FN.folhaLinha=function(p){const l=_fl.apply(FN,arguments);if(!p)return l;const ym=CTX||mesFolha();
  const via=p.regime==='CLT'&&p.pagto_participacao==='folha',f=pessoaDaLinha(p),d=decide(f,ym);
  /* só a comissão que é paga PELA folha, do mês desta folha (bônus e títulos à parte já têm a própria conta) */
  const pelaFolha=via&&d.quem!=='salario'?r2(titulos(p.nome,ym).filter(x=>x.tipo==='folha_part').reduce((a,x)=>a+(+x.valor||0),0)):0;
  let dif=pelaFolha-(+l.comissoes||0);l.comissoes=pelaFolha;
  if(d.quem==='comissao'&&+p.salario>0){dif-=+p.salario;l.salario_trocado=+p.salario}
  if(d.quem==='salario'&&d.com>0)l.comissao_coberta=d.com;
  if(Math.abs(dif)<0.005){l.liquido=r2(l.liquido);return l}
  l.bruto+=dif;if(p.regime==='CLT')l.enc=l.bruto*FN.encPct();l.custo=l.bruto+l.enc+l.ben;l.liquido=r2(l.liquido+(p.regime==='CLT'?dif*.89:dif));return l};   /* líquido em centavos, por pessoa: a soma das linhas é o valor do título */
/* cada mês é calculado e conferido com a comissão DELE */
['cardFechamento','pontes','reabrir'].forEach(k=>{const f=FFO[k];if(typeof f!=='function')return;const w=function(ym){const m=k!=='reabrir'&&(!ym||ym===hojeYm())?foco():ym||mesFolha(),a=[].slice.call(arguments);a[0]=m;return com(m,()=>f.apply(FFO,a))};Object.keys(f).forEach(x=>{w[x]=f[x]});FFO[k]=w});
window.__folhaDoMes=com;   /* usado por conferirMesFechado (index.html) */
{const f=FFO.uiSoma;FFO.uiSoma=function(){const c=document.getElementById('ffo_card');return com((c&&c.dataset.ym)||mesFolha(),()=>f.apply(FFO,arguments))}}

/* a trava dos 30% vale para TODO título de comissão que nasce (chefes, sócios, "Calcular comissão"), não só para os que nascem no recebimento.
   Se um gestor já liberou esta comissão desta venda, o recálculo não volta a prender. */
{const C=window.V123C,s=C.sync;if(typeof s==='function')C.sync=function(p,x){const meu=l=>l&&l.categoria===CAT&&p&&x&&l.origem_id===p.id&&l.pessoa===x.nome,ant=(S.db.lancamentos||[]).filter(meu),ids=new Set(ant.map(l=>l.id)),livre=ant.some(l=>l.v320&&!l.retido);
  const r=s.apply(C,arguments);T(()=>{const v=livre?false:window.V320T?V320T.deveReter(p):null;if(v==null)return;(S.db.lancamentos||[]).forEach(l=>{if(meu(l)&&!ids.has(l.id)&&!l.pago_em){l.retido=v;l.v320=v?'retido: margem depois do desconto abaixo de '+Math.round(V320T.alvo()*100)+'%':livre?'liberada por um gestor':'régua de 30% depois do desconto'}})});return r}}

/* ───── fechar: decide, fecha, marca. reabrir: desfaz a marca ───── */
const maiores=()=>(S.db.pessoas||[]).filter(ehMaior);
{const f=FFO.fechar;const w=function(ym){const m=ym||mesFolha(),a=[].slice.call(arguments);a[0]=m;
  return com(m,()=>{const ds=maiores().map(p=>({p,d:decide(p,m)}));const falta=ds.filter(x=>x.d.falta);
    if(falta.length)throw new RuleError('Para fechar '+mLb(m)+' falta o salário de '+falta.map(x=>x.p.nome).join(', ')+' ("recebe o maior"). Abra Pessoas › RH com a senha e volte. Nada foi gravado.');
    const r=f.apply(FFO,a);
    ds.filter(x=>x.d.com>0).forEach(({p,d})=>{p.com_maior=Object.assign({},p.com_maior,{[m]:d.quem});
      if(d.quem==='salario')titulos(p.nome,m).filter(l=>!l.coberta_salario&&+l.valor>0&&(!l.pago_em||l.quitado_folha===m)).forEach(l=>{l.coberta_salario=r2(l.valor);if(l.bruto_part==null)l.bruto_part=l.valor;l.valor=0;l.coberta_ym=m;if(!l.pago_em){l.pago_em=today();l.quitado_folha=m}put('lancamentos',l,'comissão coberta pelo salário fixo · '+mLb(m))});
      put('pessoas',p,mLb(m)+': recebe '+(d.quem==='salario'?'o salário fixo':'a comissão no lugar do salário'))});
    /* o lançamento do salário diz a comissão que está dentro dele */
    const q=(S.db.lancamentos||[]).filter(l=>l.categoria===CAT&&l.quitado_folha===m&&l.tipo==='folha_part'&&+l.valor>0),tit=(S.db.lancamentos||[]).find(l=>l.ffo_ym===m&&l.ffo_term==='salarios');
    if(q.length&&tit){const by={};q.forEach(l=>{by[l.pessoa]=r2((by[l.pessoa]||0)+(+l.valor||0))});tit.partes_de=+tit.valor;tit.partes=Object.keys(by).map(n=>({quem:n,valor:r2(by[n]*((linhaDaPessoa({nome:n})||{}).regime==='CLT'?.89:1)),cdc:'203.2',unidade:T(()=>q.find(l=>l.pessoa===n).unidade,'')||'',descricao:'Comissão na folha de '+mLb(m)+' · '+n+' · bruto '+R(by[n])}));if(tit.partes.reduce((a,x)=>a+x.valor,0)>tit.valor)delete tit.partes;
      tit.descricao='Salários de '+mLb(m)+' · inclui comissão bruta de '+Object.keys(by).map(n=>n+' '+R(by[n])).join(', ')}
    try{save()}catch(e){}return r})};
 Object.keys(f).forEach(x=>{w[x]=f[x]});FFO.fechar=w}
{const f=FFO.reabrir;const w=function(ym){const m=ym||mesFolha();const antes=maiores().concat((S.db.pessoas||[]).filter(p=>p&&(p.com_maior||{})[m]&&!ehMaior(p)));const r=f.apply(FFO,arguments);
  if(!fechada(m)){(S.db.lancamentos||[]).forEach(l=>{if(l.coberta_ym!==m)return;l.valor=l.coberta_salario;l.pago_em=null;delete l.quitado_folha;delete l.coberta_salario;delete l.coberta_ym;put('lancamentos',l,'folha reaberta: a comissão volta a esperar')});
    antes.forEach(p=>{if(p.com_maior&&p.com_maior[m]){const o=Object.assign({},p.com_maior);delete o[m];p.com_maior=o;put('pessoas',p,'folha de '+mLb(m)+' reaberta')}})}
  try{save()}catch(e){}return r};Object.keys(f).forEach(x=>{w[x]=f[x]});FFO.reabrir=w}
/* PJ (ou quem recebe comissão por título): não se paga antes de comparar com o salário do mês */
{const f=A.pagar;A.pagar=function(id){const l=get('lancamentos',id);if(l&&l.tipo==='pagar'&&esperaFolha(l)){const p=(S.db.pessoas||[]).find(x=>x.nome===l.pessoa),m=ymDe(l);if(ehMaior(p)&&!(p.com_maior||{})[m])throw new RuleError(l.pessoa+' recebe o maior: salário ou comissão. Feche a folha de '+mLb(m)+' primeiro; ela compara os dois.')}return f.apply(A,arguments)}}
/* liberada depois que o mês dela fechou: entra na próxima folha */
if(typeof A.liberarRetido==='function'){const f=A.liberarRetido;A.liberarRetido=function(id){const r=f.apply(A,arguments);const l=get('lancamentos',id);if(l&&!l.pago_em&&fechada(ymDe(l))&&l.categoria===CAT&&l.papel!=='rt')l.gerado_em=V123C.compFolha(today());return r}}
if(typeof FN20==='object'&&FN20.ganhosMes){const g=FN20.ganhosMes;FN20.ganhosMes=function(p,mk){return com(mk||CTX||mesFolha(),()=>{const o=g.apply(FN20,arguments);try{const d=decide(pessoaDaLinha(p),mk);if(o&&d.quem==='salario'&&!d.fixo&&!V123C.viaFolha(p.nome)&&Number.isFinite(o.total))o.total=r2(o.total-d.com)}catch(e){}return o})}}

/* ───── um salário só: a regra e a ficha gravam o mesmo número (no treino; na base real ele mora no cofre) ───── */
const TR=!!window.__TREINO;
function umSalario(){if(!TR)return;(S.db.pessoas||[]).forEach(f=>{const v=+T(()=>f.com_sal.valor,0);if(!(v>0)||!f.com_sal.tem)return;const p=linhaDaPessoa(f);if(p&&+p.salario!==v)p.salario=v})}
umSalario();
if(typeof A.v290salvar==='function'){const f=A.v290salvar;A.v290salvar=function(){const r=f.apply(A,arguments);umSalario();return r}}
if(typeof A.setFolha==='function'){const f=A.setFolha;A.setFolha=function(nome,k,v){const r=f.apply(A,arguments);if(TR&&k==='salario'){const x=(S.db.pessoas||[]).find(q=>q.nome===nome);if(x&&x.com_sal&&x.com_sal.tem)x.com_sal.valor=+v||0}return r}}

/* ───── a tela: Folha mostra quem recebe o quê ───── */
const CSS=`.dpg{--k:var(--tx,#28253b);--k2:var(--mut,#554e7b);--pri:#5266eb;--prit:#3b4bc8;--ln:color-mix(in srgb,var(--k) 12%,transparent);border-radius:12px!important;box-shadow:none!important;padding:24px!important}
html[data-theme=dark] .dpg,html[data-bs-theme=dark] .dpg,body.dark .dpg{--prit:#aab8f5}
.dpg h2{font-size:20px;font-weight:600;margin:0}.dpg .q{color:var(--k2);font-size:14px;margin:4px 0 0}
.dpg ol{list-style:none;display:flex;gap:8px;margin:20px 0;padding:0}.dpg li{flex:1;border-top:3px solid var(--ln);padding-top:10px;font-size:14px;color:var(--k2)}.dpg li b{display:block;font-weight:600}.dpg li.ok{border-color:#16895c}.dpg li.on{border-color:var(--pri)}.dpg li.on b{color:var(--prit)}
.dpg .now{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:16px;background:color-mix(in srgb,var(--pri) 8%,transparent);border-radius:12px;padding:20px}.dpg .now p{margin:0;font-size:14px;color:var(--k2)}.dpg .now strong{display:block;font-size:18px;font-weight:600;color:var(--k)}
.dpg .go{background:var(--pri);color:#fff;border:0;border-radius:32px;min-height:44px;padding:10px 24px;font-size:16px;font-weight:600;text-decoration:none;display:inline-flex;align-items:center;justify-content:center}.dpg .go:hover{background:#3b4bc8;color:#fff}
.dpg .pp{display:grid;grid-template-columns:minmax(130px,1.3fr) repeat(4,minmax(100px,1fr));gap:0;margin-top:20px;font-variant-numeric:tabular-nums}.dpg .pp>div{display:contents}.dpg .pp>div>span{padding:12px 0 12px 12px;border-top:1px solid var(--ln);text-align:right;font-size:15px}.dpg .pp>div>span:first-child{text-align:left;padding-left:0}.dpg .pp .h>span{border:0;font-size:13px;color:var(--k2);padding:0 0 8px}.dpg small{display:block;font-size:13px;color:var(--k2);font-weight:400}.dpg .cut{color:var(--k2);text-decoration:line-through}.dpg .sum{font-size:14px;color:var(--k2);margin:12px 0 0}
@media(max-width:760px){.dpg{padding:16px!important}.dpg ol{gap:6px}.dpg li{font-size:12px}.dpg li small{display:none}.dpg .go{width:100%}.dpg .pp{display:block}.dpg .pp .h{display:none}.dpg .pp>div{display:block;border-top:1px solid var(--ln);padding:12px 0}.dpg .pp>div>span{display:flex;justify-content:space-between;gap:12px;border:0;padding:3px 0;text-align:right}.dpg .pp>div>span[data-l]::before{content:attr(data-l);color:var(--k2);font-size:14px;text-align:left}}`;
{const e=document.createElement('style');e.id='dpg-css';e.textContent=CSS;document.head.appendChild(e)}
/* em que passo a folha deste mês está: 0 fechar · 1 esperar o dia · 2 pagar · 3 pago */
function passo(ym){const t=titSal(ym);return !fechada(ym)?0:!t||t.pago_em?3:today()<String(t.vencimento).slice(0,10)?1:2}
function cartao(){const fe=foco(),TREINO=!!window.__TREINO;return com(fe,()=>{
  const ps=(S.db.pessoas||[]).filter(f=>f&&!f.desligado&&((f.com_nivel&&f.com_sal&&(f.com_sal.tem||ganhou(f.nome,fe)>0||presas(f.nome).length))||(linhaDaPessoa(f)&&salario(f)>0)));if(!ps.length)return '';
  const n=passo(fe),tit=titSal(fe),dia=tit?String(tit.vencimento).slice(0,10):T(()=>FFO.dataCaixa(fe,'salarios'),''),mes=MES[+fe.slice(5,7)-1];
  const L=ps.map(f=>{const p=linhaDaPessoa(f),l=p?T(()=>FN.folhaLinha(p),null):null,maior=ehMaior(f),d=decide(f,fe),s=salario(f),c=maior?d.com:ganhou(f.nome,fe),regra=!!(f.com_nivel&&f.com_sal),so=!!(regra&&!f.com_sal.tem),P=presas(f.nome);
    const rec=so?c:!(s>0)?null:maior?(d.quem==='comissao'?c:s):s+c;return {f,maior,d,s,c,regra,so,P,rec,liq:(s>0||so)&&l?r2(l.liquido):null}});
  const row=x=>{const {f,d,s,c,maior}=x,perdeS=maior&&d.quem==='comissao',perdeC=maior&&d.quem==='salario'&&c>0;
    const nota=x.P.length?`<small>+ ${R(x.P.reduce((a,l)=>a+(+l.valor||0),0))} esperando liberar</small>`:x.regra&&!c&&n===0?'<small>só entra quando <a href="#/pagrec/receber">o cliente paga</a></small>':'';
    return `<div data-dp="${E(f.id)}" data-quem="${!x.regra?'fixo':maior?d.quem||'':'soma'}"><span><b>${E(f.nome)}</b><small>${!x.regra?'salário fixo':x.so?E(f.cargo||'')+' · só comissão':maior?'recebe o maior dos dois':'salário + comissão'}</small></span><span data-l="Salário"><i style="font-style:normal"${perdeS?' class="cut"':''}>${s>0?R(s):x.so?'—':'guardado'}</i></span><span data-l="Comissão do mês"><em style="font-style:normal">${x.regra?`<a href="#/frelat/comissao"${perdeC?' class="cut"':''}>${R(c)}</a>`:'—'}${nota}</em></span><span data-l="Recebe (bruto)"><b>${x.rec==null?'<a href="#/rh/comissoes">abrir o RH com a senha</a>':R(x.rec)}</b></span><span data-l="Cai na conta (líquido)"><em style="font-style:normal">${x.liq==null?'—':R(x.liq)}</em></span></div>`};
  const soma=r2(L.reduce((a,x)=>a+(x.liq||0),0)),tv=tit?+tit.valor:null,todos=L.filter(x=>x.liq>0),aj=tv==null?0:r2(tv-soma);
  const tot=(a,b,c)=>`<div class="t"><span><b>${a}</b></span><span></span><span></span><span></span><span data-l="${c||'Total'}"><b>${b}</b></span></div>`;
  const ponte=todos.length?(Math.abs(aj)>=.01&&soma>0?tot('Ajuste do contador',(aj<0?'−':'+')+' '+R(Math.abs(aj)),'Ajuste'):'')+tot(tv==null?'Total na conta':'Salários de '+mes,R(tv==null?soma:tv)):'';
  const st=[['Fechar a folha','trava os valores de '+mes],[TREINO?'Ir para o dia '+dBR(dia).slice(0,5):'Esperar o dia '+dBR(dia).slice(0,5),'dia do pagamento'],['Pagar','o dinheiro sai'],['Conferir','aparece nos Lançamentos']];
  const prox=hojeYm()>fe?mesFolha():'';
  const A0=[['Feche a folha de '+mes,'Depois disso o pagamento é criado, para '+dBR(dia)+'.',`<button type="button" class="go" id="dp-go" onclick="FFO.uiFechar('${fe}')">Fechar a folha de ${mes}</button>`],
    ['Folha fechada. O pagamento é em '+dBR(dia),TREINO?'No treino você pode pular direto para esse dia.':'Neste dia o botão Pagar aparece aqui. A conta já está em A pagar.',TREINO?`<button type="button" class="go" id="dp-go" onclick="DIAPAG.vai('${dia}')">Ir para ${dBR(dia)}</button>`:'<a class="go" id="dp-go" href="#/pagrec/pagar">Ver em A pagar</a>'],
    ['Hoje é dia de pagar','Vencimento '+dBR(dia)+'.',tit?`<button type="button" class="go" id="dp-go" onclick="run(()=>A.pagar('${E(tit.id)}'),'Salários de ${mes} pagos')">Pagar ${R(tv)}</button>`:''],
    ['Pago'+(tit&&tit.pago_em?' em '+dBR(tit.pago_em):''),'Confira a saída do dinheiro nos Lançamentos.',`<a class="go" id="dp-go" href="#/finlanc">Ver nos Lançamentos</a>`]][n];
  return `<div class="card mb-3 dpg" id="dp-card" data-ym="${fe}" data-passo="${n}"><h2>Pagar os salários · ${mLb(fe)}</h2>
   <ol>${st.map((x,i)=>`<li class="${i<n||n===3&&i<3?'ok':i===n?'on':''}"${i===n?' aria-current="step"':''}><b>${i<n?'<i class="bi bi-check-lg" aria-hidden="true"></i> ':(i+1)+'. '}${x[0]}</b><small>${x[1]}</small></li>`).join('')}</ol>
   ${(Q=>Q.length?`<div class="now" style="margin-bottom:12px;background:color-mix(in srgb,#d99a1f 14%,transparent)"><p><strong>${R(Q.reduce((a,l)=>a+(+l.valor||0),0))} em comissões esperando</strong>A venda ficou com margem abaixo de 30%. Um gestor precisa liberar.</p><button type="button" class="btn-soft" id="dp-liberar" style="min-height:44px" onclick="run(()=>DIAPAG.liberarTodas(),'Comissões liberadas')">Liberar comissões</button></div>`:'')(L.reduce((a,x)=>a.concat(x.P),[]))}
   <div class="now"><p><strong>${A0[0]}</strong>${A0[1]}</p>${A0[2]}</div>
   <div class="pp"><div class="h"><span>Pessoa</span><span>Salário</span><span>Comissão do mês</span><span>Recebe (bruto)</span><span>Cai na conta (líquido)</span></div>${L.map(row).join('')}${ponte}</div>
   ${n===3&&prox&&prox!==fe?`<p class="sum"><button type="button" class="btn-soft" onclick="DIAPAG.proxima('${fe}')">Ir para a folha de ${mLb(prox)}</button></p>`:''}</div>`})}
{const f=SCREENS.fcontas;SCREENS.fcontas=function(arg){const th=this,ar=arguments;let h=arg==='folha'?com(foco(),()=>f.apply(th,ar)):f.apply(th,ar);if(arg!=='folha'||typeof h!=='string'||T(()=>FFO.podeVer(),false)!==true)return h;
  try{const m=foco(),hy=hojeYm();if(m!==hy)h=h.split('Competência '+T(()=>mesLb(+hy.slice(0,4),+hy.slice(5,7)-1),'§')).join('Competência '+T(()=>mesLb(+m.slice(0,4),+m.slice(5,7)-1),''));
    const c=cartao(),i=h.indexOf('id="fs_ptabs"');if(!c)return h;const j=i<0?-1:h.indexOf('</div>',i);return j<0?c+h:h.slice(0,j+6)+c+h.slice(j+6)}catch(e){console.error('dia do pagamento',e);return h}}}
const liberar=id=>presas((S.db.pessoas||[]).find(f=>f.id===id).nome).forEach(l=>A.liberarRetido(l.id));
window.DIAPAG={liberarTodas:()=>(S.db.pessoas||[]).forEach(f=>f&&presas(f.nome).length&&liberar(f.id)),foco,passo,proxima:ym=>{VISTO=ym;renderMain();try{window.scrollTo(0,0)}catch(e){}},liberar,decide,mesFolha,ganhou,cartao};

/* ───── Modo treino: o calendário ───── */
if(!TR)return;
const K='systaag_treino_dia',iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const real=()=>iso(new Date(Date.now()-(window.__TREINO_DIAS||0)*864e5));
const meioDia=s=>Date.UTC(+s.slice(0,4),+s.slice(5,7)-1,+s.slice(8,10));
function vai(dia){if(!/^\d{4}-\d{2}-\d{2}$/.test(dia||''))return;const n=Math.round((meioDia(dia)-meioDia(real()))/864e5);
  if(Math.abs(n)>1100){toast('Escolha um dia a até 3 anos de hoje.',true);return}
  try{if(window.save&&save.agora)save.agora();else save();if(n)localStorage.setItem(K,String(n));else localStorage.removeItem(K)}catch(e){toast(e.message,true);return}location.reload()}
function abre(){fecha();const h=today(),m=mesFolha(),fim=iso(new Date(+m.slice(0,4),+m.slice(5,7),0,12));const pend=(S.db.lancamentos||[]).find(l=>l.tipo==='pagar'&&l.ffo_term==='salarios'&&!l.pago_em);const pg=pend?pend.vencimento:T(()=>FFO.dataCaixa(m,'salarios'),'');
  const b=(d,t,s)=>`<button type="button" class="btn-soft" style="display:flex;justify-content:space-between;gap:12px;width:100%;padding:14px 16px;font-size:15px;margin-top:8px" onclick="DIAPAG.vai('${d}')"><span style="text-align:left"><b>${t}</b><span class="sub" style="display:block">${s}</span></span><b>${dBR(d)}</b></button>`;
  const d=document.createElement('div');d.id='dp-dlg';d.style.cssText='position:fixed;inset:0;z-index:100000;background:rgba(0,0,0,.45);display:flex;align-items:center;justify-content:center;padding:16px';
  d.innerHTML=`<div class="card p-4" role="dialog" aria-modal="true" aria-labelledby="dp-t" style="max-width:440px;width:100%"><h2 id="dp-t" style="font-size:20px;margin:0">No treino, hoje é ${dBR(h)}</h2><p class="sub" style="margin:4px 0 8px">Escolha para que dia ir. Só o treino muda de data.</p>
   ${h<fim?b(fim,'Fim do mês',fechada(m)?'a folha de '+mLb(m)+' já está fechada':'fechar a folha de '+mLb(m)):''}${pg&&h!==pg?b(pg,'Dia do pagamento',pend?'pagar os salários':'a folha de '+mLb(m)+' ainda está aberta'):''}
   <label class="sub" style="display:block;margin-top:14px">Outro dia<span class="d-flex gap-2 mt-1"><input type="date" id="dp-dia" class="form-control" value="${h}"><button type="button" class="btn-apple" onclick="DIAPAG.vai(document.getElementById('dp-dia').value)">Ir</button></span></label>
   <div class="d-flex justify-content-between mt-3">${h!==real()?`<button type="button" class="btn-soft" onclick="DIAPAG.vai('${real()}')">Voltar para ${dBR(real())}</button>`:'<span></span>'}<button type="button" class="btn-soft" onclick="DIAPAG.fecha()">Fechar</button></div></div>`;
  d.onclick=e=>{if(e.target===d)fecha()};d.onkeydown=e=>{if(e.key==='Escape')fecha()};document.body.appendChild(d);const q=d.querySelector('button');if(q)q.focus()}
function fecha(){const d=document.getElementById('dp-dlg');if(d)d.remove()}
Object.assign(DIAPAG,{vai,abre,fecha});
const st=document.createElement('style');st.textContent='@media (max-width:760px){#v148-pill{flex-wrap:wrap;justify-content:center;border-radius:20px;max-width:calc(100vw - 16px)}}';document.head.appendChild(st);
setInterval(()=>{const p=document.getElementById('v148-pill');if(!p||document.getElementById('dp-btn'))return;const b=document.createElement('button');b.type='button';b.id='dp-btn';b.title='Mudar o dia do treino';b.innerHTML='<i class="bi bi-calendar3"></i> '+dBR(today());b.onclick=abre;p.insertBefore(b,p.querySelector('.sair'))},500);
})();
