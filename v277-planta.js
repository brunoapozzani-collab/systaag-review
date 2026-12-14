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
UI.sels=UI.sels||[];UI.rec=UI.rec||{};UI.z=UI.z||1;/* v305: vários selecionados, a imagem aberta por pavimento+sistema, o tamanho dos próximos símbolos */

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
PL.padraoDe=padraoDe;PL.sisDoBloco=b=>sisDoBloco(b);

/* ───── a planta mora na proposta principal do grupo (opções A/B/C: mesmas posições) ───── */
const raizDe=p=>p&&p.opcao_de?(prop(p.opcao_de)||p):p;
const grupo=p=>T(()=>NP.grupoDe(raizDe(p)),[p]);
const plantaDe=p=>{const r=raizDe(p);return r&&r.planta?r.planta:{pavs:[],itens:[],extras:{ar:'',energia:false},prioridades:''}};
PL.plantaDe=plantaDe;
const roomAt=(pl,f,x,y)=>{const pv=(pl.pavs||[]).find(v=>v.id===f);if(!pv)return null;const R=pv.ambientes||[];let b=null;
 for(const m of R)if(x>=m.x&&x<=m.x+m.w&&y>=m.y&&y<=m.y+m.h&&(!b||m.w*m.h<b.w*b.h))b=m;if(b)return b;
 const d=r=>Math.hypot(Math.max(r.x-x,0,x-r.x-r.w),Math.max(r.y-y,0,y-r.y-r.h));let n=null;for(const r of R)if(!n||d(r)<d(n))n=r;return n&&d(n)<=4?n:null};
PL.roomAt=roomAt;
/* v305 (Bruno, 14/12/2026): cada pavimento pode ter, por sistema, imagens próprias — um RECORTE da planta (guarda de onde foi cortado) ou uma
   imagem COLADA. O símbolo colocado numa imagem leva rc (a imagem) e x,y em % dela. Ambiente do símbolo: no recorte, o ambiente desenhado na
   planta inteira naquele ponto; sem ambiente ali (ou imagem colada), o nome e a área da própria imagem. Cada símbolo continua = 1 na proposta. */
const recs=pl=>(pl&&pl.recortes)||[];
const recDe=(pl,id)=>recs(pl).find(x=>x.id===id)||null;
const paraPav=(rc,x,y)=>rc&&rc.crop?{x:rc.crop.x+x/100*rc.crop.w,y:rc.crop.y+y/100*rc.crop.h}:null;
function salaDe(pl,it){if(!it.rc)return roomAt(pl,it.f,it.x,it.y);const rc=recDe(pl,it.rc);if(!rc)return null;const q=paraPav(rc,it.x,it.y);const r=q?roomAt(pl,it.f,q.x,q.y):null;
 return r||{id:'rc:'+rc.id,n:rc.nome,area:rc.area||'Demais Áreas'}}
function recRooms(pv,rc){const c=rc.crop;if(!c)return [];return (pv.ambientes||[]).map(a=>{const x0=Math.max(a.x,c.x),y0=Math.max(a.y,c.y),x1=Math.min(a.x+a.w,c.x+c.w),y1=Math.min(a.y+a.h,c.y+c.h);if(x1-x0<=0||y1-y0<=0)return null;
 return {id:a.id,n:a.n,area:a.area,x:+((x0-c.x)/c.w*100).toFixed(2),y:+((y0-c.y)/c.h*100).toFixed(2),w:+((x1-x0)/c.w*100).toFixed(2),h:+((y1-y0)/c.h*100).toFixed(2)}}).filter(Boolean)}
PL.salaDe=salaDe;PL.recs=recs;
const chaveDe=(pl,it)=>{const tp=TP(it.t);if(!tp)return null;const s=tp.s;if(s==='som'||s==='luz'){const r=salaDe(pl,it);return s+'|'+((r&&r.area)||'Demais Áreas')}return s};
const nomeBloco=k=>{const [s,a]=k.split('|');const n=T(()=>SYSN(s).n,s);return a?n+' — '+a:n};

/* v306: um tipo de símbolo pode ter MAIS DE UM modelo (o kit de cinema traz 3 caixas LCR + 4 surround para o mesmo símbolo "caixa").
   A planta manda no TOTAL do tipo: se as linhas já somam o total, ficam como estão; se faltar, o resto vai para a última linha;
   se sobrar, sai das últimas (linha que zera sai). Com uma linha só, é a regra de sempre: a quantidade é a da planta. */
function reparte(b,ls,n){let s=ls.reduce((a,l)=>a+(+l.qtd||0),0);if(s===n)return;const u=ls[ls.length-1];if(s<n){u.qtd=(+u.qtd||0)+(n-s);return}
 let sobra=s-n;for(let i=ls.length-1;i>=0&&sobra>0;i--){const tira=Math.min(+ls[i].qtd||0,sobra);ls[i].qtd=(+ls[i].qtd||0)-tira;sobra-=tira}
 const zer=ls.filter((l,i)=>i>0&&!(+l.qtd>0));if(zer.length)b.itens=b.itens.filter(l=>!zer.includes(l))}
PL.reparte=reparte;
/* ───── sincronia planta → linhas (todas as opções não vendidas do grupo) ───── */
function sincroniza(r,msg){const pl=r.planta;const falta=new Set();
 const cnt={};(pl.itens||[]).forEach(it=>{const tp=TP(it.t);if(!tp||!ALVO[it.t])return;const k=chaveDe(pl,it);if(!k)return;(cnt[k]=cnt[k]||{})[it.t]=(cnt[k][it.t]||0)+1});
 grupo(r).forEach(q=>{if(vendida(q))return;const bl=blocosDe(q);
  Object.keys(cnt).forEach(k=>{let b=bl.find(x=>x.planta_key===k);
   if(!b){b={id:uid('b'),nome:nomeBloco(k),itens:[],servicos:{},planta_key:k};bl.push(b)}
   Object.keys(cnt[k]).forEach(t=>{const n=cnt[k][t];let ls=b.itens.filter(x=>x.planta_tipo===t);
    /* v306: sistema com KIT escolhido → o tipo novo entra com os modelos do kit (KITSOL.novoTipo); sem kit, o produto padrão do tipo */
    if(!ls.length&&b.kit_id&&T(()=>window.KITSOL.novoTipo(q,b,t,n),false))return;
    if(!ls.length){const x=padraoDe(t);if(!x){falta.add(t);return}const l={id:uid('ln'),produto_id:x.id,qtd:0,preco_unit:x.preco,custo_unit:x.custo,misc:0,ocultar:false,numero_proposta:q.numero,preco:x.preco,planta_tipo:t};b.itens.push(l);ls=[l]}
    /* v306: o total do tipo mudou num sistema com kit → reparte de novo pelos modelos do kit (se a pessoa não trocou o modelo) */
    if(b.kit_id&&ls.reduce((a,l)=>a+(+l.qtd||0),0)!==n&&T(()=>window.KITSOL.redivide(q,b,t,n),false))return;
    if(ls.length===1)ls[0].qtd=n;else reparte(b,ls,n)});
   b.itens=b.itens.filter(l=>!l.planta_tipo||cnt[k][l.planta_tipo]);
   b.planta_qtd=Object.assign({},cnt[k])});
  for(let i=bl.length-1;i>=0;i--){const b=bl[i];if(!b.planta_key||cnt[b.planta_key])continue;b.itens=(b.itens||[]).filter(l=>!l.planta_tipo);if(b.planta_qtd)b.planta_qtd={};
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
A.p277PavApaga=function(pid,fid){const r=ensure(prop(pid));trava(r);r.planta.pavs=r.planta.pavs.filter(x=>x.id!==fid);r.planta.itens=r.planta.itens.filter(i=>i.f!==fid);r.planta.recortes=recs(r.planta).filter(x=>x.f!==fid);return sincroniza(r,'planta: pavimento retirado')};
A.p277Amb=function(pid,fid,a){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)throw new RuleError('Pavimento não encontrado.');
 if(!String(a.n||'').trim())throw new RuleError('Dê um nome ao ambiente.');v.ambientes.push({id:uid('am'),n:String(a.n).trim(),area:a.area||'Demais Áreas',x:a.x,y:a.y,w:a.w,h:a.h});return sincroniza(r,'planta: ambiente '+a.n)};
A.p277AmbSet=function(pid,fid,aid,campo,val){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);const a=v&&v.ambientes.find(x=>x.id===aid);if(!a)throw new RuleError('Ambiente não encontrado.');
 if(campo==='n'){if(!String(val||'').trim())throw new RuleError('O nome não pode ficar vazio.');a.n=String(val).trim()}else if(campo==='area')a.area=val;return sincroniza(r,'planta: ambiente '+a.n)};
A.p277AmbApaga=function(pid,fid,aid){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)return;v.ambientes=v.ambientes.filter(x=>x.id!==aid);return sincroniza(r,'planta: ambiente retirado')};
A.p277Item=function(pid,t,fid,x,y,rc,z){const r=ensure(prop(pid));trava(r);if(!TP(t))throw new RuleError('Símbolo desconhecido.');const it={id:uid('pi'),t,f:fid,x:+(+x).toFixed(2),y:+(+y).toFixed(2)};
 if(rc){const c=recDe(r.planta,rc);if(!c||c.f!==fid)throw new RuleError('Imagem não encontrada.');if(c.s!==TP(t).s)throw new RuleError('Esta imagem é de outro sistema.');it.rc=rc}
 if(+z>0&&+z!==1)it.z=Math.max(.2,Math.min(4,+(+z).toFixed(2)));r.planta.itens.push(it);return sincroniza(r,'planta: + '+T(()=>TP(t).g[0],t))};
A.p277MoveVarios=function(pid,l){const r=ensure(prop(pid));trava(r);let n=0;(l||[]).forEach(m=>{const it=r.planta.itens.find(i=>i.id===m.id);if(!it||!isFinite(+m.x)||!isFinite(+m.y))return;it.x=+Math.max(0,Math.min(100,+m.x)).toFixed(2);it.y=+Math.max(0,Math.min(100,+m.y)).toFixed(2);n++});
 if(!n)return [];return sincroniza(r,n>1?'planta: '+n+' símbolos movidos':'planta: símbolo movido')};
A.p277Tam=function(pid,ids,z){const r=ensure(prop(pid));trava(r);const v=Math.max(.2,Math.min(4,+(+z).toFixed(2)));if(!(v>0))throw new RuleError('Tamanho inválido.');const s=new Set(ids||[]);
 r.planta.itens.forEach(i=>{if(!s.has(i.id))return;if(v===1)delete i.z;else i.z=v});put('propostas',r,'planta: tamanho do símbolo')};
A.p277ItensApaga=function(pid,ids){const r=ensure(prop(pid));trava(r);const s=new Set(ids||[]);r.planta.itens=r.planta.itens.filter(i=>!s.has(i.id));return sincroniza(r,'planta: símbolo retirado')};
A.p277Rec=function(pid,fid,sis,d){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)throw new RuleError('Pavimento não encontrado.');if(!SYSN(sis))throw new RuleError('Sistema desconhecido.');if(!d||!d.url)throw new RuleError('Imagem vazia.');
 r.planta.recortes=recs(r.planta).slice();const n=r.planta.recortes.filter(x=>x.f===fid&&x.s===sis).length+1;const id=uid('rc');
 r.planta.recortes.push({id,f:fid,s:sis,nome:String(d.nome||'').trim().slice(0,40)||((d.crop?'Recorte ':'Imagem ')+n),area:d.area||'Demais Áreas',img:d.url,w:d.w,h:d.h,crop:d.crop?{x:+d.crop.x,y:+d.crop.y,w:+d.crop.w,h:+d.crop.h}:null});
 UI.rec[r.id+'|'+fid+'|'+sis]=id;put('propostas',r,'planta: imagem de '+T(()=>SYSN(sis).n,sis)+' em '+v.nome);return id};
A.p277RecSet=function(pid,rid,campo,val){const r=ensure(prop(pid));trava(r);const c=recDe(r.planta,rid);if(!c)throw new RuleError('Imagem não encontrada.');
 if(campo==='nome'){if(!String(val||'').trim())throw new RuleError('O nome não pode ficar vazio.');c.nome=String(val).trim().slice(0,40)}else if(campo==='area')c.area=val;return sincroniza(r,'planta: imagem '+c.nome)};
/* apagar a imagem: manter=true guarda os produtos — recorte: os símbolos voltam para a planta inteira, no mesmo ponto; imagem colada (não há
   para onde voltar): viram linhas comuns da proposta, com o mesmo produto de cada opção, e saem da contagem da planta. manter=false: saem. */
A.p277RecApaga=function(pid,rid,manter){const r=ensure(prop(pid));trava(r);const pl=r.planta;const c=recDe(pl,rid);if(!c)return [];const its=pl.itens.filter(i=>i.rc===rid);
 if(manter&&its.length&&c.crop){its.forEach(i=>{const q=paraPav(c,i.x,i.y);i.x=+q.x.toFixed(2);i.y=+q.y.toFixed(2);delete i.rc})}
 else{if(manter&&its.length){const cnt={};its.forEach(i=>{if(!ALVO[i.t])return;const k=chaveDe(pl,i);if(!k)return;(cnt[k]=cnt[k]||{})[i.t]=(cnt[k][i.t]||0)+1});
   grupo(r).forEach(q=>{if(vendida(q))return;const bl=blocosDe(q);Object.keys(cnt).forEach(k=>{const b=bl.find(x=>x.planta_key===k);if(!b)return;Object.keys(cnt[k]).forEach(t=>{const l=(b.itens||[]).find(x=>x.planta_tipo===t);if(!l)return;
    const n=Object.assign({},l,{id:uid('ln'),qtd:cnt[k][t]});delete n.planta_tipo;b.itens.push(n)})})})}
  pl.itens=pl.itens.filter(i=>i.rc!==rid)}
 pl.recortes=recs(pl).filter(x=>x.id!==rid);return sincroniza(r,'planta: imagem '+c.nome+' apagada')};
A.p277Move=function(pid,iid,x,y){const r=ensure(prop(pid));trava(r);const it=r.planta.itens.find(i=>i.id===iid);if(!it)return;it.x=+(+x).toFixed(2);it.y=+(+y).toFixed(2);return sincroniza(r,'planta: símbolo movido')};
A.p277ItemApaga=function(pid,iid){const r=ensure(prop(pid));trava(r);r.planta.itens=r.planta.itens.filter(i=>i.id!==iid);return sincroniza(r,'planta: símbolo retirado')};
A.p277Doc=function(pid,campo,val){const r=ensure(prop(pid));if(campo==='ar')r.planta.extras.ar=val;else if(campo==='energia')r.planta.extras.energia=!!val;else if(campo==='prioridades')r.planta.prioridades=String(val||'');put('propostas',r,'planta: dados do documento')};
const avisaFalta=f=>{if(f&&f.length)T(()=>toast('Sem produto na Base para: '+f.map(t=>T(()=>TP(t).g[0],t)).join(', ')+' — escolha em Sistemas.',true))};
const roda=(fn,msg)=>{let f=null;run(()=>{f=fn()},msg);avisaFalta(f)};

/* ───── subir planta: imagem ou PDF (1ª página) → JPEG reduzido → /api/arquivo ───── */
const reduz=(src,max)=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok({blob:b,w:c.width,h:c.height}):no(new Error('não converteu')),'image/jpeg',.85)};im.onerror=()=>no(new Error('imagem ilegível'));im.src=src});
/* v305: planta com mais detalhe (3600) para o recorte ficar nítido — sempre abaixo do limite de 4 MB do servidor */
async function cabe(src,max){let m=max,im=await reduz(src,m);while(im.blob.size>3.6e6&&m>1200){m=Math.round(m*.8);im=await reduz(src,m)}return im}
const pdfjs=()=>new Promise((ok,no)=>{if(window.pdfjsLib)return ok(window.pdfjsLib);const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
 s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';ok(window.pdfjsLib)};s.onerror=()=>no(new Error('leitor de PDF não carregou'));document.head.appendChild(s)});
async function paraImagem(f){if(/\.dwg$/i.test(f.name))throw new Error('DWG não abre no navegador: peça ao arquiteto o PDF (ou exporte do AutoCAD em PDF) e suba o PDF.');
 if(f.type==='application/pdf'||/\.pdf$/i.test(f.name)){const L=await pdfjs();const d=await L.getDocument({data:await f.arrayBuffer()}).promise;const pg=await d.getPage(1);const vp0=pg.getViewport({scale:1});
  const vp=pg.getViewport({scale:Math.min(5,3600/Math.max(vp0.width,vp0.height))});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:g,viewport:vp}).promise;return c.toDataURL('image/jpeg',.9)}
 if(!/^image\//.test(f.type))throw new Error('Envie a planta em PDF ou imagem (JPG/PNG).');return URL.createObjectURL(f)}
async function sobe(blob,nome){const r=await fetch('/api/arquivo?pasta=plantas&nome='+encodeURIComponent(nome),{method:'POST',headers:{'content-type':'image/jpeg'},body:blob});
 let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j||!j.url)throw new Error((j&&j.erro)||('o servidor respondeu '+r.status));return j.url}
async function guarda(blob,nome){try{return await sobe(blob,nome)}catch(e){if(location.hostname==='systaag-review-tau.vercel.app')throw e;/* cópia de teste: sem servidor, guarda a imagem no navegador */return await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(blob)})}}
const aviso1=(m)=>T(()=>toast(m,true));
PL.subir=function(pid){const inp=document.getElementById('p277-file');if(inp)inp.click()};
PL.arquivo=function(inp,pid){const f=inp.files[0];inp.value='';if(f)PL.arquivoF(f,pid)};
PL.arquivoF=async function(f,pid){UI.subindo=true;rer();try{const src=await paraImagem(f);const im=await cabe(src,3600);let base=String(f.name||'planta').replace(/\.[^.]+$/,'');if(/^(image|colada|clipboard)$/i.test(base))base='Pavimento';
  const url=await guarda(im.blob,base+'.jpg');run(()=>A.p277Pav(pid,base.slice(0,40),url,im.w,im.h),'Planta enviada — agora desenhe os ambientes');UI.modo='amb'}
 catch(e){aviso1('Planta não subiu: '+(e.message||e))}finally{UI.subindo=false;rer()}};

/* ───── v305 · imagens do sistema: recortar da planta ou colar uma imagem (Bruno, 14/12/2026) ───── */
const ctx=()=>{const el=document.querySelector('.p277[data-pid]');return el?{pid:el.dataset.pid,fid:el.dataset.fid,ro:el.dataset.ro==='1'}:null};
const foca=id=>setTimeout(()=>{const i=document.getElementById(id);if(i)i.focus()},30);
PL.imgArquivo=function(inp){const f=inp.files[0];inp.value='';const c=ctx();if(f&&c&&!c.ro)c.fid?PL.imgNova(f,c.pid,c.fid):PL.arquivoF(f,c.pid)};
PL.imgNova=async function(f,pid,fid){UI.subindo=true;rer();try{const src=await paraImagem(f);const im=await cabe(src,3600);const url=await guarda(im.blob,'imagem-'+Date.now()+'.jpg');
  UI.novaRec={pid,fid,sis:UI.sis,url,w:im.w,h:im.h};UI.modo=null;UI.tipo=null}catch(e){aviso1('A imagem não entrou: '+(e.message||e))}finally{UI.subindo=false;rer();foca('p277-rec-n')}};
PL.salvaRec=()=>{const n=UI.novaRec;if(!n)return;const nome=T(()=>document.getElementById('p277-rec-n').value,'');const area=T(()=>document.getElementById('p277-rec-a').value,'Demais Áreas');
 UI.novaRec=null;run(()=>A.p277Rec(n.pid,n.fid,n.sis,{url:n.url,w:n.w,h:n.h,nome,area}),'Imagem colada — agora coloque os produtos')};
PL.cancelaRec=()=>{UI.novaRec=null;rer()};
PL.colar=async function(){const c=ctx();if(!c||c.ro)return;
 try{const its=await navigator.clipboard.read();for(const it of its){const tp=it.types.find(t=>/^image\//.test(t));if(tp){const b=await it.getType(tp);const f=new File([b],'colada.png',{type:tp});return c.fid?PL.imgNova(f,c.pid,c.fid):PL.arquivoF(f,c.pid)}}
  aviso1('Não há imagem copiada. Copie a imagem (ou tire um print) e clique de novo — ou aperte Ctrl+V.')}
 catch(e){aviso1('Aperte Ctrl+V (⌘V no Mac) aqui para colar a imagem — ou use "escolher arquivo".')}};
document.addEventListener('paste',e=>{const c=ctx();if(!c||c.ro)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA/.test(a.tagName))return;
 const it=[...((e.clipboardData&&e.clipboardData.items)||[])].find(i=>i.kind==='file'&&/^image\//.test(i.type));if(!it)return;const f=it.getAsFile();if(!f)return;e.preventDefault();
 c.fid?PL.imgNova(f,c.pid,c.fid):PL.arquivoF(f,c.pid)});
async function recorta(pid,fid,bx){const r=raizDe(prop(pid));const pv=(plantaDe(r).pavs||[]).find(v=>v.id===fid);if(!pv)return;UI.subindo=true;rer();
 try{const bl=await fetch(pv.img).then(x=>{if(!x.ok)throw new Error('a planta não abriu ('+x.status+')');return x.blob()});const u=URL.createObjectURL(bl);
  const im=await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('imagem ilegível'));i.src=u});
  const W=im.naturalWidth,H=im.naturalHeight;const sx=Math.round(bx.x/100*W),sy=Math.round(bx.y/100*H),sw=Math.max(8,Math.min(W-sx,Math.round(bx.w/100*W))),sh=Math.max(8,Math.min(H-sy,Math.round(bx.h/100*H)));
  const k=Math.max(1,Math.min(3,1600/Math.max(sw,sh)));/* recorte pequeno: amplia suavizado, para não ficar serrilhado na tela */
  const c=document.createElement('canvas');c.width=Math.round(sw*k);c.height=Math.round(sh*k);const g=c.getContext('2d');g.imageSmoothingEnabled=true;g.imageSmoothingQuality='high';g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,sx,sy,sw,sh,0,0,c.width,c.height);URL.revokeObjectURL(u);
  const blob=await new Promise((ok,no)=>c.toBlob(b=>b?ok(b):no(new Error('não recortou')),'image/jpeg',.9));const url=await guarda(blob,'recorte-'+Date.now()+'.jpg');
  const dentro=(pv.ambientes||[]).filter(a=>{const cx=a.x+a.w/2,cy=a.y+a.h/2;return cx>=bx.x&&cx<=bx.x+bx.w&&cy>=bx.y&&cy<=bx.y+bx.h});
  UI.modo=null;run(()=>A.p277Rec(pid,fid,UI.sis,{url,w:c.width,h:c.height,crop:bx,nome:dentro.length===1?dentro[0].n:'',area:dentro.length===1?dentro[0].area:''}),'Recorte criado — agora coloque os produtos')}
 catch(e){aviso1('Não recortou: '+(e.message||e))}finally{UI.subindo=false;rer()}}
PL.modoRec=()=>{UI.modo=UI.modo==='rec'?null:'rec';UI.tipo=null;UI.sels=[];UI.sel=null;rer()};
PL.img=(rk,id)=>{UI.rec[rk]=id;UI.sels=[];UI.sel=null;UI.modo=null;rer()};
PL.recSet=(pid,rid,c,v)=>roda(()=>A.p277RecSet(pid,rid,c,v),'Imagem atualizada');
PL.recRen=(pid,rid,atual)=>{const v=prompt('Nome desta imagem (aparece como o ambiente dos produtos):',atual);if(v==null)return;PL.recSet(pid,rid,'nome',v)};
PL.recApaga=(pid,rid)=>{UI.apagaRec={pid,rid};rer()};
PL.recApagaVai=manter=>{const a=UI.apagaRec;if(!a)return;UI.apagaRec=null;UI.sels=[];UI.sel=null;roda(()=>A.p277RecApaga(a.pid,a.rid,manter),'Imagem apagada')};
PL.recApagaNao=()=>{UI.apagaRec=null;rer()};

/* ───── interação na planta (delegada no documento: sobrevive aos redesenhos) ───── */
let drag=null;const ZMIN=.2,ZMAX=4,BASE=30;
const lim=(v,a,b)=>Math.max(a,Math.min(b,v));
const pct=(el,e)=>{const r=el.getBoundingClientRect();return {x:Math.max(0,Math.min(100,(e.clientX-r.left)/r.width*100)),y:Math.max(0,Math.min(100,(e.clientY-r.top)/r.height*100))}};
const planEl=()=>document.querySelector('.p277-plan');
const mkEls=()=>[...document.querySelectorAll('.p277-plan .p277-mk')];
const selSet=()=>new Set(UI.sels||[]);
const pintaSel=()=>{const s=selSet();mkEls().forEach(m=>m.classList.toggle('sel',s.has(m.dataset.id)))};
const tamEl=(m,z)=>{const px=BASE*z;m.style.width=m.style.height=px+'px';m.style.margin=(-px/2)+'px 0 0 '+(-px/2)+'px';m.style.borderWidth=Math.max(1,Math.min(2.5,2.5*z))+'px';m.dataset.z=z};
const zLabel=z=>{const lb=document.getElementById('p277-zl');if(lb)lb.textContent=Math.round(z*100)+'%';const rg=document.getElementById('p277-zr');if(rg)rg.value=Math.round(z*100)};
const guias=(el,gx,gy)=>{el.querySelectorAll('.p277-g').forEach(g=>g.remove());if(gx!=null){const d=document.createElement('div');d.className='p277-g v';d.style.left=gx+'%';el.appendChild(d)}if(gy!=null){const d=document.createElement('div');d.className='p277-g h';d.style.top=gy+'%';el.appendChild(d)}};
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('.p277-plan');if(!el||e.button>0)return;const pid=el.dataset.pid,fid=el.dataset.fid,rc=el.dataset.rc||'';const ro=el.dataset.ro==='1';const p=pct(el,e);
 const hd=e.target.closest('.p277-hd'),mk=e.target.closest('.p277-mk');
 if(hd&&mk&&!ro){const b=mk.getBoundingClientRect();drag={k:'tam',el,pid,cx:b.left+b.width/2,cy:b.top+b.height/2};el.setPointerCapture(e.pointerId);e.preventDefault();return}
 if(mk){const id=mk.dataset.id;const s=UI.sels||[];
  if(e.shiftKey||e.metaKey||e.ctrlKey){UI.sels=s.includes(id)?s.filter(x=>x!==id):s.concat(id);UI.sel=UI.sels[UI.sels.length-1]||null;rer();return}
  if(!s.includes(id))UI.sels=[id];UI.sel=id;pintaSel();if(ro){rer();return}
  const set=selSet();const ms=mkEls().filter(m=>set.has(m.dataset.id)).map(m=>({m,id:m.dataset.id,x:+m.dataset.x,y:+m.dataset.y}));
  drag={k:'mv',el,pid,id,p0:p,ms,moved:false};el.setPointerCapture(e.pointerId);e.preventDefault();return}
 if(ro)return;
 if(UI.modo==='amb'||UI.modo==='rec'){const b=document.createElement('div');b.className='p277-box';el.appendChild(b);drag={k:UI.modo,el,pid,fid,x0:p.x,y0:p.y,b};el.setPointerCapture(e.pointerId);e.preventDefault();return}
 if(UI.tipo){roda(()=>A.p277Item(pid,UI.tipo,fid,p.x,p.y,rc,UI.z),'Colocado na planta');return}
 const b=document.createElement('div');b.className='p277-box lasso';el.appendChild(b);drag={k:'sel',el,pid,fid,x0:p.x,y0:p.y,b};el.setPointerCapture(e.pointerId);e.preventDefault()});
document.addEventListener('pointermove',e=>{if(!drag)return;
 if(drag.k==='tam'){const d=Math.max(Math.abs(e.clientX-drag.cx),Math.abs(e.clientY-drag.cy));const z=lim(+(d*2/BASE).toFixed(2),ZMIN,ZMAX);drag.zn=z;const s=selSet();mkEls().forEach(m=>{if(s.has(m.dataset.id))tamEl(m,z)});zLabel(z);return}
 const p=pct(drag.el,e);
 if(drag.k==='mv'){const r=drag.el.getBoundingClientRect();let dx=p.x-drag.p0.x,dy=p.y-drag.p0.y;if(!drag.moved&&Math.hypot(dx*r.width,dy*r.height)/100<3)return;/* 3 px de folga: clique não é arrasto */
  drag.moved=true;let gx=null,gy=null;
  if(!e.altKey){/* guias como no PowerPoint: centro e bordas dos outros símbolos, e o meio da imagem (Alt desliga) */
   const me=drag.ms.find(o=>o.id===drag.id);const set=new Set(drag.ms.map(o=>o.id));const hw=o=>(BASE/2*(+o.dataset.z||1))/r.width*100,hh=o=>(BASE/2*(+o.dataset.z||1))/r.height*100;
   const nx=me.x+dx,ny=me.y+dy,mw=hw(me.m),mh=hh(me.m);let bx=6/r.width*100,by=6/r.height*100;
   mkEls().forEach(o=>{if(set.has(o.dataset.id))return;const ox=+o.dataset.x,oy=+o.dataset.y,ow=hw(o),oh=hh(o);
    [0,-1,1].forEach(a=>{const tx=ox+a*ow;if(Math.abs(tx-(nx+a*mw))<bx){bx=Math.abs(tx-(nx+a*mw));dx=tx-a*mw-me.x;gx=tx}
     const ty=oy+a*oh;if(Math.abs(ty-(ny+a*mh))<by){by=Math.abs(ty-(ny+a*mh));dy=ty-a*mh-me.y;gy=ty}})});
   if(Math.abs(50-nx)<bx){dx=50-me.x;gx=50}if(Math.abs(50-ny)<by){dy=50-me.y;gy=50}}
  drag.ms.forEach(o=>{o.nx=+lim(o.x+dx,0,100).toFixed(2);o.ny=+lim(o.y+dy,0,100).toFixed(2);o.m.style.left=o.nx+'%';o.m.style.top=o.ny+'%'});guias(drag.el,gx,gy);return}
 const s=drag.b.style;s.left=Math.min(p.x,drag.x0)+'%';s.top=Math.min(p.y,drag.y0)+'%';s.width=Math.abs(p.x-drag.x0)+'%';s.height=Math.abs(p.y-drag.y0)+'%';drag.x1=p.x;drag.y1=p.y});
const solta=()=>{if(!drag)return;const d=drag;drag=null;
 if(d.k==='tam'){if(d.zn){UI.z=d.zn;const ids=(UI.sels||[]).slice();roda(()=>A.p277Tam(d.pid,ids,d.zn),'Tamanho ajustado')}return}
 if(d.k==='mv'){guias(d.el);if(d.moved)roda(()=>A.p277MoveVarios(d.pid,d.ms.map(o=>({id:o.id,x:o.nx,y:o.ny}))),d.ms.length>1?'Símbolos movidos':'Símbolo movido');else rer();return}
 d.b.remove();const min=d.k==='sel'?.6:1.5;const peq=d.x1==null||Math.abs(d.x1-d.x0)<min||Math.abs(d.y1-d.y0)<min;
 const bx=peq?null:{x:+Math.min(d.x0,d.x1).toFixed(2),y:+Math.min(d.y0,d.y1).toFixed(2),w:+Math.abs(d.x1-d.x0).toFixed(2),h:+Math.abs(d.y1-d.y0).toFixed(2)};
 if(d.k==='sel'){if(peq){if((UI.sels||[]).length){UI.sels=[];UI.sel=null;rer()}return}
  const ids=mkEls().filter(m=>{if(m.classList.contains('dim'))return false;const x=+m.dataset.x,y=+m.dataset.y;return x>=bx.x&&x<=bx.x+bx.w&&y>=bx.y&&y<=bx.y+bx.h}).map(m=>m.dataset.id);UI.sels=ids;UI.sel=ids[ids.length-1]||null;rer();return}
 if(peq)return;
 if(d.k==='rec'){recorta(d.pid,d.fid,bx);return}
 UI.novoAmb={pid:d.pid,fid:d.fid,x:bx.x,y:bx.y,w:bx.w,h:bx.h};rer();foca('p277-amb-n')};
document.addEventListener('pointerup',solta);document.addEventListener('pointercancel',solta);
document.addEventListener('keydown',e=>{const el=planEl();if(!el)return;const a=document.activeElement;if(a&&/INPUT|TEXTAREA|SELECT/.test(a.tagName))return;
 if(e.key==='Escape'){if(UI.tipo||UI.modo||(UI.sels||[]).length){UI.tipo=null;UI.modo=null;UI.sels=[];UI.sel=null;rer()}return}
 const s=(UI.sels||[]).slice();if(!s.length||el.dataset.ro==='1')return;const pid=el.dataset.pid;
 if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();UI.sels=[];UI.sel=null;roda(()=>A.p277ItensApaga(pid,s),s.length>1?'Símbolos retirados':'Símbolo retirado');return}
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!dir)return;e.preventDefault();const r=el.getBoundingClientRect();const st=e.shiftKey?10:1;const set=new Set(s);
 const l=mkEls().filter(m=>set.has(m.dataset.id)).map(m=>({id:m.dataset.id,x:lim(+m.dataset.x+dir[0]*st/r.width*100,0,100),y:lim(+m.dataset.y+dir[1]*st/r.height*100,0,100)}));
 let f=null;run(()=>{f=A.p277MoveVarios(pid,l)});avisaFalta(f)});
/* alinhar e distribuir os selecionados — as mesmas contas do PowerPoint (bordas e centros) */
PL.alinha=function(modo){const el=planEl();if(!el||el.dataset.ro==='1')return;const r=el.getBoundingClientRect();const set=selSet();
 const ms=mkEls().filter(m=>set.has(m.dataset.id)).map(m=>({id:m.dataset.id,x:+m.dataset.x,y:+m.dataset.y,w:(BASE/2*(+m.dataset.z||1))/r.width*100,h:(BASE/2*(+m.dataset.z||1))/r.height*100}));if(ms.length<2)return;
 const mn=f=>Math.min(...ms.map(f)),mx=f=>Math.max(...ms.map(f));
 if(modo==='esq'){const v=mn(o=>o.x-o.w);ms.forEach(o=>o.x=v+o.w)}
 else if(modo==='dir'){const v=mx(o=>o.x+o.w);ms.forEach(o=>o.x=v-o.w)}
 else if(modo==='cx'){const v=(mn(o=>o.x-o.w)+mx(o=>o.x+o.w))/2;ms.forEach(o=>o.x=v)}
 else if(modo==='topo'){const v=mn(o=>o.y-o.h);ms.forEach(o=>o.y=v+o.h)}
 else if(modo==='base'){const v=mx(o=>o.y+o.h);ms.forEach(o=>o.y=v-o.h)}
 else if(modo==='cy'){const v=(mn(o=>o.y-o.h)+mx(o=>o.y+o.h))/2;ms.forEach(o=>o.y=v)}
 else if(modo==='dh'||modo==='dv'){if(ms.length<3)return;const k=modo==='dh'?'x':'y';const o=ms.slice().sort((a,b)=>a[k]-b[k]);const a=o[0][k],b=o[o.length-1][k];o.forEach((m,i)=>m[k]=a+(b-a)*i/(o.length-1))}
 roda(()=>A.p277MoveVarios(el.dataset.pid,ms),modo==='dh'||modo==='dv'?'Espaços iguais':'Alinhado')};
PL.tamVer=v=>{const z=lim(v/100,ZMIN,ZMAX);const s=selSet();mkEls().forEach(m=>{if(s.has(m.dataset.id))tamEl(m,z)});zLabel(z)};
PL.tam=v=>{const z=lim(v/100,ZMIN,ZMAX);UI.z=z;const c=ctx();const s=(UI.sels||[]).slice();if(c&&!c.ro&&s.length)roda(()=>A.p277Tam(c.pid,s,z),'Tamanho ajustado');else rer()};
PL.tipo=t=>{UI.tipo=UI.tipo===t?null:t;UI.modo=null;rer()};
PL.sis=s=>{UI.sis=s;UI.tipo=null;UI.sels=[];UI.sel=null;if(UI.modo==='rec')UI.modo=null;rer()};
PL.modoAmb=()=>{UI.modo=UI.modo==='amb'?null:'amb';UI.tipo=null;rer()};
PL.pav=(rid,fid)=>{UI.pav[rid]=fid;UI.sel=null;UI.sels=[];rer()};
PL.salvaAmb=()=>{const n=UI.novoAmb;if(!n)return;const nome=T(()=>document.getElementById('p277-amb-n').value,'');const area=T(()=>document.getElementById('p277-amb-a').value,'Demais Áreas');
 UI.novoAmb=null;roda(()=>A.p277Amb(n.pid,n.fid,{n:nome,area,x:n.x,y:n.y,w:n.w,h:n.h}),'Ambiente '+nome)};
PL.cancelaAmb=()=>{UI.novoAmb=null;rer()};
PL.apagaSel=pid=>{const s=(UI.sels||[]).slice();if(!s.length)return;UI.sel=null;UI.sels=[];roda(()=>A.p277ItensApaga(pid,s),s.length>1?'Símbolos retirados':'Símbolo retirado')};
PL.ambSet=(pid,fid,aid,c,v)=>roda(()=>A.p277AmbSet(pid,fid,aid,c,v),'Ambiente atualizado');
PL.ambRen=(pid,fid,aid,atual)=>{const v=prompt('Nome do ambiente:',atual);if(v==null)return;PL.ambSet(pid,fid,aid,'n',v)};
PL.ambApaga=(pid,fid,aid,nome)=>{if(!confirm('Retirar o ambiente "'+nome+'"? Os símbolos ficam na planta.'))return;roda(()=>A.p277AmbApaga(pid,fid,aid),'Ambiente retirado')};
PL.pavRen=(pid,fid,atual)=>{const v=prompt('Nome do pavimento:',atual);if(v==null)return;run(()=>A.p277PavNome(pid,fid,v),'Pavimento renomeado')};
PL.pavApaga=(pid,fid,nome)=>{if(!confirm('Retirar o pavimento "'+nome+'", as imagens dele e todos os símbolos? As linhas criadas pela planta saem da proposta.'))return;roda(()=>A.p277PavApaga(pid,fid),'Pavimento retirado')};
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
.p277 .tabs .lb{font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:#64748b;margin-right:2px}.p277 .tabs small{opacity:.7;font-variant-numeric:tabular-nums;margin-left:3px}
.p277-rcb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:#475569;margin:-2px 0 8px}.p277-rcb select{font-size:12px;padding:3px;border:1px solid #e2e8f0;border-radius:6px}
.p277-tb{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px 8px;margin-bottom:8px}
.p277-tb label{display:flex;align-items:center;gap:6px;margin:0}.p277-tb input[type=range]{width:130px}.p277-tb b{min-width:40px;font-variant-numeric:tabular-nums;color:#0f172a}
.p277-tb .al{border:1px solid #e2e8f0;background:#fff;border-radius:8px;padding:4px 8px;font-size:12px;cursor:pointer;color:#0f172a}.p277-tb .al:hover{background:#eff6ff;border-color:#93c5fd}.p277-tb .sep{width:1px;height:18px;background:#e2e8f0;margin:0 2px}
.p277-plan{position:relative;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#fff;touch-action:none;user-select:none;margin:0 auto}.p277-plan img.base{display:block;width:100%;height:auto;pointer-events:none}
.p277-plan.place{cursor:copy}.p277-plan.amb,.p277-plan.rec{cursor:crosshair}
.p277-am{position:absolute;border:1.5px dashed rgba(37,99,235,.45);border-radius:4px;pointer-events:none}.p277-am span{position:absolute;left:2px;top:2px;font-size:10.5px;font-weight:600;color:#1e3a8a;background:rgba(255,255,255,.9);padding:0 4px;border-radius:4px;white-space:nowrap}
.p277-am.hot{background:rgba(37,99,235,.07);border-style:solid}
.p277-mk{position:absolute;box-sizing:border-box;width:30px;height:30px;margin:-15px 0 0 -15px;border-radius:50%;background:#fff;border:2.5px solid;box-shadow:0 1px 4px rgba(0,0,0,.25);display:grid;place-items:center;cursor:grab;touch-action:none}
.p277-mk img{width:66%;height:66%;object-fit:contain;pointer-events:none}.p277-mk.dim{opacity:.25;pointer-events:none}.p277-mk.sel{z-index:5;box-shadow:0 0 0 3px #f59e0b}
.p277-hd{display:none;position:absolute;right:-8px;bottom:-8px;width:12px;height:12px;border-radius:3px;background:#f59e0b;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:nwse-resize}.p277-mk.sel .p277-hd{display:block}
.p277-box{position:absolute;border:2px solid #2563eb;background:rgba(37,99,235,.12);pointer-events:none}.p277-box.lasso{border:1px dashed #f59e0b;background:rgba(245,158,11,.1)}
.p277-g{position:absolute;pointer-events:none;z-index:6}.p277-g.v{top:0;bottom:0;width:0;border-left:1px dashed #ef4444}.p277-g.h{left:0;right:0;height:0;border-top:1px dashed #ef4444}
.p277 table{width:100%;border-collapse:collapse;font-size:12.5px}.p277 td,.p277 th{padding:5px 3px;border-bottom:1px solid #f1f5f9;text-align:left;vertical-align:top}.p277 td.q{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}
.p277 .ok{margin-top:8px;padding:8px 10px;border-radius:10px;background:#f0fdf4;color:#166534;font-size:12.5px}.p277 .ok.bad{background:#fff7ed;color:#9a3412}
.p277 .amb-l{display:grid;grid-template-columns:1fr 118px auto;gap:4px;align-items:center;font-size:12.5px;margin-top:4px}.p277 .amb-l select{font-size:12px;padding:3px;border:1px solid #e2e8f0;border-radius:6px}
.p277 .lnk{border:0;background:none;color:#2563eb;cursor:pointer;font-size:12px;padding:2px 4px}
.p277-dlg{position:fixed;inset:0;background:rgba(15,23,42,.35);display:grid;place-items:center;z-index:999}.p277-dlg>div{background:#fff;border-radius:16px;padding:18px;width:min(400px,92vw);display:flex;flex-direction:column;gap:10px}
.p277-dlg input,.p277-dlg select{border:1px solid #cbd5e1;border-radius:10px;padding:9px;font-size:15px}
.p277-dlg .op{display:flex;flex-direction:column;align-items:flex-start;gap:2px;text-align:left;border:1px solid #cbd5e1;background:#fff;border-radius:12px;padding:10px 12px;font-size:14px;font-weight:600;cursor:pointer;color:#0f172a}.p277-dlg .op:hover{background:#f8fafc}.p277-dlg .op small{font-weight:400;color:#64748b;font-size:12px}.p277-dlg .op.red{color:#b91c1c;border-color:#fecaca}
.p277-vazio{display:grid;place-items:center;text-align:center;gap:10px;padding:40px 20px;border:2px dashed #cbd5e1;border-radius:14px;color:#64748b}`;
const css=()=>{let s=document.getElementById('p277-css');if(!s){s=document.createElement('style');s.id='p277-css';document.head.appendChild(s)}if(s.textContent!==CSS)s.textContent=CSS};

function contagem(p,pl,s){const its=(pl.itens||[]).filter(i=>T(()=>TP(i.t).s)===s);if(!its.length)return '<div style="font-size:12.5px;color:#64748b">Nada colocado neste sistema ainda.</div>';
 const rows={};its.forEach(i=>{const r=salaDe(pl,i);const pv=(pl.pavs||[]).find(v=>v.id===i.f);const k=r?r.n+(pl.pavs.length>1&&pv?' · '+pv.nome:''):'Sem ambiente';(rows[k]=rows[k]||{})[i.t]=(rows[k][i.t]||0)+1});
 const com=its.filter(i=>ALVO[i.t]).length,ponto=its.length-com,sem=its.filter(i=>!salaDe(pl,i)).length;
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
 if(!pv)meio=`<div class="p277-vazio">${ro?'Esta proposta não tem planta.':`<b style="font-size:16px;color:#0f172a">Suba a planta limpa do pavimento</b><span>PDF ou imagem (JPG/PNG) — ou copie a imagem e aperte Ctrl+V aqui. DWG: exporte em PDF antes.</span><button class="btn2 pri" onclick="PLANTANP.subir(${J(pid)})" ${UI.subindo?'disabled':''}>${UI.subindo?'Enviando…':'⬆ Subir planta'}</button>`}</div>`;
 else{/* v305: cada pavimento tem a planta inteira e, por sistema, as imagens que a pessoa recortou ou colou */
  const rk=r.id+'|'+pv.id+'|'+cs.id;const rcs=recs(pl).filter(x=>x.f===pv.id&&x.s===cs.id);let rc=rcs.find(x=>x.id===UI.rec[rk])||null;if(UI.modo==='amb'||UI.modo==='rec')rc=null;
  const doSis=i=>T(()=>TP(i.t).s)===cs.id;const nIt=id=>(pl.itens||[]).filter(i=>i.f===pv.id&&doSis(i)&&(id?i.rc===id:!i.rc)).length;
  const naTela=(pl.itens||[]).filter(i=>i.f===pv.id&&(rc?i.rc===rc.id:!i.rc));const ambs=rc?(rc.crop?recRooms(pv,rc):[]):(pv.ambientes||[]);
  const hot=new Set(naTela.filter(doSis).map(i=>T(()=>salaDe(pl,i).id)).filter(Boolean));
  const set=new Set(UI.sels||[]);const selIt=naTela.filter(i=>set.has(i.id));const nsel=selIt.length;const zAt=nsel?(selIt[0].z||1):(UI.z||1);
  const al=(m,t,l)=>`<button class="al" title="${t}" onclick="PLANTANP.alinha('${m}')">${l}</button>`;
  const barra=ro?'':`<div class="p277-tb"><span>${nsel?`<b>${N0(nsel)}</b> selecionado${nsel>1?'s':''}`:'Tamanho dos próximos símbolos'}</span>
   <label>${nsel?'Tamanho':''}<input id="p277-zr" type="range" min="20" max="300" step="5" value="${Math.round(zAt*100)}" oninput="PLANTANP.tamVer(this.value)" onchange="PLANTANP.tam(this.value)"><b id="p277-zl">${Math.round(zAt*100)}%</b></label>
   ${nsel>=2?`<i class="sep"></i><span>Alinhar</span>${al('esq','Alinhar à esquerda','⇤ Esquerda')}${al('cx','Centralizar na vertical','↔ Centro')}${al('dir','Alinhar à direita','⇥ Direita')}${al('topo','Alinhar em cima','⤒ Topo')}${al('cy','Centralizar na horizontal','↕ Meio')}${al('base','Alinhar embaixo','⤓ Base')}`:''}
   ${nsel>=3?`<i class="sep"></i>${al('dh','Mesmo espaço entre eles, na horizontal','⋯ Espaços iguais ↔')}${al('dv','Mesmo espaço entre eles, na vertical','⋮ Espaços iguais ↕')}`:''}
   ${nsel?`<span style="flex:1"></span><button class="al" style="color:#b91c1c" onclick="PLANTANP.apagaSel(${J(pid)})">Retirar ${nsel>1?N0(nsel)+' símbolos':'símbolo'}</button>`:''}</div>`;
  meio=`<div class="tabs">${pavs.map(v=>`<button class="btn2 ${v.id===pv.id?'pri':''}" onclick="PLANTANP.pav(${J(r.id)},${J(v.id)})">${E(v.nome)}</button>`).join('')}
   ${ro?'':`<button class="btn2" onclick="PLANTANP.subir(${J(pid)})" ${UI.subindo?'disabled':''}>${UI.subindo?'Enviando…':'＋ Pavimento'}</button><span style="flex:1"></span>
   <button class="btn2 ${UI.modo==='amb'?'pri':''}" onclick="PLANTANP.modoAmb()">✎ Desenhar ambiente</button>`}</div>
  <div class="tabs"><span class="lb">Imagens · ${E(cs.n)}</span><button class="btn2 ${rc?'':'pri'}" onclick="PLANTANP.img(${J(rk)},'')">Planta inteira<small>${N0(nIt(''))}</small></button>
   ${rcs.map(x=>`<button class="btn2 ${rc&&rc.id===x.id?'pri':''}" onclick="PLANTANP.img(${J(rk)},${J(x.id)})">${x.crop?'✂':'🖼'} ${E(x.nome)}<small>${N0(nIt(x.id))}</small></button>`).join('')}
   ${ro?'':`<button class="btn2 ${UI.modo==='rec'?'pri':''}" onclick="PLANTANP.modoRec()" ${UI.subindo?'disabled':''}>✂ Recortar da planta</button><button class="btn2" onclick="PLANTANP.colar()" ${UI.subindo?'disabled':''}>📋 Colar imagem</button><button class="lnk" onclick="document.getElementById('p277-file2').click()">ou escolher arquivo</button>`}</div>
  ${rc?`<div class="p277-rcb"><b style="color:#0f172a">${E(rc.nome)}</b><span>${rc.crop?'recorte da planta':'imagem colada'} · ${E(cs.n)} · ${E(pv.nome)}</span>
   ${ro?'':`${cs.id==='som'||cs.id==='luz'?`<label style="margin:0">Área <select onchange="PLANTANP.recSet(${J(pid)},${J(rc.id)},'area',this.value)">${AREAS().map(x=>`<option ${x===(rc.area||'Demais Áreas')?'selected':''}>${E(x)}</option>`).join('')}</select></label>`:''}
   <button class="lnk" onclick="PLANTANP.recRen(${J(pid)},${J(rc.id)},${J(rc.nome)})">renomear</button><button class="lnk" style="color:#dc2626" onclick="PLANTANP.recApaga(${J(pid)},${J(rc.id)})">🗑 apagar imagem</button>`}</div>`:''}
  ${barra}
  <div class="p277-plan ${UI.modo==='amb'?'amb':UI.modo==='rec'?'rec':UI.tipo?'place':''}" data-pid="${E(pid)}" data-fid="${E(pv.id)}" data-rc="${rc?E(rc.id):''}" data-ro="${ro?1:0}" ${rc&&rc.w&&rc.h?`style="max-width:calc(78vh*${(rc.w/rc.h).toFixed(4)})"`:''}><img class="base" src="${E(rc?rc.img:pv.img)}" alt="Planta ${E(pv.nome)}">
   ${ambs.map(a=>`<div class="p277-am ${hot.has(a.id)?'hot':''}" style="left:${a.x}%;top:${a.y}%;width:${a.w}%;height:${a.h}%"><span>${E(a.n)}</span></div>`).join('')}
   ${naTela.map(i=>{const tp=TP(i.t);const s=tp&&SYSN(tp.s);const dim=!tp||tp.s!==cs.id;const z=i.z||1;const px=+(30*z).toFixed(1);const sl=set.has(i.id);
    return `<div class="p277-mk ${dim?'dim':''} ${sl?'sel':''}" data-id="${E(i.id)}" data-x="${i.x}" data-y="${i.y}" data-z="${z}" title="${E(rot(i.t))} · ${E(T(()=>salaDe(pl,i).n,'sem ambiente'))}" style="left:${i.x}%;top:${i.y}%;width:${px}px;height:${px}px;margin:${-px/2}px 0 0 ${-px/2}px;border-width:${Math.max(1,Math.min(2.5,2.5*z)).toFixed(1)}px;border-color:${s?s.c:'#94a3b8'}"><img src="${sym(i.t)}" alt="">${ro?'':'<i class="p277-hd" title="Arraste para aumentar ou diminuir"></i>'}</div>`}).join('')}</div>
  <div style="font-size:12px;color:#64748b;margin-top:6px">${UI.modo==='amb'?'Arraste um retângulo sobre o ambiente. Depois dê o nome e a área.':UI.modo==='rec'?'Arraste um retângulo sobre a parte da planta que você quer recortar. Ela vira uma imagem só deste sistema, neste pavimento.':ro?'Proposta vendida: a planta fica só para ver.':'Arraste para mover — linhas vermelhas aparecem quando alinha com outro símbolo. Shift+clique (ou arraste no vazio) seleciona vários. O quadradinho laranja muda o tamanho. Setas ajustam fino; Delete retira.'}</div>`}
 const dir=`<div class="pc p277-dir"><div><h4>Contagem · ${E(cs.n)}</h4>${contagem(p,pl,cs.id)}</div>
  <div>${pv?`<h4>Ambientes · ${E(pv.nome)}</h4>${(pv.ambientes||[]).length?(pv.ambientes||[]).map(a=>`<div class="amb-l"><span>${E(a.n)}</span>${ro?`<span>${E(a.area)}</span>`:`<select onchange="PLANTANP.ambSet(${J(pid)},${J(pv.id)},${J(a.id)},'area',this.value)">${AREAS().map(x=>`<option ${x===a.area?'selected':''}>${E(x)}</option>`).join('')}</select><span><button class="lnk" onclick="PLANTANP.ambRen(${J(pid)},${J(pv.id)},${J(a.id)},${J(a.n)})">✎</button><button class="lnk" style="color:#dc2626" onclick="PLANTANP.ambApaga(${J(pid)},${J(pv.id)},${J(a.id)},${J(a.n)})">✕</button></span>`}</div>`).join(''):'<div style="font-size:12.5px;color:#64748b">Nenhum ambiente — use ✎ Desenhar ambiente.</div>'}
   ${ro?'':`<div style="display:flex;gap:6px;margin-top:8px"><button class="lnk" onclick="PLANTANP.pavRen(${J(pid)},${J(pv.id)},${J(pv.nome)})">renomear pavimento</button><button class="lnk" style="color:#dc2626" onclick="PLANTANP.pavApaga(${J(pid)},${J(pv.id)},${J(pv.nome)})">retirar pavimento</button></div>`}`:''}
  </div><div><h4>Para o documento</h4>
  <label style="display:block;font-size:12.5px">Ar-condicionado <select ${ro?'disabled':''} onchange="PLANTANP.doc(${J(pid)},'ar',this.value)" style="font-size:12px;padding:3px;border:1px solid #e2e8f0;border-radius:6px">${[['','não'],['coolmaster','integração VRV/VRF'],['dk32','módulo dedicado (até 32)']].map(([v,l])=>`<option value="${__H(v)}" ${(pl.extras||{}).ar===v?'selected':''}>${__H(l)}</option>`).join('')}</select></label>
  <label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:6px"><input type="checkbox" ${ro?'disabled':''} ${(pl.extras||{}).energia?'checked':''} onchange="PLANTANP.doc(${J(pid)},'energia',this.checked)"> Gerenciamento remoto de energia</label>
  <label style="display:block;font-size:12.5px;margin-top:6px">Prioridades do cliente (página 2)<textarea ${ro?'disabled':''} rows="3" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:6px;font:inherit;font-size:12.5px" onchange="PLANTANP.doc(${J(pid)},'prioridades',this.value)">${E(pl.prioridades||'')}</textarea></label></div></div>`;
 let dlg='';
 if(UI.novoAmb&&UI.novoAmb.pid===pid)dlg=`<div class="p277-dlg"><div><b>Novo ambiente</b><input id="p277-amb-n" placeholder="Ex.: Living" onkeydown="if(event.key==='Enter')PLANTANP.salvaAmb();if(event.key==='Escape')PLANTANP.cancelaAmb()"><select id="p277-amb-a">${AREAS().map(a=>`<option>${E(a)}</option>`).join('')}</select>
  <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn2" onclick="PLANTANP.cancelaAmb()">Cancelar</button><button class="btn2 pri" onclick="PLANTANP.salvaAmb()">Salvar</button></div></div></div>`;
 else if(UI.novaRec&&UI.novaRec.pid===pid)dlg=`<div class="p277-dlg"><div><b>Imagem colada</b><img src="${E(UI.novaRec.url)}" alt="" style="max-height:150px;max-width:100%;object-fit:contain;border:1px solid #e2e8f0;border-radius:10px">
  <span style="font-size:12.5px;color:#64748b">Que ambiente é este? Os produtos colocados nesta imagem entram na proposta com este nome.</span>
  <input id="p277-rec-n" placeholder="Ex.: Sala de cinema" onkeydown="if(event.key==='Enter')PLANTANP.salvaRec();if(event.key==='Escape')PLANTANP.cancelaRec()"><select id="p277-rec-a">${AREAS().map(a=>`<option ${a==='Demais Áreas'?'selected':''}>${E(a)}</option>`).join('')}</select>
  <div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn2" onclick="PLANTANP.cancelaRec()">Cancelar</button><button class="btn2 pri" onclick="PLANTANP.salvaRec()">Salvar</button></div></div></div>`;
 else if(UI.apagaRec&&UI.apagaRec.pid===pid){const x=recDe(pl,UI.apagaRec.rid);if(x){const its=(pl.itens||[]).filter(i=>i.rc===x.id);const n=its.length,eq=its.filter(i=>ALVO[i.t]).length,pt=n-eq;
  dlg=`<div class="p277-dlg"><div><b style="font-size:16px">Apagar a imagem "${E(x.nome)}"?</b>${n?`<span style="font-size:13px;color:#475569">Ela tem <b>${N0(n)}</b> símbolo${n>1?'s':''} colocado${n>1?'s':''}${pt&&eq?` (${N0(eq)} produto${eq>1?'s':''} + ${N0(pt)} ponto${pt>1?'s':''})`:''}. O que faço com eles?</span>
   <button class="op" onclick="PLANTANP.recApagaVai(true)">Manter os produtos<small>${x.crop?'Voltam para a planta inteira, no mesmo lugar. A proposta não muda.':`Continuam na proposta (em Sistemas), sem lugar na planta.${pt?' Os pontos, que não têm produto, saem com a imagem.':''}`}</small></button>
   <button class="op red" onclick="PLANTANP.recApagaVai(false)">Retirar da proposta também<small>${eq?`A proposta fica com ${N0(eq)} produto${eq>1?'s':''} a menos.`:'Os pontos saem com a imagem.'}</small></button>`:`<span style="font-size:13px;color:#475569">Não há nenhum símbolo nela. A proposta não muda.</span><button class="op red" onclick="PLANTANP.recApagaVai(false)">Apagar a imagem</button>`}
   <div style="display:flex;justify-content:flex-end"><button class="btn2" onclick="PLANTANP.recApagaNao()">Cancelar</button></div></div></div>`}}
 const aviso=p.opcao_de&&r!==p?`<div style="font-size:12.5px;color:#64748b;margin-bottom:8px">A planta é a mesma em todas as opções (fica na Opção ${E(r.opcao||'A')}); aqui muda só o produto, em Sistemas.</div>`:'';
 return `<input type="file" id="p277-file" accept=".pdf,.dwg,image/*" style="display:none" onchange="PLANTANP.arquivo(this,${J(pid)})"><input type="file" id="p277-file2" accept=".pdf,image/*" style="display:none" onchange="PLANTANP.imgArquivo(this)">`+`<div class="ccard"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:16px">🏠 Planta da proposta</b><span style="font-size:12.5px;color:#64748b">cada símbolo = 1 na proposta · depois confira os produtos em Sistemas</span></div>${aviso}
 <div class="p277" data-pid="${E(pid)}" data-fid="${pv?E(pv.id):''}" data-ro="${ro?1:0}" style="margin-top:10px">${esq}<div>${meio}</div>${dir}</div></div>${dlg}`}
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
   if(l.planta_tipo){const varios=(b.itens||[]).filter(z=>z.planta_tipo===l.planta_tipo).length>1;/* v306 */(pl.itens||[]).filter(i=>i.t===l.planta_tipo&&chaveDe(pl,i)===b.planta_key).forEach(i=>{const a=T(()=>salaDe(pl,i).n,'A definir');e.amb[a]=varios?1:(e.amb[a]||0)+1})}
   else{const a=b.planta_key?'Rack de equipamentos':String(b.nome||'').trim()||'—';e.amb[a]=(e.amb[a]||0)+(+l.qtd||0)}
   m.set(k,e)})});
  return [...m.values()].map(e=>({sis:e.sis,nome:e.nome,qtd:e.qtd,ambientes:Object.entries(e.amb).map(([a,n])=>n>1?a+' ('+N0(n)+')':a).join(', ')}))});
 /* v305: a imagem recortada/colada que tem símbolo vira uma página de planta própria (rec:true = mostra a imagem inteira, sem recorte automático) */
 const comItem=new Set((pl.itens||[]).filter(i=>i.rc).map(i=>i.rc));const nomesAmb=new Set();const floors=[];
 (pl.pavs||[]).forEach(v=>{(v.ambientes||[]).forEach(a=>nomesAmb.add(v.id+'|'+a.n));floors.push({id:v.id,n:v.nome,img:v.img,rooms:(v.ambientes||[]).map(a=>({n:a.n,area:a.area,x:a.x,y:a.y,w:a.w,h:a.h}))});
  recs(pl).filter(c=>c.f===v.id&&comItem.has(c.id)).forEach(c=>{const rr=recRooms(v,c).map(a=>({n:a.n,area:a.area,x:a.x,y:a.y,w:a.w,h:a.h}));
   if((pl.itens||[]).some(i=>i.rc===c.id&&String(T(()=>salaDe(pl,i).id,'')).startsWith('rc:'))){rr.push({n:c.nome,area:c.area||'Demais Áreas',x:0,y:0,w:100,h:100});nomesAmb.add(v.id+'|'+c.nome)}
   floors.push({id:c.id,n:v.nome+' · '+c.nome,img:c.img,rec:true,pav:v.id,rooms:rr})})});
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
  sistemas:[...sistemas],floors,nAmbientes:nomesAmb.size,
  items:(pl.itens||[]).filter(i=>!i.rc||recDe(pl,i.rc)).map(i=>({p:i.t,f:i.rc||i.f,x:i.x,y:i.y,z:i.z||1})),listas,quadro:{rows}}}
PL.montaJob=montaJob;
const carregaGerador=()=>new Promise((ok,no)=>{if(window.GERADOR_TAAG)return ok();const s=document.createElement('script');s.src='v277-gerador.js';s.onload=()=>window.GERADOR_TAAG?ok():no(new Error('gerador não iniciou'));s.onerror=()=>no(new Error('gerador não carregou'));document.head.appendChild(s)});
async function gerarDoc(p){await carregaGerador();if(!window.JSZip){await T(()=>NPARQ.lib('pptx'))}const job=montaJob(p);const f=await window.GERADOR_TAAG.gerar(job);return f&&f.blob?f:{nome:job.numero+'_Proposta_2026.pptx',blob:f}}
PL.gerarDoc=gerarDoc;
function liga(){const A_=window.NPARQ;if(!A_||!A_.DOCS||!A_.G)return false;if(!A_.DOCS.find(d=>d.id==='proposta2026'))A_.DOCS.unshift({id:'proposta2026',nome:'Proposta comercial (modelo TAAG 2026)',ext:'pptx',g:'Cliente',
  d:'O documento completo do modelo Proposta Taag 2026: plantas com os símbolos, escopos, opções A/B/C, quadro de investimento e lista de equipamentos por opção, contrato e anexos. Só nome genérico.',cli:true,tipos:['sistema','upgrade','adicional']});
 A_.G.proposta2026=gerarDoc;return true}
if(!liga()){let n=0;const iv=setInterval(()=>{if(liga()||++n>40)clearInterval(iv)},250)}
})();
