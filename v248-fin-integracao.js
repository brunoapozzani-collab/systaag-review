/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v913) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v913 · AS TELAS DO FINANCEIRO CONVERSAM PELOS CÓDIGOS (21/11/2026, pedido do Bruno)
   · DRE: todo mês (inclusive o corrente) sai dos lançamentos, pela linha do plano de contas de cada código.
   · Equipamento (201.1 / 201.9): a compra vai para o estoque; o custo entra na DRE (CMV) no mês em que o Estoque
     dá saída para a obra, a custo de compra, na unidade da venda. O Resultado por obra usa a mesma saída.
   · Impostos, Comissões e Folha mostram o que foi pago pelos códigos 102 / 203 / 202·301·50x, mês a mês, clicável. */
(function(){
'use strict';
if(window.__v913)return; window.__v913=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const mLb=m=>MES[+m.slice(5,7)-1]+'/'+m.slice(2,4);
const hojeYM=()=>T_(()=>today().slice(0,7),new Date().toISOString().slice(0,7));
const ultimos=n=>{ const [y,mm]=hojeYM().split('-').map(Number); const out=[]; for(let i=n-1;i>=0;i--){ const d=new Date(y,mm-1-i,1); out.push(d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')); } return out; };
const V=window.V913={};
/* ── custo de uma unidade que saiu: preço de compra; sem ele, custo de catálogo ── */
V.custoUnit=u=>{ const c=+u.custo||0; if(c>0)return {v:c*(u.metros_ini?(+u.metros||+u.metros_ini||1):1),fonte:'compra'}; const p=T_(()=>get('produtos',u.produto_id),null); return {v:+(p&&p.custo)||0,fonte:'catálogo'}; };
/* ── saídas do estoque para obra, com data, proposta, unidade de negócio e custo ── */
V.saidas=()=>{ const out=[]; const vistos=new Set();
  T_(()=>(S.db.saidas||[]).forEach(s=>{ if(!s||s.tipo==='baixa'||!s.proposta_id)return; (s.unidade_ids||[]).forEach(id=>{ const u=get('unidades',id); if(!u||vistos.has(id))return; vistos.add(id); out.push({u,data:s.data,proposta_id:s.proposta_id}); }); }));
  T_(()=>S.db.unidades.forEach(u=>{ if(u.estado!=='entregue'||!u.proposta_id||vistos.has(u.id))return; const h=(u.hist||[]).slice().reverse().find(x=>/sa[ií]da|entreg|despach/i.test((x.tipo||'')+' '+(x.titulo||''))); vistos.add(u.id); out.push({u,data:(h&&h.em)||u.entrada,proposta_id:u.proposta_id}); }));
  return out.map(x=>{ const p=T_(()=>get('propostas',x.proposta_id),null); const c=V.custoUnit(x.u); return {...x,p,obra_id:p&&p.obra_id,unidade:T_(()=>FX1.unidadeDaProposta(p),'TAAG')||'TAAG',custo:r2(c.v),fonte:c.fonte}; }); };
V.cmvEstoque=(m,uni)=>{ let v=0,n=0; V.saidas().forEach(x=>{ if(String(x.data||'').slice(0,7)!==m)return; if(uni&&x.unidade!==uni)return; v+=x.custo; n++; }); return {v:r2(v),n}; };
/* ── v248 · A DRE DO FINANCEIRO SAI DOS LANÇAMENTOS EM TODO MÊS, INCLUSIVE O ATUAL (a regra do cabeçalho deste arquivo) ──
   A função antiga calculava o mês atual pelo MODELO (propostas confirmadas × avanço físico + orçamento fixo dos Parâmetros):
   a tela mostrava R$ 100.000,00 de receita e o clique abria R$ 65.000,00 de lançamentos — o número e a lista não diziam
   a mesma coisa. Agora, na tela da DRE do Financeiro (window.__DRE_REAL ligado enquanto ela é desenhada — v248-fin-dre-registros.js),
   todo mês é a soma das MESMAS peças que o clique abre (V914.pecas, pela regra V914.linhaBase): o número e a lista batem
   por construção. A chamada entra pela função de base do index.html (FS.__dreReal), então os embrulhos de cima continuam valendo.
   O modelo continua existindo, com o nome dele: FS.dreModelo (a coluna "Gerencial" do quadro Realizado × Gerencial).
   Fora da tela da DRE do Financeiro (Início, Diretoria, Pós-venda…) FS.dre responde como sempre respondeu. */
T_(()=>{ if(typeof FS!=='object'||typeof FS.dre!=='function'||FS.__dreReal)return;
  FS.__dreReal=(m,uni)=>{ if(!window.V914||!/^\d{4}-\d{2}$/.test(String(m||'')))return null; const [a,b]=FinCore.monthRange(+m.slice(0,4),+m.slice(5,7));
    const L={receita:0,deducoes:0,cmv:0,tecnicos:0,viagens:0,terceiros:0,comissao:0,rt:0,fixas:0,financeiro:0};
    const lin=V914.linhaBase||V914.linha;
    V914.pecas(m,uni||'').forEach(p=>{ const k=lin(p); if(!k||!(k in L))return; const sv=p.tipo==='entrada'?+p.valor:-(+p.valor); L[k]+=(k==='receita'?sv:-sv); });
    Object.keys(L).forEach(k=>L[k]=r2(L[k])); L.fonte='lançamentos';
    const recLiq=r2(L.receita-L.deducoes), diretos=r2(L.tecnicos+L.viagens+L.terceiros), variaveis=r2(L.comissao+L.rt), mc=r2(recLiq-L.cmv-diretos-variaveis), ebitda=r2(mc-L.fixas), res=r2(ebitda-L.financeiro);
    return {...L,recLiq,diretos,variaveis,mc,mcPct:L.receita?mc/L.receita:0,ebitda,res,a,b}; };
  const f=FS.dre; /* a função como estava ao chegar aqui (antes dos acréscimos v913/v915/v916): o modelo puro */
  /* comissão e RT: no mês atual uma camada antiga (v123-commission) troca as duas linhas pelo COMPROMETIDO das vendas (competência).
     Na DRE dos lançamentos valem só as comissões e RT lançadas (códigos 203) — as mesmas que o clique abre. */
  const w=function(m,uni){ const d=f.apply(this,arguments); if(!window.__DRE_REAL||!d||typeof d!=='object')return d;
    T_(()=>{ const b=FS.__dreReal(m,uni); if(!b||(d.comissao===b.comissao&&d.rt===b.rt))return;
      d.comissao=b.comissao; d.rt=b.rt; d.variaveis=r2(b.comissao+b.rt); d.mc=r2((+d.recLiq||0)-(+d.cmv||0)-(+d.diretos||0)-d.variaveis); d.mcPct=d.receita?d.mc/d.receita:0; d.ebitda=r2(d.mc-(+d.fixas||0)); d.res=r2(d.ebitda-(+d.financeiro||0)); });
    return d; };
  w.__v248r=true; FS.dre=w;
  FS.dreModelo=function(m,uni){ const was=window.__DRE_REAL; window.__DRE_REAL=false; try{ return f.apply(FS,arguments); }finally{ window.__DRE_REAL=was; } }; });
/* ── DRE: + CMV das saídas do estoque ── */
T_(()=>{ const f=FS.dre; if(!f||f.__v913)return; const w=function(m,uni){ const d=f.apply(this,arguments); if(!d||d.__v913)return d; const k=V.cmvEstoque(m,uni);
    d.cmv_estoque=k.v; d.cmv_estoque_n=k.n; /* v319 (16/12/2026): a saída do Estoque só soma na DRE dos LANÇAMENTOS. No modelo por competência o equipamento da venda já está no CMV (custo da proposta × avanço) — somar a saída de novo dobrava o custo (venda com R$ 45.000,00 de equipamento aparecia com CMV de R$ 90.000,00 para quem lia FS.dre fora da tela DRE). */ if(k.v&&d.fonte==='lançamentos'){ d.cmv=r2((+d.cmv||0)+k.v); if('mc'in d)d.mc=r2(d.mc-k.v); if('ebitda'in d)d.ebitda=r2(d.ebitda-k.v); if('res'in d)d.res=r2(d.res-k.v); if(d.receita)d.mcPct=d.mc/d.receita; }
    d.__v913=true; return d; }; w.__v913=true; FS.dre=w; });
/* ── cartões "pelos códigos" ── */
const famDe=l=>String(l.cdc||'').split('.')[0];
const nomeCod=c=>T_(()=>{ const p=(FST.plano||[]).find(x=>x.code===c); return p?p.nome:''; },'');
V.abrir=(cdc,m)=>{ T_(()=>{ Object.keys(LX.f).forEach(k=>{ if(!['per'].includes(k))LX.f[k]=''; }); LX.f.cdc=cdc; if(m){ const [y,mm]=m.split('-').map(Number); LX.f.ini=m+'-01'; LX.f.fim=m+'-'+String(new Date(y,mm,0).getDate()).padStart(2,'0'); LX.f.per='custom'; } }); location.hash='#/finlanc'; T_(()=>renderMain()); };
V.card=(titulo,fams,porQue,id)=>{ const M=ultimos(6); const L=T_(()=>FST.lancamentos,[]).filter(l=>l.tipo==='saida'&&fams.includes(famDe(l))&&M.includes(String(l.data||'').slice(0,7)));
  const chave=l=>porQue==='fam'?famDe(l):String(l.cdc||'').trim(); const G={}; L.forEach(l=>{ const k=chave(l); const m=String(l.data).slice(0,7); (G[k]=G[k]||{})[m]=(G[k][m]||0)+(+l.valor||0); });
  const ks=Object.keys(G).sort((a,b)=>a.localeCompare(b,'pt',{numeric:true}));
  const tot=m=>ks.reduce((a,k)=>a+(G[k][m]||0),0); const totL=k=>M.reduce((a,m)=>a+(G[k][m]||0),0);
  const cel=(v,c,m)=>v?`<a href="javascript:void 0" onclick="V913.abrir('${c}','${m||''}')">${R(v)}</a>`:'<span class="sub">—</span>';
  const linhas=ks.map(k=>`<tr><td><b>${E(k)}</b> <span class="sub">${E(nomeCod(k)||(window.FAM909||[]).find(x=>x[0]===k)?.[1]||'')}</span></td>${M.map(m=>`<td class="text-end">${cel(G[k][m]||0,k,m)}</td>`).join('')}<td class="text-end"><b>${cel(totL(k),k,'')}</b></td></tr>`).join('');
  return `<div class="card p-3 mb-3" id="${id}"><div class="d-flex justify-content-between align-items-baseline flex-wrap gap-2"><h6 class="mb-0">${__H(titulo)}</h6><span class="sub" style="font-size:12px">pago, pelos códigos ${fams.join(' · ')} nos Lançamentos — clique num valor para ver os lançamentos</span></div>
   <div class="tblwrap mt-2"><table class="tbl"><thead><tr><th>Código</th>${M.map(m=>`<th class="text-end">${mLb(m)}</th>`).join('')}<th class="text-end">6 meses</th></tr></thead><tbody>${linhas||`<tr><td colspan="${M.length+2}" class="sub">Nenhum lançamento com esses códigos nos últimos 6 meses.</td></tr>`}</tbody>
   <tfoot><tr><th>Total</th>${M.map(m=>`<th class="text-end">${R(tot(m))}</th>`).join('')}<th class="text-end">${R(ks.reduce((a,k)=>a+totL(k),0))}</th></tr></tfoot></table></div></div>`; };
function injeta(h,card){ if(typeof h!=='string')return h; return T_(()=>{ const d=__DIV(); d.innerHTML=h; const hd=d.querySelector('h1,h2,h3,h4'); const box=__DIV(); box.innerHTML=card; const c=box.firstElementChild;
  if(hd){ let t=hd; while(t.parentElement&&t.parentElement!==d)t=t.parentElement; t.after(c); } else d.prepend(c); return d.innerHTML; },h); }
const embrulha=(k,fn)=>T_(()=>{ const f=SCREENS[k]; if(!f||f.__v913)return; const w=function(arg){ const h=f.apply(this,arguments); return fn(h,arg); }; w.__v913=true; SCREENS[k]=w; });
/* v248 · Impostos: a tela é do MOTOR FISCAL, que confere se a função dele é a que está no ar (identidade). Embrulhar a tela — como a
   cópia de teste fazia — acendia, em todo o Financeiro, a tarja vermelha "Instalação INCOMPLETA do motor fiscal — não confie em nenhum
   número de imposto" e barrava a apuração. A função da tela fica intacta; o cartão "Impostos pagos" entra DEPOIS do desenho. */
const poeImp=()=>T_(()=>{ if(T_(()=>route().k,'')!=='impostos')return; const m=document.getElementById('main')||document.querySelector('main'); if(!m)return;
  const html=V.card('Impostos pagos',['102'],'cod','v913imp'); const old=m.querySelector('#v913imp');
  if(old){ const box=__DIV(); box.innerHTML=html; if(old.innerHTML!==box.firstElementChild.innerHTML)old.innerHTML=box.firstElementChild.innerHTML; return; }
  const hd=m.querySelector('h1,h2,h3,h4'); const box=__DIV(); box.innerHTML=html; const c=box.firstElementChild;
  if(hd){ let x=hd; while(x.parentElement&&x.parentElement!==m)x=x.parentElement; x.after(c); } else m.prepend(c); });
T_(()=>{ const rm=window.renderMain; if(typeof rm!=='function'||rm.__v913imp)return; const w=function(){ const r=rm.apply(this,arguments); poeImp(); setTimeout(poeImp,200); return r; }; Object.keys(rm).forEach(k=>{try{w[k]=rm[k]}catch(e){}}); w.__v913imp=true; window.renderMain=w; });
window.addEventListener('hashchange',()=>{ setTimeout(poeImp,150); setTimeout(poeImp,600); });
setTimeout(poeImp,800);
embrulha('fcontas',(h,arg)=>arg==='comissoes'?injeta(h,V.card('Comissões e RT pagas',['203'],'cod','v913com')):h);
embrulha('comissoes',h=>injeta(h,V.card('Comissões e RT pagas',['203'],'cod','v913com')));
embrulha('ffolha',h=>injeta(h,V.card('Folha e pró-labore pagos',['202','301','501','502','503','504'],'fam','v913folha')));
/* Resultado por obra: o equipamento que saiu do estoque já é o custo real da obra (FX1.equipReal, a custo de compra);
   a compra 201.1/201.9 não entra na obra (fica "sem obra") — então não conta duas vezes. */
})();
/* DRE: o texto "De onde vem o dado" passa a dizer a regra nova */
(function(){ const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const f=SCREENS.dre; if(!f||f.__v913t)return;
const w=function(){ const h=f.apply(this,arguments); if(typeof h!=='string')return h; return T_(()=>{ const d=__DIV(); d.innerHTML=h;
  const t=[...d.querySelectorAll('h5,h6,b,strong,div')].find(e=>e.childElementCount===0&&/^De onde vem o dado/.test(e.textContent.trim()));
  if(t){ const card=t.closest('.card')||t.parentElement; card.innerHTML=`<h6>De onde vem o dado</h6><ul class="sub" style="font-size:12.5px;padding-left:18px;margin:0">
    <li><b>Todo mês</b> (inclusive o atual, até hoje) sai dos <a href="#/finlanc">Lançamentos</a>: cada código do plano de contas da Thaís cai na sua linha.</li>
    <li><b>Receita</b> = x · Receita · <b>Deduções</b> = impostos 102 sobre venda · <b>Técnicos</b> = 202 · <b>Viagens</b> = 201.4/201.7/201.8 · <b>Terceiros e frete</b> = 201.2/201.3/201.5/201.6 · <b>RT</b> = 203.1 · <b>Comissão</b> = 203.2–203.5 · <b>Fixas</b> = 3xx, 311, 50x · <b>Financeiro</b> = 402 e IRPJ/CSLL.</li>
    <li><b>CMV (equipamentos)</b> = o que o Estoque deu <b>saída para obra</b> no mês, a custo de compra, na unidade da venda. A compra (201.1/201.9) vai para o estoque e não entra aqui.</li>
    <li>Fora da DRE: 401 bens duráveis, 601 empréstimos, 701 distribuição de lucros, transferências.</li></ul>`; }
  return d.innerHTML; },h); }; w.__v913t=true; w.__v913=f.__v913; SCREENS.dre=w; })();
