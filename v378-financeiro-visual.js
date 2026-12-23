/* =====================================================================================================
   v378 · FINANCEIRO (Bruno, 23/12/2026)
   §1 "I want you to delete Geral in financeiro. I don't want this tab anymore": a tela saiu do menu, do Início, dos
      atalhos, das ligações e do treino. O Financeiro abre em Fluxo de caixa. Um link antigo guardado por alguém
      (#/fhoje) leva para lá, em vez de abrir uma tela que não existe mais.
   ===================================================================================================== */
(function(){'use strict';
if(window.__financeiroVisual)return;window.__financeiroVisual=true;
if(typeof SCREENS!=='object'||typeof S==='undefined')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
/* ═════════ §1 sem Geral ═════════ */
function semGeral(){
  T(()=>{const s=NAV.find(x=>x.id==='fin');if(!s)return;s.items=s.items.filter(i=>i[0]!=='fhoje');const i=s.items.findIndex(x=>x[0]==='fluxo');if(i>0)s.items.unshift(s.items.splice(i,1)[0]);else if(i<0)s.items.unshift(['fluxo','Fluxo de caixa'])});
  T(()=>{const i=FS.MENU.findIndex(([k])=>k==='fhoje');if(i>=0)FS.MENU.splice(i,1)});
  T(()=>{delete LABEL.fhoje});
  SCREENS.fhoje=function(){setTimeout(()=>{if(/^#\/fhoje/.test(location.hash))location.replace('#/fluxo')},0);return ''}}
semGeral();[1500,5000].forEach(t=>setTimeout(()=>T(semGeral),t));
window.FINV={aberto:{}};
/* ═════════ §2 A pagar e receber ═════════
   O desenho novo está no próprio v248-fin-pagar-receber.js: abre com o que já venceu e o que vem agora (quatro barras,
   cada conta em uma só); clicar na barra deixa na lista exatamente aquelas contas. */
/* ═════════ §3 DRE ═════════
   Abre com a resposta (deu lucro ou prejuízo) e o caminho da receita até o resultado. NENHUMA CONTA MUDA: cada barra lê o
   valor da linha da própria tabela da DRE e abre a mesma porta que ela. O que explica o número (a ponte, de onde vem o dado,
   o caixa, o fechamento, o gerencial) continua na tela, em quatro partes que abrem com um clique. */
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const MES=['Janeiro','Fevereiro','Março','Abril','Maio','Junho','Julho','Agosto','Setembro','Outubro','Novembro','Dezembro'];
const LIN=[['Receita',/^Receita bruta/],['Impostos',/^\(−\) Deduções/],['Equipamentos',/^\(−\) CMV/],['Serviços',/^\(−\) Custos diretos/],['Variáveis',/^\(−\) Despesas variáveis/],['Fixas',/^\(−\) Despesas fixas/],['Financeiro',/^\(−\) Financeiro/],['Resultado',/^= Resultado/]];
const num=t=>{const m=/(−|-)?\s*R\$\s*(−|-)?\s*([\d.]+,\d{2})/.exec(t||'');return m?(m[1]||m[2]?-1:1)*+m[3].replace(/\./g,'').replace(',','.'):null};
FINV.linha=i=>{const t=document.querySelector(`#fs_dre tbody tr[data-nvl="${i}"]`);if(t)t.click()};
function dre(){
  const main=document.getElementById('main'),tb=main&&main.querySelector('#fs_dre');if(!tb||T(()=>route().k,'')!=='dre')return;
  const extra=main.querySelector('#v338dre');
  if(main.querySelector('#nvdre')){const d=main.querySelector('#nvdre-origem>div');if(extra&&d&&!d.contains(extra))d.prepend(extra);return}
  const trs=[...tb.querySelectorAll('tbody tr')];
  const L=LIN.map(([n,re],i)=>{const t=trs.find(x=>re.test(x.cells[0].textContent.trim()));if(!t)return null;t.dataset.nvl=i;return {n,i,v:num(t.cells[1].textContent)}});
  if(L.some(x=>!x||x.v==null))return;                         /* tabela diferente do esperado: a tela fica como era */
  const rec=L[0].v,res=L[7].v;if(Math.abs(rec-L.slice(1,7).reduce((a,x)=>a+x.v,0)-res)>0.02)return;
  const btn=re=>{const b=[...main.querySelectorAll('.tabs button.on')].map(b=>[b,re.exec(b.getAttribute('onclick')||'')]).find(x=>x[1]);return b?[b[0],b[1][1]]:[null,'']};
  const [bm,m]=btn(/dreSet\('m','([^']+)'/),[bu,u]=btn(/dreSet\('u','([^']*)'/);
  const mes=/^\d{4}-\d{2}$/.test(m)?MES[+m.slice(5)-1]+' de '+m.slice(0,4):(bm?bm.textContent.trim():''),agora=m===T(()=>today().slice(0,7),'');
  const nada=!rec&&!res&&!L.some(x=>x.v),quem=u?' · '+bu.textContent.trim():'';
  const tit=nada?'Nenhum resultado neste mês':(res<0?'Prejuízo de ':res>0?'Lucro de ':'Resultado de ')+R(Math.abs(res));
  /* a cascata: a receita desce custo a custo até o resultado; linha sem valor não vira barra */
  const V=L.filter((x,i)=>i===0||i===7||x.v);let ac=0;const B=V.map(x=>{if(x.i===0){ac=x.v;return {...x,a:0,b:x.v}}if(x.i===7)return {...x,a:0,b:x.v};const de=ac;ac=ac-x.v;return {...x,a:ac,b:de}});
  const lo=Math.min(0,...B.map(x=>Math.min(x.a,x.b))),hi=Math.max(1,...B.map(x=>Math.max(x.a,x.b))),H=150,y=v=>(v-lo)/(hi-lo)*H;
  const pct=rec>0?Math.round(Math.abs(res)/rec*1000)/10:null;
  const box=document.createElement('div');box.id='nvdre';box.className='nvh';
  box.innerHTML=`<div><p class="q">${mes}${agora?', até hoje':''}${quem}</p><h2>${tit}</h2><p>${nada?'Sem receita e sem custo registrados.':pct==null?'Neste mês houve custo, mas nenhuma receita.':`${res<0?'O prejuízo equivale a':'Sobraram'} <b>${pct.toLocaleString('pt-BR',{minimumFractionDigits:1})}%</b> da receita.`}</p></div>`+(nada?'':`<div class="nvw" style="--n:${B.length}">${B.map(x=>{const t=Math.max(x.a,x.b),b=Math.min(x.a,x.b);return `<button type="button" class="${x.i===0?'rec':x.i===7?(x.v<0?'neg':'pos'):'cus'}" onclick="FINV.linha(${x.i})" aria-label="${x.i&&x.i<7?'menos ':''}${x.n}: ${R(x.v)}"><span class="ar"><i style="bottom:${y(b).toFixed(1)}px;height:${Math.max(2,y(t)-y(b)).toFixed(1)}px"></i></span><span>${x.i&&x.i<7?'− ':x.i===7?'= ':''}${x.n}</span><b>${R(x.v)}</b></button>`}).join('')}</div>`);
  const tabs=[...main.querySelectorAll('.tabs')].filter(t=>/dreSet/.test(t.innerHTML)),cards=main.querySelector('.fs_dre_res'),linhaCards=cards&&cards.closest('.row');
  const row=tb.closest('.row'),cartaoTb=tb.closest('.card');if(!tabs.length||!row||!cartaoTb)return;
  tabs[tabs.length-1].after(box);if(linhaCards)linhaCards.remove();
  row.before(cartaoTb);
  const parte=(id,t,els)=>{els=els.filter(Boolean);if(!els.length)return;const d=document.createElement('details');d.className='nvd';d.id='nvdre-'+id;d.open=!!FINV.aberto[id];d.innerHTML=`<summary>${t}</summary><div></div>`;els.forEach(e=>d.lastChild.append(e));d.addEventListener('toggle',()=>{FINV.aberto[id]=d.open});return d};
  const g=id=>main.querySelector('#'+id),fim=main.querySelector('#v903')||main.lastElementChild;
  const lado=[...row.querySelectorAll('.card')];
  const ds=[parte('origem','Como este resultado foi calculado',[extra,g('v911ponte'),...lado]),parte('caixa','Do resultado ao dinheiro na conta',[g('fc_ponte')]),parte('fechar','Fechar o mês',[g('fc_fech')]),parte('gerencial','Realizado × Gerencial',[g('v903')])].filter(Boolean);
  row.remove();cartaoTb.after(...ds)}
const css=document.createElement('style');css.textContent=`
html[data-nv] #main .nvh .q{margin:0 0 8px}
html[data-nv] #main .nvw{display:grid;grid-template-columns:repeat(var(--n),minmax(0,1fr));gap:8px}
html[data-nv] #main .nvw button{border:0;background:none;color:#ededf3;font:inherit;font-size:13px;text-align:left;padding:8px 6px;border-radius:12px;display:grid;gap:2px}
html[data-nv] #main .nvw button:hover{background:rgba(255,255,255,.09)}html[data-nv] #main .nvw .ar{position:relative;height:150px;margin-bottom:8px}
html[data-nv] #main .nvw i{position:absolute;left:0;right:0;border-radius:6px;background:#77778f}html[data-nv] #main .nvw .rec i{background:#7f90ff}html[data-nv] #main .nvw .pos i{background:#6fd6a6}html[data-nv] #main .nvw .neg i{background:#ff7d93}
html[data-nv] #main .nvw b{font-weight:600;font-size:13.5px;overflow-wrap:anywhere}
html[data-nv] #main details.nvd>div>.card{border:0;box-shadow:none;padding:0!important;margin:0 0 22px!important;background:none}html[data-nv] #main details.nvd>div>.card:last-child{margin-bottom:0!important}
html[data-nv] #main .nvh:has(.nvw){grid-template-columns:minmax(0,1fr) minmax(0,1.9fr)}
@media(max-width:1100px){html[data-nv] #main .nvh:has(.nvw){grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){html[data-nv] #main .nvw{grid-template-columns:minmax(0,1fr);gap:0}html[data-nv] #main .nvw button{grid-template-columns:minmax(0,1fr) auto;padding:10px 0;border-radius:0;border-top:1px solid rgba(255,255,255,.12)}html[data-nv] #main .nvw .ar{display:none}}`;
document.head.appendChild(css);
const passa=()=>T(dre);
T(()=>{const f=window.renderMain;const w=function(){const r=f.apply(this,arguments);passa();setTimeout(passa,280);return r};Object.assign(w,f);window.renderMain=w});
window.addEventListener('hashchange',()=>setTimeout(passa,340));
T(()=>{renderNav();if(/^#\/fhoje/.test(location.hash))location.replace('#/fluxo')});
})();
