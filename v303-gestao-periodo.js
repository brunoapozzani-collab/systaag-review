/* v303 — GESTÃO POR PERÍODO (Bruno, 14-Dez-2026)
   "In Gestão, the dates — so they can know when things were done."  →  filtro por período em TODAS as abas da Gestão.
   Um controle só, no topo: Tudo · Esta semana · Semana passada · Este mês · Mês passado · Este ano · um mês qualquer · de–até.
   Quando há período, cada número da Gestão conta só o que ACONTECEU naquele período:
     · negociação  → data da planilha (decisão do cliente → upgrade → envio da proposta; a mesma régua do "O que já aconteceu"), senão a data de criação
     · proposta    → data da venda (vendida_em)
     · relacionamento (RP) → data da interação; próximas ações → data prevista
     · pós-venda   → data do atendimento
     · boutique    → data da visita / do contato
     · histórico do cliente → data do registro
   O que não tem data fica FORA enquanto há período, e a faixa mostra a conta (no período + fora + sem data = total).
   Números que são "o estado de hoje" (obras em trabalho, estoque, meta do ano) não têm data e não mudam com o período — a faixa avisa.
   Como: a Gestão é desenhada por muitas camadas que leem a Base; durante o desenho (e só durante ele) a Base é vista pelo recorte
   do período e devolvida inteira logo em seguida (finally). Nada é gravado com o recorte: gravações durante o recorte devolvem a
   Base inteira antes de gravar. */
(function(){
'use strict';
const W=window;if(W.__v303)return;W.__v303=true;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const N0=n=>Number(n||0).toLocaleString('pt-BR');
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>{try{const t=typeof today==='function'?today():'';if(/^\d{4}-\d{2}-\d{2}/.test(t))return t.slice(0,10)}catch(e){}return iso(new Date())};
const D=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?new Date(+m[1],+m[2]-1,+m[3]):null};
const br=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?m[3]+'/'+m[2]+'/'+m[1]:''};
/* qualquer data que a Base guarde → aaaa-mm-dd ('' quando não dá para ler) */
const norm=v=>{if(v==null||v==='')return '';const s=String(v).trim();
  let m=/^(\d{4})-(\d{2})-(\d{2})/.exec(s);if(m)return m[1]+'-'+m[2]+'-'+m[3];
  m=/^(\d{1,2})\/(\d{1,2})\/(\d{2,4})/.exec(s);if(m){const y=m[3].length===2?'20'+m[3]:m[3];return y+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')}
  return ''};
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];

/* ---------- o período escolhido ---------- */
const st=W.V303=W.V303||{};
const per=()=>{try{return (S.gPer=S.gPer||{m:'tudo'})}catch(e){return {m:'tudo'}}};
function faixa(){const p=per();const h=D(hoje());if(!h)return null;
  const seg=d=>{const x=new Date(d);const k=(x.getDay()+6)%7;x.setDate(x.getDate()-k);return x};
  if(p.m==='sem'){const a=seg(h);const b=new Date(a);b.setDate(a.getDate()+6);return {de:iso(a),ate:iso(b),rot:'Esta semana'}}
  if(p.m==='semant'){const a=seg(h);a.setDate(a.getDate()-7);const b=new Date(a);b.setDate(a.getDate()+6);return {de:iso(a),ate:iso(b),rot:'Semana passada'}}
  if(p.m==='mes'){const a=new Date(h.getFullYear(),h.getMonth(),1),b=new Date(h.getFullYear(),h.getMonth()+1,0);return {de:iso(a),ate:iso(b),rot:'Este mês'}}
  if(p.m==='mesant'){const a=new Date(h.getFullYear(),h.getMonth()-1,1),b=new Date(h.getFullYear(),h.getMonth(),0);return {de:iso(a),ate:iso(b),rot:'Mês passado'}}
  if(p.m==='ano'){return {de:h.getFullYear()+'-01-01',ate:h.getFullYear()+'-12-31',rot:'Este ano'}}
  if(p.m==='mesx'&&/^\d{4}-\d{2}$/.test(p.mes||'')){const y=+p.mes.slice(0,4),mo=+p.mes.slice(5)-1;const b=new Date(y,mo+1,0);return {de:p.mes+'-01',ate:iso(b),rot:MES[mo]+' de '+y}}
  if(p.m==='de'){const a=norm(p.de),b=norm(p.ate);if(!a&&!b)return null;const x=a||'0000-01-01',y=b||'9999-12-31';return x<=y?{de:x,ate:y,rot:'De–até',aberto:[!a,!b]}:{de:y,ate:x,rot:'De–até'}}
  return null}
const dentro=(d,f)=>!!d&&d>=f.de&&d<=f.ate;

/* ---------- a data de cada coisa ---------- */
const dNeg=n=>{const c=(n&&n.planilha&&n.planilha.c)||[];const p=norm(c[13])||norm(c[12])||norm(c[11]);if(p)return p;
  /* v339: uma negociação fechada no sistema conta no dia em que a proposta foi vendida (não no dia em que foi criada) */
  if(n&&n.resultado==='fechada'){const vs=(n.proposta_ids||[]).map(id=>{try{return get('propostas',id)}catch(e){return null}}).filter(x=>x&&['vendida','em_obra','concluida'].includes(x.estado)).map(x=>norm(x.vendida_em)).filter(Boolean).sort();if(vs.length)return vs[vs.length-1]}
  return norm(n.data_decisao)||norm(n.data_upgrade)||norm(n.data_envio)||(n&&n.resultado&&!n.planilha?norm(n.movido):'')||norm(n.criado)};
const dProp=p=>norm(p&&p.vendida_em);
const FONTES=[
  {k:'negociacoes',rot:'negociações',onde:()=>S.db,d:dNeg},
  {k:'propostas',rot:'propostas vendidas',onde:()=>S.db,d:dProp,soDatadas:true,semRot:'sem data de venda (em aberto ou vendas antigas sem data)',totRot:'propostas'},
  {k:'historico_cliente',rot:'registros de histórico',onde:()=>S.db,d:h=>norm(h.quando)||norm(h.criado),quieto:true},
  {k:'at_atendimentos',rot:'atendimentos de pós-venda',onde:()=>S.db,d:a=>norm(a.start_date)||norm(a.created_at)},
  {k:'focal_visitas',rot:'visitas à boutique',onde:()=>S.db,d:v=>norm(v.d)||norm(v.data)||norm(v.criado)},
  {k:'focal_contatos',rot:'contatos da boutique',onde:()=>S.db,d:v=>norm(v.d)||norm(v.data)||norm(v.criado)},
  {k:'interacoes',rot:'interações de relacionamento',onde:()=>W.CRM_T,d:i=>norm(i.data)||norm(i.criado_em)},
  {k:'tarefas',rot:'próximas ações (RP)',onde:()=>W.CRM_T,d:t=>norm(t.data_prevista)||norm(t.criado_em),quieto:true}
];
/* ---------- o recorte: troca, desenha, devolve ---------- */
let pilha=null,fichas=0;
function recorta(f){if(pilha)return false;const p=[];
  FONTES.forEach(F=>{let o;try{o=F.onde()}catch(e){}if(!o||!Array.isArray(o[F.k]))return;const all=o[F.k];
    p.push({o,k:F.k,all});o[F.k]=all.filter(x=>{try{return dentro(F.d(x),f)}catch(e){return false}})});
  p.f=f;p.tok=++fichas;pilha=p;return true}
function devolve(){if(!pilha)return;const p=pilha;pilha=null;p.forEach(x=>{try{x.o[x.k]=x.all}catch(e){}})}
st.devolve=devolve;st.recortado=()=>!!pilha;
function conta(f){return FONTES.map(F=>{let o;try{o=F.onde()}catch(e){}const all=(o&&Array.isArray(o[F.k]))?o[F.k]:[];
  let d=0,fo=0,s=0;all.forEach(x=>{let dt='';try{dt=F.d(x)}catch(e){}if(!dt)s++;else if(dentro(dt,f))d++;else fo++});
  return {k:F.k,rot:F.rot,semRot:F.semRot,totRot:F.totRot,soDatadas:F.soDatadas,quieto:F.quieto,total:all.length,dentro:d,fora:fo,sem:s}})}
st.conta=()=>{const f=faixa();return f?conta(f):null};st.faixa=faixa;st.dNeg=dNeg;st.dProp=dProp;

/* nenhuma gravação sai com o recorte: devolve a Base inteira, grava, e só então volta ao recorte */
const inteiro=(f0,eu,args)=>{if(!pilha)return f0.apply(eu,args);const f=pilha.f,tok=pilha.tok;devolve();try{return f0.apply(eu,args)}finally{try{if(recorta(f))pilha.tok=tok}catch(e){}}};
function guarda(nome,alvo){try{const f0=alvo[nome];if(typeof f0!=='function'||f0.__v303)return;
  const g=function(){return inteiro(f0,this,arguments)};g.__v303=true;Object.keys(f0).forEach(k=>{try{g[k]=f0[k]}catch(e){}});alvo[nome]=g}catch(e){}}
function guardas(){guarda('save',W);guarda('put',W);guarda('CRM_persistT',W);
  try{if(!Storage.prototype.setItem.__v303){const s0=Storage.prototype.setItem;const g=function(){return inteiro(s0,this,arguments)};g.__v303=true;Storage.prototype.setItem=g}}catch(e){}}

const naGestao=()=>{try{return (typeof route==='function'?route().k:'')==='gestao'}catch(e){return false}};

/* ---------- a faixa do período, no topo da Gestão ---------- */
function css(){if(document.getElementById('v303-css'))return;const s=document.createElement('style');s.id='v303-css';
  s.textContent=`.v303{background:#fff;border:1px solid #e6e8ee;border-radius:14px;padding:12px 14px;margin:0 0 14px;box-shadow:0 1px 2px rgba(16,24,40,.04)}
.v303.on{border-color:#c9a227;box-shadow:0 0 0 3px rgba(201,162,39,.12)}
.v303-l{display:flex;flex-wrap:wrap;gap:8px;align-items:center}
.v303-t{font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#6b7280;margin-right:4px}
.v303-c{border:1px solid #d9dce3;background:#fff;border-radius:999px;padding:5px 12px;font-size:13px;cursor:pointer;color:#111827;line-height:1.2}
.v303-c:hover{border-color:#111827}.v303-c.on{background:#111827;border-color:#111827;color:#fff;font-weight:600}
.v303-i{border:1px solid #d9dce3;border-radius:999px;padding:4px 10px;font-size:13px;color:#111827;background:#fff;height:30px}
.v303-d{width:112px;text-align:center}
.v303-i.on{border-color:#111827;box-shadow:inset 0 0 0 1px #111827}
.v303-s{font-size:12px;color:#6b7280}
.v303-r{margin-top:10px;padding-top:10px;border-top:1px dashed #e6e8ee;font-size:13px;color:#374151;line-height:1.55}
.v303-r b{color:#111827}.v303-r .q{font-size:17px;font-weight:700;color:#111827}
.v303-k{display:flex;flex-wrap:wrap;gap:8px;margin-top:8px}
.v303-k span{background:#f6f7f9;border-radius:10px;padding:6px 10px;font-size:12.5px;color:#374151}
.v303-k span b{font-size:14px}
.v303-n{margin-top:8px;font-size:12px;color:#6b7280}
@media(max-width:700px){.v303-l{gap:6px}.v303-c{padding:5px 10px;font-size:12.5px}}`;document.head.appendChild(s)}
function meses(h,p){const y1=+h.slice(0,4),m1=+h.slice(5,7);let o='';for(let y=y1;y>=2023;y--){o+=`<optgroup label="${y}">`;for(let m=(y===y1?m1:12);m>=1;m--){const v=y+'-'+String(m).padStart(2,'0');o+=`<option value="${v}"${p.m==='mesx'&&p.mes===v?' selected':''}>${MES[m-1]} de ${y}</option>`}o+='</optgroup>'}return o}
function barra(){const p=per();const f=faixa();const on=!!f;const c=(m,t)=>`<button type="button" class="v303-c${p.m===m?' on':''}" onclick="V303.set('${m}')">${t}</button>`;
  const h=hoje();
  let r='';
  if(on){const C=conta(f);const txt=f.aberto?(f.aberto[0]?'até '+br(f.ate):'a partir de '+br(f.de)):(br(f.de)+' a '+br(f.ate));
    const vis=C.filter(x=>!x.quieto&&x.total>0);
    r=`<div class="v303-r"><span class="q">${E(f.rot==='De–até'?'Período':f.rot)} · ${E(txt)}</span><br>Todos os números desta página contam só o que <b>aconteceu neste período</b>.
      <div class="v303-k">${vis.map(x=>`<span title="${E(x.rot)}: ${N0(x.total)} no total = ${N0(x.dentro)} no período + ${N0(x.fora)} em outras datas + ${N0(x.sem)} sem data"><b>${N0(x.dentro)}</b> de ${N0(x.soDatadas?x.dentro+x.fora:x.total)} ${E(x.rot)}</span>`).join('')}</div>
      <div class="v303-n">${vis.filter(x=>x.sem>0).map(x=>`${N0(x.total)} ${E(x.totRot||x.rot)} = ${N0(x.dentro)} no período + ${N0(x.fora)} em outras datas + ${N0(x.sem)} ${E(x.semRot||'sem data')}`).join(' · ')}${vis.some(x=>x.sem>0)?'<br>':''}O que é “estado de hoje” (obras em trabalho, parceiros cadastrados, estoque) e a meta do ano não têm data: continuam iguais em qualquer período.</div></div>`}
  return `<div class="v303${on?' on':''}" data-v303="1"><div class="v303-l"><span class="v303-t">Período</span>
    ${c('tudo','Tudo')}${c('sem','Esta semana')}${c('semant','Semana passada')}${c('mes','Este mês')}${c('mesant','Mês passado')}${c('ano','Este ano')}
    <select class="v303-i${p.m==='mesx'?' on':''}" onchange="V303.mes(this.value)" title="Escolher um mês"><option value="">Escolher mês…</option>${meses(h,p)}</select>
    <span class="v303-s">de</span><input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" size="10" class="v303-i v303-d${p.m==='de'&&p.de?' on':''}" value="${E(p.m==='de'?br(p.de):'')}" onchange="V303.de(this.value)" title="De (dia/mês/ano)">
    <span class="v303-s">até</span><input type="text" inputmode="numeric" placeholder="dd/mm/aaaa" maxlength="10" size="10" class="v303-i v303-d${p.m==='de'&&p.ate?' on':''}" value="${E(p.m==='de'?br(p.ate):'')}" onchange="V303.ate(this.value)" title="Até (dia/mês/ano)">
  </div>${r}</div>`}
function poe(){if(!naGestao())return;const m=document.getElementById('main');if(!m)return;css();
  const old=m.querySelector('[data-v303]');if(old)old.remove();
  const tabs=[...m.querySelectorAll('[onclick]')].find(b=>/S\.gSub=/.test(b.getAttribute('onclick')||''));
  let alvo=tabs?tabs.parentElement:null;
  /* sobe até um filho direto do bloco principal, para a faixa ficar acima das abas e na largura toda */
  const d=document.createElement('div');d.innerHTML=barra();const el=d.firstElementChild;
  if(alvo&&alvo.parentElement){alvo.parentElement.insertBefore(el,alvo)}else m.insertBefore(el,m.firstChild)}

const redesenha=()=>{try{if(typeof renderMain==='function')renderMain()}catch(e){console.error('v303',e)}};
st.set=m=>{S.gPer={m};redesenha()};
st.mes=v=>{S.gPer=/^\d{4}-\d{2}$/.test(v||'')?{m:'mesx',mes:v}:{m:'tudo'};redesenha()};
const real=v=>{const n=norm(v);const d=D(n);return (n&&d&&iso(d)===n&&+n.slice(0,4)>=2000)?n:''};
const ruim=v=>{if(v&&!real(v)){try{toast('Data inválida — use dia/mês/ano, ex.: 01/11/2026')}catch(e){}return true}return false};
st.de=v=>{if(ruim(v))return redesenha();const p=per();const o={m:'de',de:norm(v),ate:p.m==='de'?p.ate:''};S.gPer=(o.de||o.ate)?o:{m:'tudo'};redesenha()};
st.ate=v=>{if(ruim(v))return redesenha();const p=per();const o={m:'de',de:p.m==='de'?p.de:'',ate:norm(v)};S.gPer=(o.de||o.ate)?o:{m:'tudo'};redesenha()};

/* ---------- o desenho da Gestão enxerga a Base pelo período ----------
   Onde o recorte entra: no desenho da TELA Gestão (SCREENS.gestao) — depois que as outras camadas já conferiram/consertaram
   a Base inteira no começo do renderMain (ex.: v142 reaplica as vendas da METAS) — e fica até o fim do renderMain, para os
   retoques de tela feitos em seguida. É devolvido ali, no mesmo instante. Partes desenhadas logo depois, na fila de
   microtarefas (ex.: "O que já aconteceu"), ganham o recorte de novo só enquanto essa fila roda — nenhum timer, rede ou
   sincronização roda nesse intervalo. */
/* ---------- o período acompanha o clique: um número da Gestão abre a lista já no mesmo período ----------
   Regra do Bruno: número clicável cai na tela de destino já FILTRADA naquele número. Com período ligado, o clique num número
   da Gestão leva o período junto para a lista de destino (Propostas, Pipeline, Negociações, Hoje, Pós-venda, CRM); a lista
   mostra uma faixa dizendo isso, com "Ver tudo". Sair dessa tela para outra desliga. */
const LISTAS=new Set(['propostas','pipeline','hoje','negs','posvisao','posatend','crminteracoes','crmtarefas']);
const tela=()=>{try{return typeof route==='function'?(route().k||''):''}catch(e){return ''}};
document.addEventListener('click',ev=>{try{if(!naGestao())return;const f=faixa();if(!f)return;const t=ev.target;
  if(!t||!t.closest||!t.closest('#main')||t.closest('[data-v303] button,[data-v303] input,[data-v303] select'))return;st.clique=Date.now();st.cliqueF=f}catch(e){}},true);
/* o período que vale para a tela de agora (null = sem recorte) */
function alvo(){const k=tela();if(k==='gestao'){return faixa()}
  if(S.gVai){if(S.gVai.k===k)return S.gVai.f;delete S.gVai}
  if(LISTAS.has(k)&&st.cliqueF&&Date.now()-(st.clique||0)<2500){S.gVai={k,f:st.cliqueF};st.clique=0;return S.gVai.f}
  return null}
st.tudoAqui=()=>{try{delete S.gVai}catch(e){}st.clique=0;redesenha()};
function poeVai(){const m=document.getElementById('main');if(!m)return;const old=m.querySelector('[data-v303]');if(old)old.remove();
  if(!S.gVai||S.gVai.k!==tela())return;css();const f=S.gVai.f;
  const d=document.createElement('div');d.innerHTML=`<div class="v303 on" data-v303="vai"><div class="v303-l"><span class="v303-t">Período da Gestão</span>
    <span class="q" style="font-size:15px;font-weight:700;color:#111827">${E(br(f.de))} a ${E(br(f.ate))}</span>
    <span class="v303-s">esta tela mostra só o que aconteceu nesse período (o mesmo recorte do número em que você clicou)</span>
    <button type="button" class="v303-c on" onclick="V303.tudoAqui()">Ver tudo ×</button>
    <button type="button" class="v303-c" onclick="location.hash='#/gestao'">← Voltar à Gestão</button></div></div>`;
  m.insertBefore(d.firstElementChild,m.firstChild)}
/* com período, os títulos deixam de dizer "2026" / "todos os anos": dizem "no período" (a meta continua sendo a do ano) */
const TROCAS=[[/\bVENDIDO 2026\b/g,'VENDIDO NO PERÍODO'],[/\bPROPOSTAS VENDIDAS 2026\b/g,'PROPOSTAS VENDIDAS NO PERÍODO'],[/\bMetas & Vendido 2026\b/g,'Metas & Vendido no período'],
  [/\b(Fechadas|Perdidas) · todos os anos\b/g,'$1 · no período'],[/\bDecididas · todos os anos\b/g,'Decididas · no período']];
function rotulos(){try{if(!naGestao()||!faixa())return;const m=document.getElementById('main');if(!m)return;
  const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let n;const xs=[];while((n=w.nextNode())){if(/2026|todos os anos/.test(n.nodeValue)&&!(n.parentElement&&n.parentElement.closest('[data-v303],button,select,option,script,style')))xs.push(n)}
  xs.forEach(n=>{let v=n.nodeValue;TROCAS.forEach(([a,b])=>{v=v.replace(a,b)});if(v!==n.nodeValue)n.nodeValue=v})}catch(e){}}

/* ---------- o desenho da tela enxerga a Base pelo período ----------
   Onde o recorte entra: no desenho da TELA (SCREENS[tela]) — depois que as outras camadas já conferiram/consertaram
   a Base inteira no começo do renderMain (ex.: v142 reaplica as vendas da METAS) — e fica até o fim do renderMain, para os
   retoques de tela feitos em seguida. É devolvido ali, no mesmo instante. Partes desenhadas logo depois, na fila de
   microtarefas (ex.: "O que já aconteceu"), ganham o recorte de novo só enquanto essa fila roda — nenhum timer, rede ou
   sincronização roda nesse intervalo. */
let fAgora=null,fundo=0;
const igual=(a,b)=>!!a&&!!b&&a.de===b.de&&a.ate===b.ate;
function micro(f,k){let n=0,tok=0;
  const passo=()=>{
    if(n===0){if(pilha||tela()!==k)return;let fa=null;try{fa=k==='gestao'?faixa():(S.gVai&&S.gVai.k===k?S.gVai.f:null)}catch(e){}if(!igual(fa,f))return;try{recorta(fa);tok=pilha.tok}catch(e){devolve();return}}
    else if(!pilha||pilha.tok!==tok)return;
    if(++n<12)Promise.resolve().then(passo);else{devolve();rotulos()}};
  Promise.resolve().then(passo);setTimeout(()=>{if(tok&&pilha&&pilha.tok===tok)devolve();rotulos()},0)}
function envolveTela(k){try{if(typeof SCREENS==='undefined'||!SCREENS)return;const f0=SCREENS[k];if(typeof f0!=='function'||f0.__v303)return;
  const G=function(){if(fAgora&&!pilha){try{recorta(fAgora)}catch(e){console.error('v303 recorte',e);devolve()}}return f0.apply(this,arguments)};
  Object.keys(f0).forEach(x=>{try{G[x]=f0[x]}catch(e){}});G.__v303=true;SCREENS[k]=G}catch(e){}}
function instala(){guardas();envolveTela('gestao');
  const rm=W.renderMain;if(typeof rm!=='function'||rm.__v303)return;
  /* algumas camadas chamam renderMain de dentro do próprio renderMain: só a chamada de FORA abre e fecha o recorte */
  const g=function(){const fora=fundo===0;let k='';
    if(fora){if(pilha)devolve();fAgora=null;try{k=tela();fAgora=alvo();if(fAgora)envolveTela(k)}catch(e){fAgora=null}}
    fundo++;
    try{return rm.apply(this,arguments)}
    finally{fundo--;
      if(fora){const f=pilha?pilha.f:null;fAgora=null;devolve();
        try{if(k==='gestao'){poe();rotulos()}else poeVai()}catch(e){console.error('v303 faixa',e)}
        if(f)micro(f,k)}}};
  g.__v303=true;Object.keys(rm).forEach(x=>{try{g[x]=rm[x]}catch(e){}});W.renderMain=g;try{renderMain=g}catch(e){}}
instala();
/* camadas posteriores (ou que se reinstalam) podem envolver de novo: v303 volta para fora; e a faixa volta se alguém redesenhar o miolo */
setInterval(()=>{try{instala();const m=document.getElementById('main');if(!m||pilha)return;
  if(naGestao()){if(!m.querySelector('[data-v303]')){if(faixa())redesenha();else poe()}else rotulos()}
  else if(S.gVai&&S.gVai.k===tela()&&!m.querySelector('[data-v303]'))redesenha()}catch(e){}},900);
try{if(naGestao())redesenha()}catch(e){}
})();
