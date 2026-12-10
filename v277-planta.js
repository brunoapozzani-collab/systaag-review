/* =====================================================================================================
   v277 · PLANTA → PROPOSTA (Bruno, 03/12/2026)
   Pedido: "o que criamos no chat, em toda proposta": no passo Plantas a pessoa sobe a planta limpa, desenha os ambientes (com a área
   de cada um), coloca os símbolos do modelo TAAG 2026 onde cada coisa fica — e isso CRIA os equipamentos da proposta. Depois vai a
   Sistemas conferir os produtos (trocar, pôr black box, kits, rack) e, em Arquivos gerados, sai a proposta comercial de 55 páginas
   no modelo "Proposta Taag 2026" (v277-gerador.js).
   Regras do Bruno (01–03/12/2026):
     · quem coloca é o consultor (ferramenta interna); a planta MANDA na quantidade: cada símbolo colocado = 1 na proposta;
     · Opções A/B/C têm as MESMAS posições na planta — só o produto muda (a planta mora na proposta principal do grupo);
     · símbolos = os da legenda do modelo 2026; página de planta recorta os ambientes usados; iluminação por ÁREA (cada ambiente
       recebe a área: Área Social, Suíte Master, Área de Serviço, Demais Áreas); para o cliente só nome genérico;
     · plantas chegam em PDF, imagem e DWG (DWG: converter para PDF antes — o navegador não abre DWG).
   Como liga ao que já existe (nada de motor novo):
     · cada sistema (Som e Iluminação: sistema + área) vira UM bloco da proposta, marcado planta_key; cada tipo de símbolo vira UMA
       linha marcada planta_tipo, com o produto padrão do tipo (o mais usado nas propostas da Base, da Categoria comercial certa) —
       em Sistemas a pessoa troca o produto (A.npTrocarLinha) e a troca fica; a quantidade continua vindo da planta;
     · linhas e blocos sem marca (kits, rack, black box, avulsos) nunca são mexidos por esta camada;
     · pontos (TV, rede, cortina, previsões, aparelhos do cliente) aparecem na planta e no documento, sem linha de produto;
     · proposta vendida: a planta abre só para ver (a composição muda por Ret/Troc);
     · a imagem da planta vai para o Vercel Blob (/api/arquivo) — todo computador vê; a tabela compartilhada guarda só o endereço.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v277)return;window.__v277=true;
if(typeof S==='undefined'||!S.db||!window.NP)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=v=>E(JSON.stringify(v));
const N0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const prop=id=>T(()=>get('propostas',id),null);
const prod=id=>T(()=>get('produtos',id),null);
const vendida=p=>!!p&&(['vendida','em_obra','concluida'].includes(p.estado)||!!p.vendida_em);
const rer=()=>{try{render()}catch(e){try{renderMain()}catch(_){}}};
const PL=window.PLANTANP={};
const UI=S.p277=S.p277||{pav:{},sis:'som',tipo:null,modo:null,sel:null,cat:null,sym:null,carregando:false,erro:''};

/* ───── o mesmo catálogo e os mesmos símbolos do gerador (modelo/…) — uma fonte só ───── */
PL.carregar=async function(){if(UI.cat&&UI.sym)return;if(UI.carregando)return;UI.carregando=true;
 try{const [c,s]=await Promise.all([fetch('modelo/catalogo-planta.json').then(r=>{if(!r.ok)throw new Error('catálogo '+r.status);return r.json()}),
   fetch('modelo/simbolos.json').then(r=>{if(!r.ok)throw new Error('símbolos '+r.status);return r.json()})]);UI.cat=c;UI.sym=s;UI.erro=''}
 catch(e){UI.erro='Não carregou o catálogo da planta ('+(e.message||e)+').'}finally{UI.carregando=false;rer()}};
const CAT=()=>UI.cat;const TP=t=>T(()=>UI.cat.products[t],null);const SYSN=id=>T(()=>UI.cat.systems.find(s=>s.id===id),null);
const LEG={cx_front:'Caixa acústica frontal',sub:'Subwoofer ativo',cx_int:'Caixa acústica interna',tv_cli:'TV — cliente'};const rot=t=>LEG[t]||T(()=>TP(t).g[0],t);PL.rot=rot;
const sym=t=>{const p=TP(t);return p&&p.sym&&UI.sym?UI.sym[p.sym]:''};
const AREAS=()=>T(()=>UI.cat.areas,['Área Social','Suíte Master','Área de Serviço','Demais Áreas']);

/* ───── símbolo → produto da Base (Categoria comercial + tipo genérico da carga v233) ───── */
const ALVO={
 cx_front:[/home theater/,/lcr|caixa embutida|caixa de gabinete/],sub:[/home theater/,/subwoofer/],
 cx_int:[/som ambiente/,/caixa embutida/],cx_ext:[/som ambiente/,/caixa externa/],
 tela:[/home theater|video/,/tela de projecao/],lift:[/video/,/^lift/],suporte:[/video|acessorios/,/suporte de tv/],
 flap:[/video/,/flap/],kp44:[/iluminacao/,/teclado \(keypad\)/],kp42:[/iluminacao/,/teclado \(keypad\)/],kpb:[/iluminacao/,/teclado \(keypad\)/],
 sensor:[/iluminacao/,/^sensor/],quadro:[/iluminacao/,/quadro de automacao/],ap:[/rede/,/ponto de acesso/],rack:[/energia e rack/,/^rack/],
 cam_int:[/cameras/,/^camera/],cam_ext:[/cameras/,/^camera/],controle:[/automacao/,/controle remoto/]};
PL.ALVO=ALVO;
let USO=null;
function usos(){if(USO)return USO;USO={};T(()=>S.db.propostas,[]).forEach(p=>{if(!p||p._apagado)return;T(()=>(p.blocos||[]),[]).forEach(b=>(b.itens||[]).forEach(l=>{USO[l.produto_id]=(USO[l.produto_id]||0)+1}))});return USO}
const padroes=()=>{S.db.planta_padroes=S.db.planta_padroes||[];return S.db.planta_padroes};  /* Base: tipo → produto padrão (quando alguém fixa um) */
function candidatos(t){const a=ALVO[t];if(!a)return [];return (S.db.produtos||[]).filter(x=>x&&!x._apagado&&a[0].test(nz(x.categoria_comercial))&&a[1].test(nz(x.tipo_generico)))}
function padraoDe(t){const f=padroes().find(x=>x&&x.id===t&&!x._apagado);if(f&&prod(f.produto_id))return prod(f.produto_id);
 const u=usos();const cs=candidatos(t);if(!cs.length)return null;
 const pref={kp44:/4\s*x\s*4/i,kp42:/4\s*x\s*2/i,cam_ext:/bullet|extern|outdoor|turret/i,cam_int:/dome|intern|indoor|flex/i}[t];
 cs.sort((a,b)=>(pref?(+pref.test(b.nome)-+pref.test(a.nome)):0)||(u[b.id]||0)-(u[a.id]||0)||(+a.preco||0)-(+b.preco||0));return cs[0]}
PL.padraoDe=padraoDe;

/* ───── a planta mora na proposta principal do grupo (opções A/B/C: mesmas posições) ───── */
const raizDe=p=>p&&p.opcao_de?(prop(p.opcao_de)||p):p;
const grupo=p=>T(()=>NP.grupoDe(raizDe(p)),[p]);
const plantaDe=p=>{const r=raizDe(p);return r&&r.planta?r.planta:{pavs:[],itens:[],extras:{ar:'',energia:false},prioridades:''}};
PL.plantaDe=plantaDe;
const roomAt=(pl,f,x,y)=>{const pv=(pl.pavs||[]).find(v=>v.id===f);if(!pv)return null;const R=pv.ambientes||[];let b=null;
 for(const m of R)if(x>=m.x&&x<=m.x+m.w&&y>=m.y&&y<=m.y+m.h&&(!b||m.w*m.h<b.w*b.h))b=m;if(b)return b;
 const d=r=>Math.hypot(Math.max(r.x-x,0,x-r.x-r.w),Math.max(r.y-y,0,y-r.y-r.h));let n=null;for(const r of R)if(!n||d(r)<d(n))n=r;return n&&d(n)<=4?n:null};
PL.roomAt=roomAt;
const chaveDe=(pl,it)=>{const tp=TP(it.t);if(!tp)return null;const s=tp.s;if(s==='som'||s==='luz'){const r=roomAt(pl,it.f,it.x,it.y);return s+'|'+((r&&r.area)||'Demais Áreas')}return s};
const nomeBloco=k=>{const [s,a]=k.split('|');const n=T(()=>SYSN(s).n,s);return a?n+' — '+a:n};

/* ───── sincronia planta → linhas (todas as opções não vendidas do grupo) ───── */
function sincroniza(r,msg){const pl=r.planta;const falta=new Set();
 const cnt={};(pl.itens||[]).forEach(it=>{const tp=TP(it.t);if(!tp||!ALVO[it.t])return;const k=chaveDe(pl,it);if(!k)return;(cnt[k]=cnt[k]||{})[it.t]=(cnt[k][it.t]||0)+1});
 grupo(r).forEach(q=>{if(vendida(q))return;const bl=blocosDe(q);
  Object.keys(cnt).forEach(k=>{let b=bl.find(x=>x.planta_key===k);
   if(!b){b={id:uid('b'),nome:nomeBloco(k),itens:[],servicos:{},planta_key:k};bl.push(b)}
   Object.keys(cnt[k]).forEach(t=>{let l=b.itens.find(x=>x.planta_tipo===t);
    if(!l){const x=padraoDe(t);if(!x){falta.add(t);return}l={id:uid('ln'),produto_id:x.id,qtd:0,preco_unit:x.preco,custo_unit:x.custo,misc:0,ocultar:false,numero_proposta:q.numero,preco:x.preco,planta_tipo:t};b.itens.push(l)}
    l.qtd=cnt[k][t]});
   b.itens=b.itens.filter(l=>!l.planta_tipo||cnt[k][l.planta_tipo])});
  for(let i=bl.length-1;i>=0;i--){const b=bl[i];if(!b.planta_key||cnt[b.planta_key])continue;b.itens=(b.itens||[]).filter(l=>!l.planta_tipo);
   const temServ=Object.values(b.servicos||{}).some(v=>+v>0)||Object.values(b.servicos_adj||{}).some(v=>v!==''&&v!=null&&+v>0)||(b.serv_linhas||[]).length;
   if(!b.itens.length&&!temServ)bl.splice(i,1)}
  T(()=>syncItens(q));bl.forEach(b=>T(()=>blocoEfetivo(b)));if(q!==r)put('propostas',q,msg)});
 put('propostas',r,msg);return [...falta]}
PL.sincroniza=sincroniza;

/* ───── ações (passam por run(): grava, avisa e redesenha como o resto do editor) ───── */
const trava=p=>{if(vendida(raizDe(p)))throw new RuleError('Proposta vendida: a planta fica só para ver — a composição muda por Ret/Troc.')};
const ensure=p=>{const r=raizDe(p);if(!r.planta)r.planta={pavs:[],itens:[],extras:{ar:'',energia:false},prioridades:''};return r};
A.p277Pav=function(pid,nome,url,w,h){const r=ensure(prop(pid));trava(r);const id=uid('pv');r.planta.pavs.push({id,nome:String(nome||'Pavimento').trim()||'Pavimento',img:url,w,h,ambientes:[]});UI.pav[r.id]=id;put('propostas',r,'planta: pavimento '+nome);return id};
A.p277PavNome=function(pid,fid,nome){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)throw new RuleError('Pavimento não encontrado.');v.nome=String(nome||'').trim()||v.nome;put('propostas',r,'planta: pavimento renomeado')};
A.p277PavApaga=function(pid,fid){const r=ensure(prop(pid));trava(r);r.planta.pavs=r.planta.pavs.filter(x=>x.id!==fid);r.planta.itens=r.planta.itens.filter(i=>i.f!==fid);return sincroniza(r,'planta: pavimento retirado')};
A.p277Amb=function(pid,fid,a){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)throw new RuleError('Pavimento não encontrado.');
 if(!String(a.n||'').trim())throw new RuleError('Dê um nome ao ambiente.');v.ambientes.push({id:uid('am'),n:String(a.n).trim(),area:a.area||'Demais Áreas',x:a.x,y:a.y,w:a.w,h:a.h});return sincroniza(r,'planta: ambiente '+a.n)};
A.p277AmbSet=function(pid,fid,aid,campo,val){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);const a=v&&v.ambientes.find(x=>x.id===aid);if(!a)throw new RuleError('Ambiente não encontrado.');
 if(campo==='n'){if(!String(val||'').trim())throw new RuleError('O nome não pode ficar vazio.');a.n=String(val).trim()}else if(campo==='area')a.area=val;return sincroniza(r,'planta: ambiente '+a.n)};
A.p277AmbApaga=function(pid,fid,aid){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)return;v.ambientes=v.ambientes.filter(x=>x.id!==aid);return sincroniza(r,'planta: ambiente retirado')};
A.p277Item=function(pid,t,fid,x,y){const r=ensure(prop(pid));trava(r);if(!TP(t))throw new RuleError('Símbolo desconhecido.');r.planta.itens.push({id:uid('pi'),t,f:fid,x:+(+x).toFixed(2),y:+(+y).toFixed(2)});return sincroniza(r,'planta: + '+T(()=>TP(t).g[0],t))};
A.p277Move=function(pid,iid,x,y){const r=ensure(prop(pid));trava(r);const it=r.planta.itens.find(i=>i.id===iid);if(!it)return;it.x=+(+x).toFixed(2);it.y=+(+y).toFixed(2);return sincroniza(r,'planta: símbolo movido')};
A.p277ItemApaga=function(pid,iid){const r=ensure(prop(pid));trava(r);r.planta.itens=r.planta.itens.filter(i=>i.id!==iid);return sincroniza(r,'planta: símbolo retirado')};
A.p277Doc=function(pid,campo,val){const r=ensure(prop(pid));if(campo==='ar')r.planta.extras.ar=val;else if(campo==='energia')r.planta.extras.energia=!!val;else if(campo==='prioridades')r.planta.prioridades=String(val||'');put('propostas',r,'planta: dados do documento')};
const avisaFalta=f=>{if(f&&f.length)T(()=>toast('Sem produto na Base para: '+f.map(t=>T(()=>TP(t).g[0],t)).join(', ')+' — escolha em Sistemas.',true))};
const roda=(fn,msg)=>{let f=null;run(()=>{f=fn()},msg);avisaFalta(f)};

/* ───── subir planta: imagem ou PDF (1ª página) → JPEG reduzido → /api/arquivo ───── */
const reduz=(src,max)=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok({blob:b,w:c.width,h:c.height}):no(new Error('não converteu')),'image/jpeg',.85)};im.onerror=()=>no(new Error('imagem ilegível'));im.src=src});
const pdfjs=()=>new Promise((ok,no)=>{if(window.pdfjsLib)return ok(window.pdfjsLib);const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
 s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';ok(window.pdfjsLib)};s.onerror=()=>no(new Error('leitor de PDF não carregou'));document.head.appendChild(s)});
async function paraImagem(f){if(/\.dwg$/i.test(f.name))throw new Error('DWG não abre no navegador: peça ao arquiteto o PDF (ou exporte do AutoCAD em PDF) e suba o PDF.');
 if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const L=await pdfjs();const d=await L.getDocument({data:await f.arrayBuffer()}).promise;const pg=await d.getPage(1);const vp0=pg.getViewport({scale:1});
  const vp=pg.getViewport({scale:Math.min(4,2600/Math.max(vp0.width,vp0.height))});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:g,viewport:vp}).promise;return c.toDataURL('image/jpeg',.9)}
 if(!/^image\//.test(f.type))throw new Error('Envie a planta em PDF ou imagem (JPG/PNG).');return URL.createObjectURL(f)}
async function sobe(blob,nome){const r=await fetch('/api/arquivo?pasta=plantas&nome='+encodeURIComponent(nome),{method:'POST',headers:{'content-type':'image/jpeg'},body:blob});
 let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j||!j.url)throw new Error((j&&j.erro)||('o servidor respondeu '+r.status));return j.url}
PL.subir=function(pid){const inp=document.getElementById('p277-file');if(inp)inp.click()};
PL.arquivo=async function(inp,pid){{const f=inp.files[0];inp.value='';if(!f)return;
 UI.subindo=true;rer();try{const src=await paraImagem(f);const im=await reduz(src,2400);const nome=f.name.replace(/\.[^.]+$/,'')+'.jpg';
  let url;try{url=await sobe(im.blob,nome)}catch(e){if(location.hostname==='systaag-review-tau.vercel.app')throw e;/* cópia de teste: sem servidor, guarda a imagem no navegador */url=await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(im.blob)})}
  const nm=f.name.replace(/\.[^.]+$/,'').slice(0,40);run(()=>A.p277Pav(pid,nm,url,im.w,im.h),'Planta enviada — agora desenhe os ambientes');UI.modo='amb'}
 catch(e){T(()=>toast('Planta não subiu: '+(e.message||e),true))}finally{UI.subindo=false;rer()}}};

/* ───── interação na planta (delegada no documento: sobrevive aos redesenhos) ───── */
let drag=null;
const pct=(el,e)=>{const r=el.getBoundingClientRect();return {x:Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),y:Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))}};
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('.p277-plan');if(!el||e.button>0)return;const pid=el.dataset.pid,fid=el.dataset.fid;const ro=el.dataset.ro==='1';const p=pct(el,e);
 const mk=e.target.closest('.p277-mk');
 if(mk){UI.sel=mk.dataset.id;if(ro){rer();return}drag={k:'mv',el,mk,pid,id:mk.dataset.id,moved:false};el.setPointerCapture(e.pointerId);e.preventDefault();document.querySelectorAll('.p277-mk.sel').forEach(x=>x.classList.remove('sel'));mk.classList.add('sel');return}
 if(ro)return;
 if(UI.modo==='amb'){const b=document.createElement('div');b.className='p277-box';el.appendChild(b);drag={k:'amb',el,pid,fid,x0:p.x,y0:p.y,b};el.setPointerCapture(e.pointerId);e.preventDefault();return}
 if(UI.tipo){roda(()=>A.p277Item(pid,UI.tipo,fid,p.x,p.y),'Colocado na planta');return}
 if(UI.sel){UI.sel=null;rer()}});
document.addEventListener('pointermove',e=>{if(!drag)return;const p=pct(drag.el,e);
 if(drag.k==='mv'){drag.moved=true;drag.x=p.x;drag.y=p.y;drag.mk.style.left=p.x+'%';drag.mk.style.top=p.y+'%'}
 else{const s=drag.b.style;s.left=Math.min(p.x,drag.x0)+'%';s.top=Math.min(p.y,drag.y0)+'%';s.width=Math.abs(p.x-drag.x0)+'%';s.height=Math.abs(p.y-drag.y0)+'%';drag.x1=p.x;drag.y1=p.y}});
document.addEventListener('pointerup',()=>{if(!drag)return;const d=drag;drag=null;
 if(d.k==='mv'){if(d.moved)roda(()=>A.p277Move(d.pid,d.id,d.x,d.y),'Símbolo movido');return}
 d.b.remove();if(d.x1==null||Math.abs(d.x1-d.x0)<1.5||Math.abs(d.y1-d.y0)<1.5)return;
 UI.novoAmb={pid:d.pid,fid:d.fid,x:+Math.min(d.x0,d.x1).toFixed(2),y:+Math.min(d.y0,d.y1).toFixed(2),w:+Math.abs(d.x1-d.x0).toFixed(2),h:+Math.abs(d.y1-d.y0).toFixed(2)};rer();
 setTimeout(()=>{const i=document.getElementById('p277-amb-n');if(i)i.focus()},30)});
document.addEventListener('keydown',e=>{if(!UI.sel||!(e.key==='Delete'||e.key==='Backspace'))return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
 const el=document.querySelector('.p277-plan');if(!el||el.dataset.ro==='1')return;e.preventDefault();const id=UI.sel;UI.sel=null;roda(()=>A.p277ItemApaga(el.dataset.pid,id),'Símbolo retirado')});
PL.tipo=t=>{UI.tipo=UI.tipo===t?null:t;UI.modo=null;rer()};
PL.sis=s=>{UI.sis=s;UI.tipo=null;rer()};
PL.modoAmb=()=>{UI.modo=UI.modo==='amb'?null:'amb';UI.tipo=null;rer()};
PL.pav=(rid,fid)=>{UI.pav[rid]=fid;UI.sel=null;rer()};
PL.salvaAmb=()=>{const n=UI.novoAmb;if(!n)return;const nome=T(()=>document.getElementById('p277-amb-n').value,'');const area=T(()=>document.getElementById('p277-amb-a').value,'Demais Áreas');
 UI.novoAmb=null;roda(()=>A.p277Amb(n.pid,n.fid,{n:nome,area,x:n.x,y:n.y,w:n.w,h:n.h}),'Ambiente '+nome)};
PL.cancelaAmb=()=>{UI.novoAmb=null;rer()};
PL.apagaSel=pid=>{const id=UI.sel;if(!id)return;UI.sel=null;roda(()=>A.p277ItemApaga(pid,id),'Símbolo retirado')};
PL.ambSet=(pid,fid,aid,c,v)=>roda(()=>A.p277AmbSet(pid,fid,aid,c,v),'Ambiente atualizado');
PL.ambRen=(pid,fid,aid,atual)=>{const v=prompt('Nome do ambiente:',atual);if(v==null)return;PL.ambSet(pid,fid,aid,'n',v)};
PL.ambApaga=(pid,fid,aid,nome)=>{if(!confirm('Retirar o ambiente "'+nome+'"? Os símbolos ficam na planta.'))return;roda(()=>A.p277AmbApaga(pid,fid,aid),'Ambiente retirado')};
PL.pavRen=(pid,fid,atual)=>{const v=prompt('Nome do pavimento:',atual);if(v==null)return;run(()=>A.p277PavNome(pid,fid,v),'Pavimento renomeado')};
PL.pavApaga=(pid,fid,nome)=>{if(!confirm('Retirar o pavimento "'+nome+'" e todos os símbolos dele? As linhas criadas pela planta saem da proposta.'))return;roda(()=>A.p277PavApaga(pid,fid),'Pavimento retirado')};
PL.doc=(pid,c,v)=>run(()=>A.p277Doc(pid,c,v),'Guardado');

/* ───── a tela (entra no topo do passo Plantas — v234 plantas()) ───── */
const CSS=`.p277{display:grid;grid-template-columns:190px minmax(0,1fr);gap:12px;align-items:start}.p277 .p277-dir{grid-column:1/-1;display:grid;grid-template-columns:repeat(auto-fit,minmax(260px,1fr));gap:16px}
@media(max-width:760px){.p277{grid-template-columns:minmax(0,1fr)}}
.p277 .pc{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px}.p277 h4{margin:0 0 8px;font-size:12px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748b}
.p277 .sisb{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:0;background:none;padding:7px 8px;border-radius:9px;font-size:13.5px;cursor:pointer;color:inherit}.p277 .sisb:hover{background:#f1f5f9}.p277 .sisb.on{background:#eff6ff;color:#1d4ed8;font-weight:600}
.p277 .sisb i{width:10px;height:10px;border-radius:50%;flex:none}.p277 .sisb span{margin-left:auto;font-variant-numeric:tabular-nums;color:#64748b;font-size:12px}
.p277 .tps{display:grid;grid-template-columns:1fr 1fr;gap:6px;margin-top:8px}.p277 .tp{display:flex;flex-direction:column;align-items:center;gap:3px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;padding:7px 4px;font-size:11.5px;line-height:1.2;cursor:pointer;text-align:center;color:inherit}
.p277 .tp img{height:30px;max-width:100%;object-fit:contain}.p277 .tp.on{outline:2px solid #2563eb;background:#eff6ff}.p277 .tp small{color:#94a3b8;font-size:10px}
.p277 .tabs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px}
.p277-plan{position:relative;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#fff;touch-action:none;user-select:none}.p277-plan img.base{display:block;width:100%;height:auto;pointer-events:none}
.p277-plan.place{cursor:copy}.p277-plan.amb{cursor:crosshair}
.p277-am{position:absolute;border:1.5px dashed rgba(37,99,235,.45);border-radius:4px;pointer-events:none}.p277-am span{position:absolute;left:2px;top:2px;font-size:10.5px;font-weight:600;color:#1e3a8a;background:rgba(255,255,255,.9);padding:0 4px;border-radius:4px;white-space:nowrap}
.p277-am.hot{background:rgba(37,99,235,.07);border-style:solid}
.p277-mk{position:absolute;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#fff;border:2.5px solid;box-shadow:0 1px 4px rgba(0,0,0,.25);display:grid;place-items:center;cursor:grab;touch-action:none}
.p277-mk img{width:20px;height:20px;object-fit:contain;pointer-events:none}.p277-mk.dim{opacity:.25;pointer-events:none}.p277-mk.sel{transform:scale(1.3);z-index:5;box-shadow:0 0 0 3px #f59e0b}
.p277-box{position:absolute;border:2px solid #2563eb;background:rgba(37,99,235,.12)}
.p277 table{width:100%;border-collapse:collapse;font-size:12.5px}.p277 td,.p277 th{padding:5px 3px;border-bottom:1px solid #f1f5f9;text-align:left;vertical-align:top}.p277 td.q{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.p277 .ok{margin-top:8px;padding:8px 10px;border-radius:10px;background:#f0fdf4;color:#166534;font-size:12.5px}.p277 .ok.bad{background:#fff7ed;color:#9a3412}
.p277 .amb-l{display:grid;grid-template-columns:1fr 118px auto;gap:4px;align-items:center;font-size:12.5px;margin-top:4px}.p277 .amb-l select{font-size:12px;padding:3px;border:1px solid #e2e8f0;border-radius:6px}
.p277 .lnk{border:0;background:none;color:#2563eb;cursor:pointer;font-size:12px;padding:2px 4px}
.p277-dlg{position:fixed;inset:0;background:rgba(15,23,42,.35);display:grid;place-items:center;z-index:999}.p277-dlg>div{background:#fff;border-radius:16px;padding:18px;width:min(380px,92vw);display:flex;flex-direction:column;gap:10px}
.p277-dlg input,.p277-dlg select{border:1px solid #cbd5e1;border-radius:10px;padding:9px;font-size:15px}
.p277-vazio{display:grid;place-items:center;text-align:center;gap:10px;padding:40px 20px;border:2px dashed #cbd5e1;border-radius:14px;color:#64748b}`;
const css=()=>{if(!document.getElementById('p277-css')){const s=document.createElement('style');s.id='p277-css';s.textContent=CSS;document.head.appendChild(s)}};

function contagem(p,pl,s){const its=(pl.itens||[]).filter(i=>T(()=>TP(i.t).s)===s);if(!its.length)return '<div style="font-size:12.5px;color:#64748b">Nada colocado neste sistema ainda.</div>';
 const rows={};its.forEach(i=>{const r=roomAt(pl,i.f,i.x,i.y);const pv=(pl.pavs||[]).find(v=>v.id===i.f);const k=r?r.n+(pl.pavs.length>1&&pv?' · '+pv.nome:''):'Sem ambiente';(rows[k]=rows[k]||{})[i.t]=(rows[k][i.t]||0)+1});
 const com=its.filter(i=>ALVO[i.t]).length,ponto=its.length-com,sem=its.filter(i=>!roomAt(pl,i.f,i.x,i.y)).length;
 /* o que está na proposta (opção aberta), nas linhas criadas pela planta */
 let naProp=0;T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(l=>{if(l.planta_tipo&&T(()=>TP(l.planta_tipo).s)===s)naProp+=+l.qtd||0}));
 const vd=vendida(p);
 return `<table><tbody>${Object.keys(rows).sort((a,b)=>a.localeCompare(b,'pt')).map(k=>`<tr><td>${E(k)}<br><small style="color:#64748b">${Object.entries(rows[k]).map(([t,q])=>q+'× '+E(rot(t))).join(' · ')}</small></td><td class="q">${N0(Object.values(rows[k]).reduce((a,b)=>a+b,0))}</td></tr>`).join('')}</tbody>
 <tfoot><tr><td><b>Total na planta</b></td><td class="q"><b>${N0(its.length)}</b></td></tr></tfoot></table>
 <div class="ok ${(sem||(!vd&&naProp!==com))?'bad':''}">Planta ${N0(its.length)} = ${N0(com)} equipamento(s)${ponto?` + ${N0(ponto)} ponto(s) (sem produto: só planta e documento)`:''}<br>→ Proposta (opção aberta): ${N0(naProp)} ${!vd&&naProp===com?'✓':vd?'(vendida: a composição é a vendida)':'— diferença: confira em Sistemas'}${sem?`<br>${N0(sem)} símbolo(s) fora de ambiente: desenhe o ambiente ou mova o símbolo`:''}</div>`}

function pane(p){css();if(!UI.cat||!UI.sym){if(!UI.carregando&&!UI.erro)PL.carregar();return `<div class="ccard">${UI.erro?E(UI.erro)+' <button class="btn2" onclick="PLANTANP.carregar()">tentar de novo</button>':'Carregando os símbolos da planta…'}</div>`}
 const r=raizDe(p),pl=plantaDe(p),ro=vendida(r);const pid=p.id;const pavs=pl.pavs||[];
 let fid=UI.pav[r.id];if(!pavs.find(v=>v.id===fid))fid=pavs[0]&&pavs[0].id;const pv=pavs.find(v=>v.id===fid);
 const sist=CAT().systems;const cs=sist.find(s=>s.id===UI.sis)||sist[0];
 const esq=`<div class="pc"><h4>Sistema</h4>${sist.map(s=>{const n=(pl.itens||[]).filter(i=>T(()=>TP(i.t).s)===s.id).length;return `<button class="sisb ${s.id===cs.id?'on':''}" onclick="PLANTANP.sis('${s.id}')"><i style="background:${s.c}"></i>${E(s.n)}<span>${N0(n)}</span></button>`}).join('')}
  ${ro?'':`<h4 style="margin-top:12px">Colocar · ${E(cs.n)}</h4><div class="tps">${Object.entries(CAT().products).filter(([t,x])=>x.s===cs.id&&!x.rack).map(([t,x])=>`<button class="tp ${UI.tipo===t?'on':''}" onclick="PLANTANP.tipo('${t}')"><img src="${sym(t)}" alt="">${E(rot(t))}${ALVO[t]?'':'<small>ponto</small>'}</button>`).join('')}</div>
  <div style="font-size:12px;color:#64748b;margin-top:8px">${UI.tipo?'Clique na planta para colocar. Arraste para mover; Delete retira.':'Escolha um símbolo e clique na planta.'} Receiver, amplificador, switch e o que vai no rack entram em Sistemas.</div>`}</div>`;
 let meio;
 if(!pv)meio=`<div class="p277-vazio">${ro?'Esta proposta não tem planta.':`<b style="font-size:16px;color:#0f172a">Suba a planta limpa do pavimento</b><span>PDF ou imagem (JPG/PNG). DWG: exporte em PDF antes.</span><button class="btn2 pri" onclick="PLANTANP.subir(${__H(J(pid))})" ${UI.subindo?'disabled':''}>${UI.subindo?'Enviando…':'⬆ Subir planta'}</button>`}</div>`;
 else{const hot=new Set((pl.itens||[]).filter(i=>i.f===pv.id&&T(()=>TP(i.t).s)===cs.id).map(i=>T(()=>roomAt(pl,i.f,i.x,i.y).id)).filter(Boolean));
  meio=`<div class="tabs">${pavs.map(v=>`<button class="btn2 ${v.id===pv.id?'pri':''}" onclick="PLANTANP.pav(${__H(J(r.id))},${__H(J(v.id))})">${E(v.nome)}</button>`).join('')}
   ${ro?'':`<button class="btn2" onclick="PLANTANP.subir(${__H(J(pid))})" ${UI.subindo?'disabled':''}>${UI.subindo?'Enviando…':'＋ Pavimento'}</button><span style="flex:1"></span>
   <button class="btn2 ${UI.modo==='amb'?'pri':''}" onclick="PLANTANP.modoAmb()">✎ Desenhar ambiente</button>${UI.sel?`<button class="btn2" onclick="PLANTANP.apagaSel(${__H(J(pid))})">Retirar símbolo</button>`:''}`}</div>
  <div class="p277-plan ${UI.modo==='amb'?'amb':UI.tipo?'place':''}" data-pid="${E(pid)}" data-fid="${E(pv.id)}" data-ro="${ro?1:0}"><img class="base" src="${E(pv.img)}" alt="Planta ${E(pv.nome)}">
   ${(pv.ambientes||[]).map(a=>`<div class="p277-am ${hot.has(a.id)?'hot':''}" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%"><span>${E(a.n)}</span></div>`).join('')}
   ${(pl.itens||[]).filter(i=>i.f===pv.id).map(i=>{const tp=TP(i.t);const s=tp&&SYSN(tp.s);const dim=!tp||tp.s!==cs.id;return `<div class="p277-mk ${dim?'dim':''} ${UI.sel===i.id?'sel':''}" data-id="${E(i.id)}" title="${E(rot(i.t))} · ${E(T(()=>roomAt(pl,i.f,i.x,i.y).n,'sem ambiente'))}" style="left:${i.x}%;top:${i.y}%;border-color:${s?s.c:'#94a3b8'}"><img src="${sym(i.t)}" alt=""></div>`}).join('')}</div>
  <div style="font-size:12px;color:#64748b;margin-top:6px">${UI.modo==='amb'?'Arraste um retângulo sobre o ambiente. Depois dê o nome e a área.':'Os símbolos dos outros sistemas ficam claros; escolha o sistema à esquerda.'}</div>`}
 const dir=`<div class="pc p277-dir"><div><h4>Contagem · ${E(cs.n)}</h4>${contagem(p,pl,cs.id)}</div>
  <div>${pv?`<h4>Ambientes · ${E(pv.nome)}</h4>${(pv.ambientes||[]).length?(pv.ambientes||[]).map(a=>`<div class="amb-l"><span>${E(a.n)}</span>${ro?`<span>${E(a.area)}</span>`:`<select onchange="PLANTANP.ambSet(${__H(J(pid))},${__H(J(pv.id))},${__H(J(a.id))},'area',this.value)">${AREAS().map(x=>`<option ${x===a.area?'selected':''}>${E(x)}</option>`).join('')}</select><span><button class="lnk" onclick="PLANTANP.ambRen(${__H(J(pid))},${__H(J(pv.id))},${__H(J(a.id))},${__H(J(a.n))})">✎</button><button class="lnk" style="color:#dc2626" onclick="PLANTANP.ambApaga(${__H(J(pid))},${__H(J(pv.id))},${__H(J(a.id))},${__H(J(a.n))})">✕</button></span>`}</div>`).join(''):'<div style="font-size:12.5px;color:#64748b">Nenhum ambiente — use ✎ Desenhar ambiente.</div>'}
   ${ro?'':`<div style="display:flex;gap:6px;margin-top:8px"><button class="lnk" onclick="PLANTANP.pavRen(${__H(J(pid))},${__H(J(pv.id))},${__H(J(pv.nome))})">renomear pavimento</button><button class="lnk" style="color:#dc2626" onclick="PLANTANP.pavApaga(${__H(J(pid))},${__H(J(pv.id))},${__H(J(pv.nome))})">retirar pavimento</button></div>`}`:''}
  </div><div><h4>Para o documento</h4>
  <label style="display:block;font-size:12.5px">Ar-condicionado <select ${ro?'disabled':''} onchange="PLANTANP.doc(${__H(J(pid))},'ar',this.value)" style="font-size:12px;padding:3px;border:1px solid #e2e8f0;border-radius:6px">${[['','não'],['coolmaster','integração VRV/VRF'],['dk32','módulo dedicado (até 32)']].map(([v,l])=>`<option value="${__H(v)}" ${(pl.extras||{}).ar===v?'selected':''}>${__H(l)}</option>`).join('')}</select></label>
  <label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:6px"><input type="checkbox" ${ro?'disabled':''} ${(pl.extras||{}).energia?'checked':''} onchange="PLANTANP.doc(${__H(J(pid))},'energia',this.checked)"> Gerenciamento remoto de energia</label>
  <label style="display:block;font-size:12.5px;margin-top:6px">Prioridades do cliente (página 2)<textarea ${ro?'disabled':''} rows="3" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:6px;font:inherit;font-size:12.5px" onchange="PLANTANP.doc(${__H(J(pid))},'prioridades',this.value)">${E(pl.prioridades||'')}</textarea></label></div></div>`;
 const dlg=UI.novoAmb&&UI.novoAmb.pid===pid?`<div class="p277-dlg"><div><b>Novo ambiente</b><input id="p277-amb-n" placeholder="Ex.: Living" onkeydown="if(event.key==='Enter')PLANTANP.salvaAmb();if(event.key==='Escape')PLANTANP.cancelaAmb()"><select id="p277-amb-a">${AREAS().map(a=>`<option>${E(a)}</option>`).join('')}</select>
  <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn2" onclick="PLANTANP.cancelaAmb()">Cancelar</button><button class="btn2 pri" onclick="PLANTANP.salvaAmb()">Salvar</button></div></div></div>`:'';
 const aviso=p.opcao_de&&r!==p?`<div style="font-size:12.5px;color:#64748b;margin-bottom:8px">A planta é a mesma em todas as opções (fica na Opção ${E(r.opcao||'A')}); aqui muda só o produto, em Sistemas.</div>`:'';
 return `<input type="file" id="p277-file" accept=".pdf,.dwg,image/*" style="display:none" onchange="PLANTANP.arquivo(this,${__H(J(pid))})">`+`<div class="ccard"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:16px">🏠 Planta da proposta</b><span style="font-size:12.5px;color:#64748b">cada símbolo = 1 na proposta · depois confira os produtos em Sistemas</span></div>${aviso}
 <div class="p277" style="margin-top:10px">${esq}<div>${meio}</div>${dir}</div></div>${dlg}`}
PL.pane=pane;

/* ───── ordem dos passos: Cadastro → Plantas → Sistemas (Bruno, 03/12/2026) ───── */
T(()=>['sistema','upgrade','adicional'].forEach(k=>{const ps=NP.TIPOS[k].passos;const i=ps.indexOf('plan'),j=ps.indexOf('sis');if(i>j&&j>=0){ps.splice(i,1);ps.splice(j,0,'plan')}}));
T(()=>{NP.TIPOS.sistema.s='Planta + projeto incluso (2 por 1) + cabeamento + equipamentos + serviços'});

/* ───── o documento: Arquivos gerados › Proposta comercial (modelo TAAG 2026) ───── */
const SISRE=[['cinema',/home (theater|cinema)|cinema/],['som',/som ambiente/],['proj',/proje[cç]/],['flap',/flap/],['tv',/pontos? de tv|\btv\b|televis/],['luz',/ilumina|cortina|persiana/],
 ['rede',/rede|wi.?fi|cabeamento estruturado/],['cam',/c[aâ]mera|cftv|monitoramento/],['integ',/integra|automa[cç]|controle/]];
const sisDoBloco=b=>{if(b.planta_key)return b.planta_key.split('|')[0];const s=nz((b.kit||'')+' '+(b.nome||''));const m=SISRE.find(x=>x[1].test(s));return m?m[0]:null};
const keyDoBloco=b=>b.planta_key||('nome:'+nz(b.nome));
const hoje=()=>{const d=new Date();return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()};
const numBR=n=>{const s=String(n||'');return /^\d{4,}$/.test(s)?(+s).toLocaleString('pt-BR'):s};
function valorBloco(q,b){try{const c=Object.assign({},q,{blocos:[b]});return T(()=>M.resumo(c).tot,0)}catch(e){return 0}}
function montaJob(p){const r=raizDe(p);const pl=plantaDe(p);const g=grupo(r).filter(q=>q&&!['perdida','cancelada'].includes(q.estado)).slice(0,3);
 const pessoa=T(()=>{const n=(r.consultores||[])[0];return (S.db.pessoas||S.db.usuarios||[]).find(x=>x&&(x.nome===n||nz(x.nome).startsWith(nz(n))))},null);
 const sistemas=new Set();g.forEach(q=>T(()=>blocosDe(q),[]).forEach(b=>{const s=sisDoBloco(b);if(s&&(b.itens||[]).some(l=>!l.ocultar))sistemas.add(s)}));(pl.itens||[]).forEach(i=>{const s=T(()=>TP(i.t).s);if(s)sistemas.add(s)});
 /* lista por opção: uma linha por produto (nome genérico), com os ambientes */
 const listas=g.map(q=>{const m=new Map();T(()=>blocosDe(q),[]).forEach(b=>{if(b.ocultar)return;const s=sisDoBloco(b)||'integ';(b.itens||[]).forEach(l=>{if(T(()=>!nomeCliente.mostra(l),!(+l.qtd>0)))return;
   const x=prod(l.substituto||l.produto_id);const nome=T(()=>nomeCliente(x),(x&&x.nome)||'Equipamento');const k=s+'|'+nome;const e=m.get(k)||{sis:s,nome,qtd:0,amb:{}};e.qtd+=+l.qtd||0;
   if(l.planta_tipo){(pl.itens||[]).filter(i=>i.t===l.planta_tipo&&chaveDe(pl,i)===b.planta_key).forEach(i=>{const a=T(()=>roomAt(pl,i.f,i.x,i.y).n,'A definir');e.amb[a]=(e.amb[a]||0)+1})}
   else{const a=b.planta_key?'Rack de equipamentos':String(b.nome||'').trim()||'—';e.amb[a]=(e.amb[a]||0)+(+l.qtd||0)}
   m.set(k,e)})});
  return [...m.values()].map(e=>({sis:e.sis,nome:e.nome,qtd:e.qtd,ambientes:Object.entries(e.amb).map(([a,n])=>n>1?a+' ('+N0(n)+')':a).join(', ')}))});
 /* quadro: um bloco = uma linha, os mesmos números do motor (M.resumo), com a ponte até o total de cada opção */
 const ord=['cinema','proj','som','luz','tv','flap','rede','cam','integ',null];const linhas=new Map();
 g.forEach((q,oi)=>T(()=>blocosDe(q),[]).forEach(b=>{if(b.ocultar)return;const k=keyDoBloco(b);const e=linhas.get(k)||{s:sisDoBloco(b),nome:b.nome,vals:[null,null,null]};e.vals[oi]=(e.vals[oi]||0)+valorBloco(q,b);linhas.set(k,e)}));
 const rows=[];const tot=g.map(q=>T(()=>M.resumo(q).tot,0));const soma=[0,0,0];
 ord.forEach(s=>{const ls=[...linhas.values()].filter(x=>x.s===s);if(!ls.length)return;rows.push({k:'grp',label:(s?T(()=>SYSN(s).n,s):'Outros').toUpperCase()});
  ls.forEach(x=>{rows.push({k:'row',label:x.nome+' (equipamentos, instalação, programação e configuração)',vals:x.vals.slice(0,g.length)});x.vals.forEach((v,i)=>soma[i]+=+v||0)})});
 const dif=tot.map((t,i)=>Math.round((t-soma[i])*100)/100);if(dif.some(d=>Math.abs(d)>=1))rows.push({k:'row',label:'Ajustes e condições gerais da proposta',vals:dif});
 rows.push({k:'total',label:'TOTAL SOLUÇÃO',vals:tot});
 return {cliente:T(()=>cliente(r.id),r.sigla||''),numero:numBR(r.numero),data:hoje(),consultor:pessoa?pessoa.nome:((r.consultores||[])[0]||''),
  contato:pessoa?[pessoa.email,pessoa.telefone||pessoa.fone].filter(Boolean).join(' · '):'',prioridades:pl.prioridades||'',extras:pl.extras||{ar:'',energia:false},
  sistemas:[...sistemas],floors:(pl.pavs||[]).map(v=>({id:v.id,n:v.nome,img:v.img,rooms:(v.ambientes||[]).map(a=>({n:a.n,area:a.area,x:a.x,y:a.y,w:a.w,h:a.h}))})),
  items:(pl.itens||[]).map(i=>({p:i.t,f:i.f,x:i.x,y:i.y})),listas,quadro:{rows}}}
PL.montaJob=montaJob;
const carregaGerador=()=>new Promise((ok,no)=>{if(window.GERADOR_TAAG)return ok();const s=document.createElement('script');s.src='v277-gerador.js';s.onload=()=>window.GERADOR_TAAG?ok():no(new Error('gerador não iniciou'));s.onerror=()=>no(new Error('gerador não carregou'));document.head.appendChild(s)});
async function gerarDoc(p){await carregaGerador();if(!window.JSZip){await T(()=>NPARQ.lib('pptx'))}const job=montaJob(p);const f=await window.GERADOR_TAAG.gerar(job);return f&&f.blob?f:{nome:job.numero+'_Proposta_2026.pptx',blob:f}}
PL.gerarDoc=gerarDoc;
function liga(){const A_=window.NPARQ;if(!A_||!A_.DOCS||!A_.G)return false;if(!A_.DOCS.find(d=>d.id==='proposta2026'))A_.DOCS.unshift({id:'proposta2026',nome:'Proposta comercial (modelo TAAG 2026)',ext:'pptx',g:'Cliente',
  d:'O documento completo do modelo Proposta Taag 2026: plantas com os símbolos, escopos, opções A/B/C, quadro de investimento e lista de equipamentos por opção, contrato e anexos. Só nome genérico.',cli:true,tipos:['sistema','upgrade','adicional']});
 A_.G.proposta2026=gerarDoc;return true}
if(!liga()){let n=0;const iv=setInterval(()=>{if(liga()||++n>40)clearInterval(iv)},250)}
})();
