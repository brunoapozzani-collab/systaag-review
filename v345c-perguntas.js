/* =====================================================================================================
   v345c · AS PERGUNTAS DO NEGÓCIO TÊM RESPOSTA — e cada tela no menu do seu departamento (auditoria 21/12/2026)

   O que a auditoria achou (camadas 21 e 24 do prototype-audit, base main 2ffe73a):
   1. HISTÓRICO DA SÉRIE QUEBRADO (camada 21: "onde está a série X e por onde passou" e "qual compra trouxe esta peça"
      falhavam). Em 06/11 o endereço #/dbhistorico passou a ser o "Histórico do cliente" (v162). Mas a tela
      Base › Produtos › Histórico do produto e a página da unidade ("ver junto das outras séries") continuaram mandando
      cada série para #/dbhistorico/<unidade> — e quem clicava numa série caía nas 936 anotações de clientes, sem a
      história da peça. Regra: um endereço com uma unidade abre a história DAQUELA unidade (a mesma tela de sempre:
      Base › Produtos › Histórico do produto, com a série escolhida — de onde veio: pedido, NF, fornecedor; por onde
      passou; onde está agora). Sem unidade, #/dbhistorico continua sendo o Histórico do cliente (v162 intacto).
      O menu da Base acende "Produtos" (não "Clientes") quando é a história de uma série.
   2. SHOWROOM SEM RESPOSTA (camada 21: "onde estão as peças de showroom"). O cartão "Onde estão as peças de showroom"
      só listava unidades no estado 'showroom' — e desde 03/11 (Bruno: "a planilha manda", v141.6) a peça À VENDA
      exposta no Focal / TAAG Showroom conta como LIVRE. Resultado: "Nenhuma peça travada como showroom" com 771
      peças fisicamente nos dois showrooms. Agora o cartão mostra, para cada showroom, quantas peças estão lá e em que
      situação (as mesmas contas da tela do lugar: __sitKey + nodeUnits), com a ponte (total = soma das situações) e
      cada número abrindo o lugar já filtrado naquela situação.
   3. SEIS TELAS COM O MENU ERRADO (camada 24: cadastros, alemvendido, fccomp, fcpolitica, fcfora, fcfalhas
      mostravam o menu antigo da Base com 26 links em vez do menu de 20). Elas não tinham departamento: herdavam o
      último aberto. Agora: cadastros → Base (é só um atalho para a Base); alemvendido → Estoque (Painel Geral ›
      Enviado além do vendido); fccomp, fcpolitica, fcfora, fcfalhas → Financeiro (movimentos da DRE, política de
      obra, dinheiro fora da regra, recusas). Cada uma ganha o menu único do seu departamento.

   4. #/COMPRAS PINTAVA UMA TELA VAZIA (camada 21: "Aprovadas, A receber e Pedidos dizem o mesmo número?" falhava).
      O endereço antigo #/compras devolvia '' e só mudava o endereço para #/fornecedores/compras — quem lia a tela
      nesse meio-tempo via nada. Agora #/compras desenha na hora a mesma tela (a mesma função, Fornecedores ›
      Histórico de compras) e só corrige o endereço, sem segunda pintura.

   Uma fonte: a história de uma série é sempre u.hist (lida por __bioTimeline); a situação de uma peça é sempre
   __sitKey(u); as peças de um lugar são sempre nodeUnits(lugar). Nada aqui grava dado.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345cPerguntas)return;window.__v345cPerguntas=true;
if(typeof S==='undefined'||!S||!S.db||typeof SCREENS!=='object')return;
const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N0=v=>(+v||0).toLocaleString('pt-BR');
const argDe=()=>T(()=>decodeURIComponent((location.hash.split('/')[2]||'').split('?')[0]),'');
const ehUnidade=id=>!!(id&&T(()=>get('unidades',id),null));

/* ───────── 1. #/dbhistorico/<unidade> = a história daquela série ───────── */
T(()=>{const _cli=SCREENS.dbhistorico;if(typeof _cli!=='function'||_cli.__v345c)return;
  const f=function(arg){const id=arg||argDe();
    if(ehUnidade(id)&&typeof SCREENS.dbprodutos==='function')return SCREENS.dbprodutos('historico'); /* lê a unidade do endereço */
    return _cli.apply(this,arguments)};
  f.__v345c=1;SCREENS.dbhistorico=f});
/* menu: a história de uma série é Base › Produtos, não Clientes */
T(()=>{if(!window.BN||typeof BN.pinta!=='function'||BN.pinta.__v345c)return;const _p=BN.pinta;
  const g=function(){const k=T(()=>route().k,'');const de=BN.DE&&BN.DE.dbhistorico;const serie=k==='dbhistorico'&&ehUnidade(argDe());
    if(serie&&BN.DE)BN.DE.dbhistorico='bprodutos';
    try{return _p.apply(this,arguments)}finally{if(serie&&BN.DE)BN.DE.dbhistorico=de}};
  g.__v345c=1;BN.pinta=g});

/* ───────── 1b. #/compras abre o histórico de compras de uma vez (sem tela vazia no meio) ───────── */
T(()=>{const f=SCREENS.fornecedores;if(typeof f!=='function'||(SCREENS.compras&&SCREENS.compras.__v345c))return;
  const g=function(){const h=SCREENS.fornecedores('compras');T(()=>history.replaceState(null,'','#/fornecedores/compras'));return h};
  g.__v345c=1;SCREENS.compras=g;
  if(window.BN&&BN.DE&&!BN.DE.compras)BN.DE.compras='bfornecedores'});

/* ───────── 2. onde estão as peças de showroom (todas, não só as travadas) ───────── */
const SITL={livre:'Livre (à venda, em exposição)',exposto:'Em exposição (não à venda)',consignado:'Consignado (de terceiro)',patrimonio:'Patrimônio (da empresa)',showroom:'Travada como showroom',separado:'Na separação',montagem:'Em montagem',kit:'Em kit',conferencia:'Em conferência',backup:'Backup',assistencia:'Em assistência',manutencao:'Em manutenção',travado:'Travado'};
const ORD=['livre','exposto','consignado','patrimonio','showroom'];
function showrooms(){return (S.db.locais||[]).filter(l=>l.nivel===2&&!l.inativo&&/^(Focal|TAAG Showroom)$/.test(l.nome))}
function pecasNo(loc){const us=T(()=>nodeUnits(loc.id),null);if(Array.isArray(us))return us;
  return (S.db.unidades||[]).filter(u=>u.estado!=='baixado'&&T(()=>bucketOf(u),'')!=='cliente'&&u.loc_id&&T(()=>L.path(u.loc_id).some(x=>x.id===loc.id),false))}
window.V345C=Object.assign(window.V345C||{},{showrooms,pecasNo,
  abrir(locId,k){const p=T(()=>L.path(locId),[]);if(!p.length)return;S.lugarSit=k?{node:locId,k}:null;location.hash=T(()=>__lugarHref(p),'#/lugar/SP')}});
function bloco(){const ls=showrooms();if(!ls.length)return '';let tot=0;
  const linhas=ls.map(l=>{const us=pecasNo(l);tot+=us.length;const c={};us.forEach(u=>{const k=T(()=>__sitKey(u),u.estado)||'?';c[k]=(c[k]||0)+1});
    const ks=[...ORD.filter(k=>c[k]),...Object.keys(c).filter(k=>!ORD.includes(k))];
    const inv=T(()=>(L.path(l.id)[0]||{}).nome,'');
    const partes=ks.map(k=>`<a href="#" onclick="event.preventDefault();V345C.abrir('${E(l.id)}','${E(k)}')">${E(SITL[k]||k)} <b>${N0(c[k])}</b></a>`);
    return `<div class="mb-2" style="font-size:13px"><a href="#" onclick="event.preventDefault();V345C.abrir('${E(l.id)}','')"><b>${E(l.nome)}</b></a> <span class="sub">${E(inv)}</span> · <a href="#" onclick="event.preventDefault();V345C.abrir('${E(l.id)}','')"><b>${N0(us.length)}</b> peça(s)</a>${ks.length?` <span class="sub">=</span> ${partes.join(' <span class="sub">+</span> ')}`:' <span class="sub">— vazio</span>'}</div>`}).join('');
  return `<div class="mt-3 pt-2" style="border-top:1px solid rgba(0,0,0,.08)"><div class="sub mb-2" style="font-size:11px;letter-spacing:.06em;font-weight:700">O QUE ESTÁ EXPOSTO EM CADA SHOWROOM · ${N0(tot)} PEÇA(S)</div>${linhas}
   <div class="sub" style="font-size:12px">Na loja Focal a peça exposta está à venda e conta como <b>Livre</b>. No TAAG Showroom ela está <b>em exposição</b> e não é vendida. Toque num número para abrir o lugar já filtrado.</div></div>`}
T(()=>{const _so=window.__showroomOnde;if(_so&&_so.__v345c)return;
  const w=function(k){const r=_so?_so.apply(this,arguments):undefined;
    T(()=>{if(k!=='travado'||S.trTab!=='showroom')return;const m=document.getElementById('main');if(!m||m.querySelector('[data-v345c-show]'))return;
      const card=[...m.querySelectorAll('.card')].find(c=>/ONDE ESTÃO AS PEÇAS DE SHOWROOM/i.test(c.innerText||''));const h=bloco();if(!h)return;
      if(card)card.insertAdjacentHTML('beforeend',`<div data-v345c-show="1">${h}</div>`)});
    return r};
  w.__v345c=1;window.__showroomOnde=w});

/* ───────── 3. cada tela no menu único do seu departamento ───────── */
const DEP={cadastros:'bd',alemvendido:'est',fccomp:'fin',fcpolitica:'fin',fcfora:'fin',fcfalhas:'fin'};
const poe=()=>{Object.entries(DEP).forEach(([k,d])=>{if(typeof SEC_OF==='object'&&!SEC_OF[k])SEC_OF[k]=d;if(typeof OWNER==='object')OWNER[k]=d})};
T(poe);
/* o mapa de departamentos é refeito do menu em alguns momentos (C.installNav): repõe antes de cada pintura do menu */
T(()=>{const _rn=window.renderNav;if(typeof _rn!=='function'||_rn.__v345c)return;const g=function(){T(poe);return _rn.apply(this,arguments)};
  Object.keys(_rn).forEach(x=>{g[x]=_rn[x]});g.__v345c=1;window.renderNav=g});
T(()=>{if(typeof render==='function')render()});
})();
