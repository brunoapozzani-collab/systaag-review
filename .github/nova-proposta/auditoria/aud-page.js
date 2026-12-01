/* Auditoria da tela nova de proposta — ajudantes que rodam DENTRO da página (build de produção, cópia só leitura).
   Tudo o que grava acontece só nas propostas “TESTE v254” criadas aqui; antes de cada clique o S.db inteiro volta à foto tirada
   depois de criar as propostas de teste (nenhum registro real fica mudado nem na memória). */
(function(){
if(window.__AUD)return;
const A_={};window.__AUD=A_;
const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
A_.toasts=[];A_.sujo=true;/* só volta a foto inteira se algo gravou (put/save) desde a última volta — a maioria dos cliques não grava */
(function(){const p0=window.put;if(typeof p0==='function')window.put=function(){A_.sujo=true;return p0.apply(this,arguments)};const s0=window.save;if(typeof s0==='function')window.save=function(){A_.sujo=true;return s0.apply(this,arguments)}})();
(function(){const t=window.toast;window.toast=function(m,bad){A_.toasts.push({m:String(m).replace(/<[^>]+>/g,'').slice(0,220),bad:!!bad,t:Date.now()});return t.apply(this,arguments)}})();
const TIPOS=['sistema','projeto','projeto_cabeamento','cabeamento','upgrade','adicional','acustica','focal','posvenda'];
const ESTADOS=['rascunho','enviada','vendida'];
const FONTE={sistema:'mt_S3',projeto:'env_1tHmbg8wmdNJ',projeto_cabeamento:'pr_ic8n8j',cabeamento:'pr_ic8n8j',upgrade:'mt_S3',adicional:'mt_S3',acustica:'mt_A2',focal:'mt_F2',posvenda:'at26-104383'};
A_.TIPOS=TIPOS;A_.ESTADOS=ESTADOS;
const clone=o=>JSON.parse(JSON.stringify(o));
/* as propostas de teste: uma por tipo × estado, cada uma com a sua obra de teste (nada aponta para obra, negócio ou opção reais) */
A_.criaFixtures=function(){const fech=clone((get('propostas','pr_ic8n8j')||{}).fechamento||{});const out=[];
  TIPOS.forEach(t=>ESTADOS.forEach(e=>{const src=get('propostas',FONTE[t]);if(!src)return;const id='TESTE-v254-'+t+'-'+e;if(get('propostas',id))return;
    const c=clone(src);c.id=id;c.numero='TESTE-'+(out.length+1)+'-'+e.slice(0,3);/* 02/12: sem o tipo no número — “focal” no número (impresso no PDF/.pptx do cliente) virava “marca” */c.nome='TESTE v254 — não é proposta real (nº '+(out.length+1)+')';/* sem o nome do tipo: “focal” no nome vira “marca” na vista do cliente */
    delete c.opcao_de;delete c.negociacao_id;c.opcao='A';c.opcoes=['A'];c.versoes=[];c.apresentacoes=[];c.ppts=[];
    if(['upgrade','adicional','cabeamento'].includes(t))c.tipo=t;if(t==='projeto_cabeamento')c.tipo='projeto_cabeamento';
    c.estado=e;if(e==='vendida'){c.vendida_em='2026-11-30';/* venda real sempre tem o registro do Financeiro (as 1.034 vendidas da Base têm) */if(!c.fin)c.fin=clone((get('propostas','mt_S3')||{}).fin||{confirmada:false,comissao_pct:0,rt_pct:0,parcelas:1,sinal_pct:100})}else{delete c.vendida_em}
    c.fechamento=c.fechamento&&Object.keys(c.fechamento).length?c.fechamento:clone(fech);
    /* a obra de teste nasce pela ação do próprio sistema (A.novaObra), como a de um usuário — nada copiado de uma obra real */
    const o0=src.obra_id?get('obras',src.obra_id):null;const cid=(o0&&o0.cliente_id)||c.cliente_id;
    if(cid){try{const oid=A.novaObra(cid,'TESTE v254 obra nº '+(out.length+1),'Rua Teste, 1 — São Paulo/SP');c.obra_id=oid}catch(err){c.obra_id=null;A_.obraErro=(A_.obraErro||[]).concat(t+'/'+e+': '+err.message)}}
    S.db.propostas.push(c);out.push(id)}));
  return out};
/* foto de tudo menos o catálogo (produtos, com as fotos, é o grosso e nenhum botão da tela muda produto — conferido a cada volta pelo tamanho e pela assinatura) */
const sigP=()=>{const a=S.db.produtos||[];let h=a.length;for(let i=0;i<a.length;i+=37){const x=a[i];h=(h*31+String(x&&x.preco).length+String(x&&x.nome).length)|0}return h};
A_.snap=function(){/* 02/12: a foto é tirada com a base já sincronizada (v267 adia as sincronizações até a pessoa parar; sem isto a foto guardava, p.ex., o nome na NF antes do espelho do cliente, e cada volta à foto fazia o rótulo oscilar) */try{if(window.__SINC)__SINC.descarrega('auditoria')}catch(e){}try{A_._pane=edPane}catch(e){A_._pane='proposta'}A_._ui={};/* só valores simples (texto, número, lista, objeto comum) — Set/Map/funções do sistema (ex.: S.changed) não se tocam */const simples=v=>v==null||['string','number','boolean'].includes(typeof v)||Array.isArray(v)||(typeof v==='object'&&Object.getPrototypeOf(v)===Object.prototype);Object.keys(S).forEach(k=>{if(k==='db'||k==='np'||!simples(S[k]))return;try{A_._ui[k]=JSON.stringify(S[k])}catch(e){}});const o={};Object.keys(S.db).forEach(k=>{if(k!=='produtos')o[k]=S.db[k]});A_._s=JSON.stringify(o);A_._pj=JSON.stringify(S.db.produtos);A_._sig=sigP();A_._np=JSON.stringify(S.np||{});return A_._s.length+A_._pj.length};
A_.restaura=function(){if(!A_.sujo&&!document.querySelector('#np-ov')){if(S.np&&typeof S.np==='object'){const n=JSON.parse(A_._np);Object.keys(S.np).forEach(k=>delete S.np[k]);Object.assign(S.np,n)}try{edPane=A_._pane}catch(e){}A_.uiVolta();S.deal=null;A_.toasts.length=0;A_.leves=(A_.leves||0)+1;return true}A_.sujo=false;A_.cheias=(A_.cheias||0)+1;const o=JSON.parse(A_._s);if(sigP()!==A_._sig){o.produtos=JSON.parse(A_._pj);A_.prodMudou=(A_.prodMudou||0)+1}Object.keys(S.db).forEach(k=>{if(!(k in o)&&k!=='produtos')delete S.db[k]});Object.keys(o).forEach(k=>{S.db[k]=o[k]});
  if(S.np&&typeof S.np==='object'){const n=JSON.parse(A_._np);Object.keys(S.np).forEach(k=>delete S.np[k]);Object.assign(S.np,n)}
  try{edPane=A_._pane}catch(e){}A_.uiVolta();S.deal=null;document.querySelectorAll('#np-ov,.modal.show,.modal-backdrop').forEach(e=>e.remove());A_.toasts.length=0;return true};
/* o que está na tela: contagem de blocos que só podem existir uma vez */
A_.dups=function(){/* a janela por cima (Modo cliente, comparar, kits) tem a sua própria moldura: fica fora da contagem da tela */const fora=e=>!e.closest('#np-ov,.modal');const q=s=>[...document.querySelectorAll(s)].filter(fora).length;const vis=s=>[...document.querySelectorAll(s)].filter(e=>fora(e)&&e.getBoundingClientRect().width>0).length;
  const cards=[...document.querySelectorAll('.np .v254 .doc')].map(d=>d.dataset.card);const dupCards=cards.filter((x,i)=>cards.indexOf(x)!==i);
  const ts=[...document.querySelectorAll('.toast')].filter(e=>e.getBoundingClientRect().width>0).map(e=>e.innerText.trim());const dupT=ts.filter((x,i)=>x&&ts.indexOf(x)!==i);
  return {np:q('.np'),hero:q('.np .np-hero'),steps:q('.np .np-steps'),nav:vis('.np .navbar2'),intro:vis('.np .intro'),v254:q('.np .v254'),conf:q('.np .v254 [data-conf]'),fluxo:q('.np .np-fluxo, .np [data-fluxo]'),dupCards,dupToasts:dupT}};
/* os elementos que a pessoa pode usar na tela, na ordem do documento */
const SEL='.np button, .np a[href], .np [onclick]:not(button):not(a), .np select, .np input:not([type=hidden]), .np textarea, .np summary';
A_.vis=e=>{const r=e.getBoundingClientRect();if(r.width<2||r.height<2)return false;const cs=getComputedStyle(e);return cs.visibility!=='hidden'&&cs.display!=='none'};
/* cada elemento tem uma chave estável (tipo + texto + ação + quantos iguais vieram antes): achar de novo não depende da posição */
const desc=e=>({tag:e.tagName.toLowerCase(),type:e.type||'',txt:(e.innerText||e.value||e.placeholder||e.title||'').replace(/\s+/g,' ').trim().slice(0,70),oc:(e.getAttribute('onclick')||e.getAttribute('onchange')||e.getAttribute('href')||'').slice(0,200),dis:!!e.disabled});
const lista=()=>{const vis=[...document.querySelectorAll(SEL)].filter(A_.vis);const n={};return vis.map((e,i)=>{const d=desc(e);/* campo: a chave é a ação (onchange), não o valor — o valor muda com o próprio teste */const base=d.tag+'|'+(['input','select','textarea'].includes(d.tag)?d.type:(d.txt.replace(/^✓ Gerado.*$/,'')||''))+'|'+d.oc;n[base]=(n[base]||0)+1;d.key=base+'#'+n[base];d.i=i;d.el=e;return d})};
A_.elementos=function(){return lista().map(d=>{const o=Object.assign({},d);delete o.el;o.oc=o.oc.slice(0,90);return o})};
A_.acha=function(key){const d=lista().find(x=>x.key===key);return d?d.el:null};
A_.el=function(i){return lista()[i]?lista()[i].el:null};
A_.marca=function(k){const e=typeof k==='string'?A_.acha(k):A_.el(k);if(!e)return false;document.querySelectorAll('[data-aud]').forEach(x=>x.removeAttribute('data-aud'));e.setAttribute('data-aud','1');return true};
/* campos: muda o valor do jeito que a pessoa faz (select: outra opção; texto/número/data: o mesmo valor) e dispara o evento */
A_.campo=function(k){const e=typeof k==='string'?A_.acha(k):A_.el(k);if(!e)return 'sumiu';if(e.disabled||e.readOnly)return 'desligado';const tg=e.tagName;
  if(tg==='SELECT'){const op=[...e.options].findIndex((o,j)=>j!==e.selectedIndex&&!o.disabled);if(op>=0)e.selectedIndex=op;e.dispatchEvent(new Event('change',{bubbles:true}));return 'select→'+(e.options[e.selectedIndex]||{}).text}
  if(e.type==='checkbox'||e.type==='radio'){e.click();return 'clicado'}
  if(e.type==='file')return 'arquivo';
  e.focus();e.dispatchEvent(new Event('input',{bubbles:true}));e.dispatchEvent(new Event('change',{bubbles:true}));e.blur();return 'mesmo valor'};
/* o que se espera de cada documento da proposta (para conferir o arquivo baixado) */
A_.esperado=function(pid){const p=get('propostas',pid);const R=M.resumo(p);const X=T(()=>nomeCliente.ponte(p,R),null);
  const n2=v=>(Math.round((+v||0)*100)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  const prods=new Map();(p.blocos||[]).forEach(b=>(b.itens||[]).forEach(l=>{const pr=get('produtos',l.produto_id);if(pr)prods.set(pr.id,pr)}));
  const NAO=nomeCliente.NAO_MARCA;const nz=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
  const marcas=[...new Set([...prods.values()].map(x=>String(x.marca||'').trim()).filter(m=>m&&!NAO.has(nz(m))&&!/^TG_/i.test(m)))];
  const modelos=[...new Set([...prods.values()].map(x=>nomeCliente.modelo(x)).filter(m=>/\d/.test(m)&&m.length>=3))];
  return {tot2:'R$ '+n2(R.tot),tot2n:n2(R.tot),tot0:'R$ '+Math.round(Math.abs(X?X.total:R.tot)).toLocaleString('pt-BR'),totNum:Math.round(R.tot*100)/100,marcas,modelos,tipo:NP.tipoDe(p),estado:p.estado}};
A_.passos=pid=>NP.TIPOS[NP.tipoDe(get('propostas',pid))].passos.slice();
/* abre o passo e só volta depois que a troca de endereço (se houve) terminou de redesenhar — senão o redesenho atrasado engole o próximo clique */
A_.ir=async function(pid,passo,pane){const pa=String(passo).split('/');passo=pa[0];pane=pane||pa[1];
  if(location.hash!=='#/editor/'+pid){await new Promise(res=>{let ok=false;const h=()=>{if(ok)return;ok=true;window.removeEventListener('hashchange',h);setTimeout(res,350)};window.addEventListener('hashchange',h);location.hash='#/editor/'+pid;setTimeout(h,1500)})}
  S.np.passo[pid]=passo;if(pane)try{edPane=pane}catch(e){}try{renderMain()}catch(e){}await A_.estavel(1000);return true};
/* espera a tela parar de mudar (a troca de endereço redesenha um instante depois) */
A_.estavel=async function(ms){let n=document.querySelector('.np'),t=performance.now(),fim=performance.now()+(ms||1200);while(performance.now()<fim){await new Promise(r=>setTimeout(r,60));const m=document.querySelector('.np');if(m!==n){n=m;t=performance.now()}else if(performance.now()-t>220)return true}return false};
/* o que a trava v197 prendeu (a nuvem guarda os registros presos neste navegador): por tabela */
A_.presos=function(){try{const p=JSON.parse(localStorage.getItem('systaag_nuvem_presos')||'[]');const u=p[p.length-1];if(!u)return null;const t={};(u.regs||[]).forEach(r=>{t[r.tabela]=(t[r.tabela]||0)+1});return {n:u.n,quando:u.quando,tabelas:t}}catch(e){return null}};
/* estado de tela fora da base (ex.: S.kitPr = seletor de kit aberto) volta ao de antes */
A_.uiVolta=function(){if(!A_._ui)return;if(S.kitPr!==undefined&&!('kitPr' in A_._ui))S.kitPr=null;Object.keys(A_._ui).forEach(k=>{try{S[k]=A_._ui[k]===undefined?undefined:JSON.parse(A_._ui[k])}catch(e){}})};
A_.panes=()=>[...document.querySelectorAll('.np button[onclick^="NP.pane("]')].map(b=>(b.getAttribute('onclick').match(/NP\.pane\('([^']+)'\)/)||[])[1]).filter(Boolean);
})();
