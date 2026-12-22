/* =====================================================================================================
   v345h · AJUSTES FINAIS DA AUDITORIA (21/12/2026)
   Camada 27 (acessibilidade), segunda rodada da auditoria completa: 1 elemento ainda abaixo de WCAG AA —
   o botão laranja do Modo treino ("Entrar e abrir o guia" / "Sair do treino"), texto branco sobre #c45e00 = 4,24:1
   (mínimo 4,5:1 para texto de 13,5px). Agora os botões do treino usam o laranja mais escuro #a85000 (5,51:1).
   Só a cor desses botões muda; nada de regra ou número. Idem o botão vermelho "btn-soft danger" (Base › Filiais): #a3192a.

   Camada 6 (entidades, ERP): 254 obras têm no checklist as etapas "Programação ON/OFF" e "Programação AV" (vindas do
   Painel de Controle pelo v161 — ET_MAP), mas a lista de subetapas da Base (17) não tinha nenhuma de Programação.
   Uma etapa fora do cadastro não liga categoria → subetapa no Estoque nem aparece na Base. Agora as duas entram na
   Base › subetapas (etapa "Programação"), uma vez, se faltarem — mesma forma das outras ({id, etapa, nome}).
   22/12/2026 (rodada e): números-porta com 24px de área de toque (camada 27), seletores do Pipeline dentro da
   célula (camada 15) e número em dinheiro nunca quebrado em duas linhas no celular (camada 15).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345hAjustes)return;window.__v345hAjustes=true;
const s=document.createElement('style');s.id='v345h-css';
s.textContent='.btn-apple[onclick^="V148."]{background:#a85000!important;border-color:#a85000!important;color:#fff!important}#main .btn-soft.danger{color:#a3192a!important}'+
  /* 22/12: número inteiro numa linha mesmo quando a tela pede quebra (vx-tile b, ponte do Início no celular) */
  '.v345n{white-space:nowrap!important}'+
  /* 22/12: seletores Etapa/Chance do Pipeline cabem na própria célula (width:100% + padding passava da coluna e encostava no vizinho) */
  '.v305-cell{box-sizing:border-box!important}'+
  /* as colunas Etapa e Chance ganham a largura da opção mais longa (v345a mantém min-width:max-content para não cortar o texto) */
  '#v305-tbl thead th:nth-child(3){width:244px!important}#v305-tbl thead th:nth-child(4){width:104px!important}'+
  /* 22/12: número-porta (v345b) com área de toque de 24px (WCAG 2.2 · 2.5.8) */
  '.v345b-porta{display:inline-block;min-height:24px;min-width:24px}'+
  /* 22/12: botões contornados cinza (Bootstrap #6c757d = 4,4:1 sobre o fundo #f6f8fb) com AA */
  '#main .btn-outline-secondary:not(:hover):not(.active){color:#5a6169!important}';
(document.head||document.documentElement).appendChild(s);
const SUBS=[{id:'subPrg0',etapa:'Programação',nome:'Programação ON/OFF'},{id:'subPrg1',etapa:'Programação',nome:'Programação AV'}];
function garante(){try{if(typeof S==='undefined'||!S.db||!Array.isArray(S.db.subetapas))return;let mudou=false;
  SUBS.forEach(x=>{if(!S.db.subetapas.some(s=>s&&s.nome===x.nome)){if(typeof put==='function')put('subetapas',Object.assign({},x));else S.db.subetapas.push(Object.assign({},x));mudou=true}});
  if(mudou&&typeof save==='function')save()}catch(e){}}
garante();window.addEventListener('v172-pronta',garante);document.addEventListener('v172-pronta',garante);let i=0;const iv=setInterval(()=>{garante();if(++i>20)clearInterval(iv)},1500);
})();
