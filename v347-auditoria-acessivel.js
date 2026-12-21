/* v347 · AUDITORIA COMPLETA 21/12/2026 — o que a auditoria achou e já se conserta aqui (Bruno: "faça a auditoria completa")
   Camada 27 (acessibilidade, WCAG 2.2 AA):
     · contraste: textos cinza-claro com opacidade sobre fundo claro (cabeçalho "realizado" do Fluxo de caixa, botões
       ciano com texto cinza…) ficam com a cor mínima legível — 4,5:1;
     · Pós-venda › Carteira: os nomes das obras na tabela eram alvos de 15 px de altura (o dedo erra) — agora 24 px.
   Só CSS: nenhuma tela muda de lugar, nenhum número muda. */
(function(){
'use strict';
if(window.__v347acess)return;window.__v347acess=true;
const css=`
#fs_fluxo thead th[style*="opacity"]{opacity:1!important;color:#565e66!important}
#main table a[href^="#/obras/"]{display:inline-block;min-height:24px;line-height:24px}
#main .btn-soft[style*="13, 202, 240"],#main .btn-soft[style*="#0dcaf0"]{color:#000!important}
`;
const s=document.createElement('style');s.id="v347-acess";s.textContent=css;
(document.head||document.documentElement).appendChild(s);
})();
