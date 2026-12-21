/* =====================================================================================================
   v345d · MOTOR DO ESTOQUE — UM NÚMERO, UMA FUNÇÃO (auditoria completa de 21/12/2026, specs ERP + Estoque)

   O que a auditoria achou (base embutida, depois de a base compartilhada "chegar"):
   1. SEM PROPÓSITO COM DOIS NÚMEROS. A tela Sem propósito e o Painel Geral diziam 404 un. (livres − as que as
      propostas pedem = 441 − 37); o motor canônico (CANON().sobra, que alimenta os outros cartões e as contas por
      inventário) dizia 407. Causa: a v161d passou a somar as BOBINAS de cabo pedidas no "cobre" e no "reservado" de
      cada inventário (SP 31→33, RJ 3→4), mas não refez o sem propósito, que ficou com a conta velha
      (SP 282 em vez de 280, RJ 125 em vez de 124).
      Regra: sem propósito = livre − o que o livre cobre. UMA conta, a mesma no motor e na tela.
      Agora: invDemand(inv).sem_proposito = invDemand(inv).sobra = livre − cobre, depois de todas as camadas
      (SP 280 + RJ 124 = 404 = a tela Sem propósito).
   2. A ÁRVORE DO ESTOQUE NÃO FECHAVA. "Estoque Principal RJ" tem 128 unidades (a carga "Estoque RJ.pdf" de 02/11
      as pôs direto no lugar, sem área) e uma única área cadastrada, "Coworking", com 0. A tabela "ÁREAS DENTRO DE
      ESTOQUE PRINCIPAL RJ" mostrava Coworking 0 e Total 128 — as linhas não somavam o total, sem ponte.
      Regra: um nó da árvore = soma dos filhos + o que está guardado direto nele (nunca um número sem ponte).
      Agora: L.diretos(id) (as unidades guardadas direto num nó que tem filhos) e L.diretosStats(id) (as mesmas
      colunas do nodeStats) são a função única; a tabela de filhos ganha a linha "Sem área definida — direto em
      <lugar>" (ou "Sem lugar" / "Sem prateleira", conforme o nível) e passa a somar o Total.
      Nada é movido de lugar: a unidade continua onde a carga a pôs; a área certa é do Estoque decidir.
   3. O NÚMERO MUDAVA CONFORME A PRIMEIRA TELA ABERTA. A v262 (Bruno, 30/11: "o que o Painel de Controle já diz que
      acabou sai sozinho") só fechava as obras concluídas/canceladas no Painel quando alguém abria Obras & Compras.
      Quem abria o Início ou o Painel Geral antes via 286 propostas em andamento e 3.721,7 un. pedidas; depois de
      abrir Obras & Compras, 271 e 3.421 (13 vendidas → concluída, 1 → perdida, 2 AT em obra → concluída).
      Regra: a Base fica certa antes de qualquer tela; nenhuma tela muda dado ao ser aberta.
      Agora: V262.aplicaMestra() roda quando a base compartilhada chega (evento v172-pronta), uma vez, do mesmo jeito
      (mesma regra, mesmo "antes" guardado, nunca no treino).
   Consignado e patrimônio continuam fora do livre (a classificação é a mesma situacao() do resto do sistema).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345dMotor)return; window.__v345dMotor=true;
if(typeof S==='undefined'||!S||!S.db)return;
const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const H=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');
const N0=v=>(+v||0).toLocaleString('pt-BR');

/* ───── 1 · sem propósito = livre − cobre, no motor canônico ───── */
function ligaSobra(){
  if(typeof invDemand!=='function')return false;
  if(invDemand.__v345d)return true;
  const _id=invDemand;
  const w=function(){const d=_id.apply(this,arguments);
    try{if(d&&typeof d==='object'&&typeof d.livre==='number'&&typeof d.cobre==='number'){
      const sp=Math.max(0,d.livre-d.cobre);d.sem_proposito=sp;d.sobra=sp}}catch(e){console.error('v345d sobra',e)}
    return d};
  Object.keys(_id).forEach(k=>{try{w[k]=_id[k]}catch(e){}});
  w.__v345d=true;w.__v161d=true;
  try{invDemand=w}catch(e){}
  try{window.invDemand=w}catch(e){}
  return true}

/* ───── 2 · a árvore fecha: soma dos filhos + o que está direto no nó ───── */
const kidsDe=id=>T(()=>L.kids(id),[])||[];
function diretos(id){if(!id||!kidsDe(id).length)return [];
  return T(()=>nodeUnits(id),[]).filter(u=>u&&u.loc_id===id)}
function diretosStats(id){const us=diretos(id);const rm=T(()=>reservaMap(),undefined);
  const s={total:us.length,livre:0,alocado:0,nao_venda:0,units:us};
  us.forEach(u=>{const k=T(()=>situacao(u,rm),'');
    if(k==='livre'||k==='reservado'||k==='sem_proposito')s.livre++;
    else if(k==='alocado')s.alocado++;
    else s.nao_venda++});
  return s}
function ligaArvore(){
  if(typeof L!=='object'||!L||typeof L.kids!=='function')return false;
  L.diretos=diretos;L.diretosStats=diretosStats;
  const f=SCREENS&&SCREENS.lugar;if(typeof f!=='function')return false;if(f.__v345d)return true;
  const NOMES={1:'Sem lugar definido',2:'Sem área definida',3:'Sem prateleira definida'};
  const g=function(){let h=f.apply(this,arguments);
    try{if(typeof h!=='string')return h;
      const i=h.indexOf(' DENTRO DE ');if(i<0)return h;
      const t=h.indexOf('<tr><td class="sub">Total</td>',i);if(t<0)return h;
      const fimT=h.indexOf('</tr>',t);const totalRow=h.slice(t,fimT);
      const keys=[];let node=null;totalRow.replace(/S\.lugarSit=\{node:'([^']+)',k:'([^']+)'\}/g,(m,n,k)=>{node=n;keys.push(k);return m});
      if(!node)return h;
      const us=diretos(node);if(!us.length)return h;
      const nd=T(()=>L.get(node),null)||{};
      const cnt={};us.forEach(u=>{const k=T(()=>window.__sitKey(u),u.estado);cnt[k]=(cnt[k]||0)+1});
      const nome=(NOMES[nd.nivel]||'Sem endereço definido')+' — direto em '+H(nd.nome||'');
      const row=`<tr class="v345d-direto" title="Unidades guardadas direto neste ${nd.nivel===1?'inventário':nd.nivel===2?'lugar':'nó'}, sem ${nd.nivel===1?'lugar':nd.nivel===2?'área':'prateleira'} cadastrada. Elas entram no Total; o endereço completo é do Estoque decidir."><td><b>${nome}</b><div class="sub" style="font-size:11px">endereço incompleto · entra no total</div></td>${keys.map(k=>`<td>${cnt[k]?N0(cnt[k]):'<span class="sub">—</span>'}</td>`).join('')}<td><b>${N0(us.length)}</b></td></tr>`;
      h=h.slice(0,t)+row+h.slice(t)}catch(e){console.error('v345d árvore',e)}
    return h};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__v345d=true;SCREENS.lugar=g;return true}

/* ───── 3 · o fechamento automático do Painel de Controle roda quando a base chega, não quando alguém abre Obras & Compras ───── */
function mestraJa(){T(()=>{if(window.V262&&typeof V262.aplicaMestra==='function'&&window.__v172pronto)V262.aplicaMestra()})}
if(window.__v172pronto)setTimeout(mestraJa,600);
window.addEventListener('v172-pronta',()=>setTimeout(mestraJa,600));
document.addEventListener('v172-pronta',()=>setTimeout(mestraJa,600));

let n=0;const liga=()=>{const a=ligaSobra(),b=ligaArvore();if((a&&b)||++n>80){clearInterval(iv)}};
const iv=setInterval(liga,250);liga();
window.V345D={diretos,diretosStats};
})();
