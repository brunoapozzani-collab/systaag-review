/* =====================================================================================================
   v300 · DATA DAS INTERAÇÕES DE "TAAG LABS" → 07/12/2026 (Bruno, 11/12/2026, pedido da equipe de Relacionamento)
   "Lancei várias interações com data de sexta, mas pra aparecer no relatório dessa semana precisava alterar a data
    para 07/12. Não tenho editar. É possível ajustar direto na base?"
   O que esta camada faz, UMA vez, pelo caminho normal do CRM (CRM_SERVER.api → nuvem, registro a registro):
     · procura as interações dos 14 parceiros da lista enviada (Bernardes RJ … Roberto Migotto) que carregam a data
       08/01/2027 — seja na data da interação, seja na data da próxima ação — e cuja data da interação não é 07/12/2026;
     · muda SÓ a data da interação para 07/12/2026 (próxima ação, textos e responsáveis ficam como estão);
     · antes de gravar, guarda a cópia dos registros originais (localStorage systaag_backup_v300 + window.V300.antes);
     · trava: se encontrar mais de 30 registros, não toca em nada.
   Depois de feito não há mais nada que case com a regra, então a camada fica parada (não repete).
   Desfazer: V300.desfazer() no computador que fez a troca.
   ===================================================================================================== */
(function(){'use strict';
if(window.V300)return;var V=window.V300={feito:0,antes:[],estado:'esperando'};
if(window.__TREINO)return;
var ALVO='2027-01-08',NOVA='2026-12-07',MAX=30;
var NOMES=['BERNARDES RJ','ESTUDIO FIGUEIRA','MPG ARQUITETOS RJ','STUDIO ROCA','CADAS RJ','PEDRO COIMBRA RJ','OURICO ARQUITETURA RJ','LAER ENGENHARIA RJ','JOAO ARMENTANO','BERNARDES SP','CAIO BANDEIRA ARCHITECTS CO','DADO CASTELLO BRANCO','EXP ADVISORS','ROBERTO MIGOTTO'];
function nz(x){return String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim()}
function iso(x){var s=String(x||'').trim();var m=s.match(/^(\d{2})\/(\d{2})\/(\d{4})/);if(m)return m[3]+'-'+m[2]+'-'+m[1];return s.slice(0,10)}
function api(o){return JSON.parse(CRM_SERVER.api(JSON.stringify(o)))}
V.alvo=function(){var r=api({action:'loadAll'});var t=r.tables||{};var nome={};(t.parceiros||[]).forEach(function(p){nome[String(p.id)]=nz(p.nome)});
  var ok={};NOMES.forEach(function(n){ok[nz(n)]=1});
  return (t.interacoes||[]).filter(function(i){var d=iso(i.data),p=iso(i.proxima_data);
    return (d===ALVO||p===ALVO)&&d!==NOVA&&ok[nome[String(i.parceiro_id)]]})};
V.rodar=function(){try{
  if(typeof CRM_SERVER==='undefined'||!CRM_SERVER||typeof CRM_SERVER.api!=='function'){V.estado='sem CRM';return 0}
  if(window.NUVEM_CONFIG&&window.NUVEM_CONFIG.somenteLeitura){V.estado='cópia de teste — nada gravado';return 0}
  var a=V.alvo();if(!a.length){V.estado=V.feito?'feito':'nada a mudar';return 0}
  if(a.length>MAX){V.estado='trava: '+a.length+' registros — nada mudado';console.warn('v300',V.estado);return 0}
  V.antes=JSON.parse(JSON.stringify(a));
  try{localStorage.setItem('systaag_backup_v300',JSON.stringify({em:new Date().toISOString(),por:(window.S&&S.user)||'',registros:V.antes}))}catch(e){V.estado='sem cópia de segurança — nada mudado';return 0}
  var ops=a.map(function(i){var row=JSON.parse(JSON.stringify(i));row.data=NOVA;return {table:'interacoes',op:'update',row:row}});
  var r=api({action:'batch',ops:ops});
  if(!r||!r.ok){V.estado='erro ao gravar';console.error('v300',r);return 0}
  V.feito=a.length;V.estado='feito';console.info('v300: '+a.length+' interação(ões) passaram para 07/12/2026');
  try{var f=document.getElementById('crmFrame');var w=f&&f.contentWindow;if(w&&w.systaagReload&&w.systaagReady&&w.systaagReady())w.systaagReload()}catch(e){}
  return a.length}catch(e){V.estado='erro: '+(e&&e.message||e);console.error('v300',e);return 0}};
V.desfazer=function(){var b=JSON.parse(localStorage.getItem('systaag_backup_v300')||'null');if(!b||!b.registros||!b.registros.length)throw new Error('sem cópia');
  var r=api({action:'batch',ops:b.registros.map(function(i){return {table:'interacoes',op:'update',row:i}})});if(!r||!r.ok)throw new Error('erro ao desfazer');
  /* a regra voltaria a casar: marca para não refazer neste computador */V.rodar=function(){return 0};return b.registros.length};
/* só depois da primeira leitura da nuvem do CRM (a nuvem é a verdade) */
function vai(){setTimeout(function(){V.rodar()},1500)}
if(window.__v171pronto)vai();else window.addEventListener('v171-pronta',vai,{once:true});
})();
