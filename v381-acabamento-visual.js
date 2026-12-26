/* =====================================================================================================
   v381 · ACABAMENTO DO VISUAL NOVO (Bruno, 26/12/2026: "we are talking about redesign (style), making it look pretty")
   Só aparência. Nenhum número, nenhuma conta, nenhum dado.
   §1 Menu do lado e trilho na mesma cor do resto (o CRM fica como está, até o Bruno olhar)
   §2 Tela vazia desenhada em vez de tabela oca   §3 Nova proposta com ícones   §4 Restos das telas antigas
   ===================================================================================================== */
(function(){'use strict';
if(window.__acabamentoVisual)return;window.__acabamentoVisual=true;
if(typeof SCREENS!=='object'||!window.NV)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const H=document.documentElement;
const ICO={'Sistema completo':'house-door','Proposta de projeto':'rulers','Projeto + cabeamento':'bezier2','Cabeamento':'plug','Upgrade':'arrow-up-circle','Proposta adicional':'plus-circle','Acústica':'soundwave','Venda Focal (loja)':'bag','Atendimento / TAAG Care':'tools'};
const AZUL=/rgb\(2, 83, 203\)|rgb\(0, 98, 196\)|#0253cb|#0062c4/i;
function acaba(){
  const crm=/^\s*CRM\s*$/.test(T(()=>document.querySelector('#rail .on').textContent.replace(/[^\p{L}\s]/gu,''),''));
  if(crm)delete H.dataset.nvm;else H.dataset.nvm='1';
  if(crm)return;
  document.querySelectorAll('#subnav a.on,#rail .on').forEach(a=>{if(a.style.getPropertyPriority('color'))a.style.removeProperty('color')});
  const main=document.getElementById('main');if(!main||!H.dataset.nv)return;
  main.querySelectorAll('a,button,u').forEach(a=>{if(AZUL.test(a.style.color)&&a.style.getPropertyPriority('color'))a.style.removeProperty('color')});
  /* §2 */
  main.querySelectorAll('table').forEach(t=>{const b=t.tBodies[0];if(!b)return;const rs=[...b.rows].filter(x=>[...x.cells].some(k=>k.tagName!=='TH')),c=rs.length===1&&rs[0].cells.length===1?rs[0].cells[0]:null;t.classList.toggle('nv-vz',!!(c&&/^\s*(nada|nenhum)/i.test(c.textContent)))});
  /* o aviso de prospecção vem depois do título, não antes */
  const p=main.firstElementChild,h=p&&p.nextElementSibling;if(p&&h&&/em prospecção/.test(p.textContent)&&!p.querySelector('h1')&&h.querySelector('h1'))h.after(p);
  /* Saídas: o título primeiro, os gráficos no fim */
  if(T(()=>route().k,'')==='saidas'&&p&&p.classList.contains('row')&&!p.querySelector('h1'))main.append(p);
  main.querySelectorAll('.nv-meta .sub,.tabs button,.d-flex>button').forEach(e=>{const t=e.firstChild;if(t&&t.nodeType===3&&/^\s*\p{Extended_Pictographic}/u.test(t.data))t.data=t.data.replace(/^\s*\p{Extended_Pictographic}\uFE0F?\s*/u,'')});
  /* §3 */
  main.querySelectorAll('.np button.tipo').forEach(b=>{const s=b.firstElementChild,n=T(()=>b.querySelector('b').textContent.trim(),'');if(s&&s.tagName==='SPAN'&&ICO[n]&&!s.querySelector('i')){s.className='nv-ic';s.removeAttribute('style');s.innerHTML=`<i class="bi bi-${ICO[n]}" aria-hidden="true"></i>`}});
}
T(()=>{const f=window.renderMain;const w=function(){const r=f.apply(this,arguments);T(acaba);setTimeout(()=>T(acaba),300);clearTimeout(NV.t2);NV.t2=setTimeout(()=>T(acaba),1150);return r};Object.assign(w,f);window.renderMain=w});
window.addEventListener('hashchange',()=>setTimeout(()=>T(acaba),360));
const M='html[data-nv] #main',S='html[data-nvm] #subnav',D='[data-theme=dark]';
const css=document.createElement('style');css.textContent=`
/* §1 */
${S}{padding:18px 12px}${S} h6{padding:0 12px;margin:2px 0 12px;font-size:17px;font-weight:600;letter-spacing:-.01em;text-transform:none;opacity:1;color:#1c1c28}
${S} h6:not(:first-child){font-size:13px;color:#6b6b7b;margin:16px 0 6px}html${D}[data-nvm] #subnav h6:not(:first-child){color:#a5a5b4}
${S} a,${S} a *{white-space:normal!important}${S} a{max-width:100%;overflow-wrap:break-word;line-height:1.3;border:0!important;border-radius:20px;padding:9px 14px;margin:1px 0;font-size:14.5px;color:#4b4b5a}${S} a:hover{background:#f1f2fb;color:#1c1c28}
${S} a.on{background:#eceeff!important;color:#3a4bd6!important;font-weight:600}${S} a.on i{color:inherit}
${S} button{background:none!important;border-radius:20px;text-transform:none!important;letter-spacing:0!important;font-size:13px!important;font-weight:600;color:#6b6b7b}${S} button:hover{background:#f1f2fb!important}
html[data-nvm] #rail .on{background:#5266eb!important;color:#fff!important;border-color:transparent!important;box-shadow:none!important}html[data-nvm] #rail .on *{color:#fff!important}
html${D}[data-nvm] #subnav h6{color:#ededf3}html${D}[data-nvm] #subnav a{color:#b9b9c6}html${D}[data-nvm] #subnav a:hover,html${D}[data-nvm] #subnav button:hover{background:rgba(255,255,255,.07)!important;color:#ededf3}html${D}[data-nvm] #subnav a.on{background:rgba(82,102,235,.28)!important;color:#c5ccff!important}html${D}[data-nvm] #subnav button{color:#a5a5b4}
/* §2 */
${M} table.nv-vz{position:relative}${M} table.nv-vz :is(thead,tr:not(:has(td))){position:absolute;top:0;left:0;width:100%;height:1px;overflow:hidden;clip-path:inset(50%)}${M} table.nv-vz tbody td{text-align:center!important;padding:52px 20px!important;border:0;font-size:16px!important;color:var(--nvm)!important}
${M} table.nv-vz tbody td::before{content:"\\F26A";font-family:bootstrap-icons;display:grid;place-items:center;width:56px;height:56px;margin:0 auto 14px;border-radius:50%;background:var(--nvl);color:var(--nvt);font-size:24px}
/* §3 */
${M} .np-hero{background:#171721!important;border-radius:16px;padding:clamp(24px,3vw,36px)!important;background-image:radial-gradient(480px 380px at 92% 0,rgba(82,102,235,.4),transparent 70%)!important}${M} .np-hero .np-eb{display:none}${M} .np-hero h1{color:#ededf3;font-weight:600;font-size:clamp(26px,3vw,40px);letter-spacing:-.02em}
${M} .np .ccard{background:var(--card,#fff);border-color:var(--nvb)}${M} .np .tipo{background:var(--card,#fff);border-radius:14px;border:1px solid var(--nvb);padding:20px;transition:border-color .15s,background .15s}${M} .np .tipo:hover,${M} .np .tipo.on{border-color:var(--nv);background:var(--nvl)}
${M} .nv-ic{display:grid;place-items:center;width:44px;height:44px;border-radius:12px;background:var(--nvl);color:var(--nvt);font-size:21px;margin-bottom:10px}
html${D}[data-nvm] #main .np .ccard:has(>.tipos){background:#1b1b26!important;border-color:#2c2c3b}
html${D}[data-nvm] #main .np .tipos .tipo{background:#22222f!important;border-color:#34344a;color:#ededf3!important}html${D}[data-nvm] #main .np .tipos .tipo b{color:#ededf3!important}html${D}[data-nvm] #main .np .tipos .tipo :not(b):not(i):not(.nv-ic){color:#b4b4c4!important}
html${D}[data-nvm] #main .np .tipos .tipo:is(:hover,.on){border-color:#8f9bff;background:#2a2a3d!important}
${M} .np~* h1,${M} .np .np-hero~* h1{display:none}
/* §4 */
${M} .card[style*="rgba(220,53,69,.1)"]{flex-direction:row;align-items:center;gap:12px;flex-wrap:wrap;background:var(--card,#fff)!important;padding:14px 18px!important;font-size:15px!important;border-radius:16px}
${M} .card[style*="rgba(220,53,69,.1)"]>i{display:grid;place-items:center;width:34px;height:34px;border-radius:50%;background:rgba(220,53,69,.12);margin:0!important}${M} .card[style*="rgba(220,53,69,.1)"]>a{margin:0 0 0 auto!important;color:var(--nvt)!important}
${M} .chip:is([style*="#212529"],[style*="rgb(33, 37, 41)"]){background:none!important;border:0;color:var(--nvm)!important;padding:0;font-size:13px;white-space:normal;flex-basis:100%;text-align:left}
${M} :is(h5,h6).text-primary{color:var(--nvi,inherit)!important;font-weight:600}${M} :is(h5,h6).text-primary>i{display:none}
${M} .card+.row{margin-top:16px}
${M} .card>div[style*="rgba(127,127,127"]{background:none!important}${M} .card>div[style*="rgba(127,127,127"] b>i{color:var(--nvt)}
${M} div[style*="var(--apple)"][style*="width"]{background:var(--nv)!important}
${M} .btn-dark,${M} .btn-outline-secondary,${M} .btn-outline-dark{border:0;border-radius:20px;padding:7px 16px;font-size:14px;font-weight:500}${M} .btn-dark{background:var(--nvl);color:var(--nvt);font-weight:600}${M} :is(.btn-outline-secondary,.btn-outline-dark){background:none;color:var(--nvm)}
${M} :is(rect,path,circle)[fill="#0d6efd"]{fill:var(--nv)}${M} div[style*="background:#0d6efd"],${M} span[style*="background:#0d6efd"],${M} div[style*="background: rgb(13, 110, 253)"]{background:var(--nv)!important}
${M} .pos-topo-so-perfil{display:none}${M} h1>i.bi,${M} h1.h1 i.bi{display:none}
${M} .card[style*="border-left"]{border-left:1px solid var(--nvb)!important}
${M} :is(.text-primary,.text-info){color:var(--nvt)!important}
${M} .card>a:not([class*=btn]):not(.card):not(.chip){color:var(--nvt)}${M} :is(td,p,.sub,.card>div,.card>div>div,li) a:not([class*=btn]):not(.card):not(.chip):not(:where(#nvp *)):not(:where(.nvh *)):not(:where(.nv-faixa *)):not(:where(.nv-meta *)){color:var(--nvt)}
${M} :is(.mono,code,[style*="monospace"]){font-family:inherit!important;font-variant-numeric:tabular-nums}
${M} .v161-cards>div>.card{padding:14px 16px!important;height:100%}${M} .v161-cards>div>.card>div:nth-child(2){color:var(--nvi)!important;font-weight:600!important;font-size:26px!important;letter-spacing:-.02em}
@media(min-width:1200px){${M} .v161-cards{flex-wrap:nowrap}${M} .v161-cards>div{flex:1 1 0;width:auto;max-width:none}}
${M} .chip:is([style*="#212529"],[style*="rgb(33, 37, 41)"]){background:var(--nvl)!important;color:var(--nvt)!important;white-space:normal}
`;document.head.appendChild(css);
T(acaba);
})();
