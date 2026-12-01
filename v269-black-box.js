/* =====================================================================================================
   v269 · BLACK BOX (Bruno, 01/12/2026)
   Pedido (time comercial: "já utilizamos custo de um produto com o venda de outro (o que está no descritivo)" ·
   "trabalhar com tg_black box"): um lugar próprio, dentro da criação da proposta, para os produtos BLACK BOX — produtos de
   margem alta que o cliente vê e paga, mas que na obra são atendidos por OUTRO produto, mais barato, que o Estoque compra.
   Servem para chegar à miscelânea/margem que a proposta precisa.
   Regras do Bruno (01/12):
     · quais são: os 19 das fotos do time (TG_CABLES: Crossland 14/2C e 14/4C, Turbilion Ice 12/14/16/18 bobina;
       TG_INTEGRATION: AAT PA-200, PA-60, PM-1 G2, PM-4 G2, PMS 100, DB-DS1200, DS400, DS800, DS800/70, DS1600Y, QS1200,
       QS1600, QS1.2K). Hoje só dois tipos podem ser black box: CABO e AMPLIFICADOR — por isso o Estoque sabe que pode
       trocar por outro do mesmo tipo. A lista mora na Base (S.db.params.black_box) e se edita em #/blackbox;
     · preço e custo: os da Tabela de preços, como já estão (a Tabela já guarda venda de um com o custo do outro) —
       nenhuma conta nova; o motor de preço (M.resumo) não muda;
     · a ★ aparece só nas telas internas (proposta, Estoque, Cotações, compras da obra). O cliente nunca vê: a vista do
       cliente, o link e o PDF só mostram o nome genérico (v235), e a ★ procura o nome real do produto;
     · não existe CEP no SYSTAAG da Vercel — nada aqui mexe nisso.
   Nenhuma escrita nova na abertura: a lista padrão é calculada pelo nome; só quem edita em #/blackbox grava params.black_box.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v269)return;window.__v269=true;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=v=>E(JSON.stringify(v));
const N0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const RS=v=>(v<-0.5?'−':'')+'R$ '+N0(Math.abs(+v||0));
const PC=v=>(Math.round((+v||0)*1000)/10).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const up=s=>String(s==null?'':s).trim().toUpperCase().replace(/\s+/g,' ');
const login=()=>T(()=>me().login,'')||'sistema';
const rer=()=>{try{render()}catch(e){try{renderMain()}catch(_){}}};
try{if(typeof LABEL==='object')LABEL.blackbox='Black box'}catch(e){}

/* os 19 das fotos — usados enquanto a Base não tem a lista editada */
const PADRAO=['CROSSLAND-14/2C','CROSSLAND-14/4C','Turbilion Ice 12 - Bobina','Turbilion Ice 14 - Bobina','Turbilion Ice 16 - Bobina',
 'Turbilion Ice 18 - Bobina','AAT PA-200','AAT PA-60','AAT PM-1 G2','AAT PM-4 G2','AAT PMS 100','DB-DS1200','DB-DS400','DB-DS800',
 'DB-DS800/70','DB-DS1600Y','DB-QS1200','DB-QS1600','DB-QS1.2K'];
const TIPOS_OK=['Cabo','Amplificador'];
const vivo=p=>p&&!p.inativo&&!p._apagado&&!p.merged_into;
const modelo=p=>String(p&&p.nome||'').split(' — ')[0].trim();
const prods=()=>(S.db.produtos||[]).filter(vivo);

const V=window.V269={};
/* tipo de troca: Cabo ou Amplificador (o PMS 100 é amplificador de subwoofer) */
V.tipo=p=>{const t=String(p&&p.tipo_generico||'').trim();if(/cabo/i.test(t))return 'Cabo';if(/amplif/i.test(t))return 'Amplificador';
 const n=up(modelo(p));if(/CROSSLAND|TURBILION|CABO/.test(n))return 'Cabo';return 'Amplificador'};
V.ids=function(){const L=T(()=>S.db.params.black_box,null);
 if(Array.isArray(L))return L.filter(id=>vivo(T(()=>get('produtos',id),null)));
 /* um registro por modelo: a Base tem duplicados (ex.: DB-QS1600 ×3) — vale o da linha da Tabela que o time marcou
    (fabricante TG_CABLES / TG_INTEGRATION, status OK) */
 const nomes=new Set(PADRAO.map(up));const por=new Map();
 const nota=p=>(/^TG_(CABLES|INTEGRATION)$/i.test(String(p.marca||'').trim())?2:0)+(String(p.status||'OK').toUpperCase()==='OK'?1:0);
 prods().forEach(p=>{const k=up(modelo(p));if(!nomes.has(k))return;const a=por.get(k);if(!a||nota(p)>nota(a))por.set(k,p)});
 return [...por.values()].map(p=>p.id)};
V.eh=id=>V.ids().includes(id);
V.lista=()=>V.ids().map(id=>get('produtos',id)).filter(Boolean)
 .sort((a,b)=>V.tipo(a).localeCompare(V.tipo(b),'pt-BR')||modelo(a).localeCompare(modelo(b),'pt-BR'));
const margem=p=>{const v=+p.preco||0,c=+p.custo||0;return v>0?(v-c)/v:0};

/* ───── editar a lista (Base) ───── */
function grava(ids,msg){S.db.params=S.db.params||{};S.db.params.black_box=[...new Set(ids)];
 S.db.params.black_box_em={em:new Date().toISOString(),por:login()};
 try{log('produtos','v269',msg)}catch(e){}try{save()}catch(e){console.error('v269 save',e)}rer()}
V.tirar=function(id){const p=get('produtos',id);grava(V.ids().filter(x=>x!==id),'Black box: tirou '+modelo(p))};
V.por=function(id){const p=get('produtos',id);if(!p)return;
 if(!TIPOS_OK.includes(V.tipo(p))){alert('Só cabo ou amplificador pode ser black box.');return}
 grava(V.ids().concat(id),'Black box: colocou '+modelo(p))};
V.padrao=function(){if(!confirm('Voltar à lista inicial dos 19 produtos?'))return;
 S.db.params=S.db.params||{};delete S.db.params.black_box;S.db.params.black_box_em={em:new Date().toISOString(),por:login(),padrao:true};
 try{log('produtos','v269','Black box: voltou à lista inicial')}catch(e){}try{save()}catch(e){}rer()};
const UI=S.bbx=S.bbx||{q:'',sel:{}};
V.busca=v=>{UI.q=v;const el=document.getElementById('bbx-res');if(el)el.innerHTML=resultadosBase()};
function resultadosBase(){const q=up(UI.q);if(q.length<2)return '';const ja=new Set(V.ids());
 const rs=prods().filter(p=>!ja.has(p.id)&&TIPOS_OK.includes(String(p.tipo_generico||'').trim())&&up(modelo(p)+' '+(p.marca||'')).includes(q)).slice(0,20);
 if(!rs.length)return '<div class="bbx-vazio">nenhum cabo ou amplificador com esse nome</div>';
 return rs.map(p=>`<div class="bbx-res" onclick="V269.por(${J(p.id)})"><span><b>${E(modelo(p))}</b> <span class="bbx-mut">${E(p.marca||'')} · ${E(V.tipo(p))}</span></span><span class="bbx-mono">${RS(p.preco)} · margem ${PC(margem(p))}</span></div>`).join('')}
/* ───── v270 (01/12): na Base, cada black box aponta para o produto REAL do SYSTAAG que a obra recebe ─────
   Bruno: "whenever we choose this product they actually mean another product in systaag". Guardado num lugar só,
   S.db.params.black_box_real = { idBlackBox: idProdutoReal }. Vazio = "o Estoque escolhe" (mesmo tipo).
   Na proposta, a linha do black box ganha l.substituto = produto real — o MESMO campo do Ret/Troc ("atendido com X,
   preço do cliente mantido"), que Estoque, Cotação, reservas e A comprar já leem (l.substituto||l.produto_id).
   O preço e o custo da linha continuam os da Tabela (a margem da proposta não muda). */
const mapa_=()=>T(()=>S.db.params.black_box_real,{})||{};
V.real=id=>{const r=mapa_()[id];const p=r?T(()=>get('produtos',r),null):null;return vivo(p)?p:null};
V.opcoesReal=bb=>{const t=V.tipo(bb);const ja=new Set(V.ids());return prods().filter(p=>!ja.has(p.id)&&p.id!==bb.id&&String(p.tipo_generico||'').trim()===t)
 .sort((a,b)=>(+a.custo||0)-(+b.custo||0)||modelo(a).localeCompare(modelo(b),'pt-BR'))};
V.setReal=function(bbId,realId){const bb=get('produtos',bbId);S.db.params=S.db.params||{};const m=Object.assign({},mapa_());
 if(realId)m[bbId]=realId;else delete m[bbId];S.db.params.black_box_real=m;
 const r=realId?get('produtos',realId):null;
 try{log('produtos','v270','Black box '+modelo(bb)+': na obra vai '+(r?modelo(r):'— o Estoque escolhe'))}catch(e){}try{save()}catch(e){console.error('v270 save',e)}rer()};
function selReal(bb,cls){const r=V.real(bb.id);const ops=V.opcoesReal(bb);
 return `<select class="${cls||'form-select form-select-sm'}" onchange="V269.setReal(${J(bb.id)},this.value)"><option value="">— o Estoque escolhe (${E(V.tipo(bb).toLowerCase())}) —</option>${r&&!ops.some(o=>o.id===r.id)?`<option value="${E(r.id)}" selected>${E(modelo(r))}</option>`:''}${ops.map(o=>`<option value="${E(o.id)}"${r&&r.id===o.id?' selected':''}>${E(modelo(o))} · ${E(o.marca||'')} · custo ${RS(o.custo)}</option>`).join('')}</select>`}
V.selReal=selReal;
/* a linha nova de um black box já nasce "atendida com" o produto real (só propostas não vendidas; vendida segue o Ret/Troc) */
V.ligar=function(p){let n=0;if(!p||vendida(p))return 0;T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(l=>{if(l.substituto||!V.eh(l.produto_id))return;const r=V.real(l.produto_id);if(r){l.substituto=r.id;l.bb_real=true;n++}}));
 if(n){try{put('propostas',p,'★ black box: '+n+' linha(s) atendida(s) com o produto real')}catch(e){try{save()}catch(_){}}}return n};
try{if(window.A&&typeof A.addLinha==='function'&&!A.addLinha.__v270){const f=A.addLinha;A.addLinha=function(pid){const r=f.apply(this,arguments);try{if(V.eh(arguments[2]))V.ligar(get('propostas',pid))}catch(e){console.error('v270 ligar',e)}return r};A.addLinha.__v270=true}}catch(e){}
V.ligarAqui=function(pid){const n=V.ligar(get('propostas',pid));try{toast(n?n+' linha(s) ★ ligada(s) ao produto real':'Nada a ligar: falta escolher o produto real na Base')}catch(e){}rer()};

SCREENS.blackbox=function(){const L=V.lista();const ed=T(()=>S.db.params.black_box_em,null);
 const grupo=t=>{const g=L.filter(p=>V.tipo(p)===t);return `<h6 class="bbx-h">${t==='Cabo'?'Cabos':'Amplificadores'} · ${g.length}</h6>
  <table class="table table-sm bbx-t"><thead><tr><th>Produto</th><th class="text-end">Venda</th><th class="text-end">Custo</th><th class="text-end">Margem</th><th>Na obra vai</th><th></th></tr></thead><tbody>
  ${g.map(p=>`<tr><td><b>${E(modelo(p))}</b> <span class="bbx-mut">${E(p.marca||'')}</span></td><td class="text-end bbx-mono">${RS(p.preco)}</td><td class="text-end bbx-mono">${RS(p.custo)}</td><td class="text-end bbx-mono">${PC(margem(p))}</td><td style="min-width:260px">${selReal(p)}</td><td class="text-end"><button class="btn btn-sm btn-link text-danger" onclick="V269.tirar(${J(p.id)})">tirar</button></td></tr>`).join('')}</tbody></table>`};
 return `<div class="bbx-page"><h3>★ Black box</h3>
 <p class="bbx-mut" style="max-width:720px">Produtos de margem alta. O cliente vê e paga este produto; a obra recebe o produto de <b>Na obra vai</b> — é ele que entra no Estoque, na Cotação e no A comprar (vazio = o Estoque escolhe outro do mesmo tipo). Só <b>cabo</b> e <b>amplificador</b> podem ser black box. Preço e custo vêm da Tabela de preços.</p>
 <div class="bbx-card">${grupo('Cabo')}${grupo('Amplificador')}
 <input class="form-control bbx-in" placeholder="+ colocar outro cabo ou amplificador: buscar pelo nome…" value="${E(UI.q)}" oninput="V269.busca(this.value)"><div id="bbx-res">${resultadosBase()}</div>
 <div class="bbx-mut" style="margin-top:10px;font-size:12px">${ed?`Última mudança: ${E(T(()=>new Date(ed.em).toLocaleDateString('pt-BR'),''))} · ${E(ed.por)}${ed.padrao?' (lista inicial)':''} · `:'Lista inicial (19 produtos das fotos do time) · '}<a href="javascript:void 0" onclick="V269.padrao()">voltar à lista inicial</a></div></div></div>`};

/* ───── na proposta: o cartão "★ Black box" no passo Sistemas / Cabeamento ───── */
const vendida=p=>!!p&&(['vendida','em_obra','concluida'].includes(p.estado)||!!p.vendida_em);
function linhasBB(p){const out=[];T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(l=>{if(V.eh(l.produto_id))out.push({b,l,pr:get('produtos',l.produto_id)})}));return out}
V.add=function(pid,prodId){const p=get('propostas',pid);const bl=T(()=>blocosDe(p),[]);if(!bl.length){alert('Crie um sistema primeiro (escolha um kit ou "Novo ambiente").');return}
 const bid=UI.sel[pid]&&bl.find(b=>b.id===UI.sel[pid])?UI.sel[pid]:bl[0].id;
 try{run(()=>A.addLinha(pid,bid,prodId,1),'★ Black box acrescentado')}catch(e){console.error('v269 add',e)}};
V.sel=(pid,bid)=>{UI.sel[pid]=bid};
function cartao(p){const bl=T(()=>blocosDe(p),[]);const L=V.lista();const ja=linhasBB(p);
 const venda=ja.reduce((a,x)=>a+(+x.l.qtd||0)*(+x.l.preco_unit||0)+(+x.l.misc||0),0);
 const custo=ja.reduce((a,x)=>a+(+x.l.qtd||0)*(+x.l.custo_unit||+T(()=>x.pr.custo,0)||0),0);
 const sel=UI.sel[p.id]&&bl.find(b=>b.id===UI.sel[p.id])?UI.sel[p.id]:(bl[0]&&bl[0].id);
 const semLiga=ja.filter(x=>!x.l.substituto&&V.real(x.l.produto_id)).length;
 const tile=x=>`<button class="bbx-tile" title="acrescentar 1 em ${E((bl.find(b=>b.id===sel)||{}).nome||'')}" onclick="V269.add(${J(p.id)},${J(x.id)})"><b>${E(modelo(x))}</b><span class="bbx-mono">${RS(x.preco)}</span><span class="bbx-pct">margem ${PC(margem(x))}</span><span class="bbx-real">${V.real(x.id)?'obra: '+E(modelo(V.real(x.id))):'obra: Estoque escolhe'}</span></button>`;
 const grupo=t=>{const g=L.filter(x=>V.tipo(x)===t);return g.length?`<div class="bbx-gl">${t==='Cabo'?'🧵 Cabos':'🔊 Amplificadores'}</div><div class="bbx-tiles">${g.map(tile).join('')}</div>`:''};
 return `<div class="ccard bbx-np" id="v269-np"><div class="bbx-top"><div><div class="bbx-k">★ BLACK BOX · para chegar na miscelânea</div>
 <div class="bbx-mut" style="font-size:12.5px">O cliente vê este produto. A obra recebe outro ${'cabo ou amplificador'} mais barato — o Estoque escolhe. Preço e custo da Tabela de preços. <a href="#/blackbox">editar a lista</a></div></div>
 ${ja.length?`<div class="bbx-sum"><b>${N0(ja.length)}</b> linha${ja.length===1?'':'s'} ★ · venda <b>${RS(venda)}</b> · sobra <b>${RS(venda-custo)}</b></div>`:''}</div>
 ${bl.length?`<div class="bbx-onde">Colocar em <select onchange="V269.sel(${J(p.id)},this.value)">${bl.map(b=>`<option value="${E(b.id)}"${b.id===sel?' selected':''}>${E(b.nome)}</option>`).join('')}</select> <span class="bbx-mut">· um clique = 1 unidade; a quantidade se ajusta na linha</span></div>`:'<div class="bbx-mut">Crie um sistema primeiro.</div>'}
 ${semLiga?`<div class="bbx-onde" style="margin-top:8px">${semLiga} linha(s) ★ ainda sem o produto real <button class="btn2" onclick="V269.ligarAqui(${J(p.id)})">ligar ao produto real</button></div>`:''}${grupo('Cabo')}${grupo('Amplificador')}</div>`}
const ANCORA='<h3 style="font-size:16px;font-weight:700;margin:6px 0 10px">Nesta proposta ·';
function enfeitaEditor(h,id){try{if(typeof h!=='string'||h.indexOf(ANCORA)<0||h.indexOf('id="v269-np"')>=0)return h;
 const p=get('propostas',id||String(location.hash).split('/')[2]);if(!p||vendida(p)||['focal','acustica','posvenda'].includes(p.linha))return h;
 const i=h.indexOf(ANCORA);return h.slice(0,i)+cartao(p)+h.slice(i)}catch(e){console.error('v269 editor',e);return h}}
function embrulha(nome){const f=SCREENS[nome];if(typeof f!=='function'||f.__v269)return;
 SCREENS[nome]=function(id){return enfeitaEditor(f.apply(this,arguments),id)};SCREENS[nome].__v269=true;Object.keys(f).forEach(k=>{try{SCREENS[nome][k]=f[k]}catch(e){}})}
embrulha('editor');embrulha('np');
/* telas que chegam depois (v234 troca SCREENS.editor ao carregar) */
setTimeout(()=>{embrulha('editor');embrulha('np')},0);

/* ───── a ★ ao lado do nome real, nas telas internas ───── */
const ROTAS=/^#\/(produto|editor|np|cotacoes|cotacao|obrascompras|compras|estoque|epainel|obra|obras|cortarrolo|consolidado|blackbox|produtos|base)/;
let mapa=null,mapaChave='';
function nomes(){const ids=V.ids();const k=ids.join('|');if(mapa&&k===mapaChave)return mapa;mapaChave=k;mapa=new Map();
 ids.forEach(id=>{const p=get('produtos',id);if(p)mapa.set(up(modelo(p)),p)});return mapa}
function achar(txt){const t=up(txt);if(!t||t.length>160)return null;const m=nomes();if(m.has(t))return m.get(t);
 const i=t.indexOf(' — ');if(i>0&&m.has(t.slice(0,i)))return m.get(t.slice(0,i));return null}
/* o cartão também entra direto na tela (outras camadas trocam SCREENS.editor depois desta; assim não depende da ordem) */
function cartaoNaTela(){const r=location.hash||'';if(!/^#\/(editor|np)\//.test(r)||document.getElementById('v269-np'))return;
 const h3=[...document.querySelectorAll('#main h3')].find(x=>/^Nesta proposta ·/.test(x.textContent.trim()));if(!h3)return;
 const p=T(()=>get('propostas',r.split('/')[2].split('?')[0]),null);if(!p||vendida(p)||['focal','acustica','posvenda'].includes(p.linha))return;
 h3.insertAdjacentHTML('beforebegin',cartao(p))}
/* página do produto (#/produto/<id>, onde a Base › Produtos abre): o lugar do black box */
function cartaoProduto(){const r=location.hash||'';const m=r.match(/^#\/produto\/([^?\/]+)/);if(!m||document.getElementById('v270-prod'))return;
 const p=T(()=>get('produtos',decodeURIComponent(m[1])),null);if(!p)return;const eh=V.eh(p.id);const t=String(p.tipo_generico||'').trim();
 const podeSer=TIPOS_OK.includes(t)||eh;if(!podeSer)return;const alvo=document.querySelector('#main .row');if(!alvo)return;
 const real=V.real(p.id);
 const html=eh?`<div class="card p-3 mb-3 bbx-prod" id="v270-prod"><div class="d-flex flex-wrap gap-3 align-items-center"><div style="flex:1;min-width:280px">
   <div class="bbx-k">★ BLACK BOX</div><div style="font-size:13px;margin-top:2px">O cliente vê e paga <b>${E(modelo(p))}</b>. Na obra, o SYSTAAG usa:</div>
   <div style="margin-top:8px;max-width:520px">${selReal(p)}</div>
   ${real?`<div class="bbx-mut" style="font-size:12px;margin-top:6px">Venda ${RS(p.preco)} (desta) · custo da Tabela ${RS(p.custo)} · custo de ${E(modelo(real))}: ${RS(real.custo)}. Estoque, Cotação e A comprar contam <b>${E(modelo(real))}</b>.</div>`:`<div class="bbx-mut" style="font-size:12px;margin-top:6px">Sem produto escolhido: o Estoque escolhe outro ${E(V.tipo(p).toLowerCase())} na hora da compra.</div>`}</div>
   <div class="text-end"><a class="btn btn-sm btn-link" href="#/blackbox">todos os black box</a><br><button class="btn btn-sm btn-link text-danger" onclick="V269.tirar(${J(p.id)})">deixar de ser black box</button></div></div></div>`
  :`<div class="card p-2 px-3 mb-3" id="v270-prod" style="font-size:13px"><span class="bbx-mut">${E(t)} — pode ser black box (o cliente vê este, a obra recebe outro).</span> <button class="btn btn-sm btn-link" onclick="V269.por(${J(p.id)})">★ Tornar black box</button></div>`;
 alvo.insertAdjacentHTML('beforebegin',html)}
function marca(){const r=location.hash||'';if(!ROTAS.test(r))return;const naProposta=/^#\/(editor|np)/.test(r);
 try{cartaoNaTela()}catch(e){console.error('v269 cartão',e)}
 try{cartaoProduto()}catch(e){console.error('v270 produto',e)}
 const els=document.querySelectorAll('#main b, #main td, #main strong, #main a, #main span, .np b, table b, table td');
 els.forEach(el=>{if(el.dataset.bbx||el.childElementCount>0||el.closest('.bbx-np,.bbx-page,.bbx-chip,[data-cliente],.modo-cliente'))return;
  const p=achar(el.textContent);if(!p)return;el.dataset.bbx='1';
  const s=document.createElement('span');s.className='bbx-chip';s.title='Black box: o cliente vê este produto; a obra recebe outro '+V.tipo(p).toLowerCase()+' mais barato, escolhido pelo Estoque';
  const rr=V.real(p.id);s.textContent=naProposta?'★ black box':(rr?'★ black box · na obra: '+modelo(rr):'★ black box · comprar outro '+V.tipo(p).toLowerCase());el.appendChild(s)})}
let fila=0;const agenda=()=>{if(fila)return;fila=requestAnimationFrame(()=>{fila=0;try{marca()}catch(e){console.error('v269 marca',e)}})};
try{new MutationObserver(agenda).observe(document.body,{childList:true,subtree:true})}catch(e){}
window.addEventListener('hashchange',agenda);agenda();

/* ───── estilo ───── */
const css=document.createElement('style');css.textContent=`
.bbx-chip{display:inline-block;margin-left:6px;padding:1px 7px;border-radius:999px;background:#111827;color:#facc15;font:600 10.5px/1.6 inherit;letter-spacing:.02em;white-space:nowrap;vertical-align:middle}
.bbx-np{border:1px solid #e5e7eb;border-left:4px solid #facc15;background:#fff;color:#0f172a}
.bbx-np a{color:#b45309;font-weight:600}.bbx-np .bbx-mut{color:#64748b}
.bbx-top{display:flex;gap:12px;justify-content:space-between;align-items:flex-start;flex-wrap:wrap;margin-bottom:10px}
.bbx-k{font-size:11px;letter-spacing:.12em;color:#0f172a;font-weight:800}.bbx-k::first-letter{color:#eab308}
.bbx-sum{background:#111827;color:#fff;border-radius:10px;padding:6px 10px;font-size:13px;white-space:nowrap}
.bbx-onde{font-size:13px;margin-bottom:8px;color:#334155}.bbx-onde select{background:#fff;color:#0f172a;border:1px solid #cbd5e1;border-radius:8px;padding:3px 6px}
.bbx-gl{font-size:12px;font-weight:700;margin:10px 0 6px;color:#334155}
.bbx-tiles{display:grid;grid-template-columns:repeat(auto-fill,minmax(150px,1fr));gap:8px}
.bbx-tile{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;background:#1f2937;border:1px solid #374151;border-radius:12px;padding:8px 10px;color:#fff;cursor:pointer;transition:transform .12s,border-color .12s}
.bbx-tile:hover{transform:translateY(-1px);border-color:#facc15}.bbx-tile b{font-size:12.5px}
.bbx-pct{font-size:11px;color:#4ade80;font-weight:700}
.bbx-mono{font-variant-numeric:tabular-nums}.bbx-mut{color:#64748b}
.bbx-page{max-width:980px}.bbx-card{background:#fff;border:1px solid #e5e7eb;border-radius:14px;padding:16px}
.bbx-h{margin:10px 0 6px;font-weight:700}.bbx-in{margin-top:12px}
.bbx-res{display:flex;justify-content:space-between;gap:10px;padding:7px 10px;border-bottom:1px solid #f1f5f9;cursor:pointer}.bbx-res:hover{background:#fefce8}
.bbx-real{font-size:10.5px;color:#cbd5e1}.bbx-prod{border-left:4px solid #facc15}
.bbx-vazio{padding:8px 10px;color:#64748b;font-size:12.5px}`;
document.head.appendChild(css);
})();
