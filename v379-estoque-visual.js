/* =====================================================================================================
   v379 · ESTOQUE NO VISUAL NOVO (Bruno, 23/12/2026: "you can continue to financeiro and the rest")
   A mesma linguagem do Fluxo de caixa. NENHUMA CONTA MUDA: os números do alto são lidos da própria tela (a linha Total da
   tabela, os cartões), e cada um abre a mesma porta que já abria. As explicações das contas continuam na tela, em
   "Como estes números se formam", que abre com um clique.
   §1 NV: o jeito de vestir uma tela depois de desenhada (usado também pelos próximos departamentos)
   §2 Painel Geral   §3 Cotações   §4 Entradas
   ===================================================================================================== */
(function(){'use strict';
if(window.__estoqueVisual)return;window.__estoqueVisual=true;
if(typeof SCREENS!=='object'||typeof S==='undefined')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N=v=>(+v||0).toLocaleString('pt-BR');
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
/* ═════════ §1 ═════════ */
const NV=window.NV=window.NV||{aberto:{},por:{}};
NV.em=(rota,f)=>{NV.por[rota]=f};
NV.num=t=>{const m=/(−|-)?\s*(?:R\$\s*)?(−|-)?\s*(\d[\d.]*(?:,\d+)?)/.exec(String(t||''));return m?(m[1]||m[2]?-1:1)*+m[3].replace(/\./g,'').replace(',','.'):0};
/* uma parte que abre com um clique e lembra se estava aberta */
NV.parte=(id,titulo,els)=>{els=els.filter(Boolean);if(!els.length)return null;const d=document.createElement('details');d.className='nvd';d.id='nvd-'+id;d.open=!!NV.aberto[id];d.innerHTML=`<summary>${titulo}</summary><div></div>`;els.forEach(e=>d.lastChild.append(e));d.addEventListener('toggle',()=>{NV.aberto[id]=d.open});return d};
NV.bloco=(t,el)=>{const d=document.createElement('div');d.className='nvx';d.innerHTML=`<b>${t}</b>`;d.append(el);return d};
/* barra dividida: [{n:nome, v:valor, c:cor, ir:função}] — a largura é o valor; o texto diz o número */
NV.faixa=(titulo,total,ps)=>`<div class="nvf"><div class="t"><span>${titulo}</span><b>${N(total)}</b></div><div class="b" aria-hidden="true">${ps.filter(p=>p.v>0).map(p=>`<i style="flex:${p.v} 0 0;background:${p.c}"></i>`).join('')}</div><div class="l">${ps.map(p=>`<button type="button" onclick="${p.ir}"><i style="background:${p.c}"></i>${p.n} <b>${N(p.v)}</b></button>`).join('')}</div></div>`;
NV.passa=()=>{const k=T(()=>route().k,'');const f=NV.por[k];if(f)T(()=>f(document.getElementById('main'),T(()=>route().arg,'')));if(document.documentElement.dataset.nv)T(NV.cores)};
/* botões amarelos, marrons, verdes e ciano de telas antigas: uma cor só (o principal cheio, os outros claros). Vermelho continua: é perigo */
const VELHAS=/#ffc107|255, 193, 7|170, 78, 1\b|22, 118, 73|#0dcaf0|13, 202, 240|#198754|25, 135, 84|#fd7e14|253, 126, 20|#6f42c1|111, 66, 193/i;
NV.cores=()=>document.querySelectorAll('#main :is(button,a):is(.btn-soft,.btn-apple):not(.danger):not(.active)').forEach(b=>{const st=b.getAttribute('style')||'';if(!b.dataset.nvc&&!VELHAS.test(st)){if(b.classList.contains('btn-soft')&&b.style.getPropertyPriority('color'))b.style.removeProperty('color');return}
  if(b.dataset.nvc&&/#4056e9|64, 86, 233|--nvl/.test(st)&&/color: ?(var\(--nvt|rgb\(255, 255, 255|#fff)/.test(st))return;
  const pri=b.dataset.nvc?b.dataset.nvc==='1':/background/i.test(st)&&(b.classList.contains('btn-apple')||/^\+/.test(b.textContent.trim()));b.dataset.nvc=pri?'1':'0';
  b.style.setProperty('background',pri?'#4056e9':'var(--nvl)','important');b.style.setProperty('color',pri?'#fff':'var(--nvt)','important')});
T(()=>{const f=window.renderMain;const w=function(){const r=f.apply(this,arguments);NV.passa();setTimeout(NV.passa,280);clearTimeout(NV.t);NV.t=setTimeout(NV.passa,1100);return r};Object.assign(w,f);window.renderMain=w});
window.addEventListener('hashchange',()=>setTimeout(NV.passa,340));
const M='html[data-nv] #main';
const css=document.createElement('style');css.textContent=`
${M} .nvh .btn-apple{margin-top:20px}
${M} .nvf~.nvf{margin-top:24px}${M} .nvf .t{display:flex;justify-content:space-between;align-items:baseline;gap:12px;font-size:14px;color:#c3c3cc}${M} .nvf .t b{font-size:22px;font-weight:600;color:#ededf3;letter-spacing:-.02em}
${M} .nvf .b{display:flex;gap:3px;height:22px;margin:8px 0 6px}${M} .nvf .b i{border-radius:5px;min-width:4px}
${M} .nvf .l{display:flex;flex-wrap:wrap;gap:2px 6px;margin-left:-8px}${M} .nvf .l button{border:0;background:none;color:#c3c3cc;font:inherit;font-size:13.5px;padding:5px 8px;border-radius:10px;min-height:32px}${M} .nvf .l button:hover{background:rgba(255,255,255,.09)}${M} .nvf .l i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:7px}${M} .nvf .l b{color:#ededf3;font-weight:600}
${M} .nvr{display:grid;gap:9px}${M} .nvr>div{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:3px 14px;font-size:14px;color:#c3c3cc}${M} .nvr>div>span{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}${M} .nvr b{color:#ededf3;font-weight:600}${M} .nvr i{grid-column:1/-1;height:8px;border-radius:4px;background:#7f90ff}${M} .nvr .ou i{background:#77778f}
${M} .nvx{font-size:14px;color:var(--nvm);padding:12px 0;border-top:1px solid var(--nvb)}${M} .nvx:first-child{border-top:0;padding-top:0}${M} .nvx>b{display:block;color:var(--nvi);font-weight:600;margin-bottom:2px}${M} .nvx>*{font-size:14px!important}${M} .nvx .card{border:0;padding:0!important;margin:0!important;background:none;box-shadow:none}
${M} .nvc>.card{padding:22px!important}${M} .nvc .sub:first-child{font-size:14px!important;font-weight:500;letter-spacing:0;color:var(--nvm)}
${M} #fi_falta{border-left:1px solid var(--nvb)!important}${M} #fi_falta td .btn-apple{background:var(--nvl);color:var(--nvt);white-space:nowrap}${M} #fi_falta td .btn-apple:hover{background:var(--nv);color:#fff}
${M} .card>details.nvd{border:0;margin-top:12px;border-top:1px solid var(--nvb);border-radius:0;background:none}${M} .card>details.nvd>summary{padding:14px 4px 4px;font-size:14.5px}${M} .card>details.nvd>div{padding:12px 4px 0}${M} details.nvd+.card{margin-top:20px}
${M} .nv-ent th{white-space:normal}${M} .nv-ent :is(td,th){padding-left:9px;padding-right:9px}${M} .nv-ent{min-width:0!important;width:100%!important;table-layout:auto}${M} .nv-ent td:nth-child(4),${M} .nv-ent td:nth-child(4) :is(div,b,a){white-space:normal;overflow-wrap:anywhere}${M} .nv-ent td:nth-child(4){min-width:230px;max-width:340px}${M} .nv-ent td:nth-child(4)>b{display:block}
${M} .btn-soft.danger{color:var(--nvr)!important}${M} #v160-fb{color:var(--nvt)!important}
${M}>.row>.col-lg-4:only-child{width:100%}
`;document.head.appendChild(css);
/* ═════════ §2 Painel Geral ═════════ */
const COR={azul:'#7f90ff',cinza:'#77778f',claro:'#b9c1ff',rosa:'#ff7d93',verde:'#6fd6a6'};
/* as explicações só saem dos cartões depois que o v265 terminou de escrever o valor neles (ele lê o texto do próprio cartão) */
function explica(main){
  const cartoes=[...main.querySelectorAll('.row')].find(r=>r.querySelector('a.card .v265u'));if(!cartoes||main.querySelector('#nvd-est'))return;
  const f=main.querySelector('#v167_falta'),exp=[],tb=[...main.querySelectorAll('table.tbl')].find(t=>/^\s*INVENT/i.test(T(()=>t.tHead.rows[0].cells[0].textContent,'')));
  cartoes.classList.add('nvc');cartoes.querySelectorAll('a.card').forEach(k=>{const s=k.lastElementChild,t=k.firstElementChild.textContent.trim();if(s&&s!==k.firstElementChild&&s.classList.contains('sub'))exp.push(NV.bloco(E(t.charAt(0)+t.slice(1).toLowerCase()),s))});
  const nosso=main.querySelector('.af-epk'),ponte=main.querySelector('.card.v161-sp'),leg=[...main.children].find(e=>e.querySelector(':scope>details.card')),nota=tb&&tb.closest('.card').querySelector(':scope>.sub.mt-2');
  if(nosso)exp.unshift(NV.bloco('Nosso estoque e o de terceiros',nosso));if(ponte)exp.push(NV.bloco('A conta do sem propósito',ponte));if(nota)exp.push(NV.bloco('A tabela por inventário',nota));if(f){f.hidden=false;exp.push(NV.bloco('O que falta comprar',f))}
  const d=NV.parte('est','Como estes números se formam',[...exp,leg]);if(d)main.append(d);
  main.querySelectorAll('.row>.col-lg-4').forEach(x=>{if(!x.textContent.trim()&&!x.querySelector('svg,img,canvas'))x.remove()})}
NV.em('epainel',main=>{
  if(!main)return;if(main.querySelector('#nvest')){explica(main);return}
  const f=main.querySelector('#v167_falta');
  const tb=[...main.querySelectorAll('table.tbl')].find(t=>/^\s*INVENT/i.test(T(()=>t.tHead.rows[0].cells[0].textContent,'')));if(!tb)return;
  const cab=[...tb.tHead.rows[0].cells].map(c=>c.textContent.replace(/^[^\p{L}]+/u,'').trim().toLowerCase()),tot=[...tb.tBodies[0].rows,...(tb.tFoot?tb.tFoot.rows:[])].find(r=>/^\s*total/i.test(r.cells[0].textContent));if(!tot)return;
  const c=re=>{const i=cab.findIndex(x=>re.test(x));return i<0?null:NV.num(tot.cells[i].textContent)};
  const v={tot:c(/^total/),liv:c(/^livre/),sep:c(/^separado/),nao:c(/^não à venda/),ped:c(/^propostas pedem/),cob:c(/^o livre cobre/),agu:c(/^aguardando/),com:c(/^a comprar/)};
  if(Object.values(v).some(x=>x==null)||v.tot!==v.liv+v.sep+v.nao)return;
  const n=f?+f.dataset.n:0,custo=f?+f.dataset.custo:0,a=f&&f.querySelector('a.btn-apple'),dif=Math.round((v.cob+v.agu+v.com-v.ped)*100)/100;
  const h=document.createElement('div');h.id='nvest';h.className='nvh';
  h.innerHTML=`<div><h2>${v.com?`Falta comprar ${N(v.com)} unidades`:'Nada a comprar agora'}</h2><p>${v.com?`Para ${N(n)} ${n===1?'obra ou venda':'obras e vendas'}, ao custo de ${R(custo)}.`:'O estoque livre cobre o que as propostas pedem.'}</p></div>
   <div>${NV.faixa('As propostas pedem',v.ped,[{n:'O livre cobre',v:v.cob,c:COR.verde,ir:"S.ocTab='obra';location.hash='#/obrascompras'"},{n:'A chegar',v:v.agu,c:COR.claro,ir:"location.hash='#/areceber'"},{n:'A comprar',v:v.com,c:COR.rosa,ir:"location.hash='#/cotacoes'"}])}${dif>0?`<p style="font-size:13px;margin:2px 0 0">A compra sobe ${N(dif)} para fechar peças inteiras.</p>`:''}
   ${NV.faixa('Temos no estoque',v.tot,[{n:'Livre',v:v.liv,c:COR.azul,ir:"S.estSit='livre';S.estCat=null;location.hash='#/estoque'"},{n:'Separado',v:v.sep,c:COR.claro,ir:"S.estSit='alocado';S.estCat=null;location.hash='#/estoque'"},{n:'Não à venda',v:v.nao,c:COR.cinza,ir:"location.hash='#/travado'"}])}</div>`;
  if(a)h.firstElementChild.append(a);
  (f||[...main.querySelectorAll('.row')].find(r=>r.querySelector('a.card.h-100'))||tb.closest('.card')).before(h);if(f)f.hidden=true;
  explica(main)});
/* ═════════ §3 Cotações ═════════ */
NV.em('cotacoes',main=>{
  const f=main&&main.querySelector('#fi_falta');if(!f||main.querySelector('#nvcot'))return;
  const ls=[...f.querySelectorAll('tbody tr')].filter(r=>r.cells.length>4).map(r=>({n:T(()=>r.cells[0].firstChild.textContent,'').trim()||r.cells[0].innerText.split('\n')[0],v:NV.num(r.cells[4].textContent)}));
  const n=+f.dataset.n,un=+f.dataset.un,custo=+f.dataset.custo;if(!n||ls.length!==n||Math.abs(ls.reduce((a,x)=>a+x.v,0)-custo)>0.05*n)return;
  const s=[...ls].sort((a,b)=>b.v-a.v),top=s.slice(0,4),res=Math.round((custo-top.reduce((a,x)=>a+x.v,0))*100)/100,L=[...top,...(n>4?[{n:`As outras ${N(n-4)}`,v:res,o:1}]:[])],mx=Math.max(1,...L.map(x=>x.v));
  const h=document.createElement('div');h.id='nvcot';h.className='nvh';
  h.innerHTML=`<div><h2>${N(n)} ${n===1?'obra ou venda espera':'obras e vendas esperam'} compra</h2><p>${N(un)} unidades, ao custo de ${R(custo)}.</p></div><div class="nvr">${L.map(x=>`<div class="${x.o?'ou':''}"><span>${E(x.n)}</span><b>${R(x.v)}</b><i style="width:${Math.max(1,x.v/mx*100).toFixed(1)}%"></i></div>`).join('')}</div>`;
  f.before(h)});
NV.em('baixas',main=>{const c=[...(main?main.querySelectorAll('.card.stat'):[])].find(x=>/custo total perdido/i.test(x.textContent));if(c&&main.querySelectorAll('.card').length>3)c.remove()});   /* o mesmo cartão estava duas vezes na tela */
/* ═════════ §4 Entradas: quatro filtros à vista, os outros em "Mais filtros" ═════════ */
NV.em('entradas',main=>{
  if(!main||main.querySelector('#nvd-entf'))return;
  const card=[...main.querySelectorAll('.card')].find(c=>c.querySelector(':scope>.row label'));if(!card)return;
  T(()=>main.querySelector(':scope>.card>.tblwrap>table').classList.add('nv-ent'));
  const cols=[...card.querySelectorAll(':scope>.row>div')],nome=c=>T(()=>c.querySelector('label').textContent.trim().toUpperCase(),'');
  const fica=/^(PRODUTO|SÉRIE|STATUS|LOCALIZAÇÃO)$/,mais=cols.filter(c=>nome(c)&&!fica.test(nome(c)));if(mais.length<4)return;
  const cheio=mais.some(c=>{const i=c.querySelector('input,select');return i&&i.value&&!/^(selecione|proposta\.\.\.)$/i.test(i.value)&&!(i.tagName==='SELECT'&&i.selectedIndex<=0)});
  const row=document.createElement('div');row.className='row g-2';row.append(...mais);
  const resto=[...card.children].filter(x=>x!==card.querySelector(':scope>.row'));
  if(cheio)NV.aberto.entf=true;
  const d=NV.parte('entf','Mais filtros',[row,...resto]);card.append(d);
  /* os números: a conta de cima fica; status e valores vão para uma parte que abre */
  const chips=[...main.children].filter(e=>e.classList.contains('card')&&e!==card&&(/^\s*Livre\s*\d/.test(e.textContent)||/Valor em estoque/.test(e.textContent)));
  const p=NV.parte('entn','Quanto vale e em que situação está',chips);if(p)card.before(p)});
})();
