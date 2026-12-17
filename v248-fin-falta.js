/* v248 · FINANCEIRO › O QUE FALTA (30/11/2026)
   Na cópia de teste, "O que falta" era a conferência da carga da planilha da Thaís. Aqui não há planilha (regra do Bruno, 29/11:
   só o que for movimentado dentro do SYSTAAG) — então a tela mostra o que falta nos REGISTROS do próprio sistema para os
   números do Financeiro ficarem completos. Página de visão geral: só números; cada número abre a tela dona da lista,
   já filtrada exatamente naquele número. Nada é calculado de novo: cada conta usa a função da tela que ela abre. */
(function(){
'use strict';
if(window.__v248falta||typeof SCREENS==='undefined'||typeof S==='undefined')return; window.__v248falta=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const N=v=>(+v||0).toLocaleString('pt-BR');
const soma=a=>r2((a||[]).reduce((s,l)=>s+(+l.valor||0),0));
const fam=l=>String(l.cdc||'').trim().split('.')[0];
const V=window.V248F={};
V.dados=()=>{
  const L=T_(()=>FST.lancamentos,[])||[];
  const rev=T_(()=>V911.lista(),[])||[];
  const vendas=T_(()=>V919.pendentes(),[])||[];
  const compras=T_(()=>V920.pendentes(),[])||[];
  const desp=T_(()=>(S.db.fin.despAprov||[]).filter(x=>x.status==='gestor'||x.status==='financeiro'),[])||[];
  const recSem=L.filter(l=>l.tipo==='entrada'&&fam(l)==='100'&&!l.obra_id&&!l.proposta_id);
  const custoSem=L.filter(l=>l.tipo==='saida'&&['201','203'].includes(fam(l))&&!/^201\.(1|9)$/.test(String(l.cdc||''))&&!l.obra_id);
  const contas=(S.db.contas||[]).filter(c=>c&&c.nome&&!c.tecnica&&!c.merged_into);
  const semSaldo=contas.filter(c=>!(+c.saldoInicial));
  /* v318 (16/12/2026): venda confirmada (fora as históricas da planilha) em que nenhum consultor tem regra de comissão em
     Pessoas › RH › Remuneração e comissão — a comissão não nasce e ninguém era avisado. Usa a mesma conta do motor (V290.pctsDa). */
  const semCom=T_(()=>(S.db.propostas||[]).filter(p=>p&&p.fin&&p.fin.confirmada&&!p.fin.historico&&p.estado!=='perdida').filter(p=>{const r=V290.pctsDa(p);return !r.sellers.some(f=>r.out[f.id])}),[])||[];
  return {L,rev,vendas,compras,desp,recSem,custoSem,contas,semSaldo,semCom};
};
/* abre Lançamentos com a lista exata (os mesmos ids que o número somou) */
V.lista=(k)=>{ const D=V.dados(); const rows=k==='rec'?D.recSem:D.custoSem; const titulo=k==='rec'?'Recebimentos sem proposta':'Custos de obra sem obra';
  T_(()=>{ Object.keys(LX.f).forEach(x=>{ LX.f[x]=''; }); LX.f.per='tudo'; LX.f.ids=rows.map(l=>l.id); LX.f.idsInfo={titulo,tot:soma(rows),n:rows.length}; LX.lim=60; LX.sel&&LX.sel.clear&&LX.sel.clear(); });
  location.hash='#/finlanc'; T_(()=>renderMain()); };
const card=(falta,titulo,num,txt,acao)=>`<div class="col-md-6 col-xl-4"><div class="card p-3 h-100 v248falta" data-falta="${falta?1:0}" style="border-left:5px solid ${falta?'#dc3545':'#198754'}"><div style="font-size:12px;font-weight:700;color:${falta?'#dc3545':'#198754'}">${falta?'FALTA':'✓ PRONTO'}</div><div style="font-weight:700;font-size:16px;margin:4px 0">${__H(titulo)}</div><div style="font-size:26px;font-weight:800;line-height:1.15">${num}</div><div class="sub" style="font-size:13px;margin-top:4px">${txt}</div>${acao?`<div class="mt-2">${acao}</div>`:''}</div></div>`;
const btn=(href,lb,js)=>`<a class="btn-soft" href="${href||'javascript:void 0'}"${js?` onclick="${js}"`:''}>${lb}</a>`;
SCREENS.ffalta=function(){
  const D=V.dados();
  const semUni=D.rev.filter(x=>/sem unidade/.test((x.l||{}).revisao_motivo||'')).length;
  const cards=[
    card(D.rev.length>0,'Lançamentos sem código ou sem unidade',N(D.rev.length),D.rev.length?`${N(D.rev.length)} = ${N(semUni)} sem unidade + ${N(D.rev.length-semUni)} só sem código. Enquanto faltar, não entram na linha certa da DRE.`:'Todo lançamento tem código e unidade de negócio.',btn('#/finlanc/revisao','Abrir Para revisão')),
    card(D.vendas.length>0,'Vendas sem títulos a receber',N(D.vendas.length),D.vendas.length?'Venda marcada como Vendido que ainda não tem as parcelas no Financeiro. Um botão por venda cria os títulos.':'Toda venda já tem os títulos a receber — eles nascem no Vendido.',btn('#/pagrec/receber','Abrir A receber')),
    card(D.compras.length>0,'Compras aprovadas sem conta a pagar',N(D.compras.length),D.compras.length?'Compra aprovada que ainda não tem a conta a pagar. Um botão por compra cria a conta.':'Toda compra aprovada já tem a conta a pagar — ela nasce na aprovação.',btn('#/pagrec/pagar','Abrir A pagar')),
    card(D.desp.length>0,'Despesas dos técnicos para conferir',N(D.desp.length),D.desp.length?`${R(soma(D.desp))} em despesas lançadas pelos departamentos, esperando o gestor aprovar ou o Financeiro conferir.`:'Nenhuma despesa esperando conferência.',btn('#/pagrec/pagar','Abrir A pagar')),
    card(D.recSem.length>0,'Recebimentos sem proposta',N(D.recSem.length),D.recSem.length?`${R(soma(D.recSem))} recebidos sem dizer de qual proposta são — por isso não aparecem em nenhuma obra.`:'Todo recebimento de receita está ligado a uma proposta.',D.recSem.length?btn('','Ver os lançamentos',"V248F.lista('rec')"):''),
    card(D.custoSem.length>0,'Custos de obra sem obra',N(D.custoSem.length),D.custoSem.length?`${R(soma(D.custoSem))} em custos de produção e comissões (fora a compra de equipamento) sem o nome da obra — o resultado dessas obras fica incompleto.`:'Todo custo de produção e comissão diz de qual obra é.',D.custoSem.length?btn('','Ver os lançamentos',"V248F.lista('custo')"):''),
    card(D.semCom.length>0,'Vendas sem comissão do consultor',N(D.semCom.length),D.semCom.length?`Venda confirmada em que a comissão de quem vendeu não existe: falta a regra dele, ou a regra foi criada depois da venda. Propostas: ${D.semCom.slice(0,6).map(p=>__H(p.numero)).join(' · ')}${D.semCom.length>6?' …':''}.`:'Toda venda confirmada tem a comissão de quem vendeu.',btn('#/frelat/comissao','Resolver no relatório de Comissões')),
    card(D.contas.length>0&&D.semSaldo.length===D.contas.length,'Saldo inicial das contas',`${N(D.contas.length-D.semSaldo.length)} de ${N(D.contas.length)}`,D.contas.length&&D.semSaldo.length===D.contas.length?'Nenhuma conta tem saldo inicial informado — o caixa começa em R$ 0,00 e só anda com os lançamentos.':`contas com saldo inicial informado${D.semSaldo.length?' · '+N(D.semSaldo.length)+' começam em R$ 0,00':''}.`,btn('#/fcontas/contas','Abrir Contas bancárias')),
  ];
  const nF=cards.filter(c=>/data-falta="1"/.test(c)).length;
  return head('O que falta','O que ainda falta nos registros para os números do Financeiro ficarem completos. Verde = pronto. Vermelho = falta alguém completar. Cada cartão abre a tela onde se resolve.')+
   `<div class="sub mb-3" style="font-size:13.5px"><a href="javascript:void 0" onclick="V300FF('')" title="Mostrar as ${N(cards.length)}"><b>${N(cards.length)}</b> conferências</a> = <a href="javascript:void 0" onclick="V300FF('1')" title="Mostrar só as que têm algo faltando"><b class="${nF?'neg':''}">${N(nF)}</b> com algo faltando</a> + <a href="javascript:void 0" onclick="V300FF('0')" title="Mostrar só as prontas"><b class="pos">${N(cards.length-nF)}</b> prontas</a></div><div class="row g-3" id="v300ff">${cards.join('')}</div>`;
};
/* v300 11/12: a ponte filtra os cartões abaixo */window.V300FF=k=>{const g=document.getElementById('v300ff');if(!g)return;let n=0;[...g.children].forEach(c=>{const f=/data-falta="1"/.test(c.outerHTML);const on=(k===''||(k==='1')===f);c.style.display=on?'':'none';if(on)n++});let st=document.getElementById('v300ffst');if(!st){st=document.createElement('div');st.id='v300ffst';st.className='sub mb-2';g.parentNode.insertBefore(st,g)}st.textContent='Mostrando '+n+' de '+g.children.length+' conferências'+(k==='1'?' · só as que têm algo faltando':k==='0'?' · só as prontas':'');g.scrollIntoView({behavior:'smooth',block:'start'})};
T_(()=>{ LABEL.ffalta='O que falta'; SEC_OF.ffalta='fin'; if(typeof OWNER==='object')OWNER.ffalta=OWNER.fhoje||'fin'; });
T_(()=>{ if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.ffalta=['lancamentos','fin','contas','propostas','pedidos']; });
})();
