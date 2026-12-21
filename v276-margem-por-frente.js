/* =====================================================================================================
   v276 · MARGEM POR FRENTE É A TELA PRINCIPAL DA MARGEM (Bruno, 03/12/2026)
   Pedido: “I need this Cenário Real · margem por frente … every commission comes out from those numbers … connected to
   the finance department … in every single proposal in the past as well as in the future.”

   1 · UMA FONTE: M.margemFrente(p) — a margem separada em SERVIÇO (mão de obra) e EQUIPAMENTOS, com o custo, os impostos,
       a comissão RT e a bonificação de cada frente. É a mesma conta do Resumo do Excel (M.cenarioReal / excelMargem):
       nada novo é inventado, e serviço + equipamentos = Margem TAAG da proposta, centavo por centavo.
       De onde vem, por proposta:
         · 'itens'    — proposta com a lista de itens no SYSTAAG: M.cenarioReal(p) (o motor do editor);
         · 'arquivo'  — proposta lida do arquivo Excel, sem itens: os valores do PRÓPRIO arquivo (p.xl: venda e custo de
                        equipamentos e de mão de obra, total fechado) com a mesma fórmula do Resumo do Excel;
         · 'posvenda' — atendimento do Pós-venda: uma margem só, do contrato inteiro (a regra do Pós-venda é sobre o contrato);
         · 'sem'      — não há como separar sem inventar (sem lista e sem custo no arquivo): a tela diz isso, não mostra número.
   2 · Comercial › proposta › “Valores e margem”: o quadro por frente (o do Raio-X) passa a ser o quadro principal, em toda
       proposta, antiga e nova. O termômetro ao lado mostra serviço · equipamentos · total.
   3 · Financeiro › Resultado por obra: o mesmo quadro por frente, somado das propostas vendidas da obra.
   4 · Comissões: o motor de comissões (V123C.base) aceita as bases 'margem_servico', 'margem_equip' e 'margem_total',
       lidas daqui — a regra de cada pessoa escolhe o % de cada frente.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v276)return;window.__v276=true;
if(typeof S==='undefined'||!S.db||typeof M!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const RS=v=>(v<-0.5?'−':'')+'R$ '+N0(Math.abs(+v||0));
const PC=v=>v==null||!isFinite(v)?'—':(Math.round((+v||0)*1000)/10).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const N2=v=>(Math.round((+v||0)*100)/100).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:2});
const temItens=p=>(p&&p.blocos||[]).some(b=>(b.itens||[]).length);
const isPV=p=>!!(p&&(p.at||/^(10|50)\d{4}$/.test(String(p.numero||''))));
const MF=window.MF={};

/* ───────────── 1 · a fonte ───────────── */
function lado(venda,custo,impPct,rtPct,bonPct){const imp=venda*impPct/100;const rt=(venda-imp)*rtPct/100;const inc=venda*bonPct/100;const margem=venda-custo-imp-rt-inc;return {venda,custo,imp,rt,inc,margem,mg:venda?margem/venda:null}}
function junta(s,e){const t={};['venda','custo','imp','rt','inc','margem'].forEach(k=>t[k]=(+s[k]||0)+(+e[k]||0));t.mg=t.venda?t.margem/t.venda:null;return t}
M.margemFrente=function(p){
  if(!p)return {fonte:'sem',motivo:'proposta não encontrada'};
  const rg=S.db.regras||{};const alvo=T(()=>{const R=M.resumo(p);return R.alvo!=null?R.alvo:(+p.margem_taag||30)/100},(+p.margem_taag||30)/100);
  const base={alvo,impS:+rg.imp_serv||0,impE:+rg.imp_equip||0,rt:+p.rt||0,bon:+p.bonificacao||0};
  if(temItens(p)){const X=T(()=>M.cenarioReal(p),null);
    if(X)return Object.assign(base,{fonte:'itens',s:X.s,e:X.e,t:X.t,ok:X.ok,rotulo:'lista de itens da proposta (Resumo do Excel)'})}
  if(isPV(p)&&!temItens(p)){const R=T(()=>M.resumo(p),null);if(R&&+R.tot>0&&R.margem!=null)return Object.assign(base,{fonte:'posvenda',t:{venda:R.tot,margem:R.margem,mg:R.tot?R.margem/R.tot:null},ok:true,rotulo:'atendimento do Pós-venda — uma margem do contrato inteiro'});
    return Object.assign(base,{fonte:'sem',motivo:'atendimento sem valor'})}
  const x=p.xl;
  if(x&&+x.total_arquivo>0){const vE=+x.equip_venda||0,vS=+x.serv_venda||0,lista=vE+vS;
    const temCusto=(vE<=0||x.custo_eq!=null)&&(vS<=0||x.custo_mo!=null)&&lista>0;
    if(temCusto){const k=(+x.total_arquivo)/lista;
      const s=lado(vS*k,+x.custo_mo||0,base.impS,base.rt,base.bon),e=lado(vE*k,+x.custo_eq||0,base.impE,base.rt,base.bon);
      return Object.assign(base,{fonte:'arquivo',s,e,t:junta(s,e),ok:true,rotulo:'valores do arquivo Excel da proposta ('+(x.arquivo||'arquivo')+')',link:x.link||''})}
    return Object.assign(base,{fonte:'sem',motivo:lista>0?'o arquivo Excel desta proposta não traz o custo de cada frente':'o arquivo Excel desta proposta não separa equipamentos e mão de obra'})}
  const R=T(()=>M.resumo(p),null);
  return Object.assign(base,{fonte:'sem',motivo:R&&+R.tot>0?'proposta sem lista de itens e sem arquivo Excel lido':'proposta ainda sem valor'})};
window.MARGEM_FRENTE=M.margemFrente;

/* ───────────── 2 · o quadro (um desenho só: editor e Financeiro) ───────────── */
const CSS=`.mf{font-family:inherit}.mf .mf-tiles{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px;margin:10px 0 12px}
.mf .mf-tile{border:1px solid var(--bd,#e2e8f0);border-radius:14px;padding:12px 14px;background:var(--card,#fff);min-width:0}
.mf .mf-tile .l{font-size:11px;letter-spacing:.08em;text-transform:uppercase;color:#64748b;font-weight:700}
.mf .mf-tile .v{font-size:26px;font-weight:800;line-height:1.15;margin-top:2px}.mf .mf-tile .s{font-size:12px;color:#64748b}
.mf .mf-tile.tot{background:#0b1220;color:#fff;border-color:#0b1220}.mf .mf-tile.tot .l,.mf .mf-tile.tot .s{color:#94a3b8}
.mf .ok{color:#16a34a}.mf .warn{color:#d97706}.mf .bad{color:#dc2626}.mf .mf-tile.tot .ok{color:#4ade80}.mf .mf-tile.tot .warn{color:#fbbf24}.mf .mf-tile.tot .bad{color:#f87171}
.mf .mf-bar{display:flex;height:12px;border-radius:7px;overflow:hidden;background:#f1f5f9;margin:6px 0 2px}.mf .mf-bar i{display:block;height:100%}
.mf .mf-leg{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:11.5px;color:#64748b;margin:6px 0 10px}.mf .mf-leg span:before{content:'';display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:5px;background:var(--c)}
.mf table.mf-t{width:100%;border-collapse:collapse;font-size:13px}.mf table.mf-t th{font-size:10.5px;letter-spacing:.06em;color:#64748b;text-transform:uppercase;font-weight:700;text-align:right;padding:7px 6px;border-bottom:1px solid var(--bd,#e2e8f0)}
.mf table.mf-t th:first-child{text-align:left}.mf table.mf-t td{padding:7px 6px;border-bottom:1px solid #f1f5f9;text-align:right;font-family:'JetBrains Mono',ui-monospace,monospace;white-space:nowrap}
.mf table.mf-t td:first-child{text-align:left;font-family:inherit;white-space:normal}.mf table.mf-t tr.b td{font-weight:700}.mf table.mf-t tr.g td{background:rgba(127,127,127,.06);font-weight:700}
.mf .chip2{display:inline-block;border-radius:999px;padding:2px 9px;font-size:12px;font-weight:700;font-family:inherit}.mf .chip2.ok{background:#dcfce7}.mf .chip2.warn{background:#fef3c7}.mf .chip2.bad{background:#fee2e2}
.mf .mf-src{font-size:12px;color:#64748b;margin-top:8px}.mf .mf-com{margin-top:10px;padding:9px 12px;border-radius:10px;background:rgba(37,99,235,.07);font-size:12.5px}
@media(max-width:720px){.mf .mf-tiles{grid-template-columns:1fr}.mf .mf-tile .v{font-size:22px}}`;
function css(){if(document.getElementById('mf-css'))return;const s=document.createElement('style');s.id='mf-css';s.textContent=CSS;document.head.appendChild(s)}
const cls=(mg,alvo)=>mg==null?'':mg>=alvo-1e-9?'ok':mg>=alvo-0.05?'warn':'bad';
const chip=(mg,alvo)=>`<span class="chip2 ${cls(mg,alvo)}">${PC(mg)}</span>`;
const CORES={custo:'#94a3b8',imp:'#f59e0b',rt:'#8b5cf6',inc:'#ec4899',margem:'#16a34a'};
function barra(x){if(!(x&&x.venda>0))return '';const w=k=>Math.max(0,(+x[k]||0)/x.venda*100);
  return `<div class="mf-bar" title="Para onde vai cada real vendido">${['custo','imp','rt','inc','margem'].map(k=>`<i style="width:${w(k)}%;background:${CORES[k]}"></i>`).join('')}</div>`}
function tile(rot,x,alvo,tot){return `<div class="mf-tile${tot?' tot':''}"><div class="l">${rot}</div><div class="v ${cls(x.mg,alvo)}">${PC(x.mg)}</div><div class="s">margem ${RS(x.margem)} · venda ${RS(x.venda)}</div>${barra(x)}</div>`}

/* opts: {full:true} quadro completo (Gestão/Financeiro) · {simples:true} só porcentagens (Comercial) · {titulo, extra} */
MF.html=function(p,opts){css();opts=opts||{};const X=M.margemFrente(p);return MF.quadro(X,opts)};
MF.quadro=function(X,opts){css();opts=opts||{};const tit=opts.titulo||'Cenário Real · margem por frente';
  if(!X||X.fonte==='sem')return `<div class="mf ccard card p-3 mb-3" data-mf="sem"><h6 class="mb-1" style="font-weight:700">${E(tit)}</h6><div class="sub" style="color:#64748b;font-size:13px">Sem margem por frente: ${E((X&&X.motivo)||'sem dados')}. Nenhum número é mostrado para não inventar.</div></div>`;
  const a=X.alvo;
  if(X.fonte==='posvenda')return `<div class="mf ccard card p-3 mb-3" data-mf="posvenda"><h6 class="mb-1" style="font-weight:700">${E(tit)}</h6><div class="mf-tiles" style="grid-template-columns:minmax(0,1fr)">${tile('Margem do contrato (Pós-venda)',X.t,a,true)}</div><div class="mf-src">Pós-venda não separa serviço e equipamentos: a regra é sobre a margem do contrato inteiro. Fonte: ${E(X.rotulo)}.</div></div>`;
  const {s,e,t}=X;const ok=Math.abs((s.margem+e.margem)-t.margem)<0.05;
  const head=`<div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h6 class="mb-0" style="font-weight:700">${E(tit)}</h6><span class="sub" style="color:#64748b;font-size:12.5px">alvo ${PC(a)}</span></div>
  <div class="mf-tiles">${tile('Serviço · mão de obra',s,a)}${tile('Equipamentos',e,a)}${tile('Total da proposta',t,a,true)}</div>
  <div style="font-size:13px"><b>${RS(t.margem)}</b> = ${RS(s.margem)} (serviço) + ${RS(e.margem)} (equipamentos)${ok?'':' <span class="bad">· não fecha — avise o Financeiro</span>'}</div>`;
  if(opts.simples)return `<div class="mf ccard card p-3 mb-3" data-mf="${X.fonte}" data-simples="1"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h6 class="mb-0" style="font-weight:700">${E(tit)}</h6><span class="sub" style="color:#64748b;font-size:12.5px">alvo ${PC(a)}</span></div>
   <div class="d-flex gap-3 flex-wrap mt-2" style="font-size:14px"><span>Serviço ${chip(s.mg,a)}</span><span>Equipamentos ${chip(e.mg,a)}</span><span>Total ${chip(t.mg,a)}</span></div>
   <div class="mf-src">Verde = no alvo · laranja = até 5 pontos abaixo · vermelho = mais que isso. Os valores em R$ ficam com a Gestão e o Financeiro.</div></div>`;
  const pt=k=>t.venda?PC((+t[k]||0)/t.venda):'—';
  const row=(l,k,sinal,b)=>`<tr class="${b?'b':''}"><td>${l}</td><td>${sinal}${RS(s[k])}</td><td>${sinal}${RS(e[k])}</td><td>${sinal}${RS(t[k])}</td><td>${pt(k)}</td></tr>`;
  const tab=`<div class="mf-leg">${[['custo','Custo'],['imp','Impostos'],['rt','Comissão RT'],['inc','Bonificação'],['margem','Margem TAAG']].map(([k,l])=>`<span style="--c:${CORES[k]}">${l}</span>`).join('')}</div>
  <div class="fx2-wrapped" style="overflow-x:auto"><table class="mf-t tbl no-filter"><thead><tr><th></th><th>Mão de obra</th><th>Equipamentos</th><th>Total</th><th>%</th></tr></thead><tbody>
  <tr class="g"><td>Total da proposta (venda)</td><td>${RS(s.venda)}</td><td>${RS(e.venda)}</td><td>${RS(t.venda)}</td><td>100%</td></tr>
  ${row('Custo','custo','−')}${row('Impostos <span style="color:#64748b;font-size:11.5px">('+N2(X.impS)+'% m.o. · '+N2(X.impE)+'% equip.)</span>','imp','−')}${row('Comissão RT <span style="color:#64748b;font-size:11.5px">('+(X.rt==null?'de cada proposta':N2(X.rt)+'%')+' sobre a venda sem impostos)</span>','rt','−')}${row('Bonificação <span style="color:#64748b;font-size:11.5px">('+(X.bon==null?'de cada proposta':N2(X.bon)+'%')+')</span>','inc','−')}
  <tr class="g"><td>= Margem TAAG</td><td>${RS(s.margem)}</td><td>${RS(e.margem)}</td><td>${RS(t.margem)}</td><td>${pt('margem')}</td></tr>
  <tr><td>Margem sobre a venda da frente</td><td>${chip(s.mg,a)}</td><td>${chip(e.mg,a)}</td><td>${chip(t.mg,a)}</td><td></td></tr>
  ${opts.extra||''}</tbody></table></div>`;
  const com=opts.semComissao?'':`<div class="mf-com"><b>Base das comissões</b> — margem de serviço <b>${RS(s.margem)}</b> · margem de equipamentos <b>${RS(e.margem)}</b>. Cada pessoa recebe o % da sua regra sobre a margem de cada frente; o Financeiro lê estes mesmos números.</div>`;
  return `<div class="mf ccard card p-3 mb-3" data-mf="${X.fonte}" data-ms="${Math.round(s.margem*100)/100}" data-me="${Math.round(e.margem*100)/100}" data-mt="${Math.round(t.margem*100)/100}">${head}${tab}${com}
  <div class="mf-src">Fonte: ${E(X.rotulo)}${X.link?` · <a href="${E(X.link)}" target="_blank" rel="noopener">abrir o arquivo</a>`:''}. Cada % é a margem sobre a venda da própria frente; a coluna % é a parte de cada linha no total da proposta.</div></div>`};

/* termômetro ao lado (fundo escuro do v234): três linhas no lugar da “Margem TAAG” única */
MF.meter=function(p){const X=M.margemFrente(p);const a=X.alvo;const c=mg=>mg==null?'':mg>=a-1e-9?'ok':'bad';
  if(X.fonte==='sem')return `<div class="mrow"><span>Margem por frente</span><b style="font-weight:400;color:#94a3b8">sem dados</b></div>`;
  if(X.fonte==='posvenda')return `<div class="mrow"><span>Margem do contrato</span><b class="${c(X.t.mg)}">${PC(X.t.mg)} <span style="font-weight:400;color:#94a3b8">· alvo ${PC(a)}</span></b></div>`;
  return `<div class="mrow"><span>Margem serviço</span><b class="${c(X.s.mg)}">${PC(X.s.mg)} <span style="font-weight:400;color:#94a3b8">${RS(X.s.margem)}</span></b></div>
  <div class="mrow"><span>Margem equipamentos</span><b class="${c(X.e.mg)}">${PC(X.e.mg)} <span style="font-weight:400;color:#94a3b8">${RS(X.e.margem)}</span></b></div>
  <div class="mrow"><span>Margem TAAG (total)</span><b class="${c(X.t.mg)}">${PC(X.t.mg)} <span style="font-weight:400;color:#94a3b8">· alvo ${PC(a)}</span></b></div>`};

/* ───────────── 3 · Financeiro › Resultado por obra: o quadro por frente das propostas vendidas da obra ───────────── */
MF.obra=function(oid){const o=T(()=>get('obras',oid),null);if(!o)return null;
  const k=T(()=>V916.obra(o),null);const prs=(k&&k.propostas)||(S.db.propostas||[]).filter(p=>p&&!p._apagado&&p.obra_id===oid&&(['vendida','em_obra','concluida'].includes(p.estado)||p.vendida_em));
  const xs=prs.map(p=>({p,X:M.margemFrente(p)}));/* o quadro soma as MESMAS propostas da tabela do Financeiro abaixo (as que têm a lista de itens), para os dois totais serem iguais;
     as lidas só do arquivo Excel aparecem em separado, com a margem do próprio arquivo */
  const com=xs.filter(y=>y.X.fonte==='itens'||y.X.fonte==='arquivo'),arq=[],pv=xs.filter(y=>y.X.fonte==='posvenda'),sem=xs.filter(y=>y.X.fonte==='sem');
  const zero=()=>({venda:0,custo:0,imp:0,rt:0,inc:0,margem:0});const s=zero(),e=zero();
  com.forEach(y=>Object.keys(s).forEach(c=>{s[c]+=+y.X.s[c]||0;e[c]+=+y.X.e[c]||0}));s.mg=s.venda?s.margem/s.venda:null;e.mg=e.venda?e.margem/e.venda:null;
  const r0=com[0]&&com[0].X;const X=com.length?{fonte:'itens',s,e,t:junta(s,e),alvo:r0.alvo,impS:r0.impS,impE:r0.impE,rt:com.length===1?r0.rt:null,bon:com.length===1?r0.bon:null,
    rotulo:com.length===1?'proposta '+com[0].p.numero+' — '+r0.rotulo:com.some(y=>y.X.fonte==='arquivo')?'soma de '+com.length+' propostas vendidas ('+com.map(y=>y.p.numero+(y.X.fonte==='arquivo'?' — do arquivo Excel':'')).join(', ')+')':'soma de '+com.length+' propostas vendidas ('+com.map(y=>y.p.numero).join(', ')+')'}:null;
  if(X)X.t.mg=X.t.venda?X.t.margem/X.t.venda:null;
  return {X,com,arq,pv,sem}};
MF.cardObra=oid=>cardObra(oid);
function cardObra(oid){const d=MF.obra(oid);if(!d)return '';let h='';
  if(d.X)h+=MF.quadro(d.X,{titulo:'Margem por frente · o que foi vendido'});
  const lst=[...d.arq.map(y=>`<a href="#/editor/${E(y.p.id)}">${E(y.p.numero)}</a> (do arquivo Excel: serviço ${PC(y.X.s.mg)} = ${RS(y.X.s.margem)} · equipamentos ${PC(y.X.e.mg)} = ${RS(y.X.e.margem)} · total ${RS(y.X.t.margem)})`),...d.pv.map(y=>`<a href="#/editor/${E(y.p.id)}">${E(y.p.numero)}</a> (Pós-venda: margem ${PC(y.X.t.mg)} do contrato)`),...d.sem.map(y=>`<a href="#/editor/${E(y.p.id)}">${E(y.p.numero)}</a> (${E(y.X.motivo)})`)];
  if(lst.length)h+=`<div class="mf card p-2 mb-3" style="font-size:12.5px;background:rgba(255,193,7,.10)">${d.X?'Fora do quadro acima':'Sem margem por frente'}: ${lst.join(' · ')}.</div>`;
  return h?`<div id="v276_obra">${h}</div>`:''}
const MEUS=new WeakSet();
function embrulha(_f){if(typeof _f!=='function'||MEUS.has(_f))return _f;const g=function(arg){let h=_f.apply(this,arguments);if(typeof h!=='string'||!arg)return h;
    /* v345 (21/12/2026): toda camada que reinstala SCREENS.fobras depois desta passa pelo setter e ganha MAIS um embrulho —
       o quadro saía duas vezes na página da obra. Uma vez só. */
    if(h.indexOf('<div id="v276_obra">')>=0)return h;
    try{const card=cardObra(arg);if(!card)return h;const i=h.indexOf('<div class="card p-3 mb-3" id="v923_tab"');return i>=0?h.slice(0,i)+card+h.slice(i):h}catch(e){console.error('v276 obra',e);return h}};
  Object.keys(_f).forEach(k=>{try{g[k]=_f[k]}catch(e){}});MEUS.add(g);return g}
/* outras camadas (e a carga de cada departamento quando é aberto) trocam SCREENS.fobras depois: quem trocar recebe o quadro por cima */
function ligaObra(){if(typeof SCREENS!=='object')return false;const d=Object.getOwnPropertyDescriptor(SCREENS,'fobras');if(d&&d.get&&d.get.__v276)return true;
  if(d&&!d.configurable)return false;let cur=embrulha(SCREENS.fobras);const get=function(){return cur};get.__v276=1;
  try{Object.defineProperty(SCREENS,'fobras',{configurable:true,enumerable:true,get,set(v){cur=embrulha(v)}});return true}catch(e){return false}}

/* ───────────── 4 · Comissões: bases por frente no motor (V123C.base) ───────────── */
MF.BASES={margem_servico:'Margem de serviço (mão de obra)',margem_equip:'Margem de equipamentos',margem_total:'Margem TAAG (total)'};
MF.base=function(p,b){const X=M.margemFrente(p);if(!X||X.fonte==='sem')return 0;if(X.fonte==='posvenda')return b==='margem_total'?+X.t.margem||0:0;
  return +(b==='margem_servico'?X.s.margem:b==='margem_equip'?X.e.margem:X.t.margem)||0};
function ligaComissao(){const C=window.V123C;if(!C||typeof C.base!=='function')return false;if(MEUS.has(C.base))return true;const _b=C.base;
  C.base=function(p,x){const b=x&&x.base;if(b&&MF.BASES[b])return Math.round(MF.base(p,b)*100)/100;return _b.apply(this,arguments)};MEUS.add(C.base);return true}

/* ───────────── 5 · Financeiro conta as propostas só com o arquivo Excel (Bruno, 03/12/2026: “yes, count them”) ─────────────
   V922.resumo (a margem que o Financeiro usa: custo previsto, Resultado por obra) devolvia nada para elas; agora devolve o Resumo
   montado do próprio arquivo, com a mesma fórmula — assim o Financeiro, as comissões e a tela da proposta dizem o mesmo número. */
MF.resumoArquivo=function(p){const X=M.margemFrente(p);if(!X||X.fonte!=='arquivo')return null;
  return {tot:X.t.venda,e:{venda:X.e.venda,custo:X.e.custo,misc:0},s:{venda:X.s.venda,custo:X.s.custo,misc:0,dias:{}},impE:X.e.imp,impS:X.s.imp,rt:X.t.rt,inc:X.t.inc,custos:X.t.custo,margem:X.t.margem,mg:X.t.mg,alvo:X.alvo,formula:'Resumo do Excel (do arquivo)',doArquivo:true}};
function ligaFin(){const V=window.V922;if(!V||typeof V.resumo!=='function')return false;if(MEUS.has(V.resumo))return true;const _r=V.resumo;
  V.resumo=function(p){const R=_r.apply(this,arguments);return R||MF.resumoArquivo(p)};MEUS.add(V.resumo);return true}
function tudo(){const a=ligaObra(),b=ligaComissao(),c=ligaFin();return a&&b&&c}
if(!tudo()){let n=0;const t=setInterval(()=>{if(tudo()||++n>60)clearInterval(t)},250)}
})();
