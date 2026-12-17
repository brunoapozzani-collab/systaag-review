/* =====================================================================================================
   v324 · CRONOGRAMA DE PROJETOS — PROJETOS PASSA A TRABALHAR COMO A EQUIPE TRABALHA HOJE (Bruno, 17/12/2026)
   Bruno: "in projects it is not done correctly. Look how they do it today with the dates and everything."
   Como a equipe faz hoje (planilha "Cronograma TAAG — nova versão", uma aba por cliente):
     · 5 entregas sempre iguais: 1.1 Anteprojeto (Estudo de Pontos) · 1.2 Projeto Executivo (Infraestrutura) ·
       1.3 Quadro de Automação + Cargas · 1.4 Projeto de Forro (Caixas Acústicas) · 1.5 Lista de Equipamentos e TVs;
     · dois modelos: "Sistema completo" e "Só projeto" (blocos A. Fechamento de projeto / B. Após fechamento do sistema);
     · cada entrega tem Responsável, Dependência (o que precisa chegar antes), Início, Entrega, duração em dias úteis, %, Status;
     · as datas ficam "a definir" até a dependência chegar; quando as datas mudam, o cronograma é reemitido (Rev 00, 01…).
   As decisões do Bruno (17/12/2026):
     1. O Cronograma SUBSTITUI os 12 entregáveis do Painel de Controle nas telas de Projetos.
     2. A entrega começa quando a dependência chega: marcar "Chegou" grava o Início naquele dia e a Entrega é calculada
        (Início + dias úteis, a mesma conta da planilha; seg–sex). A Entrega continua editável.
     3. Histórico completo: toda mudança de data guarda a revisão anterior inteira (datas antigas, quem, quando, por quê).
     4. A planilha entra EXATAMENTE como está (inclusive os status desatualizados). O que não bate é mostrado como
        "a conferir" para a equipe corrigir — o sistema não corrige sozinho.
   Uma fonte só: a tabela S.db.prj_cronogramas (sobe para a base compartilhada como as outras). Os modelos ficam em
   S.db.prj_crono_modelos. A carga da planilha roda UMA vez por base (marca S.db.prj_crono_meta._v324), nunca no Modo treino.
   Telas: Projetos › Cronograma de projetos (nova) · a página da obra (cartão do cronograma no lugar do cartão dos 12,
   aba "Revisões") · Projetos por obra (coluna Cronograma) · Painel de projetos (números do cronograma).
   O portão "Especificação técnica antes da instalação" e o "Fluxo de projetos · cadeia com portões" NÃO foram mexidos:
   eles liberam a Operação e continuam lendo o que liam.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v324)return;window.__v324=true;
if(typeof S==='undefined'||!S||!S.db||!window.COP)return;
const C=window.COP;const V=window.V324={};const MOD='projetos';
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N0=n=>Number(n||0).toLocaleString('pt-BR');
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
const ISO=/^\d{4}-\d{2}-\d{2}$/;const isD=v=>typeof v==='string'&&ISO.test(v);
const hoje=()=>C.today();
const fD=v=>isD(v)?C.fmtD(v):(v==null||v===''?'—':String(v));
const num=v=>typeof v==='number'&&isFinite(v)?v:(/^\s*\d+(?:[.,]\d+)?\s*$/.test(String(v==null?'':v))?+String(v).replace(',','.'):null);
const clone=x=>JSON.parse(JSON.stringify(x));
const agora=()=>new Date().toISOString();
const PADRAO={'1.1':5,'1.2':15,'1.3':7,'1.4':7,'1.5':5};
const STS=['Não iniciado','Em andamento','Concluído','Em atraso'];
const IDS=['1.1','1.2','1.3','1.4','1.5'];
const conc=it=>/^conclu/i.test(String(it&&it.status||''));
const andam=it=>/andamento/i.test(String(it&&it.status||''));
const naoIni=it=>/n[aã]o\s*iniciad/i.test(String(it&&it.status||''));
const atrasado=it=>!!it&&isD(it.entrega)&&it.entrega<hoje()&&!conc(it);
const pctN=it=>{const p=num(it&&it.pct);return p==null?null:(p<=1?p*100:p)};
/* o que não bate na planilha — mostrado, nunca corrigido sozinho */
const conferir=it=>{const r=[];if(!it)return r;
  if(conc(it)&&!(pctN(it)>0))r.push('Concluído com 0%');
  if(naoIni(it)&&isD(it.inicio)&&it.inicio<hoje())r.push('Não iniciado, mas o início já passou');
  if(isD(it.inicio)&&isD(it.entrega)&&it.entrega<it.inicio)r.push('Entrega antes do início');
  if(andam(it)&&isD(it.entrega)&&it.entrega<hoje())r.push('Em andamento com a entrega vencida');
  return r};
V.conferir=conferir;V.atrasado=atrasado;
/* Início + n dias úteis (seg–sex) — a mesma conta que a planilha faz (ex.: 24/09 + 15 = 15/10) */
const addUteis=(iso,n)=>{const d=new Date(iso+'T12:00:00');let k=0;n=Math.max(0,Math.round(+n||0));while(k<n){d.setDate(d.getDate()+1);const w=d.getDay();if(w!==0&&w!==6)k++}
  return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
V.addUteis=addUteis;
const quem=()=>{const l=T(()=>localStorage.getItem('systaag_quem'),'')||'';const u=T(()=>(S.db.usuarios||[]).find(x=>x.login===l),null);return (u&&u.nome)||l||'—'};
const pode=()=>T(()=>window.V315PP&&V315PP.pode?V315PP.pode.projetos():true,true);
const bloqueia=()=>{T(()=>toast('O seu perfil só consulta Projetos — peça a quem é de Projetos ou a um Gestor.',true));};

/* ───── a tabela ───── */
const tab=()=>{if(!Array.isArray(S.db.prj_cronogramas))S.db.prj_cronogramas=[];return S.db.prj_cronogramas};
const vivos=()=>tab().filter(r=>r&&!r._apagado);
const obraDe=r=>r&&r.obra_id?T(()=>C.obra(r.obra_id),null):null;
const daObra=oid=>vivos().find(r=>r.obra_id===oid)||null;
const porId=id=>tab().find(r=>r&&r.id===id)||null;
V.daObra=daObra;V.todos=vivos;
const nomeRec=r=>{const o=obraDe(r);return o?C.obraNome(o):(r.cliente||r.aba||r.id)};
const novoId=()=>{let n=tab().length+1;const ja=new Set(tab().map(r=>r&&r.id));let id;do{id='PCR-'+String(n++).padStart(4,'0')}while(ja.has(id));return id};
const modelos=()=>{const m=S.db.prj_crono_modelos;if(Array.isArray(m)&&m.length)return m;
  const D=window.V324_DADOS;return D?D.abas.filter(a=>!a.cliente).map(modeloDe):[]};
const modeloDe=a=>({id:a.modelo,nome:a.modelo==='completo'?'Sistema completo':'Só projeto',aba:a.aba,rev:a.rev,
  itens:a.itens.map(i=>Object.assign({},i,{inicio:'a definir',entrega:'a definir',inicio_2:undefined,pct:0,status:'Não iniciado',rev:null,obs:null,depRecebida:null,dias:num(i.dias)!=null?i.dias:PADRAO[i.id]||5}))});
const emAnd=()=>{const F=window.__V123F;const fora=F&&typeof F.prosp==='function'&&!(F.showing&&F.showing())?F.prosp:null;
  return S.db.obras.filter(o=>o&&!o.merged_into&&C.situacao(o)==='Em andamento'&&!(fora&&fora(o)))};
const projetistasDe=o=>T(()=>window.V316_projNomes?V316_projNomes(o):String(o.respProjetos||'').split('/').map(s=>s.trim()).filter(n=>n&&n!=='-'),[]);

/* ───── ligar cada aba da planilha à obra da Base (pelo nome; na dúvida, NÃO liga — vai para "Ligar à obra") ───── */
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
const STOP=new Set(['e','de','da','do','dos','das','rj','sp','escritorio','casa','apto','sta','obra','loja','residencia']);
const toks=s=>norm(s).replace(/[^a-z ]/g,' ').split(/\s+/).filter(w=>w.length>=3&&!STOP.has(w));
const semNum=s=>String(s||'').replace(/^\s*Obra\s*n?º?\s*\d+\s*[—–-]\s*/i,'');
const sigla=s=>{const m=semNum(s).match(/^\s*([A-Z]{2,5})(?:\s+RJ)?\s*[-–I|]/);return m?m[1]:''};
const chave=a=>String(a.cliente||a.aba||'').replace(/^\s*[A-Z]{2,5}\s*[-–I|]\s*/,'').replace(/\s*[-–]\s*[A-Z]{2,5}\s*$/,'').replace(/\s+-?\s*R\d{2}\s*$/,'').trim();
function casar(a){const nome=chave(a);const sg=sigla(a.cliente)||sigla(a.aba);const t=new Set(toks(nome));
  if(!t.size)return {o:null,score:0,motivo:'a aba não tem nome de cliente'};
  const lista=S.db.obras.filter(o=>o&&!o.merged_into&&!o._apagado).map(o=>{const txt=C.obraNome(o)+' '+T(()=>(C.clienteDaObra(o)||{}).nome,'');const ot=new Set(toks(txt));let n=0;t.forEach(w=>{if(ot.has(w))n++});
    const s=sg&&sigla(C.obraNome(o))===sg?1:0;const igual=n===t.size&&n===toks(semNum(C.obraNome(o)).replace(/^\s*[A-Z]{2,5}(?:\s+RJ)?\s*[-–I|]\s*/,'')).filter((w,k,a)=>a.indexOf(w)===k).length?0.5:0;return {o,n,s,v:n+s+igual,and:C.situacao(o)==='Em andamento'?1:0}})
    .filter(x=>x.n>=2||(x.n===1&&(t.size===1||x.s)))
    .sort((x,y)=>y.v-x.v||y.and-x.and);
  if(!lista.length)return {o:null,score:0,motivo:'nenhuma obra da Base com esse nome',cands:[]};
  const a0=lista[0],b0=lista[1];const cands=lista.slice(0,5).map(x=>x.o.id);
  if(b0&&b0.v===a0.v&&b0.and===a0.and)return {o:null,score:0,motivo:'mais de uma obra possível: '+lista.slice(0,3).map(x=>C.obraNome(x.o)).join(' · '),cands};
  return {o:a0.o,score:a0.v+a0.and/10,cands}}
V.casar=casar;

/* ───── a carga da planilha (uma vez por base) ───── */
function carga(){const D=window.V324_DADOS;if(!D)return null;const t=agora();
  const cli=D.abas.filter(a=>a.cliente);const grupos=new Map();
  cli.forEach(a=>{const k=toks(chave(a)).sort().join(' ')||a.aba;if(!grupos.has(k))grupos.set(k,[]);grupos.get(k).push(a)});
  const recs=[];
  grupos.forEach(g=>{g.sort((x,y)=>(num(x.rev)||0)-(num(y.rev)||0));const cur=g[g.length-1];const m=casar(cur);
    recs.push({id:'',obra_id:m.o?m.o.id:null,ligacao:{score:m.score,motivo:m.o?'ligada pelo nome':m.motivo,cands:m.cands||[],auto:true},
      cliente:cur.cliente,aba:cur.aba,abas:g.map(a=>a.aba),modelo:cur.modelo,rev:cur.rev==null?'':String(cur.rev),
      itens:clone(cur.itens).map(i=>Object.assign(i,{depRecebida:null})),
      revisoes:g.slice(0,-1).map(a=>({rev:a.rev==null?'':String(a.rev),ate:null,quem:'Planilha da equipe de Projetos',origem:'aba "'+a.aba+'"',motivo:'revisão anterior que estava na planilha',itens:clone(a.itens)})),
      eventos:[{em:t,quem:'Carga da planilha',txt:'Cronograma carregado como estava na planilha ('+D.fonte+' · '+g.map(a=>'aba "'+a.aba+'"').join(', ')+')'}],
      origem:D.fonte+' · aba "'+cur.aba+'"',criadoEm:t,atualizadoEm:t})});
  /* duas abas diferentes na mesma obra: fica a que casou melhor, a outra vai para "Ligar à obra" */
  const por={};recs.forEach(r=>{if(r.obra_id)(por[r.obra_id]=por[r.obra_id]||[]).push(r)});
  Object.keys(por).forEach(k=>{const l=por[k];if(l.length<2)return;l.sort((a,b)=>b.ligacao.score-a.ligacao.score);
    l.slice(1).forEach(r=>{r.ligacao.motivo='a obra '+T(()=>C.obraNome(C.obra(k)),k)+' já ficou com a aba "'+l[0].aba+'"';r.obra_id=null})});
  recs.forEach(r=>{if(r.obra_id&&daObra(r.obra_id)){r.ligacao.motivo='esta obra já tinha cronograma no SYSTAAG';r.obra_id=null}});
  return {recs,modelos:D.abas.filter(a=>!a.cliente).map(modeloDe)}}
V.simula=()=>carga();
function aplica(){try{
  if(treino()||!S.db)return;const M=S.db.prj_crono_meta=S.db.prj_crono_meta||{};if(M._v324)return;
  const r=carga();if(!r)return;
  if(!Array.isArray(S.db.prj_crono_modelos)||!S.db.prj_crono_modelos.length)S.db.prj_crono_modelos=r.modelos;
  r.recs.forEach(x=>{x.id=novoId();tab().push(x)});
  M._v324={em:agora(),abas:window.V324_DADOS.abas.length,cronogramas:r.recs.length,ligados:r.recs.filter(x=>x.obra_id).length};
  T(()=>log('projetos','v324','Cronograma de projetos: '+r.recs.length+' cronogramas carregados da planilha ('+M._v324.ligados+' ligados a obras)'));
  T(()=>save());console.info('v324: cronogramas carregados',M._v324);T(()=>renderMain());
}catch(e){console.error('v324 carga',e)}}
V.aplica=aplica;
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(aplica,2600);
else if(window.__v172pronto)setTimeout(aplica,700);
else window.addEventListener('v172-pronta',()=>setTimeout(aplica,700),{once:true});

/* ───── gravar: toda mudança de data guarda a revisão anterior inteira ───── */
const padRev=n=>String(n).padStart(2,'0');
function novaRevisao(r,motivo){r.revisoes=r.revisoes||[];
  r.revisoes.push({rev:r.rev==null?'':String(r.rev),ate:agora(),quem:quem(),origem:'SYSTAAG',motivo:motivo||'',itens:clone(r.itens)});
  const n=num(r.rev);r.rev=padRev(n==null?r.revisoes.length:n+1)}
const evento=(r,txt)=>{r.eventos=r.eventos||[];r.eventos.unshift({em:agora(),quem:quem(),txt});r.eventos=r.eventos.slice(0,200);r.atualizadoEm=agora();
  T(()=>C.audit(MOD,r.id,txt,r.obra_id||null))};
const tarefa=it=>(it.id?it.id+' ':'')+(it.tarefa||'');

V.chegou=(id,i)=>{if(!pode())return bloqueia();const r=porId(id);const it=r&&r.itens[i];if(!it)return;
  const d0=num(it.dias)!=null?num(it.dias):(PADRAO[it.id]||5);
  C.form('Dependência chegou · '+E(tarefa(it)),[
    {k:'data',l:'Chegou em',t:'date',v:hoje(),req:true},
    {k:'dias',l:'Duração (dias úteis)',t:'number',v:d0,req:true,help:'a entrega = início + estes dias úteis (seg–sex)'},
    {k:'obs',l:'Observação',t:'textarea',v:'',w:'col-12'}],
   v=>{if(!(+v.dias>=0))throw new RuleError('Informe a duração em dias úteis.');
     const ent=addUteis(v.data,+v.dias);
     novaRevisao(r,'Dependência de '+tarefa(it)+' chegou em '+C.fmtD(v.data)+(v.obs?' — '+v.obs:''));
     Object.assign(it,{depRecebida:v.data,inicio:v.data,dias:+v.dias,entrega:ent});if(naoIni(it)||!it.status)it.status='Em andamento';
     if(v.obs)it.obs=v.obs;
     evento(r,'Rev '+r.rev+': dependência de '+tarefa(it)+' chegou em '+C.fmtD(v.data)+' → início '+C.fmtD(v.data)+', entrega '+C.fmtD(ent))},
   {msg:'Entrega calculada',ok:'Gravar',intro:'<b>Dependência:</b> '+E(it.dep||'—')+'<br>Gravar cria a Rev '+padRev((num(r.rev)||0)+1)+' e guarda a Rev '+E(r.rev||'00')+' no histórico.'})};

V.editar=(id,i)=>{if(!pode())return bloqueia();const r=porId(id);const it=r&&r.itens[i];if(!it)return;
  const p=pctN(it);
  C.form('Editar · '+E(tarefa(it)),[
    {k:'inicio',l:'Início',t:'date',v:isD(it.inicio)?it.inicio:'',help:isD(it.inicio)?'':'na planilha: "'+E(fD(it.inicio))+'" — vazio mantém'},
    {k:'entrega',l:'Entrega',t:'date',v:isD(it.entrega)?it.entrega:'',help:isD(it.entrega)?'':'na planilha: "'+E(fD(it.entrega))+'" — vazio mantém'},
    {k:'dias',l:'Duração (dias úteis)',t:'number',v:num(it.dias)!=null?num(it.dias):'',help:'calcular a entrega: marque abaixo'},
    {k:'calc',l:'Calcular a entrega pelo início + dias úteis',t:'check',v:false,cl:'Calcular a entrega pelo início + dias úteis',w:'col-12'},
    {k:'status',l:'Status',t:'select',opts:STS.concat(STS.includes(it.status)||!it.status?[]:[it.status]),v:it.status||'Não iniciado',empty:false},
    {k:'pct',l:'% concluído',t:'number',v:p==null?'':Math.round(p),step:'1'},
    {k:'resp',l:'Responsável',t:'select',opts:['Arquitetura','TAAG','Arquitetura / TAAG'].concat(['Arquitetura','TAAG','Arquitetura / TAAG'].includes(it.resp)||!it.resp?[]:[it.resp]),v:it.resp||''},
    {k:'motivo',l:'Por que as datas mudaram',t:'text',v:'',help:'só é pedido quando uma data muda — fica na revisão'},
    {k:'obs',l:'Observações',t:'textarea',v:it.obs||'',w:'col-12'}],
   v=>{const ini=v.inicio||it.inicio;let ent=v.entrega||it.entrega;const dias=v.dias==null?it.dias:+v.dias;
     if(v.calc){if(!isD(ini))throw new RuleError('Para calcular a entrega, informe o início.');if(num(dias)==null)throw new RuleError('Para calcular a entrega, informe os dias úteis.');ent=addUteis(ini,dias)}
     if(isD(ini)&&isD(ent)&&ent<ini)throw new RuleError('A entrega não pode ser antes do início.');
     const mudouData=ini!==it.inicio||ent!==it.entrega||String(dias)!==String(it.dias);
     if(mudouData&&!String(v.motivo||'').trim())throw new RuleError('As datas mudaram: diga por quê (fica no histórico da revisão).');
     const antes={status:it.status,pct:pctN(it)};
     if(mudouData)novaRevisao(r,tarefa(it)+': '+v.motivo.trim());
     it.inicio=ini;it.entrega=ent;it.dias=dias;it.resp=v.resp||it.resp;it.obs=v.obs||null;
     if(v.status)it.status=v.status;if(v.pct!=null)it.pct=Math.max(0,Math.min(100,+v.pct))/100;
     if(conc(it)&&it.pct!==1&&(v.pct==null||+v.pct===Math.round(antes.pct||0)))it.pct=1;
     const partes=[];if(mudouData)partes.push('Rev '+r.rev+': início '+fD(ini)+', entrega '+fD(ent)+' ('+v.motivo.trim()+')');
     if(antes.status!==it.status)partes.push('status '+(antes.status||'—')+' → '+it.status);
     if(Math.round(antes.pct||0)!==Math.round(pctN(it)||0))partes.push(Math.round(antes.pct||0)+'% → '+Math.round(pctN(it)||0)+'%');
     evento(r,tarefa(it)+': '+(partes.join(' · ')||'dados atualizados'))},
   {msg:'Cronograma atualizado',wide:true,intro:'<b>Dependência:</b> '+E(it.dep||'—')})};

V.concluir=(id,i)=>{if(!pode())return bloqueia();const r=porId(id);const it=r&&r.itens[i];if(!it)return;
  run(()=>{const antes=it.status;it.status='Concluído';it.pct=1;it.concluidoEm=hoje();evento(r,tarefa(it)+': '+(antes||'—')+' → Concluído em '+C.fmtD(hoje()))},'Entrega concluída')};

V.criar=(oid,mod)=>{if(!pode())return bloqueia();const o=C.obra(oid);if(!o)return;if(daObra(oid)){T(()=>toast('Esta obra já tem cronograma.',true));return}
  const m=modelos().find(x=>x.id===mod)||modelos()[0];if(!m){T(()=>toast('Os modelos do cronograma ainda não chegaram.',true));return}
  run(()=>{const r={id:novoId(),obra_id:oid,ligacao:{motivo:'criado no SYSTAAG'},cliente:C.obraNome(o),aba:null,abas:[],modelo:m.id,rev:'00',itens:clone(m.itens),revisoes:[],eventos:[],origem:'SYSTAAG · modelo '+m.nome,criadoEm:agora(),atualizadoEm:agora()};
    tab().push(r);evento(r,'Cronograma criado (modelo '+m.nome+', Rev 00)')},'Cronograma criado')};

V.ligar=(id,oid)=>{if(!pode())return bloqueia();const r=porId(id);if(!r||!oid)return;const o=C.obra(oid);if(!o)return;
  const ja=daObra(oid);if(ja&&ja.id!==id){T(()=>toast('A obra '+C.obraNome(o)+' já tem cronograma ('+(ja.aba||ja.id)+').',true));return}
  run(()=>{r.obra_id=oid;r.ligacao=Object.assign({},r.ligacao||{},{motivo:'ligada à mão por '+quem(),auto:false});evento(r,'Ligado à obra '+C.obraNome(o))},'Cronograma ligado à obra')};
V.desligar=id=>{if(!pode())return bloqueia();const r=porId(id);if(!r||!r.obra_id)return;const nm=nomeRec(r);
  run(()=>{r.obra_id=null;r.ligacao=Object.assign({},r.ligacao||{},{motivo:'desligado por '+quem(),auto:false});evento(r,'Desligado da obra '+nm)},'Cronograma desligado da obra')};

/* ───── desenho ───── */
const COR={ok:'#15803d',and:'#2563eb',atr:'#dc2626',nao:'#94a3b8',conf:'#d97706'};
const corDe=it=>conc(it)?COR.ok:atrasado(it)?COR.atr:andam(it)?COR.and:COR.nao;
const rotulo=it=>conc(it)?'concluído':atrasado(it)?'atrasado':andam(it)?'em andamento':(it.status||'não iniciado').toLowerCase();
const seg=(r,small)=>{const its=r.itens||[];return `<div style="display:flex;gap:3px;min-width:${small?110:180}px">${its.map(it=>`<div title="${E(tarefa(it)+' · '+rotulo(it)+(isD(it.entrega)?' · entrega '+C.fmtD(it.entrega):''))}" style="flex:1;height:${small?8:10}px;border-radius:4px;background:${corDe(it)}${conferir(it).length?';box-shadow:0 0 0 2px '+COR.conf:''}"></div>`).join('')}</div>`};
V.seg=seg;
const resumo=r=>{const its=r.itens||[];const c=its.filter(conc).length;const prox=its.filter(it=>!conc(it)&&isD(it.entrega)).sort((a,b)=>a.entrega.localeCompare(b.entrega))[0];
  return {c,t:its.length,atr:its.filter(atrasado).length,conf:its.filter(it=>conferir(it).length).length,prox}};
V.resumo=resumo;
const pill=it=>{const c=corDe(it);return `<span style="display:inline-block;padding:2px 8px;border-radius:999px;font-size:11.5px;font-weight:600;color:${c};background:${c}1a;border:1px solid ${c}55;white-space:nowrap">${E(rotulo(it))}</span>`};
const btn=(cls,on,txt,tt)=>`<button class="${cls}" style="padding:3px 9px;font-size:12px" onclick="event.stopPropagation();${on}"${tt?` title="${E(tt)}"`:''}>${txt}</button>`;

/* o cartão do cronograma de uma obra (ou de um cronograma ainda sem obra) */
V.cartao=(o,rid)=>{const r=rid?porId(rid):(o?daObra(o.id):null);
  if(!r){if(!o)return '';
    const ms=modelos();
    return `<div class="card p-3 mb-3" data-v324card="1"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><div><h6 class="m-0">Cronograma de projetos</h6><div class="sub" style="font-size:12.5px">Esta obra ainda não tem cronograma. Escolha o modelo — as datas ficam "a definir" até cada dependência chegar.</div></div>
      <div class="d-flex gap-2 flex-wrap">${ms.map(m=>`<button class="btn-apple" onclick="V324.criar('${E(o.id)}','${E(m.id)}')"><i class="bi bi-calendar-plus me-1"></i>${E(m.nome)}</button>`).join('')}</div></div>
      ${semObraParaEsta(o)}</div>`}
  const s=resumo(r);const nRev=(r.revisoes||[]).length;const pd=pode();
  const mNome=(modelos().find(m=>m.id===r.modelo)||{}).nome||(r.modelo==='completo'?'Sistema completo':'Só projeto');
  let sec=null;const linhas=(r.itens||[]).map((it,i)=>{let h='';
    if(it.secao&&it.secao!==sec){sec=it.secao;h+=`<tr><td colspan="6" style="background:var(--bg2,#f5f5f7);font-size:11px;font-weight:700;letter-spacing:.06em;text-transform:uppercase;color:var(--sub,#6e6e73);padding:6px 10px">${E(it.secao)}</td></tr>`}
    const cf=conferir(it);
    const podeChegar=!conc(it)&&(!isD(it.inicio)||naoIni(it));const dep=it.depRecebida?`<div style="color:${COR.ok};font-size:12px;font-weight:600"><i class="bi bi-check-circle-fill"></i> chegou em ${C.fmtD(it.depRecebida)}</div>`:(podeChegar&&pd?btn('btn-soft',`V324.chegou('${r.id}',${i})`,'<i class="bi bi-box-arrow-in-down me-1"></i>Chegou','Marca que a dependência chegou: o início é gravado e a entrega calculada'):'');
    const acoes=pd?`<div class="d-flex gap-1 mt-1">${btn('btn-soft',`V324.editar('${r.id}',${i})`,'<i class="bi bi-pencil me-1"></i>Editar','Editar datas, status e %')}${conc(it)?'':btn('btn-soft',`V324.concluir('${r.id}',${i})`,'<i class="bi bi-check2-circle me-1"></i>Concluir','Marcar como concluído')}</div>`:'';
    return h+`<tr>
      <td class="mono" style="font-weight:700;vertical-align:top">${E(it.id)}</td>
      <td style="min-width:210px;vertical-align:top"><b>${E(it.tarefa)}</b><div class="sub" style="font-size:11px">${E(it.fase||'')} · ${E(it.resp||'—')}</div>${acoes}</td>
      <td style="max-width:220px;vertical-align:top"><div class="sub" style="font-size:11.5px;line-height:1.35">${E(it.dep||'—')}</div>${dep}</td>
      <td class="mono" style="white-space:nowrap;vertical-align:top">${E(fD(it.inicio))}${it.inicio_2?`<div class="sub" style="font-size:10.5px">2º início ${E(fD(it.inicio_2))}</div>`:''}</td>
      <td class="mono" style="white-space:nowrap;vertical-align:top;${atrasado(it)?'color:'+COR.atr+';font-weight:700':''}">${E(fD(it.entrega))}<div class="sub" style="font-size:11px;font-weight:400">${it.dias==null||it.dias===''?'':(num(it.dias)!=null?E(it.dias)+' dias úteis':'dias: '+E(it.dias))}${it.dias_formula?' (fórmula)':''}</div></td>
      <td style="min-width:170px;vertical-align:top">${C.chip(it.status||'—')} ${atrasado(it)?C.chip('Atrasado','bad'):''}<div class="sub mono" style="font-size:11px">${pctN(it)==null?'':Math.round(pctN(it))+'% concluído'}</div>${cf.length?`<div style="color:${COR.conf};font-size:11px;font-weight:600" title="Está assim na planilha — a equipe confere e corrige"><i class="bi bi-exclamation-triangle-fill"></i> a conferir: ${E(cf.join(' · '))}</div>`:''}${it.obs?`<div class="sub" style="font-size:11px">${E(it.obs)}</div>`:''}</td></tr>`}).join('');
  const prox=s.prox?`próxima entrega <b>${C.fmtD(s.prox.entrega)}</b> · ${E(s.prox.tarefa)}`:'nenhuma entrega com data';
  return `<div class="card p-3 mb-3" data-v324card="1" style="border-top:3px solid #2563eb">
   <div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-2">
    <div><h6 class="m-0">Cronograma de projetos <span class="chip info">Rev ${E(r.rev||'00')}</span> <span class="chip">${E(mNome)}</span></h6>
     <div class="sub" style="font-size:12px;margin-top:2px">${E(r.origem||'')}${o?'':' · <b style="color:'+COR.conf+'">ainda sem obra</b>'}</div></div>
    <div class="d-flex gap-2 flex-wrap">${btn('btn-soft',`V324.historico('${r.id}')`,`<i class="bi bi-clock-history me-1"></i>Histórico · ${N0(nRev)} revisão(ões) anterior(es)`)}${o&&pd?btn('btn-soft',`V324.desligar('${r.id}')`,'Desligar da obra','Se este cronograma foi ligado à obra errada'):''}</div></div>
   <div class="d-flex align-items-center gap-3 flex-wrap mb-3">
    <div style="font-size:28px;font-weight:800;line-height:1">${s.c}<span style="font-size:15px;color:var(--sub,#6e6e73);font-weight:600"> de ${s.t} concluídas</span></div>
    <div style="flex:1;min-width:200px">${seg(r)}</div>
    <div style="font-size:13px">${prox}${s.atr?` · <b style="color:${COR.atr}">${s.atr} atrasada(s)</b>`:''}${s.conf?` · <b style="color:${COR.conf}">${s.conf} a conferir</b>`:''}</div></div>
   <div class="tblwrap"><table class="tbl"><thead><tr><th>ID</th><th>Entrega do projeto</th><th>Dependência</th><th>Início</th><th>Entrega</th><th>Status</th></tr></thead><tbody>${linhas}</tbody></table></div>
   <div class="sub mt-2" style="font-size:11.5px">Entrega = início + dias úteis (seg–sex), como na planilha. <span style="color:${COR.atr}">Atrasado</span> = a entrega passou sem "Concluído". <span style="color:${COR.conf}">A conferir</span> = está assim na planilha e não bate — a equipe corrige. Mudar uma data cria uma nova revisão e guarda a anterior.</div>
  </div>`};
/* na obra sem cronograma: mostra cronogramas da planilha que esperam ser ligados e podem ser desta obra */
function semObraParaEsta(o){const l=vivos().filter(r=>!r.obra_id&&((r.ligacao&&r.ligacao.cands||[]).includes(o.id)));if(!l.length)return '';
  return `<div class="mt-3 p-2" style="border:1px dashed ${COR.conf};border-radius:10px"><div style="font-size:12.5px;font-weight:600;color:${COR.conf}">Da planilha, pode ser desta obra:</div>${l.map(r=>`<div class="d-flex justify-content-between align-items-center gap-2 mt-1 flex-wrap"><span style="font-size:13px">${E(r.cliente||r.aba)} <span class="sub">· aba "${E(r.aba)}" · Rev ${E(r.rev)}</span></span>${btn('btn-apple',`V324.ligar('${r.id}','${E(o.id)}')`,'Ligar a esta obra')}</div>`).join('')}</div>`}

/* histórico: cada revisão com as datas que tinha, e o que mudou para a seguinte */
V.historico=id=>{const r=porId(id);if(!r)return;
  const revs=(r.revisoes||[]).slice();const cur={rev:r.rev,ate:null,quem:'atual',motivo:'',itens:r.itens,atual:true};
  const todas=revs.concat([cur]);
  const html=todas.slice().reverse().map((rv,k,arr)=>{const ant=arr[k+1];const mud=it=>{if(!ant)return false;const a=(ant.itens||[]).find(x=>x.id===it.id);return !a||a.inicio!==it.inicio||a.entrega!==it.entrega||a.status!==it.status};
    return `<div class="card p-3 mb-2" style="${rv.atual?'border-left:3px solid #2563eb':''}"><div class="d-flex justify-content-between flex-wrap gap-2"><b>Rev ${E(rv.rev||'—')}${rv.atual?' · atual':''}</b><span class="sub" style="font-size:12px">${rv.atual?'':(rv.ate?'substituída em '+C.fmtDT(rv.ate)+' por '+E(rv.quem):E(rv.quem))}${rv.origem?' · '+E(rv.origem):''}</span></div>
     ${rv.motivo?`<div style="font-size:12.5px;margin:4px 0">${E(rv.motivo)}</div>`:''}
     <div class="tblwrap"><table class="tbl" style="font-size:12.5px"><thead><tr><th>ID</th><th>Tarefa</th><th>Início</th><th>Entrega</th><th>Dias</th><th>Status</th></tr></thead><tbody>${(rv.itens||[]).map(it=>`<tr${mud(it)?' style="background:#fef3c7"':''}><td class="mono">${E(it.id)}</td><td>${E(it.tarefa)}</td><td class="mono">${E(fD(it.inicio))}</td><td class="mono">${E(fD(it.entrega))}</td><td class="mono">${E(it.dias==null?'—':it.dias)}</td><td>${E(it.status||'—')}</td></tr>`).join('')}</tbody></table></div></div>`}).join('');
  const ev=(r.eventos||[]).slice(0,60).map(e=>`<tr><td class="mono" style="white-space:nowrap">${C.fmtDT(e.em)}</td><td>${E(e.quem)}</td><td style="font-size:12.5px">${E(e.txt)}</td></tr>`).join('');
  C.info('Histórico do cronograma · '+E(nomeRec(r)),`<div class="sub mb-2" style="font-size:12.5px">${N0(todas.length)} revisão(ões), da mais nova para a mais antiga. Em amarelo: o que mudou em relação à revisão anterior.</div>${html}<h6 class="mt-3">Tudo o que foi feito</h6><div class="tblwrap"><table class="tbl"><thead><tr><th>Quando</th><th>Quem</th><th>O quê</th></tr></thead><tbody>${ev||'<tr><td colspan="3" class="sub">nada ainda</td></tr>'}</tbody></table></div>`)};
V.ver=id=>{const r=porId(id);if(!r)return;const o=obraDe(r);if(o){location.hash='#/prjobras/'+o.id;return}
  const m=C.info('Cronograma · '+E(r.cliente||r.aba),ligarHtml(r)+V.cartao(null,r.id));m.style.width='min(1180px,97vw)'};
function ligarHtml(r){const cands=((r.ligacao||{}).cands||[]).map(id=>C.obra(id)).filter(Boolean);
  const outras=emAnd().filter(o=>!cands.includes(o)).sort((a,b)=>C.obraNome(a).localeCompare(C.obraNome(b)));
  const opt=o=>`<option value="${E(o.id)}">${E(C.obraNome(o))}${daObra(o.id)?' (já tem cronograma)':''}</option>`;
  return `<div class="card p-2 mb-3" style="border:1px dashed ${COR.conf}"><div style="font-size:12.5px"><b style="color:${COR.conf}">Ainda sem obra</b> — ${E((r.ligacao||{}).motivo||'')}</div>
   <div class="d-flex gap-2 align-items-center mt-1 flex-wrap"><select class="form-select form-select-sm" style="max-width:420px" onchange="if(this.value){V324.ligar('${r.id}',this.value);var el=this;while(el&&el.parentElement&&el.parentElement!==document.body)el=el.parentElement;if(el&&el.parentElement===document.body&&el.id!=='app')el.remove()}">
   <option value="">Ligar à obra…</option>${cands.length?`<optgroup label="Parecidas pelo nome">${cands.map(opt).join('')}</optgroup>`:''}<optgroup label="Obras em andamento">${outras.map(opt).join('')}</optgroup></select></div></div>`}

/* ───── TELA: Projetos › Cronograma de projetos (substitui a grade dos 12 entregáveis) ───── */
const UI=()=>{C.ui.prjcrono=C.ui.prjcrono||{};return C.ui.prjcrono};
V.go=f=>{const st=UI();Object.keys(st).forEach(k=>delete st[k]);Object.assign(st,f||{});if(location.hash!=='#/prjcrono')location.hash='#/prjcrono';T(()=>render())};
SCREENS.prjcrono=function(){const st=UI();const H0=hoje();const em7=addUteis(H0,5);
  const recs=vivos();const ligados=recs.filter(r=>obraDe(r));const sem=recs.filter(r=>!obraDe(r));
  const rows=[];recs.forEach(r=>(r.itens||[]).forEach((it,i)=>rows.push({r,it,i})));
  const nC=rows.filter(x=>conc(x.it)).length,nA=rows.filter(x=>!conc(x.it)&&andam(x.it)).length,nN=rows.filter(x=>naoIni(x.it)).length;
  const nO=rows.length-nC-nA-nN;
  const atr=rows.filter(x=>atrasado(x.it)),conf=rows.filter(x=>conferir(x.it).length),prox=rows.filter(x=>!conc(x.it)&&isD(x.it.entrega)&&x.it.entrega>=H0&&x.it.entrega<=em7);
  const ea=emAnd();const eaCom=ea.filter(o=>daObra(o.id)),eaSem=ea.filter(o=>!daObra(o.id));
  const lk=(n,f,cor)=>`<a href="#" style="font-weight:700;${cor?'color:'+cor:''}" onclick="event.preventDefault();V324.go(${E(JSON.stringify(f))})">${N0(n)}</a>`;
  const tile=(lb,v,s,cor,f)=>`<div class="col-6 col-lg" role="button" tabindex="0" style="cursor:pointer" onclick="V324.go(${E(JSON.stringify(f))})"><div class="card stat"><div class="lb">${lb}</div><div class="v" style="color:${cor}">${N0(v)}</div><div class="s">${s}</div></div></div>`;
  const tiles=`<div class="row g-3 mb-3">
    ${tile('Atrasadas',atr.length,'a entrega passou sem "Concluído"',atr.length?COR.atr:COR.ok,{ver:'atr'})}
    ${tile('Entregam nos próximos 5 dias úteis',prox.length,'até '+C.fmtD(em7),COR.and,{ver:'prox'})}
    ${tile('Em andamento',nA,'entregas sendo feitas',COR.and,{st:'and'})}
    ${tile('A conferir',conf.length,'está na planilha e não bate',conf.length?COR.conf:COR.ok,{ver:'conf'})}
    ${tile('Obras em andamento sem cronograma',eaSem.length,'de '+N0(ea.length)+' em andamento',eaSem.length?COR.conf:COR.ok,{ver:'semcron'})}</div>`;
  const ponte=`<div class="card p-3 mb-3" style="font-size:13px;line-height:1.7">
    <div><b>${N0(rows.length)} entregas</b> nos cronogramas = ${lk(nC,{st:'conc'},COR.ok)} concluídas + ${lk(nA,{st:'and'},COR.and)} em andamento + ${lk(nN,{st:'nao'},'#64748b')} não iniciadas${nO?` + ${lk(nO,{st:'outro'})} com outro status escrito ("Em atraso", vazio…)`:''} ✓</div>
    <div><b>${N0(ea.length)} obras em andamento</b> = ${lk(eaCom.length,{ver:'comcron'})} com cronograma + ${lk(eaSem.length,{ver:'semcron'},COR.conf)} sem cronograma ✓</div>
    <div><b>${N0(recs.length)} cronogramas</b> = ${lk(ligados.length,{ver:'ligados'})} ligados a uma obra + ${lk(sem.length,{ver:'semobra'},COR.conf)} esperando ligar à obra ✓ <span class="sub">· ${N0(atr.length)} atrasadas e ${N0(conf.length)} a conferir estão dentro das ${N0(rows.length)} entregas (não somam de novo)</span></div></div>`;
  const resps=[...new Set(rows.map(x=>x.it.resp).filter(Boolean))].sort();
  const f=C.filters('prjcrono',[{k:'q',l:'Buscar',t:'text',ph:'obra, cliente, tarefa'},
    {k:'ver',l:'Mostrar',t:'select',opts:[['atr','Só atrasadas'],['prox','Entregam nos próximos 5 dias úteis'],['conf','A conferir'],['ligados','Cronogramas ligados a uma obra'],['semobra','Cronogramas sem obra'],['semcron','Obras em andamento sem cronograma'],['comcron','Obras em andamento com cronograma']],empty:'Todos os cronogramas'},
    {k:'st',l:'Status da entrega',t:'select',opts:[['conc','Concluído'],['and','Em andamento'],['nao','Não iniciado'],['outro','Outro status']]},
    {k:'resp',l:'Responsável',t:'select',opts:resps},
    {k:'tar',l:'Entrega',t:'select',opts:IDS.map(id=>[id,id+' · '+((modelos()[0]||{itens:[]}).itens.find(x=>x.id===id)||{}).tarefa])}]);
  const head=`<div class="d-flex justify-content-between align-items-end flex-wrap gap-2 mb-3"><div><h3 class="m-0" style="font-weight:800">Cronograma de projetos</h3><div class="sub">As 5 entregas de cada obra, com datas, como a equipe de Projetos trabalha · ${N0(recs.length)} cronogramas · hoje ${C.fmtD(H0)}</div></div>
    <div class="d-flex gap-2"><a class="btn-soft" href="#/prjpainel"><i class="bi bi-speedometer2 me-1"></i>Painel</a></div></div>`;
  /* lista de obras sem cronograma */
  if(st.ver==='semcron'){const l=eaSem.filter(o=>C.match(st.q,C.obraNome(o))).sort((a,b)=>C.obraNome(a).localeCompare(C.obraNome(b)));const ms=modelos();
    return head+tiles+ponte+f+C.section(`Obras em andamento sem cronograma · ${N0(l.length)}`,`<div class="tblwrap"><table class="tbl"><thead><tr><th>Obra</th><th>Projetista</th><th>Da planilha, pode ser desta obra</th><th>Criar cronograma</th></tr></thead><tbody>${l.map(o=>{const pl=vivos().filter(r=>!r.obra_id&&((r.ligacao||{}).cands||[]).includes(o.id));
      return `<tr><td><a href="#/prjobras/${E(o.id)}">${E(C.obraNome(o))}</a></td><td>${E(projetistasDe(o).join(' / ')||'—')}</td><td>${pl.map(r=>btn('btn-soft',`V324.ligar('${r.id}','${E(o.id)}')`,'Ligar "'+E(r.aba)+'"')).join(' ')||'<span class="sub">—</span>'}</td><td style="white-space:nowrap">${pode()?ms.map(m=>btn('btn-soft',`V324.criar('${E(o.id)}','${E(m.id)}')`,E(m.nome))).join(' '):''}</td></tr>`}).join('')||'<tr><td colspan="4" class="sub">nenhuma</td></tr>'}</tbody></table></div>`)}
  /* filtro por entrega */
  const okIt=it=>(!st.st||(st.st==='conc'?conc(it):st.st==='and'?(!conc(it)&&andam(it)):st.st==='nao'?naoIni(it):(!conc(it)&&!andam(it)&&!naoIni(it))))
    &&(!st.resp||it.resp===st.resp)&&(!st.tar||it.id===st.tar)
    &&(st.ver==='atr'?atrasado(it):st.ver==='conf'?conferir(it).length>0:st.ver==='prox'?(!conc(it)&&isD(it.entrega)&&it.entrega>=H0&&it.entrega<=em7):true);
  const filtrandoItem=!!(st.st||st.resp||st.tar||['atr','conf','prox'].includes(st.ver));
  let l=recs.filter(r=>(st.ver==='semobra'?!obraDe(r):st.ver==='ligados'?!!obraDe(r):st.ver==='comcron'?!!obraDe(r)&&eaCom.includes(obraDe(r)):true)&&C.match(st.q,nomeRec(r),r.cliente,r.aba,...(r.itens||[]).map(it=>it.tarefa))&&(!filtrandoItem||(r.itens||[]).some(okIt)));
  /* v324b (auditoria 17/12, camada 24c "o cartão = a lista que ele abre"): um número de ENTREGAS abre uma lista de ENTREGAS —
     uma linha por entrega, e o total da lista é o número do cartão */
  if(filtrandoItem&&!['semobra','comcron','ligados'].includes(st.ver)){
    const its=[];recs.forEach(r=>(r.itens||[]).forEach((it,i)=>{if(okIt(it)&&C.match(st.q,nomeRec(r),r.cliente,r.aba,it.tarefa))its.push({r,it,i})}));
    its.sort((x,y)=>String(isD(x.it.entrega)?x.it.entrega:'9999').localeCompare(String(isD(y.it.entrega)?y.it.entrega:'9999'))||nomeRec(x.r).localeCompare(nomeRec(y.r)));
    const nOb=new Set(its.map(x=>x.r.id)).size;
    const tit={atr:'Entregas atrasadas',prox:'Entregas nos próximos 5 dias úteis',conf:'Entregas a conferir'}[st.ver]||'Entregas';
    const linhasE=its.map(({r,it,i})=>{const cf=conferir(it);return `<tr class="rowlink" onclick="V324.ver('${r.id}')"><td><b>${E(nomeRec(r))}</b>${obraDe(r)?'':`<div style="font-size:11px;color:${COR.conf};font-weight:600">sem obra</div>`}</td><td><span class="mono">${E(it.id)}</span> ${E(it.tarefa)}</td><td style="font-size:12.5px">${E(it.resp||'—')}</td><td class="mono" style="white-space:nowrap">${E(fD(it.inicio))}</td><td class="mono" style="white-space:nowrap;${atrasado(it)?'color:'+COR.atr+';font-weight:700':''}">${E(fD(it.entrega))}</td><td>${C.chip(it.status||'—')} ${atrasado(it)?C.chip('Atrasado','bad'):''}${cf.length?`<div style="color:${COR.conf};font-size:11px;font-weight:600">a conferir: ${E(cf.join(' · '))}</div>`:''}</td></tr>`}).join('');
    return head+tiles+ponte+f+C.section(`${tit} · ${N0(its.length)} <span class="sub" style="font-weight:400">em ${N0(nOb)} cronograma(s)</span>`,`<div class="tblwrap"><table class="tbl"><thead><tr><th>Obra</th><th>Entrega</th><th>Responsável</th><th>Início</th><th>Entrega</th><th>Status</th></tr></thead><tbody>${linhasE||'<tr><td colspan="6" class="sub">nenhuma entrega neste filtro</td></tr>'}</tbody></table></div><div class="sub mt-2" style="font-size:11.5px">Clique numa linha para abrir o cronograma da obra.</div>`)}
  l.sort((a,b)=>{const pa=resumo(a).prox,pb=resumo(b).prox;return resumo(b).atr-resumo(a).atr||String(pa?pa.entrega:'9999').localeCompare(String(pb?pb.entrega:'9999'))||nomeRec(a).localeCompare(nomeRec(b))});
  const cel=(r,id)=>{const i=(r.itens||[]).findIndex(x=>x.id===id);const it=r.itens[i];if(!it)return '<td class="sub" style="text-align:center">—</td>';const c=corDe(it);const apaga=filtrandoItem&&!okIt(it);
    return `<td style="min-width:104px;${apaga?'opacity:.35':''}"><div title="${E(tarefa(it)+' · '+(it.status||'—')+(it.dep?' · dependência: '+it.dep:''))}" style="border-left:4px solid ${c};padding:2px 0 2px 7px">${pill(it)}<div class="mono" style="font-size:11.5px;margin-top:2px">${E(fD(it.entrega))}</div>${conferir(it).length?`<div style="font-size:10.5px;color:${COR.conf};font-weight:600">a conferir</div>`:''}</div></td>`};
  const nomes=IDS.map(id=>((modelos()[0]||{itens:[]}).itens.find(x=>x.id===id)||{}).tarefa||id);
  const linhas=l.map(r=>{const o=obraDe(r);const s=resumo(r);return `<tr class="rowlink" onclick="V324.ver('${r.id}')"><td style="min-width:210px"><b>${E(nomeRec(r))}</b><div class="sub" style="font-size:11px">${o?E(projetistasDe(o).join(' / ')||'sem projetista')+' · '+E(C.situacao(o)):'<span style="color:'+COR.conf+';font-weight:600">sem obra — clique para ligar</span>'} · Rev ${E(r.rev||'00')} · ${r.modelo==='completo'?'Sistema completo':'Só projeto'}</div></td>${IDS.map(id=>cel(r,id)).join('')}<td class="mono" style="white-space:nowrap">${s.c}/${s.t}${s.prox?`<div class="sub" style="font-size:11px">próx. ${C.fmtD(s.prox.entrega)}</div>`:''}</td></tr>`}).join('');
  const legenda=`<div class="d-flex flex-wrap gap-3 mb-2 align-items-center" style="font-size:12px">${[['concluído',COR.ok],['em andamento',COR.and],['atrasado',COR.atr],['não iniciado',COR.nao],['a conferir',COR.conf]].map(([t,c])=>`<span><span style="display:inline-block;width:10px;height:10px;border-radius:3px;background:${c};margin-right:5px"></span>${t}</span>`).join('')}<span class="sub">· data = entrega · clique na linha para abrir o cronograma da obra</span></div>`;
  return head+tiles+ponte+f+C.section(`${st.ver==='semobra'?'Cronogramas esperando ligar à obra':st.ver==='ligados'?'Cronogramas ligados a uma obra':'Cronogramas'} · ${N0(l.length)}`,legenda+`<div class="tblwrap"><table class="tbl"><thead><tr><th>Obra</th>${IDS.map((id,k)=>`<th title="${E(nomes[k])}">${id}<div class="sub" style="font-size:10px;font-weight:500;text-transform:none;letter-spacing:0;max-width:120px;white-space:normal">${E(nomes[k])}</div></th>`).join('')}<th>Concluídas</th></tr></thead><tbody>${linhas||'<tr><td colspan="7" class="sub">nenhum cronograma neste filtro</td></tr>'}</tbody></table></div>`)};
SCREENS.prjcrono.__v324=true;

/* ───── depois de cada desenho: as outras telas de Projetos passam a ler o cronograma ───── */
const PAINEL_FORA=['entregáveis em elaboração','aprovados este mês','entregáveis atrasados','obras com projeto pronto','obras com a fase projetos em andamento'];
function limpaPainel(M){const mm=M.querySelector('#v161e-mestra');if(mm)mm.remove();
  [...M.querySelectorAll('summary')].forEach(sm=>{if(/conta completa com o Painel de Controle/i.test(sm.textContent)){const d=sm.closest('details');if(d)d.remove()}});
  [...M.querySelectorAll('h6')].forEach(h=>{if(/^Próximos prazos de entregáveis/i.test(h.textContent.trim())){const c=h.closest('.card');if(c)c.remove()}})}
function ajustaPainel(M){limpaPainel(M);if(M.querySelector('[data-v324p]'))return;
  const lbs=[...M.querySelectorAll('.card.stat .lb')].filter(x=>PAINEL_FORA.includes(x.textContent.trim().toLowerCase()));
  let ref=null;lbs.forEach(lb=>{const col=lb.closest('[class*="col-"]')||lb.closest('.card');if(!ref)ref=col&&col.parentElement;if(col)col.remove()});
  /* a conta longa e a frase dos 12 do Painel de Controle saem — no lugar, a conta do cronograma */
  [...M.querySelectorAll('summary')].forEach(sm=>{if(/conta completa com o Painel de Controle/i.test(sm.textContent)){const d=sm.closest('details');const c=d&&(d.closest('.card')||d.parentElement);(c&&c!==M?c:d).remove()}});
  /* "Próximos prazos de entregáveis" lia os 12 (e uma visão geral mostra números, não listas — regra de 08/11): sai */
  [...M.querySelectorAll('h6')].forEach(h=>{if(/^Próximos prazos de entregáveis/i.test(h.textContent.trim())){const c=h.closest('.card');if(c)c.remove()}});
  [...M.querySelectorAll('.card')].forEach(c=>{const t=c.textContent;if(/obras em andamento\s*=.*com entregável em andamento/i.test(t)&&t.length<900)c.remove()});
  const recs=vivos();const rows=[];recs.forEach(r=>(r.itens||[]).forEach(it=>rows.push(it)));const ea=emAnd();const eaSem=ea.filter(o=>!daObra(o.id));
  const H0=hoje(),em7=addUteis(H0,5);
  const t=(lb,v,s,cor,f)=>`<div class="col" style="flex:1 1 0;min-width:180px" role="button" tabindex="0" style="cursor:pointer" onclick="V324.go(${E(JSON.stringify(f))})"><div class="card stat"><div class="lb">${lb}</div><div class="v" style="color:${cor}">${N0(v)}</div><div class="s">${s}</div></div></div>`;
  const atr=rows.filter(atrasado).length,conf=rows.filter(it=>conferir(it).length).length,prox=rows.filter(it=>!conc(it)&&isD(it.entrega)&&it.entrega>=H0&&it.entrega<=em7).length,and=rows.filter(it=>!conc(it)&&andam(it)).length;
  const bloco=document.createElement('div');bloco.setAttribute('data-v324p','1');
  bloco.innerHTML=`<div class="d-flex justify-content-between align-items-center mb-2 mt-1"><h6 class="m-0">Cronograma de projetos <span class="sub" style="font-weight:400">· as 5 entregas de cada obra</span></h6><a class="btn-soft" href="#/prjcrono">Abrir o cronograma ›</a></div>
   <div class="row g-3 mb-3">${t('Entregas atrasadas',atr,'a entrega passou sem "Concluído"',atr?COR.atr:COR.ok,{ver:'atr'})}${t('Entregam nos próximos 5 dias úteis',prox,'até '+C.fmtD(em7),COR.and,{ver:'prox'})}${t('Entregas em andamento',and,'sendo feitas agora',COR.and,{st:'and'})}${t('A conferir',conf,'está na planilha e não bate',conf?COR.conf:COR.ok,{ver:'conf'})}${t('Obras sem cronograma',eaSem.length,'de '+N0(ea.length)+' em andamento',eaSem.length?COR.conf:COR.ok,{ver:'semcron'})}</div>`;
  const ancora=ref&&ref.isConnected?ref:(M.querySelector('.row.g-3')||null);
  if(ancora&&ancora.parentElement)ancora.parentElement.insertBefore(bloco,ancora);else (M.firstElementChild||M).after(bloco);
  if(ref&&ref.isConnected&&!ref.children.length)ref.remove();
  /* Obras por projetista: as colunas dos 12 viram as do cronograma */
  const h=[...M.querySelectorAll('h6')].find(x=>/^Obras por projetista/i.test(x.textContent.trim()));const card=h&&h.closest('.card');
  if(card){const grp={};ea.forEach(o=>{const k=projetistasDe(o).join(' / ')||'(sem projetista)';(grp[k]=grp[k]||[]).push(o)});
    const linhas=Object.entries(grp).sort((a,b)=>b[1].length-a[1].length).map(([k,l])=>{const rs=l.map(o=>daObra(o.id)).filter(Boolean);const its=[].concat(...rs.map(r=>r.itens||[]));
      return `<tr class="rowlink" onclick="COP.prj.go('prjobras',{projetista:'${E(k==='(sem projetista)'?'__sem':k)}'})"><td><b>${E(k)}</b></td><td class="mono">${N0(l.length)}</td><td class="mono">${N0(rs.length)}</td><td class="mono">${N0(its.filter(it=>!conc(it)&&andam(it)).length)}</td><td class="mono" style="color:${its.some(atrasado)?COR.atr:'inherit'}">${N0(its.filter(atrasado).length)}</td><td class="mono">${N0(its.filter(conc).length)} de ${N0(its.length)}</td></tr>`}).join('');
    const tw=card.querySelector('.tblwrap')||card.querySelector('table');
    const nova=document.createElement('div');nova.className='tblwrap';nova.innerHTML=`<table class="tbl"><thead><tr><th>Projetista</th><th>Obras</th><th>Com cronograma</th><th>Em andamento</th><th>Atrasadas</th><th>Concluídas</th></tr></thead><tbody>${linhas}</tbody></table>`;
    if(tw){const filtro=card.querySelector('input[placeholder^="Buscar nesta lista"]');if(filtro){const box=filtro.closest('div');if(box&&box!==card)box.remove()}const alvo=tw.closest('.tblwrap')||tw;alvo.replaceWith(nova)}}}

function ajustaLista(M){if(M.querySelector('[data-v324l]'))return;const tb=M.querySelector('table');if(!tb)return;
  const ths=[...tb.querySelectorAll('thead th')];const k=ths.findIndex(th=>th.textContent.trim().toLowerCase()==='entregáveis');if(k<0)return;
  ths[k].textContent='Cronograma';ths[k].setAttribute('data-v324l','1');
  tb.querySelectorAll('tbody tr').forEach(tr=>{const m=(tr.getAttribute('onclick')||'').match(/prjobras\/([^'"]+)/);if(!m)return;const td=tr.children[k];if(!td)return;const r=daObra(m[1]);
    td.innerHTML=r?(()=>{const s=resumo(r);return `${seg(r,true)}<div class="mono" style="font-size:11.5px;margin-top:3px">${s.c}/${s.t}${s.atr?` · <span style="color:${COR.atr};font-weight:700">${s.atr} atras.</span>`:''}${s.prox?`<span class="sub"> · ${C.fmtD(s.prox.entrega)}</span>`:''}</div>`})():`<span class="sub" style="font-size:12px">sem cronograma</span>`});
  [...M.querySelectorAll('.sub,div')].some(el=>{if(el.children.length===0&&/entregáveis = aprovados\/12/.test(el.textContent)){el.textContent=el.textContent.replace('entregáveis = aprovados/12','cronograma = entregas concluídas/5');return true}return false})}

function ajustaObra(M,oid){if(M.querySelector('[data-v324o]'))return;const o=C.obra(oid);if(!o)return;
  const html=V.cartao(o);const box=document.createElement('div');box.setAttribute('data-v324o','1');box.innerHTML=html;
  const h=[...M.querySelectorAll('h6')].find(x=>/^Entregáveis · Painel de Controle|^Projeto e execução · Painel de Controle/.test(x.textContent.trim()));
  const velho=h&&h.closest('.card');
  if(velho)velho.remove();const primeiro=M.querySelector('.card');if(primeiro&&primeiro.parentElement)primeiro.after(box);else M.prepend(box);
  /* no cabeçalho, "Entregáveis aprovados 0/12" vira o número do cronograma */
  [...M.querySelectorAll('.sub')].forEach(el=>{if(el.children.length===0&&el.textContent.trim()==='Entregáveis aprovados'){const v=el.nextElementSibling;const r=daObra(oid);el.textContent='Cronograma';if(v)v.innerHTML=r?(()=>{const q=resumo(r);return `<span class="mono">${q.c}/${q.t}</span>${q.atr?` <span style="color:${COR.atr};font-weight:700;font-size:12px">· ${q.atr} atrasada(s)</span>`:''}`})():'<span class="sub">sem cronograma</span>'}});
  /* a aba "Entregáveis" (os 12) vira "Revisões": o histórico do cronograma */
  const bts=[...M.querySelectorAll('button,a')].filter(b=>b.textContent.trim()==='Entregáveis');
  bts.forEach(b=>{const ic=b.querySelector('i');b.textContent='';if(ic)b.appendChild(ic);b.appendChild(document.createTextNode(' Revisões do cronograma'))});
  const hs=[...M.querySelectorAll('h6')].find(x=>/^Entregáveis de projeto/.test(x.textContent.trim()));const sec=hs&&hs.closest('.card');
  if(sec){const r=daObra(oid);const d=document.createElement('div');
    d.innerHTML=r?C.section(`Revisões do cronograma · Rev ${E(r.rev||'00')} atual · ${N0((r.revisoes||[]).length)} anterior(es)`,
      `<div class="tblwrap"><table class="tbl"><thead><tr><th>Rev</th><th>Até</th><th>Quem</th><th>Por quê</th><th>Entregas (início → entrega)</th></tr></thead><tbody>${[{rev:r.rev,atual:true,itens:r.itens}].concat((r.revisoes||[]).slice().reverse()).map(rv=>`<tr><td class="mono"><b>${E(rv.rev||'—')}</b>${rv.atual?' <span class="chip info">atual</span>':''}</td><td class="mono" style="white-space:nowrap">${rv.atual?'—':(rv.ate?C.fmtDT(rv.ate):'—')}</td><td>${E(rv.atual?'':rv.quem||'')}</td><td style="font-size:12.5px">${E(rv.atual?'':(rv.motivo||'')+(rv.origem?' · '+rv.origem:''))}</td><td style="font-size:11.5px" class="mono">${(rv.itens||[]).map(it=>E(it.id+' '+fD(it.inicio)+' → '+fD(it.entrega))).join('<br>')}</td></tr>`).join('')}</tbody></table></div>`,
      btn('btn-soft',`V324.historico('${r.id}')`,'<i class="bi bi-clock-history me-1"></i>Ver o histórico completo')):C.section('Revisões do cronograma',C.empty('Esta obra ainda não tem cronograma — crie no cartão acima.','bi-calendar3'));
    sec.replaceWith(d.firstElementChild)}}

function ajusta(){try{const M=document.getElementById('main');if(!M)return;const h=location.hash||'';
  if(/^#\/prjpainel/.test(h))ajustaPainel(M);
  else if(/^#\/prjobras\/?$/.test(h)||h==='#/prjobras')ajustaLista(M);
  else{const m=h.match(/^#\/prjobras\/([^/?#]+)/);if(m)ajustaObra(M,decodeURIComponent(m[1]))}
}catch(e){console.error('v324 ajusta',e)}}
V.ajusta=ajusta;
const _rm=window.renderMain;if(typeof _rm==='function'&&!_rm.__v324){window.renderMain=function(){const r=_rm.apply(this,arguments);ajusta();setTimeout(ajusta,0);setTimeout(ajusta,250);return r};window.renderMain.__v324=true}
T(()=>{if(/^#\/prj/.test(location.hash))renderMain()});
})();
/* ───── APRENDER FAZENDO: os passos 4 e 5 do capítulo Projetos clicavam em "Gerar cronograma" (os 12) — botão que saiu.
   Agora ensinam o jeito novo: criar o cronograma da obra e marcar que a dependência da 1.1 chegou. ───── */
(function(){
const OBRA="(()=>{const p=(S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''));return p?get('obras',p.obra_id):null})()";
function guia(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  const c=caps.find(k=>(k.passos||[]).some(p=>p.id==='c2p04'));if(!c)return false;
  if(!c.__v246)return false;if(c.__v324)return true;c.__v324=true;
  const p4=c.passos.find(p=>p.id==='c2p04'),p5=c.passos.find(p=>p.id==='c2p05');
  if(p4)Object.assign(p4,{menu:'Projetos › Projetos por obra › a obra › cartão “Cronograma de projetos”',
    faca:'No cartão azul “Cronograma de projetos”, clique em “Só projeto”.',digite:[],
    alvo:{css:'#main [data-v324card] button.btn-apple[onclick*="so_projeto"]',texto:'Só projeto',frame:null},
    porque:'A obra ganha as 5 entregas da equipe de Projetos (Anteprojeto, Executivo, Quadro, Forro, Lista de equipamentos). As datas ficam “a definir” até cada dependência chegar.',
    pronto:"(()=>{const o="+OBRA+";return !!o&&!!(window.V324&&V324.daObra(o.id))})()"});
  if(p5)Object.assign(p5,{menu:'Projetos › Projetos por obra › a obra › Cronograma › 1.1 › Chegou',
    faca:'Na linha 1.1 (Anteprojeto), clique em “Chegou”. Confira a data (hoje) e os 5 dias úteis e clique em “Gravar”.',
    digite:[{campo:'Chegou em',valor:'hoje (já vem preenchida)'},{campo:'Duração (dias úteis)',valor:'5'}],
    alvo:{css:'form[id^="copf"] button[type="submit"]',texto:'Gravar',frame:null},
    porque:'A dependência chegou: o início fica gravado hoje e a entrega é calculada (hoje + 5 dias úteis). Isso cria a Rev 01 e guarda a Rev 00 no histórico.',
    pronto:"(()=>{const o="+OBRA+";const r=o&&window.V324&&V324.daObra(o.id);return !!r&&!!(r.itens[0]||{}).depRecebida})()"});
  return true}
if(!guia()){let n=0;const t=setInterval(()=>{if(guia()||++n>150)clearInterval(t)},200)}
})();

