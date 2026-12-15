/* =====================================================================================================
   v306 · A RT VEM DO CRM SEM CONFIRMAR + "CRIAR OPORTUNIDADE" NA PRIMEIRA TELA DO CRM (Bruno, 14/12/2026)
   "Uma vez criada a oportunidade no CRM, não deveria ser preciso confirmar de novo o que já está no CRM, como a RT.
    Se a RT foi escolhida no CRM, ela segue para o Pipeline sem confirmação. E precisamos poder criar uma oportunidade
    a partir da primeira tela [Painel de Ações]."
   §1 RT sem confirmar
      Antes: a ficha da negociação mostrava "Sugerido pela origem do negócio: <parceiro> [Confirmar]" e, sem o clique,
      ninguém recebia RT (0%) — a proposta nascia sem a RT do parceiro.
      Agora: a mesma ação do botão Confirmar (A.rtRecAdd — o % vem do "Tipo de parceria" do parceiro, regra v187) roda
      sozinha, para TODOS os parceiros que a ficha sugeria (15/12: "o nome já está lá" — sem tipo de parceria entra com 0% e a %
      aparece quando o tipo for definido; a própria TAAG não recebe RT), em três momentos:
        · quando a oportunidade nasce (CRM › Criar oportunidade, Pipeline › Nova oportunidade — tudo passa por A.novaNegociacao);
        · quando alguém abre a ficha de uma negociação aberta que ainda não tem recebedor (as que já existiam);
        · antes de montar a proposta a partir da negociação.
      Uma vez só por conjunto de parceiros (n.v306_rt): se alguém TIRAR o recebedor à mão, ele não volta sozinho.
      Negociação decidida ou com proposta vendida não é tocada (a ficha já não sugeria nada nesses casos).
   §2 CRM: o botão "Criar oportunidade" entra na barra de cima do CRM, ao lado de "Registrar interação" — aparece no
      Painel de Ações (a primeira tela) e em todas as telas do CRM; abre o mesmo formulário de CRM › Oportunidades.
   §3 Aprender fazendo: o passo "clique em Confirmar" (c1p20) vira "veja que a RT já veio" — o botão não existe mais ali.
   ===================================================================================================== */
(function(){
'use strict';
/* 14/12 (auditoria): outra camada do mesmo dia (v306-kit-na-solucao.js) já usa window.__v306 — com o mesmo nome esta camada saía
   na primeira linha e nada dela funcionava no link publicado. Nome próprio: __v306rt / V306RT. */
if(window.__v306rt)return;window.__v306rt=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const cur=()=>(location.hash||'').split('?')[0];
const NEG=()=>T(()=>S.db.negociacoes,[])||[];
const st=window.V306RT=window.V306RT||{};

/* ═════════════ §1 RT sem confirmar ═════════════ */
/* os parceiros que a ficha sugere para esta negociação: lidos da própria ficha (uma regra só — a do cartão "RT — quem recebe") */
function sugeridos(id){if(typeof dealDrawer!=='function')return [];const d0=S.deal,t0=S.dealTab;let h='';
  try{S.deal=id;S.dealTab='comercial';h=String(dealDrawer()||'')}catch(e){h=''}finally{S.deal=d0;S.dealTab=t0}
  const out=[];const re=/A\.rtRecAdd\('([^']+)','([^']+)'\),'Recebedor da RT confirmado'\)/g;let m;
  while((m=re.exec(h)))if(m[1]===String(id)&&!out.includes(m[2]))out.push(m[2]);return out}
/* 15/12/2026 (Bruno): "não quero ter de confirmar — o nome já está lá, então sabemos que ele recebe uma porcentagem".
   Todo parceiro sugerido entra sozinho. A % é a do "Tipo de parceria" dele (v187); sem tipo entra com 0% e a % aparece
   sozinha quando o tipo for definido (v187 sincroniza). Só a própria TAAG, quando aparece como indicador/arquiteto, não recebe RT. */
const nz6=s=>String(s==null?'':s).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const naoEhACasa=pid=>{const p=(T(()=>S.db.parceiros,[])||[]).find(x=>String(x.id)===String(pid));return !!p&&!/^(taag( brasil| acoustic| acustica)?|fpbn|focal( fpbn)?)$/.test(nz6(p.nome))}; /* 15/12: a FPBN (Focal, empresa do grupo) também não recebe RT */
let ocupado=false;
function auto(id){if(ocupado||!id||typeof A!=='object'||typeof A.rtRecAdd!=='function')return 0;
  const n=NEG().find(x=>String(x.id)===String(id));if(!n||n.resultado)return 0;                 /* só negociação aberta */
  if((n.rt_rec||[]).length)return 0;
  ocupado=true;let feitos=0;
  try{const ps=sugeridos(n.id).filter(naoEhACasa);if(!ps.length)return 0;const sig=ps.join(',');if(n.v306_rt===sig)return 0;   /* já foi aplicado e alguém tirou: não volta */
    n.v306_rt=sig;ps.forEach(pid=>{try{A.rtRecAdd(n.id,pid);feitos++}catch(e){}});
    if(feitos)T(()=>save())}finally{ocupado=false}
  return feitos}
st.auto=auto;
function ligaAcoes(){if(typeof A!=='object')return false;let ok=true;
  const w=(k,fn)=>{if(typeof A[k]!=='function'){ok=false;return}if(A[k].__v306)return;const f=A[k];A[k]=fn(f);Object.keys(f).forEach(x=>{try{A[k][x]=f[x]}catch(e){}});A[k].__v306=true};
  w('novaNegociacao',f=>function(){const id=f.apply(this,arguments);T(()=>auto(id));return id});
  w('montarProposta',f=>function(nid){T(()=>auto(nid));return f.apply(this,arguments)});
  return ok}
if(!ligaAcoes()){let k=0;const iv=setInterval(()=>{if(ligaAcoes()||++k>60)clearInterval(iv)},300)}
/* a ficha aberta de uma negociação que já existia: aplica e redesenha */
let ultimo='';
/* o que sobra do "Sugerido … [Confirmar]": a TAAG sai da lista; quem foi tirado à mão pode voltar por "Incluir" (não é confirmação) */
function limpa(){document.querySelectorAll('button[onclick*="Recebedor da RT confirmado"]').forEach(b=>{if(b.dataset.v306)return;b.dataset.v306='1';
  const m=/A\.rtRecAdd\('[^']+','([^']+)'\)/.exec(b.getAttribute('onclick')||'');
  if(m&&!naoEhACasa(m[1])){const linha=b.closest('div');if(linha)linha.remove();return}
  b.textContent='Incluir'})}
function ficha(){if(cur()!=='#/pipeline'||typeof S==='undefined'||!S.deal){ultimo='';return}
  T(()=>limpa());if(ultimo===String(S.deal))return;ultimo=String(S.deal);
  if(auto(S.deal))T(()=>render())}

/* ═════════════ §2 CRM: Criar oportunidade na barra de cima ═════════════ */
function botaoCRM(){const fr=document.getElementById('crmFrame');if(!fr)return;let d;try{d=fr.contentDocument}catch(e){return}
  if(!d||!d.body||typeof window.crmCriarOportunidade!=='function')return;
  const reg=d.querySelector('.topbar button[onclick="openInteracao()"]');if(!reg||d.getElementById('v306-oport'))return;
  const b=d.createElement('button');b.id='v306-oport';b.className='btn';b.type='button';b.title='Criar uma oportunidade: ela nasce no CRM e passa a viver no Comercial › Pipeline';
  b.setAttribute('onclick','window.parent.crmCriarOportunidade()');
  b.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 22V4a1 1 0 0 1 1-1h11l-1.5 4L16 11H5"></path></svg> Criar oportunidade';
  reg.parentElement.insertBefore(b,reg)}

/* ═════════════ §3 Aprender fazendo: c1p20 ═════════════ */
function guia(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;let ok=false;
  caps.forEach(k=>(k.passos||[]).forEach(p=>{if(p.id!=='c1p20')return;ok=true;if(p.__v306)return;p.__v306=true;
    p.faca='Veja o cartão “RT — quem recebe”: a PRADO ARQUITETURA já está lá com 10%. Nada para confirmar — a RT veio do cadastro do parceiro no CRM.';
    p.alvo={css:'[data-rtcard="1"]',texto:'RT — quem recebe',frame:null};
    p.porque='A RT escolhida no parceiro (Tipo de parceria) segue sozinha para a negociação e, daqui, para a proposta.'}));
  return ok}
if(!guia()){let g=0;const tg=setInterval(()=>{if(guia()||++g>80)clearInterval(tg)},300)}

/* ═════════════ ligação ═════════════ */
setInterval(()=>{try{if(/^#\/crm/.test(cur()))botaoCRM()}catch(e){}},700);
let agendado=false;const mo=new MutationObserver(()=>{if(agendado)return;agendado=true;Promise.resolve().then(()=>{agendado=false;try{ficha()}catch(e){console.error('v306',e)}})});
const ini=()=>{const m=document.getElementById('main');if(!m){setTimeout(ini,200);return}mo.observe(document.body,{childList:true,subtree:true});T(()=>ficha())};ini();
window.addEventListener('hashchange',()=>setTimeout(()=>{T(()=>ficha())},0));
})();
