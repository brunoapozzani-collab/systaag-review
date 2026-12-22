/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v921) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* =====================================================================================================
   v921 · FLUXO DE CAIXA SÓ COM REGISTROS (30/11/2026 · a parte “Fluxo” do v241 do protótipo, feita por cima desta cópia)
   Bruno (29/11): “Fluxo de caixa is not saying the same thing as lancamento. How can we have fake information in fluxo de
   caixa. They need to be all saying the same thing!”
   Regra: todo número do Fluxo de caixa, do Geral (Hoje) e do Início vem de um REGISTRO —
     · Saldo inicial = o saldo das contas (Saldos das contas: início de 2026 + lançamentos);
     · Realizado (semanas passadas) = os lançamentos daquela semana;
     · Entradas / Saídas das 13 semanas = títulos a receber / a pagar EM ABERTO, na semana do vencimento
       (o que já venceu cai na semana 1).
   O que sai do saldo (não é registro):
     · o 1/52 do custo fixo anual dos Parâmetros (folha adm. + fixos) — some do Fluxo, do Geral e do Início;
     · a previsão de comissões e RT sobre parcelas ainda a receber — some das Saídas.
   Os dois continuam visíveis, só como informação, fora de todo total (cartão cinza no fim do Fluxo).
   Como é feito sem tocar no index.html: enquanto uma conta de CAIXA roda (FN.semanas13, FS.fluxo13, as telas Fluxo e
   Geral), FN.fixosMes()/FN.fixos() respondem zero; fora dela respondem o de sempre (a DRE gerencial não muda).
   O título lançado com origem “fixo” (conta fixa de verdade, lançada em A pagar) entra nas Saídas como qualquer título.
   Na tela do Fluxo entra o cartão “De onde vem cada número”: a soma desta tela ao lado da soma dos registros, com ✓.
   Clicar num número de Entradas/Saídas abre exatamente os registros dele.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v921)return;window.__v921=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
if(typeof S==='undefined'||typeof FN!=='object'||typeof SCREENS!=='object')return;
const V=window.V921={};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const nBR=v=>(+v||0).toLocaleString('pt-BR');
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const soma=(a,f)=>r2((a||[]).reduce((x,y)=>x+(+f(y)||0),0));
const hoje=()=>T_(()=>today(),new Date().toISOString().slice(0,10));
const maisDias=(d,n)=>{const x=new Date(d+'T12:00:00');x.setDate(x.getDate()+n);return x.toISOString().slice(0,10)};

/* ───────── 1 · modo caixa: enquanto uma conta de caixa roda, custo fixo estimado = 0 ───────── */
let CX=0;
const emCaixa=f=>{if(typeof f!=='function'||f.__v921)return f;const g=function(){CX++;try{return f.apply(this,arguments)}finally{CX--}};Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__v921=1;return g};
V.emCaixa=()=>CX>0;
let fixosMesReal=null;
function ligaFixos(){
  if(typeof FN.fixosMes==='function'&&!FN.fixosMes.__v921){const _f=FN.fixosMes;fixosMesReal=_f;
    const g=function(){return CX>0?0:_f.apply(this,arguments)};g.__v921=1;g.__real=_f;FN.fixosMes=g}
  if(typeof FN.fixos==='function'&&!FN.fixos.__v921){const _f=FN.fixos;
    const g=function(){const r=_f.apply(this,arguments);if(CX<=0||!r||typeof r!=='object')return r;const z={};Object.keys(r).forEach(k=>{z[k]=typeof r[k]==='number'?0:r[k]});return z};g.__v921=1;FN.fixos=g}
  /* o v124 (Diretoria) troca FN.fixosMes por um instante e devolve: se devolver a função antiga, religa */
}
ligaFixos();
V.fixoSemanalEstimado=()=>{const c=CX;CX=0;try{return r2(T_(()=>FN.fixosMes(),0)*12/52)}finally{CX=c}};   /* a estimativa de verdade dos Parâmetros, lida fora do modo caixa */

/* ───────── 2 · comissões e RT: no caixa só o que já é registro; a previsão fica à parte ───────── */
T_(()=>{const C=window.V123C;if(!C||typeof C.saidas13!=='function'||C.saidas13.__v921)return;
  const CAT='Comissão / RT';
  const idx=(sem,d)=>{for(let i=0;i<sem.length;i++){const w=sem[i];if(i===0?d<=w.fim:(d>=w.inicio&&d<=w.fim))return i}return -1};
  const velha=C.saidas13;
  const nova=function(sem){const out=sem.map(()=>0);
    (S.db.lancamentos||[]).forEach(l=>{if(l.categoria===CAT&&l.tipo==='folha_part'&&!l.pago_em){const i=idx(sem,l.vencimento);if(i>=0)out[i]+=+l.valor||0}});
    return out.map(r2)};
  nova.__v921=1;C.saidas13=nova;
  /* previsão = o que a conta antiga somava a mais (participações sobre parcelas ainda a receber) — só informativa */
  C.previstas13=function(sem){const a=T_(()=>velha.call(C,sem),null),b=nova(sem);if(!Array.isArray(a))return sem.map(()=>0);return a.map((v,i)=>r2((+v||0)-(+b[i]||0)))};
});

/* ───────── 3 · as 13 semanas ───────── */
const fixosLancados=()=>(S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&!l.pago_em&&l.origem==='fixo');
function ligaSemanas(){
  if(typeof FN.semanas13!=='function'||FN.semanas13.__v921s)return;
  const _s=emCaixa(FN.semanas13);
  const g=function(){ligaFixos();const out=_s.apply(this,arguments);
    T_(()=>{if(!Array.isArray(out)||!out.length)return;const fx=fixosLancados();if(!fx.length)return;
      const min=T_(()=>+PF().caixaMinimo,0)||0;let saldo=r2(out[0].saldoFinal-out[0].entradas+out[0].saidas);
      out.forEach((w,i)=>{const a=soma(fx.filter(l=>i===0?String(l.vencimento)<=w.fim:(l.vencimento>=w.inicio&&l.vencimento<=w.fim)),l=>l.valor);
        w.fixosLancados=a;w.saidas=r2(w.saidas+a);saldo=r2(saldo+w.entradas-w.saidas);w.saldoFinal=saldo;w.abaixoDoMinimo=saldo<min})});
    return out};
  Object.keys(FN.semanas13).forEach(k=>{try{g[k]=FN.semanas13[k]}catch(e){}});g.__v921=1;g.__v921s=1;FN.semanas13=g}
ligaSemanas();
T_(()=>{if(typeof FN.status13==='function')FN.status13=emCaixa(FN.status13)});
T_(()=>{if(typeof FS==='object'&&typeof FS.menorSaldo13==='function')FS.menorSaldo13=emCaixa(FS.menorSaldo13)});
T_(()=>{if(typeof FS==='object'&&typeof FS.fluxo13==='function'&&!FS.fluxo13.__v921){const _f=emCaixa(FS.fluxo13);
  const g=function(){const F=_f.apply(this,arguments);
    T_(()=>{(F.cols||[]).forEach((c,i)=>{const a=+(c.w&&c.w.fixosLancados)||0;if(a&&c.X){c.X.fixos=r2((+c.X.fixos||0)+a);c.X.total=r2((+c.X.total||0)+a)}if(i>0&&F.sem&&F.sem[i-1])c.saldoIni=F.sem[i-1].saldoFinal})});
    return F};
  Object.keys(FS.fluxo13).forEach(k=>{try{g[k]=FS.fluxo13[k]}catch(e){}});g.__v921=1;FS.fluxo13=g}});
/* a “prova do caixa” da folha fechada mede contra o motor original: ele também roda sem a estimativa */
T_(()=>{if(window.FFO&&FFO.__orig)Object.keys(FFO.__orig).forEach(k=>{if(typeof FFO.__orig[k]==='function')FFO.__orig[k]=emCaixa(FFO.__orig[k])})});

/* ───────── 4 · os registros por trás de cada número (lidos direto da Base — não das contas da tela) ───────── */
const abertos=tipo=>(S.db.lancamentos||[]).filter(l=>l.tipo===tipo&&!l.pago_em);
const participacoes=()=>(S.db.lancamentos||[]).filter(l=>l.tipo==='folha_part'&&l.categoria==='Comissão / RT'&&!l.pago_em);
function semanas(){const t=hoje();const out=[];for(let i=0;i<13;i++){const a=maisDias(t,7*i);out.push({n:i+1,inicio:a,fim:maisDias(a,6)})}return out}
const naSemana=(l,w,i)=>{const d=String(l.vencimento||'');return i===0?d<=w.fim:(d>=w.inicio&&d<=w.fim)};
V.titulosDaSemana=function(i,lado){const w=semanas()[i];if(!w)return [];
  const base=lado==='ent'?abertos('receber'):abertos('pagar').concat(participacoes());
  return base.filter(l=>naSemana(l,w,i)).sort((a,b)=>String(a.vencimento).localeCompare(String(b.vencimento)))};
V.lancamentosDaSemana=function(k,tipo){const t=hoje();const a=maisDias(t,-7*k),b=maisDias(t,-7*k+6);
  return T_(()=>FST.lancamentos,[]).filter(l=>l&&l.data>=a&&l.data<=b&&l.tipo===tipo)};
/* a conferência: o que a tela mostra × a soma dos registros */
V.conferencia=function(){
  const F=T_(()=>FS.fluxo13(),null);if(!F||!Array.isArray(F.sem))return null;const W=semanas();const fim13=W[12].fim;
  const telaEnt=soma(F.sem,w=>w.entradas),telaSai=soma(F.sem,w=>w.saidas),telaIni=r2(T_(()=>F.cols[0].saldoIni,0)),telaFim=r2(F.sem[12].saldoFinal);
  const rec=abertos('receber'),pag=abertos('pagar').concat(participacoes());
  const rec13=rec.filter(l=>String(l.vencimento||'')<=fim13),pag13=pag.filter(l=>String(l.vencimento||'')<=fim13);
  const regEnt=soma(rec13,l=>l.valor),regSai=soma(pag13,l=>l.valor);
  /* saldo das contas, conta por conta (início + lançamentos até hoje) — a mesma conta da tela Saldos das contas */
  const t=hoje(),mv={};T_(()=>FST.lancamentos,[]).forEach(l=>{if(!l||l.data>t)return;const v=+l.valor||0;
    if(l.tipo==='entrada'&&l.conta)mv[l.conta]=(mv[l.conta]||0)+v;else if(l.tipo==='saida'&&l.conta)mv[l.conta]=(mv[l.conta]||0)-v;
    else if(l.tipo==='transferencia'){if(l.conta)mv[l.conta]=(mv[l.conta]||0)-v;if(l.contaDestino)mv[l.contaDestino]=(mv[l.contaDestino]||0)+v}});
  const moeda=()=>'BRL'; /* v248: todo lançamento aqui é gravado em R$ (conta em US$/€ leva o câmbio do dia) */
  let brlTot=0,fora=0,nContas=0;(S.db.contas||[]).forEach(c=>{const v=r2((+c.saldoInicial||0)+(mv[c.nome]||0));if(moeda(c.nome)==='BRL')brlTot+=v;else fora+=v;nContas++});
  brlTot=r2(brlTot);fora=r2(fora);const regIni=r2(brlTot+fora);
  const past=(F.past||[]).map((p,i)=>{const k=(F.past.length)-i;const e=V.lancamentosDaSemana(k,'entrada'),s=V.lancamentosDaSemana(k,'saida');
    return {a:p.a,b:p.b,k,telaEnt:r2(p.entradas),telaSai:r2(p.saidas),regEnt:soma(e,l=>l.valor),regSai:soma(s,l=>l.valor),nEnt:e.length,nSai:s.length}});
  return {telaIni,regIni,brlTot,fora,nContas,telaEnt,regEnt,nRec:rec13.length,telaSai,regSai,nPag:pag13.length,telaFim,regFim:r2(regIni+regEnt-regSai),
    recTotal:soma(rec,l=>l.valor),nRecTotal:rec.length,pagTotal:soma(pag,l=>l.valor),nPagTotal:pag.length,
    recDepois:soma(rec.filter(l=>String(l.vencimento||'')>fim13),l=>l.valor),pagDepois:soma(pag.filter(l=>String(l.vencimento||'')>fim13),l=>l.valor),fim13,past}};
const ok=(a,b)=>Math.abs(r2(a)-r2(b))<0.015;
function cartaoConferencia(){const c=V.conferencia();if(!c)return '';
  const marca=(a,b)=>ok(a,b)?'<span class="pos" style="font-weight:700">✓ igual</span>':'<span class="neg" style="font-weight:700">✗ diferença '+brl(r2(a-b))+'</span>';
  const tr=(lb,tela,reg,de)=>'<tr><td><b>'+lb+'</b><div class="sub" style="font-size:11.5px">'+de+'</div></td><td class="text-end" style="white-space:nowrap">'+brl(tela)+'</td><td class="text-end" style="white-space:nowrap">'+brl(reg)+'</td><td class="text-end">'+marca(tela,reg)+'</td></tr>';
  const passados=c.past.map(p=>tr('Realizado '+dBR(p.a).slice(0,5)+'–'+dBR(p.b).slice(0,5)+' · entradas',p.telaEnt,p.regEnt,'<a href="javascript:void 0" onclick="V921.verPassado('+p.k+',\'entrada\')">'+nBR(p.nEnt)+' lançamento(s) de entrada</a> nessa semana')+
    tr('Realizado '+dBR(p.a).slice(0,5)+'–'+dBR(p.b).slice(0,5)+' · saídas',p.telaSai,p.regSai,'<a href="javascript:void 0" onclick="V921.verPassado('+p.k+',\'saida\')">'+nBR(p.nSai)+' lançamento(s) de saída</a> nessa semana')).join('');
  return '<div class="card p-3 mb-3" id="v921_conf" data-ok="'+(ok(c.telaIni,c.regIni)&&ok(c.telaEnt,c.regEnt)&&ok(c.telaSai,c.regSai)&&ok(c.telaFim,c.regFim)?1:0)+'" data-tela-ini="'+c.telaIni+'" data-reg-ini="'+c.regIni+'" data-tela-ent="'+c.telaEnt+'" data-reg-ent="'+c.regEnt+'" data-tela-sai="'+c.telaSai+'" data-reg-sai="'+c.regSai+'" data-tela-fim="'+c.telaFim+'" data-reg-fim="'+c.regFim+'">'+
   '<h6 class="mb-0">De onde vem cada número</h6><div class="sub mb-2" style="font-size:12.5px">Tudo nesta tela vem de um registro: lançamentos e títulos em aberto. Nenhuma estimativa entra no saldo.</div>'+
   '<div class="tblwrap"><table class="tbl no-filter" style="font-size:13px"><thead><tr><th>Número</th><th class="text-end">Nesta tela</th><th class="text-end">Nos registros</th><th class="text-end">Confere</th></tr></thead><tbody>'+
   tr('Saldo inicial (hoje)',c.telaIni,c.regIni,'saldo das <a href="#/fsaldos">'+nBR(c.nContas)+' contas</a>: '+brl(c.brlTot)+' em reais'+(Math.abs(c.fora)>0.004?' + '+brl(c.fora)+' de contas em US$ e € somadas sem câmbio':''))+
   passados+
   tr('Entradas · 13 semanas',c.telaEnt,c.regEnt,nBR(c.nRec)+' título(s) a receber em aberto com vencimento até '+dBR(c.fim13)+' — <a href="#/pagrec/receber">A receber</a>')+
   tr('Saídas · 13 semanas',c.telaSai,c.regSai,nBR(c.nPag)+' título(s) a pagar em aberto com vencimento até '+dBR(c.fim13)+' — <a href="#/pagrec/pagar">A pagar</a>')+
   tr('Saldo na semana 13',c.telaFim,c.regFim,'saldo inicial + entradas − saídas')+
   '</tbody></table></div>'+
   '<div class="sub mt-2" style="font-size:12.5px">A receber em aberto: <b>'+brl(c.recTotal)+'</b> ('+nBR(c.nRecTotal)+') = '+brl(c.regEnt)+' nas 13 semanas + '+brl(c.recDepois)+' com vencimento depois de '+dBR(c.fim13)+'.<br>'+
   'A pagar em aberto: <b>'+brl(c.pagTotal)+'</b> ('+nBR(c.nPagTotal)+') = '+brl(c.regSai)+' nas 13 semanas + '+brl(c.pagDepois)+' com vencimento depois de '+dBR(c.fim13)+'.</div></div>'}
V.cartaoConferencia=cartaoConferencia;

/* o que NÃO é registro: só informação, fora de todo total */
function cartaoInfo(){const fixo=V.fixoSemanalEstimado();let prev=0;
  T_(()=>{if(window.V123C&&typeof V123C.previstas13==='function')prev=soma(V123C.previstas13(FN.semanas13()),v=>v)});
  if(!(fixo>0)&&!(prev>0))return '';
  return '<div class="card p-2 px-3 mb-3" id="v921_info" data-fixo-sem="'+fixo+'" data-part-prev="'+prev+'" style="font-size:12px;border-left:4px solid #adb5bd"><b>Só para informação — não entra no saldo nem em nenhum total acima:</b>'+
    (fixo>0?'<div>Custo fixo dos <a href="#/parametros">Parâmetros</a> (estimativa): <b>'+brl(fixo)+'</b> por semana. Vira saída quando a conta é lançada em A pagar ou a folha do mês é fechada.</div>':'')+
    (prev>0?'<div>Comissões e RT sobre as parcelas ainda a receber (previsão): <b>'+brl(prev)+'</b> nas 13 semanas. Viram título a pagar quando a parcela é recebida.</div>':'')+'</div>'}

/* ───────── 5 · clicar num número abre os registros dele ───────── */
function gaveta(titulo,rows,cols,linha){const tot=soma(rows,l=>l.valor);
  V.fechar();document.body.insertAdjacentHTML('beforeend','<div id="v921dr" style="position:fixed;inset:0;z-index:2000"><div onclick="V921.fechar()" style="position:absolute;inset:0;background:rgba(0,0,0,.35)"></div><div style="position:absolute;right:0;top:0;bottom:0;width:min(640px,100%);background:var(--bs-body-bg,#fff);box-shadow:-10px 0 30px rgba(0,0,0,.2);padding:18px 20px;overflow:auto"><button class="btn-soft" style="float:right" onclick="V921.fechar()">Fechar</button>'+
   '<h5>'+E(titulo)+'</h5><div class="sub mb-2" id="v921dr_tot" data-n="'+rows.length+'" data-total="'+tot+'">'+nBR(rows.length)+' registro(s) · <b>'+brl(tot)+'</b></div>'+
   (rows.length?'<table class="table table-sm" style="font-size:13px"><thead><tr>'+cols.map((c,i)=>'<th'+(i===cols.length-1?' class="text-end"':'')+'>'+c+'</th>').join('')+'</tr></thead><tbody>'+rows.slice(0,400).map(linha).join('')+'</tbody></table>'+(rows.length>400?'<div class="sub">Mostrando 400 de '+nBR(rows.length)+'.</div>':''):'<div class="sub">Nenhum registro nesta semana.</div>')+'</div></div>')}
V.gaveta=gaveta;   /* v370 usa a mesma gaveta */
V.fechar=()=>{const d=document.getElementById('v921dr');if(d)d.remove()};
V.verSemana=function(i,lado){const w=semanas()[i];const rows=V.titulosDaSemana(i,lado);
  gaveta((lado==='ent'?'A receber':'A pagar')+' · semana '+(i+1)+' ('+dBR(w.inicio)+' a '+dBR(w.fim)+(i===0?', com o que já venceu':'')+')',rows,['Vencimento',lado==='ent'?'Cliente':'Fornecedor','Descrição','Valor'],
    l=>'<tr style="cursor:pointer" onclick="V921.fechar();try{V907.abrir(\''+E(l.id)+'\')}catch(e){}"><td style="white-space:nowrap">'+dBR(l.vencimento)+'</td><td>'+E(l.quem||l.favorecido||l.pessoa||'—')+'</td><td>'+E(l.descricao||l.categoria||'')+'</td><td class="text-end" style="white-space:nowrap">'+brl(l.valor)+'</td></tr>')};
V.verPassado=function(k,tipo){const t=hoje();const a=maisDias(t,-7*k),b=maisDias(t,-7*k+6);
  const foi=T_(()=>{if(!window.LX||!LX.f)return false;Object.keys(LX.f).forEach(x=>{LX.f[x]=''});LX.f.tipo=tipo;LX.f.ini=a;LX.f.fim=b;LX.f.per='custom';LX.lim=60;return true},false);
  if(foi){location.hash='#/finlanc';T_(()=>renderMain());return}
  const rows=V.lancamentosDaSemana(k,tipo);
  gaveta((tipo==='entrada'?'Entradas':'Saídas')+' realizadas · '+dBR(a)+' a '+dBR(b),rows,['Data','Favorecido','Descrição','Valor'],
    l=>'<tr><td style="white-space:nowrap">'+dBR(l.data)+'</td><td>'+E(l.favorecido||'—')+'</td><td>'+E(l.descricao||'')+'</td><td class="text-end" style="white-space:nowrap">'+brl(l.valor)+'</td></tr>')};

/* ───────── 6 · as telas ───────── */
const NOTA='Todo número desta tela vem de um registro. <b>Saldo inicial</b> = o saldo das contas (<a href="#/fsaldos">Saldos das contas</a>: o que já entrou e saiu de verdade, em <a href="#/finlanc">Lançamentos</a>). <b>Entradas</b> = títulos a receber em aberto, na semana do vencimento (<a href="#/pagrec/receber">A receber</a>). <b>Saídas</b> = títulos a pagar em aberto, na semana do vencimento (<a href="#/pagrec/pagar">A pagar</a>): fornecedores, contas fixas lançadas, folha fechada, viagens, impostos, dívida, comissões e RT já geradas. O que já venceu cai na semana 1. Sem título, a semana fica em R$ 0,00 — nenhuma estimativa entra no saldo. Mesmo cálculo da tela Geral.';
function arrumaFluxo(h){
  if(typeof h!=='string'||h.indexOf('id="fs_fluxo"')<0)return h;
  return T_(()=>{const t=document.createElement('template');t.innerHTML=h;const c=t.content;
    c.querySelectorAll('.sub').forEach(e=>{const x=(e.textContent||'').trim();
      if(/^Saídas por semana = títulos a pagar/.test(x)){e.innerHTML=NOTA;e.id='v921_nota'}
      else if(/a folha entra aqui só como média semanal/.test(x))e.textContent=x.replace(/Nenhum mês de folha fechado — a folha entra aqui só como média semanal\.?/,'Nenhum mês de folha fechado — nenhum título de folha neste caixa (a folha só entra quando o mês é fechado e vira título).')});
    /* rótulos das linhas de saída */
    const w=document.createTreeWalker(c,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const v=n.nodeValue;
      if(v.indexOf('Fixos (aluguel, softwares, contabilidade…)')>=0)n.nodeValue=v.replace('Fixos (aluguel, softwares, contabilidade…)','Fixos lançados (aluguel, softwares, contabilidade…)');
      else if(v.trim()==='Folha'&&n.parentNode&&n.parentNode.closest&&n.parentNode.closest('#fs_fluxo'))n.nodeValue=v.replace('Folha','Folha (títulos da folha fechada)')}
    /* cada número de Entradas/Saídas abre os registros dele */
    const tb=c.querySelector('#fs_fluxo');const nPast=T_(()=>tb.querySelectorAll('thead th[style*="opacity"]').length,0);
    const liga=(tr,lado)=>{if(!tr)return;[...tr.children].forEach((td,j)=>{if(j===0)return;const k=j-1;const passado=k<nPast;
      const js=passado?"V921.verPassado("+(nPast-k)+",'"+(lado==='ent'?'entrada':'saida')+"')":"V921.verSemana("+(k-nPast)+",'"+lado+"')";
      td.setAttribute('onclick','event.stopPropagation();'+js);td.setAttribute('title','ver os registros deste número');td.style.textDecoration='underline dotted';td.style.cursor='pointer'})};
    if(tb){liga([...tb.querySelectorAll('tbody tr')].find(tr=>/FS\.fxToggle\('ent'\)/.test(tr.getAttribute('onclick')||'')),'ent');
      liga([...tb.querySelectorAll('tbody tr')].find(tr=>/FS\.fxToggle\('sai'\)/.test(tr.getAttribute('onclick')||'')),'sai')}
    /* conferência + informação: logo depois da tabela */
    const card=tb&&tb.closest('.card');const box=document.createElement('template');box.innerHTML=cartaoConferencia()+cartaoInfo();
    if(card)card.after(box.content);else c.appendChild(box.content);
    return t.innerHTML},h)}
function arrumaGeral(h){if(typeof h!=='string')return h;
  return h.replace('saldo de hoje + a receber − a pagar − fixos semanais','saldo de hoje + títulos a receber − títulos a pagar (só registros)')
          .replace(/− custo fixo semanal R\$ [\d.,]+/,'(só registros, sem estimativa de custo fixo)')}
function envolve(){
  if(typeof SCREENS.fluxo==='function'&&!SCREENS.fluxo.__v921t){const _f=emCaixa(SCREENS.fluxo);
    const g=function(){ligaFixos();ligaSemanas();return CXrun(()=>arrumaFluxo(_f.apply(this,arguments)))};
    Object.keys(SCREENS.fluxo).forEach(k=>{try{g[k]=SCREENS.fluxo[k]}catch(e){}});g.__v921=1;g.__v921t=1;SCREENS.fluxo=g}
  if(typeof SCREENS.fhoje==='function'&&!SCREENS.fhoje.__v921t){const _h=emCaixa(SCREENS.fhoje);
    const g=function(){ligaFixos();ligaSemanas();return arrumaGeral(_h.apply(this,arguments))};
    Object.keys(SCREENS.fhoje).forEach(k=>{try{g[k]=SCREENS.fhoje[k]}catch(e){}});g.__v921=1;g.__v921t=1;SCREENS.fhoje=g}}
function CXrun(f){CX++;try{return f()}finally{CX--}}
envolve();setTimeout(()=>T_(envolve),1500);
})();
