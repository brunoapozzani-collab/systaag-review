/* =====================================================================================================
   v245 · A OBRA NO FINANCEIRO, SIMPLES (Bruno, 29/11/2026)
   “Tem coisa demais no Financeiro. Basta o que o Comercial tem na proposta e depois as despesas durante a obra.
    Está pesado e repetitivo.”
   Financeiro › Obras › uma obra (#/fobras/<id>) passa a ser UMA página, de cima para baixo:
     A · cabeçalho (cliente · obra · unidade · filial · consultor · situação · propostas) + avanço físico numa linha;
     B · três números: Vendido · Gasto até agora · Sobra hoje, com a conta escrita embaixo;
     C · UMA tabela “O que foi vendido × o que já foi gasto”: as linhas são as do cartão de margem da proposta
         (Total · custo equipamentos · custo mão de obra · impostos · RT · bonificação · = Margem TAAG);
     D · UMA lista “Despesas da obra”: o que foi gasto durante a obra e não é linha da proposta;
     E · “Dinheiro da obra”: recebido · a receber · pago · a pagar;
     F · “Propostas vinculadas”, “Notas fiscais & cadeia de status” e os quadros do Pós-venda (quando existem).
   Saem desta página (as funções continuam existindo para as outras telas): a caixa de ajuda, os quatro cartões antigos,
   o quadro de cinco colunas, “A conta da obra”, os dois “De onde vem o custo real”, o cartão de viagem, “Diárias vendidas ×
   executadas” (vira uma nota na linha da mão de obra), a ponte de compromissos e “Rentabilidade em andamento”.

   UMA FONTE POR NÚMERO — nada é calculado de novo aqui:
     · coluna “Na proposta”  = M.resumo(p) de cada proposta vendida da obra (a mesma função do cartão de margem);
     · coluna “Realizado”    = os termos de FC.ponteObra(obra) — a ponte do custo real que já existia (equipamento entregue
                               a custo, diárias apontadas × custo da diária, impostos lançados, comissões e RT liberadas).
                               RT e bonificação são as duas metades de “Comissões e RT liberadas”, separadas pelo papel do
                               título (rt × consultor);
     · “Gasto até agora”     = FS.obraRow(obra).custoReal — o MESMO “Custo real” da lista de Obras;
     · “Despesas da obra”    = Gasto − linhas da proposta já realizadas; a lista mostra registro por registro e fecha;
     · “Dinheiro da obra”    = FN.obra(obra).recebido / .aRec e os títulos a pagar da obra (FC.comprometidoDaObra).
   Este arquivo é o ÚLTIMO a embrulhar SCREENS.fobras: os blocos antigos não voltam por outro embrulho.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v245)return;window.__v245=true;
const V=window.V245={};
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>T(()=>FI.fmt(v),(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}));
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const pc1=v=>((+v||0)*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const data=s=>String(s||'').slice(0,10);            /* fica aaaa-mm-dd: a camada de datas mostra dd/mm/aaaa */
const soma=(a,f)=>r2((a||[]).reduce((x,y)=>x+(+f(y)||0),0));
const CAT_COM='Comissão / RT';

/* ───────────────────────── os números (uma função: a tela e os testes leem daqui) ───────────────────────── */
V.dados=function(oid){
  const o=T(()=>get('obras',oid),null);if(!o)return null;
  const r=T(()=>FN.obra(o),null);
  const x=T(()=>FS.obraRow(o),{})||{};
  const prs=(r&&Array.isArray(r.prs))?r.prs:[];
  const res=prs.map(p=>({p,R:M.resumo(p)}));
  const S_=f=>r2(res.reduce((a,y)=>a+(+f(y.R)||0),0));
  const um=f=>{const s=[...new Set(prs.map(f))];return s.length===1?s[0]:null};
  /* realizado: a ponte do custo real que já existia */
  const ponte=r?T(()=>FC.ponteObra(o.id),null):null;
  const termo=re=>{const t=ponte&&(ponte.termos||[]).find(y=>re.test(y[0]));return t?{v:r2(t[1]),href:t[2]||'',nota:t[3]||''}:{v:0,href:'',nota:''}};
  const tEq=termo(/^Equipamento entregue/),tMo=termo(/^Diárias de técnico/),tImp=termo(/^Impostos/),tCom=termo(/^Comiss/);
  /* comissões e RT liberadas → RT (parceiro) e bonificação (consultor), pelo papel gravado no título */
  const tit=(S.db.lancamentos||[]).filter(l=>l.categoria===CAT_COM&&prs.some(p=>p.id===l.origem_id));
  const eRT=l=>l.sub==='rt'||l.papel==='rt';
  let rtR=soma(tit.filter(eRT),l=>l.valor),bonR=soma(tit.filter(l=>!eRT(l)),l=>l.valor),comJunto=false;
  if(Math.abs(r2(rtR+bonR)-tCom.v)>0.005){rtR=tCom.v;bonR=0;comJunto=true}   /* não fecha com o dono do número: não separa */
  const DISC_=T(()=>DISC,[])||[];
  const dV=r?r2(DISC_.reduce((a,k)=>a+(+((r.dias||{})[k])||0),0)):0,dR=r?r2(DISC_.reduce((a,k)=>a+(+((r.dReal||{})[k])||0),0)):0;
  const rt=um(p=>+p.rt||0),bon=um(p=>+p.bonificacao||0);
  const rg=T(()=>S.db.regras,{})||{};
  const linhas=res.length?[
    {k:'tot',lb:'Total da proposta',prop:S_(R=>R.tot),real:null},
    {k:'equip',lb:'− custo equipamentos',prop:S_(R=>R.e.custo),real:tEq.v,href:tEq.href,nota:'equipamento já entregue, a custo de compra'},
    {k:'mo',lb:'− custo mão de obra',prop:S_(R=>R.s.custo),real:tMo.v,href:'#/apontamento/'+o.id,nota:n1(dR)+' de '+n1(dV)+' diárias apontadas'},
    {k:'imp',lb:'− impostos ('+n1(rg.imp_equip)+'% equip. · '+n1(rg.imp_serv)+'% serv.)',prop:S_(R=>(+R.impE||0)+(+R.impS||0)),real:tImp.v,href:'',nota:'conta quando a guia ou a nota do imposto é lançada na obra'},
    {k:'rt',lb:'− comissão RT'+(rt!=null?' '+n1(rt)+'%':''),prop:S_(R=>R.rt),real:rtR,href:tCom.href,nota:comJunto?'RT e bonificação liberadas (juntas)':'liberada a cada parcela recebida'},
    {k:'bon',lb:'− bonificação'+(bon!=null?' '+n1(bon)+'%':''),prop:S_(R=>R.inc),real:comJunto?null:bonR,href:tCom.href,nota:comJunto?'somada na linha da RT':'liberada a cada parcela recebida'}
  ]:[];
  linhas.forEach(l=>{l.falta=(l.real==null||l.k==='tot')?null:r2(l.prop-l.real)});
  const custos=linhas.filter(l=>l.k!=='tot');
  const vendido=res.length?S_(R=>R.tot):r2(r?r.v:0);
  const margem=S_(R=>R.margem);
  const realLinhas=soma(custos,l=>l.real);
  const gasto=r2(x.custoReal!=null?x.custoReal:(r?r.custoR:0));
  const sobra=r2(vendido-gasto);
  const despTotal=r2(gasto-realLinhas);
  const acima=soma(custos,l=>Math.max(0,-(l.falta||0)));          /* o que já passou do valor da proposta */
  /* despesas da obra: registro por registro */
  const TR=T(()=>FD1.TRAVEL,[])||[];const tipoCdc=c=>{const t=TR.find(y=>y.cdc===c);return t?t.lb:''};
  const desp=[];
  (T(()=>S.db.fin.lancamentos,[])||[]).filter(l=>l.obra_id===o.id&&l.tipo==='saida'&&!l.estorno_de&&!l.estornado_por)
    .forEach(l=>desp.push({data:data(l.data||l.data_caixa),desc:[l.favorecido,l.descricao].filter(Boolean).join(' — '),tipo:tipoCdc(l.cdc)||(l.cdc?'Lançamento '+l.cdc:'Lançamento da obra'),valor:r2(l.valor),alvo:'lanc'}));
  if(r&&prs.length){
    /* notas de compra lançadas na obra que não são equipamento da venda (o mesmo critério de FN.obra) */
    (S.db.entradas||[]).filter(e=>e.fin&&e.fin.lancada&&e.fin.obra===o.id).forEach(e=>{const pd=T(()=>get('pedidos',e.pedido_id),null);if(!pd)return;
      const naVenda=!!pd.proposta_id||!!pd.proposta_origem||(e.unidade_ids||[]).some(id=>{const u=T(()=>get('unidades',id),null);return !!u&&prs.some(p=>p.id===u.proposta_id)});
      if(naVenda)return;const v=r2((pd.itens||[]).reduce((a,i)=>a+(+i.qtd||0)*(+i.custo||0),0));
      if(v)desp.push({data:data(e.data||e.criado||pd.criado),desc:(e.fin.fornecedor||pd.fornecedor||'Fornecedor')+(e.fin.nf?' — NF '+e.fin.nf:''),tipo:'Compra para a obra',valor:v,alvo:''})});
    /* gastos da equipe importados da planilha e reembolsos anotados na obra */
    const ext=r2(T(()=>o.fin_real.extras,0));
    if(ext){const ds=T(()=>DESP.obra(o.id),[])||[];let resto=ext;
      ds.forEach(d=>{desp.push({data:data(d.data),desc:[d.favorecido,d.descricao].filter(Boolean).join(' — '),tipo:'Gasto da equipe',valor:r2(d.valor),alvo:''});resto=r2(resto-(+d.valor||0))});
      if(Math.abs(resto)>0.005)desp.push({data:'',desc:'Reembolsos e extras anotados na obra',tipo:'Extra da obra',valor:resto,alvo:''})}
    const pj=r2(T(()=>r.projeto.custo,0));if(pj)desp.push({data:'',desc:'Horas de projeto apontadas ('+n1(T(()=>r.projeto.horas,0))+' h × custo da hora)',tipo:'Projeto',valor:pj,alvo:''});
    const gl=r2(r.fpvLiq||0);if(gl)desp.push({data:'',desc:'Atendimentos do Pós-venda em garantia nesta obra',tipo:'Pós-venda em garantia',valor:gl,alvo:'pv'});
  }else if(r&&r.buckets&&Array.isArray(r.buckets.B)){   /* obra só do Pós-venda: os custos das OS */
    r.buckets.B.forEach(b=>{if(+b.real)desp.push({data:'',desc:b.lb,tipo:'Pós-venda',valor:r2(b.real),alvo:'pv'})})}
  const listado=soma(desp,d=>d.valor);const semRegistro=r2(despTotal-listado);
  /* centavos de arredondamento das funções donas não são custo sem registro: aparecem com o nome certo, e a lista fecha */
  if(Math.abs(semRegistro)>0.005)desp.push(Math.abs(semRegistro)<=0.05?{data:'',desc:'Arredondamento de centavos',tipo:'Arredondamento',valor:semRegistro,alvo:''}:{data:'',desc:'Outros custos da obra, sem registro individual',tipo:'Sem registro',valor:semRegistro,alvo:'',aviso:true});
  desp.sort((a,b)=>(a.data||'9999').localeCompare(b.data||'9999'));
  /* dinheiro */
  const k=r?T(()=>FC.comprometidoDaObra(o.id),null):null;
  const pagos=(S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&l.pago_em&&l.obra_id===o.id);
  const din={recebido:r2(r?r.recebido:0),aReceber:r2(r?r.aRec:0),pago:soma(pagos,l=>l.valor),aPagar:r2(k?k.titulosValor:soma((S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&!l.pago_em&&l.obra_id===o.id),l=>l.valor))};
  return {o,r,x,prs,res,linhas,custos,vendido,margem,mg:vendido?margem/vendido:0,realLinhas,margemReal:r2(vendido-realLinhas),gasto,sobra,despTotal,desp,semRegistro,acima,
    fim:r2(margem-despTotal-acima),din,dias:{vendidas:dV,feitas:dR},av:r?(+r.av||0):0,comJunto,posvenda:!!(r&&r.fpv_posvenda),
    semTitulo:(T(()=>FI.vendasNaoConfirmadas(),[])||[]).filter(p=>p.obra_id===o.id)};
};

/* abre Financeiro › Lançamentos já filtrado nesta obra, período “Tudo” (os filtros que a tela de Lançamentos já tem) */
V.lanc=function(oid){
  try{if(window.LX&&LX.f&&typeof LX.per==='function'){Object.keys(LX.f).forEach(k=>{if(k!=='per'&&k!=='ini'&&k!=='fim')LX.f[k]=''});LX.f.obra=oid;LX.per('tudo');location.hash='#/finlanc';return}}catch(e){}
  try{FTGV.obraId=oid;FTGV.conta='';FTGV.name='lancamentos'}catch(e){}location.hash='#/finlanc/extrato'};
V.ir=function(id){const e=document.getElementById(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})};

/* ───────────────────────── os blocos que ficam, tirados da página antiga pelo que são (não por recorte de texto) ───────────────────────── */
function blocosAntigos(h){
  const out={propostas:'',notas:'',pv:'',avisos:''};
  try{const t=document.createElement('template');t.innerHTML=h;const c=t.content;
    const porTitulo=re=>{const h6=[...c.querySelectorAll('h6')].find(y=>re.test((y.textContent||'').trim()));const card=h6&&h6.closest('.card');if(!card)return '';card.classList.remove('mt-3');card.classList.add('mb-3');return card.outerHTML};
    out.propostas=porTitulo(/^Propostas vinculadas/);
    out.notas=porTitulo(/^Notas fiscais/);
    ['fpv_ponte_obra','fpv_obra_pv'].forEach(id=>{const e=c.querySelector('#'+id);if(e)out.pv+=e.outerHTML});
    ['fi_obra_falta','fi_obra_compr'].forEach(id=>{const e=c.querySelector('#'+id);if(e)out.avisos+=e.outerHTML});
  }catch(e){console.warn('v245 blocos',e)}
  return out;
}

/* no celular as duas tabelas empilham (rótulo em cima, valores embaixo) para nada ficar cortado; nenhuma cor, fonte ou componente novo */
(function(){if(document.getElementById('v245-css'))return;const st=document.createElement('style');st.id='v245-css';st.textContent=`
@media(max-width:700px){
#v245_obra .v245-t,#v245_obra .v245-t tbody,#v245_obra .v245-t tfoot{display:block;width:100%}
#v245_obra .v245-t thead{display:none}
#v245_obra .v245-t tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 8px;padding:8px 0;border-top:1px solid var(--bd)}
#v245_obra .v245-t td{display:block;padding:0;border:0;text-align:left!important;font-size:12px;min-width:0;white-space:normal!important;overflow-wrap:anywhere}
#v245_obra .v245-t td:first-child{grid-column:1/-1}
#v245_obra .v245-t td[data-lb]::before{content:attr(data-lb);display:block;font-size:10px;letter-spacing:.05em;text-transform:uppercase;opacity:.6;font-weight:400}
#v245_obra .v245-d tr{grid-template-columns:minmax(0,1fr) auto}
#v245_obra .v245-d td.v245-a{grid-column:1;order:1}
#v245_obra .v245-d td.v245-b{grid-column:2;order:2;text-align:right!important;white-space:nowrap!important}
#v245_obra .v245-d td.v245-c{grid-column:1/-1;order:3}
#v245_obra .tblwrap{overflow-x:visible}
}`;document.head.appendChild(st)})();

/* ───────────────────────── a página ───────────────────────── */
const lk=(href,txt,tit)=>href?`<a href="${E(href)}"${tit?` title="${E(tit)}"`:''}>${txt}</a>`:txt;
const lkJs=(js,txt,tit)=>`<a href="javascript:void 0" onclick="${js}"${tit?` title="${E(tit)}"`:''}>${txt}</a>`;
const tile=(lb,v,s,cor)=>(typeof stat==='function'?stat(lb,v,s,cor):`<div class="card stat"><div class="lb">${lb}</div><div class="v ${cor||''}">${v}</div><div class="s">${s||''}</div></div>`);
const barra=(p,cor)=>(typeof bar==='function'?bar(Math.max(0,Math.min(100,p)),cor):'');

function pagina(d,velha){
  const o=d.o,r=d.r,x=d.x,id=E(o.id);
  const cl=T(()=>get('clientes',o.cliente_id),null)||{};
  const uni=x.unidade||T(()=>FD1.unidadeDaObra(o),'')||'';
  const fil=T(()=>FIL.daObra(o),'')||'';
  const cons=(r&&r.consultor&&r.consultor!=='Pós-venda')?r.consultor:(o.comercial||'');
  const B=blocosAntigos(velha);
  const props=T(()=>(S.db.propostas||[]).filter(p=>p.obra_id===o.id),[])||[];
  const sub=[E(o.nome),uni?'Unidade '+E(uni):'',fil?'Filial '+E(fil):'',cons?'Consultor '+E(cons):'',o.situacao?`<span class="chip ${/andamento/i.test(o.situacao)?'info':''}">${E(o.situacao)}</span>`:'']
    .filter(Boolean).join(' · ')+(props.length?' · '+props.map(p=>`<a href="#/editor/${E(p.id)}" title="abrir a proposta">Proposta ${E(p.numero)}</a>`).join(' · '):'');
  let h=`<div id="v245_obra" data-obra="${id}">`+head(`${E(cl.nome||o.nome)}${cl.sigla?` <span class="chip info">${E(cl.sigla)}</span>`:''}`,sub,`<a class="btn-soft" href="#/fobras">← Obras</a>`);

  /* avisos que continuam verdadeiros */
  if(d.semTitulo.length)h+=`<div class="card p-3 mb-2" id="v245_semtitulo" style="border-left:4px solid #dc3545"><b>${n1(d.semTitulo.length)} venda${d.semTitulo.length===1?'':'s'} desta obra ainda sem títulos a receber</b><div class="sub">${d.semTitulo.map(p=>E(p.numero)).join(' · ')} — os títulos nascem no Vendido; para estas, crie em <a href="#/receber">A receber</a>.</div></div>`;
  h+=B.avisos;

  if(!r){
    h+=`<div class="card p-3 mb-3" id="v245_semvenda"><b>Nenhuma venda nesta obra ainda.</b><div class="sub">Quando uma proposta desta obra for vendida, aparecem aqui o que foi vendido e o que já foi gasto.</div></div>`;
    h+=despesas(d)+'</div>';return h;
  }

  /* avanço físico: uma linha */
  h+=`<div class="d-flex align-items-center gap-2 mb-3" id="v245_avanco" data-av="${d.av}" style="font-size:12.5px" title="etapas concluídas da obra; enquanto nenhuma, a proporção de equipamento entregue"><span class="sub">Avanço físico</span><div style="flex:1;max-width:260px">${barra(d.av*100,'#0d6efd')}</div><b>${Math.round(d.av*100)}%</b></div>`;

  /* B · três números e a conta */
  const pGasto=d.vendido?d.gasto/d.vendido*100:0;
  const umaP=d.prs.length===1?d.prs[0]:null;
  h+=`<div class="row g-3 mb-3" id="v245_tiles" data-vendido="${d.vendido}" data-gasto="${d.gasto}" data-sobra="${d.sobra}">
  <div class="col-12 col-md-4"${umaP?` style="cursor:pointer" onclick="location.hash='#/editor/${E(umaP.id)}'" title="abrir a proposta"`:d.prs.length?` style="cursor:pointer" onclick="V245.ir('v245_props')" title="ver as propostas"`:''}>${tile('VENDIDO',brl(d.vendido),d.posvenda?'serviços do Pós-venda':d.prs.length===1?'1 proposta vendida':n1(d.prs.length)+' propostas vendidas','bl')}</div>
  <div class="col-12 col-md-4" style="cursor:pointer" onclick="V245.ir('${d.linhas.length?'v245_tab':'v245_desp'}')" title="ver do que é feito o gasto">${tile('GASTO ATÉ AGORA',brl(d.gasto),d.vendido?pc1(d.gasto/d.vendido)+' do vendido':'','')}</div>
  <div class="col-12 col-md-4">${tile('SOBRA HOJE',brl(d.sobra),d.vendido?pc1(d.sobra/d.vendido)+' do vendido':'',d.sobra<0?'rd':'gr')}</div></div>
  <div class="card p-3 mb-3" id="v245_ponte">${barra(pGasto,d.sobra<0?'#dc3545':'#0d6efd')}
  <div class="mt-2" style="font-size:13.5px">Vendido <b>${brl(d.vendido)}</b> − gasto <b>${brl(d.gasto)}</b> = sobra hoje <b style="color:${d.sobra<0?'#dc3545':'#198754'}">${brl(d.sobra)}</b></div>
  ${d.linhas.length?`<div class="sub mt-1" style="font-size:12.5px">Gasto ${brl(d.gasto)} = custos da proposta já realizados ${lkJs("V245.ir('v245_tab')",brl(d.realLinhas))} + despesas da obra ${lkJs("V245.ir('v245_desp')",brl(d.despTotal))}</div>`:''}</div>`;

  /* C · a tabela: as linhas do cartão de margem da proposta */
  if(d.linhas.length){
    const porProp=f=>d.res.length>1?`<div class="sub" style="font-size:11.5px">${d.res.map(y=>E(y.p.numero)+': '+brl(f(y.R))).join(' · ')}</div>`:'';
    const F={tot:R=>R.tot,equip:R=>R.e.custo,mo:R=>R.s.custo,imp:R=>(+R.impE||0)+(+R.impS||0),rt:R=>R.rt,bon:R=>R.inc};
    const falta=l=>l.falta==null?'—':l.falta<-0.005?`<span style="color:#dc3545">${brl(-l.falta)} acima</span>`:brl(Math.max(0,l.falta));
    const tr=l=>`<tr data-k="${l.k}" data-prop="${l.prop}" data-real="${l.real==null?'':l.real}"${l.k==='tot'?' style="font-weight:700"':''}><td>${l.lb}${l.k!=='tot'&&l.nota?`<div class="sub" style="font-size:11.5px">${E(l.nota)}</div>`:''}${porProp(F[l.k])}</td><td class="text-end" data-lb="Na proposta">${brl(l.prop)}</td><td class="text-end" data-lb="Realizado">${l.real==null?'—':lk(l.real?l.href:'',brl(l.real),'ver os registros')}</td><td class="text-end" data-lb="Falta">${falta(l)}</td></tr>`;
    h+=`<div class="card p-3 mb-3" id="v245_tab" data-margem="${d.margem}" data-margem-real="${d.margemReal}"><h6 class="mb-0">O que foi vendido × o que já foi gasto</h6><div class="sub mb-2">As mesmas linhas da margem da proposta${umaP?` (${lk('#/editor/'+umaP.id,'proposta '+E(umaP.numero))})`:` — soma das ${n1(d.prs.length)} propostas vendidas`}. Falta = na proposta − realizado.</div>
    <div class="tblwrap"><table class="tbl no-filter v245-t" id="v245_tbl"><thead><tr><th>Linha da proposta</th><th class="text-end">Na proposta (vendido)</th><th class="text-end">Realizado</th><th class="text-end">Falta</th></tr></thead><tbody>
    ${d.linhas.map(tr).join('')}
    </tbody><tfoot><tr data-k="mg" data-prop="${d.margem}" data-real="${d.margemReal}" style="font-weight:700;border-top:2px solid var(--bd)"><td>= Margem TAAG${d.res.length>1?`<div class="sub" style="font-size:11.5px;font-weight:400">${d.res.map(y=>E(y.p.numero)+': '+brl(y.R.margem)).join(' · ')}</div>`:''}</td><td class="text-end" data-lb="Na proposta">${brl(d.margem)} <span class="sub">· ${pc1(d.mg)}</span></td><td class="text-end" data-lb="Realizado">${brl(d.margemReal)}<div class="sub" style="font-size:11.5px;font-weight:400">com os custos reais até hoje</div></td><td class="text-end" data-lb="Falta">—</td></tr></tfoot></table></div>
    <div class="sub mt-2" style="font-size:12.5px">Margem com os custos reais ${brl(d.margemReal)} − despesas da obra ${lkJs("V245.ir('v245_desp')",brl(d.despTotal))} = sobra hoje <b>${brl(d.sobra)}</b>.</div>
    <div class="sub mt-1" id="v245_fim" data-fim="${d.fim}" style="font-size:12.5px">Se o que falta for gasto como na proposta, a obra termina com <b>${brl(d.fim)}</b> = margem da proposta ${brl(d.margem)} − despesas da obra ${brl(d.despTotal)}${d.acima>0.005?` − o que já passou da proposta ${brl(d.acima)}`:''}.</div></div>`;
  }

  /* D · despesas da obra */
  h+=despesas(d);

  /* E · dinheiro da obra */
  const q=(lb,v,href,s)=>`<div class="col-6 col-lg-3"><a href="${href}" style="color:inherit;text-decoration:none" title="abrir ${E(s)}"><div class="sub" style="font-size:11px;letter-spacing:.06em">${lb}</div><div style="font-size:clamp(14px,4.2vw,18px);font-weight:700;white-space:nowrap">${brl(v)}</div></a></div>`;
  h+=`<div class="card p-3 mb-3" id="v245_din" data-recebido="${d.din.recebido}" data-areceber="${d.din.aReceber}" data-pago="${d.din.pago}" data-apagar="${d.din.aPagar}"><h6 class="mb-0">Dinheiro da obra</h6><div class="sub mb-2">O que já entrou e saiu do caixa — os títulos das propostas e as contas ligadas a esta obra.</div>
  <div class="row g-3">${q('RECEBIDO',d.din.recebido,'#/receber','A receber')}${q('A RECEBER',d.din.aReceber,'#/receber','A receber')}${q('PAGO',d.din.pago,'#/pagar','A pagar')}${q('A PAGAR',d.din.aPagar,'#/pagar','A pagar')}</div></div>`;

  /* F · o que fica da página antiga */
  if(B.propostas||B.notas)h+=`<div class="row g-3" id="v245_props"><div class="col-lg-5">${B.propostas}</div><div class="col-lg-7">${B.notas}</div></div>`;
  if(B.pv)h+=`<div id="v245_pv">${B.pv}</div>`;
  return h+'</div>';
}

function despesas(d){
  const oid=E(d.o.id);
  const linha=y=>{const desc=E(y.desc||'—');const t=y.alvo==='lanc'?lkJs(`V245.lanc('${oid}')`,desc,'abrir em Lançamentos, filtrado nesta obra'):y.alvo==='pv'?lkJs("V245.ir('v245_pv')",desc,'ver o quadro do Pós-venda'):desc;
    return `<tr><td class="mono v245-a" style="white-space:nowrap">${y.data?E(y.data):'—'}</td><td class="v245-c">${t}${y.aviso?' <span class="chip warn">conferir</span>':''}</td><td class="sub v245-c">${E(y.tipo)}</td><td class="text-end v245-b">${brl(y.valor)}</td></tr>`};
  return `<div class="card p-3 mb-3" id="v245_desp" data-total="${d.despTotal}" data-n="${d.desp.length}" data-semregistro="${d.semRegistro}"><div class="d-flex justify-content-between align-items-start flex-wrap gap-2"><div><h6 class="mb-0">Despesas da obra</h6><div class="sub mb-2">O que foi gasto durante a obra e não é linha da proposta: viagem, hotel, terceiros, frete, extras.</div></div><a class="btn-soft" href="#/apontamento/${oid}">+ Apontar diárias e despesas</a></div>
  ${d.desp.length?`<div class="tblwrap"><table class="tbl no-filter v245-t v245-d" id="v245_desp_tbl"><thead><tr><th>Data</th><th>Descrição</th><th>Tipo</th><th class="text-end">Valor</th></tr></thead><tbody>${d.desp.map(linha).join('')}
  </tbody><tfoot><tr style="font-weight:700;border-top:2px solid var(--bd)"><td colspan="3" class="v245-a">Total das despesas da obra</td><td class="text-end v245-b">${brl(d.despTotal)}</td></tr></tfoot></table></div>`:`<div class="sub">Nenhuma despesa lançada nesta obra ainda.</div>`}</div>`;
}
V.pagina=pagina;

/* ───────────────────────── o embrulho (o último de SCREENS.fobras) ───────────────────────── */
function instala(){
  if(typeof SCREENS!=='object'||typeof SCREENS.fobras!=='function')return false;
  if(SCREENS.fobras.__v245)return true;
  const _f=SCREENS.fobras;
  const g=function(arg){
    const velha=_f.apply(this,arguments);
    if(!arg||typeof velha!=='string')return velha;                       /* a lista de Obras não muda */
    try{
      /* obra não encontrada / de outra unidade (acesso restrito): a resposta antiga vale */
      if(!/Propostas vinculadas|id="fs_obra_buckets"|Sem proposta confirmada|Nenhuma proposta confirmada/.test(velha))return velha;
      const d=V.dados(arg);if(!d)return velha;
      return pagina(d,velha);
    }catch(e){console.error('v245 obra',e);return velha}
  };
  Object.keys(_f).forEach(k=>{try{g[k]=_f[k]}catch(e){}});g.__v245=1;SCREENS.fobras=g;
  /* a saúde do Pós-venda confere a função viva: esta chama a dele por baixo (os quadros do Pós-venda continuam na página) */
  try{if(window.FPV&&FPV.__vivos&&FPV.__vivos['SCREENS.fobras']===_f&&_f.__fpv){g.__fpv=_f.__fpv;g.__fpvNome=_f.__fpvNome;FPV.__vivos['SCREENS.fobras']=g}}catch(e){}
  return true;
}
if(!instala()){let n=0;const t=setInterval(()=>{if(instala()||++n>50)clearInterval(t)},200)}
/* um embrulho que chegue depois (os de v161d entram por temporizador) só mexe na lista; se algum cobrir este, a página da obra
   continua sendo a nossa porque ele chama esta função por baixo. Conferimos mesmo assim e avisamos no console. */
setTimeout(()=>{try{if(SCREENS.fobras&&!SCREENS.fobras.__v245)console.info('v245: SCREENS.fobras foi embrulhada depois — a página da obra continua vindo desta camada')}catch(e){}},8000);
})();
