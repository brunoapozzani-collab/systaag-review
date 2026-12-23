/* v283 · AUDITORIA 07/12/2026 — consertos do que a auditoria completa achou no SYSTAAG ao vivo (Bruno: "não me faça passar vergonha")
   F01  computador novo: por ~14 s os números do Estoque vinham do arquivo antigo de 02/11 (Estoque livre 441, sem propósito 404)
        antes de a base compartilhada chegar (272 / 258). Agora, num computador que nunca leu a base, a tela de espera fica até a base real
        chegar — nenhum número do arquivo embutido aparece.
   F02  Painel Geral tinha dois "a comprar" na mesma tela (cartão 4.019,9 · tabela 4.078,9; coberta 13 · 14): o cartão (T8) deixava de fora
        as bobinas de cabo e os itens por metro/m², a tabela (Q) contava. Agora o cartão lê as MESMAS linhas do motor Q (regra do Bruno de
        26/11: cabo entra, contado em bobinas).
   F04  "O que devemos aos clientes": a frase não fechava (5.285,9 − 4.087 ≠ 4.092,9). Agora mostra a ponte que fecha:
        vendidas = entregues contra as linhas + ainda pedem.
   F05  "Patrimônio R$ … (541 un. nossas)" usava a palavra patrimônio para 272 à venda + 269 patrimônio → "Nosso (à venda + patrimônio)".
   F06  O título "Inventário ao custo de compra R$ 5,04 M" somava R$ 3,95 M de consignado (mercadoria do fornecedor, não comprada).
        Agora o título é o NOSSO valor; o consignado aparece ao lado, com o nome dele, fora da conta.
   F07  Proposta CONCLUÍDA não pede compra (10 concluídas ainda pediam 112 un.; 13382 Claudio Haddad pedia 96).
   F11  O mesmo fornecedor escrito de 2–3 jeitos (AUDIOGENE/Audiogene · Roehn/ROEHN · GENERIC/geNERIC/Generic) dividia as compras:
        a grafia mais usada vale para todos (só no endereço oficial, uma vez, com "antes" guardado em _v283_forn_undo).
   F12  Comissões / Remuneração mostravam "Salário R$ NaN" e "Ganho do mês R$ NaN": salário não mora no SYSTAAG (regra de 21/11) —
        a coluna sai e o ganho do mês é o que o SYSTAAG sabe: as participações.
   Nunca roda no Modo treino. Gravações (F11) só no endereço oficial. */
(function(){
'use strict';
if(window.__v283)return;window.__v283=true;
const T=(f,d)=>{try{return f()}catch(e){return d}};
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
/* F12 vale em qualquer endereço: Comissões abre em #/fcontas/comissoes, Remuneração em outras abas — onde houver coluna Salário */
const N1=v=>(Math.round((+v||0)*10)/10).toLocaleString('pt-BR',{maximumFractionDigits:1});
const BR=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const ESC=s=>String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');

/* ───── F01 · nada do arquivo embutido aparece antes da base real ───── */
(function(){try{
  const C=window.NUVEM_CONFIG;if(!C||!C.url||treino())return;
  if(window.__v172pronto)return;
  const meta=T(()=>JSON.parse(localStorage.getItem('systaag_nuvem_base_meta')||'{}'),{});
  if(meta&&meta.desde)return; /* este computador já leu a base real antes: a cópia dele é real */
  const id='v283Espera';if(document.getElementById(id))return;
  const d=document.createElement('div');d.id=id;
  d.style.cssText='position:fixed;inset:0;z-index:2147483600;background:var(--bg,#f5f5f7);display:flex;align-items:center;justify-content:center;font:500 15px/1.4 system-ui,-apple-system,sans-serif;color:#1d1d1f';
  d.innerHTML='<div style="text-align:center;max-width:420px;padding:24px"><div style="width:34px;height:34px;margin:0 auto 14px;border:3px solid #d2d2d7;border-top-color:#0071e3;border-radius:50%;animation:v283gira 0.9s linear infinite"></div><div style="font-weight:700;font-size:17px">Carregando a base compartilhada…</div><div id="v283EsperaSub" style="color:#6e6e73;margin-top:6px;font-size:13.5px">Primeira abertura neste computador: os números aparecem quando os dados reais chegarem.</div></div><style>@keyframes v283gira{to{transform:rotate(360deg)}}</style>';
  const poe=()=>{if(document.body&&!document.getElementById(id))document.body.appendChild(d)};
  if(document.body)poe();else document.addEventListener('DOMContentLoaded',poe);
  const tira=()=>{try{d.remove()}catch(e){}};
  /* só sai depois de a tela ter sido redesenhada com a base real (senão o último desenho, do arquivo embutido, apareceria por um instante) */
  let saindo=0;const sai=()=>{if(saindo)return;saindo=1;try{if(typeof renderNav==='function')renderNav();if(typeof renderMain==='function')renderMain()}catch(e){}setTimeout(tira,400)};
  window.addEventListener('v172-pronta',()=>setTimeout(sai,50));
  const vig=setInterval(()=>{if(window.__v172pronto){clearInterval(vig);sai()}},500);
  setTimeout(()=>{if(window.__v172pronto||!document.getElementById(id))return;const s=document.getElementById('v283EsperaSub');
    if(s)s.innerHTML='A base compartilhada ainda não respondeu. Confira a internet.<br><button onclick="location.reload()" style="margin-top:12px;border:0;border-radius:999px;background:#0071e3;color:#fff;padding:8px 18px;font:600 14px system-ui;cursor:pointer">Tentar de novo</button>'},90000);
}catch(e){console.error('v283 F01',e)}})();

/* ───── F07 · proposta concluída (ou perdida) não pede compra ───── */
function liga07(){try{
  if(typeof Q!=='object'||typeof Q.demanda!=='function'||Q.demanda.__v283)return false;
  const f=Q.demanda;
  Q.demanda=function(){const r=f.apply(Q,arguments);if(!Array.isArray(r))return r;
    return r.filter(x=>{const p=T(()=>get('propostas',x.pr),null);return !p||['vendida','em_obra'].indexOf(p.estado)>=0})};
  Q.demanda.__v283=1;return true}catch(e){console.error('v283 F07',e);return false}}

/* ───── F02 · o cartão A COMPRAR lê as mesmas linhas do motor Q ───── */
function liga02(){try{
  if(typeof T8!=='function'||T8.__v283)return false;
  const _t=T8;
  const novo=function(uf,rf){const r=_t.apply(this,arguments);if(uf||!r)return r;
    try{const rows=Q.compute().rows.filter(x=>!rf||rf(x));const s=f=>rows.reduce((a,x)=>a+(+f(x)||0),0);
      r.rows=rows;r.reservado=s(x=>x.rsv);r.aguardando=s(x=>x.ag);r.acomprar=s(x=>x.falta);r.req=s(x=>x.qtd);r.ent=s(x=>x.ent);
      r.demandaAberta=s(x=>Math.max(0,(+x.qtd||0)-(+x.ent||0)-(+x.alo||0)));
      r.custoAComprar=rows.reduce((a,x)=>a+(+x.falta||0)*(+T(()=>get('produtos',x.pid).custo,0)||0),0)}catch(e){console.error('v283 T8',e)}
    return r};
  novo.__v283=true;Object.keys(_t).forEach(k=>{try{novo[k]=_t[k]}catch(e){}});
  T8=novo;return true}catch(e){console.error('v283 F02',e);return false}}

/* ───── F11 · um fornecedor, uma grafia ───── */
function aplica11(){try{
  if(treino()||!window.__v172pronto)return;if(window.NUVEM_CONFIG&&window.NUVEM_CONFIG.somenteLeitura)return;
  const P=(S.db&&S.db.produtos)||[];const g={};
  P.forEach(p=>{const f=String(p.fornecedor||'').trim();if(!f)return;const k=f.toUpperCase();(g[k]=g[k]||{})[f]=((g[k]||{})[f]||0)+1});
  const canon={};Object.keys(g).forEach(k=>{const v=Object.entries(g[k]);if(v.length<2)return;v.sort((a,b)=>b[1]-a[1]||(a[0]===k?-1:b[0]===k?1:0));canon[k]=v[0][0]});
  if(!Object.keys(canon).length)return;
  const undo=[];P.forEach(p=>{const f=String(p.fornecedor||'').trim();if(!f)return;const c=canon[f.toUpperCase()];if(c&&c!==p.fornecedor){undo.push({id:p.id,fornecedor:p.fornecedor});p.fornecedor=c}});
  if(!undo.length)return;
  const ant=S.db._v283_forn_undo&&Array.isArray(S.db._v283_forn_undo.lista)?S.db._v283_forn_undo.lista:[];
  S.db._v283_forn_undo={em:new Date().toISOString(),lista:ant.concat(undo)};
  T(()=>log('produtos','v283','Fornecedor: '+undo.length+' produto(s) com a grafia do fornecedor unificada'),null);
  T(()=>save(),null);
}catch(e){console.error('v283 F11',e)}}

/* ───── F04 · F05 · F06 · Painel Geral diz a mesma coisa que as contas ───── */
function painel(){try{
  if(!/^#\/epainel/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  const U=(S.db.unidades||[]).filter(u=>u.estado!=='baixado'&&u.estado!=='entregue'&&T(()=>bucketOf(u),'')!=='cliente');
  const custo=u=>+T(()=>custoCompra(u),u.custo)||0;
  const nossa=U.filter(u=>u.natureza!=='consignado'),ter=U.filter(u=>u.natureza==='consignado');
  const venda=nossa.filter(u=>u.natureza!=='patrimonio').length,pat=nossa.length-venda;
  const vN=nossa.reduce((a,u)=>a+custo(u),0),vT=ter.reduce((a,u)=>a+custo(u),0);
  const bar=[...m.querySelectorAll('.af-epk')].find(e=>/Inventário ao custo de compra/.test(e.textContent||''));
  if(bar&&!bar.__v283){bar.__v283=1;const b=bar.querySelector('b');const links=bar.querySelectorAll(':scope > a');
    if(b)b.innerHTML='Nosso estoque ao custo de compra '+BR(vN)+' ('+nossa.length.toLocaleString('pt-BR')+' un.)';
    if(links[0])links[0].innerHTML=venda.toLocaleString('pt-BR')+' à venda + '+pat.toLocaleString('pt-BR')+' patrimônio';
    if(links[1])links[1].innerHTML='Consignado (de terceiro, não é nosso): '+BR(vT)+' em '+ter.length.toLocaleString('pt-BR')+' un. — fora do nosso valor';
    [...bar.childNodes].forEach(n=>{if(n.nodeType===3&&/^\s*[=+]\s*$/.test(n.textContent))n.textContent=' · '});
    const sub=bar.querySelector('.v167-ponte');if(sub){const com=sub.dataset.com,sem=sub.dataset.sem,cli=sub.dataset.cli;
      const aSem=sub.querySelector('a[onclick*="irSemCusto"]'),aCli=sub.querySelector('a[onclick*="irCliente"]'),aCom=sub.querySelector('a[onclick*="irGrupo(\'com\')"]');const csg=+sub.dataset.consig||0;const nn=x=>(+x||0).toLocaleString('pt-BR');
      /* v300 11/12: a ponte fecha — inventário = nossas (com custo + sem custo) + consignadas + do cliente */
      sub.innerHTML='Das '+U.length.toLocaleString('pt-BR')+' un. no inventário = '+nn(+com+ +sem)+' nossas ('+(aCom?aCom.outerHTML:nn(com)+' com custo de compra')+' + '+(aSem?aSem.outerHTML:nn(sem)+' sem custo de compra')+') + '+nn(csg)+' consignadas (de terceiros)'+(cli&&+cli?' + '+(aCli?aCli.outerHTML:nn(cli)+' do cliente'):'')+(nossa.length===(+com+ +sem+(+cli||0))&&+cli?' <span class="sub">· '+nn(+com+ +sem)+' + '+nn(cli)+' do cliente = '+nn(nossa.length)+' do Nosso estoque acima ✓</span>':'')}}
  const dev=[...m.querySelectorAll('.sub')].find(e=>/enviado além do vendido|vendidas ·/.test(e.textContent||'')&&/propostas ainda pedem/.test(e.textContent||''));
  if(dev&&!dev.__v283){dev.__v283=1;const t=T8();const sep=+t.alocado||0;const pede=(+t.reservado||0)+(+t.aguardando||0)+(+t.acomprar||0);
    const alem=dev.querySelector('b[onclick*="alemvendido"]');
    dev.innerHTML=N1(t.req)+' vendidas = '+N1(t.ent)+' já no cliente'+(sep?' + '+N1(sep)+' separados':'')+' + <b>'+N1(pede)+' que as propostas ainda pedem</b> ('+N1(t.reservado)+' o livre cobre · '+N1(t.aguardando)+' aguardando · <b class="text-danger">'+N1(t.acomprar)+' a comprar</b>)'+(alem?' · '+alem.outerHTML+' <span class="sub">(fora da conta: peças ligadas a propostas além do vendido)</span>':'')}
}catch(e){console.error('v283 painel',e)}}

/* ───── v285 · números do Painel Geral no formato brasileiro (3.966,9 — nunca 3966.9) ───── */
function ptbr(){try{if(!/^#\/epainel/.test(location.hash||''))return;const m=document.getElementById('main');if(!m)return;
  const F=x=>(+x).toLocaleString('pt-BR',{maximumFractionDigits:1});
  const w=document.createTreeWalker(m,NodeFilter.SHOW_TEXT);let n;const L=[];while((n=w.nextNode()))L.push(n);
  L.forEach(t=>{const v=t.nodeValue;if(!v||v.indexOf('.')<0)return;let r=v;
    if(/^\s*-?\d{1,3}(\.\d{3})+\s*$/.test(v))return; /* 21/12: "3.421" já é milhar pt-BR — não é 3,4 */
    if(/^\s*-?\d+\.\d+\s*$/.test(v))r=v.replace(/-?\d+\.\d+/,x=>F(x));
    else if(/^\s*●/.test(v)||/^\s*\d[\d.]*\s*$/.test(v)===false&&/(^|\s)\d{4,}\.\d(\s|$)/.test(v))r=v.replace(/(^|\s)(\d{4,}\.\d)(?=\s|$)/g,(a,b,c)=>b+F(c)).replace(/(●[^\d]*)(\d+\.\d+)\s*$/,(a,b,c)=>b+F(c));
    if(r!==v)t.nodeValue=r})}catch(e){console.error('v285 ptbr',e)}}

/* ───── F12 · sem salário no SYSTAAG ───── */
function semSalario(){try{
  const m=document.getElementById('main');if(!m||!m.querySelector('thead th'))return;
  m.querySelectorAll('table').forEach(tb=>{if(tb.__v283)return;const ths=[...tb.querySelectorAll('thead th')];const i=ths.findIndex(th=>/^\s*Salário\s*$/i.test(th.textContent));if(i<0)return;
    const iP=ths.findIndex(th=>/^\s*Participações/i.test(th.textContent)),iG=ths.findIndex(th=>/^\s*Ganho do mês/i.test(th.textContent));
    tb.querySelectorAll('tbody tr').forEach(tr=>{const td=tr.children;if(iG>=0&&td[iG]&&/NaN/.test(td[iG].textContent)){const p=iP>=0&&td[iP]?td[iP].querySelector('b'):null;td[iG].innerHTML=p?'<b>'+p.textContent+'</b>':'—'}
      if(td[i]&&td.length===ths.length)td[i].remove()});
    if(iG>=0)ths[iG].textContent='Participações a receber no mês';
    ths[i].remove();tb.__v283=1});
  m.querySelectorAll('.sub,span').forEach(s=>{if(s.children.length)return;if(/^só salário/.test((s.textContent||'').trim()))s.textContent='sem regra de participação'});
}catch(e){console.error('v283 F12',e)}}


/* ───── F14 · listas enormes mostram as primeiras 100 linhas (a busca e os filtros continuam valendo para todas) ─────
   Base › Clientes levava 12,7 s e desenhava 92.733 elementos; Parceiros 7,4 s; Focal 7,3 s; Propostas 2,9 s.
   A lista mostra 100 linhas e um botão "Mostrar todas as N"; quem busca vê o resultado inteiro (a busca já filtra antes). */
const LIM=100;window.__v283todos=window.__v283todos||{};
/* 22/12/2026 · "Mostrar todas" numa lista grande entra em PEDAÇOS.
   Antes, o botão desenhava tudo de uma vez: Base › Clientes · Obras · Propostas são 2.900 linhas e 82 mil elementos —
   a página congelava por mais de 90 s (e o navegador podia fechar a aba por falta de memória).
   Agora: até GRANDE linhas, continua de uma vez (é rápido). Acima disso, entram as primeiras PASSO linhas na hora e as
   demais vão chegando sozinhas, de PASSO em PASSO, com a tela respondendo — "Mostrando 500 de 2.902 — carregando as demais…".
   Cada pedaço passa pela MESMA tela (SCREENS[k] inteira, com todas as camadas): as linhas são idênticas às de antes. */
const GRANDE=400,PASSO=250;let vez=0,vista='';
const NF=n=>n.toLocaleString('pt-BR');
function enche(k,tok,n){const m0=document.getElementById('main');let quer=(m0&&vista===k)?m0.scrollTop:0;vista=k;let pos=PASSO;
  /* quem estava no meio da lista e editou uma linha volta para onde estava assim que a lista chega lá; se a pessoa rolar, não mexo */
  const solta=()=>{quer=0};if(quer&&m0)['wheel','touchstart','keydown','mousedown'].forEach(ev=>m0.addEventListener(ev,solta,{once:true,passive:true}));
  const passo=()=>{try{
    const st=document.getElementById('v283-enchendo');if(!st||st.getAttribute('data-vez')!==String(tok)||!window.__v283todos[k])return;/* outro desenho ou outra tela: este enchimento acabou */
    const b=Math.min(n,pos+PASSO);let h='';window.__v283janela={k,a:pos,b};
    try{h=SCREENS[k](T(()=>route().arg,undefined))}finally{window.__v283janela=null}
    const tpl=document.createElement('template');tpl.innerHTML=typeof h==='string'?h:'';const ini=tpl.content.querySelector('tr[data-v283a]');
    const frag=document.createDocumentFragment();let c=0;
    if(ini){let x=ini.nextElementSibling;while(x&&!x.hasAttribute('data-v283b')){const nx=x.nextElementSibling;frag.appendChild(x);x=nx;c++}}
    if(c)st.parentNode.insertBefore(frag,st);pos=b;
    const m=document.getElementById('main');
    if(quer&&m&&m.scrollHeight-m.clientHeight>=quer){m.scrollTop=quer;quer=0}
    if(!c||pos>=n){st.remove();return}
    const nb=st.querySelector('[data-v283n]');if(nb)nb.textContent=NF(pos);
    setTimeout(passo,40)}catch(e){console.warn('v283 enche',e);const st=document.getElementById('v283-enchendo');if(st&&st.getAttribute('data-vez')===String(tok)){const sp=st.querySelector('.sub');if(sp)sp.textContent='Mostrando '+NF(pos)+' de '+NF(n)+' — use a busca para achar qualquer um'}}};
  setTimeout(passo,60)}
window.addEventListener('hashchange',()=>{const k=(location.hash||'').replace(/^#\/?/,'').split('/')[0];if(k!==vista)vista=''});
function corta(h,k){try{if(typeof h!=='string')return h;
  if(h.indexOf('data-v283a')>=0||h.indexOf('id="v283-enchendo"')>=0)return h;/* já é um pedaço (a tela foi embrulhada duas vezes) */
  const todos=!!window.__v283todos[k];const J=window.__v283janela&&window.__v283janela.k===k?window.__v283janela:null;
  /* Focal: a vitrine é feita de cartões, não de tabela — mostra os 60 primeiros */
  const MK='<div class="col-6 col-md-4 col-xl-3">';
  if(k==='focal'){if(todos)return h;const ps=h.split(MK);const n=ps.length-1;if(n<=80)return h;
    const mais='<div class="col-12"><div class="card p-3" style="text-align:center"><span class="sub">Mostrando 60 de '+n.toLocaleString('pt-BR')+' produtos — use a busca ou a marca para achar qualquer um</span> <button class="btn-soft ms-2" onclick="window.__v283todos[\'focal\']=1;renderMain()">Mostrar todos os '+n.toLocaleString('pt-BR')+'</button></div></div>';
    return ps[0]+ps.slice(1,61).map(x=>MK+x).join('')+mais+'<div class="col-6 col-md-4 col-xl-3" style="display:none">'+ps[n]}
  /* v300 11/12: Pós-venda › Relatórios gerenciais — um cartão por proposta (769 cartões, 34 mil elementos, 8 s): mostra 50; "Mostrar todas" para imprimir */
  if(!todos&&(k==='posgerencial'||k==='gerencial')){const MC='<div class="card p-3 mb-3 rowlink"';const ps=h.split(MC);const n=ps.length-1;if(n>70){
    const mais='<div class="card p-3 mb-3" style="text-align:center"><span class="sub">Mostrando 50 de '+n.toLocaleString('pt-BR')+' — use a busca, ou mostre todas para imprimir</span> <button class="btn-soft ms-2" onclick="window.__v283todos[\''+k+'\']=1;renderMain()">Mostrar todas as '+n.toLocaleString('pt-BR')+'</button></div>';
    return ps[0]+ps.slice(1,51).map(x=>MC+x).join('')+mais+'<div class="card p-3 mb-3 rowlink" style="display:none"'+ps[n]}}
  /* tabelas: corta a MAIOR tabela da tela (a primeira pode ser um aviso pequeno) */
  let best=null,pos=0;while(true){const a=h.indexOf('<tbody',pos);if(a<0)break;const a2=h.indexOf('>',a)+1;const b=h.indexOf('</tbody>',a2);if(b<0)break;pos=b+8;
    const corpo=h.slice(a2,b);if(corpo.indexOf('<tbody')>=0)continue;let n=0,i=0,cut=-1;const fins=[];while(true){const j=corpo.indexOf('</tr>',i);if(j<0)break;n++;fins.push(j+5);if(n===LIM)cut=j+5;i=j+5}
    if(!best||n>best.n)best={a,a2,b,n,cut,corpo,fins}}
  if(!best)return h;
  const th=h.lastIndexOf('<thead',best.a);const cols=Math.max(1,th>=0?(h.slice(th,best.a).match(/<th[\s>]/g)||[]).length:1);
  if(J){/* um pedaço pedido pelo enchimento: só as linhas a..b, entre dois marcadores */const a=Math.max(0,Math.min(J.a,best.n)),b=Math.max(a,Math.min(J.b,best.n));
    return h.slice(0,best.a2)+'<tr data-v283a hidden></tr>'+best.corpo.slice(a?best.fins[a-1]:0,b?best.fins[b-1]:0)+'<tr data-v283b hidden></tr>'+h.slice(best.b)}
  if(todos){if(best.n<=GRANDE)return h;const tok=++vez;enche(k,tok,best.n);
    return h.slice(0,best.a2)+best.corpo.slice(0,best.fins[PASSO-1])+'<tr id="v283-enchendo" data-vez="'+tok+'"><td colspan="'+cols+'" style="text-align:center;padding:14px"><span class="sub">Mostrando <span data-v283n>'+NF(PASSO)+'</span> de '+NF(best.n)+' — carregando as demais…</span></td></tr>'+h.slice(best.b)}
  if(best.n<=LIM+20||best.cut<0)return h;
  const mais='<tr><td colspan="'+cols+'" style="text-align:center;padding:14px"><span class="sub">Mostrando '+LIM.toLocaleString('pt-BR')+' de '+best.n.toLocaleString('pt-BR')+' — use a busca para achar qualquer um</span> <button class="btn-soft ms-2" onclick="window.__v283todos[\''+k+'\']=1;renderMain()">Mostrar todas as '+best.n.toLocaleString('pt-BR')+'</button></td></tr>';
  return h.slice(0,best.a2)+best.corpo.slice(0,best.cut)+mais+h.slice(best.b)}catch(e){return h}}
function liga14(){let ok=true;['dbclientes','clientes','dbparceiros','focal','propostas','pospropostas','posgerencial','gerencial','entradas','programacao','chamados','lugar']/* v300 11/12: telas mais lentas da medição de velocidade (26c) também mostram 100 linhas + 'Mostrar todas' */.forEach(k=>{try{const f=SCREENS[k];if(typeof f!=='function'){ok=false;return}if(f.__v283)return;
  const g=function(){return corta(f.apply(this,arguments),k)};Object.keys(f).forEach(x=>{try{g[x]=f[x]}catch(e){}});g.__v283=1;SCREENS[k]=g}catch(e){ok=false}});return ok}
window.addEventListener('hashchange',()=>{const k=(location.hash||'').replace(/^#\/?/,'').split('/')[0];Object.keys(window.__v283todos).forEach(x=>{if(x!==k)delete window.__v283todos[x]})});

/* ───── ligação: depois de as camadas anteriores existirem ───── */
let tent=0;const ini=setInterval(()=>{const a=liga07(),b=liga02();liga14();if((a||T(()=>Q.demanda.__v283,0))&&(b||T(()=>T8.__v283,0))||++tent>120)clearInterval(ini)},250);
const _rm=window.renderMain;
if(typeof _rm==='function'){window.renderMain=function(){try{liga14()}catch(e){}const r=_rm.apply(this,arguments);try{painel();semSalario();ptbr()}catch(e){}return r};Object.keys(_rm).forEach(k=>{try{window.renderMain[k]=_rm[k]}catch(e){}})}
let _mo=0;new MutationObserver(()=>{if(_mo)return;_mo=setTimeout(()=>{_mo=0;painel();semSalario();ptbr()},120)}).observe(document.documentElement,{childList:true,subtree:true});
window.addEventListener('v172-pronta',()=>setTimeout(aplica11,3000));if(window.__v172pronto)setTimeout(aplica11,3000);
window.V283={painel,semSalario,aplica11};
})();
