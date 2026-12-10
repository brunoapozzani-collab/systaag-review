/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v905) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v248 (v905 da cópia de teste, 20/11/2026) · FINANCEIRO › SALDOS DAS CONTAS
   Cada conta do cadastro com o saldo inicial, o que entrou, o que saiu, as transferências e o saldo de hoje.
   Todo número abre os lançamentos daquela conta já filtrados.
   Diferente da cópia de teste: sem as colunas "Planilha da Thaís" e "Confere" (não há planilha carregada aqui) e sem a lista
   fixa de nomes de conta — as contas e os grupos vêm do cadastro (categoria: operacional · investimento · reservas). */
(function(){
'use strict';
if(window.__v905||typeof SCREENS==='undefined'||typeof S==='undefined')return; window.__v905=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const SIM={BRL:'R$',USD:'US$',EUR:'€'};
/* v248: aqui todo lançamento é gravado em R$ (conta em US$/€ guarda o valor na moeda + o câmbio do dia, e o Valor é em reais) — então toda conta soma em reais */
const moedaDe=()=>'BRL';
const moedaDaConta=n=>T_(()=>(S.db.contas.find(c=>c.nome===n)||{}).moeda,'')||'BRL';
const F=(v,m)=>(v<0?'−':'')+(SIM[m||'BRL'])+' '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
/* v248: os grupos saem do cadastro da conta (Base › Financeiro › Contas: categoria) — nenhuma lista de nomes escrita aqui */
const GRUPOS=[['Contas correntes',c=>(c.categoria||'operacional')==='operacional'],['Investimentos',c=>c.categoria==='investimento'],['Reservas e outras contas',c=>!['operacional','investimento'].includes(c.categoria||'operacional')]];
const hoje=()=>new Date().toISOString().slice(0,10);
function mov(conta){ const ls=T_(()=>FST.lancamentos,[]); const h=hoje(); const o={e:0,s:0,ti:0,to:0,ne:0,ns:0,nt:0};
  for(const l of ls){ if(!l||l.data>h)continue;
    if(l.tipo==='entrada'&&l.conta===conta){o.e+=+l.valor;o.ne++}
    else if(l.tipo==='saida'&&l.conta===conta){o.s+=+l.valor;o.ns++}
    else if(l.tipo==='transferencia'){ if(l.contaDestino===conta){o.ti+=+l.valor;o.nt++} else if(l.conta===conta){o.to+=+l.valor;o.nt++} } }
  Object.keys(o).forEach(k=>o[k]=r2(o[k])); return o; }
window.V905={ abrir(conta,tipo){ T_(()=>{ if(window.LX&&LX.f){ Object.keys(LX.f).forEach(k=>{ if(!['per','ini','fim'].includes(k))LX.f[k]=''; }); LX.f.conta=conta; LX.f.tipo=tipo||''; LX.f.per='tudo'; LX.f.ini=''; LX.f.fim=''; LX.lim=60; } }); location.hash='#/finlanc'; } };
const link=(txt,conta,tipo,cls)=>`<a href="javascript:void 0" class="${cls||''}" style="text-decoration:underline dotted;white-space:nowrap;color:inherit" onclick="V905.abrir('${__H(E(conta).replace(/'/g,"\\'"))}','${tipo||''}')">${txt}</a>`;
SCREENS.fsaldos=function(){
  const tot={BRL:{i:0,e:0,s:0,t:0,h:0},USD:{i:0,e:0,s:0,t:0,h:0},EUR:{i:0,e:0,s:0,t:0,h:0}};
  const linha=c=>{ const nome=c.nome, m=moedaDe(nome), x=mov(nome), ini=r2(+c.saldoInicial||0), tr=r2(x.ti-x.to), h=r2(ini+x.e-x.s+tr);
    const T=tot[m]||(tot[m]={i:0,e:0,s:0,t:0,h:0}); T.i+=ini;T.e+=x.e;T.s+=x.s;T.t+=tr;T.h+=h;
    return `<tr><td style="white-space:nowrap"><b>${E(nome)}</b>${moedaDaConta(nome)!=='BRL'?` <span class="chip" style="font-size:10.5px" title="conta em ${SIM[moedaDaConta(nome)]||moedaDaConta(nome)} — os valores aqui estão em reais, pelo câmbio de cada lançamento">${SIM[moedaDaConta(nome)]||moedaDaConta(nome)}</span>`:''}${c.pessoal?' <span class="chip" style="font-size:10.5px">pessoal</span>':''}</td>
      <td class="text-end">${F(ini,m)}</td><td class="text-end pos">${link('+ '+F(x.e,m).replace('−',''),nome,'entrada')}</td><td class="text-end neg">${link('− '+F(x.s,m).replace('−',''),nome,'saida')}</td><td class="text-end">${link((tr<0?'− ':'+ ')+F(Math.abs(tr),m),nome,'transferencia')}</td>
      <td class="text-end" style="font-weight:800">${link(F(h,m),nome,'')}</td></tr>`; };
  const cab=`<thead><tr><th>Conta</th><th class="text-end">Saldo inicial</th><th class="text-end">+ Entradas</th><th class="text-end">− Saídas</th><th class="text-end">± Transferências</th><th class="text-end">= Hoje</th></tr></thead>`;
  const contas=(S.db.contas||[]).filter(c=>c&&c.nome&&!c.tecnica&&!c.merged_into);
  const blocos=GRUPOS.map(([t,sel])=>{ const cs=contas.filter(sel); return cs.length?`<div class="card p-3 mb-3"><h6 class="mb-2">${t}</h6><div class="tblwrap"><table class="tbl table table-sm">${cab}<tbody>${cs.map(linha).join('')}</tbody></table></div></div>`:''; }).join('');
  const B=tot.BRL; Object.values(tot).forEach(T=>Object.keys(T).forEach(k=>T[k]=r2(T[k])));
  const big=(lb,v,cls)=>`<div class="col-6 col-lg"><div class="card p-3 h-100"><div class="sub" style="font-size:12px;font-weight:700;letter-spacing:.02em">${lb}</div><div style="font-size:24px;font-weight:800" class="${cls||''}">${v}</div></div></div>`;
  const ext=Object.keys(tot).filter(m=>m!=='BRL'&&contas.some(c=>moedaDe(c.nome)===m)).map(m=>`${SIM[m]||m}: saldo inicial ${F(tot[m].i,m)} → hoje <b>${F(tot[m].h,m)}</b>`).join(' · ');
  return head('Saldos das contas',`Cada conta: o saldo inicial, o que entrou, o que saiu, as transferências e quanto tem hoje (${hoje().split('-').reverse().join('/')}). Clique em qualquer número para ver os lançamentos daquela conta.`)+
  `<div class="row g-3 mb-3">${big('SALDO INICIAL',F(B.i))}${big('+ ENTRADAS',F(B.e),'pos')}${big('− SAÍDAS',F(-B.s),'neg')}${big('± TRANSFERÊNCIAS',F(B.t))}${big('= HOJE',F(B.h))}</div>
   <div class="card p-3 mb-3" style="font-size:14px">Total em reais: saldo inicial <b>${F(B.i)}</b> + entradas <b class="pos">${F(B.e)}</b> − saídas <b class="neg">${F(B.s)}</b> ${B.t<0?'−':'+'} transferências <b>${F(Math.abs(B.t))}</b> = <b>${F(B.h)}</b> hoje ${Math.abs(r2(B.i+B.e-B.s+B.t)-B.h)<0.01?'<span class="pos">✓ fecha</span>':'<span class="neg">✗</span>'}${ext?`<div class="sub mt-1">Contas em moeda estrangeira (fora do total em reais): ${ext}</div>`:''}${Math.abs(B.t)>=0.01?`<div class="sub mt-1">Transferências entre as contas da casa se anulam no total; o que sobra (${F(B.t)}) é transferência com só um dos lados lançado, ou entre uma conta em reais e uma em moeda estrangeira.</div>`:''}</div>`+(blocos||'<div class="card p-4 sub">Nenhuma conta cadastrada. As contas ficam em Financeiro › Cadastros › Contas bancárias.</div>');
};
/* recalcula o total em reais sem as contas em moeda estrangeira (o quadro mostra cada uma na sua moeda) */
T_(()=>{ LABEL.fsaldos='Saldos das contas'; SEC_OF.fsaldos='fin'; if(typeof OWNER==='object')OWNER.fsaldos=OWNER.fhoje||'fin'; });
T_(()=>{ if(typeof FS==='object'&&Array.isArray(FS.MENU)&&!FS.MENU.some(([k])=>k==='fsaldos')){ const i=FS.MENU.findIndex(([k])=>k==='fhoje'); FS.MENU.splice(i>=0?i+1:0,0,['fsaldos','Saldos das contas','bi-wallet2']); } });
T_(()=>{ if(typeof FS==='object'&&FS.REDIR)FS.REDIR.fsaldos=null; });
T_(()=>{ if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.fsaldos=['lancamentos','fin']; });
})();
