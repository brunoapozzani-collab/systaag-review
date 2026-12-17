/* =====================================================================================================
   v325 · O DESENHO DO COMERCIAL CHEGA AO PROJETOS (Bruno, 17/12/2026)
   Depois da v324 (o Comercial desenha o projeto na planta, também na proposta de projeto), o Projetos precisa VER esse desenho
   na obra — o trabalho dele começa do que o Comercial desenhou.
   Onde: Projetos › Projetos por obra › a obra › aba "Arquivos recebidos", no topo (antes de "Arquivos do projeto").
   O que mostra, por proposta da obra que tem planta: número, tipo, pavimentos, pontos colocados; cada pavimento em miniatura com
   os pontos por cima (as posições são as mesmas da planta, em %); botão "Abrir o desenho" que abre a proposta já no passo Projeto.
   Uma fonte só: lê a planta da própria proposta (PLANTANP.plantaDe) — nada é copiado para a obra. Só leitura.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v325desenho)return;window.__v325desenho=true;
if(typeof S==='undefined'||!S||!S.db)return;
const V=window.V325D={};
const H=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const N0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const J=v=>H(JSON.stringify(v));
const morta=p=>!p||p._apagado||['perdida','cancelada'].includes(p.estado);

/* as propostas da obra que têm desenho (a planta mora na proposta principal do grupo: opções A/B/C usam a mesma) */
V.desenhos=function(o){if(!o)return [];const vistos=new Set();const out=[];
  (S.db.propostas||[]).filter(p=>p&&p.obra_id===o.id&&!morta(p)).forEach(p=>{
    const r=p.opcao_de?(T(()=>get('propostas',p.opcao_de),null)||p):p;if(!r||vistos.has(r.id))return;vistos.add(r.id);
    const pl=T(()=>window.PLANTANP.plantaDe(r),null)||r.planta;const pavs=((pl&&pl.pavs)||[]).filter(Boolean);
    if(!pavs.length)return;out.push({p:r,pl,pavs})});
  return out.sort((a,b)=>String(b.p.numero||'').localeCompare(String(a.p.numero||''),'pt-BR',{numeric:true}))};

V.abrir=function(id){location.hash='#/editor/'+id;setTimeout(()=>T(()=>window.NP.go(id,'plan')),60)};

function css(){if(document.getElementById('v325d-css'))return;const s=document.createElement('style');s.id='v325d-css';
 s.textContent=`.v325d .v325d-grid{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:10px}
.v325d .v325d-pav{border:1px solid rgba(120,130,150,.25);border-radius:12px;overflow:hidden;background:#fff}
.v325d .v325d-img{position:relative;aspect-ratio:4/3;background:#f4f6f9;cursor:pointer}
.v325d .v325d-img img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain}
.v325d .v325d-dot{position:absolute;width:8px;height:8px;margin:-4px 0 0 -4px;border-radius:50%;background:#0071e3;box-shadow:0 0 0 2px #fff}
.v325d .v325d-cap{display:flex;justify-content:space-between;gap:8px;padding:7px 10px;font-size:12.5px}
.v325d .v325d-num{font-variant-numeric:tabular-nums;font-weight:600}`;document.head.appendChild(s)}

V.secao=function(o){try{const ds=V.desenhos(o);if(!ds.length)return '';css();
  const tipo=p=>T(()=>window.NP.TIPOS[window.NP.tipoDe(p)].nome,'Proposta');
  return ds.map(({p,pl,pavs})=>{const itens=(pl.itens||[]).filter(Boolean);
    const cards=pavs.map(v=>{const pts=itens.filter(i=>i.f===v.id);
      const dots=pts.slice(0,600).map(i=>`<span class="v325d-dot" style="left:${+i.x||0}%;top:${+i.y||0}%"></span>`).join('');
      return `<div class="v325d-pav"><div class="v325d-img" role="button" tabindex="0" title="Abrir o desenho" onclick="V325D.abrir(${J(p.id)})" onkeydown="if(event.key==='Enter'){V325D.abrir(${J(p.id)})}">${v.img?`<img src="${H(v.img)}" alt="Planta ${H(v.nome)}" loading="lazy">`:''}${dots}</div>
       <div class="v325d-cap"><b>${H(v.nome||'Pavimento')}</b><span class="v325d-num">${N0(pts.length)} ponto${pts.length===1?'':'s'}</span></div></div>`}).join('');
    return `<div class="card p-3 mb-3 v325d"><div class="d-flex justify-content-between align-items-center gap-2 flex-wrap">
      <div><h6 class="m-0">Desenho do Comercial · proposta <span class="v325d-num">${H(p.numero||'—')}</span> <span class="sub" style="font-weight:400">· ${H(tipo(p))}</span></h6>
      <div class="sub" style="font-size:12px"><span class="v325d-num">${N0(pavs.length)}</span> pavimento${pavs.length===1?'':'s'} · <span class="v325d-num">${N0(itens.length)}</span> ponto${itens.length===1?'':'s'} colocados na planta</div></div>
      <button class="btn-apple" onclick="V325D.abrir(${J(p.id)})"><i class="bi bi-pencil-ruler me-1"></i>Abrir o desenho</button></div>
      <div class="v325d-grid">${cards}</div></div>`}).join('')}catch(e){console.warn('v325d',e);return ''}};
})();
