/* v172 — A NUVEM DA BASE INTEIRA (Bruno, 09-Nov-2026) — fase 2 da v171
   A v171 pôs o CRM numa nuvem compartilhada. Esta camada faz o mesmo com a Base inteira (S.db): obras, propostas, clientes,
   produtos, unidades, negociações, atividades, atendimentos, pessoas, configurações… — REGISTRO A REGISTRO, para dois
   computadores poderem trabalhar ao mesmo tempo sem um apagar o trabalho do outro.
   Como funciona:
     · ponto único: toda gravação real da base (a chave systaag_erp1z, que a v169 leva ao IndexedDB) é comparada com a
       última foto; só os registros que mudaram sobem (tabela + id); registros removidos sobem como "apagado";
       objetos simples da base (params, listas, regras…) sobem como um registro só da tabela "_k";
     · a nuvem é a verdade: ao abrir, os registros da nuvem são aplicados por cima da cópia local; numa tabela que a nuvem
       já tem, o que só existe local é deixado de lado (cópias velhas de outros computadores não voltam a poluir a base);
     · a PRIMEIRA carga (nuvem vazia) só acontece a partir do computador do Bruno — a cópia dele é a base real;
     · mudanças de colegas chegam em tempo real (aviso do Supabase → busca do que mudou) e por sondagem a cada 30 s;
       a tela é redesenhada quando não há formulário aberto;
     · o treino (Aprender fazendo) grava em treino:systaag_* — nunca passa por aqui; sem internet, fila local, sobe ao voltar.
   Mesma tabela da v171 (crm_registros), com as tabelas da base prefixadas "base:". */
(function(){'use strict';
if(window.__v172)return;window.__v172=true;
/* 12/11/2026: no Modo treino (Aprender fazendo) a nuvem fica DESLIGADA — o treino nunca lê a base real da nuvem nem envia nada para ela */
if(window.__TREINO){console.info('v172: modo treino — nuvem desligada');return}
var CFG=window.NUVEM_CONFIG||{url:'',key:''};
if(!CFG.url||!CFG.key){console.warn('v172: nuvem não configurada');return}
if(typeof S==='undefined'||!S||!S.db){console.error('v172: S.db ausente');return}

var TAB='crm_registros', PRE='base:', KEYDB='systaag_erp1z', SEMENTE_DE='bruno.pozzani';
var FILA_KEY='systaag_nuvem_base_fila', META_KEY='systaag_nuvem_base_meta';
var H={'apikey':CFG.key,'Authorization':'Bearer '+CFG.key,'Content-Type':'application/json'};
var CLI=(function(){try{var k='systaag_nuvem_cli',v=localStorage.getItem(k);if(!v){v=Math.random().toString(36).slice(2)+Date.now().toString(36);localStorage.setItem(k,v)}return v}catch(e){return 'x'+Date.now()}})();
var aplicando=false, online=true, ultimo=null, ultimoErro='', pronto=false, desvio=0 /* relógio do servidor − relógio local, ms */;
function quem(){try{return (window.S&&S.user)||localStorage.getItem('systaag_quem')||''}catch(e){return ''}}
function meta(){try{return JSON.parse(localStorage.getItem(META_KEY)||'{}')}catch(e){return {}}}
function setMeta(m){try{localStorage.setItem(META_KEY,JSON.stringify(m))}catch(e){}}
function agoraServidor(){return new Date(Date.now()+desvio).toISOString()}

/* ───── a foto da base: tabela → (id → texto) ───── */
var ANT={};            /* última foto por tabela: {txt: JSON da tabela inteira, map: Map(id→json)} */
function comId(arr){return Array.isArray(arr)&&arr.length>0&&arr.every(function(x){return x&&typeof x==='object'&&x.id!==undefined&&x.id!==null&&x.id!==''})}
/* v196 (21/11/2026): comparação pelo CONTEÚDO, não pela ordem das chaves. A nuvem (jsonb) devolve cada registro com as chaves
   noutra ordem; uma camada que mexe no registro sem mudar nada voltava a ordem antiga — e a v172 achava que TODAS as 918
   negociações tinham mudado e subia-as de novo a cada abertura, em todo computador (medido 21/11: 918 registros por abertura,
   que todos os outros computadores tinham de baixar na abertura seguinte). Agora a mesma coisa em outra ordem = igual. */
function ordenado(x){if(Array.isArray(x))return x.map(ordenado);if(x&&typeof x.toJSON==='function')return ordenado(x.toJSON());if(x&&typeof x==='object'){var o={};Object.keys(x).sort().forEach(function(k){o[k]=ordenado(x[k])});return o}return x}
function canon(x){return JSON.stringify(ordenado(x))}
function mapa(k,v){var m=new Map();if(comId(v)){v.forEach(function(r){m.set(String(r.id),canon(r))})}else if(v!==undefined){m.set(k,canon({v:v}))}return m}
function tabelaDe(k,v){return comId(v)?k:'_k'}
/* compara a base atual com a última foto; devolve registros que mudaram; actualiza a foto */
function comparar(){var out=[];var db=S.db;var vistos={};
  Object.keys(db).forEach(function(k){var v=db[k];var txt;try{txt=JSON.stringify(v)}catch(e){return}if(txt===undefined)return;vistos[k]=1;
    var a=ANT[k];if(a&&a.txt===txt)return;
    var m=mapa(k,v),t=tabelaDe(k,v);
    if(a&&a.t!==t){/* a tabela mudou de forma (lista com ids ↔ objeto): tudo o que estava sobe como apagado e o novo como vivo */a.map.forEach(function(j,id){out.push({tabela:a.t==='_k'?'_k':a.t,id:id,dados:JSON.parse(j),apagado:true})});a=null}
    m.forEach(function(j,id){if(!a||a.map.get(id)!==j)out.push({tabela:t,id:id,dados:JSON.parse(j),apagado:false})});
    if(a)a.map.forEach(function(j,id){if(!m.has(id))out.push({tabela:t,id:id,dados:JSON.parse(j),apagado:true})});
    ANT[k]={txt:txt,map:m,t:t}});
  Object.keys(ANT).forEach(function(k){if(!vistos[k]){ANT[k].map.forEach(function(j,id){out.push({tabela:ANT[k].t,id:id,dados:JSON.parse(j),apagado:true})});delete ANT[k]}});
  return out}
function fotoInicial(){ANT={};Object.keys(S.db).forEach(function(k){var v=S.db[k];var txt;try{txt=JSON.stringify(v)}catch(e){return}if(txt===undefined)return;ANT[k]={txt:txt,map:mapa(k,v),t:tabelaDe(k,v)}})}
function tudoLocal(){var out=[];Object.keys(ANT).forEach(function(k){ANT[k].map.forEach(function(j,id){out.push({tabela:ANT[k].t,id:id,dados:JSON.parse(j),apagado:false})})});return out}

/* ───── fila de saída ───── */
var FILA=null,_tF=0;
function fila(){if(!FILA){try{FILA=JSON.parse(localStorage.getItem(FILA_KEY)||'[]')}catch(e){FILA=[]}}return FILA}
function persiste(){clearTimeout(_tF);_tF=0;try{localStorage.setItem(FILA_KEY,JSON.stringify(FILA||[]))}catch(e){console.error('v172 fila',e)}}
/* a fila vive em memória e é gravada no máximo de 1,5 em 1,5 s (a semente são milhares de registros; reenviar é inofensivo) */
function setFila(f){FILA=f;if(!_tF)_tF=setTimeout(persiste,1500)}
['pagehide','beforeunload'].forEach(function(ev){window.addEventListener(ev,function(){if(_tF)persiste()},{capture:true})});
var seq=0;
/* v197 — TRAVA DE SEGURANÇA 2 (21/11/2026): uma única passada nunca apaga mais de 150 registros da base compartilhada.
   No incidente de 21/11 uma aba apagou milhares de uma vez (produtos, pessoas, atendimentos…). Agora exclusões em massa
   ficam PRESAS neste computador (systaag_nuvem_presos), aparecem num aviso vermelho e não chegam à nuvem. Quem precisa
   mesmo apagar muito (Base › Zona de risco) liga window.__v172ApagarEmMassa=true antes. */
var LIMITE_APAGAR=150;
function trava(regs){var ap=regs.filter(function(r){return r.apagado});if(ap.length<=LIMITE_APAGAR||window.__v172ApagarEmMassa)return regs;
  try{var p=JSON.parse(localStorage.getItem('systaag_nuvem_presos')||'[]');p.push({quando:new Date().toISOString(),n:ap.length,regs:ap.slice(0,5000)});localStorage.setItem('systaag_nuvem_presos',JSON.stringify(p.slice(-5)))}catch(e){}
  console.error('v197: '+ap.length+' exclusões de uma vez — BLOQUEADAS (não foram para a nuvem)');
  try{var d=document.getElementById('v197aviso');if(!d){d=document.createElement('div');d.id='v197aviso';d.style.cssText='position:fixed;left:50%;top:14px;transform:translateX(-50%);z-index:2147483646;background:#b42318;color:#fff;font:600 13px/1.3 system-ui,-apple-system,sans-serif;padding:10px 16px;border-radius:12px;box-shadow:0 8px 24px rgba(0,0,0,.2);max-width:92vw';document.body.appendChild(d)}
    d.textContent='Proteção da base: este computador tentou apagar '+ap.length+' registros de uma vez e foi bloqueado. Nada foi apagado. Avise o Bruno.'}catch(e){}
  return regs.filter(function(r){return !r.apagado})}
function enfileira(regs){regs=trava(regs);if(!regs.length)return;var f=fila(),por=quem();regs.forEach(function(r){r.tabela=PRE+r.tabela;r.atualizado_em=agoraServidor();r.por=por;r.origem=CLI;r._s=++seq;var i=f.findIndex(function(x){return x.tabela===r.tabela&&x.id===r.id});if(i>=0)f[i]=r;else f.push(r)});setFila(f);enviar()}
var enviando=false;
function enviar(){if(enviando)return;var f=fila();if(!f.length){pinta();return}enviando=true;var lote=f.slice(0,150);var corpo=lote.map(function(r){var o={};Object.keys(r).forEach(function(k){if(k!=='_s')o[k]=r[k]});return o});
  fetch(CFG.url+'/rest/v1/'+TAB+'?on_conflict=tabela,id',{method:'POST',headers:Object.assign({'Prefer':'resolution=merge-duplicates,return=minimal'},H),body:JSON.stringify(corpo)})
  .then(function(r){if(!r.ok)return r.text().then(function(t){throw new Error(r.status+' '+t.slice(0,200))});var ids={};lote.forEach(function(l){ids[l.tabela+'|'+l.id+'|'+l._s]=1});var rest=fila().filter(function(x){return !ids[x.tabela+'|'+x.id+'|'+x._s]});setFila(rest);online=true;ultimoErro='';ultimo=new Date();enviando=false;if(rest.length)enviar();else pinta()})
  .catch(function(e){enviando=false;online=false;ultimoErro=String(e.message||e);console.warn('v172 enviar',e);pinta();setTimeout(enviar,15000)})}

/* ───── gancho de saída: a gravação real da base ───── */
(function(){var sp=Storage.prototype,set0=sp.setItem;
  sp.setItem=function(k,v){var r=set0.apply(this,arguments);try{if(this===window.localStorage&&String(k)===KEYDB&&pronto){var d=comparar();if(!aplicando&&d.length)enfileira(d)}}catch(e){console.error('v172 comparar',e)}return r}})();

/* ───── entrada ───── */
function lerNuvem(desde){var out=[],off=0,lim=1000;function pg(){var q=CFG.url+'/rest/v1/'+TAB+'?select=*&tabela=like.'+encodeURIComponent(PRE+'*')+'&order=atualizado_em.asc,tabela.asc,id.asc&offset='+off+'&limit='+lim+(desde?'&atualizado_em=gte.'+encodeURIComponent(desde):'');
  return fetch(q,{headers:H}).then(function(r){if(!r.ok)return r.text().then(function(t){throw new Error(r.status+' '+t.slice(0,200))});var dh=r.headers.get('date');if(dh){var ms=Date.parse(dh);if(ms)desvio=ms-Date.now()}return r.json()}).then(function(j){out=out.concat(j);if(j.length===lim){off+=lim;return pg()}return out})}return pg()}
function aplicar(regs,primeira){if(!regs.length)return 0;var db=S.db,n=0;var tabelasNuvem={};var IDX={};
  regs.forEach(function(r){var t=r.tabela.slice(PRE.length),id=String(r.id),d=r.dados;
    if(t==='_k'){if(r.apagado){if(id in db){delete db[id];n++}}else{var nv=d&&d.v;var txt=canon(nv);if(canon(db[id])!==txt){db[id]=nv;n++}}return}
    tabelasNuvem[t]=tabelasNuvem[t]||{};tabelasNuvem[t][id]=1;
    var arr=db[t];if(!Array.isArray(arr)){if(r.apagado)return;arr=db[t]=[]}
    /* v201 (21/11/2026): índice por tabela (id → posição do PRIMEIRO registro com esse id) no lugar de varrer a tabela
       inteira para cada registro — mesma resposta, mas a conferência de 12.000 registros caiu de ~1,2 s para ~0,1 s */
    var ix=IDX[t];if(!ix||ix.arr!==arr){ix=IDX[t]={arr:arr,m:new Map()};for(var q=0;q<arr.length;q++){var e=arr[q];if(e){var ke=String(e.id);if(!ix.m.has(ke))ix.m.set(ke,q)}}}
    var i=ix.m.has(id)?ix.m.get(id):-1;
    if(r.apagado){if(i>=0){arr.splice(i,1);n++;IDX[t]=null}}else{var j=canon(d);if(i>=0){if(canon(arr[i])!==j){arr[i]=d;n++;if(!d||String(d.id)!==id)IDX[t]=null}}else{arr.push(d);n++;if(d&&String(d.id)===id)ix.m.set(id,arr.length-1);else IDX[t]=null}}});
  if(primeira){/* nuvem é a verdade: numa tabela que a nuvem tem, o que só existe aqui sai */Object.keys(tabelasNuvem).forEach(function(t){var arr=db[t];if(!Array.isArray(arr))return;var antes=arr.length;db[t]=arr.filter(function(x){return x&&tabelasNuvem[t][String(x.id)]});n+=antes-db[t].length})}
  return n}
var _tR=0;
/* v268 (02/12/2026): dado que chega de outro computador NÃO redesenha a tela enquanto a pessoa está digitando num campo (ou mexeu
   na tela há menos de 1,5 s). Antes o redesenho trocava o campo no meio da digitação: o texto digitado sumia, o foco ia para a
   página e as letras seguintes viravam atalhos (ex.: a pessoa ia parar na tela Hoje). Redesenha assim que ela sai do campo/para. */
function digitando(){try{var a=document.activeElement;if(a&&a!==document.body&&(a.isContentEditable||/^(TEXTAREA|SELECT)$/.test(a.tagName)||(a.tagName==='INPUT'&&!/^(button|submit|reset|checkbox|radio|file|range|color|image|hidden)$/i.test(a.type||''))))return true;
  return !!(window.__SINC&&__SINC.quietoHa&&__SINC.quietoHa()<1500)}catch(e){return false}}
function redesenha(){clearTimeout(_tR);_tR=setTimeout(function(){try{var aberto=document.querySelector('.modal.show,.modal[style*="display: block"],dialog[open],#qv');if(aberto){_tR=setTimeout(redesenha,4000);return}
    if(digitando()){_tR=setTimeout(redesenha,1500);return}if(typeof window.render==='function')window.render();var f=document.getElementById('crmFrame');if(f&&f.contentWindow&&f.contentWindow.systaagReload&&f.contentWindow.systaagReady&&f.contentWindow.systaagReady())f.contentWindow.systaagReload()}catch(e){console.error('v172 redesenha',e)}},900)}
var sincronizando=null;
function sincroniza(primeira){if(sincronizando)return sincronizando;var m=meta();var desde=primeira?null:m.desde;if(desde){var d=new Date(Date.parse(desde)-5000);desde=isNaN(d)?null:d.toISOString()}
  sincronizando=lerNuvem(desde).then(function(regs){online=true;ultimoErro='';
    var ult=regs.length?regs[regs.length-1].atualizado_em:null;
    var alheios=regs.filter(function(r){return primeira||r.origem!==CLI});
    var n=0;
    if(primeira&&!regs.length){
      if(quem()===SEMENTE_DE){var tudo=tudoLocal();console.info('v172: nuvem vazia — semeando a Base com '+tudo.length+' registros a partir deste computador ('+SEMENTE_DE+')');enfileira(tudo);m.semeou=new Date().toISOString()}
      else{console.info('v172: nuvem vazia e este não é o computador do Bruno — a Base fica local até a primeira carga');aguardando=true}}
    else if(alheios.length){/* v267: o que mudou aqui e ainda não foi comparado (gravação adiada até a pessoa parar) entra na fila ANTES de aplicar o que veio de fora */
      try{if(pronto&&window.__SINC&&__SINC.recente()){__SINC.descarrega('nuvem');var d0=comparar();if(d0.length)enfileira(d0)}}catch(e){console.error('v267 comparar antes',e)}
      aplicando=true;try{n=aplicar(alheios,primeira)}finally{aplicando=false}
      if(n){try{var grava=function(){if(window.save&&window.save.agora){window.save();window.save.agora()}else if(window.save)window.save()};/* v267: aqui as sincronizações rodam na hora (como antes), para entrarem na foto */if(window.__SINC&&__SINC.semAdiar)__SINC.semAdiar(grava);else grava()}catch(e){console.error('v172 save',e)}fotoInicial();redesenha()}}
    if(primeira)fotoInicial();
    if(ult)m.desde=ult;setMeta(m);ultimo=new Date();pinta();enviar();return n})
  .catch(function(e){online=false;ultimoErro=String(e.message||e);console.warn('v172 sincronizar',e);pinta()}).then(function(x){sincronizando=null;return x});
  return sincronizando}
var aguardando=false;

/* ───── tempo real = aviso; a busca do que mudou é sempre pela sondagem (gte desde) ───── */
var _tN=0;
function aviso(){clearTimeout(_tN);_tN=setTimeout(function(){sincroniza(false)},700)}
function tempoReal(){function liga(){try{var c=window.supabase.createClient(CFG.url,CFG.key);c.channel('base_registros').on('postgres_changes',{event:'*',schema:'public',table:TAB},function(p){var r=p.new;if(!r||!r.tabela||r.tabela.indexOf(PRE)!==0)return;if(r.origem===CLI)return;aviso()}).subscribe(function(st){window.__v172rt=st})}catch(e){console.warn('v172 realtime',e)}}
  if(window.supabase)return liga();var tent=0;var t=setInterval(function(){if(window.supabase){clearInterval(t);liga()}else if(++tent>40)clearInterval(t)},500)}

/* ───── a etiqueta (partilhada com a v171: a mesma pastilha mostra os dois) ───── */
var CHIP=null;
function pinta(){try{if(!CHIP){CHIP=document.createElement('div');CHIP.id='nuvemBaseChip';CHIP.style.cssText='position:fixed;left:50%;transform:translateX(-50%);bottom:10px;z-index:60;font:600 11.5px/1.2 system-ui,-apple-system,sans-serif;padding:6px 11px;border-radius:999px;box-shadow:0 2px 10px rgba(0,0,0,.10);cursor:default;user-select:none;opacity:.92';document.body.appendChild(CHIP)}
  var f=fila().length,h=ultimo?ultimo.toLocaleTimeString('pt-BR',{hour:'2-digit',minute:'2-digit'}):'—';
  /* 18/11/2026 (Bruno): a pastilha verde "Base compartilhada · todos veem o mesmo" era desnecessária — quando está tudo certo, nada aparece; só aparece quando há algo a dizer (sem ligação, aguardando, enviando) */
  CHIP.style.display=(aguardando||!online||f)?'':'none';
  if(aguardando){CHIP.style.background='#fff4e5';CHIP.style.color='#8a4b00';CHIP.textContent='☁ Base: aguardando a primeira carga (computador do Bruno)';CHIP.title=''}
  else if(!online){CHIP.style.background='#fff4e5';CHIP.style.color='#8a4b00';CHIP.textContent='☁ Base sem ligação à nuvem — gravando aqui'+(f?' · '+f+' pendente'+(f>1?'s':''):'');CHIP.title=ultimoErro}
  else if(f){CHIP.style.background='#e8f1ff';CHIP.style.color='#0b4fa3';CHIP.textContent='☁ Base: enviando '+f.toLocaleString('pt-BR')+' registro'+(f>1?'s':'')+'…';CHIP.title=''}
  else{CHIP.style.background='#e6f6ec';CHIP.style.color='#116633';CHIP.textContent='☁ Base compartilhada · todos veem o mesmo · '+h;CHIP.title='Supabase · tempo real: '+(window.__v172rt||'—')}}catch(e){}}
setInterval(pinta,5000);window.addEventListener('online',function(){enviar();sincroniza(false)});

/* ───── arranque: depois de a página abrir (todas as camadas já correram) ───── */
window.NUVEM_BASE={sincronizar:function(){return sincroniza(false)},fila:fila,estado:function(){return {online:online,ultimo:ultimo,fila:fila().length,desde:meta().desde,cli:CLI,erro:ultimoErro,aguardando:aguardando,rt:window.__v172rt}},foto:function(){var n=0;Object.keys(ANT).forEach(function(k){n+=ANT[k].map.size});return n}};
function arranca(){fotoInicial();sincroniza(true).then(function(){pronto=true;window.__v172pronto=true;try{window.dispatchEvent(new Event('v172-pronta'))}catch(e){}/* 12/11/2026 (v180): aviso de que a primeira leitura da nuvem acabou — cargas únicas esperam por ele */ /* só depois da primeira leitura da nuvem é que as gravações locais passam a subir */tempoReal();setInterval(function(){sincroniza(false)},30000)})}
if(document.readyState==='complete')setTimeout(arranca,1500);else window.addEventListener('load',function(){setTimeout(arranca,1500)});
})();
