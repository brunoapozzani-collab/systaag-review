/* v303 · DIÁRIAS DA OBRA: PLANEJADO × REAL, E O CUSTO REAL COMPLETO DA OBRA (auditoria macro, 09/12/2026)
   Regras do dono (FIX-BRIEF):
   · Diárias planejadas = as diárias das propostas VENDIDAS da obra (M.dias de cada uma, por disciplina).
   · Diárias reais = check-in/out em Operação › Meu dia (S.db.jornadas[].visitas) + apontamentos manuais (o.fin_real.dias /
     S.db.apontamentos). Mesma pessoa + mesmo dia + mesma obra conta UMA vez (o maior dos dois).
   · Diárias além do vendido = custo da EMPRESA (dias × custo da diária da Base › Serviços & diárias, S.db.rates[disc].custo).
     Nunca mexe na comissão: a comissão é sobre a margem VENDIDA, congelada no Vendido (nada aqui toca V290/M.resumo).
   Uma função por número:
     V303.diarias(o)    → planejado / real / além, por disciplina, em dias e R$ (Operação, Financeiro e o KPI leem daqui);
     V303.custoParts(o) → as partes do "Gasto até agora" (FS.obraRow.custoReal passa a ser a soma delas).
   Achados corrigidos (C = C-projetos-estoque-operacao.md · D = D-financeiro-treino.md):
     C#4  V303.diarias + cartão na obra (Operação e Financeiro) + KPI "obras acima das diárias" no Painel da Operação.
     C#2/C#3/D#4  custo real da obra = lançamentos + equipamento do Estoque + diárias reais × custo + horas de projeto + garantia.
     C#5  Pós-venda em garantia (FPV.garantiaDaObra) como parte nomeada do Gasto.
     C#6  compra por PEDIDO paga (título do sistema, origem "pedido") não entra de novo no custo da obra — a mesma regra da DRE
          (viaEstoque): o custo do equipamento chega pela saída do Estoque.
     C#1/C#11  no Vendido a obra ganha os 12 entregáveis como pendentes; obra vendida sem linha no Painel (v161) entra na lista
          de Projetos com os entregáveis dela (a fonte viva).
     C#8  Vendido sem obra (fora do Focal): a obra é criada para o cliente ("<cliente> — Proposta <nº>") em vez de passar calada.
     C#9  no Vendido, obra sem atividades recebe o cronograma padrão TAAG (COP.ope.aplicarPadrao).
     C#7  consignado/patrimônio ligado a proposta: sai da proposta (a demanda volta a "a comprar"); vale também no Modo treino.
     C#12 entrega técnica conclui as propostas "vendida" e "em_obra" da obra. */
(function(){
'use strict';
if(window.__v303)return;window.__v303=true;
if(typeof S==='undefined'||!S.db)return;
const V=window.V303={};
const T_=(f,d)=>{try{const v=f();return v===undefined||v===null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>((+v||0)<-0.004?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const dBR=d=>{const s=String(d||'').slice(0,10);return /^\d{4}-\d\d-\d\d$/.test(s)?s.slice(8,10)+'/'+s.slice(5,7)+'/'+s.slice(0,4):''};
const norm=s=>String(s==null?'':s).normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const hoje=()=>T_(()=>COP.today(),new Date().toISOString().slice(0,10));
const DS=()=>T_(()=>DISC,['projeto','estrutural','instalacao','programacao']);
const C=()=>window.COP||{};
const ehFocal=p=>!!p&&p.linha==='focal';
V.custoDiaria=k=>+T_(()=>S.db.rates[k].custo,0)||0;
V.nomeDisc=k=>T_(()=>S.db.rates[k].lb,'')||({projeto:'Projeto',estrutural:'Estrutural',instalacao:'Instalação',programacao:'Programação'}[k]||k);
const zero=()=>{const d={};DS().forEach(k=>d[k]=0);return d};

/* ───────── as propostas vendidas da obra: a mesma lista do "Contratado" (V916) ───────── */
V.vendidas=o=>{if(!o)return [];const l=T_(()=>V916.obra(o).propostas,null);if(Array.isArray(l))return l;
  return (S.db.propostas||[]).filter(p=>p.obra_id===o.id&&p.vendida_em&&!/cancel/.test(String(p.estado||'')))};

/* ───────── índice (memo curto): check-ins, apontamentos, títulos de pedido ───────── */
let IX=null,IX_K='',IX_T=0;
const mins=t=>{const m=String(t||'').match(/(\d{1,2}):(\d{2})/);return m?(+m[1])*60+(+m[2]):null};
const ehPessoaProjeto=p=>/projet/i.test([p&&p.departamento,p&&p.cargo,p&&p.perfil,...((p&&p.setores)||[])].join(' '));
const discAtv=a=>{const g=norm(a&&(a.grupo||a.etapa||''));if(!g)return '';if(/program/.test(g))return 'programacao';if(/projet/.test(g))return 'projeto';if(/audio|video|instala/.test(g))return 'instalacao';if(/estrut|cabea|infra/.test(g))return 'estrutural';return ''};
function discDaPessoa(p,nome,atvIds){const D=DS();
  if(p&&D.includes(p.disc))return p.disc;
  const f=(S.db.folha||[]).find(x=>x&&x.disc&&norm(x.nome)===norm(nome));if(f&&D.includes(f.disc))return f.disc;
  if(ehPessoaProjeto(p))return 'projeto';
  for(const id of atvIds||[]){const a=T_(()=>(S.db.atividades||[]).find(x=>x.id===id),null);const k=discAtv(a);if(k)return k}
  return 'instalacao'}   /* o mesmo padrão do Apontamento (A.apontarObra) */
function indice(){const db=S.db;const now=Date.now();
  const key=[(db.jornadas||[]).length,(db.apontamentos||[]).length,(db.obras||[]).length,(db.propostas||[]).length,(db.prj_horas||[]).length,T_(()=>db.fin.lancamentos.length,0),(db.lancamentos||[]).length,window.__finVer||0,
    (db.jornadas||[]).reduce((a,j)=>a+((j&&j.visitas)||[]).length,0)].join(':');
  if(IX&&key===IX_K&&now-IX_T<800)return IX;
  const ck={};   /* obra → "pessoa|data" → {nome,data,horas,aberta,atv[]} */
  (db.jornadas||[]).forEach(j=>{if(!j||!Array.isArray(j.visitas))return;const p=T_(()=>C().pessoa(j.pessoa_id),null)||(db.pessoas||[]).find(x=>x.id===j.pessoa_id)||null;const nome=(p&&p.nome)||j.pessoa_nome||j.pessoa_id||'';
    j.visitas.forEach(v=>{if(!v)return;const oid=v.obra_id||v.obraId;if(!oid)return;const a=mins(v.chegada||v.checkin),b=mins(v.saida||v.checkout);
      const k=norm(nome)+'|'+j.data;const O=ck[oid]=ck[oid]||{};const x=O[k]=O[k]||{nome,pessoa:p,data:j.data,horas:0,aberta:false,atv:[],n:0};x.n++;
      if(a!=null&&b!=null&&b>a)x.horas+=(b-a)/60;else if(b==null)x.aberta=true;
      const at=v.atividade_id||v.atividadeId;if(at)x.atv.push(at)})});
  const ap={};(db.apontamentos||[]).forEach(a=>{if(!a||!a.obra_id||a.desfeito||a.excluido)return;(ap[a.obra_id]=ap[a.obra_id]||[]).push(a)});
  const ped=new Set();(db.lancamentos||[]).forEach(t=>{if(t&&t.origem==='pedido')ped.add(t.id)});
  IX={ck,ap,ped,memo:{}};IX_K=key;IX_T=now;return IX}
/* a regra da DRE (v248-fin-laco-obra.js · viaEstoque): pagamento de título nascido de PEDIDO de compra do SYSTAAG */
V.viaEstoque=l=>!!(l&&l.erp&&indice().ped.has(l.erp));
const diasDaVisita=x=>x.aberta&&!x.horas?1:x.horas>=4?1:x.horas>0?0.5:(x.aberta?1:0);

/* ───────── C#4 · UMA função: diárias planejadas × reais da obra ───────── */
V.diarias=function(o){if(typeof o==='string')o=T_(()=>get('obras',o),null);if(!o)return null;
  const I=indice();if(I.memo[o.id])return I.memo[o.id];const D=DS();
  const ps=V.vendidas(o);const plano=zero();let temPlano=false;
  ps.forEach(p=>{const d=T_(()=>M.dias(p),null);if(!d)return;D.forEach(k=>{const v=+d[k]||0;if(v>0)temPlano=true;plano[k]+=v})});
  D.forEach(k=>plano[k]=r2(plano[k]));
  /* apontamentos manuais (o Pós-venda com OS fica de fora: é garantia/serviço da OS, entra pela linha da garantia) */
  const aps=I.ap[o.id]||[];const apTotDisc=zero();
  const porChave={};aps.forEach(a=>{const k=D.includes(a.disc)?a.disc:'instalacao';const d=+String(a.dias||0).replace(',','.')||0;apTotDisc[k]+=d;if(a.os_id)return;
    const ch=norm(a.tecnico)+'|'+a.data;const x=porChave[ch]=porChave[ch]||{nome:a.tecnico,data:a.data,ap:zero(),apTot:0,ck:0,ckDisc:'',ids:[]};x.ap[k]+=d;x.apTot+=d;x.ids.push(a.id)});
  const cks=I.ck[o.id]||{};
  Object.keys(cks).forEach(ch=>{const c=cks[ch];const x=porChave[ch]=porChave[ch]||{nome:c.nome,data:c.data,ap:zero(),apTot:0,ck:0,ckDisc:'',ids:[]};
    x.ck=Math.min(1,diasDaVisita(c));x.horas=r2(c.horas);x.aberta=c.aberta;x.ckDisc=discDaPessoa(c.pessoa,c.nome,c.atv)});
  const real=zero(),fonte={ck:0,ap:0,agregado:0,juntos:0};const regs=[];
  Object.values(porChave).forEach(x=>{D.forEach(k=>{if(x.ap[k])real[k]+=x.ap[k]});
    const extra=Math.max(0,x.ck-x.apTot);if(extra>0)real[x.ckDisc||'instalacao']+=extra;
    if(x.ck&&x.apTot)fonte.juntos+=Math.min(x.ck,x.apTot);fonte.ap+=x.apTot;fonte.ck+=extra;
    regs.push({nome:x.nome,data:x.data,dias:r2(x.apTot+extra),ap:r2(x.apTot),ck:r2(x.ck),horas:x.horas||0,aberta:!!x.aberta,disc:x.apTot?D.filter(k=>x.ap[k]).join('+'):(x.ckDisc||'instalacao'),
      fonte:x.ck&&x.apTot?'check-in + apontamento (contado uma vez)':x.ck?'check-in/out (Meu dia)':'apontamento'})});
  /* diárias já somadas na obra (o.fin_real.dias) sem um apontamento registrado — importações antigas: entram, uma vez */
  const agg=(o.fin_real&&o.fin_real.dias)||{};D.forEach(k=>{const resto=r2((+agg[k]||0)-apTotDisc[k]);if(resto>0.004){real[k]+=resto;fonte.agregado+=resto;regs.push({nome:'(sem registro individual)',data:'',dias:resto,ap:resto,ck:0,disc:k,fonte:'somado na obra antes do registro por apontamento'})}});
  D.forEach(k=>real[k]=r2(real[k]));
  regs.sort((a,b)=>String(b.data).localeCompare(String(a.data)));
  const por=D.map(k=>{const c=V.custoDiaria(k);const pl=plano[k],re=real[k];const dentro=temPlano?Math.min(pl,re):re;const alem=temPlano?r2(Math.max(0,re-pl)):0;
    const rD=r2(dentro*c),rA=r2(alem*c);return {k,lb:V.nomeDisc(k),plano:pl,real:re,dentro:r2(dentro),alem,saldo:r2(Math.max(0,pl-re)),custo:c,rReal:r2(rD+rA),rDentro:rD,rAlem:rA,rPlano:r2(pl*c)}});
  const s=f=>r2(por.reduce((a,x)=>a+(+x[f]||0),0));
  const r={obra_id:o.id,propostas:ps.map(p=>p.numero),temPlano,plano,real,por,regs,fonte:{ck:r2(fonte.ck),ap:r2(fonte.ap),agregado:r2(fonte.agregado),juntos:r2(fonte.juntos)},
    planoT:s('plano'),realT:s('real'),alemT:s('alem'),dentroT:s('dentro'),rReal:s('rReal'),rDentro:s('rDentro'),rAlem:s('rAlem'),rPlano:s('rPlano'),
    painel:{vendidas:o.diariasContratadas==null?null:+o.diariasContratadas,executadas:o.diariasExecutadas==null?null:+o.diariasExecutadas}};
  r.acima=r.temPlano&&r.alemT>0.004;
  I.memo[o.id]=r;return r};

/* ───────── C#2/C#3/C#5/C#6/D#4 · as partes do "Gasto até agora" ───────── */
V.custoParts=function(o){if(typeof o==='string')o=T_(()=>get('obras',o),null);if(!o)return null;
  const L=(T_(()=>S.db.fin.lancamentos,[])||[]).filter(l=>l&&l.obra_id===o.id&&l.tipo==='saida');
  const ve=L.filter(V.viaEstoque),lc=L.filter(l=>!V.viaEstoque(l));
  const k=T_(()=>V916.obra(o),{})||{};
  const d=V.diarias(o)||{rReal:0,realT:0};
  const vh=+T_(()=>S.db.prj_horavalor.valor,0)||0;
  const hs=(S.db.prj_horas||[]).filter(h=>h&&h.obra_id===o.id&&h.origem!=='campo');   /* "campo" = horas do atendimento AT (Pós-venda), não é projeto */
  const horas=r2(hs.reduce((a,h)=>a+(+h.horas||0),0));
  const g=T_(()=>FPV.garantiaDaObra(o.id),null)||{total:0,n:0};
  const P={lanc:r2(lc.reduce((a,l)=>a+(+l.valor||0),0)),lancN:lc.length,
    viaEstoque:r2(ve.reduce((a,l)=>a+(+l.valor||0),0)),viaEstoqueN:ve.length,
    equip:r2(k.equipEstoque||0),equipN:k.equipN||0,
    mo:r2(d.rReal||0),moDias:d.realT||0,
    prj:r2(horas*vh),prjHoras:horas,prjN:hs.length,prjValorHora:vh,
    garantia:r2(g.total||0),garantiaN:g.n||0};
  P.total=r2(P.lanc+P.equip+P.mo+P.prj+P.garantia);
  return P};

/* FS.obraRow: custo real = a soma das partes (antes: só lançamentos + equipamento, e com a compra por pedido contada duas vezes) */
function ligaObraRow(){if(typeof FS!=='object'||typeof FS.obraRow!=='function'||FS.obraRow.__v303)return;const _r=FS.obraRow;
  const w=function(o){const x=_r.apply(this,arguments);if(!x||!o||typeof x!=='object')return x;
    T_(()=>{const P=V.custoParts(o);if(!P)return;const antes=+x.custoReal||0;const delta=r2(P.total-antes);
      x.v303=P;x.custoReal=P.total;x.planilha=P.lanc;
      if(typeof x.lucroReal==='number')x.lucroReal=r2(x.lucroReal-delta);
      if(+x.contratado)x.margem=(x.contratado-x.custoReal)/x.contratado});
    return x};
  Object.keys(_r).forEach(k=>{try{w[k]=_r[k]}catch(e){}});w.__v303=true;FS.obraRow=w}
ligaObraRow();

/* ───────── a página da obra no Financeiro (V923): as partes com nome, nada em "outros custos sem lançamento" ───────── */
const LINHA=c=>{c=String(c||'');if(/^201\.(1|9)$/.test(c))return 'equip';if(/^202(\.|$)/.test(c))return 'mo';if(/^102(\.|$)/.test(c))return 'imp';if(c==='203.1')return 'rt';if(/^203(\.|$)/.test(c))return 'com';return ''};
function ligaDados(){const W=window.V923;if(!W||typeof W.dados!=='function'||W.dados.__v303)return;const _d=W.dados;
  const w=function(oid){const d=_d.apply(this,arguments);if(!d||!d.o)return d;
    try{const o=d.o;const P=d.x&&d.x.v303||V.custoParts(o);const di=V.diarias(o);d.v303=P;d.dia=di;
      const row=k=>(d.linhas||[]).find(l=>l.k===k);
      /* C#6: tira das linhas os pagamentos de pedido (o custo já veio pela saída do Estoque) */
      const ve=(T_(()=>S.db.fin.lancamentos,[])||[]).filter(l=>l&&l.obra_id===o.id&&l.tipo==='saida'&&V.viaEstoque(l));
      ve.forEach(l=>{const v=+l.valor||0;const lk=LINHA(l.cdc);const rw=lk?row(lk):null;
        if(rw&&rw.real!=null){rw.real=r2(rw.real-v);rw.n=Math.max(0,(rw.n||0)-1)}
        else if(!lk){const g=(d.desp||[]).find(x=>x.cdc===String(l.cdc||''));if(g){g.valor=r2(g.valor-v);g.n--}}
        d.lanc=r2(d.lanc-v);d.nLanc--});
      d.desp=(d.desp||[]).filter(g=>g.n>0||Math.abs(g.valor)>0.004);
      /* C#3/D#4: as diárias reais × custo entram na linha "custo mão de obra" da proposta */
      const mo=row('mo');if(mo&&P.mo){mo.real=r2((+mo.real||0)+P.mo);mo.nota='lançamentos de pessoal de produção (202) ligados à obra + '+n1(P.moDias)+' diária(s) real(is) × custo da diária (Base) = '+brl(P.mo)}
      else if(!mo&&P.mo)d.desp.push({cdc:'v303-dias',nome:'Diárias reais (check-in e apontamentos)',n:P.moDias,valor:P.mo,ult:'',v303:'dias'});
      const tudo=d.tudoComLista;(d.linhas||[]).forEach(l=>{l.falta=(l.real==null||l.k==='tot'||l.prop==null||!tudo)?null:r2(l.prop-l.real)});
      d.custos=(d.linhas||[]).filter(l=>l.k!=='tot');
      d.realLinhas=r2(d.custos.reduce((a,l)=>a+(+l.real||0),0));
      d.gasto=r2(d.x&&typeof d.x.custoReal==='number'?d.x.custoReal:P.total);d.sobra=r2(d.vendido-d.gasto);
      d.despTotal=r2(d.gasto-d.realLinhas);
      /* C#5 e horas de projeto: linhas com nome nas Despesas da obra */
      if(P.prj||P.prjHoras)d.desp.push({cdc:'v303-prj',nome:'Horas de projeto',n:P.prjN,valor:P.prj,ult:'',v303:'prj'});
      if(P.garantia)d.desp.push({cdc:'v303-gar',nome:'Pós-venda em garantia',n:P.garantiaN,valor:P.garantia,ult:'',v303:'gar'});
      d.desp.sort((a,b)=>b.valor-a.valor);
      d.semRegistro=r2(d.despTotal-d.desp.reduce((a,x)=>a+(+x.valor||0),0));
      d.acima=r2(d.custos.reduce((a,l)=>a+Math.max(0,-(l.falta||0)),0));
      d.margemReal=tudo?r2(d.totLista-d.realLinhas):null;
      d.fim=tudo&&d.margem!=null?r2(d.margem-d.despTotal-d.acima):null;
    }catch(e){console.error('v303 dados',e)}
    return d};
  Object.keys(_d).forEach(k=>{try{w[k]=_d[k]}catch(e){}});w.__v303=true;W.dados=w}
ligaDados();

/* ───────── o cartão das diárias (o mesmo na Operação e no Financeiro) ───────── */
const VERM='#d93a3a';
V.cartao=function(o,onde){const d=V.diarias(o);if(!d)return '';if(!d.propostas.length&&!d.realT)return '';
  const id=E(o.id);const linhas=d.por.filter(x=>x.plano||x.real);
  const lk=(txt,js,tit)=>`<a href="javascript:void 0" onclick="${js}" title="${E(tit||'')}">${txt}</a>`;
  const barraDe=x=>{const max=Math.max(x.plano,x.real)||1;const pPl=Math.min(100,x.plano/max*100),pRe=Math.min(100,Math.min(x.real,x.plano||x.real)/max*100),pAl=x.alem?x.alem/max*100:0;
    return `<div style="position:relative;height:10px;border-radius:6px;background:rgba(127,127,127,.15);overflow:hidden" title="real ${n1(x.real)} / planejado ${n1(x.plano)}"><div style="position:absolute;left:0;top:0;height:100%;width:${pRe}%;background:#2a78d6"></div>${pAl?`<div style="position:absolute;left:${pRe}%;top:0;height:100%;width:${pAl}%;background:${VERM}"></div>`:''}${x.plano&&pPl<100?`<div style="position:absolute;left:${pPl}%;top:-2px;height:14px;width:2px;background:#111;opacity:.55"></div>`:''}</div>`};
  const chip=x=>x.alem>0.004?`<span class="chip bad" style="font-size:11px;background:rgba(217,58,58,.12);color:${VERM}" data-alem="${x.alem}">+${n1(x.alem)} diária${x.alem===1?'':'s'} · ${brl(x.rAlem)} · custo da empresa</span>`:(x.plano&&x.real<x.plano?`<span class="sub" style="font-size:11.5px">saldo ${n1(x.saldo)}</span>`:'');
  const rows=linhas.map(x=>`<div class="mb-2" data-disc="${x.k}" data-plano="${x.plano}" data-real="${x.real}"><div class="d-flex justify-content-between align-items-center flex-wrap gap-1" style="font-size:13px"><span><b>${E(x.lb)}</b> · ${lk('<b>'+n1(x.real)+'</b>',`V303.abrir('${id}','dias','${x.k}')`,'ver os dias desta disciplina')} real / ${n1(x.plano)} planejado${d.temPlano?'':' <span class="sub">(sem plano)</span>'}</span>${chip(x)}</div>${barraDe(x)}</div>`).join('');
  const total=d.acima?`<span class="chip bad" id="v303_chip" style="font-size:12px;background:rgba(217,58,58,.12);color:${VERM}">+${n1(d.alemT)} diária${d.alemT===1?'':'s'} · ${brl(d.rAlem)} · custo da empresa</span>`:(d.temPlano&&d.realT?'<span class="chip ok" style="font-size:12px">dentro do vendido</span>':'');
  const ponte=`<div class="mt-2" id="v303_ponte" data-real="${d.rReal}" data-dentro="${d.rDentro}" data-alem="${d.rAlem}" style="font-size:13px">Mão de obra (diárias) ${lk('<b>'+brl(d.rReal)+'</b>',`V303.abrir('${id}','dias')`,'ver os dias')} = ${brl(d.rDentro)} dentro do vendido + <b style="color:${d.rAlem>0.004?VERM:'inherit'}">${brl(d.rAlem)}</b> além do vendido ${Math.abs(d.rReal-d.rDentro-d.rAlem)<0.01?'<span style="color:#198754">✓</span>':''}</div>`;
  const src=`<div class="sub mt-1" style="font-size:11.5px">Planejado = diárias das propostas vendidas (${d.propostas.length?d.propostas.map(E).join(', '):'nenhuma'}). Real = check-in/out do Meu dia ${n1(d.fonte.ck)} + apontamentos ${n1(d.fonte.ap)}${d.fonte.agregado?' + '+n1(d.fonte.agregado)+' somadas antes do registro individual':''}${d.fonte.juntos?' · '+n1(d.fonte.juntos)+' dia(s) com check-in E apontamento contados uma vez':''}. R$ = dias × custo da diária (Base › Serviços &amp; diárias: ${d.por.filter(x=>x.plano||x.real).map(x=>E(x.lb)+' '+brl(x.custo)).join(' · ')||'—'}). Além do vendido é custo da empresa — a comissão continua sobre a margem vendida.</div>`;
  const pnl=d.painel.vendidas!=null||d.painel.executadas!=null?`<div class="sub" style="font-size:11.5px">Painel de Controle (planilha, só conferência): ${n1(d.painel.executadas||0)} executadas de ${n1(d.painel.vendidas||0)} vendidas.</div>`:'';
  const semPlano=!d.temPlano&&d.propostas.length?`<div class="sub mb-2" style="font-size:12px">As propostas vendidas desta obra não têm diárias na lista de serviços do SYSTAAG: o planejado é desconhecido, então nada é contado como "além do vendido".</div>`:'';
  return `<div class="card p-3 mb-3" id="v303_diarias" data-obra="${id}" data-onde="${E(onde||'')}" data-plano="${d.planoT}" data-real="${d.realT}" data-alem="${d.alemT}" data-ralem="${d.rAlem}"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2"><h6 class="m-0">${onde==='fin'?'Diárias além do vendido':'Diárias · real / planejado'}</h6>${total}</div>${semPlano}${rows||'<div class="sub">Nenhuma diária planejada nem realizada ainda.</div>'}${ponte}${src}${pnl}</div>`};

/* ───────── gavetas: os registros por trás de cada número ───────── */
V.fechar=()=>{const d=document.getElementById('v303dr');if(d)d.remove()};
function gaveta(tit,sub,corpo){V.fechar();document.body.insertAdjacentHTML('beforeend',`<div id="v303dr" style="position:fixed;inset:0;z-index:2000"><div onclick="V303.fechar()" style="position:absolute;inset:0;background:rgba(0,0,0,.35)"></div><div style="position:absolute;right:0;top:0;bottom:0;width:min(680px,100%);background:var(--bs-body-bg,#fff);box-shadow:-10px 0 30px rgba(0,0,0,.2);padding:18px 20px;overflow:auto"><button class="btn-soft" style="float:right" onclick="V303.fechar()">Fechar</button><h5>${tit}</h5><div class="sub mb-2">${sub}</div>${corpo}</div></div>`)}
const tbl=(cab,linhas)=>`<table class="table table-sm" style="font-size:13px"><thead><tr>${cab.map(c=>`<th${/R\$|Dias|Horas/.test(c)?' class="text-end"':''}>${c}</th>`).join('')}</tr></thead><tbody>${linhas.join('')||`<tr><td colspan="${cab.length}" class="sub">nenhum registro</td></tr>`}</tbody></table>`;
V.abrir=function(oid,tipo,disc){const o=T_(()=>get('obras',oid),null);if(!o)return;const nm=E(T_(()=>C().obraNome(o),o.nome));
  if(tipo==='prj'){const vh=+T_(()=>S.db.prj_horavalor.valor,0)||0;const hs=(S.db.prj_horas||[]).filter(h=>h&&h.obra_id===o.id&&h.origem!=='campo');const t=hs.reduce((a,h)=>a+(+h.horas||0),0);
    return gaveta('Horas de projeto · '+nm,`${n1(t)} h × ${brl(vh)} por hora (Base) = <b>${brl(t*vh)}</b>${vh?'':' — o valor da hora de projeto ainda é zero na Base'}`,tbl(['Data','Pessoa','Entregável','Horas'],hs.map(h=>`<tr><td>${dBR(h.data)}</td><td>${E(T_(()=>C().pessoaNome(h.pessoa_id),h.pessoa_id))}</td><td>${E(h.entregavel||'')}</td><td class="text-end">${n1(h.horas)}</td></tr>`)))}
  if(tipo==='gar'){const g=T_(()=>FPV.garantiaDaObra(o.id),{rows:[],total:0});
    return gaveta('Pós-venda em garantia · '+nm,`${n1((g.rows||[]).length)} OS fechada(s) em garantia desta obra = <b>${brl(g.total)}</b> (custo da empresa)`,tbl(['OS','Fechada em','R$'],(g.rows||[]).map(x=>`<tr><td>${E(x.os_id)}</td><td>${dBR(x.em)}</td><td class="text-end">${brl(T_(()=>FPV.custoDoFecho(x),0))}</td></tr>`)))}
  const d=V.diarias(o);const rs=d.regs.filter(r=>!disc||String(r.disc).split('+').includes(disc));const t=rs.reduce((a,r)=>a+r.dias,0);
  gaveta('Diárias reais · '+nm+(disc?' · '+E(V.nomeDisc(disc)):''),`${n1(t)} diária(s) · mesma pessoa no mesmo dia nesta obra conta uma vez`,tbl(['Data','Pessoa','Disciplina','Fonte','Dias'],rs.map(r=>`<tr><td>${dBR(r.data)||'—'}</td><td>${E(r.nome)}</td><td>${E(String(r.disc).split('+').map(V.nomeDisc).join(' + '))}</td><td style="font-size:12px">${E(r.fonte)}${r.horas?' · '+n1(r.horas)+' h':''}${r.aberta?' · sem check-out':''}</td><td class="text-end">${n1(r.dias)}</td></tr>`)))};

/* ───────── KPI da Operação: obras acima das diárias (clique → a lista filtrada) ───────── */
V.acima=function(){const I=indice();const ids=new Set([...Object.keys(I.ck),...Object.keys(I.ap)]);(S.db.obras||[]).forEach(o=>{if(o&&o.fin_real&&o.fin_real.dias&&Object.values(o.fin_real.dias).some(v=>+v>0))ids.add(o.id)});
  const out=[];ids.forEach(id=>{const o=T_(()=>get('obras',id),null);if(!o||o.merged_into||o.inativo||o.ativo===false||o.legadoAT)return;const d=V.diarias(o);if(d&&d.acima)out.push({o,d})});
  out.sort((a,b)=>b.d.rAlem-a.d.rAlem);
  return {lista:out,n:out.length,dias:r2(out.reduce((a,x)=>a+x.d.alemT,0)),rs:r2(out.reduce((a,x)=>a+x.d.rAlem,0))}};
V.lista=function(){const A=V.acima();
  gaveta('Obras acima das diárias',`${n1(A.n)} obra(s) · +${n1(A.dias)} diária(s) além do vendido · <b>${brl(A.rs)}</b> — custo da empresa (a comissão segue a margem vendida)`,
    tbl(['Obra','Planejado','Real','Além','R$ além'],A.lista.map(x=>`<tr style="cursor:pointer" onclick="V303.fechar();location.hash='#/obras/${E(x.o.id)}'"><td>${E(T_(()=>C().obraNome(x.o),x.o.nome))}</td><td class="text-end">${n1(x.d.planoT)}</td><td class="text-end">${n1(x.d.realT)}</td><td class="text-end" style="color:${VERM}">+${n1(x.d.alemT)}</td><td class="text-end">${brl(x.d.rAlem)}</td></tr>`).concat(A.lista.length?[`<tr style="font-weight:700"><td>Total</td><td></td><td></td><td class="text-end">+${n1(A.dias)}</td><td class="text-end">${brl(A.rs)}</td></tr>`]:[])))};

/* ───────── telas ───────── */
function bloco(h,i){if(i<0)return null;let d=0;const re=/<div\b|<\/div>/g;re.lastIndex=i;let m;while((m=re.exec(h))){d+=m[0]==='</div>'?-1:1;if(!d)return h.slice(i,m.index+6)}return null}
const statH=(lb,v,s,cls)=>T_(()=>stat(lb,v,s,cls),`<div class="card stat"><div class="lb">${lb}</div><div class="v ${cls||''}">${v}</div><div class="s">${s||''}</div></div>`);
function telas(){
  /* Operação › obra */
  const o0=SCREENS.obras;if(typeof o0==='function'&&!o0.__v303){const w=function(arg){const h=o0.apply(this,arguments);if(!arg||typeof h!=='string'||h.indexOf('id="v303_diarias"')>=0)return h;
      try{const o=T_(()=>get('obras',arg),null);if(!o)return h;const card=V.cartao(o,'ope');if(!card)return h;
        const k=h.indexOf('id="v161-obra"');if(k>=0){const i=h.lastIndexOf('<div',k);const b=bloco(h,i);if(b)return h.slice(0,i+b.length)+card+h.slice(i+b.length)}
        const t=h.indexOf('<div class="tabs');return t>=0?h.slice(0,t)+card+h.slice(t):h+card}catch(e){console.error('v303 obra',e);return h}};
    Object.keys(o0).forEach(k=>{try{w[k]=o0[k]}catch(e){}});w.__v303=true;SCREENS.obras=w}
  /* Operação › Painel do gestor */
  const p0=SCREENS.copainel;if(typeof p0==='function'&&!p0.__v303){const w=function(){const h=p0.apply(this,arguments);if(typeof h!=='string'||h.indexOf('id="v303_kpi"')>=0)return h;
      try{const A=V.acima();const i=h.indexOf('<div class="row g-3 mb-3">');const b=bloco(h,i);if(!b)return h;
        const kp=`<div class="row g-3 mb-3" id="v303_kpi" data-n="${A.n}" data-dias="${A.dias}" data-rs="${A.rs}"><div class="col-12 col-md-6 col-xl-4" style="cursor:pointer" onclick="V303.lista()" title="abrir a lista dessas obras">${statH('OBRAS ACIMA DAS DIÁRIAS',n1(A.n),A.n?`+${n1(A.dias)} diária(s) · ${brl(A.rs)} · custo da empresa`:'nenhuma obra passou das diárias vendidas',A.n?'rd':'gr')}</div></div>`;
        return h.slice(0,i+b.length)+kp+h.slice(i+b.length)}catch(e){console.error('v303 painel',e);return h}};
    Object.keys(p0).forEach(k=>{try{w[k]=p0[k]}catch(e){}});w.__v303=true;SCREENS.copainel=w}
  /* Financeiro › obra (embrulha por fora do v923) */
  const f0=SCREENS.fobras;if(typeof f0==='function'&&f0.__v923&&!f0.__v303){const w=function(arg){const h=f0.apply(this,arguments);if(!arg||typeof h!=='string'||h.indexOf('id="v923_obra"')<0||h.indexOf('id="v303_diarias"')>=0)return h;
      try{return fin(arg,h)}catch(e){console.error('v303 fobras',e);return h}};
    Object.keys(f0).forEach(k=>{try{w[k]=f0[k]}catch(e){}});w.__v303=true;SCREENS.fobras=w;
    T_(()=>{if(window.FPV&&FPV.__vivos&&FPV.__vivos['SCREENS.fobras']===f0){FPV.__vivos['SCREENS.fobras']=w}})}
  /* Projetos › Painel e a página da obra em Projetos */
  const j0=SCREENS.prjpainel;if(typeof j0==='function'&&j0.__v161&&!j0.__v303){const w=function(){const h=j0.apply(this,arguments);if(typeof h!=='string')return h;
      try{const n=T_(()=>V161P.resumo().vivos,0);if(!n)return h;return h.replace(/(Lido do Painel de Controle de [0-9/]+\.)/,`$1 Mais ${n1(n)} obra(s) vendida(s) sem linha no Painel: entram com os entregáveis do próprio app.`)}catch(e){return h}};
    Object.keys(j0).forEach(k=>{try{w[k]=j0[k]}catch(e){}});w.__v303=true;SCREENS.prjpainel=w}
  const q0=SCREENS.prjobras;if(typeof q0==='function'&&q0.__v161&&!q0.__v303){const w=function(arg){const h=q0.apply(this,arguments);if(!arg||typeof h!=='string')return h;
      try{const o=T_(()=>get('obras',arg),null);if(!o||!vivo(o))return h;return h.replace('esta obra não tem linha no Painel hoje — dados da cópia anterior','obra vendida sem linha no Painel — os entregáveis são os do app (fonte viva)')}catch(e){return h}};
    Object.keys(q0).forEach(k=>{try{w[k]=q0[k]}catch(e){}});w.__v303=true;SCREENS.prjobras=w}
}
function fin(oid,h){const d=T_(()=>V923.dados(oid),null);if(!d||!d.v303)return h;const P=d.v303;const id=E(oid);
  const t=document.createElement('template');t.innerHTML=h;const c=t.content;
  const lk=(txt,js,tit)=>`<a href="javascript:void 0" onclick="${js}" title="${E(tit||'')}">${txt}</a>`;
  /* "De onde vem" do Gasto: cada parte com nome e clique */
  const ponte=c.querySelector('#v923_ponte');if(ponte){const s=[...ponte.querySelectorAll('.sub')].find(x=>/De onde vem/.test(x.textContent));
    const partes=[lk(brl(P.lanc),`V923.lanc('${id}',null,'saida')`,'abrir em Lançamentos, filtrado nesta obra')+` de ${n1(P.lancN)} lançamento(s) de saída`,
      P.equip?brl(P.equip)+` de equipamento que o Estoque mandou (${n1(P.equipN)} un., custo de compra)`:'',
      P.mo?lk(brl(P.mo),`V303.abrir('${id}','dias')`,'ver os dias')+` de diárias reais (${n1(P.moDias)} × custo da diária da Base)`:'',
      P.prj||P.prjHoras?lk(brl(P.prj),`V303.abrir('${id}','prj')`,'ver as horas')+` de horas de projeto (${n1(P.prjHoras)} h)`:'',
      P.garantia?lk(brl(P.garantia),`V303.abrir('${id}','gar')`,'ver as OS')+' de Pós-venda em garantia':''].filter(Boolean);
    const html=`<span id="v303_partes" data-total="${P.total}">De onde vem o gasto ${brl(P.total)}: ${partes.join(' + ')} ${Math.abs(P.total-d.gasto)<0.01?'<span style="color:#198754">✓</span>':''}${P.viaEstoque?` <span class="d-block">${brl(P.viaEstoque)} de compras por pedido pagas (${n1(P.viaEstoqueN)}) não entram de novo: o custo do equipamento chega pela saída do Estoque — a mesma regra da DRE.</span>`:''}</span>`;
    if(s)s.innerHTML=html;else ponte.insertAdjacentHTML('beforeend',`<div class="sub" style="font-size:12.5px">${html}</div>`)}
  /* linhas novas das Despesas: clique abre o registro certo */
  c.querySelectorAll('#v923_desp_tbl tr[data-cdc^="v303-"]').forEach(tr=>{const tipo=tr.getAttribute('data-cdc').slice(5);const a=tr.querySelector('a');if(a)a.setAttribute('onclick',`V303.abrir('${id}','${tipo}')`);const s=tr.querySelector('.sub');
    if(s)s.textContent=tipo==='prj'?`${n1(P.prjHoras)} h × ${brl(P.prjValorHora)} por hora (Base)`:tipo==='gar'?`${n1(P.garantiaN)} OS de garantia fechada(s) — custo da empresa`:`${n1(P.moDias)} diária(s) × custo da diária (Base)`});
  /* Dinheiro: pago × gasto, com a ponte exata */
  const din=c.querySelector('#v923_din');if(din){const subs=[...din.querySelectorAll(':scope > .sub')];const last=subs[subs.length-1];const pago=r2(d.din&&d.din.pago||0);
    /* o Pago vem de FST (Lançamentos + títulos do sistema pagos): separa o que é compra por pedido (custo na saída do Estoque) e os outros títulos */
    const FL=(T_(()=>FST.lancamentos,[])||[]).filter(l=>l&&l.obra_id===oid&&l.tipo==='saida');const I=indice();
    const der=FL.filter(l=>/^erp:/.test(String(l.id||'')));   /* títulos do sistema pagos (derivados, não estão em S.db.fin.lancamentos) */
    const pedErp=r2(der.filter(l=>I.ped.has(l.erp)).reduce((a,l)=>a+(+l.valor||0),0));
    const outErp=r2(der.filter(l=>!I.ped.has(l.erp)).reduce((a,l)=>a+(+l.valor||0),0));
    const ped=r2(P.viaEstoque+pedErp);const resto=r2(pago-P.lanc-ped-outErp);
    const txt=`Gasto ${brl(d.gasto)} = pago ${brl(pago)}${ped?` − ${brl(ped)} de compras por pedido pagas (o custo do equipamento entra na saída do Estoque)`:''}${outErp?` − ${brl(outErp)} de outros títulos do sistema pagos (comissões e afins — caixa, não custo lançado na obra)`:''}${Math.abs(resto)>0.004?(resto>0?` − ${brl(resto)}`:` + ${brl(-resto)}`)+' de outros movimentos fora do custo':''}${P.equip?` + ${brl(P.equip)} de equipamento do Estoque`:''}${P.mo?` + ${brl(P.mo)} de diárias reais`:''}${P.prj?` + ${brl(P.prj)} de horas de projeto`:''}${P.garantia?` + ${brl(P.garantia)} de garantia`:''} ${Math.abs(pago-ped-outErp-resto+P.equip+P.mo+P.prj+P.garantia-d.gasto)<0.01?'<span class="pos">✓</span>':''}`;
    if(last&&/Gasto|Pago/.test(last.textContent))last.innerHTML=txt;else din.insertAdjacentHTML('beforeend',`<div class="sub mt-1" style="font-size:12.5px">${txt}</div>`)}
  /* o cartão das diárias, logo depois da tabela vendido × gasto */
  const card=V.cartao(d.o,'fin');const ref=c.querySelector('#v923_tab')||c.querySelector('#v923_tiles');
  if(card&&ref)ref.insertAdjacentHTML('afterend',card);
  return t.innerHTML}

/* ───────── C#1 · C#11 · Projetos: a obra vendida sem linha no Painel usa os próprios entregáveis ───────── */
const temLinha=o=>!!(o&&o._v161&&o._v161.quando&&o.linhaPlanilha&&!o.semLinhaMestra);   /* o mesmo teste do v161 */
const vivo=o=>!!o&&!temLinha(o)&&Array.isArray(o.entregaveis)&&V.vendidas(o).length>0;
V.vivo=vivo;
const DONE=s=>s==='Aprovado'||s==='Concluído',ELAB=s=>s==='Em elaboração'||s==='Em andamento'||s==='Enviado'||s==='Revisão',AGU=s=>s==='Aguardando projeto arq.',SEMST=s=>!s||s==='Sem informação';
const atrasadoE=e=>e.prazo&&e.prazo<hoje()&&!DONE(e.status)&&e.status!=='Enviado'&&e.status!=='N/A';
const sitO=o=>T_(()=>C().situacao(o),o.situacao||'');
const emAnd=()=>(S.db.obras||[]).filter(o=>o&&!o.merged_into&&!o.inativo&&o.ativo!==false&&sitO(o)==='Em andamento'&&!o.prospeccao);
function ligaProjetos(){const P=window.V161P;if(!P||typeof P.estado!=='function'||P.__v303)return;P.__v303=true;
  const _e=P.estado;P.estado=o=>{const r=_e(o);if(!r||r.k!=='semlinha'||!vivo(o))return r;
    const arqNao=(o.arquivosRecebidos||[]).some(a=>a&&norm(a.nome)==='arquitetura'&&a.recebido==='Não recebido');
    r.k=!r.total?'vazio':r.prontos===r.total?'pronto':r.atrasados?'atrasado':r.andamento?'andamento':(r.prox&&AGU(r.prox.status))||arqNao?'aguardando':'semstatus';r.vivo=true;return r};
  const _p=P.pendentes;P.pendentes=obras=>{const out=_p(obras)||[];(obras||emAnd()).filter(vivo).forEach(o=>(o.entregaveis||[]).forEach(e=>{if(e&&(ELAB(e.status)&&e.status!=='Enviado'||AGU(e.status)))out.push({o,e})}));return out};
  const _s=P.semStatus;if(typeof _s==='function')P.semStatus=obras=>{let n=_s(obras)||0;(obras||emAnd()).filter(vivo).forEach(o=>(o.entregaveis||[]).forEach(e=>{if(e&&SEMST(e.status))n++}));return n};
  const _r=P.resumo;P.resumo=()=>{const r=_r();if(!r||!r.ea)return r;const vv=r.ea.filter(vivo);
    vv.forEach(o=>(o.entregaveis||[]).forEach(e=>{if(!e||e.status==='N/A')return;const x={o,e};r.ents.push(x);if(ELAB(e.status))r.elab.push(x);if(AGU(e.status))r.agu.push(x);if(SEMST(e.status))r.semst.push(x);if(DONE(e.status))r.prontos.push(x);if(atrasadoE(e))r.atr.push(x);
      if(DONE(e.status)&&String(e.enviado||'').slice(0,7)===r.mes)r.aprovMes.push(x)}));
    r.vivos=vv.length;return r}}
ligaProjetos();

/* ───────── C#8 · C#1 · C#9 · o Vendido ───────── */
const invDaProposta=p=>{const L=T_(()=>(S.db.locais||[]).filter(l=>l&&l.nivel===1&&!l.inativo).map(l=>l.sigla),[]);const f=norm(p&&p.filial);if(!f)return undefined;
  return L.find(s=>norm(s)===f)||L.find(s=>new RegExp('\\b'+norm(s)+'\\b').test(f))||undefined};
V.entregaveisPendentes=function(o,motivo){if(!o)return false;const es=o.entregaveis;
  if(Array.isArray(es)&&es.length&&es.some(e=>e&&e.status&&e.status!=='N/A'))return false;   /* já tem trabalho: não mexe */
  const nomes=T_(()=>C().ENTREGAVEIS,[])||[];if(nomes.length!==12)return false;
  const antes=Array.isArray(es)?es:[];
  o.entregaveis=nomes.map(n=>{const a=antes.find(x=>x&&x.nome===n)||{};return Object.assign({},a,{nome:n,status:'Aguardando projeto arq.',rev:a.rev||'',enviado:a.enviado||''})});
  o.entregaveisDesde={data:hoje(),motivo:motivo||'vendida',regra:'v303: obra vendida → os 12 entregáveis abrem como pendentes (aguardando projeto arq.)'};
  return true};
function aplicaCronograma(oid){const O=T_(()=>C().ope,null);if(!O||typeof O.aplicarPadrao!=='function')return 0;
  const tem=T_(()=>C().atividadesDa(oid).length,0);if(tem)return 0;
  /* sem o run() da tela (ele grava, mostra aviso e redesenha): o Vendido que chamou já faz isso uma vez */
  const r0=window.run;let n=0;try{window.run=fn=>fn();O.aplicarPadrao(oid);n=T_(()=>C().atividadesDa(oid).length,0)}finally{window.run=r0}
  return n}
V.aplicaCronograma=aplicaCronograma;
function ligaVendido(){if(typeof A!=='object'||typeof A.vendido!=='function'||A.vendido.__v303)return;const _v=A.vendido;
  const w=function(pr){const p=T_(()=>get('propostas',pr),null);let criada=null,nomeObra='';
    if(p&&p.estado==='aprovada_cliente'&&!ehFocal(p)&&!(p.obra_id&&T_(()=>get('obras',p.obra_id),null))){
      const c=T_(()=>get('clientes',p.cliente_id),null);
      if(!c)throw new RuleError(`A ${p.numero||'proposta'} não tem cliente cadastrado — sem cliente não há obra, e sem obra a venda não chega à Operação, aos Projetos nem ao Financeiro. Escolha o cliente da proposta e marque Vendido de novo.`);
      nomeObra=`${c.nome||c.sigla||'Cliente'} — Proposta ${p.numero||p.id}`;
      criada=A.novaObra(c.id,nomeObra,c.endereco||'',invDaProposta(p));
      const pp=get('propostas',pr);pp.obra_id=criada;put('propostas',pp,'obra criada no Vendido: '+nomeObra);
      T_(()=>log('obras',criada,'obra criada no Vendido (v303) — a proposta '+(p.numero||p.id)+' não tinha obra',null,nomeObra))}
    let r;
    try{r=_v.apply(this,arguments)}
    catch(e){if(criada){/* o Vendido não passou: a obra criada agora sai, e a proposta volta como estava */
        const pp=T_(()=>get('propostas',pr),null);if(pp&&pp.obra_id===criada)delete pp.obra_id;
        const i=(S.db.obras||[]).findIndex(o=>o.id===criada);if(i>=0)S.db.obras.splice(i,1)}
      throw e}
    T_(()=>{const pp=get('propostas',pr);if(!pp||ehFocal(pp)||!pp.obra_id)return;const o=get('obras',pp.obra_id);if(!o)return;const msgs=[];
      if(criada)msgs.push('Obra: criada no Vendido — '+nomeObra+' (a proposta não tinha obra)');
      if(V.entregaveisPendentes(o,'vendida '+(pp.numero||''))){put('obras',o,'vendido → 12 entregáveis pendentes');msgs.push('Projetos: 12 entregáveis abertos como pendentes (aguardando projeto arq.)')}
      const n=aplicaCronograma(o.id);if(n)msgs.push('Operação: cronograma padrão TAAG aplicado ('+n+' atividades)');
      IX=null;if(Array.isArray(r))msgs.forEach(m=>r.push(m))});
    return r};
  Object.keys(_v).forEach(k=>{try{w[k]=_v[k]}catch(e){}});w.__v303=true;A.vendido=w}
ligaVendido();

/* ───────── C#12 · a entrega técnica conclui "vendida" e "em_obra" ───────── */
function ligaET(){if(typeof A!=='object'||typeof A.entregaTecnica!=='function'||A.entregaTecnica.__v303)return;const _et=A.entregaTecnica;
  const w=function(oid){const vend=(S.db.propostas||[]).filter(p=>p&&p.obra_id===oid&&p.estado==='vendida').map(p=>p.id);
    const r=_et.apply(this,arguments);
    vend.forEach(id=>{const p=T_(()=>get('propostas',id),null);if(p&&p.estado==='vendida')put('propostas',{...p,estado:'concluida'},'concluída (entrega técnica)')});
    return r};
  Object.keys(_et).forEach(k=>{try{w[k]=_et[k]}catch(e){}});w.__v303=true;A.entregaTecnica=w}
ligaET();

/* ───────── C#7 · consignado/patrimônio nunca fica numa proposta (também no Modo treino) ───────── */
const NV={consignado:'consignado',patrimonio:'patrimonio'};
const SAIU=/^(entregue|baixado|em_obra|instalado|vendido|saida|assistencia|manutencao|devolvido)$/;
function solta(u,quando){if(!u||!NV[u.natureza]||!u.proposta_id)return null;
  if(SAIU.test(String(u.estado||'')))return null;   /* já saiu para o cliente: histórico real, não se reescreve */
  const pid=u.proposta_id;const p=T_(()=>get('propostas',pid),null);const de=u.estado;
  (u.hist=u.hist||[]).push({em:hoje(),por:'v303',tipo:'ajuste',titulo:`Retirada da proposta ${(p&&p.numero)||pid}: ${u.natureza==='consignado'?'consignado é de terceiro':'patrimônio é da empresa'} — não se vende (a proposta volta a ter a demanda a comprar)`,de:de+' · '+pid,para:NV[u.natureza]});
  u.proposta_id=null;u.estado=NV[u.natureza];
  const db=S.db;const L=db._v303_consig=Array.isArray(db._v303_consig)?db._v303_consig:[];
  L.push({unidade:u.id,produto_id:u.produto_id||'',serie:u.serie||'',natureza:u.natureza,proposta_id:pid,numero:(p&&p.numero)||'',estado_antes:de,em:new Date().toISOString(),quando:quando||''});
  return pid}
V.soltaConsignados=function(quando){const db=S.db;if(!db||!Array.isArray(db.unidades))return {n:0,propostas:[]};const ps=new Set();let n=0;
  db.unidades.forEach(u=>{const pid=solta(u,quando);if(pid){n++;ps.add(pid)}});
  const props=[...ps].map(pid=>({pid,numero:T_(()=>get('propostas',pid).numero,''),demanda:T_(()=>{const q=Q.porProposta(pid);return {falta:q.falta,rsv:q.rsv,ag:q.ag}},null)}));
  if(n){IX=null;window.__finVer=(window.__finVer||0)+1;T_(()=>log('unidades','v303',`Consignado/patrimônio retirado de proposta: ${n} unidade(s) em ${props.length} proposta(s) — a demanda voltou a "a comprar"`))}
  return {n,propostas:props}};
(function liga(k){const p0=window.put,s0=window.save;if(typeof p0!=='function'||typeof s0!=='function'){if(k<60)setTimeout(()=>liga(k+1),500);return}
  if(!p0.__v303){const P=function(t,row){if(t==='unidades')T_(()=>solta(row,'gravação'));return p0.apply(this,arguments)};Object.keys(p0).forEach(x=>{try{P[x]=p0[x]}catch(e){}});P.__v303=true;window.put=P}
  if(!s0.__v303){const G=function(){T_(()=>{if(S.db&&Array.isArray(S.db.unidades)&&S.db.unidades.some(u=>u&&NV[u.natureza]&&u.proposta_id&&!SAIU.test(String(u.estado||''))))V.soltaConsignados('gravação')});return s0.apply(this,arguments)};Object.keys(s0).forEach(x=>{try{G[x]=s0[x]}catch(e){}});G.__v303=true;window.save=G}})(0);
function varre(){try{if(window.NUVEM_CONFIG&&window.NUVEM_CONFIG.somenteLeitura)return;const r=V.soltaConsignados('abertura');if(r.n){T_(()=>save());T_(()=>renderMain())}}catch(e){console.error('v303 consignado',e)}}
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(varre,2600);
else if(window.__v172pronto)setTimeout(varre,900);
else window.addEventListener('v172-pronta',()=>setTimeout(varre,900),{once:true});

/* ───────── instalação: agora, depois dos embrulhos por temporizador (v161d, v923) e a cada desenho ───────── */
function tudo(){T_(()=>ligaObraRow());T_(()=>ligaDados());T_(()=>ligaProjetos());T_(()=>ligaVendido());T_(()=>ligaET());T_(()=>telas())}
tudo();setTimeout(tudo,0);setTimeout(tudo,1500);setTimeout(tudo,6500);
try{const _rm=window.renderMain;if(typeof _rm==='function'&&!_rm.__v303){const w=function(){tudo();return _rm.apply(this,arguments)};Object.keys(_rm).forEach(k=>{try{w[k]=_rm[k]}catch(e){}});w.__v303=true;window.renderMain=w}}catch(e){}
})();
