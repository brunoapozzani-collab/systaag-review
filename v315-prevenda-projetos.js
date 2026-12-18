/* v315 · PRÉ-VENDAS E PROJETOS DEPOIS DA AUDITORIA — 16/12/2026 (Bruno, 16:05 e 17:23)
   "there are a lot of things there that needs fixing" · "do what you need to do to fix everything that you got from the audit"

   O que a auditoria (prototype-audit, 16/12) achou nestes dois departamentos e o que esta camada conserta.
   O que é REGRA foi consertado na função (index.html, v123-flow, v161e, v234 — procure "v315"); aqui fica o que é tela.

   1. PRANCHETA saiu do menu (era a tela antiga; quebrava e voltava ao Painel). #/projetos abre Projetos por obra.
   2. CARTÃO = A SUA LISTA: os cartões do Painel de projetos (4 · 32 · 0 e a ponte 4/32/32/1) abriam um painel com as
      8 "últimas notas" ("32 no número · 8 na lista"). Agora abrem Projetos por obra, já filtrado.
   3. O número de PROSPECÇÃO abria Propostas com todas (1.382). Agora mostra as obras em prospecção em Projetos por obra.
   4. "#REF!" da planilha não aparece mais na tela.
   5. ATRASADOS: Painel e Cronograma diziam 0 com dezenas de obras vencidas na cadeia. O número agora soma as duas
      regras (prazo dado no app + prazo da cadeia) e mostra a conta; o clique lista as obras.
   6. PROJETISTAS: o cabeçalho contava texto da planilha ("-", "Mitsuo/Ricardo"). Agora conta nomes.
   7. As HORAS lançadas para uma obra aparecem na página da obra.
   8. ACESSO: quem só consulta Projetos não grava mais em Projetos. O Pré-vendas grava só o Diagrama de equipamentos —
      e faz isso na própria tela de Pré-vendas. Custo da hora: só Financeiro e Gestor.
   9. Painel de projetos: saem a lista "Últimas notas" (visão geral mostra número, não lista — regra de 08/11) e o
      cartão de texto "Cadeia de Projetos"; a conta longa com a planilha fica recolhida; os cartões não se cortam mais.
  10. Página da obra: "SP SP" vira "SP"; datas com ano de 2 dígitos viram dd/mm/aaaa (regra de 29/11).
  11. Horas de projeto: a frase da conta saiu de dentro da grade (empurrava o 1º cartão para a linha de baixo).
  12. Cronograma: o filtro "Mês de envio" deixa de pedir AAAA-MM digitado.

   A CADEIA DE APROVAÇÃO (Bruno, 17:23): "pre-venda, aprove then Gerente (rodolfo or any other gerente so basically
   delete names), then financeiro (delete thais name) which makes it go to all the departments — we don't need to say
   client approved because financeiro approving means that everything is good".
   · Pré-venda aprova → Gerente aprova → Financeiro aprova = vai para todos os departamentos. Papéis, nunca nomes.
   · Cada passo usa as ações que o sistema já tinha (validar · aprovação interna · vendido + confirmar venda), para que
     títulos, comissões, obra e estoque nasçam exatamente como antes. "O cliente aceitou?" some: o Financeiro aprovar
     É o sinal de que está tudo certo.
   · Se o passo do Financeiro falhar no meio (ex.: plano de pagamento não soma 100%), nada fica pela metade.

   Guarda própria (__v315pvprj). Não grava sozinha. */
(function(){
'use strict';
if(window.__v315pvprj)return;window.__v315pvprj=true;
var V=window.V315PP={};
var T=function(f,d){try{var v=f();return v==null?d:v}catch(e){return d}};
var H=function(s){return String(s==null?'':s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})};
var N0=function(n){return Number(n||0).toLocaleString('pt-BR')};
var NH=function(n){return Number(n||0).toLocaleString('pt-BR',{maximumFractionDigits:1})};
var aviso=function(m){T(function(){toast(m,true)})};

/* ───── quem está usando e o que o papel dele pode ───── */
V.eu=function(){var l=T(function(){return localStorage.getItem('systaag_quem')},'')||'';
  var u=T(function(){return (S.db.usuarios||[]).find(function(x){return x.login===l})},null);
  return u||{login:l,nome:l||'—',perfil:''}};
var GESTOR=['diretoria','ti'];
var tem=function(lista){if(window.__TREINO)return true; /* v337: no treino a mesma pessoa faz os três papéis da cadeia (nada é real) — quem pula direto para um capítulo entra com o próprio nome e ficava parado em “aguardando” */
  var p=V.eu().perfil;return lista.indexOf(p)>=0};
V.pode={
  prevenda:function(){return tem(GESTOR.concat(['gestao','prevendas']))},
  gerente:function(){return tem(GESTOR.concat(['gestao']))},
  financeiro:function(){return tem(GESTOR.concat(['financeiro']))},
  projetos:function(){return T(function(){return UQ.nivel('prjobras',V.eu().login)},3)>=2}
};

/* ───── o Diagrama de equipamentos: uma fonte só (o entregável da obra) ───── */
var diagIdx=function(o){return (o&&o.entregaveis||[]).findIndex(function(e){return /^Diagrama de equipamentos/i.test(e.nome||'')})};
V.diagObra=function(p){var o=p&&p.obra_id?T(function(){return S.db.obras.find(function(x){return x.id===p.obra_id})},null):null;var i=diagIdx(o);return i>=0?(o.entregaveis[i].status||'Sem informação'):''};
V.diagSel=function(o){var i=diagIdx(o);if(i<0)return '<span class="sub" style="font-size:12px">sem o entregável na obra</span>';
  var cur=o.entregaveis[i].status||'';var ops=T(function(){return COP.ENTREGAVEL_ST.slice()},[]);if(cur&&ops.indexOf(cur)<0)ops.unshift(cur);
  if(!V.pode.prevenda())return '<span class="sub" style="font-size:12px">'+H(cur||'sem status')+'</span>';
  return '<select class="form-select form-select-sm" style="min-width:170px" aria-label="Status do diagrama" onchange="V315PP.setDiag(\''+H(o.id)+'\',this.value)">'+(cur?'':'<option value="" selected>sem status</option>')+ops.map(function(s){return '<option'+(s===cur?' selected':'')+'>'+H(s)+'</option>'}).join('')+'</select>'};
V.setDiag=function(oid,v){if(!v)return;if(!V.pode.prevenda()){aviso('Só o Pré-vendas atualiza o diagrama.');return}
  var o=T(function(){return S.db.obras.find(function(x){return x.id===oid})},null);var i=diagIdx(o);if(i<0){aviso('Esta obra não tem o entregável do diagrama.');return}
  V._livre=true;try{COP.prj.setEnt(oid,i,'status',v)}finally{V._livre=false}};

/* ───── ACESSO: quem só consulta não grava ───── */
var soConsulta=function(){aviso('O seu perfil só consulta Projetos — peça a quem é de Projetos ou a um Gestor.');setTimeout(function(){T(function(){render()})},0)};
function guarda(){
  T(function(){var P=COP.prj;['setEnt','formEnt','todosNA','formRec','formDados','formBrief','formFase','formNota','formCrono'].forEach(function(k){
    var f=P[k];if(typeof f!=='function'||f.__v315)return;
    var w=function(oid,i){if(V._livre||V.pode.projetos())return f.apply(this,arguments);
      /* o Pré-vendas mexe só no entregável do diagrama */
      if((k==='setEnt'||k==='formEnt')&&V.pode.prevenda()){var o=T(function(){return S.db.obras.find(function(x){return x.id===oid})},null);if(o&&diagIdx(o)===+i)return f.apply(this,arguments)}
      soConsulta()};w.__v315=1;P[k]=w});
    var hv=P.formHoraValor;if(typeof hv==='function'&&!hv.__v315){var w2=function(){if(!V.pode.financeiro()){aviso('O custo da hora é definido pelo Financeiro ou por um Gestor.');return}return hv.apply(this,arguments)};w2.__v315=1;P.formHoraValor=w2}});
  T(function(){['prjStatus','prjGate','prjNovaRev','prjPrazo'].forEach(function(k){var f=A[k];if(typeof f!=='function'||f.__v315)return;
    var w=function(){if(V.pode.projetos())return f.apply(this,arguments);soConsulta()};w.__v315=1;A[k]=w})});
}

/* ───── 1. Prancheta fora ───── */
function semPrancheta(){
  T(function(){var prj=NAV.find(function(s){return s.id==='prj'});var i=prj.items.findIndex(function(x){return x[0]==='projetos'});if(i>=0)prj.items.splice(i,1)});
  T(function(){var f=SCREENS.projetos;if(f&&f.__v315)return;
    var w=function(arg){var h='#/prjobras'+(arg?'/'+arg:'');T(function(){history.replaceState(null,'',h)});setTimeout(function(){T(function(){render()})},0);return SCREENS.prjobras.apply(this,arguments)};w.__v315=1;SCREENS.projetos=w});
}

/* ───── 5. atrasados: as duas regras, uma conta ───── */
V.atrasos=function(){var app=0,cad=[];T(function(){
  var F=window.__V123F;var fora=F&&F.prosp&&!(F.showing&&F.showing())?F.prosp:null;
  S.db.obras.forEach(function(o){if(COP.situacao(o)!=='Em andamento'||(fora&&fora(o)))return;
    var hoje=COP.today();(o.entregaveis||[]).forEach(function(e){if(e.prazo&&e.prazo<hoje&&!/^(Aprovado|Concluído|Enviado|N\/A)$/.test(e.status||''))app++});
    var c=T(function(){return window.V315_cadeiaAtrasos(o)},[]);if(c.length)cad.push({o:o,c:c})})});
  return {app:app,cad:cad,n:app+cad.reduce(function(a,x){return a+x.c.length},0)}};
V.verAtrasos=function(){var R=V.atrasos();var dBR=function(d){return String(d).slice(0,10).split('-').reverse().join('/')};
  var linhas=R.cad.map(function(x){return x.c.map(function(c){return '<tr class="rowlink" style="cursor:pointer" onclick="V315PP.fechar();location.hash=\'#/prjobras/'+H(x.o.id)+'\'"><td><b>'+H(T(function(){return COP.obraNome(x.o)},x.o.nome))+'</b></td><td>'+H(c.ent)+'</td><td class="mono">'+dBR(c.ate)+'</td></tr>'}).join('')}).join('');
  var nCad=R.n-R.app;
  T(function(){V._m=COP.info('Entregáveis atrasados · '+N0(R.n),'<div class="sub mb-2"><b>'+N0(R.n)+'</b> = '+N0(R.app)+' com prazo dado no app + '+N0(nCad)+' pelo prazo da cadeia (dias depois do Vendido ou do portão)</div>'+
    (R.app?'<a class="btn-soft mb-2" href="#/prjcrono" onclick="V315PP.fechar();COP.prj.go(\'prjcrono\',{atraso:\'1\'})">Ver os '+N0(R.app)+' com prazo dado no app ›</a>':'')+
    (nCad?'<div class="tblwrap" style="max-height:60vh;overflow:auto"><table class="tbl"><thead><tr><th>Obra</th><th>Entregável</th><th>Venceu em</th></tr></thead><tbody>'+linhas+'</tbody></table></div>':'<div class="sub">Nenhum prazo da cadeia vencido.</div>'))})};

V.fechar=function(){T(function(){if(V._m&&V._m.remove){var b=V._m.closest('.modal-back,.backdrop')||V._m.parentNode;(b&&b!==document.body?b:V._m).remove()}V._m=null})};

/* ───── cliques: o cartão abre a SUA lista (antes de qualquer outra camada) ───── */
window.addEventListener('click',function(ev){var el=ev.target&&ev.target.closest&&ev.target.closest('[onclick]');if(!el)return;var oc=el.getAttribute('onclick')||'';
  var pega=function(){ev.preventDefault();ev.stopPropagation();ev.stopImmediatePropagation()};
  var m=/^V161P\.filtro\('([a-z]+)'\)/.exec(oc);
  if(m&&/^#\/prjpainel/.test(location.hash)){pega();T(function(){V161P.filtro(m[1])});return}
  if(/^COP\.prj\.go\('prjcrono',\{atraso:'1'\}\)/.test(oc)&&el.getAttribute('data-v315atr')){pega();V.verAtrasos();return}
  if(el.getAttribute('data-v315prosp')){pega();T(function(){__V123F.setShow(true);COP.prj.go('prjobras',{})});return}
},true);

/* ───── a passada na tela, depois de desenhada ───── */
var CSS='#main.v315-pp{padding-bottom:120px}#main .v315-tiles>[class*="col-"]{flex:0 0 auto;width:50%}@media(min-width:768px){#main .v315-tiles>[class*="col-"]{width:33.333%}}@media(min-width:1200px){#main .v315-tiles>[class*="col-"]{width:25%}}'+
 '.v315-chain{display:flex;flex-wrap:wrap;gap:8px;align-items:center}.v315-step{display:flex;align-items:center;gap:8px;padding:8px 12px;border-radius:12px;border:1px solid rgba(127,127,127,.25);font-size:13px}.v315-step.ok{background:rgba(25,135,84,.10);border-color:rgba(25,135,84,.35)}.v315-step.vez{background:rgba(0,113,227,.08);border-color:rgba(0,113,227,.45)}.v315-step .n{width:22px;height:22px;border-radius:50%;display:inline-flex;align-items:center;justify-content:center;font-weight:800;font-size:12px;background:rgba(127,127,127,.2)}.v315-step.ok .n{background:#198754;color:#fff}.v315-step.vez .n{background:#0071e3;color:#fff}.v315-seta{opacity:.45}';
function css(){if(document.getElementById('v315css'))return;var s=document.createElement('style');s.id='v315css';s.textContent=CSS;document.head.appendChild(s)}
var rota=function(){var m=/^#\/([a-z0-9_]+)(?:\/([^?]+))?/i.exec(location.hash||'');return m?{k:m[1],arg:m[2]?decodeURIComponent(m[2]):''}:{k:'',arg:''}};
function textos(root,fn){var w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);var n;var L=[];while((n=w.nextNode()))L.push(n);L.forEach(function(t){var a=t.nodeValue;var b=fn(a);if(b!==a)t.nodeValue=b})}
var ESCOPO={prevendas:1,prjpainel:1,prjobras:1,prjarquivos:1,prjcrono:1,prjhoras:1};

function passada(){var r=rota();var M=document.getElementById('main');if(!M)return;
  M.classList.toggle('v315-pp',!!ESCOPO[r.k]);
  if(r.k==='editor'&&r.arg){T(function(){cadeia(M,r.arg)});return}
  if(!ESCOPO[r.k])return;css();
  /* datas dd/mm/aa → dd/mm/aaaa · erro de planilha fora da tela */
  textos(M,function(s){if(s.indexOf('/')<0&&s.indexOf('#REF!')<0)return s;
    return s.replace(/(^|[^\d\/])(\d{2}\/\d{2})\/(\d{2})(?![\d\/])/g,function(_,a,dm,yy){return a+dm+'/20'+yy}).replace(/#REF!/g,'—')});
  if(r.k==='prjpainel')T(function(){painel(M)});
  if(r.k==='prjobras'&&r.arg)T(function(){obra(M,r.arg)});
  if(r.k==='prjhoras')T(function(){var s=M.querySelector('.row.g-3.mb-3 > [class*="col-"] > .sub.mb-2');if(s){var row=s.closest('.row');row.parentNode.insertBefore(s,row)}});
  if(r.k==='prjcrono'){T(function(){var i=M.querySelector('input[placeholder="AAAA-MM"]');if(i){i.type='month';i.removeAttribute('placeholder');i.setAttribute('aria-label','Mês de envio');i.style.width='170px'}});T(function(){atrCrono(M)})}
  /* o número da prospecção abre as obras em prospecção */
  T(function(){var b=M.querySelector('#v123_prosp b');if(b&&!b.getAttribute('data-v315prosp')){b.setAttribute('data-v315prosp','1');b.setAttribute('onclick','void 0');b.style.cursor='pointer';b.setAttribute('role','button');b.setAttribute('tabindex','0')}});
}
function nomesProj(){var set={};T(function(){var F=window.__V123F;var fora=F&&F.prosp&&!(F.showing&&F.showing())?F.prosp:null;
  S.db.obras.forEach(function(o){if(COP.situacao(o)!=='Em andamento'||(fora&&fora(o)))return;(window.V316_projNomes?V316_projNomes(o):String(o.respProjetos||'').split('/').map(function(n){return n.trim()}).filter(function(n){return n&&n!=='-'})).forEach(function(n){set[n]=1})})});return Object.keys(set)}
function painel(M){
  /* cabeçalho: projetistas = nomes de verdade nas obras em andamento */
  var sub=M.querySelector('h1.h1 + .sub');if(sub){var n=nomesProj().length;sub.textContent=sub.textContent.replace(/\d+ projetistas?/,N0(n)+(n===1?' projetista':' projetistas'))}
  /* visão geral mostra número, não lista */
  [].slice.call(M.querySelectorAll('.card')).forEach(function(c){var t=(c.innerText||'').trim();
    if(/^Últimas notas de projeto/.test(t))c.remove();
    else if(/^Cadeia de Projetos/.test(t)&&c.classList.contains('h-100')){var col=c.closest('[class*="col-"]');(col||c).remove()}});
  /* a conta longa com a planilha fica a um clique */
  var m=M.querySelector('#v161e-mestra');if(m&&m.tagName!=='DETAILS'&&!m.querySelector('details')){var d=document.createElement('details');var s=document.createElement('summary');s.textContent='Ver a conta completa com o Painel de Controle';s.style.cssText='cursor:pointer;font-weight:600;font-size:13px';d.appendChild(s);while(m.firstChild)d.appendChild(m.firstChild);m.appendChild(d)}
  /* os cartões de número não se cortam */
  [].slice.call(M.querySelectorAll('.row.g-3.mb-3')).forEach(function(row){if(row.querySelectorAll(':scope > .col-6.col-lg').length>=5)row.classList.add('v315-tiles')});
  /* "8 (A) nas obras em andamento" lia-se como 8 obras em andamento: a frase diz o que o número é */
  textos(M,function(t){return /^\s*\(A\) nas obras em andamento\s*$/.test(t)?'entregáveis sendo feitos agora (A)':t});
  /* atrasados: app + cadeia */
  var R=V.atrasos();[].slice.call(M.querySelectorAll('.card.stat')).forEach(function(c){if(!/ENTREGÁVEIS ATRASADOS/i.test(c.innerText||''))return;
    var alvo=c.closest('[onclick]')||c;alvo.setAttribute('data-v315atr','1');
    var big=[].slice.call(c.querySelectorAll('*')).filter(function(e){return !e.children.length&&/^\s*[\d.]+\s*$/.test(e.textContent)})[0];if(big){big.textContent=N0(R.n);big.style.color=R.n?'#dc3545':''}
    var last=[].slice.call(c.querySelectorAll('*')).filter(function(e){return !e.children.length&&/prazo vencido|pela cadeia/.test(e.textContent)})[0];if(last)last.textContent=N0(R.app)+' com prazo dado no app + '+N0(R.n-R.app)+' pela cadeia'});
}
function atrCrono(M){var R=V.atrasos();var sub=M.querySelector('h1.h1 + .sub');if(sub&&/entregável\(is\) atrasado/.test(sub.textContent)&&!/pela cadeia/.test(sub.textContent))sub.textContent=sub.textContent.replace(/[\d.]+ entregável\(is\) atrasado\(s\)/,N0(R.n)+' entregável(is) atrasado(s) = '+N0(R.app)+' com prazo dado no app + '+N0(R.n-R.app)+' pela cadeia');
  var b=[].slice.call(M.querySelectorAll('button')).filter(function(x){return /^\s*Atrasados\s*$/.test(x.innerText||'')})[0];if(b&&R.n-R.app>0){b.setAttribute('data-v315atr','1')}}
function obra(M,id){
  /* "SP SP" → "SP" */
  var sub=M.querySelector('h1.h1 + .sub')||M.querySelector('.h1 ~ .sub');if(sub)textos(sub,function(s){return s.replace(/\b([A-Z]{2}) \1\b/g,'$1')});
  /* as horas lançadas para esta obra */
  var hs=(T(function(){return S.db.prj_horas},[])||[]).filter(function(h){return h.obra_id===id});
  var card=M.querySelector('.card.p-3.mb-3 > .row.g-2');
  if(card&&!card.querySelector('[data-v315h]')){var tot=hs.reduce(function(a,h){return a+(+h.horas||0)},0);
    var d=document.createElement('div');d.className='col-6 col-md-3';d.setAttribute('data-v315h','1');
    d.innerHTML='<div class="sub" style="font-size:11px">Horas de projeto</div><div><a href="#/prjhoras" onclick="COP.prj.go(\'prjhoras\',{obra:\''+H(id)+'\'})" style="font-family:var(--bs-font-monospace,monospace)">'+NH(tot)+' h</a> <span class="sub" style="font-size:11px">· '+N0(hs.length)+' lançamento(s)</span></div>';
    card.appendChild(d)}
}

/* ───── A CADEIA DE APROVAÇÃO NA PROPOSTA ───── */
var VEND=['vendida','em_obra','concluida'];
V.estado=function(p){var a=p.aprov||{};var e=p.estado;
  var s1=!!p.validado_por||['enviada','revisao','aprovada_cliente'].concat(VEND).indexOf(e)>=0;
  var s2=a.status==='aprovada';
  var s3=VEND.indexOf(e)>=0&&!!(p.fin&&p.fin.confirmada);
  /* venda que já existia antes desta regra (planilhas, vendas antigas): a cadeia está cumprida */
  if(VEND.indexOf(e)>=0&&!(p.fin&&'confirmada' in p.fin)){s1=s2=s3=true}
  return {s1:s1,s2:s1&&s2,s3:s1&&s2&&s3,vez:!s1?1:!s2?2:!s3?3:0}};
var P=function(id){return T(function(){return S.db.propostas.find(function(x){return x.id===id})},null)};
V.aprovar=function(id,passo){var p=P(id);if(!p)return;var st=V.estado(p);var eu=V.eu();
  if(st.vez!==passo){aviso('Ainda não é a vez deste passo.');return}
  if(passo===1){if(!V.pode.prevenda()){aviso('Este passo é do Pré-vendas.');return}
    if(p.estado==='rascunho'){aviso('Envie a proposta para o Pré-vendas primeiro.');return}
    run(function(){A.validar(id,eu.nome)},'Pré-venda aprovou → agora o Gerente');return}
  if(passo===2){if(!V.pode.gerente()){aviso('Este passo é de um Gerente.');return}
    run(function(){var q=P(id);if(!q.aprov)q.aprov={status:'em_andamento',hist:[]};if(!q.aprov.hist)q.aprov.hist=[];
      if(q.aprov.status!=='aguardando')A.enviarAprovacao(id);
      A.aprovarInterno(id);q=P(id);var h=q.aprov.hist[q.aprov.hist.length-1];if(h){h.o='Gerente aprovou';h.quem=eu.login}q.aprov.gerente=eu.nome;put('propostas',q,'gerente aprovou')},'Gerente aprovou → agora o Financeiro');return}
  if(passo===3){if(!V.pode.financeiro()){aviso('Este passo é do Financeiro.');return}
    /* nada pela metade: se um passo de dentro recusar, tudo volta como estava */
    var chaves=['propostas','lancamentos','negociacoes','obras','unidades','pedidos','itens','tarefas','cop_tarefas','atividades'];var foto={};
    chaves.forEach(function(k){if(Array.isArray(S.db[k]))foto[k]=JSON.stringify(S.db[k])});
    var ok=false;var r=run(function(){var q=P(id);
      if(q.estado==='enviada'||q.estado==='revisao')A.clienteAprovou(id);
      q=P(id);if(q.estado==='aprovada_cliente')A.vendido(id);
      q=P(id);if(q.fin&&!q.fin.confirmada)A.confirmarVenda(id);
      q=P(id);q.aprov=q.aprov||{hist:[]};q.aprov.hist=q.aprov.hist||[];q.aprov.financeiro=eu.nome;q.aprov.hist.push({data:T(function(){return today()},''),o:'Financeiro aprovou — liberada para todos os departamentos',quem:eu.login});put('propostas',q,'financeiro aprovou');ok=true;return true},'Financeiro aprovou → a venda foi para todos os departamentos');
    if(!ok){Object.keys(foto).forEach(function(k){T(function(){S.db[k]=JSON.parse(foto[k])})});T(function(){render()})}
    return r}};
function passoHtml(n,nome,feito,vez,quem,id,pode){
  return '<div class="v315-step'+(feito?' ok':vez?' vez':'')+'"><span class="n">'+(feito?'✓':n)+'</span><span><b>'+nome+'</b>'+(feito&&quem?'<div class="sub" style="font-size:11px">'+H(quem)+'</div>':'')+'</span>'+
    (vez?(pode?'<button class="btn-apple" style="font-size:12px" onclick="V315PP.aprovar(\''+H(id)+'\','+n+')">Aprovar</button>':'<span class="sub" style="font-size:11px">aguardando</span>'):'')+'</div>'}
function cadeia(M,id){var p=P(id);if(!p||p.estado==='perdida'||p.estado==='alternativa'||p.estado==='cancelada')return;if(p.linha==='focal'||p.linha==='posvenda')return; /* a loja Focal e o Pós-venda têm o seu próprio fecho */
  css();var fl=[].slice.call(M.querySelectorAll('b.me-2')).filter(function(b){return (b.textContent||'').trim()==='Fluxo'})[0];if(!fl)return;
  var card=fl.closest('.card');if(!card||card.querySelector('.v315-chain'))return;var linha=fl.parentNode;
  var st=V.estado(p);var a=p.aprov||{};
  /* saem: "O cliente aceitou? Sim", a assinatura por nome e o botão da aprovação antiga */
  [].slice.call(M.querySelectorAll('[onclick]')).forEach(function(b){var oc=b.getAttribute('onclick')||'';
    if(/A\.clienteAprovou\(/.test(oc)){var w=b.parentNode;b.remove();if(w&&w!==linha){var q=w.querySelector('b');if(q&&/O cliente aceitou/.test(q.textContent))q.textContent='O cliente desistiu?';
        var nao=w.querySelector('button');if(nao&&/^\s*Não\s*$/.test(nao.textContent))nao.textContent='Marcar como perdida'}}
    else if(/A\.enviarAprovacao\(|A\.assinar\(|A\.aprovarInterno\(|A\.validar\(|A\.vendido\(/.test(oc))b.remove()});
  [].slice.call(M.querySelectorAll('.chip')).forEach(function(c){if(/Rodolfo|Tha[ií]s|Guilherme/.test(c.textContent||''))c.remove()});
  var d=document.createElement('div');d.className='v315-chain mt-2';d.setAttribute('data-v315','cadeia');
  d.innerHTML=passoHtml(1,'Pré-venda',st.s1,st.vez===1&&p.estado!=='rascunho',p.validado_por,id,V.pode.prevenda())+'<span class="v315-seta">→</span>'+
    passoHtml(2,'Gerente',st.s2,st.vez===2,a.gerente,id,V.pode.gerente())+'<span class="v315-seta">→</span>'+
    passoHtml(3,'Financeiro',st.s3,st.vez===3,a.financeiro,id,V.pode.financeiro())+'<span class="v315-seta">→</span>'+
    '<div class="v315-step'+(st.s3?' ok':'')+'"><span class="n">'+(st.s3?'✓':'★')+'</span><b>Todos os departamentos</b></div>';
  card.appendChild(d)}

/* ───── liga tudo: ao abrir, e depois de cada desenho ───── */
function liga(){guarda();semPrancheta()}
function ganchos(){
  ['renderMain','render'].forEach(function(k){var f=window[k];if(typeof f!=='function'||f.__v315)return;
    var w=function(){var r=f.apply(this,arguments);T(liga);T(passada);return r};w.__v315=1;window[k]=w});
}
var tent=0;var iv=setInterval(function(){tent++;var pronto=T(function(){return typeof SCREENS==='object'&&typeof COP==='object'&&!!COP.prj&&typeof window.render==='function'},false);
  if(pronto){ganchos();T(liga);T(passada);if(tent>20)clearInterval(iv)}
  if(tent>240)clearInterval(iv)},500);
window.addEventListener('hashchange',function(){setTimeout(function(){T(liga);T(passada)},60)});
})();
