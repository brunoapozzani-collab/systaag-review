/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v914) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v914 · CLICAR NUM NÚMERO DA DRE ABRE EXATAMENTE OS LANÇAMENTOS DELE + FILTROS COM VÁRIOS VALORES (21/11/2026, Bruno)
   · cada linha da DRE (e os totais) abre Lançamentos com a lista exata que compõe aquele número, os códigos e a soma — que bate com a DRE.
   · em Lançamentos, cada filtro aceita mais de um valor: escolher outro valor no mesmo filtro soma ao que já está; cada escolha vira um chip com ×. */
(function(){
'use strict';
if(window.__v914)return; window.__v914=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
const V=window.V914={};
/* ── a mesma regra da DRE (FS.dre): peça a peça, cada uma na sua linha ── */
V.linha=p=>{ const k=p.dre, cd=String(p.cdc||(p.l&&p.l.cdc)||'');
  if(k==='receita_bruta')return 'receita'; if(k==='deducoes')return 'deducoes'; if(k==='cmv')return 'cmv';
  if(k==='custos_servicos'){ if((window.TRAVEL_K||{})[p.viagem||(p.l&&p.l.viagem)]||/^201\.(4|7|8)$/.test(cd))return 'viagens'; if(/^202/.test(cd))return 'tecnicos'; if(/^201/.test(cd)||/terceir|frete/i.test(p.categoria||''))return 'terceiros'; return 'tecnicos'; }
  if(k==='comerciais'){ if(cd==='203.1'||/\bRT\b/i.test(p.categoria||''))return 'rt'; if(/^203/.test(cd))return 'comissao'; return 'fixas'; }
  if(['pessoal','administrativas','gerais'].includes(k))return 'fixas'; if(k==='resultado_financeiro'||k==='ir_csll')return 'financeiro'; return null; };
V.linhaBase=V.linha; /* v248: a regra de base (antes de o v915/v916 separarem o variável e a compra para a obra) — a DRE do Financeiro soma por ela */
V.pecas=(m,uni)=>{ const [a,b]=FinCore.monthRange(+m.slice(0,4),+m.slice(5,7));
  return FinCore.expandAll(FST).filter(p=>p.data>=a&&p.data<=b&&p.tipo!=='transferencia'&&p.placement!==FinCore.PARA_REVISAO&&(!window.LX_naDRE||!p.l||window.LX_naDRE(p.l)!==false)&&(!uni||(p.l&&p.l.unidade||'')===uni)); };
const SINAL={receita:1,deducoes:-1,cmv:-1,tecnicos:-1,viagens:-1,terceiros:-1,comissao:-1,rt:-1,varop:-1,fixas:-1,financeiro:-1};
V.compor=(m,uni,keys)=>{ const ks=new Set(keys); const ids=new Map(); let tot=0; const cods={};
  V.pecas(m,uni).forEach(p=>{ const k=V.linha(p); if(!k||!ks.has(k))return; const sv=p.tipo==='entrada'?+p.valor:-(+p.valor); const v=SINAL[k]===1?sv:-sv; tot+=(keys.length>1?sv:v);
    const id=p.l&&p.l.id; if(id)ids.set(id,(ids.get(id)||0)+(keys.length>1?sv:v)); const c=String(p.cdc||(p.l&&p.l.cdc)||'sem código'); cods[c]=(cods[c]||0)+(keys.length>1?sv:v); });
  return {ids:[...ids.keys()],tot:r2(tot),cods}; };
V.dre=(m,uni,keysStr,label)=>{ const keys=keysStr.split(','); const c=V.compor(m,uni,keys); const est=keys.includes('cmv')?T_(()=>V913.cmvEstoque(m,uni),{v:0,n:0}):{v:0,n:0};
  T_(()=>{ Object.keys(LX.f).forEach(k=>{ LX.f[k]=''; }); LX.f.per='tudo'; LX.f.ids=c.ids;
    LX.f.idsInfo={label,mes:MES[+m.slice(5,7)-1]+'/'+m.slice(2,4),uni:uni||'Consolidado',tot:c.tot,n:c.ids.length,cods:c.cods,est:est.v,estN:est.n,multi:keys.length>1}; LX.lim=60; LX.sel&&LX.sel.clear&&LX.sel.clear(); });
  location.hash='#/finlanc'; T_(()=>renderMain()); };
/* ── na tela da DRE: cada número aponta para a sua lista ── */
const MAPA=[[/^Receita bruta/i,'receita'],[/Deduç/i,'deducoes'],[/Receita líquida/i,'receita,deducoes'],[/CMV/i,'cmv'],[/Custos diretos/i,'tecnicos,viagens,terceiros'],[/^Técnicos/i,'tecnicos'],[/^Viagens/i,'viagens'],[/^Terceiros/i,'terceiros'],
  [/Despesas variáveis operacionais/i,'varop'],[/Despesas variáveis|Comissão e RT/i,'comissao,rt,varop'],[/^Comissão$/i,'comissao'],[/^RT$/i,'rt'],[/Margem de contribuição/i,'receita,deducoes,cmv,tecnicos,viagens,terceiros,comissao,rt,varop'],[/Despesas fixas/i,'fixas'],
  [/EBITDA/i,'receita,deducoes,cmv,tecnicos,viagens,terceiros,comissao,rt,varop,fixas'],[/Financeiro/i,'financeiro'],[/Resultado$/i,'receita,deducoes,cmv,tecnicos,viagens,terceiros,comissao,rt,varop,fixas,financeiro']];
const chaveDe=t=>{ t=t.replace(/^[=(−+\-) ]+/,'').replace(/\(\d.*%\)\s*$/,'').trim(); const x=MAPA.find(([re])=>re.test(t)); return x?x[1]:null; };
T_(()=>{ const f=SCREENS.dre; if(!f||f.__v914)return; const w=function(){ const h=f.apply(this,arguments); if(typeof h!=='string')return h; return T_(()=>{ const d=document.createElement('div'); d.innerHTML=h;
  const on=[...d.querySelectorAll('button.on')]; const mm=on.map(b=>/dreSet\('m','([^']+)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean); const uu=on.map(b=>/dreSet\('u','([^']*)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean);
  const m=mm?mm[1]:T_(()=>today().slice(0,7),''); const uni=uu?uu[1]:'';
  d.querySelectorAll('[onclick*="dreDoor"]').forEach(el=>{ const lb=(el.tagName==='TR'?el.children[0].textContent:(el.querySelector('.lbl,.k,small,h6')||el).textContent).trim(); const k=chaveDe(lb.split('\n')[0]); if(!k){el.removeAttribute('onclick');return;}
    el.setAttribute('onclick',`V914.dre('${m}','${uni}','${k}','${E(lb.split('\n')[0].replace(/^[=(−) ]+/,'').replace(/'/g,''))}')`); el.setAttribute('title','ver exatamente os lançamentos deste número'); el.style.cursor='pointer'; });
  return d.innerHTML; },h); }; w.__v914=true; SCREENS.dre=w; });
/* ── filtros com vários valores ── */
const MULTI=['conta','fav','tipo','uni','obra','dre','fonte','filial','tdesp','cdc'];
const MV=v=>Array.isArray(v)?v.slice():(v?[v]:[]);
T_(()=>{ const s0=LX.set; if(!s0||s0.__v914)return; LX.set=function(k,v){ if(!MULTI.includes(k))return s0.apply(this,arguments);
  if(v===''||v==null){ LX.f[k]=''; LX.lim=60; return T_(()=>renderMain()); }
  let a=MV(LX.f[k]); a=a.includes(v)?a.filter(x=>x!==v):a.concat([v]); LX.f[k]=a.length===0?'':a.length===1?a[0]:a; LX.lim=60; T_(()=>renderMain()); }; LX.set.__v914=true; });
V.rm=(k,v)=>{ if(k==='ids'){ LX.f.ids=''; LX.f.idsInfo=''; T_(()=>LX.per('ano')); return; } const a=MV(LX.f[k]).filter(x=>x!==v); LX.f[k]=a.length===0?'':a.length===1?a[0]:a; LX.lim=60; T_(()=>renderMain()); };
V.limpar=()=>{ T_(()=>{ LX.f.ids=''; LX.f.idsInfo=''; }); T_(()=>LX.limpar()); };
const NOME={conta:'Banco',fav:'Fornecedor/Cliente',tipo:'Tipo',uni:'Unidade',obra:'Obra',dre:'DRE',fonte:'Fonte',filial:'Filial',tdesp:'Família',cdc:'Código'};
const valTxt=(k,v)=>{ if(k==='uni')return v==='Corporativo'?'Administração':v==='__sem'?'sem unidade':v; if(k==='obra'){ if(v==='__com')return 'com obra'; if(v==='__sem')return 'sem obra'; const o=T_(()=>get('obras',v),null); return o?(o.nome||v):v; } if(k==='cdc')return (window.codTxt?codTxt(v):v); if(k==='tipo')return {entrada:'Entrada',saida:'Saída',transferencia:'Transferência'}[v]||v; return v; };
function chips(){ const f=T_(()=>LX.f,{}); const out=[];
  const I=f.idsInfo;
  /* v248: lista exata aberta por outra tela (O que falta) — o mesmo cartão, com o nome que a tela deu */
  if(Array.isArray(f.ids)&&I&&I.titulo){ out.push(`<div class="card p-2 px-3 mb-2" id="v914ids" style="border-left:4px solid var(--bs-primary,#0d6efd);font-size:12.5px"><div class="d-flex justify-content-between align-items-start gap-2"><div><b>${E(I.titulo)}</b>: ${I.n.toLocaleString('pt-BR')} lançamento(s) somando <b>${R(I.tot)}</b></div><button class="btn-soft" style="white-space:nowrap" onclick="V914.rm('ids')">× limpar</button></div></div>`); }
  else if(Array.isArray(f.ids)&&I){ const cods=Object.entries(I.cods||{}).sort((a,b)=>Math.abs(b[1])-Math.abs(a[1])).map(([c,v])=>`${E(window.codTxt?codTxt(c):c)} ${R(v)}`).join(' · ');
    out.push(`<div class="card p-2 px-3 mb-2" id="v914ids" style="border-left:4px solid var(--bs-primary,#0d6efd);font-size:12.5px"><div class="d-flex justify-content-between align-items-start gap-2 flex-wrap"><div><b>DRE ${E(I.mes)} · ${E(I.uni==='Corporativo'?'Administração':I.uni)} · ${E(I.label)}</b>: ${I.n.toLocaleString('pt-BR')} lançamento(s) somando <b>${R(I.tot)}</b>${I.est?` ${I.multi?'−':'+'} <b>${R(I.est)}</b> de ${I.estN} saída(s) do estoque (não são lançamentos)`:''}${I.multi?' <span class="sub">(entradas − saídas)</span>':''}
      <div class="sub mt-1">Códigos considerados: ${cods||'—'}</div></div><button class="btn-soft" style="white-space:nowrap" onclick="V914.rm('ids')">× sair da DRE</button></div></div>`); }
  const cs=[]; MULTI.forEach(k=>MV(f[k]).forEach(v=>cs.push(`<span class="chip" style="font-size:12px;padding:3px 8px;border-radius:10px;background:rgba(13,110,253,.10)">${NOME[k]}: <b>${E(valTxt(k,v))}</b> <a href="javascript:void 0" style="margin-left:4px;text-decoration:none" onclick="V914.rm('${k}','${E(String(v).replace(/'/g,"\\'"))}')">×</a></span>`)));
  if(cs.length)out.push(`<div class="d-flex gap-2 flex-wrap align-items-center mb-2" id="v914chips">${cs.join('')}<a href="javascript:void 0" style="font-size:12px" onclick="V914.limpar()">limpar todos</a><span class="sub" style="font-size:11.5px">· escolha outro valor no mesmo filtro para somar</span></div>`);
  return out.join(''); }
T_(()=>{ const f=SCREENS.finlanc; if(!f||f.__v914)return; const w=function(arg){ const h=f.apply(this,arguments); if(typeof h!=='string'||(arg&&arg!=='lancamentos'))return h; const c=chips(); if(!c)return h;
  return T_(()=>{ const d=document.createElement('div'); d.innerHTML=h; const box=document.createElement('div'); box.innerHTML=c; const ref=d.querySelector('#v908uni')||d.querySelector('#lx_tbl'); if(ref){ [...box.children].reverse().forEach(n=>ref.parentNode.insertBefore(n,ref)); } return d.innerHTML; },h); }; w.__v914=true; SCREENS.finlanc=w; });
/* as bolhas de unidade (v908) marcam todas as escolhidas */
})();
