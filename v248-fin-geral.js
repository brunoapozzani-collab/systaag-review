/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v906) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v906 · FINANCEIRO › HOJE MAIS LIMPO + SALDOS DAS CONTAS (20/11/2026, pedido do Bruno)
   Fica: Caixa · A pagar 30 dias · A receber 30 dias · TOTAL (caixa + a receber − a pagar), o fluxo das 13 semanas (números + gráfico de barras),
   o bloco de Obras e os vencidos. Sai: Menor saldo nas 13 semanas, Autonomia de caixa, o balão "caixa + a receber − a pagar =",
   Patrimônio, o aviso "Dinheiro gravado fora da regra" e as frases de explicação. Entra: o saldo de hoje de cada conta, com centavos e o total. */
(function(){
'use strict';
if(window.__v906||typeof SCREENS==='undefined'||!SCREENS.fhoje)return; window.__v906=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SIM={BRL:'R$',USD:'US$',EUR:'€'};
/* v248: aqui todo lançamento é gravado em R$ (conta em US$/€ guarda o valor na moeda + o câmbio do dia, e o Valor é em reais) — então toda conta soma em reais */
const moedaDe=()=>'BRL';
const moedaDaConta=n=>T_(()=>(S.db.contas.find(c=>c.nome===n)||{}).moeda,'')||'BRL';
const F=(v,m)=>(v<0?'−':'')+(SIM[m||'BRL'])+' '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const num=t=>{const m=/(−|-)?\s*R\$\s*([\d.]+,\d{2})/.exec(t||'');return m?(m[1]?-1:1)*+m[2].replace(/\./g,'').replace(',','.'):null};
function saldos(){
  const ls=T_(()=>FST.lancamentos,[]), h=new Date().toISOString().slice(0,10), mv={};
  for(const l of ls){ if(!l||l.data>h)continue; const v=+l.valor||0;
    if(l.tipo==='entrada'&&l.conta)mv[l.conta]=(mv[l.conta]||0)+v; else if(l.tipo==='saida'&&l.conta)mv[l.conta]=(mv[l.conta]||0)-v;
    else if(l.tipo==='transferencia'){ if(l.conta)mv[l.conta]=(mv[l.conta]||0)-v; if(l.contaDestino)mv[l.contaDestino]=(mv[l.contaDestino]||0)+v; } }
  /* v248: todas as contas do cadastro, na ordem do cadastro (a cópia de teste tinha a lista de nomes da planilha) */
  return S.db.contas.filter(c=>c&&c.nome&&!c.tecnica&&!c.merged_into).map(c=>({nome:c.nome,m:moedaDe(c.nome),v:r2((+c.saldoInicial||0)+(mv[c.nome]||0))}));
}
function cardSaldos(caixa){
  const L=saldos(); const brl=L.filter(x=>x.m==='BRL'), tot=r2(brl.reduce((a,x)=>a+x.v,0));
  const fora=L.filter(x=>x.m!=='BRL');
  const linha=x=>`<a href="#/fsaldos" class="d-flex justify-content-between text-decoration-none" style="color:inherit;padding:5px 0;border-bottom:1px solid rgba(127,127,127,.15);font-size:13.5px"><span>${E(x.nome)}</span><b class="${x.v<0?'neg':''}" style="white-space:nowrap">${F(x.v,x.m)}</b></a>`;
  const meio=Math.ceil(brl.length/2);
  return `<div class="card p-3 mb-3"><div class="d-flex justify-content-between align-items-baseline mb-1"><h6 class="mb-0">Saldo das contas hoje</h6><a href="#/fsaldos" class="sub" style="font-size:12px">ver saldo inicial, entradas e saídas →</a></div>
   <div class="row g-4"><div class="col-md-6">${brl.slice(0,meio).map(linha).join('')}</div><div class="col-md-6">${brl.slice(meio).map(linha).join('')}</div></div>
   <div class="d-flex justify-content-between mt-2 pt-2" style="border-top:2px solid rgba(127,127,127,.35);font-size:15px"><b>Total em reais</b><b style="white-space:nowrap">${F(tot)}</b></div>
   ${fora.length?`<div class="sub mt-1" style="font-size:12px">Em moeda estrangeira (fora do total): ${fora.map(x=>E(x.nome)+' '+F(x.v,x.m)).join(' · ')}</div>`:''}${(()=>{ if(caixa==null)return ''; const dif=r2(caixa-tot); if(Math.abs(dif)<0.01)return `<div class="sub mt-1" style="font-size:12px">✓ igual ao Caixa lá em cima</div>`; const fz=r2(fora.reduce((a,x)=>a+x.v,0)); return `<div class="mt-2 p-2" style="font-size:12.5px;background:rgba(255,193,7,.12);border-radius:8px">Ponte com o Caixa lá em cima: <b>${F(caixa)}</b> = ${F(tot)} em reais + <b>${F(dif)}</b> ${Math.abs(dif-fz)<0.01?'da moeda estrangeira somada como se fosse real (US$ e € ainda sem câmbio)':'de diferença ainda sem explicação'}</div>`; })()}</div>`;
}
const _h=SCREENS.fhoje;
SCREENS.fhoje=function(){
  const h=_h.apply(this,arguments); if(typeof h!=='string')return h;
  return T_(()=>{
    const d=document.createElement('div'); d.innerHTML=h;
    const txt=e=>(e.textContent||'').replace(/\s+/g,' ').trim();
    // aviso de auditoria e frases de explicação do cabeçalho
    [...d.children].forEach(e=>{ if(/^Dinheiro gravado fora da regra/.test(txt(e)))e.remove(); });
    const cab=[...d.children].find(e=>/^Hoje/.test(txt(e))); T_(()=>{ const w=document.createTreeWalker(cab||d,NodeFilter.SHOW_TEXT); let n; while(n=w.nextNode()){ if(n.data.trim()==='Hoje'){ n.data=n.data.replace('Hoje','Geral'); break; } } }); if(cab){ cab.querySelectorAll('.sub,.chip,small,p').forEach(x=>{ if(!x.closest('a.btn-soft,button'))x.remove(); }); }
    // linha de números: tira Menor saldo e Autonomia, põe o TOTAL
    let caixa=null,pag=null,rec=null; const cols=[];
    d.querySelectorAll('.card.stat').forEach(c=>{ const t=txt(c); const col=c.closest('[class*="col-"]')||c.parentElement;
      if(/^CAIXA/.test(t)){caixa=num(t);cols.push(col)} else if(/^A PAGAR 30 DIAS/.test(t)){pag=num(t);cols.push(col)} else if(/^A RECEBER 30 DIAS(?! \(OBRAS)/.test(t)){rec=num(t);cols.push(col)}
      else if(/^MENOR SALDO NAS 13 SEMANAS|^AUTONOMIA DE CAIXA/.test(t))col.remove();
      else if(/^PATRIMÔNIO/.test(t))col.remove(); });
    T_(()=>{ const tile=cols.find(c=>/A PAGAR 30/.test(txt(c))); if(tile){ const a=tile.querySelector('a'); if(a)a.setAttribute('href','#/pagrec/pagar'); }
      const t2=cols.find(c=>/A RECEBER 30/.test(txt(c))); if(t2){ const a=t2.querySelector('a'); if(a)a.setAttribute('href','#/pagrec/receber'); } });
    if(cols.length&&caixa!=null){ const tot=r2(caixa+(rec||0)-(pag||0)); const proto=cols[cols.length-1]; const nc=proto.cloneNode(true);
      const card=nc.querySelector('.card.stat'); if(card){ card.innerHTML=`<div class="sub" style="font-size:11.5px;font-weight:700;letter-spacing:.06em">TOTAL EM 30 DIAS</div><div style="font-size:26px;font-weight:800" class="${tot<0?'neg':''}">${F(tot)}</div><div class="sub" style="font-size:12px">caixa + a receber − a pagar</div>`; }
      const a=nc.querySelector('a'); if(a)a.setAttribute('href','#/fluxo'); proto.after(nc);
      const row=proto.parentElement; [...row.children].forEach(c=>{ c.className=c.className.replace(/col-(lg|md|xl)-\d+/g,'').trim()+' col-6 col-lg-3'; }); }
    // o balão "Caixa + a receber 30 d − a pagar 30 d = …"
    [...d.querySelectorAll('.card')].forEach(c=>{ if(/^Caixa [−-]?\s*R\$ [\d.,]+ \+ a receber 30 d/.test(txt(c)))c.remove(); /* v248: também com caixa negativo */ });
    // o gráfico das 13 semanas fica com a largura toda (o Patrimônio saiu do lado)
    d.querySelectorAll('.col-lg-8').forEach(c=>{ if(/Caixa nas próximas 13 semanas/.test(txt(c)))c.className=c.className.replace('col-lg-8','col-12'); });
    // saldo das contas logo depois do gráfico (antes de Obras)
    const obrasH=[...d.querySelectorAll('h6')].find(x=>txt(x)==='Obras');
    const box=document.createElement('div'); box.innerHTML=cardSaldos(caixa);
    if(obrasH)obrasH.before(box.firstElementChild); else d.appendChild(box.firstElementChild);
    return d.innerHTML;
  },h);
};
/* "O que falta" é uma tela própria (v248-fin-falta.js) */
})();
