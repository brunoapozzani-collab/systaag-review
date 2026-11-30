/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v915) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* v915 · DESPESA FIXA É SÓ O QUE É FIXO (21/11/2026 — Bruno: "cliquei em Despesas fixas na DRE e apareceu bolo, marketing…")
   O defeito: a DRE punha em "Despesas fixas" TUDO o que tem código 3xx, 311 ou 50x — pela família do código, sem olhar a
   natureza da despesa. Bolo para arquiteto (311.3), brindes, festas, material de escritório, "Diversos" (308.16) caíam como
   fixos, embora a própria Thaís marque cada linha da planilha como FIXO ou VARIÁVEL (coluna "FIXO/VARIÁVEL").
   A regra agora (a coluna dela é a verdade — "every column has a reason"):
   · cada lançamento das famílias de despesa (3xx, 311, 50x, impostos administrativos) é FIXO ou VARIÁVEL:
       1) o que a Thaís marcou na linha (FIXO / VARIÁVEL);
       2) se a linha veio sem marca (ou nasceu no ERP), a natureza que esse CÓDIGO tem na planilha dela (a maioria, em R$);
       3) se o código nunca foi marcado, a da FAMÍLIA; se nem a família, fixo.
   · o FIXO continua em "(−) Despesas fixas", abaixo da margem;
   · o VARIÁVEL vai para "(−) Despesas variáveis", junto com Comissão e RT — antes da margem de contribuição
     (margem de contribuição = receita − tudo o que é variável). O EBITDA e o Resultado não mudam: só a separação.
   · clicar em cada linha continua abrindo exatamente os lançamentos dela (v914). */
(function(){
'use strict';
if(window.__v915)return; window.__v915=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const norm=s=>String(s??'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().trim();
const V=window.V915={};

/* ── a natureza de cada lançamento ── */
const marca=l=>{ if(!l)return ''; const n=norm(l.natureza||l.fixo_planilha||''); return n.startsWith('fix')?'fixo':n.startsWith('var')?'variavel':''; };
let MAPA=null, MAPA_N=-1;
V.mapa=()=>{ const ls=T_(()=>S.db.fin.lancamentos,[])||[]; if(MAPA&&MAPA_N===ls.length)return MAPA;
  const cod={}, fam={};
  const add=(o,k,n,v)=>{ if(!k)return; o[k]=o[k]||{fixo:0,variavel:0}; o[k][n]+=Math.abs(+v||0); };
  ls.forEach(l=>{ const n=marca(l); if(!n)return; const c=String(l.cdc||'').trim(); add(cod,c,n,l.valor); add(fam,c.split('.')[0],n,l.valor); });
  const dec=o=>Object.fromEntries(Object.entries(o).map(([k,x])=>[k,x.variavel>x.fixo?'variavel':'fixo']));
  MAPA={cod:dec(cod),fam:dec(fam)}; MAPA_N=ls.length; return MAPA; };
V.doCodigo=c=>{ c=String(c||'').trim(); const M=V.mapa(); return M.cod[c]||M.fam[c.split('.')[0]]||'fixo'; };
V.natureza=(l,cdc)=>marca(l)||V.doCodigo(cdc!=null?cdc:(l&&l.cdc));

/* ── a linha da DRE (a mesma regra da v914, com o variável separado) ── */
const _linha=V914.linha;
V914.linha=p=>{ const k=_linha(p); if(k!=='fixas')return k; const l=p&&p.l; return V.natureza(l,p.cdc||(l&&l.cdc))==='variavel'?'varop':'fixas'; };

/* ── a DRE gerencial: tira o variável das fixas e põe nas variáveis ── */
V.varop=(m,uni)=>{ const ym=String(m||'').slice(0,7); if(!/^\d{4}-\d{2}$/.test(ym))return 0;
  /* as mesmas peças que a DRE soma e que o clique abre (V914.pecas) — um só conjunto, sem segunda conta */
  let s=0; (T_(()=>V914.pecas(ym,uni||''),[])||[]).forEach(p=>{ if(_linha(p)!=='fixas')return; const l=p.l; if(V.natureza(l,p.cdc||(l&&l.cdc))!=='variavel')return; s-=(p.tipo==='entrada'?+p.valor:-(+p.valor)); });
  return r2(s); };
if(typeof FS==='object'&&typeof FS.dre==='function'&&!FS.dre.__v915){ const _d=FS.dre;
  const w=function(m,uni){ const d=_d.apply(this,arguments); if(!d||typeof d!=='object'||d.__v915)return d;
    T_(()=>{ const v=V.varop(m,uni||''); d.varop=v; d.fixas=r2((+d.fixas||0)-v); d.variaveis=r2((+d.comissao||0)+(+d.rt||0)+v);
      d.mc=r2((+d.recLiq||0)-(+d.cmv||0)-(+d.diretos||0)-d.variaveis); d.mcPct=d.receita?d.mc/d.receita:0;
      d.ebitda=r2(d.mc-d.fixas); d.res=r2(d.ebitda-(+d.financeiro||0)); d.__v915=true; }); return d; };
  w.__v915=true; FS.dre=w; }

/* ── a tela da DRE: a linha nova, com a sua porta ── */
const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
T_(()=>{ const f=SCREENS.dre; if(!f||f.__v915)return; const w=function(){ const h=f.apply(this,arguments); if(typeof h!=='string')return h; return T_(()=>{
  const d=document.createElement('div'); d.innerHTML=h;
  const on=[...d.querySelectorAll('button.on')]; const mm=on.map(b=>/dreSet\('m','([^']+)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean); const uu=on.map(b=>/dreSet\('u','([^']*)'\)/.exec(b.getAttribute('onclick')||'')).find(Boolean);
  const m=mm?mm[1]:T_(()=>today().slice(0,7),''); const uni=uu?uu[1]:''; const D=FS.dre(m,uni); const Rb=+D.receita||1;
  const tb=d.querySelector('#fs_dre tbody'); if(!tb)return d.innerHTML;
  const tr=[...tb.querySelectorAll('tr')];
  const linhaVar=tr.find(r=>/Despesas variáveis/i.test(r.children[0]&&r.children[0].textContent||''));
  if(linhaVar){ linhaVar.children[0].textContent='(−) Despesas variáveis';
    let ult=linhaVar; while(ult.nextElementSibling&&/^\s*(Comissão|RT)\s*$/.test(ult.nextElementSibling.children[0].textContent))ult=ult.nextElementSibling;
    const n=document.createElement('tr'); n.style.fontSize='12px'; n.id='v915var';
    n.innerHTML=`<td style="padding-left:22px">Despesas variáveis operacionais <span class="sub">(marketing, brindes, eventos, material, diversos…)</span></td><td class="text-end sub" style="color:${D.varop<0?'#dc3545':'inherit'}">${R(D.varop)}</td><td class="text-end sub">${((D.varop/Rb)*100).toLocaleString('pt-BR',{maximumFractionDigits:1})}%</td>`;
    n.setAttribute('onclick',`V914.dre('${m}','${uni}','varop','Despesas variáveis operacionais')`); n.style.cursor='pointer'; n.title='ver exatamente os lançamentos deste número';
    ult.after(n); }
  const fx=tr.find(r=>/Despesas fixas/i.test(r.children[0]&&r.children[0].textContent||''));
  if(fx){ fx.children[0].innerHTML='(−) Despesas fixas <span class="sub" style="font-size:11.5px">(só o que é fixo)</span>'; }
  /* a ponte ao lado diz a mesma conta */
  d.querySelectorAll('.card').forEach(c=>{ const h6=c.querySelector('h6'); if(!h6||h6.textContent.trim()!=='Ponte')return; const x=c.querySelector('div[style]');
    if(x)x.innerHTML=`Receita ${R(D.receita)} − deduções ${R(D.deducoes)} = <b>${R(D.recLiq)}</b><br>− CMV ${R(D.cmv)} − diretos ${R(D.diretos)} − variáveis ${R(D.variaveis)} <span class="sub">(comissão ${R(D.comissao)} + RT ${R(D.rt)} + operacionais ${R(D.varop)})</span> = <b>${R(D.mc)}</b><br>− fixas ${R(D.fixas)} = <b>${R(D.ebitda)}</b><br>− financeiro ${R(D.financeiro)} = <b>${R(D.res)}</b>`; });
  /* "De onde vem o dado" */
  d.querySelectorAll('li').forEach(li=>{ if(/Fixas<\/b>\s*=\s*3xx/.test(li.innerHTML))li.innerHTML=li.innerHTML.replace(/<b>Fixas<\/b>\s*=\s*3xx, 311, 50x/,'<b>Despesas variáveis operacionais</b> = 3xx, 311, 50x marcados VARIÁVEL · <b>Fixas</b> = os marcados FIXO (a natureza de cada lançamento; sem marca, vale a natureza que o código já teve; sem histórico, fixo)'); });
  return d.innerHTML; },h); }; w.__v915=true; SCREENS.dre=w; });
})();
/* v915 · Saldos das contas: os cinco totais do topo também abrem o que somam (layer 19 — "todo número é uma porta") */
(function(){
'use strict';
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
/* v248: aqui todo lançamento é gravado em R$ (conta em US$/€ guarda o valor na moeda + o câmbio do dia, e o Valor é em reais) — então toda conta soma em reais */
const moedaDe=()=>'BRL';
const moedaDaConta=n=>T_(()=>(S.db.contas.find(c=>c.nome===n)||{}).moeda,'')||'BRL';
window.V915S={ abrir(tipo){ T_(()=>{ const cs=S.db.contas.map(c=>c.nome).filter(n=>n!=='SALDO DE ABERTURA (TOTAL)'&&moedaDe(n)==='BRL');
    Object.keys(LX.f).forEach(k=>{ if(!['per','ini','fim'].includes(k))LX.f[k]=''; }); LX.f.conta=cs; LX.f.tipo=tipo||''; LX.f.per='tudo'; LX.f.ini=''; LX.f.fim=''; LX.lim=60; });
  location.hash=tipo==='inicio'?'#/fcontas/contas':'#/finlanc'; } };
const f=SCREENS.fsaldos; if(!f||f.__v915)return;
const w=function(){ const h=f.apply(this,arguments); if(typeof h!=='string')return h; return T_(()=>{ const d=document.createElement('div'); d.innerHTML=h;
  const MAP={'SALDO INICIAL':'inicio','+ ENTRADAS':'entrada','− SAÍDAS':'saida','± TRANSFERÊNCIAS':'transferencia','= HOJE':''};
  d.querySelectorAll('.card').forEach(c=>{ const lb=c.querySelector('.sub'); if(!lb)return; const k=lb.textContent.trim(); if(!(k in MAP))return;
    c.setAttribute('onclick',`V915S.abrir('${MAP[k]}')`); c.style.cursor='pointer'; c.title=MAP[k]==='inicio'?'ver o saldo inicial de cada conta':'ver os lançamentos em reais que somam este número'; });
  return d.innerHTML; },h); };
w.__v915=true; SCREENS.fsaldos=w;
})();
