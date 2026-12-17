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
/* v307 (14/12/2026): o editor foi refeito como o rascunho aprovado pelo Bruno — ver o bloco "v307 · PLANTA DA PROPOSTA COMO NO POWERPOINT" mais abaixo. */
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
const rer=()=>{try{render()}catch(e){try{renderMain()}catch(_){}}refoca()};
/* teclado: o item (ou a planta) que estava com o foco continua com ele depois de cada redesenho */
function refoca(){try{const k=UI.fk;if(!k)return;const el=document.querySelector('.p7-plan');if(!el)return;const a=document.activeElement;if(a&&a!==document.body&&!el.contains(a)&&a!==el)return;const q=k==='plan'?el:[...el.querySelectorAll('[data-id][tabindex]')].find(e=>e.dataset.id===k);const alvo=q||el;if(alvo!==a)alvo.focus({preventScroll:true})}catch(e){}}
const PL=window.PLANTANP={};
const UI=S.p277=S.p277||{pav:{},sis:'som',tipo:null,modo:null,sel:null,cat:null,sym:null,carregando:false,erro:''};
UI.sels=UI.sels||[];UI.z=UI.z||1;UI.hist=UI.hist||{};UI.tool=UI.tool||null;UI.draft=null;UI.dlg=null;UI.guia=null;UI.lasso=null;if(typeof UI.sis!=='string')UI.sis='som';/* v307: o editor novo (pintar, produtos, marcar) */

/* ───── o mesmo catálogo e os mesmos símbolos do gerador (modelo/…) — uma fonte só ───── */
PL.carregar=async function(){if(UI.cat&&UI.sym)return;if(UI.carregando)return;UI.carregando=true;
 /* v308: só o catálogo (7 KB) segura a tela — a planta aparece na hora; os símbolos (≈1 MB) e as fotos (≈730 KB) chegam juntos depois */
 try{if(!UI.cat){UI.cat=await fetch('modelo/catalogo-planta.json').then(r=>{if(!r.ok)throw new Error('catálogo '+r.status);return r.json()});UI.erro='';rer()}
  const [s,f]=await Promise.all([fetch('modelo/simbolos.json').then(r=>{if(!r.ok)throw new Error('símbolos '+r.status);return r.json()}),
   /* v307: a foto de cada produto (as mesmas do PowerPoint da proposta); se não vier, vale o símbolo de antes */
   fetch('modelo/fotos-planta.json').then(r=>r.ok?r.json():{}).catch(()=>({}))]);UI.sym=s;UI.foto=f}
 catch(e){UI.erro='Não carregou o catálogo da planta ('+(e.message||e)+').'}finally{UI.carregando=false;rer()}};
/* o documento precisa dos símbolos e das fotos: espera por eles se ainda estiverem chegando */
const prontoDoc=async()=>{let tent=0;for(let i=0;i<300&&!(UI.sym&&UI.foto);i++){if(!UI.carregando){if(tent++>=2)break;UI.erro='';await PL.carregar()}else await new Promise(r=>setTimeout(r,100))}if(!UI.sym)throw new Error('símbolos da planta não carregaram')};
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
 cam_int:[/cameras/,/^camera/],cam_ext:[/cameras/,/^camera/],controle:[/automacao/,/controle remoto/],
 /* v307 — tipos que entraram com a planta nova */
 receiver:[/home theater/,/receiver/],cx_emb:[/home theater/,/lcr|caixa embutida/],cx_ang:[/home theater|som ambiente/,/caixa embutida/],sub2:[/home theater/,/subwoofer/],soundbar:[/home theater/,/soundbar/],
 amp:[/som ambiente/,/amplificador/],cx_jardim:[/som ambiente/,/caixa externa/],cx_pedra:[/som ambiente/,/caixa externa/],cx_semfio:[/som ambiente/,/caixa sem fio/],
 hf_floor:[/hi-fi/,/caixa hi-fi/],hf_amp:[/hi-fi/,/amplificador/],lift_tv:[/video/,/^lift/],switch:[/rede/,/switch/],host:[/automacao/,/central de automacao/],rack_i:[/energia e rack/,/^rack/]};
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
const plantaDe=p=>{const r=raizDe(p);return r&&r.planta?r.planta:{pavs:[],itens:[],des:[],extras:{ar:'',energia:false},prioridades:''}};
PL.plantaDe=plantaDe;
const roomAt=(pl,f,x,y)=>{const pv=(pl.pavs||[]).find(v=>v.id===f);if(!pv)return null;const R=pv.ambientes||[];let b=null;
 for(const m of R)if(x>=m.x&&x<=m.x+m.w&&y>=m.y&&y<=m.y+m.h&&(!b||m.w*m.h<b.w*b.h))b=m;if(b)return b;
 const d=r=>Math.hypot(Math.max(r.x-x,0,x-r.x-r.w),Math.max(r.y-y,0,y-r.y-r.h));let n=null;for(const r of R)if(!n||d(r)<d(n))n=r;return n&&d(n)<=4?n:null};
PL.roomAt=roomAt;
/* v307 (Bruno, 14/12/2026): onde está cada produto. Vale primeiro a ÁREA PINTADA daquele sistema naquele ponto (a última pintada por cima);
   sem área pintada, o ambiente antigo (plantas feitas antes da v307); sem nenhum dos dois, o pavimento. Na iluminação a área pintada
   (Social, Master, Demais, Serviço) é a parte da proposta em que o produto entra — cada área vira um bloco que o cliente pode tirar. */
const areaCor=(pl,it)=>{const s=T(()=>TP(it.t).s,null);let c=null;(pl.des||[]).forEach(a=>{if(a.k==='area'&&a.f===it.f&&a.s===s&&a.pts&&dentro(a.pts,it.x,it.y))c=a.cor});return c};
function salaDe(pl,it){const c=areaCor(pl,it);if(c&&AR7[c])return {id:'ar:'+c,n:AR7[c][0],area:AR7[c][2]?AR7[c][0]:null};const r=roomAt(pl,it.f,it.x,it.y);if(r)return r;const pv=(pl.pavs||[]).find(v=>v.id===it.f);return pv?{id:'pv:'+pv.id,n:pv.nome,area:null}:null}
PL.salaDe=salaDe;
/* os recortes e as imagens coladas da v305 viram pavimentos (o que estava colocado neles vai junto, no mesmo lugar) */
function migra(pl){if(!pl||!pl.recortes||!pl.recortes.length)return;pl.pavs=pl.pavs||[];pl.itens=pl.itens||[];pl.recortes.forEach(rc=>{const pv=pl.pavs.find(v=>v.id===rc.f);if(!pl.pavs.find(v=>v.id===rc.id))pl.pavs.push({id:rc.id,nome:((pv?pv.nome+' · ':'')+rc.nome).slice(0,40),img:rc.img,w:rc.w,h:rc.h,ambientes:[]});
  pl.itens.forEach(i=>{if(i.rc===rc.id){i.f=rc.id;delete i.rc}})});pl.itens.forEach(i=>{if(i.rc)delete i.rc});delete pl.recortes}
PL.migra=migra;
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
 /* v324 (Bruno, 17/12/2026): na PROPOSTA DE PROJETO o Comercial desenha o projeto na planta, mas nada vira equipamento nem preço —
    só o projeto é vendido (o honorário fica em Escopo do projeto). A planta é gravada; linhas de produto não são criadas. */
 if(T(()=>NP.tipoDe(r)==='projeto',false)){put('propostas',r,msg);return []}
 const cnt={};(pl.itens||[]).forEach(it=>{const tp=TP(it.t);if(!tp||!ALVO[it.t])return;const k=chaveDe(pl,it);if(!k)return;(cnt[k]=cnt[k]||{})[it.t]=(cnt[k][it.t]||0)+1});
 grupo(r).forEach(q=>{if(vendida(q))return;const bl=blocosDe(q);
  Object.keys(cnt).forEach(k=>{let b=bl.find(x=>x.planta_key===k);
   if(!b){b={id:uid('b'),nome:nomeBloco(k),itens:[],servicos:{},planta_key:k};bl.push(b)}
   Object.keys(cnt[k]).forEach(t=>{const n=cnt[k][t];let ls=b.itens.filter(x=>x.planta_tipo===t);
    /* v306: sistema com KIT escolhido → o tipo novo entra com os modelos do kit (KITSOL.novoTipo); sem kit, o produto padrão do tipo */
    if(!ls.length&&b.kit_id&&T(()=>window.KITSOL.novoTipo(q,b,t,n),false))return;
    /* v310 (Bruno, 15/12/2026): "the product quantity will be there, but choosing the product it is the user who decides" — a planta
       cria a linha com o TIPO e a QUANTIDADE, sem produto; em Sistemas aparece "Escolher produto" (ou o kit preenche). */
    if(!ls.length){/* só entra com produto se a Base tem um produto padrão ESCOLHIDO para o tipo (não o palpite automático) */
     const x=T(()=>{const f=padroes().find(z=>z&&z.id===t&&!z._apagado);return f?prod(f.produto_id):null},null);
     const l={id:uid('ln'),produto_id:x?x.id:'',qtd:0,preco_unit:x?x.preco:0,custo_unit:x?x.custo:0,misc:0,ocultar:false,numero_proposta:q.numero,preco:x?x.preco:0,planta_tipo:t};b.itens.push(l);ls=[l]}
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

/* ═════════════════════════════════════════════════════════════════════════════════════════════════════
   v307 · PLANTA DA PROPOSTA COMO NO POWERPOINT (Bruno, 14/12/2026 — rascunho aprovado no chat)
   O passo Plantas passa a ser: adicionar os pavimentos (colar com Ctrl+V, arrastar ou escolher arquivo) → escolher o sistema →
   1 pintar a área (qualquer formato) → 2 colocar produtos → 3 marcar (cortina, ligação, seta, caixas, textos).
   Regras do Bruno: só PRODUTO conta (cortina, caixa, linha e texto são desenho); a planta manda a QUANTIDADE — o modelo se escolhe
   em Sistemas; na iluminação cada área pintada é uma parte separada da proposta (o cliente pode tirar a área inteira);
   sem botões de alinhar, sem "recortar da planta", sem fila de "imagens": quem quer um detalhe cola o detalhe como mais um pavimento.
   Como liga ao que já existe: os produtos continuam em planta.itens (a sincronia com as linhas da proposta é a mesma); os desenhos
   ficam em planta.des; os recortes/imagens da v305 viram pavimentos; os ambientes antigos continuam valendo onde não há área pintada.
   ═════════════════════════════════════════════════════════════════════════════════════════════════════ */
const lim=(v,a,b)=>Math.max(a,Math.min(b,v));const r2=v=>+(+v).toFixed(2);
const AR7={social:['Área Social','#ff5a5a',1],master:['Suíte Master','#c9a0ee',1],suites:['Demais Áreas','#7f96cc',1],servico:['Área de Serviço','#f2b999',1],cobertura:['Área de cobertura','#f7d774',0],destaque:['Área de destaque','#f7d774',0]};
const LN7={cortina:['Cortina','#4472c4',8,0],liga:['Ligação entre caixas','#e11d1d',3.5,0],seta_g:['Seta de observação','#5a8f3c',2,1],seta_r:['Seta de observação','#e11d1d',2,1]};
const CX7={quadro:['Quadro para módulos','#ffc000','none',2.4,1.3,''],cav:['CAV','#ffd24d','#222',4.4,.5,'CAV'],mold_r:['Moldura vermelha','none','#e11d1d',4,1,''],mold_g:['Moldura verde','none','#5a8f3c',4,1,''],branca:['Caixa branca','#fff','#e11d1d',5,.65,'']};
const TX7={zona:['ZONA (numera sozinho)','#b07a4f'],nota_r:['Observação','#e11d1d'],nota_g:['Observação','#5a8f3c']};
const FE7={cinema:{a:['destaque'],l:['liga','seta_g','seta_r'],c:['cav','branca','mold_r'],t:['nota_r','nota_g']},som:{a:['destaque'],l:['liga','seta_g','seta_r'],c:['cav','branca','mold_r'],t:['zona','nota_r','nota_g']},
 luz:{a:['social','master','suites','servico'],l:['cortina','seta_g','seta_r'],c:['quadro','mold_r'],t:['nota_r','nota_g']},rede:{a:['cobertura'],l:['seta_g','seta_r'],c:['mold_r','mold_g'],t:['nota_r','nota_g']},
 _:{a:['destaque'],l:['seta_g','seta_r'],c:['mold_r','mold_g','branca'],t:['nota_r','nota_g']}};
const FORA7=['motor','quadro'];/* na planta nova a cortina é linha e o quadro é caixa (desenho): estes dois símbolos antigos saem da paleta, mas os já colocados continuam valendo */
const BASE7=4.4,ZMIN=.2,ZMAX=5;
/* v308: na tela cada foto/símbolo vira um link curto para a imagem já decodificada (blob:), feito uma vez só —
   antes cada redesenho levava ≈15 KB de texto por produto (48 produtos ≈ 700 KB) e a tela levava >1 s para desenhar.
   O documento continua usando UI.foto / UI.sym (o conteúdo da imagem), que não mudam. */
const URLS={};const curta=d=>{if(!d||typeof d!=='string'||!/^data:/.test(d))return d;if(URLS[d])return URLS[d];
 try{const i=d.indexOf(',');const meta=d.slice(5,i);const b64=/;base64$/.test(meta);const tipo=meta.replace(/;base64$/,'')||'application/octet-stream';
  const raw=b64?atob(d.slice(i+1)):decodeURIComponent(d.slice(i+1));const u8=new Uint8Array(raw.length);for(let k=0;k<raw.length;k++)u8[k]=raw.charCodeAt(k)&255;
  return URLS[d]=URL.createObjectURL(new Blob([u8],{type:tipo}))}catch(e){return d}};
const fotoDe=t=>curta((UI.foto&&UI.foto[t])||sym(t));PL.fotoDe=fotoDe;
const kd=o=>o.k||'prod';const sisDe=o=>kd(o)==='prod'?T(()=>TP(o.t).s,null):o.s;
const dentro=(pts,x,y)=>{let c=false;for(let i=0,j=pts.length-1;i<pts.length;j=i++){const a=pts[i],b=pts[j];if((a[1]>y)!==(b[1]>y)&&x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0])c=!c}return c};
PL.dentro=dentro;
const centro=o=>kd(o)==='area'?{x:o.pts.reduce((a,p)=>a+p[0],0)/o.pts.length,y:o.pts.reduce((a,p)=>a+p[1],0)/o.pts.length}:kd(o)==='linha'?{x:(o.x1+o.x2)/2,y:(o.y1+o.y2)/2}:{x:o.x,y:o.y};
const mexe=(o,dx,dy)=>{const k=kd(o);if(k==='area')o.pts=o.pts.map(p=>[r2(p[0]+dx),r2(p[1]+dy)]);else if(k==='linha'){o.x1=r2(o.x1+dx);o.x2=r2(o.x2+dx);o.y1=r2(o.y1+dy);o.y2=r2(o.y2+dy)}else{o.x=r2(lim(o.x+dx,0,100));o.y=r2(lim(o.y+dy,0,100))}};
const comZ=o=>{const k=kd(o);return k==='prod'||k==='caixa'||k==='texto'};

/* ───── ações (passam por run(): grava, avisa e redesenha como o resto do editor) ───── */
const trava=p=>{if(vendida(raizDe(p)))throw new RuleError('Proposta vendida: a planta fica só para ver — a composição muda por Ret/Troc.')};
const ensure=p=>{const r=raizDe(p);if(!r.planta)r.planta={pavs:[],itens:[],des:[],extras:{ar:'',energia:false},prioridades:''};migra(r.planta);if(!r.planta.des)r.planta.des=[];if(!r.planta.itens)r.planta.itens=[];return r};
A.p277Pav=function(pid,nome,url,w,h){const r=ensure(prop(pid));trava(r);const id=uid('pv');r.planta.pavs.push({id,nome:String(nome||'Pavimento').trim().slice(0,40)||'Pavimento',img:url,w,h,ambientes:[]});UI.pav[r.id]=id;put('propostas',r,'planta: pavimento '+nome);return id};
A.p277PavNome=function(pid,fid,nome){const r=ensure(prop(pid));trava(r);const v=r.planta.pavs.find(x=>x.id===fid);if(!v)throw new RuleError('Pavimento não encontrado.');v.nome=String(nome||'').trim().slice(0,40)||v.nome;put('propostas',r,'planta: pavimento renomeado')};
A.p277PavApaga=function(pid,fid){const r=ensure(prop(pid));trava(r);r.planta.pavs=r.planta.pavs.filter(x=>x.id!==fid);r.planta.itens=r.planta.itens.filter(i=>i.f!==fid);r.planta.des=r.planta.des.filter(i=>i.f!==fid);return sincroniza(r,'planta: pavimento retirado')};
A.p277Sinc=function(pid,msg){const r=ensure(prop(pid));trava(r);return sincroniza(r,msg||'planta')};
A.p277Doc=function(pid,campo,val){const r=ensure(prop(pid));if(!r.planta.extras)r.planta.extras={ar:'',energia:false};if(campo==='ar')r.planta.extras.ar=val;else if(campo==='energia')r.planta.extras.energia=!!val;else if(campo==='prioridades')r.planta.prioridades=String(val||'');put('propostas',r,'planta: dados do documento')};
const avisaFalta=f=>{UI.faltaVisto=UI.faltaVisto||{};f=(f||[]).filter(t=>!UI.faltaVisto[t]);f.forEach(t=>UI.faltaVisto[t]=1);/* avisa uma vez por tipo, não a cada clique */if(f&&f.length)T(()=>toast('Sem produto padrão na Base para: '+f.slice(0,3).map(t=>rot(t)).join(', ')+(f.length>3?' e mais '+(f.length-3):'')+' — a quantidade está na planta; escolha o produto em Sistemas.',true))};
const aviso1=m=>T(()=>toast(m,true));

/* quem está na tela: a proposta aberta no passo Plantas */
const cx=()=>{const el=document.querySelector('.p7[data-pid]');if(!el)return null;const p=prop(el.dataset.pid);if(!p)return null;const r=raizDe(p);return {pid:p.id,r,pl:plantaDe(p),ro:vendida(r)}};
/* antes de mexer: garante a planta, guarda uma cópia para o Desfazer e devolve a planta viva */
const HMAX=40;
function ed(){const c=cx();if(!c||c.ro)return null;const r=ensure(prop(c.pid));const pl=r.planta;const h=(UI.hist[r.id]=UI.hist[r.id]||[]);h.push(JSON.stringify({pavs:pl.pavs,itens:pl.itens,des:pl.des}));if(h.length>HMAX)h.shift();return pl}
/* grava pelo run() de sempre, mas sem o aviso "Feito · mudou: propostas" a cada clique: na planta ele caía em cima do desenho e segurava o clique seguinte (os avisos de erro continuam) */
const grava=msg=>{const c=cx();if(!c)return;let f=null;const tz=document.getElementById('toasts');const n0=tz?tz.children.length:0;run(()=>{f=A.p277Sinc(c.pid,'planta: '+msg)},msg);
 if(tz)for(let i=tz.children.length-1;i>=n0;i--){const d=tz.children[i];if(d&&!/\berr\b/.test(d.className||''))d.remove()}avisaFalta(f);refoca()};
PL.desfaz=()=>{const c=cx();if(!c||c.ro)return;const h=UI.hist[c.r.id]||[];const s=h.pop();if(!s){aviso1('Nada para desfazer.');return}const d=JSON.parse(s);const pl=ensure(prop(c.pid)).planta;pl.pavs=d.pavs;pl.itens=d.itens;pl.des=d.des;UI.sels=[];UI.draft=null;grava('Desfeito')};

/* ───── o pavimento entra colado (Ctrl+V), arrastado ou por arquivo (imagem ou PDF) → JPEG reduzido → /api/arquivo ───── */
const carregaImg=src=>new Promise((ok,no)=>{const i=new Image();i.crossOrigin='anonymous';i.onload=()=>ok(i);i.onerror=()=>no(new Error('imagem ilegível'));i.src=src});
const reduz=(src,max)=>new Promise((ok,no)=>{const im=new Image();im.onload=()=>{const k=Math.min(1,max/Math.max(im.naturalWidth,im.naturalHeight));const c=document.createElement('canvas');c.width=Math.round(im.naturalWidth*k);c.height=Math.round(im.naturalHeight*k);
 const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);g.drawImage(im,0,0,c.width,c.height);c.toBlob(b=>b?ok({blob:b,w:c.width,h:c.height}):no(new Error('não converteu')),'image/jpeg',.85)};im.onerror=()=>no(new Error('imagem ilegível'));im.src=src});
async function cabe(src,max){let m=max,im=await reduz(src,m);while(im.blob.size>3.6e6&&m>1200){m=Math.round(m*.8);im=await reduz(src,m)}return im}
const pdfjs=()=>new Promise((ok,no)=>{if(window.pdfjsLib)return ok(window.pdfjsLib);const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js';
 s.onload=()=>{window.pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';ok(window.pdfjsLib)};s.onerror=()=>no(new Error('leitor de PDF não carregou'));document.head.appendChild(s)});
async function paraImagem(f){if(/\.dwg$/i.test(f.name||''))throw new Error('DWG não abre no navegador: peça ao arquiteto o PDF (ou exporte do AutoCAD em PDF).');
 if(f.type==='application/pdf'||/\.pdf$/i.test(f.name||'')){const L=await pdfjs();const d=await L.getDocument({data:await f.arrayBuffer()}).promise;const pg=await d.getPage(1);const vp0=pg.getViewport({scale:1});
  const vp=pg.getViewport({scale:Math.min(5,3600/Math.max(vp0.width,vp0.height))});const c=document.createElement('canvas');c.width=vp.width;c.height=vp.height;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,c.width,c.height);
  await pg.render({canvasContext:g,viewport:vp}).promise;return c.toDataURL('image/jpeg',.9)}
 if(!/^image\//.test(f.type||''))throw new Error('Cole uma imagem ou escolha um PDF.');return URL.createObjectURL(f)}
async function sobe(blob,nome){const r=await fetch('/api/arquivo?pasta=plantas&nome='+encodeURIComponent(nome),{method:'POST',headers:{'content-type':'image/jpeg'},body:blob});
 let j=null;try{j=await r.json()}catch(e){}if(!r.ok||!j||!j.url)throw new Error((j&&j.erro)||('o servidor respondeu '+r.status));return j.url}
async function guarda(blob,nome){try{return await sobe(blob,nome)}catch(e){if(location.hostname==='systaag-review-tau.vercel.app')throw e;/* cópia de teste: sem servidor, guarda a imagem no navegador */return await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.readAsDataURL(blob)})}}
const foca=()=>setTimeout(()=>{const i=document.getElementById('p7-dn');if(i){i.focus();if(i.select)i.select()}},30);
async function entra(f){const c=cx();if(!c||c.ro)return;UI.subindo=true;rer();try{const src=await paraImagem(f);const im=await cabe(src,3600);let nm=String(f.name||'').replace(/\.[^.]+$/,'');if(!nm||/^(image|colada|clipboard)$/i.test(nm))nm='';
  const url=await guarda(im.blob,(nm||'pavimento')+'-'+Date.now()+'.jpg');UI.dlg={k:'pav',pid:c.pid,sug:nm.slice(0,40)||('Pavimento '+((c.pl.pavs||[]).length+1)),url,w:im.w,h:im.h}}
 catch(e){aviso1('A planta não entrou: '+(e.message||e))}finally{UI.subindo=false;rer();foca()}}
PL.arquivo=inp=>{const f=inp.files[0];inp.value='';if(f)entra(f)};
PL.add=()=>{const c=cx();if(!c||c.ro)return;UI.dlg={k:'add',pid:c.pid};rer();setTimeout(()=>{const z=document.getElementById('p7-zona');if(z)z.focus()},30)};
document.addEventListener('paste',e=>{const c=cx();if(!c||c.ro)return;const a=document.activeElement;if(a&&(a.tagName==='TEXTAREA'||a.isContentEditable||(a.tagName==='INPUT'&&a.type!=='range'&&a.type!=='checkbox')))return;
 const it=[...((e.clipboardData&&e.clipboardData.items)||[])].find(i=>i.kind==='file'&&/^image\//.test(i.type));if(!it)return;const f=it.getAsFile();if(!f)return;e.preventDefault();entra(f)});
document.addEventListener('dragover',e=>{if(e.target.closest&&e.target.closest('.p7,.p7-dlg'))e.preventDefault()});
document.addEventListener('drop',e=>{if(!(e.target.closest&&e.target.closest('.p7,.p7-dlg')))return;const f=e.dataTransfer&&e.dataTransfer.files&&e.dataTransfer.files[0];if(!f)return;e.preventDefault();entra(f)});
PL.salvaPav=()=>{const d=UI.dlg;if(!d||d.k!=='pav')return;const nome=(T(()=>document.getElementById('p7-dn').value,'')||'').trim()||d.sug;UI.dlg=null;UI.sels=[];run(()=>A.p277Pav(d.pid,nome,d.url,d.w,d.h),'Pavimento "'+nome+'" no lugar — escolha o sistema e pinte')};

/* ───── botões ───── */
PL.sis=s=>{UI.sis=s;UI.tool=null;UI.draft=null;UI.sels=[];rer()};
PL.pav=(rid,fid)=>{UI.pav[rid]=fid;UI.sels=[];UI.draft=null;rer()};
PL.tool=(k,v)=>{UI.tool=UI.tool&&UI.tool.k===k&&UI.tool.v===v?null:{k,v};UI.draft=null;UI.sels=[];rer()};
PL.selecionar=()=>{UI.tool=null;UI.draft=null;rer()};
PL.fecha=()=>{UI.dlg=null;rer()};
PL.pavRen=(fid,atual)=>{const c=cx();if(!c)return;UI.dlg={k:'ren',pid:c.pid,fid,atual};rer();foca()};
PL.salvaRen=()=>{const d=UI.dlg;const v=(T(()=>document.getElementById('p7-dn').value,'')||'').trim();UI.dlg=null;if(!v){rer();return}run(()=>A.p277PavNome(d.pid,d.fid,v),'Pavimento renomeado')};
PL.pavApaga=fid=>{const c=cx();if(!c)return;UI.dlg={k:'pavdel',pid:c.pid,fid};rer()};
PL.pavApagaVai=()=>{const d=UI.dlg;UI.dlg=null;UI.sels=[];if(!ed())return;let f=null;run(()=>{f=A.p277PavApaga(d.pid,d.fid)},'Pavimento retirado');avisaFalta(f)};
PL.salvaTxt=()=>{const d=UI.dlg;const v=(T(()=>document.getElementById('p7-dn').value,'')||'').trim();UI.dlg=null;if(!v){rer();return}const pl=ed();if(!pl)return;
 if(d.id){const o=pl.des.find(x=>x.id===d.id);if(o)o.txt=v}else pl.des.push({id:uid('pd'),k:'texto',tp:d.tp,f:d.fid,s:d.sis,x:d.x,y:d.y,z:UI.z,txt:v});grava('Texto guardado')};
PL.apagaSel=()=>{const s=new Set(UI.sels||[]);if(!s.size)return;const pl=ed();if(!pl)return;pl.itens=pl.itens.filter(o=>!s.has(o.id));pl.des=pl.des.filter(o=>!s.has(o.id));UI.sels=[];grava(s.size>1?'Itens retirados':'Item retirado')};
PL.gira=g=>{const c=cx();if(!c||c.ro)return;const s=new Set(UI.sels||[]);const tem=todos(c.pl).some(o=>s.has(o.id)&&(kd(o)==='prod'||kd(o)==='caixa'));if(!tem)return;const pl=ed();todos(pl).forEach(o=>{if(s.has(o.id)&&(kd(o)==='prod'||kd(o)==='caixa'))o.r=(((o.r||0)+g)%360+360)%360});grava('Girado')};
const todos=pl=>(pl.itens||[]).concat(pl.des||[]);const obj=(pl,id)=>todos(pl).find(o=>o.id===id);
PL.tamIni=()=>{if((UI.sels||[]).length&&!UI.tamG){if(ed())UI.tamG=true}};
PL.tamVer=v=>{const z=lim(v/100,ZMIN,ZMAX);zl(z);if(!UI.tamG)return;const c=cx();const s=new Set(UI.sels);todos(c.pl).forEach(o=>{if(s.has(o.id)&&comZ(o))o.z=z});RP()};
PL.tam=v=>{const z=lim(v/100,ZMIN,ZMAX);UI.z=z;if(UI.tamG){UI.tamG=false;grava('Tamanho ajustado')}else rer()};
PL.fechaArea=()=>{const d=UI.draft;const c=cx();if(!d||!d.pts||d.pts.length<3||!c){UI.draft=null;RP();return}const pl=ed();if(!pl)return;pl.des.push({id:uid('pd'),k:'area',cor:UI.tool.v,f:d.fid,s:UI.sis,pts:d.pts.map(p=>[r2(p[0]),r2(p[1])])});UI.draft=null;grava('Área pintada')};
PL.doc=(pid,c,v)=>run(()=>A.p277Doc(pid,c,v),'Guardado');

/* ───── mouse na planta (delegado no documento: sobrevive aos redesenhos) ───── */
const ZMAXP=5,ZM=()=>UI.zoom||1;let drag=null;const planEl=()=>document.querySelector('.p7-plan');
const pct=(el,e)=>{const r=el.getBoundingClientRect();return {x:lim((e.clientX-r.left)/r.width*100,0,100),y:lim((e.clientY-r.top)/r.height*100,0,100)}};
const zl=z=>{const a=document.getElementById('p7-zl');if(a)a.textContent=Math.round(z*100)+'%';const b=document.getElementById('p7-zr');if(b&&document.activeElement!==b)b.value=Math.round(z*100)};
function novo(el,p){const t=UI.tool;const fid=el.dataset.fid;const b={x:r2(p.x),y:r2(p.y)};
 if(t.k==='texto'&&t.v!=='zona'){UI.dlg={k:'txt',pid:el.dataset.pid,tp:t.v,fid,sis:UI.sis,x:b.x,y:b.y,atual:''};rer();foca();return}
 const pl=ed();if(!pl)return;
 if(t.k==='prod'){const it={id:uid('pi'),t:t.v,f:fid,x:b.x,y:b.y};if(UI.z!==1)it.z=UI.z;pl.itens.push(it);grava('Colocado na planta')}
 else if(t.k==='caixa'){pl.des.push({id:uid('pd'),k:'caixa',tp:t.v,f:fid,s:UI.sis,x:b.x,y:b.y,z:UI.z,r:0,txt:CX7[t.v][5]});grava('Colocado na planta')}
 else if(t.k==='texto'){const q=pl.des.filter(o=>o.k==='texto'&&o.tp==='zona').length+1;pl.des.push({id:uid('pd'),k:'texto',tp:'zona',f:fid,s:UI.sis,x:b.x,y:b.y,z:UI.z,txt:'ZONA '+String(q).padStart(2,'0')});grava('Zona marcada')}}
document.addEventListener('pointerdown',e=>{const el=e.target.closest&&e.target.closest('.p7-plan');if(!el||e.button>0)return;const c=cx();if(!c)return;const p=pct(el,e);const t=UI.tool;const cap=()=>{T(()=>el.setPointerCapture(e.pointerId));e.preventDefault()};
 const hit=e.target.closest('[data-id]');
 if(c.ro){if(hit){UI.sels=[hit.dataset.id];RP()}return}
 const hd=e.target.closest('.p7-hdl'),vt=e.target.closest('.p7-vt');
 if(vt&&vt.dataset.id){const pl=ed();if(!pl)return;drag={k:'vt',el,pl,id:vt.dataset.id,i:+vt.dataset.i,e:vt.dataset.e};cap();return}
 if(hd){const pl=ed();if(!pl)return;const o=obj(pl,hd.dataset.id);const r=el.getBoundingClientRect();const cxp=r.left+o.x/100*r.width,cyp=r.top+o.y/100*r.height;const s=new Set(UI.sels);
  drag={k:'tam',el,pl,cx:cxp,cy:cyp,d0:Math.max(Math.hypot(e.clientX-cxp,e.clientY-cyp),1),z0:todos(pl).filter(q=>s.has(q.id)&&comZ(q)).map(q=>[q,q.z||1])};cap();return}
 if(t){if(t.k==='area'){drag={k:'area',el,p0:p,moved:false};cap();return}
  if(t.k==='linha'){drag={k:'linha',el,p0:p};UI.draft={l:[p.x,p.y,p.x,p.y]};cap();return}
  novo(el,p);return}
 if(hit){const id=hit.dataset.id;if(e.shiftKey||e.metaKey||e.ctrlKey){UI.sels=UI.sels.includes(id)?UI.sels.filter(x=>x!==id):UI.sels.concat(id);rer();return}
  if(!UI.sels.includes(id)){UI.sels=[id];RP()}drag={k:'mv',el,id,p0:p,ini:null,moved:false};cap();return}
 drag={k:'sel',el,p0:p};cap()});
document.addEventListener('pointermove',e=>{if(!drag){if(UI.draft&&UI.draft.pts){const el=planEl();if(el){UI.draft.cur=pct(el,e);RP()}}return}const p=pct(drag.el,e);const r=drag.el.getBoundingClientRect();
 if(drag.k==='tam'){const d=Math.hypot(e.clientX-drag.cx,e.clientY-drag.cy);drag.z0.forEach(([o,z])=>o.z=lim(r2(z*d/drag.d0),ZMIN,ZMAX));if(drag.z0[0])zl(drag.z0[0][0].z);RP();return}
 if(drag.k==='vt'){const o=obj(drag.pl,drag.id);if(!o)return;if(o.k==='area')o.pts[drag.i]=[r2(p.x),r2(p.y)];else{let x=p.x,y=p.y;const ox=drag.e==='1'?o.x2:o.x1,oy=drag.e==='1'?o.y2:o.y1;if(Math.abs(x-ox)*r.width<600)x=ox;else if(Math.abs(y-oy)*r.height<600)y=oy;if(drag.e==='1'){o.x1=r2(x);o.y1=r2(y)}else{o.x2=r2(x);o.y2=r2(y)}}RP();return}
 if(drag.k==='mv'){let dx=p.x-drag.p0.x,dy=p.y-drag.p0.y;if(!drag.moved&&Math.hypot(dx*r.width,dy*r.height)/100<3)return;
  if(!drag.moved){const pl=ed();if(!pl){drag=null;return}drag.pl=pl;const s=new Set(UI.sels);drag.ini=todos(pl).filter(o=>s.has(o.id)).map(o=>[o,JSON.stringify(o)]);drag.moved=true}
  let gx=null,gy=null;const me=JSON.parse(drag.ini.find(i=>i[0].id===drag.id)[1]);
  if(!e.altKey&&kd(me)!=='area'&&kd(me)!=='linha'){/* guias vermelhas: gruda no centro dos outros itens do mesmo desenho (Alt desliga) */const set=new Set(UI.sels);const fid=drag.el.dataset.fid;const nx=me.x+dx,ny=me.y+dy;let bx=6/r.width*100,by=6/r.height*100;
   todos(drag.pl).forEach(o=>{if(set.has(o.id)||o.f!==fid||sisDe(o)!==UI.sis||kd(o)==='area'||kd(o)==='linha')return;if(Math.abs(o.x-nx)<bx){bx=Math.abs(o.x-nx);dx=o.x-me.x;gx=o.x}if(Math.abs(o.y-ny)<by){by=Math.abs(o.y-ny);dy=o.y-me.y;gy=o.y}})}
  drag.ini.forEach(([o,s])=>{const k=JSON.parse(s);Object.keys(k).forEach(q=>o[q]=k[q]);mexe(o,dx,dy)});UI.guia={x:gx,y:gy};RP();return}
 if(drag.k==='linha'){let x=p.x,y=p.y;if(Math.abs(x-drag.p0.x)*r.width<600)x=drag.p0.x;else if(Math.abs(y-drag.p0.y)*r.height<600)y=drag.p0.y;UI.draft={l:[drag.p0.x,drag.p0.y,x,y]};RP();return}
 if(drag.k==='area'){if(drag.moved||(Math.hypot((p.x-drag.p0.x)*r.width,(p.y-drag.p0.y)*r.height)/100>5&&!(UI.draft&&UI.draft.pts))){drag.moved=true;UI.draft={ret:[drag.p0.x,drag.p0.y,p.x,p.y]};RP()}return}
 if(drag.k==='sel'){UI.lasso=[Math.min(p.x,drag.p0.x),Math.min(p.y,drag.p0.y),Math.abs(p.x-drag.p0.x),Math.abs(p.y-drag.p0.y)];RP()}});
const solta=()=>{if(!drag)return;const d=drag;drag=null;UI.guia=null;const r=d.el.getBoundingClientRect();const fid=d.el.dataset.fid;
 if(d.k==='tam'){const o=d.z0[0];if(o)UI.z=o[0].z;grava('Tamanho ajustado');return}
 if(d.k==='vt'){grava('Formato ajustado');return}
 if(d.k==='mv'){if(d.moved)grava(d.ini.length>1?'Itens movidos':'Item movido');else rer();return}
 if(d.k==='linha'){const l=UI.draft&&UI.draft.l;UI.draft=null;if(l&&Math.hypot((l[2]-l[0])*r.width,(l[3]-l[1])*r.height)/100>8){const pl=ed();if(pl){pl.des.push({id:uid('pd'),k:'linha',tp:UI.tool.v,f:fid,s:UI.sis,x1:r2(l[0]),y1:r2(l[1]),x2:r2(l[2]),y2:r2(l[3])});grava(LN7[UI.tool.v][0])}}else RP();return}
 if(d.k==='area'){if(d.moved){const q=UI.draft.ret;UI.draft=null;const x0=Math.min(q[0],q[2]),x1=Math.max(q[0],q[2]),y0=Math.min(q[1],q[3]),y1=Math.max(q[1],q[3]);const pl=ed();if(pl){pl.des.push({id:uid('pd'),k:'area',cor:UI.tool.v,f:fid,s:UI.sis,pts:[[x0,y0],[x1,y0],[x1,y1],[x0,y1]].map(p=>[r2(p[0]),r2(p[1])])});grava('Área pintada')}return}
  const dr=UI.draft&&UI.draft.pts?UI.draft:(UI.draft={pts:[],fid});const f=dr.pts[0];if(f&&dr.pts.length>=3&&Math.hypot((f[0]-d.p0.x)*r.width,(f[1]-d.p0.y)*r.height)/100<10){PL.fechaArea();return}
  const u=dr.pts[dr.pts.length-1];if(u&&Math.hypot((u[0]-d.p0.x)*r.width,(u[1]-d.p0.y)*r.height)/100<4){if(dr.pts.length>=3)PL.fechaArea();return}/* dois cliques no mesmo ponto fecham */
  let x=d.p0.x,y=d.p0.y;if(u){if(Math.abs(x-u[0])*r.width<600)x=u[0];if(Math.abs(y-u[1])*r.height<600)y=u[1]}dr.pts.push([x,y]);dr.cur={x,y};RP();return}
 if(d.k==='sel'){const q=UI.lasso;UI.lasso=null;const c=cx();if(!q||q[2]<.6||q[3]<.6||!c){if((UI.sels||[]).length)UI.sels=[];rer();return}
  UI.sels=todos(c.pl).filter(o=>{if(o.f!==fid||sisDe(o)!==UI.sis)return false;const m=centro(o);return m.x>=q[0]&&m.x<=q[0]+q[2]&&m.y>=q[1]&&m.y<=q[1]+q[3]}).map(o=>o.id);rer()}};
document.addEventListener('pointerup',solta);document.addEventListener('pointercancel',solta);
document.addEventListener('dblclick',e=>{const h=e.target.closest&&e.target.closest('.p7-plan [data-id]');if(!h||UI.tool)return;const c=cx();if(!c||c.ro)return;const o=obj(c.pl,h.dataset.id);if(o&&(o.k==='texto'||o.k==='caixa')){UI.dlg={k:'txt',pid:c.pid,id:o.id,atual:o.txt||''};rer();foca()}});
document.addEventListener('focusin',e=>{const t=e.target;const el=t&&t.closest&&t.closest('.p7-plan');if(!el)return;const id=t.dataset&&t.dataset.id&&t.hasAttribute('tabindex')?t.dataset.id:null;UI.fk=id||'plan';if(id&&!((UI.sels||[]).length===1&&UI.sels[0]===id)&&!drag){UI.sels=[id];RP()}});
document.addEventListener('pointerdown',e=>{if(!(e.target.closest&&e.target.closest('.p7-plan')))UI.fk=null},true);
/* Enter com uma ferramenta escolhida: coloca no centro da planta e já deixa selecionado, para levar com as setas */
function novoTecla(el){const t=UI.tool;const c=cx();if(!t||!c||c.ro)return;const fid=el.dataset.fid;if(t.k==='texto'&&t.v!=='zona'){novo(el,{x:50,y:50});return}const pl=ed();if(!pl)return;let o,msg='Colocado na planta';
 if(t.k==='area'){o={id:uid('pd'),k:'area',cor:t.v,f:fid,s:UI.sis,pts:[[35,35],[65,35],[65,65],[35,65]]};pl.des.push(o);msg='Área pintada'}
 else if(t.k==='linha'){o={id:uid('pd'),k:'linha',tp:t.v,f:fid,s:UI.sis,x1:35,y1:50,x2:65,y2:50};pl.des.push(o);msg=LN7[t.v][0]}
 else if(t.k==='prod'){o={id:uid('pi'),t:t.v,f:fid,x:50,y:50};if(UI.z!==1)o.z=UI.z;pl.itens.push(o)}
 else if(t.k==='caixa'){o={id:uid('pd'),k:'caixa',tp:t.v,f:fid,s:UI.sis,x:50,y:50,z:UI.z,r:0,txt:CX7[t.v][5]};pl.des.push(o)}
 else if(t.k==='texto'){const q=pl.des.filter(x=>x.k==='texto'&&x.tp==='zona').length+1;o={id:uid('pd'),k:'texto',tp:'zona',f:fid,s:UI.sis,x:50,y:50,z:UI.z,txt:'ZONA '+String(q).padStart(2,'0')};pl.des.push(o);msg='Zona marcada'}
 if(!o)return;UI.tool=null;UI.draft=null;UI.sels=[o.id];UI.fk=o.id;grava(msg)}
document.addEventListener('keydown',e=>{const el=planEl();if(!el)return;const a=document.activeElement;if(a&&(a.tagName==='TEXTAREA'||a.tagName==='SELECT'||a.isContentEditable||(a.tagName==='INPUT'&&a.type!=='range')))return;const c=cx();if(!c)return;
 if((e.metaKey||e.ctrlKey)&&!e.shiftKey&&String(e.key).toLowerCase()==='z'){if(c.ro)return;e.preventDefault();PL.desfaz();return}
 if(e.key==='Enter'&&UI.draft&&UI.draft.pts){e.preventDefault();PL.fechaArea();return}
 if(e.key==='Enter'&&UI.tool&&!UI.dlg&&a&&(a===el||el.contains(a))){e.preventDefault();novoTecla(el);return}
 if(e.key==='Escape'){if(UI.draft){UI.draft=null;RP();return}if(UI.tool||(UI.sels||[]).length||UI.dlg){UI.tool=null;UI.sels=[];UI.dlg=null;rer()}return}
 const s=new Set(UI.sels||[]);if(!s.size||c.ro)return;if(e.key==='Delete'||e.key==='Backspace'){e.preventDefault();PL.apagaSel();return}
 const dir={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];if(!dir)return;e.preventDefault();const r=el.getBoundingClientRect();const st=e.shiftKey?10:1;const pl=ed();if(!pl)return;
 todos(pl).forEach(o=>{if(s.has(o.id))mexe(o,dir[0]*st/r.width*100,dir[1]*st/r.height*100)});RP();clearTimeout(UI.setaT);UI.setaT=setTimeout(()=>grava('Item movido'),500)});

/* ───── a camada de desenho (só os objetos: a imagem da planta não é refeita a cada movimento) ───── */
function camada(pl,pv,ro){const H=1000*pv.h/pv.w;const X=x=>x*10,Y=y=>y*H/100;const set=new Set(UI.sels||[]);const os=todos(pl).filter(o=>o.f===pv.id&&sisDe(o)===UI.sis);const um=(UI.sels||[]).length===1?os.find(o=>o.id===UI.sels[0]):null;
 let sv='',ht='';
 os.filter(o=>o.k==='area').forEach(o=>{const A7=AR7[o.cor]||AR7.destaque;const pt=o.pts.map(p=>X(p[0])+','+Y(p[1])).join(' ');sv+=`<polygon class="hit" tabindex="0" role="button" aria-label="${E('Área pintada: '+A7[0])}" data-id="${E(o.id)}" points="${pt}" fill="${A7[1]}" fill-opacity=".55"/>${set.has(o.id)?`<polygon class="selv" points="${pt}" stroke-width="2.5"/>`:''}`});
 os.filter(o=>o.k==='linha').forEach(o=>{const L=LN7[o.tp]||LN7.liga;let hd='';if(L[3]){const a=Math.atan2(Y(o.y2)-Y(o.y1),X(o.x2)-X(o.x1)),s=11;const px=X(o.x2),py=Y(o.y2);hd=`<polygon points="${px},${py} ${px-s*Math.cos(a-.4)},${py-s*Math.sin(a-.4)} ${px-s*Math.cos(a+.4)},${py-s*Math.sin(a+.4)}" fill="${L[1]}"/>`}
  const xy=`x1="${X(o.x1)}" y1="${Y(o.y1)}" x2="${X(o.x2)}" y2="${Y(o.y2)}"`;sv+=`<line class="hit" tabindex="0" role="button" aria-label="${E(L[0])}" data-id="${E(o.id)}" ${xy} stroke="transparent" stroke-width="16"/><line ${xy} stroke="${L[1]}" stroke-width="${L[2]}"/>${hd}${set.has(o.id)?`<line class="selv" ${xy} stroke-width="${L[2]+7}" stroke-opacity=".6"/>`:''}`});
 const d=UI.draft;if(d&&UI.tool){const cor=(AR7[UI.tool.v]||AR7.destaque)[1];if(d.ret){const q=d.ret;sv+=`<rect x="${X(Math.min(q[0],q[2]))}" y="${Y(Math.min(q[1],q[3]))}" width="${X(Math.abs(q[2]-q[0]))}" height="${Y(Math.abs(q[3]-q[1]))}" fill="${cor}" fill-opacity=".45"/>`}
  if(d.pts){const all=d.pts.concat(d.cur?[[d.cur.x,d.cur.y]]:[]);sv+=`<polygon points="${all.map(p=>X(p[0])+','+Y(p[1])).join(' ')}" fill="${cor}" fill-opacity=".4" stroke="${cor}" stroke-width="2"/>`;d.pts.forEach((p,i)=>{ht+=`<i class="p7-vt" style="left:${p[0]}%;top:${p[1]}%;pointer-events:none${i===0?';background:#f59e0b':''}"></i>`})}
  if(d.l){const L=LN7[UI.tool.v]||LN7.liga;sv+=`<line x1="${X(d.l[0])}" y1="${Y(d.l[1])}" x2="${X(d.l[2])}" y2="${Y(d.l[3])}" stroke="${L[1]}" stroke-width="${L[2]}"/>`}}
 os.forEach(o=>{const k=kd(o),z=o.z||1,sl=set.has(o.id)?'sel':'',h=set.has(o.id)&&!ro?`<i class="p7-hdl" data-id="${E(o.id)}" title="Arraste para aumentar ou diminuir"></i>`:'';
  if(k==='prod'){if(!TP(o.t))return;ht+=`<div class="p7-ob ${sl}" tabindex="0" role="button" aria-label="${E(rot(o.t))}" data-id="${E(o.id)}" title="${E(rot(o.t))}" style="left:${o.x}%;top:${o.y}%;width:${BASE7*z}%;aspect-ratio:1;transform:translate(-50%,-50%) rotate(${o.r||0}deg)"><img src="${fotoDe(o.t)}" alt="">${h}</div>`}
  else if(k==='caixa'){const C=CX7[o.tp]||CX7.mold_r;ht+=`<div class="p7-ob cxa ${sl}" tabindex="0" role="button" aria-label="${E(C[0])}" data-id="${E(o.id)}" title="${E(C[0])}" style="left:${o.x}%;top:${o.y}%;width:${C[3]*z}%;aspect-ratio:${1/C[4]};transform:translate(-50%,-50%) rotate(${o.r||0}deg);background:${C[1]==='none'?'transparent':C[1]};border:${C[2]==='none'?'0':'.22cqw solid '+C[2]};font-size:${1.05*z}cqw">${E(o.txt||'')}${h}</div>`}
  else if(k==='texto'){ht+=`<div class="p7-ob txo ${sl}" tabindex="0" role="button" aria-label="${E('Texto: '+o.txt)}" data-id="${E(o.id)}" style="left:${o.x}%;top:${o.y}%;transform:translate(-50%,-50%);color:${(TX7[o.tp]||TX7.nota_r)[1]};font-size:${1.5*z}cqw">${E(o.txt)}${h}</div>`}});
 if(um&&!UI.tool&&!ro){if(um.k==='area')um.pts.forEach((p,i)=>{ht+=`<i class="p7-vt" data-id="${E(um.id)}" data-i="${i}" style="left:${p[0]}%;top:${p[1]}%"></i>`});if(um.k==='linha')ht+=`<i class="p7-vt" data-id="${E(um.id)}" data-e="1" style="left:${um.x1}%;top:${um.y1}%"></i><i class="p7-vt" data-id="${E(um.id)}" data-e="2" style="left:${um.x2}%;top:${um.y2}%"></i>`}
 if(UI.lasso){const q=UI.lasso;ht+=`<div class="p7-box" style="left:${q[0]}%;top:${q[1]}%;width:${q[2]}%;height:${q[3]}%"></div>`}
 if(UI.guia){if(UI.guia.x!=null)ht+=`<div class="p7-gd v" style="left:${UI.guia.x}%"></div>`;if(UI.guia.y!=null)ht+=`<div class="p7-gd h" style="top:${UI.guia.y}%"></div>`}
 return `<svg viewBox="0 0 1000 ${H.toFixed(2)}" preserveAspectRatio="none">${sv}</svg>${ht}`}
function RP(){const ov=document.querySelector('.p7-plan .p7-ov');const c=cx();if(!ov||!c)return;const pv=(c.pl.pavs||[]).find(v=>v.id===ov.parentNode.dataset.fid);if(pv){ov.innerHTML=camada(c.pl,pv,c.ro);refoca()}}
PL.camada=camada;

/* ───── a tela (entra no topo do passo Plantas — v234 plantas()) ───── */
const CSS=`.p7{display:grid;grid-template-columns:240px minmax(0,1fr);gap:12px;align-items:start}@media(max-width:820px){.p7{grid-template-columns:minmax(0,1fr)}}
/* a coluna das ferramentas acompanha a rolagem: pintar, produtos e marcar ficam sempre à mão ao lado da planta */.p7>div:first-child{position:sticky;top:68px;max-height:calc(100vh - 84px);overflow:auto;padding-right:2px}@media(max-width:820px){.p7>div:first-child{position:static;max-height:none}}
.p7 .pc{background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:12px}.p7 .pc+.pc{margin-top:10px}.p7 h4{margin:0 0 8px;font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#64748b}
.p7 .sisb{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:0;background:none;padding:6px 8px;border-radius:9px;font-size:13.5px;cursor:pointer;color:inherit}.p7 .sisb:hover{background:#f1f5f9}.p7 .sisb.on{background:#eff6ff;color:#1d4ed8;font-weight:600}
.p7 .sisb i{width:10px;height:10px;border-radius:50%;flex:none}.p7 .sisb span{margin-left:auto;font-variant-numeric:tabular-nums;color:#64748b;font-size:12px}
.p7 .step{display:flex;align-items:center;gap:8px;margin:0 0 8px}.p7 .step b{display:grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#0f172a;color:#fff;font-size:12px}.p7 .step span{font-size:11.5px;font-weight:700;letter-spacing:.07em;text-transform:uppercase;color:#64748b}
.p7 .tl{display:flex;align-items:center;gap:8px;width:100%;text-align:left;border:1px solid #e2e8f0;background:#fff;border-radius:10px;padding:6px 8px;font-size:12.5px;cursor:pointer;margin-top:5px;line-height:1.2;color:inherit}.p7 .tl:hover{background:#f8fafc}.p7 .tl.on{outline:2px solid #2563eb;background:#eff6ff}
.p7 .tl .sw{flex:none;width:30px;height:20px;border-radius:4px;display:grid;place-items:center;font-size:9px;font-weight:700}.p7 .tl .ln{flex:none;width:30px;border-top-style:solid}
.p7 .tps{display:grid;grid-template-columns:1fr 1fr;gap:6px}.p7 .tp{display:flex;flex-direction:column;align-items:center;gap:4px;border:1px solid #e2e8f0;border-radius:10px;background:#fff;padding:7px 4px 6px;font-size:11px;line-height:1.2;cursor:pointer;text-align:center;color:inherit}.p7 .tp img{height:38px;max-width:100%;object-fit:contain}.p7 .tp.on{outline:2px solid #2563eb;background:#eff6ff}
.p7 .tabs{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-bottom:8px}.p7 .lnk{border:0;background:none;color:#2563eb;cursor:pointer;font-size:12px;padding:2px 4px}
.p7-tb{display:flex;gap:8px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:#475569;background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:6px 8px;margin-bottom:8px;min-height:44px}
.p7-tb .q{display:inline-block;width:190px;white-space:nowrap}.p7-tb input[type=range]{width:130px}.p7-tb b.z{display:inline-block;min-width:42px;font-variant-numeric:tabular-nums;color:#0f172a}
.p7-tb .al{border:1px solid #e2e8f0;background:#fff;border-radius:8px;padding:5px 10px;font-size:12.5px;cursor:pointer;color:#0f172a}.p7-tb .al:hover{background:#eff6ff}.p7-tb .al:disabled{opacity:.35;cursor:default;background:#fff}.p7-tb .al.on{background:#2563eb;color:#fff;border-color:#2563eb}.p7-tb .sep{width:1px;height:18px;background:#e2e8f0}
.p7-zw{overflow:auto;max-height:82vh;border-radius:12px;overscroll-behavior:contain}.p7-plan{position:relative;padding:0!important;box-sizing:border-box;border:1px solid #e2e8f0;border-radius:12px;overflow:hidden;background:#fff;touch-action:none;user-select:none;container-type:inline-size}.p7-plan img.base{display:block;width:100%;height:auto;pointer-events:none}.p7-plan.p7t-draw{cursor:crosshair}.p7-plan.p7t-place{cursor:copy}
.p7-ov{position:absolute;inset:0}.p7-ov svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible;pointer-events:none}.p7-ov svg .hit{pointer-events:auto;cursor:grab}.p7-plan.p7t-draw .p7-ov *,.p7-plan.p7t-place .p7-ov *{pointer-events:none!important}
.p7-ob{position:absolute;transform-origin:center;cursor:grab;touch-action:none;box-sizing:border-box}.p7-ob img{display:block;width:100%;height:100%;object-fit:contain;pointer-events:none;filter:drop-shadow(0 .1cqw .2cqw rgba(0,0,0,.25))}
.p7-ob.cxa{display:grid;place-items:center;font-weight:700;color:#111;line-height:1;white-space:nowrap}.p7-ob.txo{font-weight:600;white-space:nowrap;line-height:1.15;text-align:center;min-height:24px;display:flex;align-items:center}
.p7-ob.sel{outline:.22cqw solid #f59e0b;outline-offset:.2cqw;z-index:5}.p7-plan:focus-visible{outline:3px solid #2563eb;outline-offset:2px}.p7-ob:focus-visible{outline:.3cqw solid #2563eb;outline-offset:.2cqw;z-index:6}.p7-plan svg .hit:focus{outline:none}.p7-ov svg .selv{stroke:#f59e0b;stroke-dasharray:6 4;fill:none}
.p7-hdl{position:absolute;right:-1cqw;bottom:-1cqw;width:1.3cqw;height:1.3cqw;min-width:11px;min-height:11px;border-radius:3px;background:#f59e0b;border:2px solid #fff;box-shadow:0 1px 3px rgba(0,0,0,.3);cursor:nwse-resize}
.p7-vt{position:absolute;width:13px;height:13px;margin:-6.5px 0 0 -6.5px;border-radius:50%;background:#fff;border:2.5px solid #f59e0b;cursor:move;z-index:7}
.p7-box{position:absolute;border:1px dashed #f59e0b;background:rgba(245,158,11,.1);pointer-events:none}
.p7-gd{position:absolute;pointer-events:none;z-index:6}.p7-gd.v{top:0;bottom:0;width:0;border-left:1px dashed #ef4444}.p7-gd.h{left:0;right:0;height:0;border-top:1px dashed #ef4444}
.p7 .hint{font-size:12.5px;color:#64748b;margin-top:6px;min-height:38px}.p7 .hint b{color:#0f172a}
.p7 .dir{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(300px,100%),1fr));gap:16px;margin-top:14px}
.p7 table{width:100%;border-collapse:collapse;font-size:12.5px}.p7 td{padding:6px 4px;border-bottom:1px solid #f1f5f9;text-align:left;vertical-align:middle}.p7 td.q{text-align:right;font-variant-numeric:tabular-nums;white-space:nowrap}.p7 td img{width:28px;height:28px;object-fit:contain;vertical-align:middle}.p7 .swq{display:inline-block;width:24px;height:14px;border-radius:3px;vertical-align:middle;margin-right:6px}
.p7 .ok{margin-top:8px;padding:8px 10px;border-radius:10px;background:#f0fdf4;color:#166534;font-size:12.5px}.p7 .ok.bad{background:#fff7ed;color:#9a3412}
.p7-dlg{position:fixed;inset:0;background:rgba(15,23,42,.4);display:grid;place-items:center;z-index:999;padding:16px}.p7-dlg>div{background:#fff;border-radius:16px;padding:18px;width:min(420px,100%);display:flex;flex-direction:column;gap:10px}
.p7-dlg input[type=text]{border:1px solid #cbd5e1;border-radius:10px;padding:9px;font:inherit;font-size:15px}.p7-dlg .op{text-align:left;border:1px solid #fecaca;color:#b91c1c;background:#fff;border-radius:12px;padding:10px 12px;font-size:14px;font-weight:600;cursor:pointer}
.p7-zona{display:grid;place-items:center;text-align:center;gap:6px;padding:34px 16px;border:2px dashed #2563eb;border-radius:14px;background:#eff6ff;color:#1e3a8a;font-size:13px;outline:none}.p7-zona:focus{box-shadow:0 0 0 3px rgba(37,99,235,.25)}.p7-zona b{font-size:17px}
.p7-vazio{display:grid;place-items:center;text-align:center;gap:10px;padding:56px 20px;border:2px dashed #cbd5e1;border-radius:14px;color:#64748b}.p7-vazio kbd{background:#0f172a;color:#fff;border-radius:6px;padding:2px 8px;font:inherit;font-weight:600}`;
const css=()=>{let s=document.getElementById('p277-css');if(!s){s=document.createElement('style');s.id='p277-css';document.head.appendChild(s)}if(s.textContent!==CSS)s.textContent=CSS};

/* a contagem: só produto conta. Uma linha por produto; na iluminação e no som, separada pela mesma parte da proposta (área) */
function conta(pl){const m=new Map();(pl.itens||[]).forEach(i=>{const tp=TP(i.t);if(!tp)return;const k=chaveDe(pl,i);const e=m.get(k+'#'+i.t)||{k,s:tp.s,t:i.t,q:0};e.q++;m.set(k+'#'+i.t,e)});return [...m.values()]}
PL.conta=conta;
function pane(p){css();if(ZM()>1)setTimeout(zrest,0);const zm=`<span class="q">Planta</span><button class="al" onclick="PLANTANP.zoom(-1)" title="Diminuir a planta" aria-label="Diminuir a planta" ${ZM()<=1?'disabled':''} id="p7-zm">−</button><b class="z" id="p7-zv">${Math.round(ZM()*100)}%</b><button class="al" onclick="PLANTANP.zoom(1)" title="Aumentar a planta (ou Ctrl + rolar)" aria-label="Aumentar a planta" ${ZM()>=ZMAXP?'disabled':''} id="p7-zp">＋</button><button class="al" onclick="PLANTANP.zoom(0)" title="Voltar a ver a planta inteira" ${ZM()<=1?'disabled':''} id="p7-z0">Inteira</button>`;if(!UI.sym&&!UI.carregando&&!UI.erro)PL.carregar();if(!UI.cat){return `<div class="ccard">${UI.erro?E(UI.erro)+' <button class="btn2" onclick="PLANTANP.carregar()">tentar de novo</button>':'Carregando os produtos da planta…'}</div>`}
 const r=raizDe(p),ro=vendida(r);if(r.planta)migra(r.planta);const soPrj=T(()=>NP.tipoDe(r)==='projeto',false);/* v324 */const pl=plantaDe(p);const pid=p.id;const pavs=pl.pavs||[];
 let fid=UI.pav[r.id];if(!pavs.find(v=>v.id===fid))fid=pavs[0]&&pavs[0].id;const pv=pavs.find(v=>v.id===fid);
 const sist=CAT().systems;const cs=sist.find(s=>s.id===UI.sis)||sist[0];if(cs.id!==UI.sis)UI.sis=cs.id;const F=FE7[cs.id]||FE7._;const t=ro?null:UI.tool;const on=(k,v)=>t&&t.k===k&&t.v===v?'on':'';const ls=conta(pl);
 const esq=`<div class="pc"><h4>Sistema deste desenho</h4>${sist.map(s=>`<button class="sisb ${s.id===cs.id?'on':''}" onclick="PLANTANP.sis('${s.id}')"><i style="background:${s.c}"></i>${E(s.n)}<span>${N0(ls.filter(l=>l.s===s.id).reduce((a,l)=>a+l.q,0))}</span></button>`).join('')}</div>
  ${ro?'':`<div class="pc"><div class="step"><b>1</b><span>Pintar a área</span></div>${F.a.map(a=>`<button class="tl ${on('area',a)}" onclick="PLANTANP.tool('area','${a}')"><span class="sw" style="background:${AR7[a][1]};opacity:.75"></span>${E(AR7[a][0])}</button>`).join('')}</div>
  <div class="pc"><div class="step"><b>2</b><span>Colocar produtos</span></div><div class="tps">${Object.entries(CAT().products).filter(([id,x])=>x.s===cs.id&&!FORA7.includes(id)).map(([id])=>`<button class="tp ${on('prod',id)}" onclick="PLANTANP.tool('prod','${id}')"><img src="${fotoDe(id)}" alt=""><span>${E(rot(id))}</span></button>`).join('')}</div></div>
  <div class="pc"><div class="step"><b>3</b><span>Marcar</span></div>${F.l.map(l=>`<button class="tl ${on('linha',l)}" onclick="PLANTANP.tool('linha','${l}')"><span class="ln" style="border-top-width:${Math.max(2,LN7[l][2]/1.6)}px;border-color:${LN7[l][1]}"></span>${E(LN7[l][0])}${LN7[l][3]?' →':''}</button>`).join('')}
   ${F.c.map(c=>`<button class="tl ${on('caixa',c)}" onclick="PLANTANP.tool('caixa','${c}')"><span class="sw" style="background:${CX7[c][1]==='none'?'transparent':CX7[c][1]};border:${CX7[c][2]==='none'?'0':'2px solid '+CX7[c][2]}">${E(CX7[c][5])}</span>${E(CX7[c][0])}</button>`).join('')}
   ${F.t.map(x=>`<button class="tl ${on('texto',x)}" onclick="PLANTANP.tool('texto','${x}')"><span class="sw" style="color:${TX7[x][1]}">Aa</span>${E(TX7[x][0])}</button>`).join('')}</div>`}`;
 let meio;
 if(!pv)meio=`<div class="p7-vazio">${ro?'Esta proposta não tem planta.':`<b style="font-size:18px;color:#0f172a">Adicione a planta de cada pavimento</b><span>Clique em “Adicionar pavimento” e cole a planta com <kbd>Ctrl+V</kbd> (no Mac, <kbd>⌘V</kbd>).<br>Cada planta colada vira um pavimento — adicione quantos precisar.</span><button class="btn2 pri" onclick="PLANTANP.add()" ${UI.subindo?'disabled':''}>${UI.subindo?'Enviando…':'＋ Adicionar pavimento'}</button>`}</div>`;
 else{const set=new Set(UI.sels||[]);const sel=todos(pl).filter(o=>set.has(o.id));const nsel=sel.length;const cz=sel.filter(comZ);const gir=sel.filter(o=>kd(o)==='prod'||kd(o)==='caixa');const zAt=cz.length?(cz[0].z||1):(UI.z||1);
  const dica=ro?'Proposta vendida: a planta fica só para ver.':t?(t.k==='area'?`<b>Pintando: ${E(AR7[t.v][0])}.</b> Clique em cada canto da área — ela pode ter qualquer formato. Para fechar, clique de novo no primeiro ponto, dê dois cliques ou aperte Enter. Arrastar faz um retângulo de uma vez.`:t.k==='linha'?`<b>${E(LN7[t.v][0])}.</b> Arraste de um ponto ao outro. Fica reta sozinha quando está quase na horizontal ou na vertical.`:t.k==='prod'?`<b>${E(rot(t.v))}.</b> Clique na planta para colocar — cada clique conta 1 na proposta.`:'Clique na planta para colocar.')+' Esc ou “Selecionar” encerra.':'Clique num item para selecionar e arraste para mover — linhas vermelhas aparecem quando alinha com outro. Shift+clique (ou arraste no vazio) seleciona vários. O quadradinho laranja muda o tamanho. Numa área pintada, arraste as bolinhas para mudar o formato. Dois cliques num texto ou caixa mudam o que está escrito. Delete retira; Ctrl+Z desfaz.';
  meio=`<div class="tabs">${pavs.map(v=>`<button class="btn2 ${v.id===pv.id?'pri':''}" onclick="PLANTANP.pav(${J(r.id)},${J(v.id)})">${E(v.nome)}</button>`).join('')}
   ${ro?'':`<button class="btn2" onclick="PLANTANP.add()" ${UI.subindo?'disabled':''}>${UI.subindo?'Enviando…':'＋ Adicionar pavimento'}</button><span style="flex:1"></span><button class="lnk" onclick="PLANTANP.desfaz()">↶ desfazer</button><button class="lnk" onclick="PLANTANP.pavRen(${J(pv.id)},${J(pv.nome)})">renomear</button><button class="lnk" style="color:#dc2626" onclick="PLANTANP.pavApaga(${J(pv.id)})">apagar pavimento</button>`}</div>
  ${ro?`<div class="p7-tb">${zm}</div>`:`<div class="p7-tb"><button class="al ${t?'':'on'}" onclick="PLANTANP.selecionar()">↖ Selecionar</button><i class="sep"></i><span class="q">${nsel?`<b>${N0(nsel)}</b> selecionado${nsel>1?'s':''} · tamanho`:'Tamanho dos próximos'}</span><input id="p7-zr" type="range" min="20" max="500" step="5" value="${Math.round(zAt*100)}" ${nsel&&!cz.length?'disabled':''} onpointerdown="PLANTANP.tamIni()" oninput="PLANTANP.tamVer(this.value)" onchange="PLANTANP.tam(this.value)"><b class="z" id="p7-zl">${Math.round(zAt*100)}%</b>
   <i class="sep"></i><button class="al" ${gir.length?'':'disabled'} onclick="PLANTANP.gira(90)" title="Girar 90°">↻ Girar</button><button class="al" ${gir.length?'':'disabled'} onclick="PLANTANP.gira(15)" title="Girar um pouco">↻ 15°</button><i class="sep"></i><button class="al" style="color:#b91c1c" ${nsel?'':'disabled'} onclick="PLANTANP.apagaSel()">Retirar</button><i class="sep"></i>${zm}</div>`}
  <div class="p7-zw" onscroll="PLANTANP.zrol(this)"><div class="p7-plan ${t?(t.k==='area'||t.k==='linha'?'p7t-draw':'p7t-place'):''}" style="width:${Math.round(ZM()*100)}%" tabindex="0" role="group" aria-label="${E('Planta '+pv.nome+'. Tab passa pelos itens, setas movem, Delete retira. Com uma ferramenta escolhida, Enter coloca no centro.')}" data-pid="${E(pid)}" data-fid="${E(pv.id)}"><img class="base" src="${E(curta(pv.img))}" alt="Planta ${E(pv.nome)}"><div class="p7-ov">${camada(pl,pv,ro)}</div></div></div>
  <div class="hint">${dica}${ZM()>1?' Planta ampliada: role para andar por ela.':''}</div>`}
 /* quantidades do sistema, pela mesma divisão que vai para a proposta (um bloco por chave) + a ponte com as linhas da proposta */
 const doS=ls.filter(l=>l.s===cs.id);const chaves=[...new Set(doS.map(l=>l.k))].sort();const totS=doS.reduce((a,l)=>a+l.q,0);const tot=ls.reduce((a,l)=>a+l.q,0);
 const linha=l=>`<tr><td style="width:34px"><img src="${fotoDe(l.t)}" alt=""></td><td>${E(rot(l.t))}${ALVO[l.t]||soPrj?'':' <small style="color:#94a3b8">· sem produto padrão: escolha em Sistemas</small>'}</td><td class="q"><b>${N0(l.q)}</b></td></tr>`;
 const corDe=k=>{const a=k.split('|')[1];const c=Object.keys(AR7).find(x=>AR7[x][2]&&AR7[x][0]===a);return c?AR7[c][1]:'#e2e8f0'};
 const quant=!doS.length?'<tr><td colspan="3" style="color:#64748b">Nada colocado neste sistema ainda.</td></tr>':chaves.length>1||(chaves[0]||'').includes('|')&&cs.id==='luz'?chaves.map(k=>{const arr=doS.filter(l=>l.k===k);return `<tr><td colspan="2" style="padding-top:10px"><span class="swq" style="background:${corDe(k)}"></span><b>${E(nomeBloco(k))}</b></td><td class="q"><b>${N0(arr.reduce((a,l)=>a+l.q,0))}</b></td></tr>${arr.map(linha).join('')}`}).join('')+`<tr><td colspan="2"><b>Total do sistema</b></td><td class="q"><b>${N0(totS)}</b></td></tr>`:doS.map(linha).join('');
 const com=(pl.itens||[]).filter(i=>T(()=>TP(i.t).s)===cs.id&&ALVO[i.t]).length,semP=totS-com;let naProp=0;T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(l=>{if(l.planta_tipo&&T(()=>TP(l.planta_tipo).s)===cs.id)naProp+=+l.qtd||0}));
 const ponte=!totS||soPrj?'':`<div class="ok ${!ro&&naProp!==com?'bad':''}">Planta ${N0(totS)} = ${N0(com)} com produto na proposta${semP?` + ${N0(semP)} sem produto padrão (a quantidade fica aqui; o produto se escolhe em Sistemas)`:''}<br>→ Linhas da proposta (opção aberta): ${N0(naProp)} ${!ro&&naProp===com?'✓':ro?'(vendida: a composição é a vendida)':'— diferença: confira em Sistemas'}</div>`;
 const partes=sist.filter(s=>ls.some(l=>l.s===s.id)).map(s=>[s,ls.filter(l=>l.s===s.id).reduce((a,l)=>a+l.q,0)]);
 const dir=`<div class="dir"><div class="pc"><h4>Quantidades · ${E(cs.n)}</h4><table><tbody>${quant}</tbody></table>${cs.id==='luz'&&doS.length?'<div style="font-size:12px;color:#64748b;margin-top:8px">Cada área pintada é uma parte separada da proposta: se o cliente não quiser aquela área, ela sai inteira.</div>':''}${ponte}</div>
  <div class="pc"><h4>${soPrj?'O que está no projeto':'O que vai para a proposta'} · todos os sistemas</h4><table><tbody>${partes.map(([s,q])=>`<tr style="cursor:pointer" onclick="PLANTANP.sis('${s.id}')"><td colspan="2"><i style="display:inline-block;width:9px;height:9px;border-radius:50%;background:${s.c};margin-right:6px"></i>${E(s.n)}</td><td class="q">${N0(q)}</td></tr>`).join('')||'<tr><td colspan="3" style="color:#64748b">Nada colocado ainda.</td></tr>'}</tbody></table>
   <div class="ok"><b>${N0(tot)}</b> ${partes.length>1?'= '+partes.map(x=>N0(x[1])).join(' + ')+' ':''}${soPrj?'ponto(s) no projeto · proposta de projeto: o desenho é o que se vende — nenhum símbolo vira equipamento nem preço. O valor é o honorário, em Escopo do projeto.':'produto(s) · só a quantidade vai para a proposta; o modelo de cada produto se escolhe em Sistemas. Cortinas, caixas, linhas e textos são só desenho.'}</div></div>
  <div class="pc"><h4>Para o documento</h4>
  <label style="display:block;font-size:12.5px">Ar-condicionado <select ${ro?'disabled':''} onchange="PLANTANP.doc(${J(pid)},'ar',this.value)" style="font-size:12px;padding:3px;border:1px solid #e2e8f0;border-radius:6px">${[['','não'],['coolmaster','integração VRV/VRF'],['dk32','módulo dedicado (até 32)']].map(([v,l])=>`<option value="${__H(v)}" ${(pl.extras||{}).ar===v?'selected':''}>${__H(l)}</option>`).join('')}</select></label>
  <label style="display:flex;gap:6px;align-items:center;font-size:12.5px;margin-top:6px"><input type="checkbox" ${ro?'disabled':''} ${(pl.extras||{}).energia?'checked':''} onchange="PLANTANP.doc(${J(pid)},'energia',this.checked)"> Gerenciamento remoto de energia</label>
  <label style="display:block;font-size:12.5px;margin-top:6px">Prioridades do cliente (página 2)<textarea ${ro?'disabled':''} rows="3" style="width:100%;border:1px solid #e2e8f0;border-radius:8px;padding:6px;font:inherit;font-size:12.5px" onchange="PLANTANP.doc(${J(pid)},'prioridades',this.value)">${E(pl.prioridades||'')}</textarea></label></div></div>`;
 let dlg='';const d=UI.dlg&&UI.dlg.pid===pid?UI.dlg:null;const en=f=>`onkeydown="if(event.key==='Enter')${f};if(event.key==='Escape')PLANTANP.fecha()"`;const bt=f=>`<div style="display:flex;gap:8px;justify-content:flex-end"><button class="btn2" onclick="PLANTANP.fecha()">Cancelar</button><button class="btn2 pri" onclick="${f}">Salvar</button></div>`;
 if(d&&d.k==='add')dlg=`<div class="p7-dlg" onclick="if(event.target===this)PLANTANP.fecha()"><div><b style="font-size:16px">Adicionar pavimento</b><div id="p7-zona" class="p7-zona" tabindex="0"><b>Aperte Ctrl+V agora</b><span>(no Mac, ⌘V) para colar a planta que você copiou.<br>Também pode arrastar a imagem para cá.</span></div><div style="display:flex;gap:8px;justify-content:space-between;align-items:center"><button class="btn2" onclick="document.getElementById('p277-file').click()">Escolher imagem ou PDF…</button><button class="btn2" onclick="PLANTANP.fecha()">Cancelar</button></div></div></div>`;
 else if(d&&d.k==='pav')dlg=`<div class="p7-dlg"><div><b>Planta recebida — que pavimento é este?</b><img src="${E(d.url)}" alt="" style="max-height:170px;max-width:100%;object-fit:contain;border:1px solid #e2e8f0;border-radius:10px"><input type="text" id="p7-dn" value="${E(d.sug)}" placeholder="Ex.: Térreo, Superior, Home cinema…" ${en('PLANTANP.salvaPav()')}>${bt('PLANTANP.salvaPav()')}</div></div>`;
 else if(d&&d.k==='ren')dlg=`<div class="p7-dlg"><div><b>Renomear o pavimento</b><input type="text" id="p7-dn" value="${E(d.atual)}" ${en('PLANTANP.salvaRen()')}>${bt('PLANTANP.salvaRen()')}</div></div>`;
 else if(d&&d.k==='txt')dlg=`<div class="p7-dlg"><div><b>O que escrever?</b><input type="text" id="p7-dn" value="${E(d.atual)}" placeholder="Ex.: Ajustar ponto no projeto" ${en('PLANTANP.salvaTxt()')}>${bt('PLANTANP.salvaTxt()')}</div></div>`;
 else if(d&&d.k==='pavdel'){const v=pavs.find(x=>x.id===d.fid);if(v){const q=(pl.itens||[]).filter(o=>o.f===d.fid).length,q2=(pl.des||[]).filter(o=>o.f===d.fid).length;dlg=`<div class="p7-dlg"><div><b style="font-size:16px">Apagar o pavimento "${E(v.nome)}"?</b><span style="font-size:13px;color:#475569">Sai a planta e tudo o que foi desenhado nela, em todos os sistemas: ${N0(q)} produto${q===1?'':'s'} (saem da proposta) e ${N0(q2)} desenho${q2===1?'':'s'}.</span><button class="op" onclick="PLANTANP.pavApagaVai()">Apagar o pavimento</button><div style="display:flex;justify-content:flex-end"><button class="btn2" onclick="PLANTANP.fecha()">Cancelar</button></div></div></div>`}}
 const aviso=p.opcao_de&&r!==p?`<div style="font-size:12.5px;color:#64748b;margin-bottom:8px">A planta é a mesma em todas as opções (fica na Opção ${E(r.opcao||'A')}); aqui muda só o produto, em Sistemas.</div>`:'';
 return `<input type="file" id="p277-file" accept=".pdf,image/*" style="display:none" onchange="PLANTANP.arquivo(this)">`+`<div class="ccard"><div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px;flex-wrap:wrap"><b style="font-size:16px">🏠 Planta da proposta</b><span style="font-size:12.5px;color:#64748b">adicione os pavimentos · escolha o sistema · pinte · coloque os produtos</span></div>${aviso}
 <div class="p7" data-pid="${E(pid)}" style="margin-top:10px"><div>${esq}</div><div>${meio}${dir}</div></div></div>${dlg}`}
PL.pane=pane;
/* ───── zoom da planta: só muda o tamanho na tela (nada é gravado); tudo dentro dela é em %, então acompanha ───── */
function zrest(){const w=document.querySelector('.p7-zw');const z=UI.zs;if(!w||!z)return;w.scrollLeft=z[0]*w.scrollWidth-w.clientWidth/2;w.scrollTop=z[1]*w.scrollHeight-w.clientHeight/2}
PL.zrol=w=>{if(w.scrollWidth)UI.zs=[(w.scrollLeft+w.clientWidth/2)/w.scrollWidth,(w.scrollTop+w.clientHeight/2)/w.scrollHeight]};
function zpoe(z,fx,fy,px,py){const w=document.querySelector('.p7-zw'),el=w&&w.querySelector('.p7-plan');if(!el)return;z=Math.min(ZMAXP,Math.max(1,Math.round(z*100)/100));UI.zoom=z;el.style.width=Math.round(z*100)+'%';
 /* o ponto (fx,fy) da planta fica onde estava na tela (px,py dentro da janela da planta) */w.scrollLeft=fx*w.scrollWidth-px;w.scrollTop=fy*w.scrollHeight-py;PL.zrol(w);
 const g=id=>document.getElementById(id);if(g('p7-zv'))g('p7-zv').textContent=Math.round(z*100)+'%';if(g('p7-zm'))g('p7-zm').disabled=z<=1;if(g('p7-z0'))g('p7-z0').disabled=z<=1;if(g('p7-zp'))g('p7-zp').disabled=z>=ZMAXP}
PL.zoom=d=>{const w=document.querySelector('.p7-zw');if(!w)return;const z=d===0?1:ZM()+d*.5;const fx=w.scrollWidth?(w.scrollLeft+w.clientWidth/2)/w.scrollWidth:.5,fy=w.scrollHeight?(w.scrollTop+w.clientHeight/2)/w.scrollHeight:.5;zpoe(z,fx,fy,w.clientWidth/2,w.clientHeight/2)};
document.addEventListener('wheel',e=>{if(!(e.ctrlKey||e.metaKey))return;const w=e.target.closest&&e.target.closest('.p7-zw');if(!w)return;e.preventDefault();const r=w.getBoundingClientRect();const px=e.clientX-r.left,py=e.clientY-r.top;zpoe(ZM()*(e.deltaY<0?1.15:1/1.15),(w.scrollLeft+px)/w.scrollWidth,(w.scrollTop+py)/w.scrollHeight,px,py)},{passive:false});
if(!window.__p7rz){window.__p7rz=true;window.addEventListener('resize',()=>T(()=>RP()))}

/* ───── ordem dos passos: Cadastro → Plantas → Sistemas (Bruno, 03/12/2026) ───── */
T(()=>['sistema','upgrade','adicional'].forEach(k=>{const ps=NP.TIPOS[k].passos;const i=ps.indexOf('plan'),j=ps.indexOf('sis');if(i>j&&j>=0){ps.splice(i,1);ps.splice(j,0,'plan')}}));
/* v324: proposta de projeto — Cadastro → Projeto (o Comercial desenha) → Escopo do projeto (o Projetos dá o preço) */
T(()=>{const ps=NP.TIPOS.projeto.passos;const i=ps.indexOf('plan'),j=ps.indexOf('esc');if(i>j&&j>=0){ps.splice(i,1);ps.splice(j,0,'plan')}NP.TIPOS.projeto.s='Só o projeto: o Comercial desenha na planta, o Projetos dá o preço'});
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
 const sistemas=new Set();g.forEach(q=>T(()=>blocosDe(q),[]).forEach(b=>{const s=sisDoBloco(b);if(s&&(b.itens||[]).some(l=>!l.ocultar))sistemas.add(s)}));(pl.itens||[]).forEach(i=>{const s=T(()=>TP(i.t).s);if(s&&s!=='hifi')sistemas.add(s)});
 /* lista por opção: uma linha por produto (nome genérico), com os ambientes */
 const listas=g.map(q=>{const m=new Map();T(()=>blocosDe(q),[]).forEach(b=>{if(b.ocultar)return;const s=sisDoBloco(b)||'integ';(b.itens||[]).forEach(l=>{if(!l.produto_id)return;/* v310: linha da planta ainda sem produto não vai para o documento do cliente */if(T(()=>!nomeCliente.mostra(l),!(+l.qtd>0)))return;
   const x=prod(l.substituto||l.produto_id);const nome=T(()=>nomeCliente(x),(x&&x.nome)||'Equipamento');const k=s+'|'+nome;const e=m.get(k)||{sis:s,nome,qtd:0,amb:{}};e.qtd+=+l.qtd||0;
   if(l.planta_tipo){const varios=(b.itens||[]).filter(z=>z.planta_tipo===l.planta_tipo).length>1;/* v306 */(pl.itens||[]).filter(i=>i.t===l.planta_tipo&&chaveDe(pl,i)===b.planta_key).forEach(i=>{const a=T(()=>salaDe(pl,i).n,'A definir');e.amb[a]=varios?1:(e.amb[a]||0)+1})}
   else{const a=b.planta_key?'Rack de equipamentos':String(b.nome||'').trim()||'—';e.amb[a]=(e.amb[a]||0)+(+l.qtd||0)}
   m.set(k,e)})});
  return [...m.values()].map(e=>({sis:e.sis,nome:e.nome,qtd:e.qtd,ambientes:Object.entries(e.amb).map(([a,n])=>n>1?a+' ('+N0(n)+')':a).join(', ')}))});
 /* v307: a página de planta do documento é o desenho inteiro daquele pavimento naquele sistema (áreas pintadas, produtos, cortinas, textos),
    achatado numa imagem só — gerarDoc() põe a imagem em cada "floor" antes de chamar o gerador. A Sala Hi-Fi ainda não tem página no modelo. */
 const pavsU=(pl.pavs||[]);const floors=[];const visto=new Set();
 (pl.itens||[]).forEach(i=>{const tp=TP(i.t);if(!tp||tp.s==='hifi')return;const pv=pavsU.find(v=>v.id===i.f);if(!pv)return;const id=pv.id+'|'+tp.s;if(visto.has(id))return;visto.add(id);floors.push({id,n:pv.nome,img:null,rec:true,flat:true,pav:pv.id,sis:tp.s,rooms:[]})});
 floors.sort((x,y)=>pavsU.findIndex(v=>v.id===x.pav)-pavsU.findIndex(v=>v.id===y.pav));
 const zonaDe=i=>{let b=null,bd=1e9;(pl.des||[]).forEach(o=>{if(o.k!=='texto'||o.tp!=='zona'||o.f!==i.f)return;const d=Math.hypot(o.x-i.x,o.y-i.y);if(d<bd){bd=d;b=o}});return b?b.txt:null};
 const itensJob=(pl.itens||[]).filter(i=>{const tp=TP(i.t);return tp&&tp.s!=='hifi'&&pavsU.some(v=>v.id===i.f)}).map(i=>{const tp=TP(i.t);const sl=salaDe(pl,i)||{};return {p:i.t,f:i.f+'|'+tp.s,x:i.x,y:i.y,z:i.z||1,room:(tp.s==='som'&&zonaDe(i))||sl.n||null,area:sl.area||'Demais Áreas'}});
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
  sistemas:[...sistemas],floors,projeto:T(()=>cliente(r.id),r.sigla||'')+' — '+N0(pavsU.length)+' pavimento'+(pavsU.length===1?'':'s')+(pavsU.length?' ('+pavsU.map(v=>v.nome).join(', ')+')':'')+'.',
  items:itensJob,listas,quadro:{rows},briefing:T(()=>window.NPBRF?NPBRF.doc(r):null,null)/* v325: as respostas do passo Briefing */}}
PL.montaJob=montaJob;
/* v307: o desenho de um pavimento num sistema, achatado numa imagem (o mesmo que a tela mostra) */
const imgCache={};const fotoImg=t=>{const u=fotoDe(t);if(!u)return Promise.resolve(null);return imgCache[u]||(imgCache[u]=new Promise(ok=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>ok(null);i.src=u}))};
async function baseImg(src){if(/^data:/.test(src))return carregaImg(src);try{const b=await fetch(src).then(x=>{if(!x.ok)throw new Error('a planta não abriu ('+x.status+')');return x.blob()});const u=URL.createObjectURL(b);return await new Promise((ok,no)=>{const i=new Image();i.onload=()=>ok(i);i.onerror=()=>no(new Error('imagem ilegível'));i.src=u})}catch(e){return carregaImg(src)}}
async function achata(pl,pv,sis){const im=await baseImg(pv.img);const W=Math.min(2200,im.naturalWidth||pv.w),H=Math.round(W*pv.h/pv.w);const c=document.createElement('canvas');c.width=W;c.height=H;const g=c.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,W,H);g.drawImage(im,0,0,W,H);
 const X=x=>x/100*W,Y=y=>y/100*H,u=W/1000;const os=todos(pl).filter(o=>o.f===pv.id&&sisDe(o)===sis);
 os.filter(o=>o.k==='area').forEach(o=>{g.save();g.globalAlpha=.55;g.fillStyle=(AR7[o.cor]||AR7.destaque)[1];g.beginPath();o.pts.forEach((p,i)=>i?g.lineTo(X(p[0]),Y(p[1])):g.moveTo(X(p[0]),Y(p[1])));g.closePath();g.fill();g.restore()});
 os.filter(o=>o.k==='linha').forEach(o=>{const L=LN7[o.tp]||LN7.liga;g.save();g.strokeStyle=L[1];g.fillStyle=L[1];g.lineWidth=L[2]*u;g.beginPath();g.moveTo(X(o.x1),Y(o.y1));g.lineTo(X(o.x2),Y(o.y2));g.stroke();
  if(L[3]){const a=Math.atan2(Y(o.y2)-Y(o.y1),X(o.x2)-X(o.x1)),s=11*u,px=X(o.x2),py=Y(o.y2);g.beginPath();g.moveTo(px,py);g.lineTo(px-s*Math.cos(a-.4),py-s*Math.sin(a-.4));g.lineTo(px-s*Math.cos(a+.4),py-s*Math.sin(a+.4));g.closePath();g.fill()}g.restore()});
 for(const o of os){const k=kd(o),z=o.z||1;if(k==='area'||k==='linha')continue;g.save();g.translate(X(o.x),Y(o.y));
  if(k==='prod'){if(!TP(o.t)){g.restore();continue}const f=await fotoImg(o.t);const s=W*BASE7/100*z;g.rotate((o.r||0)*Math.PI/180);if(f){const q=Math.min(s/f.naturalWidth,s/f.naturalHeight),w=f.naturalWidth*q,h=f.naturalHeight*q;g.drawImage(f,-w/2,-h/2,w,h)}}
  else if(k==='caixa'){const C=CX7[o.tp]||CX7.mold_r;const w=W*C[3]/100*z,h=w*C[4];g.rotate((o.r||0)*Math.PI/180);if(C[1]!=='none'){g.fillStyle=C[1];g.fillRect(-w/2,-h/2,w,h)}if(C[2]!=='none'){g.strokeStyle=C[2];g.lineWidth=W*.0022;g.strokeRect(-w/2,-h/2,w,h)}
   if(o.txt){g.fillStyle='#111';g.font='700 '+(W*.0105*z)+'px "Plus Jakarta Sans",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(o.txt,0,0)}}
  else if(k==='texto'){g.fillStyle=(TX7[o.tp]||TX7.nota_r)[1];g.font='600 '+(W*.015*z)+'px "Plus Jakarta Sans",Arial,sans-serif';g.textAlign='center';g.textBaseline='middle';g.fillText(o.txt||'',0,0)}
  g.restore()}
 return c.toDataURL('image/jpeg',.9)}
PL.achata=achata;
const carregaGerador=()=>new Promise((ok,no)=>{if(window.GERADOR_TAAG)return ok();const s=document.createElement('script');s.src='v277-gerador.js';s.onload=()=>window.GERADOR_TAAG?ok():no(new Error('gerador não iniciou'));s.onerror=()=>no(new Error('gerador não carregou'));document.head.appendChild(s)});
async function gerarDoc(p){await prontoDoc();await carregaGerador();if(!window.JSZip){await T(()=>NPARQ.lib('pptx'))}const job=montaJob(p);const pl=plantaDe(p);for(const fl of job.floors){const pv=(pl.pavs||[]).find(v=>v.id===fl.pav);fl.img=await achata(pl,pv,fl.sis)}
 /* a legenda do documento usa a mesma foto que a planta mostra */const cat=JSON.parse(JSON.stringify(UI.cat));const sy=Object.assign({},UI.sym);Object.keys(UI.foto||{}).forEach(t=>{if(cat.products[t]){sy['f_'+t]=UI.foto[t];if(!cat.products[t].rack)cat.products[t].sym='f_'+t}});
 const f=await window.GERADOR_TAAG.gerar(job,{catalogo:cat,simbolos:sy});return f&&f.blob?f:{nome:job.numero+'_Proposta_2026.pptx',blob:f}}
PL.gerarDoc=gerarDoc;
function liga(){const A_=window.NPARQ;if(!A_||!A_.DOCS||!A_.G)return false;if(!A_.DOCS.find(d=>d.id==='proposta2026'))A_.DOCS.unshift({id:'proposta2026',nome:'Proposta comercial (modelo TAAG 2026)',ext:'pptx',g:'Cliente',
  d:'O documento completo do modelo Proposta Taag 2026: plantas desenhadas (áreas, produtos e marcações), escopos, opções A/B/C, quadro de investimento e lista de equipamentos por opção, contrato e anexos. Só nome genérico.',cli:true,tipos:['sistema','upgrade','adicional']});
 A_.G.proposta2026=gerarDoc;return true}
if(!liga()){let n=0;const iv=setInterval(()=>{if(liga()||++n>40)clearInterval(iv)},250)}
})();
