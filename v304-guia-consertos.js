/* =====================================================================================================
   v304 · APRENDER FAZENDO — CONSERTOS DE 14/12/2026 (Bruno: “o treinamento tem um monte de coisa errada… não consigo seguir”)
   O que foi achado dirigindo o guia passo a passo, do jeito que uma pessoa faz, e onde cada conserto mora:
   1. O treino não ficava vazio no link publicado (cópia inteira da base real)      → v148-treino.js
   2. “Novo Fornecedor” (e as outras fichas da Base) abriam perguntas soltas, não o formulário → index.html (prompt|ask)
   3. CRM Focal: passos com dois cliques num só e o nome com parênteses              → v295-guia-focal.js
   4. “Me mostre onde” apontava para qualquer coisa com a mesma palavra              → v124-guia.js
   5. Esta camada: os passos de LOGIN do capítulo Cadastros conferem a PESSOA e o perfil, não a grafia do login —
      a lista de técnicos é a da base real (fica no treino como estrutura) e o login nasce do nome que estiver lá.
   Só dados do guia (window.GUIA_CAPS); tudo acontece no Modo treino.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v304g)return;window.__v304g=true;
function aplica(){var caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  var c=caps.find(function(x){return (x.passos||[]).some(function(p){return p.id==='cAp06'})});if(!c)return false;if(c.__v304)return true;c.__v304=true;
  c.passos.forEach(function(p){if(!/^cAp(06|07|08|09|10c|11c|12c)$/.test(p.id)||typeof p.pronto!=='string')return;
    p.pronto=p.pronto.replace(/u\.login==="[^"]+"&&/,'')});
  /* 6. Comercial, passo 4: o nome da proposta pedia “·” e “—”, que não existem no teclado; quem digitava (em vez de copiar) nunca
        passava, porque o passo só contava com o nome idêntico. Agora o nome é digitável e o passo conta com o que os capítulos
        seguintes usam: o nome começar por PROP-DEMO-001. */
  caps.forEach(function(k){(k.passos||[]).forEach(function(p){if(p.id!=='c1p22')return;
    p.faca='Na linha da proposta (└ proposta, sob a obra do CEX), troque o nome para “PROP-DEMO-001 - Cliente Exemplo” e saia do campo (Tab).';
    p.digite=[{campo:'Nome da proposta',valor:'PROP-DEMO-001 - Cliente Exemplo'}];
    p.pronto="/^PROP-DEMO-001(\\b|$)/.test(String((((S.db.propostas||[]).find(x=>x.sigla==='CEX'&&x.estado!=='cancelada'))||{}).nome||'').trim())"})});
  /* 7. Estoque & Compras, passo 10: o cartão “A comprar — crie a cotação do que falta” saiu de Obras & Compras em 30/11 (v262) e mora
        em Estoque › Cotações. O passo ainda mandava procurá-lo na tela antiga — não havia o que clicar. */
  caps.forEach(function(k){(k.passos||[]).forEach(function(p){if(p.id!=='c3p12'&&p.id!=='c7p11')return;   /* o mesmo cartão, nos dois capítulos (Estoque & Compras e Ret/Troc) */
    p.tela='#/cotacoes';p.menu='Estoque › Cotações';
    p.faca='No menu do Estoque, abra “Cotações”. No cartão “A comprar — crie a cotação do que falta”, '+(p.id==='c7p11'?'na linha da Obra 1001, ':'')+'clique em “Criar cotação do que falta”.';
    p.alvo={css:'#fi_falta button[onclick^="FI.cotar("]',texto:'Criar cotação do que falta',frame:null}})});
  return true}
if(!aplica()){var n=0,t=setInterval(function(){if(aplica()||++n>80)clearInterval(t)},300)}
})();
