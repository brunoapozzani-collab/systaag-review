/* =====================================================================================================
   v922 · A MARGEM DO FINANCEIRO É A DA PROPOSTA (30/11/2026 · o v242 do protótipo, por cima desta cópia)
   Bruno (29/11): “it needs to be exactly like the excel (proposta)”.
   1 · O custo de uma venda no Financeiro NÃO tem mais os 2% de “frete” estimado (FN.propPlano: frete = 0).
       Frete de verdade entra como despesa lançada na obra.
   2 · O “custo previsto” de uma venda (v916: a coluna Custo previsto / Lucro previsto / Margem da lista de Obras e o
       “Lucro previsto (na venda)” do Geral) passa a ser o custo do RESUMO da proposta — equipamentos + mão de obra +
       impostos + RT + bonificação, a mesma conta do cartão de margem do Comercial (M.resumo). Assim
       contratado − custo previsto = Margem TAAG da proposta, centavo por centavo.
       Vale para a proposta que tem a lista de itens. Proposta só com o arquivo (equipamento + mão de obra, sem itens)
       ou sem lista continua como no v916 — não há impostos/RT para somar sem inventar.
       (para voltar à conta do v916: V922.custoComoExcel=false)
   3 · O nome dos 4,5% é BONIFICAÇÃO em toda tela (não “incentivo” nem “comissão do vendedor”). Só os rótulos do
       sistema mudam, por uma lista fechada de frases — nenhum texto digitado ou vindo da planilha é trocado.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v922)return;window.__v922=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const V=window.V922={custoComoExcel:true};

/* ───────── 1 · sem frete estimado no custo da venda ───────── */
T_(()=>{if(typeof FN!=='object'||typeof FN.propPlano!=='function'||FN.propPlano.__v922)return;
  const _pp=FN.propPlano;
  const g=function(p){const pl=_pp.apply(FN,arguments);
    try{if(pl&&typeof pl==='object'){const f=+pl.frete||0;if(f){pl.custo=(+pl.custo||0)-f;pl.frete=0}}}catch(e){}
    return pl};
  Object.keys(_pp).forEach(k=>{try{g[k]=_pp[k]}catch(e){}});g.__v922=1;FN.propPlano=g});

/* ───────── 2 · custo previsto = custo do Resumo da proposta (quando ela tem a lista de itens) ───────── */
const temItens=p=>(p&&p.blocos||[]).some(b=>(b.itens||[]).length);
V.resumo=p=>{if(!p||!temItens(p)||typeof M!=='object'||typeof M.resumo!=='function')return null;
  const R=T_(()=>M.resumo(p),null);if(!R||!(+R.tot>0)||typeof R.margem!=='number'||!isFinite(R.margem))return null;return R};
V.custoResumo=p=>{const R=V.resumo(p);return R?r2(R.tot-R.margem):null};
function ligaCusto(){const K=window.V916;if(!K||typeof K.custoProposta!=='function')return false;if(K.custoProposta.__v922)return true;
  const _c=K.custoProposta;
  const g=function(p){if(V.custoComoExcel){const c=T_(()=>V.custoResumo(p),null);if(c!=null)return c}return _c.apply(this,arguments)};
  g.__v922=1;g.__v916=_c;K.custoProposta=g;return true}
if(!ligaCusto()){let n=0;const t=setInterval(()=>{if(ligaCusto()||++n>40)clearInterval(t)},250)}
/* a régua da lista de Obras diz de onde vem o custo previsto */
T_(()=>{const f=typeof SCREENS==='object'&&SCREENS.fobras;if(typeof f!=='function'||f.__v922)return;
  const g=function(arg){const h=f.apply(this,arguments);if(arg||typeof h!=='string'||!V.custoComoExcel)return h;
    return h.replace('<b>Custo previsto</b> = custo da própria proposta (só comparação)','<b>Custo previsto</b> = o custo do Resumo da proposta: equipamentos + mão de obra + impostos + RT + bonificação — o mesmo do Comercial (proposta sem a lista de itens: só equipamento + mão de obra do arquivo)')
            .replace('<b>Lucro real</b> = contratado − custo real.','<b>Lucro previsto</b> = a Margem TAAG da proposta · <b>Lucro real</b> = contratado − custo real.')};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__v922=1;SCREENS.fobras=g});

/* ───────── 3 · o nome é Bonificação (lista fechada de rótulos do sistema) ───────── */
const TROCAS=[
 [/Incentivo \(bonificação\)/g,'Bonificação'],
 [/([−·+,]) incentivo (\d)/g,'$1 bonificação $2'],
 [/miscelâneas: incentivo/g,'miscelâneas: bonificação'],
 [/\(1 − incentivo −/g,'(1 − bonificação −'],
 [/RT − incentivo/g,'RT − bonificação'],
 [/base do incentivo/g,'base da bonificação extra'],
 [/↳ incentivo:/g,'↳ bonificação extra:'],
 [/^(\s*)Incentivo ativo(\s*)$/,'$1Bonificação extra ativa$2'],
 [/^(\s*)sem incentivo(\s*)$/,'$1sem bonificação extra$2'],
 [/^(\s*)Incentivo(\s*)$/,'$1Bonificação$2'],
 [/Comissão (?:do )?vendedor(?! padrão)/g,'Bonificação'],
 [/Frete \(% da venda\)(?! —)/g,'Frete (% da venda) — sem uso desde 29/11/2026'],
 [/Financeiro \(DRE\), custo da proposta/g,'Nenhuma tela: o custo da proposta segue o Resumo do Excel, sem frete estimado']
];
const pode=v=>v&&v.length>=8&&(v.indexOf('ncentivo')>=0||v.indexOf('vendedor')>=0||v.indexOf('Frete (%')>=0||v.indexOf('custo da proposta')>=0);
function troca(v){let x=v;for(const [re,para] of TROCAS){re.lastIndex=0;x=x.replace(re,para)}return x}
V.troca=troca;
const FORA={SCRIPT:1,STYLE:1,TEXTAREA:1,CODE:1,PRE:1,NOSCRIPT:1,INPUT:1,OPTION:0};
function texto(n){const v=n.nodeValue;if(!pode(v))return;const p=n.parentNode;if(!p||FORA[p.nodeName]||(p.closest&&p.closest('[contenteditable]')))return;const x=troca(v);if(x!==v)n.nodeValue=x}
function attrs(e){if(!e.getAttribute)return;const t=e.getAttribute('title');if(pode(t)){const x=troca(t);if(x!==t)e.setAttribute('title',x)}}
function varre(root){if(!root)return;if(root.nodeType===3){texto(root);return}if(root.nodeType!==1||FORA[root.nodeName])return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);let n;const l=[];while((n=w.nextNode()))l.push(n);l.forEach(texto);
  attrs(root);if(root.querySelectorAll)root.querySelectorAll('[title]').forEach(attrs)}
function liga(){T_(()=>{varre(document.body);
  new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')texto(m.target);else m.addedNodes.forEach(varre)}})
    .observe(document.body,{childList:true,subtree:true,characterData:true})})}
(function espera(){if(document.body)liga();else setTimeout(espera,30)})();
})();
