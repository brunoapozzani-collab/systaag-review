/* =====================================================================================================
   v357 · A CÓPIA OFFLINE (SEMENTE) COM OS MESMOS NOMES DE TÉCNICO E AS MESMAS OBRAS DE PLANO DA BASE REAL (22/12/2026)
   Em 22/12 a base real (nuvem) recebeu: o nome completo da pessoa da Base em cada card antigo (confirmado pelo Bruno) ou
   "Nome ?" quando não dá para saber; e a obra dos Planos 501-295 e 501-325 (planilha da equipe "Controle de Planos de
   Serviços – TAAG"). A semente do protótipo (v157-controle-at-data.js, gerada da planilha e nunca editada à mão) ainda
   trazia "Murillo", "Danilo"… — então o sistema aberto sem nuvem (auditoria, treino, primeira carga) contava outra
   história. Esta camada roda ENTRE o arquivo de dados e o montador (v157-controle-at.js): troca os nomes em V157_AT
   antes de virarem cards, e liga os dois planos às suas obras quando a semente é montada. O arquivo de dados fica intacto.
   Undo da base real: undo/2026-12-22-tecnicos-e-planos-taag-care.txt.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v357seed)return;window.__v357seed=true;
const NOME={'Murillo':'Murillo Dener','Murilo':'Murillo Dener','Danilo':'Danilo Koga','Fabio':'Fabio Pereira Brides','Fernando':'Fernando Santana',
  'Rapha':'Raphael Morales','Raphael':'Raphael Morales','Renan':'Renan Eugênio','Rane':'Rane Silva','David':'David Silva'};
['Guilherme','Guilherme Lima','Marcelo','Lucas','Vinicius','Mateus','Matheus','Genivaldo','Chico','Uanderson','Uandreson','Cleiton'].forEach(n=>NOME[n]=n+' ?');
window.V357_NOME_TECNICO=NOME;
try{const D=window.V157_AT;if(D&&Array.isArray(D.rows))D.rows.forEach(r=>{if(Array.isArray(r.exec))r.exec=[...new Set(r.exec.map(x=>NOME[x]||x))]})}catch(e){}
/* pessoas: as 8 pessoas da base real (mesmo id e mesmos campos públicos, lidos da nuvem em 22/12 — sem salário nem banco)
   entram na semente se faltarem. Os nomes curtos antigos da semente (Renan, Danilo…) passam a apontar para elas. */
const PESSOAS=[
 {id:'FUN_murill',nome:'Murillo Dener',nomeCompleto:'Murillo Dener',cargo:'Técnico',dep:'Obras',departamento:'obras',setores:[],status:'Desligado',ativo:false,desligado:true,lider:false,liderDe:[],origem:'Técnico TAAG (planilha de hora extra); 142 atendimentos entre 05/01/2026 e 07/05/2026'},
 {id:'pes_68sxk0',nome:'Danilo Koga',nomeCompleto:'Danilo Massaharu Morine Koga',cargo:'Programador',dep:'Programação',departamento:'programacao',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],origem:'Base de funcionários 13/11'},
 {id:'pes_2h6mx8',nome:'Fabio Pereira Brides',nomeCompleto:'Fabio Pereira Brides',cargo:'Gestor de Programação',dep:'Programação',departamento:'programacao',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],aliases:['Fabio Pereira Brides','Fabio Brides'],origem:'Base de funcionários 13/11'},
 {id:'pes_dx7rm2',nome:'Fernando Santana',nomeCompleto:'Fernando da Silva Santana',cargo:'Auxiliar Técnico de Eletrônica',dep:'Obras',departamento:'obras',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],origem:'Base de funcionários 13/11'},
 {id:'pes_seoalz',nome:'Raphael Morales',nomeCompleto:'Raphael Augusto Ferraz Morales',cargo:'Analista de Infra Estrutura',dep:'Obras',departamento:'obras',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],origem:'Base de funcionários 13/11'},
 {id:'pes_efg49e',nome:'Renan Eugênio',nomeCompleto:'Renan Eugênio',cargo:'Gestor técnico',dep:'Pós-venda',departamento:'pos venda',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],aliases:['Renan Eugenio da Silva'],origem:'Base de funcionários 13/11'},
 {id:'FUN_uu6m3e',nome:'Rane Silva',nomeCompleto:'Rane Gileade da Silva',cargo:'Auxiliar de Eletrônica',dep:'Pré-vendas',departamento:'pre vendas',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],origem:'Base de funcionários 13/11'},
 {id:'pes_z8vp4e',nome:'David Silva',nomeCompleto:'David Rodrigues da Silva',cargo:'Analista de Infra Estrutura (Técnico)',dep:'Obras',departamento:'obras',setores:[],status:'Ativo',ativo:true,desligado:false,lider:false,liderDe:[],origem:'Base de funcionários 13/11'}];
/* Só mexe no S.db quando a nuvem NÃO carregou (cópia offline: auditoria, primeira abertura sem internet). Com a nuvem, a
   base real já traz tudo isto e nada aqui pode subir para ela por engano. */
function offline(){return !window.__v172pronto&&!window.__TREINO /* o treino (Aprender fazendo) tem a sua própria base: não mexer */}
/* planos: liga à obra quando a semente monta (na base real a nuvem já traz o mesmo valor) */
const PLANO_OBRA={'ps26-501295':['OBR-AT048',/Guibson Zaffari — SP/],'ps26-501325':['OBR-M0177',/Haras Larissa/]};
function liga(){try{if(typeof S==='undefined'||!S.db||!Array.isArray(S.db.at_propostas))return false;if(!offline())return true;let ok=true;
  const pes=S.db.pessoas=S.db.pessoas||[];
  /* um registro por pessoa: se a semente já tem a pessoa (nome curto "Danilo", ou o nome completo), ela é RENOMEADA para o
     nome da base real — não entra um segundo cadastro (as camadas de fusão juntariam os dois e o nome curto venceria) */
  PESSOAS.forEach(p=>{if(pes.some(x=>x.id===p.id||x.nome===p.nome))return;
    const pri=p.nome.split(' ')[0].toLowerCase();
    const cand=pes.filter(x=>{const n=String(x.nome||'').toLowerCase(),c=String(x.nomeCompleto||'').toLowerCase();return n===pri||c===p.nomeCompleto.toLowerCase()||n===p.nome.toLowerCase()||(x.aliases||[]).some(a=>String(a).toLowerCase()===p.nome.toLowerCase())||(n.split(' ')[0]===pri&&/brides/.test(n+c)&&/brides/i.test(p.nome))});
    if(cand.length===1){const x=cand[0];x.aliases=[...new Set([...(x.aliases||[]),x.nome])];x.nome=p.nome;x.nomeCompleto=x.nomeCompleto&&x.nomeCompleto.length>p.nome.length?x.nomeCompleto:p.nomeCompleto}
    else pes.push(Object.assign({},p))});
  for(const id in PLANO_OBRA){const p=S.db.at_propostas.find(x=>x.id===id);if(!p){ok=false;continue}
    if(!p.obra_id){const [oid,re]=PLANO_OBRA[id];const o=(S.db.obras||[]).find(o=>o.id===oid)||(S.db.obras||[]).find(o=>re.test(o.nome||''));if(o)p.obra_id=o.id}}
  /* cards já montados numa cópia local antiga (antes desta camada) */
  (S.db.at_atendimentos||[]).forEach(c=>{if(Array.isArray(c.technicians)&&c.technicians.some(t=>NOME[t]))c.technicians=[...new Set(c.technicians.map(t=>NOME[t]||t))]});
  return ok}catch(e){return false}}
/* espera 8 s (a nuvem costuma chegar em 3–5 s) e então decide */
setTimeout(()=>{let n=0;const t=setInterval(()=>{if(liga()||++n>60)clearInterval(t)},1000)},8000);
})();
