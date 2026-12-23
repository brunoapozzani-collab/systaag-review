/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v907) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v907 · FINANCEIRO › A PAGAR E RECEBER — UMA TELA SÓ, EM 3 PASSOS (20/11/2026, escolha do Bruno)
   [A pagar | A receber] · ① A confirmar → ② Em aberto → ③ Pago/Recebido · período · unidade (Todas · TAAG · Acústica · Focal · Pós-venda · Adm) · + Novo
   ① A confirmar = o que OUTRO departamento gerou e o Financeiro ainda não conferiu (comissão e RT das vendas, parcelas de venda do Comercial,
     notas de compra do Estoque, despesas dos técnicos que o gestor já aprovou). Confirmar = conferir código, unidade e obra → vai para Em aberto.
   ② Em aberto = contas confirmadas, ainda não pagas/recebidas (vencimento no período escolhido). Pagar/Receber → vira lançamento.
   ③ Pago/Recebido = o que já saiu/entrou (os lançamentos), no período escolhido.
   + Novo = conta futura lançada pelo próprio Financeiro: única, em parcelas ou mensal, já com o código do plano de contas, unidade, obra e conta —
     quando for paga cai na linha certa da DRE.
   A pagar, A receber e Despesas a aprovar saem do menu e levam para esta tela (as telas antigas continuam existindo por baixo). */
(function(){
'use strict';
if(window.__v907||typeof SCREENS==='undefined'||typeof S==='undefined')return; window.__v907=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const N=v=>(+v||0).toLocaleString('pt-BR');
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const hoje=()=>new Date().toISOString().slice(0,10);
const soma=a=>r2(a.reduce((s,l)=>s+(+l.valor||0),0));
const UNIS=[['','Todas'],['TAAG','TAAG'],['Acústica','Acústica'],['Focal','Focal'],['Pós-venda','TAAG Care'],['Adm','Adm.']];
const ehAdm=u=>/^(corporativo|administrativo|administração|adm)/i.test(u||'');
const unidadeDe=l=>l.unidade||'';
const CONH=['TAAG','Acústica','Focal','Pós-venda'];
const passaUni=(l,u)=>!u||(u==='Adm'?ehAdm(unidadeDe(l)):u==='__sem'?!(CONH.includes(unidadeDe(l))||ehAdm(unidadeDe(l))):unidadeDe(l)===u);
const obraNome=id=>{const o=id&&T_(()=>get('obras',id),null);return o?(o.nome||id):''};
const contaNome=l=>l.conta||T_(()=>(S.db.contas.find(c=>c.id===l.conta_id)||{}).nome,'')||l.banco_planilha||'';
const plano=()=>T_(()=>S.db.fin.plano,[])||[];
const nomeCod=c=>{const p=plano().find(p=>p.code===c)||plano().find(p=>p.code===String(c||'').split('.')[0]);return p?p.nome:''};
const PEDE_OBRA=c=>['100','201','203','204'].includes(String(c||'').split('.')[0]);
const confirmado=l=>!!(l.confirmado_fin||l.origem==='manual'||l.origem==='planilha');
/* v338 (20/12/2026): “① Em aberto” abre com TUDO o que está em aberto — antes abria só o que vence em 30 dias e o número do alto
   (“Em aberto”) escondia as parcelas mais longas: no treino o painel dizia R$ 36.637,00 a receber e a tela R$ 35.600,23. Os períodos continuam como filtro. */
const ST=window.V907=window.V907||{dir:'pagar',passo:'aberto',per:'tudo',perPago:'3m',uni:'',q:'',lim:60};

/* ── dados ── */
function titulos(dir){ return S.db.lancamentos.filter(l=>l.tipo===dir); }
function aConfirmar(dir){ return titulos(dir).filter(l=>!l.pago_em&&!confirmado(l)); }
function despesasFila(){ return T_(()=>S.db.fin.despAprov||[],[]).filter(x=>x.status==='gestor'||x.status==='financeiro'); }
function emAberto(dir){ const t=titulos(dir).filter(l=>!l.pago_em&&confirmado(l)); const h=hoje();
  const lim=ST.per==='tudo'?'9999-12-31':new Date(Date.now()+(+ST.per)*864e5).toISOString().slice(0,10);
  return t.filter(l=>String(l.vencimento||'')<=lim).sort((a,b)=>String(a.vencimento).localeCompare(String(b.vencimento))); }
function pagos(dir){ const tipo=dir==='pagar'?'saida':'entrada'; const h=hoje(); const ini=ST.perPago==='mes'?h.slice(0,8)+'01':ST.perPago==='3m'?new Date(Date.now()-90*864e5).toISOString().slice(0,10):ST.perPago==='ano'?h.slice(0,4)+'-01-01':'0000';
  return T_(()=>FST.lancamentos,[]).filter(l=>l.tipo===tipo&&l.data>=ini&&l.data<=h).sort((a,b)=>String(b.data).localeCompare(String(a.data))); }
function filtra(rows){ const q=ST.q.trim().toLowerCase(); return rows.filter(l=>passaUni(l,ST.uni)&&(!ST.bk||ST.passo!=='aberto'||ST.bkDe(l)===ST.bk)&&(!q||[l.quem,l.favorecido,l.descricao,l.categoria,l.cdc,obraNome(l.obra_id),contaNome(l),l.nf].join(' ').toLowerCase().includes(q))); }

/* ── ações ── */
/* v378 (23/12/2026): quando vence — as quatro barras do alto. Uma conta está em uma só; clicar na barra deixa na lista exatamente aquelas contas */
ST.bkDe=l=>{ const v=String(l.vencimento||''),h=hoje(),a=n=>new Date(Date.now()+n*864e5).toISOString().slice(0,10); return v&&v<h?'venc':v&&v<=a(7)?'7d':v&&v<=a(30)?'30d':'dep'; };
ST.bk='';
ST.set=(k,v)=>{ if(k!=='bk'&&k!=='q'&&k!=='uni')ST.bk=''; else if(k==='bk'&&ST.bk===v)v='';
  /* vindo de um link com o lado no endereço (#/pagrec/pagar), o botão do outro lado não trocava: o endereço mandava de volta */
  if(k==='dir'&&/^#\/pagrec\//.test(location.hash))history.replaceState(null,'','#/pagrec/'+v);
  ST[k]=v;ST.lim=60;renderMain()};
ST.mais=()=>{ST.lim+=120;renderMain()};
ST.pagar=id=>{ const l=S.db.lancamentos.find(x=>x.id===id); if(!l)return; T_(()=>{ (l.tipo==='pagar'?A.pagar:A.receber)(id); }); T_(()=>save()); renderMain(); T_(()=>toast(l.tipo==='pagar'?'Pago — virou lançamento':'Recebido — virou lançamento')); };
ST.confirmar=id=>{ const l=S.db.lancamentos.find(x=>x.id===id); if(!l)return; if(!l.cdc){ ST.abrir(id,true); return; } l.confirmado_fin=true; l.confirmado_em=new Date().toISOString(); T_(()=>save()); renderMain(); T_(()=>toast('Confirmado — está em Em aberto')); };
ST.conferirDesp=id=>{ T_(()=>V184.conferir(id)); };

/* ── detalhe (clique na linha) ── */
function selPlano(v){ return `<input class="form-control form-control-sm" list="v907plano" id="v907cdc" value="${E(v?(codTxt(v)+' · '+nomeCod(v)):'')}" placeholder="código ou nome (ex.: 303.1 aluguel)"><datalist id="v907plano">${plano().map(p=>`<option value="${E(codTxt(p.code)+' · '+p.nome)}">`).join('')}</datalist>`; }
function selObra(id){ return `<input class="form-control form-control-sm" list="v907obras" id="v907obra" value="${E(obraNome(id))}" placeholder="nome da obra / cliente"><datalist id="v907obras">${S.db.obras.filter(o=>!o.merged_into).map(o=>`<option value="${E(o.nome||o.id)}">`).join('')}</datalist>`; }
function selUni(u){ return `<select class="form-select form-select-sm" id="v907uni"><option value="">—</option>${['TAAG','Acústica','Focal','Pós-venda','Corporativo'].map(x=>`<option ${x===u||(x==='Corporativo'&&ehAdm(u))?'selected':''}>${__H(x)}</option>`).join('')}</select>`; }
function selConta(id){ return `<select class="form-select form-select-sm" id="v907conta"><option value="">—</option>${S.db.contas.filter(c=>c.nome!=='SALDO DE ABERTURA (TOTAL)').map(c=>`<option value="${E(c.id)}" ${c.id===id?'selected':''}>${E(c.nome)}</option>`).join('')}</select>`; }
const lerCdc=()=>{const v=(document.getElementById('v907cdc')||{}).value||'';if(/^\s*x\b/i.test(v))return '100.1';const m=/^\s*(\d{3}(?:\.\d+)?)/.exec(v);return m?m[1]:''};
const lerObra=()=>{const v=((document.getElementById('v907obra')||{}).value||'').trim();if(!v)return '';const o=S.db.obras.find(o=>(o.nome||o.id)===v);return o?o.id:null};
function painel(html){ ST.fechar(); document.body.insertAdjacentHTML('beforeend',`<div id="v907dr" style="position:fixed;inset:0;z-index:2000"><div onclick="V907.fechar()" style="position:absolute;inset:0;background:rgba(0,0,0,.35)"></div><div style="position:absolute;right:0;top:0;bottom:0;width:min(560px,100%);background:var(--bs-body-bg,#fff);box-shadow:-10px 0 30px rgba(0,0,0,.2);padding:18px 20px;overflow:auto"><button class="btn-soft" style="float:right" onclick="V907.fechar()">Fechar</button>${html}</div></div>`); }
ST.fechar=()=>{const d=document.getElementById('v907dr');if(d)d.remove()};
const linhaKV=(k,v)=>v===''||v==null?'':`<div class="d-flex justify-content-between gap-3" style="padding:5px 0;border-bottom:1px solid rgba(127,127,127,.15);font-size:13.5px"><span class="sub">${E(k)}</span><span style="text-align:right">${v}</span></div>`;
ST.abrir=(id,paraConfirmar)=>{
  const t=S.db.lancamentos.find(x=>x.id===id);
  if(t){ // título (a pagar / a receber)
    const pago=!!t.pago_em;
    painel(`<div class="sub" style="font-size:12px;font-weight:700">${t.tipo==='pagar'?'A PAGAR':'A RECEBER'} · ${pago?'PAGO '+dBR(t.pago_em):confirmado(t)?'EM ABERTO':'A CONFIRMAR'}</div><h5 class="mt-1">${E(t.quem||t.descricao||t.categoria||'—')}</h5><div style="font-size:26px;font-weight:800">${R(t.valor)}</div><div class="sub mb-2">vence ${dBR(t.vencimento)}</div>
      ${linhaKV('Descrição',E(t.descricao||t.categoria))}${linhaKV('Origem',E(t.origem||''))}${linhaKV('NF',E(t.nf||''))}${linhaKV('Competência',E(t.competencia||''))}
      ${pago?'':`<div class="mt-3"><div class="mb-2"><label class="sub" style="font-size:12px">Código (plano de contas)</label>${selPlano(t.cdc)}</div><div class="row g-2"><div class="col-6"><label class="sub" style="font-size:12px">Unidade</label>${selUni(t.unidade)}</div><div class="col-6"><label class="sub" style="font-size:12px">Conta</label>${selConta(t.conta_id)}</div></div><div class="mt-2"><label class="sub" style="font-size:12px">Obra</label>${selObra(t.obra_id)}</div><div class="row g-2 mt-1"><div class="col-6"><label class="sub" style="font-size:12px">Vencimento</label><input type="date" class="form-control form-control-sm" id="v907venc" value="${E(String(t.vencimento||'').slice(0,10))}"></div><div class="col-6"><label class="sub" style="font-size:12px">Valor</label><input class="form-control form-control-sm" id="v907valor" value="${E(String(t.valor).replace('.',','))}"></div></div>
      <div class="d-flex gap-2 mt-3 flex-wrap"><button class="btn-apple" onclick="V907.salvarTit('${E(t.id)}',${paraConfirmar||!confirmado(t)?'true':'false'})">${paraConfirmar||!confirmado(t)?'Confirmar':'Salvar'}</button>${confirmado(t)?`<button class="btn-soft" onclick="V907.fechar();V907.pagar('${E(t.id)}')">${t.tipo==='pagar'?'Pagar agora':'Receber agora'}</button>`:''}</div><div id="v907msg" class="neg mt-2" style="font-size:13px"></div></div>`}
      `); return; }
  const l=T_(()=>FST.lancamentos.find(x=>x.id===id),null); if(!l)return;
  painel(`<div class="sub" style="font-size:12px;font-weight:700">${l.tipo==='entrada'?'RECEBIDO':l.tipo==='saida'?'PAGO':'TRANSFERÊNCIA'} · ${dBR(l.data)}</div><h5 class="mt-1">${E(l.favorecido||l.descricao||'—')}</h5><div style="font-size:26px;font-weight:800" class="${l.tipo==='saida'?'neg':''}">${R(l.tipo==='saida'?-l.valor:l.valor)}</div>
    ${linhaKV('Descrição',E(l.descricao))}${linhaKV('Código',E((l.cdc||'—')+' '+nomeCod(l.cdc)))}${linhaKV('Conta',E(l.conta||'')+(l.contaDestino?' → '+E(l.contaDestino):''))}${linhaKV('Unidade',E(l.unidade||'—'))}${linhaKV('Obra',E(obraNome(l.obra_id)||(l.sem_obra?'sem obra':'—')))}${linhaKV('Competência',E(l.competencia||''))}${linhaKV('NF',E(l.nf||''))}${linhaKV('Projeto',E(l.projeto||''))}${linhaKV('Revisão',l.revisao?`<span class="neg">${E(l.revisao_motivo||'para revisão')}</span>`:'')}`);
};
ST.salvarTit=(id,confirma)=>{ const t=S.db.lancamentos.find(x=>x.id===id); if(!t)return; const msg=document.getElementById('v907msg');
  const cdc=lerCdc(), ob=lerObra(); if(!cdc){msg.textContent='Escolha o código do plano de contas.';return} if(ob===null){msg.textContent='Obra não encontrada — escolha da lista.';return}
  if(PEDE_OBRA(cdc)&&!ob&&!confirm('Esse código normalmente é de uma obra. Salvar sem obra?'))return;
  const v=+String(document.getElementById('v907valor').value).replace(/\./g,'').replace(',','.'); if(!(v>0)){msg.textContent='Valor inválido.';return}
  Object.assign(t,{cdc,categoria:nomeCod(cdc)||t.categoria,unidade:document.getElementById('v907uni').value||t.unidade,conta_id:document.getElementById('v907conta').value||t.conta_id,obra_id:ob||null,sem_obra:!ob,vencimento:document.getElementById('v907venc').value||t.vencimento,valor:r2(v)});
  if(confirma){t.confirmado_fin=true;t.confirmado_em=new Date().toISOString();}
  T_(()=>save()); ST.fechar(); renderMain(); T_(()=>toast(confirma?'Confirmado':'Salvo')); };

/* ── + Novo (única · parcelas · mensal) ── */
ST.novo=()=>{ const dir=ST.dir;
  painel(`<h5>${dir==='pagar'?'Nova conta a pagar':'Novo valor a receber'}</h5><div class="sub mb-3" style="font-size:13px">Fica em Em aberto até ser ${dir==='pagar'?'paga':'recebida'}; aí vira lançamento na linha certa da DRE.</div>
   <label class="sub" style="font-size:12px">${dir==='pagar'?'Fornecedor / favorecido':'Cliente / pagador'}</label><input class="form-control form-control-sm mb-2" id="v907quem">
   <label class="sub" style="font-size:12px">Descrição</label><input class="form-control form-control-sm mb-2" id="v907desc">
   <div class="mb-2"><label class="sub" style="font-size:12px">Código (plano de contas)</label>${selPlano('')}</div>
   <div class="row g-2"><div class="col-6"><label class="sub" style="font-size:12px">Unidade</label>${selUni('')}</div><div class="col-6"><label class="sub" style="font-size:12px">Conta</label>${selConta('')}</div></div>
   <div class="mt-2"><label class="sub" style="font-size:12px">Obra (custos de obra, comissão, receita)</label>${selObra('')}</div>
   <div class="mt-3"><label class="sub" style="font-size:12px">Como é</label><div class="d-flex gap-3 flex-wrap" style="font-size:14px"><label><input type="radio" name="v907rep" value="u" checked onchange="V907.rep()"> Única</label><label><input type="radio" name="v907rep" value="p" onchange="V907.rep()"> Em parcelas</label><label><input type="radio" name="v907rep" value="m" onchange="V907.rep()"> Todo mês</label></div></div>
   <div class="row g-2 mt-1"><div class="col-6"><label class="sub" style="font-size:12px" id="v907valLb">Valor</label><input class="form-control form-control-sm" id="v907valor" placeholder="0,00"></div><div class="col-6"><label class="sub" style="font-size:12px" id="v907vencLb">Vencimento</label><input type="date" class="form-control form-control-sm" id="v907venc" value="${hoje()}"></div></div>
   <div class="mt-2" id="v907nBox" style="display:none"><label class="sub" style="font-size:12px" id="v907nLb">Quantas</label><input type="number" min="2" max="120" class="form-control form-control-sm" id="v907n" value="3"></div>
   <div id="v907prev" class="sub mt-2" style="font-size:13px"></div>
   <div class="d-flex gap-2 mt-3"><button class="btn-apple" onclick="V907.criar()">Lançar</button><button class="btn-soft" onclick="V907.fechar()">Cancelar</button></div><div id="v907msg" class="neg mt-2" style="font-size:13px"></div>`);
  ['v907valor','v907n','v907venc'].forEach(i=>{const e=document.getElementById(i);if(e)e.addEventListener('input',ST.prev)});
};
ST.rep=()=>{ const r=(document.querySelector('input[name=v907rep]:checked')||{}).value; document.getElementById('v907nBox').style.display=r==='u'?'none':'';
  document.getElementById('v907valLb').textContent=r==='p'?'Valor total (dividido nas parcelas)':r==='m'?'Valor de cada mês':'Valor';
  document.getElementById('v907vencLb').textContent=r==='u'?'Vencimento':'1º vencimento'; document.getElementById('v907nLb').textContent=r==='p'?'Número de parcelas':'Número de meses'; ST.prev(); };
function plano_(){ const r=(document.querySelector('input[name=v907rep]:checked')||{}).value||'u'; const v=+String(document.getElementById('v907valor').value||'').replace(/\./g,'').replace(',','.'); const n=r==='u'?1:Math.max(2,Math.min(120,+document.getElementById('v907n').value||2)); const d0=document.getElementById('v907venc').value;
  const out=[]; if(!(v>0)||!d0)return {r,out}; const cada=r==='p'?Math.floor(v/n*100)/100:v; let resto=r==='p'?r2(v-cada*n):0;
  for(let i=0;i<n;i++){ const d=new Date(d0+'T12:00:00'); d.setMonth(d.getMonth()+i); out.push({venc:d.toISOString().slice(0,10),valor:r2(cada+(i===n-1?resto:0)),i:i+1,n}); } return {r,out}; }
ST.prev=()=>{ const {out}=plano_(); const el=document.getElementById('v907prev'); if(!el)return; el.innerHTML=out.length>1?`${out.length} lançamentos: ${out.slice(0,4).map(x=>dBR(x.venc)+' '+R(x.valor)).join(' · ')}${out.length>4?' …':''} = <b>${R(soma(out.map(x=>({valor:x.valor}))))}</b>`:''; };
ST.criar=()=>{ const msg=document.getElementById('v907msg'); const quem=document.getElementById('v907quem').value.trim(); const cdc=lerCdc(), ob=lerObra(); const {r,out}=plano_();
  if(!quem){msg.textContent='Diga para quem é.';return} if(!cdc){msg.textContent='Escolha o código do plano de contas — é ele que põe na linha certa da DRE.';return} if(ob===null){msg.textContent='Obra não encontrada — escolha da lista.';return} if(!out.length){msg.textContent='Valor e vencimento.';return}
  const grupo='g'+Date.now().toString(36); const desc=document.getElementById('v907desc').value.trim(); const uni=document.getElementById('v907uni').value; const conta=document.getElementById('v907conta').value;
  for(const x of out){ S.db.lancamentos.push({id:'l_'+Math.random().toString(36).slice(2,10),tipo:ST.dir,origem:'manual',origem_id:null,valor:x.valor,vencimento:x.venc,pago_em:null,categoria:nomeCod(cdc)||desc,cdc,quem,descricao:desc+(x.n>1?` (${x.i}/${x.n})`:''),unidade:uni,obra_id:ob||null,sem_obra:!ob,conta_id:conta||null,competencia:x.venc.slice(0,7),confirmado_fin:true,grupo,criado_em:new Date().toISOString(),repeticao:r}); }
  T_(()=>{ if(window.FD1&&FD1.stampAll)FD1.stampAll(); }); T_(()=>save()); ST.fechar(); ST.passo='aberto'; if(ST.per!=='tudo'&&out[out.length-1].venc>new Date(Date.now()+(+ST.per)*864e5).toISOString().slice(0,10))ST.per='tudo'; renderMain(); T_(()=>toast(out.length>1?out.length+' lançamentos criados':'Lançado')); };

/* ── tela ── */
SCREENS.pagrec=function(arg){
  if(arg==='pagar'||arg==='receber')ST.dir=arg;
  const dir=ST.dir, P=dir==='pagar';
  const conf=aConfirmar(dir), desp=P?despesasFila():[], aberto=emAberto(dir), pg=pagos(dir);
  const base=ST.passo==='confirmar'?conf:ST.passo==='pago'?pg:aberto;
  const rows=filtra(base);
  const passos=[['confirmar',`① A confirmar <b>${N(conf.length+desp.length)}</b>`],['aberto',`② Em aberto <b>${R(soma(aberto))}</b>`],['pago',`③ ${P?'Pago':'Recebido'} <b>${R(soma(pg))}</b>`]];
  const uniTot=u=>soma(base.filter(l=>passaUni(l,u)));
  const th=ST.passo==='pago'?'<th>Data</th>':'<th>Vencimento</th>';
  const linha=l=>{ const t=ST.passo!=='pago'; const atraso=t&&String(l.vencimento)<hoje();
    const acao=ST.passo==='confirmar'?`<button class="btn-apple" style="padding:3px 10px;font-size:12px" onclick="event.stopPropagation();V907.confirmar('${E(l.id)}')">Confirmar</button>`:ST.passo==='aberto'?`<button class="btn-soft" style="padding:3px 10px;font-size:12px" onclick="event.stopPropagation();V907.pagar('${E(l.id)}')">${P?'Pagar':'Receber'}</button>`:'';
    return `<tr style="cursor:pointer" onclick="V907.abrir('${E(l.id)}')"><td style="white-space:nowrap" class="${atraso?'neg':''}">${dBR(t?l.vencimento:l.data)}</td><td><div style="max-width:180px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(l.quem||l.favorecido||'—')}</div></td><td><div style="max-width:235px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(l.descricao||l.categoria||'')}</div><div class="sub" style="font-size:11px">${E(codTxt(l.cdc)||'sem código')}${l.cdc?' · '+E(nomeCod(l.cdc)):''}</div></td><td>${E(ehAdm(l.unidade)?'Adm.':l.unidade==='Pós-venda'?'TAAG Care':(l.unidade||'—'))}<div class="sub" style="font-size:12px;white-space:nowrap">${E(contaNome(l))}</div></td><td><div style="max-width:140px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${E(obraNome(l.obra_id)||'')}</div></td><td class="text-end" style="white-space:nowrap;font-weight:700">${R(l.valor)}</td><td class="text-end">${acao}</td></tr>`; };
  const despHtml=ST.passo==='confirmar'&&desp.length?`<div class="card p-3 mb-2"><h6 class="mb-2">Despesas dos técnicos e departamentos</h6><table class="table table-sm mb-0"><tbody>${desp.map(x=>`<tr><td>${dBR(x.em)}</td><td>${E(x.descricao)}<div class="sub" style="font-size:11px">${E(obraNome(x.obra_id))} · lançada por ${E(x.por||'')}</div></td><td class="text-end">${R(x.valor)}</td><td class="text-end">${x.status==='financeiro'?`<button class="btn-apple" style="padding:3px 10px;font-size:12px" onclick="V907.conferirDesp('${E(x.id)}')">Conferir e lançar</button>`:'<span class="sub" style="font-size:12px">esperando o gestor aprovar</span>'}</td></tr>`).join('')}</tbody></table></div>`:'';
  const vazio=ST.passo==='confirmar'?`Nada para confirmar. Aqui aparecem comissão e RT das vendas, parcelas de venda do Comercial, notas de compra do Estoque e despesas dos técnicos — tudo o que outro departamento gerou.`:'Nada neste período.';
  const opc=(on,v,t)=>`<option value="${v}"${on?' selected':''}>${t}</option>`;
  const semU=uniTot('__sem');
  const selU=`<select class="form-select" aria-label="Unidade" onchange="V907.set('uni',this.value)">${UNIS.map(([k,t])=>opc(ST.uni===k,k,(k?t:'Todas as unidades')+' · '+R(uniTot(k)))).join('')}${semU||ST.uni==='__sem'?opc(ST.uni==='__sem','__sem','sem unidade · '+R(semU)):''}</select>`;
  const selP=ST.passo==='pago'?`<select class="form-select" aria-label="Período" onchange="V907.set('perPago',this.value)">${[['mes','Este mês'],['3m','3 meses'],['ano','Este ano'],['tudo','Tudo']].map(([k,t])=>opc(ST.perPago===k,k,t)).join('')}</select>`
    :ST.passo==='aberto'?`<select class="form-select" aria-label="Período" onchange="V907.set('per',this.value)">${[['tudo','Todos os vencimentos'],['30','Próximos 30 dias'],['90','Próximos 3 meses'],['180','Próximos 6 meses']].map(([k,t])=>opc(ST.per===k,k,t)).join('')}</select>`:'';
  /* a resposta: o que já passou do dia, o que vem agora, o que pode esperar (as mesmas contas da lista, na unidade escolhida) */
  const vazia=ST.passo==='aberto'&&ST.per==='tudo'&&!aberto.length;   /* nada em aberto: a resposta do alto basta */
  let alto='';
  if(ST.passo==='aberto'){ const L=aberto.filter(l=>passaUni(l,ST.uni)), B=[['venc',P?'Vencido':'Atrasado'],['7d','Em 7 dias'],['30d','Em 30 dias'],['dep','Depois']].map(([k,t])=>{const x=L.filter(l=>ST.bkDe(l)===k);return {k,t,n:x.length,v:soma(x)}});
    const mx=Math.max(1,...B.map(b=>b.v)), a=B[0], b7=B[1], tot=soma(L), cts=n=>N(n)+(n===1?' conta':' contas');
    const tit=!L.length?(P?'Nenhuma conta em aberto.':'Nada a receber agora.'):a.n?(P?`${R(a.v)} já venceram`:`${R(a.v)} em atraso`):b7.n?(P?`${R(b7.v)} vencem em 7 dias`:`${R(b7.v)} entram em 7 dias`):(P?'Nada vence nesta semana':'Nenhum cliente atrasado');
    const sub=!L.length?(P?'Uma conta nasce aqui quando uma compra é aprovada, ou em “Nova conta a pagar”.':'As parcelas de uma venda nascem aqui quando ela vira Vendido.'):a.n?(P?`${cts(a.n)} para pagar primeiro.`:`${cts(a.n)} de clientes para cobrar hoje.`):b7.n?cts(b7.n)+'.':(P?'Nenhuma conta vencida.':'Todos os pagamentos estão no prazo.');
    alto=`<div class="nvh"><div><h2>${tit}</h2><p>${sub}</p>${!L.length?'':`<p class="tt">Em aberto: <b>${R(tot)}</b> em ${cts(L.length)}${P?'':', dinheiro que ainda não entrou'}</p>`}</div>${L.length?`<div class="nvb">${B.map(b=>`<button type="button" class="${b.k==='venc'&&b.n?'hot':''} ${ST.bk===b.k?'on':''}" ${b.n?'':'disabled'} aria-pressed="${ST.bk===b.k}" aria-label="${b.t}: ${R(b.v)}, ${cts(b.n)}" onclick="V907.set('bk','${b.k}')"><b>${R(b.v)}</b><i style="height:${b.v?Math.max(4,b.v/mx*100):2}px"></i><span>${b.t}</span><small>${cts(b.n)}</small></button>`).join('')}</div>`:''}</div>`; }
  return `<div class="v907root"><div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3"><h1 class="h1 mb-0">A pagar e receber</h1><div class="d-flex gap-2 flex-wrap"><button class="btn-apple" onclick="V907.novo()"><i class="bi bi-plus-lg me-1"></i>${P?'Nova conta a pagar':'Novo a receber'}</button></div></div>
  <div class="d-flex gap-3 flex-wrap align-items-center mb-3"><div class="nvseg">${[[P,'A pagar','pagar'],[!P,'A receber','receber']].map(([on,t,d])=>`<button class="${on?'on':''}" aria-pressed="${on}" onclick="V907.set('dir','${d}')">${t}</button>`).join('')}</div><div class="nvseg leve">${passos.map(([k,t])=>`<button class="${ST.passo===k?'on':''}" aria-pressed="${ST.passo===k}" onclick="V907.set('passo','${k}')">${t}</button>`).join('')}</div></div>
  ${alto}
  ${vazia?'':`<div class="d-flex gap-2 flex-wrap align-items-center mb-2 nvfil"><input class="form-control" type="search" aria-label="Procurar" placeholder="Procurar nome, descrição ou obra" value="${E(ST.q)}" onchange="V907.set('q',this.value)">${selP}${selU}${ST.bk?`<button class="btn-soft" onclick="V907.set('bk','${ST.bk}')"><i class="bi bi-x-lg me-1"></i>${({venc:P?'Vencido':'Atrasado','7d':'Em 7 dias','30d':'Em 30 dias',dep:'Depois'})[ST.bk]}</button>`:''}</div>
  <div class="sub mb-2">${N(rows.length)} ${rows.length===1?'conta':'contas'} · ${R(soma(rows))}</div>`}
  ${despHtml}
  ${rows.length?`<div class="card"><div class="tblwrap"><table class="table table-sm mb-0" style="font-size:13.5px"><thead><tr>${th}<th>${P?'Fornecedor':'Cliente'}</th><th>Descrição · código</th><th>Unidade · conta</th><th>Obra</th><th class="text-end">Valor</th><th></th></tr></thead><tbody>${rows.slice(0,ST.lim).map(linha).join('')}</tbody></table></div>${rows.length>ST.lim?`<div class="p-2 text-center"><button class="btn-soft" onclick="V907.mais()">Mostrar mais (${N(rows.length-ST.lim)} restantes)</button></div>`:''}</div>`:vazia?'':`<div class="card p-4 sub">${vazio}</div>`}${rows.length?`<div class="sub mt-1" style="font-size:12px">Mostrando ${N(Math.min(rows.length,ST.lim))} de ${N(rows.length)}</div>`:''}</div>`;
};
T_(()=>{ LABEL.pagrec='A pagar e receber'; SEC_OF.pagrec='fin'; if(typeof OWNER==='object')OWNER.pagrec=OWNER.fhoje||'fin'; });
T_(()=>{ if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.pagrec=['lancamentos','fin']; });
/* menu: A pagar, A receber e Despesas a aprovar viram um item só */
T_(()=>{ if(typeof FS==='object'&&Array.isArray(FS.MENU)){ const M=FS.MENU; const i=Math.max(0,M.findIndex(([k])=>k==='pagar')); for(let j=M.length-1;j>=0;j--)if(['pagar','receber','despaprov'].includes(M[j][0]))M.splice(j,1); if(!M.some(([k])=>k==='pagrec'))M.splice(i,0,['pagrec','A pagar e receber','bi-arrow-left-right']); } });
/* as rotas antigas levam para cá (a tela antiga continua em V907.legacy) */
ST.legacy={}; ['pagar','receber','despaprov'].forEach(k=>{ const f=SCREENS[k]; if(!f)return; ST.legacy[k]=f; SCREENS[k]=function(){ let h0=''; try{ h0=f.apply(this,arguments); }catch(e){} const alvo=k==='despaprov'?'#/pagrec/pagar':'#/pagrec/'+k; if(k==='despaprov')ST.passo='confirmar'; setTimeout(()=>{ if(location.hash.indexOf('#/'+k)===0)location.replace(alvo); },0); /* v346 (21/12): o carimbo da sonda de saúde da folha (data-ffosonda) segue na página de passagem — sem ele, abrir um link
   antigo (#/pagar, #/pagar/vencidos) mostrava o alarme vermelho "Instalação incompleta do fechamento da folha" (falso). */
const selo=(String(h0).match(/<[^>]*data-ffosonda="[^"]*"[^>]*>/)||[''])[0]; return location.hash.indexOf('#/'+k)===0?'<div class="p-4 sub">Abrindo A pagar e receber…</div>'+(selo?selo+'</span>':''):h0; }; });
})();
