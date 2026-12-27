/* =====================================================================================================
   v377 · O VISUAL NOVO, UM DEPARTAMENTO DE CADA VEZ (Bruno, 23/12/2026)
   "let's start from people up because the crm i will have to take a look first before changing anything" ·
   "the same as in the fluxo de caixa".
   §1 O KIT: uma folha de estilo só, na linguagem do Fluxo de caixa (Mercury, do awesome-design-md). Vale apenas nas
      telas da lista TELAS. Para vestir o próximo departamento basta acrescentar as rotas dele. O CRM fica FORA até o
      Bruno olhar.
   §2 Exportar sobe para o cabeçalho nessas telas, e o rodapé ganha espaço: os botões redondos não tapam a última linha.
      Conserto em todas as telas: contas que viravam uma coluna de números voltam a ser uma linha.
   §3 Pessoas › Visão: abre com as pessoas, não com cartões. NENHUMA CONTA MUDA: os números são lidos da tela que já
      existia (o HTML dela é a fonte); a parede de rostos usa a mesma lista de pessoas ativas e só aparece se bater.
   ===================================================================================================== */
(function(){'use strict';
if(window.__novoVisual)return;window.__novoVisual=true;
if(typeof SCREENS!=='object'||typeof S==='undefined')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=n=>(+n||0).toLocaleString('pt-BR');
const TELAS={pes:['pchome','pcentrada','pctreinos','pcmetas','pccultura','fcmanut','rh'],
  fin:['frelat','pagrec','finlanc','nf','impostos','ffolha','fcontas','fsaldos','dre','fobras','fcativos','ffalta','finconfig'],
  est:['epainel','estoque','obrascompras','cotacoes','reposicao','areceber','entradas','separacao','montagens','saidas','conferencia','travado','rma','baixas','cortarrolo','manutencao','semproposito'],
  care:['posvisao','chamados','pospropostas','posatend','posfield','posrelos','posdash','posgerencial','posandamento','poscrono','posobras','posresultado','posusuarios','poscarteira','posconfat','poscentral'],
  prj:['prjpainel','prjobras','prjarquivos','prjcrono','prjhoras'],
  ope:['copainel','opeatividades','obras','meudia','pendencias','planejamento','agendaobras','cronogramas','programacao','execucao','equipes','frota','comunicados','relobra','aprovacoes'],
  com:['hoje','propostas','prevendas','acustica','rettroc','nova'],
  crm:['fcpainel','fcclientes','fcvisitas','fceventos']};
/* telas que são lista no endereço simples e ficha com um id: a ficha tem o desenho dela (a obra, aprovada em 21/12) */
const SO_LISTA=['fobras','obras','prjobras','propostas','chamados'];
const rota=()=>T(()=>route().k,'')||'';
const depto=()=>SO_LISTA.includes(rota())&&T(()=>route().arg,'')?'':Object.keys(TELAS).find(d=>TELAS[d].includes(rota()))||'';

/* ═════════ §1 o kit ═════════ */
const M='html[data-nv] #main';
document.head.insertAdjacentHTML('beforeend',`<style id="nv-css">
html[data-nv]{--nv:#5266eb;--nvt:#3b4bc8;--nvi:var(--tx,#28253b);--nvm:var(--mut,#554e7b);--nvl:color-mix(in srgb,var(--nv) 10%,var(--card,#fff));--nvb:color-mix(in srgb,var(--nv) 13%,var(--bd,#e6e5f0));--nvg:#12784f;--nvr:#b3263f;--nvw:#8a5a0a}
html[data-nv][data-theme=dark]{--nvt:#b9c1ff;--nvg:#5fd3a6;--nvr:#ff9aad;--nvw:#f0c36a}
${M}{padding-bottom:104px;font-variant-numeric:tabular-nums}
${M} h1.h1{font-size:clamp(25px,2.5vw,32px);font-weight:600;letter-spacing:-.02em;line-height:1.15;margin-bottom:4px}
${M} h1.h1+.sub{font-size:14.5px;max-width:76ch;line-height:1.5}
${M} h6{font-size:17px;font-weight:600;letter-spacing:-.01em}
${M} .card{border-radius:14px;border:1px solid var(--nvb);box-shadow:none}
${M} .card .card{border:0;border-radius:0}
${M} .btn-apple,${M} .btn-soft{border-radius:40px;min-height:38px;padding:0 18px;font-size:14px;font-weight:600;border:0;box-shadow:none;display:inline-flex;align-items:center;justify-content:center;text-decoration:none;white-space:nowrap}
${M} .btn-apple{background:var(--nv);color:#fff}${M} .btn-apple:hover{background:#4155d6}
${M} .btn-soft{background:var(--nvl);color:var(--nvt)}${M} .btn-soft:hover{background:color-mix(in srgb,var(--nv) 18%,var(--card,#fff))}
${M} td .btn-apple,${M} td .btn-soft,${M} .pc-check .btn-soft{min-height:32px;padding:0 14px;font-size:13px}
${M} :is(button,a,select,input,summary):focus-visible{outline:2px solid var(--nv);outline-offset:2px}
${M} .pc-grid{gap:0;border:1px solid var(--nvb);border-radius:14px;overflow:hidden;background:var(--card,#fff);margin-bottom:20px}
${M} .pc-grid .pc-k{border:0;border-radius:0;box-shadow:1px 0 0 var(--nvb),0 1px 0 var(--nvb);padding:18px 20px;background:none}
${M} .pc-grid .pc-k:hover{background:var(--nvl)}
${M} .pc-k .lb{font-size:13px;font-weight:500;opacity:1;color:var(--nvm);padding-right:16px}
${M} .pc-k .v{font-size:30px;font-weight:600;letter-spacing:-.02em;margin:6px 0 2px}
${M} .pc-k .s{font-size:13px;opacity:1;color:var(--nvm)}
${M} .pc-k:has(.pc-bad) .v{color:var(--nvr)}${M} .pc-k:has(.pc-warn) .v{color:var(--nvw)}
${M} .pc-chip{font-size:12.5px;font-weight:500;padding:3px 10px}
${M} .tbl th,${M} .table th{font-size:12.5px;font-weight:600;letter-spacing:0;text-transform:none;color:var(--nvm);background:none;border-bottom:1px solid var(--nvb);padding:12px 16px}
${M} .tbl td,${M} .table td{font-size:14px;padding:12px 16px;border-bottom:1px solid color-mix(in srgb,var(--nvb) 60%,transparent);vertical-align:middle}
${M} .tbl tbody tr:last-child td{border-bottom:0}${M} .tbl tbody tr:hover td{background:color-mix(in srgb,var(--nv) 4%,transparent)}
${M} .form-control,${M} .form-select{border-radius:22px;border-color:var(--nvb);min-height:38px;padding-left:16px;font-size:14px}
${M} textarea.form-control{border-radius:14px}
${M} .fx2-search{padding:14px 16px 4px;gap:12px}
${M} .pc-check{font-size:14px;padding:12px 0;gap:12px;border-top-color:var(--nvb)}${M} .pc-check .who{font-size:13px;opacity:1;color:var(--nvm)}
${M} .pc-cal{gap:6px}${M} .pc-cal .d{border:0;background:color-mix(in srgb,var(--nv) 5%,var(--card,#fff));border-radius:10px;min-height:76px;padding:8px 10px;font-size:12.5px}
${M} .pc-cal .d b{font-size:14px;font-weight:600}${M} .pc-cal .d.today{background:var(--nv);color:#fff;box-shadow:none}${M} .pc-cal .d.today b{color:#fff}
${M} .pc-cal .ev{background:var(--nv);color:#fff;border-radius:8px;padding:3px 7px;margin-top:5px;font-size:12px}${M} .pc-cal .ev.anv{background:#f6d98f;color:#4a3300}${M} .pc-cal .today .ev{background:#fff;color:#28253b}
${M} .avd-stage{background:var(--nvl);border-color:var(--nvb);border-radius:14px;padding:14px 18px}
${M} .avd-tabs{border-radius:24px;background:var(--nvl);padding:4px}${M} .avd-tabs button{border-radius:20px;min-height:36px;padding:0 18px;font-size:14px}
${M} .avd-q,${M} .avd-ring{border-radius:14px}${M} .avd-q.on{box-shadow:0 0 0 2px var(--nv);border-color:transparent}
@media(max-width:1500px){html[data-nv] #main .nv-largo>[class*=col-lg]{width:100%}}
@media(max-width:700px){${M} .pc-k .v{font-size:25px}${M} .pc-cal .d{min-height:50px;padding:5px 6px}${M} .pc-cal{gap:3px}${M} .tbl th,${M} .tbl td{padding:10px 12px}}
/* a resposta no alto (escura) com as barras, usada nas telas que abrem com uma pergunta */
${M} .nvh{background:#171721;color:#ededf3;border-radius:16px;padding:clamp(20px,2.6vw,32px);display:grid;grid-template-columns:minmax(0,1fr) minmax(0,1.15fr);gap:24px 40px;align-items:end;position:relative;overflow:hidden;margin-bottom:20px}
${M} .nvh::before{content:"";position:absolute;right:-120px;top:-180px;width:480px;height:480px;border-radius:50%;background:radial-gradient(closest-side,rgba(82,102,235,.4),transparent);pointer-events:none}
${M} .nvh>*{position:relative;min-width:0}${M} .nvh h2{font-size:clamp(26px,3vw,40px);font-weight:600;line-height:1.1;letter-spacing:-.02em;margin:0;color:#ededf3;text-wrap:balance}
${M} .nvh p{color:#c3c3cc;font-size:15px;margin:10px 0 0}${M} .nvh p b{color:#ededf3;font-weight:600}${M} .nvh .tt{margin-top:18px}
${M} .nvb{display:flex;gap:10px;align-items:flex-end}${M} .nvb button{flex:1;min-width:0;border:0;background:none;color:#ededf3;display:flex;flex-direction:column;align-items:stretch;justify-content:flex-end;text-align:left;padding:8px;border-radius:12px;font:inherit;font-size:13px;line-height:1.35}
${M} .nvb button:not(:disabled):hover,${M} .nvb .on{background:rgba(255,255,255,.09)}${M} .nvb b{font-size:14.5px;font-weight:600;white-space:nowrap}${M} .nvb i{display:block;background:#7f90ff;border-radius:6px 6px 0 0;margin:8px 0}${M} .nvb .hot i{background:#ff7d93}${M} .nvb :disabled i{background:#4a4a63}${M} .nvb small{color:#c3c3cc;font-size:12.5px}
${M} .nvseg{display:inline-flex;flex-wrap:wrap;gap:3px;background:var(--nvl);border-radius:24px;padding:4px}${M} .nvseg button{border:0;background:none;color:var(--nvt);border-radius:20px;min-height:38px;padding:0 20px;font:inherit;font-size:14.5px;font-weight:600}${M} .nvseg .on{background:var(--nv);color:#fff}
${M} .nvseg.leve{background:none;padding:0}${M} .nvseg.leve button{color:var(--nvm);font-weight:500}${M} .nvseg.leve .on{background:var(--nvl);color:var(--nvt)}
${M} .nvfil>*{width:auto}${M} .nvfil input{flex:1 1 240px;max-width:360px}${M} .nvfil select{max-width:320px}
${M} details.nvd:not([open])>div{display:none}${M} details.nvd{border:1px solid var(--nvb);border-radius:14px;background:var(--card,#fff);margin-top:20px}${M} details.nvd>summary{cursor:pointer;padding:18px 22px;font-weight:600;font-size:16px;list-style-position:inside}${M} details.nvd>div{padding:0 22px 22px}
@media(max-width:900px){${M} .nvh{grid-template-columns:minmax(0,1fr)}}
@media(max-width:600px){${M} .nvb{gap:2px}${M} .nvb button{padding:6px 4px}${M} .nvb b{font-size:12px;letter-spacing:-.02em}${M} .nvb span,${M} .nvb small{font-size:12px}${M} .nvfil input,${M} .nvfil select{flex:1 1 100%;max-width:none}}
/* cartões de número e abas das outras telas */
${M} .tabs button{border-radius:20px;border-color:transparent;background:transparent;color:var(--nvm);font-weight:500;font-size:14px;min-height:36px;padding:0 16px}${M} .tabs button:hover{background:var(--nvl)}${M} .tabs button.on{background:var(--nvl);color:var(--nvt);font-weight:600;border-color:transparent;box-shadow:none}
/* tabelas largas: a primeira coluna fica à vista ao correr para o lado; texto comprido quebra em vez de empurrar o valor para fora */
${M} #fs_obras :is(td,th){padding-left:10px;padding-right:10px}${M} #fs_obras th{white-space:normal}${M} #fs_obras :is(th,td):first-child{position:sticky;left:0;background:var(--card,#fff);z-index:1;min-width:200px}
${M} #lx_tbl .lx-cell{min-height:28px}${M} #lx_tbl td:nth-child(5){white-space:normal;min-width:240px;max-width:320px}${M} #lx_tbl td:nth-child(9){white-space:normal;min-width:150px;max-width:190px}
${M} .table>:not(caption)>*>*{color:var(--nvi)}${M} .table>:not(caption)>*>:is(.neg,.text-danger){color:var(--nvr)}${M} .table>:not(caption)>*>.sub{color:var(--nvm)}
${M} .table>:not(caption)>*>:is(.pos,.text-success){color:var(--nvg)}
@media(max-width:600px){${M} #fs_dre :is(td,th){white-space:normal;padding:10px 12px}${M} #fs_dre td:nth-child(2){white-space:nowrap}${M} #fs_dre :is(td,th):nth-child(3){display:none}}
${M} .v907root .table :is(td,th){padding-left:12px;padding-right:12px}
${M} :is(.stat,.dir-k) .lb,${M} .card>.lb{font-size:13px;font-weight:500;letter-spacing:0;text-transform:none;opacity:1;color:var(--nvm)}
${M} .stat .v,${M} .stat .mono,${M} .stat .num{font-family:inherit;letter-spacing:-.02em;font-weight:600}
${M} .chip{border-radius:20px;font-weight:500}
/* §2 */
html[data-nv] #v192-fab{display:none!important}
html[data-nv] :is(#taag-chat-bubble,#um-bubble){bottom:18px!important;width:44px!important;height:44px!important}html[data-nv] #um-bubble{right:74px!important}
#main .card.nv-frase{display:block}
#main table.nv-nome td:first-child{white-space:normal;min-width:220px;max-width:360px;overflow-wrap:anywhere}
/* §3 */
#nvp{color:var(--nvi)}#nvp *{box-sizing:border-box;min-width:0}
#nvp .hero{background:#171721;color:#ededf3;border-radius:16px;padding:clamp(22px,3vw,36px);position:relative;overflow:hidden}
#nvp .hero::before{content:"";position:absolute;right:-120px;top:-180px;width:480px;height:480px;border-radius:50%;background:radial-gradient(closest-side,rgba(82,102,235,.4),transparent);pointer-events:none}
#nvp .hero>*{position:relative}
#nvp .top{display:flex;flex-wrap:wrap;gap:20px 48px;align-items:flex-end;justify-content:space-between}
#nvp .ans{font-size:clamp(28px,3.8vw,46px);font-weight:600;line-height:1.08;letter-spacing:-.02em;margin:0;color:#ededf3}
#nvp .hero p{color:#c3c3cc;font-size:15px;margin:10px 0 0}#nvp .hero p a{color:#ededf3;text-underline-offset:3px}
#nvp .wall{display:flex;flex-wrap:wrap;gap:8px;margin-top:26px}
#nvp .wall a{width:42px;height:42px;border-radius:50%;display:grid;place-items:center;color:#fff;font-size:13px;font-weight:600;text-decoration:none;transition:opacity .2s,transform .15s}
#nvp .wall a::before{content:attr(data-i)}#nvp .wall a:hover{transform:scale(1.14)}#nvp .wall a:focus-visible{outline:2px solid #fff;outline-offset:2px}#nvp .wall .off{opacity:.16}
#nvp .quem{min-height:24px;margin-top:16px;color:#c3c3cc;font-size:14px}#nvp .quem b{color:#ededf3;font-weight:600}
#nvp .g{display:grid;grid-template-columns:minmax(0,1.15fr) minmax(0,1fr);gap:20px;margin-top:20px;align-items:start}
#nvp .col{display:grid;gap:20px}
#nvp section{background:var(--card,#fff);border:1px solid var(--nvb);border-radius:14px;padding:22px 24px}
#nvp h2{font-size:19px;font-weight:600;letter-spacing:-.01em;margin:0 0 4px;color:var(--nvi)}#nvp .m{color:var(--nvm);font-size:14px;margin:0 0 12px}
#nvp .set{display:grid;grid-template-columns:minmax(110px,11em) 1fr 34px;gap:14px;align-items:center;width:100%;border:0;background:none;color:inherit;font:inherit;font-size:14px;text-align:left;padding:7px 8px;border-radius:10px;min-height:36px}
#nvp .set:hover,#nvp .set.on{background:var(--nvl)}#nvp .set i{display:block;height:10px;border-radius:5px;background:#9cb4e8}#nvp .set.on i{background:var(--nv)}#nvp .set b{text-align:right;font-weight:600}
#nvp .lin{display:grid;grid-template-columns:54px 1fr 16px;gap:12px;align-items:center;padding:13px 0;border-top:1px solid var(--nvb);color:inherit;text-decoration:none;font-size:14.5px}
#nvp .lin:hover span b{color:var(--nvt)}#nvp .lin strong{font-size:27px;font-weight:600;line-height:1;letter-spacing:-.02em}#nvp .lin.bad strong{color:var(--nvr)}#nvp .lin.warn strong{color:var(--nvw)}#nvp .lin b{display:block;font-weight:600}#nvp .lin small{color:var(--nvm);font-size:13px}
#nvp .ok{display:flex;gap:12px;align-items:center;color:var(--nvg);font-weight:600;padding:12px 0}#nvp .ok i{font-size:24px}
#nvp .cic{display:grid;grid-template-columns:92px 1fr;gap:18px;align-items:center;color:inherit;text-decoration:none}#nvp .cic svg{width:92px;height:92px}
#nvp .av{display:grid;grid-template-columns:1fr auto;gap:12px;padding:12px 0;border-top:1px solid var(--nvb);font-size:14.5px}#nvp .av b{font-weight:600}#nvp .av span{color:var(--nvm);font-size:13px;white-space:nowrap}
@media(max-width:1000px){#nvp .g{grid-template-columns:minmax(0,1fr)}}@media(max-width:600px){#nvp .set{grid-template-columns:minmax(0,1.5fr) minmax(40px,1fr) 26px;gap:10px;padding:7px 0}#nvp section{padding:18px}#nvp .wall{gap:6px}#nvp .wall a{width:36px;height:36px;font-size:12px}}
@media(prefers-reduced-motion:reduce){#nvp .wall a{transition:none}}
</style>`);

/* ═════════ §2 aplica na tela certa, e o Exportar no cabeçalho ═════════ */
/* conserto (todas as telas): o cartão do Bootstrap é uma coluna, então uma conta escrita dentro dele ("356 = 71 + 5 …")
   virava uma pilha com um número por linha (Obras e clientes, Resultado por obra, Saldos das contas, faixa da prospecção). */
function frases(){document.querySelectorAll('#main .card:not(.place):not(.nv-frase)').forEach(c=>{for(const n of c.childNodes)if(n.nodeType===3&&n.textContent.trim()){if(getComputedStyle(c).flexDirection==='column')c.classList.add('nv-frase');break}})}
/* conserto: em Obras e clientes e em Resultado por obra um nome comprido de uma só obra (1.340 px) empurrava todas as outras
   colunas (cliente, situação, contratado, margem) para fora da tela. O nome agora quebra em linhas. */
function nomes(){if(rota()==='obras'||rota()==='fobras')document.querySelectorAll('#main .tblwrap>table.tbl').forEach(t=>t.classList.add('nv-nome'))}
function veste(){T(frases);T(nomes);const d=depto(),h=document.documentElement;if(!d){if(h.hasAttribute('data-nv'))h.removeAttribute('data-nv');return}
  if(h.getAttribute('data-nv')!==d)h.setAttribute('data-nv',d);
  const m=document.getElementById('main');if(!m)return;
  if(rota()==='fcmanut')m.querySelectorAll('.row.g-3').forEach(r=>r.classList.add('nv-largo'));
  exporta(m)}
function exporta(m){const f=document.getElementById('v192-fab'),velho=m.querySelector('#nv-exp');
  const quer=!!f&&f.style.display!=='none'&&!!m.querySelector('table');
  if(!quer){if(velho)velho.remove();return}if(velho)return;
  const h=m.querySelector('h1.h1');const cab=h&&h.closest('.d-flex.justify-content-between');if(!cab)return;
  let a=cab.children.length>1?cab.lastElementChild:null;if(!a){a=document.createElement('div');a.className='d-flex gap-2 flex-wrap';cab.appendChild(a)}
  const b=document.createElement('button');b.id='nv-exp';b.type='button';b.className='btn-soft';b.innerHTML='<i class="bi bi-download me-1" aria-hidden="true"></i>Exportar';b.onclick=ev=>{ev.stopPropagation();f.click()};a.appendChild(b)}
const _rm=window.renderMain;
if(typeof _rm==='function'){const g=function(){T(()=>{const d=depto(),h=document.documentElement;d?h.setAttribute('data-nv',d):h.removeAttribute('data-nv')});const r=_rm.apply(this,arguments);T(veste);setTimeout(()=>T(veste),60);setTimeout(()=>T(veste),500);return r};Object.keys(_rm).forEach(k=>{g[k]=_rm[k]});window.renderMain=g}
addEventListener('hashchange',()=>setTimeout(()=>T(veste),0));

/* ═════════ §3 Pessoas › Visão ═════════ */
const ativas=()=>(S.db.pessoas||[]).filter(p=>p&&p.ativo!==false&&!p.desligado);
const ini=n=>{const a=String(n||'').trim().split(/\s+/);return ((a[0]||'')[0]||'')+((a.length>1?a[a.length-1]:'')[0]||'')};
function le(h){const x=new DOMParser().parseFromString('<div>'+h+'</div>','text/html');const t=e=>e?e.textContent.replace(/\s+/g,' ').trim():'';
  const k={};x.querySelectorAll('.pc-k').forEach(a=>{k[t(a.querySelector('.lb'))]={v:t(a.querySelector('.v')),s:t(a.querySelector('.s')),h:a.getAttribute('href')}});
  const sec=n=>[...x.querySelectorAll('.card')].find(c=>t(c.querySelector('h6')).indexOf(n)===0);
  const st=[...(sec('Headcount por setor')||x.createElement('i')).querySelectorAll('tbody tr')].map(r=>[t(r.cells[0]),+t(r.cells[1]).replace(/\D/g,'')]);
  const co=[...(sec('Comunicados recentes')||x.createElement('i')).querySelectorAll('.pc-check')].map(c=>({t:t(c.querySelector('b')),s:t(c.querySelector('.sub')),d:t(c.querySelector('.who'))}));
  const bt=x.querySelector('.btn-apple');return {k,st,co,bt:bt?bt.getAttribute('onclick'):''}}
/* o mesmo número do aviso amarelo de Avaliação de desempenho: lido de lá, não refeito aqui */
function semGestor(){return T(()=>{const m=/<b>([\d.]+) de [\d.]+<\/b> pessoas? ainda sem gestor/.exec(SCREENS.pcmetas());return m?+m[1].replace(/\./g,''):0},0)}
let sel='';
const setorDe=p=>p.dep||'—';
function quem(){if(!sel)return 'Cada círculo é uma pessoa. Toque para abrir a ficha.';const L=ativas().filter(p=>setorDe(p)===sel);return `<b>${E(sel)} · ${N(L.length)}</b> &nbsp;${L.map(p=>E(p.nome)).join(', ')}`}
function tela(h){const d=le(h),K=d.k,n=x=>+String((K[x]||{}).v||'').replace(/\D/g,'')||0;const P=ativas(),tot=n('Pessoas ativas');
  if(!K['Pessoas ativas']||!d.st.length)return h;                      /* a tela mudou de forma: fica a antiga */
  if(sel&&!d.st.some(s=>s[0]===sel))sel='';
  const ordem=d.st.map(s=>s[0]);const W=P.slice().sort((a,b)=>ordem.indexOf(setorDe(a))-ordem.indexOf(setorDe(b))||String(a.nome).localeCompare(b.nome,'pt-BR'));
  const [en,sa]=String((K['Entraram / saíram no mês']||{}).v||'0 / 0').split('/').map(x=>+x.trim()||0);
  const max=Math.max(...d.st.map(s=>s[1]),1);
  const ce=K['Certificações vencidas']||{s:''},vd=+(/\d+/.exec(ce.s)||[0])[0],ci=K['Ciclo de avaliação'],an=K['Aniversários da semana']||{v:'0',s:''},ob=K['Integrações abertas']||{s:''};
  const L=[];const li=(q,cl,a,b,on)=>{if(q)L.push(`<a class="lin ${cl}" href="${on.h||'javascript:void 0'}"${on.c?` onclick="${E(on.c)}"`:''}><strong>${N(q)}</strong><span><b>${a}</b><small>${b}</small></span><i class="bi bi-chevron-right" aria-hidden="true"></i></a>`)};
  const cert=st=>({c:`event.preventDefault();NOVOV.certs('${st}')`});
  li(n('Certificações vencidas'),'bad',n('Certificações vencidas')===1?'certificação vencida':'certificações vencidas','quem está sem ela não entra na escala',cert('vencida'));
  li(vd,'warn',vd===1?'certificação vence em até 45 dias':'certificações vencem em até 45 dias','dá tempo de renovar',cert('vencendo'));
  li(n('Integrações abertas'),'warn',n('Integrações abertas')===1?'integração aberta':'integrações abertas',E(ob.s),{h:'#/pcentrada'});
  /* "tudo em dia" só quando há o que conferir: sem nenhuma certificação registrada, ou com gente sem gestor, a tela diz isso */
  const regs=T(()=>(S.db.pc.certs||[]).length,0)+T(()=>RHCAL.certs().length,0);
  if(!regs)L.push(`<a class="lin warn" href="#/pctreinos"><strong>0</strong><span><b>certificações registradas</b><small>sem o registro, ninguém é avisado quando uma vencer</small></span><i class="bi bi-chevron-right" aria-hidden="true"></i></a>`);
  const sg=semGestor();li(sg,'warn',sg===1?'pessoa sem gestor definido':'pessoas sem gestor definido','o gestor é quem faz a avaliação',{h:'#/pcmetas'});
  let cic='';if(ci){const m=/(\d+) de (\d+)/.exec(ci.s)||[0,0,tot],f=+m[1],t=+m[2]||1,C=2*Math.PI*38;
    cic=`<section><a class="cic" href="#/pcmetas"><svg viewBox="0 0 92 92" role="img" aria-label="${f} de ${t}"><circle cx="46" cy="46" r="38" fill="none" stroke="color-mix(in srgb,#5266eb 16%,var(--card,#fff))" stroke-width="10"/>${f?`<circle cx="46" cy="46" r="38" fill="none" stroke="#5266eb" stroke-width="10" stroke-linecap="round" stroke-dasharray="${f/t*C} ${C}" transform="rotate(-90 46 46)"/>`:''}<text x="46" y="53" text-anchor="middle" font-size="22" font-weight="600" fill="currentColor">${N(f)}</text></svg><span><h2>Avaliação · ${E(ci.v)}</h2><p class="m" style="margin:0">${E(ci.s)}</p></span></a></section>`}
  return `<div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3"><div><h1 class="h1">Pessoas &amp; Cultura</h1><div class="sub">Folha, férias e benefícios ficam em <a href="#/rh">RH</a>. Acesso ao sistema, em <a href="#/equipe">Usuários e permissões</a>.</div></div><div class="d-flex gap-2 flex-wrap">${d.bt?`<button class="btn-apple" onclick="${E(d.bt)}"><i class="bi bi-person-plus me-1" aria-hidden="true"></i>Admitir pessoa</button>`:''}</div></div>
<div id="nvp"><div class="hero"><div class="top"><div><h2 class="ans">${N(tot)} ${tot===1?'pessoa faz':'pessoas fazem'} a TAAG</h2><p>${N(d.st.length)} setores · este mês <a href="#/pcentrada">${N(en)} ${en===1?'entrou':'entraram'} e ${N(sa)} ${sa===1?'saiu':'saíram'}</a></p></div></div>
${P.length===tot?`<div class="wall">${W.map(p=>`<a href="#/pcpessoas/${encodeURIComponent(p.id)}" data-s="${E(setorDe(p))}" class="${sel&&setorDe(p)!==sel?'off':''}" data-i="${E(ini(p.nome).toUpperCase())}" style="background:color-mix(in srgb,${T(()=>V194.corDe(p),'#5266eb')} 78%,#000)" title="${E(p.nome)} · ${E(p.cargo||setorDe(p))}" aria-label="${E(p.nome)}, ${E(p.cargo||setorDe(p))}"></a>`).join('')}</div><div class="quem" id="nv-quem" aria-live="polite">${quem()}</div>`:''}</div>
<div class="g"><section><h2>Onde elas trabalham</h2><p class="m">Toque num setor para ver quem é de lá.</p>${d.st.map(s=>`<button type="button" class="set ${sel===s[0]?'on':''}" data-s="${E(s[0])}" aria-pressed="${sel===s[0]}" onclick="NOVOV.setor(this.dataset.s)"><span>${E(s[0])}</span><i style="width:${s[1]/max*100}%"></i><b>${N(s[1])}</b></button>`).join('')}<p class="m" style="margin:10px 8px 0">Total: ${N(d.st.reduce((a,s)=>a+s[1],0))} pessoas</p></section>
<div class="col"><section><h2>Precisa de você</h2>${L.length?L.join(''):'<div class="ok"><i class="bi bi-check-circle-fill" aria-hidden="true"></i>Tudo em dia com o time.</div>'}</section>${cic}
<section><h2>Na empresa</h2><a class="lin" href="#/pccultura"><strong>${E(an.v)}</strong><span><b>${an.v==='1'?'aniversário':'aniversários'} nos próximos 7 dias</b><small>${E(an.s)}</small></span><i class="bi bi-chevron-right" aria-hidden="true"></i></a>${d.co.slice(0,3).map(c=>`<div class="av"><b>${E(c.t)}</b><span>${E(c.d)}</span></div>`).join('')}<a class="btn-soft" style="margin-top:10px" href="#/comunicados">Ver comunicados</a></section></div></div></div>`}
window.NOVOV={TELAS,veste,
  setor(s){sel=sel===s?'':s;document.querySelectorAll('#nvp .set').forEach(b=>{const o=b.dataset.s===sel;b.classList.toggle('on',o);b.setAttribute('aria-pressed',o)});document.querySelectorAll('#nvp .wall a').forEach(a=>a.classList.toggle('off',!!sel&&a.dataset.s!==sel));const q=document.getElementById('nv-quem');if(q)q.innerHTML=quem()},
  certs(st){T(()=>{COP.ui.pctreinos=Object.assign({},COP.ui.pctreinos||{},{st})});location.hash='#/pctreinos'}};
(function(){const f=SCREENS.pchome;if(typeof f!=='function')return;SCREENS.pchome=function(){const h=f.apply(this,arguments);if(typeof h!=='string')return h;try{return tela(h)}catch(e){console.error('v377 visao',e);return h}}})();
T(()=>{if(depto())render()});
})();
