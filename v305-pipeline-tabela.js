/* =====================================================================================================
   v305 · PIPELINE EM TABELA (como os Lançamentos do Financeiro) + FOCO NA GESTÃO (Bruno, 14/12/2026)
   "O Pipeline precisa parecer com os Lançamentos do Financeiro, para a pessoa mudar como se fosse no Excel, com filtros
    melhores — por exemplo pela % de chance de fechar — e essa informação precisa aparecer na Gestão."
   Decisões dele (14/12):
     · só tabela — o quadro de cartões sai da tela (substitui a regra de 05/11 "manter o quadro");
     · o SYSTAAG é a verdade do Pipeline: a negociação nasce no CRM e é editada aqui; a aba Pipeline da planilha
       To Do Comercial não é mais lida (a leitura v159 fica parada na foto de 19/11 e nunca desfaz o que se muda aqui);
     · a chance continua do jeito de hoje — a pessoa escolhe na mesma lista (10 · 20 · 25 · 50 · 60 · 75 · 90 · 100);
     · Gestão: a lista dos clientes com a maior chance (para focar neles) e quantos há em cada % (para a conversa).
   PIPELINE
     · as mesmas negociações que o quadro mostrava (em jogo + status vazio, já com Busca e Filtros aplicados),
       uma linha por negociação; Etapa, Chance, Próxima ação e Data mudam na própria linha; o nome abre a ficha.
     · filtro de Chance em botões com a contagem (a soma dos botões = Todas) e filtro de Etapa; o título da coluna ordena.
   GESTÃO
     · cartão "FOCO": quantas negociações em cada % (barras — cada uma abre o Pipeline já filtrado) e a lista dos
       clientes da maior chance. É o retrato de hoje: não muda com o Período.
   14/12 (auditoria, camadas 15 e 27): a coluna Etapa cabia cortada ("Aguardando apresentação") e o azul do 50% tinha contraste 4,41 —
     coluna mais larga e azul mais escuro (#1d5fb3).
   Uma fonte: tudo lê S.db.negociacoes e grava com as mesmas ações da ficha (A.setDeal · A.moverEtapa · A.setProxima).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v305pipe)return;window.__v305pipe=true;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const N0=v=>(+v||0).toLocaleString('pt-BR');
const R0=v=>'R$ '+Math.round(+v||0).toLocaleString('pt-BR');
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const cur=()=>(location.hash||'').split('?')[0];
const nz=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const plural=(n,a,b)=>N0(n)+' '+(n===1?a:b);
const st=window.V305=window.V305||{};
if(st.ch==null)st.ch='';        /* filtro de chance: '' = todas · 'sem' · '75' … */
if(st.et==null)st.et='';        /* filtro de etapa */
if(!st.ord){st.ord='chance';st.dir=-1}
const LISTA=[10,20,25,50,60,75,90,100];              /* a mesma lista da ficha (aba Financeiro › Chance) */
const SEM='Sem status na planilha';
const ETAPAS=()=>T(()=>ETAPAS_DEAL,[['desenvolver','Desenvolver proposta'],['desenvolvida','Proposta desenvolvida'],['aguardando','Aguardando apresentação'],['enviada','Proposta enviada'],['revisao','Revisão de proposta']]);
const etapaLb=k=>k===SEM?'Status vazio':((ETAPAS().find(e=>e[0]===k)||[])[1]||k||'—');
const frLb=k=>T(()=>(FRENTES.find(x=>x[0]===k)||[])[1],'')||k||'—';
const hoje=()=>T(()=>today(),new Date().toISOString().slice(0,10));
const diasDe=d=>{if(!d)return null;const t=Date.parse(String(d).slice(0,10)+'T12:00:00');if(isNaN(t))return null;return Math.max(0,Math.round((Date.parse(hoje()+'T12:00:00')-t)/864e5))};
const chKey=n=>(n.chance==null||n.chance===''||isNaN(+n.chance))?'sem':String(+n.chance);
const valor=n=>T(()=>(n.proposta_ids||[]).reduce((a,id)=>{const p=get('propostas',id);return a+(p?(+M.total(p)||0):0)},0),0);
const consNome=n=>T(()=>{const xs=negCons(n);return xs.length?xs.join(' + '):String(n.consultor||'')},String(n.consultor||''))||'—';
const cliente=n=>String(n.cliente_nome||n.codinome||'—');
const inds=n=>T(()=>window.V160.indsDe(n).join(' · '),'')||'';
const NEG=()=>(S.db&&S.db.negociacoes)||[];
const aberta=n=>n&&(!n.resultado||n.resultado==='sem_status');

function css(){if(document.getElementById('v305-css'))return;const s=document.createElement('style');s.id='v305-css';s.textContent=`
.v305-f{display:flex;gap:8px;flex-wrap:wrap;align-items:center}
.v305-lab{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;font-weight:700;opacity:.6;margin-right:2px}
.v305-c{border:1px solid var(--bd,rgba(0,0,0,.12));background:var(--card,#fff);color:inherit;border-radius:12px;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;line-height:1.2;display:inline-flex;align-items:baseline;gap:6px}
.v305-c span{font-weight:400;opacity:.65;font-variant-numeric:tabular-nums}
.v305-c:hover{border-color:#2a78d6}
.v305-c.on{border-color:#2a78d6;box-shadow:0 0 0 2px rgba(42,120,214,.25);color:#1d5fb3}
.v305-sel{font-size:12.5px;padding:6px 10px;border-radius:10px;border:1px solid var(--bd,rgba(0,0,0,.15));background:var(--card,#fff);color:inherit}
.v305-info{font-size:12.5px;opacity:.7;margin-left:auto}
.v305-seg{display:inline-flex;border:1px solid var(--bd,rgba(0,0,0,.15));border-radius:12px;overflow:hidden}
.v305-seg button{border:0;background:transparent;color:inherit;padding:6px 12px;font-size:12.5px;font-weight:700;cursor:pointer;display:inline-flex;gap:6px;align-items:baseline}
.v305-seg button span{font-weight:400;opacity:.65;font-variant-numeric:tabular-nums}
.v305-seg button.on{background:#1d5fb3;color:#fff}.v305-seg button.on span{opacity:.9}
.v305-seg button:focus-visible{outline:2px solid #1d5fb3;outline-offset:-2px}
.v305-wrap{overflow:auto;max-height:72vh;border-radius:14px}
.v305-t{width:100%;min-width:1285px;table-layout:fixed;border-collapse:separate;border-spacing:0;font-size:12.5px}
.v305-t th:first-child,.v305-t td:first-child{position:sticky;left:0;z-index:1;background:var(--card,#fff);box-shadow:1px 0 0 var(--bd-subtle,rgba(127,127,127,.18))}
.v305-t thead th:first-child{z-index:3;background:var(--card-subtle,var(--card,#fafbfd))}
.v305-t thead th{position:sticky;top:0;z-index:2;background:var(--card-subtle,var(--card,#fafbfd));border-bottom:1px solid var(--bd,#e2e8f0);padding:9px 8px;text-align:left;font-weight:700;font-size:11px;letter-spacing:.04em;text-transform:uppercase;color:var(--mut,#64748b);white-space:nowrap;cursor:pointer;user-select:none}
.v305-t thead th:hover{color:var(--tx,#0f172a)}
.v305-t thead th.num,.v305-t td.num{text-align:right;font-variant-numeric:tabular-nums}
.v305-t td{padding:5px 8px;border-bottom:1px solid var(--bd-subtle,rgba(127,127,127,.15));vertical-align:middle;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.v305-t tbody tr:hover td{background:var(--apple-subtle,rgba(0,113,227,.08))}
.v305-t tbody tr:hover td:first-child{background:var(--card,#fff);box-shadow:inset 3px 0 0 #2a78d6,1px 0 0 var(--bd-subtle,rgba(127,127,127,.18))}
.v305-t tfoot td{position:sticky;bottom:0;background:var(--card,#fff);border-top:2px solid var(--bd,#e2e8f0);font-weight:700;padding:9px 8px;font-size:12.5px}
.v305-nome{font-weight:700;cursor:pointer;display:block;overflow:hidden;text-overflow:ellipsis}
.v305-nome:hover{color:#1d5fb3;text-decoration:underline}
.v305-cell{border:1px solid transparent;background:transparent;font-size:12.5px;padding:3px 4px;border-radius:7px;width:100%;color:inherit;font-family:inherit}
.v305-cell:hover,.v305-cell:focus{border-color:var(--bd,#cbd5e1);background:var(--card,#fff);outline:none}
.v305-cell:focus{border-color:#2a78d6;box-shadow:0 0 0 2px rgba(42,120,214,.2)}
select.v305-cell{cursor:pointer;font-weight:600}
.v305-ch.q{color:#146c43}.v305-ch.m{color:#1d5fb3}.v305-ch.s{color:#b45309;font-weight:400}
.v305-venc{color:#c6303e!important;font-weight:700}
.v305-t td .v162-ic{margin-right:4px}
/* Gestão · Foco */
.v305-foco{display:grid;grid-template-columns:minmax(280px,5fr) minmax(320px,7fr);gap:22px;align-items:start}
@media(max-width:900px){.v305-foco{grid-template-columns:1fr}}
.v305-big{font-size:54px;font-weight:800;letter-spacing:-.03em;line-height:1;font-variant-numeric:tabular-nums}
.v305-bar{display:grid;grid-template-columns:56px 1fr 34px;gap:10px;align-items:center;padding:5px 6px;border-radius:9px;cursor:pointer;font-size:13px}
.v305-bar:hover{background:rgba(42,120,214,.08)}
.v305-bar.on{background:rgba(42,120,214,.12)}
.v305-bar b{font-variant-numeric:tabular-nums}
.v305-trk{height:12px;border-radius:999px;background:rgba(127,127,127,.14);overflow:hidden}
.v305-trk i{display:block;height:100%;border-radius:999px;background:#9aa7b8;transition:width .5s ease}
.v305-bar.top .v305-trk i{background:#198754}
.v305-bar.on .v305-trk i{background:#2a78d6}
.v305-bar .n{text-align:right;font-weight:800;font-variant-numeric:tabular-nums;text-decoration:underline dotted;text-underline-offset:3px}
.v305-li{display:grid;grid-template-columns:54px 1fr auto;gap:10px;align-items:center;padding:8px 6px;border-bottom:1px solid var(--bd-subtle,rgba(127,127,127,.15));cursor:pointer;border-radius:8px}
.v305-li:hover{background:rgba(42,120,214,.08)}
.v305-pct{font-weight:800;font-size:15px;color:#146c43;font-variant-numeric:tabular-nums}
.v305-eq{font-size:11.5px;opacity:.7;margin-top:8px}
.v305-set{display:inline-flex;align-items:center;gap:6px;font-size:12px;background:#e8f0fb;color:#12458a;border:1px solid #b9d0ee;border-radius:999px;padding:3px 4px 3px 10px;max-width:420px}.v305-set b{overflow:hidden;text-overflow:ellipsis;white-space:nowrap}.v305-set button{border:0;background:#12458a;color:#fff;border-radius:50%;width:18px;height:18px;line-height:16px;font-size:13px;padding:0;cursor:pointer;flex:none}
.v305-ponte{font-size:12px;opacity:.8;white-space:nowrap}.v305-ponte a{color:#1d5fb3;text-decoration:underline;cursor:pointer}
.v305-door{color:#1d5fb3;cursor:pointer;text-decoration:underline;font-size:12.5px}`;document.head.appendChild(s)}

/* ═════════════ ações (as mesmas da ficha) ═════════════ */
const grava=(fn,msg)=>{try{return run(fn,msg)}catch(e){console.error('v305',e)}};
st.chance=(id,v)=>grava(()=>A.setDeal(id,'chance',v===''?null:+v),'Chance');
st.etapa=(id,v)=>{if(!v||v===SEM)return;grava(()=>A.moverEtapa(id,v),'Etapa alterada')};
st.prox=(id,campo,v)=>{const n=NEG().find(x=>String(x.id)===String(id));if(!n)return;const p=n.proxima||{};
  const acao=campo==='acao'?v:(p.acao||''),data=campo==='data'?v:(p.data||'');
  if(campo==='data'&&!v)return;grava(()=>A.setProxima(id,acao,data),'Próxima ação')};
st.abre=id=>{S.deal=id;S.dealTab='comercial';try{render()}catch(e){T(()=>renderMain())}};
st.filtro=(k,v)=>{st[k]=v;try{renderMain()}catch(e){T(()=>render())}};
st.ordem=k=>{if(st.ord===k)st.dir=-st.dir;else{st.ord=k;st.dir=(k==='chance'||k==='valor'||k==='parado')?-1:1}try{renderMain()}catch(e){T(()=>render())}};
st.futuro=v=>{st.fut=!!v;st.ch='';st.et='';st.set=null;st._sy=0;try{renderMain()}catch(e){T(()=>render())}};
st.limpar=()=>{st.ch='';st.et='';st.set=null;try{renderMain()}catch(e){T(()=>render())}};
/* da Gestão (ou de qualquer tela): abre o Pipeline já filtrado naquela % */
st.ir=ch=>{st.fut=false;st.set=null;st.ch=String(ch==null?'':ch);st.et='';if(cur()==='#/pipeline'){try{renderMain()}catch(e){}}else location.hash='#/pipeline'};

/* 15/12/2026 (Bruno): um número da Gestão abre o Pipeline SÓ nas negociações que formam aquele número (o conjunto exato) */
st.irSet=(ids,lb)=>{st.fut=false;st.ch='';st.et='';st._sy=0;st.set={ids:(ids||[]).map(String),lb:String(lb||'')};if(cur()==='#/pipeline'){try{renderMain()}catch(e){}}else location.hash='#/pipeline'};
window.addEventListener('hashchange',()=>{if(cur()!=='#/pipeline')st.set=null});
/* 15/12/2026 (Bruno): o número ao lado de "Pipeline" no menu dizia 47 (só as em jogo) e a tela dizia 49 (em jogo + status vazio).
   Um número só: o do menu é o mesmo "Agora" da tela, sem filtros. */
(function(){const c0=typeof counts==='function'?counts:null;if(!c0||c0.__v305)return;
  counts=function(){const c=c0.apply(this,arguments)||{};try{c.pipeline=NEG().filter(n=>!n.resultado||n.resultado==='sem_status').length}catch(e){}return c};counts.__v305=true})();
/* ═════════════ PIPELINE: a tabela ═════════════ */
const ORD={cliente:n=>nz(cliente(n)),frente:n=>frLb(n.frente),cons:n=>nz(consNome(n)),etapa:n=>{const i=ETAPAS().findIndex(e=>e[0]===n.etapa);return i<0?99:i},
  chance:n=>chKey(n)==='sem'?null:+n.chance,valor:n=>valor(n)||null,acao:n=>nz((n.proxima||{}).acao)||null,data:n=>(n.proxima||{}).data||null,parado:n=>diasDe(n.movido||n.criado),ind:n=>nz(inds(n))||null};
function ordena(xs){const f=ORD[st.ord]||ORD.chance,d=st.dir||1;
  return xs.slice().sort((a,b)=>{const x=f(a),y=f(b);if(x==null&&y==null)return nz(cliente(a)).localeCompare(nz(cliente(b)),'pt-BR');if(x==null)return 1;if(y==null)return -1;
    const c=typeof x==='number'&&typeof y==='number'?x-y:String(x).localeCompare(String(y),'pt-BR');return c?c*d:nz(cliente(a)).localeCompare(nz(cliente(b)),'pt-BR')})}
function chips(base){const m={};base.forEach(n=>{const k=chKey(n);m[k]=(m[k]||0)+1});
  const ks=Object.keys(m).filter(k=>k!=='sem').sort((a,b)=>+b-+a);if(m.sem)ks.push('sem');
  if(st.ch&&!m[st.ch])ks.push(st.ch);
  const b=(k,lb,n)=>`<button class="v305-c${st.ch===k?' on':''}" onclick="V305.filtro('ch','${J(k)}')">${E(lb)} <span>${N0(n)}</span></button>`;
  return b('','Todas',base.length)+ks.map(k=>b(k,k==='sem'?'Sem chance':k+'%',m[k]||0)).join('')}
function linha(n,ic){const id=J(n.id);const k=chKey(n);const c=k==='sem'?null:+n.chance;const p=n.proxima||{};const v=valor(n);const d=diasDe(n.movido||n.criado);
  const venc=p.data&&p.data<hoje();const vals=LISTA.slice();if(c!=null&&!vals.includes(c)){vals.push(c);vals.sort((a,b)=>a-b)}
  const etps=ETAPAS().slice();const vazio=n.etapa===SEM||n.resultado==='sem_status';
  const pr=(n.proposta_ids||[]).length;const i=inds(n);
  return `<tr data-neg="${E(n.id)}">
<td><span class="v305-nome" onclick="V305.abre('${id}')" title="Abrir a ficha de ${E(cliente(n))}">${E(cliente(n))}</span><span class="sub" style="font-size:11px">${E(frLb(n.frente))}${n.codinome&&n.codinome!==n.cliente_nome?' · '+E(n.codinome):''}</span></td>
<td title="${E(consNome(n))}">${E(consNome(n))}</td>
<td>${n.resultado==='futuro'?`<span style="padding-left:5px" title="A etapa em que estava quando foi para o futuro. Para trazer de volta, abra a ficha.">${E(etapaLb(n.etapa))}</span></td><td hidden>`:''}<select class="v305-cell" aria-label="Etapa" onchange="V305.etapa('${id}',this.value)">${vazio?`<option value="${E(SEM)}" selected>Status vazio…</option>`:''}${etps.map(e=>`<option value="${E(e[0])}"${!vazio&&e[0]===n.etapa?' selected':''}>${E(e[1])}</option>`).join('')}</select></td>
<td><select class="v305-cell v305-ch ${c==null?'s':c>=75?'q':c>=50?'m':''}" aria-label="Chance" onchange="V305.chance('${id}',this.value)"><option value=""${c==null?' selected':''}>—</option>${vals.map(x=>`<option value="${x}"${c===x?' selected':''}>${x}%</option>`).join('')}</select></td>
<td class="num">${v?R0(v):'<span class="sub" title="Sem proposta com valor ligada a esta negociação">—</span>'}${pr?` <span class="sub" style="font-size:10.5px" title="${plural(pr,'proposta ligada','propostas ligadas')}">📄${pr}</span>`:''}</td>
<td><input class="v305-cell" aria-label="Próxima ação" title="${E(p.acao||'')}" value="${E(p.acao||'')}" placeholder="próxima ação…" onchange="V305.prox('${id}','acao',this.value)"></td>
<td><input type="date" class="v305-cell${venc?' v305-venc':''}" aria-label="Data da próxima ação" value="${E(p.data||'')}" ${venc?'title="Ação atrasada"':''} onchange="V305.prox('${id}','data',this.value)"></td>
<td class="num">${d==null?'—':(d>14?`<span style="color:#b1580e" title="Mais de 14 dias sem movimento">${N0(d)} d</span>`:N0(d)+' d')}</td>
<td title="${E(i)}">${ic||''}${i?E(i):'<span class="sub">—</span>'}</td></tr>`}
/* 15/12/2026 (Bruno): as negociações "no futuro" ficam guardadas atrás de um clique — o Pipeline abre só no que está sendo
   trabalhado AGORA; o botão "No futuro" troca a tabela para elas (mesmos filtros, mesma busca). */
function futuros(){const f=S.comF||{};const q=String(f.q||'').trim();
  return NEG().filter(n=>n.resultado==='futuro'&&(!f.frente||n.frente===f.frente)&&(!f.cons||T(()=>negCons(n).includes(f.cons),true))&&(!q||T(()=>negMatch(n,{q}),true))
    &&(!f.ind||T(()=>{const xs=window.V160.indsDe(n);return f.ind==='_sem'?!xs.length:xs.some(x=>nz(x)===f.ind)},true))
    &&(!f.cliente||T(()=>String(n.cliente_id||'')===String(f.cliente)||nz(n.cliente_nome)===nz(f.cliente),true)))}
function tabela(agora,icones,fut){const m=document.getElementById('main');const base=st.fut?fut:agora;
  let xs=base.filter(n=>(!st.set||st.set.ids.includes(String(n.id)))&&(!st.ch||chKey(n)===st.ch)&&(!st.et||(st.et==='_vazio'?(n.etapa===SEM||n.resultado==='sem_status'):st.et==='_jogo'?!n.resultado:n.etapa===st.et)));
  xs=ordena(xs);
  const th=(k,lb,cls,w)=>`<th class="${cls||''}"${w?` style="width:${w}"`:''} onclick="V305.ordem('${k}')" role="columnheader" tabindex="0">${lb}${st.ord===k?(st.dir<0?' ▼':' ▲'):''}</th>`;
  const jogo=base.filter(n=>!n.resultado).length,vaz=base.length-jogo;
  const etSel=`<select class="v305-sel" aria-label="Etapa" onchange="V305.filtro('et',this.value)"><option value="">Todas as etapas</option><option value="_jogo"${st.et==='_jogo'?' selected':''}>Só as em jogo (${N0(jogo)})</option>${ETAPAS().map(e=>{const c=base.filter(n=>n.etapa===e[0]&&n.resultado!=='sem_status').length;return `<option value="${E(e[0])}"${st.et===e[0]?' selected':''}>${E(e[1])} (${N0(c)})</option>`}).join('')}${vaz?`<option value="_vazio"${st.et==='_vazio'?' selected':''}>Status vazio (${N0(vaz)})</option>`:''}</select>`;
  const tot=xs.reduce((a,n)=>a+valor(n),0);const filtrado=st.ch||st.et||st.set;
  const seg=`<span class="v305-seg" role="group" aria-label="Quais negociações"><button type="button" class="${st.fut?'':'on'}" onclick="V305.futuro(false)" title="As negociações que estão sendo trabalhadas agora">Agora <span>${N0(agora.length)}</span></button><button type="button" class="${st.fut?'on':''}" onclick="V305.futuro(true)" title="Negociações guardadas para o futuro — ficam fora da conta de agora">No futuro <span>${N0(fut.length)}</span></button></span>`;
  return `<div id="v305-pipe" data-visao="${st.fut?'futuro':'agora'}"><div class="card p-2 mb-2"><div class="v305-f">${seg}${!st.fut&&vaz>0?`<span class="v305-ponte" title="As duas contas: o número do Pipeline é a soma">= ${N0(jogo)} em jogo + <a onclick="V305.filtro('et','_vazio')" title="Ver só as de status vazio">${N0(vaz)} status vazio</a></span>`:''}<span style="width:6px"></span><span class="v305-lab">Chance de fechar</span>${chips(base)}<span style="width:8px"></span>${etSel}${st.set?`<span class="v305-set" title="O Pipeline está mostrando só as negociações do número em que você clicou na Gestão">da Gestão · <b>${E(st.set.lb)}</b><button type="button" aria-label="Tirar este filtro e ver todas" onclick="V305.limpar()">×</button></span>`:''}${filtrado?`<button class="btn-soft" style="font-size:12px" onclick="V305.limpar()">Limpar</button>`:''}<span class="v305-info">Mostrando <b>${N0(xs.length)}</b> de <b>${N0(base.length)}</b> · clique no título da coluna para ordenar</span></div></div>
<div class="card p-0"><div class="v305-wrap"><table class="v305-t no-filter" id="v305-tbl" data-n="${xs.length}" data-total="${base.length}"><thead><tr>${th('cliente','Cliente','','210px')}${th('cons','Consultor','','135px')}${th('etapa','Etapa','','220px')}${th('chance','Chance','','80px')}${th('valor','Valor (R$)','num','125px')}${th('acao','Próxima ação','','210px')}${th('data','Data','','132px')}${th('parado','Parado','num','70px')}${th('ind','Indicador','','165px')}</tr></thead>
<tbody>${xs.map(n=>linha(n,icones[n.id])).join('')||`<tr><td colspan="9" class="text-center sub" style="padding:28px;position:static">Nenhuma negociação com estes filtros. <a href="#" onclick="event.preventDefault();V305.limpar()">Limpar filtros</a></td></tr>`}</tbody>
<tfoot><tr><td colspan="4" style="position:sticky;left:0;bottom:0;overflow:visible">${filtrado?`${plural(xs.length,'negociação','negociações')} neste filtro · de ${N0(base.length)}`:(st.fut?`${plural(base.length,'negociação','negociações')} no futuro · fora da conta de agora`:`${plural(base.length,'negociação','negociações')} = <a href="javascript:void 0" onclick="V305.filtro('et','_jogo')" title="Ver só as em jogo">${N0(jogo)} em jogo</a>${vaz?` + <a href="javascript:void 0" onclick="V305.filtro('et','_vazio')" title="Ver só as de status vazio">${N0(vaz)} status vazio</a>`:''} ✓`)}</td><td class="num">${tot?`<a href="javascript:void 0" onclick="V305.ordem('valor')" title="Ordenar as negociações por valor">${R0(tot)}</a>`:'—'}</td><td colspan="4" class="sub" style="font-weight:400">Etapa, Chance, Próxima ação e Data mudam aqui mesmo · o nome abre a ficha</td></tr></tfoot></table></div></div></div>`}
function pipeline(m){
  const quadro=[...m.children].find(d=>d.tagName==='DIV'&&!d.dataset.v305&&d.classList.contains('d-flex')&&/overflow-x:\s*auto/.test(d.getAttribute('style')||'')&&d.querySelector('.rowlink'))
    ||[...m.children].find(d=>d.tagName==='DIV'&&!d.dataset.v305&&d.classList.contains('d-flex')&&/overflow-x:\s*auto/.test(d.getAttribute('style')||'')&&/DESENVOLVER PROPOSTA/i.test(d.textContent||''));
  if(!quadro)return;css();
  const porId={};NEG().forEach(n=>{porId[String(n.id)]=n});const base=[];const visto=new Set();const icones={};
  quadro.querySelectorAll('.rowlink[onclick]').forEach(c=>{const x=/S\.deal='([^']+)'/.exec(c.getAttribute('onclick')||'');if(!x||visto.has(x[1]))return;visto.add(x[1]);const n=porId[x[1]];if(!n)return;base.push(n);
    const ic=c.querySelector('.v162-ic');if(ic)icones[n.id]=ic.outerHTML});
  const velho=m.querySelector('#v305-pipe');const sx=velho?T(()=>velho.querySelector('.v305-wrap').scrollTop,0):(st._sy||0);if(velho)velho.remove();
  quadro.dataset.v305='1';quadro.style.setProperty('display','none','important');/* .d-flex do Bootstrap é !important */quadro.setAttribute('aria-hidden','true');
  quadro.insertAdjacentHTML('afterend',tabela(base,icones,futuros()));
  const w=m.querySelector('#v305-pipe .v305-wrap');if(w){if(sx)w.scrollTop=sx;w.addEventListener('scroll',()=>{st._sy=w.scrollTop},{passive:true})}}

/* ═════════════ GESTÃO: foco nos clientes de maior chance ═════════════ */
function abertasGestao(){const f=S.comF||{};const q=String(f.q||'').trim();
  return NEG().filter(n=>aberta(n)&&(!f.frente||n.frente===f.frente)&&(!f.cons||T(()=>negCons(n).includes(f.cons),true))&&(!q||T(()=>negMatch(n,{q}),true))
    &&(!f.ind||T(()=>{const xs=window.V160.indsDe(n);return f.ind==='_sem'?!xs.length:xs.some(x=>nz(x)===f.ind)},true)))}
function foco(){const ab=abertasGestao();const m={};ab.forEach(n=>{const k=chKey(n);(m[k]=m[k]||[]).push(n)});
  const ks=Object.keys(m).filter(k=>k!=='sem').sort((a,b)=>+b-+a);const max=Math.max(1,...Object.values(m).map(x=>x.length));
  const topo=ks[0];const sel=(st.g&&m[st.g])?st.g:'';
  /* a lista: sem escolha = os de maior chance (do maior % para baixo, até 8); com escolha = todos daquele % */
  const lista=sel?m[sel].slice().sort((a,b)=>nz(cliente(a)).localeCompare(nz(cliente(b)),'pt-BR')):ks.reduce((a,k)=>a.length>=8?a:a.concat(m[k].slice().sort((x,y)=>nz(cliente(x)).localeCompare(nz(cliente(y)),'pt-BR'))),[]).slice(0,8);
  const comCh=ab.length-((m.sem||[]).length);
  const bar=(k)=>{const n=m[k].length;return `<div class="v305-bar${k===topo?' top':''}${sel===k?' on':''}" onclick="V305.g=V305.g==='${k}'?'':'${k}';V305.refoco()" title="Ver na lista ao lado os clientes ${k==='sem'?'sem chance informada':'em '+k+'%'}"><b>${k==='sem'?'sem %':k+'%'}</b><div class="v305-trk"><i style="width:${Math.max(4,Math.round(n/max*100))}%"></i></div><span class="n" onclick="event.stopPropagation();V305.ir('${k}')" title="Abrir no Pipeline, já filtrado">${N0(n)}</span></div>`};
  const li=n=>{const p=n.proxima||{};const v=valor(n);const venc=p.data&&p.data<hoje();return `<div class="v305-li" onclick="S.deal='${J(n.id)}';S.dealTab='comercial';location.hash='#/pipeline'" title="Abrir a negociação"><span class="v305-pct">${chKey(n)==='sem'?'—':(+n.chance)+'%'}</span><span style="min-width:0"><b style="display:block;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(cliente(n))}</b><span class="sub" style="font-size:11.5px">${E(consNome(n))} · ${E(etapaLb(n.resultado==='sem_status'?SEM:n.etapa))}${p.acao?' · '+E(p.acao):''}</span></span><span style="text-align:right;font-size:12px;white-space:nowrap">${v?`<b>${R0(v)}</b><br>`:''}<span class="${venc?'v305-venc':'sub'}">${p.data?E(T(()=>fmtD(p.data),p.data)):'sem data'}</span></span></div>`};
  const nTopo=topo?m[topo].length:0;
  const eq=ks.map(k=>`${N0(m[k].length)} em ${k}%`).concat(m.sem?[`${N0(m.sem.length)} sem chance`]:[]).join(' + ');
  const tit=sel?(sel==='sem'?`${plural(m[sel].length,'cliente','clientes')} sem chance informada`:`${plural(m[sel].length,'cliente','clientes')} em ${sel}%`):`Os ${N0(lista.length)} de maior chance`;
  return `<div id="v305-foco" class="card p-3 mb-3"><div class="d-flex justify-content-between align-items-baseline flex-wrap gap-2"><div><div class="sub" style="font-size:11px;letter-spacing:.1em;font-weight:700">FOCO · QUEM ESTÁ MAIS PERTO DE FECHAR</div><div class="sub" style="font-size:12px">negociações abertas pela chance que o consultor informou · retrato de hoje (não muda com o Período)</div></div><a class="v305-door" onclick="V305.ir('')">abrir o Pipeline ›</a></div>
${ab.length?`<div class="v305-foco mt-3"><div>
  ${topo?`<div class="d-flex align-items-end gap-3 mb-3" style="cursor:pointer" onclick="V305.ir('${topo}')" title="Abrir no Pipeline, já filtrado"><div class="v305-big" style="color:#198754">${N0(nTopo)}</div><div style="padding-bottom:4px"><b style="font-size:15px">${nTopo===1?'cliente':'clientes'} em ${topo}%</b><div class="sub" style="font-size:12px">a maior chance de fechar hoje</div></div></div>`:`<div class="sub mb-3">Nenhuma negociação aberta tem chance informada.</div>`}
  <div class="sub" style="font-size:10.5px;letter-spacing:.08em;font-weight:700;margin-bottom:4px">QUANTAS EM CADA %</div>
  ${ks.map(bar).join('')}${m.sem?bar('sem'):''}
  <div class="v305-eq">${N0(ab.length)} abertas = ${eq} ✓ · o número abre o Pipeline já filtrado</div></div>
 <div><div class="d-flex justify-content-between align-items-baseline mb-1"><b style="font-size:13.5px">${tit}</b>${sel?`<span><a class="v305-door" onclick="V305.ir('${sel}')">abrir no Pipeline ›</a> · <a class="v305-door" onclick="V305.g='';V305.refoco()">voltar aos de maior chance</a></span>`:(comCh>lista.length?`<a class="v305-door" onclick="V305.ir('')">ver as ${N0(ab.length)} no Pipeline ›</a>`:'')}</div>
  ${lista.map(li).join('')||'<div class="sub py-3">Nada aqui.</div>'}</div></div>`:`<div class="sub mt-3">Nenhuma negociação aberta${(S.comF&&(S.comF.frente||S.comF.cons||S.comF.q||S.comF.ind))?' com estes filtros':''}.</div>`}</div>`}
function gestao(m){if(m.querySelector('#v305-foco'))return;
  const aba=T(()=>nz(m.querySelector('.tabs button.on').textContent),'visao geral');/* 15/12/2026 (Bruno): a Visão Geral abre em Metas e depois no bloco do Pipeline; o Foco mora só na aba Comercial */if(!/comercial/.test(aba))return;
  const kpi=[...m.children].find(d=>d.classList&&d.classList.contains('row')&&d.querySelector('.g170-kpi'));
  const alvo=m.querySelector('#v146-propostas')||m.querySelector('#v191-hist');
  let html;try{css();html=foco()}catch(e){console.error('v305 gestão',e);return}
  if(kpi)kpi.insertAdjacentHTML('afterend',html);else if(alvo)alvo.insertAdjacentHTML('beforebegin',html);else{const tabs=m.querySelector('.tabs');if(tabs)tabs.insertAdjacentHTML('afterend',html);else return}}
st.refoco=()=>{const m=document.getElementById('main');const el=m&&m.querySelector('#v305-foco');if(!el)return;try{el.outerHTML=foco()}catch(e){console.error('v305',e)}};

/* ═════════════ ligação ═════════════ */
function passo(){const m=document.getElementById('main');if(!m)return;const h=cur();
  try{if(h==='#/pipeline')pipeline(m);else if(h==='#/gestao')gestao(m)}catch(e){console.error('v305',e)}}
let agendado=false;const mo=new MutationObserver(()=>{if(agendado)return;agendado=true;Promise.resolve().then(()=>{agendado=false;mo.disconnect();try{passo()}finally{liga()}})});
function liga(){const m=document.getElementById('main');if(m)mo.observe(m,{childList:true,subtree:true})}
const ini=()=>{if(!document.getElementById('main')){setTimeout(ini,200);return}passo();liga()};ini();
window.addEventListener('hashchange',()=>setTimeout(()=>{mo.disconnect();try{passo()}finally{liga()}},0));
})();
