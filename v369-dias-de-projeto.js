/* =====================================================================================================
   v369 · DIAS DE PROJETO: O CRONOGRAMA DE PROJETOS CONTA AS DIÁRIAS DA OBRA (Bruno, 22/12/2026)
   Pedido dele: "in projetos the diárias are not being accounted for… every day that passes and they're still working on
   this project and is not completed, that should count… and that should reflect the profit in the end of the job…
   everything needs to work as one." Maquete aprovada por ele em 22/12 ("Good! Now do it inside systaag… exactly how
   you showed me").

   O QUE FALTAVA (lido no sistema em 22/12):
     · a Base já tem o serviço Projeto (custo e venda da diária) e a proposta já vende diárias de Projeto;
     · mas "diárias feitas" só nasciam do apontamento da Operação (técnicos) — Projetos não tinha onde contar os dias;
     · a previsão da mão de obra comparava o TOTAL (vendido × feito): dia a mais de Projeto sumia atrás de dia de
       Instalação ainda não feito.

   AS REGRAS DELE QUE ESTE ARQUIVO APLICA (22/12/2026):
     1 · dias vendidos = as diárias de Projeto da(s) proposta(s) vendida(s) da obra;
     2 · dias usados = os dias úteis (seg–sex) entre o INÍCIO e a ENTREGA de cada entrega do Cronograma de projetos.
         "They have to set the day and deliver it. It is always at the end because the date to start can change":
         a equipe só marca as datas; a conta é entre as duas; se o início muda, a conta muda junto; o número só fecha
         quando a entrega é feita. Enquanto a entrega está aberta, conta até hoje. Esperando a dependência não conta.
         Dia com duas entregas abertas é UM dia (a obra não paga duas diárias no mesmo dia);
     3 · cada dia custa a diária de Projeto da Base › Serviços & diárias;
     4 · passou do vendido: cada dia a mais sai do lucro previsto da obra. Entregou tudo com menos: a sobra volta.

   UMA FONTE POR NÚMERO — nada é reinventado:
     · cada dia de projeto vira um APONTAMENTO (o mesmo registro que a Operação grava para o técnico: obra, data, serviço,
       1 diária), com fonte "cronograma". É dele que o resto do sistema já lê: a obra (fin_real.dias), a DRE (diária no dia
       trabalhado), Relatórios › Diárias feitas, a conciliação. Nenhuma tela ganhou conta própria;
     · o id do apontamento é fixo (obra + data): dois computadores que façam a mesma conta gravam o MESMO registro;
     · o.fin_real.dias_crono guarda quantos dias de projeto vieram do cronograma — a conta nunca soma duas vezes e
       V369DP.desfazer() tira tudo o que este arquivo gravou.
   A previsão por serviço e as peças da página da obra ficam aqui; o v347 só chama (ajustaMo, linhaMo, pilha, corrente).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v369diasprojeto)return;window.__v369diasprojeto=true;
if(typeof S==='undefined'||!S||!S.db)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>((+v||0)<-0.004?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const pl=(n,um,varios)=>n1(n)+' '+(Math.abs(n-1)<0.005?um:varios);
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ISO=/^\d{4}-\d{2}-\d{2}$/;const isD=v=>typeof v==='string'&&ISO.test(v);
const dBR=d=>isD(d)?d.split('-').reverse().join('/'):'—';
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const hoje=()=>{const h=T(()=>window.COP.today(),null)||T(()=>today(),null);return isD(h)?h:iso(new Date())};
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
const conc=it=>/^conclu/i.test(String(it&&it.status||''));
const aberta=it=>/andamento|atras/i.test(String(it&&it.status||''));
const num=v=>typeof v==='number'&&isFinite(v)?v:(/^\s*\d+(?:[.,]\d+)?\s*$/.test(String(v==null?'':v))?+String(v).replace(',','.'):null);
const V=window.V369DP={};
const DISC='projeto';
/* quem não tem acesso a uma tela não vê o número dela nem ganha uma porta que cai em "Sem acesso" */
const ve=k=>T(()=>window.UQ&&UQ.podeVer?!!UQ.podeVer(k):true,true);

/* ───────────── a conta: dias úteis entre o início e a entrega ───────────── */
const uteis=(a,b)=>{const r=[];if(!isD(a)||!isD(b)||a>b)return r;const d=new Date(a+'T12:00:00'),f=new Date(b+'T12:00:00');let n=0;
  while(d<=f&&n<1500){const w=d.getDay();if(w!==0&&w!==6)r.push(iso(d));d.setDate(d.getDate()+1);n++}return r};
V.uteis=uteis;
/* a data em que a entrega foi feita: a que a equipe marcou ("Concluir" ou "Entregue em"); na falta, a Entrega do cronograma */
const entregueEm=it=>conc(it)?(isD(it.concluidoEm)?it.concluidoEm:(isD(it.entrega)?it.entrega:null)):null;
V.entregueEm=entregueEm;
/* de quando a contagem vale. Na base real: do dia em que este arquivo entrou (22/12/2026) — a conferência antes de gravar
   achou 708 dias (R$ 460.271,00) em 19 obras se as datas antigas da planilha contassem (uma entrega "em andamento" desde
   abril dava 174 dias): datas velhas não viram custo de obra, e nenhum mês passado da DRE muda. Base › params.prj_dias_desde
   troca a data. No Modo treino: o dia em que o cofre do treino chegou já com entregas começadas (a foto de um capítulo). */
const GO_LIVE='2026-12-22';
const desde=()=>{if(treino()){const m=S.db.prj_dias_meta;return m&&isD(m.desde)?m.desde:null}
  return T(()=>isD(S.db.params.prj_dias_desde)?S.db.params.prj_dias_desde:null,null)||GO_LIVE};
V.desde=desde;
/* a obra que acabou para de contar: concluída, até o dia em que foi concluída; cancelada, nada em aberto */
const fimDaObra=o=>{if(!o)return {ate:null,para:false};const sit=String(o.situacao||'');
  if(/cancel/i.test(sit))return {ate:null,para:true};
  if(/conclu/i.test(sit)||o.finalizada_em){const d=String(o.finalizada_em||'').slice(0,10);const e=T(()=>o.entrega.realizada,'');return {ate:isD(d)?d:(isD(e)?e:null),para:true}}
  return {ate:null,para:false}};
const diasItem=(it,h,o)=>{if(!it||!isD(it.inicio)||it.inicio>h)return [];
  const de=desde();const a=de&&de>it.inicio?de:it.inicio;let f;
  if(conc(it)){f=entregueEm(it);if(!f)return []}
  else if(aberta(it)){const fo=fimDaObra(o);if(fo.para){if(!fo.ate)return [];f=fo.ate}else f=h}
  else return [];
  return uteis(a,f>h?h:f)};
V.diasItem=diasItem;
const cronos=oid=>(Array.isArray(S.db.prj_cronogramas)?S.db.prj_cronogramas:[]).filter(r=>r&&!r._apagado&&r.obra_id===oid);
let MEMO=null;
const memo=()=>{if(!MEMO){MEMO=new Map();setTimeout(()=>{MEMO=null},0)}return MEMO};
/* os dias de projeto de uma obra, lidos das datas do cronograma */
V.dias=function(oid){const M=memo(),k='d|'+oid;if(M.has(k))return M.get(k);
  const h=hoje(),rs=cronos(oid),set=new Set(),itens=[];const o=T(()=>get('obras',oid),null);
  rs.forEach(r=>(r.itens||[]).forEach((it,i)=>{const ds=diasItem(it,h,o);ds.forEach(d=>set.add(d));itens.push({r,i,it,dias:ds})}));
  const de=desde();
  const out={oid,desde:de,cortou:!!de&&itens.some(x=>isD(x.it.inicio)&&x.it.inicio<de&&(conc(x.it)||aberta(x.it))),tem:rs.length>0,datas:[...set].sort(),n:set.size,itens,fechou:itens.length>0&&itens.every(x=>conc(x.it)),aberto:itens.some(x=>!conc(x.it)&&aberta(x.it)&&isD(x.it.inicio)),somaItens:itens.reduce((a,x)=>a+x.dias.length,0)};
  M.set(k,out);return out};
const custoDe=k=>T(()=>+S.db.rates[k].custo,0)||T(()=>+RATE[k].custo,0)||0;
const lbDe=k=>T(()=>S.db.rates[k].lb,'')||T(()=>RATE[k].lb,'')||k;
V.custo=()=>custoDe(DISC);
const vendidasDe=o=>T(()=>FN.vendidas().filter(p=>p.obra_id===o.id),null)||(S.db.propostas||[]).filter(p=>p&&p.obra_id===o.id&&/vendid/i.test(String(p.status||p.estado||'')));
const servDe=prs=>{const v={};(prs||[]).forEach(p=>T(()=>(typeof blocosDe==='function'?blocosDe(p):(p.blocos||[])).forEach(b=>Object.keys(b.servicos||{}).forEach(q=>{v[q]=(v[q]||0)+(+b.servicos[q]||0)}))));return v};
V.vendidos=function(oid,prs){if(!prs){const o=T(()=>get('obras',oid),null);prs=o?vendidasDe(o):[]}return r2(servDe(prs)[DISC]||0)};

/* ───────────── o laço: cada dia de projeto é um apontamento (fonte "cronograma") ───────────── */
const apId=(oid,d)=>'apc_'+oid+'_'+d;
function concilia(o){
  const info=V.dias(o.id);const want=new Set(info.datas);
  if(!Array.isArray(S.db.apontamentos))S.db.apontamentos=[];
  const meus=S.db.apontamentos.filter(a=>a&&a.obra_id===o.id&&a.fonte==='cronograma');
  const antigo=r2(T(()=>o.fin_real.dias_crono,0)||0);
  if(!want.size&&!meus.length&&!antigo)return 0;
  const visto=new Set(),tira=new Set();
  meus.forEach(a=>{if(!want.has(a.data)||visto.has(a.data)||a.id!==apId(o.id,a.data))tira.add(a.id);else visto.add(a.data)});
  const poe=[...want].filter(d=>!visto.has(d));
  if(!poe.length&&!tira.size&&antigo===want.size)return 0;
  if(tira.size)S.db.apontamentos=S.db.apontamentos.filter(a=>!(a&&tira.has(a.id)));
  const venda=T(()=>FX1.vendaAtiva(o.id),null);
  const un=T(()=>venda?unidadeDaProposta(venda):unidadeDaObra(o),'')||'';
  const r=cronos(o.id)[0];
  poe.forEach(d=>S.db.apontamentos.unshift({id:apId(o.id,d),obra_id:o.id,tecnico:'Projetos (cronograma)',disc:DISC,data:d,dias:1,linhas:[],por:'cronograma',em:hoje(),fonte:'cronograma',crono_id:r?r.id:null,proposta_id:venda?venda.id:null,unidade:un}));
  if(!o.fin_real)o.fin_real={dias:{projeto:0,estrutural:0,instalacao:0,programacao:0},extras:0};
  if(!o.fin_real.dias||typeof o.fin_real.dias!=='object')o.fin_real.dias={projeto:0,estrutural:0,instalacao:0,programacao:0};
  o.fin_real.dias[DISC]=r2(Math.max(0,(+o.fin_real.dias[DISC]||0)-antigo+want.size));
  o.fin_real.dias_crono=want.size;
  T(()=>put('obras',o,'dias de projeto pelo cronograma: '+n1(want.size)));
  return 1;
}
/* só roda quando a base de verdade já chegou (ou no Modo treino, ou sem nuvem) — nunca em cima da cópia de fábrica */
const baseChegou=()=>treino()||!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url||!!window.__v172pronto;
let ASS='',RODANDO=false;
const assinatura=()=>hoje()+'|'+(desde()||'')+'|'+T(()=>(S.db.obras||[]).filter(o=>o&&(o.finalizada_em||/conclu|cancel/i.test(String(o.situacao||'')))).length,0)+'|'+T(()=>(S.db.prj_cronogramas||[]).map(r=>r&&!r._apagado&&r.obra_id?r.obra_id+':'+(r.itens||[]).map(it=>(it.inicio||'')+'>'+(it.concluidoEm||it.entrega||'')+'/'+(it.status||'')).join(','):'').join(';'),'')+'|'+T(()=>(S.db.apontamentos||[]).filter(a=>a&&a.fonte==='cronograma').length,0)+'|'+(treino()?'T':'R');
V.conciliaTudo=function(forca){
  if(RODANDO||!baseChegou())return 0;const a=assinatura();if(!forca&&a===ASS)return 0;
  RODANDO=true;let n=0;
  try{MEMO=null;
    if(treino()&&!S.db.prj_dias_meta){const h=hoje();const ja=(S.db.prj_cronogramas||[]).some(r=>r&&!r._apagado&&(r.itens||[]).some(it=>isD(it.inicio)&&it.inicio<h&&(conc(it)||aberta(it))));
      S.db.prj_dias_meta={desde:ja?h:'',visto:h};T(()=>save());MEMO=null}
    const ids=new Set();(S.db.prj_cronogramas||[]).forEach(r=>{if(r&&!r._apagado&&r.obra_id)ids.add(r.obra_id)});
    (S.db.apontamentos||[]).forEach(x=>{if(x&&x.fonte==='cronograma'&&x.obra_id)ids.add(x.obra_id)});
    (S.db.obras||[]).forEach(o=>{if(o&&T(()=>o.fin_real.dias_crono,0)>0)ids.add(o.id)});
    ids.forEach(id=>{const o=T(()=>get('obras',id),null);if(o)n+=T(()=>concilia(o),0)});
    if(n){T(()=>save());window.__finVer=(window.__finVer||0)+1;MEMO=null;
      if(/^#\/(fobras|prjobras|prjpainel|prjcrono|finrel|findre)/.test(location.hash||''))setTimeout(()=>T(()=>renderMain()),0)}
  }catch(e){console.error('v369 concilia',e)}
  RODANDO=false;ASS=assinatura();return n};
/* o que a conta gravaria, sem gravar (para conferir antes) */
V.plano=()=>{const out=[];const ids=new Set();(S.db.prj_cronogramas||[]).forEach(r=>{if(r&&!r._apagado&&r.obra_id)ids.add(r.obra_id)});
  ids.forEach(id=>{const o=T(()=>get('obras',id),null);if(!o)return;const i=V.dias(id);out.push({obra:id,nome:o.nome,dias:i.n,vendidos:V.vendidos(id),gravado:r2(T(()=>o.fin_real.dias_crono,0)||0),custo:r2(i.n*custoDe(DISC))})});return out};
/* tira tudo o que este arquivo gravou (apontamentos do cronograma e os dias somados na obra) */
V.desfazer=()=>{let n=0;(S.db.obras||[]).forEach(o=>{const a=r2(T(()=>o.fin_real.dias_crono,0)||0);if(!a)return;o.fin_real.dias[DISC]=r2(Math.max(0,(+o.fin_real.dias[DISC]||0)-a));delete o.fin_real.dias_crono;T(()=>put('obras',o,'dias de projeto desfeitos'));n++});
  S.db.apontamentos=(S.db.apontamentos||[]).filter(a=>!(a&&a.fonte==='cronograma'));V.desligado=true;T(()=>save());MEMO=null;T(()=>renderMain());return n};
const tique=()=>{if(V.desligado)return;T(()=>V.conciliaTudo())};
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(tique,2600);
else if(window.__v172pronto)setTimeout(tique,1200);
else window.addEventListener('v172-pronta',()=>setTimeout(tique,1200),{once:true});
setInterval(tique,2500);

/* ───────────── a previsão da mão de obra, POR SERVIÇO (o v347 chama dentro da conta dele) ───────────── */
V.servicos=function(o,prs){
  const vend=servDe(prs),dz=T(()=>o.fin_real.dias,{})||{};const info=V.dias(o.id);
  const ks=[...new Set([...Object.keys(vend),...Object.keys(dz)])].filter(q=>(+vend[q]||0)>0||(+dz[q]||0)>0);
  return ks.map(q=>{const v=r2(vend[q]),f=r2(dz[q]),cu=custoDe(q);const fech=q===DISC&&info.fechou&&info.n>0;
    const prevDias=fech?f:Math.max(v,f);
    return {k:q,lb:lbDe(q),vend:v,feitos:f,custo:cu,real:r2(f*cu),fechou:fech,dif:r2((prevDias-v)*cu),crono:q===DISC&&info.tem}})};
V.ajustaMo=function(d,c){
  const L=V.servicos(d.o,d.prs);c.mo367=L;
  if(c.moFechou)return;                                   /* obra concluída com apontamento: já fecha no real */
  const dif=r2(L.reduce((a,l)=>a+l.dif,0));
  c.moFim=r2(Math.max(c.moReal||0,(c.moProp||0)+dif));c.dMo=r2(c.moProp-c.moFim)};
V.nomeMo=function(c){const p=(c.mo367||[]).find(l=>l.k===DISC);if(!p||!p.crono)return null;const d=r2(p.feitos-p.vend);
  const outros=(c.mo367||[]).some(l=>l.k!==DISC&&Math.abs(l.dif)>0.004);if(outros)return null;
  if(c.dMo<-0.004&&d>0.004)return pl(d,'dia de projeto a mais que o vendido','dias de projeto a mais que o vendido');
  if(c.dMo>0.004&&d<-0.004)return 'Projeto entregue com '+pl(-d,'dia a menos','dias a menos')+' que o vendido';
  return null};

/* ───────────── peças da página da obra (Financeiro › Resultado por obra) ───────────── */
V.linhaMo=function(d,c,H){
  const L=c.mo367||V.servicos(d.o,d.prs);const ok=c.estado==='ok';
  const k=T(()=>V345OBRA.calc(d.o.id),null)||{diasVend:0,diasFeitos:0};
  const temCrono=L.some(l=>l.crono);
  const prevDe=l=>r2(l.vend*l.custo+l.dif);
  const tb=L.length?`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Serviço</th><th class="n">Diárias vendidas</th><th class="n">Diárias feitas</th><th class="n">Custo da diária</th><th class="n">Custo do que foi feito</th><th class="n">Previsão</th></tr></thead><tbody>${L.map(l=>{const ov=r2(l.feitos-l.vend);
    return `<tr data-v369-serv="${E(l.k)}"><td><b>${E(l.lb)}</b><div class="d7-de">${l.crono?(ve('prjobras')?`<a class="o7-lk" href="#/prjobras/${E(d.o.id)}" title="abrir o cronograma desta obra em Projetos">Projetos · cronograma</a>`:'Projetos · cronograma'):'Operação · apontamento'}</div></td><td class="n">${n1(l.vend)}</td><td class="n${ov>0.004?' o7-r':''}"><b>${n1(l.feitos)}</b>${ov>0.004?`<div class="d7-de o7-r">+${n1(ov)} a mais</div>`:l.fechou&&ov<-0.004?`<div class="d7-de o7-g">fechou com ${n1(-ov)} a menos</div>`:''}</td><td class="n">${brl(l.custo)}</td><td class="n">${brl(l.real)}</td><td class="n"><b>${brl(prevDe(l))}</b>${Math.abs(l.dif)>0.004?`<div class="d7-de ${l.dif>0?'o7-r':'o7-g'}">${l.dif>0?'+ ':''}${brl(l.dif)}</div>`:''}</td></tr>`}).join('')}</tbody></table></div>`:'';
  const dif=r2(c.moFim-c.moProp);const mud=L.filter(l=>Math.abs(l.dif)>0.004);
  const conta=c.moFechou?`A obra está concluída: a mão de obra fecha no que foi feito (${brl(c.moReal)}).`
    :Math.abs(dif)<0.005?`Previsão ${brl(c.moFim)} = vendido ${brl(c.moProp)}. Enquanto o serviço anda, a previsão conta os dias vendidos inteiros.`
    :`Vendido <b>${brl(c.moProp)}</b> ${mud.map(l=>`${l.dif>0?'+':'−'} ${E(l.lb)} <b class="${l.dif>0?'o7-r':'o7-g'}">${brl(Math.abs(l.dif))}</b> (${pl(Math.abs(r2(l.dif/(l.custo||1))),'dia','dias')} × ${brl(l.custo)})`).join(' ')} = previsão <b>${brl(c.moFim)}</b>.`;
  const ponte=`<div class="o7-bridge">${conta} ${temCrono?'Os dias de Projeto vêm do cronograma de Projetos; os outros serviços, do apontamento da Operação.':'As diárias vêm do apontamento da Operação.'} O custo da diária vem de Base › Serviços &amp; diárias.</div>`;
  const tot=L.reduce((a,l)=>a+Math.max(l.vend,l.feitos),0)||1;
  const segs=[];L.forEach(l=>{segs.push([Math.min(l.feitos,l.vend)/tot*100,'#6b6790']);if(l.feitos>l.vend)segs.push([(l.feitos-l.vend)/tot*100,'#cf3f58'])});
  const acima=dif>0.004;
  return H.row('v347_mo','Mão de obra',temCrono?'Projetos + Operação':'Operação','Diárias feitas contra diárias vendidas, por serviço',`<span${(k.diasFeitos||0)>(k.diasVend||0)+0.004?' class="o7-r"':''}>${pl(k.diasFeitos||0,'diária feita','diárias feitas')}</span> · ${n1(k.diasVend||0)} vendidas`,
    H.meter(segs),`<span${acima?' class="o7-r"':''}>${brl(ok?c.moFim:(c.moReal||0))}</span>`,ok?`previsão · de ${brl(c.moProp)} vendidos`:'já apontado',tb+ponte);
};
/* "Da venda até o que fica": uma barra só, todas as linhas em valor positivo; só a linha que passou fica vermelha */
V.pilha=function(d,c){
  if(c.estado!=='ok'||!(c.tot>0))return '';
  const moOver=r2(Math.max(0,c.moFim-c.moProp));
  const S0=[['Equipamentos',c.eqFim,'#9cb4e8',r2(Math.max(0,c.eqFim-c.eqProp)),'v347_eq'],['Mão de obra',c.moFim,moOver>0.004?'#e8697f':'#7d8df5',moOver,'v347_mo'],['Impostos',c.impFim,'#6f7fd6',r2(Math.max(0,c.impFim-c.impProp)),'v347_imp'],['RT do parceiro',c.rtFim,'#b9a6ee',r2(Math.max(0,c.rtFim-c.rtProp)),'v347_rt'],['Comissões',c.comFim,'#8f93b5',r2(Math.max(0,c.comFim-c.reserva)),'v347_com']];
  if(c.desp>0.004)S0.push(['Despesas da obra',c.desp,'#e8697f',c.desp,'v347_desp']);
  if(c.gar>0.004)S0.push(['TAAG Care em garantia',c.gar,'#e8697f',c.gar,'v347_gar']);
  const soma=r2(S0.reduce((a,x)=>a+(+x[1]||0),0));const outros=r2(c.tot-soma-c.fim);
  if(outros>1)S0.push(['Outros custos da proposta',outros,'#5b5f7e',0,'v347_porque']);
  const seg=S0.filter(x=>x[1]>0.004);const fica=c.fim>0.004;
  const base=r2(seg.reduce((a,x)=>a+x[1],0)+(fica?c.fim:0))||1;
  const corFica=c.fim<c.prop-0.004?'#f0c36a':'#7fe0b6';
  return `<div class="d7-full" id="v369_pilha" data-soma="${r2(soma+(outros>1?outros:0)+c.fim)}" data-tot="${c.tot}">
    <div class="o7-eye">Da venda de ${brl(c.tot)} até o que fica</div>
    <div class="d7-stack" aria-hidden="true">${seg.map(x=>`<i style="width:${x[1]/base*100}%;background:${x[2]}" title="${E(x[0])}"></i>`).join('')}${fica?`<i style="width:${c.fim/base*100}%;background:${corFica}" title="Fica com a TAAG"></i>`:''}</div>
    <div class="d7-legs">${seg.map(x=>`<button type="button" class="d7-leg" onclick="V347OBRA.ir('${x[4]}')" title="ver esta linha"><span><i style="background:${x[2]}"></i>${E(x[0])}</span><b class="${x[3]>0.004?'rr':''}">${brl(x[1])}</b>${x[3]>0.004?`<small class="rr">+ ${brl(x[3])} a mais</small>`:''}</button>`).join('')}<button type="button" class="d7-leg" onclick="V347OBRA.ir('v347_porque')" title="ver por quê"><span><i style="background:${corFica}"></i>Fica com a TAAG</span><b class="${fica?'':'rr'}">${brl(c.fim)}</b></button></div>
    ${outros<-1?`<div class="o7-cap" style="margin-top:8px">A margem da proposta conta ${brl(-outros)} a mais do que estas linhas somam.</div>`:''}</div>`;
};
/* a corrente: Comercial vendeu → Projetos usou → Financeiro prevê (o mesmo número nas três telas) */
V.corrente=function(oid,onde){
  const o=T(()=>get('obras',oid),null);if(!o)return '';
  const d=T(()=>V923.dados(oid),null);const prs=d?d.prs:vendidasDe(o);const c=d&&d.v347;
  const info=V.dias(oid);const vend=V.vendidos(oid,prs);
  if(!info.tem&&!(vend>0))return '';
  const feitos=r2(T(()=>o.fin_real.dias[DISC],0)||0);const over=r2(feitos-vend);
  const est=over>0.004?`<span class="r">${pl(over,'dia','dias')} a mais</span>`:info.fechou&&info.n>0?`<span class="g">entregue${over<-0.004?' com '+pl(-over,'dia','dias')+' de sobra':''}</span>`:`<span>${feitos>0?'sobram '+n1(-over):info.tem?'ainda não começou':'sem cronograma'}</span>`;
  const p0=prs&&prs[0];const nums=(prs||[]).map(p=>p.numero).filter(Boolean);
  const okc=c&&c.estado==='ok';const dif=okc?r2(c.fim-c.prop):0;
  const N=(k,href,sm,st,sp,pode)=>pode?`<a class="d7-node${onde===k?' on':''}" href="${href}" data-v369-no="${k}"><small>${sm}</small><strong>${st}</strong>${sp}</a>`:`<div class="d7-node${onde===k?' on':''}" data-v369-no="${k}"><small>${sm}</small><strong>${st}</strong>${sp}</div>`;
  const vFin=ve('fobras'),vCom=ve('editor')||ve('propostas'),vPrj=ve('prjobras');
  return `<div class="d7 d7-chainwrap" data-v369-corrente="${E(oid)}" data-vend="${vend}" data-feitos="${feitos}"${okc&&vFin?` data-fim="${c.fim}"`:''}>
    <div class="d7-eye">Dias de projeto · um número só, três setores</div>
    <div class="d7-chain">${N('comercial',p0?'#/editor/'+E(p0.id):'#/propostas','1 · Comercial vendeu',pl(vend,'dia de projeto','dias de projeto'),`<span>${nums.length?(nums.length===1?'na proposta ':'nas propostas ')+E(nums.slice(0,3).join(' · ')):'nenhuma proposta vendida'}</span>`,vCom&&!!p0)}<div class="d7-arr" aria-hidden="true">→</div>${N('projetos','#/prjobras/'+E(oid),'2 · Projetos usou',`${n1(feitos)} de ${n1(vend)} dias`,est,vPrj)}<div class="d7-arr" aria-hidden="true">→</div>${vFin?N('financeiro','#/fobras/'+E(oid),'3 · Financeiro prevê',okc?brl(c.fim):'—',okc?(dif<-0.004?`<span class="r">${brl(dif)} contra a proposta</span>`:dif>0.004?`<span class="g">+ ${brl(dif)} contra a proposta</span>`:'<span>igual à proposta</span>'):'<span>sem conta ainda</span>',true):N('financeiro','','3 · Financeiro prevê','o lucro da obra',over>0.004?`<span class="r">${pl(over,'dia a mais sai','dias a mais saem')} do lucro</span>`:'<span>visível para quem tem acesso ao Financeiro</span>',false)}</div></div>`;
};

/* ───────────── Projetos › a obra: o cartão "Dias de projeto" e as colunas do cronograma ───────────── */
V.heroi=function(oid){
  const o=T(()=>get('obras',oid),null);if(!o)return '';
  const info=V.dias(oid);const vend=V.vendidos(oid);if(!info.tem&&!(vend>0))return '';
  const cu=custoDe(DISC);const usados=info.datas;const feitos=r2(T(()=>o.fin_real.dias[DISC],0)||0);
  const fora=r2(feitos-info.n);                              /* dias de Projeto que vieram do apontamento, não do cronograma */
  const over=r2(feitos-vend),sobra=r2(vend-feitos);
  const frase=feitos<=0?`O relógio começa quando a <em class="w">primeira entrega</em> começa.`
    :over>0.004?`Passou <em class="r">${pl(over,'dia','dias')}</em> do vendido. O lucro da obra já caiu <em class="r">${brl(over*cu)}</em>.`
    :info.fechou?(sobra>0.004?`Projeto entregue com <em>${pl(sobra,'dia','dias')} de sobra</em>. A obra ganha <em>${brl(sobra*cu)}</em>.`:`Projeto entregue <em>dentro do vendido</em>.`)
    :sobra<0.005?`Usou <em class="w">todos os dias vendidos</em>. O próximo dia sai do lucro.`
    :`Dentro do vendido. <em>Sobram ${pl(sobra,'dia','dias')}</em>.`;
  const tot=Math.max(Math.round(vend),usados.length);const h=hoje();
  const quad=tot>60?`<div class="d7-cap">${n1(usados.length)} dias usados entre ${dBR(usados[0])} e ${dBR(usados[usados.length-1])}</div>`
    :`<div class="d7-days">${Array.from({length:tot},(_,i)=>{const dd=usados[i];if(!dd)return `<div class="d7-day"><b>${i+1}</b>livre</div>`;
      return `<div class="d7-day ${i<vend?'u':'x'}${dd===h?' new':''}" title="${dBR(dd)}"><b>${i+1}</b>${dBR(dd).slice(0,5)}</div>`}).join('')}</div>`;
  return `<div class="d7" data-v369-heroi="${E(oid)}" data-feitos="${feitos}" data-vend="${vend}">
   <div class="d7-hero">
    <div><div class="d7-eye">Projetos · dias de projeto desta obra</div>
      <div class="d7-ans">${frase}</div>
      <span class="d7-stat">${n1(feitos)} <small>de ${n1(vend)} dias vendidos</small></span>
      <div class="d7-cap">Cada dia útil com entrega aberta conta 1 diária de Projeto · ${brl(cu)} por dia (Base › Serviços &amp; diárias)</div>
      <div class="d7-bridge"><b>${n1(vend)} vendidos</b> − <b>${n1(feitos)} usados</b> = ${over>0.004?`<b class="rr">${n1(over)} a mais</b> × ${brl(cu)} = <b class="rr">${brl(-over*cu)}</b> no lucro`:`<b>${n1(sobra)} livres</b>`} ${ve('fobras')?` · <a class="d7-lk" href="#/fobras/${E(oid)}">ver no Resultado por obra</a>`:''}${fora>0.004?`<br>${n1(feitos)} usados = ${n1(info.n)} pelo cronograma + ${n1(fora)} apontados na Operação.`:''}${info.somaItens!==info.n?`<br>Somando as entregas dá ${n1(info.somaItens)}, mas a obra conta <b>${n1(info.n)}</b>: dia com duas entregas abertas é um dia só.`:''}</div>
    </div>
    <div>${quad}
      <div class="d7-leg0"><span><i style="background:#5266eb"></i>dia usado, dentro do vendido</span><span><i style="background:#cf3f58"></i>dia a mais, sai do lucro</span><span><i style="border:1.5px dashed #c3c3cc"></i>dia livre</span></div></div>
   </div>
   <div class="d7-note">A equipe só marca as datas: o início e a entrega. Os dias são a conta entre as duas, de segunda a sexta. Se a data de início mudar, a conta muda junto, e o número só fecha quando a entrega é feita. Esperando a dependência não conta.${info.cortou?` A contagem desta obra vale a partir de <b>${dBR(info.desde)}</b>: os dias antes dessa data não entram.`:''}</div></div>`;
};
const pode=()=>T(()=>window.V315PP&&V315PP.pode?V315PP.pode.projetos():true,true);
const quem=()=>{const l=T(()=>localStorage.getItem('systaag_quem'),'')||'';const u=T(()=>(S.db.usuarios||[]).find(x=>x.login===l),null);return (u&&u.nome)||l||'—'};
/* "Entregue em": a data em que a entrega foi feita — a conta dos dias fecha nela */
V.entregue=function(rid,i){
  if(!pode()){T(()=>toast('O seu perfil só consulta Projetos — peça a quem é de Projetos ou a um Gestor.',true));return}
  const r=(S.db.prj_cronogramas||[]).find(x=>x&&x.id===rid);const it=r&&r.itens&&r.itens[i];if(!it||!conc(it))return;
  const C=window.COP;const nome=(it.id?it.id+' ':'')+(it.tarefa||'');
  C.form('Entregue em · '+E(nome),[{k:'data',l:'Entregue em',t:'date',v:entregueEm(it)||hoje(),req:true,help:'os dias de projeto contam do início ('+dBR(it.inicio)+') até esta data, de segunda a sexta'}],
    v=>{if(!isD(v.data))throw new RuleError('Informe a data da entrega.');if(isD(it.inicio)&&v.data<it.inicio)throw new RuleError('A entrega não pode ser antes do início ('+dBR(it.inicio)+').');if(v.data>hoje())throw new RuleError('A entrega feita não pode ser depois de hoje.');
      const antes=entregueEm(it);it.concluidoEm=v.data;r.eventos=r.eventos||[];r.eventos.unshift({em:new Date().toISOString(),quem:quem(),txt:nome+': entregue em '+dBR(antes)+' → '+dBR(v.data)});r.eventos=r.eventos.slice(0,200);r.atualizadoEm=new Date().toISOString();
      T(()=>C.audit('projetos',r.id,nome+': entregue em '+dBR(v.data),r.obra_id||null));MEMO=null;setTimeout(tique,0)},
    {msg:'Data da entrega gravada',ok:'Gravar'})};
function colunas(M,oid){
  const card=M.querySelector('[data-v324card]');if(!card||card.querySelector('[data-v369col]'))return;
  const tb=card.querySelector('table');if(!tb||!tb.tHead||!tb.tHead.rows[0])return;
  const info=V.dias(oid);if(!info.tem)return;const r=info.itens[0]&&info.itens[0].r;if(!r||cronos(oid).length!==1)return;
  const hr=tb.tHead.rows[0];const ths=[...hr.cells].map(c=>c.textContent.trim());const iSt=ths.indexOf('Status');if(iSt<0)return;
  const mk=(tag,html,cls)=>{const e=document.createElement(tag);if(cls)e.className=cls;e.innerHTML=html;e.setAttribute('data-v369col','1');return e};
  hr.insertBefore(mk('th','Entregue em'),hr.cells[iSt]);hr.insertBefore(mk('th','Dias usados','n'),hr.cells[iSt+1]);
  const pd=pode();let k=0;
  [...tb.tBodies[0].rows].forEach(tr=>{if(tr.cells.length===1){tr.cells[0].colSpan=(tr.cells[0].colSpan||6)+2;return}
    const x=info.itens[k];const i=k;k++;if(!x)return;const it=x.it;const n=x.dias.length,plano=num(it.dias);const fe=entregueEm(it);
    const eHtml=conc(it)?(fe?`<span class="mono">${dBR(fe)}</span>${isD(it.concluidoEm)?'':'<div class="sub" style="font-size:10.5px">pela data do cronograma</div>'}`:'<span class="sub">sem data</span>')+(pd?`<div><button class="btn-soft" style="padding:2px 8px;font-size:11.5px;margin-top:3px" onclick="event.stopPropagation();V369DP.entregue('${E(r.id)}',${i})" title="Corrigir a data em que a entrega foi feita">Mudar</button></div>`:'')
      :(aberta(it)&&isD(it.inicio)?'<span class="sub">em aberto</span>':'<span class="sub">—</span>');
    const passou=plano!=null&&n>plano;const w=n?Math.min(100,(plano!=null&&plano>0?Math.min(n,plano)/Math.max(plano,n):1)*100):0;
    const dHtml=`<b class="${passou?'d7-r':''}">${n1(n)}</b>${plano!=null?` <span class="sub">de ${n1(plano)}</span>`:''}<div class="d7-mini"><i style="width:${w}%;background:#5266eb"></i>${passou?`<i style="width:${(n-plano)/n*100}%;background:#cf3f58"></i>`:''}</div>`;
    const a=mk('td',eHtml),b=mk('td',dHtml,'n');a.style.verticalAlign='top';a.style.whiteSpace='nowrap';b.style.verticalAlign='top';b.style.whiteSpace='nowrap';b.setAttribute('data-v369-dias',String(n));
    tr.insertBefore(a,tr.cells[iSt]);tr.insertBefore(b,tr.cells[iSt+1])});
}
function ajustaObra(M,oid){
  if(!M.querySelector('[data-v369-heroi]')){const html=V.corrente(oid,'projetos')+V.heroi(oid);
    if(html){const box=document.createElement('div');box.setAttribute('data-v369o','1');box.innerHTML=html;
      const ref=M.querySelector('[data-v324o]');if(ref&&ref.parentElement)ref.parentElement.insertBefore(box,ref);else{const p=M.querySelector('.card');if(p&&p.parentElement)p.after(box);else return}}}
  colunas(M,oid);
}
function ajusta(){try{const M=document.getElementById('main');if(!M)return;const m=(location.hash||'').match(/^#\/prjobras\/([^/?#]+)/);if(m)ajustaObra(M,decodeURIComponent(m[1]))}catch(e){console.error('v369 ajusta',e)}}
V.ajusta=ajusta;
const _rm=window.renderMain;if(typeof _rm==='function'&&!_rm.__v369){window.renderMain=function(){const r=_rm.apply(this,arguments);ajusta();setTimeout(ajusta,0);setTimeout(ajusta,300);return r};Object.keys(_rm).forEach(k=>{try{window.renderMain[k]=_rm[k]}catch(e){}});window.renderMain.__v369=true}

/* ───────────── estilo (o mesmo desenho da página da obra, v347) ───────────── */
const css=`
.d7{--o-ink:var(--tx,#28253b);--o-ink2:var(--mut,#554e7b);--o-card:var(--card,#fff);--o-line:var(--bd,#e9e8f3);--o-pri:#5266eb;--o-night:#171721;--o-night2:#1e1e2a;--o-ondark:#ededf3;--o-fog:#c3c3cc;container-type:inline-size;margin-bottom:16px;font-variant-numeric:tabular-nums}
.d7-eye{font-size:12px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--o-ink2)}
.d7-chain{display:grid;grid-template-columns:1fr auto 1fr auto 1fr;gap:10px;align-items:stretch;margin-top:8px}
.d7-node{background:var(--o-card);border:1px solid var(--o-line);border-radius:14px;padding:14px 16px;text-align:left;display:block;color:var(--o-ink);text-decoration:none;min-width:0}
.d7-node:hover{border-color:var(--o-pri);color:var(--o-ink)}
.d7-node.on{border-color:var(--o-pri);box-shadow:0 0 0 3px color-mix(in srgb,var(--o-pri) 16%,transparent)}
.d7-node small{display:block;font-size:11.5px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--o-ink2)}
.d7-node strong{display:block;font-size:clamp(17px,2.3cqw,22px);font-weight:600;letter-spacing:-.01em;margin-top:3px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.d7-node>span{font-size:13px;color:var(--o-ink2)}.d7-node>span.r{color:#c0304a}.d7-node>span.g{color:#12784f}
.d7-arr{align-self:center;color:#8a87a3;font-size:22px}
.d7-hero{background:var(--o-night);color:var(--o-ondark);border-radius:16px;padding:clamp(22px,3.6cqw,40px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:28px 44px;align-items:center;position:relative;overflow:hidden}
.d7-hero::before{content:"";position:absolute;right:-120px;top:-160px;width:420px;height:420px;border-radius:50%;background:radial-gradient(closest-side,rgba(82,102,235,.35),transparent);pointer-events:none}
.d7-hero>div{position:relative;min-width:0}
.d7-hero .d7-eye{color:var(--o-fog)}
.d7-ans{font-size:clamp(24px,3.4cqw,40px);font-weight:600;line-height:1.12;letter-spacing:-.015em;margin:10px 0 14px;color:var(--o-ondark)}
.d7-ans em{font-style:normal;color:#7fe0b6}.d7-ans em.r{color:#ff9aad}.d7-ans em.w{color:#f0c36a}
.d7-stat{display:block;font-size:clamp(32px,6.2cqw,68px);font-weight:600;line-height:1;letter-spacing:-.025em;white-space:nowrap;color:var(--o-ondark)}
.d7-stat small{font-size:.42em;font-weight:500;color:var(--o-fog);letter-spacing:0}
.d7-cap{color:var(--o-fog);font-size:14.5px;margin-top:8px}
.d7-bridge{background:var(--o-night2);color:var(--o-fog);border-radius:12px;padding:13px 16px;font-size:14px;margin-top:16px;line-height:1.55}
.d7-bridge b{color:var(--o-ondark);font-weight:600}.d7-bridge b.rr{color:#ff9aad}
.d7-lk{color:#b3bcff;text-decoration:underline;text-underline-offset:3px}.d7-lk:hover{color:#d5daff}
.d7-days{display:grid;grid-template-columns:repeat(6,1fr);gap:8px;margin-top:6px}
.d7-day{aspect-ratio:1;border-radius:10px;border:1.5px dashed rgba(195,195,204,.35);display:flex;flex-direction:column;align-items:center;justify-content:center;font-size:11px;color:var(--o-fog);line-height:1.15}
.d7-day b{font-size:15px;color:inherit;font-weight:600}
.d7-day.u{background:linear-gradient(160deg,#5266eb,#7d8df5);border:0;color:#fff}
.d7-day.x{background:linear-gradient(160deg,#cf3f58,#e8697f);border:0;color:#fff}
.d7-day.new{animation:d7pop .45s cubic-bezier(.2,1.6,.4,1)}
@keyframes d7pop{from{transform:scale(.4);opacity:0}}
.d7-leg0{display:flex;gap:16px;flex-wrap:wrap;font-size:12.5px;color:var(--o-fog);margin-top:12px}
.d7-leg0 i{display:inline-block;width:10px;height:10px;border-radius:3px;margin-right:6px;vertical-align:-1px}
.d7-note{color:var(--o-ink2);font-size:14px;margin:12px 2px 0;max-width:80ch}
.d7-mini{height:8px;border-radius:4px;background:color-mix(in srgb,#5266eb 9%,var(--card,#fff));overflow:hidden;display:flex;min-width:70px;margin-top:5px}
.d7-mini i{display:block;height:100%}
.d7-r{color:#c0304a}
.d7-de{font-size:12.5px;color:var(--mut,#554e7b);font-weight:400;line-height:1.3}.d7-de.o7-r{color:#c0304a}.d7-de.o7-g{color:#12784f}
@container (max-width:820px){.d7-hero{grid-template-columns:1fr}.d7-stat{font-size:clamp(32px,11cqw,68px)}}
@container (max-width:700px){.d7-chain{grid-template-columns:1fr}.d7-arr{transform:rotate(90deg);justify-self:center;line-height:.6}}
#v347 .d7-chainwrap{margin:4px 0 14px}
#v347 .o7-hero .d7-full{grid-column:1/-1;border-top:1px solid rgba(175,178,206,.2);padding-top:16px;min-width:0}
#v347 .d7-stack{display:flex;gap:3px;height:22px;border-radius:8px;overflow:hidden;margin-top:10px}
#v347 .d7-stack i{display:block;height:100%;min-width:3px}
#v347 .d7-legs{align-items:start;display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px 14px;margin-top:12px}
#v347 .d7-leg{display:block;background:none;border:0;padding:0;text-align:left;color:inherit;font:inherit;cursor:pointer;min-width:0}
#v347 .d7-leg>span{display:block;font-size:12.5px;color:#c3c3cc;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
#v347 .d7-leg>span>i{display:inline-block;width:9px;height:9px;border-radius:3px;margin-right:6px}
#v347 .d7-leg b{display:block;font-size:15px;font-weight:600;white-space:nowrap;color:#ededf3}
#v347 .d7-leg small{font-size:11.5px;white-space:nowrap}#v347 .d7-leg .rr{color:#ff9aad}
#v347 .d7-leg:hover b{text-decoration:underline;text-underline-offset:3px}
@media (prefers-reduced-motion:reduce){.d7 *{animation:none!important;transition:none!important}}
`;
T(()=>{if(document.getElementById('v369css'))return;const st=document.createElement('style');st.id='v369css';st.textContent=css;document.head.appendChild(st)});
T(()=>{if(/^#\/prjobras\//.test(location.hash||''))setTimeout(()=>T(()=>renderMain()),0)});

/* ───── APRENDER FAZENDO: o passo "Chegou" do capítulo Projetos passa a dizer o que ele liga (os dias de projeto da obra) ───── */
function guia(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  const c=caps.find(k=>(k.passos||[]).some(p=>p.id==='c2p05'));if(!c||!c.__v324)return false;if(c.__v369)return true;c.__v369=true;
  const p5=c.passos.find(p=>p.id==='c2p05');
  if(p5&&typeof p5.porque==='string'&&p5.porque.indexOf('diária de Projeto')<0)p5.porque+=' A partir deste dia, cada dia útil com a entrega aberta conta 1 diária de Projeto da obra: aparece no cartão “Dias de projeto”, logo acima do cronograma, e na Mão de obra de Financeiro › Resultado por obra. Passou dos dias de Projeto vendidos na proposta, o lucro previsto da obra cai.';
  return true}
if(!guia()){let n=0;const t=setInterval(()=>{if(guia()||++n>200)clearInterval(t)},200)}
})();
