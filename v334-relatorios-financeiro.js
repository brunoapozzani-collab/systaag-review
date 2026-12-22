/* =====================================================================================================
   v334 · FINANCEIRO › RELATÓRIOS (Bruno, 17/12/2026)
   "Why don't I see the commission of the sales person or anyone who worked? … the reports we are looking for are:
    folha, comissão, RT, parcelas, impostos, a comprar (products), diárias, despesas and I am having a hard time finding this."

   O que estava errado (reproduzido vendendo no Modo treino e conferido na base real, só leitura):
     1. as telas Folha, Comissões e Impostos abriam com o quadro do que já foi PAGO: venda feita e comissão devida = R$ 0,00;
     2. venda confirmada antes de o consultor ter regra ficava SEM comissão para sempre — criar a regra depois não mudava nada,
        e "O que falta" passava a dizer "pronto";
     3. Impostos mostrava R$ 15.614,18 provisionados de 3 propostas de demonstração que não existem (pr1, pr2, pr6);
     4. a folha não podia ser fechada na base real: o selo do livro das horas lia a ordem dos campos, que a nuvem troca (index.html, emOrdem);
     5. o que falta comprar só aparecia no Estoque; as diárias dos técnicos não apareciam em nenhuma tela do Financeiro.

   O que esta camada faz:
     · #/frelat — uma tela com os 8 relatórios; cada um abre a sua lista (#/frelat/comissao, /rt, /folha …).
       Total = pago + em aberto + ainda por vir, sempre a soma das linhas da lista.
     · cada saída de dinheiro cai em UM relatório só (reporta()): nada conta duas vezes, nada some.
     · nenhum número é calculado aqui: comissão e RT = V123C.numeros · a comprar = Q.compute (o cartão A COMPRAR do Estoque) ·
       folha = títulos do fechamento (FFO) · impostos = guias e provisões do motor fiscal (FTX) · diárias = apontamentos ×
       custo da diária da Base · parcelas e despesas = títulos e Lançamentos.
     · "Calcular comissão": cria, para UMA venda, a participação que faltou, pelas regras de hoje (A.v334comissao).
     · tira as provisões de imposto de nota E proposta inexistentes, sem guia (cópia em .github/undo/).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v334relat)return;window.__v334relat=true;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const r2=v=>Math.round((+v||0)*100)/100;
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const N=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const dBR=d=>/^\d{4}-\d{2}-\d{2}/.test(String(d||''))?String(d).slice(0,10).split('-').reverse().join('/'):'';
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mLb=m=>MES[+m.slice(5,7)-1]+'/'+m.slice(0,4);
const hoje=()=>T(()=>today(),new Date().toISOString().slice(0,10));
const norm=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const prop=id=>id&&T(()=>get('propostas',id),null);
const obraN=id=>id?T(()=>get('obras',id).nome,''):'';
const cliN=id=>T(()=>cliente(id),'');
const uniP=p=>T(()=>FX1.unidadeDaProposta(p),'')||'';
const dono=()=>T(()=>FS.isOwner(),false)===true;
const CAT='Comissão / RT';
const fam=c=>String(c||'').trim().split('.')[0];
const FOLHA=['202','301','501','502','503','504'];

/* ───── qual relatório é dono de cada saída de dinheiro (um só) ───── */
function reporta(l){const c=String(l.cdc||'').trim(),f=fam(c);
  if(l.imposto===true||f==='102')return 'impostos';
  if(l.categoria===CAT||f==='203')return (l.sub==='rt'||l.papel==='rt'||c==='203.1')?'rt':'comissao';
  if(l.ffo_term||l.origem==='folha'||FOLHA.includes(f))return 'folha';
  if(l.origem==='pedido'||c==='201.1'||c==='201.9')return 'comprar';
  return 'despesas'}
/* títulos a pagar + lançamentos de saída que não vieram de um título (o título pago aparece nos Lançamentos como erp:<id>) */
function saidas(){const tit=(S.db.lancamentos||[]).filter(l=>l&&(l.tipo==='pagar'||l.tipo==='folha_part')).map(l=>({l,id:l.id,rep:reporta(l),v:r2((+l.valor||0)-(Array.isArray(l.partes)&&Math.abs((+l.valor||0)-(+l.partes_de||0))<.01?l.partes.reduce((a,x)=>a+x.valor,0):0))/* v367: a comissão dentro do salário está no relatório Comissões */,pago:!!l.pago_em,d:l.pago_em||l.vencimento||'',quem:l.quem||l.pessoa||'',oque:l.descricao||l.categoria||''}));
  const lan=(T(()=>FST.lancamentos,[])||[]).filter(l=>l&&l.tipo==='saida'&&String(l.id).indexOf('erp:')!==0).map(l=>({l,id:l.id,rep:reporta(l),v:r2(l.valor),pago:true,d:l.data||'',quem:l.favorecido||'',oque:l.descricao||''}));
  return tit.concat(lan)}
const linhaDe=x=>({d:x.d,quem:x.quem||'—',oque:x.oque,uni:x.l.unidade||'',ob:obraN(x.l.obra_id),p:x.pago?x.v:0,a:x.pago?0:x.v,f:0,href:x.pago?'#/finlanc':'#/pagrec/pagar',lid:x.id});

/* ───── vendas sem a comissão do consultor ───── */
function semComissao(){const out=[];(S.db.propostas||[]).forEach(p=>{if(!p||!p.fin||!p.fin.confirmada||p.fin.historico||p.demo||p.estado==='perdida'||p.estado==='cancelada')return;
  const partes=(p.fin.participantes||[]).filter(x=>x.papel!=='rt');const tem=f=>partes.some(x=>x.nome===f.nome||(x.pessoa_id&&x.pessoa_id===f.id));
  const r=T(()=>V290.pctsDa(p),{out:{},sellers:[]});const un=uniP(p)||'TAAG';
  const nomes=(p.consultores||[]).map(c=>typeof c==='object'&&c?(c.nome||c.id):c).filter(Boolean);
  if(!nomes.length&&!partes.length){out.push({p,nome:'Sem consultor',tipo:'consultor',txt:'a venda não diz quem vendeu'});return}
  nomes.forEach(n=>{const f=T(()=>V290.pessoaDe(n),null);
    if(!f){if(!partes.some(x=>norm(x.nome)===norm(n)))out.push({p,nome:n,tipo:'pessoa',txt:'não está em Base › Pessoas'});return}
    if(tem(f))return;
    if(r.out[f.id]){if(T(()=>V290.partsNovas(p),[]).some(x=>x.pessoa_id===f.id))out.push({p,nome:f.nome,f,tipo:'calcular',txt:'a regra foi criada depois da venda'});return}
    out.push({p,nome:f.nome,f,tipo:'regra',txt:'sem regra de comissão para '+un})});
  /* v336: gestor, sócio, gerente… com regra que vale para esta venda e que não está nela */
  const fora=T(()=>V290.partsNovas(p),[]).filter(x=>!partes.some(y=>y.nome===x.nome||(y.pessoa_id&&y.pessoa_id===x.pessoa_id))&&!out.some(o=>o.p===p&&o.f&&o.f.id===x.pessoa_id));
  if(fora.length)out.push({p,nome:fora.map(x=>x.nome).join(', '),n:fora.length,tipo:'calcular',txt:(fora.length>1?fora.length+' pessoas têm regra':'tem regra')+' que vale para esta venda e não está'+(fora.length>1?'ão':'')+' nela'})});
  return out}

/* ───── os 8 relatórios: cada um devolve linhas {d,quem,oque,uni,ob,p,a,f,href,falta,acao} ───── */
const DEF={
 folha:{t:'Folha',ic:'bi-person-badge',c:['Pago','A pagar',''],data:'Vencimento',vazio:'Nenhum título de folha. Eles nascem quando o mês é fechado em Folha.',dono:'#/fcontas/folha',donoT:'Abrir a Folha'},
 comissao:{t:'Comissões',ic:'bi-award',c:['Pago','A pagar agora','Espera o cliente pagar'],data:'Venda',vazio:'Nenhuma venda confirmada ainda. A comissão nasce no Vendido, pela regra de cada pessoa.',dono:'#/fcontas/comissoes',donoT:'Abrir Comissões'},
 rt:{t:'RT',ic:'bi-people',c:['Pago','A pagar agora','Espera o cliente pagar'],data:'Venda',vazio:'Nenhuma venda confirmada com RT. A RT nasce no Vendido, pelo parceiro ligado à proposta.',dono:'#/fcontas/comissoes/indicadores',donoT:'Abrir Indicadores (RT)'},
 parcelas:{t:'Parcelas dos clientes',ic:'bi-calendar-check',c:['Recebido','Vencido','A vencer'],data:'Vencimento',vazio:'Nenhuma parcela. Elas nascem no Vendido, pelo plano do Fechamento.',dono:'#/pagrec/receber',donoT:'Abrir A receber',entra:true},
 impostos:{t:'Impostos',ic:'bi-percent',c:['Pago','Guia a pagar','Provisionado, sem guia'],data:'Data',vazio:'Nenhum imposto. Ele nasce quando a nota fiscal da venda é emitida.',dono:'#/impostos',donoT:'Abrir Impostos'},
 comprar:{t:'A comprar (produtos)',ic:'bi-cart',c:['Pago','Comprado, a pagar','Falta comprar'],data:'Data',vazio:'Nada a comprar: nenhuma venda pede produto que o estoque não tenha.',dono:'#/cotacoes',donoT:'Abrir Cotações'},
 diarias:{t:'Diárias',ic:'bi-tools',c:['Feitas','','Previstas, ainda não feitas'],data:'Dia',vazio:'Nenhuma diária. Elas nascem quando o dia do técnico é apontado na obra, em Operação.',dono:'#/obras',donoT:'Abrir Obras',custo:true},
 despesas:{t:'Despesas',ic:'bi-receipt',c:['Pago','A pagar','Esperando aprovação'],data:'Data',vazio:'Nenhuma despesa. Entram aqui as contas lançadas no Financeiro e os gastos de obra (Uber, hotel, alimentação).',dono:'#/pagrec/pagar',donoT:'Abrir A pagar'}};
const ORD=['comissao','rt','folha','diarias','parcelas','comprar','impostos','despesas'];
const DADOS={
 folha(X){if(T(()=>FFO.podeVer(),false)!==true)return {restrito:true,rows:[]};
   const rows=X.filter(x=>x.rep==='folha').map(x=>Object.assign(linhaDe(x),{quem:x.l.ffo_label||x.quem||'Folha',oque:x.l.ffo_ym?'folha de '+mLb(x.l.ffo_ym):x.oque,href:x.l.ffo_ym?'#/ffolha/'+x.l.ffo_ym:'#/finlanc'}));
   const ym=hoje().slice(0,7);const falta=T(()=>FFO.fechamento(ym),null)?[]:[{d:'',quem:'Folha de '+mLb(ym),oque:'o mês ainda não foi fechado: os salários não viraram conta a pagar',falta:'fechar o mês',acao:'<a class="btn-soft" href="#/fcontas/folha">Fechar a folha</a>'}];
   const at=(S.db.pessoas||[]).filter(p=>p&&!p.desligado),fora=at.filter(p=>!(S.db.folha||[]).some(f=>f&&(f.nome===p.nome||f.pessoa_id===p.id||f.id===p.id)));
   if(fora.length)falta.push({d:'',quem:N(fora.length)+' de '+N(at.length)+' pessoas ativas fora da folha',oque:fora.slice(0,6).map(p=>p.nome).join(', ')+(fora.length>6?' e mais '+N(fora.length-6):''),falta:'fora da folha',acao:'<a class="btn-soft" href="#/rh/pessoas">Abrir RH › Pessoas</a>'});
   return {rows,falta}},
 comissao(X){return partes(X,false)}, rt(X){return partes(X,true)},
 parcelas(){const h=hoje();
   /* a ponte com as vendas: o que o cliente paga a mais no cartão não é venda */
   let venda=0,dif=0;const quais=[];T(()=>FN.vendidas(),[]).forEach(p=>{const ts=(S.db.lancamentos||[]).filter(l=>l&&l.tipo==='receber'&&l.origem_id===p.id);if(!ts.length)return;const t=r2(T(()=>V123C.totVenda(p),0)),d=r2(ts.reduce((a,l)=>a+(+l.valor||0),0)-t);venda+=t;if(Math.abs(d)>0.05){dif+=d;quais.push(p.numero+(ts.some(l=>/cart[ãa]o/i.test(l.categoria||''))?' (acréscimo do cartão)':''))}});
   const nota=quais.length?'Vendas '+R(venda)+(dif>=0?' + ':' − ')+R(Math.abs(dif))+' nas parcelas da proposta '+E(quais.join(', '))+' = '+R(r2(venda+dif))+'.':'';
   return {nota,rows:(S.db.lancamentos||[]).filter(l=>l&&l.tipo==='receber').map(l=>{const v=r2(l.valor),pg=!!l.pago_em,vc=!pg&&String(l.vencimento||'')<h;return {d:l.vencimento||l.pago_em||'',quem:l.quem||cliN(l.origem_id)||'—',oque:(l.descricao||l.categoria||'')+(pg?' · recebido '+dBR(l.pago_em):''),uni:l.unidade||'',ob:obraN(l.obra_id),p:pg?v:0,a:vc?v:0,f:!pg&&!vc?v:0,href:l.origem==='proposta'&&prop(l.origem_id)?'#/editor/'+l.origem_id:'#/pagrec/receber',lid:l.id}})}},
 impostos(X){const rows=X.filter(x=>x.rep==='impostos').map(linhaDe);
   T(()=>FTX.store().provisoes,[]).filter(p=>!p.guia_id).forEach(p=>rows.push({d:p.comp_data||(p.comp?p.comp+'-01':''),quem:p.tributo,oque:[p.nf,prop(p.proposta_id)?'proposta '+prop(p.proposta_id).numero:''].filter(Boolean).join(' · '),uni:uniP(prop(p.proposta_id)),ob:obraN((prop(p.proposta_id)||{}).obra_id),p:0,a:0,f:r2(p.valor),href:'#/impostos'}));
   return {rows}},
 comprar(X){const rows=X.filter(x=>x.rep==='comprar').map(linhaDe);const by={};
   T(()=>Q.compute().rows,[]).forEach(r=>{if(!(+r.falta>0))return;const g=by[r.pid]=by[r.pid]||{un:0,prs:new Set(),uni:new Set()};g.un+=+r.falta;const p=prop(r.pr);g.prs.add((p&&p.numero)||r.pr);if(p)g.uni.add(uniP(p))});
   let un=0,sem=0;Object.keys(by).forEach(pid=>{const g=by[pid],q=T(()=>get('produtos',pid),null)||{};un+=g.un;const c=+q.custo||0;if(!c)sem++;const ps=[...g.prs];
     rows.push({d:'',quem:[q.marca,q.nome||pid].filter(Boolean).join(' · '),oque:N(g.un)+' '+(T(()=>isMedido(pid),false)?'m':'un.')+' · '+(ps.length===1?'proposta '+ps[0]:ps.length+' propostas: '+ps.slice(0,4).join(', ')+(ps.length>4?'…':''))+(c?'':' · sem custo no catálogo'),uni:[...g.uni].filter(Boolean).join(', '),ob:'',p:0,a:0,f:r2(g.un*c),f0:g.un*c,href:'#/produto/'+pid,semCusto:!c})});
   /* o total é arredondado uma vez, como no cartão do Estoque */
   return {rows,nota:un?'<a href="#/cotacoes"><b>'+N(un)+'</b> a comprar por obra</a>, ao custo de catálogo: o mesmo número do cartão A COMPRAR em <a href="#/epainel">Estoque › Painel Geral</a>.'+(sem?' <b data-v138f="1">'+N(sem)+'</b> produto'+(sem>1?'s':'')+' sem custo no catálogo soma'+(sem>1?'m':'')+' R$ 0,00.':''):''}},
 diarias(){const c=T(()=>PF().custoDiaria,{})||{},lb=k=>T(()=>RATE[k].lb,k),rows=[],feito={};
   (S.db.apontamentos||[]).forEach(a=>{const n=+a.dias||0;if(!(n>0))return;const o=T(()=>get('obras',a.obra_id),null);const k=a.obra_id+'|'+a.disc;feito[k]=(feito[k]||0)+n;
     rows.push({d:a.data,quem:a.tecnico||'—',oque:N(n)+(n===1?' diária':' diárias')+' · '+lb(a.disc),uni:a.unidade||T(()=>FX1.unidadeDaObra(o),'')||'',ob:(o&&o.nome)||'',p:r2(n*(+c[a.disc]||0)),a:0,f:0,href:'#/obras/'+a.obra_id,dias:n})});
   (S.db.obras||[]).forEach(o=>{const ps=T(()=>FN.vendidas(),[]).filter(p=>p.obra_id===o.id&&!p.fin.historico);const real=T(()=>FN.diasReal(o),{});
     ['projeto','estrutural','instalacao','programacao'].forEach(k=>{const r=+real[k]||0,ap=feito[o.id+'|'+k]||0,sem=r2(r-ap);
       if(sem>0.001)rows.push({d:'',quem:'Técnico não informado',oque:N(sem)+' diária(s) · '+lb(k),uni:T(()=>FX1.unidadeDaObra(o),'')||'',ob:o.nome,p:r2(sem*(+c[k]||0)),a:0,f:0,href:'#/obras/'+o.id,dias:sem});
       const pl=ps.reduce((a,p)=>a+(+T(()=>M.dias(p)[k],0)||0),0),res=r2(pl-Math.max(r,ap));
       if(res>0.001)rows.push({d:'',quem:'Ainda por fazer',oque:N(res)+' de '+N(pl)+' diária(s) da proposta · '+lb(k),uni:T(()=>FX1.unidadeDaObra(o),'')||'',ob:o.nome,p:0,a:0,f:r2(res*(+c[k]||0)),href:'#/obras/'+o.id})})});
   /* sistema vendido sem nenhum dia de trabalho na proposta: a obra vai ter diárias que a venda não previu */
   const falta=T(()=>FN.vendidas(),[]).filter(p=>!p.fin.historico&&['TAAG','Acústica'].includes(uniP(p))&&!(['projeto','estrutural','instalacao','programacao'].some(k=>+T(()=>M.dias(p)[k],0)>0))).map(p=>({d:p.fin.confirmada_em||'',quem:'Proposta '+p.numero,oque:cliN(p.id)+' · vendida sem nenhuma diária na proposta',uni:uniP(p),falta:'sem diárias',acao:`<a class="btn-soft" href="#/editor/${E(p.id)}">Abrir a proposta</a>`}));
   return {rows,falta,nota:'Cada diária × o custo da diária em Base › Serviços e diárias. É o custo do dia na obra, não um pagamento: quem trabalhou recebe pela Folha.'}},
 despesas(X){const rows=X.filter(x=>x.rep==='despesas').map(linhaDe);
   T(()=>S.db.fin.despAprov,[]).filter(x=>x&&(x.status==='gestor'||x.status==='financeiro')).forEach(x=>rows.push({d:T(()=>x.lanc.data,'')||x.em,quem:T(()=>x.lanc.favorecido,'')||x.por||'—',oque:x.descricao+' · '+(x.status==='gestor'?'1º o gestor aprova':'falta o Financeiro conferir'),uni:T(()=>x.lanc.unidade,'')||'',ob:obraN(x.obra_id),p:0,a:0,f:r2(x.valor),href:'#/pagrec/pagar'}));
   return {rows}}};
function partes(X,rt){const rows=[],usados=new Set();
  T(()=>FN.vendidas(),[]).forEach(p=>((p.fin&&p.fin.participantes)||[]).forEach(x=>{if((x.papel==='rt')!==rt)return;const n=T(()=>V123C.numeros(p,x),null);if(!n)return;
    const rs=T(()=>V123C.recs(p,x),[]);rs.forEach(l=>usados.add(l.id));const ret=rs.some(l=>l.retido&&!l.pago_em);const cob=r2(rs.reduce((a,l)=>a+(+l.coberta_salario||0),0));/* v367: comissão coberta pelo salário não saiu do caixa */const tot=Math.max(n.T,n.gerado);
    rows.push({d:p.fin.confirmada_em||p.fin.chegou_em||'',quem:x.nome,oque:'proposta '+p.numero+' · '+cliN(p.id)+' · '+(x.detalhe||N(x.pct)+'%')+(ret?' · retida: margem abaixo de 30%':'')+(cob?' · '+R(cob)+' coberta pelo salário fixo':''),uni:uniP(p),ob:obraN(p.obra_id),p:r2(n.pago-cob),a:r2(n.gerado-n.pago),f:r2(tot-n.gerado),href:'#/editor/'+p.id})}));
  X.filter(x=>x.rep===(rt?'rt':'comissao')&&!usados.has(x.id)).forEach(x=>rows.push(linhaDe(x)));
  let falta=[];
  if(!rt)falta=semComissao().map(m=>({d:T(()=>m.p.fin.confirmada_em,''),quem:m.nome,oque:'proposta '+m.p.numero+' · '+cliN(m.p.id)+' · '+m.txt,uni:uniP(m.p),falta:'sem comissão',acao:m.tipo==='calcular'?`<button type="button" class="btn-apple" onclick="run(()=>A.v334comissao('${E(m.p.id)}'),'Comissão calculada')">Calcular comissão</button>`:m.tipo==='regra'?`<button type="button" class="btn-soft" onclick="V334.regra('${E(m.f.id)}')">Definir a regra</button>`:m.tipo==='pessoa'?'<a class="btn-soft" href="#/dbpessoas">Abrir Pessoas</a>':`<a class="btn-soft" href="#/editor/${E(m.p.id)}">Abrir a proposta</a>`}));
  else falta=T(()=>FN.vendidas(),[]).filter(p=>!p.fin.historico&&+p.rt>0&&!((p.fin.participantes||[]).some(x=>x.papel==='rt'))).map(p=>({d:p.fin.confirmada_em||'',quem:'Sem parceiro',oque:'proposta '+p.numero+' · '+cliN(p.id)+' · tem RT de '+N(p.rt)+'% e não diz quem recebe',uni:uniP(p),falta:'sem RT',acao:`<a class="btn-soft" href="#/editor/${E(p.id)}">Abrir a proposta</a>`}));
  return {rows,falta,vendas:rt?0:new Set(semComissao().map(m=>m.p.id)).size}}
function dados(k,X){const r=DADOS[k](X||saidas());r.falta=r.falta||[];return r}
const total=rows=>{const s=k=>r2(rows.reduce((a,x)=>a+(k==='f'&&x.f0!=null?x.f0:+x[k]||0),0));const p=s('p'),a=s('a'),f=s('f');return {p,a,f,t:r2(p+a+f)}};

/* ───── "Calcular comissão": uma venda por vez, só o que faltou ───── */
if(typeof A==='object')A.v334comissao=function(pr){const Err=m=>{try{return new RuleError(m)}catch(e){return new Error(m)}};
  if(!dono())throw Err('Só o Financeiro e a gestão calculam a comissão de uma venda feita.');
  const p=prop(pr);if(!p||!p.fin||!p.fin.confirmada)throw Err('Esta venda ainda não foi confirmada.');if(p.fin.historico)throw Err('Venda histórica: a comissão dela não é calculada aqui.');
  const tem=p.fin.participantes||[];
  /* entra quem tem regra que vale para esta venda e ainda não está nela; quem já está não é tocado */
  const novos=V290.partsNovas(p).filter(x=>!tem.some(y=>y.papel!=='rt'&&(y.nome===x.nome||(y.pessoa_id&&y.pessoa_id===x.pessoa_id))));
  if(!novos.length)throw Err('Nenhuma regra de comissão vale para esta venda. Defina em Pessoas › RH › Remuneração e comissão.');
  p.fin.participantes=tem.concat(novos);novos.forEach(x=>{x.v334='calculada depois da venda';V123C.sync(p,x,'calculada depois da venda')});
  T(()=>V317RT.carimba());put('propostas',p,'comissão calculada depois da venda: '+novos.map(x=>x.nome).join(', '));return novos.length};

/* ───── quem ganha comissão: vendedores, gerentes, gestores e diretores (pelo cargo) + todo mundo que vende ou tem regra. Quem não tem regra aparece dizendo isso ───── */
function pessoas(rows){const P=(S.db.pessoas||[]).filter(p=>p&&!p.desligado);const ids=new Set();
  P.forEach(p=>{if((p.com_regras||[]).length||/^(s[óo]ci|diret|gest|geren|vend)/i.test(p.cargo||''))ids.add(p.id)});
  (S.db.usuarios||[]).filter(u=>u&&u.ativo!==false&&u.perfil==='comercial').forEach(u=>{const f=P.find(p=>p.id===u.pessoa_id)||T(()=>V290.pessoaDe(u.nome),null);if(f&&!f.desligado)ids.add(f.id)});
  T(()=>FN.vendidas(),[]).forEach(p=>(p.consultores||[]).forEach(c=>{const f=T(()=>V290.pessoaDe(c),null);if(f&&!f.desligado)ids.add(f.id)}));
  const UN={taag:'TAAG',focal:'Focal',acu:'Acústica',pv:'Pós-venda'};
  return P.filter(p=>ids.has(p.id)).map(f=>{const rs=f.com_regras||[];const us=Object.keys(UN).filter(u=>rs.some(r=>r.un===u));
    const vs=T(()=>FN.vendidas(),[]).filter(p=>(p.consultores||[]).some(c=>T(()=>V290.pessoaDe(c),null)===f)).length;
    return {f,regra:us.map(u=>UN[u]+': '+['serv','equip','toda'].map(pt=>{const q=rs.filter(r=>r.un===u&&(r.parte||'toda')===pt);return q.length?({serv:'serviço ',equip:'equip. ',toda:''})[pt]+q.map(r=>N(r.pct)+'%'+(r.de==='all'?' (todas as vendas)':r.de==='own'?'':' (equipe)')).join(' + '):''}).filter(Boolean).join(', ')).join(' · '),vs,v:r2(rows.filter(x=>x.quem===f.nome).reduce((a,x)=>a+x.p+x.a+x.f,0))}})
    .sort((a,b)=>(a.regra?1:0)-(b.regra?1:0)||b.vs-a.vs||a.f.nome.localeCompare(b.f.nome,'pt'))}
function cartaoPessoas(rows){const L=pessoas(rows);if(!L.length)return '';const sem=L.filter(x=>!x.regra).length;
  return `<div class="card p-3 mb-3" id="v334-pessoas" data-n="${L.length}" data-sem="${sem}"><div class="d-flex flex-wrap justify-content-between align-items-center gap-2"><h2 class="v334-h">Quem ganha comissão</h2><span class="sub">${N(L.length)} ${L.length===1?'pessoa':'pessoas'} = ${N(L.length-sem)} com regra + ${N(sem)} sem regra</span></div><div class="tblwrap"><table class="tbl"><thead><tr><th>Pessoa</th><th>Regra (% da margem)</th><th class="text-end">Vendas próprias</th><th class="text-end">Comissão</th><th></th></tr></thead><tbody>${L.map(x=>`<tr><td><b>${E(x.f.nome)}</b></td><td>${x.regra?E(x.regra):`<span class="chip ${x.vs?'bad':'warn'}">${x.vs?'Falta a regra, e já vendeu':'Falta a regra'}</span>`}</td><td class="text-end">${N(x.vs)}</td><td class="text-end text-nowrap">${x.regra?R(x.v):'—'}</td><td class="text-end"><button type="button" class="btn-soft" onclick="V334.regra('${E(x.f.id)}')">${x.regra?'Mudar':'Definir'}</button></td></tr>`).join('')}</tbody></table></div></div>`}

/* ───── tela ───── */
const F={uni:'',mes:'',q:'',b:''};   /* b = qual número da soma foi clicado: a lista mostra só as linhas dele */
window.V334={pessoas,regra(id){T(()=>V290H.editar(id));location.hash='#/rh/comissoes'},reporta,saidas,dados,total,semComissao,DEF,ORD,set(k,v){F[k]=v;T(()=>renderMain())},limpa(){F.uni=F.mes=F.q=F.b='';T(()=>renderMain())}};
const treino=()=>window.__TREINO?`<div class="card p-3 mb-3" id="v334-treino" style="border-left:4px solid #b45309"><div class="d-flex flex-wrap justify-content-between align-items-center gap-2"><div><b>Você está no Modo treino</b><div class="sub">Estes números são só do que você fez no treino. Os da empresa aparecem ao sair; o treino fica guardado.</div></div><button type="button" class="btn-soft" onclick="V148.sair()">Ver os números da empresa</button></div></div>`:'';
const falta=n=>n?`<span class="chip bad">${N(n)} para resolver</span>`:'';
function inicio(){const X=saidas();
  const cards=ORD.map(k=>{const D=DEF[k],r=dados(k,X);
    if(r.restrito)return `<div class="col-md-6 col-xl-3"><div class="card p-3 h-100"><h2 class="v334-t"><i class="bi ${D.ic}" aria-hidden="true"></i>${D.t}</h2><div class="sub">Visível só para quem tem acesso aos salários.</div></div></div>`;
    const t=total(r.rows);const ls=[[0,'p'],[1,'a'],[2,'f']].filter(([i])=>D.c[i]).map(([i,b])=>`<div class="v334-l"><span>${D.c[i]}</span><span>${R(t[b])}</span></div>`).join('');
    return `<div class="col-md-6 col-xl-3"><a class="card p-3 h-100 v334-c" href="#/frelat/${k}" data-rel="${k}" data-total="${t.t}"><h2 class="v334-t"><i class="bi ${D.ic}" aria-hidden="true"></i>${D.t}</h2><div class="v334-n">${R(t.t)}</div>${ls}<div class="mt-2">${k==='comissao'&&r.falta.length?`<span class="chip bad">${N(r.vendas)} venda${r.vendas===1?'':'s'} sem comissão completa</span>`:falta(r.falta.length)}</div></a></div>`});
  return head('Relatórios','Escolha um relatório. O número grande é o total; as linhas abaixo somam esse total.')+treino()+`<div class="row g-3" id="v334-inicio">${cards.join('')}</div>`}
function relatorio(k){const D=DEF[k],r=dados(k);
  const top=head(D.t,'',`<a class="btn-soft" href="#/frelat">Todos os relatórios</a><a class="btn-soft" href="${D.dono}">${D.donoT}</a>`)+treino();
  if(r.restrito)return top+'<div class="card p-3">A folha é visível só para quem tem acesso aos salários.</div>';
  const meses=[...new Set(r.rows.map(x=>String(x.d||'').slice(0,7)).filter(m=>/^\d{4}-\d{2}$/.test(m)))].sort().reverse();if(F.mes&&F.mes!=='sem'&&!meses.includes(F.mes))F.mes='';
  const unis=['TAAG','Acústica','Focal','Pós-venda'];const q=norm(F.q);
  const passa=x=>(!F.uni||String(x.uni||'').split(', ').includes(F.uni)||(F.uni==='Adm'&&!unis.some(u=>String(x.uni||'').split(', ').includes(u))))&&(!q||norm([x.quem,x.oque,x.ob].join(' ')).includes(q));
  const todas=r.rows.filter(x=>passa(x)&&(!F.mes||(F.mes==='sem'?!x.d:String(x.d||'').slice(0,7)===F.mes))).sort((a,b)=>k==='comprar'?b.f-a.f:(a.d?0:1)-(b.d?0:1)||(k==='parcelas'?1:-1)*String(a.d).localeCompare(String(b.d)));
  const rows=F.b?todas.filter(x=>x[F.b]):todas;const fl=r.falta.filter(passa);const t=total(todas);const filtrado=F.uni||F.mes||F.q||F.b;
  const cols=[[0,'p'],[1,'a'],[2,'f']].filter(([i])=>D.c[i]);
  const num=(b,lb,v,cl)=>`<button type="button" class="v334-b${F.b===b?' on':''}" aria-pressed="${F.b===b}" title="Mostrar na lista só as linhas deste número" onclick="V334.set('b','${b}')"><span class="sub">${lb}</span><span class="${cl}">${R(v)}</span></button>`;
  const soma=`<div class="card p-3 mb-3" id="v334-soma" data-t="${t.t}"><div class="v334-s">${num('',D.custo?'Custo total':D.entra?'Total das parcelas':'Total',t.t,'v334-n')}${cols.map(([i,b],j)=>`<span class="v334-o" aria-hidden="true">${j?'+':'='}</span>${num(b,D.c[i],t[b],'v334-m')}`).join('')}</div>${r.nota?`<div class="sub mt-2">${r.nota}</div>`:''}</div>`;
  const faltam=fl.length?`<div class="card p-3 mb-3" id="v334-falta" style="border-left:4px solid #b42318"><h2 class="v334-h">${N(fl.length)} para resolver</h2>${fl.map(x=>`<div class="v334-f"><div><b>${E(x.quem)}</b><div class="sub">${E(x.oque)}</div></div>${x.acao||''}</div>`).join('')}</div>`:'';
  const sel=(id,lb,v,ops)=>`<select class="form-select form-select-sm" style="width:auto" aria-label="${lb}" onchange="V334.set('${id}',this.value)">${ops.map(([a,b])=>`<option value="${a}" ${v===a?'selected':''}>${b}</option>`).join('')}</select>`;
  const barra=`<div class="d-flex flex-wrap gap-2 align-items-center mb-2">${sel('mes','Mês',F.mes,[['','Todos os meses']].concat(meses.map(m=>[m,mLb(m)]),r.rows.some(x=>!x.d)&&meses.length?[['sem','Sem data']]:[]))}${sel('uni','Unidade',F.uni,[['','Todas as unidades']].concat(unis.map(u=>[u,u]),[['Adm','Administração']]))}<input class="form-control form-control-sm" style="max-width:240px" aria-label="Buscar no relatório" placeholder="Buscar nome, proposta, obra…" value="${E(F.q)}" onchange="V334.set('q',this.value)">${filtrado?'<button type="button" class="btn-soft" onclick="V334.limpa()">Limpar filtros</button>':''}<span class="sub ms-auto">Mostrando ${N(rows.length)} de ${N(r.rows.length)}</span></div>`;
  const tl=total(rows);const tb=rows.length?`<div class="card"><div class="tblwrap"><table class="tbl" id="v334-lista"><thead><tr><th>${D.data}</th><th>${k==='comprar'?'Produto / fornecedor':D.entra?'Cliente':'Quem'}</th><th>O quê</th><th>Obra</th><th>Unidade</th>${cols.map(([i])=>`<th class="text-end">${D.c[i]}</th>`).join('')}<th class="text-end">Total</th></tr></thead><tbody>${rows.map(x=>`<tr class="rowlink" onclick="location.hash='${E(x.href)}'"><td class="text-nowrap">${dBR(x.d)||'—'}</td><td><a href="${E(x.href)}" onclick="event.stopPropagation()"><b>${E(x.quem)}</b></a></td><td>${E(x.oque)}</td><td>${E(x.ob||'—')}</td><td>${E(x.uni||'—')}</td>${cols.map(([,b])=>`<td class="text-end text-nowrap">${x[b]?R(x[b]):'—'}</td>`).join('')}<td class="text-end text-nowrap"><b>${R(x.p+x.a+x.f)}</b></td></tr>`).join('')}</tbody><tfoot><tr><th colspan="5">Total da lista</th>${cols.map(([,b])=>`<th class="text-end text-nowrap">${R(tl[b])}</th>`).join('')}<th class="text-end text-nowrap">${R(tl.t)}</th></tr></tfoot></table></div></div>`
    :filtrado&&r.rows.length?'<div class="card p-4"><b>Nada com esses filtros.</b></div>':r.falta.length?''/* há o que resolver: o cartão acima já diz por quê; "nenhuma venda" seria mentira */:`<div class="card p-4"><b>${D.vazio}</b></div>`;
  return top+soma+faltam+(k==='comissao'&&dono()?cartaoPessoas(r.rows):'')+(r.rows.length?barra:'')+tb}
SCREENS.frelat=function(arg){const k=String(arg||'').split(/[/?]/)[0];return DEF[k]?relatorio(k):inicio()};
T(()=>{LABEL.frelat='Relatórios';SEC_OF.frelat='fin';if(typeof OWNER==='object')OWNER.frelat=OWNER.fhoje||'fin';
  if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.frelat=['lancamentos','fin','propostas','pedidos','obras','pessoas','unidades'];
  if(typeof FS==='object'&&Array.isArray(FS.MENU)&&!FS.MENU.some(m=>m[0]==='frelat'))FS.MENU.unshift(['frelat','Relatórios','bi-file-earmark-bar-graph'])});
window.addEventListener('hashchange',()=>{const k=(location.hash.match(/^#\/frelat\/(\w+)/)||[])[1]||'';if(k!==window.__v334k){window.__v334k=k;F.uni=F.mes=F.q=F.b=''}},true);
{const st=document.createElement('style');st.textContent='.v334-c{display:block;color:inherit;text-decoration:none}.v334-c:hover,.v334-c:focus-visible{outline:2px solid #0b5ed7;color:inherit}.v334-t{font-size:15px;font-weight:700;margin:0 0 6px;display:flex;gap:8px;align-items:center}.v334-h{font-size:15px;font-weight:700;margin:0 0 4px}.v334-n{font-size:22px;font-weight:800;line-height:1.2;white-space:nowrap;margin-bottom:6px}.v334-m{font-size:17px;font-weight:700;white-space:nowrap}.v334-b{border:0;background:none;color:inherit;text-align:left;padding:4px 8px;margin:-4px -8px;border-radius:10px;display:flex;flex-direction:column;cursor:pointer}.v334-b:hover,.v334-b:focus-visible{background:rgba(127,127,127,.12)}.v334-b.on{box-shadow:inset 0 -2px 0 #0b5ed7;border-radius:10px 10px 0 0}.v334-b .v334-n{margin:0}.v334-l{display:flex;justify-content:space-between;gap:10px;font-size:13px;padding:3px 0}.v334-l span:last-child{white-space:nowrap}.v334-s{display:flex;flex-wrap:wrap;gap:8px 18px;align-items:flex-end}.v334-o{font-size:18px;padding-bottom:2px}.v334-f{display:flex;justify-content:space-between;align-items:center;gap:12px;flex-wrap:wrap;padding:8px 0;border-top:1px solid rgba(127,127,127,.2)}@media(max-width:640px){.v334-o{display:none}.v334-s{gap:10px 22px}}';document.head.appendChild(st)}

/* ───── Comissões, Folha e Impostos: antes do quadro do que foi PAGO, quanto é devido (o mesmo número do relatório) ───── */
function ponte(ks){const X=saidas();return `<div class="card p-3 mb-3 v334-ponte">${ks.map(k=>{const D=DEF[k],r=dados(k,X);if(r.restrito)return '';const t=total(r.rows);
  return `<div class="v334-f" style="border:0;padding:3px 0"><div><b>${D.t}: ${R(t.t)}</b> <span class="sub">= ${[[0,'p'],[1,'a'],[2,'f']].filter(([i])=>D.c[i]).map(([i,b])=>D.c[i].toLowerCase()+' '+R(t[b])).join(' + ')}</span> ${falta(r.falta.length)}</div><a class="btn-soft" href="#/frelat/${k}">Ver um por um</a></div>`}).join('')}</div>`}
const poe=(k,ks,ok)=>T(()=>{const f=SCREENS[k];if(typeof f!=='function'||f.__v334)return;const w=function(arg){const h=f.apply(this,arguments);if(typeof h!=='string'||(ok&&!ok(arg)))return h;
    return T(()=>{const c=ponte(ks);const id=k==='ffolha'?'v913folha':'v913com';const i=h.indexOf(id);const j=i>0?h.lastIndexOf('<div',i):-1;return j>=0?h.slice(0,j)+c+h.slice(j):h},h)};
  Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});w.__v334=true;SCREENS[k]=w});
poe('fcontas',['comissao','rt'],a=>a==='comissoes');poe('ffolha',['folha']);

/* ───── O que falta: a venda continua faltando até a comissão existir de verdade ───── */
T(()=>{const f=V248F.dados;V248F.dados=function(){const D=f.apply(this,arguments);const v=T(()=>{const s=new Set();return semComissao().map(m=>m.p).filter(p=>!s.has(p.id)&&s.add(p.id))},null);if(v)D.semCom=v;return D}});

/* ───── imposto de demonstração: nota E proposta que não existem, sem guia. A base real só é mexida depois de a nuvem chegar ───── */
function limpaImposto(){return T(()=>{if(!window.__TREINO&&!window.__v172pronto)return 0;const st=FTX.store();const n=st.provisoes.length;if(!n)return 0;
  const fica=st.provisoes.filter(p=>p.guia_id||!p.lanc_id||!p.proposta_id||T(()=>get('lancamentos',p.lanc_id),null)||prop(p.proposta_id));const k=n-fica.length;if(!k)return 0;
  st.provisoes=fica;T(()=>log('impostos','v334','provisões de demonstração retiradas (nota e proposta não existem)',null,k+' linha(s)'));T(()=>save());T(()=>renderMain());return k},0)}
V334.limpaImposto=limpaImposto;
if(window.__TREINO)setTimeout(limpaImposto,2500);else{window.addEventListener('v172-pronta',()=>setTimeout(limpaImposto,500));if(window.__v172pronto)setTimeout(limpaImposto,500)}
})();
