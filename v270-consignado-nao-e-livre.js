/* v270 · CONSIGNADO E PATRIMÔNIO NUNCA SÃO "LIVRE PARA VENDER" (Bruno, 01/12/2026)
   "Patrimonial and consignado are products that cannot be sold." Na reunião, o Painel Geral listou como "Livre" à venda
   unidades consignadas (ex.: 6× 1000 ICA6 no Focal). Causa: em 25/11 a carga da planilha do Focal (v230) marcou a
   natureza "consignado" corretamente, mas trocou o ESTADO dessas unidades para "livre" — e 22 telas (e a conta de
   demanda das propostas, Q.compute) leem "livre" pelo estado. Resultado: 352 unidades de terceiro contadas como
   estoque livre e até usadas para "cobrir" propostas vendidas (os 103 do cartão A COMPRAR).
   Correção: (1) bucketOf olha a natureza (index.html); (2) v230 não faz mais consignado → livre; (3) esta camada põe o
   estado certo nas unidades da Base: consignado → "consignado", patrimônio → "patrimonio" — só as que estão livres e
   sem proposta. Idempotente: roda a cada abertura e só grava se achar alguma errada. Guarda o "antes" em _v270_undo.
   Nunca roda no Modo treino nem na cópia somente-leitura. */
(function(){
'use strict';
if(window.__v270)return;window.__v270=true;
const treino=()=>{try{return !!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1'}catch(e){return false}};
const ALVO={consignado:'consignado',patrimonio:'patrimonio'};
const erradas=()=>((typeof S!=='undefined'&&S.db&&S.db.unidades)||[]).filter(u=>ALVO[u.natureza]&&['livre','separado','montagem','kit'].indexOf(u.estado)>=0&&!u.proposta_id);
function aplica(){try{
  if(treino()||typeof S==='undefined'||!S.db||!Array.isArray(S.db.unidades)||!S.db.unidades.length)return;
  if(window.NUVEM_CONFIG&&window.NUVEM_CONFIG.somenteLeitura)return;
  const L=erradas();if(!L.length)return;
  const hoje=new Date().toISOString().slice(0,10);const undo=[];const por={consignado:0,patrimonio:0};
  L.forEach(u=>{const novo=ALVO[u.natureza];undo.push({id:u.id,estado:u.estado});
    (u.hist=u.hist||[]).push({em:hoje,por:'v270',tipo:'ajuste',titulo:'Situação: '+u.estado+' → '+novo+' ('+(u.natureza==='consignado'?'consignado é de terceiro':'patrimônio é da empresa')+' — não está à venda)',de:u.estado,para:novo});
    u.estado=novo;por[u.natureza]++});
  const ant=S.db._v270_undo&&Array.isArray(S.db._v270_undo.lista)?S.db._v270_undo.lista:[];
  S.db._v270_undo={em:new Date().toISOString(),lista:ant.concat(undo)};
  S.db._v270={em:new Date().toISOString(),consignado:por.consignado,patrimonio:por.patrimonio};
  try{log('unidades','v270','Consignado/patrimônio fora do "livre": '+por.consignado+' consignada(s) → consignado, '+por.patrimonio+' patrimônio → patrimônio')}catch(e){}
  try{save()}catch(e){console.error('v270 save',e)}
  console.info('v270: corrigidas',por);
  try{renderMain()}catch(e){}
}catch(e){console.error('v270',e)}}
window.V270={erradas,aplica};
/* v274 · GUARDA na gravação (auditoria 02/12): 23 lugares do código ainda decidem "livre" só pelo estado (candidatos da Separação,
   "X em estoque" ao montar proposta, Baixas, transferência…). Em vez de mexer nos 23, a regra fica na porta de entrada:
   nenhuma gravação deixa consignado/patrimônio como livre/separado/montagem/kit — vale para put() e para save(). */
const ESTADO_NV={consignado:'consignado',patrimonio:'patrimonio'};const ABERTO=['livre','separado','montagem','kit'];
function corrige(u){if(!u||!ESTADO_NV[u.natureza]||ABERTO.indexOf(u.estado)<0||u.proposta_id)return false;const novo=ESTADO_NV[u.natureza];
  (u.hist=u.hist||[]).push({em:new Date().toISOString().slice(0,10),por:'v274',tipo:'ajuste',titulo:'Situação: '+u.estado+' → '+novo+' (não está à venda)',de:u.estado,para:novo});u.estado=novo;return true}
(function liga(n){const p0=window.put,s0=window.save;if(typeof p0!=='function'||typeof s0!=='function'){if(n<60)setTimeout(()=>liga(n+1),500);return}
  if(!p0.__v274){const P=function(t,row){if(t==='unidades')try{corrige(row)}catch(e){}return p0.apply(this,arguments)};P.__v274=true;window.put=P}
  if(!s0.__v274){const G=function(){try{if(typeof S!=='undefined'&&S.db&&Array.isArray(S.db.unidades))S.db.unidades.forEach(corrige)}catch(e){}return s0.apply(this,arguments)};G.__v274=true;window.save=G}})(0);
window.V274={corrige};

/* v272 · a porta do cartão ESTOQUE VENDÁVEL abre SÓ as vendáveis (272 un.), nunca o Estoque inteiro com consignado.
   Outra camada reescrevia o clique para location.hash='#/estoque' e o painel listava os 416 produtos do estoque todo.
   Escuta em window (fase de captura) para vir antes das portas genéricas. */
window.addEventListener('click',function(ev){try{
  if(ev.button||!/^#\/epainel/.test(location.hash||''))return;
  const t=ev.target;if(!t||!t.closest)return;const m=document.getElementById('main');if(!m||!m.contains(t))return;
  const card=t.closest('.card');if(!card||!/^ESTOQUE VENDÁVEL/i.test((card.innerText||'').trim()))return;
  if(!window.V156||typeof V156.estoque!=='function')return;
  ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation();V156.estoque('vendavel');
  /* a lista de produtos do Estoque é montada SÓ com as unidades vendáveis: a Qtd de cada linha soma 272, sem consignado */
  setTimeout(function(){try{S.estCat=null;S.estSit='vendavel';renderMain()}catch(e){}},250);
}catch(e){console.error('v272 porta vendável',e)}},true);
(function liga(n){const f0=window.__fMatch;if(typeof f0!=='function'){if(n<60)setTimeout(()=>liga(n+1),500);return}if(f0.__v272)return;
  const W=function(u,f){if(f==='vendavel'){let s='';try{s=situacao(u)}catch(e){}return ['livre','reservado','sem_proposito','alocado'].indexOf(s)>=0&&u.natureza!=='consignado'&&u.natureza!=='patrimonio'}return f0.apply(this,arguments)};W.__v272=true;window.__fMatch=W})(0);

if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url){setTimeout(aplica,2500)}
else if(window.__v172pronto)setTimeout(aplica,800);
else window.addEventListener('v172-pronta',()=>setTimeout(aplica,800),{once:true});
})();
