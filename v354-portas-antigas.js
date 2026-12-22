/* =====================================================================================================
   v354 · PORTAS ANTIGAS QUE CAÍAM NO LUGAR ERRADO + DECIMAL NA PROPOSTA (auditoria completa, 21/12/2026)
   1. Três endereços antigos da Base ainda estão em links do sistema (ex.: o resultado da Busca para um cliente leva a
      #/dados/clientes) e caíam em Base › Locais, que não tem nada a ver:
        #/dados/clientes → Base › Clientes · Obras · Propostas   (#/dbclientes)
        #/dados/produtos → Base › Produtos                        (#/dbprodutos)
        #/dados/pessoas  → Base › Pessoas                         (#/dbpessoas)
      (as outras portas antigas — listas, categorias, marcas, fornecedores, rastreio, usuarios — já levavam ao lugar certo.)
   2. Obras & Compras › Proposta escrevia "3.5 itens vendidos = 0 no cliente + 0 separado + 3.5 pendente" quando a
      proposta tem item por medida (3,5 bobinas). Regra do Bruno (15/09): número no formato brasileiro — 3,5.
   Só navegação/apresentação: nenhum dado muda.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v354portas)return;window.__v354portas=true;
const MAPA={clientes:'#/dbclientes',produtos:'#/dbprodutos',pessoas:'#/dbpessoas'};
function desvia(){try{const m=(location.hash||'').match(/^#\/dados\/([a-z]+)(?:\/(.*))?$/);if(!m||!MAPA[m[1]])return false;
  history.replaceState(null,'',MAPA[m[1]]+(m[2]?'/'+m[2]:''));return true}catch(e){return false}}
/* a tela "dados" é quem mandava para Locais: ela é embrulhada por fora e devolve a porta certa antes */
function ligaDados(){if(typeof SCREENS==='undefined'||typeof SCREENS.dados!=='function')return false;if(SCREENS.dados.__v354)return true;
  const antes=SCREENS.dados;const nova=function(arg){const k=String(arg||'').split('/')[0];if(MAPA[k]&&desvia()){const sc=SCREENS[MAPA[k].slice(2)];return typeof sc==='function'?sc.call(this):''}return antes.apply(this,arguments)};
  Object.keys(antes).forEach(k=>{try{nova[k]=antes[k]}catch(e){}});nova.__v354=true;SCREENS.dados=nova;return true}
/* 3.5 → 3,5 nas frases e células da proposta (decimal inglês de 1–2 casas; milhar pt-BR tem 3 casas e não é tocado) */
const BR=t=>t.replace(/(^|[\s(=+>])(\d+)\.(\d{1,2})(?![\d.,])/g,'$1$2,$3');
function liga(){if(typeof SCREENS==='undefined'||typeof SCREENS.ocprop!=='function')return false;if(SCREENS.ocprop.__v354)return true;
  const antes=SCREENS.ocprop;const nova=function(){const h=antes.apply(this,arguments);if(typeof h!=='string')return h;
    return h.replace(/>([^<]+)</g,(a,txt)=>/\d\.\d/.test(txt)?'>'+BR(txt)+'<':a)};
  Object.keys(antes).forEach(k=>{try{nova[k]=antes[k]}catch(e){}});nova.__v354=true;SCREENS.ocprop=nova;return true}
/* as células da tabela também (algumas são preenchidas depois do desenho) */
function celulas(){if(!/^#\/(ocprop\/|cep\/|obrascompras)/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  m.querySelectorAll('td').forEach(td=>{if(!/\d\.\d/.test(td.textContent))return;const w=document.createTreeWalker(td,NodeFilter.SHOW_TEXT);let n;while((n=w.nextNode())){const v=BR(n.nodeValue);if(v!==n.nodeValue)n.nodeValue=v}})}
try{new MutationObserver(()=>celulas()).observe(document.body,{childList:true,subtree:true})}catch(e){}
liga();ligaDados();setInterval(()=>{liga();ligaDados()},1000);
})();
