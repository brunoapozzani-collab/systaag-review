/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v917) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v917 · LANÇAMENTO LIGADO (28/11/2026 — Bruno: "ninguém precisa decorar os códigos; tudo tem que se ligar")
   Respostas dele:
   · o dinheiro se liga a uma PROPOSTA (a obra e o cliente vêm dela): Unidade → Cliente → Proposta;
   · a proposta oferecida é só a VENDIDA;
   · o código é escolhido por busca, agrupado pela família do plano da Thaís (e o histórico ensina:
     "uber" mostra o código que já foi usado para Uber);
   · o campo "Endereço / projeto" sai do formulário (o que veio da planilha continua guardado no lançamento).
   A cascata anda nos dois sentidos: escolher a unidade filtra os clientes; escolher o cliente filtra as propostas;
   escolher a proposta preenche obra, cliente e unidade. Administração = despesa da empresa (sem cliente/proposta). */
(function(){
'use strict';
if(window.__v917)return; window.__v917=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const R=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dB=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const UNI_LINHA={taag:'TAAG',acustica:'Acústica',focal:'Focal',posvenda:'Pós-venda'/* v368: a CHAVE gravada é 'Pós-venda'; "TAAG Care" é só o nome na tela */};
const V=window.V917={};

/* ── propostas vendidas, com unidade e cliente ── */
V.uniDaProposta=p=>T_(()=>FX1.unidadeDaProposta(p),'')||UNI_LINHA[p.linha]||T_(()=>FD1.unidadeDaObra(get('obras',p.obra_id)),'')||'TAAG';
V.clienteDaProposta=p=>p.cliente_id||T_(()=>get('obras',p.obra_id).cliente_id,'')||'';
V.vendidas=()=>(S.db.propostas||[]).filter(p=>p.vendida_em&&p.obra_id&&!/cancel/.test(String(p.estado||'')));
V.valor=p=>T_(()=>V916.valorProposta(p),+p.valor_venda||0);
const nomeCli=id=>T_(()=>get('clientes',id).nome,'')||'(cliente sem nome)';
const nomeObra=id=>T_(()=>{ const o=get('obras',id); return o.nome||o.sigla||id; },id);
V.clientes=uni=>{ const m={}; V.vendidas().forEach(p=>{ if(uni&&uni!=='Corporativo'&&V.uniDaProposta(p)!==uni)return; const c=V.clienteDaProposta(p); if(!c)return; m[c]=(m[c]||0)+1; });
  return Object.entries(m).map(([id,n])=>({id,n,nome:nomeCli(id)})).sort((a,b)=>a.nome.localeCompare(b.nome,'pt')); };
V.propostas=(cli,uni)=>V.vendidas().filter(p=>(!cli||V.clienteDaProposta(p)===cli)&&(!uni||uni==='Corporativo'||V.uniDaProposta(p)===uni))
  .sort((a,b)=>String(b.vendida_em).localeCompare(String(a.vendida_em)));
const rotuloProp=p=>{ const v=V.valor(p); return `${p.numero||p.id} · ${nomeObra(p.obra_id)} · ${v?R(v):'sem valor'} · vendida ${dB(p.vendida_em)}`; };

/* ── o código: busca agrupada por família + o que o histórico ensina ── */
const FAM_EXTRA={'100':'Receitas'};
V.familias=()=>{ const pl=T_(()=>S.db.fin.plano,[])||[]; const nome={}; pl.forEach(p=>{ if(!String(p.code).includes('.'))nome[p.code]=p.nome; }); return Object.assign({},FAM_EXTRA,nome); };
let HIST=null, HIST_N=-1;
V.hist=()=>{ const L=T_(()=>S.db.fin.lancamentos,[])||[]; if(HIST&&HIST_N===L.length)return HIST; const idx={};
  L.forEach(l=>{ const c=String(l.cdc||'').trim(); if(!c||/^obr$/i.test(c))return; const ws=new Set(norm((l.favorecido||'')+' '+(l.descricao||'')).split(/[^a-z0-9]+/).filter(w=>w.length>=3)); ws.forEach(w=>{ const o=idx[w]=idx[w]||{}; o[c]=(o[c]||0)+1; }); });
  HIST=idx; HIST_N=L.length; return idx; };
V.sugerir=q=>{ const ws=norm(q).split(/[^a-z0-9]+/).filter(w=>w.length>=3); if(!ws.length)return []; const H=V.hist(); const sc={};
  ws.forEach(w=>Object.keys(H).forEach(k=>{ if(!k.startsWith(w))return; Object.entries(H[k]).forEach(([c,n])=>{ sc[c]=(sc[c]||0)+n; }); }));
  return Object.entries(sc).sort((a,b)=>b[1]-a[1]).slice(0,3); };
V.buscar=q=>{ const pl=T_(()=>S.db.fin.plano,[])||[]; const F=V.familias(); const t=norm(q).trim();
  return pl.filter(p=>String(p.code).includes('.')||!pl.some(x=>String(x.code).startsWith(p.code+'.'))).filter(p=>{ if(!t)return true; const fam=String(p.code).split('.')[0];
    return norm(p.code+' '+p.nome+' '+(F[fam]||'')).includes(t); }); };
const nomeCod=c=>{ const p=T_(()=>S.db.fin.plano.find(x=>x.code===c),null); return p?(c==='100.1'?'Receita Serviços/Produtos':p.nome):''; };
V.renderLista=()=>{ const box=document.getElementById('v917_cdc_list'); const inp=document.getElementById('v917_cdc_q'); if(!box||!inp)return; const q=inp.value;
  const F=V.familias(); const sug=V.sugerir(q); let h='';
  if(sug.length)h+=`<div class="v917-g">Já usado antes para “${E(q)}”</div>`+sug.map(([c,n])=>`<div class="v917-i" data-c="${E(c)}"><b>${E(c)}</b> · ${E(nomeCod(c))} <span class="sub">· ${n} vez(es)</span></div>`).join('');
  const lista=V.buscar(q); let fam='';
  lista.slice(0,160).forEach(p=>{ const f=String(p.code).split('.')[0]; if(f!==fam){ fam=f; h+=`<div class="v917-g">${E(f)} · ${E(F[f]||'')}</div>`; } h+=`<div class="v917-i" data-c="${E(p.code)}"><b>${E(p.code)}</b> · ${E(p.code==='100.1'?'Receita Serviços/Produtos':p.nome)}</div>`; });
  if(!h)h='<div class="sub" style="padding:8px">Nenhum código com esse nome. Tente outra palavra (ex.: aluguel, uber, salário, imposto).</div>';
  box.innerHTML=h; box.hidden=false; };
V.escolherCod=c=>{ const s=document.getElementById('f_cdc'); if(!s)return; if(![...s.options].some(o=>o.value===c))s.add(new Option(c+' · '+nomeCod(c),c)); s.value=c; s.dispatchEvent(new Event('change',{bubbles:true}));
  const inp=document.getElementById('v917_cdc_q'); if(inp)inp.value=c?(c+' · '+nomeCod(c)):''; const box=document.getElementById('v917_cdc_list'); if(box)box.hidden=true; T_(()=>FUI.preview()); };

/* ── montar o formulário ── */
const css=`#v917css{} .v917-pick{position:relative} .v917-list{position:absolute;z-index:60;left:0;right:0;top:100%;max-height:300px;overflow:auto;background:#fff;border:1px solid #d0d7de;border-radius:10px;box-shadow:0 10px 28px rgba(0,0,0,.14);margin-top:4px}
.v917-g{font-size:11px;font-weight:700;letter-spacing:.04em;text-transform:uppercase;color:#6b7280;padding:8px 12px 4px;background:#f7f8fa;position:sticky;top:0}
.v917-i{padding:7px 12px;cursor:pointer;font-size:14px} .v917-i:hover{background:#eef4ff}`;
T_(()=>{ if(document.getElementById('v917css'))return; const s=document.createElement('style'); s.id='v917css'; s.textContent=css; document.head.appendChild(s); });
const opt=(v,t,sel)=>`<option value="${E(v)}"${sel?' selected':''}>${E(t)}</option>`;
V.encherClientes=(keep)=>{ const s=document.getElementById('f_cli'); const u=(document.getElementById('f_uni')||{}).value||''; if(!s)return;
  const cs=V.clientes(u); s.innerHTML=opt('','— cliente —')+cs.map(c=>opt(c.id,`${c.nome} · ${c.n} proposta(s) vendida(s)`,c.id===keep)).join('');
  if(keep&&!cs.some(c=>c.id===keep))s.insertAdjacentHTML('beforeend',opt(keep,nomeCli(keep),true)); };
V.encherPropostas=(keep)=>{ const s=document.getElementById('f_prop'); if(!s)return; const u=(document.getElementById('f_uni')||{}).value||''; const c=(document.getElementById('f_cli')||{}).value||'';
  const ps=c?V.propostas(c,u):[]; let h=opt('',c?'— sem proposta (despesa da unidade, sem cliente) —':'— escolha o cliente primeiro —');
  h+=ps.map(p=>opt(p.id,rotuloProp(p),p.id===keep)).join(''); s.innerHTML=h;
  if(keep&&String(keep).startsWith('obra:')){ const oid=keep.slice(5); s.insertAdjacentHTML('beforeend',opt(keep,`Obra ${nomeObra(oid)} — todas as propostas (lançamento antigo)`,true)); } };
const setObra=oid=>{ const s=document.getElementById('f_obra'); if(!s)return; if(oid&&![...s.options].some(o=>o.value===oid))s.add(new Option(nomeObra(oid),oid)); s.value=oid||'sem'; s.dispatchEvent(new Event('change',{bubbles:true})); };
V.uniMudou=()=>{ const u=(document.getElementById('f_uni')||{}).value||''; const adm=u==='Corporativo';
  ['w_cli','w_prop'].forEach(k=>{ const e=document.getElementById(k); if(e)e.hidden=adm; });
  const cli=(document.getElementById('f_cli')||{}).value||''; V.encherClientes(adm?'':cli); V.encherPropostas(''); if(adm)setObra(''); else { const p=(document.getElementById('f_prop')||{}).value; if(!p)setObra(''); } T_(()=>FUI.preview()); };
V.cliMudou=()=>{ V.encherPropostas(''); setObra(''); T_(()=>FUI.preview()); };
V.propMudou=()=>{ const v=(document.getElementById('f_prop')||{}).value||''; if(!v){ setObra(''); return; }
  if(v.startsWith('obra:')){ setObra(v.slice(5)); return; }
  const p=get('propostas',v); if(!p)return; const su=document.getElementById('f_uni'); if(su&&!su.value){ su.value=V.uniDaProposta(p); }
  setObra(p.obra_id); T_(()=>FUI.preview()); };

if(window.FUI&&!FUI.novo.__v917){ const _n=FUI.novo; FUI.novo=function(id){ const r=_n.apply(this,arguments); T_(()=>{
    const l=id?(T_(()=>FST.lancamentos.find(x=>x.id===id),null)||{}):{};
    /* Endereço / projeto sai */
    const pj=document.getElementById('f_proj'); if(pj){ const lb=pj.closest('label'); if(lb){ lb.hidden=true; lb.style.display='none'; } if(!id)pj.value=''; }
    /* a obra é escolhida pela proposta */
    const wo=document.getElementById('w_obra'); if(wo){ wo.hidden=true; wo.style.display='none'; }
    const wu=document.getElementById('w_uni'); if(!wu||document.getElementById('w_cli'))return;
    /* v248: a dica fica DEBAIXO da lista (dentro da caixa do campo), não no nome do campo — o nome é só "Cliente" / "Proposta", o mesmo que o Aprender fazendo escreve */
    wu.insertAdjacentHTML('afterend',`<label id="w_cli">Cliente<div><select id="f_cli" style="padding:9px 11px;font-size:15px;width:100%" onchange="V917.cliMudou()"></select><span class="lbl" style="display:block;margin-top:3px">clientes com proposta vendida nesta unidade</span></div></label>
      <label class="full" id="w_prop">Proposta<div><select id="f_prop" style="padding:9px 11px;font-size:15px;width:100%" onchange="V917.propMudou()"></select><span class="lbl" style="display:block;margin-top:3px">só vendidas · a obra e o cliente vêm dela</span></div></label>`);
    const su=document.getElementById('f_uni'); if(su)su.addEventListener('change',V917.uniMudou);
    /* valores do lançamento que está sendo editado */
    let cli=l.cliente_id||'', prop=l.proposta_id||'';
    if(!cli&&l.obra_id)cli=T_(()=>get('obras',l.obra_id).cliente_id,'');
    if(!prop&&l.obra_id){ const ps=V.vendidas().filter(p=>p.obra_id===l.obra_id); prop=ps.length===1?ps[0].id:('obra:'+l.obra_id); }
    if(prop&&!String(prop).startsWith('obra:')&&su&&!su.value){ const p=get('propostas',prop); if(p)su.value=V.uniDaProposta(p); }
    const adm=su&&su.value==='Corporativo'; ['w_cli','w_prop'].forEach(k=>{ const e=document.getElementById(k); if(e)e.hidden=adm; });
    V.encherClientes(cli); V.encherPropostas(prop);
    /* o código por busca */
    const w=document.getElementById('w_cdc'); const sc=document.getElementById('f_cdc');
    if(w&&sc&&!document.getElementById('v917_cdc_q')){ sc.style.display='none';
      sc.insertAdjacentHTML('beforebegin',`<div class="v917-pick"><input id="v917_cdc_q" autocomplete="off" placeholder="Digite o que é: aluguel, uber, salário, imposto… ou o número" style="padding:9px 11px;font-size:15px;width:100%"><div id="v917_cdc_list" class="v917-list" hidden></div></div>`);
      const inp=document.getElementById('v917_cdc_q'); if(sc.value)inp.value=sc.value+' · '+nomeCod(sc.value);
      inp.addEventListener('focus',()=>{ inp.select(); V.renderLista(); }); inp.addEventListener('input',V.renderLista);
      inp.addEventListener('blur',()=>setTimeout(()=>{ const b=document.getElementById('v917_cdc_list'); if(b)b.hidden=true; },180));
      document.getElementById('v917_cdc_list').addEventListener('mousedown',ev=>{ const it=ev.target.closest('.v917-i'); if(!it)return; ev.preventDefault(); V.escolherCod(it.dataset.c); }); }
  }); return r; }; FUI.novo.__v917=true;
  const rf=FUI.readForm; FUI.readForm=function(){ const l=rf.apply(this,arguments); T_(()=>{ if(!l||l.tipo==='transferencia')return; const pv=(document.getElementById('f_prop')||{}).value||''; const cv=(document.getElementById('f_cli')||{}).value||'';
      if(pv&&!pv.startsWith('obra:')){ const p=get('propostas',pv); if(p){ l.proposta_id=p.id; l.obra_id=p.obra_id; l.sem_obra=false; l.cliente_id=V.clienteDaProposta(p)||cv||null; if(!l.unidade)l.unidade=V.uniDaProposta(p); } }
      else if(pv.startsWith('obra:')){ l.proposta_id=null; l.cliente_id=cv||T_(()=>get('obras',l.obra_id).cliente_id,null); }
      else { l.proposta_id=null; l.cliente_id=null; if(!l.obra_id){ l.obra_id=null; l.sem_obra=true; } } }); return l; };
  const sv=FUI.salvar; FUI.salvar=function(id){ const f=T_(()=>FUI.readForm(),null); const antes=new Set(T_(()=>FST.fin.lancamentos.map(x=>x.id),[]));
    const r=sv.apply(this,arguments);
    T_(()=>{ if(!f)return; let o=id?FST.fin.lancamentos.find(x=>x.id===id):FST.fin.lancamentos.find(x=>!antes.has(x.id)); if(!o&&id)o=FST.lancamentos.find(x=>x.id===id); if(!o)return;
      o.proposta_id=f.proposta_id||null; o.cliente_id=f.cliente_id||null; if(f.proposta_id){ o.obra_id=f.obra_id; o.sem_obra=false; } T_(()=>save()); });
    return r; }; }
})();
