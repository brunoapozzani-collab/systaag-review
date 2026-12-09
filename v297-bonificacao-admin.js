/* =====================================================================================================
   v297 · BONIFICAÇÃO = DESPESAS ADMINISTRATIVAS, DEFINIDA EM BASE › PARÂMETROS FINANCEIROS (Bruno, 09/12/2026)
   Bruno: o 4,5% da proposta não é bônus de ninguém — são as despesas administrativas da TAAG dentro da margem.
   Decisões dele: (1) a palavra “Bonificação” fica, por enquanto; (2) o % vive em Base › Parâmetros financeiros (não mais em
   Listas & regras como “Bonificação do vendedor”); (3) fica SÓ dentro da margem — não vira título, pagamento nem comissão;
   (4) um % só para todas as unidades, e a Base pode mudar o % de uma unidade (TAAG, Focal, Acústica, Pós-venda).
   Propostas novas nascem com o % da unidade delas; as existentes não mudam (só o gestor altera, como antes).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v297)return;window.__v297=true;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const UN={taag:'TAAG',focal:'Focal',acu:'Acústica',pv:'Pós-venda'};
const rg=()=>{S.db.regras=S.db.regras||{};return S.db.regras};
const padrao=()=>{const v=rg().bonificacao_padrao;return v==null?4.5:+v};
const porUn=()=>rg().bonificacao_unidade||{};
const unKey=p=>{let u='';try{u=unidadeDaProposta(p)}catch(e){}return u==='Focal'?'focal':u==='Acústica'?'acu':u==='Pós-venda'?'pv':'taag'};
const pode=()=>{try{return typeof podeEditarBonificacao==='function'?podeEditarBonificacao():true}catch(e){return false}};
/* o % que uma proposta nova recebe: o da unidade, se a Base definiu; senão o padrão */
window.bonifPara=function(p){const o=porUn()[unKey(p)];return (o!=null&&o!==''&&isFinite(+o))?+o:padrao()};
/* propostas novas (os dois caminhos de criação) nascem com o % da unidade */
const envolve=nome=>{const f=A&&A[nome];if(typeof f!=='function'||f.__v297)return;A[nome]=function(){const id=f.apply(this,arguments);try{const p=get('propostas',id);if(p)p.bonificacao=window.bonifPara(p)}catch(e){}return id};A[nome].__v297=1};
if(typeof A==='object'){envolve('novaProposta');envolve('novaPropostaTipo')}
Object.assign(A,{v297set(k,v){if(!pode()){const m='Só gestores alteram a bonificação.';throw (typeof RuleError==='function'?new RuleError(m):new Error(m))}
  const s=String(v==null?'':v).trim().replace(',','.');
  if(k==='padrao'){const n=+s;if(s===''||!isFinite(n)||n<0||n>100)throw new Error('Digite um % entre 0 e 100.');const antes=padrao();rg().bonificacao_padrao=n;try{log('regras','bonificacao_padrao','bonificação (despesas administrativas) padrão '+n1(antes)+'% → '+n1(n)+'% por '+(S.user||''))}catch(e){}return}
  if(!UN[k])throw new Error('Unidade inválida.');const u=rg().bonificacao_unidade=rg().bonificacao_unidade||{};
  if(s===''){delete u[k];try{log('regras','bonificacao_unidade',UN[k]+': volta a usar o padrão por '+(S.user||''))}catch(e){}return}
  const n=+s;if(!isFinite(n)||n<0||n>100)throw new Error('Digite um % entre 0 e 100, ou deixe em branco para usar o padrão.');u[k]=n;try{log('regras','bonificacao_unidade',UN[k]+': '+n1(n)+'% por '+(S.user||''))}catch(e){}}});
function card(){const ok=pode();const p=padrao(),u=porUn();
  const campo=(k,v,ph)=>ok?`<input type="number" step="0.1" min="0" max="100" class="form-control form-control-sm" value="${v==null?'':E(v)}" placeholder="${E(ph||'')}" onchange="run(()=>A.v297set('${k}',this.value),'Bonificação salva')">`:`<span class="form-control form-control-sm" style="background:var(--bg);display:inline-block"><i class="bi bi-lock-fill me-1"></i>${v==null||v===''?E(ph||''):n1(v)+'%'}</span>`;
  return `<div class="card p-3 mb-3" id="v297" style="border-left:4px solid #6f42c1"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h6 class="mb-0"><i class="bi bi-lock-fill me-1"></i>Bonificação · despesas administrativas</h6><span class="sub">${ok?'você é gestor: pode alterar':'só gestores alteram'}</span></div>
   <div class="sub mt-1" style="font-size:12.5px">É a parte das <b>despesas administrativas</b> da TAAG que entra na margem de cada proposta. Fica <b>só dentro da margem</b>: não vira título, pagamento nem comissão — as contas reais ficam em Administração, nos Lançamentos. Propostas novas nascem com este %; nas existentes, só o gestor muda (e fica no rastro).</div>
   <div class="row g-2 mt-1 align-items-end"><div class="col-6 col-md-2"><label class="sub" style="font-size:11px">Padrão — todas as unidades (%)</label>${campo('padrao',p,'')}</div>
   ${Object.keys(UN).map(k=>`<div class="col-6 col-md-2"><label class="sub" style="font-size:11px">${UN[k]} (%)</label>${campo(k,u[k],'usa '+n1(p)+'%')}</div>`).join('')}</div>
   <div class="sub mt-1" style="font-size:11.5px">Deixe a unidade em branco para usar o padrão.</div></div>`}
/* Base › Parâmetros financeiros: o card entra no alto */
if(typeof SCREENS.parametros==='function'){const _p=SCREENS.parametros;SCREENS.parametros=function(){let h=_p.apply(this,arguments);if(typeof h!=='string')return h;
  const i=h.indexOf('<div class="card');return i>=0?h.slice(0,i)+card()+h.slice(i):h+card()}}
/* Base › Listas & regras: o card antigo (“Bonificação do vendedor · padrão”) sai e vira um aviso de onde está agora */
const tiraCard=h=>{const m='Bonificação do vendedor · padrão';const k=h.indexOf(m);if(k<0)return h;const s=h.lastIndexOf('<div class="card',k);if(s<0)return h;
  let i=s,d=0;const re=/<div\b|<\/div>/g;re.lastIndex=s;let x;while((x=re.exec(h))){if(x[0]==='</div>'){d--;if(d===0){i=re.lastIndex;break}}else d++}
  if(i===s)return h;return h.slice(0,s)+`<div class="card p-2 mb-3 sub" style="font-size:12.5px"><i class="bi bi-arrow-right-circle me-1"></i>A bonificação (despesas administrativas da proposta) agora fica em <a href="#/parametros">Base › Parâmetros financeiros</a>.</div>`+h.slice(i)};
['dblistas','basedados'].forEach(key=>{if(typeof SCREENS[key]!=='function')return;const _b=SCREENS[key];SCREENS[key]=function(){const h=_b.apply(this,arguments);return typeof h==='string'?tiraCard(h):h}});
})();
