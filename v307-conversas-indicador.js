/* =====================================================================================================
   v307 · AS CONVERSAS COM O INDICADOR DENTRO DO PIPELINE (Bruno, 14/12/2026)
   "Quero ter certeza de que o histórico de conversas com o indicador também pode ser acrescentado dentro do Pipeline."
   Na ficha da negociação, aba Histórico, depois do histórico do cliente, entra o bloco CONVERSAS COM O INDICADOR:
     · para cada parceiro ligado à negociação (indicador, arquitetura, gerenciadora — o vínculo com o cadastro), as
       interações dele registradas no CRM, da mais nova para a mais antiga (data, quem falou, tipo, resumo);
     · o botão "Registrar conversa" abre o formulário de interação do CRM já com o parceiro escolhido; ao salvar,
       a pessoa volta sozinha para esta negociação, na aba Histórico, com a conversa nova na lista.
   Uma fonte: as interações do CRM (CRM_T.interacoes) — nada é copiado; quem grava é o próprio formulário do CRM.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v307conv)return;window.__v307conv=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const N0=v=>(+v||0).toLocaleString('pt-BR');
const nz=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const cur=()=>(location.hash||'').split('?')[0];
const br=d=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(d||''));return m?m[3]+'/'+m[2]+'/'+m[1]:String(d||'—')};
const st=window.V307C=window.V307C||{aberto:{}};
const PAPEL={indicador:'Indicador',arquitetura:'Arquitetura',gerenciadora:'Gerenciadora'};
const PS=()=>T(()=>S.db.parceiros,[])||[];
const INT=()=>T(()=>window.CRM_T.interacoes,[])||[];

/* os parceiros ligados à negociação: pelo vínculo (n.parceiros); sem vínculo, pelo nome escrito em Fontes do negócio */
function parceirosDe(n){const out=[];const visto=new Set();const ps=PS();
  const porId=id=>{let p=ps.find(x=>String(x.id)===String(id)),k=0;while(p&&p.merged_into&&k++<10)p=ps.find(x=>String(x.id)===String(p.merged_into));return p||null};
  Object.keys(PAPEL).forEach(r=>{let p=n.parceiros&&n.parceiros[r]?porId(n.parceiros[r]):null;
    if(!p){const nm=nz((n.fontes||{})[r]);if(nm)p=ps.find(x=>!x.inativo&&nz(x.nome)===nm)||null;if(p&&p.merged_into)p=porId(p.id)}
    if(!p)return;const ja=out.find(o=>o.p.id===p.id);if(ja){ja.papeis.push(PAPEL[r]);return}if(visto.has(p.id))return;visto.add(p.id);out.push({p,papeis:[PAPEL[r]]})});
  return out}
function conversas(p){if(p.crm_id==null||p.crm_id==='')return [];return INT().filter(i=>String(i.parceiro_id)===String(p.crm_id)).sort((a,b)=>String(b.data||'').localeCompare(String(a.data||''))||(+b.id||0)-(+a.id||0))}

function css(){if(document.getElementById('v307-css'))return;const s=document.createElement('style');s.id='v307-css';s.textContent=`
.v307-p{border:1px solid var(--bd,rgba(127,127,127,.2));border-radius:12px;padding:10px 12px;margin-bottom:10px}
.v307-it{border-left:3px solid #7e22ce;padding:5px 0 5px 10px;margin-top:8px}
.v307-it .m{font-size:11px;opacity:.75}.v307-it .t{font-size:13px;white-space:pre-wrap;word-break:break-word}
.v307-tag{display:inline-block;font-size:10.5px;border-radius:999px;padding:0 8px;margin-left:6px;background:rgba(126,34,206,.12);color:#6b21a8}
.v307-mais{font-size:12px;color:#1d5fb3;cursor:pointer;text-decoration:underline;background:none;border:0;padding:0;margin-top:8px}`;document.head.appendChild(s)}
function bloco(n){const lig=parceirosDe(n);
  const corpo=lig.length?lig.map(({p,papeis})=>{const xs=conversas(p);const tudo=!!st.aberto[p.id];const mostra=tudo?xs:xs.slice(0,3);
    const semCrm=p.crm_id==null||p.crm_id==='';
    return `<div class="v307-p"><div class="d-flex justify-content-between align-items-center gap-2 flex-wrap"><div style="min-width:0"><b>${E(p.nome)}</b><span class="v307-tag">${E(papeis.join(' · '))}</span><div class="sub" style="font-size:11.5px">${xs.length?`${N0(xs.length)} ${xs.length===1?'conversa registrada':'conversas registradas'} no CRM · última em ${E(br(xs[0].data))}`:(semCrm?'este parceiro ainda não está no CRM de Relacionamento':'nenhuma conversa registrada no CRM ainda')}</div></div>
      ${semCrm?'':`<button type="button" class="btn-soft" style="font-size:12px;white-space:nowrap" onclick="V307C.registrar('${J(n.id)}','${J(p.id)}')"><i class="bi bi-plus-lg me-1"></i>Registrar conversa</button>`}</div>
      ${mostra.map(i=>`<div class="v307-it"><div class="m">${E(br(i.data))} · <b>${E(i.responsavel||i.criado_por||'—')}</b>${i.tipo_contato?' · '+E(i.tipo_contato==='Outro'&&i.tipo_outro?i.tipo_outro:i.tipo_contato):''}${i.contato_nome?' · com '+E(i.contato_nome):''}${i.resultado?`<span class="v307-tag">${E(i.resultado)}</span>`:''}</div><div class="t">${E(i.resumo||'(sem resumo)')}</div></div>`).join('')}
      ${xs.length>3?`<button type="button" class="v307-mais" onclick="V307C.aberto['${J(p.id)}']=${tudo?'false':'true'};V307C.redesenha()">${tudo?'mostrar só as 3 últimas':`ver as ${N0(xs.length)} conversas`}</button>`:''}</div>`}).join('')
    :'<div class="sub" style="font-size:12.5px">Esta negociação não tem indicador, arquitetura nem gerenciadora ligados ao cadastro de parceiros. Escolha em “Fontes do negócio” (aba Comercial) e as conversas aparecem aqui.</div>';
  return `<div id="v307-bloco" data-neg="${E(n.id)}" class="mt-3"><div class="v162-h sub mb-2">CONVERSAS COM O INDICADOR</div>${corpo}<div class="sub mt-1" style="font-size:11px"><i class="bi bi-people me-1"></i>CRM › Interações · a mesma lista do parceiro, sem cópia</div></div>`}

/* abre o formulário de interação do CRM com o parceiro já escolhido e volta para a negociação depois de salvar */
st.registrar=(nid,pid)=>{const p=PS().find(x=>String(x.id)===String(pid));if(!p||p.crm_id==null)return;
  st.volta={deal:nid,n:INT().length,t0:Date.now(),abriu:false};S.deal=null;location.hash='#/crminteracoes';
  let k=0;const iv=setInterval(()=>{k++;try{const f=document.getElementById('crmFrame');const w=f&&f.contentWindow;
    if(w&&typeof w.openInteracao==='function'&&f.contentDocument&&f.contentDocument.body&&(!w.systaagReady||w.systaagReady())){clearInterval(iv);w.openInteracao({parceiro_id:p.crm_id});if(st.volta)st.volta.abriu=true;return}}catch(e){}
    if(k>40){clearInterval(iv);st.volta=null}},300)};
st.redesenha=()=>{const el=document.getElementById('v307-bloco');const n=el&&T(()=>S.db.negociacoes.find(x=>String(x.id)===el.dataset.neg),null);if(n)el.outerHTML=bloco(n)};
function volta(){const v=st.volta;if(!v)return;
  if(!/^#\/crm/.test(cur())||Date.now()-v.t0>30*60*1000){st.volta=null;return}                    /* saiu do CRM por conta própria: não puxa de volta */
  if(INT().length>v.n){st.volta=null;S.deal=v.deal;S.dealTab='historico';location.hash='#/pipeline';T(()=>render())}}

function passo(){if(cur()!=='#/pipeline'||typeof S==='undefined'||!S.deal||S.dealTab!=='historico')return;
  if(document.getElementById('v307-bloco'))return;
  const n=T(()=>S.db.negociacoes.find(x=>String(x.id)===String(S.deal)),null);if(!n)return;
  const pe=[...document.querySelectorAll('div.sub')].find(d=>/Base › Histórico do cliente/.test(d.textContent||''));
  const topo=pe||[...document.querySelectorAll('.v162-h')].pop();if(!topo)return;css();
  if(pe)pe.insertAdjacentHTML('afterend',bloco(n));else topo.parentElement.insertAdjacentHTML('beforeend',bloco(n))}
let agendado=false;const mo=new MutationObserver(()=>{if(agendado)return;agendado=true;Promise.resolve().then(()=>{agendado=false;try{passo()}catch(e){console.error('v307',e)}})});
const ini=()=>{if(!document.body||!document.getElementById('main')){setTimeout(ini,200);return}mo.observe(document.body,{childList:true,subtree:true});T(()=>passo())};ini();
setInterval(()=>{try{volta()}catch(e){}},700);
})();
