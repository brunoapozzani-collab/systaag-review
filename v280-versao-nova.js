/* =====================================================================================================
   v280 · VERSÃO NOVA CHEGA SOZINHA (Bruno, 03/12/2026)
   O que aconteceu: no Safari do Bruno a proposta ainda mostrava o cartão grande do black box, que já tinha saído do
   sistema. Causa: uma aba aberta antes da publicação continua com o código antigo até ser recarregada — a porta de
   entrada (loader.html) só confere a versão ao ABRIR, e o atalho de abertura rápida (sw.js) só existe no Chrome.
   O que esta camada faz: a cada 2 minutos, e sempre que a aba volta a ficar visível, pergunta ao servidor qual é a
   versão do sistema (app.html, sem cache). Se mudou, recarrega a página num momento seguro: ninguém digitando, nenhuma
   janela (modal) aberta, nenhum envio pendente para a nuvem. Enquanto não é seguro, mostra uma faixa pequena
   "Versão nova do sistema — atualizar" que a pessoa pode tocar.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v280)return;window.__v280=true;
const assinatura=html=>{const m=String(html||'').match(/src="v\d+[^"]*\?v=[0-9a-f]+"/g);return m?m.sort().join('|'):''};
const minha=assinatura([...document.scripts].map(s=>{const u=s.getAttribute('src')||'';return u?`src="${u.replace(/^.*\//,'')}"`:''}).join(' '));
let nova=false,faixa=null;
function seguro(){
  const a=document.activeElement;if(a&&(/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)||a.isContentEditable))return false;
  if(document.getElementById('np-ov'))return false;
  if([...document.querySelectorAll('.modal,.modal-bg,[role=dialog]')].some(e=>e.offsetParent))return false;
  try{if(window.NUVEM&&NUVEM.estado&&NUVEM.estado().fila>0)return false}catch(e){}
  return true}
function recarrega(){try{location.reload()}catch(e){}}
function mostraFaixa(){if(faixa)return;faixa=document.createElement('div');faixa.id='v280-faixa';
  faixa.innerHTML='Versão nova do sistema <button type="button">atualizar</button>';
  faixa.style.cssText='position:fixed;left:50%;bottom:18px;transform:translateX(-50%);z-index:99999;background:#111827;color:#fff;padding:8px 10px 8px 14px;border-radius:999px;font:600 13px/1.4 system-ui,sans-serif;box-shadow:0 6px 20px rgba(0,0,0,.25)';
  const b=faixa.querySelector('button');b.style.cssText='margin-left:10px;border:0;border-radius:999px;padding:4px 12px;background:#facc15;color:#111827;font-weight:700;cursor:pointer';
  b.onclick=recarrega;document.body.appendChild(faixa)}
async function confere(){
  if(nova){if(seguro())recarrega();return}
  if(!minha)return;
  try{const r=await fetch('app.html?_='+Date.now(),{cache:'no-store'});if(!r.ok)return;const sig=assinatura(await r.text());
    if(sig&&sig!==minha){nova=true;if(seguro())recarrega();else mostraFaixa()}}catch(e){}}
setInterval(confere,120000);
document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible')confere()});
window.addEventListener('focus',confere);
window.addEventListener('hashchange',()=>{if(nova&&seguro())recarrega()});
window.V280={confere,minha:()=>minha};
})();
