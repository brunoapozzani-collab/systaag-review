/* v382 · MENUS CURTOS (Bruno, 26/12/2026: "Go" na maquete "SYSTAAG shorter menus")
   Operação, TAAG Care e Estoque tinham 16 itens cada; agora são 6. Nenhuma tela sumiu: as que andam juntas dividem um item e viram abas no alto.
   Os links de verdade continuam no #subnav, escondidos: permissão, contador e guia seguem lendo os mesmos. Aqui só se desenha por cima.
   Um link novo que não esteja em nenhum grupo continua aparecendo no menu, no fim. */
(()=>{if(window.__menusCurtos)return;window.__menusCurtos=true;
const T=(f,d)=>{try{return f()}catch(e){return d}},H=document.documentElement;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const G={
ope:[
 ['Painel',[['copainel','Painel'],['relobra','Relatórios']]],
 ['Obras',[['obras','Lista'],['planejamento','Planejamento'],['cronogramas','Cronogramas'],['execucao','Execução']]],
 ['Agenda',[['agendaobras','Agenda de obras'],['programacao','Programação da equipe']]],
 ['Para resolver',[['pendencias','Pendências'],['opeatividades','Atividades'],['aprovacoes','Aprovações']]],
 ['Meu dia',[['meudia','Meu dia']]],
 ['Equipe e frota',[['equipes','Equipes'],['frota','Frota'],['comunicados','Comunicados'],['ajuda','Manual / Ajuda']]]],
pos:[
 ['Visão geral',[['posvisao','Visão geral'],['posdash','Dashboard de Atendimento'],['posgerencial','Relatórios gerenciais'],['posresultado','Resultado']]],
 ['Pedidos',[['chamados','Chamados'],['pospropostas','Propostas AT e Planos'],['posandamento','Andamento']]],
 ['Agenda',[['posatend','Agendamento'],['poscrono','Cronograma semanal']]],
 ['Em campo',[['posfield','Field Service'],['posrelos','Relatórios']]],
 ['Clientes',[['poscarteira','Carteira'],['posobras','Obras finalizadas']]],
 ['Ajustes',[['posusuarios','Usuários e técnicos'],['posconfat','Conferência AT'],['poscentral','Conferência Central']]]],
est:[
 ['Painel Geral',[['epainel','Painel Geral']]],
 ['O que temos',[['estoque','Por lugar'],['entradas','Por unidade'],['travado','Travado'],['cortarrolo','Cortar rolo']]],
 ['Comprar',[['obrascompras','O que falta por obra'],['cotacoes','Cotações'],['reposicao','Reposição']]],
 ['Receber',[['areceber','A chegar'],['conferencia','Conferência']]],
 ['Enviar',[['separacao','Separação'],['montagens','Montagem'],['saidas','Saídas']]],
 ['Consertos e perdas',[['rma','RMA'],['manutencao','Manutenção'],['baixas','Baixas']]]]};
/* ficha de um registro → o item de onde ela veio */
const FICHA={cotacao:'cotacoes',darentrada:'areceber',ocprop:'obrascompras',lugar:'estoque',celula:'estoque',unidade:'estoque',apontamento:'obras',fpvos:'chamados'};
const ONDE={};Object.keys(G).forEach(d=>G[d].forEach((g,i)=>g[1].forEach(x=>{ONDE[x[0]]={d,i,g:g[0],aba:x[1],n:g[1].length}})));
const chave=a=>(a.getAttribute('href')||'').replace(/^#\//,'').split(/[/?]/)[0];
const num=a=>{const c=a.querySelector('.cnt');return c?+c.textContent.replace(/\D/g,'')||0:0};
const fmt=n=>n.toLocaleString('pt-BR');
const lay=document.querySelector('.layout'),main=document.getElementById('main'),bar=document.createElement('div');bar.id='mcBarra';bar.className='no-print';bar.hidden=true;lay.insertBefore(bar,main);

let ult='';
function limpa(sn){delete H.dataset.mc;bar.hidden=true;ult='';sn.classList.remove('mc');sn.querySelectorAll('.mc-g').forEach(e=>e.remove());sn.querySelectorAll('.mc-o').forEach(e=>e.classList.remove('mc-o'))}
function desenha(){
  const sn=document.getElementById('subnav');if(!sn)return;
  const k0=T(()=>route().k,''),reais=[...sn.querySelectorAll('a[href^="#/"]:not(.mc-g)')];
  const conta={};reais.forEach(a=>{const o=ONDE[chave(a)];if(o)conta[o.d]=(conta[o.d]||0)+1});
  const d=T(()=>S.__dept,'');
  if(!G[d]||!conta[d]){if(H.dataset.mc)limpa(sn);return}
  const pode={};reais.forEach(a=>{const k=chave(a);if(ONDE[k]&&ONDE[k].d===d){a.classList.add('mc-o');if(a.style.display!=='none'&&!pode[k]&&T(()=>UQ.nivel(k)>=1,true))pode[k]=a}});
  const on=reais.find(a=>a.classList.contains('on')&&ONDE[chave(a)]),k=ONDE[k0]?k0:FICHA[k0]||(on?chave(on):'');
  const vis=G[d].map(g=>[g[0],g[1].filter(x=>pode[x[0]])]).filter(g=>g[1].length);
  const oc=x=>{const o=pode[x].getAttribute('onclick');return o?` onclick="${E(o)}"`:''};
  const menu=vis.map(g=>{const at=g[1].some(x=>x[0]===k),n=g[1].reduce((s,x)=>s+num(pode[x[0]]),0);
    const de=g[1].filter(x=>num(pode[x[0]])).map(x=>x[1]+' '+fmt(num(pode[x[0]]))).join(' + ');
    return `<a href="#/${g[1][0][0]}"${oc(g[1][0][0])} class="mc-g${at?' on':''}"${at?' aria-current="true"':''}>${E(g[0])}${n?`<span class="cnt" title="${E(de)}">${fmt(n)}</span>`:''}</a>`}).join('');
  const g=vis.find(x=>x[1].some(y=>y[0]===k)),abas=g&&g[1].length>1&&ONDE[k0]?g[1].map(x=>`<a href="#/${x[0]}"${oc(x[0])} class="mc-a${x[0]===k?' on':''}"${x[0]===k?' aria-current="page"':''}>${E(x[1])}${num(pode[x[0]])?`<span class="cnt">${fmt(num(pode[x[0]]))}</span>`:''}</a>`).join(''):'';
  const novo=menu+'|'+abas;
  sn.classList.add('mc');H.dataset.mc=d;
  if(novo===ult&&sn.querySelector('.mc-g'))return;
  const foco=T(()=>document.activeElement.closest('.mc-g,.mc-a').getAttribute('href'),null),emAba=T(()=>!!document.activeElement.closest('.mc-a'),false);
  ult=novo;sn.querySelectorAll('.mc-g').forEach(e=>e.remove());
  const h=sn.querySelector('h6');if(h)h.insertAdjacentHTML('afterend',menu);else sn.insertAdjacentHTML('afterbegin',menu);
  bar.innerHTML=`<nav class="mc-fone" aria-label="Menu do departamento">${menu}</nav>`+(abas?`<nav class="mc-abas" aria-label="Telas de ${E(g[0])}">${abas}</nav>`:'');
  bar.classList.toggle('so-fone',!abas);bar.hidden=false;
  bar.querySelectorAll('.on').forEach(e=>{const p=e.parentElement;p.scrollLeft=e.offsetLeft+e.offsetWidth<p.clientWidth?0:e.offsetLeft-p.clientWidth/2+e.offsetWidth/2});
  if(foco){const e=[...(emAba?bar.querySelectorAll('.mc-a'):sn.querySelectorAll('.mc-g'))].find(x=>x.getAttribute('href')===foco);if(e)e.focus({preventScroll:true})}
}
const sn0=document.getElementById('subnav'),op={childList:true,subtree:true,attributes:true,attributeFilter:['style','class','href']};
const ob=new MutationObserver(()=>roda());
function roda(){T(desenha);ob.takeRecords()}
ob.observe(sn0,op);window.addEventListener('hashchange',()=>setTimeout(roda,0));

/* o guia aponta para "#subnav a[href=…]": o link real está escondido, então o contorno vai para a aba (se ela já está à vista) ou para o item do menu */
const vivo=e=>!!e&&e.getClientRects().length>0;
window.MENUCURTO={G,ONDE,desenha:roda,no(a){if(!a||!a.classList||!a.classList.contains('mc-o'))return a;const k=chave(a),o=ONDE[k];if(!o)return a;
  const aba=[...bar.querySelectorAll('.mc-a')].find(x=>chave(x)===k);if(vivo(aba))return aba;
  const item=r=>[...r.querySelectorAll('.mc-g')].find(x=>{const y=ONDE[chave(x)];return y&&y.d===o.d&&y.i===o.i});
  const i=item(sn0);if(vivo(i))return i;const f=item(bar);return vivo(f)?f:a}};

/* Aprender fazendo: o caminho escrito em cada passo é o do menu novo */
const NOME={'Operação':'ope','TAAG Care':'pos','Pós-venda':'pos','Estoque':'est','Estoque & Obras':'est'};
const ANTIGO={ope:{'Obras e clientes':'obras'},pos:{'Propostas AT':'pospropostas','Visão de andamento':'posandamento','Resultado da TAAG Care':'posresultado','Resultado do Pós-venda':'posresultado'},est:{'Obras & Compras':'obrascompras','Entradas':'entradas','Estoque':'estoque','Estoque Travado':'travado','Cortar Rolo':'cortarrolo'}};
Object.keys(ONDE).forEach(k=>{const o=ONDE[k];ANTIGO[o.d][o.aba]=ANTIGO[o.d][o.aba]||k});
const cam=k=>{const o=ONDE[k];return o.n>1?o.g+' › '+o.aba:o.g};
const clique=k=>{const o=ONDE[k],p=G[o.d][o.i][1][0][0]===k;return o.n>1&&!p?`clique em “${o.g}” e, no alto da tela, na aba “${o.aba}”`:`clique em “${o.g}”`};
function guia(){(window.GUIA_CAPS||[]).forEach(c=>(c.passos||[]).forEach(p=>{if(p.__mc)return;p.__mc=1;
  if(p.menu){const s=p.menu.split(' › '),d=NOME[s[0].replace(/ \(menu da esquerda\)$/,'')];if(d){if(d==='pos'&&s[1]==='Operação')s.splice(1,1);const k=ANTIGO[d][s[1]];if(k){s[1]=cam(k);p.menu=s.join(' › ')}}}
  if(p.faca)p.faca=p.faca.replace(/No menu (da esquerda, clique em “TAAG Care” e depois em|da TAAG Care, clique em|da TAAG Care, abra “Mais” e clique em|da TAAG Care, abra “Mais”, clique em|do Pós-venda, clique em|do Estoque, abra) “([^”]+)”/,(t,m,n)=>{const d=/Estoque/.test(m)?'est':'pos',k=ANTIGO[d][n];return k?`No menu ${d==='est'?'do Estoque':'da TAAG Care'}, ${clique(k)}`:t}).replace(/na aba “Resultado” e veja/,'na aba “Resultado”. Veja')}))}
T(guia);[1500,5000].forEach(t=>setTimeout(()=>T(guia),t));

const st=document.createElement('style');st.id='v382-css';st.textContent=`
#subnav.mc>.mc-o,#subnav.mc>h6:not(:first-child),#subnav.mc>.pos-passo{display:none!important}
#mcBarra[hidden]{display:none!important}
html[data-mc] .layout{display:grid;grid-template-columns:auto auto minmax(0,1fr);grid-template-rows:auto 1fr}
html[data-mc] .layout>#rail{grid-area:1/1/3/2}html[data-mc] .layout>#subnav{grid-area:1/2/3/3}html[data-mc] .layout>#mcBarra{grid-area:1/3/2/4}html[data-mc] .layout>#main{grid-area:2/3/3/4}
html[data-mc] #subnav.mc a.mc-g{min-height:44px;font-size:15px}
#mcBarra{padding:20px 32px 0;min-width:0}#mcBarra nav{position:relative;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none}#mcBarra nav::-webkit-scrollbar{display:none}
#mcBarra .mc-fone{display:none}html[data-mc] #mcBarra:not(.so-fone)+#main{padding-top:20px}#mcBarra.so-fone{display:none}
#mcBarra a{display:inline-flex;align-items:center;gap:8px;flex:none;min-height:40px;padding:0 18px;border-radius:20px;font-size:14px;font-weight:600;text-decoration:none;white-space:nowrap;background:#e8eafc;color:#3b4bc8;transition:background .15s}
#mcBarra a:hover{background:#dcdffa}#mcBarra .mc-abas a.on{background:#171721;color:#ededf3}
#mcBarra a:focus-visible{outline:3px solid #8f9bff;outline-offset:-3px}#mcBarra .cnt{font-size:12px;font-weight:600;opacity:.85}
html[data-theme=dark] #mcBarra a{background:#22222f;color:#b9c1ff}html[data-theme=dark] #mcBarra a:hover{background:#2c2c3d}html[data-theme=dark] #mcBarra .mc-abas a.on{background:#ededf3;color:#171721}
@media(max-width:900px){#mcBarra,#mcBarra.so-fone{display:block;padding:14px 16px 0}#mcBarra .mc-fone{display:flex}#mcBarra .mc-abas{margin-top:8px}
#mcBarra a{min-height:44px;padding:0 15px}#mcBarra .mc-fone a{background:none;color:var(--tx);font-weight:500}#mcBarra .mc-fone a.on{background:#5266eb;color:#fff}html[data-theme=dark] #mcBarra .mc-fone a.on{background:#4a5bd8;color:#fff}
}
html[data-mc=est] #main .tabs:has(>button[onclick*="#/epainel"]){display:none}
html #main #fpv_erro .sub a{color:inherit!important;text-decoration:underline}
@media print{#mcBarra{display:none!important}}@media(prefers-reduced-motion:reduce){#mcBarra a{transition:none}}`;document.head.appendChild(st);
roda();
})();
