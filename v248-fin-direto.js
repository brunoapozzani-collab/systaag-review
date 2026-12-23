/* v248 · PORTADO DA CÓPIA DE TESTE DO FINANCEIRO (v919) para o protótipo, sem a carga da planilha — 30/11/2026. O cabeçalho abaixo é o original; o que mudou aqui está marcado com "v248". */
/* =====================================================================================================
   v919 · FINANCEIRO DIRETO NA CÓPIA DE TESTE — O “CONFIRMAR” SAIU (30/11/2026 · é o v241 do protótipo, encaixado no v907)
   Bruno (29/11): “O confirmar é desnecessário. Só precisa garantir que o dinheiro realmente entrou no Financeiro,
   e aí vai para o Lançamento.”  ·  “A pagar … deveria ser como o A receber: a gente só aperta e vai para o Lançamento.”
   O que muda:
   1 · VENDIDO já cria os títulos a receber: no fim do A.vendido roda o MESMO caminho que o antigo “Confirmar” rodava
       (A.confirmarVenda), com o plano do Fechamento do Comercial. Os títulos nascem com o código 100.1 (Receita),
       o cliente e a proposta escritos, e já em “Em aberto”.
   2 · A pagar e receber (v907) fica com DOIS passos: ① Em aberto → ② Pago/Recebido. O passo “A confirmar” sai: todo
       título em aberto está em “Em aberto”; “Receber”/“Pagar” manda para Lançamentos, como sempre.
       As despesas dos técnicos (v184: gestor aprova, Financeiro confere) continuam existindo — aparecem num cartão
       em cima de A pagar › Em aberto enquanto houver alguma na fila.
   3 · A nota fiscal é opcional nos dois lados: o título tem um campo “Nota fiscal (opcional)”; preencher só anota o
       número no título — nunca cria outro título.
   4 · Nada é criado em lote na base real: venda que já estava parada sem títulos (vendida antes desta regra) aparece
       num aviso em A receber, com um botão por venda. A varredura automática vale só no Modo treino.
       As vendas históricas da planilha METAS (p.fin.historico) não entram: o financeiro delas veio da planilha da Thaís.
   Nenhuma fórmula nova: o título é o que o “Confirmar” criava. Rodar duas vezes não duplica nada.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v919)return;window.__v919=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
if(typeof S==='undefined'||typeof A!=='object'||typeof SCREENS!=='object')return;
const V=window.V919={auto:true,falhas:{}};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const nBR=v=>(+v||0).toLocaleString('pt-BR');
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const prop=pr=>T_(()=>get('propostas',pr),null);
const pendentes=()=>T_(()=>(FN.aConfirmar()||[]).filter(p=>p&&p.fin&&!p.fin.confirmada&&!p.fin.historico),[])||[];
const titulos=pr=>(S.db.lancamentos||[]).filter(l=>l.tipo==='receber'&&l.origem_id===pr);
/* a mesma regra do v907 para “já está em Em aberto” */
const confirmado=l=>!!(l.confirmado_fin||l.origem==='manual'||l.origem==='planilha');
V.pendentes=pendentes;V.titulos=titulos;

/* ── A.confirmarVenda chamado duas vezes não é erro: a venda já tem os títulos ── */
if(typeof A.confirmarVenda==='function'&&!A.confirmarVenda.__v919){
  const _cv=A.confirmarVenda;
  A.confirmarVenda=function(pr){const p=prop(pr);if(p&&p.fin&&p.fin.confirmada)return undefined;return _cv.apply(A,arguments)};
  A.confirmarVenda.__v919=1}

/* ── o título que nasce do Vendido já vem pronto para “Em aberto”: código, cliente, proposta ── */
function carimbaVenda(pr){const p=prop(pr);if(!p)return 0;let n=0;
  const nome=T_(()=>(typeof cliente==='function'?cliente(pr):''),'')||T_(()=>p.fin.faturar_para,'')||'';
  titulos(pr).forEach(l=>{if(l.pago_em)return;
    if(!l.cdc)l.cdc='100.1';
    if(!l.quem&&nome)l.quem=nome;
    if(!l.descricao)l.descricao='Proposta '+(p.numero||p.id)+' · '+(l.categoria||'parcela');
    if(!l.confirmado_fin){l.confirmado_fin=true;l.confirmado_em=new Date().toISOString();l.confirmado_por='regra: o título nasce no Vendido'}
    l.v919='vendido';n++});
  return n}
V.carimbaVenda=carimbaVenda;

/* ── o caminho do antigo “Confirmar”, rodado pela regra (Vendido = títulos). A permissão “Confirmar vendas” era de quem
      clicava o botão; aqui roda com o perfil que tem a permissão e devolve o perfil em seguida. ── */
function confirma(pr){
  const p=prop(pr);if(!p||!p.fin||p.fin.confirmada)return false;
  const antes=S.perfil;
  try{const comPerm=T_(()=>((S.db.perfis||[]).find(x=>x.id==='gestor'&&(x.perms||[]).includes('confirmar_venda'))||(S.db.perfis||[]).find(x=>(x.perms||[]).includes('confirmar_venda'))),null);
    if(comPerm)S.perfil=comPerm.id;
    A.confirmarVenda(pr);
    carimbaVenda(pr);T_(()=>save());
    delete V.falhas[pr];return true}
  catch(e){V.falhas[pr]=String((e&&e.message)||e);return false}
  finally{S.perfil=antes}}
V.confirma=confirma;

/* ── 1 · VENDIDO cria os títulos na hora ── */
if(typeof A.vendido==='function'&&!A.vendido.__v919){
  const _v=A.vendido;
  A.vendido=function(pr){const r=_v.apply(this,arguments);
    T_(()=>{if(!V.auto)return;const p=prop(pr);
      if(p&&p.fin&&p.fin.confirmada){carimbaVenda(pr);return}            /* a chave antiga já confirmou: só carimba */
      if(p&&p.fin&&!p.fin.confirmada&&!p.fin.historico){
        const ok=confirma(pr);const ts=titulos(pr);
        if(Array.isArray(r))r[0]=ok?('Financeiro: '+ts.length+' título'+(ts.length===1?'':'s')+' a receber criado'+(ts.length===1?'':'s')+' agora, pelo plano do Fechamento — '+brl(ts.reduce((a,l)=>a+(+l.valor||0),0))+' (Financeiro › A pagar e receber › A receber)')
          :('Financeiro: os títulos NÃO foram criados — '+(V.falhas[pr]||'motivo desconhecido')+' (veja em Financeiro › A pagar e receber › A receber)')}});
    return r};
  A.vendido.__v919=1}

/* ── 2 · tudo o que está em aberto está em “Em aberto” (não existe mais fila de confirmação de título) ── */
function carimbaAbertos(){let n=0;
  /* v248: título de venda sem o nome do cliente (nascido antes desta regra) ganha o nome — a coluna Cliente nunca fica "—" */
  T_(()=>{(S.db.lancamentos||[]).forEach(l=>{if(!l||l.tipo!=='receber'||l.pago_em||l.quem||l.origem!=='proposta'||!l.origem_id)return;const nome=T_(()=>(typeof cliente==='function'?cliente(l.origem_id):''),'')||T_(()=>prop(l.origem_id).fin.faturar_para,'')||'';if(nome){l.quem=nome;n++}})});
  T_(()=>{(S.db.lancamentos||[]).forEach(l=>{if(!l||(l.tipo!=='pagar'&&l.tipo!=='receber')||l.pago_em||confirmado(l))return;
    l.confirmado_fin=true;l.confirmado_em=l.confirmado_em||new Date().toISOString();l.confirmado_por=l.confirmado_por||'regra: sem passo de confirmação';
    if(!l.cdc&&l.tipo==='receber'&&l.origem==='proposta')l.cdc='100.1';
    if(!l.cdc&&l.tipo==='pagar'&&l.origem==='pedido')l.cdc='201.1'; /* v248: a conta do pedido de compra nasce com 201.1 (v920); a que já existia sem código ganha o mesmo */
    n++})});
  if(n)setTimeout(()=>T_(()=>save()),0);
  return n}
V.carimbaAbertos=carimbaAbertos;

/* no Modo treino, venda que ficou parada sem confirmar (fotos antigas) vira título sozinha; na base real, nunca em lote */
function varre(){if(!V.auto||!window.__TREINO)return 0;let n=0;
  T_(()=>{pendentes().forEach(p=>{if(V.falhas[p.id]&&V.__rota!=='pagrec')return;if(confirma(p.id))n++})});return n}
V.varre=varre;
T_(()=>{const _rm=window.renderMain;if(typeof _rm==='function'&&!_rm.__v919){const w=function(){T_(()=>{V.__rota=(typeof route==='function'?(route()||{}).k:'')||'';varre()});return _rm.apply(this,arguments)};w.__v919=1;Object.keys(_rm).forEach(k=>{try{w[k]=_rm[k]}catch(e){}});window.renderMain=w}});

/* ── 3 · a tela A pagar e receber: dois passos ── */
function avisoVendas(){const ps=pendentes();if(!ps.length)return '';
  return '<div class="card p-3 mb-2" id="v919-sem-titulo" data-n="'+ps.length+'" style="border-left:4px solid #dc3545"><h6 class="mb-1">'+nBR(ps.length)+' venda'+(ps.length===1?'':'s')+' sem títulos a receber</h6>'+
    '<div class="sub mb-1" style="font-size:12.5px">Os títulos nascem sozinhos no Vendido. Nestas o sistema não criou — veja o motivo e crie os títulos da venda.</div>'+
    ps.map(p=>'<div style="font-size:13px;display:flex;gap:8px;align-items:center;flex-wrap:wrap;padding:2px 0"><span><a href="#/editor/'+E(p.id)+'"><b>'+E(p.numero)+'</b></a> — '+E(V.falhas[p.id]||'vendida antes de os títulos nascerem sozinhos')+'</span><button type="button" class="btn-soft" style="font-size:12px" onclick="V919.criar(\''+E(p.id)+'\')">Criar os títulos desta venda</button></div>').join('')+'</div>'}
V.criar=function(pr){const ok=confirma(pr);T_(()=>renderMain());T_(()=>toast(ok?'Títulos a receber criados':(V.falhas[pr]||'Não foi possível criar os títulos.'),!ok))};
function despesasFila(){return T_(()=>(S.db.fin.despAprov||[]).filter(x=>x.status==='gestor'||x.status==='financeiro'),[])||[]}
const obraNome=id=>{const o=id&&T_(()=>get('obras',id),null);return o?(o.nome||id):''};
function cartaoDespesas(){const desp=despesasFila();if(!desp.length)return '';
  return '<div class="card p-3 mb-2" id="v919-despesas" data-n="'+desp.length+'"><h6 class="mb-2">Despesas dos técnicos e departamentos — '+nBR(desp.length)+' para conferir</h6><div class="sub mb-2" style="font-size:12.5px" id="v370-paga-hoje">“Conferir e lançar” registra a despesa como <b>paga hoje</b>: o valor sai do saldo da conta na hora.</div><table class="table table-sm mb-0"><tbody>'+
    desp.map(x=>'<tr><td>'+dBR(x.em)+'</td><td>'+E(x.descricao)+'<div class="sub" style="font-size:11px">'+E(obraNome(x.obra_id))+' · lançada por '+E(x.por||'')+'</div></td><td class="text-end">'+brl(x.valor)+'</td><td class="text-end">'+
      /* v248: o gestor aprova AQUI (a tela antiga "Despesas a aprovar" virou esta; na cópia de teste a linha só dizia "esperando o gestor aprovar", sem botão) */
      '<span style="white-space:nowrap">'+(x.status==='financeiro'?'<button class="btn-apple" style="padding:3px 10px;font-size:12px" onclick="V907.conferirDesp(\''+E(x.id)+'\')">Conferir e lançar</button>':'<span class="sub" style="font-size:12px">1º o gestor aprova · </span><button class="btn-apple" style="padding:3px 10px;font-size:12px" onclick="V184.aprovar(\''+E(x.id)+'\')">Aprovar</button>')+
      ' <button class="btn-soft" style="padding:3px 10px;font-size:12px" onclick="V184.recusar(\''+E(x.id)+'\')">Recusar</button></span></td></tr>').join('')+'</tbody></table></div>'}
function doisPassos(h){
  if(typeof h!=='string'||h.indexOf('v907root')<0)return h;
  return T_(()=>{const t=document.createElement('template');t.innerHTML=h;const c=t.content;const root=c.querySelector('.v907root');if(!root)return h;
    const bs=[...root.querySelectorAll('button')];
    const bConf=bs.find(b=>/V907\.set\('passo','confirmar'\)/.test(b.getAttribute('onclick')||''));
    const bAb=bs.find(b=>/V907\.set\('passo','aberto'\)/.test(b.getAttribute('onclick')||''));
    const bPg=bs.find(b=>/V907\.set\('passo','pago'\)/.test(b.getAttribute('onclick')||''));
    if(bConf)bConf.remove();
    const troca=(b,de,para)=>{if(!b)return;const n=[...b.childNodes].find(x=>x.nodeType===3&&x.nodeValue.indexOf(de)>=0);if(n)n.nodeValue=n.nodeValue.replace(de,para)};
    troca(bAb,'②','①');troca(bPg,'③','②');
    /* avisos e a fila de despesas ficam logo acima da lista */
    const dir=T_(()=>V907.dir,'pagar'),passo=T_(()=>V907.passo,'aberto');
    let extra='';if(dir==='receber')extra+=avisoVendas();
    if(dir==='pagar'&&passo==='aberto')extra+=cartaoDespesas();
    if(extra){const alvo=[...root.children].find(e=>e.classList&&e.classList.contains('card'))||null;const box=document.createElement('template');box.innerHTML=extra;
      if(alvo)alvo.before(box.content);else root.appendChild(box.content)}
    root.setAttribute('data-v919','2passos');
    return t.innerHTML},h)}
function envolvePagrec(){
  if(typeof SCREENS.pagrec!=='function'||SCREENS.pagrec.__v919)return !!SCREENS.pagrec;
  const _p=SCREENS.pagrec;
  const g=function(){
    T_(()=>{V.__rota='pagrec';varre();carimbaAbertos();if(window.V907&&V907.passo==='confirmar')V907.passo='aberto'});
    return doisPassos(_p.apply(this,arguments))};
  Object.keys(_p).forEach(k=>{try{g[k]=_p[k]}catch(e){}});g.__v919=1;SCREENS.pagrec=g;return true}
if(!envolvePagrec()){let n=0;const t=setInterval(()=>{if(envolvePagrec()||++n>50)clearInterval(t)},200)}
/* a rota antiga “Despesas a aprovar” levava ao passo que saiu: agora leva a A pagar › Em aberto (onde o cartão das despesas está) */
T_(()=>{if(window.V907&&typeof V907.set==='function'&&!V907.set.__v919){const _s=V907.set;V907.set=function(k,v){if(k==='passo'&&v==='confirmar')v='aberto';return _s.call(this,k,v)};V907.set.__v919=1}});

/* ── 4 · nota fiscal opcional no título (A pagar e A receber): só anota o número, nunca cria outro título ── */
T_(()=>{if(!window.V907||typeof V907.abrir!=='function'||V907.abrir.__v919)return;
  const _a=V907.abrir;
  V907.abrir=function(id){const r=_a.apply(this,arguments);
    T_(()=>{const t=(S.db.lancamentos||[]).find(x=>x.id===id);const venc=document.getElementById('v907venc');const dr=document.getElementById('v907dr');
      if(!t||!venc||!dr||document.getElementById('v919nf'))return;
      dr.setAttribute('data-v919-id',id);
      const linha=venc.closest('.row');if(!linha)return;
      linha.insertAdjacentHTML('afterend','<div class="mt-2"><label class="sub" style="font-size:12px">Nota fiscal (opcional — pode ficar em branco ou vir depois)</label><input class="form-control form-control-sm" id="v919nf" value="'+E(t.nf||'')+'" placeholder="número da NF, se houver"></div>');
      /* o rótulo antigo do estado: não existe mais “A CONFIRMAR” */
      dr.querySelectorAll('.sub').forEach(e=>{if(/· A CONFIRMAR$/.test((e.textContent||'').trim()))e.textContent=e.textContent.replace('A CONFIRMAR','EM ABERTO')})});
    return r};
  V907.abrir.__v919=1;
  if(typeof V907.salvarTit==='function'&&!V907.salvarTit.__v919){const _s=V907.salvarTit;
    V907.salvarTit=function(id){const campo=document.getElementById('v919nf');const nf=campo?String(campo.value||'').trim():null;
      /* título que o sistema criou (parcela de venda, compra): o nome da parcela (“Sinal 30%”, “Parcela 1/2”, “Fornecedor”) não se perde ao salvar */
      const t0=(S.db.lancamentos||[]).find(x=>x.id===id);const cat0=t0&&(t0.origem==='proposta'||t0.origem==='pedido')?t0.categoria:null;
      const r=_s.apply(this,arguments);
      T_(()=>{if(cat0&&t0.categoria!==cat0){t0.categoria=cat0;T_(()=>save())}});
      T_(()=>{if(nf===null||document.getElementById('v907dr'))return;      /* o painel continua aberto = o formulário recusou: nada muda */
        const t=(S.db.lancamentos||[]).find(x=>x.id===id);if(!t||String(t.nf||'')===nf)return;
        t.nf=nf;T_(()=>log('lancamentos',id,nf?'nota fiscal anotada no título: '+nf:'nota fiscal retirada do título'));T_(()=>save());T_(()=>renderMain())});
      return r};
    V907.salvarTit.__v919=1}});

/* ── 5 · Parâmetros: a chave “Confirmação financeira depois do Vendido” deixou de existir ── */
T_(()=>{const f=SCREENS.parametros;if(typeof f!=='function'||f.__v919)return;
  const g=function(){const h=f.apply(this,arguments);if(typeof h!=='string'||h.indexOf('Confirmação financeira depois do Vendido')<0)return h;
    return T_(()=>{const t=document.createElement('template');t.innerHTML=h;
      t.content.querySelectorAll('input[type=checkbox]').forEach(i=>{if(/confirmacao_financeira/.test(i.getAttribute('onchange')||'')){const row=i.closest('div');if(row)row.remove()}});
      return t.innerHTML},h)};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__v919=1;SCREENS.parametros=g});

/* ── 5b · textos de explicação (Base, Parâmetros, Fontes) que ainda falavam em “Vendas a confirmar”: lista fechada de frases ── */
const FRASES=[
 [/vira o plano inicial do Financeiro em "Vendas a confirmar"; o Financeiro ainda pode reorganizar antes de confirmar\./g,'vira, no Vendido, os títulos a receber do Financeiro — sem Confirmar.'],
 [/Comercial exigia títulos = valor logo no Vendido; o Financeiro só cria títulos quando confirma a venda\. Regra única: vendida = confirmada com títulos = valor, OU aguardando em Vendas a confirmar com plano fechando em 100%\./g,'Regra única: o Vendido cria os títulos a receber pelo plano do Fechamento; vendida = títulos somando o valor da venda.'],
 [/Vendido → Vendas a confirmar/g,'Vendido → títulos a receber'],
 [/Vendas a confirmar/g,'A receber']];
function frase(n){const v=n.nodeValue;if(!v||v.indexOf('Vendas a confirmar')<0)return;const p=n.parentNode;if(!p||/^(SCRIPT|STYLE|TEXTAREA|INPUT)$/.test(p.nodeName))return;let x=v;FRASES.forEach(([re,para])=>{re.lastIndex=0;x=x.replace(re,para)});if(x!==v)n.nodeValue=x}
function frases(root){if(!root)return;if(root.nodeType===3){frase(root);return}if(root.nodeType!==1)return;const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,null);let n;const l=[];while((n=w.nextNode()))l.push(n);l.forEach(frase)}
T_(()=>{const liga=()=>{frases(document.body);new MutationObserver(ms=>{for(const m of ms){if(m.type==='characterData')frase(m.target);else m.addedNodes.forEach(frases)}}).observe(document.body,{childList:true,subtree:true,characterData:true})};
  (function espera(){if(document.body)liga();else setTimeout(espera,30)})()});

/* ── 6 · Aprender fazendo: o passo “clique em Confirmar” vira “veja os títulos que nasceram no Vendido” ── */
const P={c1p44:{tela:'#/pagrec/receber',menu:'Financeiro › A pagar e receber › A receber',digite:[],
  faca:'Abra Financeiro › A pagar e receber › A receber e veja os 3 títulos da PROP-DEMO-001 (Cliente Exemplo): Sinal 30% de R$ 30.000,00 e duas parcelas de R$ 35.000,00 (escolha o período “Tudo”). Eles nasceram sozinhos no VENDIDO — ninguém precisa confirmar.',
  alvo:{css:'.v907root table tbody tr',texto:'Cliente Exemplo',frame:null},
  porque:'Não existe mais “Confirmar”: o VENDIDO do Comercial já cria os títulos a receber com o plano do Fechamento (R$ 30.000,00 + R$ 35.000,00 + R$ 35.000,00 = R$ 100.000,00). O Financeiro só registra o recebimento quando o dinheiro entra — aí ele vai para Lançamentos.'}};
function guia(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;const c=caps.find(x=>(x.passos||[]).some(p=>p.id==='c1p44'));if(!c)return false;if(c.__v919)return true;c.__v919=true;c.__v241=true; /* v248: o v246 espera a marca do v241, que este arquivo substitui */
  c.passos.forEach(p=>{const x=P[p.id];if(x)Object.keys(x).forEach(k=>{p[k]=x[k]})});
  if(typeof c.objetivo==='string')c.objetivo=c.objetivo.replace(/vender e o Financeiro confirmar\./,'vender e ver no Financeiro os títulos que nasceram no Vendido.');
  if(Array.isArray(c.aprendeu))c.aprendeu=c.aprendeu.map(a=>/só a confirmação do Financeiro cria as 3 parcelas/.test(a)?'O Vendido já cria os 3 títulos a receber; dinheiro mesmo só quando o Financeiro registra o recebimento.':a);
  return true}
if(!guia()){let n=0;const t=setInterval(()=>{if(guia()||++n>50)clearInterval(t)},200)}

/* ── a Base já carregada: no treino, cria o que estiver pendente e redesenha se mudou algo ── */
function primeira(){T_(()=>{envolvePagrec();if(varre()>0&&typeof renderMain==='function')renderMain()})}
primeira();setTimeout(primeira,1500);setTimeout(primeira,5000);
})();
