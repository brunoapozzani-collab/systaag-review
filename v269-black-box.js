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
SCREENS.blackbox=function(){const L=V.lista();const ed=T(()=>S.db.params.black_box_em,null);
 const grupo=t=>{const g=L.filter(p=>V.tipo(p)===t);return `<h6 class="bbx-h">${t==='Cabo'?'Cabos':'Amplificadores'} · ${g.length}</h6>
  <table class="table table-sm bbx-t"><thead><tr><th>Produto</th><th class="text-end">Venda</th><th class="text-end">Custo</th><th class="text-end">Margem</th><th></th></tr></thead><tbody>
  ${g.map(p=>`<tr><td><b>${E(modelo(p))}</b> <span class="bbx-mut">${E(p.marca||'')}</span></td><td class="text-end bbx-mono">${RS(p.preco)}</td><td class="text-end bbx-mono">${RS(p.custo)}</td><td class="text-end bbx-mono">${PC(margem(p))}</td><td class="text-end"><button class="btn btn-sm btn-link text-danger" onclick="V269.tirar(${J(p.id)})">tirar</button></td></tr>`).join('')}</tbody></table>`};
 return `<div class="bbx-page"><h3>★ Black box</h3>
 <p class="bbx-mut" style="max-width:720px">Produtos de margem alta. O cliente vê e paga este produto; a obra recebe outro do mesmo tipo, mais barato, que o Estoque escolhe e compra. Só <b>cabo</b> e <b>amplificador</b> podem ser black box. Preço e custo vêm da Tabela de preços.</p>
 <div class="bbx-card">${grupo('Cabo')}${grupo('Amplificador')}
 <input class="form-control bbx-in" placeholder="+ colocar outro cabo ou amplificador: buscar pelo nome…" value="${E(UI.q)}" oninput="V269.busca(this.value)"><div id="bbx-res">${resultadosBase()}</div>
 <div class="bbx-mut" style="margin-top:10px;font-size:12px">${ed?`Última mudança: ${E(T(()=>new Date(ed.em).toLocaleDateString('pt-BR'),''))} · ${E(ed.por)}${ed.padrao?' (lista inicial)':''} · `:'Lista inicial (19 produtos das fotos do time) · '}<a href="javascript:void 0" onclick="V269.padrao()/* abre askConfirm() — o diálogo da página (v300, 11/12) */">voltar à lista inicial</a></div></div></div>`};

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
 const tile=x=>`<button class="bbx-tile" title="acrescentar 1 em ${E((bl.find(b=>b.id===sel)||{}).nome||'')}" onclick="V269.add(${J(p.id)},${J(x.id)})"><b>${E(modelo(x))}</b><span class="bbx-mono">${RS(x.preco)}</span><span class="bbx-pct">margem ${PC(margem(x))}</span></button>`;
 const grupo=t=>{const g=L.filter(x=>V.tipo(x)===t);return g.length?`<div class="bbx-gl">${t==='Cabo'?'🧵 Cabos':'🔊 Amplificadores'}</div><div class="bbx-tiles">${g.map(tile).join('')}</div>`:''};
 return `<div class="ccard bbx-np" id="v269-np"><div class="bbx-top"><div><div class="bbx-k">★ BLACK BOX · para chegar na miscelânea</div>
 <div class="bbx-mut" style="font-size:12.5px">O cliente vê este produto. A obra recebe outro ${'cabo ou amplificador'} mais barato — o Estoque escolhe. Preço e custo da Tabela de preços. <a href="#/blackbox">editar a lista</a></div></div>
 ${ja.length?`<div class="bbx-sum"><b>${N0(ja.length)}</b> linha${ja.length===1?'':'s'} ★ · venda <b>${RS(venda)}</b> · sobra <b>${RS(venda-custo)}</b></div>`:''}</div>
 ${bl.length?`<div class="bbx-onde">Colocar em <select onchange="V269.sel(${J(p.id)},this.value)">${bl.map(b=>`<option value="${E(b.id)}"${b.id===sel?' selected':''}>${E(b.nome)}</option>`).join('')}</select> <span class="bbx-mut">· um clique = 1 unidade; a quantidade se ajusta na linha</span></div>`:'<div class="bbx-mut">Crie um sistema primeiro.</div>'}
 ${grupo('Cabo')}${grupo('Amplificador')}</div>`}
const ANCORA='<h3 style="font-size:16px;font-weight:700;margin:6px 0 10px">Nesta proposta ·';
function enfeitaEditor(h,id){try{if(typeof h!=='string'||h.indexOf(ANCORA)<0||h.indexOf('id="v269-np"')>=0)return h;
 const p=get('propostas',id||String(location.hash).split('/')[2]);if(!p||vendida(p)||['focal','acustica','posvenda'].includes(p.linha))return h;
 const i=h.indexOf(ANCORA);return h.slice(0,i)+cartao(p)+h.slice(i)}catch(e){console.error('v269 editor',e);return h}}
function embrulha(nome){const f=SCREENS[nome];if(typeof f!=='function'||f.__v269)return;
 SCREENS[nome]=function(id){return enfeitaEditor(f.apply(this,arguments),id)};SCREENS[nome].__v269=true;Object.keys(f).forEach(k=>{try{SCREENS[nome][k]=f[k]}catch(e){}})}
/* 01/12 (Bruno): nada de cartão grande na página — o black box é uma bolha pequena no painel da margem (ver bolha()) */

/* ───── a ★ ao lado do nome real, nas telas internas ───── */
const ROTAS=/^#\/(editor|np|cotacoes|cotacao|obrascompras|compras|estoque|epainel|obra|obras|cortarrolo|consolidado|blackbox|produtos|base)/;
let mapa=null,mapaChave='';
function nomes(){const ids=V.ids();const k=ids.join('|');if(mapa&&k===mapaChave)return mapa;mapaChave=k;mapa=new Map();
 ids.forEach(id=>{const p=get('produtos',id);if(p)mapa.set(up(modelo(p)),p)});return mapa}
function achar(txt,mm){if(!txt||txt.length>400)return null;const t=up(txt);if(!t||t.length>160)return null;const m=mm||nomes();if(m.has(t))return m.get(t);
 const i=t.indexOf(' — ');if(i>0&&m.has(t.slice(0,i)))return m.get(t.slice(0,i));return null}
/* o cartão também entra direto na tela (outras camadas trocam SCREENS.editor depois desta; assim não depende da ordem) */
function cartaoNaTela(){const r=location.hash||'';if(!/^#\/(editor|np)\//.test(r)||document.getElementById('v269-np'))return;
 const h3=[...document.querySelectorAll('#main h3')].find(x=>/^Nesta proposta ·/.test(x.textContent.trim()));if(!h3)return;
 const p=T(()=>get('propostas',r.split('/')[2].split('?')[0]),null);if(!p||vendida(p)||['focal','acustica','posvenda'].includes(p.linha))return;
 h3.insertAdjacentHTML('beforebegin',cartao(p))}
/* ───── a bolha (01/12, Bruno: "um bubble pequeno, como os kits — para a miscelânea escolhem cabo ou amplificador") ─────
   Fica no painel da margem, no lugar do texto "De onde vêm". Cabo / Amplificador abre a escolha igual à dos kits. */
function bolha(){const r=location.hash||'';if(!/^#\/(editor|np)\//.test(r))return;const ml=document.querySelector('.meter .mlight');if(!ml||ml.dataset.bbx)return;
 const p=T(()=>get('propostas',r.split('/')[2].split('?')[0]),null);if(!p||vendida(p)||['focal','acustica','posvenda'].includes(p.linha))return;
 const ja=linhasBB(p);const venda=ja.reduce((a,x)=>a+(+x.l.qtd||0)*(+x.l.preco_unit||0)+(+x.l.misc||0),0);
 const custo=ja.reduce((a,x)=>a+(+x.l.qtd||0)*(+x.l.custo_unit||+T(()=>x.pr.custo,0)||0),0);
 ml.dataset.bbx='1';ml.classList.add('bbx-bub');
 ml.innerHTML=`<div class="bbx-bt"><b>★ Black box</b><span>para a miscelânea</span></div>
  <div class="bbx-bb"><button onclick="V269.escolher(${J(p.id)},'Cabo')">🧵 Cabo</button><button onclick="V269.escolher(${J(p.id)},'Amplificador')">🔊 Amplificador</button></div>
  ${ja.length?`<div class="bbx-bs">${N0(ja.length)} linha${ja.length===1?'':'s'} ★ · sobra ${RS(venda-custo)}</div>`:''}`}
/* passo 2 (01/12, Bruno: "o black box vai para a obra; só trocamos por outro produto do estoque — escolhemos o produto e onde ele vai"):
   quem monta a proposta escolhe o produto REAL do estoque e o sistema. A linha leva o preço do black box (o cliente paga ele)
   e fica "atendida com" o produto real — o mesmo campo do Ret/Troc (l.substituto), que Estoque, Cotação e A comprar já leem. */
/* unidades livres por produto — S.db.unidades é a fonte (unidades() não existe como global) */
function livresMapa(){const m=new Map();(S.db.unidades||[]).forEach(u=>{if(T(()=>bucketOf(u),'')==='livre')m.set(u.produto_id,(m.get(u.produto_id)||0)+1)});return m}
function reais(bb){const LM=livresMapa();const t=V.tipo(bb);const ja=new Set(V.ids());const re=t==='Cabo'?/cabo|bobina/i:/amplif/i;
 return prods().filter(p=>!ja.has(p.id)&&p.id!==bb.id&&(String(p.tipo_generico||'').trim()===t||(!p.tipo_generico&&re.test(p.nome||''))))
  .map(p=>({p,n:LM.get(p.id)||0})).sort((a,b)=>(b.n>0)-(a.n>0)||((+a.p.custo||0)>0?0:1)-((+b.p.custo||0)>0?0:1)||(+a.p.custo||0)-(+b.p.custo||0)||modelo(a.p).localeCompare(modelo(b.p),'pt-BR'))}
V.passo2=function(pid,bbId){const p=get('propostas',pid);const bb=get('produtos',bbId);const bl=T(()=>blocosDe(p),[]);if(!bl.length){alert('Crie um sistema primeiro.');return}
 const sel=UI.sel[pid]&&bl.find(b=>b.id===UI.sel[pid])?UI.sel[pid]:bl[0].id;const R=reais(bb);UI.q2='';
 const linhas=R.map(({p:x,n})=>`<div class="ccard bbx-r" data-q="${E((modelo(x)+' '+(x.marca||'')).toLowerCase())}" style="padding:10px 12px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><b>${E(modelo(x))}</b><div style="font-size:12px;color:#64748b">${E(x.marca||'')} · custo ${RS(x.custo)} · ${n?`<b style="color:#16a34a">${N0(n)} no estoque</b>`:'sem estoque (vai para A comprar)'}</div></div><button class="btn2 pri" onclick="V269.colocar(${J(pid)},${J(bbId)},${J(x.id)})">esta vai</button></div></div>`).join('');
 const html=`<div style="display:flex;justify-content:space-between;align-items:center"><h2>★ ${E(modelo(bb))}</h2><button class="btn2" onclick="V269.escolher(${J(pid)},${J(V.tipo(bb))})">← voltar</button></div>
  <p style="color:#64748b;font-size:13px">O cliente vê e paga <b>${E(modelo(bb))}</b> (${RS(bb.preco)}). Escolha o ${V.tipo(bb).toLowerCase()} do estoque que vai para a obra, e onde.</p>
  <div class="frm" style="grid-template-columns:1fr 1fr;margin-bottom:10px"><div><label>Onde vai (sistema)</label><select onchange="V269.sel(${J(pid)},this.value)">${bl.map(b=>`<option value="${E(b.id)}"${b.id===sel?' selected':''}>${E(b.nome)}</option>`).join('')}</select></div>
  <div><label>Buscar produto real</label><input placeholder="nome ou marca…" oninput="const q=this.value.toLowerCase();document.querySelectorAll('#np-ov .bbx-r').forEach(e=>e.style.display=e.dataset.q.includes(q)?'':'none')"></div></div>
  ${linhas||`<p>Nenhum ${V.tipo(bb).toLowerCase()} na Base.</p>`}`;
 try{NP.fecha()}catch(e){}const d=document.createElement('div');d.id='np-ov';d.className='np-ov';d.innerHTML=`<div class="box np">${html}</div>`;d.onclick=e=>{if(e.target===d)NP.fecha()};document.body.appendChild(d)};
V.colocar=function(pid,bbId,realId){const p=get('propostas',pid);const bl=T(()=>blocosDe(p),[]);const bid=UI.sel[pid]&&bl.find(b=>b.id===UI.sel[pid])?UI.sel[pid]:bl[0].id;
 const b=bl.find(x=>x.id===bid);const antes=new Set((b.itens||[]).map(l=>l.id));
 try{run(()=>A.addLinha(pid,bid,bbId,1),'★ Black box acrescentado')}catch(e){console.error('v269 colocar',e);return}
 const p2=get('propostas',pid);const b2=T(()=>blocosDe(p2).find(x=>x.id===bid),null);if(!b2)return;
 let l=(b2.itens||[]).find(x=>!antes.has(x.id)&&x.produto_id===bbId);
 if(!l)l=(b2.itens||[]).find(x=>x.produto_id===bbId&&!x.substituto)||null;
 if(l&&!l.substituto){l.substituto=realId;l.bb_real=true;try{put('propostas',p2,'★ black box '+modelo(get('produtos',bbId))+' → na obra: '+modelo(get('produtos',realId)))}catch(e){try{save()}catch(_){}}}
 else if(l&&l.substituto&&l.substituto!==realId){/* mesmo black box já existe neste sistema com outro produto real: linha nova separada */
  l.qtd=Math.max(0,(+l.qtd||0)-1);b2.itens.push({id:uid('l'),produto_id:bbId,qtd:1,preco_unit:l.preco_unit,custo_unit:l.custo_unit,misc:0,substituto:realId,bb_real:true});b2.itens=b2.itens.filter(x=>+x.qtd>0);
  try{put('propostas',p2,'★ black box com outro produto real')}catch(e){try{save()}catch(_){}}}
 try{NP.fecha()}catch(e){}rer()};
V.escolher=function(pid,tipo){const p=get('propostas',pid);const bl=T(()=>blocosDe(p),[]);const L=V.lista().filter(x=>V.tipo(x)===tipo);
 const sel=UI.sel[pid]&&bl.find(b=>b.id===UI.sel[pid])?UI.sel[pid]:(bl[0]&&bl[0].id);
 const html=`<div style="display:flex;justify-content:space-between;align-items:center"><h2>${tipo==='Cabo'?'🧵 Black box · Cabos':'🔊 Black box · Amplificadores'}</h2><button class="btn2" onclick="NP.fecha()">fechar</button></div>
  <p style="color:#64748b;font-size:13px">1) escolha o black box que o cliente vê · 2) escolha o ${tipo.toLowerCase()} do estoque que vai para a obra e onde. Preço e custo da Tabela de preços. <a href="#/blackbox" onclick="NP.fecha()">editar a lista</a></p>
  ${bl.length?`<div class="frm" style="grid-template-columns:1fr 1fr;margin-bottom:10px"><div><label>Em qual sistema</label><select onchange="V269.sel(${J(pid)},this.value)">${bl.map(b=>`<option value="${E(b.id)}"${b.id===sel?' selected':''}>${E(b.nome)}</option>`).join('')}</select></div></div>`:'<p style="color:#b45309">Crie um sistema primeiro (escolha um kit ou "Novo ambiente").</p>'}
  ${L.map(x=>`<div class="ccard" style="padding:12px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><b>${E(modelo(x))}</b><div style="font-size:12px;color:#64748b">${E(x.marca||'')} · margem <b style="color:#16a34a">${PC(margem(x))}</b></div></div><div style="text-align:right"><b class="mono">${RS(x.preco)}</b><div><button class="btn2 pri" ${bl.length?'':'disabled'} onclick="V269.passo2(${J(pid)},${J(x.id)})">usar</button></div></div></div></div>`).join('')||'<p>Nenhum produto nesta lista.</p>'}`;
 try{NP.fecha()}catch(e){}const d=document.createElement('div');d.id='np-ov';d.className='np-ov';d.innerHTML=`<div class="box np">${html}</div>`;d.onclick=e=>{if(e.target===d)NP.fecha()};document.body.appendChild(d)};
/* v300 (11/12/2026, auditoria camada 26): cada célula é conferida UMA vez (enquanto o texto dela não mudar) e o mapa de nomes é montado uma vez por passada — antes, cada mudança na tela reconferia milhares de células e remontava o mapa para cada uma (~60% do tempo de desenho do Início). Mesmo resultado. */
const _visto=new WeakMap();
function marca(){const r=location.hash||'';if(!ROTAS.test(r))return;const naProposta=/^#\/(editor|np)/.test(r);const _m=nomes();
 try{bolha()}catch(e){console.error('v269 bolha',e)}
 const els=document.querySelectorAll('#main b, #main td, #main strong, #main a, #main span, .np b, table b, table td');
 els.forEach(el=>{if(el.dataset.bbx||el.childElementCount>0||el.closest('.bbx-np,.bbx-page,.bbx-chip,[data-cliente],.modo-cliente'))return;
  const _t=el.textContent,_k=_t+'\u0001'+mapaChave;if(_visto.get(el)===_k)return;_visto.set(el,_k);const p=achar(_t,_m);if(!p)return;el.dataset.bbx='1';
  const s=document.createElement('span');s.className='bbx-chip';s.title='Black box: o cliente vê este produto; a obra recebe outro '+V.tipo(p).toLowerCase()+' mais barato, escolhido pelo Estoque';
  s.textContent=naProposta?'★ black box':'★ black box · comprar outro '+V.tipo(p).toLowerCase();el.appendChild(s)})}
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
.bbx-bub{border:1px solid #facc15!important;background:#fffbeb!important;color:#0f172a!important;border-radius:14px!important;padding:10px 12px!important}
.bbx-bt{display:flex;gap:6px;align-items:baseline;font-size:13px}.bbx-bt span{color:#92400e;font-size:12px}
.bbx-bb{display:flex;gap:6px;margin-top:8px}.bbx-bb button{flex:1;border:1px solid #e5e7eb;background:#fff;border-radius:999px;padding:6px 8px;font-size:12.5px;font-weight:600;cursor:pointer}.bbx-bb button:hover{border-color:#eab308;background:#fef9c3}
.bbx-bs{margin-top:6px;font-size:12px;color:#475569}
/* linha de black box: o nome NÃO aparece riscado (o riscado é do Ret/Troc = trocado); só a ★ e o "atendido com" */
b.swapped:has(.bbx-chip){text-decoration:none!important;opacity:1!important;color:inherit!important}
.bbx-vazio{padding:8px 10px;color:#64748b;font-size:12.5px}`;
document.head.appendChild(css);
})();
