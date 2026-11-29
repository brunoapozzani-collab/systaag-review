/* =====================================================================================================
   v241 · FINANCEIRO DIRETO — O “CONFIRMAR” SAIU (Bruno, 29/11/2026)
   “O confirmar é desnecessário. Só precisa garantir que o dinheiro realmente entrou no Financeiro, e aí vai para o Lançamento.”
   · VENDIDO já cria os títulos a receber: no fim do A.vendido roda o MESMO caminho que o botão “Confirmar” rodava
     (A.confirmarVenda), com o plano do Fechamento do Comercial (sinal + parcelas — a tabela “Pagamento e NF” da proposta) e as
     participações/RT padrão. Ninguém clica em nada; não existe mais fila “Vendas a confirmar” para venda nova.
   · Venda que já estava parada sem confirmar (vendida antes desta regra, fotos de treino antigas): antes de cada tela ser
     desenhada, o que estiver pendente é confirmado do mesmo jeito. Nunca cria título duas vezes: só entra quem ainda não foi
     confirmado, e o A.confirmarVenda troca os títulos em aberto da proposta — não soma.
   · Financeiro › A receber: a seção “Vendas a confirmar” e o botão “Confirmar” não aparecem mais. Se uma venda não puder
     virar título (ex.: plano que não fecha em 100%), aparece um aviso com o motivo — nunca some em silêncio.
   · Guia (Aprender fazendo): o passo c1p44 deixa de mandar clicar em “Confirmar” e vira um passo de olhar os 3 títulos.
   O que o Financeiro já podia editar depois (títulos, recebimentos, RT) continua igual. Nada de editor novo.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v241)return;window.__v241=true;
const V=window.V241={auto:true,falhas:{}};
const brl=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const escH=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function pendentes(){try{return (FN.aConfirmar()||[]).filter(p=>p&&p.fin&&!p.fin.confirmada)}catch(e){return []}}
function titulos(pr){return (S.db.lancamentos||[]).filter(l=>l.tipo==='receber'&&l.origem_id===pr)}

/* A.confirmarVenda chamado duas vezes não é erro: a venda já tem os títulos */
if(typeof A==='object'&&typeof A.confirmarVenda==='function'&&!A.confirmarVenda.__v241){
  const _cv=A.confirmarVenda;
  A.confirmarVenda=function(pr){let p=null;try{p=get('propostas',pr)}catch(e){}
    if(p&&p.fin&&p.fin.confirmada)return undefined;
    return _cv.apply(A,arguments)};
  A.confirmarVenda.__v241=1}

/* o caminho do antigo “Confirmar”, rodado pelo sistema. A permissão “Confirmar vendas” era de quem clicava o botão;
   aqui quem age é a regra (Vendido = títulos), então roda com o perfil que tem a permissão e devolve o perfil em seguida. */
function confirma(pr){
  let p=null;try{p=get('propostas',pr)}catch(e){}
  if(!p||!p.fin||p.fin.confirmada)return false;
  const antes=S.perfil;
  try{const comPerm=((S.db.perfis||[]).find(x=>x.id==='gestor'&&(x.perms||[]).includes('confirmar_venda'))||(S.db.perfis||[]).find(x=>(x.perms||[]).includes('confirmar_venda')));
    if(comPerm)S.perfil=comPerm.id;
    A.confirmarVenda(pr);
    delete V.falhas[pr];return true}
  catch(e){V.falhas[pr]=String((e&&e.message)||e);return false}
  finally{S.perfil=antes}}
V.confirma=confirma;

/* tudo que estiver pendente vira título (vendas antigas, fotos de treino gravadas com o fluxo velho) */
/* v241b: na BASE REAL nada é criado em lote sem alguém ver — venda nova cria os títulos no Vendido; venda antiga que já estava
   parada aparece em A receber com um botão para criar os dela. A varredura automática vale só no MODO TREINO (fotos antigas). */
function varre(){if(!V.auto||!window.__TREINO)return 0;let n=0;
  try{if(typeof S!=='object'||!S||!S.db||!Array.isArray(S.db.propostas)||!Array.isArray(S.db.lancamentos)||typeof FN!=='object')return 0;
    pendentes().forEach(p=>{if(V.falhas[p.id]&&V.__rota!=='receber')return; /* quem falhou só tenta de novo na tela A receber */
      if(confirma(p.id))n++})}catch(e){}
  return n}
V.varre=varre;V.pendentes=pendentes;

/* 1 · VENDIDO cria os títulos na hora */
if(typeof A==='object'&&typeof A.vendido==='function'&&!A.vendido.__v241){
  const _v=A.vendido;
  A.vendido=function(pr){const r=_v.apply(this,arguments);
    if(V.auto){let p=null;try{p=get('propostas',pr)}catch(e){}
      if(p&&p.fin&&!p.fin.confirmada&&pendentes().some(x=>x.id===pr)){
        const ok=confirma(pr);const ts=titulos(pr);
        if(Array.isArray(r))r[0]=ok?('Financeiro: '+ts.length+' título'+(ts.length===1?'':'s')+' a receber criado'+(ts.length===1?'':'s')+' agora, pelo plano do Fechamento — '+brl(ts.reduce((a,l)=>a+(+l.valor||0),0))+' (Financeiro › A receber)')
          :('Financeiro: os títulos NÃO foram criados — '+(V.falhas[pr]||'motivo desconhecido')+' (veja em Financeiro › A receber)')}}
    return r};
  A.vendido.__v241=1}

/* 2 · antes de qualquer tela: o que estava parado sem confirmar vira título */
try{const _rm=window.renderMain;if(typeof _rm==='function'){window.renderMain=function(){try{V.__rota=(typeof route==='function'?(route()||{}).k:'')||'';varre()}catch(e){}return _rm.apply(this,arguments)}}}catch(e){}

/* 3 · A receber: sem “Vendas a confirmar”, sem botão “Confirmar”; se algo não virou título, o motivo aparece */
function aviso(){const ps=pendentes();if(!ps.length)return '';
  return '<div class="card p-3 mb-3" id="v241-sem-titulo" data-n="'+ps.length+'" style="border-left:4px solid #dc3545"><h6 class="mb-1">'+ps.length.toLocaleString('pt-BR')+' venda'+(ps.length===1?'':'s')+' sem títulos a receber</h6>'+
    '<div class="sub mb-1" style="font-size:12.5px">Os títulos nascem sozinhos no Vendido. Nestas, o sistema não conseguiu criar — corrija o motivo na proposta e volte a esta tela.</div>'+
    ps.map(p=>'<div style="font-size:13px;display:flex;gap:8px;align-items:center;padding:2px 0"><span><a href="#/editor/'+escH(p.id)+'"><b>'+escH(p.numero)+'</b></a> — '+escH(V.falhas[p.id]||'vendida antes de os títulos nascerem sozinhos')+'</span><button type="button" class="btn-soft" style="font-size:12px" onclick="run(()=>{if(!V241.confirma(\''+escH(p.id)+'\'))throw new RuleError(V241.falhas[\''+escH(p.id)+'\']||\'Não foi possível criar os títulos.\')},\'Títulos a receber criados\')">Criar os títulos desta venda</button></div>').join('')+'</div>'}
function semSecao(h){
  if(typeof h!=='string'||(h.indexOf('data-conf=')<0&&h.indexOf('Vendas que o Comercial fechou')<0&&h.indexOf('A.confirmarRapido(')<0))return h;
  try{const t=document.createElement('template');t.innerHTML=h;
    t.content.querySelectorAll('h6').forEach(x=>{if(/Vendas que o Comercial fechou/.test(x.textContent)){const c=x.closest('.card');if(c)c.remove()}});
    t.content.querySelectorAll('button[data-conf],button[onclick*="A.confirmarRapido("]').forEach(b=>{const c=b.closest('.card')||b;c.remove()});
    return t.innerHTML}catch(e){return h}}
function envolveReceber(){try{if(typeof SCREENS!=='object'||typeof SCREENS.receber!=='function'||SCREENS.receber.__v241)return;
  const _r=SCREENS.receber;
  SCREENS.receber=function(){V.__rota='receber';varre();let h=_r.apply(this,arguments);if(typeof h!=='string')return h;
    h=semSecao(h);const a=aviso();
    if(a){const i=h.indexOf('<div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-2"><div class="tabs mb-0" id="fs_rec_pills">');h=i>0?h.slice(0,i)+a+h.slice(i):a+h}
    return h};
  SCREENS.receber.__v241=1}catch(e){}}
envolveReceber();

/* 4 · GUIA — o passo “clique em Confirmar” vira “veja os títulos que nasceram no Vendido” */
const P={
 c1p44:{tela:'#/receber',menu:'Financeiro › A receber',ver:true,digite:[],
   faca:'Abra Financeiro › A receber e veja os 3 títulos da PROP-DEMO-001 (Cliente Exemplo): Sinal 30% de R$ 30.000,00 e duas parcelas de R$ 35.000,00. Eles nasceram sozinhos no VENDIDO — ninguém precisa confirmar. Depois clique em “Vi ✓”.',
   alvo:{css:'#fs_rec_tbl tbody tr',texto:'Cliente Exemplo',frame:null},
   prepara:"if(typeof FS==='object'&&FS.recF&&!document.querySelector('#fs_rec_total[data-f=\"todos\"]'))FS.recF('todos')",
   porque:'Não existe mais “Confirmar”: o VENDIDO do Comercial já cria os títulos a receber com o plano do Fechamento (R$ 30.000,00 + R$ 35.000,00 + R$ 35.000,00 = R$ 100.000,00). O Financeiro só registra o recebimento quando o dinheiro entra — aí ele vai para Lançamentos.'}
};
const OBJ_DE=/vender, abrir a proposta vendida e o Financeiro confirmar\./;
function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;const c=caps.find(x=>(x.passos||[]).some(p=>p.id==='c1p44'));if(!c)return false;if(c.__v241)return true;c.__v241=true;
  c.passos.forEach(p=>{const x=P[p.id];if(x){Object.keys(x).forEach(k=>{p[k]=x[k]});if(x.ver)p.pronto="GUIA.vi('"+p.id+"')"}});
  if(typeof c.objetivo==='string')c.objetivo=c.objetivo.replace(OBJ_DE,'vender, abrir a proposta vendida e ver no Financeiro os títulos que nasceram no Vendido.');
  if(Array.isArray(c.aprendeu))c.aprendeu=c.aprendeu.map(a=>/só a confirmação do Financeiro cria as 3 parcelas/.test(a)?'O Vendido já cria os 3 títulos a receber; dinheiro mesmo só quando o Financeiro registra o recebimento.':a);
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>50)clearInterval(t)},200)}

/* 5 · a Base já carregada: confirma o que estiver pendente e redesenha se mudou algo */
function primeira(){try{envolveReceber();if(varre()>0&&typeof renderMain==='function')renderMain()}catch(e){}}
primeira();setTimeout(primeira,1500);setTimeout(primeira,5000);
})();
