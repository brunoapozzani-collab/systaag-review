/* v259 · Visão geral do Pós-venda com a cara da Gestão do Comercial (Bruno, 30/11/2026)
   Esta camada NÃO calcula nada de novo: pega a tela que as camadas anteriores já montaram e muda só a FORMA.
   Cada ponte que estava em texto corrido ("948 propostas = 501 cobradas + 422 sem cobrança + 25 planos") vira
   número grande + anel + etiquetas clicáveis — os mesmos números, os mesmos links, como em Comercial › Gestão. */
(function(){'use strict';
const T=(f,d)=>{try{return f()}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N0=v=>(+v||0).toLocaleString('pt-BR');
const num=s=>{const m=String(s||'').replace(/\s/g,'').match(/-?[\d.]+(,\d+)?/);return m?+m[0].replace(/\./g,'').replace(',','.'):NaN};
const CORES=['#198754','#0d6efd','#6f42c1','#0dcaf0','#ffc107','#fd7e14','#dc3545'];

const CSS=`#main .pv-bloco{padding:14px 0;border-top:1px solid var(--bd,#e2e8f0)}
#main .pv-bloco:first-of-type{border-top:0;padding-top:4px}
#main .pv-linha{display:flex;align-items:center;gap:16px;flex-wrap:wrap}
#main .pv-ring{width:72px;height:72px;flex:none}
#main .pv-txt{min-width:0;flex:1 1 300px}
#main .pv-num{font-size:30px;font-weight:800;line-height:1.05;letter-spacing:-.01em}
#main .pv-num a,#main .pv-num u{color:inherit;text-decoration:none}
#main .pv-num a:hover{text-decoration:underline dotted}
#main .pv-lbl{font-size:11.5px;letter-spacing:.06em;font-weight:700;color:var(--mut,#64748b);text-transform:uppercase}
#main .pv-chips{display:flex;gap:8px;flex-wrap:wrap;margin-top:9px}
#main .pv-chip{display:inline-flex;align-items:center;gap:7px;padding:5px 11px;border-radius:999px;
  background:var(--card-subtle,rgba(127,127,127,.07));border:1px solid var(--bd,#e2e8f0);font-size:12.5px;line-height:1.25}
#main .pv-chip i{width:9px;height:9px;border-radius:3px;display:inline-block;flex:none}
#main .pv-chip a,#main .pv-chip u{color:inherit;text-decoration:none}
#main .pv-chip a:hover{text-decoration:underline dotted}
#main .pv-chip:hover{border-color:var(--bd-focus,#0071e3)}
#main .pv-ring circle.trk{fill:none;stroke:rgba(127,127,127,.16);stroke-width:13}
#main .pv-ring circle.seg{fill:none;stroke-width:13;stroke-linecap:butt;transform:rotate(-90deg);transform-origin:50% 50%}
#main .pv-ring text{font-weight:800;fill:currentColor}
@media(max-width:640px){#main .pv-num{font-size:25px}#main .pv-ring{width:60px;height:60px}}`;
function css(){if(document.getElementById('v259-css'))return;const s=document.createElement('style');s.id='v259-css';s.textContent=CSS;document.head.appendChild(s)}

/* anel com as partes da ponte — mesma forma dos anéis da Gestão */
function anel(partes,centro){const tot=partes.reduce((a,p)=>a+(p.v>0?p.v:0),0)||1;let off=0;
  const segs=partes.filter(p=>p.v>0).map(p=>{const v=p.v/tot*100;
    const s=`<circle class="seg" cx="50" cy="50" r="40" pathLength="100" stroke="${p.c}" stroke-dasharray="${v.toFixed(2)} ${(100-v).toFixed(2)}" stroke-dashoffset="${(-off).toFixed(2)}"><title>${E(p.l)}: ${N0(p.v)}</title></circle>`;
    off+=v;return s}).join('');
  const fs=String(centro||'').length>4?15:String(centro||'').length>3?17:20;
  return `<svg class="pv-ring" viewBox="0 0 100 100"><circle class="trk" cx="50" cy="50" r="40"/>${segs}${centro?`<text x="50" y="50" dy=".36em" text-anchor="middle" font-size="${fs}">${E(centro)}</text>`:''}</svg>`}

/* "948 propostas cadastradas = 501 cobradas (R$ …) + 422 sem cobrança + 25 planos" → número grande + anel + etiquetas */
function ponte(el){const txt=(el.innerText||'').replace(/\s+/g,' ').trim();const ig=txt.indexOf(' = ');if(ig<0)return null;
  const esq=txt.slice(0,ig).trim(),dir=txt.slice(ig+3).trim();
  const total=num(esq);if(!isFinite(total))return null;
  const partes=dir.split(/\s\+\s/).map(s=>s.trim()).filter(Boolean);if(partes.length<2)return null;
  const links=[...el.querySelectorAll('a')];
  const acha=t=>{const n=num(t);return links.find(a=>{const at=a.textContent.replace(/\s+/g,' ').trim();return at===t||(isFinite(n)&&num(at)===n&&t.indexOf(at)===0)})};
  const aEsq=acha(esq);
  const chips=partes.map((p,i)=>{const a=acha(p);const c=CORES[i%CORES.length];
    const dentro=a?(()=>{const q=a.cloneNode(true);q.removeAttribute('style');q.removeAttribute('class');return q.outerHTML+E(p.slice(a.textContent.replace(/\s+/g,' ').trim().length))})():E(p);
    return {html:`<span class="pv-chip"><i style="background:${c}"></i>${dentro}</span>`,v:num(p)||0,c,l:p}});
  const rotulo=esq.replace(/^[\d.,]+\s*/,'').replace(/\s*\(.*$/,'').trim();
  const mNum=String(esq).match(/^[\d.,]+/);const soNum=mNum?mNum[0]:esq;
  /* o número grande mostra só o número — a palavra já está no rótulo acima */
  const grande=aEsq?(()=>{const q=aEsq.cloneNode(true);q.removeAttribute('style');q.removeAttribute('class');q.textContent=soNum;return q.outerHTML})():E(soNum);
  /* o anel só faz sentido quando as partes somam o total; se não somam, a linha não é uma decomposição */
  const soma=chips.reduce((a,c)=>a+(c.v||0),0);const fecha=isFinite(total)&&total>0&&Math.abs(soma-total)<=Math.max(1,total*0.005);
  return `<div class="pv-bloco"><div class="pv-linha">${fecha?anel(chips.map(c=>({v:c.v,c:c.c,l:c.l})),''):'<span class="pv-ring"></span>'}
    <div class="pv-txt"><div class="pv-lbl">${E(rotulo||'total')}</div><div class="pv-num">${grande}</div>
    <div class="pv-chips">${chips.map(c=>c.html).join('')}</div></div></div></div>`}

function transforma(){const m=document.getElementById('main');if(!m)return;
  if(T(()=>route().k,'')!=='posvisao')return;
  const card=m.querySelector('.v161-pos');if(!card||card.dataset.v259)return;
  const filhos=[...card.children];const saida=[];let cabeca='';
  filhos.forEach(el=>{const h=ponte(el);if(h)saida.push(h);else if(!cabeca&&/EM UMA LÍNGUA SÓ/i.test(el.innerText||''))cabeca=el.outerHTML;else saida.push(`<div class="pv-bloco"><div class="sub" style="font-size:12.5px">${el.innerHTML}</div></div>`)});
  if(!saida.length)return;
  card.dataset.v259='1';card.innerHTML=cabeca+saida.join('')}

try{css();
  const liga=()=>{const f=SCREENS.posvisao;if(typeof f!=='function'||f.__v259)return;
    const w=function(){const h=f.apply(this,arguments);setTimeout(transforma,0);setTimeout(transforma,350);return h};
    w.__v259=1;Object.keys(f).forEach(k=>{try{w[k]=f[k]}catch(e){}});SCREENS.posvisao=w};
  liga();let n=0;const iv=setInterval(()=>{T(liga);if(++n>60)clearInterval(iv)},300);
  const _rm=window.renderMain;window.renderMain=function(){const r=_rm.apply(this,arguments);T(transforma);return r};
}catch(e){console.error('v259',e)}
})();
