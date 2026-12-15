/* =====================================================================================================
   v308 · ACHAR UMA PROPOSTA NA BASE PARA EXCLUIR (Bruno, 15/12/2026)
   "I couldn't find this proposal in the base so that I could delete it. I need to be able to delete a proposal,
    but I have no option if I can't find it!"
   A proposta ESTAVA na Base (Base › Clientes · Obras · Propostas) e a lixeira dela funcionava. O que impedia de achar:
     1. a caixa de busca e a árvore ficavam DEPOIS do quadro laranja "Conferência da árvore" (33 pontos, quase 1.000 px
        de altura) — abrindo a tela não se via nem busca nem proposta;
     2. buscando um número, a lista ainda trazia as 30 "propostas sem cliente cadastrado" que nada tinham a ver com a busca;
     3. em Comercial › Propostas (onde a pessoa está olhando a proposta) não havia caminho para o registro dela na Base;
     4. a lixeira de cada linha era um ícone apagado (55% de opacidade).
   O que esta camada faz (só aparência e caminho — nenhum dado, nenhuma regra de exclusão muda; excluir continua SÓ na Base,
   pela Lixeira restaurável da v155):
     · Base › Clientes · Obras · Propostas: a busca e a árvore sobem para o topo; a Conferência vai para depois da árvore,
       recolhida, com um atalho no topo que diz quantos pontos há e leva até ela;
     · a busca também filtra as propostas sem cliente (e diz "N de M");
     · Comercial › Propostas: cada linha ganha o botão "abrir na Base" — cai na Base já filtrada naquela proposta,
       com a linha em destaque e a lixeira ao lado;
     · a lixeira das linhas da árvore fica bem visível.
     · a proposta excluída não volta: ver "fantasmas" abaixo (e os consertos de raiz na v123 e na v150).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v308base)return;window.__v308base=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const N0=v=>(+v||0).toLocaleString('pt-BR');
const cur=()=>(location.hash||'').split('?')[0];
const st=window.V308=window.V308||{conf:false,alvo:null};

function css(){if(document.getElementById('v308-css'))return;const s=document.createElement('style');s.id='v308-css';s.textContent=`
#main[data-v308="base"] tr[data-row] .v155-tr{opacity:1;font-size:15px;padding:4px 7px}
.v308-conf-t{cursor:pointer;user-select:none}
.v308-atalho{display:inline-block;margin-left:8px;font-size:11.5px;border-radius:999px;padding:1px 10px;background:rgba(253,126,20,.14);color:#b45309;cursor:pointer;border:0}
.v308-atalho:hover{background:rgba(253,126,20,.26)}
tr.v308-alvo>td{background:rgba(0,113,227,.13)!important;transition:background 1.2s}
tr.v308-alvo>td:first-child{box-shadow:inset 4px 0 0 #0071e3}`;document.head.appendChild(s)}

/* ── Base › Clientes · Obras · Propostas ── */
function baseTela(m){
  const inp=m.querySelector('input[placeholder^="Buscar cliente, obra"]');if(!inp)return;
  m.dataset.v308='base';
  const filhos=[...m.children];
  const cab=filhos.find(d=>d.contains(inp));                                   /* a faixa "Cliente → Obra → Proposta" com a busca */
  const arv=cab?filhos.slice(filhos.indexOf(cab)+1).find(d=>d.querySelector&&d.querySelector('table')):null;   /* o cartão da árvore */
  const conf=filhos.find(d=>d.classList&&d.classList.contains('card')&&/Conferência da árvore/.test(T(()=>d.firstElementChild.textContent,'')));
  /* 1. a Conferência sai da frente da busca: vai para depois da árvore, recolhida */
  if(conf&&arv&&!conf.dataset.v308){conf.dataset.v308='1';conf.id='v308-conf';
    arv.insertAdjacentElement('afterend',conf);conf.classList.add('mt-3');
    const t=conf.firstElementChild;const corpo=[...conf.children].slice(1);
    const pinta=()=>{corpo.forEach(x=>{x.style.display=st.conf?'':'none'});const ic=t.querySelector('i.v308-ic');if(ic)ic.className='bi bi-caret-'+(st.conf?'down':'right')+'-fill me-1 v308-ic'};
    t.classList.add('v308-conf-t');t.insertAdjacentHTML('afterbegin','<i class="bi bi-caret-right-fill me-1 v308-ic"></i>');
    t.title='Clique para abrir ou recolher';t.onclick=()=>{st.conf=!st.conf;pinta()};pinta();
    /* o atalho no topo: nada some sem aviso — diz quantos pontos há e leva até eles */
    const n=T(()=>/·\s*([\d.]+)\s*ponto/.exec(t.textContent)[1],'');
    const regra=filhos.find(d=>d!==conf&&/Regra da árvore ativa/.test(d.textContent||'')&&d.classList.contains('sub'));
    if(regra&&!regra.querySelector('.v308-atalho'))regra.insertAdjacentHTML('beforeend',`<button type="button" class="v308-atalho" onclick="V308.verConf()"><i class="bi bi-exclamation-triangle me-1"></i>${E(n||'')} ponto(s) para conferir — ver</button>`)}
  /* 2. a busca também filtra as propostas sem cliente cadastrado */
  const q=String(T(()=>S.bdQ,'')||'').toLowerCase().trim();
  if(arv){const tit=[...arv.querySelectorAll('tbody>tr')].find(r=>r.children.length===1&&/Propostas sem cliente cadastrado/.test(r.textContent||''));
    /* sem busca a tabela fica como o sistema desenhou (a cada tecla ela é redesenhada inteira, então nada fica escondido "de antes") */
    if(tit&&q&&tit.dataset.v308q!==q){tit.dataset.v308q=q;let tot=0,vis=0;
      for(let r=tit.nextElementSibling;r;r=r.nextElementSibling){tot++;
        const hay=(T(()=>r.querySelector('a.mono').textContent,'')+' '+T(()=>r.querySelector('input').value,'')).toLowerCase();
        const ok=hay.includes(q);if(!ok)r.style.display='none';else vis++}
      if(!vis)tit.style.display='none';
      const b=tit.querySelector('b');if(b)b.textContent=`Propostas sem cliente cadastrado (${N0(vis)} de ${N0(tot)})`}}
  /* 3. veio de "abrir na Base": a linha da proposta aparece no meio da tela, em destaque */
  if(st.alvo&&arv){const tr=[...arv.querySelectorAll('tr[data-row]')].find(r=>r.dataset.row===String(st.alvo));
    if(tr){st.alvo=null;tr.classList.add('v308-alvo');
      setTimeout(()=>{try{tr.scrollIntoView({block:'center'})}catch(e){}},60);
      setTimeout(()=>{try{tr.classList.remove('v308-alvo')}catch(e){}},6000)}}}
st.verConf=()=>{const c=document.getElementById('v308-conf');if(!c)return;if(!st.conf)T(()=>c.firstElementChild.onclick());T(()=>c.scrollIntoView({block:'start',behavior:'smooth'}))};

/* abre a Base já filtrada na proposta (a mesma busca da tela, pelo número) */
st.base=id=>{const p=T(()=>S.db.propostas.find(x=>String(x.id)===String(id)),null);if(!p)return;
  S.bdQ=String(p.numero||'');S.arvOpen=S.arvOpen||{};
  const c=T(()=>S.db.clientes.find(x=>x.sigla===p.sigla),null);if(c)S.arvOpen['c'+c.id]=true;if(p.obra_id)S.arvOpen['o'+p.obra_id]=true;
  st.alvo=p.id;
  if(cur()==='#/dbclientes')T(()=>render());else location.hash='#/dbclientes'};

/* ── Comercial › Propostas: o caminho para o registro na Base ── */
function propostasTela(m){
  m.querySelectorAll('tr.rowlink').forEach(tr=>{if(tr.dataset.v308)return;
    const q=/#\/editor\/([^'"]+)/.exec(tr.getAttribute('onclick')||'');if(!q)return;tr.dataset.v308='1';
    const td=tr.lastElementChild;if(!td||td.querySelector('[data-v308b]'))return;
    td.insertAdjacentHTML('beforeend',` <button type="button" class="iconbtn" data-v308b="1" title="Abrir na Base, já filtrado nesta proposta — é lá que se exclui (vai para a Lixeira)" aria-label="abrir na Base" onclick="event.stopPropagation();event.preventDefault();V308.base('${E(J(q[1]))}')"><i class="bi bi-database"></i></button>`)})}

/* ── a proposta excluída não volta ──
   Achado em 15/12/2026, ao excluir a #344034: na abertura seguinte ela reapareceu como "Obra 1485 — 12345 — obra (Painel)", EM OBRA.
   Causa: o campo "Proposta(s)" da obra continuava com o número da proposta excluída e a carga da Mestra (v150) lia esse número como
   linha do Painel de Controle. O conserto de raiz está na v123 (o campo volta ao original quando a obra fica sem proposta) e na v150
   (a Lixeira manda também pelo número). Aqui, a limpeza do que já tinha voltado: uma proposta "(Painel)" sem itens, numa obra que NÃO
   veio da Planilha Mestra, com o mesmo número de uma proposta dessa obra que está na Lixeira e que o Painel nunca listou. */
function fantasmas(){if(typeof S==='undefined'||!S.db||!Array.isArray(S.db.propostas)||!Array.isArray(S.db.obras))return;
  const L=T(()=>S.db.lixeira,[])||[];let n=0;const mexidas=new Set();
  L.forEach(b=>(b&&b.itens||[]).forEach(it=>{if(!it||it.c!=='propostas'||!it.rec||!it.rec.obra_id)return;
    const k=String(it.rec.numero||'').replace(/\D/g,'');if(!k)return;const gid='pm_'+k+'_'+it.rec.obra_id;if(it.rec.id===gid)return;
    const o=S.db.obras.find(x=>x.id===it.rec.obra_id);if(!o||/Planilha Mestra/.test(o.origem||''))return;
    const base=new Set(String(T(()=>o.v123_orig.propostasPlanilha,'')||'').split(/[^0-9]+/).filter(Boolean));if(base.has(k))return;
    const a=S.db.propostas;for(let i=a.length-1;i>=0;i--)if(a[i]&&a[i].id===gid&&a[i].mestra&&a[i].sem_itens){a.splice(i,1);n++;mexidas.add(o)}}));
  mexidas.forEach(o=>{if(!S.db.propostas.some(p=>p.obra_id===o.id))o.propostasPlanilha=T(()=>o.v123_orig.propostasPlanilha,'')||''});
  if(n){T(()=>{S.changed.add('propostas');S.changed.add('obras')});T(()=>save());console.info('v308: '+n+' proposta(s) "(Painel)" tinham nascido no lugar de uma proposta excluída — tiradas');T(()=>render())}}
st.fantasmas=fantasmas;
setTimeout(()=>T(fantasmas),2500);setTimeout(()=>T(fantasmas),9000);

function passo(){const m=document.getElementById('main');if(!m||typeof S==='undefined')return;const h=cur();
  if(h==='#/dbclientes'){css();baseTela(m)}else{if(m.dataset.v308)delete m.dataset.v308;if(h==='#/propostas'){css();propostasTela(m)}}}
let agendado=false;const mo=new MutationObserver(()=>{if(agendado)return;agendado=true;Promise.resolve().then(()=>{agendado=false;try{passo()}catch(e){console.error('v308',e)}})});
const ini=()=>{if(!document.body||!document.getElementById('main')){setTimeout(ini,200);return}mo.observe(document.body,{childList:true,subtree:true});T(()=>passo())};ini();
})();
