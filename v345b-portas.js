/* =====================================================================================================
   v345b · TODO NÚMERO É UMA PORTA + ← → SÓ ACESOS QUANDO HÁ PARA ONDE IR + SVG PELO TECLADO (auditoria 21/12/2026)
   O que a auditoria achou (origin/main 2ffe73a, prototype-audit):
     · camada 19 "todo número é uma porta": 138 números em telas-resumo que não abriam nada —
         Comercial › Gestão / Resultado comercial / Negociações (bloco "O que já aconteceu"): os anos do gráfico e o total
           "R$ … vendidos" (5 por tela × 3 telas);
         Parâmetros › Trechos de transporte: as 4 tarifas;  Aprovações › Pré-vendas: a coluna Prob. (3);
         Ret/Troc › "Como uma mudança anda": as 6 etapas;  Financeiro › Regras: os 11 códigos de família + a regra 302.9;
         Pessoas & Cultura › Cultura: os 31 dias do calendário;  Base › Conferência Mestra: "349 linhas na planilha";
         Base › Lixeira: os 2 números grandes;  TAAG Care › Conferência AT: os 22 valores mês a mês + os 3 do bônus técnico;
         Financeiro › Resultado por obra › uma obra: avanço físico, "sobra hoje", a conta Vendido − gasto, as colunas
           "Na proposta"/"Falta", a margem, "Margem por frente" (v276) inteira, "Dinheiro da obra" e as propostas vinculadas;
         Estoque › produto: "Desconto máx.".
     · camada 12 "todo controle faz algo": "Página anterior" (topo) não fazia nada em Cadastros e Projetos. Causa: essas
         rotas se trocam por outra com history.replaceState (Projetos → Projetos › Obras; Cadastros → Base); a entrada
         anterior do histórico ficava IGUAL à atual, então voltar não mudava de tela — e o botão continuava aceso.
     · SVG: as fatias e o número do centro das roscas do Início (V130_open('v149:parc',…), V295.abrirClientes) ganham
         tabindex/role da v300, mas o Enter chamava el.click(), que não existe em elemento SVG (TypeError) — pelo teclado
         a fatia não abria. (No kit, o mesmo TypeError aparece porque ele também chama .click() no SVG: artefato do kit;
         o clique de mouse sempre funcionou.)
   Regra (Bruno): todo número que um gestor lê numa visão geral abre o detalhe que ele resume, já filtrado nele; número
   sem lista própria (razão, total, conta) abre os registros de que é feito. Um botão que não leva a lugar nenhum fica
   apagado (disabled), não aceso.
   O que mudou:
     A. Portas: depois de cada desenho do #main, os números sem porta das telas acima ganham porta (onclick + role=button
        + tabindex + Enter/Espaço), usando as telas e filtros que já existem: o filtro de ano do próprio bloco (V191),
        V191.go (a gaveta das fechadas), V161.abrirNeg (a negociação), as abas do Ret/Troc, Lançamentos filtrado por código
        (LX.f.cdc — o mesmo filtro do v248), V923.lanc / V923.ir (a página da obra), V156.ir (a tela de destino já
        filtrada nos registros do número, com a faixa "Mostrar tudo"), produtoForm (o mesmo "Editar" do produto). Onde não
        existe lista (dias do calendário, linhas da Planilha Mestra) abre um painel curto com os registros do número.
     B. ← → do topo: um rastreio próprio do histórico (as trocas por replaceState entram no rastreio); "voltar" pula as
        entradas iguais à tela atual (history.go(−n)) e fica disabled quando não há tela diferente antes; o mesmo para →.
     C. Enter/Espaço num SVG clicável (fatia, número do centro) dispara o clique de verdade, uma vez só.
     D. (fix-b2, 21/12/2026) Números DENTRO de frases: a v345a passa a embrulhar cada número de frase num <span class="v345n">
        (para não quebrar de linha). No build juntado isso fez a camada 19 achar 503 figuras sem porta em 308 rotas (40 nas 7
        telas principais). Agora cada um desses números abre os registros dele — código do plano de contas → Lançamentos;
        "Mostrando 60 de N" → a lista inteira; nº de proposta → a proposta; valor de uma negociação/obra/produto na linha →
        o registro; valor de um termo de ponte → a mesma lista do termo (pela contagem citada ou pela posição na ponte);
        total de um grupo → as propostas do grupo, já filtradas; "meta R$" → Base › Regras & metas com o campo em foco;
        parâmetro → o campo onde é digitado; o resto (exemplos de regra, endereços, nomes de modelo) → o painel curto
        "De onde vem", com a frase e as portas dos termos dela. Roda depois de cada desenho e depois da v345a (a escuta do
        #main pega os spans que ela cria), em qualquer ordem.
   Só apresentação/navegação: nenhum número, regra ou dado muda.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345bPortas)return;window.__v345bPortas=true;
const P=window.V345B=window.V345B||{};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'").replace(/"/g,'&quot;').replace(/</g,'\\x3c');
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const N0=v=>(+v||0).toLocaleString('pt-BR');
const txt=el=>el?String(el.innerText||el.textContent||'').replace(/\s+/g,' ').trim():'';
const BRL=c=>'R$ '+((+c||0)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const rota=()=>{const h=(location.hash||'#/home').replace(/^#\/?/,'').split('?')[0];const i=h.indexOf('/');return {k:i<0?h:h.slice(0,i),arg:i<0?'':decodeURIComponent(h.slice(i+1))}};
const rr=()=>{try{renderMain()}catch(e){try{render()}catch(_){}}};

/* ───────────────────────── estilo ───────────────────────── */
(function(){const s=document.createElement('style');s.id='v345b-css';s.textContent=
 `.v345b-porta{cursor:pointer;text-decoration:underline dotted;text-underline-offset:3px;text-decoration-thickness:1px}
 .v345b-porta:hover{text-decoration-style:solid}
 .v345b-porta:focus-visible{outline:2px solid var(--apple,#0071e3);outline-offset:2px;border-radius:4px}
 .pc-cal .d.v345b-porta{text-decoration:none}.pc-cal .d.v345b-porta:hover{background:rgba(0,113,227,.07)}
 .flow .st.v345b-porta{text-decoration:none}.flow .st.v345b-porta:hover{box-shadow:0 0 0 2px rgba(0,113,227,.35)}
 #v345b-ov{position:fixed;inset:0;z-index:200000;background:rgba(0,0,0,.32);display:flex;justify-content:flex-end}
 #v345b-pn{width:min(520px,100vw);height:100%;background:var(--card,#fff);color:var(--tx,#0f172a);display:flex;flex-direction:column;box-shadow:-18px 0 50px rgba(0,0,0,.22);border-radius:22px 0 0 22px;overflow:hidden}
 #v345b-pn .hd{padding:22px 24px 14px;border-bottom:1px solid var(--bd,#e5e7eb);display:flex;gap:12px;align-items:flex-start}
 #v345b-pn .hd .tt{flex:1;min-width:0}#v345b-pn .big{font-size:40px;font-weight:800;line-height:1.02;letter-spacing:-.03em}
 #v345b-pn .lb{font-size:17px;font-weight:700;margin-top:4px}#v345b-pn .sb{font-size:13px;color:var(--mut,#64748b);margin-top:3px}
 #v345b-pn .x{flex:none;width:34px;height:34px;border-radius:999px;border:0;background:rgba(120,120,128,.14);color:inherit;font-size:16px;cursor:pointer}
 #v345b-pn .go{display:block;width:100%;margin-top:12px;border:0;border-radius:14px;background:var(--apple,#0071e3);color:#fff;font-size:15px;font-weight:700;padding:12px 16px;cursor:pointer;text-align:left}
 #v345b-pn .sc{flex:1;min-height:0;overflow:auto;padding:8px 24px 28px}
 #v345b-pn .it{display:block;width:100%;text-align:left;border:0;border-bottom:1px solid var(--bd,#e5e7eb);background:none;color:inherit;padding:10px 2px;font-size:14px}
 #v345b-pn button.it{cursor:pointer}#v345b-pn button.it:hover{background:rgba(120,120,128,.08)}
 #v345b-pn .it small{display:block;color:var(--mut,#64748b);font-size:12px;margin-top:2px}
 #v345b-pn .vz{color:var(--mut,#64748b);font-size:14px;padding:14px 0}`;
 document.head.appendChild(s)})();

/* ───────────────────────── o painel curto (quando o número não tem uma lista própria) ───────────────────────── */
/* spec = {big, lb, sub, itens:[{t, s, on}], vazio, acao:{t, on}} — "on" é código JS (string) */
P.fechar=function(){const o=document.getElementById('v345b-ov');if(o){o.remove();try{if(P._foco&&P._foco.focus)P._foco.focus()}catch(e){}}};
P.painel=function(spec){P.fechar();P._foco=document.activeElement;P._acts=[];
  const act=on=>{P._acts.push(on);return P._acts.length-1};
  const ov=document.createElement('div');ov.id='v345b-ov';
  const it=(spec.itens||[]).map(x=>x.on?`<button type="button" class="it" data-a="${act(x.on)}"><b>${E(x.t)}</b>${x.s?`<small>${E(x.s)}</small>`:''}</button>`:`<div class="it"><b>${E(x.t)}</b>${x.s?`<small>${E(x.s)}</small>`:''}</div>`).join('');
  ov.innerHTML=`<div id="v345b-pn" role="dialog" aria-modal="true" aria-label="${E(spec.lb||'')}" tabindex="-1"><div class="hd"><div class="tt"><div class="big">${E(spec.big||'')}</div><div class="lb">${E(spec.lb||'')}</div>${spec.sub?`<div class="sb">${E(spec.sub)}</div>`:''}${spec.acao?`<button type="button" class="go" data-a="${act(spec.acao.on)}">${E(spec.acao.t)} ›</button>`:''}</div><button type="button" class="x" aria-label="Fechar">✕</button></div><div class="sc">${it||`<div class="vz">${E(spec.vazio||'Nada registrado.')}</div>`}</div></div>`;
  document.body.appendChild(ov);
  ov.addEventListener('click',e=>{if(e.target===ov||e.target.closest('.x')){P.fechar();return}const b=e.target.closest('[data-a]');if(!b)return;const code=P._acts[+b.getAttribute('data-a')];P.fechar();try{new Function(code)()}catch(err){console.error('v345b painel',err)}});
  const pn=ov.querySelector('#v345b-pn');try{pn.focus()}catch(e){}};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&document.getElementById('v345b-ov')){e.stopPropagation();P.fechar()}},true);

/* ───────────────────────── a porta ───────────────────────── */
function porta(el,code,tit){if(!el||!code)return false;
  el.setAttribute('onclick',code);el.setAttribute('role',el.tagName==='TD'?'button':'button');el.setAttribute('tabindex','0');el.classList.add('v345b-porta');
  if(tit&&!el.getAttribute('title'))el.setAttribute('title',tit);el.__v345b=1;return true}
/* Enter/Espaço numa porta desta camada: escuta na janela (antes das do documento, como a v300) e o clique sai uma vez só */
window.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;if(!t||!t.classList||!t.classList.contains('v345b-porta'))return;
  e.preventDefault();e.stopImmediatePropagation();t.click()},true);

/* os números que a auditoria lê como "figura": a folha com só o número (R$ · % · un.) */
const NUM=/^[−-]?\s?(R\$\s?)?[−-]?[\d.,]+%?(\s*(un\.?|m))?$/;
const ZERO=/^[−-]?\s?(R\$\s?)?0([.,]0+)?(\s*(un\.?|m))?$/;
const DOOR='a[href],[onclick],button,.rowlink';
const SOZINHO=/^[\sR$unm\d.,%−-]*[\d.,][\sR$unm\d.,%−-]*$/i;
function folhas(root){const out=[];if(!root)return out;
  root.querySelectorAll('*').forEach(e=>{if(e.children.length||e.__v345b)return;if(e.namespaceURI&&e.namespaceURI!=='http://www.w3.org/1999/xhtml')return;
    /* 26/12 (velocidade): innerText mede a tela a cada chamada; o texto cru já diz quando não pode ser número (tem letra fora de R$, un, m) */if(!SOZINHO.test(e.textContent))return;
    const t=txt(e);if(!t||!NUM.test(t)||ZERO.test(t))return;if(e.closest('thead,th,summary,h1,h2,h3,h4'))return;if(e.closest(DOOR))return;
    out.push(e)});return out}

/* ───────────────────────── ações (chamadas pelas portas) ───────────────────────── */
/* Lançamentos filtrado num código do plano de contas (o mesmo filtro que o v248 usa: LX.f.cdc casa o código e os filhos) */
P.lanc=function(o){const ok=T(()=>{if(!window.LX||!LX.f)return false;Object.keys(LX.f).forEach(k=>{LX.f[k]=''});if(o.cdc)LX.f.cdc=o.cdc;if(o.q)LX.f.q=o.q;if(o.obra)LX.f.obra=o.obra;if(o.tipo)LX.f.tipo=o.tipo;LX.f.per='tudo';LX.f.ini='';LX.f.fim='';LX.lim=60;return true},false);
  location.hash='#/finlanc';if(ok)setTimeout(rr,0)};
/* Parâmetros › tarifa de um trecho → onde a tarifa é digitada (RH › VT e VR · Tarifas), já com o campo em foco */
P.tarifa=function(nome){location.hash='#/colaboradores/beneficios';let n=0;const iv=setInterval(()=>{const i=[...document.querySelectorAll('#main input[type=number]')].find(x=>(x.getAttribute('aria-label')||'')===nome);
  if(i){clearInterval(iv);try{i.scrollIntoView({block:'center'});i.focus();i.select()}catch(e){}}else if(++n>30)clearInterval(iv)},150)};
/* Ret/Troc › as etapas → a aba que mostra as mudanças naquela etapa */
P.etapa=function(n){n=+n;if(n<=2){S.rtF=n===2?{st:'aberto'}:{};location.hash='#/rettroc/pedidos'}else if(n<=4){S.rtF2={};location.hash='#/rettroc/rettrocs'}else location.hash='#/rettroc/consolidados';setTimeout(rr,0)};
/* Cultura › um dia do calendário → o que há naquele dia */
P.dia=function(iso){const pc=T(()=>S.db.pc,{})||{};const ev=(pc.eventos||[]).filter(e=>e.data===iso);
  const an=pc.aniversarios||{};const md=iso.slice(5);const nome=pid=>T(()=>typeof pnome==='function'?pnome(pid):null,null)||T(()=>{const p=(S.db.pessoas||[]).find(x=>x.id===pid);return p&&p.nome},null)||pid;
  const itens=ev.map(e=>({t:e.titulo,s:({evento:'Evento',jogo:'Jogo',treinamento:'Treinamento'}[e.tipo]||'Evento')+' · '+dBR(e.data)})).concat(Object.keys(an).filter(pid=>an[pid]===md).map(pid=>({t:'🎂 '+nome(pid),s:'Aniversário',on:`location.hash='#/pcpessoas'`})));
  P.painel({big:dBR(iso),lb:itens.length===1?'1 item na agenda':N0(itens.length)+' itens na agenda',sub:'Eventos, jogos e aniversários do dia (Pessoas & Cultura › Cultura)',itens,vazio:'Nenhum evento ou aniversário neste dia.',
    acao:T(()=>typeof PCX==='object'&&typeof PCX.novoEvento==='function',false)?{t:'Novo evento neste dia',on:`V345B.novoEvento('${iso}')`}:null})};
P.novoEvento=function(iso){try{PCX.novoEvento()}catch(e){return}setTimeout(()=>{const d=[...document.querySelectorAll('input[type=date]')].filter(i=>i.getBoundingClientRect().width>0).pop();if(d){d.value=iso;d.dispatchEvent(new Event('input',{bubbles:true}));d.dispatchEvent(new Event('change',{bubbles:true}))}},80)};
/* Base › Conferência Mestra › "linhas na planilha" → as linhas da cópia do Painel de Controle */
P.mestra=function(){const D=window.V150_MESTRA||{rows:[]};const obras=(S.db.obras||[]).filter(o=>!o.merged_into);
  const achaObra=r=>{const ns=String(r.propostas||'').split(/[^0-9]+/).filter(x=>x.length>=4);if(!ns.length)return null;const p=(S.db.propostas||[]).find(p=>ns.includes(String(p.numero))&&p.obra_id);return p?obras.find(o=>o.id===p.obra_id):null};
  P.painel({big:N0(D.rows.length),lb:'linhas na planilha',sub:(D.fonte||'Planilha Mestra')+' — uma linha por obra; clique para abrir a obra',
    itens:D.rows.map(r=>{const o=achaObra(r);return {t:'Linha '+r.linha+' · '+(r.cliente||'sem nome'),s:[r.propostas?'propostas '+r.propostas:'sem número',r.status||'sem status',o?o.id:''].filter(Boolean).join(' · '),on:o?`location.hash='#/obras/${J(o.id)}'`:''}})})};
/* TAAG Care › Conferência AT: os atendimentos 2026 (todos, ou de um mês) → Relatórios gerenciais › Propostas, já filtrado */
const FONTE_AT='Controle de AT 2026 (Pós-venda)';
const atendimentos=m=>(S.db.propostas||[]).filter(p=>p.linha==='posvenda'&&p.at&&p.at.origem===FONTE_AT&&p.at.proposal_type==='AT'&&(!m||(p.at.fonteAT&&p.at.fonteAT.mes===m)));
P.at=function(m,lb){const xs=atendimentos(m);const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  const recs=xs.map(p=>({ids:[p.at.id,p.id].filter(Boolean),name:p.at.proposal_number||p.numero||p.at.name||'',h:'#/pospropostas/'+(p.at.id||p.id)}));
  /* o filtro de datas da própria tela cobre os atendimentos do número (a data de cadastro quase sempre é o mês da aba);
     a tabela "Reduzido" mostra receita e bônus linha a linha; "mostrar todas" (v283) para a lista não parar em 50 */
  const ds=xs.map(p=>String(p.at.created_at||'').slice(0,10)).filter(Boolean).sort();
  const nav=()=>{try{(window.__v283todos=window.__v283todos||{}).posgerencial=1}catch(e){}
    try{COP.pos.go('posgerencial','posgerencial',{tipo:'propostas',modo:'reduzido',de:ds[0]||'',ate:ds[ds.length-1]||''})}catch(e){location.hash='#/posgerencial'}};
  const limpa=()=>{try{window.__v283todos.posgerencial=0}catch(e){}try{COP.ui.posgerencial={tipo:'propostas'}}catch(e){}rr()};
  if(window.V156&&typeof V156.ir==='function')V156.ir({path:'#/posgerencial',lb:lb||(m?'Atendimentos de '+MES[m-1]+'/2026':'Atendimentos 2026'),unid:'atendimentos',recs,nav,limpa});else nav()};
/* a obra no Financeiro: as propostas vendidas dela (de que são feitos o vendido, a margem e a "Margem por frente") */
P.props=function(oid,lb){const d=T(()=>V923.dados(oid),null);const prs=(d&&d.prs&&d.prs.length?d.prs:(S.db.propostas||[]).filter(p=>p.obra_id===oid&&(p.estado==='vendida'||p.vendida_em)));
  if(prs.length===1){location.hash='#/editor/'+prs[0].id;return}
  if(prs.length&&window.V156&&typeof V156.propostas==='function'){V156.propostas(prs,lb||'Propostas vendidas da obra');return}
  T(()=>V923.ir('v923_props'))};
P.prop=function(numero,oid){const p=(S.db.propostas||[]).find(p=>String(p.numero)===String(numero)&&(!oid||p.obra_id===oid))||(S.db.propostas||[]).find(p=>String(p.numero)===String(numero));if(p)location.hash='#/editor/'+p.id;else P.props(oid)};
P.crono=function(oid){try{COP.ui.obra.tab='crono'}catch(e){}location.hash='#/obras/'+oid};

/* ───────────────────────── quem abre o quê (por tela) ───────────────────────── */
const R=[];
/* 1 · Comercial › Gestão (e Resultado comercial / Negociações, que mostram o mesmo bloco): "O que já aconteceu" */
R.push({quando:m=>m.querySelector('#v191-hist'),faz(m){const h=m.querySelector('#v191-hist');folhas(h).forEach(e=>{
  if(e.matches('.v191-al')){const a=txt(e);porta(e,`V191.ano='${J(a)}';renderMain()`,'Ver só '+a);return}
  const tile=e.closest('.v191-tile');if(tile){const big=tile.querySelector('.v191-big [onclick]');if(big)porta(e,big.getAttribute('onclick'),'Ver as negociações fechadas que somam este valor')}})}});
/* 2 · Parâmetros › Trechos de transporte (tarifa) */
R.push({rota:'parametros',faz(m){m.querySelectorAll('.card').forEach(c=>{if(!/^Trechos de transporte/.test(String(c.innerText||'').trim()))return;folhas(c).forEach(e=>{const row=e.parentElement&&e.parentElement.closest('li,div,tr');const b=row&&row.querySelector('b');const nome=b?txt(b):'';if(nome)porta(e,`V345B.tarifa('${J(nome)}')`,'Abrir a tarifa em RH › VT e VR')})})}});
/* 3 · Aprovações › Pré-vendas em aberto: Prob. → a negociação */
R.push({rota:'aprovacoes',faz(m){folhas(m).forEach(e=>{const tr=e.closest('tr');if(!tr)return;const b=tr.querySelector('[onclick*="COP.ope.prevenda("]');const mm=b&&/prevenda\('([^']+)'/.exec(b.getAttribute('onclick')||'');if(mm)porta(e,`V161.abrirNeg('${J(mm[1])}')`,'Abrir a negociação')})}});
/* 4 · Ret/Troc › Visão: "Como uma mudança anda" — cada etapa abre as mudanças que estão nela */
R.push({rota:'rettroc',faz(m){m.querySelectorAll('.flow .st .n').forEach(n=>{if(n.__v345b)return;const c=n.closest('.card');if(!c||!/COMO UMA MUDAN/i.test(String(c.innerText||'')))return;const st=n.closest('.st');const k=txt(n);if(st&&!st.getAttribute('onclick')){porta(st,`V345B.etapa(${+k||1})`,'Ver as mudanças nesta etapa');n.__v345b=1}})}});
/* 5 · Financeiro › Regras: um código do plano de contas → os lançamentos desse código */
R.push({rota:'finregras',faz(m){folhas(m).forEach(e=>{const t=txt(e);if(!/^\d{3}(\.\d+)*$/.test(t))return;const tr=e.closest('tr');const nome=tr&&tr.querySelector('td b');
  if(tr&&/^família/i.test(txt(tr)))porta(e,`V345B.lanc({cdc:'${J(t)}'})`,'Ver os lançamentos da família '+t);
  else porta(e,`V345B.lanc({cdc:'${J(t)}'})`,'Ver os lançamentos do código '+t+(nome&&nome!==e?' ('+txt(nome)+')':''))})}});
/* 6 · Pessoas & Cultura › Cultura: os dias do calendário */
R.push({rota:'pccultura',faz(m){m.querySelectorAll('.pc-cal .d').forEach(d=>{if(d.__v345b||d.getAttribute('onclick'))return;const b=d.querySelector('b');const n=+txt(b);if(!n)return;
  const cab=d.closest('.card')||m;const tt=String(cab.innerText||'').toLowerCase();const MES=['janeiro','fevereiro','março','abril','maio','junho','julho','agosto','setembro','outubro','novembro','dezembro'];
  let mes=null,ano=null;MES.forEach((x,i)=>{const r=new RegExp(x+' de (\\d{4})');const q=r.exec(tt);if(q&&mes==null){mes=i+1;ano=+q[1]}});
  if(!mes){const h=(typeof hoje==='function'?hoje():new Date().toISOString().slice(0,10));ano=+h.slice(0,4);mes=+h.slice(5,7)}
  const iso=ano+'-'+String(mes).padStart(2,'0')+'-'+String(n).padStart(2,'0');porta(d,`V345B.dia('${iso}')`,'Ver o que há em '+dBR(iso))})}});
/* 7 · Base › Conferência Mestra: "linhas na planilha" */
R.push({rota:'dbmestra',faz(m){folhas(m).forEach(e=>{const c=e.closest('.card');if(c&&/^LINHAS NA PLANILHA/i.test(String(c.innerText||'').trim()))porta(c.getAttribute('onclick')?e:c,'V345B.mestra()','Ver as linhas da planilha')})}});
/* 8 · Base › Lixeira: os dois números grandes → a lista logo abaixo */
R.push({rota:'dblixeira',faz(m){folhas(m).forEach(e=>{if(e.matches('.v155-big'))porta(e,`(function(){var c=document.querySelector('#main .v155-lx');if(c){c.scrollIntoView({behavior:'smooth',block:'start'});c.setAttribute('tabindex','-1');c.focus({preventScroll:true})}})()`,'Ver os itens da Lixeira')})}});
R.push({rota:'blixeira',faz(m){folhas(m).forEach(e=>{if(e.matches('.v155-big'))porta(e,`(function(){var c=document.querySelector('#main .v155-lx');if(c){c.scrollIntoView({behavior:'smooth',block:'start'})}})()`,'Ver os itens da Lixeira')})}});
/* 9 · TAAG Care › Conferência AT: mês a mês e bônus técnico → os atendimentos */
R.push({rota:'posconfat',faz(m){const MES=['jan','fev','mar','abr','mai','jun','jul','ago','set','out','nov','dez'];
  folhas(m).forEach(e=>{const c=e.closest('.card');if(!c)return;const t0=String(c.innerText||'').trim();
    if(/^2026: soma das linhas/.test(t0)){const tr=e.closest('tr');const td=tr&&tr.querySelector('td');const mm=td&&/^([a-zç]{3})\/2026/.exec(txt(td));const i=mm?MES.indexOf(mm[1]):-1;if(i>=0)porta(e,`V345B.at(${i+1})`,'Ver os atendimentos deste mês');return}
    if(/^Bônus técnico/.test(t0))porta(e,`V345B.at(0,'Atendimentos 2026 · bônus técnico')`,'Ver os atendimentos de que o bônus é calculado')})}});
/* 10 · Estoque › produto: "Desconto máx." → o mesmo "Editar" da ficha */
R.push({rota:'produto',faz(m,arg){if(!arg)return;folhas(m).forEach(e=>{const tr=e.closest('tr');const td=tr&&tr.querySelector('td');if(td&&/^Desconto m/i.test(txt(td))&&typeof window.produtoForm==='function')porta(e,`produtoForm('${J(arg)}')`,'Editar o desconto máximo do produto')})}});
/* 11 · Financeiro › Resultado por obra › uma obra */
R.push({rota:'fobras',faz(m,arg){if(!arg)return;const w0=m.querySelector('#v923_obra');const oid=(w0&&w0.getAttribute('data-obra'))||arg;const O=J(oid);const w=m;
  const props=`V345B.props('${O}')`;
  folhas(w).forEach(e=>{
    if(e.closest('#v923_avanco')){porta(e,`V345B.crono('${O}')`,'Ver as etapas da obra');return}
    const tiles=e.closest('#v923_tiles');if(tiles){porta(e,"V923.ir('v923_tab')",'Ver do que é feito: o vendido e o gasto, linha a linha');return}
    if(e.closest('#v923_ponte')){const t=String((e.parentElement||e).innerText||'');const i=[...(e.parentElement||e).querySelectorAll('b')].indexOf(e);porta(e,i===0&&/^Vendido/.test(t.trim())?props:"V923.ir('v923_tab')",i===0?'Ver as propostas vendidas':'Ver do que é feito');return}
    const vtr=e.closest('#v923_tab tr');if(vtr){const td=e.closest('td');const lb=td&&td.getAttribute('data-lb');const k=vtr.getAttribute('data-k');
      if(lb==='Realizado'&&k&&k!=='mg'&&k!=='tot'){porta(e,`V923.lanc('${O}',null,'saida')`,'Ver os lançamentos da obra');return}
      porta(e,props,'Ver na proposta (a margem dela)');return}
    if(e.closest('#v923_tab')){porta(e,props,'Ver as propostas de que a margem é calculada');return}
    if(e.closest('#v923_din')){porta(e,props,'Ver as propostas vendidas');return}
    if(e.closest('#v923_desp')){porta(e,`V923.lanc('${O}',null,'saida')`,'Ver os lançamentos da obra');return}
    const pv=e.closest('#v923_props');if(pv){const linha=e.closest('div,li,tr');const num=(/\b(\d{4,6})\b/.exec(txt(linha))||[])[1];porta(e,num?`V345B.prop('${J(num)}','${O}')`:props,'Abrir a proposta');return}
    porta(e,props,'Ver as propostas vendidas da obra (de que este número é feito)')})}});


/* ───────────────────────── 12 · números dentro de frases (v345a) ─────────────────────────
   A v345a embrulha cada número que está no meio de uma frase num <span class="v345n"> (para "R$ 5.471.149,43" nunca
   quebrar de linha — regra do Bruno, fica). Esses números viram figuras soltas que precisam abrir os registros deles.
   Ordem de decisão (a primeira que serve):
     a. código do plano de contas (100.1, 201.4, 203.2…) → Lançamentos filtrado nesse código;
     b. "Mostrando 60 de 2.102" → o "Mostrar todas" da própria lista (ou a lista, se já está inteira);
     c. número de proposta no texto ("nº 13178", "PROPOSTA 13.235") → a proposta;
     d. número numa linha/item que já abre um registro (nome da negociação, link da obra…) → o mesmo registro;
     e. valor de um grupo que a frase já abre ("R$ 11.980.665,54 = soma das vendas de 40 obras" → a porta "40 com valor");
     f. "meta R$ …" → onde a meta é digitada (Base › Regras & metas), com o campo em foco;
     g. valor que é um parâmetro digitado na mesma tela → o campo dele, em foco;
     h. a porta principal do cartão/bloco que contém a frase (a tela onde o número mora);
     i. sem nada disso (exemplo de regra, endereço, nome de modelo): o painel curto "de onde vem", com a frase e as
        portas dos termos dela. */
const NAVOK=/location\.hash|V130_open|V161_open|V130_go|V138_go|V156\.|V161\.abrirNeg|V305\.abre|V923\.|V191\.go|abrir|abre\(|irGrupo|\.go\(|V345B\./i;
const NAONAV=/excl|apag|remov|delete|purg|cancel|prevenda\(|confirm|salv|save|put\(|bdSet|toggle|Tog\(|\.form|novo|nova|add|cria|importa|imprimir|print|download|exporta/i;
function codigoDe(el){if(!el)return '';if(el.tagName==='A'&&el.getAttribute('href')&&/^#\//.test(el.getAttribute('href'))&&!el.getAttribute('onclick'))return `location.hash='${J(el.getAttribute('href'))}'`;return el.getAttribute('onclick')||''}
function navega(el){const c=codigoDe(el);if(!c)return false;if(NAONAV.test(c))return false;if(el.tagName==='BUTTON'&&!/abrir|ver|ficha/i.test(txt(el)))return false;return NAVOK.test(c)||(el.tagName==='A'&&/^#\//.test(el.getAttribute('href')||''))}
const portasEm=root=>[...root.querySelectorAll('a[href],[onclick]')].filter(x=>!x.closest('select')&&navega(x));
const numDe=s=>+String(s).replace(/[^\d,]/g,'').replace(',','.');
P.mostrarTudo=function(el){const box=el&&el.closest('.card,div');const b=box&&[...(box.parentElement||box).querySelectorAll('button')].find(x=>/^Mostrar (todas|todos|mais)/i.test(txt(x)));
  if(b){b.click();return}const t=document.querySelector('#main table, #main .tbl');if(t)t.scrollIntoView({behavior:'smooth',block:'start'})};
P.metas=function(v){location.hash='#/dblistas/regras';let n=0;const iv=setInterval(()=>{const ins=[...document.querySelectorAll('#main input')].filter(i=>i.offsetParent);
  const alvo=ins.find(i=>v&&numDe(i.value)===v)||[...document.querySelectorAll('#main .card')].find(c=>/Metas anuais/.test(c.innerText||''));
  if(alvo||++n>30){clearInterval(iv);if(alvo)try{alvo.scrollIntoView({block:'center'});if(alvo.focus)alvo.focus()}catch(e){}}},150)};
P.foco=function(id){const i=document.querySelector('[data-v345b-foco="'+id+'"]');if(i)try{i.scrollIntoView({block:'center'});i.focus();if(i.select)i.select()}catch(e){}};
P.grupo=function(id){const g=(P._grp||{})[id];if(g)V156.propostas(g.ps,g.lb)};
P.frase=function(id){const el=document.querySelector('[data-v345b-f="'+id+'"]');if(!el)return;const fr=el.closest('li,p,td,.sub,.vx-ponte,.v161-ponte,div')||el.parentElement;
  const its=portasEm(fr).filter(d=>d!==el&&!/V345B\.frase\(/.test(codigoDe(d))).map(d=>({t:txt(d)||d.getAttribute('title')||'abrir',s:'abre a lista deste termo',on:codigoDe(d)}));
  P.painel({big:txt(el),lb:'De onde vem este número',sub:txt(fr).slice(0,400),itens:its,vazio:'É um valor de regra, de exemplo ou de identificação (não é a soma de registros): a frase acima diz de onde ele vem.'})};
let fseq=0;
function dentroDeFrase(e){
  const t=txt(e);const m=document.getElementById('main');
  /* a · código do plano de contas */
  if(/^[1-8][01]\d(\.\d{1,2})?$/.test(t)&&!/^\d{3}$/.test(t)||/^[1-8][01]\d$/.test(t)&&/c[oó]digo|fam[ií]lia|=\s*$|\/\s*$/i.test(((e.previousSibling&&e.previousSibling.textContent)||'').slice(-12)))return [`V345B.lanc({cdc:'${J(t)}'})`,'Ver os lançamentos do código '+t,'codigo'];
  /* b · "Mostrando 60 de 2.102" (só a frase da própria contagem) */
  const pe=e.parentElement;const pet=txt(pe);
  if(/^Mostrando\s+[\d.]+\s+de\s+[\d.]+/.test(pet)&&pet.indexOf(t)>=0&&pet.length<160)return ['V345B.mostrarTudo(this)','Ver a lista inteira','mostrando'];
  /* b2 · "A COMPRAR": a lista dele mora em Cotações (regra de 08/11) */
  if(e.closest('.v167-big')&&/A COMPRAR/i.test(txt(e.closest('.card')||pe))||/cartão A COMPRAR/i.test(pet))return [`location.hash='#/cotacoes'`,'Ver a lista do que falta comprar (Cotações)','acomprar'];
  /* c · número de proposta escrito na mesma linha */
  const pm=/(?:\bn[ºo°]\s*|PROPOSTA(?: AT)?\s+)([\d.]+(?:-[A-Z])?)/i.exec(pet);
  if(pm&&pet.length<300){const num=pm[1].replace(/\./g,'');const p=(S.db.propostas||[]).find(x=>String(x.numero)===num)||(S.db.propostas||[]).find(x=>x.at&&String(x.at.proposal_number).replace(/\./g,'')===num);
    if(p)return [p.at&&p.linha==='posvenda'?`location.hash='#/pospropostas/${J(p.at.id||p.id)}'`:`location.hash='#/editor/${J(p.id)}'`,'Abrir a proposta '+pm[1],'proposta']}
  /* c2 · total de um grupo ("37 ligadas · R$ 3.044.489"): as propostas listadas logo abaixo dele */
  const chip=e.closest('.chip');if(chip&&chip.parentElement){const nums=[];let on=false;for(const c of chip.parentElement.children){if(c===chip){on=true;continue}if(!on)continue;if(c.classList.contains('chip')||c.querySelector('.chip'))break;
      const re=/\bn[ºo°]\s*(\d+(?:-[A-Z])?)/g;let q;while((q=re.exec(txt(c))))nums.push(q[1])}
    const ps=nums.map(n=>(S.db.propostas||[]).find(x=>String(x.numero)===n)).filter(Boolean);
    if(ps.length&&window.V156&&typeof V156.propostas==='function'){const id='g'+(++fseq);P._grp=P._grp||{};P._grp[id]={ps,lb:txt(chip).slice(0,80)};return [`V345B.grupo('${id}')`,'Ver as '+ps.length+' propostas deste grupo','grupo-props']}}
  /* f · meta */
  const antes0=((e.previousSibling&&e.previousSibling.textContent)||'')+'';
  if(/meta[^.]{0,40}$/i.test(antes0)||/^\s*de meta/i.test(((e.nextSibling&&e.nextSibling.textContent)||''))||/^\/\s*$/.test(antes0.slice(-3))&&/META/i.test(txt(e.closest('.card')||pe)))return [`V345B.metas(${numDe(t)||0})`,'Abrir onde a meta é definida (Base › Regras & metas)','meta'];
  /* g · parâmetro digitado na mesma tela */
  {const card=e.closest('.card');const v=numDe(t);if(v&&card){const inp=[...card.querySelectorAll('input')].find(i=>i.type!=='checkbox'&&(numDe(i.value)===v||+i.value===v));if(inp){const id='f'+(++fseq);inp.setAttribute('data-v345b-foco',id);return [`V345B.foco('${id}')`,'Ir ao campo onde este valor é digitado','parametro']}}}
  /* p · ponte paralela: "104 vendas = 91 + 5 + … · R$ T = R$ a + R$ b + …" — o n-ésimo valor é o do n-ésimo termo */
  const fr0=pe.closest('.vx-ponte,.v161-ponte,.v161-sp,.v167-ponte,.sub,li,p,div')||pe;
  {const D=portasEm(fr0).filter(x=>!/R\$/.test(txt(x)));const M=[...fr0.querySelectorAll('.v345n')].filter(x=>/R\$/.test(txt(x))&&!x.closest(DOOR));const i=M.indexOf(e);
    if(i>=0&&D.length>=2&&M.length===D.length)return [codigoDe(D[i]),'Ver os registros deste valor ('+txt(D[i])+')','paralelo']}
  /* d · a linha/item já abre um registro */
  const REGRE=/#\/[a-z0-9_]+\/[^'"\s)]+|abre\(|abrir\(|abrirNeg|V138_go\('#\/[a-z0-9_]+\/|editor\//i;
  {const tr=e.closest('tr');if(tr){const id=tr.getAttribute('data-row')||tr.getAttribute('data-id');if(id&&(S.db.produtos||[]).some(p=>p.id===id))return [`location.hash='#/bproduto/${J(id)}'`,'Abrir o produto','linha']}}
  for(let c=e.closest('tr,li,.rowlink')||pe,k=0;c&&c!==m&&k<5;c=c.parentElement,k++){if(txt(c).length>400)break;const ds=portasEm(c).filter(x=>x!==e&&REGRE.test(codigoDe(x)));if(new Set(ds.map(codigoDe)).size>1&&c.tagName!=='TR')break;const d=ds[0];if(d)return [codigoDe(d),d.getAttribute('title')||'Abrir o registro desta linha','linha'];if(c.tagName==='TR')break}
  /* e · valor de um grupo que a frase já abre */
  const fr=e.parentElement.closest('.vx-ponte,.v161-ponte,.v161-sp,.v167-ponte,div,p,li')||e.parentElement;
  const depois=[];for(let n=e.nextSibling,k=0;n&&k<6;n=n.nextSibling,k++){depois.push(n.textContent||'');if(depois.join('').length>90)break}
  const dt=depois.join('').slice(0,90);const cm=/^\s*(?:=|ao|de|em|sobre|·)?[^=+·]{0,45}?\b(?:de|sobre|em)\s+(\d[\d.]*)\s/.exec(dt);
  if(cm){const n=cm[1];const d=portasEm(fr).find(x=>x!==e&&new RegExp('^'+n.replace(/\./g,'\\.')+'\\b').test(txt(x)));if(d)return [codigoDe(d),'Ver os registros deste valor ('+txt(d)+')','grupo']}
  /* e2 · ponte "sem propósito": o custo é o da mesma lista */
  if(fr.closest('.v161-sp')){const d=portasEm(fr.closest('.v161-sp'))[0];if(d)return [codigoDe(d),'Ver os itens sem propósito (o custo é a soma deles)','grupo']}
  /* h · a porta principal do cartão/bloco */
  for(let c=fr;c&&c!==m;c=c.parentElement){if(c.matches('.card,.vx-tile,.vx149-box,.bn-card,.col-12,.col-lg-6,.col-md-4,section')){const hd=[...c.querySelectorAll('h4,h5,h6,.lb,.v167-h,.card-title')].map(h=>h.closest('[onclick],a[href]')||h.querySelector('[onclick],a[href]')).find(x=>x&&navega(x));
      const d=hd||(c.getAttribute('onclick')&&navega(c)?c:null);if(d)return [codigoDe(d),'Abrir a tela onde este número mora','cartao']}
    if(c.matches('.card'))break}
  /* i · o painel curto da frase */
  const id='n'+(++fseq);e.setAttribute('data-v345b-f',id);return [`V345B.frase('${id}')`,'De onde vem este número','frase']}
function frases(m){m.querySelectorAll('.v345n').forEach(e=>{if(e.__v345b||e.children.length)return;if(e.closest(DOOR))return;if(e.closest('thead,th,summary,h1,h2,h3,h4'))return;
  const t=txt(e);if(!t||!NUM.test(t.replace(/×$/,''))&&!/^[\d.]+$/.test(t))return;if(ZERO.test(t))return;
  let r=null;try{r=dentroDeFrase(e)}catch(err){console.error('v345b frase',err)}
  if(r&&r[0]){porta(e,r[0],r[1]);e.setAttribute('data-v345b-regra',r[2])}})}

/* ───────────────────────── o laço: depois de cada desenho do #main ───────────────────────── */
function passo(){const m=document.getElementById('main');if(!m)return;const {k,arg}=rota();
  R.forEach(r=>{try{if(r.rota&&r.rota!==k)return;if(r.quando&&!r.quando(m))return;r.faz(m,arg)}catch(e){console.error('v345b',e)}});
  try{frases(m)}catch(e){console.error('v345b frases',e)}
  try{svgFoco(m)}catch(e){}}
P.passo=passo;
/* o #main é trocado por outro elemento durante a abertura do sistema: a escuta segue sempre o #main ATUAL */
let agendado=false,ligado=null;/* na mesma volta do desenho (microtarefa), antes de qualquer outra tarefa ler a tela */
const mo=new MutationObserver(()=>{if(agendado)return;agendado=true;Promise.resolve().then(()=>{agendado=false;mo.disconnect();ligado=null;try{passo()}finally{liga()}})});
function liga(){const m=document.getElementById('main');if(!m||m===ligado)return;mo.disconnect();mo.observe(m,{childList:true,subtree:true});ligado=m}
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',()=>{passo();liga()});else{passo();liga()}
window.addEventListener('hashchange',()=>setTimeout(()=>{liga();passo()},0));
setInterval(()=>{const m=document.getElementById('main');if(m&&m!==ligado){liga();passo()}},800);

/* ───────────────────────── B · ← → do topo ───────────────────────── */
(function(){const H={l:[location.hash||'#/home'],i:0,pend:null};P._hist=H;
  const back=()=>document.getElementById('nav-back'),fwd=()=>document.getElementById('nav-forward');
  /* telas que se redirecionam ao abrir (Cadastros → Base › Produtos → …): a entrada vale pelo lugar onde a tela PARA */
  const REDIR={};const ef=h=>{let x=h,n=0;while(REDIR[x]&&REDIR[x]!==x&&n++<5)x=REDIR[x];return x};
  const passosAtras=()=>{const c=ef(location.hash||'#/home');for(let k=1;H.i-k>=0;k++)if(ef(H.l[H.i-k])!==c)return k;return 0};
  const passosFrente=()=>{const c=ef(location.hash||'#/home');for(let k=1;H.i+k<H.l.length;k++)if(ef(H.l[H.i+k])!==c)return k;return 0};
  function pinta(){const b=back(),f=fwd();if(b){const off=!passosAtras();b.disabled=off;b.style.opacity=off?'.35':'';b.setAttribute('aria-disabled',off?'true':'false')}
    if(f){const off=!passosFrente();f.disabled=off;f.style.opacity=off?'.35':'';f.setAttribute('aria-disabled',off?'true':'false')}}
  P.pintaNav=pinta;
  /* location.replace('#/x') (ex.: Cadastros → Base › Produtos) também dispara hashchange, mas não cria entrada: o tamanho do
     histórico não cresce — aí a entrada ATUAL muda, não se empilha outra */
  let len=history.length;
  window.addEventListener('hashchange',()=>{const h=location.hash||'#/home';const L=history.length;const cresceu=L>len;len=L;
    if(H.pend!=null){H.i=H.pend;H.pend=null;H.l[H.i]=h}
    else if(!cresceu&&H.i>0&&H.l[H.i-1]===h)H.i--;else if(!cresceu&&H.i<H.l.length-1&&H.l[H.i+1]===h)H.i++;
    else if(!cresceu&&H.i===H.l.length-1&&H.l.length>1)H.l[H.i]=h;
    else{H.l=H.l.slice(0,H.i+1);H.l.push(h);H.i=H.l.length-1}
    pinta();setTimeout(pinta,0);
    /* uma tela que se redireciona logo depois de abrir: a entrada atual passa a ser onde ela parou (e fica aprendido) */
    const i0=H.i;setTimeout(()=>{if(H.pend!=null||H.i!==i0)return;const agora=location.hash||'#/home';if(h!==agora)REDIR[h]=agora;H.l[H.i]=agora;pinta()},400)});
  /* uma tela que se troca por outra (replaceState) muda a entrada ATUAL — o rastreio acompanha */
  const rs=history.replaceState;history.replaceState=function(st,t,url){const antes=location.hash||'#/home';const r=rs.apply(this,arguments);const agora=location.hash||'#/home';if(antes!==agora)REDIR[antes]=agora;setTimeout(pinta,0);return r};
  /* o clique: pula as entradas iguais à tela atual; nunca chama history.back() à toa */
  function arma(){const b=back(),f=fwd();if(!b||!f)return false;if(b.__v345b)return true;b.__v345b=f.__v345b=1;
    b.onclick=function(){const k=passosAtras();if(!k){pinta();return}const antes=location.hash;H.pend=H.i-k;history.go(-k);
      /* a entrada de destino reabriu a mesma tela (redirecionou de volta): volta mais uma, se houver */
      setTimeout(()=>{if(location.hash!==antes)return;if(H.pend!=null){H.i=H.pend;H.pend=null}H.l[H.i]=antes;const k2=passosAtras();if(k2){H.pend=H.i-k2;history.go(-k2)}else pinta()},700)};
    f.onclick=function(){const k=passosFrente();if(!k){pinta();return}H.pend=H.i+k;history.go(k)};
    /* camadas antigas que repintam os botões (v137, índice) rodam antes: esta pintura vem por último */
    const o=new MutationObserver(()=>{const want=!passosAtras(),wf=!passosFrente();if(b.disabled!==want||f.disabled!==wf)pinta()});o.observe(b,{attributes:true,attributeFilter:['disabled']});o.observe(f,{attributes:true,attributeFilter:['disabled']});
    pinta();return true}
  if(!arma()){let n=0;const iv=setInterval(()=>{if(arma()||++n>40)clearInterval(iv)},250)}
  setTimeout(pinta,1600)})();

/* ───────────────────────── C · SVG clicável pelo teclado ───────────────────────── */
/* Fica na janela (antes das escutas do documento): a v300 chamava el.click() — que não existe em SVG — e a v298 disparava
   o clique de novo na sua área; aqui o clique sai uma vez só e as outras escutas não veem esta tecla. */
window.addEventListener('keydown',e=>{if(e.key!=='Enter'&&e.key!==' ')return;const t=e.target;
  if(!t||!(t instanceof SVGElement)||!t.hasAttribute('onclick'))return;
  e.preventDefault();e.stopImmediatePropagation();t.dispatchEvent(new MouseEvent('click',{bubbles:true,cancelable:true,view:window}))},true);
/* fatias e número do centro que ainda não têm foco nem papel (a v300 só cuida dos que aparecem depois dela) */
function svgFoco(m){if(!m)return;m.querySelectorAll('svg [onclick]').forEach(el=>{if(!el.hasAttribute('tabindex'))el.setAttribute('tabindex','0');if(!el.getAttribute('role'))el.setAttribute('role','button');
  if(!el.getAttribute('aria-label')){const ti=el.querySelector('title');const n=ti?txt(ti):txt(el);if(n)el.setAttribute('aria-label',n)}})}
})();
