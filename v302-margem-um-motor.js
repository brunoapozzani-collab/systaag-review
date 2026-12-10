/* =====================================================================================================
   v302 · UM MOTOR DE MARGEM (auditoria macro, 09/12/2026 — F3)
   Regra do Bruno: uma função por número. A margem de uma proposta sai de UM lugar só:
     excelMargem(x,p)  — a fórmula do Resumo do Excel (index.html), aplicada por frente;
     M.margemFrente(p) — a margem por frente (itens · arquivo Excel · Pós-venda), que agora calcula cada frente com excelMargem;
     MG302.de(p)       — a leitura única para as telas: margem no preço da proposta (mg) e depois da negociação (mgAposDesc).
   Tudo o que antes refazia a conta passa a chamar este motor:
     · M.cenarioReal(p).s/.e        → excelMargem por frente (era a função side() copiada)
     · v276 lado() (propostas só com o arquivo Excel) → excelMargem por frente
     · FN24.margemReal(p)           → MG302.de(p).mgAposDesc (trava de venda e comissão retida)
     · V916.custoProposta / V922.custoResumo (Financeiro › Obras) → contratado × (1 − margem do motor)
     · Rentabilidade · Focal (v296) → venda − margem do motor (custo de catálogo + impostos + RT + bonificação)
   A trava de margem (regras.exigir_aprov_margem) agora roda ANTES do Vendido: quem não é gestor recebe a mensagem e nada muda —
   nunca mais um VENDIDO sem títulos a receber.
   Cor única: corMargem(R) — verde ≥ margem_final depois da negociação (ou ≥ margemAlvo(p) antes dela), laranja abaixo, vermelho < 0.
   Também aqui: bonificação da Focal = bonifPara(p) (v297); valor da oportunidade = soma das propostas ligadas;
   conversao() = fechadas ÷ (fechadas + perdidas) das negociações; unidade "Corporativo" aparece como "Administração".
   Nenhum dado real é apagado; nada roda sobre títulos pagos.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v302)return;window.__v302=true;
if(typeof S==='undefined'||!S.db||typeof M!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const P1=v=>v==null||!isFinite(v)?'—':((v<0?'−':'')+Math.abs(v*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%');
const RS=v=>{v=r2(v);return (v<0?'−':'')+'R$ '+Math.abs(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})};
const N0=v=>(+v||0).toLocaleString('pt-BR');
const MINE='__v302';
const MG=window.MG302={};

/* ───────────── 1 · o motor ───────────── */
const alvoDepois=()=>{const v=T(()=>+S.db.params.margem_final,NaN);return (isFinite(v)?v:30)/100};
const alvoAntes=p=>{const v=T(()=>+margemAlvo(p),NaN);return isFinite(v)?v/100:alvoDepois()};
/* uma frente (serviço ou equipamentos) pela fórmula do Resumo do Excel */
function frente(venda,custo,lado,pp,nulo){venda=+venda||0;custo=+custo||0;
  const X=excelMargem({tot:venda,venda_e:lado==='e'?venda:0,venda_s:lado==='s'?venda:0,custo_e:lado==='e'?custo:0,custo_s:lado==='s'?custo:0},pp);
  return {venda,custo,imp:X.impE+X.impS,rt:X.rt,inc:X.inc,margem:X.margem,mg:venda?X.margem/venda:(nulo?null:0)}}
function junta(s,e){const t={};['venda','custo','imp','rt','inc','margem'].forEach(k=>t[k]=(+s[k]||0)+(+e[k]||0));t.mg=t.venda?t.margem/t.venda:null;return t}
MG.frente=frente;

/* M.cenarioReal: mesmo resultado e forma de antes, mas cada frente é excelMargem (não mais a cópia side()) */
const _cr=M.cenarioReal;
if(typeof _cr==='function'&&!_cr[MINE]){
  M.cenarioReal=function(p){const R=M.resumo(p);const vS=R.sVendaFech!=null?R.sVendaFech:R.s.venda,vE=R.eVendaFech!=null?R.eVendaFech:R.e.venda;const tot=vS+vE;
    const s=frente(vS,R.s.custo,'s',p),e=frente(vE,R.e.custo,'e',p);
    const t={venda:tot,custo:s.custo+e.custo,imp:s.imp+e.imp,rt:s.rt+e.rt,inc:s.inc+e.inc,margem:s.margem+e.margem};t.mg=tot?t.margem/tot:0;
    const share=k=>tot?t[k]/tot:0;
    return {s,e,t,alvo:alvoAntes(p),share:{custo:share('custo'),imp:share('imp'),rt:share('rt'),inc:share('inc'),margem:share('margem')},ok:Math.abs(t.margem-R.margem)<0.05}};
  M.cenarioReal[MINE]=1;M.cenarioReal.__antes=_cr}

/* M.margemFrente: a proposta lida só do arquivo Excel também passa pela mesma fórmula (era o lado() do v276) */
function ligaFrente(){const _mf=M.margemFrente;if(typeof _mf!=='function')return false;if(_mf[MINE])return true;
  const g=function(p){const X=_mf.apply(this,arguments);if(!X||!p)return X;
    if(X.fonte==='arquivo'){const x=p.xl||{};const vE=+x.equip_venda||0,vS=+x.serv_venda||0,lista=vE+vS;if(lista>0){const k=(+x.total_arquivo)/lista;
      X.s=frente(vS*k,+x.custo_mo||0,'s',p,true);X.e=frente(vE*k,+x.custo_eq||0,'e',p,true);X.t=junta(X.s,X.e)}}
    if(X.fonte!=='sem'&&X.fonte!=='posvenda')X.alvo=alvoAntes(p);
    return X};
  g[MINE]=1;g.__antes=_mf;M.margemFrente=g;window.MARGEM_FRENTE=g;return true}
ligaFrente();

/* a leitura única: margem no preço da proposta e depois da negociação (a mesma conta de M.resumo: mgAposDesc) */
MG.de=function(p){if(!p)return null;const X=T(()=>M.margemFrente(p),null);
  if(!X||X.fonte==='sem'||!X.t||X.t.margem==null)return {fonte:X?X.fonte:'sem',motivo:X&&X.motivo,tot:0,margem:null,mg:null,totAposDesc:0,margemAposDesc:null,mgAposDesc:null,alvoAntes:alvoAntes(p),alvoDepois:alvoDepois()};
  const t=X.t,tot=+t.venda||0,margem=+t.margem||0;const d=X.fonte==='posvenda'?0:(+(p.negociacao||0))/100;
  let tot2=tot,m2=margem;if(d>0&&tot){tot2=tot*(1-d);const f=tot2/tot;m2=tot2-(+t.custo||0)-((+t.imp||0)+(+t.rt||0)+(+t.inc||0))*f}
  return {fonte:X.fonte,X,tot,margem,mg:tot?margem/tot:null,totAposDesc:tot2,margemAposDesc:m2,mgAposDesc:tot2?m2/tot2:null,alvoAntes:alvoAntes(p),alvoDepois:alvoDepois()}};
MG.mg=p=>T(()=>MG.de(p).mg,null);
MG.mgAposDesc=p=>T(()=>MG.de(p).mgAposDesc,null);
window.margemDaProposta=MG.de;

/* FN24.margemReal (trava de venda, comissão retida, Financeiro › obra simples) = o motor, depois da negociação */
if(typeof FN24==='object'&&FN24&&!(FN24.margemReal&&FN24.margemReal[MINE])){const _mr=FN24.margemReal;
  FN24.margemReal=function(p){const r=MG.de(p);return r&&r.mgAposDesc!=null?r.mgAposDesc:0};FN24.margemReal[MINE]=1;FN24.margemReal.__antes=_mr}

/* ───────────── 2 · a trava de margem ANTES do Vendido ───────────── */
MG.trava=function(p){const rg=T(()=>S.db.regras,{});if(!p||!rg.exigir_aprov_margem||S.perfil==='gestor')return null;
  const r=MG.de(p);const mg=r&&r.mgAposDesc!=null?r.mgAposDesc:0;const alvo=(+rg.margem_alvo||alvoDepois()*100)/100;
  if(mg>=alvo-1e-9)return null;
  return `Esta venda não foi marcada: a margem depois da negociação é ${P1(mg)}, abaixo do alvo de ${P1(alvo)}. Só um gestor marca Vendido com margem abaixo do alvo — peça a um gestor. Nada foi alterado (nenhum título criado).`};
function ligaVendido(){if(typeof A!=='object'||typeof A.vendido!=='function')return false;if(A.vendido[MINE])return true;const _v=A.vendido;
  const g=function(pr){const p=T(()=>get('propostas',pr),null);const m=MG.trava(p);if(m)throw (typeof RuleError==='function'?new RuleError(m):new Error(m));return _v.apply(this,arguments)};
  Object.keys(_v).forEach(k=>{try{g[k]=_v[k]}catch(e){}});g[MINE]=1;A.vendido=g;return true}
ligaVendido();

/* ───────────── 3 · Financeiro › Obras: margem prevista = a margem da proposta ───────────── */
/* custo previsto = contratado × (1 − margem do motor): Lucro previsto ÷ contratado = a Margem TAAG da proposta, também quando
   o valor registrado (METAS) é diferente do total do arquivo Excel; com os dois iguais, é centavo por centavo o R$ da proposta. */
MG.custoPrevisto=function(p,contratado){const r=MG.de(p);if(!r||r.mg==null||!(r.tot>0))return null;const c=+contratado>0?+contratado:r.tot;
  return Math.abs(c-r.tot)<0.5?r2(r.tot-r.margem):r2(c*(1-r.mg))};
function ligaFin(){let ok=true;const K=window.V916;
  if(K&&typeof K.custoProposta==='function'){if(!K.custoProposta[MINE]){const _c=K.custoProposta;
      const g=function(p){const v=T(()=>MG.custoPrevisto(p,typeof K.valorProposta==='function'?K.valorProposta(p):0),null);return v!=null?v:_c.apply(this,arguments)};
      g[MINE]=1;g.__antes=_c;K.custoProposta=g}}else ok=false;
  const V=window.V922;
  if(V&&typeof V.custoResumo==='function'){if(!V.custoResumo[MINE]){const _r=V.custoResumo;
      const g=function(p){const v=T(()=>MG.custoPrevisto(p),null);return v!=null?v:_r.apply(this,arguments)};g[MINE]=1;g.__antes=_r;V.custoResumo=g}}else ok=false;
  return ok}
/* a coluna "Margem" da lista de Obras é a margem REAL (custos lançados até hoje) — o nome diz isso */
function rotuloObras(){if(typeof SCREENS!=='object')return false;const f=SCREENS.fobras;if(typeof f!=='function')return false;if(f[MINE])return true;
  const g=function(arg){const h=f.apply(this,arguments);if(arg||typeof h!=='string')return h;
    return h.replace(/(<table[^>]*id="fs_obras"[\s\S]*?<thead>[\s\S]*?)<th([^>]*)>Margem<\/th>/,'$1<th$2 title="Margem real: (contratado − custos lançados até hoje) ÷ contratado. A margem da proposta é o Lucro previsto.">Margem real (com custos até hoje)</th>')};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g[MINE]=1;SCREENS.fobras=g;return true}

/* ───────────── 4 · uma regra de cor ───────────── */
function cls(mg,alvo){if(mg==null||!isFinite(mg))return '';return mg>=alvo-1e-9?'ok':mg>=0?'warn':'bad'}
/* corMargem(R): R = número (margem vendida / depois da negociação) · {mgAposDesc} · {mg, p} ou {mg, alvo} (antes da negociação) */
window.corMargem=function(R,p){if(R==null)return '';if(typeof R==='number')return cls(R,alvoDepois());
  if(R.mgAposDesc!=null&&!R.antes)return cls(R.mgAposDesc,alvoDepois());
  const alvo=R.alvo!=null?+R.alvo:(p||R.p)?alvoAntes(p||R.p):alvoDepois();return cls(R.mg,alvo)};
const COR={ok:'#198754',warn:'#d97706',bad:'#dc3545','':'#94a3b8'};
MG.COR=COR;
/* troca, em ordem, a classe de cor de cada ocorrência: o desenho da tela fica, só a régua muda */
function recolore(h,re,lista){let i=0;return h.replace(re,(m,a,c,b)=>{if(i>=lista.length)return m;const k=lista[i++];return a+k+b})}
/* semáforo do cartão de margem (Raio-X / Fechamento) e do Ret/Troc: a cor vem de corMargem; a queda desde a venda vira só aviso no texto */
if(typeof window.margemSemaforo==='function'&&!window.margemSemaforo[MINE]){const _s=window.margemSemaforo;
  window.margemSemaforo=function(p,mgDepois,mgAntes){const o=_s.apply(this,arguments);const alvo=p?alvoAntes(p):alvoDepois();const cor=cls(mgDepois,alvo)||'warn';
    const quedaTxt=o.drop>1e-9?` · caiu ${(o.drop*100).toLocaleString('pt-BR',{maximumFractionDigits:1})} pp desde a venda`:'';
    const lb=cor==='ok'?`${P1(mgDepois)} ≥ alvo ${P1(alvo)}${quedaTxt}`:cor==='warn'?`margem ${P1(mgDepois)} abaixo do alvo ${P1(alvo)}${quedaTxt}`:`margem negativa ${P1(mgDepois)}${quedaTxt}`;
    return Object.assign(o,{cor,lb,ico:cor==='ok'?'✅':cor==='warn'?'⚠️':'⛔',alvo})};
  window.margemSemaforo[MINE]=1;window.margemSemaforo.__antes=_s}
/* Cenário Real (editor e Raio-X): chips e borda pela mesma régua */
if(typeof window.cenarioRealHtml==='function'&&!window.cenarioRealHtml[MINE]){const _h=window.cenarioRealHtml;
  window.cenarioRealHtml=function(p,compact){let h=_h.apply(this,arguments);if(typeof h!=='string')return h;const X=T(()=>M.cenarioReal(p),null);if(!X)return h;const a=X.alvo;
    const l=[cls(X.s.mg,a),cls(X.e.mg,a),cls(X.t.mg,a)];
    h=recolore(h,/(<span class="chip )(ok|warn|bad)(">)/g,compact?l:l.concat(l));
    return h.replace(/(border-left:4px solid )(#198754|#dc3545)/,(m,a1)=>a1+COR[l[2]||'']||'#94a3b8')};
  window.cenarioRealHtml[MINE]=1}
/* o quadro por frente do v276 (Comercial e Financeiro) e o termômetro ao lado */
function ligaMF(){const F=window.MF;if(!F||typeof F.quadro!=='function')return false;
  if(!F.quadro[MINE]){const _q=F.quadro;
    F.quadro=function(X,opts){let h=_q.apply(this,arguments);if(typeof h!=='string'||!X||X.fonte==='sem')return h;const a=X.alvo;
      const l=X.fonte==='posvenda'?[cls(X.t.mg,a)]:[cls(X.s.mg,a),cls(X.e.mg,a),cls(X.t.mg,a)];
      h=recolore(h,/(<div class="v )(ok|warn|bad|)(">)/g,l);
      h=recolore(h,/(<span class="chip2 )(ok|warn|bad|)(">)/g,l);
      return h.replace('Verde = no alvo · laranja = até 5 pontos abaixo · vermelho = mais que isso.','Verde = no alvo · laranja = abaixo do alvo · vermelho = margem negativa.')};
    F.quadro[MINE]=1}
  if(typeof F.meter==='function'&&!F.meter[MINE]){const _m=F.meter;
    F.meter=function(p){let h=_m.apply(this,arguments);if(typeof h!=='string')return h;const X=T(()=>M.margemFrente(p),null);if(!X||X.fonte==='sem')return h;const a=X.alvo;
      const l=X.fonte==='posvenda'?[cls(X.t.mg,a)]:[cls(X.s.mg,a),cls(X.e.mg,a),cls(X.t.mg,a)];
      return recolore(h,/(<b class=")(ok|warn|bad|)(">)/g,l)};
    F.meter[MINE]=1}
  return true}
(function css(){if(document.getElementById('v302-css'))return;const s=document.createElement('style');s.id='v302-css';
  s.textContent='.mrow b.warn{color:#fbbf24}.chip.warn{background:#fef3c7;color:#8a6500}';(document.head||document.documentElement).appendChild(s)})();

/* ───────────── 5 · bonificação da Focal = bonifPara(p) (v297), não mais regras.incentivo_loja ───────────── */
/* os dois caminhos da loja (A.checkoutFocal e a proposta do CRM Focal) leem regras.incentivo_loja na hora de criar a proposta:
   a chave passa a ser um espelho (não gravado) do % da Focal em Base › Parâmetros financeiros. O valor antigo, se havia, é guardado. */
function ligaBonif(){const R=T(()=>S.db.regras,null);if(!R||typeof window.bonifPara!=='function')return false;
  const d=Object.getOwnPropertyDescriptor(R,'incentivo_loja');if(d&&d.get&&d.get[MINE])return true;
  if(d&&'value' in d&&d.value!=null&&R.incentivo_loja_antes_v302==null)R.incentivo_loja_antes_v302=d.value;
  const get=function(){return window.bonifPara({linha:'focal'})};get[MINE]=1;
  try{Object.defineProperty(R,'incentivo_loja',{configurable:true,enumerable:false,get,set(){}});return true}catch(e){return false}}

/* ───────────── 6 · Rentabilidade · Focal (v296) pelo mesmo motor ───────────── */
const VEND=['vendida','em_obra','concluida'];
const REAL=/METAS 2026|Planilha Mestra|Painel de Controle|Controle de AT/i;
const daPlanilha=p=>REAL.test(String(p.fonte||p.origem||''));
const anoMeta=()=>String(T(()=>S.db.meta.ano,'')||new Date().getFullYear());
const contatoF=id=>T(()=>(S.db.focal_contatos||[]).find(c=>c.id===id),null);
const nomeCli=p=>T(()=>(get('clientes',p.cliente_id)||{}).nome,'')||p.cliente_nome||p.nome||'';
const BR=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):(d||'—');
const plural=(n,a,b)=>N0(n)+' '+(+n===1?a:b);
function linhaF(p){const v=r2(T(()=>M.total(p),0));const r=MG.de(p);const X=r&&r.X;const temM=r&&r.margem!=null&&r.tot>0;
  /* venda vendida = M.total; margem = a do motor nesse preço (mesmo % da proposta) */
  const mg=temM?r.mg:null;const res=temM?(Math.abs(v-r.tot)<0.5?r2(r.margem):r2(v*mg)):null;
  const cc=temM&&X&&X.t?r2(X.t.custo):0;const outros=temM?r2(v-cc-res):0;const c=p.focal_contato&&contatoF(p.focal_contato);
  return {p,v,cc,outros,custo:temM?r2(v-res):0,res:temM?res:0,marg:mg==null?0:mg,semMotor:!temM,crm:!!c,quem:c?c.nome:nomeCli(p),data:p.vendida_em||''}}
function calcF(){const a=anoMeta();const all=(S.db.propostas||[]).filter(p=>p&&p.linha==='focal'&&VEND.includes(p.estado)&&!p.demo&&!p.seed&&String(p.vendida_em||'').slice(0,4)===a);
  const meus=all.filter(p=>!daPlanilha(p)).map(linhaF),plan=all.filter(daPlanilha);
  const g=xs=>{const v=r2(xs.reduce((s,x)=>s+x.v,0)),cu=r2(xs.reduce((s,x)=>s+x.custo,0));return {xs:xs.sort((x,y)=>String(y.data).localeCompare(x.data)),n:xs.length,v,custo:cu,res:r2(v-cu),marg:v?(v-cu)/v:0,sem:xs.filter(x=>x.semMotor).length}};
  return {crm:g(meus.filter(x=>x.crm)),loja:g(meus.filter(x=>!x.crm)),tot:g(meus.slice()),plan:{n:plan.length,v:r2(plan.reduce((s,p)=>s+T(()=>M.total(p),0),0))},ano:a}}
const CHIPF={ok:['no alvo de margem','v161-gn'],warn:['abaixo do alvo de margem','v161-am'],bad:['dando prejuízo','v161-rd'],nd:['nenhuma venda ainda','v161-nd']};
const chipF=k=>`<span class="v161-chip ${CHIPF[k][1]}">${CHIPF[k][0]}</span>`;
const ROWSF=[['crm','Clientes do CRM Focal','proposta ligada a um contato do CRM'],['loja','Loja sem contato no CRM','checkout direto em Comercial › Focal (loja)']];
function tileF(){const R=calcF();const mx=Math.max(1,R.tot.v);
  const rows=ROWSF.map(([k,lb,sub])=>{const x=R[k];const c=x.v?(window.corMargem(x.marg)||'warn'):'nd';
    return `<div class="v161-row" role="button" tabindex="0" data-v296="${k}" onclick="V296.abrir('${k}')"><div class="l"><b>${lb}</b><span>${x.n?plural(x.n,'venda','vendas')+' em '+R.ano:sub}</span></div>
     <div class="t" title="parte do vendido da Focal fora da planilha: ${E(RS(x.v))} de ${E(RS(R.tot.v))}"><i style="width:${(x.v/mx*100).toFixed(1)}%;background:#a67c3a"></i></div>
     <div class="r">${x.n?`<b>${RS(x.v)}</b><span>custo ${RS(x.custo)} · margem TAAG ${RS(x.res)} (${P1(x.marg)}) ${chipF(c)}</span>`:`<b>—</b><span>${chipF('nd')}</span>`}</div></div>`}).join('');
  const gs=r2(R.tot.v+R.plan.v);
  const ponte=`<div class="vx-ponte" id="v296_ponte">Ponte: Focal vendido em ${R.ano} ${RS(gs)} (o mesmo de Comercial › Gestão › Boutique) = <u role="button" tabindex="0" onclick="V296.abrir('*')">${RS(R.tot.v)}</u> deste cartão (${N0(R.crm.n)} do CRM + ${N0(R.loja.n)} da loja) + ${RS(R.plan.v)} de ${plural(R.plan.n,'venda da planilha','vendas da planilha')} de metas (essas ficam no cartão Rentabilidade em andamento) · margem = a Margem TAAG da proposta (custo de catálogo + impostos + RT + bonificação)${R.tot.n?'':' · aparece sozinho quando a loja ou o CRM Focal fecharem a primeira venda'}</div>`;
  return `<div class="vx149-box v161" id="v296_tile" data-total="${R.tot.v}" data-v302="1" style="margin-top:14px"><h4 role="button" tabindex="0" style="cursor:pointer" onclick="V296.abrir('*')">Rentabilidade · Focal (loja e CRM) <span class="v161-mm">vendas fechadas no SYSTAAG · ${R.ano} · Margem TAAG da proposta</span> <span class="vx149-h4go">›</span></h4>${rows}</div>`+ponte}
function gavetaF(k){const R=calcF();const x=k==='*'?R.tot:R[k];const lb=k==='*'?'Focal (loja e CRM)':(ROWSF.find(r=>r[0]===k)||[k,k])[1];
  const tr=x.xs.map(L=>`<tr data-v138="no" style="cursor:pointer" onclick="V296.ir('${E(L.p.id)}')"><td><b>${E(L.p.numero)}</b><div style="font-size:12px;opacity:.75">${E(L.quem)} · ${BR(L.data)}${k==='*'?' · '+(L.crm?'CRM':'loja'):''}</div></td><td class="text-end">${RS(L.v)}</td><td class="text-end">${L.semMotor?'—':RS(L.cc)}</td><td class="text-end">${L.semMotor?'—':RS(L.outros)}</td><td class="text-end">${L.semMotor?'<span style="opacity:.75">sem margem</span>':RS(L.res)+`<div style="font-size:12px;opacity:.75">${P1(L.marg)}</div>`}</td></tr>`).join('');
  return `<button class="x" onclick="V296.fechar()" aria-label="Fechar">×</button><div class="lead">Comercial · Focal · ${R.ano}</div><h3>Rentabilidade · ${E(lb)}</h3><div class="big">${RS(x.v)}</div>
  <div class="lead">${plural(x.n,'venda','vendas')} · custo ${RS(x.custo)} · Margem TAAG ${RS(x.res)} (${P1(x.marg)}) · alvo ${P1(alvoDepois())} (Base › Parâmetros)</div>
  <div class="vx149-fonte"><b>De onde vem:</b> propostas Focal vendidas em ${R.ano} fechadas no SYSTAAG. A margem de cada venda é a <b>Margem TAAG da própria proposta</b> — a mesma conta do Comercial e do Financeiro: venda − custo de catálogo dos itens − impostos − RT − bonificação (o % da Focal em Base › Parâmetros financeiros). As comissões são pagas sobre essa margem. As vendas da planilha de metas não entram aqui.</div>
  ${x.n?`<div class="tw"><table class="no-filter"><thead><tr><th>Proposta · cliente</th><th class="text-end">Venda</th><th class="text-end">Custo de catálogo</th><th class="text-end">Impostos + RT + bonificação</th><th class="text-end">Margem TAAG</th></tr></thead><tbody>${tr}<tr data-v138="no" class="tot"><td>Total</td><td class="text-end">${RS(x.v)}</td><td class="text-end">${RS(r2(x.xs.reduce((s,L)=>s+L.cc,0)))}</td><td class="text-end">${RS(r2(x.xs.reduce((s,L)=>s+L.outros,0)))}</td><td class="text-end">${RS(x.res)}</td></tr></tbody></table></div>`:'<div class="note">Nenhuma venda ainda. Aparece sozinha quando a loja (Comercial › Focal) ou o CRM Focal fecharem uma venda.</div>'}
  <a class="btnl" href="javascript:void 0" onclick="V296.propostas()">Abrir Comercial › Propostas (Focal) ›</a>`}
function fimDiv(h,s){const re=/<div\b|<\/div>/g;re.lastIndex=s;let d=0,x;while((x=re.exec(h))){if(x[0]==='</div>'){d--;if(d===0)return re.lastIndex}else d++}return -1}
function trocaTileF(h){const i=h.indexOf('<div class="vx149-box v161" id="v296_tile"');if(i<0)return h;const j=fimDiv(h,i);if(j<0)return h;
  let k=j;const pi=h.indexOf('<div class="vx-ponte" id="v296_ponte">',j);if(pi===j){const pj=fimDiv(h,pi);if(pj>0)k=pj}
  return h.slice(0,i)+T(tileF,h.slice(i,k))+h.slice(k)}
function ligaV296(){const V=window.V296;if(!V)return false;if(V.calc&&V.calc[MINE])return true;
  calcF[MINE]=1;V.calc=calcF;const _ab=V.abrir;
  if(typeof _ab==='function')V.abrir=function(k){_ab.apply(this,arguments);const d=document.getElementById('v296-dr');if(!d)return;const st=d.querySelector('style');
    d.innerHTML=(st?st.outerHTML:'')+T(()=>gavetaF(k),'');setTimeout(()=>{const x=d.querySelector('.x');if(x)x.focus()},30)};
  return true}

/* ───────────── 7 · valor da oportunidade (CRM) = soma das propostas ligadas; n.valor só sem proposta ───────────── */
const FORA=/perdida|cancel|recus/;
window.valorNegociacao=function(n){if(!n)return 0;const ps=(n.proposta_ids||[]).map(id=>T(()=>get('propostas',id),null)).filter(p=>p&&!p._apagado&&!FORA.test(String(p.estado||'')));
  const s=r2(ps.reduce((a,p)=>a+(T(()=>+M.total(p),0)||0),0));return s>0?s:(+n.valor>0?+n.valor:0)};
/* v130 (Início) guarda a sua conta numa função interna: durante o desenho do Início cada oportunidade aberta mostra o valor da regra
   (o campo digitado volta ao que era logo depois do desenho — nada é gravado) */
function comValorDaRegra(fn){const troca=[];T(()=>(S.db.negociacoes||[]).forEach(n=>{if(!n||n.resultado)return;const v=window.valorNegociacao(n);
    if(v!==(+n.valor||0)){troca.push([n,Object.prototype.hasOwnProperty.call(n,'valor'),n.valor]);n.valor=v}}));
  try{return fn()}finally{troca.forEach(([n,tinha,v])=>{if(tinha)n.valor=v;else delete n.valor})}}
function ligaInicio(){if(typeof SCREENS!=='object'||typeof SCREENS.home!=='function')return false;let ok=true;
  if(!SCREENS.home[MINE]){const H=SCREENS.home;const g=function(){const a=arguments,self=this;let h=comValorDaRegra(()=>H.apply(self,a));
      if(typeof h==='string')h=T(()=>trocaTileF(h),h);return h};
    Object.keys(H).forEach(k=>{try{g[k]=H[k]}catch(e){}});g[MINE]=1;SCREENS.home=g}
  const API=window.V130API;
  if(API&&typeof API.com==='function'){if(!API.com[MINE]){const _c=API.com;const g=function(){const c=_c.apply(this,arguments);if(!c||!c.negs)return c;const nv=window.valorNegociacao;
      const sum=(xs,f)=>r2(xs.reduce((a,x)=>a+(+f(x)||0),0));
      return Object.assign({},c,{negV:nv,vNeg:sum(c.negs,nv),pond:sum(c.negs,n=>nv(n)*(+n.chance||0)/100),semValor:c.negs.filter(n=>!nv(n))})};g[MINE]=1;API.com=g}}else ok=false;
  return ok}

/* ───────────── 8 · conversão: uma conta só ───────────── */
window.conversao=function(fn){const N=(S.db.negociacoes||[]).filter(n=>n&&(!fn||fn(n)));const f=N.filter(n=>n.resultado==='fechada').length,pd=N.filter(n=>n.resultado==='perdida').length;
  return {fechadas:f,perdidas:pd,decididas:f+pd,pct:(f+pd)?f/(f+pd):null,txt:(f+pd)?P1(f/(f+pd)):'—'}};
/* Visão CEO contava propostas vendidas ÷ (vendidas + perdidas): agora a mesma conversão das negociações */
function ligaCeo(){if(typeof SCREENS!=='object'||typeof SCREENS.ceo!=='function')return false;if(SCREENS.ceo[MINE])return true;const f=SCREENS.ceo;
  const g=function(){const h=f.apply(this,arguments);if(typeof h!=='string')return h;const c=window.conversao();
    const cel=`${N0(c.fechadas)} / ${N0(c.decididas)} = ${c.txt}`;
    return h.replace(/(<td>)Conversão vendidas \/ decididas(<\/td><td>)[^<]*(<\/td>)/,`$1Conversão: negociações fechadas ÷ decididas (fechadas + perdidas)$2${cel}$3`)
            .replace(/(<td>)Vendidas \/ decididas(<\/td><td>)[^<]*(<\/td>)/,`$1Conversão: negociações fechadas ÷ decididas$2${cel}$3`)};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g[MINE]=1;SCREENS.ceo=g;return true}

/* ───────────── 9 · Financeiro › lançamento: a unidade "Corporativo" aparece como "Administração" (o valor gravado fica) ───────────── */
function rotuloUnidade(root){T(()=>{(root||document).querySelectorAll('select#v907uni option').forEach(o=>{const t=o.textContent.trim();if(t==='Corporativo'||t==='Administrativo'||(o.getAttribute('value')==='Corporativo'&&t!=='Administração')){o.setAttribute('value','Corporativo');o.textContent='Administração'}})})}
T(()=>{new MutationObserver(ms=>{for(const m of ms)for(const n of m.addedNodes){if(n.nodeType===1&&(n.id==='v907dr'||(n.querySelector&&n.querySelector('#v907uni')))){rotuloUnidade(n);setTimeout(()=>rotuloUnidade(),0);setTimeout(()=>rotuloUnidade(),150)}}}).observe(document.documentElement,{childList:true,subtree:true})});

/* ───────────── ligar (e religar se uma camada carregada depois trocar a função) ───────────── */
function tudo(){ligaFrente();ligaVendido();ligaFin();rotuloObras();ligaMF();ligaBonif();ligaV296();ligaInicio();ligaCeo()}
tudo();
let n=0;const t=setInterval(()=>{T(tudo);if(++n>=60)clearInterval(t)},500);
setInterval(()=>T(()=>{ligaBonif();ligaVendido();ligaFin();ligaFrente()}),3000);
})();
