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
if(window.__v306kit)return;window.__v306kit=true;/* nome próprio: outra camada do mesmo dia também era "v306" */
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
const CX=/caixa embutida|lcr|caixa de gabinete|caixa hi-fi/;
const POR_SIS={
 cinema:[['cx_front',CX],['cx_emb',CX],['cx_ang',CX],['sub',/^subwoofer/],['sub2',/^subwoofer/],['receiver',/receiver/],['soundbar',/soundbar/]],
 som:[['cx_int',/caixa embutida/],['cx_ext',/caixa externa/],['cx_jardim',/caixa externa/],['cx_pedra',/caixa externa/],['cx_semfio',/caixa sem fio/],['amp',/amplificador/]],
 hifi:[['hf_floor',/caixa hi-fi/],['hf_amp',/amplificador/]],
 proj:[['tela',/tela de projecao/],['lift',/^lift/],['suporte',/suporte de tv/]],
 tv:[['lift_tv',/^lift/]],
 flap:[['flap',/flap/]],
 luz:[['kp44',/teclado \(keypad\)/],['kp42',/teclado \(keypad\)/],['kpb',/teclado \(keypad\)/],['sensor',/^sensor/],['quadro',/quadro de automacao/]],
 rede:[['ap',/ponto de acesso/],['rack',/^rack/],['switch',/switch/]],
 cam:[['cam_int',/^camera/],['cam_ext',/^camera/]],
 integ:[['controle',/controle remoto/],['host',/central de automacao/],['rack_i',/^rack/]]};
/* quando o mesmo tipo genérico serve a mais de um símbolo, o nome do produto decide */
const PELO_NOME={kp44:/4\s*x\s*4/i,kp42:/4\s*x\s*2/i,kpb:/bot[aã]o|bianni/i,cam_ext:/bullet|extern|outdoor|turret/i,cam_int:/dome|intern|indoor|flex/i,
 cx_emb:/lcr/i,cx_ang:/ic\s?a\s?\d|angul/i,cx_jardim:/jardim|garden|patio/i,cx_pedra:/pedra|rock/i};
const ROT={cx_front:'Caixa acústica (cinema)',cx_emb:'Caixa frontal embutida',cx_ang:'Caixa embutida angulada',sub:'Subwoofer',sub2:'Duplo subwoofer',receiver:'Receiver',soundbar:'Soundbar',
 cx_int:'Caixa acústica interna',cx_ext:'Caixa acústica externa',cx_jardim:'Caixa de jardim',cx_pedra:'Caixa tipo pedra',cx_semfio:'Caixa sem fio',amp:'Amplificador',
 hf_floor:'Caixa floorstanding',hf_amp:'Streamer amplifier',tela:'Tela de projeção',lift:'Lift para projetor',lift_tv:'Lift de TV',
 suporte:'Suporte',flap:'Flap de TV',kp44:'Keypad 4×4',kp42:'Keypad 4×2',kpb:'Keypad de botões',sensor:'Sensor',quadro:'Quadro de automação',ap:'Access point',rack:'Rack',switch:'Switch de rede',
 cam_int:'Câmera interna',cam_ext:'Câmera externa',controle:'Controle de mão',host:'Host de controle',rack_i:'Rack de equipamentos'};
const rot=t=>ROT[t]||T(()=>PLANTANP.rot(t),t);K.rot=rot;
const sisDe=b=>b&&b.planta_key?String(b.planta_key).split('|')[0]:null;
/* candidatos de um produto num sistema; e a escolha: 1) o nome diz; 2) dos tipos que estão na planta, o genérico (sem regra de
   nome); 3) dos que estão na planta, o que nenhum outro produto do kit pega pelo nome; 4) o único que está na planta. */
function candidatos(x,sis){if(!x||!sis||!POR_SIS[sis])return [];const tg=nz(x.tipo_generico);if(!tg)return [];
 const cs=POR_SIS[sis].filter(r=>r[1].test(tg)).map(r=>r[0]);
 /* o "kit de instalação do quadro" é acessório do quadro, não é o quadro */
 return cs.filter(t=>!(t==='quadro'&&/kit de instala|kit qd/i.test(x.nome||'')))}
const peloNome=(x,cs)=>cs.filter(t=>PELO_NOME[t]&&PELO_NOME[t].test(x.nome||''));
function tipoDoProduto(x,sis,presentes,pegos){const cs=candidatos(x,sis);if(!cs.length)return null;if(cs.length===1)return cs[0];
 const pn=peloNome(x,cs);const pp=cs.filter(t=>presentes&&presentes[t]);const gen=cs.find(t=>!PELO_NOME[t])||null;
 if(!pp.length)return pn[0]||gen||null;                       /* nada disso na planta: fica com o tipo que o nome diz (ou o genérico) */
 if(pp.length===1){const t=pp[0];if(!PELO_NOME[t])return t;   /* a planta só tem o símbolo genérico ("caixa"): ele leva todos os modelos */
  if(pn.includes(t))return t;return pn[0]||gen||t}            /* a planta só tem um símbolo específico: só o modelo dele entra nele */
 const np=pn.filter(t=>pp.includes(t));if(np.length)return np[0];if(pn.length)return pn[0];
 const g=pp.filter(t=>!PELO_NOME[t]);if(g.length)return g[0];const livre=pp.filter(t=>!(pegos&&pegos[t]));return livre[0]||pp[0]}
K.tipoDoProduto=tipoDoProduto;

const kitDe=id=>T(()=>NP.kits().find(k=>k.id===id),null);
const linha=(p,x,qtd,extra)=>Object.assign({id:uid('ln'),produto_id:x.id,qtd:+qtd||0,preco_unit:x.preco,custo_unit:x.custo,misc:0,ocultar:false,numero_proposta:p.numero,preco:x.preco},extra||{});
const poe=(l,x)=>{l.produto_id=x.id;l.preco_unit=x.preco;l.preco=x.preco;l.custo_unit=x.custo};
/* a planta manda no total: segue a ordem do kit até a quantidade de cada modelo; o resto vai para o último */
function divide(ms,n){let resto=n;const out=[];ms.forEach((m,i)=>{const q=i===ms.length-1?resto:Math.min(m.q,resto);resto-=q;if(q>0)out.push({x:m.x,qtd:q})});return out}
/* o que o kit traz para um sistema: por tipo da planta (se o bloco é de planta) e o resto */
function leKit(k,b,presentes){const sis=sisDe(b);const porTipo={},extras=[];const its=(k.itens||[]).map(i=>({x:prod(i.produto_id),q:+i.qtd||1})).filter(i=>i.x);
 const pegos={};if(sis)its.forEach(i=>peloNome(i.x,candidatos(i.x,sis)).forEach(t=>pegos[t]=1));
 its.forEach(i=>{const t=sis?tipoDoProduto(i.x,sis,presentes,pegos):null;if(t)(porTipo[t]=porTipo[t]||[]).push({x:i.x,q:i.q});else extras.push({x:i.x,q:i.q})});return {porTipo,extras}}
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
  if(!n){ms.forEach(m=>b.itens.push(linha(p,m.x,m.q,{do_kit:k.id,fora_planta:t})));return}   /* a planta não tem este tipo: fica o do kit, com a quantidade dele */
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
/* 14/12 (noite): o Bruno não quis faixa de aviso nem selo — "it is supposed to be something natural … the kit is a help".
   No lugar: uma linha discreta no fim do sistema, "Comparado ao kit …", que só informa (K.rodape). */
K.selo=function(){return ''};
K.tag=function(l){if(l.planta_tipo)return ` <span class="chipc k306-pl" title="A quantidade desta linha vem da planta">📐 da planta · ${E(rot(l.planta_tipo))}</span>`;
 if(l.do_kit)return ` <span class="chipc k306-kit">do kit</span>`;return ''};
const idsDoKit=k=>new Set((k.itens||[]).map(i=>i.produto_id));
K.compara=function(b){const k=b&&b.kit_id?kitDe(b.kit_id):null;if(!k)return null;const N=naPlanta(b);const {porTipo,extras}=leKit(k,b,N);const ids=idsDoKit(k);const c=[];
 Object.keys(N).forEach(t=>{if(!(N[t]>0))return;const q=(porTipo[t]||[]).reduce((a,m)=>a+m.q,0);const d=N[t]-q;if(d)c.push((d>0?'+':'−')+N0(Math.abs(d))+' '+rot(t).toLowerCase())});
 const L=b.itens||[];const tr=L.filter(l=>l.do_kit&&!ids.has(l.produto_id)).length;if(tr)c.push(N0(tr)+(tr>1?' modelos trocados':' modelo trocado'));
 const mao=L.filter(l=>!l.do_kit&&!l.planta_tipo).length;if(mao)c.push('+'+N0(mao)+(mao>1?' produtos acrescentados':' produto acrescentado'));
 const esperados=extras.length+Object.keys(porTipo).filter(t=>!(N[t]>0)).reduce((a,t)=>a+porTipo[t].length,0);const tem=L.filter(l=>l.do_kit&&!l.planta_tipo).length;
 if(tem<esperados)c.push('−'+N0(esperados-tem)+(esperados-tem>1?' produtos do kit retirados':' produto do kit retirado'));
 return {kit:k,dif:c}};
K.rodape=function(p,b){const c=K.compara(b);if(!c)return '';
 return `<div class="k306-cmp" data-k306-cmp>Comparado ao kit ${E(c.kit.nome)}: ${c.dif.length?c.dif.map(x=>`<i>${E(x)}</i>`).join(''):'<i class="eq">igual ao kit ✓</i>'}</div>`};
/* o que o kit acrescenta além da planta fica dobrado ("O kit também traz") — só em sistema que tem linha da planta */
K.dobra=function(b){if(!b||!b.kit_id)return null;const L=b.itens||[];if(!L.some(l=>l.planta_tipo))return null;const ex=L.filter(l=>l.do_kit&&!l.planta_tipo);if(!ex.length)return null;
 const pri=L.filter(l=>!ex.includes(l));const tot=ex.reduce((a,l)=>a+(+l.qtd||0)*(+l.preco_unit||0)+(+l.misc||0),0);const nomes=ex.map(l=>String((prod(l.produto_id)||{}).nome||'').split(' — ')[0]);
 return {pri,ex,linha:ab=>`<tr class="k306-dobra" data-k306-dobra role="button" tabindex="0" aria-expanded="${ab?'true':'false'}" onclick="NP.toggle('kx:${E(b.id)}')"><td colspan="3"><b>O kit também traz</b> <span>${E(nomes.slice(0,2).join(', '))}${nomes.length>2?' e mais '+N0(nomes.length-2):''}</span></td><td class="r mono" style="white-space:nowrap">R$ ${N0(tot)} ${ab?'▾':'›'}</td></tr>`}};
/* v310 — o cabeçalho do sistema diz o que veio da planta: "📐 8 caixas · 2 subwoofers" */
K.cabec=function(b){if(!b||!b.planta_key)return '';const N=naPlanta(b);const ts=Object.keys(N).filter(t=>N[t]>0);if(!ts.length)return '';
 return '📐 '+ts.map(t=>N0(N[t])+' '+E(rot(t).toLowerCase())).join(' · ')+(b.kit?' · kit '+E(String(b.kit).split(' · ').pop()):'')};
/* os produtos de um tipo da planta (o critério do símbolo, v277 › ALVO: Categoria comercial + tipo genérico), mais usados primeiro */
K.doTipo=function(t){const al=T(()=>PLANTANP.ALVO[t],null);if(!al)return [];return T(()=>NP.catalogoTodo(),[]).filter(x=>al[0].test(nz(x.categoria_comercial))&&al[1].test(nz(x.tipo_generico)))};
K.semProduto=function(p){const o=[];T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(l=>{if(!l.produto_id&&+l.qtd>0)o.push([b.nome,l.planta_tipo?rot(l.planta_tipo):'linha'])}));return o};
/* não dá para enviar com linha sem produto: o cliente receberia um sistema sem preço */
T(()=>{const f=A.enviarAprovacao;if(typeof f!=='function'||f.__v310)return;A.enviarAprovacao=function(pr){const p=get('propostas',pr);const s=p?K.semProduto(p):[];
  if(s.length)throw new RuleError('Falta escolher o produto de '+N0(s.length)+' linha(s) que vieram da planta ('+s.slice(0,3).map(x=>x[1]+' em '+x[0]).join('; ')+(s.length>3?'…':'')+'). Abra Sistemas e escolha o produto, ou comece por um kit.');
  return f.apply(this,arguments)};A.enviarAprovacao.__v310=true});
/* a ponte com o passo anterior: o que veio da planta */
K.faixa=function(p){const bs=T(()=>blocosDe(p),[]).filter(b=>b.planta_key&&(b.itens||[]).some(l=>l.planta_tipo));if(!bs.length)return '';css();
 const eq=bs.reduce((a,b)=>a+(b.itens||[]).reduce((x,l)=>x+(l.planta_tipo?(+l.qtd||0):0),0),0);
 return `<div class="k306-faixa" data-k306-faixa>📐 <span>Da planta: <b>${N0(bs.length)} sistema${bs.length>1?'s':''}</b> · <b>${N0(eq)} equipamento${eq===1?'':'s'}</b></span><a href="#" onclick="NP.go(${J(p.id)},'plan');return false">← voltar à planta</a></div>`};

/* ───── o topo de cada sistema: "Kit desta solução" + o aviso ───── */
const FAM_SIS={cinema:'ht',som:'som',luz:'ilum',rede:'rede',cam:'cam'};
function famDoBloco(b){const s=sisDe(b);if(s&&FAM_SIS[s])return FAM_SIS[s];const k=b.kit_id?kitDe(b.kit_id):null;if(k)return NP.famDoKit(k);
 const f=NP.FAMILIAS.find(f=>f.re.test((b.kit||'')+' '+(b.nome||'')));return f?f.id:null}
function opcoes(b,marca){const fam=famDoBloco(b);const ks=NP.kits().slice().sort((a,c)=>String(a.grupo+' '+a.nome).localeCompare(String(c.grupo+' '+c.nome),'pt-BR',{numeric:true}));
 const grupos=new Map();ks.forEach(k=>{if(!grupos.has(k.grupo))grupos.set(k.grupo,[]);grupos.get(k.grupo).push(k)});
 const ord=[...grupos.keys()].sort((a,c)=>{const fa=NP.famDoKit({grupo:a})===fam?0:1,fc=NP.famDoKit({grupo:c})===fam?0:1;return fa-fc||a.localeCompare(c,'pt-BR',{numeric:true})});
 return ord.map(g=>`<optgroup label="${E(g)}">${grupos.get(g).map(k=>`<option value="${E(k.id)}"${marca!==false&&b.kit_id===k.id?' selected':''}>${E(k.nome)} · ${N0((k.itens||[]).length)} produto(s)</option>`).join('')}</optgroup>`).join('')}
K.troca=function(pid,bid,kid,sel){const p=T(()=>get('propostas',pid),null);const b=p&&T(()=>blocosDe(p).find(x=>x.id===bid),null);if(!b)return;
 const atual=b.kit_id||'';if(kid===atual)return;
 const ant=atual?kitDe(atual):null;const marcado=(b.itens||[]).some(l=>l.do_kit);const idsAnt=new Set(ant&&!marcado?(ant.itens||[]).map(i=>i.produto_id):[]);
 const saem=(b.itens||[]).filter(l=>!l.planta_tipo&&(l.do_kit||idsAnt.has(l.produto_id)));const comMisc=saem.filter(l=>+l.misc>0).length;
 const k=kid?kitDe(kid):null;const faz=()=>{NP.fecha();run(()=>A.npKitNoBloco(pid,bid,kid),k?'Kit '+k.nome+' em '+b.nome:'Sistema sem kit')};
 if(!saem.length||!comMisc)return faz();   /* v310: só pergunta quando há miscelânea digitada que sairia junto */
 /* confirmação na própria tela (a lista é um <select>: a confirmação padrão do sistema só existe para cliques) */
 K._faz=faz;K._nao=()=>{NP.fecha();T(()=>NP.r())};
 NP.modal(`<h2>${kid?'Trocar o kit':'Tirar o kit'} de ${E(b.nome)}?</h2>
 <p style="font-size:13.5px;color:#334155"><b>${N0(saem.length)}</b> produto(s) do kit atual saem${comMisc?` (<b>${N0(comMisc)}</b> com miscelânea na linha)`:''}${k?` e entram os de <b>${E(k.nome)}</b>`:''}.</p>
 <p style="font-size:13px;color:#64748b">O que veio da planta continua, com a mesma quantidade. O que foi acrescentado à mão também fica.</p>
 <div style="display:flex;gap:8px;justify-content:flex-end;margin-top:14px"><button class="btn2" onclick="KITSOL._nao()">Cancelar</button><button class="btn2 pri" data-k306-ok onclick="KITSOL._faz()">${kid?'Trocar o kit':'Tirar o kit'}</button></div>`);
 T(()=>{const ov=document.getElementById('np-ov');ov.onclick=e=>{if(e.target===ov)K._nao()}})};
/* o formato do kit sai da planta: o grupo de kits cuja quantidade do tipo principal fica mais perto da contada na planta */
const PRINCIPAL={cinema:['cx_front','cx_emb','cx_ang'],som:['cx_int','cx_ext','cx_jardim','cx_pedra','cx_semfio'],luz:['kp44','kp42','kpb'],rede:['ap'],cam:['cam_int','cam_ext']};
function grupoDaPlanta(b){const sis=sisDe(b),fam=famDoBloco(b);if(!sis||!fam||!PRINCIPAL[sis])return null;const N=naPlanta(b);const n=PRINCIPAL[sis].reduce((a,t)=>a+(N[t]||0),0);if(!n)return null;
 const todos={};PRINCIPAL[sis].forEach(t=>todos[t]=1);const gs=new Map();
 NP.kits().forEach(k=>{if(NP.famDoKit(k)!==fam)return;const pt=leKit(k,b,todos).porTipo;const q=PRINCIPAL[sis].reduce((a,t)=>a+(pt[t]||[]).reduce((x,m)=>x+m.q,0),0);if(!q)return;const g=gs.get(k.grupo)||{grupo:k.grupo,q:[],kits:[]};g.q.push(q);g.kits.push(k);gs.set(k.grupo,g)});
 let best=null;gs.forEach(g=>{g.d=Math.min(...g.q.map(q=>Math.abs(q-n)));g.m=Math.min(...g.q);if(!best||g.d<best.d||(g.d===best.d&&g.m<best.m))best=g});return best}
const curto=k=>String(k.nome||'').replace(/^\s*[\d.]+(\s*zonas?)?\s*-\s*/i,'').trim()||k.nome;
K.topo=function(p,b,vd){css();if(vd)return '';const g=grupoDaPlanta(b);
 const bts=g?g.kits.slice().sort((a,c)=>NP.kitValor(a).v-NP.kitValor(c).v).map(k=>`<button class="${b.kit_id===k.id?'on':''}" data-k306-kit="${E(k.id)}" onclick="KITSOL.troca(${J(p.id)},${J(b.id)},${J(b.kit_id===k.id?'':k.id)},null)">${E(curto(k))}</button>`).join(''):'';
 const fora=b.kit_id&&(!g||!g.kits.some(k=>k.id===b.kit_id));
 return `<div class="k306-kits" data-k306-kits><span title="${g?E(g.grupo):''}">Começar por um kit${g?' '+E(String(g.grupo).replace(/^(home\s*(theater|cinema)|som ambiente|ilumina[cç][aã]o|rede(\s*e\s*wi-?fi)?|c[aâ]meras?)\s*/i,'')||g.grupo):''} <em>(opcional)</em>:</span>${bts}
 <select id="k306-${E(b.id)}" aria-label="Kit deste sistema" class="in k306-sel${fora?' on':''}" onchange="KITSOL.troca(${J(p.id)},${J(b.id)},this.value,this)"><option value="">${g?'outro kit…':(b.kit_id?'— tirar o kit —':'escolher o kit…')}</option>${opcoes(b,fora||!g)}</select></div>`};

let cssOk=false;function css(){if(cssOk||document.getElementById('k306-css'))return;cssOk=true;const s=document.createElement('style');s.id='k306-css';s.textContent=`
.np .k306-kits{display:flex;gap:8px;align-items:center;flex-wrap:wrap;font-size:12.5px;color:#64748b;margin-bottom:10px}.np .k306-kits em{font-style:normal;opacity:.75}
.np .k306-kits button{border:1px solid #e2e8f0;background:#f8fafc;border-radius:99px;padding:5px 13px;font-weight:600;font-size:12.5px;color:#0f172a;cursor:pointer}.np .k306-kits button:hover{border-color:#94a3b8}
.np .k306-kits button.on{background:#0f172a;border-color:#0f172a;color:#fff}
.np select.in.k306-sel{height:30px;font-size:12.5px;padding:3px 8px;background:#fff;border-radius:99px;flex:0 0 auto;width:118px;max-width:230px;color:#475569}.np select.in.k306-sel.on{width:auto}.np select.in.k306-sel.on{background:#0f172a;color:#fff;border-color:#0f172a}
.np .k306-cmp{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12px;color:#64748b;margin-top:12px;padding-top:10px;border-top:1px solid #f1f5f9}
.np .k306-cmp i{font-style:normal;background:#f1f5f9;color:#334155;border-radius:99px;padding:2px 9px;font-weight:600}.np .k306-cmp i.eq{background:#dcfce7;color:#166534}
.np .k306-faixa{display:flex;gap:10px;align-items:center;background:#ecfeff;border:1px solid #a5f3fc;border-radius:14px;padding:10px 14px;margin-bottom:12px;color:#155e75;font-size:13px}.np .k306-faixa b{color:#083344}
.np .k306-faixa a{margin-left:auto;color:#0e7490;font-weight:600;text-decoration:none;white-space:nowrap}
.np tr.k306-dobra{cursor:pointer;background:#f8fafc}.np tr.k306-dobra td{padding:9px 8px;font-size:13px}.np tr.k306-dobra span{color:#64748b}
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
