/* =====================================================================================================
   v298 · CRM FOCAL — AS LIGAÇÕES QUE FALTAVAM (Bruno, 09/12/2026)
   "you missed many things … every area is communicating correctly"
   O CRM Focal (v295) passa a aparecer em todos os lugares que conversam com ele:
   • Início › 1 Relacionamento — ao lado dos escritórios, um cartão "Focal (CRM)": clientes por etapa (rosca) e as ações
     da loja (propostas em aberto, visitas nos 7 dias, próximo evento), com ponte; cada número abre o CRM já filtrado.
   • Comercial › Focal (loja) › Carrinho — "Cliente já cadastrado" também lista os contatos do CRM Focal; escolher um liga
     a venda/proposta à ficha. Pedidos da loja mostram quais vieram do CRM (abre a ficha).
   • Comercial › Propostas › proposta — faixa "Cliente do CRM Focal" com a etapa e o botão para a ficha.
   • Base › Mapa de entidades — contatos, visitas, números da semana e eventos do CRM Focal entram no mapa (dono: CRM).
   • Base › Exportar dados — listas prontas do CRM Focal em Excel com filtros (contatos, visitas, números por canal).
   • Base › Lixeira — o que vem do CRM Focal aparece com nome de gente ("Contato do CRM Focal"), não com o nome da tabela.
   (o histórico do cliente recebe os passos do CRM Focal pelo próprio v295)
   ===================================================================================================== */
(function(){'use strict';
if(window.__v298)return;window.__v298=true;
const W=window;
const T=(fn,d)=>{try{const v=fn();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;');
const N0=v=>(+v||0).toLocaleString('pt-BR');
const R$=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const BR=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):(d||'—');
const iso=d=>{const p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())};
const tela=()=>T(()=>route().k,'');
const V=()=>W.V295;
const C=()=>T(()=>V()._dados.c,[]),VI=()=>T(()=>V()._dados.v,[]),SE=()=>T(()=>V()._dados.s,[]),EV=()=>T(()=>V()._dados.ev,[]);
const pode=k=>T(()=>!W.UQ||!UQ.podeVer||UQ.podeVer(k),true);

/* ───────── 1 · Início › Relacionamento: o cartão Focal (CRM) ───────── */
const CORES=['#c2185b','#e0a400','#2a78d6','#6f42c1','#0dcaf0','#12a150','#fd7e14','#94a3b8','#475569','#a16207'];
function arco(cx,cy,r0,r1,a0,a1){const p=(r,a)=>[cx+r*Math.sin(a),cy-r*Math.cos(a)];const lg=a1-a0>Math.PI?1:0;const [x0,y0]=p(r0,a0),[x1,y1]=p(r0,a1),[x2,y2]=p(r1,a1),[x3,y3]=p(r1,a0);
 return `M${x0.toFixed(2)} ${y0.toFixed(2)} A${r0} ${r0} 0 ${lg} 1 ${x1.toFixed(2)} ${y1.toFixed(2)} L${x2.toFixed(2)} ${y2.toFixed(2)} A${r1} ${r1} 0 ${lg} 0 ${x3.toFixed(2)} ${y3.toFixed(2)} Z`}
const door=(f,txt)=>`<a href="javascript:void 0" class="vx149-door" onclick="event.stopPropagation();V295.abrirClientes(${E(JSON.stringify(f))})">${txt}</a>`;
function cartaoInicio(){const v=V();if(!v||!pode('fcpainel'))return '';const cs=C(),vs=VI(),cf=v.cfg();
 const et=cf.etapas.map((e,i)=>({e,n:cs.filter(c=>v.etapaDe(c.id)===e.id).length,cor:CORES[i%CORES.length]}));const tot=cs.length;
 let a=0;const pedacos=tot?et.filter(x=>x.n).map(x=>{const a0=a,a1=a+x.n/tot*2*Math.PI-(x.n===tot?0.0001:0);a=a+x.n/tot*2*Math.PI;return `<path d="${arco(50,50,42,29,a0,a1)}" fill="${x.cor}" role="button" tabindex="0" aria-label="${E(x.e.n)}: ${x.n}" style="cursor:pointer" onclick="V295.abrirClientes({etapa:'${__H(J(x.e.id))}'})"><title>${E(x.e.n)}: ${x.n}</title></path>`}).join(''):'<circle cx="50" cy="50" r="35.5" fill="none" stroke="rgba(120,120,128,.18)" stroke-width="13"/>';
 const lis=et.map(x=>`<li role="button" tabindex="0" style="cursor:pointer" onclick="V295.abrirClientes({etapa:'${__H(J(x.e.id))}'})"><i style="background:${x.cor}"></i><b>${N0(x.n)}</b> ${E(x.e.n)}</li>`).join('');
 const k=v.totais();const hoje=new Date();const d7=iso(new Date(hoje.getTime()-6*864e5)),h=iso(hoje);const v7=vs.filter(x=>x.d>=d7&&x.d<=h).length;
 const prox=EV().filter(e=>e.fim>=h).sort((a,b)=>String(a.ini).localeCompare(b.ini))[0];
 const tile=(n,lb,on,neg)=>`<div class="vx-tile ${neg?'neg':''}" role="button" tabindex="0" style="cursor:pointer" onclick="${on}"><b class="${neg?'neg':''}">${n}</b><span>${lb}</span></div>`;
 const ponte=`Ponte: ${door({},N0(tot)+' clientes da Focal')} = ${et.filter(x=>x.n).map(x=>door({etapa:x.e.id},N0(x.n)+' '+E(x.e.n.toLowerCase()))).join(' + ')||'0'} ${et.reduce((s,x)=>s+x.n,0)===tot?'<span class="ok">✓ o mesmo do CRM › Focal (CRM) › Clientes</span>':''} · funil: ${N0(k.ct)} contatos → ${N0(k.vi)} visitaram → ${N0(k.pr)} com proposta → ${N0(k.ve)} compraram`;
 return `<div class="card wide" id="v298_inicio" style="margin-top:14px"><div class="vx149-grid c21"><div class="vx149-box"><h4 role="button" tabindex="0" style="cursor:pointer" onclick="V130_go('#/fcclientes')">Focal (CRM) · clientes da loja por etapa <span class="vx149-h4go">›</span></h4><div class="vx149-don"><svg viewBox="0 0 100 100">${pedacos}<text x="50" y="50" text-anchor="middle" dominant-baseline="central" font-size="19" font-weight="800" fill="currentColor" role="button" tabindex="0" style="cursor:pointer;text-decoration:underline dotted" onclick="V295.abrirClientes({})">${N0(tot)}</text></svg><ul>${lis}</ul></div>${tot?'':'<div class="sub" style="font-size:12px;margin-top:6px">Começa em zero: os números aparecem quando a equipe da Focal lança contatos (CRM › Focal (CRM) ou Base › Focal (CRM)).</div>'}</div>
  <div class="vx149-box"><h4 role="button" tabindex="0" style="cursor:pointer" onclick="V130_go('#/fcpainel')">Ações da Focal <span class="vx149-h4go">›</span></h4><div class="vx-tiles vx-c1">${tile(N0(k.ab),'Clientes com proposta em aberto',"V295.abrirClientes({fato:'aberta'})")}${tile(N0(v7),'Visitas à loja nos últimos 7 dias',"V295.abrirVisitas({})")}${tile(prox?E(prox.n):'—',prox?'Próximo evento · '+BR(prox.ini)+' a '+BR(prox.fim):'Nenhum evento com data',"V130_go('#/fceventos')")}</div></div></div>
  <div class="vx-ponte">${ponte}</div></div>`}
function ligaInicio(){const H0=SCREENS.home;if(typeof H0!=='function'||H0.__v298)return;
 const g=function(){let h=H0.apply(this,arguments);if(typeof h!=='string'||h.indexOf('id="v130_s_b1"')<0||h.indexOf('id="v298_inicio"')>=0)return h;
  try{const i=h.indexOf('id="v130_s_b1"');const j=h.indexOf('</section>',i);const k=h.lastIndexOf('</div></section>',j+12);const c=cartaoInicio();if(c&&k>i)h=h.slice(0,k)+c+h.slice(k);
   /* o título da seção passa a citar a loja também */
   h=h.replace(/(id="v130_s_b1"[\s\S]*?<div class="q">)([^<]*)(<\/div>)/,(m,a,b,z)=>a+b+' E a loja Focal: os clientes de cada etapa e as ações da semana.'+z)}catch(e){console.error('v298 inicio',e)}return h};
 Object.keys(H0).forEach(k=>{try{g[k]=H0[k]}catch(e){}});g.__v298=true;SCREENS.home=g}

/* ───────── 2 · Comercial › Focal (loja): contatos do CRM no carrinho; pedidos com a origem ───────── */
function ligaLoja(){const f0=SCREENS.focal;if(typeof f0!=='function'||f0.__v298)return;
 const g=function(){/* escolher um contato do CRM no carrinho = a mesma ligação do "Fazer proposta" da ficha */
  if(typeof S.fcli==='string'&&S.fcli.indexOf('fc:')===0){const c=T(()=>V().contato(S.fcli.slice(3)),null);if(c){S.fcrm=c.id;S.fcli=(c.cliente_id&&T(()=>get('clientes',c.cliente_id),null))?c.cliente_id:'';S.fnome=S.fcli?'':c.nome;S.fzap=S.fcli?'':c.tel}else S.fcli=''}
  let h=f0.apply(this,arguments);
  try{if((S.fview||'loja')==='checkout'&&V()){const ligados=new Set(C().map(c=>c.cliente_id).filter(Boolean));const livres=C().filter(c=>!c.cliente_id||!T(()=>get('clientes',c.cliente_id),null)).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));
    if(livres.length&&h.indexOf('Contatos do CRM Focal (ainda sem cadastro)')<0)h=h.replace('<option value="">— novo cliente —</option>',`<option value="">— novo cliente —</option><optgroup label="Contatos do CRM Focal (ainda sem cadastro)">${livres.map(c=>`<option value="fc:${E(c.id)}" ${S.fcrm===c.id?'selected':''}>CRM Focal — ${E(c.nome)}${c.tel?' · '+E(c.tel):''}</option>`).join('')}</optgroup>`);
    if(ligados.size)h=h.replace(/<option value="([^"]+)"( selected)?>([^<]*)<\/option>/g,(m,id,sel,t)=>ligados.has(id)&&t.indexOf('· CRM Focal')<0?`<option value="${__H(id)}"${sel||''}>${t} · CRM Focal</option>`:m)}}catch(e){console.error('v298 loja',e)}return h};
 Object.keys(f0).forEach(k=>{try{g[k]=f0[k]}catch(e){}});g.__v298=true;SCREENS.focal=g}
function pedidosCRM(){if(tela()!=='focal'||(S.fview||'')!=='pedidos'||!V())return;document.querySelectorAll('#main a[href^="#/editor/"]').forEach(a=>{if(a.dataset.v298)return;a.dataset.v298=1;const p=T(()=>get('propostas',a.getAttribute('href').split('/')[2]),null);const c=p&&p.focal_contato&&V().contato(p.focal_contato);if(!c)return;
  const tr=a.closest('tr');const td=tr&&tr.cells[1];if(!td)return;const b=document.createElement('button');b.type='button';b.className='v161-chip v161-gr';b.style.cssText='border:0;margin-left:6px;cursor:pointer;font-size:11px';b.textContent='CRM Focal ›';b.title='Abrir a ficha de '+c.nome+' no CRM Focal';b.setAttribute('onclick',`event.stopPropagation();location.hash='#/fcclientes';setTimeout(()=>V295.ficha('${J(c.id)}'),400)`);td.appendChild(b)})}

/* ───────── 3 · a proposta mostra que veio do CRM Focal ───────── */
function ligaEditor(){const e0=SCREENS.editor;if(typeof e0!=='function'||e0.__v298)return;
 const g=function(id){let h=e0.apply(this,arguments);try{const p=T(()=>get('propostas',id),null);const c=p&&p.focal_contato&&V()&&V().contato(p.focal_contato);if(c&&typeof h==='string'&&h.indexOf('id="v298_ed"')<0){const et=T(()=>V().cfg().etapas.find(e=>e.id===V().etapaDe(c.id)).n,'');
   const b=`<div class="card p-2 mb-2 d-flex flex-row gap-2 align-items-center flex-wrap" id="v298_ed" style="background:rgba(0,113,227,.08);border-color:rgba(0,113,227,.35);font-size:13px"><i class="bi bi-person-check" aria-hidden="true"></i><span>Cliente do <b>CRM Focal</b>: <b>${E(c.nome)}</b> · ${E(c.canal)} · etapa ${E(et)} · ${N0(V().propsDe(c).length)} proposta(s) · as mudanças desta proposta aparecem na ficha sozinhas</span><button class="btn-soft ms-auto" style="font-size:12px" onclick="location.hash='#/fcclientes';setTimeout(()=>V295.ficha('${__H(J(c.id))}'),400)">Abrir a ficha ›</button></div>`;
   const i=h.indexOf('<div class="card');h=i>=0?h.slice(0,i)+b+h.slice(i):b+h}}catch(e){console.error('v298 editor',e)}return h};
 Object.keys(e0).forEach(k=>{try{g[k]=e0[k]}catch(e){}});g.__v298=true;SCREENS.editor=g}

/* ───────── 4 · Base › Mapa de entidades: as tabelas do CRM Focal (dono: CRM) ───────── */
const DONOS={focal_contatos:['nome','tel','canal','evento','interesses','cons','etapa','nota','d','cliente_id'],focal_visitas:['cid','d','t','cons','ouviu','prox'],focal_semanas:['ini','canal','inv','alc','cli'],focal_eventos:['n','tipo','ini','fim','rep']};
function mapa(){try{if(!S.db.donos||typeof S.db.donos!=='object')return;Object.keys(DONOS).forEach(t=>{if(!Array.isArray(S.db[t]))S.db[t]=[];if(!S.db.donos[t]){const o={};DONOS[t].forEach(f=>o[f]='crm');S.db.donos[t]=o}})}catch(e){}}
function quandoPronto(fn){if(W.__TREINO||!W.NUVEM_CONFIG||!W.NUVEM_CONFIG.url){setTimeout(fn,1500);return}if(W.__v172pronto){fn();return}W.addEventListener('v172-pronta',()=>setTimeout(fn,300),{once:true})}
quandoPronto(()=>{try{const antes=JSON.stringify(Object.keys(S.db.donos||{}));mapa();if(!(W.NUVEM_CONFIG&&W.NUVEM_CONFIG.somenteLeitura)&&JSON.stringify(Object.keys(S.db.donos||{}))!==antes)save()}catch(e){}});
/* sem esperar a nuvem, o mapa já mostra (só na tela; grava quando a nuvem confirmar) */
function ligaMapa(){const m0=SCREENS.dbmapa;if(typeof m0!=='function'||m0.__v298)return;const g=function(){mapa();return m0.apply(this,arguments)};Object.keys(m0).forEach(k=>{try{g[k]=m0[k]}catch(e){}});g.__v298=true;SCREENS.dbmapa=g}

/* ───────── 5 · Base › Exportar dados: listas prontas do CRM Focal ───────── */
function baixar(nome,abas){const blob=V192._xlsx(abas);const a=document.createElement('a');a.href=URL.createObjectURL(blob);a.download='SYSTAAG - '+nome+' - '+iso(new Date())+'.xlsx';document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
const LISTAS={
 contatos:{t:'Contatos do CRM Focal',fn(){const v=V();return [{nome:'Contatos',cols:[{h:'Entrou',t:'data'},{h:'Cliente'},{h:'Telefone'},{h:'Canal'},{h:'Evento'},{h:'Consultora'},{h:'Etapa'},{h:'Procura'},{h:'Visitas',t:'int'},{h:'Propostas',t:'int'},{h:'Vendido (R$)',t:'brl'}],
  rows:C().map(c=>[c.d,c.nome,c.tel,c.canal,T(()=>EV().find(e=>e.id===c.evento).n,''),c.cons,T(()=>v.cfg().etapas.find(e=>e.id===v.etapaDe(c.id)).n,''),(c.interesses||[]).join(', ')||c.interesse_txt||'',VI().filter(x=>x.cid===c.id).length,v.propsDe(c).length,v.propsDe(c).filter(p=>v.stP(p)==='vendida').reduce((s,p)=>s+v.valorP(p),0)])}]}},
 visitas:{t:'Visitas à loja Focal',fn(){return [{nome:'Visitas',cols:[{h:'Data',t:'data'},{h:'Cliente'},{h:'Canal'},{h:'Atendeu'},{h:'Tempo na loja'},{h:'O que ouviu'},{h:'Próximo passo'}],rows:VI().map(x=>{const c=V().contato(x.cid)||{};return [x.d,c.nome||'(contato apagado)',c.canal||'',x.cons||'',x.t||'',x.ouviu||'',x.prox||'']})}]}},
 semanas:{t:'Números da semana por rede (Focal)',fn(){return [{nome:'Números por canal',cols:[{h:'Semana',t:'data'},{h:'Rede'},{h:'Investido (R$)',t:'brl'},{h:'Alcance',t:'int'},{h:'Cliques / mensagens',t:'int'}],rows:SE().map(s=>[s.ini,s.canal,+s.inv||0,+s.alc||0,+s.cli||0])}]}}};
V()&&(V().exportar=k=>{const L=LISTAS[k];if(!L||!W.V192||!V192._xlsx)return;try{baixar(L.t,L.fn())}catch(e){try{toast('Não deu para gerar o Excel: '+e.message,true)}catch(x){}}});
function ligaExportar(){const x0=SCREENS.dbexportar;if(typeof x0!=='function'||x0.__v298)return;
 const g=function(){let h=x0.apply(this,arguments);try{if(typeof h==='string'&&V()&&h.indexOf('id="v298_exp"')<0){const n={contatos:C().length,visitas:VI().length,semanas:SE().length};
   h+=`<div class="card p-3 mt-3" id="v298_exp"><h6 class="mb-1">CRM Focal · listas prontas</h6><div class="sub mb-2" style="font-size:12px">Excel com filtros, direto da Base › Focal (CRM).</div><div class="d-flex gap-2 flex-wrap">${Object.keys(LISTAS).map(k=>`<button class="btn-soft" onclick="V295.exportar('${k}')"><i class="bi bi-file-earmark-excel me-1" aria-hidden="true"></i>${E(LISTAS[k].t)} · ${N0(n[k])}</button>`).join('')}</div></div>`}}catch(e){console.error('v298 exportar',e)}return h};
 Object.keys(x0).forEach(k=>{try{g[k]=x0[k]}catch(e){}});g.__v298=true;SCREENS.dbexportar=g}

/* ───────── 6 · Base › Lixeira: nomes de gente, não de tabela ───────── */
const ROTULO={focal_contatos:'Contato do CRM Focal',focal_visitas:'Visita à loja Focal',focal_semanas:'Números da semana (Focal)',focal_eventos:'Evento / promoção da Focal'};
function lixeira(){if(tela()!=='dblixeira')return;const m=document.getElementById('main');if(!m)return;const tw=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);const ns=[];while(tw.nextNode())if(/focal_(contatos|visitas|semanas|eventos)/.test(tw.currentNode.nodeValue))ns.push(tw.currentNode);
 ns.forEach(n=>{n.nodeValue=n.nodeValue.replace(/focal_(contatos|visitas|semanas|eventos)/g,k=>ROTULO[k]||k)})}

/* teclado: Enter/Espaço abre o que o clique abre */
document.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;if(!t||!t.closest||!t.closest('#v298_inicio,#v296_tile,#v296_ponte'))return;if(t.getAttribute('role')==='button'){e.preventDefault();t.dispatchEvent(new MouseEvent('click',{bubbles:true}))}});
/* ───────── ligações ───────── */
function liga(){ligaInicio();ligaLoja();ligaEditor();ligaMapa();ligaExportar()}
liga();
(function(){const rm=W.renderMain;const g=function(){const r=rm.apply(this,arguments);try{pedidosCRM();lixeira()}catch(e){}return r};g.__v298=true;W.renderMain=g;try{renderMain=g}catch(e){}})();
/* camadas que embrulham as telas depois desta (v171/v172 e as que redesenham) — religa se alguém trocar a função */
let n=0;const iv=setInterval(()=>{liga();if(++n>40)clearInterval(iv)},500);
try{const k=tela();if(['home','focal','dbmapa','dbexportar','dblixeira'].includes(k)||k==='editor')renderMain()}catch(e){}
})();
