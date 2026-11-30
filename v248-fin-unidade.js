/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v911) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v911 · SÓ UNIDADE DE NEGÓCIO, OBRA NUNCA OBRIGATÓRIA (21/11/2026, respostas do Bruno)
   · "centro de custo" sai de todo o Financeiro (coluna, filtro, formulário, tela "Por centro de custo", cadastro na Base).
     A DRE se abre só por unidade: TAAG · Acústica · Focal · Pós-venda · Administração.
   · obra é opcional em tudo: preenche quando o dinheiro é de uma obra de cliente; despesa da empresa nunca fica "faltando obra".
   · "Para revisão" = só problema de verdade: sem código ou sem unidade. */
(function(){
'use strict';
if(window.__v911)return; window.__v911=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
/* ── revisão: só sem código ou sem unidade ── */
/* sem unidade: código da empresa → Administração; 201 sem obra (compra para estoque) → TAAG; receita e comissão sem cliente ficam para a Thaís (resposta do Bruno, 21/11) */
const EMPRESA=f=>/^(102|3\d\d|4\d\d|5\d\d|6\d\d|7\d\d|8\d\d)$/.test(f);
function uniPadrao(l){ if(l.unidade)return; const f=String(l.cdc||'').trim().split('.')[0]; if(!f)return;
  if(EMPRESA(f)){ l.unidade='Corporativo'; l.uni_auto='código da empresa'; } else if(f==='201'&&!l.obra_id){ l.unidade='TAAG'; l.uni_auto='201 sem obra → TAAG'; } }
function rev(l,titulo){ if(!l)return; if(l.tipo==='transferencia'){ l.revisao=false; l.revisao_motivo=''; return; } uniPadrao(l);
  const semCod=!titulo&&!String(l.cdc||'').trim(), semUni=!l.unidade;
  l.revisao=semCod||semUni; l.revisao_motivo=[semCod?'sem código':'',semUni?'sem unidade':''].filter(Boolean).join(' · ');
  if(!l.obra_id)l.sem_obra=true; }
function revTudo(){ T_(()=>{ S.db.fin.lancamentos.forEach(l=>rev(l,false)); S.db.lancamentos.forEach(l=>rev(l,true)); (S.db.despesas||[]).forEach(l=>rev(l,true)); }); window.__finVer=(window.__finVer||0)+1; }
window.V911={revTudo};
T_(()=>{ const _s=window.save; if(typeof _s==='function'&&!_s.__v911){ const w=function(){ T_(revTudo); return _s.apply(this,arguments); }; w.__v911=true; Object.keys(_s).forEach(k=>{try{w[k]=_s[k]}catch(e){}}); window.save=w; } });
T_(()=>{ if(window.FD1&&FD1.stampAll&&!FD1.stampAll.__v911){ const f=FD1.stampAll; FD1.stampAll=function(){ const r=f.apply(this,arguments); T_(revTudo); return r; }; FD1.stampAll.__v911=true; } });
let n=0; const t=setInterval(()=>{ T_(revTudo); if(++n>12)clearInterval(t); },2500); T_(revTudo);
/* ── v248 · o motor não manda mais nada para revisão por falta de ENDEREÇO / centro de custo ──
   O motor antigo (FinCore.expand) punha toda saída sem "Endereço / projeto" em "Para Revisão" — fora da DRE. O campo saiu do
   formulário (v917) e o centro de custo saiu do Financeiro (regra de 21/11): um lançamento novo, com código e unidade, sumia da
   DRE calado. Agora a peça só fica em revisão pelo que falta de verdade (sem código, código que não existe no plano);
   o resto segue para a linha da DRE do seu código. */
T_(()=>{ const C=window.FinCore; if(!C||C.__v248end)return; C.__v248end=true;
  const acerta=p=>{ if(p&&p.placement===C.PARA_REVISAO&&/sem endere[cç]o|sem projeto reconhecido|fora dos eixos/i.test(p.motivo||'')){ p.placement=p.eixo||C.FORA; p.motivo=''; } return p; };
  ['expand','expandAll'].forEach(k=>{ const f=C[k]; if(typeof f!=='function')return; C[k]=function(){ const r=f.apply(this,arguments); return Array.isArray(r)?r.map(acerta):r; }; }); });
/* ── obra nunca obrigatória ── */
T_(()=>{ if(window.FI){ FI.pedeObra=()=>false; FI.pedeObraCategoria=()=>true;
  FI.cdcMudou=function(){ const wo=document.getElementById('w_obra'); if(wo)wo.hidden=false; const n=document.getElementById('fi_cdc_note'); if(n)n.hidden=true;
    const sel=document.getElementById('f_obra'); if(sel){ [...sel.options].forEach(o=>{ if(o.value==='sem'){o.hidden=false;o.textContent='— sem obra (despesa da empresa) —';} }); } T_(()=>FUI.preview()); }; } });
T_(()=>{ if(window.FUI&&!FUI.novo.__v911){ const f=FUI.novo; FUI.novo=function(){ const r=f.apply(this,arguments);
    T_(()=>{ const cc=document.getElementById('w_cc'); if(cc){cc.style.display='none';cc.hidden=true;}
      const wo=document.getElementById('w_obra'); if(wo){ wo.hidden=false; const tn=[...wo.childNodes].find(x=>x.nodeType===3); if(tn)tn.textContent='Obra (opcional) '; const sp=wo.querySelector('.lbl'); if(sp)sp.textContent='(só quando o dinheiro é de uma obra de cliente)'; }
      const wu=document.getElementById('w_uni'); if(wu){ const tn=[...wu.childNodes].find(x=>x.nodeType===3); if(tn)tn.textContent='Unidade de negócio * '; }
      const w=document.getElementById('w_cdc'); if(w){ const tn=[...w.childNodes].find(x=>x.nodeType===3); if(tn)tn.textContent='Código (plano de contas)'; }
      FI.cdcMudou(); });
    return r; }; FUI.novo.__v911=true;
  const rf=FUI.readForm; FUI.readForm=function(){ const l=rf.apply(this,arguments); if(l&&l.tipo!=='transferencia'){ if(!l.obra_id){l.obra_id=null;l.sem_obra=true;} rev(l,false); } return l; }; } });
/* ── Para revisão: uma lista simples — só o que falta (código ou unidade) ── */
const UNIS=[['TAAG','TAAG'],['Acústica','Acústica'],['Focal','Focal'],['Pós-venda','Pós-venda'],['Corporativo','Administração']];
const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dB=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const V=window.V911;
V.lista=()=>{ const a=[]; T_(()=>{ S.db.fin.lancamentos.forEach(l=>{ if(l.revisao)a.push({l,t:false}); }); S.db.lancamentos.forEach(l=>{ if(l.revisao&&!l.pago_em)a.push({l,t:true}); }); }); return a; };
V.uni=(id,u,ev)=>{ if(ev)ev.stopPropagation(); const l=T_(()=>S.db.fin.lancamentos.find(x=>x.id===id)||S.db.lancamentos.find(x=>x.id===id),null); if(!l||!u)return; l.unidade=u; l.uni_auto=''; rev(l,!!l.vencimento&&!l.data); T_(()=>save()); T_(()=>toast('Unidade: '+(u==='Corporativo'?'Administração':u))); T_(()=>renderMain()); };
V.filtro='';
function telaRev(tabs){ const L=V.lista(); const semCod=L.filter(x=>/sem código/.test(x.l.revisao_motivo||'')).length, semUni=L.filter(x=>/sem unidade/.test(x.l.revisao_motivo||'')).length;
  const fam=x=>{ const c=String(x.l.cdc||'').split('.')[0]; return c==='100'?'x · Receitas':c==='203'?'203 · Comissões':c?c:'sem código'; };
  const grupos={}; L.forEach(x=>{ const k=fam(x); (grupos[k]=grupos[k]||[]).push(x); });
  const F=V.filtro&&grupos[V.filtro]?grupos[V.filtro]:L;
  const pill=(k,n,v)=>`<button class="btn-soft" style="padding:5px 12px;border-radius:12px;font-size:12.5px;${V.filtro===k?'outline:2px solid var(--bs-primary,#0d6efd);':''}" onclick="V911.filtro='${k}';renderMain()">${E(k||'Todos')} <b>${n.toLocaleString('pt-BR')}</b> <span class="sub">${R(v)}</span></button>`;
  const tot=a=>a.reduce((s,x)=>s+(+x.l.valor||0),0);
  const sel=l=>`<select class="form-select form-select-sm" style="width:auto;display:inline-block" onclick="event.stopPropagation()" onchange="V911.uni('${E(l.id)}',this.value,event)"><option value="">Unidade…</option>${UNIS.map(([v,t])=>`<option value="${v}">${t}</option>`).join('')}</select>`;
  const rows=F.slice(0,200).map(({l,t})=>`<tr style="cursor:pointer" onclick="V907.abrir('${E(l.id)}')"><td>${dB(l.data||l.vencimento)}</td><td><b>${E(l.favorecido||l.quem||'')}</b><div class="sub" style="font-size:11.5px">${E(l.descricao||l.categoria||'')}</div></td><td class="mono">${E(codTxt(l.cdc)||'—')}</td><td>${t?'<span class="chip">título em aberto</span>':'<span class="chip">pago</span>'}</td><td><span class="chip warn">${E(l.revisao_motivo)}</span></td><td>${/sem unidade/.test(l.revisao_motivo||'')?sel(l):''}</td><td class="text-end"><b>${R(l.valor)}</b></td></tr>`).join('');
    return `<div class="v911rev">${tabs}<div class="d-flex align-items-baseline gap-2 mb-1"><h4 class="mb-0">Para revisão</h4><span class="sub">${L.length.toLocaleString('pt-BR')} = ${semUni.toLocaleString('pt-BR')} sem unidade + ${(L.length-semUni).toLocaleString('pt-BR')} só sem código</span></div>
  <div class="sub mb-2" style="font-size:12.5px">Só aparece aqui o que falta de verdade: <b>código</b> ou <b>unidade de negócio</b>. Obra nunca é obrigatória. Escolha a unidade na própria linha, ou clique para abrir.</div>
  <div class="d-flex gap-2 flex-wrap mb-2">${pill('',L.length,tot(L))}${Object.entries(grupos).sort((a,b)=>b[1].length-a[1].length).map(([k,a])=>pill(k,a.length,tot(a))).join('')}</div>
  <div class="card"><div class="tblwrap"><table class="tbl"><thead><tr><th>Data</th><th>Favorecido · descrição</th><th>Código</th><th></th><th>Falta</th><th>Unidade</th><th class="text-end">Valor</th></tr></thead><tbody>${rows||'<tr><td colspan="7" class="sub text-center py-3">Nada para revisar.</td></tr>'}</tbody></table></div></div><div class="sub mt-1">Mostrando ${Math.min(200,F.length).toLocaleString('pt-BR')} de ${F.length.toLocaleString('pt-BR')}</div></div>`; }
T_(()=>{ const f=SCREENS.finlanc; if(f&&!f.__v911r){ const w=function(arg){ const h=f.apply(this,arguments); if(arg!=='revisao'||typeof h!=='string')return h;
    return T_(()=>{ const d=document.createElement('div'); d.innerHTML=h; const tb=d.querySelector('#fs_ltabs'); if(tb)tb.querySelectorAll('a,button').forEach(a=>{ if(/^\s*Para Revis/i.test(a.textContent))a.textContent='Para Revisão '+V.lista().length.toLocaleString('pt-BR'); }); let tabs=tb?tb.outerHTML:''; return telaRev(tabs); },h); }; w.__v911r=true; w.__v911=f.__v911; SCREENS.finlanc=w; } });
/* o número na aba "Para Revisão" é o desta lista */
T_(()=>{ const _c=window.counts; if(typeof _c==='function'&&!_c.__v911){ const w=function(){ const c=_c.apply(this,arguments)||{}; T_(()=>{ const n=V.lista().length; if(c.finlanc!=null&&c.finlanc===c.finrevisao)c.finlanc=n; c.finrevisao=n; }); return c; }; w.__v911=true; window.counts=w; } });
T_(()=>{ const st=setInterval(()=>{ T_(()=>{ const n=V.lista().length; document.querySelectorAll('#fs_ltabs a, #fs_ltabs button').forEach(a=>{ if(/^\s*Para Revis/i.test(a.textContent)){ const t='Para Revisão '+n.toLocaleString('pt-BR'); if(a.textContent.replace(/\s+/g,' ').trim()!==t)a.textContent=t; } }); }); },800); });
/* ── centro de custo some das telas ── */
T_(()=>{ const st=document.createElement('style'); st.textContent='a[href="#/fincc"]{display:none!important}.v911rev .fx2-search{display:none!important}#w_cc{display:none!important}'; document.head.appendChild(st); });
T_(()=>{ if(typeof SCREENS==='object'){ SCREENS.fincc=function(){ setTimeout(()=>{location.hash='#/dre'},0); return '<div class="p-4 sub">A DRE se abre por unidade de negócio…</div>'; };
  if(typeof FS==='object'&&Array.isArray(FS.MENU)){ const i=FS.MENU.findIndex(([k])=>k==='fincc'); if(i>=0)FS.MENU.splice(i,1); } } });
function limpa(h){ if(typeof h!=='string'||!/[Cc]entro de custo|fd1_rev|resolverTitulo\('[^']*','cc'/.test(h))return h;
  const d=document.createElement('div'); d.innerHTML=h;
  d.querySelectorAll('.frow').forEach(e=>{ if(/^\s*Centro de custo:/.test(e.textContent))e.remove(); });
  d.querySelectorAll('select').forEach(e=>{ if(/'cc'/.test(e.getAttribute('onchange')||'')||/FUI\.setCC/.test(e.getAttribute('onchange')||''))e.remove(); });
  const rv=d.querySelector('#fd1_rev h2'); if(rv&&rv.firstChild&&rv.firstChild.nodeType===3)rv.firstChild.textContent='Sem código ou sem unidade ';
  d.querySelectorAll('.fempty').forEach(e=>{ if(/centro de custo/.test(e.textContent))e.textContent='Todos os lançamentos têm código e unidade de negócio.'; });
  return d.innerHTML; }
T_(()=>{ ['finlanc','finrev','finrevisao','extrato','fhoje','dbcad'].forEach(k=>{ const f=SCREENS[k]; if(typeof f==='function'&&!f.__v911){ const w=function(){ return T_(()=>limpa(f.apply(this,arguments)),f.apply(this,arguments)); }; w.__v911=true; SCREENS[k]=w; } }); });
})();
/* ── DRE: "Administração" no lugar de "Administrativo" e a ponte Consolidado = unidades + sem unidade ── */
(function(){
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const f=SCREENS.dre; if(!f||f.__v911)return;
const w=function(){ const h=f.apply(this,arguments); if(typeof h!=='string')return h; return T_(()=>{
  const d=document.createElement('div'); d.innerHTML=h;
  d.querySelectorAll('button').forEach(b=>{ if(b.textContent.trim()==='Administrativo')b.textContent='Administração'; });
  const on=[...d.querySelectorAll('button.on')]; const mb=on.map(b=>/dreSet\('m','([^']+)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean); const ub=on.map(b=>/dreSet\('u','([^']*)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean);
  if(!mb||!ub||ub[1]!=='')return d.innerHTML;
  const m=mb[1]; const U=[['TAAG','TAAG'],['Acústica','Acústica'],['Focal','Focal'],['Pós-venda','Pós-venda'],['Corporativo','Administração']];
  const C=FS.dre(m,''); const P=U.map(([u,t])=>{const x=FS.dre(m,u);return [u,t,+x.receita||0,+x.res||0]});
  const sr=P.reduce((a,x)=>a+x[2],0), ss=P.reduce((a,x)=>a+x[3],0); const gr=(+C.receita||0)-sr, gs=(+C.res||0)-ss;
  const t=(lb,v,u)=>u!=null?`<a href="javascript:void 0" onclick="FS.dreSet('u','${u}')">${lb} <b>${R(v)}</b></a>`:`${lb} <b>${R(v)}</b>`;
  const card=`<div class="card p-3 mb-3" id="v911ponte" style="font-size:13px"><h6 class="mb-1">Consolidado = soma das unidades</h6>
   <div>Receita bruta <b>${R(C.receita)}</b> = ${P.map(x=>t(x[1],x[2],x[0])).join(' + ')} + <a href="#/finlanc/revisao">sem unidade (Para revisão) <b>${R(gr)}</b></a></div>
   <div class="mt-1">Resultado <b>${R(C.res)}</b> = ${P.map(x=>t(x[1],x[3],x[0])).join(' + ')} + <a href="#/finlanc/revisao">sem unidade <b>${R(gs)}</b></a></div></div>`;
  const kp=d.querySelector('.row'); const box=document.createElement('div'); box.innerHTML=card; if(kp)kp.after(box.firstElementChild); else d.appendChild(box.firstElementChild);
  return d.innerHTML; },h); };
w.__v911=true; SCREENS.dre=w;
})();
