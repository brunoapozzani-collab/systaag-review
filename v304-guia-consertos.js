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
  /* 8. (achados dirigindo o link ao vivo, 14/12 à noite)
        CRM, passo 4: o passo dava por feito ao ver QUALQUER botão com data-i="1" — sem a data da próxima ação o formulário não salva,
        mas o guia já pedia “Não aplicar”, que não estava na tela. Agora só conta a interação salva ou a pergunta de verdade.
        Pós-venda, “Ajustar horários”: se a janela da ordem de serviço fechar, o guia mostra o que abrir (antes: “não achei”). */
  caps.forEach(function(k){(k.passos||[]).forEach(function(p){
    if(p.id==='c1p15')p.pronto="((window.CRM_T||{}).interacoes||[]).length>0||[].slice.call((((document.getElementById('crmFrame')||{}).contentDocument)||document).querySelectorAll('button.btn[data-i]')).some(function(b){return /N[aã]o aplicar/i.test(b.textContent||'')})";
    var OS={alvo:{css:'#main [onclick^="COP.pos.osModal("]',texto:'',frame:null},diz:'Antes, abra a ordem de serviço: clique no cartão dela.'};
    if(p.id==='c6p21'&&!p.alt)p.alt=[OS];
    if(p.id==='c6p22'&&!p.alt)p.alt=[{alvo:{css:'button[onclick*="COP.pos.horarios("]',texto:'Ajustar horários',frame:null},diz:'Antes, clique em “Ajustar horários”.'},OS]})});
  /* 9. Comercial, passos 1 a 3: desde 14/12 (v305) o Pipeline é uma TABELA — não há mais colunas nem cartões. O clique continua o mesmo
        lugar (o nome do cliente abre a ficha), mas o texto ainda falava em “coluna” e “cartão”. */
  caps.forEach(function(k){(k.passos||[]).forEach(function(p){if(!/^c1p(19|20|21)$/.test(p.id))return;
    ['faca','menu','porque'].forEach(function(f){if(typeof p[f]!=='string')return;
      p[f]=p[f].replace('No Pipeline, coluna “Desenvolver proposta”: clique no cartão “','No Pipeline, na tabela, clique no nome “')
        .replace('No painel do cartão “','Na ficha de “').replace('No mesmo painel do cartão “','Na mesma ficha de “')
        .replace('› cartão “','› “')
        .replace('O cartão passa sozinho para a coluna “Proposta desenvolvida”.','Na tabela, a Etapa passa sozinha para “Proposta desenvolvida”.')});
    if(p.id==='c1p19')p.alvo={css:'#v305-tbl .v305-nome, main .card.rowlink[onclick^="S.deal="]',texto:'Cliente Exemplo — Residência São Paulo',frame:null}})});
  return true}
if(!aplica()){var n=0,t=setInterval(function(){if(aplica()||++n>80)clearInterval(t)},300)}
})();
