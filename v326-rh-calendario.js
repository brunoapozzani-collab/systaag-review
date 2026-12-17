/* =====================================================================================================
   v326 · RH — FERIADOS, PRESENÇA, DIAS DE VT E VR, FICHA PARA TODOS (Bruno, 17/12/2026)
   Bruno: faltavam RG, CTPS/CBO e as NR-01 e NR-18; todo documento com início e fim; “gozar até” um mês antes do fim do
   prazo; saber se a pessoa trabalhou ou não, para descontar; feriados no sistema; poder mudar os dias úteis de VT e VR.
   O que mora aqui (a ficha, o dossiê e a regra de férias foram mudados no próprio index.html):
     · FERIADOS — os oficiais são calculados (nacionais + São Paulo + Rio de Janeiro); a Base guarda só o que a TAAG muda:
       S.db.feriados[] (um registro por feriado). Tela: Base › Regras › Feriados.
     · PRESENÇA — todo dia útil conta como trabalhado; marca-se só a exceção: S.db.ponto_dias[] (um registro por pessoa e dia).
       Tela: Pessoas › RH › Presença. “Faltou” também desconta na folha do mês; as outras marcas, só VT e VR.
     · DIAS DE VT E VR — calculados (dias úteis − férias − atestado − presença); mudam por mês (S.db.ben_dias[], id 2027-01:SP)
       ou por pessoa (id 2027-01:FUN-001). O que muda depois do pedido feito vira acerto no mês seguinte.
     · CERTIFICAÇÕES NR — uma fonte só: o dossiê da pessoa. Treinamentos e certificações lê de lá.
   Nada é gravado ao abrir. Consertado de passagem: as férias saíam do VR duas vezes.
   ===================================================================================================== */
(function(){
'use strict';
if(window.RHCAL)return;
if(typeof S==='undefined'||!S||!S.db||typeof BEN==='undefined'||typeof FER==='undefined'){console.error('v326: base ausente');return}
const H=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const ENC=s=>encodeURIComponent(String(s)).replace(/'/g,'%27');
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const z=n=>String(n).padStart(2,'0');
const isoD=(y,m,d)=>{const x=new Date(y,m-1,d);return x.getFullYear()+'-'+z(x.getMonth()+1)+'-'+z(x.getDate())};
const soma=(iso,n)=>{const [y,m,d]=iso.split('-').map(Number);return isoD(y,m,d+n)};
const dBR=d=>d?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):'—';
const dow=iso=>new Date(iso+'T12:00:00').getDay();
const DSEM=['domingo','segunda','terça','quarta','quinta','sexta','sábado'],DL=['D','S','T','Q','Q','S','S'];
const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
const mesNome=mk=>(m=>m[0].toUpperCase()+m.slice(1))(MES[+mk.slice(5,7)-1])+' de '+mk.slice(0,4);
const diasDo=mk=>{const [y,m]=mk.split('-').map(Number);const n=new Date(y,m,0).getDate();return Array.from({length:n},(_,i)=>mk+'-'+z(i+1))};
const outroMes=(mk,d)=>{const [y,m]=mk.split('-').map(Number);return isoD(y,m+d,1).slice(0,7)};
const pl=(n,s,p)=>(+n).toLocaleString('pt-BR')+' '+(n===1?s:p);
const L=k=>Array.isArray(S.db[k])?S.db[k]:[];
const LW=k=>{if(!Array.isArray(S.db[k]))S.db[k]=[];return S.db[k]};
const eu=()=>T(()=>quemSou(),'');
const pode=()=>T(()=>UQ.nivel('rh'),3)>=2;
const exige=()=>{if(!pode())throw new RuleError('Só quem edita o RH pode mudar isto. Peça a um gestor.')};
const V=window.RHCAL={UFS:{SP:'São Paulo',RJ:'Rio de Janeiro'},ano:+today().slice(0,4)};

/* ═════════════ feriados ═════════════ */
function pascoa(y){const a=y%19,b=Math.floor(y/100),c=y%100,d=Math.floor(b/4),e=b%4,f=Math.floor((b+8)/25),g=Math.floor((b-f+1)/3),h=(19*a+b-d-g+15)%30,i=Math.floor(c/4),k=c%4,l=(32+2*e+2*i-h-k)%7,m=Math.floor((a+11*h+22*l)/451);
  return isoD(y,Math.floor((h+l-7*m+114)/31),(h+l-7*m+114)%31+1)}
function oficiais(y){const P=pascoa(y),F=(data,nome,onde,tipo)=>({id:'of:'+data+':'+onde,data,nome,onde,tipo,folga:tipo!=='facultativo',oficial:true}),D=(m,d)=>y+'-'+z(m)+'-'+z(d);
  return [F(D(1,1),'Confraternização Universal','todos','nacional'),F(D(1,20),'São Sebastião','RJ','municipal'),F(D(1,25),'Aniversário de São Paulo','SP','municipal'),
    F(soma(P,-48),'Carnaval (segunda)','todos','facultativo'),F(soma(P,-47),'Carnaval (terça)','RJ','estadual'),F(soma(P,-47),'Carnaval (terça)','SP','facultativo'),
    F(soma(P,-2),'Sexta-feira Santa','todos','nacional'),F(D(4,21),'Tiradentes','todos','nacional'),F(D(4,23),'São Jorge','RJ','estadual'),F(D(5,1),'Dia do Trabalho','todos','nacional'),
    F(soma(P,60),'Corpus Christi','SP','municipal'),F(soma(P,60),'Corpus Christi','RJ','estadual'),F(D(7,9),'Revolução Constitucionalista','SP','estadual'),
    F(D(9,7),'Independência','todos','nacional'),F(D(10,12),'Nossa Senhora Aparecida','todos','nacional'),F(D(11,2),'Finados','todos','nacional'),F(D(11,15),'Proclamação da República','todos','nacional'),
    F(D(11,20),'Consciência Negra','todos','nacional'),F(D(12,24),'Véspera de Natal','todos','facultativo'),F(D(12,25),'Natal','todos','nacional'),F(D(12,31),'Véspera de Ano-Novo','todos','facultativo')]}
/* os oficiais do ano + o que a TAAG mudou (folga sim/não) + os que a TAAG criou */
V.lista=function(y){const rs=L('feriados'),of=oficiais(y).map(f=>{const r=rs.find(x=>x&&x.id===f.id);return r?Object.assign(f,{folga:!!r.folga,mudado:true}):f});
  return of.concat(rs.filter(r=>r&&!r.oficial&&!r.removido&&String(r.data).slice(0,4)===String(y)).map(r=>Object.assign({tipo:'da empresa'},r,{folga:true}))).sort((a,b)=>a.data.localeCompare(b.data)||a.onde.localeCompare(b.onde))};
let memo={k:'',m:{}};
V.feriado=function(iso,uf){const k=JSON.stringify(L('feriados'));if(memo.k!==k)memo={k,m:{}};const y=iso.slice(0,4);
  if(!memo.m[y]){const o=memo.m[y]={};V.lista(+y).forEach(f=>{if(!f.folga)return;(f.onde==='todos'?Object.keys(V.UFS):[f.onde]).forEach(u=>{o[f.data+u]=o[f.data+u]||f})})}
  return memo.m[y][iso+(uf||'SP')]||null};
V.util=(iso,uf)=>{const w=dow(iso);return w>0&&w<6&&!V.feriado(iso,uf)};
V.uteis=(mk,uf)=>diasDo(mk).filter(d=>V.util(d,uf)).length;
V.uf=function(p){if(!p)return 'SP';if(p.cad&&V.UFS[p.cad.uf])return p.cad.uf;if(p.ben&&p.ben.vt&&p.ben.vt.operador==='RIOCARD')return 'RJ';
  const q=p.pessoa_id&&L('pessoas').find(x=>x&&x.id===p.pessoa_id);return /\bRJ\b|rio de janeiro/i.test([p.cargo,q&&q.cargo,q&&q.unidade].join(' '))?'RJ':'SP'};
A.feriadoFolga=function(id,folga){exige();const f=V.lista(+id.split(':')[1].slice(0,4)).find(x=>x.id===id);if(!f)throw new RuleError('Feriado não encontrado.');
  let r=L('feriados').find(x=>x.id===id);if(!r){r={id,data:f.data,nome:f.nome,onde:f.onde,oficial:true};LW('feriados').push(r)}r.folga=!!folga;r.por=eu();r.em=today();S.changed.add('feriados');log('feriados',id,f.nome+' '+dBR(f.data),null,folga?'folga':'trabalha')};
A.feriadoNovo=function(data,nome,onde){exige();nome=String(nome||'').trim();if(!data)throw new RuleError('Escolha a data.');if(!nome)throw new RuleError('Dê um nome ao feriado.');onde=V.UFS[onde]?onde:'todos';
  if(V.lista(+data.slice(0,4)).some(f=>f.data===data&&f.folga&&(f.onde===onde||f.onde==='todos')))throw new RuleError('Esse dia já é folga no calendário.');
  LW('feriados').push({id:'fe:'+uid('f'),data,nome,onde,folga:true,por:eu(),em:today()});V.ano=+data.slice(0,4);S.changed.add('feriados');log('feriados',data,'feriado da empresa',null,nome)};
A.feriadoTira=function(id){exige();const r=L('feriados').find(x=>x.id===id&&!x.oficial);if(!r)return;r.removido=true;r.por=eu();r.em=today();S.changed.add('feriados');log('feriados',id,'feriado removido',r.nome,null)};

/* ═════════════ presença ═════════════ */
const TP=V.TIPOS={falta:{lb:'Faltou',s:'F',vt:1,vr:1,c:'#dc2626',d:'desconta VT, VR e o dia na folha'},abonada:{lb:'Falta abonada',s:'A',vt:1,vr:1,c:'#b45309',d:'desconta só VT e VR'},
  folga:{lb:'Folga',s:'L',vt:1,vr:1,c:'#64748b',d:'desconta só VT e VR'},home:{lb:'Home office',s:'H',vt:1,vr:0,c:'#7c3aed',d:'desconta só o VT'},extra:{lb:'Trabalhou na folga',s:'T',vt:-1,vr:-1,c:'#15803d',d:'fim de semana ou feriado: soma VT e VR'}};
const chave=p=>p.pessoa_id||p.nome;
const reg=(p,iso)=>L('ponto_dias').find(r=>r&&r.id===chave(p)+':'+iso&&r.tipo)||null;
const atestado=(p,iso)=>(S.db.rhdocs&&S.db.rhdocs[p.nome]||[]).some(r=>{if(r.tipo!=='atestado')return false;const i=r.inicio||r.emitido;if(!i)return false;const f=r.validade&&r.validade>=i?r.validade:soma(i,(+r.dias||1)-1);return iso>=i&&iso<=f});
/* o que aconteceu no dia: só um motivo por dia, para nada descontar duas vezes */
V.dia=function(p,iso){const uf=V.uf(p),f=V.feriado(iso,uf),w=dow(iso),r=reg(p,iso);
  if(p.cad&&p.cad.admissao&&iso<p.cad.admissao)return {k:'antes'};
  if(f||w===0||w===6)return r&&r.tipo==='extra'?{k:'extra'}:f?{k:'feriado',nome:f.nome}:{k:'fds'};
  if(FER.segs(p).some(s=>iso>=s.inicio&&iso<=s.fim))return {k:'ferias'};
  if(atestado(p,iso))return {k:'atestado'};
  return r&&r.tipo!=='extra'?{k:r.tipo}:{k:'ok'}};
function calc(p,mk){const c={antes:0,ferias:0,atestado:0,falta:0,abonada:0,folga:0,home:0,extra:0},uf=V.uf(p);
  diasDo(mk).forEach(d=>{const x=V.dia(p,d);if(x.k==='antes'?V.util(d,uf):c[x.k]!=null)c[x.k]++});
  const fora=c.antes+c.ferias+c.atestado+c.falta+c.abonada+c.folga;
  /* faltas lançadas direto na folha do mês, sem dia marcado */
  const solta=mk===monthKey(today())?Math.max(0,(+p.falta||0)-c.falta):0;
  const M=V.mes(mk,uf);return Object.assign(c,{solta,cal:M.cal,baseVT:M.vt,baseVR:M.vr,vt:Math.max(0,M.vt-fora-solta-c.home+c.extra),vr:Math.max(0,M.vr-fora-solta+c.extra)})}
V.mes=function(mk,uf){const cal=V.uteis(mk,uf),r=L('ben_dias').find(x=>x&&x.id===mk+':'+uf)||{};return {cal,vt:r.vt==null?cal:+r.vt,vr:r.vr==null?cal:+r.vr,mudou:r.vt!=null||r.vr!=null}};
const manual=(p,mk)=>L('ben_dias').find(x=>x&&x.id===mk+':'+chave(p))||{};
/* acerto: o que mudou no mês passado depois que o pedido dele já tinha sido feito */
function acerto(p,mk){const a=outroMes(mk,-1),l=T(()=>S.db.pedidosBen[a].linhas[chave(p)],null);if(!l)return {vt:0,vr:0};const c=calc(p,a);return {vt:c.vt-l.vt,vr:c.vr-l.vr}}
V.linha=function(p,mk){const c=calc(p,mk),m=manual(p,mk),a=acerto(p,mk);const um=k=>m[k]!=null?+m[k]:Math.max(0,c[k]+a[k]);return {c,a,manVT:m.vt!=null,manVR:m.vr!=null,autoVT:Math.max(0,c.vt+a.vt),autoVR:Math.max(0,c.vr+a.vr),dVT:um('vt'),dVR:um('vr')}};
const motivos=(c,a)=>[[c.ferias,'férias'],[c.atestado,'atestado'],[c.falta+c.solta,'falta'],[c.abonada,'abonada'],[c.folga,'folga'],[c.home,'home office (só VT)'],[c.antes,'antes da admissão']].filter(x=>x[0]).map(x=>'−'+x[0]+' '+x[1]).concat(c.extra?['+'+c.extra+' trabalhou na folga']:[],a.vt||a.vr?['acerto do mês passado: VT '+(a.vt>0?'+':a.vt<0?'−':'')+Math.abs(a.vt)+' · VR '+(a.vr>0?'+':a.vr<0?'−':'')+Math.abs(a.vr)]:[]);
BEN.linha=function(p,mk){const ok=benOk(p),x=V.linha(p,mk),vd=ok?BEN.valorDiario(p):0;
  return {p,x,uteis:x.c.baseVT,fer:x.c.ferias,fal:x.c.falta+x.c.solta,at:x.c.atestado,dias:x.dVT,diasVT:x.dVT,diasVR:x.dVR,vd,vt:ok&&T(()=>p.ben.vt.operador,'')?x.dVT*vd:0,vr:ok&&T(()=>p.ben.vr,false)?x.dVR*PF().tarifas.vr:0,descVr:0,obs:motivos(x.c,x.a).join(' · '),na:!ok}};
(function(){const f=A.gerarPedidoBen;A.gerarPedidoBen=function(mk){const ls={};S.db.folha.filter(benOk).forEach(p=>{const c=calc(p,mk);ls[chave(p)]={vt:c.vt,vr:c.vr}});const r=f.apply(A,arguments);if(S.db.pedidosBen[mk])S.db.pedidosBen[mk].linhas=ls;return r}})();
A.setBenDias=function(id,k,v){exige();const n=v===''||v==null?null:Math.round(+v);if(n!=null&&!(n>=0&&n<=31))throw new RuleError('Use um número de dias entre 0 e 31.');
  let r=L('ben_dias').find(x=>x.id===id);if(!r){if(n==null)return;r={id};LW('ben_dias').push(r)}const antes=r[k];r[k]=n;r.por=eu();r.em=today();S.changed.add('ben_dias');log('ben_dias',id,'dias de '+k.toUpperCase(),antes,n)};

function grava(p,iso,tipo){const id=chave(p)+':'+iso;let r=L('ponto_dias').find(x=>x&&x.id===id);if(!r){if(!tipo)return;r={id,pessoa_id:p.pessoa_id||'',nome:p.nome,data:iso};LW('ponto_dias').push(r)}r.tipo=tipo||'';r.por=eu();r.em=today();S.changed.add('ponto_dias')}
A.marcarDia=function(nome,iso,tipo){exige();const p=S.db.folha.find(x=>x.nome===nome);if(!p)throw new RuleError('Pessoa sem ficha de RH.');const x=V.dia(p,iso),livre=['fds','feriado','extra'].includes(x.k),r=reg(p,iso),antes=r?r.tipo:'';
  if(x.k==='antes')throw new RuleError('Antes da admissão.');if(x.k==='ferias')throw new RuleError('Esse dia já está em férias.');if(x.k==='atestado')throw new RuleError('Esse dia já tem atestado no dossiê.');
  if(tipo&&tipo===antes)tipo='';
  if(tipo==='extra'&&!livre)throw new RuleError('Dia útil já conta como trabalhado. “Trabalhou na folga” é para fim de semana e feriado.');
  if(tipo&&tipo!=='extra'&&livre)throw new RuleError((x.nome||'Fim de semana')+' já é folga: não há o que descontar.');
  if(tipo==='falta'&&iso>today())throw new RuleError('Falta só depois que o dia chega. Para o futuro, use Folga ou Falta abonada.');
  grava(p,iso,tipo);
  if(iso.slice(0,7)===monthKey(today())){if(tipo==='falta'&&antes!=='falta')p.falta=(+p.falta||0)+1;if(antes==='falta'&&tipo!=='falta')p.falta=Math.max(0,(+p.falta||0)-1);if(tipo==='falta'||antes==='falta')S.changed.add('folha')}
  const al=T(()=>S.db.escala.alloc[nome],null);if(al&&al[iso]!==undefined){if(tipo==='falta'||tipo==='folga')al[iso]=tipo;else if(al[iso]==='falta'||al[iso]==='folga')al[iso]='escritorio'}
  log('ponto_dias',nome,dBR(iso),antes?TP[antes].lb:'trabalhou',tipo?TP[tipo].lb:'trabalhou')};
/* a grade de escala dos técnicos também marca falta e folga: o mesmo registro */
(function(){const f=A.setEscala;if(typeof f!=='function')return;A.setEscala=function(nome,dia){const r=f.apply(A,arguments);const p=S.db.folha.find(x=>x.nome===nome),al=T(()=>S.db.escala.alloc[nome][dia],'');if(p&&dow(dia)!==6&&dow(dia)!==0){const a=reg(p,dia);if(al==='falta'||al==='folga')grava(p,dia,al);else if(a&&(a.tipo==='falta'||a.tipo==='folga'))grava(p,dia,'')}return r}})();

/* ═════════════ certificações NR: lidas do dossiê ═════════════ */
const ehNR=t=>/^nr\d+$/.test(String(t||''));
V.certs=()=>L('folha').flatMap(p=>p.pessoa_id?(S.db.rhdocs&&S.db.rhdocs[p.nome]||[]).filter(r=>ehNR(r.tipo)).map((r,i)=>({id:'doc:'+p.pessoa_id+':'+i,pessoa_id:p.pessoa_id,treino_id:'tr_'+r.tipo,feito_em:r.inicio||r.emitido,vence_em:r.validade||'',por:'dossiê'})):[]);
V.certNoDossie=function(pid,tid,ini,fim){const tipo=String(tid||'').replace(/^tr_/,''),p=L('folha').find(x=>x.pessoa_id===pid);if(!ehNR(tipo)||!p)return false;const a=S.db.rhdocs[p.nome]=S.db.rhdocs[p.nome]||[];let r=a.find(x=>x.tipo===tipo);if(!r){r={tipo,arquivo:'sem arquivo ainda',emitido:today(),sem:true};a.push(r)}r.inicio=ini;r.validade=fim||null;return true};
/* NR-01 e NR-18 entram nas listas da Base (tipos de documento e catálogo de treinamentos) uma vez; quem tirar depois, tirou */
const NRS=[['nr01','NR-01 · gerenciamento de riscos','NR-01 — Gerenciamento de riscos'],['nr18','NR-18 · construção civil','NR-18 — Segurança na construção civil']];
function listas(){const c=T(()=>S.db.cad.doc_cat.find(d=>d.id==='nr'),null);if(c&&!c.v326){NRS.slice().reverse().forEach(n=>{if(!c.tipos.some(t=>t.id===n[0]))c.tipos.unshift({id:n[0],nome:n[1]})});c.v326=true;T(()=>syncCad())}
  const t=T(()=>S.db.pc.treinos,null);if(Array.isArray(t)&&!S.db.pc.v326){NRS.forEach(n=>{if(!t.some(x=>x.id==='tr_'+n[0]))t.push({id:'tr_'+n[0],nome:n[2],area:'Segurança',validade_meses:24,exige:'Obra'})});S.db.pc.v326=true}}

/* ═════════════ ficha de RH para quem já está na Equipe ═════════════ */
const semFicha=()=>{const F=L('folha');return L('pessoas').filter(p=>p&&p.ativo!==false&&!p.desligado&&!F.some(f=>f.pessoa_id===p.id||f.nome===p.nome)).sort((a,b)=>String(a.nomeCompleto||a.nome).localeCompare(String(b.nomeCompleto||b.nome),'pt-BR'))};
A.fichaRH=function(pid,regime,adm){exige();const q=L('pessoas').find(x=>x&&x.id===pid);if(!q)throw new RuleError('Escolha a pessoa.');if(!semFicha().includes(q))throw new RuleError('Essa pessoa já tem ficha de RH.');adm=adm||q.dataAdmissao;if(!adm)throw new RuleError('Informe a admissão: férias, VT e VR contam a partir dela.');
  const dep=String(q.dep||q.departamento||''),txt=(dep+' '+(q.departamento||'')+' '+(q.cargo||'')).toLowerCase(),classe=/t[eé]cnic|opera[cç]|instala|obras/.test(txt)?'cmv':/comercial|consultor|vend/.test(txt)?'com':'adm',clt=regime!=='PJ';
  const p={nome:q.nome,cargo:q.cargo||'—',dep:dep||'—',regime:clt?'CLT':'PJ',classe,disc:classe==='cmv'?'instalacao':null,he:0,falta:0,ferias:{saldo:0,prog:'a programar',status:'ok',inicio:null,fim:null},escala:'Seg–Sex',
    cad:{admissao:adm,cpf:'',rg:'',rg_orgao:'',ctps:'',cbo:'',telefone:q.telefone||'',endereco:'',banco:'',saude:{plano:'',restricoes:'',medicacao:''},obs:'',tamanhos:{camiseta:'',calca:'',calcado:''}},ben:{vt:{operador:null,trechos:[]},vr:clt},regras:[],ajustes:{},empresa:T(()=>L('folha')[0].empresa,'')||T(()=>EMP()[0].id,''),pagto_participacao:clt?'folha':'titulo',fer:{quitado_ate:-1,seg:[]},pessoa_id:q.id};
  /* quem já tem anos de casa: os períodos antigos são dados como quitados; fica aberto o último completo */
  const comp=FER.aqs(p).filter(a=>a.fim<today());if(comp.length>1)p.fer.quitado_ate=comp[comp.length-2].k;
  S.db.folha.push(p);S.db.rhdocs[p.nome]=S.db.rhdocs[p.nome]||[];if(!q.dataAdmissao)q.dataAdmissao=adm;
  if(classe==='cmv'&&S.db.escala&&S.db.escala.alloc){const al=S.db.escala.alloc[p.nome]={};(S.db.escala.semana||[]).forEach(d=>al[d]='escritorio')}
  S.changed.add('folha');log('folha',p.nome,'ficha de RH criada',null,p.regime);return p.nome};
function cardSemFicha(){if(window.ADM7)return '';const q=semFicha();if(!q.length||!pode())return '';
  return `<div class="card p-3 mb-3" data-v326="semficha" style="border-left:4px solid #0d6efd"><b>${pl(q.length,'pessoa da Equipe ainda não tem','pessoas da Equipe ainda não têm')} ficha de RH</b><div class="sub mb-2">É na ficha que entram RG, CTPS, CBO, documentos, VT, VR e férias.</div>
  <div class="row g-2 align-items-end"><div class="col-md-5"><label class="sub" for="fr_p">Pessoa</label><select id="fr_p" class="form-select form-select-sm" onchange="document.getElementById('fr_a').value=(this.selectedOptions[0]||{}).dataset.adm||''"><option value="">Escolher…</option>${q.map(p=>`<option value="${H(p.id)}" data-adm="${H(p.dataAdmissao||'')}">${H(p.nomeCompleto||p.nome)}</option>`).join('')}</select></div>
  <div class="col-6 col-md-2"><label class="sub" for="fr_r">Vínculo</label><select id="fr_r" class="form-select form-select-sm"><option>CLT</option><option>PJ</option></select></div><div class="col-6 col-md-2"><label class="sub" for="fr_a">Admissão</label><input id="fr_a" type="date" class="form-control form-control-sm"></div>
  <div class="col-md-3"><button class="btn-apple w-100" onclick="run(()=>{const n=A.fichaRH(fr_p.value,fr_r.value,fr_a.value);location.hash='#/colaboradores/'+encodeURIComponent(n)},'Ficha criada')">Criar ficha</button></div></div></div>`}

/* ═════════════ telas ═════════════ */
const CSS=`.rhc-g{border-collapse:separate;border-spacing:0;font-size:12px;width:100%}.rhc-g th,.rhc-g td{padding:3px 0;text-align:center;border-bottom:1px solid var(--bd,#e5e7eb);white-space:nowrap}
.rhc-g th:first-child,.rhc-g td:first-child{position:sticky;left:0;background:var(--card,#fff);text-align:left;padding:4px 6px 4px 12px;z-index:1;max-width:158px;overflow:hidden;text-overflow:ellipsis}
.rhc-g th{font-size:10.5px;font-weight:700;opacity:.75}.rhc-g th.hj{color:#0071e3;opacity:1}
.rhc-g .t{padding:3px 5px;font-weight:700;font-variant-numeric:tabular-nums}
.rhc-d{width:24.6px;min-width:24.6px;height:26px;border-radius:7px;border:0;font-size:11px;font-weight:700;background:rgba(34,160,90,.13);color:#15803d;padding:0;cursor:pointer;display:inline-block;line-height:25px}
.rhc-d.off{background:rgba(127,127,127,.1);color:rgba(127,127,127,.75)}.rhc-d.fer{background:rgba(245,158,11,.22);color:#92400e}.rhc-d.vac{background:rgba(13,110,253,.16);color:#0b5ed7;cursor:default}.rhc-d.at{background:rgba(219,39,119,.15);color:#be185d;cursor:default}.rhc-d.fut{background:rgba(127,127,127,.05);color:transparent;box-shadow:inset 0 0 0 1px rgba(127,127,127,.2)}.rhc-d.no{background:none;cursor:default;color:transparent}
.rhc-d:hover:not(.no):not(.vac):not(.at){box-shadow:0 0 0 2px #0071e3}
.rhc-b{display:inline-flex;align-items:center;gap:7px;border:1.5px solid transparent;border-radius:10px;padding:6px 12px 6px 7px;background:rgba(127,127,127,.1);font-size:13px;font-weight:600;color:inherit}.rhc-b i{font-style:normal;width:22px;height:22px;border-radius:6px;color:#fff;display:grid;place-items:center;font-size:11px;font-weight:800}.rhc-b.on{border-color:#0071e3;background:rgba(0,113,227,.09)}
.rhc-n{width:62px!important;text-align:center;font-weight:700;display:inline-block!important}.rhc-n.man{border-color:#0071e3!important;box-shadow:0 0 0 2px rgba(0,113,227,.15)}
.rhc-porta{cursor:pointer;height:100%}.rhc-porta:hover .v{text-decoration:underline dotted}
.rhc-x{border:0;background:none;color:#0071e3;font-size:12px;padding:2px 4px}
.bn-rhc-sw{border:1px solid rgba(127,127,127,.35);border-radius:999px;padding:4px 12px;font:600 12.5px inherit;font-family:inherit;background:none;color:inherit;cursor:pointer}.bn-rhc-sw.bn-rhc-on{background:#15803d;border-color:#15803d;color:#fff}
.bn-rhc-f{display:flex;gap:10px;flex-wrap:wrap;align-items:flex-end}.bn-rhc-f label{font-size:12px;font-weight:600;display:grid;gap:4px}.bn-rhc-f input,.bn-rhc-f select{font:inherit;font-size:14px;padding:8px 10px;border:1px solid rgba(127,127,127,.4);border-radius:10px;background:transparent;color:inherit;min-height:40px}`;
const st=document.createElement('style');st.id='v326-css';st.textContent=CSS;document.head.appendChild(st);
const nav=(mk,extra)=>`<div class="d-flex align-items-center gap-2"><button class="btn-soft" aria-label="Mês anterior" onclick="RHCAL.vaiMes(-1)">‹</button><b style="font-size:18px">${mesNome(mk)}</b><button class="btn-soft" aria-label="Próximo mês" onclick="RHCAL.vaiMes(1)">›</button>${extra||''}</div>`;
V.vaiMes=d=>{benMes=outroMes(benMes,d);render()};
const ufsUsadas=()=>Object.keys(V.UFS).filter(u=>u==='SP'||S.db.folha.some(p=>V.uf(p)===u));
/* a ponte: dias de semana − feriados = dias úteis */
function ponte(mk,uf){const s=diasDo(mk).filter(d=>dow(d)>0&&dow(d)<6),f=s.map(d=>V.feriado(d,uf)).filter(Boolean);return `${s.length} dias de semana${f.length?` − ${pl(f.length,'feriado','feriados')} (${f.map(x=>H(x.nome)+' '+x.data.slice(8,10)+'/'+x.data.slice(5,7)).join(', ')})`:' − nenhum feriado'} = <b>${s.length-f.length} dias úteis</b>`}
/* quem não tem a Base abre o MESMO calendário dentro do RH */
const LKF=()=>`<a href="#/${T(()=>UQ.nivel('bregras'),3)>=1?'bregras/Feriados':'rh/feriados'}">Feriados</a>`;

V.pincel='falta';V.pega=k=>{V.pincel=k;render()};
V.clica=(n,iso)=>{const nome=decodeURIComponent(n),k=V.pincel,p=S.db.folha.find(x=>x.nome===nome),r=p&&reg(p,iso),limpa=r&&r.tipo===k;run(()=>A.marcarDia(nome,iso,k),limpa?'Marca tirada: conta como dia normal':`${H(TP[k].lb)} · ${dBR(iso)}`)};
V.resumo=function(){const mk=monthKey(today()),n=S.db.folha.reduce((a,p)=>a+diasDo(mk).filter(d=>V.dia(p,d).k==='falta').length,0);return pl(n,'falta','faltas')};
V.telaPresenca=function(){const mk=benMes,ds=diasDo(mk),hj=today(),F=S.db.folha,ed=pode();
  const cel=(p,d)=>{const x=V.dia(p,d),t=TP[x.k],n=ENC(p.nome),ti=H(p.nome+' · '+dBR(d)+' · ');const b=(cls,s,lb,sty,vivo)=>`<${vivo&&ed?'button':'span'} class="rhc-d ${cls}" title="${ti+H(lb)}" aria-label="${ti+H(lb)}" ${sty?`style="${sty}"`:''} ${vivo&&ed?`onclick="RHCAL.clica('${n}','${d}')"`:''}>${s}</${vivo&&ed?'button':'span'}>`;
    if(t)return b('',t.s,t.lb,`background:${t.c};color:#fff`,1);if(x.k==='antes')return b('no','·','antes da admissão');if(x.k==='ferias')return b('vac','Fé','férias');if(x.k==='atestado')return b('at','At','atestado (dossiê)');
    if(x.k==='feriado')return b('fer','★',x.nome,'',1);if(x.k==='fds')return b('off','–','fim de semana','',1);return d>hj?b('fut','·','dia útil','',1):b('','✓','trabalhou','',1)};
  const lin=p=>{const c=calc(p,mk);return `<tr><td><a href="#/colaboradores/${ENC(p.nome)}" title="${H(p.nome)}">${H(p.nome)}</a>${V.uf(p)==='RJ'?' <span class="sub">RJ</span>':''}</td>${ds.map(d=>`<td>${cel(p,d)}</td>`).join('')}<td class="t">${benOk(p)?c.vt:'—'}</td><td class="t">${benOk(p)?c.vr:'—'}</td></tr>`};
  return `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2">${nav(mk)}<span class="sub">${ufsUsadas().map(u=>(ufsUsadas().length>1?V.UFS[u]+': ':'')+ponte(mk,u)).join('<br>')} · ${LKF()}</span></div>
  <div class="card p-3 mb-3"><b>Todo dia útil já conta como trabalhado. Marque só a exceção:</b> <span class="sub">escolha o motivo e clique no dia; clique de novo para tirar.</span>
   <div class="d-flex flex-wrap gap-2 mt-2">${Object.keys(TP).map(k=>`<button class="rhc-b ${V.pincel===k?'on':''}" aria-pressed="${V.pincel===k}" onclick="RHCAL.pega('${k}')"><i style="background:${TP[k].c}">${TP[k].s}</i>${TP[k].lb}</button>`).join('')}</div><div class="sub mt-2"><b>${TP[V.pincel].lb}:</b> ${TP[V.pincel].d}. Atestado entra pelo dossiê da pessoa; férias, pela aba Férias.</div></div>
  ${F.length?`<div class="card"><div class="tblwrap" style="overflow-x:auto"><table class="rhc-g no-filter"><thead><tr><th>Pessoa</th>${ds.map(d=>`<th class="${d===hj?'hj':''}">${DL[dow(d)]}<br>${+d.slice(8)}</th>`).join('')}<th class="t">Dias<br>VT</th><th class="t">Dias<br>VR</th></tr></thead><tbody>${F.map(lin).join('')}</tbody></table></div></div>`:'<div class="card p-4">Ninguém tem ficha de RH ainda. Crie em <a href="#/rh/pessoas">RH › Pessoas</a>.</div>'}`};

/* VT e VR do mês: uma linha por pessoa, dias que dá para mudar */
const num=(id,k,v,man,auto,lb)=>pode()?`<input type="number" min="0" max="31" class="form-control form-control-sm rhc-n ${man?'man':''}" aria-label="${H(lb)}" value="${v}" onchange="run(()=>A.setBenDias('${H(id)}','${k}',this.value),'Dias de ${k.toUpperCase()} salvos')">${man?`<div><button class="rhc-x" title="Voltar ao número calculado" onclick="run(()=>A.setBenDias('${H(id)}','${k}',''),'Voltou ao calculado')">↺ ${auto}</button></div>`:''}`:`<b>${v}</b>`;
const porta=h=>`<div role="button" tabindex="0" class="rhc-porta" title="Ver pessoa por pessoa" onclick="document.getElementById('rhc_quem').scrollIntoView({behavior:'smooth'})" onkeydown="if(event.key==='Enter')this.click()">${h}</div>`;
beneficiosTab=function(){const mk=benMes,TA=PF().tarifas,r=S.db.regras.rh,ls=BEN.mes(mk).filter(l=>!l.na),tot=BEN.totais(mk),ped=S.db.pedidosBen[mk],ufs=ufsUsadas(),vin=[...new Set(['CLT','PJ',...S.db.folha.map(p=>p.regime)])];
  const uso=l=>T(()=>l.p.ben.vt.operador,'');
  return `<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">${nav(mk)}${ped?`<span class="chip ok">pedido feito em ${dBR(ped.data)} · VT ${BRLc(ped.vt)} · VR ${BRLc(ped.vr-(ped.descVr||0))}</span>`:`<button class="btn-apple" onclick="run(()=>A.gerarPedidoBen('${mk}'),'Pedido gerado: uma conta a pagar por operadora + Swile')"><i class="bi bi-cart-check me-1"></i>Gerar pedido do mês → contas a pagar</button>`}</div>
  <div class="card p-3 mb-3" data-v326="mes"><b>Dias úteis do mês</b><div class="sub mb-2">Saem do calendário (${LKF()}). Mude aqui se o mês da TAAG for diferente: vale para todos.</div>
   ${ufs.map(u=>{const m=V.mes(mk,u);return `<div class="d-flex align-items-center flex-wrap gap-3 py-2" style="border-top:1px solid var(--bd)"><span style="flex:1 1 260px"><b>${V.UFS[u]}</b><div class="sub">${ponte(mk,u)}</div></span><span class="text-center"><span class="sub">VT</span> ${num(mk+':'+u,'vt',m.vt,m.vt!==m.cal,m.cal,'Dias úteis de VT '+V.UFS[u])}</span><span class="text-center"><span class="sub">VR</span> ${num(mk+':'+u,'vr',m.vr,m.vr!==m.cal,m.cal,'Dias úteis de VR '+V.UFS[u])}</span></div>`}).join('')}</div>
  <div class="row g-3 mb-3"><div class="col-6 col-lg-3">${porta(stat('VT DO MÊS',BRLc(tot.vt),OPERADORES.filter(o=>tot.porOp[o]>0).map(o=>o+' '+BRLc(tot.porOp[o])).join(' + ')||'ninguém com operadora marcada','bl'))}</div><div class="col-6 col-lg-3">${porta(stat('VR DO MÊS (SWILE)',BRLc(tot.vr),`${pl(ls.filter(l=>l.vr>0).reduce((a,l)=>a+l.diasVR,0),'dia','dias')} × ${BRLc(TA.vr)}`,'gr'))}</div>
   <div class="col-lg-6"><div class="card p-3 h-100"><div class="d-flex justify-content-between align-items-center"><b>Tarifas</b><span class="sub">reajuste em <input type="date" class="form-control form-control-sm d-inline-block" style="width:150px" value="${TA.reajuste||''}" onchange="run(()=>A.setTarifa('reajuste',this.value),'')"></span></div><div class="row g-1 mt-1" style="font-size:12.5px">${Object.entries(TRECHO_LB).concat([['vr','VR por dia (Swile)']]).map(([k,l])=>`<div class="col-6 d-flex justify-content-between align-items-center gap-1"><span>${H(l)}</span><input type="number" step="0.01" aria-label="${H(l)}" class="form-control form-control-sm text-end" style="width:84px" value="${TA[k]}" onchange="run(()=>A.setTarifa('${k}',this.value),'Tarifa atualizada')"></div>`).join('')}</div></div></div></div>
  <div class="card p-3 mb-3" id="rhc_quem"><h6 class="mb-0">Quanto vai para cada pessoa</h6><div class="sub mb-2">Dias = dias úteis − férias − atestado − o que foi marcado em <a href="#/rh/presenca">Presença</a>. Mude o número se precisar; ↺ volta ao calculado.</div>
   <div class="tblwrap"><table class="tbl"><thead><tr><th>Pessoa</th><th>Descontos e acertos</th><th class="text-center">Dias VT</th><th class="text-end">VT por dia</th><th class="text-end">VT do mês</th><th class="text-center">Dias VR</th><th class="text-end">VR do mês</th></tr></thead><tbody>${ls.map(l=>`<tr><td><b>${H(l.p.nome)}</b><div class="sub">${V.uf(l.p)} · ${uso(l)?H(OPER_LB[uso(l)]||uso(l)):'sem VT'}</div></td><td class="sub">${H(l.obs)||'—'}</td><td class="text-center">${uso(l)?num(mk+':'+chave(l.p),'vt',l.x.dVT,l.x.manVT,l.x.autoVT,'Dias de VT de '+l.p.nome):'—'}</td><td class="text-end" style="white-space:nowrap">${uso(l)?BRLc(l.vd):'—'}</td><td class="text-end" style="white-space:nowrap"><b>${uso(l)?BRLc(l.vt):'—'}</b></td><td class="text-center">${l.p.ben&&l.p.ben.vr?num(mk+':'+chave(l.p),'vr',l.x.dVR,l.x.manVR,l.x.autoVR,'Dias de VR de '+l.p.nome):'—'}</td><td class="text-end" style="white-space:nowrap"><b>${l.p.ben&&l.p.ben.vr?BRLc(l.vr):'—'}</b></td></tr>`).join('')||'<tr><td colspan="7" class="sub">Ninguém com direito a VT e VR ainda.</td></tr>'}</tbody></table></div></div>
  <div class="card p-3"><h6 class="mb-0">Quem usa o quê</h6><div class="d-flex flex-wrap gap-3 align-items-center mb-2"><span class="sub">VT e VR valem para:</span>${vin.map(v=>`<label><input type="checkbox" ${r.vt_vr_vinculos.includes(v)?'checked':''} onchange="run(()=>A.setRegraRH('vt_vr_vinculos',['${H(v)}',this.checked]),'Regra de VT e VR salva')"> ${H(v)}</label>`).join('')}</div>
   <div class="tblwrap"><table class="tbl"><thead><tr><th>Pessoa</th><th>VT: operadora</th><th>Trechos (ida e volta)</th><th>VR</th></tr></thead><tbody>${S.db.folha.map(p=>{const n=ENC(p.nome),op=T(()=>p.ben.vt.operador,'');return benOk(p)?`<tr><td><b>${H(p.nome)}</b></td><td><select class="form-select form-select-sm" style="max-width:220px" aria-label="Operadora de ${H(p.nome)}" onchange="run(()=>A.setVT(decodeURIComponent('${n}'),this.value),'Operadora de VT salva')"><option value="">não usa</option>${OPERADORES.map(o=>`<option value="${H(o)}" ${op===o?'selected':''}>${H(OPER_LB[o])}</option>`).join('')}</select></td><td>${op?Object.keys(TRECHO_LB).filter(k=>(op==='RIOCARD')===/_rj$/.test(k)).map(k=>`<button class="btn-soft me-1 mb-1" aria-pressed="${p.ben.vt.trechos.includes(k)}" style="font-size:11px;padding:3px 9px;${p.ben.vt.trechos.includes(k)?'background:#0d6efd;color:#fff':''}" onclick="run(()=>A.toggleTrecho(decodeURIComponent('${n}'),'${k}'),'')">${H(TRECHO_LB[k])} ${BRLc(2*TA[k])}</button>`).join(''):'<span class="sub">—</span>'}</td><td style="white-space:nowrap"><label><input type="checkbox" ${p.ben&&p.ben.vr?'checked':''} onchange="run(()=>A.setVR(decodeURIComponent('${n}'),this.checked),'VR salvo')"> Swile</label></td></tr>`:`<tr><td><b>${H(p.nome)}</b></td><td colspan="3" class="sub">não se aplica (${H(p.regime)})</td></tr>`}).join('')}</tbody></table></div></div>`};

/* Base › Regras › Feriados (as classes ganham "bn-" na Base nova) */
V.vaiAno=d=>{V.ano+=d;render()};
V.telaFeriados=function(){const ls=V.lista(V.ano),ed=pode(),on=ls.filter(f=>f.folga),q=u=>on.filter(f=>(f.onde==='todos'||f.onde===u)&&dow(f.data)>0&&dow(f.data)<6).length,LT={todos:'todos',SP:'São Paulo',RJ:'Rio de Janeiro'};
  return `<div class="card mt"><div class="bn-rhc-f" style="justify-content:space-between;align-items:center"><h3 style="margin:0">Feriados de ${V.ano}</h3><span><button type="button" class="btn g" onclick="RHCAL.vaiAno(-1)">‹ ${V.ano-1}</button> <button type="button" class="btn g" onclick="RHCAL.vaiAno(1)">${V.ano+1} ›</button></span></div>
  <p class="sm mut">Em dia de semana: ${q('SP')} em São Paulo, ${q('RJ')} no Rio. Descontam do VT e do VR e aparecem na Presença. Clique em Folga ou Trabalha para mudar.</p>
  <div class="tw"><table class="no-filter"><tr><th>Data</th><th>Feriado</th><th>Onde</th><th>Na TAAG</th></tr>${ls.map(f=>`<tr><td style="white-space:nowrap">${dBR(f.data)}<br><span class="sm mut">${DSEM[dow(f.data)]}</span></td><td>${H(f.nome)}<br><span class="sm mut">${f.tipo==='facultativo'?'ponto facultativo':H(f.tipo)}</span></td><td>${LT[f.onde]||H(f.onde)}</td><td>${!ed?(f.folga?'Folga':'Trabalha'):f.oficial?`<button type="button" class="bn-rhc-sw ${f.folga?'bn-rhc-on':''}" aria-pressed="${f.folga}" onclick="run(()=>A.feriadoFolga('${H(f.id)}',${!f.folga}),'Calendário atualizado')">${f.folga?'Folga':'Trabalha'}</button>`:`<button type="button" class="bn-rhc-sw" onclick="run(()=>A.feriadoTira('${H(f.id)}'),'Feriado removido')">Remover</button>`}</td></tr>`).join('')}</table></div></div>
  ${ed?`<div class="card mt"><h3>Novo feriado ou emenda</h3><div class="bn-rhc-f"><label>Data<input type="date" id="fn_d"></label><label>Nome<input id="fn_n" placeholder="Ex.: emenda de Corpus Christi"></label><label>Onde<select id="fn_o"><option value="todos">todos</option><option value="SP">São Paulo</option><option value="RJ">Rio de Janeiro</option></select></label><button type="button" class="btn" onclick="run(()=>A.feriadoNovo(fn_d.value,fn_n.value,fn_o.value),'Feriado criado')">Adicionar</button></div></div>`:''}`};

/* a aba Pessoas do RH ganha o cartão de quem ainda não tem ficha */
const SEMSAL='<div class="card p-3 mb-3" style="border-left:4px solid #0d6efd"><b>O salário fica na ficha de cada pessoa.</b> <span class="sub">Esta tela não usa o salário: mostra horas extras, faltas e benefícios, e por isso os valores em R$ abaixo estão zerados. O valor da folha é o do contador.</span></div>';
(function(){const f=SCREENS.rh;SCREENS.rh=function(arg){T(listas);if(arg==='feriados')return (typeof BN==='object'&&BN.page?BN.page('<a class="back" href="#/rh/presenca">← RH › Presença</a>'+V.telaFeriados()):V.telaFeriados());let h=f.apply(this,arguments);
  if(arg==='folha'&&typeof h==='string'&&L('folha').length&&!L('folha').some(p=>+p.salario>0)){const m0=/<div class="d-flex flex-wrap gap-1 mb-3">[\s\S]*?<\/div>/.exec(h);if(m0)h=h.slice(0,m0.index+m0[0].length)+SEMSAL+h.slice(m0.index+m0[0].length)}if(arg!=='pessoas'||typeof h!=='string')return h;const c=cardSemFicha();if(!c)return h;const m=/<div class="d-flex flex-wrap gap-1 mb-3">[\s\S]*?<\/div>/.exec(h);return m?h.slice(0,m.index+m[0].length)+c+h.slice(m.index+m[0].length):c+h}})();
['colaboradores','pctreinos'].forEach(k=>{const f=SCREENS[k];if(typeof f==='function')SCREENS[k]=function(){T(listas);return f.apply(this,arguments)}});
})();
