/* v338 · A DRE CONTA QUANDO ACONTECE (20/12/2026 — Bruno)
   "O treino e o ERP mostram a mesma coisa." Escolha dele (20/12): a DRE entra QUANDO ACONTECE —
   receita conforme a obra avança, equipamento quando sai do estoque, diárias no dia trabalhado; o caixa fica no Fluxo de caixa.
   Antes: a DRE do Financeiro (v248) somava o equipamento que saiu e o hotel/Uber, mas a venda só quando o cliente pagava e as
   diárias nunca. No treino: Obra 1001 entregue, R$ 100.000,00 vendidos → DRE −R$ 45.018,80, enquanto o Resultado por obra
   dizia +R$ 43.577,50. Dois relógios na mesma tela.
   Agora, para as obras VENDIDAS NO SYSTAAG (proposta vendida no Comercial, não as históricas da planilha):
     · Receita bruta  += receita reconhecida pelo avanço da obra no mês (a mesma do Resultado por obra);
                       o recebimento do cliente dessas obras sai da receita (é caixa — já foi reconhecido).
     · Técnicos (diárias) += as diárias da obra no dia em que foram apontadas (o mesmo custo do Resultado por obra).
     · Equipamento (saída do estoque) e viagens (lançamentos da obra) já entravam quando acontecem.
   Assim, mês a mês: margem das obras na DRE = Σ lucro real das obras do Resultado por obra (as linhas fecham).
   As obras históricas (planilha) continuam como estavam: receita quando recebida. Fora da tela da DRE nada muda. */
(function(){
'use strict';
if(window.__v338dre)return; window.__v338dre=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const ym=d=>String(d||'').slice(0,7);
const hojeYM=()=>T_(()=>today().slice(0,7),new Date().toISOString().slice(0,7));
const V=window.V338DRE={};

/* obras vendidas no SYSTAAG (não as históricas da planilha) */
V.obras=()=>{ const ids=new Set(); T_(()=>FN.vendidas().forEach(p=>{ if(p&&p.obra_id&&!(p.fin&&p.fin.historico))ids.add(p.obra_id); }));
  return [...ids].map(id=>T_(()=>get('obras',id),null)).filter(Boolean); };
const uniDe=o=>T_(()=>FX1.unidadeDaObra(o),'')||'TAAG';
const fimDe=o=>o.finalizada_em||T_(()=>o.entrega.realizada,'')||'';

/* a receita feita até hoje = Σ (valor de cada proposta vendida × avanço dela) — FX1.propostasDaObra, a regra da DRE.
   (O Resultado por obra mostra o contrato cheio enquanto a obra anda — decisão de 05/11; a DRE conta só o que já foi feito.) */
V.recHoje=(o,r)=>r2(T_(()=>FX1.propostasDaObra(o).reduce((a,x)=>a+(+x.receitaR||0),0),0));
V.avanco=o=>T_(()=>FN.avanco(o),0);
/* receita reconhecida acumulada até o fim do mês m. O mês corrente lê o avanço de hoje e fica guardado (o histórico do avanço). */
V.recAcum=(o,m,r)=>{ const F=S.db.fin=S.db.fin||{}; const L=F.rec_avanco=F.rec_avanco||{}; const h=L[o.id]=L[o.id]||{};
  const agora=hojeYM(), rec=V.recHoje(o,r);
  if(h[agora]!==rec)h[agora]=rec;
  const fim=ym(fimDe(o));
  if(m>=agora)return rec;
  if(fim&&m>=fim&&String(o.situacao||'').match(/conclu/i))return rec;
  const ks=Object.keys(h).filter(k=>k<=m).sort(); return ks.length?h[ks[ks.length-1]]:0; };
const prev=m=>{ const [y,mm]=m.split('-').map(Number); const d=new Date(y,mm-2,1); return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0'); };

/* diárias da obra com data: cada apontamento no dia dele; o que não foi apontado entra no mês da entrega (ou no mês corrente) */
V.diarias=(o,r)=>{ const dias=T_(()=>FN.diasReal(o),{})||{}; const tot=Object.values(dias).reduce((a,v)=>a+(+v||0),0); const moR=+r.moR||0; if(!(tot>0)||!(moR>0))return [];
  const un=moR/tot; const out=[]; let ap=0;
  (S.db.apontamentos||[]).forEach(a=>{ if(a.obra_id!==o.id)return; const n=+a.dias||0; if(!(n>0))return; ap+=n; out.push({d:a.data,v:r2(n*un),n,quem:a.tecnico||''}); });
  const resto=tot-ap; if(resto>0.001)out.push({d:fimDe(o)||T_(()=>today(),''),v:r2(resto*un),n:resto,quem:'sem apontamento'});
  const soma=r2(out.reduce((a,x)=>a+x.v,0)); if(out.length&&Math.abs(soma-moR)>0.001)out[out.length-1].v=r2(out[out.length-1].v+(moR-soma));
  return out; };

/* as peças do mês m (e unidade) que vêm das obras */
V.mes=(m,uni)=>{ const rows=[]; let rec=0,dia=0;
  V.obras().forEach(o=>{ if(uni&&uniDe(o)!==uni)return; const r=T_(()=>FN.obra(o),null); if(!r)return;
    const rv=r2(V.recAcum(o,m,r)-V.recAcum(o,prev(m),r)); const dv=r2(V.diarias(o,r).filter(x=>ym(x.d)===m).reduce((a,x)=>a+x.v,0));
    if(rv||dv){ rows.push({o,rec:rv,dia:dv}); rec+=rv; dia+=dv; } });
  return {rows,rec:r2(rec),dia:r2(dia)}; };

/* recebimentos (entradas de receita) ligados a essas obras: são caixa, não receita de novo */
V.ids=null;
const sysIds=()=>new Set(V.obras().map(o=>o.id));
const ehRecSys=(p,ids)=>{ const l=p.l||{}; const oid=l.obra_id||T_(()=>{ const pr=l.proposta_id&&get('propostas',l.proposta_id); return pr&&pr.obra_id; },''); return p.tipo==='entrada'&&oid&&ids.has(oid); };

/* 1 · a DRE do Financeiro (a função de base que FS.dre usa na tela) */
T_(()=>{ const f=FS.__dreReal; if(typeof f!=='function'||f.__v338)return;
  const w=function(m,uni){ const d=f.apply(this,arguments); if(!d||!window.V914)return d;
    const ids=sysIds(); let fora=0;
    T_(()=>V914.pecas(m,uni||'').forEach(p=>{ if((V914.linhaBase||V914.linha)(p)==='receita'&&ehRecSys(p,ids))fora+=+p.valor||0; }));
    const X=V.mes(m,uni||'');
    d.receita=r2(d.receita-fora+X.rec); d.tecnicos=r2(d.tecnicos+X.dia);
    d.v338={recObras:X.rec,diaObras:X.dia,recebidoFora:r2(fora),n:X.rows.length};
    d.recLiq=r2(d.receita-d.deducoes); d.diretos=r2(d.tecnicos+d.viagens+d.terceiros); d.variaveis=r2(d.comissao+d.rt);
    d.mc=r2(d.recLiq-d.cmv-d.diretos-d.variaveis); d.mcPct=d.receita?d.mc/d.receita:0; d.ebitda=r2(d.mc-d.fixas); d.res=r2(d.ebitda-d.financeiro);
    return d; };
  w.__v338=true; FS.__dreReal=w; });

/* 2 · clicar no número da DRE: a lista de lançamentos sem os recebimentos dessas obras + o que veio das obras, com a porta */
T_(()=>{ const c=V914.compor; if(typeof c!=='function'||c.__v338)return;
  const w=function(m,uni,keys){ const out=c.apply(this,arguments); const ks=new Set(keys);
    if(ks.has('receita')){ const ids=sysIds(); const tira=new Set(); let v=0;
      V914.pecas(m,uni||'').forEach(p=>{ if((V914.linha)(p)==='receita'&&ehRecSys(p,ids)&&p.l&&p.l.id){ tira.add(p.l.id); v+=+p.valor||0; } });
      if(tira.size){ out.ids=out.ids.filter(i=>!tira.has(i)); out.tot=r2(out.tot-v); } }
    const X=V.mes(m,uni||''); out.v338={rec:ks.has('receita')?X.rec:0,dia:ks.has('tecnicos')?X.dia:0,multi:keys.length>1}; V.ultimo=out.v338; return out; };
  w.__v338=true; V914.compor=w; });
const _dre=window.V914&&V914.dre; if(typeof _dre==='function'&&!_dre.__v338){ const w=function(){ V.ultimo=null; const r=_dre.apply(this,arguments); T_(()=>{ if(LX.f.idsInfo&&V.ultimo){ LX.f.idsInfo.v338=V.ultimo; } }); T_(()=>renderMain()); return r; }; w.__v338=true; V914.dre=w; }

/* 3 · na tela: a linha que mostra de onde vem cada parte (DRE e lista aberta pela DRE) */
const poe=()=>T_(()=>{ const k=T_(()=>route().k,''); const main=document.getElementById('main'); if(!main)return;
  if(k==='finlanc'){ const I=T_(()=>LX.f.idsInfo,null); const box=main.querySelector('#v914ids'); if(!box||!I||!I.v338)return; if(box.querySelector('.v338'))return; const x=I.v338; if(!(x.rec||x.dia))return;
    const d=document.createElement('div'); d.className='sub mt-1 v338'; d.id='v338ids';
    d.innerHTML=`+ ${x.rec?`<b>${R(x.rec)}</b> de receita pelo avanço das obras vendidas no SYSTAAG`:''}${x.rec&&x.dia?' + ':''}${x.dia?`<b>${R(x.dia)}</b> de diárias apontadas nas obras`:''} (não são lançamentos — <a href="#/fobras">ver no Resultado por obra</a>). Os recebimentos dessas obras são caixa: estão no Fluxo de caixa, não de novo na receita.`;
    (box.querySelector('div')||box).appendChild(d); return; }
  if(k!=='dre'||main.querySelector('#v338dre'))return;
  const on=[...main.querySelectorAll('button.on')]; const mm=on.map(b=>/dreSet\('m','([^']+)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean); const uu=on.map(b=>/dreSet\('u','([^']*)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean);
  const m=mm?mm[1]:hojeYM(), uni=uu?uu[1]:''; const X=V.mes(m,uni); if(!X.rows.length)return;
  const fl=T_(()=>{ const was=window.__DRE_REAL; window.__DRE_REAL=true; try{ return FS.dre(m,uni); }finally{ window.__DRE_REAL=was; } },null);
  const cmv=T_(()=>V913.saidas().filter(x=>ym(x.data)===m&&X.rows.some(r=>r.o.id===x.obra_id)).reduce((a,x)=>a+x.custo,0),0);
  const via=T_(()=>V914.pecas(m,uni).filter(p=>{ const kk=V914.linha(p); return kk==='viagens'&&p.l&&X.rows.some(r=>r.o.id===p.l.obra_id); }).reduce((a,p)=>a+(p.tipo==='entrada'?-p.valor:+p.valor),0),0);
  const marg=r2(X.rec-cmv-X.dia-via);
  const c=document.createElement('div'); c.className='card p-3 mb-3'; c.id='v338dre'; c.dataset.rec=X.rec; c.dataset.dia=X.dia; c.dataset.marg=marg;
  const ctr=r2(X.rows.reduce((a,x)=>a+T_(()=>FS.obraRow(x.o).contratado,0),0)); const feito=r2(X.rows.reduce((a,x)=>a+V.recHoje(x.o,T_(()=>FN.obra(x.o),{})),0));
  c.innerHTML=`<div style="font-size:13px"><b>As obras vendidas no SYSTAAG entram quando acontecem</b> — receita conforme a obra avança, equipamento quando sai do estoque, diárias no dia trabalhado.<br>
    ${ctr!==feito?`Contratado ${R(ctr)} (o <a href="#/fobras">Resultado por obra</a> mostra o contrato cheio) × avanço = <b>${R(feito)}</b> já feito até hoje; o resto entra na DRE conforme a obra avançar.<br>`:''}
    ${X.rows.length} obra(s) neste mês: receita pelo avanço <b>${R(X.rec)}</b> − equipamento que saiu do estoque <b>${R(cmv)}</b> − diárias apontadas <b>${R(X.dia)}</b> − viagens da obra <b>${R(via)}</b> = <b>${R(marg)}</b>.
    <span class="sub">O que o cliente já pagou dessas obras está no Fluxo de caixa (é dinheiro entrando, não receita de novo).</span></div>`;
  const hd=main.querySelector('h1,h2,h3,h4'); let t=hd; while(t&&t.parentElement&&t.parentElement!==main)t=t.parentElement; if(t)t.after(c); else main.prepend(c); });
T_(()=>{ const rm=window.renderMain; if(typeof rm!=='function'||rm.__v338)return; const w=function(){ const r=rm.apply(this,arguments); poe(); setTimeout(poe,250); return r; }; Object.keys(rm).forEach(k=>{try{w[k]=rm[k]}catch(e){}}); w.__v338=true; window.renderMain=w; });
window.addEventListener('hashchange',()=>setTimeout(poe,300));
})();
