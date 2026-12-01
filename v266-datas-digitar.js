/* =====================================================================================================
   v266 · DIGITAR DATA NO JEITO DO BRASIL (Bruno, 01/12/2026 — visto no Chrome dele, capítulo Projetos)
   A v240 mostra todo campo de data como dd/mm/aaaa, mas quem digitava ainda escrevia nas casas escondidas do navegador —
   e num Chrome em inglês essas casas são MÊS/DIA/ANO. Resultado real: digitar 01 12 2026 no portão do anteprojeto gravou
   “0002-01-12” (12 de janeiro do ano 2): mês e dia trocados e a data salva já no 1º dígito do ano, porque o campo grava a cada
   mudança. Valia para todo campo de data do sistema.
   Agora, em todo campo de data (type=date):
   · os números digitados entram na ordem DIA, MÊS, ANO — a mesma que a tela mostra — em qualquer idioma do navegador;
   · enquanto se digita, o campo mostra o que já foi digitado (ex.: 01/12/2__) e NADA é gravado;
   · só com os 8 números e uma data de verdade (ano entre 1900 e 2100) o valor entra e o campo avisa a tela (grava);
   · Backspace apaga o último número; sair do campo com a data pela metade descarta o que foi digitado;
   · o calendário (clique no campo) continua funcionando como antes;
   · rede de segurança: qualquer mudança com ano abaixo de 1900 é barrada antes de chegar à tela.
   Não muda nada do que já está gravado nem o formato guardado (aaaa-mm-dd).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v266d)return;window.__v266d=true;

const ehData=t=>!!t&&t.nodeName==='INPUT'&&t.type==='date'&&!t.disabled&&!t.readOnly;
const BUF=new WeakMap();
const mascara=d=>{const s=(d+'________').slice(0,8);return s.slice(0,2)+'/'+s.slice(2,4)+'/'+s.slice(4)};
function mostra(el,d){if(d){el.setAttribute('data-dig',mascara(d));el.classList.add('v266dig')}else{el.removeAttribute('data-dig');el.classList.remove('v266dig')}}
function valida(d){const dd=+d.slice(0,2),mm=+d.slice(2,4),aa=+d.slice(4,8);if(aa<1900||aa>2100||mm<1||mm>12||dd<1)return null;
  const x=new Date(Date.UTC(aa,mm-1,dd));if(x.getUTCMonth()!==mm-1||x.getUTCDate()!==dd)return null;
  return String(aa)+'-'+String(mm).padStart(2,'0')+'-'+String(dd).padStart(2,'0')}
function grava(el,iso){el.value=iso;el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))}

function liga(){
  const st=document.createElement('style');st.id='v266-datas';
  st.textContent='input.v266dig[type=date]::before{content:attr(data-dig)!important;opacity:1!important;letter-spacing:.02em}';
  (document.head||document.documentElement).appendChild(st);

  document.addEventListener('keydown',e=>{const el=e.target;if(!ehData(el)||e.ctrlKey||e.metaKey||e.altKey)return;
    const k=e.key;let d=BUF.get(el)||'';
    if(/^[0-9]$/.test(k)){e.preventDefault();e.stopPropagation();if(d.length>=8)d='';d+=k;BUF.set(el,d);mostra(el,d);
      if(d.length===8){const iso=valida(d);BUF.delete(el);mostra(el,'');
        if(iso)grava(el,iso);else{try{toast('Data inválida: '+mascara(d)+' — digite dia, mês e ano (ex.: 01122026).',true)}catch(x){}}}
      return}
    if(k==='Backspace'||k==='Delete'){e.preventDefault();e.stopPropagation();if(d){d=d.slice(0,-1);BUF.set(el,d);mostra(el,d)}
      else if(el.value&&k==='Delete'){/* Delete num campo cheio: limpa (como “limpe para reabrir” pede) */grava(el,'')}
      else if(el.value&&k==='Backspace'){grava(el,'')}
      return}
    if(k==='/'||k==='-'||k==='.'||k==='ArrowLeft'||k==='ArrowRight'||k==='ArrowUp'||k==='ArrowDown'){e.preventDefault();e.stopPropagation()}
  },true);

  /* sair do campo com a data pela metade: descarta */
  document.addEventListener('focusout',e=>{const el=e.target;if(el&&el.nodeName==='INPUT'&&BUF.has(el)){BUF.delete(el);mostra(el,'')}},true);

  /* rede de segurança: mudança com ano < 1900 (data pela metade vinda do navegador) não chega à tela */
  const barra=e=>{const el=e.target;if(!el||el.nodeName!=='INPUT'||el.type!=='date'||!el.value)return;const y=+String(el.value).slice(0,4);
    if(y<1900){e.stopImmediatePropagation();e.stopPropagation()}};
  document.addEventListener('change',barra,true);document.addEventListener('input',barra,true);
}
(function espera(){if(document.body)liga();else setTimeout(espera,30)})();
})();
