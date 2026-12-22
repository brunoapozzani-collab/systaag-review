/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v916) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v916 · O LAÇO DA OBRA (22/11/2026 — Bruno)
   "O Estoque liga o custo dos equipamentos à obra; o Comercial (proposta) é quem põe a obra/proposta no Financeiro;
    qualquer outra despesa ligada à obra, ao cliente, à unidade — tudo pelos Lançamentos."
   Regras (respostas dele em 22/11):
   1. CONTRATADO da obra = soma das propostas VENDIDAS no Comercial (valor registrado; sem ele, o total do editor) — não espera "confirmação" do Financeiro.
      Proposta vendida sem valor → "sem valor" (nunca R$ 0).
   2. CUSTO REAL da obra = saídas dos Lançamentos ligadas à obra (Uber, hotel, diárias, terceiros, frete, compra direta…)
      + equipamento que o Estoque deu saída para a obra, a CUSTO DE COMPRA.
      Compra de equipamento para estoque (Projeto "X") não é custo de ninguém até sair do Estoque.
      Compra de equipamento já feita PARA a obra (lançamento 201.1/201.9 com obra) é custo da obra e CMV da DRE no mês.
   3. CUSTO PREVISTO = o custo da própria proposta (equipamento + mão de obra do arquivo; ou a lista de itens) — só
      para comparar; nunca entra no resultado real nem na DRE.
   4. Hades é pessoal: todo lançamento da Hades (conta, favorecido, descrição ou projeto) fica fora da DRE.
   5. Perna de "transferência entre contas" e empréstimo recebido lançados como receita (100.x) não são receita: ficam fora da DRE (o caixa não muda).
   6. Recebimento sem unidade: pela proposta citada (se existe, a unidade dela); se a proposta não existe no SYSTAAG,
      pelo número (5 dígitos 12xxx/13xxx = TAAG · 10xxxx/50xxxx = Pós-venda · 33xxxx/34xxxx = Focal · 20xxxx = Acústica)
      e ela vai para a lista "propostas a cadastrar" do Comercial; RT/rebate de fornecedor → TAAG; restituição → Administração.
   7. Centro de custo não existe mais (21/11): sai do formulário de lançamento. */
(function(){
'use strict';
if(window.__v916)return; window.__v916=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const E=x=>String(x??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const V=window.V916={};

/* ───────── A · regras de dados (uma vez por lançamento; o que a pessoa mudar depois vale) ───────── */
const txt=l=>norm([l.conta,l.favorecido,l.descricao,(l.planilha||{}).Projeto,(l.planilha||{}).Sacado,(l.planilha||{}).Fornecedores].join(' '));
const numDe=s=>String(s||'').replace(/\D/g,'');
const refProposta=l=>{ const t=(l.descricao||'')+' '+((l.planilha||{}).Projeto||''); const m=t.match(/PROP(?:OSTA)?\.?\s*(?:N[ºo°]?\s*)?(\d{1,3}(?:\.\d{3})+|\d{4,6})/i); return m?numDe(m[1]):''; };
V.unidadePeloNumero=n=>{ n=numDe(n); if(n.length===5)return 'TAAG'; if(n.length===6){ const p=n.slice(0,2); if(p==='10'||p==='50')return 'Pós-venda'; if(p==='33'||p==='34')return 'Focal'; if(p==='20')return 'Acústica'; } return ''; };
const UNI_LINHA={taag:'TAAG',acustica:'Acústica',focal:'Focal',posvenda:'Pós-venda'/* v368: a CHAVE gravada é 'Pós-venda'; "TAAG Care" é só o nome na tela */};
V.regras=()=>{ const db=S.db; const F=db.fin=db.fin||{}; const L=F.lancamentos||[]; if(!L.length)return null;
  const st=F.v916=F.v916||{feitos:{},faltando:{}}; const ovr=F.dre_ovr=F.dre_ovr||{}; const mot=F.dre_ovr_motivo=F.dre_ovr_motivo||{};
  const byNum={}; (db.propostas||[]).forEach(p=>{ const n=numDe(p.numero); if(n)byNum[n]=p; });
  let n=0; const fora=(l,m)=>{ if(ovr[l.id]===undefined||mot[l.id]){ ovr[l.id]=false; mot[l.id]=m; } st.feitos[l.id]=m; n++; };
  L.forEach(l=>{ if(!l||st.feitos[l.id])return; const t=txt(l); const rec=l.tipo==='entrada'&&/^100/.test(String(l.cdc||''));
    if(/\bhades\b/.test(t)){ fora(l,'Hades é pessoal'); return; }
    if(rec&&/transfer/.test(norm((l.descricao||'')+' '+((l.planilha||{}).Projeto||'')))){ fora(l,'perna de transferência entre contas — não é receita'); return; }
    if(rec&&/emprestimo|financiamento|capital de giro|fgi peac|pronampe/.test(t)){ fora(l,'empréstimo recebido — é dívida, não receita'); return; }
    if(rec&&/saiu do banco .* foi para|entre contas/.test(t)){ fora(l,'perna de transferência entre contas — não é receita'); return; }
    if(rec&&!l.unidade){ const r=refProposta(l); const p=r&&byNum[r];
      if(p){ l.unidade=T_(()=>FX1.unidadeDaProposta(p),'')||UNI_LINHA[p.linha]||'TAAG'; if(!l.proposta_id)l.proposta_id=p.id; if(!l.obra_id&&p.obra_id){ l.obra_id=p.obra_id; l.sem_obra=false; } st.feitos[l.id]='unidade pela proposta '+p.numero; n++; return; }
      if(r&&V.unidadePeloNumero(r)){ l.unidade=V.unidadePeloNumero(r); st.faltando[r]=r2((st.faltando[r]||0)+(+l.valor||0)); st.feitos[l.id]='unidade pelo número da proposta '+r+' (não cadastrada)'; n++; return; }
      if(/\brt\b|reserva tecnica|rebate|bonifica|comissao para taag/.test(t)){ l.unidade='TAAG'; st.feitos[l.id]='RT de fornecedor → TAAG'; n++; return; }
      if(/restitui/.test(t)){ l.unidade='Corporativo'; st.feitos[l.id]='restituição → Administração'; n++; return; } }
  });
  if(n){ T_(()=>V911.revTudo()); T_(()=>save()); }
  return n; };
V.faltando=()=>Object.entries(T_(()=>S.db.fin.v916.faltando,{})||{}).sort((a,b)=>b[1]-a[1]);
const roda=()=>{ if(T_(()=>S.db.fin.lancamentos.length,0))return T_(()=>V.regras(),0); setTimeout(roda,1500); };
roda();

/* ───────── B · DRE: compra de equipamento JÁ PARA A OBRA é CMV do mês ───────── */
/* v248: a compra feita por PEDIDO DE COMPRA do próprio SYSTAAG entra no Estoque (cada unidade com o seu custo) e o custo chega
   à obra — e à DRE — pela SAÍDA do Estoque. O pagamento desse pedido não é CMV de novo, mesmo trazendo a obra: contaria duas vezes
   (medido no treino: R$ 32.310,00 pagos à FOCAL + os mesmos equipamentos saindo do Estoque). Compra lançada direto em Lançamentos
   com a obra (sem pedido, sem estoque) continua sendo CMV do mês — a regra 2 do cabeçalho. */
const viaEstoque=l=>{ if(!l||!l.erp)return false; const t=T_(()=>S.db.lancamentos.find(x=>x.id===l.erp),null); return !!(t&&t.origem==='pedido'); };
const ehCompraParaObra=p=>{ const l=p&&p.l; const cd=String(p.cdc||(l&&l.cdc)||''); return /^201\.(1|9)$/.test(cd)&&l&&l.obra_id&&l.obra_id!=='empresa'&&p.tipo!=='entrada'&&!viaEstoque(l); };
const _lin=V914.linha; V914.linha=p=>{ const k=_lin(p); if(k)return k; return ehCompraParaObra(p)?'cmv':k; };
V.cmvDireto=(m,uni)=>{ let s=0,n=0; (T_(()=>V914.pecas(String(m).slice(0,7),uni||''),[])||[]).forEach(p=>{ if(!ehCompraParaObra(p))return; s+=(p.tipo==='entrada'?-1:1)*(+p.valor||0); n++; }); return {v:r2(s),n}; };
if(typeof FS==='object'&&typeof FS.dre==='function'&&!FS.dre.__v916){ const _d=FS.dre;
  const w=function(m,uni){ const d=_d.apply(this,arguments); if(!d||typeof d!=='object'||d.__v916)return d;
    T_(()=>{ const k=V.cmvDireto(m,uni); d.cmv_direto=k.v; if(k.v){ d.cmv=r2((+d.cmv||0)+k.v); d.mc=r2((+d.mc||0)-k.v); d.ebitda=r2((+d.ebitda||0)-k.v); d.res=r2((+d.res||0)-k.v); d.mcPct=d.receita?d.mc/d.receita:0; } d.__v916=true; }); return d; };
  w.__v916=true; FS.dre=w; }

/* ───────── C · a obra no Financeiro: contratado do Comercial, custo real = lançamentos + saídas do Estoque ───────── */
let MEMO=null, MEMO_T=0;
let MEMO_K='';
/* v318 (16/12/2026): o custo real da obra lê também o que foi PAGO pelos títulos (A pagar → Pagar): RT do parceiro (203.1),
   comissões (203.x), frete, terceiros… Antes só contava o que estava na lista crua de Lançamentos, e a RT e a comissão já pagas
   ficavam fora — a obra parecia mais lucrativa do que é. Fica de fora só a conta do pedido de compra de equipamento
   (201.1/201.9 nascida do pedido): esse equipamento entra na obra pela SAÍDA do Estoque, a custo de compra — contar os dois dobraria. */
/* v337 (17/12/2026): lançamento estornado e o seu estorno somam zero — nenhum dos dois conta na obra (o almoço de R$ 250 estornado
   continuava no custo real, e o estorno aparecia como dinheiro recebido do cliente). A mesma regra da v124. */
V.lancObra=oid=>{ const out=[];
  T_(()=>S.db.fin.lancamentos.forEach(l=>{ if(l&&l.tipo==='saida'&&!l.estorno_de&&!l.estornado_por&&l.obra_id&&(!oid||l.obra_id===oid))out.push(l); }));
  T_(()=>{ const tit={}; (S.db.lancamentos||[]).forEach(t=>{ if(t)tit[t.id]=t; });
    (FST.lancamentos||[]).forEach(l=>{ if(!l||l.fonte!=='erp'||l.tipo!=='saida'||!l.obra_id||(oid&&l.obra_id!==oid))return;
      const t=tit[l.erp]||tit[String(l.id||'').replace(/^erp:/,'')]; if(t&&t.origem==='pedido'&&/^201\.(1|9)$/.test(String(l.cdc||t.cdc||'')))return;
      out.push(l); }); });
  return out; };
const memo=()=>{ const now=Date.now(); const key=[T_(()=>S.db.fin.lancamentos.length,0),T_(()=>(S.db.lancamentos||[]).reduce((a,t)=>a+(t&&t.pago_em?1:0),0),0),T_(()=>(S.db.saidas||[]).length,0),T_(()=>S.db.propostas.length,0),window.__finVer||0].join(':'); if(MEMO&&key===MEMO_K&&now-MEMO_T<300)return MEMO; MEMO_K=key;
  const vend={}; (S.db.propostas||[]).forEach(p=>{ if(!p.obra_id||!p.vendida_em||/cancel/.test(String(p.estado||'')))return; (vend[p.obra_id]=vend[p.obra_id]||[]).push(p); });
  const est={}; T_(()=>V913.saidas(),[]).forEach(x=>{ if(!x.obra_id)return; const e=est[x.obra_id]=est[x.obra_id]||{v:0,n:0,cat:0}; e.v+=x.custo; e.n++; if(x.fonte!=='compra')e.cat++; });
  const lan={}; V.lancObra().forEach(l=>{ lan[l.obra_id]=(lan[l.obra_id]||0)+(+l.valor||0); });
  MEMO={vend,est,lan}; MEMO_T=now; return MEMO; };
/* valor da proposta: o valor de venda registrado (METAS/arquivo); sem ele, o total que o próprio editor calcula (M.resumo) */
V.valorProposta=p=>{ if(+p.valor_venda>0)return r2(+p.valor_venda); const t=T_(()=>M.resumo(p).tot,0); return +t>0?r2(+t):0; };
/* custo previsto: o do arquivo da proposta (equipamento + mão de obra); sem ele, o plano do editor (FN.propPlano: equipamento a custo de catálogo + mão de obra + impostos + comissão + RT + frete) */
V.custoProposta=p=>{ const xl=p.xl||{}; if(typeof xl.custo_eq==='number'||typeof xl.custo_mo==='number')return r2((+xl.custo_eq||0)+(+xl.custo_mo||0));
  const tem=(p.blocos||[]).some(b=>(b.itens||[]).length); if(!tem)return null; const c=T_(()=>FN.propPlano(p).custo,null); return c==null?null:r2(c); };
/* v318 (16/12/2026): as diárias apontadas na obra (Operação › apontamento) × o custo da diária (Base › Serviços & diárias)
   entram no custo real da obra — regra do Bruno de 29/10 ("o custo do técnico na obra é a diária × dias trabalhados; salário não é rateado").
   Antes ficavam só na ficha da obra e o Resultado por obra mostrava R$ 0,00 de mão de obra. */
V.diarias=o=>{ const d=T_(()=>o.fin_real.dias,null)||{}; const rt=T_(()=>S.db.rates,null)||{}; let v=0,n=0;
  Object.keys(d).forEach(k=>{ const q=+d[k]||0; if(!(q>0))return; n+=q; v+=q*(+((rt[k]||{}).custo)||0); }); return {v:r2(v),n:r2(n)}; };
V.obra=o=>{ const K=memo(); const ps=K.vend[o.id]||[]; const vs=ps.map(V.valorProposta);
  const prev=ps.map(V.custoProposta); const e=K.est[o.id]||{v:0,n:0,cat:0};
  return { propostas:ps, contratado:r2(vs.reduce((a,v)=>a+v,0)), semValor:vs.filter(v=>!v).length,
    custoPrev:prev.some(v=>v!=null)?r2(prev.reduce((a,v)=>a+(v||0),0)):null, semLista:prev.filter(v=>v==null).length,
    equipEstoque:r2(e.v), equipN:e.n, equipCatalogo:e.cat }; };
if(typeof FS==='object'&&typeof FS.obraRow==='function'&&!FS.obraRow.__v916){ const _r=FS.obraRow;
  const w=function(o){ const x=_r.apply(this,arguments); if(!x||!o)return x; T_(()=>{ const k=V.obra(o);
      x.v916=k; if(k.propostas.length){ x.contratado=k.contratado; }
      x.custoPrev=k.custoPrev==null?0:k.custoPrev;
      /* custo real = só o que está nos Lançamentos ligado à obra + o que o Estoque mandou (custo de compra) — a mesma base da DRE */
      const lanc=memo().lan[o.id]||0;
      const dz=V.diarias(o); x.diarias=dz.v; x.diariasN=dz.n; x.planilha=r2(lanc); x.custoReal=r2(lanc+k.equipEstoque+dz.v);
      x.lucroPrev=r2(x.contratado-x.custoPrev); x.receitaR=x.contratado; x.lucroReal=r2(x.contratado-x.custoReal);
      x.margem=x.contratado?(x.contratado-x.custoReal)/x.contratado:0; }); return x; };
  w.__v916=true; FS.obraRow=w; }
/* a tela Obras: "sem valor" em vez de R$ 0; custo previsto "sem lista"; a régua diz de onde vem cada número */
T_(()=>{ const f=SCREENS.fobras; if(!f||f.__v916)return; const w=function(arg){ const h=f.apply(this,arguments); if(arg||typeof h!=='string')return h; return T_(()=>{
  const d=__DIV(); d.innerHTML=h; const t=d.querySelector('#fs_obras'); if(!t)return h;
  const ths=[...t.querySelectorAll('thead th')].map(x=>x.textContent.trim()); const iC=ths.indexOf('Contratado'), iP=ths.indexOf('Custo previsto'), iLP=ths.indexOf('Lucro previsto'), iLR=ths.indexOf('Lucro real'), iM=ths.indexOf('Margem');
  t.querySelectorAll('tbody tr').forEach(tr=>{ const m=/#\/fobras\/([^'"]+)/.exec(tr.getAttribute('onclick')||''); if(!m)return; const o=T_(()=>get('obras',m[1]),null); if(!o)return; const k=V.obra(o); const td=tr.children;
    if(k.propostas.length&&!k.contratado&&td[iC]){ td[iC].innerHTML='<span class="chip">sem valor</span>'; if(td[iLP])td[iLP].innerHTML='<span class="sub">—</span>'; if(td[iLR])td[iLR].innerHTML='<span class="sub">aguardando valor</span>'; if(td[iM])td[iM].innerHTML='<span class="sub">—</span>'; }
    else if(k.semValor&&td[iC])td[iC].insertAdjacentHTML('beforeend',`<div class="sub" style="font-size:11px">+ ${k.semValor} proposta(s) sem valor</div>`);
    if(k.custoPrev==null&&td[iP]){ td[iP].innerHTML='<span class="sub">sem lista</span>'; if(td[iLP]&&k.contratado)td[iLP].innerHTML='<span class="sub">—</span>'; }
  });
  d.querySelectorAll('.sub').forEach(s=>{ if(/^Contratado = propostas/.test(s.textContent.trim()))s.innerHTML='<b>Contratado</b> = propostas vendidas no Comercial (sem valor → "sem valor") · <b>Recebido</b> = recebimentos dos Lançamentos ligados à obra · <b>Custo real</b> = saídas dos Lançamentos ligadas à obra + equipamento que o Estoque mandou para a obra, a custo de compra · <b>Custo previsto</b> = custo da própria proposta (só comparação) · <b>Lucro real</b> = contratado − custo real.'; });
  return d.innerHTML; },h); }; w.__v916=true; SCREENS.fobras=w; });

/* ───────── D · formulário de lançamento: sem Centro de custo ───────── */
T_(()=>{ const s=document.createElement('style'); s.textContent='#w_cc{display:none!important}'; document.head.appendChild(s); });
})();
