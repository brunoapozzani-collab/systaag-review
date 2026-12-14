/* =====================================================================================================
   v306 · KIT NA SOLUÇÃO · PLANTA ≠ KIT · MARGEM QUE ACOMPANHA A TELA (Bruno, 14/12/2026)
   Pedido: "the products that are decided in the planta not necessarily will be the products chosen for the actual proposal …
   the proposal has the type of product and the quantity, the actual product is chosen later … it should decide the product
   for the person creating the proposal … the proposal should have the ability to choose what type of kit should be in that
   solution … if they want to choose whatever product they should be able to do that … two dropdowns (solução + marca) …
   the miscelânea needs to go with the user".
   Respostas do Bruno (14/12/2026):
     · quem escolhe o modelo de cada linha que veio da planta: O KIT (a pessoa escolhe o kit da solução e ele preenche os
       modelos; qualquer produto pode ser trocado depois);
     · planta × kit com quantidade diferente: VALE A PLANTA, e a pessoa é AVISADA com os dois números;
     · as duas listas (Solução + Marca) FILTRAM a busca de produto; as bolhas saem (v234-nova-proposta.js › addProduto).
   Como liga ao que já existe (nenhum motor novo, nenhum preço novo):
     · A.npKitNoBloco(proposta, sistema, kit): em cada sistema da proposta há a lista "Kit desta solução" (os kits da Base ›
       Kits). Escolher um kit:
         – linha que veio da planta (planta_tipo): o MODELO passa a ser o do kit; a QUANTIDADE continua a da planta;
         – tipo com mais de um modelo no kit (cinema: 3 LCR + 4 surround para o mesmo símbolo "caixa"): as linhas seguem a
           ordem do kit até a quantidade de cada uma; o que sobrar da planta vai para a última, o que faltar sai das últimas;
         – o que o kit traz e a planta não conta (receiver, amplificador, cabos, condicionador…): entra com a quantidade do kit;
         – tipo que a planta conta mas não foi colocado nela (ex.: o subwoofer do kit, sem símbolo na planta): fica o do kit,
           avisado como "não está na planta";
         – tipo da planta que o kit não tem: continua com o produto padrão do tipo (v277), avisado;
         – sistema sem planta (ambiente criado à mão): o kit entra inteiro, com as quantidades dele.
       Preço e custo de cada linha = catálogo (Base › Produtos), como A.npUsarKit e A.npTrocarLinha.
     · trocar de kit troca só as linhas do kit (marca do_kit); produto acrescentado à mão fica.
     · o aviso "planta ≠ kit" é calculado na tela a partir do que está gravado no sistema (planta_qtd, gravado pela
       sincronia da planta; kit_qtd, gravado ao escolher o kit) — tipo · na planta · no kit · na proposta.
     · a planta continua mandando depois (v277 › sincroniza): símbolo novo num sistema com kit entra com o modelo do kit.
   Margem e miscelâneas: o quadro escuro já era "sticky", mas o <main> tem overflow-y:auto sem ser quem rola (quem rola é a
   página) — o quadro ficava preso ao <main> e subia com a tela. Agora, na proposta, o <main> só corta para os lados (clip).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v306)return;window.__v306=true;
if(typeof S==='undefined'||!S.db||!window.NP)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=v=>E(JSON.stringify(v));
const N0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const prod=id=>T(()=>get('produtos',id),null);
const vendida=p=>!!p&&(['vendida','em_obra','concluida'].includes(p.estado)||!!p.vendida_em);
const K=window.KITSOL={};

/* ───── símbolo da planta ← produto do kit (pelo tipo genérico da carga de categorias, v233) ─────
   A Categoria comercial não entra: as caixas dos kits de cinema estão em "Som ambiente" na Base, e num kit de cinema são as
   caixas do cinema. Quem decide é o SISTEMA do bloco + o tipo do produto. */
const POR_SIS={
 cinema:[['cx_front',/caixa embutida|lcr|caixa de gabinete|caixa hi-fi/],['sub',/^subwoofer/]],
 som:[['cx_ext',/caixa externa/],['cx_int',/caixa embutida/]],
 proj:[['tela',/tela de projecao/],['lift',/^lift/],['suporte',/suporte de tv/]],
 flap:[['flap',/flap/]],
 luz:[['kp44',/teclado \(keypad\)/],['kp42',/teclado \(keypad\)/],['kpb',/teclado \(keypad\)/],['sensor',/^sensor/],['quadro',/quadro de automacao/]],
 rede:[['ap',/ponto de acesso/],['rack',/^rack/]],
 cam:[['cam_int',/^camera/],['cam_ext',/^camera/]],
 integ:[['controle',/controle remoto/]]};
/* quando o mesmo tipo genérico serve a mais de um símbolo, o nome do produto decide */
const PELO_NOME={kp44:/4\s*x\s*4/i,kp42:/4\s*x\s*2/i,kpb:/bot[aã]o|bianni/i,cam_ext:/bullet|extern|outdoor|turret/i,cam_int:/dome|intern|indoor|flex/i,quadro:/veneziana|enclosure|quadro/i};
const ROT={cx_front:'Caixa acústica (cinema)',sub:'Subwoofer',cx_int:'Caixa acústica interna',cx_ext:'Caixa acústica externa',tela:'Tela de projeção',lift:'Lift para projetor',
 suporte:'Suporte',flap:'Flap de TV',kp44:'Keypad 4×4',kp42:'Keypad 4×2',kpb:'Keypad de botões',sensor:'Sensor',quadro:'Quadro de automação',ap:'Access point',rack:'Rack',
 cam_int:'Câmera interna',cam_ext:'Câmera externa',controle:'Controle de mão'};
const rot=t=>ROT[t]||T(()=>PLANTANP.rot(t),t);K.rot=rot;
const sisDe=b=>b&&b.planta_key?String(b.planta_key).split('|')[0]:null;
function tipoDoProduto(x,sis,presentes){if(!x||!sis||!POR_SIS[sis])return null;const tg=nz(x.tipo_generico);if(!tg)return null;
 const cs=POR_SIS[sis].filter(r=>r[1].test(tg)).map(r=>r[0]);if(!cs.length)return null;if(cs.length===1){const t=cs[0];
  /* o "kit de instalação do quadro" é acessório do quadro, não é o quadro */
  if(t==='quadro'&&/kit de instala|kit qd/i.test(x.nome||''))return null;return t}
 const pn=cs.filter(t=>PELO_NOME[t]&&PELO_NOME[t].test(x.nome||''));if(pn.length)return pn[0];
 const pp=cs.filter(t=>presentes&&presentes[t]);return pp.length===1?pp[0]:null}
K.tipoDoProduto=tipoDoProduto;

const kitDe=id=>T(()=>NP.kits().find(k=>k.id===id),null);
const linha=(p,x,qtd,extra)=>Object.assign({id:uid('ln'),produto_id:x.id,qtd:+qtd||0,preco_unit:x.preco,custo_unit:x.custo,misc:0,ocultar:false,numero_proposta:p.numero,preco:x.preco},extra||{});
const poe=(l,x)=>{l.produto_id=x.id;l.preco_unit=x.preco;l.preco=x.preco;l.custo_unit=x.custo};
/* a planta manda no total: segue a ordem do kit até a quantidade de cada modelo; o resto vai para o último */
function divide(ms,n){let resto=n;const out=[];ms.forEach((m,i)=>{const q=i===ms.length-1?resto:Math.min(m.q,resto);resto-=q;if(q>0)out.push({x:m.x,qtd:q})});return out}
/* o que o kit traz para um sistema: por tipo da planta (se o bloco é de planta) e o resto */
function leKit(k,b,presentes){const sis=sisDe(b);const porTipo={},extras=[];(k.itens||[]).forEach(i=>{const x=prod(i.produto_id);if(!x)return;const t=sis?tipoDoProduto(x,sis,presentes):null;
  if(t)(porTipo[t]=porTipo[t]||[]).push({x,q:+i.qtd||1});else extras.push({x,q:+i.qtd||1})});return {porTipo,extras}}
const naPlanta=b=>{const o={};(b.itens||[]).forEach(l=>{if(l.planta_tipo)o[l.planta_tipo]=(o[l.planta_tipo]||0)+(+l.qtd||0)});
 if(b.planta_qtd)Object.keys(o).forEach(t=>{if(b.planta_qtd[t]!=null)o[t]=+b.planta_qtd[t]});return o};

/* ───── escolher (ou tirar) o kit de um sistema da proposta ───── */
A.npKitNoBloco=function(pr,bid,kid){
 const p=get('propostas',pr);if(!p)throw new RuleError('Proposta não encontrada.');
 if(vendida(p))throw new RuleError('Proposta vendida: a composição muda por substituição (preço mantido) ou Ret/Troc.');
 const b=blocosDe(p).find(x=>x.id===bid);if(!b)throw new RuleError('Sistema não encontrado.');
 const k=kid?kitDe(kid):null;if(kid&&!k)throw new RuleError('Kit não encontrado na Base.');
 if(k){const falta=(k.itens||[]).filter(i=>!prod(i.produto_id));
  if(falta.length)throw new RuleError('Este kit tem '+falta.length+' produto(s) que não estão mais na Base ('+falta.map(i=>i.nome||i.produto_id).slice(0,3).join(', ')+'). Corrija o kit em Base › Kits.')}
 b.itens=b.itens||[];
 /* 1 · saem as linhas do kit anterior (as da planta ficam: só trocam de modelo). Sistema antigo, criado antes da marca do_kit:
        as linhas do kit são as dos produtos do kit anterior. */
 const ant=b.kit_id?kitDe(b.kit_id):null;const marcado=b.itens.some(l=>l.do_kit);const idsAnt=new Set(ant&&!marcado?(ant.itens||[]).map(i=>i.produto_id):[]);
 b.itens=b.itens.filter(l=>l.planta_tipo||!(l.do_kit||idsAnt.has(l.produto_id)));
 const N=naPlanta(b);
 if(!k){b.itens.forEach(l=>{delete l.do_kit});delete b.kit;delete b.kit_id;delete b.kit_qtd;
  syncItens(p);T(()=>blocoEfetivo(b));put('propostas',p,'sem kit em '+b.nome);return}
 const {porTipo,extras}=leKit(k,b,N);const kq={};
 Object.keys(porTipo).forEach(t=>{const ms=porTipo[t];kq[t]=ms.reduce((a,m)=>a+m.q,0);const n=N[t]||0;
  if(!n){ms.forEach(m=>b.itens.push(linha(p,m.x,m.q,{do_kit:k.id,fora_planta:t})));return}   /* a planta não tem este tipo: fica o do kit, avisado */
  const d=divide(ms,n);const ls=b.itens.filter(l=>l.planta_tipo===t);let ult=ls[ls.length-1];
  d.forEach((m,i)=>{let l=ls[i];if(!l){l=linha(p,m.x,0,{planta_tipo:t});b.itens.splice(b.itens.indexOf(ult)+1,0,l);ult=l}poe(l,m.x);l.qtd=m.qtd;l.do_kit=k.id});
  const sobra=ls.slice(d.length);if(sobra.length)b.itens=b.itens.filter(l=>!sobra.includes(l))});
 /* tipo da planta que o kit não tem: continua como está (produto padrão ou o que a pessoa escolheu), sem a marca do kit */
 b.itens.forEach(l=>{if(l.planta_tipo&&!porTipo[l.planta_tipo])delete l.do_kit});
 extras.forEach(m=>b.itens.push(linha(p,m.x,m.q,{do_kit:k.id})));
 b.kit=k.grupo+' · '+k.nome;b.kit_id=k.id;b.kit_qtd=kq;
 syncItens(p);T(()=>blocoEfetivo(b));put('propostas',p,'kit '+k.nome+' em '+b.nome)};

/* a planta ganhou um tipo novo num sistema que já tem kit (chamado por v277 › sincroniza): entra com os modelos do kit */
K.novoTipo=function(p,b,t,n){const k=kitDe(b.kit_id);if(!k)return false;
 const fora=(b.itens||[]).filter(l=>l.fora_planta===t);
 if(fora.length){fora.forEach(l=>{l.planta_tipo=t;delete l.fora_planta});PLANTANP.reparte(b,fora,n);if(fora.length===1)fora[0].qtd=n;return true}
 const pres=naPlanta(b);pres[t]=n;const ms=leKit(k,b,pres).porTipo[t];if(!ms||!ms.length)return false;
 divide(ms,n).forEach(m=>b.itens.push(linha(p,m.x,m.qtd,{planta_tipo:t,do_kit:k.id})));
 b.kit_qtd=b.kit_qtd||{};b.kit_qtd[t]=ms.reduce((a,m)=>a+m.q,0);return true};

/* a quantidade de um tipo mudou na planta, num sistema com kit: reparte de novo pelos modelos do kit (3 LCR + o resto surround).
   Só quando as linhas do tipo ainda são modelos do kit — se a pessoa trocou o modelo, a escolha dela fica (v277 › reparte). */
K.redivide=function(p,b,t,n){const k=kitDe(b.kit_id);if(!k)return false;const pres=naPlanta(b);pres[t]=n;const ms=leKit(k,b,pres).porTipo[t];if(!ms||ms.length<2)return false;
 const ls=(b.itens||[]).filter(l=>l.planta_tipo===t);const ids=ms.map(m=>m.x.id);if(!ls.length||ls.some(l=>!ids.includes(l.produto_id)))return false;
 const d=divide(ms,n);let ult=ls[ls.length-1];
 d.forEach(m=>{let l=ls.find(z=>z.produto_id===m.x.id);if(!l){l=linha(p,m.x,0,{planta_tipo:t,do_kit:k.id});b.itens.splice(b.itens.indexOf(ult)+1,0,l);ult=l}l.qtd=m.qtd});
 const fica=d.map(m=>m.x.id);b.itens=b.itens.filter(l=>l.planta_tipo!==t||fica.includes(l.produto_id));
 /* a ordem das linhas do tipo = a ordem do kit */
 const pos=b.itens.map((l,i)=>l.planta_tipo===t?i:-1).filter(i=>i>=0);const ord=pos.map(i=>b.itens[i]).sort((x,y)=>ids.indexOf(x.produto_id)-ids.indexOf(y.produto_id));pos.forEach((i,j)=>{b.itens[i]=ord[j]});return true};

/* ───── planta × kit: o que não bate (tipo · na planta · no kit · na proposta) ───── */
function confere(b){if(!b||!b.kit_id||!b.kit_qtd)return {linhas:[],semKit:[]};const N=naPlanta(b);const prop={};
 (b.itens||[]).forEach(l=>{const t=l.planta_tipo||l.fora_planta;if(t)prop[t]=(prop[t]||0)+(+l.qtd||0)});
 const linhas=[];Object.keys(b.kit_qtd).forEach(t=>{const n=N[t]||0,q=+b.kit_qtd[t]||0;if(n!==q)linhas.push({t,planta:n,kit:q,prop:prop[t]||0,fora:!n&&(b.itens||[]).some(l=>l.fora_planta===t)})});
 const semKit=Object.keys(N).filter(t=>b.kit_qtd[t]==null&&N[t]>0);return {linhas,semKit}}
K.confere=confere;
K.selo=function(b){if(!b||!b.kit_id||!b.planta_key)return '';const c=confere(b);
 return c.linhas.length?' · <span class="chipc warn">⚠ planta ≠ kit</span>':' · <span class="chipc ok">planta = kit ✓</span>'};
K.tag=function(l){if(l.planta_tipo)return ` <span class="chipc k306-pl" title="A quantidade desta linha vem da planta">📐 planta · ${E(rot(l.planta_tipo))}</span>`;
 if(l.fora_planta)return ` <span class="chipc warn" title="O kit traz este produto, mas não há símbolo dele na planta">do kit · não está na planta</span>`;
 if(l.do_kit)return ` <span class="chipc k306-kit">do kit</span>`;return ''};

/* ───── o topo de cada sistema: "Kit desta solução" + o aviso ───── */
const FAM_SIS={cinema:'ht',som:'som',luz:'ilum',rede:'rede',cam:'cam'};
function famDoBloco(b){const s=sisDe(b);if(s&&FAM_SIS[s])return FAM_SIS[s];const k=b.kit_id?kitDe(b.kit_id):null;if(k)return NP.famDoKit(k);
 const f=NP.FAMILIAS.find(f=>f.re.test((b.kit||'')+' '+(b.nome||'')));return f?f.id:null}
function opcoes(b){const fam=famDoBloco(b);const ks=NP.kits().slice().sort((a,c)=>String(a.grupo+' '+a.nome).localeCompare(String(c.grupo+' '+c.nome),'pt-BR',{numeric:true}));
 const grupos=new Map();ks.forEach(k=>{if(!grupos.has(k.grupo))grupos.set(k.grupo,[]);grupos.get(k.grupo).push(k)});
 const ord=[...grupos.keys()].sort((a,c)=>{const fa=NP.famDoKit({grupo:a})===fam?0:1,fc=NP.famDoKit({grupo:c})===fam?0:1;return fa-fc||a.localeCompare(c,'pt-BR',{numeric:true})});
 return ord.map(g=>`<optgroup label="${E(g)}">${grupos.get(g).map(k=>`<option value="${E(k.id)}"${b.kit_id===k.id?' selected':''}>${E(k.nome)} · ${N0((k.itens||[]).length)} produto(s)</option>`).join('')}</optgroup>`).join('')}
K.troca=function(pid,bid,kid,sel){const p=T(()=>get('propostas',pid),null);const b=p&&T(()=>blocosDe(p).find(x=>x.id===bid),null);if(!b)return;
 const atual=b.kit_id||'';if(kid===atual)return;
 const ant=atual?kitDe(atual):null;const marcado=(b.itens||[]).some(l=>l.do_kit);const idsAnt=new Set(ant&&!marcado?(ant.itens||[]).map(i=>i.produto_id):[]);
 const saem=(b.itens||[]).filter(l=>!l.planta_tipo&&(l.do_kit||idsAnt.has(l.produto_id)));const comMisc=saem.filter(l=>+l.misc>0).length;
 const k=kid?kitDe(kid):null;const faz=()=>{NP.fecha();run(()=>A.npKitNoBloco(pid,bid,kid),k?'Kit '+k.nome+' em '+b.nome:'Sistema sem kit')};
 if(!saem.length)return faz();
 /* confirmação na própria tela (a lista é um <select>: a confirmação padrão do sistema só existe para cliques) */
 K._faz=faz;K._nao=()=>{NP.fecha();if(sel&&document.contains(sel))sel.value=atual;else T(()=>render())};
 NP.modal(`<h2>${kid?'Trocar o kit':'Tirar o kit'} de ${E(b.nome)}?</h2>
 <p style="font-size:13.5px;color:#334155"><b>${N0(saem.length)}</b> produto(s) do kit atual saem${comMisc?` (<b>${N0(comMisc)}</b> com miscelânea na linha)`:''}${k?` e entram os de <b>${E(k.nome)}</b>`:''}.</p>
 <p style="font-size:13px;color:#64748b">O que veio da planta continua, com a mesma quantidade. O que foi acrescentado à mão também fica.</p>
 <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn2" onclick="KITSOL._nao()">Cancelar</button><button class="btn2 pri" data-k306-ok onclick="KITSOL._faz()">${kid?'Trocar o kit':'Tirar o kit'}</button></div>`);
 T(()=>{const ov=document.getElementById('np-ov');ov.onclick=e=>{if(e.target===ov)K._nao()}})};
K.topo=function(p,b,vd){css();const temPlanta=!!b.planta_key&&(b.itens||[]).some(l=>l.planta_tipo);const c=confere(b);
 const sel=vd?'':`<div class="k306-kit-row"><label for="k306-${E(b.id)}"><b>Kit desta solução</b><span>${temPlanta?'o kit escolhe os modelos · a quantidade é a da planta':'o kit entra com os produtos e as quantidades dele'}</span></label>
 <select id="k306-${E(b.id)}" class="in k306-sel" onchange="KITSOL.troca(${J(p.id)},${J(b.id)},this.value,this)"><option value="">${b.kit_id?'— tirar o kit —':'— escolher o kit —'}</option>${opcoes(b)}</select></div>`;
 const av=c.linhas.length?`<div class="k306-av" data-k306-aviso><div class="k306-av-t">⚠ Planta e kit não batem — <b>vale a planta</b></div>
 <table><thead><tr><th>Tipo</th><th class="r">Na planta</th><th class="r">No kit</th><th class="r">Na proposta</th></tr></thead><tbody>${c.linhas.map(x=>`<tr><td>${E(rot(x.t))}</td><td class="r"><b>${N0(x.planta)}</b></td><td class="r">${N0(x.kit)}</td><td class="r"><b>${N0(x.prop)}</b>${x.fora?' <small>do kit — não está na planta</small>':''}</td></tr>`).join('')}</tbody></table>
 <div class="k306-av-s">${c.linhas.some(x=>x.fora)?'Tipo que não está na planta: ficou a quantidade do kit — coloque o símbolo na planta ou ajuste a quantidade na linha. ':''}Para mudar a quantidade, mude a planta (passo Plantas).</div></div>`:'';
 const sk=c.semKit.length?`<div class="k306-nota">Este kit não tem: ${c.semKit.map(t=>E(rot(t))).join(', ')} — ${c.semKit.length>1?'ficaram':'ficou'} com o produto padrão. Use “trocar” na linha para escolher outro.</div>`:'';
 return sel+av+sk};

let cssOk=false;function css(){if(cssOk||document.getElementById('k306-css'))return;cssOk=true;const s=document.createElement('style');s.id='k306-css';s.textContent=`
.np .k306-kit-row{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:#f8fafc;border:1px solid #e2e8f0;border-radius:12px;padding:10px 12px;margin-bottom:10px}
.np .k306-kit-row label{display:flex;flex-direction:column;margin:0;flex:1 1 220px;min-width:0}.np .k306-kit-row label b{font-size:13.5px}.np .k306-kit-row label span{font-size:11.5px;color:#64748b}
.np select.in.k306-sel{flex:1 1 280px;max-width:420px;height:36px;font-size:13px;padding:4px 8px;background:#fff}
.np .k306-av{background:#fffbeb;border:1px solid #fcd34d;border-radius:12px;padding:10px 12px;margin-bottom:10px;color:#78350f}
.np .k306-av-t{font-size:13.5px;margin-bottom:6px}.np .k306-av table{width:100%;border-collapse:collapse;font-size:12.5px}
.np .k306-av th{text-align:left;font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#92400e;padding:3px 6px;border-bottom:1px solid #fde68a}
.np .k306-av td{padding:4px 6px;border-bottom:1px solid #fef3c7}.np .k306-av .r{text-align:right;white-space:nowrap}.np .k306-av td.r{font-family:'JetBrains Mono',ui-monospace,monospace}
.np .k306-av small{font-family:inherit;color:#92400e}.np .k306-av-s{font-size:11.5px;margin-top:6px;color:#92400e}
.np .k306-nota{font-size:12px;color:#475569;background:#f1f5f9;border-radius:10px;padding:7px 10px;margin-bottom:10px}
.np .chipc.k306-pl{background:#ecfeff;color:#155e75}.np .chipc.k306-kit{background:#f1f5f9;color:#475569}
/* a margem acompanha a rolagem: na proposta o <main> só corta para os lados (não vira a "janela" do sticky) */
@media (min-width:1101px){
 #main:has(.np .meter){overflow-x:clip;overflow-y:visible}
 .np aside.meter{position:sticky;top:var(--k306-top,72px);max-height:calc(100vh - var(--k306-top,72px) - 12px);overflow-y:auto;overscroll-behavior:contain;scrollbar-width:thin}
}`;document.head.appendChild(s);mede()}
/* a altura da barra de cima (fixa) decide onde o quadro para */
function mede(){T(()=>{const els=[...document.querySelectorAll('header,.topbar,.navbar,#topbar,nav')].filter(e=>{const c=getComputedStyle(e);const r=e.getBoundingClientRect();return (c.position==='fixed'||c.position==='sticky')&&r.top<=1&&r.width>innerWidth*0.5&&r.height>20&&r.height<140});
 const h=els.reduce((a,e)=>Math.max(a,e.getBoundingClientRect().bottom),0);document.documentElement.style.setProperty('--k306-top',Math.round((h||60)+12)+'px')})}
css();addEventListener('resize',mede);
})();
