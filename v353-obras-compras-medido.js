/* =====================================================================================================
   v353 · OBRAS & COMPRAS CONTA O QUE É POR MEDIDA, COMO O PAINEL GERAL (auditoria completa, 21/12/2026)
   A auditoria (camada 5, "o mesmo número em toda tela") achou, no mesmo dia e na mesma base:
     Estoque › Painel Geral:   "3.421 vendidas … 3.387 a comprar"
     Estoque › Obras & Compras: A COMPRAR 3325 · NO CLIENTE 0 "de 3356 vendidas"
   A diferença é o que se vende por medida (cabo por metro, painel por m² — contado em bobinas/peças): 65 vendidas,
   62 a comprar. O cartão de Obras & Compras deixava isso fora. Regra do Bruno (06/11 e 07/12): medido também é devido
   e também se compra. Agora os dois cartões mostram o número do motor (Q.compute — o mesmo do Painel Geral) e a ponte
   "= peças + por medida", e os números ficam no formato brasileiro (3.387).
   Também (v283, mesma auditoria): o conversor de decimais do Painel Geral lia "3.421" sozinho num nó como 3,421 e
   mostrava "3,4 vendidas … 3,4 a comprar". Corrigido no próprio v283 (só converte decimal com 1–2 ou 4+ casas).
   Só apresentação: nenhum dado muda.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v353oc)return;window.__v353oc=true;
const N=x=>(Math.round((+x||0)*10)/10).toLocaleString('pt-BR',{maximumFractionDigits:1});
function totais(){const rows=(Q.compute().rows||[]);const med=r=>{try{return !!isMedido(r.pid)}catch(e){return false}};
  /* 22/12/2026 (v367): o que é vendido em m² / ml (Acústica) NÃO entra na contagem em unidades — m² não se soma com peças.
     Fica à parte, com a unidade de medida ao lado (t.area = {'m²':{qtd,falta,…}}), a mesma conta de T8().area. */
  const area=r=>{try{return !!(window.V367M2&&V367M2.ehArea(r))}catch(e){return false}};
  const t={qtd:0,qtdM:0,ent:0,falta:0,faltaM:0,area:null};const ar=[];rows.forEach(r=>{if(area(r)){ar.push(r);return}const m=med(r);t.qtd+=+r.qtd||0;t.ent+=+r.ent||0;t.falta+=+r.falta||0;if(m){t.qtdM+=+r.qtd||0;t.faltaM+=+r.falta||0}});
  if(ar.length&&window.V367M2)t.area=V367M2.soma(ar);return t}
function aparte(t,k,fim){try{const x=t.area&&window.V367M2?V367M2.texto(t.area,k):'';return x?'<br><span data-v353="area-'+k+'">à parte, por medida: '+x+' '+fim+' (não se soma com unidades)</span>':''}catch(e){return ''}}
function patch(h){if(typeof h!=='string'||h.includes('data-v353'))return h;let t;try{t=totais()}catch(e){return h}
  h=h.replace(/(<div class="sub" style="font-size:11px;letter-spacing:\.06em">A COMPRAR<\/div><div style="font-size:30px;font-weight:800[^"]*"[^>]*>)[\d.,]+(<\/div><div class="sub" style="font-size:12\.5px">)([^<]*)(<\/div>)/,
    (a,b,c,d,e)=>b+N(t.falta)+c+'<span data-v353="acomprar">= '+N(t.falta-t.faltaM)+' em peças + '+N(t.faltaM)+' por medida (bobina)</span>'+aparte(t,'falta','para comprar')+'<br>'+d+(t.faltaM?' (peças)':'')+e);
  h=h.replace(/(<div class="sub" style="font-size:11px;letter-spacing:\.06em">NO CLIENTE<\/div><div style="font-size:30px;font-weight:800[^"]*"[^>]*>)([\d.,]+)(<\/div><div class="sub" style="font-size:12\.5px">)de [\d.,]+ vendidas · ([\d.,]+)% entregue/,
    (a,b,c,d)=>{const pct=t.qtd?Math.round(t.ent/t.qtd*100):0;return b+N(t.ent)+d+'de '+N(t.qtd)+' vendidas <span data-v353="vendidas">('+N(t.qtd-t.qtdM)+' peças + '+N(t.qtdM)+' por medida)</span> · '+pct+'% entregue'+aparte(t,'qtd','vendidos')});
  return h}
function liga(){if(typeof SCREENS==='undefined'||typeof SCREENS.obrascompras!=='function'||typeof Q==='undefined')return false;
  if(SCREENS.obrascompras.__v353)return true;const antes=SCREENS.obrascompras;
  const nova=function(){return patch(antes.apply(this,arguments))};Object.keys(antes).forEach(k=>{try{nova[k]=antes[k]}catch(e){}});nova.__v353=true;SCREENS.obrascompras=nova;return true}
liga();setInterval(liga,1000);
})();
