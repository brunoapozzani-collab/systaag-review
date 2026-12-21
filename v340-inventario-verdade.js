/* =====================================================================================================
   v340 · INVENTÁRIO — A VERDADE DE CADA UNIDADE (Bruno, 21/12/2026: "why do I have a bunch of serials for insumo?
   why do I say 4 livre and 64 total? … go through everything and fix every single problem")

   O que a auditoria achou (base real + treino):
   1. SÉRIE INVENTADA. A entrada (A.darEntrada, desde a 1ª versão) criava, para CADA peça, uma série falsa
      "<ID DO PRODUTO>-<6 dígitos aleatórios>" (ex.: P11-206315) — e o recebimento por quantidade (A.receberPedido)
      mantinha essa série. Os importadores de planilha fizeram o mesmo com "-INV001…" quando a planilha não tinha
      série. Na base real: 477 das 893 unidades do inventário (53 %) tinham série inventada. Regra do Bruno (06/11):
      série que não existe NÃO se inventa — fica "—" e, se o produto é rastreado por série, "série a confirmar".
   2. "INSUMO" COMO SITUAÇÃO. Reposição de insumo fazia a peça nascer com estado 'insumo' — um estado que o resto do
      sistema aboliu (vira livre + marca insumo). Nenhuma linha da tabela "O que temos" sabia contar 'insumo':
      a peça entrava no TOTAL do lugar mas em NENHUMA situação (Livre 4 · Total 64 = 60 peças sumidas).
   3. TABELA QUE NÃO FECHA. A tabela por situação não tinha regra para unidade à venda em estado travado
      desconhecido → contava no total e em nenhuma linha. Agora toda unidade cai numa linha, e se a soma das
      linhas não bater com o Total a tela diz quais peças e por quê (nunca mais um número que não fecha).
   4. RESTO DO PROTÓTIPO DE DEMONSTRAÇÃO. Mínimos de reposição de demonstração (Patch cord 60, Cabo CAT6 500 m,
      Switch 5, Backbox 10) ainda estavam nos parâmetros: foram eles que fizeram o treino "comprar" 60 patch cords.
      Saem. Produtos de demonstração que nenhum registro real usa vão para a Lixeira (restaurável).

   Desfazer: cada unidade corrigida guarda a série antiga em serie_antes_v340 + linha no histórico;
   window.V340.desfaz() devolve tudo. Os mínimos antigos ficam em S.db._v340.minimos_antes.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v340inventarioVerdade)return;window.__v340inventarioVerdade=true;
if(typeof S==='undefined'||!S||!S.db)return;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const hoje=()=>T_(()=>today(),new Date().toISOString().slice(0,10));
const prod=id=>T_(()=>get('produtos',id),null)||(S.db.produtos||[]).find(p=>p.id===id)||null;
const dentro=u=>u&&u.estado!=='baixado'&&u.estado!=='entregue'&&u.fora!=='cliente';
const SEMSERIE='—';

/* uma série é INVENTADA quando é o padrão do sistema, nunca algo que alguém leu na peça */
function inventada(u){const s=String(u.serie||'').trim();if(!s||s===SEMSERIE)return false;
  const pid=String(u.produto_id||'').toUpperCase().replace(/[^A-Z0-9]/g,'');
  const s2=s.toUpperCase();
  if(/-INV\d{2,4}$/.test(s2))return true;                                  /* importadores: C1273-INV001, PKE5K81-INV002, P3-102-INV001 */
  if(pid&&new RegExp('^'+pid+'-\\d{5,6}$').test(s2.replace(/[^A-Z0-9-]/g,'')))return true; /* entrada: P11-206315 */
  return false}

function corrigeUnidade(u,motivo){let mudou=false;
  if(u.estado==='insumo'){u.estado='livre';u.insumo=true;mudou=true;
    (u.hist=u.hist||[]).push({em:hoje(),por:'v340',tipo:'ajuste',titulo:'Situação corrigida: "insumo" → Livre (insumo é a finalidade da peça, não uma situação; antes ela não aparecia em nenhuma linha do estoque)'})}
  if(dentro(u)&&inventada(u)){const p=prod(u.produto_id)||{};const porSerie=p.rastreio==='serial';
    u.serie_antes_v340=u.serie;u.serie=SEMSERIE;if(porSerie)u.serie_a_confirmar=true;mudou=true;
    (u.hist=u.hist||[]).push({em:hoje(),por:'v340',tipo:'ajuste',titulo:`Série "${u.serie_antes_v340}" era inventada pelo sistema (${motivo}) e foi retirada`+(porSerie?' — série a confirmar na peça':' — produto controlado por '+(p.rastreio||'quantidade')+', não tem série')})}
  if(mudou)T_(()=>{u.atualizadoEm=new Date().toISOString()});
  return mudou}

/* produtos e mínimos do protótipo de demonstração (seed original, p1…p16) */
const DEMO_MIN={p11:60,p9:500,p12:5,p14:10,p4:6};
const DEMO_PROD={p1:'SIG-L8',p2:'SIG-RSI',p3:'HUB16',p4:'Keypad KP6 preto',p5:'Sopra Nº2',p6:'Uniti Atom',p7:'Host Pro',p8:'Módulo dimmer 4 canais',p9:'Cabo CAT6 (m)',p10:'Cabo caixa acústica 2x2,5 (m)',p11:'Patch cord CAT6 1,5 m',p12:'Switch 24p PoE',p13:'Rack 32U',p14:'Backbox IW',p15:'Projetor 4K laser',p16:'Tela tensionada 120"'};
function limpaMinimosDemo(){const m=T_(()=>S.db.params.minimos,null);if(!m)return 0;let n=0;const antes={};
  Object.keys(m).forEach(pid=>{if(DEMO_MIN[pid]!==undefined&&+m[pid]===DEMO_MIN[pid]){antes[pid]=m[pid];delete m[pid];n++}});
  if(n){S.db._v340=S.db._v340||{};S.db._v340.minimos_antes=Object.assign(S.db._v340.minimos_antes||{},antes)}return n}
function usado(pid){const s='"'+pid+'"';
  for(const t of ['unidades','itens','pedidos','kits','propostas','entradas','saidas']){if((S.db[t]||[]).some(r=>r&&(r.produto_id===pid||JSON.stringify(r).indexOf(s)>=0)))return true}return false}
function demoParaLixeira(){if(window.__TREINO)return [];const feitos=[];
  if(!(window.V155&&V155.pode&&T_(()=>V155.pode(),false)))return feitos; /* só quem pode excluir (Gestor) — senão espera o próximo */
  Object.keys(DEMO_PROD).forEach(pid=>{const p=(S.db.produtos||[]).find(x=>x.id===pid);if(!p)return;
    if(String(p.nome||'').indexOf(DEMO_PROD[pid].slice(0,8))<0)return; /* o id foi reaproveitado por um produto real — não mexe */
    if(usado(pid))return;
    try{V155.mover(V155.plano('produtos',pid));feitos.push(pid)}catch(e){console.warn('v340 lixeira',pid,e&&e.message)}});
  return feitos}

function corrige(onde){try{
    /* nunca mexer na cópia embutida antes da base compartilhada chegar: corrige só a base real (ou o treino, que não sincroniza) */
    if(!window.__TREINO&&(typeof window.__v172==='undefined'||!window.__v172pronto))return null;
    let n=0,ins=0,ser=0;
    (S.db.unidades||[]).forEach(u=>{const a=u.estado==='insumo',b=dentro(u)&&inventada(u);if(corrigeUnidade(u,onde||'abertura')){n++;if(a)ins++;if(b)ser++}});
    const mn=limpaMinimosDemo();const lx=demoParaLixeira();
    if(n||mn||lx.length){S.db._v340=Object.assign(S.db._v340||{},{em:hoje(),unidades:((S.db._v340||{}).unidades||0)+n,insumo:((S.db._v340||{}).insumo||0)+ins,series:((S.db._v340||{}).series||0)+ser,lixeira:[...new Set([...(((S.db._v340||{}).lixeira)||[]),...lx])]});
      T_(()=>log('unidades','v340',`Inventário: ${ser} séries inventadas retiradas · ${ins} peças "insumo" → livre · ${mn} mínimos de demonstração removidos · ${lx.length} produtos de demonstração na Lixeira`));
      T_(()=>save());T_(()=>{if(['estoque','epainel','lugar','entradas','sit','reposicao'].includes(route().k))renderMain()})}
    return {n,ins,ser,mn,lx}}catch(e){console.error('v340 corrige',e);return null}}

function desfaz(){let n=0;(S.db.unidades||[]).forEach(u=>{if(u.serie_antes_v340!==undefined){u.serie=u.serie_antes_v340;delete u.serie_antes_v340;delete u.serie_a_confirmar;n++}});
  const m=T_(()=>S.db._v340.minimos_antes,null);if(m)Object.assign(S.db.params.minimos=S.db.params.minimos||{},m);T_(()=>save());return n}

/* ---- a partir de agora: nenhuma entrada cria série inventada nem estado 'insumo' ---- */
function envolve(nome){const f=A&&A[nome];if(typeof f!=='function'||f.__v340)return;
  const g=function(){const antes=new Set((S.db.unidades||[]).map(u=>u.id));const r=f.apply(this,arguments);
    try{(S.db.unidades||[]).filter(u=>!antes.has(u.id)).forEach(u=>corrigeUnidade(u,'entrada '+hoje()));T_(()=>save())}catch(e){console.error('v340 entrada',e)}return r};
  g.__v340=true;A[nome]=g}
/* receberPedido chama darEntrada e depois grava a série digitada: corrige DEPOIS das duas */
T_(()=>envolve('darEntrada'));T_(()=>envolve('receberPedido'));

/* ---- toda unidade do inventário cai numa linha da tabela "O que temos" ---- */
if(typeof situacao==='function'&&!situacao.__v340){const _s=situacao;
  const s2=function(u,rm){const k=_s(u,rm);if(k)return k;
    if(u&&u.estado==='insumo'&&u.natureza!=='consignado'&&u.natureza!=='patrimonio')return 'livre';
    return 'empresa'}; /* à venda mas parada (showroom, backup, assistência, manutenção): "Não à venda · da empresa" */
  s2.__v340=true;try{situacao=s2}catch(e){}}

/* ---- a tela prova que fecha: se a soma das linhas ≠ total, diz quais peças ---- */
const _est=SCREENS.estoque;if(typeof _est==='function'&&!_est.__v340){
  SCREENS.estoque=function(){let h=_est.apply(this,arguments);try{const a=nodeStats(null);const soma=(a.livre||0)+(a.alocado||0)+(a.terceiro||0)+(a.empresa||0)+(a.conferencia||0);
      if(typeof h==='string'&&soma!==a.total){const fora=(a.units||[]).filter(u=>!['livre','reservado','sem_proposito','alocado','terceiro','empresa','conferencia'].includes(situacao(u)));
        h=h.replace('O QUE TEMOS · EM QUE SITUAÇÃO',`<span style="color:#dc3545;font-weight:700"><i class="bi bi-exclamation-triangle-fill"></i> As linhas somam ${soma} mas o total é ${a.total}: ${fora.length} peça(s) sem situação — ${fora.slice(0,5).map(u=>__H((prod(u.produto_id)||{}).nome||u.id)+' ('+__H(u.estado)+')').join(', ')}</span><br>O QUE TEMOS · EM QUE SITUAÇÃO`)}}catch(e){}
    return h};SCREENS.estoque.__v340=true}

window.V340={corrige,desfaz,inventada};
document.addEventListener('DOMContentLoaded',()=>setTimeout(()=>corrige('abertura'),0));setTimeout(()=>corrige('abertura'),1500);
/* a base compartilhada chega depois — corrige de novo quando ela termina de chegar */
window.addEventListener('v172-pronta',()=>setTimeout(()=>corrige('base compartilhada'),400));document.addEventListener('v172-pronta',()=>setTimeout(()=>corrige('base compartilhada'),400));
})();
