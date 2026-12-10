/* =====================================================================================================
   v300 · BASE ORGANIZADA (Bruno, 10/12/2026)
   O pedido: a Base estava caótica — 21 itens soltos, achar um cliente e a história dele exigia 4 telas,
   e "como ele chegou até nós" não aparecia em lugar nenhum.
   Decisões do Bruno (10/12):
     · uma porta só para o cliente: "Encontrar cliente" → a FICHA do cliente (lê primeiro; editar só pelo botão Editar);
     · os outros itens da Base em grupos que fecham;
     · os avisos da árvore saem da tela de clientes e vão para "Pendências de dados";
     · cliente sem parceiro/origem aparece como "não informado" (a equipe completa);
     · nada é copiado: a ficha lê os mesmos registros (clientes, obras, propostas, negociações, historico_cliente, parceiros).
   Os endereços antigos (#/dbclientes, #/dbhistorico, #/dbnegociacoes…) continuam funcionando.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v300b)return;window.__v300b=true;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object'||!Array.isArray(window.NAV||NAV))return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
const N0=v=>(+v||0).toLocaleString('pt-BR');
const R$=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const nz=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const nomeBase=s=>nz(s).replace(/^[a-z0-9]{1,6}\s*-\s*/,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const brD=iso=>{const m=String(iso||'').match(/^(\d{4})-(\d{2})-(\d{2})(?:T(\d{2}):(\d{2}))?/);return m?m[3]+'/'+m[2]+'/'+m[1]+(m[4]?' '+m[4]+':'+m[5]:''):(iso?String(iso):'')};
const db=()=>S.db;
const A=t=>Array.isArray(db()[t])?db()[t]:[];

/* ═════════════ 1. o menu da Base em grupos ═════════════ */
const GRUPOS=[
  ['clientes','Clientes',['dbficha','dbclientes','dbnegociacoes','dbhistorico']],
  ['pessoas','Pessoas & parceiros',['dbpessoas','equipe','dbparceiros','fornecedores']],
  ['crm','CRM',['dbcrm','dbenvio','dbfocal']],
  ['catalogo','Catálogo',['dbprodutos','dbservicos']],
  ['empresa','Empresa & regras',['dbfiliais','dblocais','dblistas','parametros','dbfinlanc']],
  ['conferir','Conferir & ferramentas',['dbpendencias','dbmestra','dbmapa','dbexportar','dblixeira']]
];
const NOVOS={dbficha:'Encontrar cliente',dbpendencias:'Pendências de dados'};
T(()=>{
  const bd=NAV.find(s=>s.id==='bd');if(!bd)return;
  Object.keys(NOVOS).forEach(k=>{SEC_OF[k]='bd';LABEL[k]=NOVOS[k];if(window.OWNER&&!OWNER[k])OWNER[k]=OWNER.dbclientes||'com'});
  if(!bd.items.some(([k])=>k==='dbficha'))bd.items.unshift(['dbficha','Encontrar cliente']);
  if(!bd.items.some(([k])=>k==='dbpendencias'))bd.items.push(['dbpendencias','Pendências de dados']);
},null);
const fechado=g=>T(()=>localStorage.getItem('v300.g.'+g)==='1',false);
window.V300={toggle(g){T(()=>localStorage.setItem('v300.g.'+g,fechado(g)?'0':'1'),null);T(()=>renderNav(),null)}};
function agrupa(){
  const k=T(()=>route().k,'');if(T(()=>SEC_OF[k],'')!=='bd')return;
  const sn=document.getElementById('subnav');if(!sn||sn.dataset.v300===k+'|'+sn.children.length)return;
  const links=[...sn.querySelectorAll(':scope > a[href^="#/"]')];if(!links.length)return;
  const byK={};links.forEach(a=>{byK[a.getAttribute('href').slice(2).split('/')[0]]=a});
  T(()=>{const a=byK.dbpendencias;if(!a||a.querySelector('.cnt'))return;const n=(T(()=>pendencias().n,0)||0)+duplicados().length;if(n)a.insertAdjacentHTML('beforeend','<span class="cnt">'+N0(n)+'</span>')},null);
  const usados=new Set();const frag=document.createDocumentFragment();
  const h6=sn.querySelector(':scope > h6');if(h6)frag.appendChild(h6);
  const extras=links.filter(a=>!GRUPOS.some(g=>g[2].includes(a.getAttribute('href').slice(2).split('/')[0])));
  GRUPOS.forEach(([id,nome,keys],gi)=>{
    const as=keys.map(x=>byK[x]).filter(Boolean);if(gi===GRUPOS.length-1)extras.forEach(a=>as.push(a));
    if(!as.length)return;
    const visiveis=as.filter(a=>a.style.display!=='none');
    const ativo=as.some(a=>a.classList.contains('on'));const fec=fechado(id)&&!ativo;
    const hd=document.createElement('div');hd.className='v300-g';hd.setAttribute('role','button');hd.tabIndex=0;
    hd.style.cssText='display:'+(visiveis.length?'flex':'none')+';justify-content:space-between;align-items:center;cursor:pointer;font-size:10px;letter-spacing:.06em;font-weight:700;padding:10px 10px 4px;color:var(--mut,#888);text-transform:uppercase;user-select:none';
    hd.innerHTML='<span>'+E(nome)+'</span><i class="bi '+(fec?'bi-chevron-right':'bi-chevron-down')+'" style="font-size:10px"></i>';
    hd.onclick=()=>V300.toggle(id);hd.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();V300.toggle(id)}};
    frag.appendChild(hd);
    as.forEach(a=>{usados.add(a);if(fec)a.style.display='none';frag.appendChild(a)});
  });
  /* tudo que não é link de tela (pílulas, notas) fica no fim, como estava */
  [...sn.childNodes].forEach(n=>{if(!usados.has(n))frag.appendChild(n)});
  sn.innerHTML='';sn.appendChild(frag);sn.dataset.v300=k+'|'+sn.children.length;
}
T(()=>{const _rn=window.renderNav;if(typeof _rn!=='function'||_rn.__v300)return;
  const W=function(){const r=_rn.apply(this,arguments);T(agrupa,null);return r};W.__v300=true;window.renderNav=W;
  try{renderNav=W}catch(e){}},null);

/* ═════════════ 2. consultas de um cliente (uma fonte: a Base) ═════════════ */
function obrasDe(c){return A('obras').filter(o=>o.cliente_id===c.id)}
function propostasDe(c){const ob=new Set(obrasDe(c).map(o=>o.id));return A('propostas').filter(p=>p.cliente_id===c.id||(p.obra_id&&ob.has(p.obra_id)))}
function negsDe(c){return A('negociacoes').filter(n=>n.cliente_id===c.id)}
function nomesDe(c){return [c.nome,...(Array.isArray(c.aliases)?c.aliases:String(c.aliases||'').split(','))].map(nz).filter(Boolean)}
function histDe(c){const negs=new Set(negsDe(c).map(n=>n.id));const nm=new Set(nomesDe(c));
  return A('historico_cliente').filter(e=>e.cli===c.id||(e.neg_id&&negs.has(e.neg_id))||(e.cliente_nome&&nm.has(nz(e.cliente_nome))))
    .sort((a,b)=>String(b.quando||'').localeCompare(String(a.quando||'')))}
function parceiroNome(id){const p=A('parceiros').find(x=>x.id===id);return p?p.nome:''}
function comoChegou(c){
  const by=new Map();const add=(nome,papel,extra)=>{nome=String(nome||'').trim();if(!nome)return;const k=nz(nome);
    if(!by.has(k))by.set(k,{nome,papeis:[],extra:''});const x=by.get(k);
    String(papel||'').split('·').map(t=>t.trim()).filter(Boolean).forEach(t=>{if(!x.papeis.includes(t))x.papeis.push(t)});if(extra&&!x.extra)x.extra=extra};
  (Array.isArray(c.parceiros)?c.parceiros:[]).forEach(p=>add(parceiroNome(p.id)||p.nome,String(p.papeis||'parceiro').split('·').slice(0,2).join('·'),p.rt!=null&&p.rt!==''?'RT '+N0(p.rt)+'%':''));
  if(c.arquiteto)add(c.arquiteto,'arquiteto','');
  negsDe(c).forEach(n=>{const f=n.fontes||{};add(f.indicador,'indicador','');add(f.arquitetura,'arquitetura','');add(f.gerenciadora,'gerenciadora','')});
  return [...by.values()].map(x=>({nome:x.nome,papel:x.papeis.join(' · '),extra:x.extra}))}
function consultoresDe(c){const s=new Set();negsDe(c).forEach(n=>{if(n.consultor)s.add(String(n.consultor))});propostasDe(c).forEach(p=>(Array.isArray(p.consultores)?p.consultores:[]).forEach(x=>s.add(String(x))));
  const nomeEquipe=x=>T(()=>typeof negCons==='function'?(negCons({consultor:x})||x):x,x);
  const vis=new Map();[...s].map(x=>String(nomeEquipe(x)||'').trim()).filter(Boolean).forEach(x=>{const k=nz(x);if(!vis.has(k))vis.set(k,x)});return [...vis.values()]}
function gemeos(c){const k=nomeBase(c.nome);if(!k)return[];const tk=k.split(' ').filter(t=>t.length>2);
  return A('clientes').filter(x=>{if(x.id===c.id)return false;const o=nomeBase(x.nome);if(!o)return false;if(o===k)return true;
    if(tk.length<2)return false;const to=o.split(' ').filter(t=>t.length>2);if(to.length<2)return false;
    const [a,b]=tk.length<=to.length?[tk,to]:[to,tk];return a.every(t=>b.includes(t))})}
let _dupCache=null,_dupDb=null;
function duplicados(){if(_dupCache&&_dupDb===S.db&&_dupCache.n===A('clientes').length)return _dupCache.g;
  const by={};A('clientes').forEach(c=>{const k=nomeBase(c.nome);if(k)(by[k]=by[k]||[]).push(c)});
  const g=Object.values(by).filter(a=>a.length>1);_dupCache={g,n:A('clientes').length};_dupDb=S.db;return g}
const ESTADO={rascunho:'rascunho',enviada:'enviada',alternativa:'alternativa',aprovada_cliente:'aprovada',vendida:'vendida',em_obra:'em obra',concluida:'concluída',perdida:'perdida'};
const COR={vendida:'#198754',em_obra:'#0d6efd',concluida:'#6c757d',aprovada_cliente:'#198754',perdida:'#dc3545',enviada:'#fd7e14',rascunho:'#adb5bd',alternativa:'#adb5bd'};
const LINHA={taag:'TAAG',acustica:'Acústica',focal:'Focal',posvenda:'Pós-venda'};
const chip=(t,cor)=>`<span style="display:inline-block;font-size:11px;padding:1px 8px;border-radius:999px;border:1px solid ${cor||'var(--bs-border-color,#ddd)'};color:${cor||'inherit'};white-space:nowrap">${E(t)}</span>`;

/* ═════════════ 3. Encontrar cliente ═════════════ */
const F=window.V300F={q:'',filtro:'todos'};
V300.busca=v=>{F.q=v;const el=document.getElementById('v300-res');if(el)el.innerHTML=resultados()};
V300.filtro=f=>{F.filtro=f;T(()=>renderMain(),T(()=>render(),null))};
V300.editar=sigla=>{S.bdQ=sigla||'';location.hash='#/dbclientes'};
V300.mostraHist=()=>{const el=document.getElementById('v300-hist-mais');if(el){el.style.display='block';const b=document.getElementById('v300-hist-btn');if(b)b.remove()}};
function indice(){return A('clientes').map(c=>{const ob=obrasDe(c);const pr=propostasDe(c);
  const txt=nz([c.nome,c.sigla,c.cidade,...(Array.isArray(c.aliases)?c.aliases:[c.aliases]),...pr.map(p=>p.numero),...ob.map(o=>o.nome),...comoChegou(c).map(x=>x.nome)].join(' '));
  return {c,ob:ob.length,pr:pr.length,txt}})}
function resultados(){
  const q=nz(F.q);let L=indice();
  if(F.filtro==='comobra')L=L.filter(x=>x.ob>0);else if(F.filtro==='semobra')L=L.filter(x=>x.ob===0);
  else if(F.filtro==='dup'){const ids=new Set(duplicados().flat().map(c=>c.id));L=L.filter(x=>ids.has(x.c.id))}
  if(q){const ps=q.split(' ').filter(Boolean);L=L.filter(x=>ps.every(p=>x.txt.includes(p)))}
  L.sort((a,b)=>(b.pr-a.pr)||String(a.c.nome).localeCompare(String(b.c.nome),'pt-BR'));
  const tot=L.length;const vis=L.slice(0,40);
  if(!tot)return `<div class="sub p-3">Nenhum cliente encontrado${F.q?' para “'+E(F.q)+'”':''}.</div>`;
  const dupIds=new Set(duplicados().flat().map(c=>c.id));
  return `<div class="sub mb-2" style="font-size:12px">${tot>40?'Mostrando os 40 primeiros de '+N0(tot)+' — digite mais para achar o seu.':N0(tot)+' cliente(s)'}</div>`+
    vis.map(x=>`<a href="#/dbficha/${encodeURIComponent(x.c.id)}" class="d-flex justify-content-between align-items-center" style="text-decoration:none;color:inherit;padding:10px 12px;border:1px solid var(--bs-border-color,#e5e5e5);border-radius:10px;margin-bottom:6px">
      <span><b>${E(x.c.nome||'(sem nome)')}</b> <span class="sub" style="font-size:12px">${E(x.c.sigla||'')}${x.c.cidade?' · '+E(x.c.cidade):''}</span>${dupIds.has(x.c.id)?' '+chip('possível duplicado','#fd7e14'):''}</span>
      <span class="sub" style="font-size:12px;white-space:nowrap">${N0(x.ob)} obra(s) · ${N0(x.pr)} proposta(s) <i class="bi bi-chevron-right"></i></span></a>`).join('')}
function telaBusca(){
  const L=A('clientes');const com=L.filter(c=>obrasDe(c).length).length;const sem=L.length-com;const dup=duplicados().reduce((a,g)=>a+g.length,0);
  const tile=(f,n,t,s)=>`<button onclick="V300.filtro('${f}')" style="flex:1;min-width:150px;text-align:left;padding:12px 14px;border-radius:12px;border:1px solid ${F.filtro===f?'var(--bs-primary,#0d6efd)':'var(--bs-border-color,#e5e5e5)'};background:transparent;color:inherit"><div style="font-size:24px;font-weight:700">${N0(n)}</div><div style="font-size:12px">${t}</div>${s?`<div class="sub" style="font-size:11px">${s}</div>`:''}</button>`;
  return `<div style="max-width:980px">
  <h3 style="margin:0">Encontrar cliente</h3><div class="sub mb-3">Digite o nome, a sigla, a cidade, o número de uma proposta ou o parceiro — abre a ficha com tudo do cliente.</div>
  <input id="v300-q" class="form-control form-control-lg mb-3" placeholder="Ex.: Giovana Bartelle, GBV, 13138, Roberto Migotto…" value="${E(F.q)}" oninput="V300.busca(this.value)" autofocus>
  <div class="d-flex gap-2 flex-wrap mb-1">${tile('todos',L.length,'clientes na Base','')}<span style="align-self:center;font-size:20px" class="sub">=</span>${tile('comobra',com,'com obra','projetos e Pós-venda')}<span style="align-self:center;font-size:20px" class="sub">+</span>${tile('semobra',sem,'sem obra','contatos e oportunidades')}</div>
  <div class="mb-3">${dup?`<button onclick="V300.filtro('dup')" class="btn btn-sm ${F.filtro==='dup'?'btn-warning':'btn-outline-warning'} mt-2">${N0(dup)} com nome repetido (possível duplicado)</button>`:''}</div>
  <div id="v300-res">${resultados()}</div></div>`}

/* ═════════════ 4. A ficha do cliente (lê primeiro) ═════════════ */
function telaFicha(id){
  const c=A('clientes').find(x=>x.id===id);
  if(!c)return `<div class="p-3"><a href="#/dbficha">← Encontrar cliente</a><div class="mt-3">Este cliente não existe mais na Base (pode estar na <a href="#/dblixeira">Lixeira</a>).</div></div>`;
  const ob=obrasDe(c),pr=propostasDe(c),ng=negsDe(c),hs=histDe(c),cc=comoChegou(c),cons=consultoresDe(c),gm=gemeos(c);
  const vend=pr.filter(p=>['vendida','em_obra','concluida','aprovada_cliente'].includes(p.estado));
  const totVend=vend.reduce((a,p)=>a+(+p.valor_venda||0),0);
  const abertas=ng.filter(n=>!n.resultado||n.resultado==='futuro');
  const card=(t,body,icone)=>`<div class="card p-3 mb-3"><div style="font-weight:700;margin-bottom:8px"><i class="bi ${icone} me-1"></i>${t}</div>${body}</div>`;
  const big=(n,t,link)=>`<a ${link?`href="${link}"`:''} style="flex:1;min-width:120px;text-decoration:none;color:inherit;padding:10px 12px;border:1px solid var(--bs-border-color,#e5e5e5);border-radius:12px"><div style="font-size:22px;font-weight:700">${n}</div><div class="sub" style="font-size:12px">${t}</div></a>`;
  const naoInf='<span class="sub">não informado</span>';
  const linhaP=p=>`<div class="d-flex justify-content-between align-items-center flex-wrap gap-2" style="padding:6px 0;border-top:1px dashed var(--bs-border-color,#eee)">
      <span><a href="#/editor/${encodeURIComponent(p.id)}"><b>${E(p.numero||'s/ nº')}</b></a> ${E(p.nome||'')} ${chip(LINHA[p.linha]||p.linha||'—')}</span>
      <span style="white-space:nowrap">${chip(ESTADO[p.estado]||p.estado||'—',COR[p.estado])} <span style="min-width:120px;display:inline-block;text-align:right">${p.valor_venda?R$(p.valor_venda):''}</span> <span class="sub" style="font-size:11px">${p.vendida_em?brD(p.vendida_em):''}</span></span></div>`;
  const semObra=pr.filter(p=>!p.obra_id||!ob.some(o=>o.id===p.obra_id));
  const obrasHtml=(ob.length?ob.map(o=>{const ps=pr.filter(p=>p.obra_id===o.id);return `<div style="margin-bottom:10px"><div><a href="#/obras/${encodeURIComponent(o.id)}"><b>${E(o.nome||'Obra')}</b></a> <span class="sub" style="font-size:12px">${o.numero?'obra nº '+E(o.numero):''}${o.cidade?' · '+E(o.cidade):''} · ${N0(ps.length)} proposta(s)</span></div>${ps.map(linhaP).join('')||'<div class="sub" style="font-size:12px">sem propostas</div>'}</div>`}).join(''):'<div class="sub">Nenhuma obra.</div>')
    +(semObra.length?`<div class="mt-2"><div class="sub" style="font-size:12px">Propostas sem obra</div>${semObra.map(linhaP).join('')}</div>`:'');
  const RES={fechada:['fechada','#198754'],perdida:['perdida','#dc3545'],futuro:['em aberto','#0d6efd'],sem_status:['sem status','#adb5bd']};
  const negHtml=ng.length?ng.map(n=>{const r=RES[n.resultado]||['em aberto','#0d6efd'];return `<div class="d-flex justify-content-between flex-wrap gap-2" style="padding:6px 0;border-top:1px dashed var(--bs-border-color,#eee)"><span>${E(n.codinome||n.cliente_nome||'Negociação')} <span class="sub" style="font-size:12px">${E(n.etapa||'')}${n.consultor?' · '+E(n.consultor):''}</span></span><span style="white-space:nowrap">${chip(r[0],r[1])} ${n.valor?R$(n.valor):''} ${n.chance!=null&&(!n.resultado||n.resultado==='futuro')?'<span class="sub" style="font-size:11px">'+N0(n.chance)+'%</span>':''}</span></div>`}).join(''):'<div class="sub">Nenhuma negociação.</div>';
  const itemH=e=>`<div style="padding:6px 0;border-top:1px dashed var(--bs-border-color,#eee)"><div class="sub" style="font-size:11px">${E(brD(e.quando))} · ${E(e.quem||'—')}${e.neg_etq?' · '+E(e.neg_etq):''}${e.origem==='planilha'?' · planilha':''}</div><div>${E(e.texto||'')}</div></div>`;
  const histHtml=hs.length?hs.slice(0,6).map(itemH).join('')+(hs.length>6?`<button id="v300-hist-btn" class="btn btn-sm btn-link px-0" onclick="V300.mostraHist()">ver as outras ${N0(hs.length-6)}</button><div id="v300-hist-mais" style="display:none">${hs.slice(6).map(itemH).join('')}</div>`:''):'<div class="sub">Nenhuma anotação ainda.</div>';
  const chegouHtml=`<div class="d-flex flex-wrap gap-2 mb-2">${cc.length?cc.map(x=>`<span style="padding:6px 10px;border-radius:10px;border:1px solid var(--bs-border-color,#e5e5e5)"><b>${E(x.nome)}</b> <span class="sub" style="font-size:12px">${E(x.papel)}${x.extra?' · '+E(x.extra):''}</span></span>`).join(' <i class="bi bi-arrow-right sub" style="align-self:center"></i> '):'<span>Parceiro / indicador: '+naoInf+'</span>'}</div>
    <div style="font-size:13px">Consultor: ${cons.length?cons.map(E).join(', '):naoInf} · Origem do cadastro: ${c.origem?E(c.origem):naoInf}</div>`;
  return `<div style="max-width:1080px">
  <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
    <div><a href="#/dbficha" class="sub" style="font-size:12px">← Encontrar cliente</a><h3 style="margin:2px 0">${E(c.nome||'(sem nome)')}</h3>
    <div class="sub">${chip(c.sigla||'sem sigla')} ${c.cidade?E(c.cidade):''} ${c.faturamento&&c.faturamento.tipo?' · '+E(c.faturamento.tipo):''}</div></div>
    <button class="btn btn-outline-primary btn-sm" onclick="V300.editar('${J(c.sigla||c.nome)}')"><i class="bi bi-pencil me-1"></i>Editar</button></div>
  ${gm.length?`<div class="card p-2 mb-3" style="border-left:4px solid #fd7e14;border-radius:0"><span style="font-size:13px"><b>Nome parecido:</b> ${gm.map(g=>`<a href="#/dbficha/${encodeURIComponent(g.id)}">${E(g.sigla||'')} · ${E(g.nome)}</a>`).join(' · ')} — outro cadastro com nome igual ou parecido. Se for o mesmo cliente, vai para a lista de unificação.</span></div>`:''}
  <div class="d-flex gap-2 flex-wrap mb-3">${big(N0(ob.length),'obra(s)')}${big(N0(pr.length),'proposta(s)')}${big(R$(totVend),'vendido ('+N0(vend.length)+' proposta(s))')}${big(N0(abertas.length),'negociação(ões) em aberto')}</div>
  ${card('Como chegou até nós',chegouHtml,'bi-signpost-split')}
  <div class="row g-3"><div class="col-lg-7">${card('Obras e propostas',obrasHtml,'bi-diagram-3')}</div>
  <div class="col-lg-5">${card('Negociações',negHtml,'bi-kanban')}${card('Histórico',histHtml,'bi-chat-left-text')}</div></div></div>`}
SCREENS.dbficha=function(arg){const a=arg||T(()=>route().arg,'');return a?telaFicha(decodeURIComponent(String(a).split('/')[0])):telaBusca()};
T(()=>{if(window.SCREEN_DEPS)SCREEN_DEPS.dbficha=['clientes','obras','propostas','negociacoes','historico_cliente','parceiros']},null);

/* ═════════════ 5. Pendências de dados (os avisos saem da tela de clientes) ═════════════ */
const ABRE='<div class="card p-3 mb-3" style="border-left:4px solid #fd7e14"><div style="font-weight:700">Conferência da árvore';
function cortaBloco(h){const i=h.indexOf(ABRE);if(i<0)return{fora:h,bloco:''};
  let d=0,j=i;const re=/<\/?div\b[^>]*>/g;re.lastIndex=i;let m;
  while((m=re.exec(h))){if(m[0][1]==='/')d--;else d++;if(d===0){j=m.index+m[0].length;break}}
  if(d!==0)return{fora:h,bloco:''};return{fora:h.slice(0,i)+h.slice(j),bloco:h.slice(i,j)}}
let _dbcOrig=null,_pc=null;
/* um número só: o que o próprio bloco da Conferência diz */
function nConf(bloco){const m=/Conferência da árvore · (\d+)/.exec(bloco||'');return m?+m[1]:0}
function pendencias(){const key=[A('clientes').length,A('obras').length,A('propostas').length].join('|');if(_pc&&_pc.db===S.db&&_pc.key===key)return _pc;
  const bloco=T(()=>cortaBloco(_dbcOrig?_dbcOrig():'').bloco,'');_pc={db:S.db,key,bloco,n:nConf(bloco)};return _pc}
T(()=>{const _dbc=SCREENS.dbclientes;if(typeof _dbc!=='function'||_dbc.__v300)return;_dbcOrig=_dbc;
  const W=function(){const h=_dbc.apply(this,arguments);if(typeof h!=='string')return h;const r=cortaBloco(h);if(!r.bloco)return h;
    const n=nConf(r.bloco);
    return `<div class="card p-2 mb-3" style="font-size:13px"><i class="bi bi-search me-1"></i>Procurando um cliente? <a href="#/dbficha">Encontrar cliente</a> abre a ficha com tudo dele.${n?` · <a href="#/dbpendencias">${N0(n)} ponto(s) para conferir</a> estão em Pendências de dados.`:''}</div>`+r.fora};
  W.__v300=true;SCREENS.dbclientes=W},null);
SCREENS.dbpendencias=function(){
  const bloco=pendencias().bloco;
  const dg=duplicados();
  const dupHtml=dg.length?`<div class="card p-3 mb-3" style="border-left:4px solid #fd7e14;border-radius:0"><div style="font-weight:700">Clientes com o mesmo nome · ${N0(dg.length)} nome(s), ${N0(dg.reduce((a,g)=>a+g.length,0))} cadastros</div><div class="sub" style="font-size:12px">Podem ser o mesmo cliente cadastrado duas vezes. Abra a ficha para ver o que cada um tem.</div><ul class="mt-2 mb-0">${dg.map(g=>`<li style="margin:2px 0">${g.map(c=>`<a href="#/dbficha/${encodeURIComponent(c.id)}">${E(c.sigla||'—')} · ${E(c.nome)}</a> <span class="sub">(${N0(obrasDe(c).length)} obra(s), ${N0(propostasDe(c).length)} proposta(s))</span>`).join(' e ')}</li>`).join('')}</ul></div>`:'';
  return `<div style="max-width:1100px"><h3 style="margin:0">Pendências de dados</h3><div class="sub mb-3">Tudo o que a Base não decide sozinha, num lugar só — fora das telas de trabalho. Pessoas repetidas, parceiros parecidos e órfãos ficam no <a href="#/dbmapa">Mapa de entidades › Para decidir</a>.</div>${dupHtml}${bloco||'<div class="card p-3 mb-3">A árvore cliente → obra → proposta não tem pontos para conferir.</div>'}</div>`};
T(()=>{if(window.SCREEN_DEPS)SCREEN_DEPS.dbpendencias=['clientes','obras','propostas']},null);

T(()=>renderNav(),null);
})();
