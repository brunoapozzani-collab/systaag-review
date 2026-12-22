/* =====================================================================================================
   v367 · m² NÃO SE SOMA COM PEÇAS (auditoria completa de 22/12/2026, camada 5 — "o mesmo número em toda tela")

   O que a auditoria achou: o cartão A COMPRAR dizia "3.530" em Obras & Compras, "3.530,04" em Entradas e o motor por
   inventário dizia 3.532; "as propostas ainda pedem 3.564,04". Os ",04" são 50,04 m² de painel acústico (proposta
   200021: 24,03 + 10,25 + 15,76 m²) somados na conta de UNIDADES, junto com peças e bobinas.
   Regra do Bruno: uma contagem nunca mistura medida (metro, m²) com unidade. A v366 já dizia isso dentro da proposta
   ("m² e ml não se somam com peças"); faltava nos totais.

   Agora — UMA regra, nas funções que são donas do número (nenhuma tela faz conta própria):
     · T8()            → vendidas, no cliente, o livre cobre, aguardando e a comprar contam peças e bobinas;
                         o que é vendido em m²/ml fica em T8().area (por unidade de medida), à parte.
     · invDemand(inv)  → o mesmo, por inventário (é o que soma no CANON e na tabela POR INVENTÁRIO).
     · FI.faltaPorDestino() → "un." de cada obra/venda sem os m²; os m² daquela obra ficam em .area.
   As linhas continuam todas no motor (Q.compute) — a cotação do que falta em m² continua saindo (v366) e o custo a
   comprar continua somando tudo (dinheiro soma). Só a CONTAGEM em unidades deixa de levar m².
   O Painel Geral e o cartão de Obras & Compras (v353) mostram os m² ao lado, com nome: "à parte, por medida: 50,04 m²".
   Nenhum dado muda.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v367m2Aparte)return;window.__v367m2Aparte=true;
if(typeof S==='undefined'||!S||!S.db)return;
const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const AREA=/^(m²|m2|m³|m3|ml)$/i;
const R2=v=>Math.round((+v||0)*100)/100;
const N2=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const unidadeDe=pid=>T(()=>{const p=get('produtos',pid);return p&&p.rastreio==='medido'&&AREA.test(String(p.tipo||'').trim())?String(p.tipo).trim().replace(/^m2$/i,'m²').replace(/^m3$/i,'m³'):''},'');
const ehArea=x=>!!(x&&(x.medidaArea||unidadeDe(x.pid)));
const und=x=>String(x.medidaArea||unidadeDe(x.pid)||'m²').replace(/^m2$/i,'m²').replace(/^m3$/i,'m³');

/* o que é vendido por medida de área, somado por unidade de medida: {'m²':{qtd,ent,alo,rsv,ag,falta}} */
function soma(rows){const g={};(rows||[]).forEach(x=>{const u=und(x);const a=g[u]=g[u]||{qtd:0,ent:0,alo:0,rsv:0,ag:0,falta:0,linhas:0};
  ['qtd','ent','alo','rsv','ag','falta'].forEach(k=>{a[k]=R2(a[k]+(+x[k]||0))});a.linhas++});return g}
function texto(g,k){return Object.keys(g||{}).filter(u=>g[u][k]>0).map(u=>N2(g[u][k])+' '+u).join(' + ')}

/* ───── 1 · T8: a contagem em unidades sem os m² ───── */
function ligaT8(){
  if(typeof T8!=='function'||!T8.__v283)return false;      /* espera o T8 que lê as linhas do motor (v283) */
  if(T8.__v367)return true;
  const _t=T8;
  const novo=function(uf,rf){const r=_t.apply(this,arguments);if(uf||!r||!Array.isArray(r.rows))return r;
    try{const ar=r.rows.filter(ehArea);if(!ar.length){r.area=null;return r}
      const pc=r.rows.filter(x=>!ehArea(x));const s=f=>pc.reduce((a,x)=>a+(+f(x)||0),0);
      /* as mesmas contas da v283, só com as linhas que se contam em unidades (recalculado a cada chamada — nunca subtrai duas vezes) */
      r.reservado=s(x=>x.rsv);r.aguardando=s(x=>x.ag);r.acomprar=s(x=>x.falta);r.req=s(x=>x.qtd);r.ent=s(x=>x.ent);
      r.demandaAberta=s(x=>Math.max(0,(+x.qtd||0)-(+x.ent||0)-(+x.alo||0)));
      r.area=soma(ar)}catch(e){console.error('v367 T8',e)}
    return r};
  Object.keys(_t).forEach(k=>{try{novo[k]=_t[k]}catch(e){}});novo.__v367=true;
  try{T8=novo}catch(e){}try{window.T8=novo}catch(e){}
  return true}

/* ───── 2 · invDemand: o mesmo, por inventário (desfaz, para os m², exatamente o que a v161d somou) ───── */
function ligaInv(){
  if(typeof invDemand!=='function'||!invDemand.__v161d)return false;
  if(invDemand.__v367)return true;
  const _id=invDemand;
  const w=function(inv){const d=_id.apply(this,arguments);
    try{if(!d||typeof d!=='object')return d;
      const ar=T(()=>Q.compute().rows,[]).filter(x=>ehArea(x)&&T(()=>invDe(x.pr),'')===inv);if(!ar.length){d.area=null;return d}
      [...new Set(ar.map(x=>x.pid))].forEach(pid=>{const p=T(()=>prodInv(pid,inv),null);if(!p)return;
        ['pedido','demanda'].forEach(k=>{if(typeof d[k]==='number')d[k]=R2(d[k]-(+p.pedido||0))});
        if(typeof d.acomprar==='number')d.acomprar=R2(d.acomprar-(+p.acomprar||0));
        if(typeof d.cobre==='number')d.cobre=R2(d.cobre-(+p.cobre||0));
        if(typeof d.reservado==='number')d.reservado=R2(d.reservado-(+p.cobre||0));
        if(typeof d.aguardando==='number')d.aguardando=R2(d.aguardando-(+p.aguardando||0))});
      /* sem propósito = livre − o que o livre cobre (a regra da v345d), refeita com o cobre em unidades */
      if(typeof d.livre==='number'&&typeof d.cobre==='number'){const sp=Math.max(0,d.livre-d.cobre);if(typeof d.sem_proposito==='number')d.sem_proposito=sp;if(typeof d.sobra==='number')d.sobra=sp}
      d.area=soma(ar)}catch(e){console.error('v367 invDemand',e)}
    return d};
  Object.keys(_id).forEach(k=>{try{w[k]=_id[k]}catch(e){}});w.__v367=true;w.__v161d=true;
  try{invDemand=w}catch(e){}try{window.invDemand=w}catch(e){}
  return true}

/* ───── 3 · a lista "a comprar por obra": un. sem os m² (os m² da obra ficam em .area) ───── */
function ligaDestino(){
  if(typeof FI!=='object'||!FI||typeof FI.faltaPorDestino!=='function'||typeof FI.faltaRows!=='function')return false;
  if(FI.faltaPorDestino.__v367)return true;
  const f=FI.faltaPorDestino;
  const g=function(){const r=f.apply(this,arguments);if(!Array.isArray(r))return r;
    try{const porChave={};T(()=>FI.faltaRows(),[]).filter(ehArea).forEach(x=>{const p=T(()=>get('propostas',x.pr),null);if(!p)return;
        const oid=p.obra_id&&T(()=>get('obras',p.obra_id),null)?p.obra_id:null;const k=oid||'pr:'+p.id;(porChave[k]=porChave[k]||[]).push(x)});
      if(!Object.keys(porChave).length)return r;
      return r.map(x=>{const ar=porChave[x.key];if(!ar)return x;const m=ar.reduce((a,y)=>a+(+y.falta||0),0);
        return Object.assign({},x,{un:R2((+x.un||0)-m),area:soma(ar)})})}catch(e){console.error('v367 faltaPorDestino',e);return r}};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__v367=true;FI.faltaPorDestino=g;return true}

/* ───── 4 · Painel Geral: os m² aparecem ao lado da frase das unidades, com nome ───── */
function nota(){try{if(!/^#\/epainel/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  const dev=[...m.querySelectorAll('.sub')].find(e=>/vendidas =/.test(e.textContent||'')&&/que as propostas ainda pedem/.test(e.textContent||''));
  if(!dev||dev.querySelector('.v367-area'))return;
  const a=T(()=>T8().area,null);if(!a)return;const ped=texto(a,'qtd'),fal=texto(a,'falta');if(!ped)return;
  const sp=document.createElement('span');sp.className='v367-area';
  sp.textContent=' · à parte, por medida (não se soma com unidades): '+ped+' vendidos'+(fal?', '+fal+' para comprar':'');
  dev.appendChild(sp)}catch(e){console.error('v367 nota',e)}}
try{new MutationObserver(()=>nota()).observe(document.body,{childList:true,subtree:true});window.addEventListener('hashchange',()=>setTimeout(nota,80))}catch(e){}

let n=0;const liga=()=>{const a=ligaT8(),b=ligaInv(),c=ligaDestino();if((a&&b&&c)||++n>240){clearInterval(iv);if(a&&b&&c)T(()=>{if(/^#\/(epainel|obrascompras|entradas|cotacoes|estoque)/.test(location.hash||''))render()})}};
const iv=setInterval(liga,250);liga();
window.V367M2={ehArea,soma,texto};
})();
