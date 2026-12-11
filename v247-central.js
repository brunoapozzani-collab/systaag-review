/* v247 · A CENTRAL DO PÓS-VENDA ENTRA NO SYSTAAG (Bruno, 27–30/11/2026)
   A equipe do Pós-venda trabalhava num sistema separado ("Central", dashboard.taagbrasil.com.br, versão 82). A regra do Bruno:
   a equipe passa a trabalhar no SYSTAAG e o Pós-venda daqui tem de mostrar os mesmos números da Central, sem depender de nada de fora.
   Esta camada traz a cópia de 27/11/2026 (v247-central-data.js) para a Base:
   §1 175 propostas (linha 'posvenda', cadastro em p.at — o mesmo formato da Central), 169 atendimentos com os técnicos,
      o status de campo e 86 relatórios de O.S. (as 342 fotos entram só com nome e descrição: os arquivos não vieram no pacote).
   §2 Um cliente = um cadastro: cada cliente da Central é procurado na Base pelo nome (e pelos apelidos). Só nasce cadastro novo
      quando não existe nenhum igual, e a lista fica na Conferência para a equipe conferir.
   §3 Dois livros do mesmo trabalho: a planilha CONTROLE DE AT cobre jan → 30/10/2026 e a Central cobre 18/09 → 26/11/2026.
      A planilha continua sendo a verdade até 30/10; a Central é a verdade a partir de 01/11. Uma proposta da Central até 30/10
      NÃO soma venda (a planilha já soma) e fica ligada ao seu par da planilha quando o cliente, o valor e a data batem.
   §4 Custo técnico = regra da Central: horas do relatório (entrada → saída) × técnicos do atendimento × R$ 20/h (R$ 40/h quando o
      grupo é EMERGENCIAL). A bonificação é a que a Central registra (não é recalculada).
   §5 Nada é gravado sozinho. A carga roda quando um Gestor manda (Pós-venda › Conferência Central) — antes dela a Base inteira
      vai para Base › Zona de risco, e "Desfazer a carga" tira exatamente o que entrou.
   Re-executável: os registros têm id fixo (ctr-…), então rodar de novo atualiza, nunca duplica. */
(function(){
'use strict';
if(window.__v247)return;window.__v247=true;
if(typeof S==='undefined'||!S.db)return;
/* o pacote (clientes, endereços, valores) NÃO mora no repositório: um Gestor escolhe o arquivo na Conferência Central e ele vai direto para a Base */
let D=null;
const FONTE='Central do Pós-venda (cópia de 27/11/2026)';
const FONTE_AT='Controle de AT 2026 (Pós-venda)';
const REV='a';
const CORTE='2026-10-30';      /* última data que a planilha CONTROLE DE AT cobre */
let HOJE_REF='2026-11-27';    /* os números da Central são do dia da cópia */
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
const hoje=()=>T_(()=>today(),new Date().toISOString().slice(0,10));
const BRL=c=>((+c||0)/100).toLocaleString('pt-BR',{style:'currency',currency:'BRL'});
const N0=v=>(+v||0).toLocaleString('pt-BR');
const fmtD=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?String(d).slice(0,10).split('-').reverse().join('/'):(d||'—');
const treino=()=>T_(()=>localStorage.getItem('systaag_treino_on')==='1',false);
const dias=(a,b)=>Math.abs((new Date(a+'T12:00:00')-new Date(b+'T12:00:00'))/864e5);
const PID=id=>'ctr-'+id,CID=id=>'ctrc-'+id,RID=id=>'ctrr-'+id;
const estado=db=>{db._v247=db._v247||{};return db._v247};
const vivas=db=>(db.obras||[]).filter(o=>!o.merged_into&&!o.inativo);
const ehCentral=p=>p&&p.linha==='posvenda'&&p.at&&p.at.origem===FONTE;
const ehPlanilha=p=>p&&p.linha==='posvenda'&&p.at&&p.at.origem===FONTE_AT;

/* ---------- a Central em memória ---------- */
let cardsDe={},relDoCard={};
function preparar(d){if(!d||!Array.isArray(d.propostas)||!Array.isArray(d.cards)||!d.ref)throw new Error('Este arquivo não é o pacote da Central.');D=d;HOJE_REF=d.quando||HOJE_REF;
  cardsDe={};D.cards.forEach(c=>(cardsDe[c.proposal_id]=cardsDe[c.proposal_id]||[]).push(c));relDoCard={};D.relatorios.forEach(r=>{if(r.card_id)relDoCard[r.card_id]=r});return D}
if(window.V247_CENTRAL)try{preparar(window.V247_CENTRAL)}catch(e){}
function lerArquivo(txt){txt=String(txt||'').trim();const i=txt.indexOf('window.V247_CENTRAL=');if(i>=0)txt=txt.slice(i+'window.V247_CENTRAL='.length).replace(/;\s*$/,'');return preparar(JSON.parse(txt))}
const dataDa=p=>{const cs=(cardsDe[p.id]||[]).map(c=>c.start_date).filter(Boolean).sort();return cs[0]||String(p.created_at||'').slice(0,10)};
const bruto=p=>(p.proposal_value_cents||0)+(p.additional_value_cents||0)-(p.discount_value_cents||0);

/* ---------- §4 as contas da Central (as mesmas fórmulas da versão 82) ---------- */
function horasRel(r){if(!r||!r.arrival_at||!r.departure_at)return 0;const a=Date.parse(String(r.arrival_at).replace(' ','T')),b=Date.parse(String(r.departure_at).replace(' ','T'));
  return isFinite(a)&&isFinite(b)?Math.max(0,(b-a)/36e5):0}
function contaCentral(p){const cs=cardsDe[p.id]||[];const rate=p.request_group==='EMERGENCIAL'?4000:2000;
  const tc=Math.round(cs.reduce((n,c)=>n+horasRel(relDoCard[c.id])*(c.technicians||[]).length,0)*rate);
  const rec=p.proposal_type==='SERVICE_PLAN'?(p.payments||[]).filter(x=>x.paid).length*(p.proposal_value_cents||0):(p.proposal_value_cents||0);
  const disp=(p.displacement_cost_cents||0)*cs.length;
  const total=rec+(p.additional_value_cents||0)-(p.discount_value_cents||0)-(p.third_party_cents||0)-(p.equipment_cost_cents||0)-disp-(p.technical_bonus_cents||0)-tc;
  return {proposal_value_cents:p.proposal_value_cents||0,additional_value_cents:p.additional_value_cents||0,discount_value_cents:p.discount_value_cents||0,
    recognized_value_cents:rec,technical_cost_cents:tc,displacement_cost_cents:disp,total_general_cents:total}}

/* ---------- §2 clientes e obras ---------- */
/* "FANNY TEREPINS - BARONEZA" = cliente + local; "Arpoador 182 (RJ)" = cliente + local entre parênteses */
const LOCAIS=/\s+(SP|RJ|FBV|LARANJEIRAS|APTO|APARTAMENTO|ESC|ESCRITORIO|ESCRITÓRIO|ANGRA|BARONEZA|BARONESA)$/i;
function partes(nome){let s=String(nome||'').trim().replace(/[\s\-–—]+$/,''),loc=[];const m=s.match(/^(.*?)\s*\(([^)]*)\)\s*$/);if(m){s=m[1].trim();loc.push(m[2])}
  const i=s.search(/\s*[-–—]\s*(?=\S)/);if(i>0&&(/\s[-–—]\s/.test(s)||LOCAIS.test(' '+s.slice(i).replace(/^\s*[-–—]\s*/,'')))){loc.unshift(s.slice(i).replace(/^\s*[-–—]\s*/,''));s=s.slice(0,i).trim()}
  let t;while((t=s.match(LOCAIS))){loc.unshift(t[1]);s=s.slice(0,t.index).trim()}
  return {cli:s.trim(),loc:loc.join(' ').trim()}}
/* índice de nomes → cadastro. Uma chave só vale quando aponta para UM cadastro (nunca escolhe entre dois). */
function indiceClientes(db){const m={};const byId={};(db.clientes||[]).forEach(c=>{if(!c.merged_into&&!c.inativo)byId[c.id]=c});
  const add=(nome,id,forte)=>{const k=norm(nome);if(!k||!byId[id])return;const e=m[k]=m[k]||{forte:new Set(),fraco:new Set()};(forte?e.forte:e.fraco).add(id)};
  Object.values(byId).forEach(c=>{[c.nome].concat(c.aliases||[]).forEach(a=>{add(a,c.id,true);const pt=partes(a);if(norm(pt.cli)!==norm(a))add(pt.cli,c.id,false)})});
  /* a grafia que a própria equipe usa na planilha CONTROLE DE AT */
  (db.propostas||[]).forEach(p=>{if(!ehPlanilha(p)||!p.cliente_id)return;[p.at.client_name,p.at.at_cliente,p.at.fonteAT&&p.at.fonteAT.cliente_planilha].forEach(a=>{if(a){add(a,p.cliente_id,false);add(partes(a).cli,p.cliente_id,false)}})});
  vivas(db).forEach(o=>{if(!o.cliente_id||o.localADefinir)return;add(o.nome,o.cliente_id,false);add(partes(o.nome).cli,o.cliente_id,false)});
  /* quando o mesmo nome está em mais de um cadastro, vale o cadastro que já carrega as obras e os atendimentos — só se ele for o maior, sem empate */
  const peso={};vivas(db).forEach(o=>{if(o.cliente_id)peso[o.cliente_id]=(peso[o.cliente_id]||0)+1});(db.propostas||[]).forEach(p=>{if(p.linha==='posvenda'&&p.cliente_id)peso[p.cliente_id]=(peso[p.cliente_id]||0)+1});
  const maior=set=>{const a=[...set].sort((x,y)=>(peso[y]||0)-(peso[x]||0));return (peso[a[0]]||0)>(peso[a[1]]||0)?{c:byId[a[0]],varios:a.length}:null};
  const um=k=>{const e=m[k];if(!e)return null;if(e.forte.size===1)return {c:byId[[...e.forte][0]]};if(e.forte.size>1)return maior(e.forte);if(e.fraco.size===1)return {c:byId[[...e.fraco][0]]};return e.fraco.size>1?maior(e.fraco):null};
  return {um,novo(c){byId[c.id]=c;[c.nome].concat(c.aliases||[]).forEach(a=>add(a,c.id,true))}}}
function acharCliente(ix,nome){const pt=partes(nome);const tent=[[norm(nome),'nome igual'],[norm(pt.cli+' '+pt.loc),'nome igual'],[norm(pt.cli),pt.loc?'nome igual (sem o local "'+pt.loc+'")':'nome igual']];
  for(const [k,como] of tent){const r=k&&ix.um(k);if(r)return {c:r.c,como:r.varios?como+' — escolhido entre '+r.varios+' cadastros com o mesmo nome':como,varios:r.varios||0}}return null}
function novaObra(db,id,cliente,nome,endereco,cep,extra){let o=(db.obras||[]).find(x=>x.id===id);if(o)return o;
  o={id,cliente_id:cliente?cliente.id:null,nome,endereco:endereco||'',programador:'',etapas:[],docs:[],keypads:{},prog:{},agenda:[],entrega:{prevista:'',realizada:''}};
  try{if(typeof mig90==='function')o=mig90(o)}catch(e){}
  o.v90=true;o.etapas=o.etapas||[];o.contatos=o.contatos||[];o.agenda=o.agenda||[];o.projetos=o.projetos||[];o.docs=o.docs||[];
  Object.assign(o,{fases:{},ambientes:[],sistemas:[],notas:[],cep:cep||'',obs:'',origem:FONTE,legadoAT:true,localAT:'',donoAnterior:'',
    unidade:/\/RJ\b|\bRJ\b|Rio de Janeiro|Angra/i.test((endereco||'')+' '+nome)?'RJ':'SP',situacao:'Concluída',statusPlanilha:'',urgencia:'Normal',ativo:true,criadoEm:hoje()},extra||{});
  db.obras.push(o);return o}
function acharObra(db,c,p){const todas=vivas(db).filter(o=>o.cliente_id===c.id&&!o.localADefinir);const cand=todas.filter(o=>o.origem!==FONTE);
  if(!cand.length){const k=norm(p.address||p.client_name);const o=todas.find(x=>norm(x.endereco||x.nome)===k||norm(x.nome)===norm(p.client_name));return o?{o,como:'obra criada (cliente sem obra)'}:{o:null,como:'sem obra'}}
  if(cand.length===1)return {o:cand[0],como:'única obra do cliente'};
  const pt=partes(p.client_name);const SIN={fbv:['fbv','fazenda boa vista'],esc:['escritorio'],escritorio:['escritorio'],apto:['apto','apartamento'],apartamento:['apto','apartamento'],baroneza:['baroneza','baronesa'],baronesa:['baroneza','baronesa']};
  const locs=norm(pt.loc).split(' ').filter(Boolean).map(t=>SIN[t]||[t]);const loc=locs.length?' ':'',rua=norm(p.address).split(' ').slice(0,3).join(' '),cep=String(p.postal_code||'').replace(/\D/g,'');
  const temLoc=o=>{const txt=' '+norm(o.nome+' '+(o.localAT||'')+' '+(o.unidade||''))+' ';return locs.every(alts=>alts.some(a=>txt.includes(' '+a+' ')))};
  const hit=f=>{const a=cand.filter(f);return a.length===1?a[0]:null};
  const o=(cep&&hit(o=>String(o.cep||'').replace(/\D/g,'')===cep))||(loc&&hit(temLoc))||(rua.length>8&&hit(o=>norm(o.endereco).includes(rua)));
  return o?{o,como:'obra pelo local/endereço'}:{o:null,como:'várias obras',cand}}

/* ---------- §3 pares com a planilha ---------- */
function parear(db,itens){const todas=(db.propostas||[]).filter(ehPlanilha).filter(s=>s.at.proposal_type==='AT'&&String(s.at.technical_delivery_date||'')>='2026-09-01');
  const usados=new Set();const pares=[];const feito=new Set();
  /* rodar de novo mantém os pares que já existem */
  itens.forEach(x=>{const s=todas.find(s=>s.at.par_central===PID(x.p.id));if(s){usados.add(s.id);feito.add(x.p.id);pares.push({x,s,d:0})}});
  const livres=todas.filter(s=>!s.at.par_central);
  itens.filter(x=>!feito.has(x.p.id)&&x.p.proposal_type==='AT'&&x.data<=CORTE).sort((a,b)=>a.data<b.data?-1:1).forEach(x=>{
    const v=x.p.proposal_value_cents||0;
    const cands=livres.filter(s=>!usados.has(s.id)&&s.cliente_id&&s.cliente_id===x.cliente.id&&(s.at.proposal_value_cents||0)===v)
      .map(s=>({s,d:dias(String(s.at.technical_delivery_date).slice(0,10),x.data)})).filter(y=>v>0?y.d<=7:y.d===0).sort((a,b)=>a.d-b.d);
    if(cands.length){usados.add(cands[0].s.id);pares.push({x,s:cands[0].s,d:cands[0].d})}});
  return pares}

/* ---------- a carga ---------- */
function carregar(db){if(!D)throw new Error('Escolha primeiro o arquivo do pacote da Central.');const F=estado(db);
  db.propostas=db.propostas||[];db.at_atendimentos=db.at_atendimentos||[];db.at_fsr=db.at_fsr||{};db.at_relatorios=db.at_relatorios||[];db.at_usuarios=db.at_usuarios||[];db.at_listas=db.at_listas||{};
  const cr=F.criados=F.criados||{clientes:[],obras:[],propostas:[],cards:[],fsr:[],relatorios:[]};const tem=(k,id)=>{if(!cr[k].includes(id))cr[k].push(id)};
  const antigas=F.flags||[];F.flags=[];const flag=(tipo,x)=>F.flags.push(Object.assign({tipo},x));
  const l=db.at_listas;l.grupos=Array.isArray(l.grupos)?l.grupos:[];['CORTESIA','LEVANTAMENTO','RETORNO','EMERGENCIAL','GARANTIA','OBRAS'].forEach(g=>{if(!l.grupos.includes(g))l.grupos.push(g)});
  /* clientes */
  const ix=indiceClientes(db);const cliDe={};let nCli=(db.clientes||[]).filter(c=>/^CLI-CT/.test(c.id)).length;
  const endDe={};D.clientes.forEach(c=>endDe[norm(c.name)]=c);
  [...new Set(D.propostas.map(p=>p.client_name))].forEach(nome=>{const a=acharCliente(ix,nome);if(a){cliDe[nome]={c:a.c,como:a.como,novo:false};if(a.varios)flag('cliente_em_varios_cadastros',{id:a.c.id,nome:a.c.nome,central:nome,varios:a.varios});return}
    const pt=partes(nome);const id='CLI-CT'+String(++nCli).padStart(3,'0');
    const c={id,nome:pt.cli||nome,sigla:T_(()=>siglaDe(pt.cli||nome),''),aliases:norm(pt.cli)!==norm(nome)?[nome]:[],arquiteto:'',cidade:'',contato:'',ativo:true,origem:FONTE,criadoEm:hoje()};
    db.clientes.push(c);tem('clientes',id);ix.novo(c);cliDe[nome]={c,como:'cadastro novo',novo:true};
    flag('cliente_novo',{id,nome:c.nome,central:nome})});
  /* obras */
  let nObr=(db.obras||[]).filter(o=>/^OBR-CT\d/.test(o.id)).length,nLad=(db.obras||[]).filter(o=>/^OBR-CTX/.test(o.id)).length;const ladDe={},legDe={};
  const jaTem={};db.propostas.forEach(p=>{if(ehCentral(p))jaTem[p.id]=p});
  const itens=D.propostas.map(p=>{const cl=cliDe[p.client_name];let c=cl.c;
    /* rodar de novo não desfaz o que a equipe arrumou: quem já entrou fica no cliente e na obra em que está */
    const ja=jaTem[PID(p.id)];if(ja){const cj=(db.clientes||[]).find(x=>x.id===ja.cliente_id&&!x.merged_into),oj=(db.obras||[]).find(x=>x.id===ja.obra_id&&!x.merged_into&&!x.inativo);
      if(cj&&oj)return {p,cliente:cj,obra:oj,data:dataDa(p),comoCli:'já carregada',comoObra:'já carregada'}}
    let r=acharObra(db,c,p);let o=r.o;
    if(!o&&r.como==='sem obra'){const k=c.id+'|'+norm(p.address||p.client_name);o=legDe[k];
      if(!o){o=novaObra(db,'OBR-CT'+String(++nObr).padStart(3,'0'),c,p.client_name,p.address,p.postal_code,{obs:'Cliente da Central do Pós-venda sem obra no sistema.'});tem('obras',o.id);legDe[k]=o}
      r.como='obra criada (cliente sem obra)'}
    if(!o){o=ladDe[c.id];
      if(!o){o=novaObra(db,'OBR-CTX'+String(++nLad).padStart(2,'0'),c,c.nome+' — local a definir',p.address,p.postal_code,{localADefinir:true,obs:'Atendimentos da Central: o cliente tem mais de uma obra. Mover cada um para a obra certa.'});tem('obras',o.id);ladDe[c.id]=o}
      flag('local_a_definir',{pid:PID(p.id),numero:p.proposal_number,nome:p.client_name,endereco:p.address,obras:(r.cand||[]).map(x=>x.nome)})}
    return {p,cliente:c,obra:o,data:dataDa(p),comoCli:cl.como,comoObra:r.como}});
  /* pares com a planilha (até 30/10) */
  const pares=parear(db,itens);const parDe={};pares.forEach(q=>parDe[q.x.p.id]=q);
  /* propostas */
  const byId={};db.propostas.forEach(p=>{if(p.linha==='posvenda')byId[p.id]=p});
  const planoDe=num=>db.propostas.find(x=>ehPlanilha(x)&&x.at.proposal_type==='SERVICE_PLAN'&&String(x.at.proposal_number)===String(num));
  let n=0;F.planos=F.planos||{};
  itens.forEach(x=>{const p=x.p,id=PID(p.id),g=bruto(p);const noPeriodoDaPlanilha=p.proposal_type==='AT'&&x.data<=CORTE;const par=parDe[p.id];
    const at=Object.assign({},p,{id,cliente_id:x.cliente.id,obra_id:x.obra.id,origem:FONTE,central_id:p.id,bonus_manual:true,data_central:x.data,
      periodo_planilha:noPeriodoDaPlanilha,par_planilha:par?par.s.id:'',origem_venda:''});
    if(p.proposal_type==='SERVICE_PLAN'){const ex=planoDe(p.proposal_number);
      if(ex){/* o mesmo plano já veio da planilha: fica um só — o da Central completa o que a planilha não tinha */
        if(!F.planos[ex.id])F.planos[ex.id]=JSON.parse(JSON.stringify(ex.at));
        Object.assign(ex.at,{contract_date:p.contract_date,plan_modality:p.plan_modality,plan_end_date:p.plan_end_date,service_plan_tier_central:p.service_plan_tier,first_payment_date:p.first_payment_date,
          payments:p.payments,proposal_value_cents:p.proposal_value_cents,open_status:p.open_status,approval_status:p.approval_status,address:p.address||ex.at.address,postal_code:p.postal_code||ex.at.postal_code,central_id:p.id,contacts:(ex.at.contacts||[]).length?ex.at.contacts:p.contacts,
          additional_value_cents:p.additional_value_cents,discount_value_cents:p.discount_value_cents,third_party_cents:p.third_party_cents,equipment_cost_cents:p.equipment_cost_cents,distance_km:p.distance_km,displacement_cost_cents:p.displacement_cost_cents,technical_bonus_cents:p.technical_bonus_cents,bonus_manual:true});
        x.planoExistente=ex.id;flag('plano_unido',{numero:p.proposal_number,id:ex.id,nome:ex.at.client_name,central:p.client_name});n++;return}}
    const venda=!noPeriodoDaPlanilha&&p.approval_status==='APROVADO'&&g>0&&p.proposal_type==='AT';
    const extra={estado:p.approval_status!=='APROVADO'?'enviada':venda?(p.open_status==='FECHADO'?'concluida':'em_obra'):'aprovada_cliente',vendida_em:venda?x.data:'',data_atendimento:x.data,
      categoria:p.proposal_type==='SERVICE_PLAN'?'Plano de Serviços':(p.request_group||'AT'),filial:x.obra.unidade==='RJ'?'RJ':'SP'};
    const ex=byId[id];
    const reg=ex||{id,blocos:[],ajuste:0,rt:0,bonificacao:0,negociacao:0,margem_taag:30,misc_pct:0,porte:'M',distancia:'capital',consultores:[],produto:'sistema',linha:'posvenda'};
    Object.assign(reg,{numero:p.proposal_number,nome:p.name,cliente_nome:x.cliente.nome,sigla:x.cliente.sigla||'',cliente_id:x.cliente.id,obra_id:x.obra.id,linha:'posvenda',fonte:FONTE,sem_itens:true,valor_venda:0,
      aprov:{status:p.approval_status==='APROVADO'?'aprovada':'em_analise',hist:[{em:D.quando,por:'Central do Pós-venda',acao:'proposta trazida da Central (lida em '+fmtD(D.quando)+')'}]},
      fin:{confirmada:false,historico:true,obs:'Proposta do Pós-venda trazida da Central. Recebimento é do Financeiro.'}},extra);
    reg.at=at;if(!ex){db.propostas.push(reg);byId[id]=reg;tem('propostas',id)}
    if(par){par.s.at.par_central=id}
    else if(noPeriodoDaPlanilha)flag('sem_par',{pid:id,numero:p.proposal_number,nome:p.client_name,data:x.data,valor:g});
    n++});
  /* atendimentos, status de campo e relatórios */
  const cardBy={};db.at_atendimentos.forEach(c=>cardBy[c.id]=c);
  D.cards.forEach(c=>{const id=CID(c.id);const it=itens.find(x=>x.p.id===c.proposal_id);const pid=it&&it.planoExistente?it.planoExistente:PID(c.proposal_id);const p=it&&it.p;
    const card={id,proposal_id:pid,start_date:c.start_date,end_date:c.end_date,period:c.period,vehicle:c.vehicle,services:c.services,reason:c.reason,technicians:(c.technicians||[]).slice(),attachments:[],
      created_at:c.created_at,created_by:c.created_by,billing_amount_cents:c.billing_amount_cents,tipo:'AT',solicitante:'Pós-venda',custo_depto:'Pós-venda',cobranca:p&&bruto(p)>0?'Cobrável':'Sem cobrança',justificativa:'',
      origem:FONTE,central_id:c.id,servicos_truncados:!!c.servicos_truncados};
    if(cardBy[id])Object.assign(cardBy[id],card);else{db.at_atendimentos.push(card);cardBy[id]=card;tem('cards',id)}
    const f=D.fsr[c.id],r=relDoCard[c.id];
    if(f||r){db.at_fsr[id]={status:f?f.status:'PENDENTE',checkin_at:r&&r.arrival_at&&r.departure_at?r.arrival_at:null,checkout_at:r&&r.arrival_at&&r.departure_at?r.departure_at:null,
      report:f?f.report:'',pending_notes:f?f.pending_notes:'',updated_by:f?f.updated_by:'Central do Pós-venda',horas_do_relatorio:!!(r&&r.arrival_at&&r.departure_at),origem:FONTE};tem('fsr',id)}
    if(c.servicos_truncados)flag('texto_cortado',{cid:id,nome:c.client_name,data:c.start_date})});
  const relBy={};db.at_relatorios.forEach(r=>relBy[r.id]=r);
  D.relatorios.forEach(r=>{const id=RID(r.id);const q=Object.assign({},r,{id,card_id:r.card_id?CID(r.card_id):'',contact_phone:'',contact_email:'',origem:FONTE,central_id:r.id,photos:(r.photos||[]).map(x=>Object.assign({},x))});
    if(relBy[id])Object.assign(relBy[id],q);else{db.at_relatorios.push(q);relBy[id]=q;tem('relatorios',id)}});
  /* rodar de novo não apaga as listas de conferência da primeira carga: ficam enquanto o caso continuar em aberto */
  antigas.forEach(f=>{if(f.tipo==='cliente_novo'&&(db.clientes||[]).some(c=>c.id===f.id&&c.origem===FONTE&&!c.merged_into)&&!F.flags.some(g=>g.tipo==='cliente_novo'&&g.id===f.id))F.flags.push(f);
    if(f.tipo==='local_a_definir'&&!F.flags.some(g=>g.tipo==='local_a_definir'&&g.pid===f.pid)){const pr=byId[f.pid];const o=pr&&(db.obras||[]).find(x=>x.id===pr.obra_id);if(o&&o.localADefinir)F.flags.push(f)}});
  /* pessoas: uma pessoa = um registro, e o cadastro de pessoas é da Base (Usuários e permissões). A carga não cria ninguém:
     só mostra quem trabalha na Central e ainda não está no Pós-venda do SYSTAAG. */
  const nomesAT=(db.at_usuarios||[]).map(u=>norm(u.name));const prim=s=>norm(s).split(' ')[0];
  D.usuarios.forEach(u=>{const ja=nomesAT.some(n=>n===norm(u.name)||n===norm(u.assignment_name||'')||(prim(n)===prim(u.name)&&(n.split(' ').length===1||norm(u.name).split(' ').length===1)));
    if(!ja)flag('pessoa_ausente',{nome:u.name,papel:u.role,email:u.email})});
  db.at_seq=db.at_seq||{at:7,ps:550};const maxSeq=Math.max(0,...D.propostas.filter(p=>/^110-\d+$/.test(p.proposal_number)).map(p=>+p.proposal_number.slice(4)));
  F.seqAntes=F.seqAntes==null?db.at_seq.at:F.seqAntes;F.seq110=maxSeq+1;
  F.quando=D.quando;F.rev=REV;F.ref=D.ref;F.fonte=D.fonte;F.total=D.propostas.length;F.em=new Date().toISOString();F.por=T_(()=>S.user&&(S.user.nome||S.user.name),'')||'';
  F.resumo={propostas:n,cards:D.cards.length,relatorios:D.relatorios.length,pares:pares.length,clientesNovos:F.flags.filter(f=>f.tipo==='cliente_novo').length};
  return n}

/* tira exatamente o que a carga colocou */
function desfazer(db){const F=estado(db);const cr=F.criados;if(!cr)return 0;const S_=a=>new Set(a||[]);
  const P=S_(cr.propostas),Cc=S_(cr.cards),R=S_(cr.relatorios),O=S_(cr.obras),K=S_(cr.clientes);
  /* um cliente/obra criado pela carga só sai se nada mais (criado depois, à mão) estiver ligado a ele */
  db.propostas=db.propostas.filter(p=>!P.has(p.id));db.at_atendimentos=db.at_atendimentos.filter(c=>!Cc.has(c.id));(cr.fsr||[]).forEach(id=>{delete db.at_fsr[id]});
  db.at_relatorios=(db.at_relatorios||[]).filter(r=>!R.has(r.id));
  Object.keys(F.planos||{}).forEach(id=>{const p=db.propostas.find(x=>x.id===id);if(p)p.at=F.planos[id]});
  db.propostas.forEach(p=>{if(p.at&&p.at.par_central)delete p.at.par_central});
  const obraUsada=new Set(db.propostas.map(p=>p.obra_id).filter(Boolean));db.obras=db.obras.filter(o=>!O.has(o.id)||obraUsada.has(o.id));
  const cliUsado=new Set(db.propostas.map(p=>p.cliente_id).concat(db.obras.map(o=>o.cliente_id)).filter(Boolean));db.clientes=db.clientes.filter(c=>!K.has(c.id)||cliUsado.has(c.id));
  const n=P.size;delete db._v247;return n}

/* ---------- os números: Central (pacote) × SYSTAAG (Base) ---------- */
function numeros(db){db=db||S.db;if(db._v247&&db._v247.quando)HOJE_REF=db._v247.quando;const ps=(db.propostas||[]).filter(p=>p.linha==='posvenda'&&p.at&&(p.at.origem===FONTE||p.at.central_id)).map(p=>p.at);
  const ids=new Set(ps.map(p=>p.id));const cs=(db.at_atendimentos||[]).filter(c=>c.origem===FONTE&&ids.has(c.proposal_id));const fsr=db.at_fsr||{};
  const rels=(db.at_relatorios||[]).filter(r=>r.origem===FONTE);const relC={};rels.forEach(r=>{if(r.card_id)relC[r.card_id]=r});
  const byP={};cs.forEach(c=>(byP[c.proposal_id]=byP[c.proposal_id]||[]).push(c));const pOf={};ps.forEach(p=>pOf[p.id]=p);
  /* a conta de cada proposta, feita com o que está na Base */
  const conta=p=>{const cc=byP[p.id]||[];const rate=p.request_group==='EMERGENCIAL'?4000:2000;
    const tc=Math.round(cc.reduce((n,c)=>{const f=fsr[c.id];if(!f||!f.checkin_at||!f.checkout_at)return n;const h=Math.max(0,(Date.parse(String(f.checkout_at).replace(' ','T'))-Date.parse(String(f.checkin_at).replace(' ','T')))/36e5);return n+h*(c.technicians||[]).length},0)*rate);
    const rec=p.proposal_type==='SERVICE_PLAN'?(p.payments||[]).filter(x=>x.paid).length*(p.proposal_value_cents||0):(p.proposal_value_cents||0);const disp=(p.displacement_cost_cents||0)*cc.length;
    return {proposal_value_cents:p.proposal_value_cents||0,additional_value_cents:p.additional_value_cents||0,discount_value_cents:p.discount_value_cents||0,recognized_value_cents:rec,technical_cost_cents:tc,displacement_cost_cents:disp,
      total_general_cents:rec+(p.additional_value_cents||0)-(p.discount_value_cents||0)-(p.third_party_cents||0)-(p.equipment_cost_cents||0)-disp-(p.technical_bonus_cents||0)-tc}};
  const st=c=>(fsr[c.id]&&fsr[c.id].status)||'PENDENTE';const ate=cs.filter(c=>c.start_date<=HOJE_REF);
  const dash=(rows)=>{const m={};rows.forEach(c=>{const p=pOf[c.proposal_id];m[c.proposal_id]=p?(p.proposal_value_cents||0)+(p.additional_value_cents||0)-(p.discount_value_cents||0):0});
    return {'Atendimentos':rows.length,'Concluídos':rows.filter(c=>st(c)==='CONCLUIDO').length,'Relatórios enviados':rows.filter(c=>relC[c.id]).length,
      'Valor das propostas distintas':Object.values(m).reduce((a,b)=>a+b,0)/100,'Valor dos atendimentos concluídos':rows.filter(c=>st(c)==='CONCLUIDO').reduce((n,c)=>{const r=relC[c.id];return n+((r&&r.billing_status==='GERADA'?r.billed_amount_cents:c.billing_amount_cents)||0)},0)/100}};
  const mes=ate.filter(c=>c.start_date.slice(0,7)<='2026-11'&&c.end_date.slice(0,7)>='2026-11');
  const T={'Propostas AT':{'Propostas cadastradas':ps.length,'Em aberto · visualizar':ps.filter(p=>p.open_status==='EM ABERTO').length,'Total do portfólio':ps.reduce((n,p)=>n+conta(p).total_general_cents,0)/100},
    'Field Service':{'ordens encontradas':cs.length,'Pendentes':ate.filter(c=>st(c)==='PENDENTE').length,'Em andamento':ate.filter(c=>st(c)==='EM_ANDAMENTO').length},
    'Dashboard de Atendimento · ':dash(ate),'Dashboard de Atendimento · month=2026-11':dash(mes),
    'Dashboard de Atendimento · month=2026-11&half=1':dash(mes.filter(c=>+c.start_date.slice(8,10)<=15)),'Dashboard de Atendimento · month=2026-11&half=2':dash(mes.filter(c=>+c.start_date.slice(8,10)>=16)),
    'Relatórios':{'Todos':rels.length,'Presenciais':rels.filter(r=>r.call_type!=='Atendimento Remoto').length,'Remotos':rels.filter(r=>r.call_type==='Atendimento Remoto').length},
    'Relatórios gerenciais':{'Propostas no relatório':ps.length,'Resultado líquido':ps.reduce((n,p)=>n+conta(p).total_general_cents,0)/100,'Aprovadas':ps.filter(p=>p.approval_status==='APROVADO').length},
    'Relatórios gerenciais · Atendimentos':{'Atendimentos no relatório':ate.length,'Propostas vinculadas':new Set(ate.map(c=>c.proposal_id).filter(Boolean)).size},
    'Planos de serviço':{'Planos ativos':ps.filter(p=>p.proposal_type==='SERVICE_PLAN'&&p.contract_date<=HOJE_REF&&p.plan_end_date>=HOJE_REF).length},
    'Equipamentos em reparo':{'Equipamentos em reparo':(db.at_reparos||[]).length}};
  const REF=(D&&D.ref)||(db._v247&&db._v247.ref)||{telas:[],por_proposta:{}};if(db._v247&&db._v247.quando)HOJE_REF=db._v247.quando;
  const linhas=REF.telas.filter(t=>t.valor!=null).map(t=>{const v=T[t.tela]&&T[t.tela][t.nome];return {tela:t.tela,nome:t.nome,unidade:t.unidade,central:t.valor,systaag:v,ok:v!=null&&Math.abs(v-t.valor)<0.005}});
  /* proposta por proposta: 7 valores × 175 */
  const CAMPOS=['proposal_value_cents','additional_value_cents','discount_value_cents','recognized_value_cents','technical_cost_cents','displacement_cost_cents','total_general_cents'];
  const difs=[];let conferidos=0;const tela=T_(()=>COP.pos.calc,null);
  Object.keys(REF.por_proposta).forEach(cid=>{const ref=REF.por_proposta[cid];const p=ps.find(x=>x.central_id===cid);
    if(!p){difs.push({cid,campo:'(proposta ausente)',central:'',systaag:''});conferidos+=CAMPOS.length;return}const c=conta(p);
    CAMPOS.forEach(k=>{conferidos++;if(ref[k]==null)return;if(c[k]!==ref[k])difs.push({cid,numero:p.proposal_number,nome:p.client_name,campo:k,central:ref[k],systaag:c[k]})});
    /* e o que a TELA do SYSTAAG calcula (a função das telas Propostas / Relatórios gerenciais) */
    if(typeof tela==='function'&&db===S.db){const t=T_(()=>tela(p),null);if(t&&ref.total_general_cents!=null&&t.total!==ref.total_general_cents)difs.push({cid,numero:p.proposal_number,nome:p.client_name,campo:'total na tela',central:ref.total_general_cents,systaag:t.total})}});
  return {ps,cs,rels,linhas,difs,conferidos,carregado:!!(db._v247&&db._v247.quando)}}

/* ---------- ensaio: a mesma carga numa cópia da Base (nada é gravado) ---------- */
function ensaio(){if(!D)throw new Error('Escolha primeiro o arquivo do pacote da Central.');const copia=JSON.parse(JSON.stringify(S.db));const antes={clientes:copia.clientes.length,obras:copia.obras.length,propostas:copia.propostas.length};
  const n=carregar(copia);const F=copia._v247;const r=numeros(copia);
  return {n,antes,depois:{clientes:copia.clientes.length,obras:copia.obras.length,propostas:copia.propostas.length},resumo:F.resumo,
    flags:F.flags.reduce((m,f)=>{m[f.tipo]=(m[f.tipo]||0)+1;return m},{}),listas:F.flags,numerosOk:r.linhas.filter(l=>l.ok).length,numeros:r.linhas.length,linhasErradas:r.linhas.filter(l=>!l.ok),difs:r.difs.length,difsAmostra:r.difs.slice(0,15),conferidos:r.conferidos}}

function gestor(){return T_(()=>window.QUEM&&typeof QUEM.isGestor==='function'?!!QUEM.isGestor():true,true)}
function executar(){const db=S.db;if(db.af113_zero||treino())throw new Error('A carga não roda no modo de treino.');
  T_(()=>{if(window.V139&&typeof V139.guardar==='function')V139.guardar('antes da carga da Central do Pós-venda (v247)')});
  const n=carregar(db);T_(()=>log('propostas','v247','Central do Pós-venda '+D.quando+': '+n+' propostas, '+D.cards.length+' atendimentos, '+D.relatorios.length+' relatórios'));T_(()=>save());return n}
function reverter(){const db=S.db;T_(()=>{if(window.V139&&typeof V139.guardar==='function')V139.guardar('antes de desfazer a carga da Central (v247)')});
  const n=desfazer(db);T_(()=>log('propostas','v247','carga da Central desfeita: '+n+' propostas retiradas'));T_(()=>save());return n}

/* ---------- §4 no dia a dia: bonificação digitada vale; horas do relatório viram as horas do atendimento ---------- */
function regrasCentral(db){let n=0;(db.propostas||[]).forEach(p=>{const a=p&&p.linha==='posvenda'&&p.at;if(!a||a.origem===FONTE_AT||a.proposal_type!=='AT')return;if(!a.bonus_manual&&a._bonus_auto==null){a.bonus_manual=true;n++}});
  const fsr=db.at_fsr||{};(db.at_relatorios||[]).forEach(r=>{if(!r.card_id||!r.arrival_at||!r.departure_at)return;const f=fsr[r.card_id];if(!f){fsr[r.card_id]={status:'PENDENTE',checkin_at:r.arrival_at,checkout_at:r.departure_at,report:'',pending_notes:'',updated_by:'relatório',horas_do_relatorio:true};n++;return}
    if((f.horas_do_relatorio||(!f.checkin_at&&!f.checkout_at))&&(f.checkin_at!==r.arrival_at||f.checkout_at!==r.departure_at)){f.checkin_at=r.arrival_at;f.checkout_at=r.departure_at;f.horas_do_relatorio=true;n++}});
  return n}

/* ---------- tela ---------- */
const ok='<span style="color:#198754">✓</span>',nok='<span style="color:#dc3545">✗</span>';
const tile=(l,v,s,cls,on)=>`<div class="col-md-3 col-6"><div class="card p-3 h-100" ${on?`style="cursor:pointer" onclick="${on}"`:''}><div class="sub" style="font-size:11px;letter-spacing:.06em">${l}</div><div style="font-size:${String(v).length>12?20:26}px;font-weight:800;white-space:nowrap" class="${cls||''}">${v}</div><div class="sub" style="font-size:12px">${s}</div></div></div>`;
const fmtV=(v,u)=>v==null?'—':u==='BRL'?BRL(Math.round(v*100)):N0(v);
const nomeTela=t=>t.replace('Dashboard de Atendimento · month=2026-11&half=1','Dashboard · nov/2026 · 1ª quinzena').replace('Dashboard de Atendimento · month=2026-11&half=2','Dashboard · nov/2026 · 2ª quinzena').replace('Dashboard de Atendimento · month=2026-11','Dashboard · nov/2026').replace(/^Dashboard de Atendimento · $/,'Dashboard · tudo');
const lista=(titulo,items,fmt,sub)=>items.length?`<div class="card p-3 mb-3"><div class="d-flex justify-content-between align-items-center mb-2"><h6 class="m-0">${__H(titulo)} <span class="chip">${N0(items.length)}</span></h6>${sub?`<span class="sub">${sub}</span>`:''}</div><div class="table-responsive"><table class="table table-sm mb-0">${items.map(fmt).join('')}</table></div></div>`:'';
function telaCentral(){const db=S.db;const F=db._v247||{};const car=!!F.quando;const u=(window.__v247ui=window.__v247ui||{});
  const fonte=(D&&D.fonte)||F.fonte||'dashboard.taagbrasil.com.br, versão 82';const cab=head('Conferência Central',`A Central do Pós-venda (${E(fonte)}) comparada com o que está na Base. Cada diferença aparece aqui.`);
  if(!car&&!D)return cab+`<div class="card p-3 mb-3" style="border-left:4px solid #fd7e14"><h6 class="mb-1">A Central ainda não foi carregada na Base</h6>
      <div>O pacote da Central (clientes, endereços e valores) não fica no código do sistema. ${gestor()?'Escolha o arquivo <b>v247-central-data.js</b> para conferir e carregar.':'Só um Gestor carrega.'}</div>
      ${gestor()?`<div class="mt-2"><input type="file" id="v247-arq" accept=".js,.json" class="form-control form-control-sm" style="max-width:420px" onchange="COP.v247.ui.arquivo(this)"></div>`:''}</div>`;
  if(!car){const e=u.ensaio;
    return cab+`<div class="card p-3 mb-3" style="border-left:4px solid #fd7e14"><h6 class="mb-1">A Central ainda não foi carregada na Base</h6>
      <div>O pacote traz ${N0(D.propostas.length)} propostas, ${N0(D.cards.length)} atendimentos e ${N0(D.relatorios.length)} relatórios, lidos da Central em ${fmtD(D.quando)}.</div>
      <div class="mt-2 d-flex gap-2 flex-wrap"><button class="btn btn-outline-secondary btn-sm" onclick="COP.v247.ui.ensaiar()">Ensaiar (não grava nada)</button>
      ${gestor()?`<button class="btn btn-primary btn-sm" onclick="COP.v247.ui.carregar()">Carregar a Central na Base</button>`:'<span class="sub">Só um Gestor carrega.</span>'}</div></div>`+
     (e?`<div class="card p-3 mb-3"><h6>Ensaio (nada foi gravado)</h6>
       <div>${N0(e.resumo.propostas)} propostas · ${N0(e.resumo.cards)} atendimentos · ${N0(e.resumo.relatorios)} relatórios · ${N0(e.resumo.pares)} pares com a planilha</div>
       <div>Clientes: ${N0(e.antes.clientes)} → ${N0(e.depois.clientes)} (${N0(e.resumo.clientesNovos)} novos) · Obras: ${N0(e.antes.obras)} → ${N0(e.depois.obras)} · Propostas: ${N0(e.antes.propostas)} → ${N0(e.depois.propostas)}</div>
       <div>Números da Central: ${N0(e.numerosOk)} de ${N0(e.numeros)} iguais ${e.numerosOk===e.numeros?ok:nok} · proposta por proposta: ${N0(e.conferidos)} valores, ${N0(e.difs)} diferenças ${e.difs?nok:ok}</div></div>`:'');}
  const r=numeros();const fl=F.flags||[];const por=t=>fl.filter(f=>f.tipo===t);
  const tot=r.ps.length;const pl=r.ps.filter(p=>p.periodo_planilha),planos=r.ps.filter(p=>p.proposal_type==='SERVICE_PLAN'),nov=r.ps.filter(p=>!p.periodo_planilha&&p.proposal_type!=='SERVICE_PLAN');const par=pl.filter(p=>p.par_planilha),sem=pl.filter(p=>!p.par_planilha);
  const g=p=>(p.proposal_value_cents||0)+(p.additional_value_cents||0)-(p.discount_value_cents||0);const soma=a=>a.reduce((n,p)=>n+g(p),0);
  const vend=nov.filter(p=>p.proposal_type==='AT'&&p.approval_status==='APROVADO'&&g(p)>0);
  const okN=r.linhas.filter(l=>l.ok).length;
  const eq1=`${N0(tot)} propostas da Central = ${N0(nov.length)} a partir de 01/11/2026 (a Central é a verdade) + ${N0(par.length)} até 30/10 com par na planilha + ${N0(sem.length)} até 30/10 sem par + ${N0(planos.length)} plano de serviço ${tot===nov.length+par.length+sem.length+planos.length&&tot===(F.total||tot)?ok:nok}`;
  const eq2=`${BRL(soma(r.ps))} de valor bruto = ${BRL(soma(nov))} (a partir de 01/11) + ${BRL(soma(par))} (com par — a planilha já soma) + ${BRL(soma(sem))} (sem par — a conferir) + ${BRL(soma(planos))} (mensalidade do plano)`;
  const eq3=`Entram como venda do Pós-venda: ${N0(vend.length)} propostas aprovadas e cobradas a partir de 01/11 = ${BRL(soma(vend))}. As de até 30/10 não somam de novo: a planilha CONTROLE DE AT já soma esse período.`;
  const linhas=r.linhas.map(l=>`<tr><td>${E(nomeTela(l.tela))}</td><td>${E(l.nome)}</td><td class="mono text-end">${fmtV(l.central,l.unidade)}</td><td class="mono text-end">${fmtV(l.systaag,l.unidade)}</td><td class="text-center">${l.ok?ok:nok}</td></tr>`).join('');
  const nomeCampo={proposal_value_cents:'valor da proposta',additional_value_cents:'adicional',discount_value_cents:'desconto',recognized_value_cents:'receita reconhecida',technical_cost_cents:'custo técnico',displacement_cost_cents:'deslocamento',total_general_cents:'total geral','total na tela':'total geral na tela'};
  return cab+
   `<div class="row g-3 mb-3">${tile('PROPOSTAS DA CENTRAL',N0(tot),'lidas em '+fmtD(F.quando),'',"location.hash='#/pospropostas'")}${tile('TOTAL DO PORTFÓLIO',fmtV((r.linhas.find(l=>l.nome==='Total do portfólio')||{}).systaag,'BRL'),'resultado líquido (regra da Central)','gr',"location.hash='#/posgerencial'")}${tile('NÚMEROS IGUAIS',N0(okN)+' de '+N0(r.linhas.length),'telas da Central × Base',okN===r.linhas.length?'gr':'rd')}${tile('PROPOSTA POR PROPOSTA',N0(r.difs.length)+' diferenças','em '+N0(r.conferidos)+' valores conferidos',r.difs.length?'rd':'gr')}</div>
    <div class="card p-3 mb-3" style="border-left:4px solid #198754"><div>${eq1}</div><div class="mt-1">${eq2}</div><div class="mt-1">${eq3}</div>
    <div class="sub mt-1" style="font-size:12px">Carregado em ${fmtD(String(F.em||'').slice(0,10))}${F.por?' por '+E(F.por):''}. Os números da Central são os do dia em que ela foi lida (${fmtD(F.quando)}). A bonificação é a registrada na Central; o custo técnico é horas do relatório × técnicos × R$ 20/h (R$ 40/h em emergência).</div></div>
    <div class="card p-3 mb-3"><h6>Tela por tela: Central × SYSTAAG</h6><div class="table-responsive"><table class="table table-sm mb-0"><tr><th>Tela da Central</th><th>Número</th><th class="text-end">Central (${fmtD(F.quando).slice(0,5)})</th><th class="text-end">SYSTAAG</th><th></th></tr>${linhas}</table></div>
    <div class="sub mt-2" style="font-size:12px">"Valor dos atendimentos concluídos" é R$ 0,00 porque ninguém preencheu o valor de cobrança na Central — não quer dizer que nada foi cobrado.</div></div>`+
   lista('Diferenças proposta por proposta',r.difs,d=>`<tr><td>${E(d.numero||d.cid)}</td><td>${E(d.nome||'')}</td><td>${E(nomeCampo[d.campo]||d.campo)}</td><td class="mono">${d.central===''?'':BRL(d.central)}</td><td class="mono">${d.systaag===''?'':BRL(d.systaag)}</td></tr>`,'número · cliente · valor · Central · SYSTAAG')+
   lista('Até 30/10 sem par na planilha (a equipe confere: é o mesmo trabalho com outro valor, ou a planilha não tem?)',por('sem_par'),f=>`<tr class="rowlink" style="cursor:pointer" onclick="location.hash='#/pospropostas/${E(f.pid)}'"><td>${E(f.numero)}</td><td>${E(f.nome)}</td><td>${fmtD(f.data)}</td><td class="mono">${BRL(f.valor)}</td></tr>`,'não somam venda até serem conferidas')+
   lista('Clientes que não existiam na Base (cadastro novo)',por('cliente_novo'),f=>`<tr><td><b>${E(f.nome)}</b></td><td class="sub">na Central: ${E(f.central)}</td></tr>`,'se for o mesmo cliente com outro nome, unir em Base › Clientes')+
   lista('Mesmo nome em mais de um cadastro (ficou no cadastro que já tem as obras)',por('cliente_em_varios_cadastros'),f=>`<tr><td><b>${E(f.nome)}</b></td><td class="sub">na Central: ${E(f.central)} · ${N0(f.varios)} cadastros com esse nome</td></tr>`,'os cadastros repetidos podem ser unidos em Base › Clientes')+
   lista('Local a definir (o cliente tem mais de uma obra)',por('local_a_definir'),f=>`<tr class="rowlink" style="cursor:pointer" onclick="location.hash='#/pospropostas/${E(f.pid)}'"><td>${E(f.numero)}</td><td>${E(f.nome)}</td><td class="sub">${E(f.endereco)}</td><td class="sub">${(f.obras||[]).map(E).join(' · ')}</td></tr>`,'número · cliente · endereço · obras possíveis')+
   lista('Pessoas da Central que ainda não estão no Pós-venda do SYSTAAG',por('pessoa_ausente'),f=>`<tr><td><b>${E(f.nome)}</b></td><td>${E(f.papel)}</td><td class="sub">${E(f.email)}</td></tr>`,'cadastrar em Base › Usuários e permissões')+
   lista('Plano que já existia (ficou um só)',por('plano_unido'),f=>`<tr><td>${E(f.numero)}</td><td>${E(f.nome)}</td><td class="sub">na Central: ${E(f.central)}</td></tr>`)+
   lista('Texto cortado no pacote',por('texto_cortado'),f=>`<tr><td>${E(f.nome)}</td><td>${fmtD(f.data)}</td><td class="sub">o campo "serviços" deste atendimento veio cortado; o texto inteiro está na Central</td></tr>`)+
   `<div class="card p-3 mb-3"><h6>O que o pacote não trouxe</h6><div>${N0(r.rels.reduce((n,x)=>n+(x.photos||[]).length,0))} fotos dos relatórios (só o nome e a descrição entraram) · documentos das pessoas · telefones dos contatos · a lista "Obras finalizadas" da Programação · o monitoramento (Savant, UniFi, energia).</div></div>`+
   (gestor()?`<div class="mb-3"><button class="btn btn-outline-danger btn-sm" onclick="COP.v247.ui.desfazer()">Desfazer a carga</button> <span class="sub" style="font-size:12px">tira exatamente o que entrou; antes, a Base vai para Base › Zona de risco</span></div>`:'')+
   `<div class="sub" style="font-size:12px">Fonte: ${E(fonte)} · a Central é só lida · para atualizar no dia da virada, lê-se a Central de novo e a carga reaplica sem duplicar.</div>`}

window.COP=window.COP||{};
COP.v247={ensaio,executar,reverter,numeros,contaCentral,FONTE,lerArquivo,temPacote:()=>!!D,ui:{
  arquivo(inp){const f=inp&&inp.files&&inp.files[0];if(!f)return;const rd=new FileReader();rd.onload=()=>{try{lerArquivo(rd.result);(window.__v247ui=window.__v247ui||{}).ensaio=ensaio();render()}catch(e){console.error('v247 arquivo',e);T_(()=>toast('Não consegui ler o arquivo: '+e.message,true))}};rd.readAsText(f)},
  ensaiar(){try{(window.__v247ui=window.__v247ui||{}).ensaio=ensaio();render()}catch(e){console.error('v247 ensaio',e);T_(()=>toast('O ensaio falhou: '+e.message,true))}},
  carregar(){const go=()=>{try{const n=executar();T_(()=>toast(n+' propostas da Central carregadas.'));render()}catch(e){console.error('v247',e);T_(()=>toast('A carga falhou: '+e.message,true))}};
    if(window.confirm('Carregar a Central na Base? 175 propostas, 169 atendimentos e 86 relatórios. Antes, a Base inteira vai para Base › Zona de risco.'))go()},
  desfazer(){const go=()=>{try{const n=reverter();T_(()=>toast('Carga desfeita: '+n+' propostas retiradas.'));render()}catch(e){console.error('v247',e)}};
    if(window.confirm('Desfazer a carga da Central? Sai exatamente o que a carga colocou. O que a equipe criou depois fica.'))go()}}};

try{SCREENS.poscentral=telaCentral;LABEL.poscentral='Conferência Central';SEC_OF.poscentral='pos';if(typeof OWNER==='object')OWNER.poscentral='pos';
  if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.poscentral=['propostas','at_atendimentos','at_fsr','at_relatorios'];
  const pos=NAV.find(s=>s.id==='pos');if(pos&&!pos.items.some(([k])=>k==='poscentral'))pos.items.push(['poscentral','Conferência Central']);
  const _rn=window.renderNav;window.renderNav=function(){const r=_rn.apply(this,arguments);try{if(S.__dept!=='pos')return r;const sn=document.getElementById('subnav');if(!sn||sn.querySelector('[data-v247]'))return r;
    const k=T_(()=>route().k,'');sn.insertAdjacentHTML('beforeend',`<a data-v247 href="#/poscentral" class="${k==='poscentral'?'on':''}">Conferência Central</a>`)}catch(e){}return r}}catch(e){console.error('v247 tela',e)}

/* ---------- v248 · AS TELAS DO PÓS-VENDA MOSTRAM OS MESMOS NÚMEROS DA CENTRAL (Bruno, 30/11/2026) ----------
   Propostas e planos, Atendimentos, Field Service, Cronograma, Relatórios de O.S. e Relatórios gerenciais passam a mostrar a
   OPERAÇÃO ATUAL: o que veio da Central e o que a equipe criar no SYSTAAG. O histórico da planilha CONTROLE DE AT (jan → 30/10)
   não some: fica a um clique ("Ver tudo") e a faixa no topo diz quanto ficou de fora — a conta fecha na tela.
   O recorte só vale enquanto uma dessas telas está aberta; Carteira, Resultado, metas e conferências continuam lendo tudo. */
const TELAS_ATUAL=new Set(['posvisao','pospropostas','posatend','posfield','poscrono','posrelos','posgerencial']);
const modoEscopo=()=>T_(()=>localStorage.getItem('systaag_pos_escopo'),'')==='tudo'?'tudo':'atual';
let escopoLigado=false,memo=null;
const daPlanilha=a=>a&&a.origem===FONTE_AT&&!a.central_id;
function idsAtuais(){if(memo)return memo;const ids=new Set();(S.db.at_propostas||[]).forEach(a=>{if(!daPlanilha(a))ids.add(a.id)});memo=ids;Promise.resolve().then(()=>{memo=null});return ids}
window.posEscopo={ligado:()=>escopoLigado,modo:modoEscopo,
  props(a){return escopoLigado?a.filter(x=>!daPlanilha(x)):a},
  cards(a){if(!escopoLigado)return a;const ids=idsAtuais();return a.filter(c=>c.origem!==FONTE_AT&&ids.has(c.proposal_id)&&!/^(at26|pa26|ps26)/.test(String(c.id)))},
  trocar(m){T_(()=>localStorage.setItem('systaag_pos_escopo',m==='tudo'?'tudo':'atual'));memo=null;render()}};
function faixaEscopo(){const db=S.db;const todas=db.at_propostas||[];const plan=todas.filter(daPlanilha),atual=todas.length-plan.length;const cs=db.at_atendimentos||[];
  const ligado=escopoLigado;escopoLigado=true;memo=null;const csAtual=window.posEscopo.cards(cs).length;escopoLigado=ligado;memo=null;
  const b=(m,t)=>`<a href="javascript:void 0" onclick="posEscopo.trocar('${m}')" style="font-weight:600">${t}</a>`;
  /* v256: uma linha só. A ponte continua explícita (parte + parte = total), mas sem virar parágrafo. */
  const n=(x)=>`<b>${N0(x)}</b>`;
  const pAtual=n(atual),pPlan=n(plan.length),pTot=N0(todas.length),cAtual=n(csAtual),cPlan=n(cs.length-csAtual),cTot=N0(cs.length);
  const conta=`${pAtual} + ${pPlan} da planilha = ${pTot} propostas e planos · ${cAtual} + ${cPlan} = ${cTot} atendimentos`;
  return `<div data-v248 class="sub" style="font-size:12.5px;margin:0 0 10px">${modoEscopo()==='atual'
    ?`Operação atual, igual à Central: ${conta}. ${b('tudo','Ver tudo')}`
    :`Tudo, com o histórico da planilha: ${conta}. ${b('atual','Ver só a operação atual')}`}</div>`}

/* ---------- v249/v250 · DO ANTIGO DASHBOARD SÓ FICA A VISÃO GERAL (Bruno, 30/11/2026) ----------
   Fila crítica, Clientes consolidados, Redes UniFi, Sistemas Savant, Energia e nobreaks e Eventos saem do menu do Pós-venda.
   Quem chegar por um link antigo cai na Visão geral. */
const FORA=['posfila','posclientes','posunifi','possavant','posenergia','poseventos','posmonit'];
function tirarMonitoramento(){try{const sel=FORA.map(k=>'a[href="#/'+k+'"]').join(',');document.querySelectorAll(sel).forEach(a=>{if(!a.closest('#main'))a.remove()})}catch(e){}}
try{const limpa=arr=>{if(!Array.isArray(arr))return;for(let i=arr.length-1;i>=0;i--){const it=arr[i];if(Array.isArray(it)&&FORA.includes(it[0]))arr.splice(i,1)}};
  (typeof NAV!=='undefined'?NAV:[]).forEach(sec=>{if(sec&&sec.id==='pos')limpa(sec.items)});
  T_(()=>{const C_=window.COP&&COP.NAV_POS;if(C_)limpa(C_.items)});
  const _rn2=window.renderNav;window.renderNav=function(){const r=_rn2.apply(this,arguments);tirarMonitoramento();return r};
  const vigia=()=>{try{const k=T_(()=>route().k,'');if(FORA.includes(k))location.hash='#/posvisao'}catch(e){}};window.addEventListener('hashchange',vigia);vigia()}catch(e){console.error('v249',e)}

/* ---------- v251 · DASHBOARD DE ATENDIMENTO + UM LUGAR NO MENU PARA CADA ITEM DA CENTRAL (Bruno, 30/11/2026) ----------
   A tela segue as regras da Central: só entram atendimentos até hoje; o mês/ano testam a sobreposição do período; a quinzena olha
   o dia de início; "Valor das propostas distintas" soma cada proposta uma vez (valor + adicional − desconto); "Valor dos atendimentos
   concluídos" usa a cobrança gerada no relatório ou o valor de cobrança do atendimento. Lê só a Base. */
const dashUi=()=>{const u=(window.__posdash=window.__posdash||{});if(u.mes===undefined&&!u.tudo)u.mes=hoje().slice(0,7);return u};
function dashLinhas(u){const db=S.db;const ant=escopoLigado;escopoLigado=modoEscopo()==='atual'&&!!(db._v247&&db._v247.quando);memo=null;
  const cs=window.posEscopo.cards(db.at_atendimentos||[]);const pOf={};(db.at_propostas||[]).forEach(a=>pOf[a.id]=a);escopoLigado=ant;memo=null;
  const fsr=db.at_fsr||{};const relC={};(db.at_relatorios||[]).forEach(r=>{if(r.card_id)relC[r.card_id]=r});const hj=hoje();
  return cs.filter(c=>c.start_date&&c.start_date<=hj).map(c=>{const p=pOf[c.proposal_id]||{};const st=(fsr[c.id]&&fsr[c.id].status)||'PENDENTE';const r=relC[c.id];
    return {c,p,st,rel:!!r,total:(p.proposal_value_cents||0)+(p.additional_value_cents||0)-(p.discount_value_cents||0),
      serv:st==='CONCLUIDO'?((r&&r.billing_status==='GERADA'?r.billed_amount_cents:c.billing_amount_cents)):null}})
   .filter(x=>{const c=x.c,ini=c.start_date,fim=c.end_date||c.start_date;
     if(u.tec&&!(c.technicians||[]).includes(u.tec))return false;if(u.st&&x.st!==u.st)return false;if(u.grupo&&(x.p.request_group||'')!==u.grupo)return false;
     if(u.dia&&!(ini<=u.dia&&u.dia<=fim))return false;if(u.mes&&!(ini.slice(0,7)<=u.mes&&u.mes<=fim.slice(0,7)))return false;if(u.ano&&!(ini.slice(0,4)<=u.ano&&u.ano<=fim.slice(0,4)))return false;
     if(u.half==='1'&&!(+ini.slice(8,10)<=15))return false;if(u.half==='2'&&!(+ini.slice(8,10)>=16))return false;return true})
   .sort((a,b)=>a.c.start_date<b.c.start_date?1:a.c.start_date>b.c.start_date?-1:String(a.p.proposal_number||'')<String(b.p.proposal_number||'')?1:-1)}
function dashNumeros(rows){const m={};rows.forEach(x=>{m[x.c.proposal_id||x.c.id]=x.total});return {n:rows.length,concl:rows.filter(x=>x.st==='CONCLUIDO').length,rel:rows.filter(x=>x.rel).length,
  prop:Object.values(m).reduce((a,b)=>a+b,0),serv:rows.reduce((a,x)=>a+(x.serv||0),0)}}
const ST_NOME={PENDENTE:'Pendente',EM_ANDAMENTO:'Em andamento',CONCLUIDO:'Concluído'};
function telaDash(){const u=dashUi();const rows=dashLinhas(u);const k=dashNumeros(rows);const db=S.db;
  const todos=dashLinhas({});const tecs=[...new Set(todos.flatMap(x=>x.c.technicians||[]))].sort((a,b)=>a.localeCompare(b,'pt-BR'));const grupos=[...new Set(todos.map(x=>x.p.request_group).filter(Boolean))].sort();
  const set=(campo,v)=>`COP.v247.dash.set('${campo}',${v})`;const op=(v,t,sel)=>`<option value="${E(v)}" ${sel===v?'selected':''}>${E(t)}</option>`;
  const hj=hoje();const mesAtual=hj.slice(0,7),qAtual=+hj.slice(8,10)<=15?'1':'2';
  const atalho=(t,on,lig)=>`<button class="btn btn-sm ${lig?'btn-dark':'btn-outline-secondary'}" onclick="${on}">${t}</button>`;
  const fl=(l,h)=>`<div class="col-md-3 col-6"><div class="sub" style="font-size:11px">${l}</div>${h}</div>`;
  const sel=(campo,ops)=>`<select class="form-select form-select-sm" onchange="${set(campo,'this.value')}">${ops}</select>`;
  const semFiltro=!u.mes&&!u.ano&&!u.dia&&!u.half&&!u.tec&&!u.st&&!u.grupo;
  return head('Dashboard de Atendimento','Indicadores até hoje. Atendimentos futuros ficam fora dos totais.')+
   `<div class="row g-3 mb-3 dash5">${tile('ATENDIMENTOS',N0(k.n),'no período escolhido','',"COP.v247.dash.set('st','')")}${tile('CONCLUÍDOS',N0(k.concl),'clique para ver só os concluídos','gr',"COP.v247.dash.set('st','CONCLUIDO')")}${tile('RELATÓRIOS ENVIADOS',N0(k.rel),'atendimentos com relatório','',"location.hash='#/posrelos'")}${tile('VALOR DAS PROPOSTAS DISTINTAS',BRL(k.prop),'cada proposta conta uma vez','')}${tile('VALOR DOS ATENDIMENTOS CONCLUÍDOS',BRL(k.serv),'cobrança informada nos concluídos','')}</div>
    <div class="d-flex gap-2 flex-wrap mb-2">${atalho('Mês atual',"COP.v247.dash.atalho('mes')",u.mes===mesAtual&&!u.half&&!u.ano&&!u.dia)}${atalho('Quinzena atual',"COP.v247.dash.atalho('quinzena')",u.mes===mesAtual&&u.half===qAtual)}${atalho('Todo o histórico',"COP.v247.dash.atalho('tudo')",semFiltro)}</div>
    <div class="card p-3 mb-3"><div class="row g-2">
     ${fl('Técnico',sel('tec',op('','Todos os técnicos',u.tec||'')+tecs.map(t=>op(t,t,u.tec||'')).join('')))}
     ${fl('Status',sel('st',op('','Todos os atendimentos',u.st||'')+Object.keys(ST_NOME).map(s=>op(s,ST_NOME[s],u.st||'')).join('')))}
     ${fl('Dia',`<input type="date" class="form-control form-control-sm" value="${E(u.dia||'')}" onchange="${set('dia','this.value')}">`)}
     ${fl('Mês',`<input type="month" class="form-control form-control-sm" value="${E(u.mes||'')}" onchange="${set('mes','this.value')}">`)}
     ${fl('Ano',`<input type="number" min="2020" max="2100" placeholder="Todos" class="form-control form-control-sm" value="${E(u.ano||'')}" onchange="${set('ano','this.value')}">`)}
     ${fl('Quinzena',sel('half',op('','Mês completo',u.half||'')+op('1','1ª · dias 1 a 15',u.half||'')+op('2','2ª · dias 16 ao último',u.half||'')))}
     ${fl('Grupo da solicitação',sel('grupo',op('','Todos os grupos',u.grupo||'')+grupos.map(g=>op(g,g,u.grupo||'')).join('')))}
    </div></div>
    <div class="card p-0 mb-3"><div class="table-responsive"><table class="table table-sm mb-0"><tr><th>Data</th><th>Proposta / Cliente</th><th>Técnicos</th><th>Grupo</th><th>Status</th><th class="text-end">Valor proposta</th><th class="text-end">Valor atendimento</th></tr>
     ${rows.slice(0,400).map(x=>`<tr class="rowlink" style="cursor:pointer" onclick="location.hash='#/pospropostas/${E(x.c.proposal_id)}'"><td>${fmtD(x.c.start_date)}</td><td><b>${E(x.p.proposal_number||'—')}</b><div class="sub" style="font-size:12px">${E(x.p.client_name||x.c.client_name||'')}</div></td><td>${(x.c.technicians||[]).map(E).join(', ')||'—'}</td><td>${E(x.p.request_group||'—')}</td><td>${E((ST_NOME[x.st]||x.st).toUpperCase())}</td><td class="mono text-end">${BRL(x.total)}</td><td class="mono text-end">${x.serv==null?'—':BRL(x.serv)}</td></tr>`).join('')||'<tr><td colspan="7" class="sub p-3">Nenhum atendimento neste período.</td></tr>'}
    </table></div></div>${rows.length>400?`<div class="sub mb-3" style="font-size:12px">Mostrando os 400 mais recentes de ${N0(rows.length)}. Os números do alto contam todos.</div>`:''}`}
COP.v247.dash={set(c,v){const u=dashUi();u[c]=v||'';if(c==='mes'||c==='ano'||c==='dia')u.tudo=!u.mes&&!u.ano&&!u.dia;render()},
  atalho(q){const u=dashUi();const hj=hoje();Object.assign(u,{dia:'',ano:'',half:'',tudo:false});if(q==='mes')u.mes=hj.slice(0,7);if(q==='quinzena'){u.mes=hj.slice(0,7);u.half=+hj.slice(8,10)<=15?'1':'2'}if(q==='tudo'){u.mes='';u.tec='';u.st='';u.grupo='';u.tudo=true}render()},
  numeros:u=>dashNumeros(dashLinhas(u||{}))};
try{SCREENS.posdash=telaDash;LABEL.posdash='Dashboard de Atendimento';SEC_OF.posdash='pos';if(typeof OWNER==='object')OWNER.posdash='pos';
  if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.posdash=['propostas','at_atendimentos','at_fsr','at_relatorios'];TELAS_ATUAL.add('posdash');
  const pos=NAV.find(s=>s.id==='pos');if(pos&&!pos.items.some(([k])=>k==='posdash'))pos.items.push(['posdash','Dashboard de Atendimento']);
  /* v252 (Bruno, 30/11/2026): o menu do Pós-venda segue a ORDEM DO TRABALHO, com os nomes que a equipe já usa na Central.
     O pedido tem duas portas (garantia começa num chamado; serviço pago começa numa proposta). O que não é do dia a dia fica
     no grupo "Mais", fechado. As permissões e os contadores vêm do menu que o sistema já montou — aqui só muda a ordem. */
  /* v253 (Bruno, 30/11/2026): menu limpo, igual ao dos outros departamentos — lista simples, sem números nem legendas.
     A ordem continua sendo a do trabalho: pedido → agendamento → campo → relatório. */
  /* v258 (Bruno, 30/11/2026): a ordem do trabalho numerada — 1,2,3,4,5 — deixa claro onde tudo começa.
     O título do grupo é "Operacional", como nos outros departamentos. O que não é do dia a dia fica em "Mais", fechado. */
  const PASSOS=[
    {n:'1',t:'O pedido do cliente',itens:[['chamados','Chamados','garantia'],['pospropostas','Propostas AT','serviço pago'],['PLANOS','Planos de serviço','']]},
    {n:'2',itens:[['posatend','Agendamento','']]},
    {n:'3',itens:[['posfield','Field Service','']]},
    {n:'4',itens:[['posrelos','Relatórios','']]},
    {n:'5',t:'Os números',itens:[['posdash','Dashboard de Atendimento',''],['posgerencial','Relatórios gerenciais','']]}];
  const MAIS=['posandamento','poscrono','posobras','posresultado','posusuarios','poscarteira','posconfat','poscentral'];
  const NOVO_NOME={pospropostas:'Propostas AT',posrelos:'Relatórios'};Object.keys(NOVO_NOME).forEach(k=>{LABEL[k]=NOVO_NOME[k]});
  const poeNoMenu=()=>{try{if(S.__dept!=='pos')return;const sn=document.getElementById('subnav');if(!sn||sn.querySelector('[data-v252]'))return;const k=T_(()=>route().k,'');
    const tem={};[...sn.querySelectorAll('a[href^="#/"]')].forEach(a=>{const key=a.getAttribute('href').slice(2);if(!tem[key])tem[key]={txt:(a.childNodes[0]&&a.childNodes[0].textContent||a.textContent).trim(),cnt:(a.querySelector('.cnt')||{}).outerHTML||''}});
    if(!tem.posvisao&&!tem.pospropostas&&!tem.posfield)return;   /* menu ainda não montado */
    if(tem.pospropostas){tem.posatend=tem.posatend||{txt:'Agendamento',cnt:''};tem.PLANOS={txt:'Planos de serviço',cnt:''}}
    if(tem.posfield||tem.posgerencial)tem.posdash=tem.posdash||{txt:'Dashboard de Atendimento',cnt:''};
    const planos=k==='pospropostas'&&T_(()=>COP.ui.pospropostas.tipo==='SERVICE_PLAN',false);const usados=new Set(['posvisao']);
    const num=n=>`<span class="pos-n">${n}</span>`;
    const dica=d=>d?`<span class="pos-dica">${d}</span>`:'';
    const link=(key,nome,d,pre)=>{usados.add(key);if(!tem[key])return '';const on=key==='PLANOS'?planos:(key===k&&!(key==='pospropostas'&&planos));
      const href=key==='PLANOS'?'#/pospropostas':'#/'+key;const oc=key==='PLANOS'?' onclick="COP.v247.irPlanos();return false"':key==='pospropostas'?' onclick="COP.v247.irPropostas()"':'';
      return `<a data-v252 href="${href}"${oc} class="pos-item ${on?'on':''}${pre?'':' pos-filho'}">${pre||''}<span>${nome}${dica(d)}</span>${tem[key].cnt}</a>`};
    let h=`<h6>Pós-venda</h6>`+(tem.posvisao?`<a data-v252 href="#/posvisao" class="${k==='posvisao'?'on':''}">Visão geral</a>`:'')+`<h6 style="margin-top:14px">Operacional</h6>`;
    PASSOS.forEach(ps=>{const vis=ps.itens.filter(([key])=>tem[key]);ps.itens.forEach(([key])=>usados.add(key));if(!vis.length)return;
      if(ps.t)h+=`<div class="pos-passo">${num(ps.n)}${ps.t}</div>`+vis.map(([key,nome,d])=>link(key,nome,d,'')).join('');
      else h+=vis.map(([key,nome,d])=>link(key,nome,d,num(ps.n))).join('')});
    const resto=MAIS.filter(key=>tem[key]).concat(Object.keys(tem).filter(key=>!usados.has(key)&&!MAIS.includes(key)));
    if(resto.length){const guia=T_(()=>!!(window.V148&&V148.ligado())||!!(window.GUIA&&GUIA.estado().on),false);const aberto=T_(()=>COP.ui.posnav&&COP.ui.posnav.Mais===true,false)||resto.includes(k)||guia;
      /* v300 (11/12/2026, auditoria camada 24 · um lugar por função): o grupo "Mais" existe em TODAS as telas do Pós-venda — fechado continua fechado (decisão de 30/11), só não some do menu */
      h+=`<h6 class="pos-mais" style="margin-top:14px" role="button" tabindex="0" aria-expanded="${aberto?'true':'false'}" onclick="COP.ui.posnav=COP.ui.posnav||{};COP.ui.posnav.Mais=${aberto?'false':'true'};renderNav()">Mais<i class="bi bi-chevron-${aberto?'down':'right'}"></i></h6>`+
        resto.map(key=>`<a data-v252 href="#/${key}" class="${key===k?'on':''}"${aberto?'':' hidden'}>${E(tem[key].txt)}${tem[key].cnt}</a>`).join('')}
    sn.innerHTML=h;
    if(!document.getElementById('v258-css')){const st=document.createElement('style');st.id='v258-css';st.textContent=
      `#subnav .pos-passo{display:flex;align-items:center;padding:9px 10px 3px;font-size:13px;font-weight:600;color:var(--tx)}
       #subnav .pos-n{display:inline-flex;align-items:center;justify-content:center;width:19px;height:19px;border-radius:50%;flex:none;margin-right:9px;
         font-size:11px;font-weight:700;background:var(--bd,#e2e8f0);color:var(--tx,#0f172a)}
       #subnav .pos-item{display:flex;align-items:center;justify-content:flex-start;gap:0}
       #subnav .pos-item>span{display:flex;align-items:center;white-space:nowrap;min-width:0}
       #subnav .pos-item>.cnt{margin-left:auto}
       #subnav .pos-item.pos-filho{padding-left:38px}
       #subnav .pos-dica{font-size:11px;font-weight:400;margin-left:6px;color:var(--mut,#64748b)}
       #subnav .pos-mais{cursor:pointer;display:flex;justify-content:space-between;align-items:center}
       #subnav .pos-mais i{font-size:10px}`;document.head.appendChild(st)}
  }catch(e){console.error('v258 menu',e)}};
  /* ───────── v261 · CONFERÊNCIA CAMPO A CAMPO (Bruno, 30/11/2026) ─────────
   Não basta os totais baterem: cada proposta, cada atendimento e cada relatório tem de ter o mesmo conteúdo
   campo a campo. Esta função compara o pacote da Central com o que está na Base e devolve três listas:
   diferenças (campo que mudou), ausentes (registro que só existe de um lado) e nao_trazidos (campo que a
   Central tem e o SYSTAAG não guarda — decisão de projeto, não erro). */
const IGN_P=new Set(['id','photos']);
const IGN_C=new Set(['id','proposal_id']);
const IGN_R=new Set(['id','card_id','contact_phone','contact_email','photos','created_by_user_id','updated_by']);
/* campos do cartão que a carga realmente copia — os outros entram em "não trazidos" */
const CARD_OK=['start_date','end_date','period','vehicle','services','reason','technicians','created_at','created_by','billing_amount_cents'];
const nz=v=>{if(v===null||v===undefined)return '';if(Array.isArray(v))return v.map(nz).join('|');
  if(typeof v==='object')return JSON.stringify(v);
  const s=String(v).trim();return s==='null'||s==='undefined'?'':s};
const igual=(a,b)=>{const x=nz(a),y=nz(b);if(x===y)return true;
  const nx=Number(String(x).replace(',','.')),ny=Number(String(y).replace(',','.'));
  if(isFinite(nx)&&isFinite(ny)&&x!==''&&y!=='')return Math.abs(nx-ny)<0.005;
  /* datas: "2026-11-30 09:00:00" e "2026-11-30T09:00" são a mesma hora */
  const dx=String(x).replace('T',' ').replace(/:00$/,''),dy=String(y).replace('T',' ').replace(/:00$/,'');
  return dx===dy};
function conferirTudo(d){const db=S.db;if(!d)throw new Error('Sem o pacote da Central para comparar.');
  const difs=[],ausentes=[],naoTrazidos={};
  const marcaNT=(tipo,campo)=>{const k=tipo+'·'+campo;naoTrazidos[k]=(naoTrazidos[k]||0)+1};
  const idxP={},idxC={},idxR={};
  (db.at_propostas||[]).forEach(p=>{const a=p&&(p.at||p);if(a&&a.central_id)idxP[a.central_id]=a});
  (db.at_atendimentos||[]).forEach(c=>{if(c&&c.central_id)idxC[c.central_id]=c});
  (db.at_relatorios||[]).forEach(r=>{if(r&&r.central_id)idxR[r.central_id]=r});
  (d.propostas||[]).forEach(p=>{const a=idxP[p.id];
    if(!a){ausentes.push({tipo:'proposta',numero:p.proposal_number||'',nome:p.client_name||'',onde:'só na Central'});return}
    Object.keys(p).forEach(k=>{if(IGN_P.has(k))return;
      if(!(k in a)){if(nz(p[k])!=='')marcaNT('proposta',k);return}
      if(!igual(p[k],a[k]))difs.push({tipo:'proposta',registro:(p.proposal_number||p.id),nome:p.client_name||'',campo:k,central:nz(p[k]).slice(0,120),systaag:nz(a[k]).slice(0,120)})})});
  Object.keys(idxP).forEach(cid=>{if(!(d.propostas||[]).some(p=>p.id===cid))ausentes.push({tipo:'proposta',numero:(idxP[cid].proposal_number||''),nome:idxP[cid].client_name||'',onde:'só no SYSTAAG'})});
  (d.cards||[]).forEach(c=>{const a=idxC[c.id];
    if(!a){ausentes.push({tipo:'atendimento',numero:c.id,nome:'',onde:'só na Central'});return}
    Object.keys(c).forEach(k=>{if(IGN_C.has(k))return;
      if(CARD_OK.indexOf(k)<0){if(nz(c[k])!=='')marcaNT('atendimento',k);return}
      if(!igual(c[k],a[k]))difs.push({tipo:'atendimento',registro:c.id,nome:a.services||'',campo:k,central:nz(c[k]).slice(0,120),systaag:nz(a[k]).slice(0,120)})})});
  Object.keys(idxC).forEach(cid=>{if(!(d.cards||[]).some(c=>c.id===cid))ausentes.push({tipo:'atendimento',numero:cid,nome:'',onde:'só no SYSTAAG'})});
  (d.relatorios||[]).forEach(r=>{const a=idxR[r.id];
    if(!a){ausentes.push({tipo:'relatório',numero:r.os_title||r.id,nome:r.client_name||'',onde:'só na Central'});return}
    Object.keys(r).forEach(k=>{if(IGN_R.has(k))return;
      if(!(k in a)){if(nz(r[k])!=='')marcaNT('relatório',k);return}
      if(!igual(r[k],a[k]))difs.push({tipo:'relatório',registro:r.os_title||r.id,nome:r.client_name||'',campo:k,central:nz(r[k]).slice(0,120),systaag:nz(a[k]).slice(0,120)})});
    const nC=(r.photos||[]).length,nS=(a.photos||[]).length;
    if(nC!==nS)difs.push({tipo:'relatório',registro:r.os_title||r.id,nome:r.client_name||'',campo:'fotos (quantidade)',central:String(nC),systaag:String(nS)})});
  Object.keys(idxR).forEach(rid=>{if(!(d.relatorios||[]).some(r=>r.id===rid))ausentes.push({tipo:'relatório',numero:(idxR[rid].os_title||rid),nome:idxR[rid].client_name||'',onde:'só no SYSTAAG'})});
  return {difs,ausentes,naoTrazidos,
    resumo:{propostas:(d.propostas||[]).length,atendimentos:(d.cards||[]).length,relatorios:(d.relatorios||[]).length,
      diferencas:difs.length,ausentes:ausentes.length,camposNaoTrazidos:Object.keys(naoTrazidos).length}}}
COP.v247.conferirTudo=(d)=>conferirTudo(d||D);
COP.v247.irPropostas=()=>{T_(()=>{if(COP.ui.pospropostas&&COP.ui.pospropostas.tipo==='SERVICE_PLAN'){COP.ui.pospropostas.tipo='';if(location.hash==='#/pospropostas')setTimeout(render,0)}})};
  COP.v247.irPlanos=()=>{T_(()=>{COP.ui.pospropostas=COP.ui.pospropostas||{};COP.ui.pospropostas.tipo='SERVICE_PLAN'});if(location.hash==='#/pospropostas')render();else location.hash='#/pospropostas'};
  const _rn3=window.renderNav;window.renderNav=function(){const r=_rn3.apply(this,arguments);poeNoMenu();return r};COP.v247._menu=poeNoMenu}catch(e){console.error('v251',e)}

/* as regras do dia a dia valem para o que a equipe criar daqui para a frente */
try{const _rm=window.renderMain;window.renderMain=function(){let k='',carregado=false;
  try{const db=S.db;carregado=!!(db&&!db.af113_zero&&!treino()&&db._v247&&db._v247.quando);if(carregado&&regrasCentral(db))T_(()=>save());
    k=T_(()=>route().k,'');memo=null;escopoLigado=carregado&&TELAS_ATUAL.has(k)&&modoEscopo()==='atual'}catch(e){escopoLigado=false}
  const r=_rm.apply(this,arguments);tirarMonitoramento();T_(()=>COP.v247._menu&&COP.v247._menu());
  try{if(carregado&&TELAS_ATUAL.has(k)){const m=document.getElementById('main');if(m&&!m.querySelector('[data-v248]'))m.insertAdjacentHTML('afterbegin',faixaEscopo())}}catch(e){}
  return r}}catch(e){}
})();
