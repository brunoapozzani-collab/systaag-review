/* =====================================================================================================
   v124 · APRENDER FAZENDO — o guia que ensina a história demo pelas mãos de quem aprende (29/10/2026)
   Bruno: "I only learn by doing" — em vez de um botão que monta a história sozinho, um guia ao lado da tela
   diz o próximo clique, mostra onde ele está, explica em uma linha por quê, e confere sozinho quando o passo
   foi feito (lendo o próprio sistema, não a tela). Ninguém clica por ele.
   · dados: window.GUIA_CAPS (v124-guia-data.js) — capítulos → passos {tela, menu, faca, digite, alvo, porque, pronto}
   · progresso: localStorage 'systaag_guia124' (sobrevive ao "Começar do zero", que recarrega a página)
   · o botão "Carregar história demo" sai do Início; no lugar entra "Aprender fazendo"
   ===================================================================================================== */
(function(){
'use strict';
if(window.__V124GUIA)return;window.__V124GUIA=true;
const KEY='systaag_guia124';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const ld=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')||{}}catch(e){return {}}};
const sv=o=>{try{localStorage.setItem(KEY,JSON.stringify(o))}catch(e){}};
let ST=Object.assign({on:false,cap:0,passo:0,min:false,feitos:{}},ld());
/* v337: os capítulos só valem depois de montados na ordem nova (antes disso o número do capítulo apontaria para outro) */
const T0=Date.now();const CAPS=()=>Array.isArray(window.GUIA_CAPS)&&(window.__v337ok||Date.now()-T0>60000)?window.GUIA_CAPS:[];
const ORD=337;const rel=(f,d)=>{try{return window.GUIAREL?GUIAREL[f](ST):''}catch(e){console.error('guia relatórios',f,e);return ''}};
const cap=()=>CAPS()[ST.cap]||null;
const passo=()=>{const c=cap();return c&&c.passos?c.passos[ST.passo]||null:null};
const hashNow=()=>location.hash||'#/home';
const sameScreen=t=>{if(!t)return true;const a=hashNow().split('/').slice(0,2).join('/'),b=String(t).split('/').slice(0,2).join('/');return a===b};
/* v238: “a entrada foi para a prateleira X” vale pelo que a entrada registrou OU por onde as unidades dela estão agora
   (uma entrada corrigida com “Mover” conta — neste passo e em todos os seguintes que olham para ela) */
const PRSRC=new Map();
function prontoSrc(t){let x=PRSRC.get(t);if(x==null){x=String(t).replace(/\/((?:[^\/\\\n]|\\.)+)\/\.test\(e\.obs\|\|''\)/g,'GUIA._entLugar(e,/$1/)');PRSRC.set(t,x)}return x}
function entLugar(e,re){try{if(re.test(e.obs||''))return true;const ids=e.unidade_ids||[];return ids.length>0&&ids.every(id=>{const u=get('unidades',id);return !!u&&re.test(u.local||'')})}catch(x){return false}}
function evalPronto(p){if(!p||!p.pronto)return false;try{return !!(new Function('return ('+prontoSrc(p.pronto)+')'))()}catch(e){return false}}

/* ───────── encontrar o alvo (na página ou dentro do CRM) ───────── */
function docs(alvo){const out=[];if(alvo&&alvo.frame){const f=document.getElementById(alvo.frame);try{if(f&&f.contentDocument)out.push({d:f.contentDocument,f})}catch(e){}}else out.push({d:document,f:null});return out}
function visivel(el){if(!el)return false;const r=el.getBoundingClientRect();if(r.width<2||r.height<2)return false;const cs=(el.ownerDocument.defaultView||window).getComputedStyle(el);return cs.visibility!=='hidden'&&cs.display!=='none'}
/* v236: alvo mais alto que a tela (um quadro inteiro) — o contorno vai no título dele, que cabe na tela */
function encolhe(h){try{if(!h||!h.el)return h;const W=(h.el.ownerDocument.defaultView||window);let e=h.el;for(let i=0;i<4&&e.getBoundingClientRect().height>W.innerHeight*0.7;i++){const c=[...e.children].find(visivel);if(!c)break;e=c}return e===h.el?h:{el:e,f:h.f}}catch(e){return h}}
function acha(alvo){if(alvo&&alvo.el)return alvo.el.isConnected?{el:alvo.el,f:alvo.f||null}:null;const h=acha0(alvo);return h?encolhe(h):h}
/* 14/12/2026: quem digita no teclado escreve “-”, o guia mostra “—”. Para achar o alvo pelo texto, travessão, hífen e espaços a mais contam como iguais
   (antes, um nome digitado com hífen fazia o guia não achar mais o cartão/linha daquele nome) */
const tn=x=>String(x==null?'':x).replace(/\u00a0/g,' ').replace(/[\u2010-\u2015\u2212-]/g,'-').replace(/\s+/g,' ').trim().toLowerCase();
function acha0(alvo){if(!alvo)return null;
  for(const {d,f} of docs(alvo)){
    if(alvo.css){try{let els=[...d.querySelectorAll(alvo.css)].map(e=>window.MENUCURTO?MENUCURTO.no(e):e).filter(visivel);/* v382: menu curto *//* v239: alvo.linha — o campo da LINHA da tabela que tem este texto (não “a 2ª linha”: a ordem muda se a pessoa acrescentou outro produto) */if(alvo.linha){const lx=tn(alvo.linha);els=els.filter(e=>{const tr=e.closest('tr');return !!tr&&tn(tr.innerText||'').includes(lx)})}if(els.length){const t=alvo.texto?((alvo.igual&&els.find(e=>tn(e.innerText||e.value||'').trim()===tn(alvo.texto).trim()))/* 26/12 alvo.igual: o texto IGUAL vem antes do que só contém (“M” não pode cair em “Treinamentos”) */||els.find(e=>tn(e.innerText||e.value||'').includes(tn(alvo.texto)))):null;/* v239: alvo.exato — sem o texto pedido não vale “o primeiro da lista” (apontaria para outro produto) */if(alvo.exato&&alvo.texto&&!t)continue;return {el:t||els[0],f}}}catch(e){}}
    if(alvo.exato)continue;
    if(alvo.texto){const tx=tn(alvo.texto);const cand=[...d.querySelectorAll('button,a,[role=button],[onclick],label,.card,tr,option,summary,input[type=submit]')].filter(visivel).filter(e=>(tn(e.innerText||e.value||'').includes(tx)));
      if(cand.length){cand.sort((a,b)=>(a.innerText||'').length-(b.innerText||'').length);return {el:cand[0],f}}}}
  return null}
/* v337: em OUTRA tela o alvo só vale se levar à tela do passo (item de menu, ou link/botão dela). Quem pulava para Projetos caía no
   Início e o contorno ia para o quadro da meta, que também diz “Obra 1001”, em vez de mostrar o caminho no menu. */
function achaFora(tela,alvo){if(!alvo)return null;const h=acha(alvo.css?Object.assign({},alvo,{exato:true}):alvo);if(!h||h.f)return h;const e=h.el;
  if(e.closest('#rail,#subnav,#mcBarra,header'))return h;const b=e.closest('a,button,[onclick]');const k=String(tela).replace(/^#\/?/,'').split('/')[0];
  return b&&((b.getAttribute('href')||'')+(b.getAttribute('onclick')||'')).includes('#/'+k)&&b.getBoundingClientRect().height<innerHeight*.5?h:null}
/* on the wrong screen: the menu control that leads there — the sub-menu link if its section is open, else the
   section's button on the left rail */
function caminho(tela){if(!tela)return null;const k=String(tela).replace(/^#\/?/,'').split('/')[0];if(!k)return null;
  /* v246: só o item da tela pedida — “#/obras” casava com “#/obrascompras” e o contorno ia para o menu errado */const a=[...document.querySelectorAll('#subnav a[href^="#/'+k+'"]')].filter(x=>{const h=x.getAttribute('href')||'';return h==='#/'+k||h.indexOf('#/'+k+'/')===0||h.indexOf('#/'+k+'?')===0}).map(e=>window.MENUCURTO?MENUCURTO.no(e):e).find(visivel);if(a)return {el:a,f:null};
  let lb=null;try{const sec=SEC_OF[k];const n=(NAV||[]).find(x=>x.id===sec);lb=n&&n.label}catch(e){}
  if(!lb)return null;const b=[...document.querySelectorAll('#rail button')].find(x=>x.title===lb&&visivel(x));return b?{el:b,f:null}:null}
/* ───────── v126 · conferir os campos ANTES de salvar (30/10) ─────────
   Bruno salvou a ficha da Carla com a Classificação que já vinha escolhida (CMV) em vez de "Despesa administrativa": o
   sistema aceitou, o guia ficou esperando para sempre e "Me mostre onde" não achava mais o botão. Agora:
   · cada campo pedido no painel ganha ✓ (certo) ou ✗ (diferente — e mostra o que está escrito agora);
   · o clique em Salvar com campo errado NÃO salva: o guia segura, contorna em vermelho o campo e diz o que trocar;
   · se algo já foi salvo errado (antes desta versão), o painel diz exatamente o que ficou diferente e como corrigir. */
const nz=s=>String(s==null?'':s).replace(/ /g,' ').replace(/[‐-―−]/g,'-').replace(/\s+/g,' ').trim();
const sa=s=>nz(s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const CTL='input:not([type=hidden]):not([type=checkbox]):not([type=radio]):not([type=button]):not([type=submit]):not([type=file]),select,textarea';
const LBQ='label,.sub,.form-label,.lbl,th,dt,small,span,b,strong,div,td,p,legend,h6';
function lbTxt(el){let t='';for(const n of el.childNodes){if(n.nodeType===3)t+=n.textContent;else if(n.nodeType===1&&!n.matches(CTL)&&!n.querySelector('input,select,textarea,button'))t+=' '+n.textContent}return sa(t).replace(/[\s*:]+$/,'').trim()}
function esperado(v){let e=nz(v).replace(/\s*\([^()]*\)\s*$/,'').trim();if(!e||/\b(hoje|daqui|anteontem|ontem|amanh)/i.test(e))return null;return e}
/* e2e (30/10): "Hotel — equipe na obra (3 noites)" — the parentheses can be part of the text, not a hint: both count */
const variantes=v=>{const a=nz(v),b=esperado(v);return b==null?[]:[...new Set([a,b])]};
function num(v){v=nz(v).replace(/^R\$\s*/,'');if(/^-?\d{1,3}(\.\d{3})+(,\d+)?$/.test(v)||/^-?\d+,\d+$/.test(v))return +v.replace(/\./g,'').replace(',','.');if(/^-?\d+(\.\d+)?$/.test(v))return +v;return null}
function campoEl(root,campo){const k=sa(campo).replace(/[\s*:]+$/,'');if(!k)return null;
  for(const l of root.querySelectorAll(LBQ)){if(!visivel(l)||lbTxt(l)!==k)continue;
    if(l.tagName==='LABEL'){const i=l.querySelector(CTL);if(i&&visivel(i))return i;if(l.htmlFor){const c=l.ownerDocument.getElementById(l.htmlFor);if(c&&visivel(c)&&c.matches(CTL))return c}}
    if(l.querySelector('input,select,textarea'))continue;
    let pa=l.parentElement;for(let n=0;n<3&&pa;n++,pa=pa.parentElement){
      const c=[...pa.querySelectorAll(CTL)].filter(visivel).find(c=>l.compareDocumentPosition(c)&4);
      if(c){const entre=[...pa.querySelectorAll('label,.sub,.form-label,.lbl')].some(x=>x!==l&&!x.contains(l)&&!x.contains(c)&&(l.compareDocumentPosition(x)&4)&&(x.compareDocumentPosition(c)&4)&&lbTxt(x));if(!entre)return c;break}}}
  /* 14/12/2026: campo sem rótulo ao lado (célula de tabela: linha “Mão de obra” × coluna “Vendas próprias (%)”) — vale o nome acessível do campo, quando só UM campo visível termina com o nome pedido */
  try{const al=[...root.querySelectorAll(CTL)].filter(visivel).filter(c=>{const a=sa(c.getAttribute('aria-label')||'').replace(/[\s*:]+$/,'');return !!a&&(a===k||a.endsWith(' '+k))});if(al.length===1)return al[0]}catch(e){}
  return null}
function compara(c,valor){const e=esperado(valor);if(e==null)return null;const vs=variantes(valor);
  if(c.tagName==='SELECT'){const op=[...c.options];let m=op.filter(o=>vs.some(x=>sa(o.text)===sa(x)));if(!m.length)m=op.filter(o=>sa(o.text).startsWith(sa(e)));if(m.length!==1)return null;const cur=c.options[c.selectedIndex];
    return {ok:cur===m[0],agora:cur?nz(cur.text):'',bloq:true}}
  const v=nz(c.value);if(c.type==='date'){const d=e.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);if(!d)return null;return {ok:v===d[3]+'-'+d[2]+'-'+d[1],agora:v,bloq:true}}
  const busca=c.type==='search'||c.hasAttribute('list')||/busc|pesquis|procur|digite para/i.test(c.placeholder||'');
  const ne=num(e);if(ne!=null){const nc=num(v);return {ok:nc!=null&&Math.abs(nc-ne)<0.005,agora:v,bloq:!busca}}
  const maius=e===e.toUpperCase()&&/[A-Z]/.test(e);const ok=vs.some(x=>maius?sa(v)===sa(x):v===x);
  return {ok,agora:v,bloq:!busca}}
let CHK=null,ESCOPO=null;
function confereCampos(p,h){if(!p||!(p.digite||[]).length||!h||!h.el)return null;
  const ds=p.digite;let best=null;
  if(ESCOPO&&ESCOPO.id===p.id&&ESCOPO.alvo===h.el&&ESCOPO.root&&ESCOPO.root.isConnected)best=ESCOPO.root;/* 14/12/2026: sem o “ESCOPO.root&&”, um passo cujo formulário ainda não estava na tela guardava “nenhum” e a conferência dos campos quebrava calada a cada segundo — os ✓/✗ nunca apareciam */
  else{let el=h.el.parentElement,bn=0;for(let n=0;el&&n<9;n++,el=el.parentElement){const k=ds.filter(d=>campoEl(el,d.campo)).length;if(k>bn){bn=k;best=el}if(k===ds.length)break;if(el.id==='main'||el.tagName==='BODY')break}
    ESCOPO={id:p.id,alvo:h.el,root:best}}
  if(!best)return {id:p.id,rows:ds.map(d=>({campo:d.campo,ok:null}))};
  return {id:p.id,rows:ds.map(d=>{let c=campoEl(best,d.campo);if(!c){const lc=locCtl(best,d.campo);if(!lc)return {campo:d.campo,ok:null};if(!lc.sel)return {campo:d.campo,ok:false,vazio:true,agora:'',bloq:true,el:lc.ult||lc.box};const rl=compara(lc.sel,d.valor);return rl?Object.assign({campo:d.campo,el:lc.sel,vazio:!nz(lc.sel.value)},rl):{campo:d.campo,ok:null}}
    /* e2e (30/10): "Obra" = a filter box ("nº ou cliente") followed by the real list: the list is what counts */
    if(c.tagName==='INPUT'&&c.parentElement){const sl=[...c.parentElement.querySelectorAll('select')].find(x=>visivel(x)&&(c.compareDocumentPosition(x)&4));if(sl&&compara(sl,d.valor))c=sl}
    const r=compara(c,d.valor);return r?Object.assign({campo:d.campo,el:c,vazio:!nz(c.value)},r):{campo:d.campo,ok:null}})}}
const ruins=ch=>ch?ch.rows.filter(r=>r.ok===false&&r.bloq):[];
let TENTOU=null;
function contorna(){/* depois de uma tentativa de salvar, os campos errados ficam contornados em vermelho */
  document.querySelectorAll('[data-g124bad]').forEach(e=>{e.style.outline='';e.style.outlineOffset='';e.removeAttribute('data-g124bad')});
  try{const f=document.querySelectorAll('iframe');f.forEach(fr=>{try{fr.contentDocument.querySelectorAll('[data-g124bad]').forEach(e=>{e.style.outline='';e.removeAttribute('data-g124bad')})}catch(e){}})}catch(e){}
  if(!CHK||TENTOU!==CHK.id)return;ruins(CHK).forEach(r=>{r.el.setAttribute('data-g124bad','1');r.el.style.outline='3px solid #dc2626';r.el.style.outlineOffset='2px'})}
function guarda(ev){try{if(!ST.on)return;const p=passo();if(!p||!(p.digite||[]).length||p.semGuarda)return;/* v239: semGuarda — passo em que o alvo é um campo de digitar (nada a segurar) */const h=acha(p.alvo);if(!h)return;
  if(!(h.el===ev.target||h.el.contains(ev.target)))return;const ch=confereCampos(p,h);const b=ruins(ch);if(!b.length)return;
  ev.preventDefault();ev.stopImmediatePropagation();CHK=ch;TENTOU=p.id;contorna();ultimo='';desenha();
  try{toast('Ainda não salvei: '+b.map(r=>r.campo+(r.vazio?' está vazio':' está “'+r.agora+'”')).join(' · ')+'. Acerte o que está em vermelho e clique de novo.',true)}catch(e){}
  try{(window.__G124LOG=window.__G124LOG||[]).push({passo:p.id,segurou:b.map(r=>r.campo+'='+r.agora)})}catch(e){}}catch(e){}}
document.addEventListener('click',guarda,true);
function guardaFrames(){document.querySelectorAll('iframe').forEach(f=>{try{const d=f.contentDocument;if(d&&!d.__g124g){d.__g124g=1;d.addEventListener('click',guarda,true)}}catch(e){}})}
/* já salvo, mas diferente do pedido: cada tipo de passo sabe dizer o quê e como corrigir */
function confereFicha(p){const d=k=>{const x=(p.digite||[]).find(x=>x.campo===k);return x?x.valor:null};const nome=d('Nome');if(!nome)return null;
  const fs=(S.db.folha||[]).filter(f=>sa(f.nome)===sa(nome));if(!fs.length)return null;const f=fs.find(f=>f.nome===nome)||fs[0];const dif=[];let corr=null,bot=null;
  if(f.nome!==nome)dif.push('o nome ficou “'+f.nome+'” (o guia espera “'+nome+'”, igualzinho)');
  let CL={};try{CL=CLASSE_LB}catch(e){}const cl=d('Classificação'),ck=cl&&Object.keys(CL).find(k=>CL[k]===cl);const fz=[];
  if(ck&&f.classe!==ck){dif.push('a Classificação ficou “'+(CL[f.classe]||f.classe)+'” — o certo é “'+cl+'”');fz.push('em “Classificação”, escolha “'+cl+'”')}
  const dc=d('Disciplina (técnico)');if(dc&&f.disc!==sa(dc)){dif.push('a Disciplina ficou “'+(f.disc||'nenhuma')+'” — o certo é “'+dc+'”');fz.push('em “Disciplina (técnico)”, escolha “'+dc+'”')}
  if(fz.length){const alvo=ck&&f.classe!==ck?'classe':'disc';
    corr={tela:'#/colaboradores/'+encodeURIComponent(f.nome),menu:'Base de dados › Pessoas › clique em '+f.nome+' (abre a ficha)',faca:'Na ficha de '+f.nome+', no quadro Cadastro, '+fz.join(' e depois ')+'.',alvo:{css:'select[data-g126="'+alvo+'"]',texto:'',frame:null}}}
  const np=(S.db.pessoas||[]).filter(x=>x.nome===f.nome).length;if(np>1)dif.push(f.nome+' aparece '+np+' vezes na Base');if(!f.pessoa_id)dif.push('a ficha não ficou ligada a uma pessoa da Base');
  return dif.length?{msg:'A ficha de '+f.nome+' já foi salva, mas '+dif.join('; ')+'.',corr,bot}:null}
/* ───────── v238 · ENTRADA MANUAL: O LUGAR TAMBÉM É CONFERIDO (Bruno, 28/11/2026) ─────────
   Bruno registrou as 6 caixas em “Inventário RJ › … › A DEFINIR” em vez de “Inventário SP › … › CA.E1.P1”: o sistema aceitou,
   o guia ficou esperando para sempre e não dizia por quê. O seletor de lugar são 4 listas debaixo de UM rótulo (“Onde vai ficar”),
   então o guia não achava “Inventário / Lugar / Área / Prateleira” para conferir. Agora:
   · as 4 listas ganham ✓/✗ como os outros campos, e “Registrar” com o lugar errado (ou incompleto) NÃO registra;
   · se a entrada já foi feita no lugar errado, o painel diz onde ela entrou e o que o passo pedia, com um botão que leva as
     unidades para a prateleira certa (pelo “Mover” do próprio sistema) — só no treino;
   · o passo (e os seguintes) conta como feito quando as unidades da entrada manual ESTÃO na prateleira pedida (ver evalPronto). */
const LOCN={inventario:1,lugar:2,area:3,prateleira:4};
function locCtl(root,campo){const n=LOCN[sa(campo)];if(!n||!root)return null;const bx=[...root.querySelectorAll('div[data-val]')].filter(b=>b.querySelector('select.lp')&&visivel(b));if(bx.length!==1)return null;
  const ss=[...bx[0].querySelectorAll('select.lp')].filter(visivel);const s=ss.find(x=>+x.dataset.n===n)||null;return {box:bx[0],sel:s,ult:ss[ss.length-1]||null}}
const ENTP={};
function entDados(p){if(!p||!/A\.entradaManual/.test((p.alvo&&p.alvo.css)||''))return null;const d=k=>{const x=(p.digite||[]).find(x=>x.campo===k);return x?x.valor:null};
  const pn=d('Produto'),pr=d('Prateleira'),q=num(d('Qtd'));if(!pn||!pr||!q)return null;
  let pid=ENTP[p.id];if(!pid||!get('produtos',pid)){const x=(S.db.produtos||[]).find(x=>sa((x.marca||'')+' - '+(x.nome||''))===sa(pn));if(!x)return null;pid=ENTP[p.id]=x.id}
  const ant=[d('Inventário'),d('Lugar'),d('Área')];
  const dest=(S.db.locais||[]).find(l=>{if(l.inativo||sa(l.nome)!==sa(pr))return false;try{const pa=L.path(l.id).map(x=>sa(x.nome));return ant.every((v,i)=>!v||pa[i]===sa(esperado(v)||v))}catch(e){return true}});
  if(!dest)return null;const us=[];(S.db.entradas||[]).forEach(e=>{if(e.manual)(e.unidade_ids||[]).forEach(id=>{const u=get('unidades',id);if(u&&u.produto_id===pid)us.push(u)})});
  return {pid,dest,q,us}}
const caminhoLoc=id=>{try{return L.path(id).map(x=>x.nome).join(' › ')}catch(e){return ''}};
function confereEntrada(p){const x=entDados(p);if(!x)return null;const fora=x.us.filter(u=>u.loc_id!==x.dest.id);if(!fora.length)return null;
  const onde=[...new Set(fora.map(u=>caminhoLoc(u.loc_id)||u.local||'outro lugar'))].join(' e ');const certo=caminhoLoc(x.dest.id)||x.dest.nome;
  const msg=(fora.length===1?'1 unidade entrou':fora.length+' unidades entraram')+' em “'+onde+'”, mas o passo pede “'+certo+'”. Por isso o guia não andou.';
  const bot=treino()?{lb:'Levar '+(fora.length===1?'a unidade':'as '+fora.length)+' para '+x.dest.nome,fn(){const ids=fora.map(u=>u.id);run(()=>A.moverUnidade(ids,x.dest.id,'Correção — Aprender fazendo'),'Movida(s) para '+x.dest.nome);ultimo='';try{tick()}catch(e){}}}:null;
  return {msg:bot?msg:msg+' Abra cada unidade (Estoque › clique no produto › na unidade) e use “Mover para”.',corr:null,bot}}
function conferePasso(p){if(!p)return null;try{if(/A\.novoColaborador/.test((p.alvo&&p.alvo.css)||''))return confereFicha(p)}catch(e){}try{if(/A\.entradaManual/.test((p.alvo&&p.alvo.css)||''))return confereEntrada(p)}catch(e){}return null}
let CF=null;
function rectDe(h){const r=h.el.getBoundingClientRect();if(!h.f)return r;const fr=h.f.getBoundingClientRect();return {left:r.left+fr.left,top:r.top+fr.top,width:r.width,height:r.height}}

/* ───────── a interface ───────── */
const CSS=`<style id="guia124-css">
#g124{position:fixed;left:18px;bottom:18px;z-index:2147483000;width:380px;max-width:calc(100vw - 36px);max-height:calc(100vh - 36px);display:flex;flex-direction:column;background:var(--card,#fff);color:inherit;border-radius:20px;box-shadow:0 18px 50px rgba(0,0,0,.22),0 0 0 1px rgba(0,0,0,.06);font-size:14px;overflow:hidden}
#g124 .hd{display:flex;align-items:center;gap:8px;padding:12px 16px 8px;font-size:12px;font-weight:700;letter-spacing:.02em;opacity:.8;flex:0 0 auto;cursor:grab;user-select:none;touch-action:none}#g124 .hd .grip{opacity:.5;font-size:14px;letter-spacing:-2px}#g124.arrasta .hd{cursor:grabbing}
#g124 .hd .x{margin-left:auto;border:0;background:transparent;font-size:18px;line-height:1;opacity:.6;cursor:pointer;padding:2px 6px}
#g124 .bar{height:4px;background:rgba(120,120,128,.15);margin:0 16px;border-radius:4px;overflow:hidden}#g124 .bar i{display:block;height:100%;background:#2563eb;border-radius:4px;transition:width .3s}
#g124 .bd{padding:14px 18px 6px;overflow-y:auto;flex:1 1 auto;min-height:0;overscroll-behavior:contain}#g124 .bar,#g124 .st,#g124 .ft{flex:0 0 auto}
#g124 .n{font-size:12px;opacity:.6;font-weight:600}
#g124 .faca{font-size:19px;font-weight:800;line-height:1.3;margin:4px 0 10px;letter-spacing:-.01em}
#g124 .dig{display:flex;flex-direction:column;gap:6px;margin-bottom:10px}
#g124 .dig div{display:flex;justify-content:space-between;gap:10px;background:rgba(37,99,235,.07);border-radius:10px;padding:6px 10px;font-size:13px;cursor:copy}#g124 .dig.muitos div{padding:4px 9px;font-size:12px}#g124 .dig.muitos{gap:4px}
#g124 .dig b{font-weight:700;text-align:right}
#g124 .dig div.ok{background:rgba(22,163,74,.1)}#g124 .dig div.ok span{color:#15803d}
#g124 .dig div.bad{background:rgba(220,38,38,.12)}#g124 .dig div.bad span{color:#b91c1c;font-weight:700}#g124 .dig small{display:block;font-weight:500;font-size:11.5px;opacity:.85}
#g124 .cf{background:rgba(220,38,38,.09);border:1px solid rgba(220,38,38,.35);border-radius:12px;padding:10px 12px;font-size:13px;line-height:1.45;margin-bottom:10px}#g124 .cf ul{margin:6px 0 0;padding-left:18px}#g124 .cf button{border:0;border-radius:10px;padding:7px 11px;font-weight:700;font-size:12.5px;cursor:pointer;background:#2563eb;color:#fff}
#g124 .pq{font-size:12.5px;opacity:.72;line-height:1.45;margin-bottom:10px}
#g124 .menu{font-size:12px;margin-bottom:10px;padding:7px 10px;border-radius:10px;background:rgba(217,119,6,.1)}
#g124 .st{display:flex;align-items:center;gap:8px;font-weight:700;font-size:13px;padding:10px 18px;border-top:1px solid rgba(120,120,128,.15)}
#g124 .st .dot{width:10px;height:10px;border-radius:50%;background:#9ca3af;animation:g124p 1.4s infinite}
#g124 .st.ok{color:#16a34a}#g124 .st.ok .dot{background:#16a34a;animation:none}
@keyframes g124p{0%,100%{opacity:.35}50%{opacity:1}}
#g124 .ft{display:flex;gap:8px;padding:0 18px 16px;flex-wrap:wrap}
#g124 .ft button{border:0;border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px;cursor:pointer;background:rgba(120,120,128,.14);color:inherit}
#g124 .ft button.pri{background:#2563eb;color:#fff}
#g124.dir{left:auto;right:96px}
#g124.fino{left:4px;right:auto;width:var(--g124fino,296px)}#g124.fino .faca{font-size:16px}#g124.fino .ft{padding:0 12px 14px;gap:6px}#g124.fino .bd{padding:12px 12px 6px}
#g124.min .bd,#g124.min .ft,#g124.min .bar{display:none}
#g124ring{position:fixed;z-index:2147482999;pointer-events:none;border:3px solid #2563eb;border-radius:12px;box-shadow:0 0 0 6px rgba(37,99,235,.18);transition:all .15s;animation:g124r 1.3s infinite}
@keyframes g124r{0%,100%{box-shadow:0 0 0 4px rgba(37,99,235,.25)}50%{box-shadow:0 0 0 12px rgba(37,99,235,.05)}}
#g124 .fim h4{font-size:20px;font-weight:800;margin:4px 0 8px}#g124 .fim ul{padding-left:18px;margin:0 0 8px;font-size:13px;line-height:1.5}
#g124 .caps{display:flex;flex-direction:column;gap:6px;margin:6px 0 4px}
#g124 .caps button{text-align:left;border:0;border-radius:10px;padding:8px 10px;background:rgba(120,120,128,.08);color:inherit;font-size:13px;cursor:pointer}
#g124 .caps button.on{background:rgba(37,99,235,.12);font-weight:700}
</style>`;
let ring=null,box=null,mostrar=false,okDesde=0;
/* v126 (30/10): Bruno não alcançava o "minimizar" — com muitos campos o painel passava do alto da tela. Agora ele nunca é
   mais alto que a janela (o meio rola), e dá para arrastar pelo título para qualquer lugar; duplo clique volta ao canto. */
function posiciona(){if(!box)return;const P=ST.pos;if(!P){box.style.left=box.style.top='';box.style.right=box.style.bottom='';return}
  const w=box.offsetWidth||380,h=box.offsetHeight||200;const x=Math.max(8,Math.min(P.x,innerWidth-w-8)),y=Math.max(8,Math.min(P.y,innerHeight-Math.min(h,innerHeight-16)-8));
  box.style.left=x+'px';box.style.top=y+'px';box.style.right='auto';box.style.bottom='auto'}
function arrasto(){let d=null;
  box.addEventListener('pointerdown',ev=>{const hd=ev.target.closest('.hd');if(!hd||ev.target.closest('button'))return;const r=box.getBoundingClientRect();d={dx:ev.clientX-r.left,dy:ev.clientY-r.top,id:ev.pointerId};box.classList.add('arrasta');try{hd.setPointerCapture(ev.pointerId)}catch(e){}ev.preventDefault()});
  box.addEventListener('pointermove',ev=>{if(!d)return;ST.pos={x:ev.clientX-d.dx,y:ev.clientY-d.dy};posiciona()});
  const fim=()=>{if(!d)return;d=null;box.classList.remove('arrasta');sv(ST)};box.addEventListener('pointerup',fim);box.addEventListener('pointercancel',fim);
  box.addEventListener('dblclick',ev=>{if(!ev.target.closest('.hd')||ev.target.closest('button'))return;ST.pos=null;sv(ST);posiciona()});
  window.addEventListener('resize',posiciona)}
function ensure(){if(!document.getElementById('guia124-css'))document.head.insertAdjacentHTML('beforeend',CSS);
  if(!box){box=document.createElement('div');box.id='g124';document.body.appendChild(box);arrasto()}
  if(!ring){ring=document.createElement('div');ring.id='g124ring';ring.style.display='none';document.body.appendChild(ring)}}
function total(){return CAPS().reduce((a,c)=>a+(c.passos||[]).length,0)}
function feitosAntes(){let n=0;for(let i=0;i<ST.cap;i++)n+=(CAPS()[i].passos||[]).length;return n+ST.passo}
function desenha(){
  if(!ST.on){if(box)box.style.display='none';if(ring)ring.style.display='none';return}
  ensure();box.style.display='';const lado=box.classList.contains('dir'),fino=box.classList.contains('fino');box.className=(ST.min?'min':'')+(lado?' dir':'')+(fino?' fino':'');/* v246: mantém o modo estreito entre redesenhos */posiciona();
  const c=cap();if(!c){box.innerHTML=CAPS().length?'':'<div class="bd"><div class="n">Abrindo o guia…</div></div>';return}
  const p=passo();const pct=Math.round(feitosAntes()/Math.max(1,total())*100);
  const hd=`<div class="hd" title="Arraste para mover · duplo clique volta ao canto"><span class="grip">⋮⋮</span><span>Aprender fazendo · Capítulo ${ST.cap+1} de ${CAPS().length} · ${E(c.depto||'')}</span><button class="x" title="${ST.min?'Abrir':'Minimizar'}" onclick="GUIA.min()">${ST.min?'▴':'▾'}</button><button class="x" title="Fechar o guia (o progresso fica guardado)" onclick="GUIA.fechar()">×</button></div><div class="bar"><i style="width:${pct}%"></i></div>`;
  if(!p&&!ST.lista){/* fim do capítulo (v239: “Capítulos” também abre a lista aqui — antes o botão não fazia nada no fim de um capítulo) */
    const prox=CAPS()[ST.cap+1];
    box.innerHTML=hd+`<div class="bd fim"><div class="n">Capítulo ${ST.cap+1} concluído</div><h4>${E(c.titulo)}</h4>${rel('fim')}${c.aprendeu?`<ul>${c.aprendeu.map(x=>`<li>${E(x)}</li>`).join('')}</ul>`:''}<div class="pq">${E(c.objetivo||'')}</div></div><div class="ft">${prox?`<button class="pri" onclick="GUIA.cap(${ST.cap+1})">Próximo: ${E(prox.titulo)} →</button>`:`<button class="pri" onclick="GUIA.fechar()">Terminei a história</button>`}<button onclick="GUIA.lista()">Capítulos</button></div>`;
    ring.style.display='none';return}
  if(ST.lista){box.innerHTML=hd+`<div class="bd"><div class="n">Escolha onde continuar</div><div class="caps">${CAPS().map((k,i)=>`${k.fase&&(i===0||CAPS()[i-1].fase!==k.fase)?`<h5>${E(k.fase)}</h5>`:''}<button class="${i===ST.cap?'on':''}" onclick="GUIA.cap(${i})">${i+1}. ${E(k.titulo)} <span style="opacity:.6">· ${(k.passos||[]).length} passos</span></button>`).join('')}</div><div class="pq">Primeiro a Base. Depois cada departamento usa o que está nela, e os relatórios mexem junto.</div></div><div class="ft"><button onclick="GUIA.lista(false)">Voltar ao passo</button></div>`;return}
  const pronto=evalPronto(p)||!!LATCH[p.id];const fx=!pronto&&CF&&CF.corr?CF.corr:null;const q=fx||p;const fora=q.tela&&!sameScreen(q.tela);
  const st=d=>{const r=CHK&&CHK.id===p.id?CHK.rows.find(x=>x.campo===d.campo):null;if(!r||r.ok==null)return {c:'',m:''};if(r.ok)return {c:'ok',m:'✓ '};if(r.vazio&&TENTOU!==p.id)return {c:'',m:''};return {c:'bad',m:'✗ ',a:r.vazio?'está vazio':'agora: “'+r.agora+'”'}};
  const dig=(p.digite||[]).length?`<div class="dig${p.digite.length>6?' muitos':''}">${p.digite.map(d=>{const x=st(d);return `<div class="${x.c}" title="Clique para copiar" onclick="GUIA.copia('${__H(J(d.valor))}')"><span>${x.m}${E(d.campo)}${x.a?`<small>${E(x.a)}</small>`:''}</span><b>${E(d.valor)}</b></div>`}).join('')}</div>`:'';
  const rb=CHK&&CHK.id===p.id&&TENTOU===p.id?ruins(CHK):[];
  const seg=rb.length?`<div class="cf"><b>Ainda não salvei.</b> Acerte o que está em vermelho e clique de novo em “${E((p.alvo&&p.alvo.texto)||'Salvar')}”:<ul>${rb.map(r=>`<li>${E(r.campo)}: ${r.vazio?'está vazio':'está “'+E(r.agora)+'”'} → ${E(esperado((p.digite.find(d=>d.campo===r.campo)||{}).valor)||'')}</li>`).join('')}</ul></div>`:'';
  const cf=!pronto&&CF?`<div class="cf"><b>Já foi salvo, mas ficou diferente do pedido.</b> ${E(CF.msg)}${CF.bot?`<button class="pri" style="margin-top:8px" onclick="GUIA._corrige()">${E(CF.bot.lb)}</button>`:''}${CF.corr?'<div style="margin-top:6px;opacity:.75">“Me mostre onde” leva você até lá.</div>':''}</div>`:'';
  box.innerHTML=hd+`<div class="bd"><div class="n">Passo ${ST.passo+1} de ${c.passos.length}${p.secao?' · '+E(p.secao):''}</div><div class="faca">${E(fx?'Corrija: '+fx.faca:p.faca)}</div>${fora?`<div class="menu">Você está em outra tela. Vá por: <b>${E(q.menu||q.tela)}</b></div>`:(q.menu?`<div class="pq" style="margin-bottom:6px">Tela: ${E(q.menu)}</div>`:'')}${cf}${seg}${dig}<div class="pq"><b>Por quê:</b> ${E(p.porque||'')}</div></div>${rel('faixa')}
   <div class="st ${pronto?'ok':''}"><span class="dot"></span>${REVER===p.id&&pronto?'Este passo já está feito ✓ — “Me mostre onde” mostra como ficou.':pronto?'Feito! Seguindo para o próximo passo…':(CF?'Esperando a correção':(p.ver?'Olhe e clique em “Vi”':'Esperando você fazer este passo'))}</div>
   <div class="ft"><button class="pri" onclick="GUIA.mostra()">Me mostre onde</button>${REVER===p.id&&pronto?'<button class="pri" onclick="GUIA.segue()">Seguir →</button>':''}${p.ver&&!pronto?'<button class="pri" onclick="GUIA.vi()">Vi ✓</button>':''}${ST.passo>0||ST.cap>0?'<button onclick="GUIA.volta()">← Voltar</button>':''}<button onclick="GUIA.lista()">Capítulos</button></div>`;
}
function anel(){
  if(!ST.on||ST.min||ST.lista||!ring){if(ring)ring.style.display='none';return}
  let p=passo();if(!p){const b=mostrar&&box&&box.querySelector('.ft button.pri');if(!b){ring.style.display='none';return}const r=b.getBoundingClientRect();ring.style.display='';ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px';return}
  if(CF&&CF.corr&&!evalPronto(p))p=CF.corr;
  /* e2e fix (29/10): on the wrong screen the learner must use the side menu, which is on the LEFT — the panel (bottom-left)
     covered the lower rail buttons (e.g. "Base de dados"). While the screen is wrong, the panel stays on the right. */
  if(FOCO&&FOCO.id===p.id&&mostrar){/* v246: em outra tela, só o alvo exato */const hf=p.tela&&!sameScreen(p.tela)&&FOCO.alvo&&!FOCO.alvo.el?achaFora(p.tela,FOCO.alvo):acha(FOCO.alvo);if(hf){const r=rectDe(hf);desvia(r);ring.style.display='';ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px';return}}
  if(p.tela&&!sameScreen(p.tela)){if(box&&!box.classList.contains('dir'))box.classList.add('dir');
    const c=mostrar?caminho(p.tela):null;if(!c){ring.style.display='none';return}const r=rectDe(c);ring.style.display='';ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px';return}
  /* e2e fix (29/10): the panel kept off the target only after "Me mostre onde"; a learner who clicks without asking found the
     button under the panel. Now the panel moves away from the step's target on every tick; the ring still shows only on request. */
  const h=(FOCO&&FOCO.id===p.id&&acha(FOCO.alvo))||acha(p.alvo);if(!h){ring.style.display='none';return}
  const r=rectDe(h);desvia(r);if(!mostrar){ring.style.display='none';return}
  ring.style.display='';ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px'}
/* the panel never covers what the learner must click: if the target sits under it, it moves to the other side */
const cobre=(r,b)=>!(r.left>b.right+8||r.left+r.width<b.left-8||r.top>b.bottom+8||r.top+r.height<b.top-8);
function desvia(r){if(!box||!r||ST.pos)return;if(box.classList.contains('fino'))return;/* v246: no modo estreito quem decide é ajeita() */if(!cobre(r,box.getBoundingClientRect()))return;const dir=box.classList.contains('dir');box.classList.toggle('dir',!dir);
  /* e2e fix (29/10): a target that sits under BOTH positions made the panel flip on every tick; then it stays where it was */
  if(cobre(r,box.getBoundingClientRect()))box.classList.toggle('dir',dir)}
/* v246: O PAINEL NÃO FICA EM CIMA DE UM CAMPO QUE O PASSO MANDA PREENCHER. Visto clicando como aprendiz: com o botão “Salvar” à
   esquerda, o painel ia para a direita e tapava “Departamento”/“Vínculo” da ficha (até o contorno vermelho do campo errado ficava
   escondido). Agora, a cada conferência, o painel escolhe entre três lugares o que tapa menos: esquerda, direita ou — se os dois
   tapam o botão do passo ou um campo ainda por preencher — estreito, em cima do menu da esquerda (que não é usado enquanto se
   preenche a tela certa). Quem arrastou o painel (ST.pos) continua mandando. */
function ajeita(p){try{if(!box||ST.pos||ST.min||ST.lista)return;const cl=box.classList;
  const campos=(p&&CHK&&CHK.id===p.id&&(!p.tela||sameScreen(p.tela)))?CHK.rows.filter(r=>r.el&&r.ok!==true&&r.el.isConnected).map(r=>{const fe=r.el.ownerDocument.defaultView.frameElement;return rectDe({el:r.el,f:fe||null})}).map(r=>({left:r.left,top:r.top,width:r.width,height:r.height,bottom:r.top+r.height})).filter(r=>r.width>2&&r.bottom>0&&r.top<innerHeight):[];
  /* 14/12/2026: p.usa — o que mais a pessoa clica NESTE passo além do alvo (ex.: os cartões de uma escada e o “Continuar”). Conta como um
     campo: o painel procura o lugar que não fique em cima. (Na Remuneração, o painel tapava “Vendedores” e “Continuar”.) */
  try{if(p&&p.usa&&(!p.tela||sameScreen(p.tela)))(Array.isArray(p.usa)?p.usa:[p.usa]).forEach(sel=>{document.querySelectorAll(sel).forEach(el=>{if(!visivel(el))return;const r=el.getBoundingClientRect();if(r.width>2&&r.bottom>0&&r.top<innerHeight)campos.push({left:r.left,top:r.top,width:r.width,height:r.height,bottom:r.bottom})})})}catch(e){}
  if(!campos.length){if(cl.contains('fino'))cl.remove('fino');return}
  const h=acha(p.alvo);const ra=h?rectDe(h):null;
  const m=document.getElementById('main');const ml=m?m.getBoundingClientRect().left:0;const cabe=ml>=250;
  const nota=()=>{const b=box.getBoundingClientRect();let n=ra&&cobre(ra,b)?100:0;campos.forEach(r=>{const x=r.left+r.width/2,y=r.top+r.height/2;if(x>b.left&&x<b.right&&y>b.top&&y<b.bottom)n++});return n};
  const era={dir:cl.contains('dir'),fino:cl.contains('fino')};
  const ops=[{dir:era.dir,fino:false},{dir:!era.dir,fino:false}];if(cabe)ops.push({dir:false,fino:true});
  let best=null;for(const o of ops){cl.toggle('fino',o.fino);cl.toggle('dir',o.dir&&!o.fino);if(o.fino)box.style.setProperty('--g124fino',Math.max(240,Math.min(360,ml-8))+'px');const n=nota();if(!best||n<best.n)best={o,n};if(n===0)break}
  cl.toggle('fino',best.o.fino);cl.toggle('dir',best.o.dir&&!best.o.fino)}catch(e){}}
/* o relógio: confere o passo, anda sozinho quando ficou pronto, segue o alvo na tela */
let ultimo='';
function tick(){if(!ST.on)return;try{const m=document.getElementById('mg-ask');if(m)desvia(m.getBoundingClientRect())}catch(e){}const p=passo();
  guardaFrames();
  if(p){entra(p);const pr=evalPronto(p)||!!LATCH[p.id];
    try{CF=pr?null:conferePasso(p);if(CF&&CF.corr&&evalPronto(CF.corr))CF.corr=null}catch(e){CF=null}
    try{const h=(p.digite||[]).length&&!pr&&!CF?acha(p.alvo):null;CHK=h?confereCampos(p,h):null}catch(e){CHK=null}
    if(TENTOU&&TENTOU!==p.id)TENTOU=null;contorna();ajeita(p);
    if(REVER===p.id){/* voltou a um passo já feito (fora do treino, ou sem foto): fica parado até “Seguir” */}
    else if(pr||okDesde){if(!okDesde){okDesde=Date.now();LATCH[p.id]=1;fotoProxima();desenha()}else{olhaAdiante();if(Date.now()-okDesde>1100)avanca()}}
    const sig=ST.cap+'|'+ST.passo+'|'+hashNow()+'|'+pr+'|'+(CF?CF.msg+(CF.corr?1:0):'')+'|'+(TENTOU||'')+'|'+(CHK?CHK.rows.map(r=>r.ok+':'+(r.agora||'')).join(','):'')+'|'+rel('sig');if(sig!==ultimo){ultimo=sig;desenha()}}
  anel()}
/* ───────── v236 · “ME MOSTRE ONDE” SEMPRE CAI EM ALGO VISÍVEL (Bruno, 26/11/2026) ─────────
   Bruno: no Pipeline do capítulo Comercial, ao clicar em “Me mostre onde” o cartão do cliente já tinha sumido — nada para apontar.
   Causas (reproduzidas no treino): “Montar proposta de Sistema” leva o negócio para a coluna “Proposta desenvolvida” e abre a
   proposta; o guia ainda ficava ~1 s no passo anterior e, nesse intervalo ou depois de “← Voltar”, apontava para um botão do painel
   do negócio que já estava fechado; em outra tela o botão só dizia “Primeiro vá para a tela…”; passos que olham a tela (ex.: “clique em
   Valores e margem”) deixavam de contar se a pessoa seguisse em frente antes do guia — e o guia empacava.
   Regra de agora, para todos os capítulos:
   · “Me mostre onde” abre a tela do passo (em vez de só avisar), limpa o filtro do Pipeline que esconda o cartão, abre o painel do
     negócio quando o botão está nele, rola o quadro (inclusive para o lado) e o painel até o alvo e o contorna;
   · se o alvo depende de algo aberto no passo anterior (ex.: o formulário de “Novo colaborador”), aponta para o que abre;
   · passo já feito: diz “Este passo já está feito ✓” e mostra onde a coisa está agora (ex.: em que coluna está o cartão);
   · um passo conta assim que foi feito, mesmo que a pessoa já tenha seguido para o próximo (o guia não empaca);
   · “← Voltar” no MODO TREINO devolve o treino ao estado em que aquele passo começou (o cartão volta para a coluna em que o passo
     o espera); fora do treino nada é desfeito: o passo aparece como “já feito” e “Seguir →” continua.
   · passos de “olhar” (ver:true) só contam quando a pessoa clica em “Vi ✓”. */
let LATCH={},FOCO=null,REVER=null,NOPASSO='',ULTIMO=null;const SNAP=new Map();const VI={};
const valorDe=x=>{try{return new Function('return ('+x+')')()}catch(e){return null}};
const roda=x=>{try{new Function(x)()}catch(e){console.warn('guia prepara',e)}};
const dorme=ms=>new Promise(r=>setTimeout(r,ms));
/* telas de um registro (ex.: #/cotacao/<id>): o guia lembra o último aberto de cada uma */
const VISTO=(()=>{try{return JSON.parse(localStorage.getItem('systaag_guia_telas')||'{}')||{}}catch(e){return {}}})();
window.addEventListener('hashchange',()=>{try{const h=hashNow();const m=h.match(/^(#\/[^\/?]+\/)(.+)$/);if(m){VISTO[m[1]]=h;localStorage.setItem('systaag_guia_telas',JSON.stringify(VISTO))}}catch(e){}});
function destino(q){if(q.ir){const v=valorDe(q.ir);if(v&&!/undefined|null$/.test(v))return v}const t=q.tela;if(!t)return null;if(/\/$/.test(t))return VISTO[t]||null;return /^#\/[^?\s]+$/.test(t)?t:null}
async function vai(q){if(!q.tela||sameScreen(q.tela))return true;const d=destino(q);if(!d)return false;location.hash=d;await espera(()=>sameScreen(q.tela)&&document.getElementById('main'),3000);await dorme(300);return sameScreen(q.tela)}
async function espera(f,ms){const t=Date.now()+(ms||2500);for(;;){let v=null;try{v=f()}catch(e){}if(v)return v;if(Date.now()>t)return null;await dorme(80)}}
function naTela(h){if(!h||!h.el||!h.el.isConnected)return false;const r=rectDe(h);return r.width>1&&r.height>1&&r.top>=-2&&r.left>=-2&&r.top+Math.min(r.height,40)<=innerHeight+2&&r.left+Math.min(r.width,40)<=innerWidth+2}
function zera236(){LATCH={};FOCO=null;REVER=null;NOPASSO='';SNAP.clear();Object.keys(VI).forEach(k=>delete VI[k])}
/* Pipeline: o cartão nunca fica escondido por filtro (busca, frente, consultor, cliente) */
function limpaFiltros(){let mudou=false;try{const f=S.comF||{};if(Object.keys(f).some(k=>f[k]!==''&&f[k]!=null)){S.comF={};mudou=true}if(S.pipeView&&S.pipeView!=='jogo'){S.pipeView='jogo';mudou=true}}catch(e){}
  if(mudou){try{renderMain()}catch(e){}}return mudou}
function abreNegocio(cod){try{const n=(S.db.negociacoes||[]).find(x=>x.codinome===cod);if(!n)return false;limpaFiltros();if(S.deal!==n.id){S.deal=n.id;renderMain()}return true}catch(e){return false}}
/* em que coluna do Pipeline está o cartão agora (pelo título da coluna) */
function colunaDe(texto){try{const c=[...document.querySelectorAll('main .card.rowlink')].find(x=>(x.textContent||'').includes(texto));if(!c)return '';const col=c.parentElement;const t=col&&col.firstElementChild&&col.firstElementChild!==c?(col.firstElementChild.textContent||''):'';
  const l=t.replace(/\s*\d+\s*$/,'').replace(/\s+/g,' ').trim();return l?l.charAt(0).toUpperCase()+l.slice(1).toLowerCase():''}catch(e){return ''}}
/* a tela nova às vezes redesenha e volta ao topo logo depois (rolagem suave): confere de novo até o alvo ficar parado na tela */
async function rola(h,alvo){let x=h;for(let i=0;i<5;i++){if(alvo){const n=acha(alvo);if(n)x=n}
    if(!naTela(x)||i===0){try{if(x.f){x.f.scrollIntoView({block:'center',inline:'nearest'})}x.el.scrollIntoView({block:'center',inline:'center'})}catch(e){}}
    await dorme(i===0?200:350);if(alvo){const n=acha(alvo);if(n)x=n}if(naTela(x)){await dorme(250);if(alvo){const n=acha(alvo);if(n)x=n}if(naTela(x))return true}}
  return naTela(x)}
/* leva até o alvo q.alvo: abre a tela, prepara (painel, filtro, aba), procura, rola */
async function chega(q){if(!q||!q.alvo)return null;
  if(!navega(q)&&!(await vai(q)))return null;
  if(navega(q)&&q.tela&&!sameScreen(q.tela)){/* v246: em OUTRA tela só vale o alvo exato (css + texto). Sem isso a busca solta pelo texto (“Cliente Exemplo”) contornava um quadro qualquer do Início em vez do caminho no menu *//* v337: e só se o que achou LEVA à tela do passo */const h0=achaFora(q.tela,q.alvo);if(h0){await rola(h0,q.alvo);return acha(q.alvo)||h0}const m=caminho(q.tela);return m||null}
  if(q.prepara){roda(q.prepara);await dorme(150)}
  let h=await espera(()=>acha(q.alvo),q.prepara?2000:900);
  if(!h&&/^#\/pipeline/.test(hashNow())&&limpaFiltros())h=await espera(()=>acha(q.alvo),1500);
  /* v246: passo dentro da ficha de UM registro (q.irAbre: obra, proposta no Estoque…) e a pessoa está na LISTA ou em outra ficha:
     “Me mostre onde” abre a ficha certa (q.ir) e procura de novo — antes o contorno ficava preso no menu */
  if(!h&&q.irAbre&&q.ir){const d=destino(q);if(d&&d!==hashNow()){location.hash=d;await espera(()=>hashNow()===d&&document.getElementById('main'),3000);await dorme(400);if(q.prepara){roda(q.prepara);await dorme(150)}h=await espera(()=>acha(q.alvo),2000)}}
  if(!h)return null;await rola(h,q.alvo);return acha(q.alvo)||h}
function aponta(id,alvo){FOCO=alvo?{id,alvo}:null;mostrar=true;setTimeout(anel,30);setTimeout(anel,400)}
/* fim do capítulo: o próximo clique é o botão do próprio painel (“Próximo: …” / “Terminei a história”) */
function fimCap(){mostrar=true;desenha();const b=box&&box.querySelector('.ft button.pri');if(b&&ring){const r=b.getBoundingClientRect();ring.style.display='';ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px'}
  ULTIMO={ok:!!b,como:'fim',texto:b?txt(b):''};return ULTIMO}
/* passo que É abrir a tela (o alvo é o botão do menu, ou o passo confere o endereço da tela): o guia não abre por você — contorna o caminho */
const navega=q=>!!q&&!q.irAbre&&(/location\.hash\s*=/.test((q.alvo&&q.alvo.css)||'')||(!!q.pronto&&!!q.tela&&q.tela.length>3&&String(q.pronto).includes(q.tela)));
async function mostra236(){mostrar=true;let p=passo();if(!p)return fimCap();
  /* o passo acabou de ser feito (o guia ainda ia seguir): segue já e mostra o próximo */
  if(REVER!==p.id&&(evalPronto(p)||LATCH[p.id])&&!(CF&&CF.corr)){avanca();p=passo();if(!p)return fimCap();
    if(evalPronto(p)||LATCH[p.id])return mostra236()}
  if(CF&&CF.corr&&!evalPronto(p)){const h=await chega(CF.corr);aponta(p.id,h?CF.corr.alvo:null);ULTIMO={passo:p.id,ok:!!h&&naTela(h),como:'correcao',texto:h?txt(h.el):''};return ULTIMO}
  /* v238: já salvo diferente e a correção é um botão do próprio painel — o contorno vai nele */
  if(CF&&CF.bot&&!CF.corr&&!evalPronto(p)){desenha();const b=box&&box.querySelector('.cf button');if(b&&ring){const r=b.getBoundingClientRect();ring.style.display='';ring.style.left=(r.left-6)+'px';ring.style.top=(r.top-6)+'px';ring.style.width=(r.width+12)+'px';ring.style.height=(r.height+12)+'px'}
    try{toast(CF.msg+' Clique em “'+CF.bot.lb+'”, no painel do guia.',true)}catch(e){}ULTIMO={passo:p.id,ok:!!b,como:'correcao-botao',texto:b?txt(b):''};return ULTIMO}
  /* passo já feito (voltou a ele): diz e mostra onde ficou */
  if(evalPronto(p)||LATCH[p.id]){const f=p.feito||{};let h=null;
    if(f.alvo)h=await chega({tela:f.tela||p.tela,ir:f.ir||p.ir,alvo:f.alvo,prepara:f.prepara});
    let alvo=h?f.alvo:null;
    if(!h){h=await chega(Object.assign({},p,{prepara:null}));if(h)alvo=p.alvo}
    /* o botão do passo já não existe (ex.: o formulário fechou ao salvar): mostra o que foi gravado (o nome digitado) ou o que abre */
    if(!h){const r=await ondeFicou(p);if(r){h=r.h;alvo=r.alvo}}
    if(!h){const r=marcaTela();if(r){h=r.h;alvo=r.alvo}}
    const diz=f.diz?valorDe(f.diz):(alvo&&alvo.diz)||'';try{toast('Este passo já está feito ✓'+(diz?' — '+diz:'')+'.')}catch(e){}
    aponta(p.id,alvo);ULTIMO={passo:p.id,ok:!!h&&naTela(h),como:'feito',texto:h?txt(h.el):'',diz};return ULTIMO}
  let h=await chega(p);
  if(h){aponta(p.id,p.alvo);if(p.tela&&location.hash!==NOPASSO){}h=(p.tela&&!sameScreen(p.tela)?achaFora(p.tela,p.alvo):acha(p.alvo))||h;ULTIMO={passo:p.id,ok:naTela(h),como:'alvo',texto:txt(h.el)};return ULTIMO}
  /* outro alvo do mesmo passo (ex.: a aba da Opção B; a caixa de busca enquanto o produto ainda não está na lista).
     v239: vem ANTES de “o passo anterior abre” — o passo sabe melhor do que o guia o que falta — e pode ser uma lista. */
  for(const al of (p.alt?(Array.isArray(p.alt)?p.alt:[p.alt]):[])){const ha=await chega(Object.assign({tela:p.tela,ir:p.ir},al));if(ha){aponta(p.id,al.alvo);if(al.diz)try{toast(al.diz)}catch(e){}ULTIMO={passo:p.id,ok:naTela(ha),como:'alt',texto:txt(ha.el)};return ULTIMO}}
  /* o alvo ainda não existe: o que o abre está num passo anterior (ex.: o botão que abre o formulário) */
  const c=cap();for(let k=ST.passo-1;k>=Math.max(0,ST.passo-4);k--){const q=c.passos[k];if(!q||!q.alvo||(q.tela&&!sameScreen(q.tela)))continue;/* 14/12/2026: só vale o próprio botão do passo anterior (pelo seletor). Antes, sem o campo na tela, a busca caía no texto e contornava qualquer coisa com a mesma palavra (ex.: o título da coluna “Parceiro”) em vez do botão que abre o formulário */const qa=q.alvo.css?{css:q.alvo.css,frame:q.alvo.frame,linha:q.alvo.linha}:q.alvo;const ho=acha(qa);if(ho&&await rola(ho)){
    aponta(p.id,qa);try{toast('Antes, clique em “'+(txt(ho.el).slice(0,40)||'o botão contornado')+'” — é ele que abre o que este passo pede.')}catch(e){}ULTIMO={passo:p.id,ok:naTela(ho),como:'abre',texto:txt(ho.el)};return ULTIMO}}
  {const r=await abrePor(p);if(r){aponta(p.id,r.alvo);try{toast('Abra a tela do passo por aqui: “'+txt(r.h.el).slice(0,40)+'”.')}catch(e){}ULTIMO={passo:p.id,ok:naTela(r.h),como:'abre',texto:txt(r.h.el)};return ULTIMO}}
  /* falta um passo anterior (ex.: a proposta ainda não existe): leva até ele */
  for(let k=0;k<ST.passo;k++){const q=c.passos[k];if(!q||evalPronto(q)||LATCH[q.id])continue;const hq=await chega(q);if(hq){aponta(p.id,acha(q.alvo)?q.alvo:{el:hq.el,f:hq.f});try{toast('Antes falta o passo '+(k+1)+': '+q.faca)}catch(e){}ULTIMO={passo:p.id,ok:naTela(hq),como:'falta',texto:txt(hq.el)};return ULTIMO}break}
  /* outra tela que o guia não sabe abrir sozinho: o caminho no menu */
  if(p.tela&&!sameScreen(p.tela)){const m=caminho(p.tela);if(m){aponta(p.id,null);setTimeout(anel,50);try{toast('Vá para: '+(p.menu||p.tela)+' — o contorno azul mostra por onde.')}catch(e){}ULTIMO={passo:p.id,ok:naTela(m),como:'menu',texto:txt(m.el)};return ULTIMO}}
  {const r=marcaTela();if(r){aponta(p.id,r.alvo);try{toast('Este passo ainda não pode ser feito aqui: '+(p.menu||p.tela||'')+'. Siga os passos anteriores do guia.')}catch(e){}ULTIMO={passo:p.id,ok:naTela(r.h),como:'tela',texto:txt(r.h.el)};return ULTIMO}}
  try{toast('Não achei o alvo deste passo nesta tela — avise o Bruno (passo '+p.id+').',true)}catch(e){}
  ULTIMO={passo:p.id,ok:false,como:'nada'};return ULTIMO}
/* passo feito: onde ficou o que ele gravou — o primeiro valor digitado que aparece na tela do passo; senão o botão que abre (passo anterior) */
async function ondeFicou(p){
  if(!(await vai(p))){const r=await abrePor(p);if(r)return r}
  for(const d of (p.digite||[])){const v=String(d.valor||'').trim();if(v.length<3||/^\d+([.,]\d+)?$/.test(v))continue;
    const a={texto:v,frame:p.alvo&&p.alvo.frame||null,css:'td,a,b,strong,.card,li,h4,h5,h6,span,div',diz:'“'+v+'” está aqui'};const h=await espera(()=>{const x=achaTexto(a);return x},600);if(h&&await rola(h,null))return {h,alvo:{el:h.el,f:h.f,diz:a.diz}}}
  const c=cap();for(let k=ST.passo-1;k>=Math.max(0,ST.passo-4);k--){const q=c.passos[k];if(!q||!q.alvo||(q.tela&&!sameScreen(q.tela)))continue;const h=acha(q.alvo);if(h&&await rola(h,q.alvo))return {h,alvo:Object.assign({diz:'foi feito a partir de “'+txt(h.el).slice(0,40)+'”'},q.alvo)}}
  return null}
/* tela de um registro que o guia não sabe qual é: aponta o link que a abre, na tela do passo anterior */
async function abrePor(p){const t=p&&p.tela;if(!t||!/\/$/.test(t)||sameScreen(t))return null;const k=t.slice(2);
  const sel='a[href^="'+t+'"],[onclick*="\''+t+'"],[onclick*="\\"'+t+'"],[onclick*="'+k+'"]';
  const c=cap();const telas=[hashNow()];for(let i=ST.passo-1;i>=0&&telas.length<5;i--){const q=c.passos[i];const d=q&&q.tela&&!/\/$/.test(q.tela)?destino(q):null;if(d&&!telas.includes(d))telas.push(d)}
  for(const d of telas){if(hashNow()!==d){location.hash=d;await dorme(700)}let h=null;try{const e=[...document.querySelectorAll(sel)].find(visivel);if(e)h={el:e,f:null}}catch(e){}
    if(h&&await rola(h,null))return {h,alvo:{el:h.el,f:null,diz:'abra por “'+txt(h.el).slice(0,40)+'”'}}}
  return null}
/* o menor elemento visível cujo texto contém o valor */
function achaTexto(a){for(const {d,f} of docs(a)){const tx=sa(a.texto);let best=null,bl=1e9;for(const e of d.querySelectorAll(a.css)){const t=e.innerText||'';if(t.length>bl||t.length>400)continue;if(!sa(t).includes(tx)||!visivel(e))continue;best=e;bl=t.length}if(best)return {el:best,f}}return null}
/* a tela em que a pessoa está, no menu (sempre visível) */
function marcaTela(){const e=[...document.querySelectorAll('#subnav a.on,#rail button.on')].find(visivel);return e?{h:{el:e,f:null},alvo:{el:e,f:null,diz:''}}:null}
const txt=el=>String((el&&(el.innerText||el.value))||'').replace(/\s+/g,' ').trim().slice(0,80);
/* andar e voltar */
function avanca(){const p=passo();okDesde=0;try{if(box)box.classList.remove('fino')}catch(e){}/* v246 */if(p){ST.feitos[p.id]=1;LATCH[p.id]=1}REVER=null;FOCO=null;ST.passo++;mostrar=false;sv(ST);desenha()}
function proximo(){const c=cap();return c&&c.passos?c.passos[ST.passo+1]||null:null}
/* o passo seguinte, se já foi feito enquanto o guia confirmava este, fica valendo (passos que olham a tela: aba aberta, janela aberta) */
function olhaAdiante(){const c=cap();if(!c)return;for(let k=ST.passo+1;k<=ST.passo+2;k++){const q=c.passos[k];if(!q)break;if(!LATCH[q.id]&&evalPronto(q)){LATCH[q.id]=1}else if(!LATCH[q.id])break}}
/* fotos do treino: o estado em que cada passo começa (só no MODO TREINO; nunca a base real) */
const treino=()=>!!window.__TREINO;
let _pj=null,_pjs=null;
function captura(){const o={db:{},deal:null,np:null,hash:hashNow()};try{for(const k of Object.keys(S.db)){if(k==='produtos'){const a=S.db.produtos;if(_pj===a&&_pjs){o.db[k]=_pjs}else{_pjs=JSON.stringify(a);_pj=a;o.db[k]=_pjs}continue}o.db[k]=JSON.stringify(S.db[k])}
  o.deal=S.deal||null;o.np=S.np?JSON.stringify(S.np):null}catch(e){return null}return o}
function restaura(o){if(!o||!treino())return false;try{Object.keys(S.db).forEach(k=>{if(!(k in o.db))delete S.db[k]});Object.keys(o.db).forEach(k=>{S.db[k]=JSON.parse(o.db[k])});_pj=null;_pjs=null;
  S.deal=o.deal;if(o.np){/* a tela nova guarda S.np numa constante: devolve o estado no MESMO objeto */const n=JSON.parse(o.np);if(S.np&&typeof S.np==='object'){Object.keys(S.np).forEach(k=>delete S.np[k]);Object.assign(S.np,n)}else S.np=n}try{const ov=document.getElementById('np-ov');if(ov)ov.remove()}catch(e){}try{save()}catch(e){}try{render()}catch(e){}return true}catch(e){console.error('guia restaura',e);return false}}
function entra(p){const k=ST.cap+'|'+ST.passo;if(NOPASSO===k)return;NOPASSO=k;FOCO=null;if(treino()&&!SNAP.has(p.id)&&!evalPronto(p)&&!LATCH[p.id]){const f=captura();if(f)SNAP.set(p.id,f)}}
function fotoProxima(){const q=proximo();if(q&&treino()&&!SNAP.has(q.id)&&!evalPronto(q)){const f=captura();if(f)SNAP.set(q.id,f)}}
function volta236(){if(ST.passo>0)ST.passo--;else if(ST.cap>0){ST.cap--;ST.passo=Math.max(0,(cap().passos||[]).length-1)}
  mostrar=false;okDesde=0;FOCO=null;const c=cap();const p=passo();
  /* este passo e os seguintes deixam de contar */
  if(c){c.passos.slice(ST.passo).forEach(q=>{delete LATCH[q.id];delete VI[q.id];delete ST.feitos[q.id]})}
  let desfez=false;if(p&&treino()&&SNAP.has(p.id)&&evalPronto(p)){desfez=restaura(SNAP.get(p.id));if(desfez&&c)c.passos.slice(ST.passo+1).forEach(q=>SNAP.delete(q.id))}
  REVER=p&&evalPronto(p)?p.id:null;NOPASSO=ST.cap+'|'+ST.passo;sv(ST);ultimo='';desenha();
  if(p){setTimeout(()=>{mostra236().then(r=>{if(desfez)try{toast('Voltei o treino para o começo deste passo'+(p.feito&&p.feito.voltou?' — '+p.feito.voltou:'')+'.')}catch(e){}})},desfez?350:50)}}
window.GUIA={
  iniciar(i){ST={on:true,cap:i||0,passo:0,min:false,feitos:{},lista:false,ordem:ORD};try{if(window.GUIAREL)GUIAREL.zera()}catch(e){}sv(ST);mostrar=false;okDesde=0;zera236();ultimo='';desenha()},
  continuar(){ST.on=true;ST.lista=false;sv(ST);desenha()},
  fechar(){ST.on=false;sv(ST);desenha()},
  min(){ST.min=!ST.min;sv(ST);desenha()},
  cap(i){try{if(window.GUIAREL)GUIAREL.comeca(i)}catch(e){}ST.ordem=ORD;ST.cap=i;ST.passo=0;ST.lista=false;sv(ST);mostrar=false;okDesde=0;zera236();/* pula os passos que já estão feitos no sistema */const c=cap();while(c&&c.passos[ST.passo]&&evalPronto(c.passos[ST.passo])&&c.passos[ST.passo].pula!==false)ST.passo++;sv(ST);desenha()},
  volta(){volta236()},
  lista(v){ST.lista=v!==false;sv(ST);desenha()},
  mostra(){return mostra236()},
  segue(){const p=passo();REVER=null;if(p&&(evalPronto(p)||LATCH[p.id]))avanca();else desenha()},
  vi(id){if(id)return !!VI[id];const p=passo();if(p){VI[p.id]=1;tick()}return true},
  colunaDe:colunaDe,limpaFiltros:limpaFiltros,abreNegocio:abreNegocio,_fotos:()=>[...SNAP.keys()],
  _rever(id){GUIA._ir(id);const p=passo();NOPASSO=ST.cap+'|'+ST.passo;FOCO=null;okDesde=0;REVER=p&&evalPronto(p)?p.id:null;ultimo='';desenha();return !!REVER},
  _ultimo:()=>ULTIMO,
  _corrige(){try{if(CF&&CF.bot)CF.bot.fn()}catch(e){}},
  _ir(id){CAPS().forEach((c,ci)=>(c.passos||[]).forEach((x,pi)=>{if(x.id===id){ST.on=true;ST.cap=ci;ST.passo=pi;ST.lista=false}}));sv(ST);ultimo='';desenha()},
  _camposDe(id){let p=null;for(const c of CAPS())for(const x of c.passos||[])if(x.id===id)p=x;const h=p&&acha(p.alvo);ESCOPO=null;const c=confereCampos(p,h);return c&&c.rows.map(r=>({campo:r.campo,ok:r.ok,agora:r.agora,tag:r.el&&(r.el.tagName+'#'+r.el.id+'.'+r.el.className)}))},
  /* 14/12/2026: para a conferência automática do guia — os mesmos campos que o guia confere, na ordem de p.digite */
  _els(){const p=passo();const h=p&&acha(p.alvo);const c=confereCampos(p,h);return c?c.rows.map(r=>r.el||null):null},
  _campos(){const p=passo();const h=p&&acha(p.alvo);const c=confereCampos(p,h);return c&&c.rows.map(r=>({campo:r.campo,ok:r.ok,agora:r.agora,bloq:r.bloq}))},
  copia(v){try{navigator.clipboard.writeText(v);toast('Copiado: '+v)}catch(e){}},
  estado:()=>JSON.parse(JSON.stringify(ST)),
  /* v337: quem parou no meio com a ordem antiga continua no MESMO passo (achado pelo id) */
  _ordem(antes){if(ST.ordem===ORD)return;const l=antes[ST.cap];let alvo=null,fim=false;if(l&&l.length&&(ST.cap||ST.passo)){fim=ST.passo>=l.length;alvo=l[Math.min(ST.passo,l.length-1)]}
    if(alvo)CAPS().forEach((c,ci)=>(c.passos||[]).forEach((x,pi)=>{if(x.id===alvo){ST.cap=ci;ST.passo=pi+(fim?1:0)}}));ST.ordem=ORD;sv(ST)},
  _redesenha(){ultimo='';desenha()},
  _tick:tick,_acha:acha,_pronto:evalPronto,_entLugar:entLugar
};
/* Início: "Aprender fazendo" no lugar de "Carregar história demo" */
const BOT='<button class="inicio-more-btn" type="button" style="margin-left:8px" id="guia124-btn" onclick="GUIA.iniciar(0)" title="Monte você mesmo, passo a passo, a empresa: primeiro a Base, depois cada departamento, com os relatórios mexendo ao lado"><i class="bi bi-mortarboard me-1"></i>Aprender fazendo</button>';
const _home=SCREENS.home;
if(typeof _home==='function')SCREENS.home=function(){let h=_home.apply(this,arguments);if(typeof h!=='string')return h;
  const k=h.match(/<button[^>]*id="demo124-btn"[\s\S]*?<\/button>/);if(k)h=h.replace(k[0],BOT);else if(h.indexOf('guia124-btn')<0){const i=h.indexOf('Começar do zero</button>');if(i>0){const j=i+'Começar do zero</button>'.length;h=h.slice(0,j)+BOT+h.slice(j)}}
  return h};
/* the demo button may also be inserted after render: swap it there too */
setInterval(()=>{try{const b=document.getElementById('demo124-btn');if(b){b.insertAdjacentHTML('afterend',BOT);b.remove()}}catch(e){}},700);
setInterval(tick,400);
window.addEventListener('hashchange',()=>{setTimeout(desenha,50)});
const go=()=>{try{if(ST.on)desenha();if(typeof route==='function'&&route().k==='home')renderMain()}catch(e){}};
if(document.readyState==='complete')go();else window.addEventListener('load',go);
})();
