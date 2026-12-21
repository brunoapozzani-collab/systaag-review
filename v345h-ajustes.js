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
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345hAjustes)return;window.__v345hAjustes=true;
const s=document.createElement('style');s.id='v345h-css';
s.textContent='.btn-apple[onclick^="V148."]{background:#a85000!important;border-color:#a85000!important;color:#fff!important}#main .btn-soft.danger{color:#a3192a!important}';
(document.head||document.documentElement).appendChild(s);
const SUBS=[{id:'subPrg0',etapa:'Programação',nome:'Programação ON/OFF'},{id:'subPrg1',etapa:'Programação',nome:'Programação AV'}];
function garante(){try{if(typeof S==='undefined'||!S.db||!Array.isArray(S.db.subetapas))return;let mudou=false;
  SUBS.forEach(x=>{if(!S.db.subetapas.some(s=>s&&s.nome===x.nome)){if(typeof put==='function')put('subetapas',Object.assign({},x));else S.db.subetapas.push(Object.assign({},x));mudou=true}});
  if(mudou&&typeof save==='function')save()}catch(e){}}
garante();window.addEventListener('v172-pronta',garante);document.addEventListener('v172-pronta',garante);let i=0;const iv=setInterval(()=>{garante();if(++i>20)clearInterval(iv)},1500);
})();
