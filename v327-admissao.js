/* =====================================================================================================
   v327 · ADMISSÃO EM 7 PASSOS — UMA PORTA, UM CADASTRO (Bruno, 17/12/2026)
   “I'm able to have 33 people inside the company and only 7 being accounted for inside HR… not having a step-by-step process to
   make the person be fully registered… like when we have a proposal: first this, second that.”
   Antes: “+ Nova” (Base), “Novo colaborador” (RH), “Entrada” e “Criar ficha” criavam a pessoa cada um do seu jeito, e nenhum
   terminava. Agora todos abrem a MESMA admissão (#/pcadmissao/nova), no desenho da maquete aprovada:
     1 Quem é · 2 O que vai fazer · 3 Contrato e salário · 4 Comissão · 5 Benefícios e uniforme · 6 Documentos · 7 Acesso
   Onde cada coisa é gravada (nada novo em paralelo):
     · S.db.pessoas[]   — o cadastro (Base). A linha da pessoa guarda em adm7 só o andamento {criado, pede, prazo, ativada}.
     · S.db.folha[]     — a ficha de RH (CPF, vínculo, VT/VR, tamanhos), ligada por pessoa_id. Nome do cargo, setor, admissão e
                          telefone são LIDOS da Base: espelha() corrige a ficha a cada gravação; a Base ganha sempre.
     · S.db.rhdocs, S.db.usuarios, com_nivel/com_regras (v290) e o cofre (v327-cofre.js) — os mesmos de sempre.
   Quem está em admissão tem ativo:false e status “Em admissão”: não entra em contas, agendas nem listas até ser ativado.
   Documentos (regra do Bruno, 17/12): pode ativar com prazo para o papel que falta; técnico fica fora de obra até chegarem
   NR-10 e NR-35 (vale para quem for admitido por aqui; a equipe de hoje não é travada). O ASO admissional não aceita prazo
   (NR-7, 7.5.8: antes de a pessoa assumir as atividades).
   ===================================================================================================== */
(function(){'use strict';
if(window.ADM7)return;
if(typeof S==='undefined'||!S||!S.db||typeof SCREENS!=='object'||!window.COFRE){console.error('v327: base ausente');return}
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const dg=s=>String(s==null?'':s).replace(/\D/g,''),N=n=>(+n||0).toLocaleString('pt-BR');
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const dBR=d=>d?String(d).slice(8,10)+'/'+String(d).slice(5,7)+'/'+String(d).slice(0,4):'';
const curto=n=>{const a=String(n||'').trim().split(/\s+/);return a.length>1?a[0]+' '+a[a.length-1]:a[0]||''};
const ini=n=>{const a=String(n||'').replace(/[^A-Za-zÀ-ú ]/g,'').split(' ').filter(Boolean);return ((a[0]||'·')[0]+(a.length>1?a[a.length-1][0]:'')).toUpperCase()};
const mCPF=v=>dg(v).slice(0,11).replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
const mCel=v=>{v=dg(v).slice(0,11);return v.length<3?v:'('+v.slice(0,2)+') '+(v.length>6?v.slice(2,-4)+'-'+v.slice(-4):v.slice(2))};
/* v328: salário se digita como se fala — 3500 é R$ 3.500,00 (antes virava R$ 35,00); centavos só depois da vírgula */
const mRS=v=>{v=String(v||'').replace(/[^\d,]/g,'');const i=v.indexOf(','),a=(i<0?v:v.slice(0,i)).replace(/^0+(?=\d)/,'').slice(0,9),c=i<0?'':','+dg(v.slice(i)).slice(0,2);return a?(+a).toLocaleString('pt-BR')+c:''};
const nRS=v=>{const t=mRS(v).split(',');return (+dg(t[0])||0)+(+((t[1]||'')+'00').slice(0,2))/100};
const PES=()=>S.db.pessoas||[],pes=id=>PES().find(p=>p&&p.id===id)||null;
const ativa=p=>!!p&&p.ativo!==false&&!p.desligado;
const emAdm=p=>!!(p&&p.adm7&&p.adm7.criado&&!p.adm7.ativada&&p.ativo===false&&!p.desligado);
const full=p=>p.nomeCompleto||p.nome||'';
const eu=()=>T(()=>quemSou(),'');
const nv=()=>T(()=>UQ.nivel('pcadmissao'),3),edita=()=>nv()>=2,gest=()=>T(()=>/^(ti|diretoria)$/.test(me().perfil),false);   /* a mesma regra de Usuários e permissões: só Gestor mexe em acesso */
const podeCom=()=>COFRE.pode();
const aviso=(m,bad)=>{try{toast(E(m),bad)}catch(e){}};
const lg=(id,m,a,d)=>T(()=>log('pessoas',id,m,a,d));
const exige=()=>{if(!edita())throw new RuleError('Seu perfil só consulta Pessoas. Peça a Pessoas & Cultura.')};

/* ═════════ a ficha de RH da pessoa ═════════ */
const FO=()=>T(()=>__folhaRaw(),null)||S.db.folha||[];      /* a lista de verdade (o leitor de S.db.folha devolve cópias para quem não vê salário) */
const naFolha=p=>FO().find(f=>f&&f.pessoa_id===p.id)||FO().find(f=>f&&!f.pessoa_id&&f.nome===p.nome)||null;
const linha=p=>naFolha(p)||(p.adm7&&p.adm7.rh)||null;
const ehObra=p=>/t[eé]cnic|opera[cç]|instala|obras|programa[cç]/.test(norm((p.dep||'')+' '+(p.cargo||'')));
const classeDe=p=>ehObra(p)?'cmv':/comercial|consult|vend/.test(norm((p.dep||'')+' '+(p.cargo||'')))?'com':'adm';
const modelo=p=>({nome:p.nome,cargo:p.cargo||'—',dep:p.dep||'—',regime:'',salario:0,classe:classeDe(p),disc:null,he:0,falta:0,ferias:{saldo:0,prog:'a programar',status:'ok',inicio:null,fim:null},escala:'Seg–Sex',
  cad:{admissao:p.dataAdmissao||'',cpf:'',rg:'',rg_orgao:'',ctps:'',cbo:'',telefone:p.telefone||'',endereco:'',banco:'',saude:{plano:'',restricoes:'',medicacao:''},obs:'',tamanhos:{camiseta:'',calca:'',calcado:''}},
  ben:{vt:{operador:null,trechos:[]},vr:false},regras:[],ajustes:{},empresa:T(()=>EMP()[0].id,''),pagto_participacao:'folha',fer:{quitado_ate:-1,seg:[]},pessoa_id:p.id});
function linhaW(p){const r=linha(p);if(r){r.cad=r.cad||{};r.cad.tamanhos=r.cad.tamanhos||{};r.ben=r.ben||{vt:{operador:null,trechos:[]},vr:false};r.ben.vt=r.ben.vt||{operador:null,trechos:[]};return r}
  p.adm7=p.adm7||{};return p.adm7.rh=modelo(p)}
/* a ficha entra na lista do RH quando já tem o que o RH precisa (vínculo e data) e a pessoa está ativa */
function promove(p){const r=p.adm7&&p.adm7.rh;if(!r||!ativa(p)||!r.regime||!p.dataAdmissao)return false;if(naFolha(p)){delete p.adm7.rh;return false}
  r.nome=p.nome;r.cargo=p.cargo||'—';r.dep=p.dep||'—';r.cad.admissao=p.dataAdmissao;r.cad.telefone=p.telefone||'';
  const comp=T(()=>FER.aqs(r).filter(a=>a.fim<today()),[]);if(comp.length>1)r.fer.quitado_ate=comp[comp.length-2].k;   /* quem tem anos de casa: só o último período fica em aberto */
  FO().push(r);delete p.adm7.rh;S.db.rhdocs=S.db.rhdocs||{};S.db.rhdocs[p.nome]=S.db.rhdocs[p.nome]||[];
  if(r.classe==='cmv'&&S.db.escala&&S.db.escala.alloc&&!S.db.escala.alloc[p.nome]){const al=S.db.escala.alloc[p.nome]={};(S.db.escala.semana||[]).forEach(d=>al[d]='escritorio')}
  T(()=>S.changed.add('folha'));lg(p.id,'ficha de RH criada');return true}
/* a Base manda: cargo, setor, admissão e telefone da ficha de RH são os da pessoa */
function espelha(){FO().forEach(r=>{if(!r||!r.pessoa_id)return;const p=pes(r.pessoa_id);if(!p)return;r.cad=r.cad||{};
  if(p.cargo&&r.cargo!==p.cargo)r.cargo=p.cargo;if(p.dep&&r.dep!==p.dep)r.dep=p.dep;
  if(p.dataAdmissao){if(r.cad.admissao!==p.dataAdmissao)r.cad.admissao=p.dataAdmissao}else if(r.cad.admissao)p.dataAdmissao=r.cad.admissao;
  if(p.telefone){if(r.cad.telefone!==p.telefone&&!/•/.test(p.telefone))r.cad.telefone=p.telefone}else if(r.cad.telefone)p.telefone=r.cad.telefone})}
(function(){const s0=window.save;if(typeof s0!=='function')return;const g=function(){T(espelha);return s0.apply(this,arguments)};Object.keys(s0).forEach(k=>{g[k]=s0[k]});window.save=g})();
/* o que a ficha antiga do RH mudava na cópia dela passa a mudar a pessoa */
(function(){const f=A.setCad;if(typeof f!=='function')return;A.setCad=function(nome,k,v){if(k==='banco'&&!window.__TREINO)throw new RuleError('Dados bancários não ficam no SYSTAAG: o Financeiro registra na folha.');
  const r=FO().find(x=>x&&x.nome===nome),p=r&&pes(r.pessoa_id);if(p&&k==='admissao')p.dataAdmissao=v;if(p&&k==='telefone')p.telefone=v;return f.apply(A,arguments)}})();
(function(){const f=A.setFolha;if(typeof f!=='function')return;A.setFolha=function(nome,k){if(k==='salario'&&!window.__TREINO)throw new RuleError('O salário fica no cofre: abra a ficha da pessoa, passo “Contrato e salário”.');return f.apply(A,arguments)}})();

/* ═════════ documentos ═════════ */
const NRS=['nr10','nr35'],ASO='aso_adm',LB=t=>T(()=>DOC_LB[t],t)||t;
const chaveDoc=p=>(naFolha(p)||p).nome;
const docs=p=>T(()=>S.db.rhdocs[chaveDoc(p)],[])||[];
const pede=p=>{const r=linha(p)||modelo(p);return T(()=>OBRIGATORIOS(Object.assign({},r,{regime:r.regime||'CLT'})),[])};
const temDoc=(p,t)=>docs(p).some(r=>r&&(r.tipo===t||(t==='contrato'&&r.tipo==='ctps')));
const prazo=(p,t)=>T(()=>p.adm7.prazo[t],'')||'';
const falta=p=>pede(p).filter(t=>!temDoc(p,t));
const comPrazo=p=>falta(p).filter(t=>prazo(p,t)),vencido=p=>comPrazo(p).some(t=>prazo(p,t)<today());
const proximo=p=>comPrazo(p).map(t=>prazo(p,t)).sort()[0]||'';
const foraDeObra=p=>{const r=linha(p);return r&&r.classe==='cmv'?NRS.filter(t=>!temDoc(p,t)):[]};
const travado=p=>!!(p&&p.adm7&&p.adm7.ativada&&foraDeObra(p).length);
const nrs=a=>a.map(t=>LB(t).split(' ')[0]).join(' e ');

/* ═════════ os 7 passos ═════════ */
const usu=p=>(S.db.usuarios||[]).filter(u=>u&&u.pessoa_id===p.id&&!u.duplicado_de).sort((a,b)=>(b.ativo!==false)-(a.ativo!==false))[0]||null;
/* v329: um e-mail por pessoa — se a ficha não tem, vale o do acesso; mudar num lugar muda no outro */
const mailDe=p=>p.email||T(()=>usu(p).email,'')||'';
const perfilOk=p=>{const u=usu(p);return !!(u&&u.perfil&&u.perfil!=='adefinir'&&(u.ativo!==false||emAdm(p)))};
const ST=[['Quem é','RH','Quem é a pessoa?','Estes dados são digitados uma vez só. Todo o sistema lê daqui.'],
 ['O que vai fazer','RH','O que ela faz na TAAG?','O setor decide os documentos e sugere o acesso dos próximos passos.'],
 ['Contrato e salário','RH','Como ela é contratada?','É o que cria a ficha de RH: férias, VT e VR contam a partir daqui.'],
 ['Comissão','RH ou Gestão','Ela ganha comissão?','Sempre sobre a margem da venda. Nada vem preenchido.'],
 ['Benefícios e uniforme','RH','O que ela recebe da empresa?','Entra no pedido do mês de VT e VR e na entrega de uniforme.'],
 ['Documentos','RH','Quais papéis já chegaram?','O que faltar ganha um prazo e vira lembrete para o RH.'],
 ['Acesso ao sistema','Gestão','O que ela pode ver no SYSTAAG?','O perfil já vem sugerido pelo setor.']];
const cadDe=p=>(linha(p)||{}).cad||{};
const naoGanha=p=>!!p.com_nao&&!(p.com_regras||[]).length;
const semSal=p=>!!(p.com_sal&&p.com_sal.tem===false);
const ok=(p,i)=>{const r=linha(p),c=cadDe(p),t=c.tamanhos||{};switch(i){
  case 0:return !!full(p).trim()&&dg(c.cpf).length===11&&dg(p.telefone).length>=10;
  case 1:return !!(p.dep&&p.cargo&&(p.gestor_id||p.sem_gestor)&&p.dataAdmissao);
  case 2:return !!(r&&r.regime&&(semSal(p)||COFRE.tem(p.id)));
  case 3:return naoGanha(p)||!!(p.com_nivel&&(p.com_regras||[]).length);
  case 4:return !!(r&&r.regime&&t.camiseta&&(!T(()=>benOk(r),r.regime==='CLT')||(T(()=>r.ben.vt.operador,'')&&T(()=>r.ben.vt.trechos.length,0))||c.vt_nao)&&(r.classe!=='cmv'||(t.calca&&t.calcado)));
  case 5:return !!(r&&r.regime)&&falta(p).every(x=>x!==ASO&&prazo(p,x));
  default:return !!(p.sem_acesso||perfilOk(p))}};
const feitos=p=>ST.reduce((a,_,i)=>a+(ok(p,i)?1:0),0),faltam=p=>ST.map((_,i)=>i).filter(i=>!ok(p,i));
const esperando=(p,i)=>!!(p.adm7&&p.adm7.pede&&p.adm7.pede[i])&&!ok(p,i);
const pedidos=p=>[2,3,6].filter(i=>esperando(p,i));

/* quem recebe o quê */
const dest=p=>{const r=linha(p)||{},out=[['Base','o cadastro nasce',ok(p,0)&&ok(p,1)],['Ficha de RH','férias contam da admissão',ok(p,2)],['Comissões',naoGanha(p)?'não ganha comissão':'regra ligada às vendas',ok(p,3)],['VT, VR e uniforme',r.regime==='PJ'?'só o uniforme':'entra no pedido do mês',ok(p,4)],
  ['Documentos',falta(p).length?N(falta(p).length)+' com prazo, o RH é lembrado':'validades viram lembretes',ok(p,5)],['Acesso',p.sem_acesso?'não usa o sistema':'aparece em “Quem é você?”',ok(p,6)]];
  if(r.classe==='cmv')out.push(['Operação',foraDeObra(p).length?'fora de obra até chegar '+nrs(foraDeObra(p)):'pode ser programada em obra',ok(p,1)&&ok(p,5)&&!foraDeObra(p).length]);
  else if(T(()=>V123PES.ehConsultor(p),false))out.push(['Comercial','entra na lista de consultores',ok(p,1)]);return out};

/* ═════════ gravações ═════════ */
let W={pid:'',passo:0,novo:{},fim:false,sal:'',erro:''};
const atual=()=>pes(W.pid);
const gravar=()=>{try{save()}catch(e){console.error('v327 save',e)}};
const pinta=()=>{try{renderMain()}catch(e){try{render()}catch(x){}}};
/* atualiza só as laterais: o campo em que a pessoa está digitando não é trocado */
function laterais(){const p=atual(),a=document.getElementById('a7-st'),b=document.getElementById('a7-who'),g=document.getElementById('a7-go');if(a)a.innerHTML=passos(p);if(b)b.innerHTML=lado(p);
  if(g&&W.passo<7){const o=p?ok(p,W.passo):novoOk();g.textContent=o?'Continuar':'Pular por agora';g.className='a7-b '+(o?'p':'')}}
function tenta(f,depois){try{exige();f();gravar();if(depois===undefined)laterais();else if(depois)pinta()}catch(e){aviso(e.message||e,true);if(!(e instanceof RuleError))console.error('v327',e)}}
const novoOk=()=>!!(String(W.novo.nome||'').trim()&&dg(W.novo.cpf).length===11&&dg(W.novo.tel).length>=10);
const existente=(d,id)=>T(()=>V123.pessoaExistente(d,id),null);
function cria(){const n=W.novo,nome=String(n.nome||'').trim().replace(/\s+/g,' ');if(!nome)return null;const ja=existente({nome,nomeCompleto:nome,cpf:n.cpf,email:n.email});if(ja){W.erro=ja.p.id;throw new RuleError((ja.p.nomeCompleto||ja.p.nome)+' já está cadastrada(o). Abra a ficha que já existe.')}
  const p={id:uid('pes'),nome:curto(nome),nomeCompleto:nome,cargo:'',dep:'',departamento:'',setores:[],perfil:'',email:n.email||'',telefone:n.tel||'',unidade:'SP',status:'Em admissão',ativo:false,lider:false,liderDe:[],respProjetos:false,responsabilidade:'',competencias:'',dataAdmissao:'',desligado:false,validar:'',origem:'Pessoas › Admissão em 7 passos',adm7:{criado:today(),por:eu(),prazo:{},pede:{}}};
  if(PES().some(x=>norm(x.nome)===norm(p.nome)))p.nome=nome;
  S.db.pessoas=PES();S.db.pessoas.push(p);linhaW(p).cad.cpf=n.cpf||'';if(n.nasc)nasc(p,n.nasc);W.pid=p.id;W.novo={};lg(p.id,'admissão começada: '+nome);return p}
function nasc(p,v){p.nascimento=v||'';T(()=>{S.db.pc=S.db.pc||{};S.db.pc.aniversarios=S.db.pc.aniversarios||{};if(v)S.db.pc.aniversarios[p.id]=v.slice(5);else delete S.db.pc.aniversarios[p.id]})}
const depK=v=>T(()=>V123PES.deptos().find(d=>norm(d.nome)===norm(v)).k,'')||norm(v);
const CAMPO={
 nome(p,v){v=String(v).trim().replace(/\s+/g,' ');if(!v)throw new RuleError('O nome não pode ficar vazio.');const ja=existente({nome:v,nomeCompleto:v},p.id);if(ja)throw new RuleError((ja.p.nomeCompleto||ja.p.nome)+' já está cadastrada(o).');
  p.nomeCompleto=v;if(!naFolha(p)){const antes=p.nome;p.nome=PES().some(x=>x!==p&&norm(x.nome)===norm(curto(v)))?v:curto(v);if(antes!==p.nome&&T(()=>S.db.rhdocs[antes],null)){S.db.rhdocs[p.nome]=S.db.rhdocs[antes];delete S.db.rhdocs[antes]}if(p.adm7&&p.adm7.rh)p.adm7.rh.nome=p.nome}},
 cpf(p,v){if(dg(v).length===11){const ja=existente({cpf:v},p.id);if(ja)throw new RuleError('Este CPF já é de '+(ja.p.nomeCompleto||ja.p.nome)+'.')}linhaW(p).cad.cpf=v},
 tel(p,v){p.telefone=v},email(p,v){v=String(v).trim();const ja=v&&existente({email:v},p.id);if(ja)throw new RuleError('Este e-mail já é de '+(ja.p.nomeCompleto||ja.p.nome)+'.');p.email=v;const u=usu(p);if(u)u.email=v},nasc,
 dep(p,v){const r=linhaW(p),antes=classeDe(p);p.dep=v;p.departamento=depK(v);if(r.classe===antes||!naFolha(p))classe(r,classeDe(p),p)},cargo(p,v){const r=linhaW(p),antes=classeDe(p);p.cargo=String(v).trim();if(r.classe===antes||!naFolha(p))classe(r,classeDe(p),p)},
 gestor(p,v){if(v==='-'){p.sem_gestor=true;p.gestor_id=''}else{delete p.sem_gestor;p.gestor_id=v}},uni(p,v){p.unidade=v;linhaW(p).cad.uf=v},data(p,v){p.dataAdmissao=v;promove(p)},
 obra(p,v){classe(linhaW(p),v==='sim'?'cmv':classeDe(p)==='cmv'?'adm':classeDe(p),p)},
 regime(p,v){const r=linhaW(p);r.regime=v;r.pagto_participacao=v==='PJ'?'titulo':'folha';const b=T(()=>benOk(r),v==='CLT');r.ben=b?Object.assign({vt:{operador:null,trechos:[]}},r.ben,{vr:true}):{vt:{operador:null,trechos:[]},vr:false};promove(p)},
 empresa(p,v){linhaW(p).empresa=v},
 semsal(p,v){if(v==='sim'){p.com_sal={tem:false,modo:'',valor:0};COFRE.tira(p.id)}else p.com_sal=null},
 com(p,v){if(v==='nao'){if((p.com_regras||[]).length)throw new RuleError('Esta pessoa já tem regra. Para tirar, use Remuneração e comissão.');p.com_nao=true}else{delete p.com_nao;}W.comSim=v==='sim'},
 nivel(p,v){p.com_nivel=v;delete p.com_nao;if(v!=='vend')p.com_degrau=''},degrau(p,v){p.com_degrau=v},
 modo(p,v){if(p.com_sal)p.com_sal.modo=v},
 vt(p,v){const r=linhaW(p);r.cad.vt_nao=v==='nao';r.ben.vt=v==='nao'||!v?{operador:null,trechos:[]}:{operador:v,trechos:(r.ben.vt.operador===v?r.ben.vt.trechos:[])||[]}},
 trecho(p,v){const t=linhaW(p).ben.vt,i=t.trechos.indexOf(v);if(i>=0)t.trechos.splice(i,1);else t.trechos.push(v)},
 camiseta(p,v){linhaW(p).cad.tamanhos.camiseta=v},calca(p,v){linhaW(p).cad.tamanhos.calca=v},calcado(p,v){linhaW(p).cad.tamanhos.calcado=v},
 perfil(p,v){if(!gest())throw new RuleError('Só um gestor escolhe o acesso. Use “Pedir à Gestão”.');delete p.sem_acesso;let u=usu(p);if(!v){if(u)u.ativo=false;return}
  if(!u){const base=norm(full(p)).replace(/[^a-z0-9]+/g,' ').trim().split(' '),b=base.length>1?base[0]+'.'+base[base.length-1]:base[0]||'pessoa';let l=b,i=2;while((S.db.usuarios||[]).some(x=>x.login===l))l=b+(i++);
   u={id:uid('usr'),login:l,nome:full(p),email:p.email||'',setor:p.dep||'',cargo:p.cargo||'',grupos:[],perfil:v,ativo:true,excecoes:{},fonte:'Pessoas › Admissão em 7 passos',pessoa_id:p.id};S.db.usuarios=S.db.usuarios||[];S.db.usuarios.push(u)}
  u.perfil=v;u.papel=T(()=>V123PES.papelDoPerfil(v),'operador');u.ativo=!emAdm(p);lg(p.id,'perfil de acesso = '+v)},
 semacesso(p,v){if(!gest())throw new RuleError('Só um gestor decide o acesso. Use “Pedir à Gestão”.');if(v==='sim'){p.sem_acesso=true;const u=usu(p);if(u)u.ativo=false}else delete p.sem_acesso}
};
function classe(r,c,p){r.classe=c;r.disc=c==='cmv'?(/programa/.test(norm(p.dep+' '+p.cargo))?'programacao':r.disc||'instalacao'):null}
const REDES=new Set(['dep','obra','regime','semsal','com','nivel','degrau','modo','vt','trecho','camiseta','calca','calcado','perfil','semacesso']);

const API=window.ADM7={
 emAdm,linha,ok,feitos,falta,travado,foraDeObra,espelha,
 set(k,v,el){if(!W.pid){if(k==='cpf')v=mCPF(v);if(k==='tel')v=mCel(v);W.novo[k]=v;W.erro='';const ja=(k==='nome'&&v.trim()||k==='cpf'&&dg(v).length===11||k==='email'&&v)&&existente({nome:W.novo.nome,nomeCompleto:W.novo.nome,cpf:W.novo.cpf,email:W.novo.email});const d=document.getElementById('a7-dup');W.erro=ja?ja.p.id:'';if(d)d.innerHTML=dup();laterais();return}
  const p=atual();if(!p)return;tenta(()=>{CAMPO[k](p,v);if(p.adm7&&p.adm7.pede)Object.keys(p.adm7.pede).forEach(i=>{if(ok(p,+i))delete p.adm7.pede[i]});T(()=>S.changed.add('pessoas'))},REDES.has(k)?true:undefined)},
 cents(el){const n=nRS(el.value);el.value=n?n.toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}):''},
 mask(el,t){el.value=t==='cpf'?mCPF(el.value):t==='tel'?mCel(el.value):mRS(el.value)},
 ir(i){try{if(!W.pid&&i>0){exige();const p=cria();if(!p){aviso('Escreva pelo menos o nome para continuar.',true);return}gravar();W.passo=i;location.hash='#/pcadmissao/'+encodeURIComponent(p.id);return}}catch(e){aviso(e.message,true);const d=document.getElementById('a7-dup');if(d)d.innerHTML=dup();return}
  const p=atual();if(p&&W.passo===3&&W.comSim&&i!==3)W.comSim=false;W.passo=Math.max(0,Math.min(7,i));W.fim=false;pinta();window.scrollTo(0,0)},
 abrir(id,i){const p=pes(id);if(!p)return;const f=faltam(p);if(i==null&&!f.length&&ativa(p)){location.hash='#/pcpessoas/'+encodeURIComponent(id);return}W={pid:id,passo:i!=null?i:f.length?f[0]:7,novo:{},fim:false,sal:'',erro:'',fixo:true};location.hash='#/pcadmissao/'+encodeURIComponent(id);if(T(()=>route().arg,'')===encodeURIComponent(id))pinta()},
 sair(){try{if(!W.pid){const p=cria();if(p){gravar();aviso(p.nome+' ficou na lista, em admissão: '+feitos(p)+' de 7.')}else aviso('Nada foi criado: a pessoa só nasce com nome.')}else{const p=atual();if(p)aviso('Salvo: '+p.nome+' está com '+feitos(p)+' de 7.')}}catch(e){aviso(e.message,true);return}W={pid:'',passo:0,novo:{},fim:false,sal:'',erro:''};location.hash='#/pcpessoas'},
 pedir(i){tenta(()=>{const p=atual();p.adm7=p.adm7||{};p.adm7.pede=p.adm7.pede||{};p.adm7.pede[i]={por:eu(),em:today()};lg(p.id,'pedido à Gestão: '+ST[i][0]);W.passo=Math.min(7,i+1);aviso('Pedido feito. O passo fica amarelo e aparece para a Gestão no alto de Pessoas.')},true)},
 pct(un,parte,v){tenta(()=>{const p=atual();if(!podeCom())throw new RuleError('Só Pessoas & Cultura e a gestão definem comissão.');const n=parseFloat(String(v).replace(',','.')),de=/^(socio|gestor)$/.test(p.com_nivel)?'all':'own';p.com_regras=(p.com_regras||[]).filter(r=>!(r.un===un&&(r.parte||'toda')===parte&&(r.de==='all'||r.de==='own')));if(n>0)p.com_regras.push({id:uid('cr'),un,parte,pct:Math.min(100,n),de});p.com_nivel=p.com_nivel||'vend';delete p.com_nao})},
 prazo(t,v){tenta(()=>{const p=atual();p.adm7=p.adm7||{};p.adm7.prazo=p.adm7.prazo||{};if(v)p.adm7.prazo[t]=v;else delete p.adm7.prazo[t]},true)},
 papel(t){tenta(()=>{const p=atual();guardaDoc(p,t,'sem arquivo ainda').sem=true},true)},
 tirar(t){tenta(()=>{const p=atual(),a=docs(p),i=a.findIndex(r=>r.tipo===t||(t==='contrato'&&r.tipo==='ctps'));if(i>=0)a.splice(i,1)},true)},
 validade(t,v){tenta(()=>{const r=docs(atual()).find(r=>r.tipo===t);if(r)r.validade=v||null})},
 async cofre(acao){const g=id=>(document.getElementById(id)||{}).value||'';try{exige();if(acao==='criar'){if(g('a7-s1')!==g('a7-s2'))throw new RuleError('As duas senhas não são iguais.');await COFRE.criar(g('a7-s1'));aviso('Cofre criado. Guarde a senha: ninguém consegue recuperá-la.')}else{await COFRE.abrir(g('a7-s1'));aviso('Cofre aberto até recarregar a página.')}pinta()}catch(e){aviso(e.message||e,true)}},
 async salario(v){const p=atual(),n=nRS(v);try{exige();if(!n)return;if(!COFRE.pode())throw new RuleError('Só Pessoas & Cultura e a gestão mexem no salário.');await COFRE.guarda(p.id,n);gravar();laterais();aviso('Salário guardado no cofre.')}catch(e){aviso(e.message||e,true)}},
 ativar(){const p=atual();if(!p)return;if(faltam(p).length){aviso('Complete os passos que faltam para ativar.',true);return}if(ativa(p)){tenta(()=>promove(p),false);location.hash='#/pcpessoas/'+encodeURIComponent(p.id);return}
  tenta(()=>{p.ativo=true;p.status='Ativo';p.adm7.ativada=today();p.adm7.ativada_por=eu();promove(p);const u=usu(p);if(u&&!p.sem_acesso){u.ativo=true;u.setor=p.dep;u.cargo=p.cargo;u.email=u.email||p.email||''}lg(p.id,'admissão concluída');W.fim=true},true)},
 filtro(f){F=f;Q='';pinta()},busca(v){Q=v;const a=document.getElementById('a7-lista');if(a)a.innerHTML=linhas()},
 /* chamadas pelas outras telas */
 prazoTx(f,t){const p=pes(f.pessoa_id),d=p&&prazo(p,t);return d?(d<today()?' · prazo venceu em ':' · prazo até ')+dBR(d):''},
 prazoCor(f,t){const p=pes(f.pessoa_id),d=p&&prazo(p,t);return d&&d>=today()?'warn':'bad'},
 salarioCampo(f){const p=pes(f.pessoa_id);return `<div class="col-12"><label class="sub">Salário</label><div style="font-size:13px">${p&&semSal(p)?'Sem salário fixo':p&&COFRE.tem(p.id)?'<i class="bi bi-lock-fill"></i> guardado no cofre':'ainda não informado'}${p?` · <a href="javascript:void(0)" onclick="ADM7.abrir('${E(p.id)}',2)">abrir o passo Contrato e salário →</a>`:''}</div></div>`},
 faixaBase(p){if(p.desligado||(p.ativo===false&&!emAdm(p)))return '';const n=feitos(p);return `<div class="card mt" style="display:flex;gap:14px;align-items:center;flex-wrap:wrap;margin-bottom:12px"><div style="flex:1;min-width:220px"><b>${emAdm(p)?'Em admissão':'Cadastro'}: ${n} de 7 passos prontos</b><div class="sm mut">${n===7?(falta(p).length?N(falta(p).length)+' documento(s) com prazo':'Está tudo completo.'):'Falta: '+faltam(p).map(i=>ST[i][0]).join(' · ')}</div></div><button type="button" class="btn ${n===7?'g':''}" onclick="ADM7.abrir('${E(p.id)}')">${n===7?'Ver a ficha':'Continuar o cadastro'}</button></div>`},
 daBase(p){const l=T(()=>V123PES.depLabel(p.departamento),'')||p.departamento;if(l){p.dep=l;p.departamento=depK(l)}espelha()}
};
function guardaDoc(p,t,arquivo,meta){S.db.rhdocs=S.db.rhdocs||{};const k=chaveDoc(p),a=S.db.rhdocs[k]=S.db.rhdocs[k]||[];const r={tipo:t,validade:null,emitido:today(),inicio:today(),arquivo};if(meta){r.fid=meta.fid;r.por=meta.por}a.push(r);if(p.adm7&&p.adm7.prazo)delete p.adm7.prazo[t];T(()=>S.changed.add('rhdocs'));lg(p.id,'documento: '+LB(t));return r}
T(()=>{UPLOAD.adm7doc=(meta,pid,t)=>{exige();const p=pes(pid);if(p)guardaDoc(p,t,meta.nome,meta)}});

/* ═════════ trava de obra ═════════ */
const bloqueio=pid=>{const p=pes(pid);return travado(p)?p.nome+' está fora de obra até chegar '+nrs(foraDeObra(p)):''};
(function(){try{if(!window.COP||!COP.opl||typeof COP.opl.programar!=='function')return;const o=COP.opl.programar,C=window.COP;COP.opl.programar=function(){const _f=C.form;C.form=function(t,f,onSave,op){return _f(t,f,function(v){const m=[v.responsavel_id].concat(v.equipe||[]).filter(Boolean).map(bloqueio).filter(Boolean);if(m.length)throw new RuleError(m.join('; ')+'. Anexe em Pessoas › ficha › Documentos.');return onSave(v)},op)};try{return o.apply(this,arguments)}finally{C.form=_f}}}catch(e){console.error('v327 trava',e)}})();
(function(){const f=A.setEscala;if(typeof f!=='function')return;A.setEscala=function(nome,dia){const r=FO().find(x=>x&&x.nome===nome),m=r&&bloqueio(r.pessoa_id);const x=f.apply(A,arguments);if(m){const al=T(()=>S.db.escala.alloc[nome],null);let g=0;while(al&&al[dia]&&!/^(escritorio|folga|falta)$/.test(al[dia])&&g++<400)f.apply(A,arguments);if(g)aviso(m+'.',true)}return x}})();

/* ═════════ desenho ═════════ */
const CSS=`.a7{--b:#0068d6;--lk:#0068d6;--tint:#eaf2fd;--soft:#eef1f6;--ln:#e2e7ee;--fd:#c4ccd8;--mu:#5b6472;--ok:#15703a;--okb:#e5f4ea;--am:#8a5200;--amb:#fdf1dd;--bad:#b3261e;--badb:#fdeceb;--cd:var(--card,#fff);font-size:15.5px;line-height:1.5}
:root[data-theme="dark"] .a7{--lk:#6db3ff;--tint:#14273f;--soft:#262b35;--ln:#323844;--fd:#4a5262;--mu:#a9b1be;--ok:#74d79b;--okb:#143322;--am:#f3bd6a;--amb:#3a2a10;--bad:#ff9b92;--badb:#3b1a18}
.a7 *{box-sizing:border-box}.a7 h1{font-size:30px;font-weight:800;letter-spacing:-.02em;margin:0;line-height:1.15}.a7 h2{font-size:clamp(26px,3vw,36px);line-height:1.1;letter-spacing:-.03em;font-weight:800;margin:0}.a7 h3{font-size:16.5px;font-weight:700;margin:0}.a7 p{margin:0}.a7-mu{color:var(--mu)}.a7-sm{font-size:14px}
.a7-cd{background:var(--cd);border:1px solid var(--ln);border-radius:16px}
.a7-b{min-height:44px;padding:0 20px;border-radius:10px;border:1px solid var(--ln);background:var(--cd);color:inherit;font-weight:600;font-size:15px;display:inline-flex;align-items:center;justify-content:center;gap:8px;text-decoration:none}.a7-b.p{background:var(--b);border-color:var(--b);color:#fff}.a7-b.p[aria-disabled=true]{opacity:.45}.a7-b.t{background:none;border-color:transparent;color:var(--lk);padding:0 8px}
.a7-ch{display:inline-flex;align-items:center;gap:6px;font-size:13px;font-weight:600;padding:3px 10px;border-radius:99px;background:var(--soft);white-space:nowrap}.a7-ch.ok{background:var(--okb);color:var(--ok)}.a7-ch.am{background:var(--amb);color:var(--am)}.a7-ch.bad{background:var(--badb);color:var(--bad)}
.a7-hd{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;margin-bottom:20px}
.a7-hero{display:grid;grid-template-columns:minmax(0,5fr) minmax(0,7fr);overflow:hidden}.a7-big{background:#0d0e12;color:#fff;padding:26px;display:flex;flex-direction:column;justify-content:space-between;gap:18px}.a7-big strong{font-size:clamp(76px,9vw,124px);line-height:.85;letter-spacing:-.06em;font-weight:800;display:block}.a7-big strong small{font-size:.34em;font-weight:600;letter-spacing:-.02em;color:#a9b0bc;margin-left:8px}.a7-big p{font-size:18px;font-weight:600;line-height:1.3}.a7-big em{font-style:normal;color:#b6bcc7;font-size:14.5px}.a7-big a{color:#fff;text-decoration:underline;text-underline-offset:3px}
.a7-bars{padding:22px 26px}.a7-bar{display:grid;grid-template-columns:118px minmax(0,1fr) 32px;gap:12px;align-items:center;font-size:14.5px;padding:4px 0;width:100%;border:0;background:none;color:inherit;text-align:left}.a7-bar i{display:block;height:15px;border-radius:5px;background:var(--soft);overflow:hidden}.a7-bar i u{display:block;height:100%;background:#9ba6b6;border-radius:5px}.a7-bar.k i u{background:var(--b)}.a7-bar b{text-align:right;font-variant-numeric:tabular-nums}.a7-bar:hover span{text-decoration:underline}
.a7-f{display:flex;gap:8px;flex-wrap:wrap;margin:22px 0 12px;align-items:center}.a7-f button{min-height:40px;border-radius:99px;padding:0 15px;border:1px solid var(--ln);background:var(--cd);color:inherit;font-weight:600;font-size:14.5px}.a7-f button[aria-pressed=true]{background:#111827;border-color:#111827;color:#fff}:root[data-theme="dark"] .a7-f button[aria-pressed=true]{background:#f1f3f6;color:#111}.a7-f input{height:40px;border-radius:99px;border:1px solid var(--fd);background:var(--cd);color:inherit;padding:0 16px;flex:1 1 200px;max-width:300px}
.a7-row{display:grid;grid-template-columns:40px minmax(0,1.6fr) minmax(0,1.4fr) auto;gap:14px;align-items:center;padding:12px 20px;border:0;border-top:1px solid var(--ln);width:100%;background:none;color:inherit;text-align:left}.a7-row:first-child{border-top:0}.a7-row:hover{background:var(--soft)}.a7-ini{width:40px;height:40px;border-radius:50%;background:var(--tint);color:var(--lk);display:grid;place-items:center;font-weight:700;font-size:14px;font-style:normal;flex:none}
.a7-ds{display:flex;gap:4px;align-items:center}.a7-ds i{height:8px;flex:1;max-width:30px;border-radius:4px;background:var(--ln)}.a7-ds i.d{background:#1f9d55}.a7-ds i.w{background:#e09a2b}
.a7-wz{display:grid;grid-template-columns:214px minmax(0,1fr) 244px;gap:20px;align-items:start}.a7-st{display:flex;flex-direction:column;gap:2px}.a7-st button{display:grid;grid-template-columns:32px minmax(0,1fr);gap:10px;align-items:center;text-align:left;border:0;background:none;color:inherit;border-radius:12px;padding:8px}.a7-st button.on{background:var(--cd);box-shadow:0 0 0 1px var(--ln)}.a7-st u{width:32px;height:32px;border-radius:50%;display:grid;place-items:center;text-decoration:none;font-weight:700;font-size:14px;background:var(--soft);color:var(--mu)}.a7-st .on u{background:var(--b);color:#fff}.a7-st .d u{background:var(--okb);color:var(--ok)}.a7-st .w u{background:var(--amb);color:var(--am)}.a7-st b{display:block;font-size:14.5px;font-weight:600;line-height:1.25}.a7-st small{font-size:13px;color:var(--mu)}
.a7-q{padding:clamp(18px,2.6vw,34px);min-height:480px;display:flex;flex-direction:column}.a7-q>.a7-mu{margin:8px 0 22px}.a7-q footer{margin-top:auto;padding-top:26px;display:flex;gap:10px;flex-wrap:wrap;align-items:center}.a7-q footer #a7-go{margin-left:auto}
.a7-g{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px}.a7-g label{font-size:14px;font-weight:600;display:block;margin:0}.a7-g .w2{grid-column:span 2}.a7 .a7-g input,.a7 .a7-g select,.a7-pc input,.a7-dt{display:block;width:100%;height:48px;margin-top:6px;border:1px solid var(--fd);border-radius:10px;background:var(--cd);color:inherit;padding:0 14px;font-size:16px;font-weight:400}
.a7-op{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:12px}.a7-op button{text-align:left;border:2px solid var(--ln);background:var(--cd);color:inherit;border-radius:14px;padding:14px 16px;min-height:70px}.a7-op button b{display:block;font-size:16.5px}.a7-op button span{font-size:14px;color:var(--mu)}.a7-op button[aria-pressed=true]{border-color:var(--b);background:var(--tint)}.a7-op.s{grid-template-columns:repeat(auto-fit,minmax(62px,1fr))}.a7-op.s button{min-height:44px;padding:8px;text-align:center}.a7-op.s button b{font-size:15px}
.a7 .a7-sec{margin-top:22px}.a7-sec>h3{margin-bottom:10px}.a7-lk{display:flex;gap:10px;align-items:center;background:var(--soft);border-radius:10px;padding:10px 14px;font-size:14px;margin-top:18px!important}.a7-lk.am{background:var(--amb)}
.a7-cf{border:1px solid var(--ln);border-radius:14px;padding:16px;margin-top:18px}.a7-pc{display:grid;grid-template-columns:minmax(0,1fr) 108px 108px;gap:10px;align-items:center;padding:8px 0;border-top:1px solid var(--ln)}.a7-pc input{margin:0;height:44px;text-align:right}
.a7-dc{display:flex;align-items:center;gap:10px;padding:12px 0;border-top:1px solid var(--ln);flex-wrap:wrap}.a7-dc>div{flex:1 1 150px}.a7 .a7-dc .a7-b,.a7 .a7-dc .a7-b *{font-size:14px!important}.a7-dc .a7-b{padding:0 10px!important}.a7-dc>i{font-size:20px}.a7-dt{width:158px;height:44px;margin:0}.a7-dc label{font-size:13px;color:var(--mu);display:flex;align-items:center;gap:6px;margin:0}
.a7-wh{padding:20px;position:sticky;top:12px}.a7-rg{width:126px;height:126px;display:block;margin:0 auto 12px}.a7-wh h3,.a7-wh .c{text-align:center}.a7-to{list-style:none;margin:16px 0 0;padding:0}.a7-to li{display:flex;gap:10px;align-items:center;font-size:14px;padding:5px 0;color:var(--mu)}.a7-to li.d{color:inherit;font-weight:600}.a7-to li.d i{color:var(--ok)}
.a7-fi{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,310px),1fr));gap:16px}.a7-fi section{padding:18px 20px}.a7-fi header{display:flex;justify-content:space-between;align-items:center;margin-bottom:6px}.a7-fi dl{margin:0;display:grid;grid-template-columns:112px minmax(0,1fr);gap:6px 10px;font-size:14px}.a7-fi dt{color:var(--mu);font-weight:400}.a7-fi dd{margin:0;font-weight:600;overflow-wrap:anywhere}
.a7-win{background:#0d0e12;color:#fff;border-radius:20px;padding:clamp(24px,4.5vw,52px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1fr);gap:32px;align-items:center}.a7 .a7-win h2{font-size:clamp(34px,4.6vw,54px);color:#fff}.a7-win ul{list-style:none;padding:0;margin:0}.a7-win li{display:flex;gap:12px;padding:9px 0;border-top:1px solid #2a2d36}.a7-win li i{color:#5fd68f}.a7-win li b{display:block}.a7-win li span{color:#b1b7c2;font-size:14px}.a7-win .a7-b:not(.p){background:none;border-color:#4a4f5c;color:#fff}
@media(max-width:1380px){.a7-wz{grid-template-columns:196px minmax(0,1fr)}.a7-wh{grid-column:1/3;position:static;display:grid;grid-template-columns:130px minmax(0,1fr);column-gap:20px}.a7-wh .a7-rg{grid-row:1/4;margin:0}.a7-wh h3,.a7-wh .c{text-align:left}.a7-to{columns:2;margin-top:8px}}
@media(max-width:900px){.a7-hero,.a7-win{grid-template-columns:minmax(0,1fr)}.a7-row{grid-template-columns:40px minmax(0,1fr) auto;padding:12px 14px}.a7-row .a7-ds{grid-column:2/4;grid-row:2}}
@media(max-width:760px){.a7-wz{grid-template-columns:minmax(0,1fr)}.a7-wh{grid-column:1;display:block}.a7-wh .a7-rg{margin:0 auto 8px}.a7-to{columns:1}.a7-st{flex-direction:row;overflow-x:auto}.a7-st button{flex:none;display:block;padding:6px}.a7-st b,.a7-st small{display:none}.a7-g{grid-template-columns:minmax(0,1fr)}.a7-g .w2{grid-column:auto}.a7-q{min-height:0}.a7-pc{grid-template-columns:minmax(0,1fr) 74px 74px}}`;
(function(){const s=document.createElement('style');s.id='v327-css';s.textContent=CSS;document.head.appendChild(s)})();

const J=s=>E(String(s).replace(/\\/g,'\\\\').replace(/'/g,"\\'"));
const inp=(k,l,v,c,x)=>`<label class="${c||''}">${l}<input id="a7-${k}" value="${E(v)}" autocomplete="off" onchange="ADM7.set('${k}',this.value)" ${x||''}></label>`;
const sel=(k,l,v,o,c)=>`<label class="${c||''}">${l}<select id="a7-${k}" onchange="ADM7.set('${k}',this.value)"><option value="">Escolha…</option>${o.map(x=>{const a=Array.isArray(x)?x:[x,x];return `<option value="${E(a[0])}" ${String(v||'')===String(a[0])?'selected':''}>${E(a[1])}</option>`}).join('')}</select></label>`;
const op=(k,v,o,s)=>`<div class="a7-op ${s||''}">${o.map(x=>`<button type="button" data-a7="${k}:${E(x[0])}" aria-pressed="${String(v)===String(x[0])}" onclick="ADM7.set('${k}','${J(x[0])}')"><b>${E(x[1]||x[0])}</b>${x[2]?`<span>${x[2]}</span>`:''}</button>`).join('')}</div>`;
const UNI=[['taag','TAAG'],['focal','Focal'],['acu','Acústica'],['pv','Pós-venda']],NIVEIS=[['socio','Sócio'],['gestor','Gestor'],['gerente','Gerente'],['vend','Vendedor']];
const SUG=p=>{const d=norm((p.dep||'')+' '+(p.cargo||''));return /diretor/.test(d)?'diretoria':/financ/.test(d)?'financeiro':/compras|estoque/.test(d)?'estoque':/pre-?vend/.test(d)?'prevendas':/pos-?vend/.test(d)?'posvenda':/comercial|consult|vend|focal/.test(d)?'comercial':/projet/.test(d)?'projetos':/market|relacion/.test(d)?'marketing':/obra|tecnic|programa/.test(d)?'tecnico':/pessoas|rh\b|facilit|admin/.test(d)?'admin':''};
const perf=id=>T(()=>(S.db.perfisAcesso||[]).find(x=>x.id===id),null);
const dup=()=>{const q=W.erro&&pes(W.erro);return q?`<p class="a7-lk am"><i class="bi bi-exclamation-triangle"></i><span>${E(full(q))} já está na Base${ativa(q)?'':emAdm(q)?', em admissão':', desligada'}.</span><button type="button" class="a7-b t" onclick="ADM7.abrir('${E(q.id)}')">Abrir a ficha</button></p>`:''};
function cofreUI(p){if(semSal(p))return '';const t=COFRE.tem(p.id);
  if(!COFRE.pode())return `<p class="a7-lk"><i class="bi bi-lock-fill"></i>${t?'O salário está guardado no cofre.':'Só Pessoas & Cultura e a gestão veem e escrevem o salário.'}</p>`;
  if(COFRE.aberto()){const v=COFRE.val(p.id);return `<div class="a7-g a7-sec"><label>Salário fixo por mês (R$)<input id="a7-sal" inputmode="decimal" autocomplete="off" placeholder="0,00" value="${v>0?v.toLocaleString('pt-BR',{minimumFractionDigits:2}):''}" oninput="ADM7.mask(this,'rs')" onblur="ADM7.cents(this)" onchange="ADM7.salario(this.value)"></label></div><p class="a7-lk"><i class="bi bi-lock-fill"></i>${COFRE.treino?'No treino o valor é de mentira.':'Vai cifrado para a Base. Só abre com a senha do cofre.'} Dados bancários não ficam aqui.</p>`}
  const cx=(tit,tx,campos,bt,ac)=>`<div class="a7-cf"><h3><i class="bi bi-lock-fill"></i> ${tit}</h3><p class="a7-mu a7-sm" style="margin:6px 0 12px">${tx}</p><div class="a7-g">${campos}</div><button type="button" class="a7-b p" style="margin-top:14px" onclick="ADM7.cofre('${ac}')">${bt}</button></div>`;
  const pw=(id,l,ac)=>`<label>${l}<input id="${id}" type="password" autocomplete="${ac}"></label>`;
  if(COFRE.existe())return cx(t?'O salário está no cofre':'Abra o cofre para escrever o salário','A senha é a mesma para RH e gestão.',pw('a7-s1','Senha do cofre','current-password'),'Abrir cofre','abrir');
  if(gest())return cx('Crie a senha do cofre dos salários',`Uma vez só, com ${COFRE.MIN} caracteres ou mais. Passe para o RH. Se for esquecida, ninguém recupera: os salários teriam de ser digitados de novo.`,pw('a7-s1','Senha nova','new-password')+pw('a7-s2','Repita a senha','new-password'),'Criar cofre','criar');
  return '<p class="a7-lk am"><i class="bi bi-lock-fill"></i>O cofre dos salários ainda não existe. Um gestor precisa criar a senha: use “Pedir à Gestão”.</p>'}
const TELA=[
 p=>{const n=W.novo,v=p?{nome:full(p),cpf:cadDe(p).cpf,tel:p.telefone,email:mailDe(p),nasc:p.nascimento}:n;return `<div class="a7-g">${inp('nome','Nome completo',v.nome,'w2','placeholder="Como está no documento"')}${inp('cpf','CPF',v.cpf,'','inputmode="numeric" placeholder="000.000.000-00" oninput="ADM7.mask(this,\'cpf\')"')}${inp('nasc','Nascimento (opcional)',v.nasc,'','type="date"')}${inp('tel','Celular',v.tel,'','inputmode="tel" placeholder="(11) 90000-0000" oninput="ADM7.mask(this,\'tel\')"')}${inp('email','E-mail (opcional)',v.email,'','type="email"')}</div><div id="a7-dup">${dup()}</div>`},
 p=>{const r=linha(p)||modelo(p);const cg=[...new Set(PES().filter(ativa).map(x=>x.cargo).filter(Boolean))].sort();const gs=PES().filter(x=>ativa(x)&&x.id!==p.id).map(x=>[x.id,full(x)]).sort((a,b)=>a[1].localeCompare(b[1],'pt-BR'));
  return `<div class="a7-g">${sel('dep','Setor',p.dep,T(()=>depsLista(),[]).slice().sort((a,b)=>a.localeCompare(b,'pt-BR')))}${inp('cargo','Cargo',p.cargo,'','list="a7-cargos"')}<datalist id="a7-cargos">${cg.map(c=>`<option value="${E(c)}">`).join('')}</datalist>${sel('gestor','Quem é o gestor',p.gestor_id||(p.sem_gestor?'-':''),[['-','Ninguém (direção)']].concat(gs))}${sel('uni','Unidade',p.unidade,['SP','RJ'])}${inp('data','Primeiro dia',p.dataAdmissao,'','type="date"')}</div>${p.dep||p.cargo?`<div class="a7-sec"><h3>Trabalha em obra?</h3>${op('obra',r.classe==='cmv'?'sim':'nao',[['sim','Sim','Pede NR, EPI, calça e botina'],['nao','Não','']])}</div>`:''}`},
 p=>{const r=linha(p)||{};return op('regime',r.regime||'',[['CLT','CLT','Com férias, VT e VR'],['PJ','PJ','Prestação de serviço, sem VT e VR']])+`<div class="a7-g a7-sec">${sel('empresa','Empresa que contrata',r.empresa,T(()=>EMP().map(e=>[e.id,e.nome]),[]))}</div><div class="a7-sec"><h3>Tem salário fixo?</h3>${op('semsal',semSal(p)?'sim':p.com_sal||COFRE.tem(p.id)||r.regime?'nao':'',[['nao','Sim'],['sim','Não']],'s')}</div>`+cofreUI(p)},
 p=>{const rs=p.com_regras||[],eq=rs.filter(r=>r.de!=='all'&&r.de!=='own'),sim=!naoGanha(p)&&(W.comSim||p.com_nivel||rs.length);
  if(!podeCom())return `<p class="a7-lk">${naoGanha(p)?'Não ganha comissão.':rs.length?'A regra já está definida.':'Quem define é Pessoas & Cultura ou a gestão. Use “Pedir à Gestão”.'}</p>`;
  let h=op('com',naoGanha(p)?'nao':sim?'sim':'',[['nao','Não','Só o combinado no contrato'],['sim','Sim','Ganha sobre a margem das vendas']]);if(!sim)return h;
  if(eq.length)return h+`<div class="a7-sec"><h3>Regra desta pessoa</h3>${rs.map(r=>`<div class="a7-dc"><div>${E(pctTx(r))}</div></div>`).join('')}</div><p class="a7-lk"><i class="bi bi-diagram-3"></i><span>Ela ganha também pela equipe. Para mudar, abra a regra completa.</span><a class="a7-b t" href="#/rh/comissoes" onclick="setTimeout(()=>V290H.editar('${E(p.id)}'),60)">Abrir</a></p>`;
  const v=(u,t)=>{const r=rs.find(r=>r.un===u&&(r.parte||'toda')===t);return r?String(r.pct).replace('.',','):''},ci=(u,n,t,l)=>`<input id="a7-p-${u}-${t}" inputmode="decimal" placeholder="%" value="${v(u,t)}" aria-label="${n}, % ${l}" onchange="ADM7.pct('${u}','${t}',this.value)">`;
  h+=`<div class="a7-sec"><h3>Qual o nível?</h3>${op('nivel',p.com_nivel||'',NIVEIS)}</div>`;if(p.com_nivel==='vend')h+=`<div class="a7-sec"><h3>Qual o degrau?</h3>${op('degrau',p.com_degrau||'',[['junior','Júnior'],['pleno','Pleno'],['senior','Sênior']],'s')}</div>`;
  h+=`<div class="a7-sec"><h3>Quanto em cada unidade?</h3><div class="a7-pc a7-sm a7-mu" style="border:0"><span>${/^(socio|gestor)$/.test(p.com_nivel||'')?'Em todas as vendas da unidade':'Nas vendas da própria pessoa'}. Vazio = não participa.</span><span>% equipam.</span><span>% serviço</span></div>${UNI.map(([u,n])=>`<div class="a7-pc"><b>${n}</b>${u==='pv'?'<span></span>'+ci(u,n,'toda','contrato inteiro'):ci(u,n,'equip','equipamentos')+ci(u,n,'serv','serviço')}</div>`).join('')}</div>`;
  if(p.com_sal&&p.com_sal.tem)h+=`<div class="a7-sec"><h3>E o salário fixo?</h3>${op('modo',p.com_sal.modo||'',[['maior','Recebe o maior','salário ou comissão'],['soma','Soma','salário + comissão']])}</div>`;
  return h+`<p class="a7-sec a7-sm"><a href="#/rh/comissoes" onclick="setTimeout(()=>V290H.editar('${E(p.id)}'),60)">Tem equipe? Abrir a regra completa →</a></p>`},
 p=>{const r=linha(p)||modelo(p),t=T(()=>r.cad.tamanhos,{})||{},b=T(()=>benOk(r),r.regime!=='PJ'),o=T(()=>r.ben.vt.operador,''),tr=T(()=>r.ben.vt.trechos,[])||[];const tm=(i,d)=>T(()=>S.db.uniformes.itens.find(x=>x.id===i).tamanhos,d)||d;
  return (!r.regime?'<p class="a7-lk am" style="margin:0 0 16px!important"><i class="bi bi-info-circle"></i>Escolha antes CLT ou PJ no passo 3.</p>':!b?`<p class="a7-lk" style="margin:0!important"><i class="bi bi-info-circle"></i>${E(r.regime)} não recebe VT nem VR. Falta só o uniforme.</p>`:`<p><span class="a7-ch ok"><i class="bi bi-check2"></i>VR entra sozinho</span></p><div class="a7-sec"><h3>Vale-transporte</h3>${op('vt',o||(r.cad.vt_nao?'nao':''),[['nao','Não usa']].concat(T(()=>OPERADORES,[]).map(x=>[x,T(()=>OPER_LB[x],x)])))}</div>${o?`<div class="a7-sec"><h3>Quais trechos por dia?</h3><div class="a7-op">${Object.keys(T(()=>TRECHO_LB,{})).filter(k=>(o==='RIOCARD')===/_rj$/.test(k)).map(k=>`<button type="button" aria-pressed="${tr.includes(k)}" onclick="ADM7.set('trecho','${k}')"><b style="font-size:15px">${E(TRECHO_LB[k])}</b></button>`).join('')}</div></div>`:''}`)+
   `<div class="a7-sec"><h3>Camiseta</h3>${op('camiseta',t.camiseta||'',tm('un_cam',['P','M','G','GG']).map(x=>[x]),'s')}</div>`+(r.classe==='cmv'?`<div class="a7-sec"><h3>Calça</h3>${op('calca',t.calca||'',tm('un_calca',['38','40','42','44','46']).map(x=>[x]),'s')}</div><div class="a7-sec"><h3>Botina</h3>${op('calcado',t.calcado||'',tm('un_bota',['39','40','41','42','43']).map(x=>[x]),'s')}</div>`:'')},
 p=>{const r=linha(p);if(!r||!r.regime)return '<p class="a7-lk am" style="margin:0!important"><i class="bi bi-info-circle"></i>A lista depende do contrato. Escolha antes CLT ou PJ no passo 3.</p>';
  return pede(p).map(t=>{const d=docs(p).find(x=>x.tipo===t||(t==='contrato'&&x.tipo==='ctps')),z=prazo(p,t),nr=/^nr\d/.test(t);return `<div class="a7-dc" data-a7doc="${t}"><i class="bi bi-${d?'check-circle-fill':z?'clock-fill':'file-earmark'}" style="color:var(--${d?'ok':z?(z<today()?'bad':'am'):'mu'})"></i><div><b>${E(LB(t))}</b><br><span class="a7-sm a7-mu">${d?(d.sem?'Entregue em papel':'Anexado'):t===ASO?'Obrigatório antes do primeiro dia':NRS.includes(t)?'Sem ela, não entra em obra':z?(z<today()?'O prazo venceu':'Chega até a data ao lado'):'Falta'}</span></div>`+
   (d?(nr?`<label>Vale até <input type="date" class="a7-dt" aria-label="Validade de ${E(LB(t))}" value="${E(d.validade||'')}" onchange="ADM7.validade('${t}',this.value)"></label>`:'')+`<button type="button" class="a7-b t" onclick="ADM7.tirar('${t}')">Tirar</button>`:
    (z?`<input type="date" class="a7-dt" id="a7-z-${t}" aria-label="Prazo para ${E(LB(t))}" value="${E(z)}" onchange="ADM7.prazo('${t}',this.value)">`:t!==ASO?`<button type="button" class="a7-b t" onclick="ADM7.prazo('${t}','${dplus(15)}')">Dar prazo</button>`:'')+`<button type="button" class="a7-b t" onclick="ADM7.papel('${t}')">Já tenho em papel</button>`+T(()=>upBtn('adm7doc',[p.id,t],'Anexar',{cls:'a7-b'}),''))+'</div>'}).join('')},
 p=>{const u=usu(p),s=SUG(p),pf=u&&(u.ativo!==false||emAdm(p))&&u.perfil!=='adefinir'?perf(u.perfil):null;
  if(!gest())return `<p class="a7-lk"><i class="bi bi-shield-lock"></i>${p.sem_acesso?'Não vai usar o sistema.':pf?'Acesso: '+E(pf.nome)+'.':'Só um gestor escolhe o acesso. Use “Pedir à Gestão”.'}</p>`;
  return `<div class="a7-g">${sel('perfil','Perfil de acesso',p.sem_acesso?'':pf?pf.id:'',(S.db.perfisAcesso||[]).filter(x=>x.id!=='adefinir').map(x=>[x.id,x.nome]),'w2')}</div>${s&&!p.sem_acesso&&(!pf||pf.id!==s)&&perf(s)?`<p class="a7-sec"><button type="button" class="a7-b" onclick="ADM7.set('perfil','${s}')"><i class="bi bi-magic"></i>Usar o sugerido: ${E(perf(s).nome)}</button></p>`:''}${pf&&!p.sem_acesso?`<p class="a7-lk"><i class="bi bi-eye"></i><span><b>Entra como ${E(u.login)}.</b> ${E(pf.desc||'')}</span></p>`:''}<div class="a7-sec"><h3>Vai usar o sistema?</h3>${op('semacesso',p.sem_acesso?'sim':pf?'nao':'',[['nao','Sim'],['sim','Não']],'s')}</div>`}
];
const pctTx=r=>T(()=>String(r.pct).replace('.',',')+'% · '+(UNI.find(u=>u[0]===r.un)||[0,r.un])[1]+' · '+({all:'todas as vendas',own:'vendas próprias',team:'vendas da equipe',teamall:'vendas da equipe inteira',sub:'equipes abaixo'}[r.de]||'')+(r.parte==='serv'?' · serviço':r.parte==='equip'?' · equipamentos':''),'');
const passos=p=>ST.map((s,i)=>{const d=p?ok(p,i):i===0&&novoOk(),w=p&&esperando(p,i);return `<button type="button" onclick="ADM7.ir(${i})" class="${W.passo===i?'on':''} ${d?'d':w?'w':''}" ${W.passo===i?'aria-current="step"':''} aria-label="Passo ${i+1}: ${s[0]}${d?', pronto':''}"><u>${d?'<i class="bi bi-check-lg"></i>':w?'<i class="bi bi-hourglass-split"></i>':i+1}</u><span><b>${s[0]}</b><small>${w?'esperando a Gestão':s[1]}</small></span></button>`}).join('')+`<button type="button" onclick="ADM7.ir(7)" class="${W.passo===7?'on':''}" aria-label="Revisar"><u><i class="bi bi-flag"></i></u><span><b>${p&&ativa(p)?'Revisar':'Revisar e ativar'}</b></span></button>`;
function lado(p){const c=p?feitos(p):novoOk()?1:0,r=53,l=2*Math.PI*r,nome=p?p.nome:curto(W.novo.nome)||'Nova pessoa';
  return `<svg class="a7-rg" viewBox="0 0 126 126" role="img" aria-label="${c} de 7 passos"><circle cx="63" cy="63" r="${r}" fill="none" stroke="var(--ln)" stroke-width="10"/><circle cx="63" cy="63" r="${r}" fill="none" stroke="${c===7?'#1f9d55':'#0068d6'}" stroke-width="10" stroke-linecap="round" stroke-dasharray="${l*c/7} ${l}" transform="rotate(-90 63 63)" ${c?'':'opacity="0"'}/><text x="63" y="73" text-anchor="middle" font-size="32" font-weight="800" fill="currentColor">${c}<tspan font-size="16" opacity=".65">/7</tspan></text></svg><h3>${E(nome)}</h3><p class="c a7-sm a7-mu">${E(p&&[p.cargo,p.dep].filter(Boolean).join(' · ')||'em admissão')}</p><ul class="a7-to">${(p?dest(p):[['Base'],['Ficha de RH'],['Comissões'],['VT, VR e uniforme'],['Documentos'],['Acesso']]).map(d=>`<li class="${d[2]?'d':''}"><i class="bi bi-${d[2]?'check-circle-fill':'circle'}"></i>${d[0]}</li>`).join('')}</ul>`}
function revisao(p){const f=faltam(p),pr=comPrazo(p),a=ativa(p);return `<h2>${f.length?`Falta${f.length>1?'m':''} ${f.length} passo${f.length>1?'s':''}`:a?'Cadastro completo':'Tudo pronto para ativar'}</h2><p class="a7-mu">${f.length?'Toque no que falta. Pode sair e voltar: nada se perde.':(pr.length?N(pr.length)+(pr.length>1?' documentos':' documento')+' com prazo. ':'')+(foraDeObra(p).length&&!a?'Fora de obra até chegar '+nrs(foraDeObra(p))+'.':a?'':'Um toque e os departamentos recebem.')}</p>${(f.length?f:ST.map((_,i)=>i)).map(i=>`<div class="a7-dc"><i class="bi bi-${f.length?(esperando(p,i)?'hourglass-split':'exclamation-circle'):'check-circle-fill'}" style="color:var(--${f.length?'am':'ok'})"></i><div><b>${ST[i][0]}</b><br><span class="a7-sm a7-mu">${f.length?(esperando(p,i)?'pedido feito à Gestão':'com '+ST[i][1]):'pronto'}</span></div><button type="button" class="a7-b" onclick="ADM7.ir(${i})">${f.length?'Completar':'Ver'}</button></div>`).join('')}<footer><button type="button" class="a7-b" onclick="ADM7.sair()">Salvar e sair</button><button type="button" id="a7-go" class="a7-b p" aria-disabled="${!!f.length}" onclick="ADM7.ativar()">${a?'Ver a ficha':'Ativar pessoa'}</button></footer>`}
function tela(p){const s=W.passo;if(s===7)return revisao(p);const o=p?ok(p,s):novoOk(),pd=p&&!o&&((s===6&&!gest())||(s===3&&!gest())||(s===2&&!gest()&&!semSal(p)));
  return `<h2>${ST[s][2]}</h2><p class="a7-mu">${ST[s][3]}</p><div ${edita()?'':'inert'}>${TELA[s](p)}</div><footer>${s?`<button type="button" class="a7-b" onclick="ADM7.ir(${s-1})">Voltar</button>`:''}<button type="button" class="a7-b t" onclick="ADM7.sair()">Salvar e sair</button>${pd&&!esperando(p,s)?`<button type="button" class="a7-b" onclick="ADM7.pedir(${s})"><i class="bi bi-send"></i>Pedir à Gestão</button>`:''}<button type="button" id="a7-go" class="a7-b ${o?'p':''}" onclick="ADM7.ir(${s+1})">${o?'Continuar':'Pular por agora'}</button></footer>`}
const neg=()=>`<div class="a7"><div class="a7-cd" style="padding:24px"><h3>Sem acesso a esta tela</h3><p class="a7-mu">Peça a liberação em <a href="#/equipe">Usuários e permissões</a>.</p></div></div>`;
function vitoria(p){const n=conta();return `<div class="a7"><section class="a7-win"><div><h2>${E(full(p).split(' ')[0])} está dentro.</h2><p style="color:#b6bcc7;font-size:17px;margin:14px 0 24px">${N(n.T)} ativas = ${N(n.C)} com ficha de RH + ${N(n.F)} sem ficha.</p><div style="display:flex;gap:10px;flex-wrap:wrap"><a class="a7-b p" href="#/pcpessoas/${encodeURIComponent(p.id)}">Ver a ficha</a><a class="a7-b" href="#/pcpessoas">Voltar à lista</a></div></div><ul>${dest(p).map(d=>`<li><i class="bi bi-${d[2]?'check-circle-fill':'lock-fill'}" ${d[2]?'':'style="color:#f3bd6a"'}></i><div><b>${d[0]}</b><span>${d[1]}</span></div></li>`).join('')}</ul></section></div>`}
SCREENS.pcadmissao=function(arg){if(nv()<1)return neg();let a='';try{a=decodeURIComponent(arg||'')}catch(e){a=arg||''}
  if(!a||a==='nova'){if(W.pid)W={pid:'',passo:0,novo:{},fim:false,sal:'',erro:''};W.passo=0}
  else{const q=pes(a);if(!q){location.hash='#/pcpessoas';return ''}if(W.pid!==a){const f=faltam(q);W={pid:a,passo:f.length?f[0]:7,novo:{},fim:false,sal:'',erro:''}}}
  const p=atual();if(W.fim&&p)return vitoria(p);
  return `<div class="a7" data-a7="wiz"><div class="a7-hd"><h1>${p&&ativa(p)?'Completar cadastro':'Admitir pessoa'}</h1></div><div class="a7-wz"><nav class="a7-st" id="a7-st" aria-label="Passos">${passos(p)}</nav><section class="a7-cd a7-q">${tela(p)}</section><aside class="a7-cd a7-wh" id="a7-who">${lado(p)}</aside></div></div>`};

/* ═════════ a lista ═════════ */
let F='todas',Q='';
const conta=()=>{const P=PES().filter(ativa),C=P.filter(p=>naFolha(p)).length;return {P,T:P.length,C,F:P.length-C}};
const dots=p=>`<span class="a7-ds" role="img" aria-label="${feitos(p)} de 7 passos prontos">${ST.map((_,i)=>`<i class="${ok(p,i)?'d':esperando(p,i)?'w':''}"></i>`).join('')}<span class="a7-sm a7-mu" style="margin-left:6px;white-space:nowrap">${feitos(p)} de 7</span></span>`;
const TEM={setor:['Setor',p=>!!p.dep],data:['Data de entrada',p=>!!p.dataAdmissao],acesso:['Acesso',p=>perfilOk(p)||!!p.sem_acesso],email:['E-mail',p=>!!mailDe(p)],gestor:['Gestor',p=>!!(p.gestor_id||p.sem_gestor)],ficha:['Ficha de RH',p=>!!naFolha(p)],cpf:['CPF',p=>dg(cadDe(p).cpf).length===11],tel:['Telefone',p=>dg(p.telefone).length>=10]};
const pronta=p=>ativa(p)&&feitos(p)===7&&!falta(p).length;
function lista0(){const A=PES().filter(ativa),M=PES().filter(emAdm);let L=F==='admissao'?M:F==='gestao'?A.concat(M).filter(p=>pedidos(p).length):F==='prontas'?A.filter(pronta):F==='prazo'?A.filter(p=>comPrazo(p).length):F==='falta'?M.concat(A.filter(p=>feitos(p)<7)):/^sem:/.test(F)?A.filter(p=>!TEM[F.slice(4)][1](p)):/^com:/.test(F)?A.filter(p=>TEM[F.slice(4)][1](p)):M.concat(A);
  return L.slice().sort((a,b)=>(emAdm(b)?1:0)-(emAdm(a)?1:0)||full(a).localeCompare(full(b),'pt-BR'))}
function linhas(){const q=norm(Q),T0=lista0(),L=T0.filter(p=>!q||norm(full(p)+' '+p.nome+' '+(p.cargo||'')+' '+(p.dep||'')).includes(q));
  return `<p class="a7-sm a7-mu" style="margin:0 0 8px">Mostrando ${N(L.length)} de ${N(T0.length)}</p><section class="a7-cd" style="overflow:hidden">${L.map(p=>{const c=feitos(p),pr=comPrazo(p).length,g=pedidos(p).length;const [cl,tx]=emAdm(p)?['am',g?'Esperando a Gestão':'Em admissão']:g?['am','Esperando a Gestão']:c<7?['am','Continuar']:vencido(p)?['bad','Papel vencido']:pr?['am','Papel até '+dBR(proximo(p))]:['ok','Pronta'];
   return `<button type="button" class="a7-row" data-a7p="${E(p.id)}" onclick="${edita()?`ADM7.abrir('${E(p.id)}')`:`location.hash='#/pcpessoas/${E(p.id)}'`}"><i class="a7-ini">${E(ini(full(p)))}</i><span><b>${E(full(p))}</b><br><span class="a7-sm a7-mu">${E([p.cargo,p.dep].filter(Boolean).join(' · ')||'Admissão começada')}</span></span>${dots(p)}<span class="a7-ch ${cl}">${tx}<i class="bi bi-chevron-right"></i></span></button>`}).join('')||'<p style="padding:26px" class="a7-mu">Ninguém nesta lista.</p>'}</section>`}
function listaHTML(){const n=conta(),M=PES().filter(emAdm).length,g=PES().filter(p=>(ativa(p)||emAdm(p))&&pedidos(p).length).length,B=Object.keys(TEM).map(k=>[k,TEM[k][0],n.P.filter(TEM[k][1]).length]).sort((a,b)=>b[2]-a[2]);
  const fs=[['todas','Todas'],['falta','Falta completar'],['prontas','Prontas'],['prazo','Papel com prazo']].concat(M?[['admissao','Em admissão · '+N(M)]]:[],g?[['gestao','Esperando a Gestão · '+N(g)]]:[],/^(sem|com):/.test(F)?[[F,(F[0]==='s'?'Sem ':'Com ')+TEM[F.slice(4)][0].replace(/^(Setor|Data|Acesso|Gestor|Ficha|Telefone)/,x=>x.toLowerCase())]]:[]);
  return `${g&&gest()&&F!=='gestao'?`<p class="a7-lk am" style="margin:0 0 16px!important"><i class="bi bi-hourglass-split"></i><span><b>${N(g)} ${g>1?'pessoas esperam':'pessoa espera'} uma decisão da Gestão.</b></span><button type="button" class="a7-b" style="margin-left:auto" onclick="ADM7.filtro('gestao')">Ver</button></p>`:''}
  <section class="a7-cd a7-hero"><div class="a7-big"><div><strong>${N(n.C)}<small>de ${N(n.T)}</small></strong></div><div><p>pessoas ativas têm ficha de RH</p><em>${N(n.T)} ativas = <a href="javascript:void(0)" onclick="ADM7.filtro('com:ficha')">${N(n.C)} com ficha</a> + <a href="javascript:void(0)" onclick="ADM7.filtro('sem:ficha')">${N(n.F)} sem ficha</a>${M?` · mais ${N(M)} em admissão, que ainda não ${M>1?'contam':'conta'}`:''}</em></div></div>
  <div class="a7-bars"><h3 style="margin-bottom:8px">Quantas pessoas têm cada dado</h3>${B.map(b=>`<button type="button" class="a7-bar ${b[0]==='ficha'?'k':''}" onclick="ADM7.filtro('sem:${b[0]}')" title="Ver quem ainda não tem"><span>${b[1]}</span><i><u style="width:${n.T?b[2]/n.T*100:0}%"></u></i><b>${N(b[2])}</b></button>`).join('')}<p class="a7-sm a7-mu" style="margin-top:8px">De ${N(n.T)} ativas. Toque numa linha para ver quem falta.</p></div></section>
  <div class="a7-f"><input type="search" value="${E(Q)}" placeholder="Buscar nome, cargo ou setor" aria-label="Buscar pessoa" oninput="ADM7.busca(this.value)">${fs.map(f=>`<button type="button" aria-pressed="${F===f[0]}" onclick="ADM7.filtro('${f[0]}')">${E(f[1])}</button>`).join('')}</div><div id="a7-lista">${linhas()}</div>`}
/* só no treino: as outras seis pessoas da história, pelas mesmas gravações da tela (o aprendiz já fez uma inteira) */
const EQT=[['Carla Mendes','Projetista','Projetos',5500,'projetos'],['Marcos','Técnico de instalação','Operação Técnica',4000,'tecnico'],['Cleiton','Programador','Operação Técnica',4500,'tecnico'],['Izaque Ventura','Compras e estoque','Compras e Estoque',5000,'estoque'],['Thaís Andreazzi','Diretora financeira','Financeiro',12000,'financeiro'],['Rodolfo Liviero','Diretor','Diretoria',20000,'diretoria']];
const faltaEq=()=>window.__TREINO?EQT.filter(x=>!FO().some(f=>f&&f.nome===x[0]&&f.pessoa_id)):[];
API.treinoEquipe=function(){if(!window.__TREINO)return;tenta(()=>{faltaEq().forEach((x,n)=>{let p=PES().find(q=>q.nome===x[0]);if(!p){p={id:uid('pes'),nome:x[0],nomeCompleto:x[0],cargo:'',dep:'',departamento:'',setores:[],perfil:'',email:'',unidade:'SP',status:'Ativo',ativo:true,lider:false,liderDe:[],dataAdmissao:'',desligado:false,origem:'Treino · equipe da história'};PES().push(p)}
   p.ativo=true;p.adm7=p.adm7||{criado:today(),ativada:today(),prazo:{},pede:{}};p.dataAdmissao=p.dataAdmissao||today();p.telefone=p.telefone||'(11) 90000-000'+n;CAMPO.dep(p,x[2]);CAMPO.cargo(p,x[1]);CAMPO.gestor(p,'-');const r=linhaW(p);r.cad.cpf='000.000.00'+n+'-00';r.cad.vt_nao=true;r.cad.tamanhos={camiseta:'M',calca:'42',calcado:'41'};CAMPO.regime(p,'CLT');if(x[0]==='Marcos'||x[0]==='Cleiton')linhaW(p).empresa=T(()=>EMP()[1].id,'')||linhaW(p).empresa;
   if(x[0]==='Cleiton')linhaW(p).disc='programacao';COFRE.guarda(p.id,x[3]).catch(()=>{});p.com_nao=true;CAMPO.perfil(p,x[4]);pede(p).forEach(t=>{if(!temDoc(p,t))guardaDoc(p,t,'sem arquivo ainda').sem=true})});aviso('As outras seis pessoas da história entraram, completas.')},true)};
const btEq=()=>faltaEq().length&&PES().some(p=>p.nome==='Mariana Costa'&&ativa(p)&&naFolha(p))?'<button type="button" class="a7-b" data-a7="equipe" onclick="ADM7.treinoEquipe()"><i class="bi bi-people"></i>Trazer o resto da equipe do treino</button>':'';
const btNova=()=>edita()?'<button type="button" class="a7-b p" data-a7="nova" onclick="location.hash=\'#/pcadmissao/nova\'"><i class="bi bi-person-plus"></i>Admitir pessoa</button>':'';
const fichaAntiga=SCREENS.pcpessoas;
SCREENS.pcpessoas=function(arg){if(nv()<1)return neg();if(arg){let a='';try{a=decodeURIComponent(arg)}catch(e){a=arg}const p=pes(a);if(p)return ficha(p,arg)}
  return `<div class="a7" data-a7="lista"><div class="a7-hd"><div><h1>Pessoas</h1><p class="a7-mu">Uma lista, um cadastro por pessoa. RH e Base leem o mesmo.</p></div><div style="display:flex;gap:8px;flex-wrap:wrap">${btEq()}${btNova()}</div></div>${listaHTML()}</div>`};
/* ═════════ a ficha ═════════ */
function ficha(p,arg){const r=linha(p)||{},c=r.cad||{},t=c.tamanhos||{},u=usu(p),pf=u&&u.ativo!==false?perf(u.perfil):null,g=pes(p.gestor_id),pr=comPrazo(p),fo=foraDeObra(p),sal=semSal(p)?'Sem salário fixo':!COFRE.tem(p.id)?'':COFRE.pode()&&COFRE.aberto()&&COFRE.val(p.id)>0?'R$ '+COFRE.val(p.id).toLocaleString('pt-BR',{minimumFractionDigits:2}):'guardado no cofre';
  const B=[[['Nome',full(p)],['CPF',c.cpf],['Celular',p.telefone],['E-mail',mailDe(p)],['Nascimento',dBR(p.nascimento)]],[['Setor',p.dep],['Cargo',p.cargo],['Gestor',g?full(g):p.sem_gestor?'Ninguém (direção)':''],['Unidade',p.unidade],['Primeiro dia',dBR(p.dataAdmissao)]],[['Vínculo',r.regime],['Empresa',r.regime?T(()=>EMP().find(e=>e.id===r.empresa).nome,''):''],['Salário fixo',sal]],
   naoGanha(p)?[['Comissão','Não ganha']]:(p.com_regras||[]).length?[['Nível',T(()=>NIVEIS.find(x=>x[0]===p.com_nivel)[1],'')]].concat((p.com_regras||[]).slice(0,6).map(x=>['Regra',pctTx(x)])):[['Comissão','']],
   [].concat(T(()=>benOk(r),false)?[['VT',T(()=>r.ben.vt.operador,'')?T(()=>OPER_LB[r.ben.vt.operador],''):c.vt_nao?'Não usa':''],['VR',T(()=>r.ben.vr,false)?'Swile':'']]:[],[['Camiseta',t.camiseta]],r.classe==='cmv'?[['Calça',t.calca],['Botina',t.calcado]]:[]),
   r.regime?pede(p).map(x=>[LB(x),temDoc(p,x)?'entregue':prazo(p,x)?(prazo(p,x)<today()?'venceu em ':'até ')+dBR(prazo(p,x)):'falta']):[['Lista','depende do contrato']],[['Perfil',p.sem_acesso?'Não usa o sistema':pf?pf.nome:''],['Login',pf&&!p.sem_acesso?u.login:'']]];
  let mais='';try{const h=String(fichaAntiga.call(SCREENS,arg)||''),i=h.indexOf('<div class="row');if(i>=0)mais=h.slice(i)}catch(e){}
  const n=feitos(p);return `<div class="a7" data-a7="ficha"><div class="a7-hd"><div style="display:flex;gap:16px;align-items:center"><i class="a7-ini" style="width:60px;height:60px;font-size:20px">${E(ini(full(p)))}</i><div><h1>${E(full(p))}</h1><p class="a7-mu">${E([p.cargo,p.dep].filter(Boolean).join(' · '))} <span class="a7-ch ${ativa(p)?'ok':'am'}">${ativa(p)?'Ativa':emAdm(p)?'Em admissão':'Desligada'}</span></p></div></div><div style="display:flex;gap:8px;flex-wrap:wrap">${naFolha(p)?`<a class="a7-b" href="#/colaboradores/${encodeURIComponent(naFolha(p).nome)}">Dossiê, férias e uniforme</a>`:''}<a class="a7-b" href="#/pcpessoas">Todas as pessoas</a></div></div>
  ${n<7&&!p.desligado?`<p class="a7-lk am" style="margin:0 0 16px!important"><i class="bi bi-list-check"></i><span><b>${n} de 7 passos prontos.</b> Falta: ${faltam(p).map(i=>ST[i][0]).join(' · ')}.</span>${edita()?`<button type="button" class="a7-b p" style="margin-left:auto" onclick="ADM7.abrir('${E(p.id)}')">Continuar</button>`:''}</p>`:''}${pr.length?`<p class="a7-lk am" style="margin:0 0 16px!important"><i class="bi bi-clock-fill"></i><span><b>${N(pr.length)} documento${pr.length>1?'s':''} com prazo.</b> ${travado(p)?'Fora de obra até chegar '+nrs(fo)+'.':''}</span></p>`:''}
  <div class="a7-fi">${B.map((b,i)=>`<section class="a7-cd"><header><h3>${ST[i][0]}${i===2?' <i class="bi bi-lock-fill a7-mu a7-sm"></i>':''}</h3>${edita()&&!p.desligado?`<button type="button" class="a7-b t" aria-label="Editar ${ST[i][0]}" onclick="ADM7.abrir('${E(p.id)}',${i})">Editar</button>`:''}</header><dl>${b.map(x=>`<dt>${E(x[0])}</dt><dd>${E(x[1])||'<span class="a7-mu" style="font-weight:400">vazio</span>'}</dd>`).join('')}</dl></section>`).join('')}</div></div>${mais?`<details class="mt-4"><summary style="cursor:pointer;font-weight:600">Treinamentos, empréstimos e avaliação</summary><div class="mt-3">${mais}</div></details>`:''}`}

/* ═════════ as outras portas abrem a mesma coisa ═════════ */
(function(){try{SEC_OF.pcadmissao='pes';LABEL.pcadmissao='Admissão';if(typeof OWNER==='object')OWNER.pcadmissao='pes';if(typeof SCREEN_DEPS==='object')SCREEN_DEPS.pcadmissao=['pessoas','folha','usuarios','rhdocs']}catch(e){}})();
/* o botão antigo “Novo colaborador” (Base › Pessoas, Usuários e permissões, RH) só ligava a chave novoColabOpen: ao ligar, abre a admissão */
const vigia=()=>{if(T(()=>novoColabOpen,false)){try{novoColabOpen=false}catch(e){window.novoColabOpen=false}if(!/^#\/pcadmissao/.test(location.hash))location.hash='#/pcadmissao/nova';return true}return false};
['render','renderMain'].forEach(k=>{const f=window[k];if(typeof f!=='function')return;const g=function(){if(vigia())return;return f.apply(this,arguments)};Object.keys(f).forEach(x=>{g[x]=f[x]});window[k]=g});
T(()=>{if(window.UQ)UQ.novo=()=>{location.hash='#/pcadmissao/nova'}});
/* RH › Pessoas = a mesma lista, com as abas do RH em cima */
(function(){const f=SCREENS.rh;if(typeof f!=='function')return;SCREENS.rh=function(arg){const h=f.apply(this,arguments);if(arg!=='pessoas'||typeof h!=='string'||nv()<1)return h;const m=/<div class="d-flex flex-wrap gap-1 mb-3">[\s\S]*?<\/div>/.exec(h);if(!m)return h;return h.slice(0,m.index+m[0].length)+`<div class="a7" data-a7="lista"><div class="a7-hd" style="margin-bottom:14px"><p class="a7-mu">A mesma lista de Pessoas e da Base.</p>${btNova()}</div>${listaHTML()}</div>`}})();
/* Entrada e saída: quem está em admissão aparece aqui também */
(function(){const f=SCREENS.pcentrada;if(typeof f!=='function')return;SCREENS.pcentrada=function(){const h=f.apply(this,arguments);if(typeof h!=='string'||nv()<1)return h;const M=PES().filter(emAdm);const c=`<div class="a7" style="margin-bottom:16px"><section class="a7-cd" style="overflow:hidden"><div style="padding:16px 20px"><h3>${M.length?N(M.length)+(M.length>1?' pessoas':' pessoa')+' em admissão':'Ninguém em admissão agora'}</h3><p class="a7-mu a7-sm">A entrada é a admissão em 7 passos. Abaixo ficam as saídas e os checklists antigos.</p></div>${M.map(p=>`<button type="button" class="a7-row" style="border-top:1px solid var(--ln)" onclick="ADM7.abrir('${E(p.id)}')"><i class="a7-ini">${E(ini(full(p)))}</i><span><b>${E(full(p))}</b><br><span class="a7-sm a7-mu">${E([p.cargo,p.dep].filter(Boolean).join(' · ')||'começada em '+dBR(p.adm7.criado))}</span></span>${dots(p)}<span class="a7-ch am">Continuar<i class="bi bi-chevron-right"></i></span></button>`).join('')}</section></div>`;const i=h.indexOf('<div class="pc-grid">');return i>=0?h.slice(0,i)+c+h.slice(i):h+c}})();
/* menu: a admissão é parte de “Pessoas” */
(function(){const f=window.renderNav;if(typeof f!=='function')return;const g=function(){const r=f.apply(this,arguments);T(()=>{if(route().k!=='pcadmissao')return;const a=document.querySelector('#subnav a[href="#/pcpessoas"]');if(a)a.classList.add('on')});return r};Object.keys(f).forEach(k=>{g[k]=f[k]});window.renderNav=g})();
T(()=>{if(/^#\/(pcpessoas|pcadmissao|rh|pcentrada|bequipe|bpessoa)/.test(location.hash))render()});
})();
