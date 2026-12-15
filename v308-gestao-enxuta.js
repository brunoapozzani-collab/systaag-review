/* v308 · Comercial › Gestão enxuta — 15/12/2026 (Bruno)
   "goals · Pipeline de Vendas e Relacionamento · TAAG should be the second thing we see · then go down ·
    everything above it feels like fluff · whenever we click on the proposal, client or whatever information
    it should go where this information is being captured from"

   1. VISÃO GERAL abre em METAS (o bloco "Propostas vendidas 2026 × meta"), depois o bloco do PIPELINE, depois o resto.
      O que ficava acima do Pipeline sai DESTA aba (os números continuam nas telas donas):
        fileira de 5 números · Foco (mora na aba Comercial — v305) · O que já aconteceu (demais abas) ·
        Obras em trabalho (Operação › Obras) · Pré-vendas (Projetos) · Onde paramos (aba Comercial).
   2. UM CLIQUE, O MESMO NÚMERO, NA TELA DONA:
        negociações em aberto  → Comercial › Pipeline, só as negociações que formam o número (V305.irSet)
        propostas / obras / etc → o painel curto é pulado: abre direto a tela de destino já filtrada (o mesmo motor da v155/v156)
        R$ vendido de uma unidade → as propostas vendidas daquela unidade (ia para Pós-venda › Visão geral)
      negociações já decididas (fechadas, perdidas, no futuro) → CRM › Oportunidades, só as do número (14:08, Bruno)
   Guarda própria (__v308gest): duas camadas com a mesma guarda = a segunda morre calada (v306, 15/12). */
(function(){
if(window.__v308gest)return;window.__v308gest=true;
const st=window.V308G=window.V308G||{};
const T=(f,d)=>{try{return f()}catch(e){return d}};
const cur=()=>(location.hash||'').split('?')[0];
const naGestao=()=>cur()==='#/gestao';
const sub=()=>T(()=>S.gSub,'')||'geral';
const NEG=()=>T(()=>S.db.negociacoes,[])||[];
const noPipe=n=>!n.resultado||n.resultado==='sem_status';            /* o que a tabela do Pipeline mostra em "Agora" */
const nums=el=>{const t=String(T(()=>el.innerText||el.textContent,'')||'');return (t.match(/\d[\d.]*/g)||[]).map(x=>+x.replace(/\./g,''))};

function css(){if(document.getElementById('v308-css'))return;const s=document.createElement('style');s.id='v308-css';
  s.textContent=`body[data-v308="geral"] #main > #v191-hist,body[data-v308="geral"] #main > #v146-obras,body[data-v308="geral"] #main > #v161e-pvg,
body[data-v308="geral"] #main > #v305-foco,body[data-v308="geral"] #main > .v308-fora{display:none!important}
body[data-v308g] #v155-ov:not(.v308-fica){visibility:hidden!important}`;document.head.appendChild(s)}

/* ───────── 1 · a ordem da Visão Geral ───────── */
function ordem(m){
  const geral=naGestao()&&sub()==='geral';
  const quer=geral?'geral':'';if((document.body.getAttribute('data-v308')||'')!==quer){if(quer)document.body.setAttribute('data-v308',quer);else document.body.removeAttribute('data-v308')}
  if(!geral)return;
  [...m.children].forEach(k=>{if(k.classList.contains('v308-fora'))return;
    const t=String(k.textContent||'').replace(/\s+/g,' ').trim();
    if((k.classList.contains('row')&&/^\$?\s*VENDIDO \d{4}/.test(t))||(k.classList.contains('card')&&/^💬?\s*Onde paramos com cada cliente/.test(t))||(k.classList.contains('sub')&&/^Dica: clique em qualquer número/.test(t))){
      k.classList.add('v308-fora');k.setAttribute('aria-hidden','true')}})}

/* ───────── 2 · as portas ───────── */
/* negociações: se TODAS estão no Pipeline de agora e a conta bate com o número clicado → Pipeline nelas; senão, o clique antigo */
function paraPipeline(xs,lb,el){if(!xs||!xs.length||!xs.every(noPipe))return false;
  const ns=nums(el);if(el&&ns.length&&!ns.includes(xs.length))return false;
  if(!(window.V305&&typeof V305.irSet==='function'))return false;
  T(()=>{const o=document.getElementById('v155-ov');if(o)o.remove();document.querySelectorAll('.vd-ov').forEach(x=>x.remove())});
  V305.irSet(xs.map(n=>n.id),lb);return true}
/* 15/12/2026 (Bruno, 14:08): número com negociações já decididas (fechadas, perdidas, no futuro) abre CRM › Oportunidades —
   é lá que todas as negociações estão registradas; o Pipeline só mostra as de agora. O mesmo motor de filtro da v156. */
const N0=v=>(+v||0).toLocaleString('pt-BR');
function paraCRM(xs,lb,el){if(!xs||!xs.length)return false;
  const ns=nums(el);if(el&&ns.length&&!ns.includes(xs.length))return false;
  const W=window.V156;if(!W||typeof W.ir!=='function'||typeof W.crm!=='function')return false;
  T(()=>{const o=document.getElementById('v155-ov');if(o)o.remove();document.querySelectorAll('.vd-ov').forEach(x=>x.remove())});
  W.ir({path:'#/crmoport',lb:N0(xs.length)+' · '+lb,unid:'negociações',recs:xs.map(n=>({ids:[String(n.id)],name:n.cliente_nome||n.codinome||String(n.id)})),nav(){W.crm('oport')}});return true}
const paraDona=(xs,lb,el)=>paraPipeline(xs,lb,el)||paraCRM(xs,lb,el);
function portas(m){
  /* b) R$ vendido de cada unidade: a mesma porta do "N propostas" do mesmo cartão */
  const pv=m.querySelector('#v146-propostas');if(pv)pv.querySelectorAll('[onclick*="V138_go(\'#/posvisao\'"]').forEach(e=>{
    if(!/^R\$/.test(String(e.textContent||'').trim()))return;let c=e.parentElement,irm=null;
    for(let k=0;k<4&&c&&c!==pv&&!irm;k++,c=c.parentElement)irm=[...c.querySelectorAll('[onclick*="V156.gestaoProp(\'"]')].find(a=>/gestaoProp\('[a-z_]+'\)/.test(a.getAttribute('onclick')));
    if(!irm)return;e.setAttribute('onclick',irm.getAttribute('onclick'));e.setAttribute('title','abrir as propostas vendidas desta unidade');e.setAttribute('data-v308','rs')})}

/* a) todo número de negociações da Gestão passa pelo painel curto (V161D.abrir, chamado pela v161e) — é ali que se decide:
      o código do clique diz o filtro; se as negociações estão TODAS no Pipeline de agora e a conta bate com o número → Pipeline nelas */
const NEGRE=/negGo\(|V156\.negF\(|S\.negF\s*=/;
function capNeg(code){const f0=S.negF,ng=window.negGo,W=window.V156,nf=W&&W.negF;let F=null;
  try{window.negGo=i=>{S.negF=Object.assign({},(window.__ND||[])[i])};if(W)W.negF=G=>{const c=S.comF||{};S.negF=Object.assign({},c.frente?{frente:c.frente}:{},c.cons?{cons:c.cons}:{},G)};
    S.negF=null;new Function('event',String(code).replace(/(^|[^.\w])location\.hash\s*=/g,'$1void ')).call(null,{stopPropagation(){},preventDefault(){}});F=S.negF}catch(e){F=null}
  finally{window.negGo=ng;if(W)W.negF=nf;S.negF=f0}return F}
/* c) números registrados na v158 (V158.go): negociações em aberto → Pipeline */
function embrulha(){const V=window.V158;if(V&&typeof V.go==='function'&&!V.go.__v308){const go0=V.go;
    V.go=function(k,el){if(naGestao()){const g=T(()=>V._g[k],null);
        if(g&&g.kind==='negs'){const xs=T(()=>g.f(),null);if(xs&&paraDona(xs,g.lb,el))return}}
      return go0.apply(this,arguments)};V.go.__v308=true}
  const D=window.V161D;if(D&&typeof D.abrir==='function'&&!D.abrir.__v308){const ab0=D.abrir;
    D.abrir=function(spec){try{if(naGestao()&&spec&&spec.unid==='negociações'&&NEGRE.test(String(spec.code||''))){
          const F=capNeg(spec.code);const xs=F?T(()=>NEG().filter(n=>negMatch(n,F)),null):null;
          const big=/^\d[\d.]*$/.test(String(spec.big||''))?+String(spec.big).replace(/\./g,''):null;
          if(xs&&big===xs.length&&paraDona(xs,String(spec.lb||'').replace(/^Em jogo · /,'')||'negociações',null))return}}catch(e){console.error('v308 abrir',e)}
      return ab0.apply(this,arguments)};D.abrir.__v308=true}}

/* d) o painel curto é pulado quando o destino é OUTRA tela: um clique, já filtrado.
      (a v161e pára o clique na janela antes de qualquer outra camada — por isso a decisão é no painel, não no clique) */
function painel(){const ov=document.getElementById('v155-ov');if(!ov||ov.__v308)return;ov.__v308=true;
  const b=ov.querySelector('.v155-go');const dest=String(T(()=>b.querySelector('small').textContent,'')||'');
  if(!b||!dest||/Comercial › Gestão/.test(dest)){ov.classList.add('v308-fica');return}                  /* sem destino, ou o destino é a própria Gestão: o painel fica */
  try{b.click()}catch(e){console.error('v308 painel',e)}
  setTimeout(()=>{if(document.body.contains(ov))ov.classList.add('v308-fica')},500)}

function passo(){embrulha();const m=document.getElementById('main');if(!m)return;
  if(!naGestao()){if(document.body.hasAttribute('data-v308'))document.body.removeAttribute('data-v308');if(document.body.hasAttribute('data-v308g'))document.body.removeAttribute('data-v308g');return}
  if(!document.body.hasAttribute('data-v308g'))document.body.setAttribute('data-v308g','1');
  css();ordem(m);portas(m);painel()}
let ag=false;const mo=new MutationObserver(()=>{if(ag)return;ag=true;Promise.resolve().then(()=>{ag=false;try{passo()}catch(e){console.error('v308',e)}})});
const ini=()=>{if(!document.body||!document.getElementById('main')){setTimeout(ini,200);return}mo.observe(document.body,{childList:true,subtree:true});T(()=>passo())};ini();
window.addEventListener('hashchange',()=>T(()=>passo()));
})();
