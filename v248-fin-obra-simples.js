/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v923) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* =====================================================================================================
   v923 · A OBRA NO FINANCEIRO, SIMPLES (30/11/2026 · o v245 do protótipo, refeito em cima do “laço da obra” desta cópia)
   Bruno (29/11): “Tem coisa demais no Financeiro. Basta o que o Comercial tem na proposta e depois as despesas durante
    a obra. Está pesado e repetitivo.”
   Financeiro › Resultado por obra › uma obra (#/fobras/<id>) passa a ser UMA página, de cima para baixo:
     A · cabeçalho (cliente · obra · unidade · consultor · situação · propostas) + avanço físico numa linha;
     B · três números: Vendido · Gasto até agora · Sobra hoje, com a conta escrita embaixo;
     C · UMA tabela “O que foi vendido × o que já foi gasto”: as linhas são as do cartão de margem da proposta
         (Total · custo equipamentos · custo mão de obra · impostos · RT · bonificação · = Margem TAAG);
     D · “Despesas da obra”: o que foi gasto na obra e não é linha da proposta, um tipo por linha (clique abre os lançamentos);
     E · “Dinheiro da obra”: recebido · a receber · pago · a pagar, com as pontes;
     F · “Propostas vinculadas”, “Notas fiscais & cadeia de status”, os quadros do Pós-venda e o aviso “A comprar” (quando existem).
   Saem desta página (as funções continuam existindo para as outras telas): a caixa de ajuda, os quatro cartões antigos,
   “Rentabilidade em andamento”, o quadro Orçado·Realizado·Comprometido, “A conta da obra”, os dois “De onde vem o custo
   real”, o cartão de viagem, “Diárias vendidas × executadas” e a ponte de compromissos.

   UMA FONTE POR NÚMERO — nada é calculado de novo aqui (regras do v916, 22/11):
     · Vendido            = FS.obraRow(obra).contratado — as propostas VENDIDAS no Comercial (o “Contratado” da lista de Obras);
     · Na proposta        = M.resumo(p) de cada proposta vendida que tem a lista de itens — a função do cartão de margem do Comercial;
     · Gasto até agora    = FS.obraRow(obra).custoReal — o “Custo real” da lista: saídas dos Lançamentos ligadas à obra
                            + equipamento que o Estoque mandou para a obra (custo de compra);
     · Realizado da linha = esses mesmos lançamentos, pelo código do plano de contas (201.1/201.9 equipamento · 202 mão de obra
                            · 102 impostos · 203.1 RT · 203.2–203.5 bonificação) + o equipamento saído do Estoque;
     · Despesas da obra   = Gasto − linhas da proposta já realizadas (os outros códigos), tipo por tipo;
     · Recebido           = FS.obraRow(obra).recebido — inclui o “recebido da planilha” (v903).
   Este arquivo é o ÚLTIMO a embrulhar SCREENS.fobras; a lista de Obras não muda.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v923)return;window.__v923=true;
if(typeof S==='undefined'||typeof SCREENS!=='object')return;
const V=window.V923={};
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const pc1=v=>((+v||0)*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const soma=(a,f)=>r2((a||[]).reduce((x,y)=>x+(+f(y)||0),0));
const temItens=p=>(p&&p.blocos||[]).some(b=>(b.itens||[]).length);
const resumoDe=p=>{if(window.V922&&typeof V922.resumo==='function')return V922.resumo(p);if(!temItens(p))return null;const R=T(()=>M.resumo(p),null);return R&&+R.tot>0?R:null};
const nomeCod=c=>T(()=>{const pl=S.db.fin.plano||[];const p=pl.find(x=>x.code===c)||pl.find(x=>x.code===String(c||'').split('.')[0]);return p?p.nome:''},'');
const codT=c=>T(()=>(typeof codTxt==='function'?codTxt(c):c),c)||c;
/* a linha da proposta em que cada código do plano de contas cai */
const LINHA=c=>{c=String(c||'');if(/^201\.(1|9)$/.test(c))return 'equip';if(/^202(\.|$)/.test(c))return 'mo';if(/^102(\.|$)/.test(c))return 'imp';if(c==='203.1')return 'rt';if(/^203(\.|$)/.test(c))return 'bon';return ''};

/* ───────────────────────── os números (uma função: a tela e os testes leem daqui) ───────────────────────── */
V.dados=function(oid){
  const o=T(()=>get('obras',oid),null);if(!o)return null;
  const x=T(()=>FS.obraRow(o),{})||{};
  const k=x.v916||T(()=>V916.obra(o),null)||{propostas:[],contratado:0,semValor:0,equipEstoque:0,equipN:0};
  const prs=k.propostas||[];
  const res=prs.map(p=>({p,R:resumoDe(p),valor:T(()=>V916.valorProposta(p),+p.valor_venda||0)}));
  const com=res.filter(y=>y.R),sem=res.filter(y=>!y.R);
  const S_=f=>r2(com.reduce((a,y)=>a+(+f(y.R)||0),0));
  const um=f=>{const s=[...new Set(com.map(y=>f(y.p)))];return s.length===1?s[0]:null};
  /* os lançamentos de saída ligados à obra — a mesma base do “Custo real” (v916) */
  const L=T(()=>V916.lancObra(o.id),null)||(T(()=>S.db.fin.lancamentos,[])||[]).filter(l=>l&&l.obra_id===o.id&&l.tipo==='saida');   /* v318: inclui o que foi pago pelos títulos (RT, comissões…) */
  const porLinha={equip:[],mo:[],imp:[],rt:[],bon:[],'':[]};L.forEach(l=>porLinha[LINHA(l.cdc)].push(l));
  const cods=a=>[...new Set(a.map(l=>String(l.cdc||'')))].filter(Boolean);
  const equipEstoque=r2(k.equipEstoque||0);
  const dz=T(()=>V916.diarias(o),null)||{v:0,n:0};   /* v318: diárias apontadas × custo da diária */
  const real={equip:r2(soma(porLinha.equip,l=>l.valor)+equipEstoque),mo:r2(soma(porLinha.mo,l=>l.valor)+dz.v),imp:soma(porLinha.imp,l=>l.valor),rt:soma(porLinha.rt,l=>l.valor),bon:soma(porLinha.bon,l=>l.valor)};
  const rt=um(p=>+p.rt||0),bon=um(p=>+p.bonificacao||0);const rg=T(()=>S.db.regras,{})||{};
  const tudoComLista=prs.length>0&&!sem.length;
  const P=f=>com.length?S_(f):null;
  const linhas=prs.length?[
    {k:'tot',lb:'Total da proposta',prop:P(R=>R.tot),real:null},
    {k:'equip',lb:'− custo equipamentos',prop:P(R=>R.e.custo),real:real.equip,cods:cods(porLinha.equip),n:porLinha.equip.length,nota:equipEstoque?brl(equipEstoque)+' do que o Estoque mandou para a obra ('+n1(k.equipN)+' un., a custo de compra)'+(porLinha.equip.length?' + '+brl(soma(porLinha.equip,l=>l.valor))+' de compra lançada direto na obra':''):'equipamento que saiu do Estoque para a obra + compra lançada direto na obra'},
    {k:'mo',lb:'− custo mão de obra',prop:P(R=>R.s.custo),real:real.mo,cods:cods(porLinha.mo),n:porLinha.mo.length,nota:dz.v?brl(dz.v)+' de '+n1(dz.n)+' diárias apontadas na obra (dias × custo da diária em Base › Serviços & diárias)'+(porLinha.mo.length?' + '+brl(soma(porLinha.mo,l=>l.valor))+' de pessoal de produção (202) lançado na obra':''):'diárias apontadas na obra (dias × custo da diária) + lançamentos de pessoal de produção (202) ligados à obra'},
    {k:'imp',lb:'− impostos ('+n1(rg.imp_equip)+'% equip. · '+n1(rg.imp_serv)+'% serv.)',prop:P(R=>(+R.impE||0)+(+R.impS||0)),real:real.imp,cods:cods(porLinha.imp),n:porLinha.imp.length,nota:'conta quando a guia do imposto (102) é lançada na obra'},
    {k:'rt',lb:'− comissão RT'+(rt!=null?' '+n1(rt)+'%':''),prop:P(R=>R.rt),real:real.rt,cods:cods(porLinha.rt),n:porLinha.rt.length,nota:'RT paga a arquitetos (203.1) ligada à obra'},
    /* v297 (Bruno, 09/12/2026): a bonificação são as DESPESAS ADMINISTRATIVAS da TAAG dentro da margem — fica só na margem,
       não tem lançamento na obra. As comissões pagas (203.2 a 203.5) são outra coisa: linha própria, sem previsto na proposta. */
    {k:'bon',lb:'− bonificação'+(bon!=null?' '+n1(bon)+'%':'')+' · despesas administrativas',prop:P(R=>R.inc),real:null,cods:[],n:0,nota:'despesas administrativas da TAAG dentro da margem — não gera lançamento na obra (as contas reais ficam em Administração)'},
    {k:'com',lb:'− comissões pagas',prop:null,real:real.bon,cods:cods(porLinha.bon),n:porLinha.bon.length,nota:'comissões pagas (203.2 a 203.5) ligadas à obra — saem da margem, conforme Pessoas › RH › Remuneração e comissão'}
  ]:[];
  linhas.forEach(l=>{l.falta=(l.real==null||l.k==='tot'||l.prop==null||!tudoComLista)?null:r2(l.prop-l.real)});
  const custos=linhas.filter(l=>l.k!=='tot');
  const vendido=r2(prs.length?k.contratado:(x.contratado||0));
  const totLista=com.length?S_(R=>R.tot):0;
  const semLista=r2(vendido-totLista);                              /* vendido que não tem linhas de custo (proposta sem a lista de itens) */
  const margem=com.length?S_(R=>R.margem):null;
  const outros=com.length?r2(com.reduce((a,y)=>{const R=y.R;return a+(+R.tot||0)-(+R.e.custo||0)-(+R.s.custo||0)-(+R.impE||0)-(+R.impS||0)-(+R.rt||0)-(+R.inc||0)-(+R.margem||0)},0)):0;   /* o que a margem da proposta desconta além das 5 linhas (deve ser zero) */
  const realLinhas=soma(custos,l=>l.real);
  const gasto=r2(x.custoReal!=null?x.custoReal:soma(L,l=>l.valor)+equipEstoque+dz.v);
  const sobra=r2(vendido-gasto);
  const despTotal=r2(gasto-realLinhas);
  const acima=soma(custos,l=>Math.max(0,-(l.falta||0)));
  /* despesas da obra: um tipo (código do plano de contas) por linha */
  const G={};porLinha[''].forEach(l=>{const c=String(l.cdc||'');(G[c]=G[c]||{cdc:c,n:0,valor:0,ult:''});G[c].n++;G[c].valor+=+l.valor||0;if(String(l.data||'')>G[c].ult)G[c].ult=String(l.data||'')});
  const desp=Object.values(G).map(g=>({cdc:g.cdc,nome:g.cdc?(nomeCod(g.cdc)||'código '+g.cdc):'Sem código (para revisão)',n:g.n,valor:r2(g.valor),ult:g.ult})).sort((a,b)=>b.valor-a.valor);
  const semRegistro=r2(despTotal-soma(desp,d=>d.valor));
  /* dinheiro */
  const ids=new Set(prs.map(p=>p.id));
  const tit=(S.db.lancamentos||[]).filter(l=>l&&!l.pago_em&&(l.obra_id===o.id||(l.origem==='proposta'&&ids.has(l.origem_id))));
  const aRec=tit.filter(l=>l.tipo==='receber'),aPag=tit.filter(l=>l.tipo==='pagar');
  const FL=(T(()=>FST.lancamentos,[])||[]).filter(l=>l&&l.obra_id===o.id&&!l.estorno_de&&!l.estornado_por);
  const pagoErp=soma(FL.filter(l=>l.tipo==='saida'&&l.fonte==='erp'),l=>l.valor);
  const pago=soma(FL.filter(l=>l.tipo==='saida'),l=>l.valor);
  const recebido=r2(x.recebido||0);
  const din={recebido,recebidoLanc:r2(x.recebido_lanc||0),aReceber:soma(aRec,l=>l.valor),nRec:aRec.length,pago,pagoErp,aPagar:soma(aPag,l=>l.valor),nPag:aPag.length};
  din.semTitulo=r2(vendido-din.recebido-din.aReceber);
  return {o,x,k,prs,res,com,sem,linhas,custos,vendido,totLista,semLista,margem,mg:totLista&&margem!=null?margem/totLista:0,outros,realLinhas,
    margemReal:tudoComLista?r2(totLista-realLinhas):null,gasto,sobra,despTotal,desp,semRegistro,acima,fim:tudoComLista&&margem!=null?r2(margem-despTotal-acima):null,
    lanc:soma(L,l=>l.valor),nLanc:L.length,equipEstoque,din,tudoComLista,av:+(x.avanco||0)||0,titRec:aRec,titPag:aPag};
};

/* ───────────────────────── cliques: cada número abre os registros dele ───────────────────────── */
V.lanc=function(oid,cods,tipo){
  const foi=T(()=>{if(!window.LX||!LX.f)return false;Object.keys(LX.f).forEach(k=>{LX.f[k]=''});LX.f.obra=oid;if(tipo)LX.f.tipo=tipo;
    if(cods&&cods.length)LX.f.cdc=cods.length===1?cods[0]:cods.slice();LX.f.per='tudo';LX.f.ini='';LX.f.fim='';LX.lim=60;return true},false);
  if(!foi)T(()=>{FTGV.obraId=oid;FTGV.conta='';FTGV.name='lancamentos'});
  location.hash='#/finlanc';T(()=>renderMain())};
V.ir=function(id){const e=document.getElementById(id);if(e)e.scrollIntoView({behavior:'smooth',block:'start'})};
V.fechar=()=>{const d=document.getElementById('v923dr');if(d)d.remove()};
V.titulos=function(oid,lado){const d=V.dados(oid);if(!d)return;const rows=(lado==='rec'?d.titRec:d.titPag).slice().sort((a,b)=>String(a.vencimento).localeCompare(String(b.vencimento)));const tot=soma(rows,l=>l.valor);
  V.fechar();document.body.insertAdjacentHTML('beforeend','<div id="v923dr" style="position:fixed;inset:0;z-index:2000"><div onclick="V923.fechar()" style="position:absolute;inset:0;background:rgba(0,0,0,.35)"></div><div style="position:absolute;right:0;top:0;bottom:0;width:min(620px,100%);background:var(--bs-body-bg,#fff);box-shadow:-10px 0 30px rgba(0,0,0,.2);padding:18px 20px;overflow:auto"><button class="btn-soft" style="float:right" onclick="V923.fechar()">Fechar</button>'+
   '<h5>'+(lado==='rec'?'A receber':'A pagar')+' desta obra</h5><div class="sub mb-2" id="v923dr_tot" data-n="'+rows.length+'" data-total="'+tot+'">'+n1(rows.length)+' título(s) em aberto · <b>'+brl(tot)+'</b></div>'+
   (rows.length?'<table class="table table-sm" style="font-size:13px"><thead><tr><th>Vencimento</th><th>'+(lado==='rec'?'Cliente':'Fornecedor')+'</th><th>Descrição</th><th class="text-end">Valor</th></tr></thead><tbody>'+rows.map(l=>'<tr style="cursor:pointer" onclick="V923.fechar();try{V907.abrir(\''+E(l.id)+'\')}catch(e){}"><td style="white-space:nowrap">'+dBR(l.vencimento)+'</td><td>'+E(l.quem||l.favorecido||'—')+'</td><td>'+E(l.descricao||l.categoria||'')+'</td><td class="text-end" style="white-space:nowrap">'+brl(l.valor)+'</td></tr>').join('')+'</tbody></table>':'<div class="sub">Nenhum título em aberto.</div>')+
   '<a class="btn-soft" href="#/pagrec/'+(lado==='rec'?'receber':'pagar')+'" onclick="V923.fechar()">Abrir A pagar e receber</a></div></div>')};

/* ───────────────────────── os blocos que ficam, tirados da página antiga pelo que são ───────────────────────── */
function blocosAntigos(h){
  const out={propostas:'',notas:'',pv:'',avisos:''};
  try{const t=document.createElement('template');t.innerHTML=h;const c=t.content;
    const porTitulo=re=>{const h6=[...c.querySelectorAll('h6')].find(y=>re.test((y.textContent||'').trim()));const card=h6&&h6.closest('.card');if(!card)return '';card.classList.remove('mt-3');card.classList.add('mb-3');
      /* números sem arredondar herdados da página antiga (ex.: 89,30000000000001 diárias) */
      const w=document.createTreeWalker(card,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){if(/\d[.,]\d{4,}/.test(n.nodeValue))n.nodeValue=n.nodeValue.replace(/(\d+)[.,](\d{4,})(?= diárias)/g,(m,a,b)=>n1(parseFloat(a+'.'+b)))}
      return card.outerHTML};
    out.propostas=porTitulo(/^Propostas vinculadas/);
    out.notas=porTitulo(/^Notas fiscais/);
    ['fpv_ponte_obra','fpv_obra_pv'].forEach(id=>{const e=c.querySelector('#'+id);if(e)out.pv+=e.outerHTML});
    ['fi_obra_falta'].forEach(id=>{const e=c.querySelector('#'+id);if(e)out.avisos+=e.outerHTML});
  }catch(e){console.warn('v923 blocos',e)}
  return out;
}

/* no celular as tabelas empilham (rótulo em cima, valores embaixo); nenhuma cor, fonte ou componente novo */
(function(){if(document.getElementById('v923-css'))return;const st=document.createElement('style');st.id='v923-css';st.textContent=`
#v923_obra .v923-n{font-size:clamp(12px,3.5vw,18px);font-weight:700;white-space:nowrap}
@media(max-width:700px){
#v923_obra .v923-t,#v923_obra .v923-t tbody,#v923_obra .v923-t tfoot{display:block;width:100%}
#v923_obra .v923-t thead{display:none}
#v923_obra .v923-t tr{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:2px 8px;padding:8px 0;border-top:1px solid var(--bd)}
#v923_obra .v923-t td{display:block;padding:0;border:0;text-align:left!important;font-size:11px;min-width:0;white-space:normal!important;overflow-wrap:normal}
#v923_obra .v923-t td[data-lb]{white-space:nowrap!important;letter-spacing:-.01em}
#v923_obra .v923-t td[data-lb] .sub{white-space:normal}
#v923_obra .v923-t td:first-child{grid-column:1/-1}
#v923_obra .v923-t td[data-lb]::before{content:attr(data-lb);display:block;font-size:10px;letter-spacing:.05em;text-transform:uppercase;opacity:.6;font-weight:400}
#v923_obra .v923-d tr{grid-template-columns:minmax(0,1fr) auto}
#v923_obra .v923-d td.v923-a{grid-column:1}
#v923_obra .v923-d td.v923-b{grid-column:2;text-align:right!important;white-space:nowrap!important}
#v923_obra .tblwrap{overflow-x:visible}
}`;document.head.appendChild(st)})();

/* ───────────────────────── a página ───────────────────────── */
const lkJs=(js,txt,tit)=>`<a href="javascript:void 0" onclick="${js}"${tit?` title="${E(tit)}"`:''}>${txt}</a>`;
const tile=(lb,v,s,cor)=>(typeof stat==='function'?stat(lb,v,s,cor):`<div class="card stat"><div class="lb">${lb}</div><div class="v ${cor||''}">${v}</div><div class="s">${s||''}</div></div>`);
const barra=(p,cor)=>(typeof bar==='function'?bar(Math.max(0,Math.min(100,p)),cor):'');
const jsCods=a=>'['+(a||[]).map(c=>"'"+String(c).replace(/[^0-9.]/g,'')+"'").join(',')+']';

function pagina(d,velha){
  const o=d.o,x=d.x,id=E(o.id);
  const cl=T(()=>get('clientes',o.cliente_id),null)||{};
  const uni=x.unidade||T(()=>FD1.unidadeDaObra(o),'')||'';
  const cons=T(()=>[...new Set(d.prs.flatMap(p=>p.consultores||[]))].join(' + '),'')||o.comercial||'';
  const B=blocosAntigos(velha);
  const props=T(()=>(S.db.propostas||[]).filter(p=>p.obra_id===o.id),[])||[];
  const sub=[E(o.nome),uni?'Unidade '+E(uni):'',cons?'Consultor '+E(cons):'',o.situacao?`<span class="chip ${/andamento/i.test(o.situacao)?'info':''}">${E(o.situacao)}</span>`:'']
    .filter(Boolean).join(' · ')+(props.length?' · '+props.map(p=>`<a href="#/editor/${E(p.id)}" title="abrir a proposta">Proposta ${E(p.numero)}</a>`).join(' · '):'');
  const cab=(typeof head==='function')?head(`${E(cl.nome||o.nome)}${cl.sigla?` <span class="chip info">${E(cl.sigla)}</span>`:''}`,sub,`<a class="btn-soft" href="#/fobras">← Obras</a>`):`<h4>${E(cl.nome||o.nome)}</h4><div class="sub mb-2">${sub}</div>`;
  let h=`<div id="v923_obra" data-obra="${id}">`+cab+B.avisos;

  if(!d.prs.length){
    h+=`<div class="card p-3 mb-3" id="v923_semvenda"><b>Nenhuma proposta vendida nesta obra ainda.</b><div class="sub">Quando uma proposta desta obra for vendida no Comercial, aparecem aqui o que foi vendido e o que já foi gasto.</div></div>`;
    return h+despesas(d)+dinheiro(d)+(B.propostas||B.notas?`<div class="row g-3" id="v923_props"><div class="col-lg-5">${B.propostas}</div><div class="col-lg-7">${B.notas}</div></div>`:'')+(B.pv?`<div id="v923_pv">${B.pv}</div>`:'')+'</div>';
  }

  /* avanço físico: uma linha */
  h+=`<div class="d-flex align-items-center gap-2 mb-3" id="v923_avanco" data-av="${d.av}" style="font-size:12.5px" title="etapas concluídas da obra; enquanto nenhuma, a proporção de equipamento entregue"><span class="sub">Avanço físico</span><div style="flex:1;max-width:260px">${barra(d.av*100,'#0d6efd')}</div><b>${Math.round(d.av*100)}%</b></div>`;

  /* B · três números e a conta */
  const pGasto=d.vendido?d.gasto/d.vendido*100:0;
  const umaP=d.prs.length===1?d.prs[0]:null;
  const semValor=d.k.semValor||0;
  h+=`<div class="row g-3 mb-3" id="v923_tiles" data-vendido="${d.vendido}" data-gasto="${d.gasto}" data-sobra="${d.sobra}">
  <div class="col-12 col-md-4"${umaP?` style="cursor:pointer" onclick="location.hash='#/editor/${E(umaP.id)}'" title="abrir a proposta"`:` style="cursor:pointer" onclick="V923.ir('v923_props')" title="ver as propostas"`}>${tile('VENDIDO',d.vendido||!semValor?brl(d.vendido):'sem valor',(d.prs.length===1?'1 proposta vendida':n1(d.prs.length)+' propostas vendidas')+(semValor?' · '+n1(semValor)+' sem valor':''),'bl')}</div>
  <div class="col-12 col-md-4" style="cursor:pointer" onclick="V923.ir('v923_tab')" title="ver do que é feito o gasto">${tile('GASTO ATÉ AGORA',brl(d.gasto),d.vendido?pc1(d.gasto/d.vendido)+' do vendido':'','')}</div>
  <div class="col-12 col-md-4">${tile('SOBRA HOJE',brl(d.sobra),d.vendido?pc1(d.sobra/d.vendido)+' do vendido':'',d.sobra<0?'rd':'gr')}</div></div>
  <div class="card p-3 mb-3" id="v923_ponte">${barra(pGasto,d.sobra<0?'#dc3545':'#0d6efd')}
  <div class="mt-2" style="font-size:13.5px">Vendido <b>${brl(d.vendido)}</b> − gasto <b>${brl(d.gasto)}</b> = sobra hoje <b style="color:${d.sobra<0?'#dc3545':'#198754'}">${brl(d.sobra)}</b></div>
  <div class="sub mt-1" style="font-size:12.5px">Gasto ${brl(d.gasto)} = custos da proposta já realizados ${lkJs("V923.ir('v923_tab')",brl(d.realLinhas))} + despesas da obra ${lkJs("V923.ir('v923_desp')",brl(d.despTotal))}</div>
  <div class="sub" style="font-size:12.5px">De onde vem: ${lkJs(`V923.lanc('${id}',null,'saida')`,brl(d.lanc),'abrir em Lançamentos, filtrado nesta obra')} em ${n1(d.nLanc)} lançamento(s) de saída ligados à obra${d.equipEstoque?' + '+brl(d.equipEstoque)+' de equipamento que o Estoque mandou para a obra (custo de compra)':''} — o mesmo “Custo real” da lista de Obras.</div></div>`;

  /* C · a tabela: as linhas do cartão de margem da proposta */
  const porProp=f=>d.com.length>1?`<div class="sub" style="font-size:11.5px">${d.com.map(y=>E(y.p.numero)+': '+brl(f(y.R))).join(' · ')}</div>`:'';
  const F={tot:R=>R.tot,equip:R=>R.e.custo,mo:R=>R.s.custo,imp:R=>(+R.impE||0)+(+R.impS||0),rt:R=>R.rt,bon:R=>R.inc};
  const falta=l=>l.falta==null?'—':l.falta<-0.005?`<span style="color:#dc3545">${brl(-l.falta)} acima</span>`:brl(Math.max(0,l.falta));
  const realCel=l=>l.real==null?'—':(l.n?lkJs(`V923.lanc('${id}',${jsCods(l.cods)},'saida')`,brl(l.real),'ver os lançamentos deste número'):brl(l.real));
  const tr=l=>`<tr data-k="${l.k}" data-prop="${l.prop==null?'':l.prop}" data-real="${l.real==null?'':l.real}"${l.k==='tot'?' style="font-weight:700"':''}><td>${l.lb}${l.k!=='tot'&&l.nota?`<div class="sub" style="font-size:11.5px">${E(l.nota)}</div>`:''}${l.prop!=null?porProp(F[l.k]):''}</td><td class="text-end" data-lb="Na proposta">${l.prop==null?(l.k==='com'?'<span class="sub">fora da proposta</span>':'<span class="sub">sem lista</span>'):brl(l.prop)}</td><td class="text-end" data-lb="Realizado">${realCel(l)}</td><td class="text-end" data-lb="Falta">${falta(l)}</td></tr>`;
  const semListaTxt=d.sem.length?`<div class="mt-2 p-2" id="v923_semlista" data-valor="${d.semLista}" style="font-size:12.5px;background:rgba(255,193,7,.12);border-radius:8px">Vendido ${brl(d.vendido)} = ${brl(d.totLista)} de ${n1(d.com.length)} proposta(s) com a lista de itens (as linhas acima) + <b>${brl(d.semLista)}</b> de ${n1(d.sem.length)} proposta(s) sem a lista de itens no SYSTAAG (${d.sem.map(y=>`<a href="#/editor/${E(y.p.id)}">${E(y.p.numero)}</a>${y.valor?'':' sem valor'}`).join(' · ')}) — para estas não há linhas de custo nem margem da proposta; por isso a coluna “Falta” fica em branco.</div>`:'';
  h+=`<div class="card p-3 mb-3" id="v923_tab" data-margem="${d.margem==null?'':d.margem}" data-margem-real="${d.margemReal==null?'':d.margemReal}" data-tot-lista="${d.totLista}"><h6 class="mb-0">O que foi vendido × o que já foi gasto</h6><div class="sub mb-2">${d.com.length?`As mesmas linhas da margem da proposta${umaP?` (<a href="#/editor/${E(umaP.id)}">proposta ${E(umaP.numero)}</a>)`:d.com.length>1?` — soma de ${n1(d.com.length)} propostas vendidas`:''}. Falta = na proposta − realizado.`:'As propostas vendidas desta obra não têm a lista de itens no SYSTAAG: aparece só o que já foi gasto em cada linha.'}</div>
  <div class="tblwrap"><table class="tbl no-filter v923-t" id="v923_tbl"><thead><tr><th>Linha da proposta</th><th class="text-end">Na proposta (vendido)</th><th class="text-end">Realizado</th><th class="text-end">Falta</th></tr></thead><tbody>
  ${d.linhas.map(tr).join('')}${Math.abs(d.outros)>0.05?`<tr data-k="outros" data-prop="${d.outros}"><td>− outros descontos da proposta</td><td class="text-end" data-lb="Na proposta">${brl(d.outros)}</td><td class="text-end" data-lb="Realizado">—</td><td class="text-end" data-lb="Falta">—</td></tr>`:''}
  </tbody><tfoot><tr data-k="mg" data-prop="${d.margem==null?'':d.margem}" data-real="${d.margemReal==null?'':d.margemReal}" style="font-weight:700;border-top:2px solid var(--bd)"><td>= Margem TAAG${d.com.length>1?`<div class="sub" style="font-size:11.5px;font-weight:400">${d.com.map(y=>E(y.p.numero)+': '+brl(y.R.margem)).join(' · ')}</div>`:''}</td><td class="text-end" data-lb="Na proposta">${d.margem==null?'<span class="sub">sem lista</span>':brl(d.margem)+` <span class="sub">· ${pc1(d.mg)}</span>`}</td><td class="text-end" data-lb="Realizado">${d.margemReal==null?'—':brl(d.margemReal)+'<div class="sub" style="font-size:11.5px;font-weight:400">com os custos reais até hoje</div>'}</td><td class="text-end" data-lb="Falta">—</td></tr></tfoot></table></div>
  ${semListaTxt}
  ${d.margemReal!=null?`<div class="sub mt-2" style="font-size:12.5px">Margem com os custos reais ${brl(d.margemReal)} − despesas da obra ${lkJs("V923.ir('v923_desp')",brl(d.despTotal))} = sobra hoje <b>${brl(d.sobra)}</b>.</div>
  <div class="sub mt-1" id="v923_fim" data-fim="${d.fim}" style="font-size:12.5px">Se o que falta for gasto como na proposta, a obra termina com <b>${brl(d.fim)}</b> = margem da proposta ${brl(d.margem)} − despesas da obra ${brl(d.despTotal)}${d.acima>0.005?` − o que já passou da proposta ${brl(d.acima)}`:''}.</div>`:''}</div>`;

  /* D · despesas · E · dinheiro · F · o que fica da página antiga */
  h+=despesas(d)+dinheiro(d);
  if(B.propostas||B.notas)h+=`<div class="row g-3" id="v923_props"><div class="col-lg-5">${B.propostas}</div><div class="col-lg-7">${B.notas}</div></div>`;
  if(B.pv)h+=`<div id="v923_pv">${B.pv}</div>`;
  return h+'</div>';
}

function despesas(d){
  const oid=E(d.o.id);
  const linha=y=>`<tr data-cdc="${E(y.cdc)}" data-valor="${y.valor}"><td class="v923-a">${lkJs(`V923.lanc('${oid}',${y.cdc?jsCods([y.cdc]):'null'},'saida')`,E(y.nome),'abrir em Lançamentos, filtrado nesta obra e neste código')}<div class="sub" style="font-size:11.5px">${y.cdc?E(codT(y.cdc))+' · ':''}${n1(y.n)} lançamento(s)${y.ult?' · último em '+dBR(y.ult):''}</div></td><td class="text-end v923-b">${brl(y.valor)}</td></tr>`;
  const extra=Math.abs(d.semRegistro)>0.005?`<tr data-cdc="?" data-valor="${d.semRegistro}"><td class="v923-a">Outros custos da obra, sem lançamento individual <span class="chip warn">conferir</span></td><td class="text-end v923-b">${brl(d.semRegistro)}</td></tr>`:'';
  return `<div class="card p-3 mb-3" id="v923_desp" data-total="${d.despTotal}" data-n="${d.desp.length}" data-semregistro="${d.semRegistro}"><div class="d-flex justify-content-between align-items-start flex-wrap gap-2"><div><h6 class="mb-0">Despesas da obra</h6><div class="sub mb-2">O que foi gasto durante a obra e não é linha da proposta: viagem, hotel, alimentação, terceiros, frete, extras. Um tipo por linha — clique para ver os lançamentos.</div></div><a class="btn-soft" href="javascript:void 0" onclick="V923.lanc('${oid}',null,'saida')">Ver nos Lançamentos</a></div>
  ${d.desp.length||extra?`<div class="tblwrap"><table class="tbl no-filter v923-t v923-d" id="v923_desp_tbl"><thead><tr><th>Tipo de despesa</th><th class="text-end">Valor</th></tr></thead><tbody>${d.desp.map(linha).join('')}${extra}
  </tbody><tfoot><tr style="font-weight:700;border-top:2px solid var(--bd)"><td class="v923-a">Total das despesas da obra</td><td class="text-end v923-b">${brl(d.despTotal)}</td></tr></tfoot></table></div>`:`<div class="sub">Nenhuma despesa lançada nesta obra ainda.</div>`}</div>`;
}

function dinheiro(d){
  const oid=E(d.o.id),n=d.din;
  const q=(lb,v,js,tit,s)=>`<div class="col-6 col-lg-3"><a href="javascript:void 0" onclick="${js}" style="color:inherit;text-decoration:none" title="${E(tit)}"><div class="sub" style="font-size:11px;letter-spacing:.06em">${lb}</div><div class="v923-n">${brl(v)}</div>${s?`<div class="sub" style="font-size:11.5px">${s}</div>`:''}</a></div>`;
  const dif=n.semTitulo;
  const ponteRec=d.prs.length?`<div class="sub mt-2" style="font-size:12.5px">Vendido ${brl(d.vendido)} = recebido ${brl(n.recebido)} + a receber ${brl(n.aReceber)} ${Math.abs(dif)<0.005?'<span class="pos">✓</span>':dif>0?`+ <b>${brl(dif)}</b> ainda sem título a receber`:`− <b>${brl(-dif)}</b> recebido a mais que o vendido cadastrado (há recebimento ligado à obra sem proposta vendida no SYSTAAG)`}</div>`:'';
  const pontePago=(n.pagoErp||d.equipEstoque)?`<div class="sub mt-1" style="font-size:12.5px">Gasto ${brl(d.gasto)} = pago ${brl(n.pago)}${n.pagoErp?` − ${brl(n.pagoErp)} de títulos do sistema pagos (compra de equipamento e comissões: é caixa; o custo do equipamento entra quando ele sai do Estoque)`:''}${d.equipEstoque?` + ${brl(d.equipEstoque)} de equipamento que saiu do Estoque para a obra (custo, não é pagamento)`:''}</div>`:`<div class="sub mt-1" style="font-size:12.5px">Pago ${brl(n.pago)} = o “Gasto até agora” ${Math.abs(n.pago-d.gasto)<0.005?'<span class="pos">✓</span>':'<span class="neg">≠ '+brl(d.gasto)+'</span>'}</div>`;
  return `<div class="card p-3 mb-3" id="v923_din" data-recebido="${n.recebido}" data-areceber="${n.aReceber}" data-pago="${n.pago}" data-apagar="${n.aPagar}"><h6 class="mb-0">Dinheiro da obra</h6><div class="sub mb-2">O que já entrou e saiu do caixa e o que ainda está em aberto — lançamentos e títulos ligados a esta obra.</div>
  <div class="row g-3">${q('RECEBIDO',n.recebido,`V923.lanc('${oid}',null,'entrada')`,'abrir em Lançamentos, filtrado nesta obra',n.recebidoLanc?brl(n.recebidoLanc)+' lançado direto em Lançamentos':'')}${q('A RECEBER',n.aReceber,`V923.titulos('${oid}','rec')`,'ver os títulos a receber desta obra',n1(n.nRec)+' título(s) em aberto')}${q('PAGO',n.pago,`V923.lanc('${oid}',null,'saida')`,'abrir em Lançamentos, filtrado nesta obra','')}${q('A PAGAR',n.aPagar,`V923.titulos('${oid}','pag')`,'ver os títulos a pagar desta obra',n1(n.nPag)+' título(s) em aberto')}</div>
  ${ponteRec}${pontePago}</div>`;
}
V.pagina=pagina;

/* ───────────────────────── o embrulho (o último de SCREENS.fobras) ───────────────────────── */
function instala(){
  if(typeof SCREENS.fobras!=='function')return false;
  if(SCREENS.fobras.__v923)return true;
  const _f=SCREENS.fobras;
  const g=function(arg){
    const velha=_f.apply(this,arguments);
    if(!arg||typeof velha!=='string')return velha;                       /* a lista de Obras não muda */
    try{
      /* obra não encontrada / acesso restrito: a resposta antiga vale */
      if(!/Propostas vinculadas|id="fs_obra_buckets"|Sem proposta confirmada|Nenhuma proposta confirmada/.test(velha))return velha;
      const d=V.dados(arg);if(!d)return velha;
      return pagina(d,velha);
    }catch(e){console.error('v923 obra',e);return velha}
  };
  Object.keys(_f).forEach(k=>{try{g[k]=_f[k]}catch(e){}});g.__v923=1;SCREENS.fobras=g;
  try{if(window.FPV&&FPV.__vivos&&FPV.__vivos['SCREENS.fobras']===_f&&_f.__fpv){g.__fpv=_f.__fpv;g.__fpvNome=_f.__fpvNome;FPV.__vivos['SCREENS.fobras']=g}}catch(e){}
  return true;
}
/* os embrulhos do v161d entram por temporizador: este entra depois deles e confere de novo */
setTimeout(()=>{if(!instala()){let n=0;const t=setInterval(()=>{if(instala()||++n>50)clearInterval(t)},200)}},0);
setTimeout(()=>{try{if(SCREENS.fobras&&!SCREENS.fobras.__v923){delete SCREENS.fobras.__v923;instala()}}catch(e){}},6000);
})();
