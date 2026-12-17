/* =====================================================================================================
   v325 · BRIEFING DENTRO DA PROPOSTA (Bruno, 17/12/2026)
   Bruno: "I need you to put before 'Arquivos gerados' the questionnaire so that the answer goes to the 'Proposta comercial
   (modelo TAAG 2026)' filled with the questions answered… needs to be something pretty and settled."
   O que é: o "Questionário Briefing" (R03, 9 blocos + kick-off) vira um passo da proposta, logo antes de Arquivos gerados.
     · uma seção por vez (trilho à esquerda, perguntas à direita), respostas por toque — nada de formulário comprido;
     · sub-pergunta só aparece quando a resposta pede (ex.: Cortinas = Sim → RF / Contato seco);
     · cliente, consultor e tipo vêm do Cadastro (não se digita de novo); "por quem" e projetista são pessoas da Base;
     · seção de um sistema que a proposta não tem nasce como "fora deste projeto" (um toque inclui de volta);
     · não trava nada: dá para pular o passo; o que ficar em branco sai em branco.
   Para onde vão as respostas (uma fonte só: proposta.briefing_q, igual em todas as opções A/B/C):
     · Proposta comercial (modelo TAAG 2026): as páginas "Briefing técnico" saem preenchidas — (x) no que foi marcado;
     · Briefing Projetos / Escopo do projeto / Briefing de infraestrutura (PDF): ganham o quadro "Questionário de briefing";
     · Arquivos gerados › Conferência: uma linha "Briefing: x de y" quando a proposta já foi vendida ou o briefing começou.
   Contas que fecham na tela: perguntas = respondidas + em branco + fora deste projeto (cada termo leva à seção).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v325)return;window.__v325=true;
if(typeof S==='undefined'||!S||!S.db||!window.NP||!NP.TIPOS||!NP._h)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>JSON.stringify(String(s==null?'':s)).replace(/"/g,'&quot;');
const N0=n=>(+n||0).toLocaleString('pt-BR');
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const dataBR=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));return m?m[3]+'/'+m[2]+'/'+m[1]:''};

/* ───── o passo entra antes de Arquivos gerados ───── */
const TIPOS_BRF=['sistema','upgrade','adicional','projeto','projeto_cabeamento','cabeamento'];
NP._h.PASSOS.brf={t:'Briefing',s:'Respostas do kick-off'};
TIPOS_BRF.forEach(k=>{const ps=NP.TIPOS[k]&&NP.TIPOS[k].passos;if(!ps||ps.includes('brf'))return;const i=ps.indexOf('arq');ps.splice(i<0?ps.length:i,0,'brf')});

/* ───── o questionário (R03) ───── */
const SN=['Sim','Não'];
const AREAS=['Área Total','Área Social','Área Íntima','Área Externa'],AREASC=['Total','Social','Íntima','Externa'];
const SECS=[
 {id:'kick',t:'Kick-off',dt:'Kick-off',ic:'🚀',qs:[
  {id:'k1',t:'Kick-off realizado',ops:SN},
  {id:'k2',t:'Proposta validada?',ops:SN,sub:[{id:'k2a',on:'Sim',t:'Por quem?',quem:1}]}]},
 {id:'ht',n:1,t:'Home Theater',dt:'Home Theater',ic:'🎬',sis:['cinema','proj'],qs:[
  {id:'1.1',t:'Conceito das caixas acústicas e subwoofers',ops:['Embutidas','Sobrepor','Bookshelf','Torre','Embutida no móvel'],multi:1},
  {id:'1.2',t:'Formato de áudio',ops:['Soundbar + Subwoofer','5.1','5.2','7.1','7.2','ATMOS'],multi:1},
  {id:'1.3',t:'Formato de vídeo',ops:['Projeção','TV','Flap','Painel de Led'],multi:1},
  {id:'1.4',t:'Equipamentos',ops:['Local','Rack'],multi:1}]},
 {id:'som',n:2,t:'Som ambiente',dt:'Som Ambiente',ic:'🔊',sis:['som'],qs:[
  {id:'2.1',t:'Ambientes com cobertura sonora',d:'Áreas com cobertura sonora',ops:AREAS,curto:AREASC,multi:1,excl:['Área Total']},
  {id:'2.2',t:'Equipamentos no rack',ops:SN}]},
 {id:'luz',n:3,t:'Iluminação e cortina',dt:'Iluminação e Cortina',ic:'💡',sis:['luz'],qs:[
  {id:'3.1',t:'Ambientes com controle de iluminação',d:'Áreas com controle de iluminação',ops:AREAS,curto:AREASC,multi:1,excl:['Área Total']},
  {id:'3.2',t:'Sistema centralizado',ops:SN,sub:[{id:'3.2a',on:'Sim',t:'Local do Q.A. confirmado',ops:['Sim','À definir']}]},
  {id:'3.3',t:'Cortinas com automação',ops:SN,sub:[{id:'3.3a',on:'Sim',t:'Tipo',ops:['RF','Contato Seco','Não definido'],multi:1,excl:['Não definido']}]},
  {id:'3.4',t:'Sensores',ops:SN,sub:[{id:'3.4a',on:'Sim',t:'Locais',ops:['Área Social','Área Íntima','Área de Serviço','Área Externa'],curto:['Social','Íntima','Serviço','Externa'],multi:1}]},
  {id:'3.5',t:'Houve estudo prévio do luminotécnico para determinar a quantidade de circuitos/módulos?',d:'Estudo prévio do luminotécnico (circuitos/módulos)?',ops:SN,sub:[{id:'3.5a',on:'Sim',t:'Por quem?',quem:1}]},
  {id:'3.6',t:'A estimativa de circuitos que consta no briefing foi informada para o(s) cliente(s)?',d:'Estimativa de circuitos informada ao(s) cliente(s)?',ops:SN}]},
 {id:'tv',n:4,t:'Televisores e rede',dt:'Televisores e Rede',ic:'📺',sis:['tv','rede','flap'],qs:[
  {id:'4.1',t:'TV na automação',ops:SN,multi:1,sub:[{id:'4.1a',on:'Sim',t:'Locais na automação',txt:1},{id:'4.1b',on:'Não',t:'Locais fora da automação',txt:1}]},
  {id:'4.2',t:'Tipo da CAV',d:'Tipos de CAV',ops:['Baixa','Alta'],multi:1},
  {id:'4.3',t:'Considerar pontos de rede cabeada além das TVs',d:'Pontos de rede cabeada além das TVs',ops:['Sim','Rede para biometria','Não'],multi:1,excl:['Não'],
   sub:[{id:'4.3a',on:'Sim',t:'Quantidade',num:1},{id:'4.3b',on:'Rede para biometria',t:'Quantidade para biometria',num:1}]},
  {id:'4.4',t:'Local do rack confirmado?',ops:['Sim','À definir']}]},
 {id:'cam',n:5,t:'Câmeras',dt:'Câmeras',ic:'📹',sis:['cam'],qs:[
  {id:'5.1',t:'Há câmeras?',ops:SN,sub:[{id:'5.1a',on:'Sim',t:'Onde',ops:['Entrada Social','Entrada de Serviço','Área Social','Área Íntima','Área de Serviço','Área Externa'],multi:1}]}]},
 {id:'ar',n:6,t:'Ar condicionado',dt:'Ar Condicionado',ic:'❄️',qs:[
  {id:'6.1',t:'Central de ar condicionado',ops:SN,sub:[{id:'6.1a',on:'Sim',t:'Interface',ops:['IR','Coolmaster','DK32'],multi:1}]}]},
 {id:'ctl',n:7,t:'Controle do sistema',dt:'Controle do Sistema',ic:'🎛️',qs:[
  {id:'7.1',t:'Tipo de controle',ops:['Painel de parede','Base de mesa','Controle'],multi:1}]},
 {id:'ger',n:8,t:'Gerenciamento',dt:'Gerenciamento',ic:'🔌',qs:[
  {id:'8.1',t:'Foi vendido kit gerenciável para rack?',ops:SN},
  {id:'8.2',t:'Existe gerenciamento de energia (régua gerenciável) para CAVs altas?',d:'Gerenciamento de energia (régua gerenciável) para CAVs altas?',ops:SN}]},
 {id:'acu',n:9,t:'Acústica',dt:'Acústica',ic:'🎚️',qs:[
  {id:'9.1',t:'Prever sala acústica?',ops:SN,sub:[{id:'9.1a',on:'Sim',t:'Locais',txt:1}]}]},
];
const QMAP={};SECS.forEach(s=>s.qs.forEach(q=>{QMAP[q.id]=q;(q.sub||[]).forEach(b=>{QMAP[b.id]=b})}));
const SMAP={};SECS.forEach(s=>{SMAP[s.id]=s});

/* ───── leitura (sempre da proposta na Base) ───── */
const prop=id=>T(()=>get('propostas',id),null);
const dado=p=>(p&&p.briefing_q)||{};
const R=(p,id)=>{const v=(dado(p).r||{})[id];return Array.isArray(v)?v:[]};
const X=(p,id)=>String(T(()=>dado(p).x[id],'')||'');
const tipoDe=p=>T(()=>NP._h.tipoDe(p),'sistema');
const TIPO_BRF={projeto:'Projeto',projeto_cabeamento:'Projeto + Cabeamento',cabeamento:'Projeto + Cabeamento',sistema:'Sistema Completo',upgrade:'Sistema Completo',adicional:'Sistema Completo'};
const tipoBrf=p=>TIPO_BRF[tipoDe(p)]||'Sistema Completo';
/* quais sistemas a proposta tem (a mesma leitura da Proposta comercial: nome/kit do ambiente ou a chave da planta) */
const SISRE=[['cinema',/home (theater|cinema)|cinema/],['som',/som ambiente/],['proj',/proje[cç]/],['flap',/flap/],['tv',/pontos? de tv|\btv\b|televis/],['luz',/ilumina|cortina|persiana/],
 ['rede',/rede|wi.?fi|cabeamento estruturado/],['cam',/c[aâ]mera|cftv|monitoramento/],['integ',/integra|automa[cç]|controle/]];
function sistemas(p){const st=new Set();T(()=>blocosDe(p),[]).forEach(b=>{if(!b||b.ocultar||!(b.itens||[]).length)return;
  if(b.planta_key){st.add(String(b.planta_key).split('|')[0]);return}const s=nz((b.kit||'')+' '+(b.nome||''));const m=SISRE.find(x=>x[1].test(s));if(m)st.add(m[0])});return st}
/* fora deste projeto: o que a pessoa marcou; sem marca, a seção de um sistema que a proposta não tem nasce fora */
function naDe(p,s,st){if(!s.sis)return {na:false,auto:false};const m=T(()=>dado(p).na[s.id],undefined);if(m===true||m===false)return {na:m,auto:false};
  st=st||sistemas(p);const fora=st.size>0&&!s.sis.some(k=>st.has(k));return {na:fora,auto:fora}}
function conta(p){const st=sistemas(p);let tot=0,resp=0,fora=0;const por={};
  SECS.forEach(s=>{const x=naDe(p,s,st);const n=s.qs.length;const r=s.qs.filter(q=>R(p,q.id).length).length;por[s.id]={n,r,na:x.na,auto:x.auto};tot+=n;if(x.na)fora+=n;else resp+=r});
  return {tot,resp,fora,branco:tot-fora-resp,valem:tot-fora,por}}
const comecou=p=>{const d=dado(p);return Object.values(d.r||{}).some(v=>Array.isArray(v)&&v.length)||Object.values(d.x||{}).some(v=>String(v||'').trim())||Object.values(d.na||{}).some(v=>v===true)};
const completo=p=>{const c=conta(p);return c.valem>0&&c.branco===0};

/* ───── gravação: uma fonte só, igual em todas as opções da proposta ───── */
A.npBrf=function(pid,fn){const p=get('propostas',pid);if(!p)throw new Error('Proposta não encontrada.');
  const d=JSON.parse(JSON.stringify(p.briefing_q||{}));d.r=d.r||{};d.x=d.x||{};d.na=d.na||{};fn(d);d.em=new Date().toISOString();d.por=T(()=>S.user,'')||'';
  let g=T(()=>NP._h.grupoDe(p),null)||[p];if(!g.includes(p))g=[p];
  g.forEach(q=>{q.briefing_q=JSON.parse(JSON.stringify(d));put('propostas',q,'briefing')})};
const UIB=(S.np=S.np||{}).brf=(S.np.brf||{sec:{},obs:{}});
function grava(pid,fn,quieto){try{T(()=>S.changed.clear());A.npBrf(pid,fn);save()}catch(e){T(()=>toast(String(e&&e.message||e),true));return false}
  if(!quieto)redesenha(pid);return true}
function redesenha(pid){const el=document.getElementById('brf-root');const p=prop(pid);if(!el||!p){T(()=>render());return}
  const y=window.scrollY;el.outerHTML=corpo(p);if(Math.abs(window.scrollY-y)>2)window.scrollTo(0,y)}

/* ───── ações da tela ───── */
const B=window.NPBRF={};
B.op=(pid,qid,op)=>grava(pid,d=>{const q=QMAP[qid];if(!q||!q.ops||!q.ops.includes(op))return;let v=Array.isArray(d.r[qid])?d.r[qid].slice():[];
  if(v.includes(op))v=v.filter(x=>x!==op);else if(!q.multi)v=[op];else{const ex=q.excl||[];v=ex.includes(op)?[op]:v.filter(x=>!ex.includes(x)).concat([op])}
  d.r[qid]=q.ops.filter(o=>v.includes(o))});
B.tx=(pid,k,v)=>grava(pid,d=>{v=String(v==null?'':v).trim();if(v)d.x[k]=v;else delete d.x[k]},true);
B.na=(pid,sid,v)=>grava(pid,d=>{d.na[sid]=!!v});
B.sec=(pid,sid)=>{if(!SMAP[sid])return;UIB.sec[pid]=sid;redesenha(pid)};
B.obs=(pid,qid)=>{UIB.obs[pid+':'+qid]=true;redesenha(pid);setTimeout(()=>T(()=>document.querySelector('#brf-root [data-obs="'+qid+'"]').focus()),30)};
B.falta=pid=>{const p=prop(pid);if(!p)return;const c=conta(p);const s=SECS.find(x=>!c.por[x.id].na&&c.por[x.id].r<c.por[x.id].n);if(s)B.sec(pid,s.id)};
B.fora=pid=>{const p=prop(pid);if(!p)return;const c=conta(p);const s=SECS.find(x=>c.por[x.id].na);if(s)B.sec(pid,s.id)};

/* ───── desenho ───── */
function css(){if(document.getElementById('v325-css'))return;const st=document.createElement('style');st.id='v325-css';st.textContent=`
.brf{--a:var(--acc,#2563eb)}
.brf .topo{display:flex;gap:22px;align-items:center;background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:18px 22px;margin-bottom:14px}
.brf .anel{position:relative;width:104px;height:104px;flex:none}.brf .anel svg{width:104px;height:104px;transform:rotate(-90deg)}
.brf .anel circle{fill:none;stroke-width:9;stroke-linecap:round}.brf .anel .tr{stroke:var(--bd)}.brf .anel .pr{stroke:var(--a);transition:stroke-dashoffset .45s cubic-bezier(.4,0,.2,1)}
.brf .anel.cheio .pr{stroke:#16a34a}
.brf .anel>div{position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;line-height:1}
.brf .anel b{font-size:30px;font-weight:800;letter-spacing:-.02em;font-variant-numeric:tabular-nums}.brf .anel span{font-size:11.5px;color:var(--mut);margin-top:4px}
.brf .topo h3{font-size:17px;font-weight:700;margin:0 0 4px}.brf .topo p{margin:0;color:var(--mut);font-size:13px;line-height:1.5}
.brf .ponte{display:flex;gap:6px;flex-wrap:wrap;align-items:center;margin-top:10px;font-size:12.5px;color:var(--mut)}
.brf .ponte button,.brf .ponte span.t{border:1px solid var(--bd);background:var(--card-subtle,#fafbfd);color:inherit;border-radius:999px;padding:4px 11px;font-size:12.5px;font-weight:600;font-variant-numeric:tabular-nums}
.brf .ponte button{cursor:pointer}.brf .ponte button:hover{border-color:var(--a);color:var(--a)}
.brf .ponte b{color:var(--tx,#0f172a)}
.brf .corpo{display:grid;grid-template-columns:232px minmax(0,1fr);gap:14px;align-items:start}
.brf .trilho{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:8px;display:flex;flex-direction:column;gap:2px;position:sticky;top:72px}
.brf .tr-b{display:flex;align-items:center;gap:10px;border:0;background:transparent;border-radius:13px;padding:9px 10px;text-align:left;cursor:pointer;color:inherit;font-size:13.5px;font-weight:600;transition:background .15s}
.brf .tr-b:hover{background:var(--card-hover,#f1f5f9)}.brf .tr-b.on{background:var(--a);color:#fff}
.brf .tr-b .ic{font-size:16px;width:22px;text-align:center;flex:none}.brf .tr-b .nm{flex:1;min-width:0;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brf .tr-b .st{font-size:11.5px;font-weight:700;color:var(--mut);font-variant-numeric:tabular-nums;flex:none}
.brf .tr-b.on .st{color:rgba(255,255,255,.85)}
.brf .tr-b .st.feito{width:20px;height:20px;border-radius:50%;background:#dcfce7;color:#15803d;display:flex;align-items:center;justify-content:center;font-size:11px}
.brf .tr-b.on .st.feito{background:rgba(255,255,255,.22);color:#fff}
.brf .tr-b.fora .nm{opacity:.5}.brf .tr-b.fora .st{font-weight:600;opacity:.75}
.brf .painel{background:var(--card);border:1px solid var(--bd);border-radius:20px;padding:22px 24px 16px;min-height:340px;animation:brfIn .22s ease}
@keyframes brfIn{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
@media (prefers-reduced-motion:reduce){.brf .painel{animation:none}.brf .anel .pr{transition:none}}
.brf .ph{display:flex;align-items:center;gap:12px;margin-bottom:6px}.brf .ph .ic{font-size:26px}
.brf .ph h3{font-size:21px;font-weight:700;margin:0;flex:1}.brf .ph .eb{font-size:11px;letter-spacing:.16em;text-transform:uppercase;color:var(--mut);display:block;font-weight:600}
.brf .lk{border:0;background:transparent;color:var(--mut);font-size:12.5px;font-weight:600;cursor:pointer;padding:4px 6px;border-radius:8px}.brf .lk:hover{color:var(--a);background:var(--card-hover,#f1f5f9)}
.brf .bq{padding:16px 0;border-top:1px solid var(--bd-subtle,#edf2f7)}.brf .bq:first-of-type{border-top:0}
.brf .ql{display:flex;gap:10px;align-items:baseline;margin-bottom:10px}.brf .ql b{font-size:14.5px;font-weight:600;flex:1;line-height:1.4}
.brf .ql .dot{width:8px;height:8px;border-radius:50%;background:var(--bd);flex:none;transform:translateY(-1px)}.brf .bq.feito .ql .dot{background:#22c55e}
.brf .ops{display:flex;gap:8px;flex-wrap:wrap}
.brf .op{border:1px solid var(--bd);background:var(--card);color:inherit;border-radius:999px;padding:8px 16px;font-size:13.5px;font-weight:600;cursor:pointer;transition:background .12s,border-color .12s,transform .08s;min-height:38px}
.brf .op:hover{border-color:var(--a)}.brf .op:active{transform:scale(.97)}
.brf .op.on{background:var(--a);border-color:var(--a);color:#fff}.brf .op.on::before{content:'✓';margin-right:6px;font-weight:800}
.brf .sub{margin:12px 0 0 3px;padding:2px 0 2px 16px;border-left:2px solid color-mix(in srgb,var(--a) 35%,transparent);animation:brfIn .2s ease}
.brf .sub>label{display:block;font-size:12px;font-weight:600;color:var(--mut);margin-bottom:7px}
.brf .sub .op{padding:6px 13px;font-size:13px;min-height:34px}
.brf input.in{text-align:left!important;border:1px solid var(--bd);background:var(--card);color:inherit;border-radius:12px;padding:8px 12px;font-size:13.5px;width:100%;max-width:440px;outline:none;font-family:inherit}
.brf input.in:focus{border-color:var(--a);box-shadow:0 0 0 3px rgba(37,99,235,.14)}.brf input.in.num{max-width:120px}.brf input.in.obs{max-width:none;margin-top:10px}
.brf .cad{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:4px 0 8px}
.brf .cad>div{background:var(--card-subtle,#fafbfd);border:1px solid var(--bd-subtle,#edf2f7);border-radius:14px;padding:10px 12px;min-width:0}
.brf .cad span{display:block;font-size:11px;color:var(--mut);font-weight:600;letter-spacing:.04em;text-transform:uppercase}.brf .cad b{display:block;font-size:14px;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.brf .dois{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:14px}.brf .dois label{display:block;font-size:12px;font-weight:600;color:var(--mut);margin-bottom:6px}
.brf .vazio{text-align:center;padding:44px 16px;color:var(--mut)}.brf .vazio .ic{font-size:34px;opacity:.6}.brf .vazio b{display:block;font-size:16px;color:var(--tx,#0f172a);margin:10px 0 4px}
.brf .vazio p{font-size:13px;margin:0 0 16px}
.brf .pe{display:flex;justify-content:space-between;gap:10px;align-items:center;margin-top:10px;padding-top:14px;border-top:1px solid var(--bd-subtle,#edf2f7)}
.brf .bt{border:1px solid var(--bd);background:var(--card);color:inherit;border-radius:12px;padding:9px 16px;font-size:13.5px;font-weight:600;cursor:pointer}.brf .bt:hover{border-color:var(--a)}
.brf .bt.pri{background:var(--a);border-color:var(--a);color:#fff}
@media (max-width:900px){.brf .corpo{grid-template-columns:minmax(0,1fr)}.brf .trilho{position:static;flex-direction:row;overflow-x:auto;padding:6px}.brf .tr-b{flex:none}.brf .tr-b .nm{overflow:visible}
 .brf .topo{flex-direction:column;align-items:flex-start;gap:12px}.brf .cad,.brf .dois{grid-template-columns:minmax(0,1fr)}.brf .painel{padding:16px}}
`;document.head.appendChild(st)}

const pessoas=()=>{const vis=new Set(),out=[];(T(()=>S.db.pessoas,[])||[]).forEach(x=>{if(!x||x._apagado||x.ativo===false||x.desligado)return;const n=String(x.nome||'').trim();if(n&&!vis.has(nz(n))){vis.add(nz(n));out.push(n)}});return out.sort((a,b)=>a.localeCompare(b,'pt-BR'))};
const ops=(p,q,pequeno)=>`<div class="ops">${q.ops.map(o=>`<button type="button" class="op ${R(p,q.id).includes(o)?'on':''}" aria-pressed="${R(p,q.id).includes(o)?'true':'false'}" onclick="NPBRF.op(${J(p.id)},'${q.id}',${J(o)})">${E(o)}</button>`).join('')}</div>`;
function subHtml(p,q){return (q.sub||[]).filter(b=>R(p,q.id).includes(b.on)).map(b=>{let c='';
  if(b.ops)c=ops(p,b);
  else if(b.num)c=`<input class="in num" type="number" min="0" step="1" inputmode="numeric" value="${E(X(p,b.id))}" onchange="NPBRF.tx(${J(p.id)},'${b.id}',this.value)">`;
  else c=`<input class="in" type="text" ${b.quem?'list="brf-pessoas" placeholder="Escolha ou digite o nome"':'placeholder="Ex.: Sala, Suíte Master"'} value="${E(X(p,b.id))}" onchange="NPBRF.tx(${J(p.id)},'${b.id}',this.value)">`;
  return `<div class="sub"><label>${E(b.t)}</label>${c}</div>`}).join('')}
function pergunta(p,q){const ok=R(p,q.id).length>0;const ob=X(p,'o:'+q.id);const aberto=ob||UIB.obs[p.id+':'+q.id];
  return `<div class="bq ${ok?'feito':''}" data-q="${q.id}"><div class="ql"><i class="dot" aria-hidden="true"></i><b>${E(q.t)}</b>${aberto?'':`<button type="button" class="lk" onclick="NPBRF.obs(${J(p.id)},'${q.id}')">+ observação</button>`}</div>
  ${ops(p,q)}${subHtml(p,q)}${aberto?`<input class="in obs" type="text" data-obs="${q.id}" placeholder="Observação" value="${E(ob)}" onchange="NPBRF.tx(${J(p.id)},'o:${q.id}',this.value)">`:''}</div>`}
function cadastro(p){const cli=T(()=>cliente(p.id),'')||p.sigla||'—';const con=(p.consultores||[]).filter(Boolean).join(', ')||'—';
  return `<div class="cad"><div><span>Cliente</span><b title="${E(cli)}">${E(cli)}</b></div><div><span>Consultor</span><b title="${E(con)}">${E(con)}</b></div><div><span>Tipo</span><b>${E(tipoBrf(p))}</b></div></div>
  <div class="dois" style="margin-bottom:6px"><div><label>Projetista</label><input class="in" type="text" list="brf-pessoas" placeholder="Escolha ou digite o nome" value="${E(X(p,'projetista'))}" onchange="NPBRF.tx(${J(p.id)},'projetista',this.value)"></div>
  <div><label>Data do briefing</label><input class="in" type="date" style="max-width:200px" value="${E(X(p,'data'))}" onchange="NPBRF.tx(${J(p.id)},'data',this.value)"></div></div>`}
function painel(p,s,c){const i=SECS.indexOf(s);const ant=SECS[i-1],prox=SECS[i+1];const x=c.por[s.id];
  const pe=`<div class="pe">${ant?`<button type="button" class="bt" onclick="NPBRF.sec(${J(p.id)},'${ant.id}')">← ${E(ant.t)}</button>`:'<span></span>'}${prox?`<button type="button" class="bt ${x.na||x.r===x.n?'pri':''}" onclick="NPBRF.sec(${J(p.id)},'${prox.id}')">${E(prox.t)} →</button>`:`<button type="button" class="bt pri" onclick="NP.go(${J(p.id)},'arq')">Arquivos gerados →</button>`}</div>`;
  const cab=`<div class="ph"><span class="ic" aria-hidden="true">${s.ic}</span><h3><span class="eb">${s.n?'Bloco '+s.n+' de 9':'Antes de começar'}</span>${E(s.t)}</h3>${s.sis&&!x.na?`<button type="button" class="lk" onclick="NPBRF.na(${J(p.id)},'${s.id}',true)">Não faz parte deste projeto</button>`:''}</div>`;
  if(x.na)return `<div class="painel" data-sec="${s.id}">${cab}<div class="vazio"><div class="ic" aria-hidden="true">${s.ic}</div><b>${E(s.t)} está fora deste projeto</b><p>${(x.auto?'A proposta não tem este sistema, então ':'Marcado como fora: ')+(x.n===1?'a pergunta deste bloco não conta.':'as '+N0(x.n)+' perguntas deste bloco não contam.')}</p><button type="button" class="bt" onclick="NPBRF.na(${J(p.id)},'${s.id}',false)">Incluir no briefing</button></div>${pe}</div>`;
  return `<div class="painel" data-sec="${s.id}">${cab}${s.id==='kick'?cadastro(p):''}${s.qs.map(q=>pergunta(p,q)).join('')}${pe}</div>`}
function corpo(p){const c=conta(p);let sid=UIB.sec[p.id];if(!SMAP[sid]){sid=(SECS.find(s=>!c.por[s.id].na&&c.por[s.id].r<c.por[s.id].n)||SECS[0]).id;UIB.sec[p.id]=sid}/* v325b: o bloco só muda quando a pessoa muda (antes pulava ao completar e escondia o “Por quem?”) */const s=SMAP[sid];
  const CIRC=2*Math.PI*44;const fr=c.valem?c.resp/c.valem:0;const ok=c.valem>0&&c.branco===0;
  const trilho=SECS.map(x=>{const k=c.por[x.id];const st=k.na?'<span class="st">fora</span>':k.r===k.n?'<span class="st feito" title="completo">✓</span>':`<span class="st">${N0(k.r)}/${N0(k.n)}</span>`;
    return `<button type="button" class="tr-b ${x.id===sid?'on':''} ${k.na?'fora':''}" ${x.id===sid?'aria-current="true"':''} onclick="NPBRF.sec(${J(p.id)},'${x.id}')"><span class="ic" aria-hidden="true">${x.ic}</span><span class="nm">${E(x.t)}</span>${st}</button>`}).join('');
  return `<div class="brf" id="brf-root" data-pid="${E(p.id)}">
  <div class="topo"><div class="anel ${ok?'cheio':''}" role="img" aria-label="${N0(c.resp)} de ${N0(c.valem)} respondidas"><svg viewBox="0 0 104 104"><circle class="tr" cx="52" cy="52" r="44"/><circle class="pr" cx="52" cy="52" r="44" stroke-dasharray="${CIRC.toFixed(2)}" stroke-dashoffset="${(CIRC*(1-fr)).toFixed(2)}"/></svg><div><b>${N0(c.resp)}</b><span>de ${N0(c.valem)}</span></div></div>
   <div style="min-width:0"><h3>${ok?'Briefing completo':c.resp?'Faltam '+N0(c.branco)+(c.branco===1?' resposta':' respostas'):'Um toque por resposta'}</h3>
   <p>As respostas saem marcadas nas páginas “Briefing técnico” da <b>Proposta comercial (modelo TAAG 2026)</b> e no Briefing do Projetos. O que ficar em branco sai em branco.</p>
   <div class="ponte" data-ponte="${c.tot}=${c.resp}+${c.branco}+${c.fora}"><span class="t"><b>${N0(c.tot)}</b> perguntas</span>=<span class="t"><b>${N0(c.resp)}</b> respondidas</span>+<button type="button" onclick="NPBRF.falta(${J(p.id)})" title="Abrir o primeiro bloco com resposta em branco"><b>${N0(c.branco)}</b> em branco</button>+<button type="button" onclick="NPBRF.fora(${J(p.id)})" title="Abrir o primeiro bloco fora deste projeto"><b>${N0(c.fora)}</b> fora deste projeto</button></div></div></div>
  <div class="corpo"><nav class="trilho" aria-label="Blocos do briefing">${trilho}</nav>${painel(p,s,c)}</div>
  <datalist id="brf-pessoas">${pessoas().map(n=>`<option value="${E(n)}">`).join('')}</datalist></div>`}
B.tela=function(p0){css();const p=prop(p0.id)||p0;const h=NP._h;
  return h.intro('Briefing','As respostas do kick-off, um bloco por vez. Dá para pular este passo e voltar depois'+(T(()=>h.vendida(p),false)?' — também numa proposta vendida em andamento.':'.'))+corpo(p)};

/* ───── as respostas como texto (Proposta comercial .pptx e PDFs do Projetos) ───── */
const marca=(os,sel,lab)=>os.map((o,i)=>(sel.includes(o)?'(x) ':'( ) ')+(lab?lab[i]:o)).join('  ');
const baixo=s=>{s=String(s||'').replace(/\?$/,'');return s.charAt(0).toLowerCase()+s.slice(1)};
function linhaQ(p,q){const t=q.d||q.t;let s=t+(/[?]$/.test(t)?' ':': ')+marca(q.ops,R(p,q.id),q.curto);
  (q.sub||[]).forEach(b=>{if(!R(p,q.id).includes(b.on))return;if(b.ops)s+=' — '+baixo(b.t)+': '+marca(b.ops,R(p,b.id),b.curto);else{const v=X(p,b.id).trim();if(v)s+=' — '+baixo(b.t)+': '+v}});return s}
function doc(p0){const p=(p0&&prop(p0.id))||p0;if(!p||!comecou(p))return null;const c=conta(p);
  const secoes=SECS.map(s=>{if(c.por[s.id].na)return {t:s.dt,linhas:['Não faz parte deste projeto.']};const L=[];
    s.qs.forEach((q,i)=>{L.push(linhaQ(p,q));if(s.id==='kick'&&i===0)L.push(marca(['Projeto','Projeto + Cabeamento','Sistema Completo'],[tipoBrf(p)]));const o=X(p,'o:'+q.id).trim();if(o)L.push('OBS: '+o)});
    if(s.id==='kick'){const pj=X(p,'projetista').trim(),dt=dataBR(X(p,'data'));const x=[pj&&'Projetista: '+pj,dt&&'Data do briefing: '+dt].filter(Boolean);if(x.length)L.push(x.join('  ·  '))}
    return {t:s.dt,linhas:L}});
  return {secoes,respondidas:c.resp,valem:c.valem,total:c.tot,fora:c.fora}}
B.doc=doc;
/* o quadro nos PDFs internos (folha do v254: F.titulo / F.texto) */
B.pdf=function(F,p){const d=doc(p);if(!d||!F)return false;F.titulo('Questionário de briefing');F.texto(N0(d.respondidas)+' de '+N0(d.valem)+' perguntas respondidas'+(d.fora?' · '+N0(d.fora)+' fora deste projeto':'')+'.',{size:8.5,depois:2});
  d.secoes.forEach(s=>{F.texto(s.t,{bold:true,size:10.5,depois:1});s.linhas.forEach(l=>F.texto(l,{size:9.2,depois:.9}));F.y+=1.5});return true};

Object.assign(B,{SECS,conta,completo,comecou,sistemas,TIPOS:TIPOS_BRF,ui:UIB});
})();
