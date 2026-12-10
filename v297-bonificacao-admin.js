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
  if(k==='padrao'){const n=+s;if(s===''||!isFinite(n)||n<0||n>100)throw new Error('Digite um % entre 0 e 100.');const antes=padrao();rg().bonificacao_padrao=n;try{log('regras','Bonificação','bonificação (despesas administrativas) padrão '+n1(antes)+'% → '+n1(n)+'% por '+(S.user||''))}catch(e){}return}
  if(!UN[k])throw new Error('Unidade inválida.');const u=rg().bonificacao_unidade=rg().bonificacao_unidade||{};
  if(s===''){delete u[k];try{log('regras','Bonificação',UN[k]+': volta a usar o padrão por '+(S.user||''))}catch(e){}return}
  const n=+s;if(!isFinite(n)||n<0||n>100)throw new Error('Digite um % entre 0 e 100, ou deixe em branco para usar o padrão.');u[k]=n;try{log('regras','Bonificação',UN[k]+': '+n1(n)+'% por '+(S.user||''))}catch(e){}}});
function card(){const ok=pode();const p=padrao(),u=porUn();
  const campo=(k,v,ph)=>ok?`<input type="number" step="0.1" min="0" max="100" class="form-control form-control-sm" aria-label="Bonificação ${k==='padrao'?'padrão — todas as unidades':UN[k]} (%)" value="${v==null?'':E(v)}" placeholder="${E(ph||'')}" onchange="run(()=>A.v297set('${k}',this.value),'Bonificação salva')">`:`<span class="form-control form-control-sm" style="background:var(--bg);display:inline-block"><i class="bi bi-lock-fill me-1"></i>${v==null||v===''?E(ph||''):n1(v)+'%'}</span>`;
  return `<div class="card p-3 mb-3" id="v297" style="border-left:4px solid #6f42c1"><div class="d-flex justify-content-between align-items-center flex-wrap gap-2"><h6 class="mb-0"><i class="bi bi-lock-fill me-1"></i>Bonificação · despesas administrativas</h6><span class="sub">${ok?'você é gestor: pode alterar':'só gestores alteram'}</span></div>
   <div class="sub mt-1" style="font-size:12.5px">É a parte das <b>despesas administrativas</b> da TAAG que entra na margem de cada proposta. Fica <b>só dentro da margem</b>: não vira título, pagamento nem comissão — as contas reais ficam em Administração, nos Lançamentos. Propostas novas nascem com este %; nas existentes, só o gestor muda (e fica no rastro).</div>
   <div class="row g-2 mt-1 align-items-end"><div class="col-6 col-md-2"><label class="sub" style="font-size:11px">Padrão — todas as unidades (%)</label>${campo('padrao',p,'')}</div>
   ${Object.keys(UN).map(k=>`<div class="col-6 col-md-2"><label class="sub" style="font-size:11px">${UN[k]} (%)</label>${campo(k,u[k],'usa '+n1(p)+'%')}</div>`).join('')}</div>
   <div class="sub mt-1" style="font-size:11.5px">Deixe a unidade em branco para usar o padrão.</div></div>`}
/* Base › Parâmetros financeiros: o card entra no alto */
if(typeof SCREENS.parametros==='function'){const _p=SCREENS.parametros;SCREENS.parametros=function(){let h=_p.apply(this,arguments);if(typeof h!=='string')return h;
  h=limpaParametros(h);const i=h.indexOf('<div class="card');return i>=0?h.slice(0,i)+card()+h.slice(i):h+card()}}
/* Base › Listas & regras: o card antigo (“Bonificação do vendedor · padrão”) sai e vira um aviso de onde está agora */
const tiraCard=h=>{const m='Bonificação do vendedor · padrão';const k=h.indexOf(m);if(k<0)return h;const s=h.lastIndexOf('<div class="card',k);if(s<0)return h;
  let i=s,d=0;const re=/<div\b|<\/div>/g;re.lastIndex=s;let x;while((x=re.exec(h))){if(x[0]==='</div>'){d--;if(d===0){i=re.lastIndex;break}}else d++}
  if(i===s)return h;return h.slice(0,s)+`<div class="card p-2 mb-3" id="v297_aviso" style="display:block;font-size:12.5px"><i class="bi bi-arrow-right-circle me-1"></i>A <b>bonificação</b> (despesas administrativas da proposta) fica em <a href="#/parametros">Base › Parâmetros financeiros</a>. As <b>comissões</b> são por pessoa, em <a href="#/rh/comissoes">Pessoas › RH › Remuneração e comissão</a>.</div>`+h.slice(i)};
['dblistas','basedados'].forEach(key=>{if(typeof SCREENS[key]!=='function')return;const _b=SCREENS[key];SCREENS[key]=function(){const h=_b.apply(this,arguments);return typeof h==='string'?tiraCard(h):h}});

/* ───── 09/12 auditoria: o 4,5% não pode aparecer como comissão em lugar nenhum ───── */
/* tira um bloco <div …> inteiro a partir de um marcador de texto (varre o aninhamento) */
const bloco=(h,marca,abre)=>{const k=h.indexOf(marca);if(k<0)return null;const s=h.lastIndexOf(abre||'<div',k);if(s<0)return null;let d=0,i=s;const re=/<div\b|<\/div>/g;re.lastIndex=s;let x;while((x=re.exec(h))){if(x[0]==='</div>'){d--;if(d===0){i=re.lastIndex;break}}else d++}return i>s?[s,i]:null};
function limpaParametros(h){
  /* D1 · a nota azul dizia que margem/comissão só se edita em Listas & regras — a bonificação é editada aqui */
  h=h.replace(/Margem, serviço, impostos, frete e comissão da proposta: <b>um valor, um lugar<\/b> — <a href="#\/dblistas\/regras">Base › Listas &amp; regras › Regras &amp; parâmetros<\/a>\. Aqui eles aparecem só para leitura\./,'Margem, serviço, impostos e frete da proposta: <b>um valor, um lugar</b> — <a href="#/dblistas/regras">Base › Listas &amp; regras › Regras &amp; parâmetros</a> (aqui só leitura). A <b>bonificação</b> é editada no cartão acima. As <b>comissões</b> são por pessoa, em <a href="#/rh/comissoes">Pessoas › RH › Remuneração e comissão</a>.');
  /* D2 · "Comissão do consultor (%) 4,5%" saiu: comissão é regra de cada pessoa */
  const r=bloco(h,'<span>Comissão do consultor (%)</span>','<div class="d-flex');
  if(r)h=h.slice(0,r[0])+`<div class="d-flex justify-content-between align-items-center py-1" style="border-top:1px solid var(--bd);font-size:13px"><span>Comissões</span><a class="sub" style="font-size:12px" href="#/rh/comissoes">por pessoa, em Pessoas › RH › Remuneração e comissão</a></div>`+h.slice(r[1]);
  h=h.replace(/<h6 class="mb-0">Comissões<\/h6>(<div class="sub mb-2"[^>]*>)usado em: Comissões (?:&amp;|&) RT · A receber<\/div>/,'<h6 class="mb-0">Comissões e RT</h6>$1usado em: Financeiro › Comissões · A receber</div>');
  /* D14 · "Metas — base da bonificação extra": bônus por meta não é regra (Bruno, 09/12) — é o Bônus do mês do Financeiro */
  const m=bloco(h,'base da bonificação extra','<div class="card')||bloco(h,'base do incentivo','<div class="card');
  if(m)h=h.slice(0,m[0])+`<div class="card p-3 mb-3" id="v297_metas"><h6 class="mb-0">Bônus por meta</h6><div class="sub" style="font-size:12.5px">Não é regra nem comissão: sócios e gerentes decidem no fim do mês e o Financeiro lança em <a href="#/fcontas/comissoes">Financeiro › Comissões › Bônus do mês</a>.</div></div>`+h.slice(m[1]);
  return h}
/* D4 · Listas & regras: "Comissão padrão do vendedor (%)" saiu (comissão é por pessoa) */
const tiraComissaoPadrao=h=>{const r=bloco(h,'>Comissão padrão do vendedor (%)<','<div class="col-12');return r?h.slice(0,r[0])+h.slice(r[1]):h};
['dblistas','basedados'].forEach(key=>{if(typeof SCREENS[key]!=='function')return;const _b=SCREENS[key];SCREENS[key]=function(){const h=_b.apply(this,arguments);return typeof h==='string'?tiraComissaoPadrao(h):h}});
/* D5 · proposta vendida: a bonificação nunca vira "o % do consultor" */
if(A.setP&&!A.setP.__v297){const _sp=A.setP;A.setP=function(pr,k,v){if(k==='bonificacao'){const p=get('propostas',pr);const vd=p&&(p.vendida_em||p.estado==='vendida'||(p.fin&&p.fin.confirmada));if(vd){const m='Venda fechada: a bonificação (despesas administrativas) fica como foi vendida.';throw (typeof RuleError==='function'?new RuleError(m):new Error(m))}}return _sp.apply(A,arguments)};A.setP.__v297=1}
if(typeof SCREENS.editor==='function'&&!SCREENS.editor.__v297){const _ed=SCREENS.editor;const g=function(id){let h=_ed.apply(this,arguments);if(typeof h!=='string')return h;
  try{const p=get('propostas',id);if(p&&h.indexOf('data-v123c-bon')>=0){const b=+p.bonificacao||0;h=h.replace(/(<input[^>]*?)value="[^"]*"([^>]*?)data-v123c-bon="[^"]*" title="[^"]*"/g,(x,a,c)=>`${a}value="${b}"${c}title="Venda fechada: a bonificação (despesas administrativas) fica como foi vendida"`)}}catch(e){}return h};
  Object.keys(_ed).forEach(k=>{try{g[k]=_ed[k]}catch(e){}});g.__v297=1;SCREENS.editor=g}
/* D12 · venda da loja Focal: a bonificação vem da Base (unidade Focal), não de um 2% escrito no código */
const lojaGetter=()=>{try{const r=rg();const d=Object.getOwnPropertyDescriptor(r,'incentivo_loja');if(d&&d.get&&d.get.__v297)return;Object.defineProperty(r,'incentivo_loja',{get:Object.assign(()=>window.bonifPara({linha:'focal',frente:'focal'}),{__v297:1}),set:()=>{},configurable:true,enumerable:false})}catch(e){}};
lojaGetter();if(typeof window.renderMain==='function'){const _rm=window.renderMain;window.renderMain=function(){lojaGetter();const r=_rm.apply(this,arguments);try{rotulos()}catch(e){}return r}}
/* rótulos antigos que ainda diziam "comissão = X% do vendido" (o % era a bonificação) */
function rotulos(){const m=document.getElementById('main');if(!m)return;[...m.querySelectorAll('h6')].forEach(h=>{if(h.textContent.trim()==='Comissões'&&/usado em: Comissões & RT/.test((h.nextElementSibling||{}).textContent||'')){h.textContent='Comissões e RT';h.nextElementSibling.textContent='usado em: Financeiro › Comissões · A receber'}});const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let n;const R=[[/Comissões consultores comerciais \(\d+(?:[.,]\d+)?%\)/,'Comissões e participações (regra de cada pessoa)'],[/\((\d+(?:[.,]\d+)?)% consultor \+ /,'(comissão: regra de cada pessoa + '],[/Comissão \(\d+(?:[.,]\d+)?% do vendido\)/,'Comissão (regra da pessoa)']];
  while((n=w.nextNode())){let t=n.nodeValue;if(!/onsultor|omiss/.test(t))continue;let u=t;R.forEach(([a,b])=>u=u.replace(a,b));if(u!==t)n.nodeValue=u}}
})();
