/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v908) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v908 · FINANCEIRO › LANÇAMENTOS MAIS ENXUTO (20/11/2026, pedido do Bruno)
   · filtros recolhidos: fica a busca + o botão "Filtros" (mostra quantos estão ativos); o resto abre ao clicar
   · sai o bloco de explicação (contas de reconciliação) e a frase do cabeçalho
   · entra uma linha de balões por unidade — Todas · TAAG · Acústica · Focal · Pós-venda · Adm. — com o que entrou e o que saiu; clique filtra
   · clicar numa linha abre o lançamento inteiro (todos os campos + todas as colunas da planilha) */
(function(){
'use strict';
if(window.__v908||typeof SCREENS==='undefined')return; window.__v908=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const Rk=v=>{const a=Math.abs(+v||0);return 'R$ '+(a>=1e6?(a/1e6).toLocaleString('pt-BR',{maximumFractionDigits:2})+' mi':a>=1e3?(a/1e3).toLocaleString('pt-BR',{maximumFractionDigits:1})+' mil':a.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}))};
const V=window.V908={aberto:false};
try{const st=document.createElement('style');st.textContent='.v907root .fx2-search,.lx .fx2-search{display:none!important}';document.head.appendChild(st)}catch(e){}
V.toggle=()=>{V.aberto=!V.aberto;const m=document.getElementById('v908more');if(m)m.style.display=V.aberto?'':'none'};
V.row=(ev,id)=>{ if(ev&&ev.target&&ev.target.closest('input,select,button,a,label'))return; T_(()=>V907.abrir(id)); };
const UN=[['','Todas'],['TAAG','TAAG'],['Acústica','Acústica'],['Focal','Focal'],['Pós-venda','Pós-venda'],['Corporativo','Adm.']];
function baloes(){
  const L=T_(()=>LX.__semUni,[])||[]; const curV=T_(()=>LX.f.uni,'')||''; const CUR=Array.isArray(curV)?curV:(curV?[curV]:[]); const cur=CUR.length?CUR:[''];
  const ag=k=>{const ls=k?L.filter(l=>k==='Corporativo'?/^(corporativo|administrativo|administração)/i.test(l.unidade||''):(l.unidade||'')===k):L; let e=0,s=0; ls.forEach(l=>{if(l.tipo==='entrada')e+=+l.valor;else if(l.tipo==='saida')s+=+l.valor}); return {n:ls.length,e,s}};
  const sem=L.filter(l=>l.tipo!=='transferencia'&&!l.unidade).length;
  return `<div class="d-flex gap-2 flex-wrap mb-2" id="v908uni">${UN.map(([k,t])=>{const a=ag(k),on=k?CUR.includes(k):!CUR.length;return `<button class="btn-soft" style="text-align:left;padding:6px 12px;border-radius:12px;line-height:1.25;${on?'outline:2px solid var(--bs-primary,#0d6efd);':''}" onclick="LX.set('uni','${k}')"><div style="font-size:12.5px;font-weight:700">${t} <span class="sub" style="font-weight:400">${a.n.toLocaleString('pt-BR')}</span></div><div style="font-size:11.5px"><span class="pos">↑ ${Rk(a.e)}</span> <span class="neg">↓ ${Rk(a.s)}</span></div></button>`}).join('')}${sem?`<button class="btn-soft" style="padding:6px 12px;border-radius:12px;font-size:12px;${CUR.includes('__sem')?'outline:2px solid var(--bs-primary,#0d6efd);':''}" onclick="LX.set('uni','__sem')">sem unidade <b>${sem.toLocaleString('pt-BR')}</b></button>`:''}</div>`;
}
function enxugar(h){
  const d=document.createElement('div'); d.innerHTML=h; const lx=d.querySelector('.lx'); if(!lx)return h;
  const txt=e=>(e.textContent||'').replace(/\s+/g,' ').trim();
  // frase do cabeçalho
  [...lx.querySelectorAll('.sub,p')].forEach(e=>{ if(/^Uma linha por movimento/.test(txt(e)))e.remove(); });
  // filtros recolhidos
  const lab=lx.querySelector('.lx-lab'); const card=lab&&lab.closest('.card'); const row=lab&&lab.closest('.row');
  if(row){ const cols=[...row.children]; const busca=cols.find(c=>/^Busca/i.test(txt(c.querySelector('.lx-lab')||c))); const btn=cols.find(c=>c.querySelector('.btn-apple'));
    const fam=cols.find(c=>/^Tipo de despesa/i.test(txt(c.querySelector('.lx-lab')||c))); if(fam){ const lb=fam.querySelector('.lx-lab'); if(lb)lb.textContent='Família (plano de contas)'; fam.className=fam.className.replace(/col-md-\d+/,'col-md-3'); }
    const resto=cols.filter(c=>c!==busca&&c!==btn&&c!==fam); const more=document.createElement('div'); more.className='row g-2 mt-1'; more.id='v908more'; more.style.display=V.aberto?'':'none'; resto.forEach(c=>more.appendChild(c));
    const f=T_(()=>LX.f,{}); const ativos=['conta','fav','tipo','uni','cc','obra','dre','fonte','rev','filial','cdc'].filter(k=>f[k]).length;
    if(btn){ const b=document.createElement('button'); b.className='btn-soft'; b.style.whiteSpace='nowrap'; b.setAttribute('onclick','V908.toggle()'); b.innerHTML=`<i class="bi bi-sliders me-1"></i>Filtros${ativos?` <b>(${ativos})</b>`:''}`; btn.appendChild(b); btn.className=btn.className.replace(/col-md-\d+/,fam?'col-md-5':'col-md-4'); }
    if(busca)busca.className=busca.className.replace(/col-md-\d+/,fam?'col-md-4':'col-md-6'); row.after(more);
    if(card){ card.style.padding='10px 14px'; card.querySelectorAll('.lx-lab').forEach(l=>l.style.fontSize='10.5px'); } }
  // explicação → balões por unidade
  const rec=lx.querySelector('#lx_recon'); const box=document.createElement('div'); box.innerHTML=baloes(); if(rec)rec.replaceWith(box.firstElementChild); else if(card)card.after(box.firstElementChild);
  // clique na linha abre o lançamento
  lx.querySelectorAll('#lx_tbl tbody tr').forEach(tr=>{ const cb=tr.querySelector('input[data-lid]'); if(!cb)return; tr.style.cursor='pointer'; tr.setAttribute('onclick',`V908.row(event,'${E(cb.dataset.lid)}')`); });
  return d.innerHTML;
}
const _l=SCREENS.finlanc; if(_l)SCREENS.finlanc=function(arg){ const h=_l.apply(this,arguments); if(typeof h!=='string'||(arg&&arg!=='lancamentos'&&arg!==''))return h; return T_(()=>enxugar(h),h); };
})();
