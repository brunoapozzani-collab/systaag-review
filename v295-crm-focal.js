/* v295 — CRM Focal (FPBN): a loja Focal powered by Naim ganha o seu CRM dentro do departamento CRM,
   ao lado do Relacionamento (CRM), cada um num grupo que abre e fecha no menu.
   ── O que é de quem (uma fonte da verdade) ──
   • Base › Focal (CRM)  (#/dbfocal) — onde a equipe da Focal lança: contatos, visitas, números da semana por rede,
     eventos e promoções, etapas e listas. Excluir só existe aqui (vai para a Lixeira da Base).
   • CRM › Focal (CRM)   (#/fcpainel, #/fcclientes, #/fcvisitas, #/fceventos) — só lê da Base e dos registros do sistema.
   • Propostas e vendas  — são as propostas Focal de sempre (S.db.propostas, linha 'focal', número F-…), feitas no
     carrinho de Comercial › Focal (loja): "Enviar proposta" (fica em aberto) ou "Fechar venda agora" (o checkout
     de sempre). A proposta guarda focal_contato = id do contato; o CRM não guarda valor nenhum.
   • Comercial › Gestão › Boutique — visitas, status, origem, consultor e tempo na loja passam a vir do CRM Focal.
   Dados (todos sincronizados pela nuvem v172, registro por registro):
     focal_contatos [{id,nome,tel,canal,evento,interesses[],interesse_txt,cons,nota,d,etapa,cliente_id,h[{d,t}]}]
     focal_visitas  [{id,cid,d,t,min,cons,ouviu,prox}]
     focal_semanas  [{id,ini,canal,inv,alc,cli}]
     focal_eventos  [{id,n,tipo,ini,fim,rep}]
     focal_cfg      {etapas[{id,n,ganho?,perdido?,prop?,visita?}],canais[],consultoras[],produtos[],modelos[]}   */
(function(){
'use strict';
if(window.V295)return;
const W=window;
/* ───────── utilidades ───────── */
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const N=v=>(+v||0).toLocaleString('pt-BR');
const R$=v=>'R$ '+(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const PC=(a,b)=>b?(a/b*100).toLocaleString('pt-BR',{maximumFractionDigits:1})+'%':'—';
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const BR=d=>/^\d{4}-\d{2}-\d{2}/.test(d||'')?d.slice(8,10)+'/'+d.slice(5,7)+'/'+d.slice(0,4):(d||'—');
const ID=p=>p+Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const norm=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const pn=s=>{s=String(s||'').trim();if(!s)return 0;if(/,\d{1,2}$/.test(s))s=s.replace(/\./g,'').replace(',','.');else s=s.replace(/[.,](?=\d{3}\b)/g,'');return +s.replace(/[^\d.-]/g,'')||0};
const telN=t=>String(t||'').replace(/\D/g,'').replace(/^55(?=\d{10,11}$)/,'');
const aviso=(m,err)=>{try{toast(m,err)}catch(e){}};
const quem=()=>{try{const u=typeof me==='function'?me():S.user;return (u&&(u.nome||u.login))||''}catch(e){return ''}};
const grava=()=>{try{save()}catch(e){}};
const tela=()=>{try{return route().k}catch(e){return ''}};
const CORES={Instagram:'#c2185b',Facebook:'#1565c0',WhatsApp:'#1b7f3b',Loja:'#475569',Google:'#a16207','Indicação':'#6f42c1',Telefone:'#64748b',Outros:'#94a3b8'};
const cor=k=>CORES[k]||'#94a3b8';
const TEMPOS=[['15 min',15],['30 min',30],['1h',60],['2h',120],['3h ou mais',180]];

/* ───────── dados (lidos sempre de S.db: a nuvem pode trocar o objeto a qualquer hora) ───────── */
const CFG0=()=>({etapas:[{id:'e1',n:'Novo contato'},{id:'e2',n:'Pediu valores'},{id:'e3',n:'Visitou a loja',visita:1},{id:'e4',n:'Proposta enviada',prop:1},{id:'e5',n:'Negociando desconto'},{id:'e6',n:'Venda fechada',ganho:1},{id:'e7',n:'Retomar contato'},{id:'e8',n:'Não seguiu',perdido:1}],
 canais:['Instagram','Facebook','WhatsApp','Loja','Google','Indicação','Telefone','Outros'],
 consultoras:['Isabela','Nailla'],
 produtos:['Kanta','Sopra','Utopia','Aria','Theva','Bathys','Mu-So','Naim (eletrônicos)','Subwoofer','Fones','Caixas embutidas'],
 modelos:[{id:'evm-bf',n:'Black Friday',tipo:'Promoção',rep:'Todo ano'},{id:'evm-natal',n:'Natal com condições de Black',tipo:'Promoção',rep:'Todo ano'},{id:'evm-audicao',n:'Noite de audição na loja',tipo:'Evento na loja',rep:'Todo mês'}]});
const arr=k=>{if(!Array.isArray(S.db[k]))S.db[k]=[];return S.db[k]};
const cfg=()=>{const c=S.db.focal_cfg;if(c&&Array.isArray(c.etapas)&&c.etapas.length){['canais','consultoras','produtos','modelos'].forEach(k=>{if(!Array.isArray(c[k]))c[k]=CFG0()[k]});return c}S.db.focal_cfg=CFG0();return S.db.focal_cfg};
const D={get c(){return arr('focal_contatos')},get v(){return arr('focal_visitas')},get s(){return arr('focal_semanas')},get ev(){return arr('focal_eventos')}};
const contato=id=>D.c.find(c=>c.id===id);
const etapa=id=>cfg().etapas.find(e=>e.id===id)||cfg().etapas[0];
const etG=()=>cfg().etapas.find(e=>e.ganho),etP=()=>cfg().etapas.find(e=>e.perdido);
const etProp=()=>cfg().etapas.find(e=>e.prop)||cfg().etapas.find(e=>/proposta/i.test(e.n));
const etVis=()=>cfg().etapas.find(e=>e.visita)||cfg().etapas.find(e=>/visit/i.test(norm(e.n)));
const idxEt=id=>cfg().etapas.findIndex(e=>e.id===id);
const visitasDe=c=>D.v.filter(v=>v.cid===c.id);
/* propostas: as da aba Propostas, ligadas ao contato */
const VEND=new Set(['vendida','em_obra','concluida']),PERD=new Set(['perdida','cancelada']);
const propsDe=c=>(S.db.propostas||[]).filter(p=>p.focal_contato===c.id&&!p.demo);
const stP=p=>VEND.has(p.estado)?'vendida':PERD.has(p.estado)?'perdida':'aberta';
const valorP=p=>{try{return M.total(p)||0}catch(e){return 0}};
const vendidas=c=>propsDe(c).filter(p=>stP(p)==='vendida'),abertas=c=>propsDe(c).filter(p=>stP(p)==='aberta');
const F={visitou:c=>visitasDe(c).length>0,proposta:c=>propsDe(c).length>0,venda:c=>vendidas(c).length>0,aberta:c=>abertas(c).length>0};
const valorVenda=c=>vendidas(c).reduce((a,p)=>a+valorP(p),0);
/* a etapa que o quadro mostra: a proposta manda (venda → etapa de venda; proposta aberta → no mínimo "Proposta enviada") */
function etapaDe(c){const g=etG(),pp=etProp();const ve=vendidas(c).length,ab=abertas(c).length;let id=c.etapa;if(!cfg().etapas.some(e=>e.id===id))id=cfg().etapas[0].id;
 if(ve&&!ab&&g)return g.id;
 if(ab&&pp){const e=etapa(id);if(e.ganho||e.perdido||idxEt(id)<idxEt(pp.id))return pp.id;return id}
 if(g&&id===g.id&&!ve)return (pp||cfg().etapas[0]).id;
 return id}
function totais(cs){cs=cs||D.c;const ve=cs.filter(F.venda);return {ct:cs.length,vi:cs.filter(F.visitou).length,pr:cs.filter(F.proposta).length,ve:ve.length,val:ve.reduce((a,c)=>a+valorVenda(c),0),np:cs.reduce((a,c)=>a+propsDe(c).length,0),npv:cs.reduce((a,c)=>a+vendidas(c).length,0),ab:cs.filter(F.aberta).length}}
function porCanal(){return cfg().canais.map(k=>{const cs=D.c.filter(c=>c.canal===k);const w=D.s.filter(s=>s.canal===k);return {k,...totais(cs),inv:w.reduce((a,s)=>a+(+s.inv||0),0),alc:w.reduce((a,s)=>a+(+s.alc||0),0),cli:w.reduce((a,s)=>a+(+s.cli||0),0)}})}
function porProduto(){return cfg().produtos.map(p=>({p,n:D.c.filter(c=>(c.interesses||[]).includes(p)).length})).filter(x=>x.n).sort((a,b)=>b.n-a.n)}
const semProduto=()=>D.c.filter(c=>!(c.interesses||[]).length).length;
const eventos=()=>D.ev.slice().sort((a,b)=>String(a.ini).localeCompare(b.ini));
const evNome=id=>((D.ev.find(e=>e.id===id))||{}).n||'';
/* a meta e o vendido da Focal: os MESMOS números de Gestão (S.db.metas.focal; propostas Focal vendidas no ano) */
const anoMeta=()=>String((S.db.meta&&S.db.meta.ano)||new Date().getFullYear());
function vendidoFocal(){const ano=anoMeta();const ps=(S.db.propostas||[]).filter(p=>p.linha==='focal'&&VEND.has(p.estado)&&!p.demo&&String(p.vendida_em||'').slice(0,4)===ano);
 const crm=ps.filter(p=>p.focal_contato&&contato(p.focal_contato));return {tot:ps.reduce((a,p)=>a+valorP(p),0),n:ps.length,crm:crm.reduce((a,p)=>a+valorP(p),0),ncrm:crm.length}}
const metaFocal=()=>+((S.db.metas||{}).focal)||0;

/* filtros (um lugar só: quadro, Painel, Gestão e Base usam este) */
const FATO={visitou:'visitaram a loja',proposta:'com proposta',venda:'com venda',aberta:'com proposta em aberto'};
function filtrar(cs,f){f=f||S.fcF||{};return cs.filter(c=>(!f.q||norm([c.nome,c.tel,c.nota,(c.interesses||[]).join(' '),c.interesse_txt].join(' ')).includes(norm(f.q))||(telN(f.q)&&telN(c.tel).includes(telN(f.q))))&&(!f.canal||c.canal===f.canal)&&(!f.cons||c.cons===f.cons)&&(!f.evento||c.evento===f.evento)&&(!f.produto||(c.interesses||[]).includes(f.produto)||(f.produto==='__sem'&&!(c.interesses||[]).length))&&(!f.fato||F[f.fato](c))&&(!f.fato2||F[f.fato2](c))&&(!f.etapa||etapaDe(c)===f.etapa))}
function filtrarV(vs,f){f=f||S.fcFv||{};return vs.filter(v=>{const c=contato(v.cid);return (!f.q||norm([c&&c.nome,v.ouviu,v.prox].join(' ')).includes(norm(f.q)))&&(!f.cons||v.cons===f.cons)&&(!f.canal||(c&&c.canal)===f.canal)&&(!f.t||v.t===f.t)})}
function abrirClientes(f){S.fcF=Object.assign({},f||{});S._fcKeep=true;try{closeDr()}catch(e){}if(tela()==='fcclientes')render();else location.hash='#/fcclientes'}
function abrirVisitas(f){S.fcFv=Object.assign({},f||{});S._fcKeepV=true;try{closeDr()}catch(e){}if(tela()==='fcvisitas')render();else location.hash='#/fcvisitas'}

/* ───────── CSS (só dentro de .fcx e da gaveta) ───────── */
const CSS=`.fcx .sub,.fcx .fnota,.fcx .vazio,.fcx .ftabs a,.fcx .col h2 span,.fcx .cc .t2,.fcx .fev .dt small,.fcx .fun .pct,.fcx .ft th,.fcxd .sub,.fcxd .fhist span{color:#4e5a6b!important}.fcx .ftabs a.on,.fcx .flk,.fcxd .flk{color:#0062c4!important}
.fcx{--f-bd:var(--bd,#e2e8f0);--f-sub:rgba(127,127,127,.06);--f-mut:var(--mut,#526077);--f-ap:var(--apple,#0071e3);--f-ok:#157347;--f-bad:#b42318;--f-warn:#8a5a00}
.fcx .hd{display:flex;align-items:flex-end;gap:12px;flex-wrap:wrap;margin-bottom:16px}.fcx .hd h1{margin:0}.fcx .hd .act{margin-left:auto;display:flex;gap:8px;flex-wrap:wrap}
.fcx .g2{display:grid;gap:14px;grid-template-columns:minmax(0,1fr) minmax(0,1fr)}.fcx .g3{display:grid;gap:14px;grid-template-columns:repeat(auto-fit,minmax(210px,1fr))}@media(max-width:860px){.fcx .g2{grid-template-columns:minmax(0,1fr)}}
.fcx .card{padding:18px}.fcx .card h3,.fcxd h3{font-size:14px;font-weight:700;margin:0 0 2px}
.fcx .big,.fcx .fdoor.big{font-size:clamp(26px,3.2vw,34px);font-weight:800;letter-spacing:-.02em;line-height:1}
.fcx .num,.fcxd .num{font-variant-numeric:tabular-nums;white-space:nowrap}
.fdoor{background:none;border:0;padding:2px 4px;margin:-2px -4px;min-height:28px;min-width:28px;color:inherit;font:inherit;cursor:pointer;text-align:inherit;border-radius:6px;text-decoration:underline dotted rgba(127,127,127,.5)}.fdoor:hover{color:var(--apple,#0071e3)}
.fcx .vazio,.fcxd .vazio{border:1px dashed var(--bd,#e2e8f0);border-radius:12px;padding:16px;text-align:center;color:var(--mut,#526077);font-size:13px;margin-top:12px}
.flk{color:var(--apple,#0071e3);background:none;border:0;padding:0;font:inherit;font-weight:700;cursor:pointer;text-decoration:underline}
.fcx .fun{display:grid;gap:8px;margin-top:12px}.fcx .fun .row{display:grid;grid-template-columns:96px minmax(0,1fr) 110px;align-items:center;gap:10px;margin:0}
.fcx .fun .tr{height:36px;border-radius:9px;background:rgba(127,127,127,.08);border:1px solid var(--bd,#e2e8f0);overflow:hidden;display:block;width:100%;padding:0;cursor:pointer}.fcx .fun .bar{height:100%;border-radius:8px;display:flex;align-items:center;padding:0 10px;min-width:44px;color:#fff;font-weight:800}
@media(max-width:640px){.fcx .fun .row{grid-template-columns:72px minmax(70px,1fr) 62px}.fcx .fun .bar{min-width:36px;padding:0 6px}}
.fcx .fun .pct{font-size:12px;color:var(--mut,#526077);text-align:right}
.fcx table.ft,.fcxd table.ft{width:100%;border-collapse:collapse;margin-top:10px}.ft td,.ft th{padding:8px 7px;border-bottom:1px solid var(--bd,#e2e8f0);font-size:13px;text-align:right}.ft th{font-size:11.5px;color:var(--mut,#526077);font-weight:600}
.ft td:first-child,.ft th:first-child,.ft .l{text-align:left}.ft tr.tot td{font-weight:800;border-bottom:0}
.ftag{display:inline-flex;align-items:center;gap:5px;font-size:11.5px;font-weight:600;padding:2px 9px;border-radius:99px;background:rgba(127,127,127,.08);border:1px solid var(--bd,#e2e8f0)}.ftag i{width:7px;height:7px;border-radius:50%;display:inline-block}
.fcx .fbars{display:grid;gap:6px;margin-top:12px}.fcx .fbars .r{display:grid;grid-template-columns:130px minmax(0,1fr) 34px;gap:10px;align-items:center;min-height:30px;width:100%;margin:0}.fcx .fbars .b{height:20px;border-radius:6px;background:linear-gradient(90deg,#6f42c1,#9b7be0);display:block}
.fcx .ring{display:flex;gap:18px;align-items:center;flex-wrap:wrap}.fcx .ring svg{width:118px;height:118px;flex:none}
.fnota{font-size:12px;color:var(--mut,#526077);margin-top:8px}.fcx .scroll{overflow-x:auto}@media(min-width:861px){.fcx .scroll.alto{max-height:520px;overflow-y:auto}}
.fcx .bar1{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:12px}
.fcx .bar1 input,.fcx .bar1 select{height:40px;border:1px solid var(--bd,#e2e8f0);border-radius:99px;background:var(--card,#fff);padding:0 14px;font-size:15px;color:inherit}.fcx .bar1 input{flex:1;min-width:200px;max-width:320px}
.fchip{display:inline-flex;gap:6px;align-items:center;font-size:12.5px;padding:4px 10px;border-radius:99px;background:rgba(0,113,227,.1);color:var(--apple,#0071e3);border:0;cursor:pointer;min-height:32px}
.fcx .board{display:grid;grid-auto-flow:column;grid-auto-columns:minmax(220px,1fr);gap:10px;overflow-x:auto;padding-bottom:10px}
.fcx .col{background:rgba(127,127,127,.06);border:1px solid var(--bd,#e2e8f0);border-radius:14px;padding:10px;min-height:150px}
.fcx .col h2{margin:2px 4px 10px;font-size:12.5px;display:flex;justify-content:space-between;gap:6px;font-weight:700}.fcx .col h2 span{color:var(--mut,#526077)}
.fcx .cc{display:block;width:100%;text-align:left;background:var(--card,#fff);border:1px solid var(--bd,#e2e8f0);border-radius:11px;padding:10px 11px;margin-bottom:8px;cursor:pointer;color:inherit}.fcx .cc:hover{border-color:var(--apple,#0071e3)}
.fcx .cc b{display:block;font-size:13.5px}.fcx .cc .t2{font-size:12px;color:var(--mut,#526077);margin-top:3px;display:block}
.fcx .ftabs{display:flex;gap:4px;border-bottom:1px solid var(--bd,#e2e8f0);margin-bottom:16px;overflow-x:auto}
.fcx .ftabs a{padding:10px 14px;font-weight:600;color:var(--mut,#526077);border-bottom:2px solid transparent;white-space:nowrap;text-decoration:none;min-height:44px;display:inline-flex;align-items:center}.fcx .ftabs a.on{color:var(--apple,#0071e3);border-color:var(--apple,#0071e3)}
.ffrm>*{min-width:0}.ffld input,.ffld select,.ffld textarea{width:100%;min-width:0;box-sizing:border-box}.ffrm{display:grid;grid-template-columns:repeat(auto-fit,minmax(170px,1fr));gap:10px;align-items:end}
.ffld{display:grid;gap:4px;font-size:12px;color:var(--mut,#526077)}.ffld input,.ffld select,.ffld textarea{height:42px;border:1px solid var(--bd,#e2e8f0);border-radius:10px;background:var(--card,#fff);padding:0 11px;font-size:15px;color:var(--tx,inherit)}.ffld textarea{height:78px;padding:9px 11px}
.fchecks{display:flex;flex-wrap:wrap;gap:6px}.ffld .fchecks input[type=checkbox]{height:18px;width:18px;padding:0;margin:0}.fchecks label{display:inline-flex;gap:6px;align-items:center;font-size:13px;color:var(--tx,inherit);border:1px solid var(--bd,#e2e8f0);border-radius:99px;padding:6px 11px;min-height:36px;cursor:pointer}
.fdrop{border:2px dashed var(--bd,#e2e8f0);border-radius:14px;padding:22px;text-align:center;cursor:pointer;display:block}.fdrop:hover{border-color:var(--apple,#0071e3)}
.flist{list-style:none;margin:8px 0 0;padding:0}.flist li{display:flex;gap:6px;align-items:center;padding:6px 0;border-bottom:1px solid var(--bd,#e2e8f0)}
.flist input{flex:1;height:38px;border:1px solid var(--bd,#e2e8f0);border-radius:8px;background:var(--card,#fff);padding:0 10px;font-size:15px;color:inherit}
.fib{min-width:38px;height:38px;border-radius:8px;border:1px solid var(--bd,#e2e8f0);background:var(--card,#fff);cursor:pointer;color:inherit}
.fcx .fev{display:grid;grid-template-columns:64px minmax(0,1fr) auto;gap:14px;align-items:center;padding:12px 0;border-bottom:1px solid var(--bd,#e2e8f0)}
.fcx .fev .dt{background:rgba(127,127,127,.06);border:1px solid var(--bd,#e2e8f0);border-radius:12px;text-align:center;padding:6px 0;font-weight:800;line-height:1.1}.fcx .fev .dt small{display:block;font-size:10.5px;color:var(--mut,#526077);font-weight:600}.fcx .fev.ph .dt{border-style:dashed}
.fmsg{font-size:13px;color:#b42318;min-height:18px;margin-top:6px}
#fcx-ov{position:fixed;inset:0;background:rgba(0,0,0,.4);z-index:1040;display:none}#fcx-ov.on{display:block}
.fcxd{position:fixed;top:0;right:0;bottom:0;width:min(480px,100%);background:var(--card,#fff);color:var(--tx,inherit);z-index:1041;box-shadow:-12px 0 40px rgba(0,0,0,.2);transform:translateX(105%);transition:transform .22s;overflow-y:auto;padding:22px;visibility:hidden}
.fcxd.on{transform:none;visibility:visible}.fcxd h2.tt{margin:0 0 4px;font-size:20px;padding-right:48px;font-weight:700}.fcxd .fx{position:absolute;right:14px;top:14px;width:44px;height:44px;border-radius:50%;border:1px solid var(--bd,#e2e8f0);background:var(--card,#fff);cursor:pointer;color:inherit}
.fcxd .grid{display:grid;gap:12px}.fcxd .bloco{border:1px solid var(--bd,#e2e8f0);border-radius:14px;margin-top:12px;padding:14px}
.fhist{margin-top:12px;border-left:2px solid var(--bd,#e2e8f0);padding-left:12px}.fhist div{margin-bottom:10px;font-size:13px}.fhist span{display:block;font-size:11.5px;color:var(--mut,#526077)}
.fbtn{min-height:40px;border-radius:99px;border:1px solid var(--bd,#e2e8f0);background:var(--card,#fff);padding:0 16px;cursor:pointer;font-weight:600;display:inline-flex;align-items:center;gap:7px;color:inherit}
.fbtn.pri{background:#0062c4;border-color:#0062c4;color:#fff}.fbtn.sm{min-height:34px;padding:0 12px;font-size:12.5px}.fbtn.warn{border-color:#b42318;color:#b42318}.fbtn.ok{border-color:#157347;color:#157347}
#subnav .v295h{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;width:100%;cursor:pointer;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:var(--mut);background:rgba(127,127,127,.10);border-radius:8px;padding:9px 12px;margin:12px 0 4px}
#subnav .v295h:first-child{margin-top:0}#subnav .v295h:focus-visible{outline:2px solid var(--apple)}#subnav .v295b{margin-left:6px}
.v295loja{display:flex;gap:12px;align-items:center;flex-wrap:wrap;background:rgba(0,113,227,.08);border:1px solid rgba(0,113,227,.35);border-radius:12px;padding:10px 14px;margin-bottom:12px;font-size:13.5px}
.v295loja b{font-weight:700}.v295loja .fbtn{margin-left:auto}`;
function css(){if(document.getElementById('v295css'))return;const s=document.createElement('style');s.id='v295css';s.textContent=CSS;document.head.appendChild(s)}

/* ───────── gaveta ───────── */
let lastFocus=null;
function dr(){css();let d=document.getElementById('fcx-dr');if(d)return d;const ov=document.createElement('div');ov.id='fcx-ov';ov.onclick=closeDr;document.body.appendChild(ov);
 d=document.createElement('aside');d.id='fcx-dr';d.className='fcxd';d.setAttribute('role','dialog');d.setAttribute('aria-modal','true');d.setAttribute('aria-label','CRM Focal');
 d.innerHTML='<button onclick="void 0" class="fx" type="button" aria-label="Fechar"><span aria-hidden="true" style="font-size:22px;line-height:1">×</span></button><div id="fcx-drb"></div>';d.querySelector('.fx').onclick=closeDr;document.body.appendChild(d);return d}
function openDr(h){const d=dr();lastFocus=document.activeElement;document.getElementById('fcx-drb').innerHTML=h;document.getElementById('fcx-ov').classList.add('on');d.classList.add('on');setTimeout(()=>{const f=d.querySelector('#fcx-drb input:not([type=hidden]),#fcx-drb select,#fcx-drb textarea,#fcx-drb button');(f||d.querySelector('.fx')).focus()},30)}
function closeDr(){const d=document.getElementById('fcx-dr');if(!d||!d.classList.contains('on'))return;d.classList.remove('on');document.getElementById('fcx-ov').classList.remove('on');document.getElementById('fcx-drb').innerHTML='';if(lastFocus&&document.contains(lastFocus))try{lastFocus.focus()}catch(e){}}
const msg=(id,t)=>{const m=document.getElementById(id);if(m)m.innerHTML=t};

/* ───────── telas do CRM ───────── */
const head2=(t,s,act)=>`<div class="hd"><div><h1 class="h1">${t}</h1><div class="sub">${s}</div></div>${act?`<div class="act">${act}</div>`:''}</div>`;
const bNovo=`<button onclick="void 0" class="fbtn pri" data-fact="novo"><i class="bi bi-plus-lg" aria-hidden="true"></i>Novo contato</button>`;
const bVisita=`<button onclick="void 0" class="fbtn" data-fact="visita"><i class="bi bi-door-open" aria-hidden="true"></i>Registrar visita</button>`;
const door=(f,txt,lbl,cls)=>`<button onclick="void 0" class="fdoor ${cls||''}" data-fdoor='${E(JSON.stringify(f))}'${lbl?` title="${E(lbl)}"`:''}>${txt}</button>`;
const doorV=(f,txt,cls)=>`<button onclick="void 0" class="fdoor ${cls||''}" data-fdoorv='${E(JSON.stringify(f))}'>${txt}</button>`;

function telaPainel(){const k=totais(),vf=vendidoFocal(),meta=metaFocal();const falta=Math.max(0,meta-vf.tot),p=meta?Math.min(1,vf.tot/meta):0,r=50,L=2*Math.PI*r;const PCn=porCanal(),PR=porProduto(),mx=PR.length?PR[0].n:1,ev=eventos();const inv=PCn.reduce((a,c)=>a+c.inv,0);
 const outras=vf.tot-vf.crm;
 return `<div class="fcx">${head2('Focal · Painel','Focal powered by Naim · tudo aqui sai do que a equipe lança em Base › Focal (CRM) e das propostas Focal do Comercial',bVisita+bNovo)}
 <div class="g2">
 <div class="card"><h3>Meta de vendas da Focal ${anoMeta()}</h3><div class="sub">A mesma de Comercial › Gestão › Boutique · meta em Base › Listas &amp; regras</div>
  <div class="ring" style="margin-top:12px"><svg viewBox="0 0 118 118" role="img" aria-label="${PC(vf.tot,meta)} da meta"><circle cx="59" cy="59" r="${r}" fill="none" stroke="rgba(127,127,127,.18)" stroke-width="12"/>${vf.tot?`<circle cx="59" cy="59" r="${r}" fill="none" stroke="#0062c4" stroke-width="12" stroke-linecap="round" stroke-dasharray="${L*p} ${L}" transform="rotate(-90 59 59)"/>`:''}<text x="59" y="64" text-anchor="middle" font-size="19" font-weight="800" fill="currentColor">${PC(vf.tot,meta)}</text></svg>
  <div><button onclick="void 0" class="fdoor big num" data-fgestao="1" title="Abrir as ${vf.n} propostas Focal vendidas">${R$(vf.tot)}</button><div class="sub">vendido de ${R$(meta)} · ${N(vf.n)} propostas</div><div class="num" style="margin-top:8px;font-weight:700;color:${falta?'#b42318':'#157347'}">Faltam ${R$(falta)}</div>
  <div class="fnota">${R$(vf.tot)} = ${vf.crm?door({fato:'venda'},R$(vf.crm),'Clientes do CRM com venda'):R$(0)} de clientes do CRM + <button onclick="void 0" class="fdoor" data-fgestao="1">${R$(outras)}</button> de outras vendas Focal (planilha de metas e loja sem contato no CRM)</div></div></div></div>
 <div class="card"><h3>Funil: contato → visita → proposta → venda</h3><div class="sub">Cada cliente contado uma vez · conta o que aconteceu (visita registrada, proposta ligada), não a coluna do quadro</div>
  <div class="fun">${[['Contatos',k.ct,'#c2185b','',{}],['Visitaram',k.vi,'#0062c4',PC(k.vi,k.ct)+' dos contatos',{fato:'visitou'}],['Propostas',k.pr,'#6f42c1',PC(k.pr,k.ct)+' dos contatos',{fato:'proposta'}],['Vendas',k.ve,'#157347',PC(k.ve,k.pr)+' das propostas',{fato:'venda'}]].map(([l,v,c,t,f])=>`<div class="row"><b style="font-size:13px">${l}</b><button onclick="void 0" class="tr" data-fdoor='${E(JSON.stringify(f))}' title="${l}: ${v}"><span class="bar" style="width:${k.ct?Math.max(10,v/k.ct*100):0}%;background:${c}">${v}</span></button><span class="pct">${k.ct?t:''}</span></div>`).join('')}</div>
  ${k.ct?`<div class="fnota">${k.np?`${door({fato:'proposta'},N(k.np)+' proposta'+(k.np>1?'s':'')+' para '+N(k.pr)+' cliente'+(k.pr>1?'s':''))} · ${door({fato:'venda'},N(k.npv)+' vendida'+(k.npv===1?'':'s')+' ('+N(k.ve)+' cliente'+(k.ve===1?'':'s')+')')} · ${door({fato:'aberta'},N(k.ab)+' cliente'+(k.ab===1?'':'s')+' com proposta em aberto')} · `:''}ticket médio ${k.npv?R$(k.val/k.npv)+' por proposta vendida':'—'} · de cada 100 contatos, ${Math.round(k.vi/k.ct*100)} visitaram a loja</div>`:`<div class="vazio">Nenhum contato ainda. Use <b>Novo contato</b> ou suba a planilha em <button onclick="void 0" class="flk" data-fgo="dbfocal">Base › Focal (CRM)</button>.</div>`}</div>
 </div>
 <div class="card" style="margin-top:14px"><h3>Canais: de onde vem quem compra</h3><div class="sub">Contatos, visitas e vendas: dos clientes · investido, alcance e cliques: dos números da semana em Base › Focal (CRM) · clique num número para ver os clientes</div>
  <div class="scroll"><table class="ft no-filter"><thead><tr data-v138="no"><th>Canal</th><th>Contatos</th><th>Visitaram</th><th>Vendas</th><th>Contato → venda</th><th>Investido</th><th>Alcance</th><th>Cliques</th><th>Custo por contato</th><th>Custo por venda</th></tr></thead><tbody>
  ${PCn.map(c=>`<tr data-v138="no"><td>${door({canal:c.k},`<span class="ftag"><i style="background:${cor(c.k)}"></i>${E(c.k)}</span>`,'Clientes de '+c.k)}</td>${[[c.ct,{canal:c.k}],[c.vi,{canal:c.k,fato:'visitou'}],[c.ve,{canal:c.k,fato:'venda'}]].map(([v,f])=>`<td class="num">${v?door(f,N(v),'','num'):'0'}</td>`).join('')}<td class="num">${c.ct?door({canal:c.k,fato:'venda'},PC(c.ve,c.ct),'','num'):'—'}</td>${[c.inv?R$(c.inv):'',c.alc?N(c.alc):'',c.cli?N(c.cli):'',c.inv&&c.ct?R$(c.inv/c.ct):'',c.inv&&c.ve?R$(c.inv/c.ve):''].map(v=>`<td class="num">${v?`<button onclick="void 0" class="fdoor num" data-fgo="dbfocal/semana" title="Números da semana em Base › Focal (CRM)">${v}</button>`:'—'}</td>`).join('')}</tr>`).join('')}
  <tr data-v138="no" class="tot"><td>Total</td>${[[k.ct,{}],[k.vi,{fato:'visitou'}],[k.ve,{fato:'venda'}]].map(([v,f])=>`<td class="num">${v?door(f,N(v),'','num'):'0'}</td>`).join('')}<td class="num">${k.ct?door({fato:'venda'},PC(k.ve,k.ct),'','num'):'—'}</td>${[inv?R$(inv):'',N(PCn.reduce((a,c)=>a+c.alc,0)),N(PCn.reduce((a,c)=>a+c.cli,0)),inv&&k.ct?R$(inv/k.ct):'',inv&&k.ve?R$(inv/k.ve):''].map(v=>`<td class="num">${v&&v!=='0'?`<button onclick="void 0" class="fdoor num" data-fgo="dbfocal/semana">${v}</button>`:(v||'—')}</td>`).join('')}</tr></tbody></table></div></div>
 <div class="g2" style="margin-top:14px">
  <div class="card"><h3>Produtos mais procurados</h3><div class="sub">Do "O que procura" de cada cliente · quem quer dois conta nos dois · lista em Base › Focal (CRM)</div>
   ${PR.length?`<div class="fbars">${PR.map(x=>`<button onclick="void 0" class="r fdoor" data-fdoor='${E(JSON.stringify({produto:x.p}))}'><b>${E(x.p)}</b><span><span class="b" style="width:${x.n/mx*100}%"></span></span><b class="num">${x.n}</b></button>`).join('')}</div>${semProduto()?`<div class="fnota">${door({produto:'__sem'},semProduto()+' cliente(s) ainda sem produto marcado')}</div>`:''}`:'<div class="vazio">Aparece sozinho quando os clientes tiverem o que procuram marcado.</div>'}</div>
  <div class="card"><h3>Eventos e promoções</h3><div class="sub">O que cada ação trouxe · clientes marcados com o evento</div>
   ${ev.length?`<table class="ft no-filter"><thead><tr data-v138="no"><th>Evento</th><th>Contatos</th><th>Visitaram</th><th>Vendas</th><th>Valor vendido</th></tr></thead><tbody>${ev.map(e=>{const t=totais(D.c.filter(c=>c.evento===e.id));const dz=(v,f,txt)=>v?door(Object.assign({evento:e.id},f),txt,'','num'):txt;return `<tr data-v138="no"><td class="l">${door({evento:e.id},'<b>'+E(e.n)+'</b>')}<div class="sub">${BR(e.ini)} a ${BR(e.fim)} · ${E(e.rep)}</div></td><td class="num">${dz(t.ct,{},t.ct)}</td><td class="num">${dz(t.vi,{fato:'visitou'},t.vi)}</td><td class="num">${dz(t.ve,{fato:'venda'},t.ve)}</td><td class="num">${dz(t.val,{fato:'venda'},R$(t.val))}</td></tr>`}).join('')}</tbody></table>`:'<div class="vazio">Nenhum evento com data ainda. <button onclick="void 0" class="flk" data-fgo="fceventos">Ver Eventos e promoções</button></div>'}</div>
 </div></div>`}

function telaClientes(){const f=S.fcF||{},cf=cfg();const L=filtrar(D.c);const ev=eventos();
 const chips=[f.fato&&['fato',FATO[f.fato]],f.fato2&&['fato2',FATO[f.fato2]],f.produto&&['produto',f.produto==='__sem'?'sem produto marcado':'procura '+f.produto],f.evento&&['evento','evento: '+(evNome(f.evento)||'?')],f.etapa&&['etapa','etapa: '+etapa(f.etapa).n]].filter(Boolean);
 return `<div class="fcx">${head2('Focal · Clientes','Um card por pessoa · colunas = etapas de Base › Focal (CRM) · clique no card para a ficha',bNovo)}
 <div class="bar1"><input id="fcq" placeholder="Buscar nome, telefone, produto, anotação…" value="${E(f.q||'')}" aria-label="Buscar clientes"><select data-ff="canal" aria-label="Canal"><option value="">Todos os canais</option>${cf.canais.map(c=>`<option ${c===f.canal?'selected':''}>${E(c)}</option>`).join('')}</select><select data-ff="cons" aria-label="Consultora"><option value="">Todas as consultoras</option>${cf.consultoras.map(c=>`<option ${c===f.cons?'selected':''}>${E(c)}</option>`).join('')}</select>${ev.length?`<select data-ff="evento" aria-label="Evento"><option value="">Todos os eventos</option>${ev.map(e=>`<option value="${__H(e.id)}" ${e.id===f.evento?'selected':''}>${E(e.n)}</option>`).join('')}</select>`:''}
 ${chips.map(([k,l])=>`<button onclick="void 0" class="fchip" data-funf="${k}" aria-label="Tirar filtro ${E(l)}">${E(l)} ×</button>`).join('')}<span class="sub">Mostrando ${L.length} de ${D.c.length} clientes</span></div>
 ${D.c.length?'':'<div class="vazio" style="margin:0 0 12px">O quadro está vazio. Os cards aparecem quando alguém usa <b>Novo contato</b>, <b>Registrar visita</b> ou sobe a planilha em <button onclick="void 0" class="flk" data-fgo="dbfocal">Base › Focal (CRM)</button>.</div>'}
 <div class="board" tabindex="0" role="region" aria-label="Quadro de clientes por etapa">${cf.etapas.map(et=>{const it=L.filter(c=>etapaDe(c)===et.id);return `<section class="col" aria-label="${E(et.n)}"><h2>${E(et.n)}<span class="num">${it.length}</span></h2>${it.map(c=>{const np=propsDe(c).length,nv=vendidas(c).length;return `<button onclick="void 0" class="cc" data-fficha="${c.id}"><b>${E(c.nome)}</b><span class="t2">${E((c.interesses||[]).join(', ')||c.interesse_txt||'—')}</span><span style="display:flex;gap:6px;flex-wrap:wrap;margin-top:7px"><span class="ftag"><i style="background:${cor(c.canal)}"></i>${E(c.canal)}</span>${F.visitou(c)?'<span class="ftag">visitou</span>':''}${np?`<span class="ftag">${np} proposta${np>1?'s':''}${nv?' · '+nv+' vendida'+(nv>1?'s':''):''}</span>`:''}</span></button>`}).join('')}</section>`}).join('')}</div></div>`}

function telaVisitas(){const f=S.fcFv||{},cf=cfg();const L=filtrarV(D.v).slice().sort((a,b)=>String(b.d).localeCompare(a.d));
 const cv=D.c.filter(F.visitou),volt=cv.filter(c=>visitasDe(c).length>1).length,vend=cv.filter(F.venda).length;
 const chips=[f.t&&['t','tempo: '+f.t],f.canal&&['canal','canal: '+f.canal]].filter(Boolean);
 return `<div class="fcx">${head2('Focal · Visitas à loja','Quem veio, quanto tempo ficou, o que ouviu',`<button onclick="void 0" class="fbtn pri" data-fact="visita"><i class="bi bi-door-open" aria-hidden="true"></i>Registrar visita</button>`)}
 <div class="g3" style="margin-bottom:14px"><div class="card"><div class="sub">Visitas registradas</div>${doorV({},N(D.v.length),'big num')}</div><div class="card"><div class="sub">Clientes que visitaram</div>${door({fato:'visitou'},N(cv.length),'','big num')}<div class="fnota">${N(D.v.length)} visitas de ${N(cv.length)} clientes · ${N(volt)} voltaram mais de uma vez</div></div><div class="card"><div class="sub">Visitaram e compraram</div>${door({fato:'visitou',fato2:'venda'},N(vend),'','big num')}<div class="fnota">${PC(vend,cv.length)} de quem visitou</div></div></div>
 <div class="card">${D.v.length?`<div class="bar1"><input id="fcqv" placeholder="Buscar cliente, produto, próximo passo…" value="${E(f.q||'')}" aria-label="Buscar visitas"><select data-ffv="cons" aria-label="Consultora"><option value="">Todas as consultoras</option>${cf.consultoras.map(c=>`<option ${c===f.cons?'selected':''}>${E(c)}</option>`).join('')}</select>${chips.map(([k,l])=>`<button onclick="void 0" class="fchip" data-funfv="${k}">${E(l)} ×</button>`).join('')}<span class="sub">Mostrando ${L.length} de ${D.v.length} visitas</span></div><div class="scroll"><table class="ft"><thead><tr data-v138="no"><th>Data</th><th class="l">Cliente</th><th class="l">Atendeu</th><th class="l">Tempo na loja</th><th class="l">O que ouviu</th><th class="l">Próximo passo</th></tr></thead><tbody>${L.map(v=>{const c=contato(v.cid);return `<tr data-v138="no"><td class="l num">${BR(v.d)}</td><td class="l">${c?`<button onclick="void 0" class="fdoor" data-fficha="${v.cid}"><b>${E(c.nome)}</b></button>`:'(contato apagado)'}</td><td class="l">${E(v.cons||'—')}</td><td class="l">${E(v.t||'—')}</td><td class="l">${E(v.ouviu||'—')}</td><td class="l">${E(v.prox||'—')}</td></tr>`}).join('')}</tbody></table></div>`
 :'<div class="vazio" style="margin:0">Nenhuma visita registrada. Toda pessoa que entra na loja vira uma linha aqui pelo botão <b>Registrar visita</b>.</div>'}</div></div>`}

function telaEventos(){const ev=eventos(),mod=cfg().modelos||[];
 return `<div class="fcx">${head2('Focal · Eventos e promoções','O que a loja faz para trazer gente: promoções, noites de audição, campanhas · repete toda semana, a cada 2 semanas, todo mês ou todo ano',`<button onclick="void 0" class="fbtn pri" data-fact="evento"><i class="bi bi-plus-lg" aria-hidden="true"></i>Novo evento</button>`)}
 <div class="card">${ev.map(e=>{const d=e.ini?new Date(e.ini+'T12:00'):null;const t=totais(D.c.filter(c=>c.evento===e.id));return `<div class="fev"><div class="dt">${d?String(d.getDate()).padStart(2,'0'):'—'}<small>${d?d.toLocaleDateString('pt-BR',{month:'short'}).replace('.',''):'sem data'}</small></div>
  <div><b>${E(e.n)}</b> <span class="ftag">${E(e.tipo)}</span><div class="sub">${BR(e.ini)} a ${BR(e.fim)} · ${E(e.rep)} · ${door({evento:e.id},t.ct+' contatos · '+t.vi+' visitaram · '+t.ve+' vendas')}</div></div>
  <button onclick="void 0" class="fbtn sm" data-fevento="${e.id}">Editar</button></div>`}).join('')}
 ${mod.map(m=>`<div class="fev ph"><div class="dt">—<small>sem data</small></div><div><b>${E(m.n)}</b> <span class="ftag">${E(m.tipo)}</span> <span class="ftag" style="color:#8a5a00">modelo · datas a confirmar</span><div class="sub">${E(m.rep)}</div></div><button onclick="void 0" class="fbtn sm" data-fmodelo="${m.id}">Confirmar datas</button></div>`).join('')}
 ${!ev.length&&!mod.length?'<div class="vazio">Nenhum evento. Use <b>Novo evento</b>.</div>':''}
 <div class="fnota">Os modelos (Black Friday, Natal, noite de audição) ficam tracejados até alguém confirmar as datas. Confirmado, o evento aparece em Novo contato ("Veio por qual evento?"), na subida de planilha, no Painel e em Gestão › Boutique. Excluir um evento: Base › Focal (CRM) › Eventos.</div></div></div>`}

/* ───────── Base › Focal (CRM) ───────── */
const TABS=[['contatos','Contatos'],['visitas','Visitas'],['semana','Números por canal'],['eventos','Eventos'],['listas','Etapas e listas']];
function lixo(col,id,nome){return `<button class="fbtn sm warn v155-tr" style="opacity:1" data-v161="${col}|${id}" onclick="V155.excluir('${col}','${id}')" aria-label="Excluir ${E(nome)}" title="vai para a Lixeira da Base (dá para restaurar)">Excluir</button>`}
function usoDe(k,i){const cf=cfg();if(k==='etapas')return D.c.filter(c=>etapaDe(c)===cf.etapas[i].id).length;if(k==='canais')return D.c.filter(c=>c.canal===cf.canais[i]).length;if(k==='consultoras')return D.c.filter(c=>c.cons===cf.consultoras[i]).length+D.v.filter(v=>v.cons===cf.consultoras[i]).length;return D.c.filter(c=>(c.interesses||[]).includes(cf.produtos[i])).length}
function telaBase(arg){const tab=TABS.some(t=>t[0]===arg)?arg:'contatos',cf=cfg();const cnt={contatos:D.c.length,visitas:D.v.length,semana:D.s.length,eventos:D.ev.length};let b='';
 if(tab==='contatos'){const fb=S.fcFb||{};const L=D.c.filter(c=>!fb.q||norm([c.nome,c.tel,c.canal].join(' ')).includes(norm(fb.q))||(telN(fb.q)&&telN(c.tel).includes(telN(fb.q)))).slice().reverse();
  b=`<div class="g2"><div class="card"><h3>Um por um</h3><div class="sub">O mesmo formulário do botão Novo contato do CRM</div><div style="margin-top:12px">${bNovo}</div>
  <h3 style="margin-top:20px">Subir uma planilha</h3><div class="sub">Excel ou CSV com cabeçalho. Colunas lidas: DATA · CLIENTE · TELEFONE · INDICADOR/CANAL · INTERESSE · OBSERVAÇÕES · CONSULTOR · STATUS (igual à planilha de tráfego pago). Quem já está na base (mesmo telefone, ou mesmo nome sem telefone) não entra de novo.</div>
  <label class="ffld" style="margin-top:10px">Estes contatos vieram de qual evento? (opcional)<select id="fcupev"><option value="">— nenhum —</option>${eventos().map(e=>`<option value="${__H(e.id)}">${E(e.n)}</option>`).join('')}</select></label>
  <label class="fdrop" style="margin-top:10px"><input type="file" id="fcup" accept=".xlsx,.xls,.csv" style="position:absolute;opacity:0;width:1px;height:1px"><i class="bi bi-cloud-arrow-up" style="font-size:26px;color:var(--apple)" aria-hidden="true"></i><span style="display:block;font-weight:700;margin-top:4px">Escolher arquivo</span><span class="sub">ou arraste aqui</span></label><div id="fcupr" class="fnota" role="status"></div></div>
  <div class="card"><h3>Todos os contatos</h3><div class="sub">Excluir só existe aqui, na Base · vai para a Lixeira (dá para restaurar)</div>${D.c.length?`<div class="bar1" style="margin-top:10px"><input id="fcqb" placeholder="Buscar nome, telefone, canal…" value="${E(fb.q||'')}" aria-label="Buscar na base"><span class="sub">Mostrando ${L.length} de ${D.c.length} clientes</span></div>
  <div class="scroll alto"><table class="ft"><thead><tr data-v138="no"><th>Entrou</th><th class="l">Cliente</th><th class="l">Canal</th><th class="l">Etapa</th><th></th></tr></thead><tbody>${L.map(c=>`<tr data-v138="no"><td class="l num">${BR(c.d)}</td><td class="l"><button onclick="void 0" class="fdoor" data-fficha="${c.id}">${E(c.nome)}</button></td><td class="l">${E(c.canal)}</td><td class="l">${E(etapa(etapaDe(c)).n)}</td><td>${lixo('focal_contatos',c.id,c.nome)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="vazio">Vazio.</div>'}</div></div>`}
 if(tab==='visitas'){const fq=(S.fcFbv||{}).q||'';const LV=D.v.filter(v=>{const c=contato(v.cid);return !fq||norm([c&&c.nome,v.ouviu,v.prox].join(' ')).includes(norm(fq))}).slice().reverse();
  b=`<div class="card"><h3>Todas as visitas</h3><div class="sub">Registrar pelo botão; excluir só aqui (vai para a Lixeira)</div><div style="margin:12px 0">${bVisita}</div>${D.v.length?`<div class="bar1"><input id="fcqbv" placeholder="Buscar cliente, produto…" value="${E(fq)}" aria-label="Buscar visitas na base"><span class="sub">Mostrando ${LV.length} de ${D.v.length} visitas</span></div><div class="scroll"><table class="ft"><thead><tr data-v138="no"><th>Data</th><th class="l">Cliente</th><th class="l">Atendeu</th><th class="l">Tempo</th><th class="l">O que ouviu</th><th></th></tr></thead><tbody>${LV.map(v=>{const c=contato(v.cid);return `<tr data-v138="no"><td class="l num">${BR(v.d)}</td><td class="l">${c?`<button onclick="void 0" class="fdoor" data-fficha="${v.cid}">${E(c.nome)}</button>`:'—'}</td><td class="l">${E(v.cons||'—')}</td><td class="l">${E(v.t||'—')}</td><td class="l">${E(v.ouviu||'—')}</td><td>${lixo('focal_visitas',v.id,'visita de '+(c?c.nome:''))}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="vazio">Nenhuma visita.</div>'}</div>`}
 if(tab==='semana')b=`<div class="card"><h3>Números da semana por rede</h3><div class="sub">Copiados do Gerenciador de Anúncios (Instagram/Facebook) e do WhatsApp Business. Com isso o Painel calcula custo por contato e por venda.</div>
  <form id="fcfw" class="ffrm" style="margin-top:12px" novalidate><label class="ffld">Semana que começa em<input type="date" name="ini" value="${hoje()}"></label><label class="ffld">Rede<select name="canal">${cf.canais.map(c=>`<option>${E(c)}</option>`).join('')}</select></label><label class="ffld">Investido (R$)<input name="inv" inputmode="decimal" placeholder="0,00"></label><label class="ffld">Pessoas alcançadas<input name="alc" inputmode="numeric" placeholder="0"></label><label class="ffld">Cliques / mensagens<input name="cli" inputmode="numeric" placeholder="0"></label><button onclick="void 0" class="fbtn pri">Salvar semana</button></form><div class="fmsg" id="fcfwm" role="alert"></div>
  ${D.s.length?`<div class="scroll"><table class="ft"><thead><tr data-v138="no"><th>Semana</th><th class="l">Rede</th><th>Investido</th><th>Alcance</th><th>Cliques</th><th></th></tr></thead><tbody>${D.s.slice().sort((a,b)=>String(b.ini).localeCompare(a.ini)).map(s=>`<tr data-v138="no"><td class="l num">${BR(s.ini)}</td><td class="l">${door({canal:s.canal},E(s.canal),'Clientes de '+s.canal)}</td><td class="num">${R$(s.inv)}</td><td class="num">${N(s.alc)}</td><td class="num">${N(s.cli)}</td><td>${lixo('focal_semanas',s.id,'semana '+BR(s.ini)+' '+s.canal)}</td></tr>`).join('')}</tbody></table></div>`:'<div class="vazio">Nenhuma semana lançada.</div>'}</div>`;
 if(tab==='eventos')b=`<div class="card"><h3>Eventos e promoções</h3><div class="sub">Criar e editar também pelo CRM › Focal › Eventos e promoções · excluir só aqui</div><div style="margin:12px 0"><button onclick="void 0" class="fbtn pri" data-fact="evento"><i class="bi bi-plus-lg" aria-hidden="true"></i>Novo evento</button></div>
  ${D.ev.length?`<table class="ft"><thead><tr data-v138="no"><th class="l">Evento</th><th class="l">Tipo</th><th class="l">Período</th><th class="l">Repete</th><th>Contatos</th><th></th></tr></thead><tbody>${eventos().map(e=>{const n=D.c.filter(c=>c.evento===e.id).length;return `<tr data-v138="no"><td class="l"><button onclick="void 0" class="fdoor" data-fevento="${e.id}"><b>${E(e.n)}</b></button></td><td class="l">${E(e.tipo)}</td><td class="l num">${BR(e.ini)} a ${BR(e.fim)}</td><td class="l">${E(e.rep)}</td><td class="num">${n?door({evento:e.id},N(n),'','num'):'0'}</td><td>${n?`<span class="sub" title="${n} contatos usam este evento">em uso</span>`:lixo('focal_eventos',e.id,e.n)}</td></tr>`}).join('')}</tbody></table>`:'<div class="vazio">Nenhum evento com data. Os modelos (Black Friday, Natal…) estão em CRM › Focal › Eventos e promoções.</div>'}</div>`;
 if(tab==='listas')b=`<div class="g2">${[['etapas','Etapas do quadro de clientes','A ordem daqui é a ordem das colunas. "Proposta enviada" e "Venda fechada" andam sozinhas pela proposta do Comercial.'],['canais','Canais','De onde o cliente chegou'],['consultoras','Consultoras','Quem atende na loja'],['produtos','Produtos de interesse','O que o cliente procura · alimenta "Mais procurados"']].map(([k,t,s])=>{const lst=k==='etapas'?cf.etapas.map(e=>e.n):cf[k];return `<div class="card"><h3>${t}</h3><div class="sub">${s}</div><ul class="flist">${lst.map((n,i)=>{const et=k==='etapas'?cf.etapas[i]:null;const uso=usoDe(k,i);const fl=k==='etapas'?{etapa:et.id}:k==='canais'?{canal:lst[i]}:k==='consultoras'?{cons:lst[i]}:{produto:lst[i]};return `<li><input value="${E(n)}" data-fed="${k}" data-i="${i}" aria-label="${E(t)} ${i+1}">${k==='etapas'?`<button onclick="void 0" class="fib" data-fmv="${i}" aria-label="Subir ${E(n)}" ${i?'':'disabled'}>↑</button>`:''}${et&&et.ganho?'<span class="ftag" style="color:#157347">venda</span>':et&&et.perdido?'<span class="ftag" style="color:#b42318">perdido</span>':et&&et.prop?'<span class="ftag">proposta</span>':''}${uso?door(fl,uso+' uso'+(uso>1?'s':''),'Ver quem usa '+n,'num'):'<span class="sub">0</span>'}<button onclick="void 0" class="fib" data-frm="${k}" data-i="${i}" aria-label="Tirar ${E(n)}">×</button></li>`}).join('')}</ul><form class="ffrm" data-faddf="${k}" novalidate style="margin-top:10px"><label class="ffld">Novo item<input name="v"></label><button onclick="void 0" class="fbtn sm">Adicionar</button></form></div>`}).join('')}</div>
  <div class="fmsg" id="fclm" role="alert"></div><div class="fnota">Renomear muda em todos os clientes. Um item só sai se ninguém usar (o número ao lado diz quantos usam). As etapas de venda, de proposta e de perdido não saem (pode renomear).</div>`;
 return `<div class="fcx">${head2('Base › Focal (CRM)','Onde a equipe da Focal lança tudo · o CRM Focal e Comercial › Gestão › Boutique só leem daqui')}
 <nav class="ftabs" aria-label="Partes da Base Focal">${TABS.map(([k,l])=>`<a href="#/dbfocal/${k}" class="${k===tab?'on':''}" ${k===tab?'aria-current="page"':''}>${l}${cnt[k]!=null?' ('+N(cnt[k])+')':''}</a>`).join('')}</nav>${b}</div>`}

/* ───────── formulários (gaveta) ───────── */
const optEv=sel=>`<option value="">— nenhum —</option>`+eventos().map(e=>`<option value="${__H(e.id)}" ${e.id===sel?'selected':''}>${E(e.n)}</option>`).join('');
const checksProd=(sel,name)=>`<div class="fchecks" role="group" aria-label="O que procura">${cfg().produtos.map(p=>`<label><input type="checkbox" name="${name}" value="${E(p)}" ${(sel||[]).includes(p)?'checked':''}>${E(p)}</label>`).join('')}</div>`;
function duplicado(nome,tel,exceto){const t=telN(tel);return D.c.find(c=>c.id!==exceto&&((t&&telN(c.tel)===t)||(!t&&!telN(c.tel)&&norm(c.nome)===norm(nome))))}
function addContato(f){const d=f.d||hoje();const c={id:ID('fc'),nome:String(f.nome).trim(),tel:f.tel||'',canal:f.canal||'Outros',evento:f.evento||'',interesses:f.interesses||[],interesse_txt:f.interesse_txt||'',cons:f.cons||'',nota:f.nota||'',d,etapa:f.etapa||cfg().etapas[0].id,cliente_id:'',h:[{d,t:'Primeiro contato · '+(f.canal||'Outros')+(quem()?' · '+quem():'')}]};if(f.nota)c.h.push({d,t:f.nota});D.c.push(c);return c}
function novoContato(pre){pre=pre||{};const cf=cfg();openDr(`<h2 class="tt">Novo contato</h2><div class="sub">20 segundos · é o que alimenta todos os números</div>
 <form id="fcfn" class="grid" style="margin-top:12px" novalidate><label class="ffld">Nome<input name="nome" value="${E(pre.nome||'')}"></label><label class="ffld">Telefone / WhatsApp<input name="tel" inputmode="tel" value="${E(pre.tel||'')}"></label>
 <label class="ffld">Canal<select name="canal">${cf.canais.map(c=>`<option ${c===pre.canal?'selected':''}>${E(c)}</option>`).join('')}</select></label><label class="ffld">Veio por qual evento?<select name="evento">${optEv(pre.evento)}</select></label>
 <div class="ffld">O que procura${checksProd(pre.interesses,'int')}</div><label class="ffld">Consultora<select name="cons">${cf.consultoras.map(c=>`<option>${E(c)}</option>`).join('')}</select></label>
 <label class="ffld">Anotação<textarea name="nota"></textarea></label><div class="fmsg" id="fcfnm" role="alert"></div><button onclick="void 0" class="fbtn pri">Salvar contato</button></form>`)}
function salvarNovo(fm){const fd=new FormData(fm),f=Object.fromEntries(fd);f.nome=String(f.nome||'').trim();if(!f.nome)return msg('fcfnm','Falta o nome.');
 const dup=duplicado(f.nome,f.tel);if(dup)return msg('fcfnm',`Já está na base: <button onclick="void 0" type="button" class="flk" data-fficha="${dup.id}">${E(dup.nome)}</button>. Abra a ficha em vez de criar outro.`);
 const c=addContato({...f,interesses:fd.getAll('int')});grava();closeDr();aviso(c.nome+' entrou na base');render()}

function ficha(c){if(!c)return;const vs=visitasDe(c),pp=propsDe(c),cf=cfg(),ef=etapaDe(c);
 openDr(`<div class="sub">${E(c.canal)} · ${E(c.cons||'sem consultora')}${c.tel?' · '+E(c.tel):''} · entrou em ${BR(c.d)}</div><h2 class="tt">${E(c.nome)}</h2>
 <form id="fcff" class="grid" style="margin-top:10px" data-cid="${c.id}" novalidate><div class="ffrm"><label class="ffld">Etapa<select name="etapa">${cf.etapas.map(e=>`<option value="${__H(e.id)}" ${e.id===ef?'selected':''}>${E(e.n)}</option>`).join('')}</select></label><label class="ffld">Evento<select name="evento">${optEv(c.evento)}</select></label>
 <label class="ffld">Canal<select name="canal">${cf.canais.map(x=>`<option ${x===c.canal?'selected':''}>${E(x)}</option>`).join('')}</select></label><label class="ffld">Consultora<select name="cons"><option value="">—</option>${cf.consultoras.map(x=>`<option ${x===c.cons?'selected':''}>${E(x)}</option>`).join('')}</select></label></div>
 <div class="ffld">O que procura${checksProd(c.interesses,'int')}${c.interesse_txt?`<span class="sub">Na planilha estava: "${E(c.interesse_txt)}"</span>`:''}</div>
 <label class="ffld">Nova anotação (data e autor entram sozinhos)<textarea name="nota" placeholder="Ex.: pediu condição de Natal para o par de Kanta"></textarea></label><div class="fmsg" id="fcffm" role="alert"></div><button onclick="void 0" class="fbtn pri">Salvar</button></form>
 <div class="bloco"><h3>Visitas à loja (${vs.length})</h3>${vs.map(v=>`<div class="sub">${BR(v.d)} · ${E(v.t||'—')}${v.cons?' · '+E(v.cons):''} · ouviu ${E(v.ouviu||'—')}</div>`).join('')}<button onclick="void 0" class="fbtn sm" style="margin-top:8px" data-fact="visita" data-cid="${c.id}"><i class="bi bi-door-open" aria-hidden="true"></i>Registrar visita deste cliente</button></div>
 <div class="bloco"><h3>Propostas (${pp.length})</h3>${pp.length?`${F.venda(c)?`<div class="sub" style="margin-bottom:6px">Já comprou <b class="num">${R$(valorVenda(c))}</b> em ${vendidas(c).length} proposta${vendidas(c).length>1?'s':''}</div>`:''}<table class="ft no-filter" style="margin-top:4px"><tbody>${pp.slice().reverse().map(p=>{const st=stP(p);return `<tr data-v138="no"><td class="l"><a href="#/editor/${p.id}" data-fclose="1"><b>${E(p.numero)}</b></a><div class="sub">${E(p.nome||'')}</div></td><td class="l"><span class="ftag" style="color:${st==='vendida'?'#157347':st==='perdida'?'#b42318':'#0062c4'}">${st==='aberta'?'em aberto':st}</span></td><td class="num">${R$(valorP(p))}</td></tr>${st==='aberta'?`<tr data-v138="no"><td colspan="3" style="text-align:left;border-bottom:1px solid var(--bd,#e2e8f0)"><button onclick="void 0" class="fbtn sm ok" data-fvender="${p.id}">Cliente aceitou: fechar venda</button> <button onclick="void 0" class="fbtn sm warn" data-fperder="${p.id}">Não seguiu</button></td></tr>`:''}`}).join('')}</tbody></table><div class="fnota">Valor, itens e desconto vêm de cada proposta em Comercial › Propostas — o CRM não guarda outro número.</div>`:'<div class="sub">Ainda sem proposta.</div>'}<button onclick="void 0" class="fbtn sm pri" style="margin-top:8px" data-fprop="${c.id}"><i class="bi bi-cart-plus" aria-hidden="true"></i>${pp.length?'Fazer outra proposta':'Fazer proposta'}</button><div class="fnota">Abre o carrinho da loja (Comercial › Focal) já com ${E(c.nome)}: lá você escolhe <b>Enviar proposta</b> ou <b>Fechar venda agora</b>.</div></div>
 <h3 style="margin:18px 0 0;font-size:13px">Histórico com o cliente</h3><div class="fhist">${(c.h||[]).slice().reverse().map(h=>`<div><span>${BR(h.d)}</span>${E(h.t)}</div>`).join('')}</div>`)}
function salvarFicha(fm){const c=contato(fm.dataset.cid);if(!c)return;const fd=new FormData(fm),f=Object.fromEntries(fd);const g=etG(),pp=etProp(),ef=etapaDe(c);
 if(f.etapa!==ef){if(g&&f.etapa===g.id)return msg('fcffm','"'+E(g.n)+'" vem sozinha quando uma proposta deste cliente vira vendida.');
  if(g&&ef===g.id)return msg('fcffm','O cliente comprou e não tem proposta em aberto — o card fica em "'+E(g.n)+'". Para vender mais, use "Fazer outra proposta".');
  if(F.aberta(c)&&pp&&idxEt(f.etapa)<idxEt(pp.id))return msg('fcffm','Há proposta em aberto: o card fica a partir de "'+E(pp.n)+'". Resolva a proposta (fechar venda ou não seguiu) para voltar.')}
 const ch=[];if(f.etapa!==ef)ch.push('Etapa: '+etapa(ef).n+' → '+etapa(f.etapa).n);if(f.canal!==c.canal)ch.push('Canal: '+c.canal+' → '+f.canal);if(f.cons!==c.cons)ch.push('Consultora: '+(c.cons||'—')+' → '+(f.cons||'—'));
 if(f.evento!==c.evento)ch.push('Evento: '+(evNome(c.evento)||'—')+' → '+(evNome(f.evento)||'—'));const ints=fd.getAll('int');if(ints.join('|')!==(c.interesses||[]).join('|'))ch.push('Procura: '+(ints.join(', ')||'—'));
 Object.assign(c,{etapa:f.etapa,evento:f.evento,canal:f.canal,cons:f.cons,interesses:ints});c.h=c.h||[];ch.forEach(t=>c.h.push({d:hoje(),t}));if(String(f.nota||'').trim()){c.h.push({d:hoje(),t:String(f.nota).trim()+(quem()?' · '+quem():'')});histCli(c,String(f.nota).trim())}
 grava();render();ficha(c);aviso(ch.length||String(f.nota||'').trim()?'Salvo':'Nada mudou')}

function registrarVisita(cid){const C=D.c.slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt-BR'));const cf=cfg();const c0=cid&&contato(cid);
 openDr(`<h2 class="tt">Registrar visita</h2><div class="sub">Todo cliente da base aparece na lista · quem é novo entra aqui mesmo</div><form id="fcfv" class="grid" style="margin-top:12px" novalidate>
 <label class="ffld">Cliente<select name="cid" id="fcvcid"><option value="">— escolha (${C.length} na base) —</option><option value="__novo">+ Cliente novo, não está na lista</option>${C.map(c=>`<option value="${__H(c.id)}" ${c.id===cid?'selected':''}>${E(c.nome)}${c.tel?' · '+E(c.tel):''}</option>`).join('')}</select></label>
 <div id="fcvnovo" hidden class="grid"><label class="ffld">Nome do cliente novo<input name="nome"></label><label class="ffld">Telefone / WhatsApp<input name="tel" inputmode="tel"></label><label class="ffld">Como chegou<select name="canal">${cf.canais.map(c=>`<option ${c==='Loja'?'selected':''}>${E(c)}</option>`).join('')}</select></label></div>
 <div class="ffrm"><label class="ffld">Data<input type="date" name="d" value="${hoje()}"></label><label class="ffld">Tempo na loja<select name="t">${TEMPOS.map(([t])=>`<option>${__H(t)}</option>`).join('')}</select></label><label class="ffld">Quem atendeu<select name="cons">${cf.consultoras.map(x=>`<option ${c0&&x===c0.cons?'selected':''}>${E(x)}</option>`).join('')}</select></label></div>
 <label class="ffld">O que ouviu<input name="ouviu" placeholder="Ex.: Sopra N2 com Naim Nova"></label><label class="ffld">Próximo passo<input name="prox" placeholder="Ex.: enviar proposta até sexta"></label><div class="fmsg" id="fcfvm" role="alert"></div><button onclick="void 0" class="fbtn pri">Salvar visita</button></form>`)}
function salvarVisita(fm){const f=Object.fromEntries(new FormData(fm));let c;const sel=document.getElementById('fcvcid'),nv=document.getElementById('fcvnovo');
 if(f.cid==='__novo'){if(!String(f.nome||'').trim())return msg('fcfvm','Falta o nome do cliente novo.');const dup=duplicado(f.nome,f.tel);if(dup){sel.value=dup.id;nv.hidden=true;return msg('fcfvm','Este cliente já está na base ('+E(dup.nome)+'). Escolhi o nome na lista: confira e salve.')}c=addContato({nome:f.nome,tel:f.tel,canal:f.canal,d:f.d,cons:f.cons})}
 else{c=contato(f.cid);if(!c)return msg('fcfvm','Escolha o cliente.')}
 if(!f.d)return msg('fcfvm','Falta a data.');
 const min=(TEMPOS.find(x=>x[0]===f.t)||[0,0])[1];D.v.push({id:ID('fv'),cid:c.id,d:f.d,t:f.t,min,cons:f.cons||'',ouviu:f.ouviu||'',prox:f.prox||''});
 const vis=etVis(),cur=etapa(etapaDe(c));if(vis&&!F.aberta(c)&&!(etG()&&cur.id===etG().id)){if(idxEt(cur.id)<idxEt(vis.id)||cur.perdido||/retomar/i.test(cur.n)){c.h.push({d:f.d,t:'Etapa: '+cur.n+' → '+vis.n+(cur.perdido||/retomar/i.test(cur.n)?' (voltou à loja)':'')});c.etapa=vis.id}}
 c.h.push({d:f.d,t:'Visita na loja ('+f.t+(f.cons?' · '+f.cons:'')+') · ouviu '+(f.ouviu||'—')+(f.prox?' · próximo passo: '+f.prox:'')});histCli(c,'visita na loja ('+f.t+(f.cons?' · '+f.cons:'')+')'+(f.ouviu?' · ouviu '+f.ouviu:'')+(f.prox?' · próximo passo: '+f.prox:''));grava();closeDr();aviso('Visita de '+c.nome+' salva');render()}

function editarEvento(ev,modelo){const novo=!ev;ev=ev||{n:modelo?modelo.n:'',tipo:modelo?modelo.tipo:'Promoção',ini:'',fim:'',rep:modelo?modelo.rep:'Não repete'};
 openDr(`<h2 class="tt">${novo?(modelo?'Confirmar: '+E(modelo.n):'Novo evento'):E(ev.n)}</h2><form id="fcfe" class="grid" style="margin-top:12px" data-eid="${novo?'':ev.id}" data-mid="${modelo?modelo.id:''}" novalidate><label class="ffld">Nome<input name="n" value="${E(ev.n)}"></label>
 <label class="ffld">Tipo<select name="tipo">${['Promoção','Evento na loja','Campanha de anúncios','Outro'].map(t=>`<option ${t===ev.tipo?'selected':''}>${__H(t)}</option>`).join('')}</select></label>
 <div class="ffrm"><label class="ffld">Começa<input type="date" name="ini" value="${E(ev.ini)}"></label><label class="ffld">Termina<input type="date" name="fim" value="${E(ev.fim)}"></label></div>
 <label class="ffld">Repete<select name="rep">${['Não repete','Toda semana','A cada 2 semanas','Todo mês','Todo ano'].map(t=>`<option ${t===ev.rep?'selected':''}>${__H(t)}</option>`).join('')}</select></label><div class="fmsg" id="fcfem" role="alert"></div><button onclick="void 0" class="fbtn pri">Salvar evento</button></form>`)}
function salvarEvento(fm){const f=Object.fromEntries(new FormData(fm));f.n=String(f.n||'').trim();const ev=fm.dataset.eid?D.ev.find(x=>x.id===fm.dataset.eid):null;
 if(!f.n)return msg('fcfem','Falta o nome.');if(!f.ini||!f.fim)return msg('fcfem','Falta a data de começo e de fim.');if(f.fim<f.ini)return msg('fcfem','O fim vem antes do começo.');
 if(D.ev.some(x=>x!==ev&&norm(x.n)===norm(f.n)&&x.ini===f.ini))return msg('fcfem','Já existe um evento com este nome nesta data.');
 if(ev)Object.assign(ev,{n:f.n,tipo:f.tipo,ini:f.ini,fim:f.fim,rep:f.rep});else{D.ev.push({id:ID('fe'),n:f.n,tipo:f.tipo,ini:f.ini,fim:f.fim,rep:f.rep});const mid=fm.dataset.mid;if(mid){const cf=cfg();cf.modelos=(cf.modelos||[]).filter(m=>m.id!==mid)}}
 grava();closeDr();aviso('Evento salvo');render()}

/* ───────── proposta e venda pelo carrinho da loja ───────── */
const ORIGEM_LOJA=c=>({Instagram:'Redes sociais',Facebook:'Redes sociais',WhatsApp:'Redes sociais',Loja:'Transeunte',Google:'Google','Indicação':'Indicação de parceiro'}[c]||'Internet');
function fazProposta(cid){const c=contato(cid);if(!c)return;S.fcrm=c.id;S.fview='loja';S.fcli=(c.cliente_id&&get('clientes',c.cliente_id))?c.cliente_id:'';S.fnome=S.fcli?'':c.nome;S.fzap=S.fcli?'':c.tel;closeDr();location.hash='#/focal';try{render()}catch(e){}}
function cancelarLoja(){const id=S.fcrm;S.fcrm=null;S.fnome=S.fzap='';S.fcli='';abrirFicha(id)}
function abrirFicha(id){S._fcFicha=id;if(tela()==='fcclientes'){render();setTimeout(()=>ficha(contato(id)),30)}else location.hash='#/fcclientes'}
/* o histórico do cliente (Comercial › Pipeline › negociação · Base › Histórico do cliente) recebe os passos do CRM Focal
   assim que o contato tem uma negociação Focal (nasce com a primeira proposta) — uma fonte: S.db.historico_cliente */
const agoraT=()=>{const d=new Date(),p=x=>String(x).padStart(2,'0');return d.getFullYear()+'-'+p(d.getMonth()+1)+'-'+p(d.getDate())+'T'+p(d.getHours())+':'+p(d.getMinutes())};
function negDe(c){const ids=new Set(propsDe(c).map(p=>p.id));const ns=(S.db.negociacoes||[]).filter(n=>n.frente==='focal'&&(n.proposta_ids||[]).some(x=>ids.has(x)));return ns.find(n=>!n.resultado)||ns[ns.length-1]||null}
function histCli(c,texto,n){try{n=n||negDe(c);if(!n)return;const cn=(n.cliente_id&&(get('clientes',n.cliente_id)||{}).nome)||n.cliente_nome||c.nome;
 const e={id:ID('hf'),nome:cn+' · '+String(texto).slice(0,50),cli:n.cliente_id?String(n.cliente_id):'nm:'+norm(cn),cliente_nome:cn,neg_id:n.id,neg_etq:'Focal · '+(n.resultado||'em aberto'),texto:'CRM Focal · '+texto,quando:agoraT(),quem:quem()||'—',origem:'crm_focal',criado:agoraT()};
 if(!Array.isArray(S.db.historico_cliente))S.db.historico_cliente=[];try{put('historico_cliente',e,'CRM Focal')}catch(x){}if(!S.db.historico_cliente.some(x=>x.id===e.id))S.db.historico_cliente.push(e)}catch(e){console.error('v295 hist',e)}}
function ligarProposta(pid,cid,acao){const c=contato(cid),p=get('propostas',pid);if(!c||!p)return;p.focal_contato=c.id;put('propostas',p,'proposta ligada ao CRM Focal');if(p.cliente_id&&!c.cliente_id)c.cliente_id=p.cliente_id;
 c.h=c.h||[];c.h.push({d:hoje(),t:p.numero+' '+acao+' · '+R$(valorP(p))+(quem()?' · '+quem():'')});
 const n=(S.db.negociacoes||[]).find(x=>(x.proposta_ids||[]).includes(pid));if(n&&!c.hist_ok){c.hist_ok=1;histCli(c,'contato desde '+BR(c.d)+' via '+c.canal+' · '+visitasDe(c).length+' visita(s) à loja'+(c.interesses&&c.interesses.length?' · procura '+c.interesses.join(', '):''),n)}
 histCli(c,p.numero+' '+acao+' · '+R$(valorP(p)),n)}
/* a proposta Focal sem vender: os mesmos passos do checkout da loja até "enviada ao cliente" (sem Vendido, sem Financeiro, sem reserva) */
function propostaFocal(f){const cart=S.cart||{};const ids=Object.keys(cart);if(!ids.length)throw new RuleError('O carrinho está vazio.');if(!f.cliente_id&&!f.nome)throw new RuleError('Quem é o cliente? Escolha um ou digite o nome.');
 const mp={cartao:f.parcelas>1?(f.parcelas<=6?'cartao6':'cartao10'):'cartao1',pix:'pix',dinheiro:'cartao1',maquininha:'cartao1'};const pk=mp[f.pag]||'cartao1';const pg=(PAG.find(x=>x[0]===pk)||PAG[0])[2];
 let cid=f.cliente_id;if(!cid){cid=uid('c');let sig=f.nome.split(' ').filter(Boolean).map(x=>x[0]).join('').slice(0,3).toUpperCase()||'CLI';{const s0=sig;let n=2;while(S.db.clientes.some(c=>c.sigla===sig))sig=s0+(n++)}put('clientes',{id:cid,nome:f.nome,sigla:sig,aliases:[],arquiteto:'',whatsapp:f.whatsapp||'',origem:f.origem||''},'cliente da loja')}const c=get('clientes',cid);
 const nid=A.novaNegociacao({codinome:c.sigla,cliente_id:cid,frente:'focal',consultor:f.consultor||'Isabela',acao:'Acompanhar a proposta da loja',data:dplus(3)});const n=get('negociacoes',nid);n.tipo='Equipamento';n.etapa='enviada';n.chance=50;n.origem=f.origem||'Transeunte';
 const pid=A.novaProposta({cliente_id:cid,obra_id:null,linha:'focal',produto:'sistema',consultores:[f.consultor||'Isabela'],nome:'Proposta da loja — '+ids.map(i=>get('produtos',i).nome.split(' — ')[0]).join(', ').slice(0,60)});const p=get('propostas',pid);p.cliente_id=cid;blocosDe(p);
 p.blocos=[{id:uid('b'),nome:'Loja Focal',itens:ids.map(i=>{const pr=get('produtos',i);return {id:uid('ln'),produto_id:i,qtd:cart[i],preco_unit:pr.preco,custo_unit:pr.custo,misc:0,ocultar:false,numero_proposta:p.numero}}),servicos:f.entrega==='instalacao'?{instalacao:0.5}:{}}];
 p.ajuste=-Math.round(M.equip(p).venda*pg.desc/100);p.rt=0;p.bonificacao=S.db.regras.incentivo_loja??2;p.fechamento={forma:pg.forma,metodo:f.pag==='dinheiro'?'Dinheiro':f.pag==='maquininha'?'Maquininha (débito/crédito)':f.pag==='cartao'?'Cartão (Stripe)':pg.metodo,parcelas:f.pag==='cartao'?(+f.parcelas||1):pg.parcelas,sinal_pct:0,primeiro:pg.parcelas>1?dplus(30):today(),arquiteto_comissao:0,nf_nome:c.nome};
 if(f.email)p.fechamento.email=f.email;p.entrega=f.entrega;p.aprov={status:'aprovada',rodolfo:today(),thais:today(),hist:[{data:today(),o:'Proposta da loja — aprovação automática (tabela de preços da Focal)',quem:'sistema'}]};syncItens(p);put('propostas',p,'proposta da loja');
 n.proposta_ids.push(pid);put('negociacoes',n,'proposta');A.novaVersao(pid,'Proposta da loja enviada ao cliente');A.validar(pid,'Loja');S.cart={};return pid}
/* fechar a venda de uma proposta em aberto: os mesmos passos finais do checkout da loja */
function venderProposta(pid){const p=get('propostas',pid);if(!p)throw new RuleError('Proposta não encontrada.');if(stP(p)!=='aberta')throw new RuleError('Esta proposta já foi resolvida.');
 if(p.estado==='rascunho')A.novaVersao(pid,'Enviada ao cliente');if(p.estado==='em_prevendas')A.validar(pid,'Loja');if(['enviada','revisao'].includes(get('propostas',pid).estado))A.clienteAprovou(pid);
 const passos=A.vendido(pid);{const ls=S.db.lancamentos.filter(l=>l.origem_id===pid&&l.tipo==='receber');const si=ls.find(l=>String(l.categoria||'').startsWith('Sinal'));const p1=ls.find(l=>String(l.categoria||'').startsWith('Parcela'));const pq=(get('propostas',pid).fechamento||{}).parcelas||1;if(si&&p1){p1.valor+=si.valor;p1.vencimento=pq>1?p1.vencimento:today();S.db.lancamentos=S.db.lancamentos.filter(l=>l!==si)}}
 S.lastPedido={pid,passos};return pid}
function perderProposta(pid){const p=get('propostas',pid);if(!p)throw new RuleError('Proposta não encontrada.');if(stP(p)!=='aberta')throw new RuleError('Esta proposta já foi resolvida.');p.estado='perdida';put('propostas',p,'cliente não seguiu (CRM Focal)');
 (S.db.negociacoes||[]).filter(n=>(n.proposta_ids||[]).includes(pid)&&!n.resultado).forEach(n=>{const outras=(n.proposta_ids||[]).filter(x=>x!==pid).map(x=>get('propostas',x)).filter(Boolean);if(!outras.some(x=>stP(x)!=='perdida'))A.fecharDeal(n.id,'perdida')});return pid}
function lojaForm(){const g=id=>{const e=document.getElementById(id);return e?e.value:''};return {cliente_id:S.fcli||'',nome:S.fnome||g('fc_nome'),email:S.femail||g('fc_email'),whatsapp:S.fzap||g('fc_zap'),pag:S.fpag||'cartao',parcelas:S.fparc||1,entrega:S.fent||'retirada',consultor:g('fc_cons'),origem:g('fc_ori')}}
function enviarDaLoja(){const cid=S.fcrm;const pid=run(()=>{const id=propostaFocal(lojaForm());if(cid)ligarProposta(id,cid,'enviada');return id},'Proposta enviada — está em Comercial › Propostas');
 if(pid){S.fview='loja';S.fnome=S.femail=S.fzap='';S.fcli='';S.fcrm=null;if(cid)abrirFicha(cid);else render()}}

/* ───────── ligações (delegadas) ───────── */
document.addEventListener('click',e=>{const t=e.target;if(!t||!t.closest)return;
 const dz=t.closest('[data-fdoor]');if(dz){e.preventDefault();abrirClientes(JSON.parse(dz.dataset.fdoor));return}
 const dv=t.closest('[data-fdoorv]');if(dv){e.preventDefault();abrirVisitas(JSON.parse(dv.dataset.fdoorv));return}
 const gs=t.closest('[data-fgestao]');if(gs){e.preventDefault();closeDr();try{V156.gestaoProp('focal')}catch(x){S.propF={fr:'focal'};location.hash='#/propostas'}return}
 const go=t.closest('[data-fgo]');if(go){e.preventDefault();closeDr();location.hash='#/'+go.dataset.fgo;return}
 const fi=t.closest('[data-fficha]');if(fi){e.preventDefault();ficha(contato(fi.dataset.fficha));return}
 if(t.closest('[data-fclose]')){closeDr();return}
 const un=t.closest('[data-funf]');if(un){delete (S.fcF||{})[un.dataset.funf];render();return}
 const unv=t.closest('[data-funfv]');if(unv){delete (S.fcFv||{})[unv.dataset.funfv];render();return}
 const evb=t.closest('[data-fevento]');if(evb){editarEvento(D.ev.find(x=>x.id===evb.dataset.fevento));return}
 const mo=t.closest('[data-fmodelo]');if(mo){editarEvento(null,(cfg().modelos||[]).find(x=>x.id===mo.dataset.fmodelo));return}
 const pr=t.closest('[data-fprop]');if(pr){fazProposta(pr.dataset.fprop);return}
 const vd=t.closest('[data-fvender]');if(vd){const p=get('propostas',vd.dataset.fvender);const c=p&&contato(p.focal_contato);const ok=run(()=>{venderProposta(p.id);if(c){c.h.push({d:hoje(),t:p.numero+' vendida · '+R$(valorP(p))+(quem()?' · '+quem():'')});histCli(c,p.numero+' vendida · '+R$(valorP(p)));if(p.cliente_id&&!c.cliente_id)c.cliente_id=p.cliente_id}return 1},'Venda fechada — foi para o Financeiro');if(ok&&c)ficha(c);return}
 const pd=t.closest('[data-fperder]');if(pd){const p=get('propostas',pd.dataset.fperder);const c=p&&contato(p.focal_contato);if(!pd.dataset.arm){pd.dataset.arm='1';pd.textContent='Confirmar: não seguiu';setTimeout(()=>{if(pd.isConnected){delete pd.dataset.arm;pd.textContent='Não seguiu'}},4000);return}
  const ok=run(()=>{perderProposta(p.id);if(c){c.h.push({d:hoje(),t:p.numero+' não seguiu'+(quem()?' · '+quem():'')});histCli(c,p.numero+' não seguiu')}return 1},'Proposta marcada como não seguiu');if(ok&&c)ficha(c);return}
 const mv=t.closest('[data-fmv]');if(mv){const i=+mv.dataset.fmv,a=cfg().etapas;if(i>0){[a[i-1],a[i]]=[a[i],a[i-1]];grava();render();aviso('Ordem salva')}return}
 const rm=t.closest('[data-frm]');if(rm){const k=rm.dataset.frm,i=+rm.dataset.i,cf=cfg();const lst=cf[k];
  if(k==='etapas'&&(lst[i].ganho||lst[i].perdido||lst[i].prop))return msg('fclm','As etapas de venda, de proposta e de perdido não saem (pode renomear).');
  const uso=usoDe(k,i);if(uso)return msg('fclm',uso+' registro(s) usam "'+E(k==='etapas'?lst[i].n:lst[i])+'". Mude esses antes de tirar.');if(lst.length<2)return msg('fclm','A lista não pode ficar vazia.');
  if(k==='etapas'){const id=lst[i].id;D.c.forEach(c=>{if(c.etapa===id)c.etapa=cf.etapas[0].id})}lst.splice(i,1);grava();render();aviso('Tirado');return}
 const lj=t.closest('[data-floja]');if(lj){e.preventDefault();const k=lj.dataset.floja;if(k==='cancelar')cancelarLoja();if(k==='enviar')enviarDaLoja();return}
 const a=t.closest('[data-fact]');if(!a)return;const k=a.dataset.fact;
 if(k==='novo')novoContato();if(k==='visita')registrarVisita(a.dataset.cid);if(k==='evento')editarEvento()});
document.addEventListener('keydown',e=>{if(e.key==='Escape')closeDr()});
document.addEventListener('submit',e=>{const fm=e.target;if(!fm||!fm.id)return;const fn={fcfn:salvarNovo,fcff:salvarFicha,fcfv:salvarVisita,fcfe:salvarEvento,fcfw:salvarSemana}[fm.id];
 if(fn){e.preventDefault();fn(fm);return}if(fm.dataset&&fm.dataset.faddf){e.preventDefault();addItem(fm)}},true);
document.addEventListener('change',e=>{const t=e.target;if(!t)return;
 if(t.id==='fcvcid'){const nv=document.getElementById('fcvnovo');if(nv){nv.hidden=t.value!=='__novo';if(!nv.hidden)nv.querySelector('input').focus()}return}
 if(t.dataset&&t.dataset.ff){S.fcF=S.fcF||{};S.fcF[t.dataset.ff]=t.value;S._fcKeep=true;render();return}
 if(t.dataset&&t.dataset.ffv){S.fcFv=S.fcFv||{};S.fcFv[t.dataset.ffv]=t.value;S._fcKeepV=true;render();return}
 if(t.dataset&&t.dataset.fed){renomear(t);return}
 if(t.id==='fcup'&&t.files&&t.files[0]){lerArquivo(t.files[0]);return}});
const SRCH={fcq:['fcF','_fcKeep'],fcqv:['fcFv','_fcKeepV'],fcqb:['fcFb',null],fcqbv:['fcFbv',null]};
document.addEventListener('input',e=>{const t=e.target;const s=t&&SRCH[t.id];if(!s)return;S[s[0]]=S[s[0]]||{};S[s[0]].q=t.value;if(s[1])S[s[1]]=true;const pos=t.selectionStart;
 try{renderMain()}catch(x){render()}const n=document.getElementById(t.id);if(n&&document.activeElement!==n){n.focus();try{n.setSelectionRange(pos,pos)}catch(x){}}});
document.addEventListener('dragover',e=>{if(e.target&&e.target.closest&&e.target.closest('.fdrop'))e.preventDefault()});
document.addEventListener('drop',e=>{const z=e.target&&e.target.closest&&e.target.closest('.fdrop');if(!z)return;e.preventDefault();const f=e.dataTransfer&&e.dataTransfer.files[0];if(f)lerArquivo(f)});

function salvarSemana(fm){const f=Object.fromEntries(new FormData(fm));const s={id:ID('fs'),ini:f.ini,canal:f.canal,inv:pn(f.inv),alc:pn(f.alc),cli:pn(f.cli)};
 if(!s.ini)return msg('fcfwm','Falta a semana.');if(!(s.inv||s.alc||s.cli))return msg('fcfwm','Preencha ao menos um número.');if(D.s.some(x=>x.ini===s.ini&&x.canal===s.canal))return msg('fcfwm','Esta semana desta rede já foi lançada. Exclua a linha antiga para lançar de novo.');
 D.s.push(s);grava();aviso('Semana salva');render()}
function renomear(i){const k=i.dataset.fed,n=+i.dataset.i,v=i.value.trim(),cf=cfg();const lst=k==='etapas'?cf.etapas.map(e=>e.n):cf[k];
 if(!v||lst.some((x,j)=>j!==n&&norm(x)===norm(v))){msg('fclm',!v?'O nome não pode ficar vazio.':'Já existe "'+E(v)+'" nesta lista.');i.value=lst[n];return}
 if(k==='etapas')cf.etapas[n].n=v;else{const old=cf[k][n];cf[k][n]=v;D.c.forEach(c=>{if(k==='canais'&&c.canal===old)c.canal=v;if(k==='consultoras'&&c.cons===old)c.cons=v;if(k==='produtos')c.interesses=(c.interesses||[]).map(x=>x===old?v:x)});
  D.s.forEach(s=>{if(k==='canais'&&s.canal===old)s.canal=v});D.v.forEach(x=>{if(k==='consultoras'&&x.cons===old)x.cons=v})}grava();render();aviso('Renomeado em todos os registros')}
function addItem(fm){const k=fm.dataset.faddf,v=String(new FormData(fm).get('v')||'').trim(),cf=cfg();const lst=k==='etapas'?cf.etapas.map(x=>x.n):cf[k];
 if(!v)return msg('fclm','Digite o nome do novo item antes de adicionar.');if(lst.some(x=>norm(x)===norm(v)))return msg('fclm','Já existe "'+E(v)+'" nesta lista.');
 if(k==='etapas'){const gi=cf.etapas.findIndex(x=>x.ganho);cf.etapas.splice(gi<0?cf.etapas.length:gi,0,{id:ID('e'),n:v})}else cf[k].push(v);grava();render();aviso('Adicionado')}

/* ───────── subir planilha ───────── */
const MAPC=s=>{s=norm(s);const d=cfg().canais;const has=x=>d.includes(x)?x:null;if(/insta/.test(s))return has('Instagram');if(/face/.test(s))return has('Facebook');if(/whats|wpp|zap/.test(s))return has('WhatsApp');if(/google|internet|site/.test(s))return has('Google');if(/loja|transeun/.test(s))return has('Loja');if(/indica/.test(s))return has('Indicação');if(/tel/.test(s))return has('Telefone');return null};
const MAPE=s=>{s=norm(s);const f=re=>(cfg().etapas.find(e=>re.test(norm(e.n)))||{}).id;if(/visita/.test(s))return f(/visit/);if(/finaliz|perd/.test(s))return f(/nao seguiu|perd/);if(/aguard|valor|preco/.test(s))return f(/valor|preco/);return null};
const MAPP=s=>{const t=norm(s);return cfg().produtos.filter(p=>{const k=norm(p).split(' ')[0];return k.length>2&&t.includes(k)})};
function dataDe(v){if(v instanceof Date&&!isNaN(v))return v.toISOString().slice(0,10);if(typeof v==='number'&&v>20000){const d=new Date(Math.round((v-25569)*864e5));return d.toISOString().slice(0,10)}const s=String(v||'').trim();const MES={jan:1,feb:2,fev:2,mar:3,apr:4,abr:4,may:5,mai:5,jun:6,jul:7,aug:8,ago:8,sep:9,set:9,oct:10,out:10,nov:11,dec:12,dez:12};
 let m=s.match(/^(\d{1,2})\/(\d{1,2})(?:\/(\d{2,4}))?$/);if(m){const y=m[3]?(m[3].length===2?'20'+m[3]:m[3]):String(new Date().getFullYear());return y+'-'+m[2].padStart(2,'0')+'-'+m[1].padStart(2,'0')}
 m=s.match(/^(\d{4})-(\d{2})-(\d{2})/);if(m)return m[0];m=s.match(/^(\d{1,2})[\/\- ]([A-Za-zç]{3})/);if(m&&MES[norm(m[2])])return new Date().getFullYear()+'-'+String(MES[norm(m[2])]).padStart(2,'0')+'-'+m[1].padStart(2,'0');return null}
function xlsxLib(){return new Promise((ok,err)=>{if(W.XLSX)return ok();const tenta=srcs=>{if(!srcs.length)return err(new Error('O leitor de planilha não carregou. Confira a internet e tente de novo.'));const s=document.createElement('script');s.src=srcs[0];s.onload=()=>W.XLSX?ok():tenta(srcs.slice(1));s.onerror=()=>{s.remove();tenta(srcs.slice(1))};document.head.appendChild(s)};tenta(['vendor/xlsx.full.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js'])})}
function lerArquivo(file){const out=document.getElementById('fcupr');if(out)out.textContent='Lendo '+file.name+'…';const evento=(document.getElementById('fcupev')||{}).value||'';
 xlsxLib().then(()=>file.arrayBuffer()).then(buf=>{const wb=XLSX.read(buf,{type:'array'});let ok=0,dup=0,vaz=0,semData=0,semCanal=0;
  wb.SheetNames.forEach(sn=>{const rows=XLSX.utils.sheet_to_json(wb.Sheets[sn],{header:1,raw:true,defval:''});const hi=rows.findIndex(r=>r.some(c=>/cliente|nome/i.test(c))&&r.some(c=>/data/i.test(c)));if(hi<0)return;
   const H=rows[hi].map(norm),ix=re=>H.findIndex(h=>re.test(h));const c={d:ix(/^data/),n:ix(/cliente|nome/),t:ix(/tel|fone|whats/),k:ix(/indicador|canal|origem/),i:ix(/interesse|produto/),o:ix(/obs/),u:ix(/consult/),s:ix(/status|situa/)};
   rows.slice(hi+1).forEach(r=>{const g=i=>i>=0?String(r[i]==null?'':r[i]).trim():'';const nome=g(c.n),tel=g(c.t);if(!nome&&!telN(tel)){vaz++;return}
    if(duplicado(nome,tel)){dup++;return}const st=g(c.s),it=g(c.i),ob=g(c.o);let d=dataDe(c.d>=0?r[c.d]:'');if(!d){d=hoje();semData++}let canal=MAPC(g(c.k));if(!canal){canal=cfg().canais.includes('Outros')?'Outros':cfg().canais[0];semCanal++}
    const cons=g(c.u)?cfg().consultoras.find(x=>norm(x).split(' ')[0]===norm(g(c.u)).split(' ')[0])||'':'';
    const x=addContato({nome:/^sem ind/i.test(nome)||!nome?'Sem nome · '+tel:nome,tel,canal,evento,interesses:/^s\/?r$/i.test(it)?[]:MAPP(it),interesse_txt:/^s\/?r$|^-$/i.test(it)?'':it,nota:/^-$/.test(ob)?'':ob,cons,d,etapa:MAPE(st)||undefined});
    x.h[0].t='Primeiro contato · '+canal+' (planilha '+file.name+')';if(/visita/i.test(st)){const vd=dataDe((st.match(/\d{1,2}\/\d{1,2}/)||[''])[0])||d;D.v.push({id:ID('fv'),cid:x.id,d:vd,t:'',min:0,cons:cons,ouviu:it&&!/^s\/?r$/i.test(it)?it:'',prox:'',origem:'planilha'})}ok++})});
  grava();render();const o=document.getElementById('fcupr');if(o)o.innerHTML=`<b style="color:#157347">${ok} contatos entraram</b> · ${dup} já estavam na base · ${vaz} linhas vazias ignoradas${semData?` · ${semData} sem data legível (ficaram com a data de hoje)`:''}${semCanal?` · ${semCanal} com canal desconhecido (ficaram em Outros)`:''}`})
 .catch(err=>{const o=document.getElementById('fcupr');if(o)o.textContent='Não consegui ler este arquivo: '+err.message})}

/* ───────── rotas, menu e grupos que abrem e fecham ───────── */
const FOCAL_R=[['fcpainel','Painel','bi-speedometer2'],['fcclientes','Clientes','bi-kanban'],['fcvisitas','Visitas','bi-door-open'],['fceventos','Eventos e promoções','bi-calendar-event']];
SCREENS.fcpainel=telaPainel;SCREENS.fcclientes=telaClientes;SCREENS.fcvisitas=telaVisitas;SCREENS.fceventos=telaEventos;SCREENS.dbfocal=telaBase;
FOCAL_R.forEach(([k,l])=>{LABEL[k]='Focal (CRM) · '+l;SEC_OF[k]='crm';if(W.OWNER)OWNER[k]='crm'});LABEL.dbfocal='Focal (CRM)';SEC_OF.dbfocal='bd';if(W.OWNER)OWNER.dbfocal='bd';
function menus(){const crm=NAV.find(s=>s.id==='crm');if(crm)FOCAL_R.forEach(([k,l])=>{if(!crm.items.some(i=>i[0]===k))crm.items.push([k,'Focal · '+l])});
 const bd=NAV.find(s=>s.id==='bd');if(bd&&!bd.items.some(i=>i[0]==='dbfocal')){const i=bd.items.findIndex(x=>x[0]==='dbcrm');bd.items.splice(i>=0?i+1:bd.items.length,0,['dbfocal','Focal (CRM)'])}}
menus();
const GKEY='systaag_v295_grupos';
const grupos=()=>{try{return JSON.parse(localStorage.getItem(GKEY)||'{}')||{}}catch(e){return {}}};
function togGrupo(g){const s=grupos();s[g]=!s[g];try{localStorage.setItem(GKEY,JSON.stringify(s))}catch(e){}desenhaSub();try{iframeGrupos()}catch(e){}}
const ehFocal=k=>FOCAL_R.some(r=>r[0]===k);
const pode=k=>{try{return !W.UQ||!UQ.podeVer||UQ.podeVer(k)}catch(e){return true}};
function itensRel(){const crm=NAV.find(s=>s.id==='crm');return crm?crm.items.filter(i=>!ehFocal(i[0])&&pode(i[0])):[]}
function itensFoc(){return FOCAL_R.filter(r=>pode(r[0]))}
/* ícones dos itens (traço, como os do menu do Relacionamento) */
const SVG={fcpainel:'<path d="M12 14l4-4"/><path d="M3.3 16A9 9 0 1 1 20.7 16"/>',fcclientes:'<rect x="3" y="4" width="5" height="16" rx="1"/><rect x="10" y="4" width="5" height="11" rx="1"/><rect x="17" y="4" width="4" height="7" rx="1"/>',fcvisitas:'<path d="M14 3H6v18h8"/><path d="M14 3l6 2v16l-6-2z"/><circle cx="16.5" cy="12" r=".6"/>',fceventos:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>'};
const ico=k=>`<svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${SVG[k]||''}</svg>`;
function desenhaSub(){const k=tela();if(!ehFocal(k))return;const sn=document.getElementById('subnav');if(!sn)return;const g=grupos();
 const rel=itensRel(),foc=itensFoc();const ch=f=>`<i class="bi bi-chevron-${f?'right':'down'}" aria-hidden="true"></i>`;
 sn.innerHTML=`<h6>CRM</h6>`+(rel.length?`<button type="button" class="v295h" data-v295g="rel" aria-expanded="${!g.rel}"><span>Relacionamento (CRM)</span>${ch(g.rel)}</button><div class="v295b"${g.rel?' hidden':''}>${rel.map(([key,lb])=>`<a href="#/${key}">${E(lb)}</a>`).join('')}</div>`:'')
  +`<button type="button" class="v295h" data-v295g="foc" aria-expanded="true"><span>Focal (CRM)</span>${ch(false)}</button><div class="v295b">${foc.map(([key,lb])=>`<a href="#/${key}" class="${key===k?'on':''}"><span style="display:inline-flex;gap:9px;align-items:center">${ico(key)}${E(lb)}</span></a>`).join('')}</div>`;
 sn.dataset.v295=location.hash}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#subnav [data-v295g]');if(!b)return;e.preventDefault();if(b.dataset.v295g==='foc'&&ehFocal(tela()))return;togGrupo(b.dataset.v295g)});
/* dentro do CRM de Relacionamento (o iframe): os mesmos dois grupos que abrem e fecham */
function iframeGrupos(){const fr=document.getElementById('crmFrame');let d;try{d=fr&&fr.contentDocument}catch(e){return}if(!d||!d.body)return;const nav=d.querySelector('aside .nav:not(.v295nav)');if(!nav)return;
 if(!d.getElementById('v295css')){const s=d.createElement('style');s.id='v295css';s.textContent='.logo b::before{content:"CRM"!important}.logo span{display:none!important}.v295h{all:unset;box-sizing:border-box;display:flex;justify-content:space-between;align-items:center;width:100%;cursor:pointer;font-size:11px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;opacity:.8;background:rgba(127,127,127,.10);border-radius:8px;padding:9px 12px;margin:10px 0 4px}.v295h:focus-visible{outline:2px solid #0071e3}.v295h .chev{font-size:12px;opacity:.8}';d.head.appendChild(s)}
 const g=grupos();const foc=itensFoc();
 let hr=d.getElementById('v295relh');if(!hr){hr=d.createElement('button');hr.type='button';hr.id='v295relh';hr.className='v295h';hr.onclick=()=>togGrupo('rel')}
 if(hr.nextSibling!==nav)nav.parentNode.insertBefore(hr,nav);
 hr.innerHTML=`<span>Relacionamento (CRM)</span><span class="chev" aria-hidden="true">${g.rel?'▸':'▾'}</span>`;hr.setAttribute('aria-expanded',String(!g.rel));nav.hidden=!!g.rel;nav.style.display=g.rel?'none':'';
 let box=d.getElementById('v295foc');if(!foc.length){if(box)box.remove();return}
 if(!box){box=d.createElement('div');box.id='v295foc'}if(box.previousSibling!==nav)nav.parentNode.insertBefore(box,nav.nextSibling);
 box.innerHTML=`<button type="button" class="v295h" id="v295foch" aria-expanded="${!g.foc}"><span>Focal (CRM)</span><span class="chev" aria-hidden="true">${g.foc?'▸':'▾'}</span></button><div class="nav v295nav" ${g.foc?'hidden style="display:none"':''}>${foc.map(([k,l])=>`<button type="button" data-v295k="${k}">${ico(k)}<span>${E(l)}</span></button>`).join('')}</div>`;
 box.querySelector('#v295foch').onclick=()=>togGrupo('foc');box.querySelectorAll('[data-v295k]').forEach(b=>b.onclick=()=>{location.hash='#/'+b.dataset.v295k})}
(function(){const o=W.crmFrameRendered;W.crmFrameRendered=function(){const r=typeof o==='function'?o.apply(this,arguments):undefined;setTimeout(()=>{try{iframeGrupos()}catch(e){}},60);return r}})();
setInterval(()=>{try{if(/^#\/crm/.test(location.hash||'')){const fr=document.getElementById('crmFrame');const d=fr&&fr.contentDocument;if(d&&d.querySelector('aside .nav')&&!d.getElementById('v295foc'))iframeGrupos()}}catch(e){}},900);
/* o botão CRM do trilho: quem fechou o grupo Relacionamento entra direto no Focal */
function railCRM(){const g=grupos();location.hash=g.rel&&pode('fcpainel')?'#/fcpainel':'#/crmhome'}
function ajustaRail(){document.querySelectorAll('button[onclick]').forEach(b=>{const oc=b.getAttribute('onclick')||'';if(/location\.hash='#\/crmhome'/.test(oc)&&b.closest&&!b.closest('#main')&&!b.closest('#subnav')){b.setAttribute('onclick','V295.railCRM()')}})}

/* renderNav: no Focal, o menu do CRM mostra os dois grupos */
(function(){const rn=W.renderNav;const g=function(){menus();const r=rn.apply(this,arguments);try{desenhaSub();ajustaRail()}catch(e){console.error('v295 nav',e)}return r};g.__v295=true;W.renderNav=g;try{renderNav=g}catch(e){}})();

/* ───────── Comercial › Focal (loja): proposta com o cliente do CRM ───────── */
(function(){const f0=SCREENS.focal;if(typeof f0!=='function')return;const g=function(){let h=f0.apply(this,arguments);try{const c=S.fcrm&&contato(S.fcrm);if(!c){if(S.fcrm)S.fcrm=null;return h}
  const banner=`<div class="v295loja" role="status"><i class="bi bi-person-check" aria-hidden="true"></i><span>Proposta para <b>${E(c.nome)}</b> (CRM Focal) · escolha os produtos, abra o carrinho e escolha <b>Enviar proposta</b> ou <b>Fechar venda agora</b>.</span><button onclick="void 0" class="fbtn sm" data-floja="cancelar">Voltar à ficha sem proposta</button></div>`;
  const i=h.indexOf('<div class="card px-3 py-2 mb-3 d-flex');h=i>=0?h.slice(0,i)+banner+h.slice(i):banner+h;
  if((S.fview||'loja')==='checkout'){h=h.replace(/>Confirmar pedido<\/button>/,'>Fechar venda agora</button>');
   const btn=`<button onclick="void 0" class="btn-soft w-100 mt-3" style="font-size:15px;border:1px solid #0062c4;color:#0062c4" data-floja="enviar" ${Object.keys(S.cart||{}).length?'':'disabled'}><i class="bi bi-send me-1" aria-hidden="true"></i>Enviar proposta (o cliente decide depois)</button>`;
   h=h.replace(/(<button class="btn-apple w-100 mt-3")/,btn+'$1').replace('Confirma → cria a negociação Focal','Enviar proposta → fica em aberto em Propostas e no CRM; nada vai ao Financeiro. Fechar venda agora → cria a negociação Focal')}}catch(e){console.error('v295 loja',e)}return h};
 g.__v295=true;Object.keys(f0).forEach(k=>{try{g[k]=f0[k]}catch(e){}});SCREENS.focal=g})();
/* depois de desenhar o carrinho: vendedor e "como chegou" já vêm do contato */
function preencheLoja(){if(tela()!=='focal'||!S.fcrm||(S.fview||'loja')!=='checkout')return;const c=contato(S.fcrm);if(!c)return;const v=document.getElementById('fc_cons'),o=document.getElementById('fc_ori');
 if(v&&!v.dataset.v295){v.dataset.v295=1;const op=[...v.options].find(x=>norm(x.value).split(' ')[0]===norm(c.cons).split(' ')[0]);if(op)v.value=op.value}if(o&&!o.dataset.v295){o.dataset.v295=1;const want=ORIGEM_LOJA(c.canal);if([...o.options].some(x=>x.value===want))o.value=want}}
(function(){const ck=A.checkoutFocal;A.checkoutFocal=function(f){const cid=S.fcrm;const pid=ck.apply(this,arguments);try{if(cid&&pid){ligarProposta(pid,cid,'vendida na loja');S.fcrm=null;S._fcFicha=cid;setTimeout(()=>{location.hash='#/fcclientes'},0)}}catch(e){console.error('v295 checkout',e)}return pid}})();

/* ───────── Comercial › Gestão › Boutique: visitas, status, origem, consultor e tempo vêm do CRM Focal ───────── */
function bars(rows,fl,cor0){const mx=Math.max(1,...rows.map(r=>r[1]));return rows.length?rows.map(([l,v,f])=>`<div class="d-flex align-items-center gap-2 py-1" style="font-size:12px"><span style="width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap" title="${E(l)}">${E(l)}</span><span style="flex:1;background:rgba(127,127,127,.12);border-radius:4px;height:10px"><span style="display:block;height:10px;border-radius:4px;width:${v/mx*100}%;background:${cor0}"></span></span><b style="width:70px;text-align:right">${v?(fl==='v'?doorV(f,N(v),'num'):door(f,N(v),'','num')):'0'}</b></div>`).join(''):'<div class="sub" style="font-size:12px">Nada lançado ainda — vem do CRM Focal.</div>'}
function cardBody(titulo){return [...document.querySelectorAll('#main .card')].find(c=>{const b=c.querySelector('b');return b&&b.textContent.replace(/\s+/g,' ').trim().toUpperCase()===titulo})}
function setCard(c,titulo,sub,body){if(!c)return;c.innerHTML=`<div class="d-flex justify-content-between align-items-baseline"><b style="font-size:12px;letter-spacing:.06em">${__H(titulo)}</b><span class="sub" style="font-size:11px">${sub}</span></div><div class="mt-2 fcx">${body}</div>`;c.dataset.v295=1}
function boutique(){if(tela()!=='gestao'||(S.gSub||'')!=='boutique')return;const m=document.getElementById('main');if(!m)return;css();
 const vis=D.v,cs=D.c,cv=cs.filter(F.visitou),cvv=cv.filter(F.venda),vf=vendidoFocal(),meta=metaFocal();
 const sub=[...m.querySelectorAll('.sub')].find(x=>/visitas registradas/.test(x.textContent||'')&&!x.dataset.v295);
 if(sub){sub.dataset.v295=1;sub.style.color='#4e5a6b';sub.innerHTML=`${doorV({},N(vis.length)+' visitas registradas')} no CRM Focal · ${door({fato:'visitou'},N(cv.length)+' clientes')} (Focal powered by Naim) · lançadas em <a href="#/dbfocal/visitas">Base › Focal (CRM)</a>`}
 const v1=cardBody('VISITAS & CONVERSÃO');if(v1&&!v1.dataset.v295)setCard(v1,'VISITAS &amp; CONVERSÃO','CRM Focal',`<div class="row text-center"><div class="col"><b style="font-size:26px">${vis.length?doorV({},N(vis.length)):'0'}</b><div class="sub" style="font-size:11px">visitas</div></div><div class="col"><b style="font-size:26px">${cvv.length?door({fato:'visitou',fato2:'venda'},N(cvv.length)):'0'}</b><div class="sub" style="font-size:11px">visitaram e compraram</div></div><div class="col"><b style="font-size:26px"><button onclick="void 0" class="fdoor" data-fgestao="1">${'R$ '+(vf.tot/1e6).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2})+'M'}</button></b><div class="sub" style="font-size:11px">${PC(vf.tot,meta)} da meta</div></div></div><div class="sub mt-2" style="font-size:11px">Conversão da loja: ${PC(cvv.length,cv.length)} (${N(cvv.length)} de ${N(cv.length)} clientes que visitaram) · ${N(vis.length)} visitas de ${N(cv.length)} clientes</div>`);
 const v2=cardBody('POR STATUS');if(v2&&!v2.dataset.v295){const rows=cfg().etapas.map(e=>[e.n,cs.filter(c=>etapaDe(c)===e.id).length,{etapa:e.id}]);const tot=rows.reduce((a,r)=>a+r[1],0);
  setCard(v2,'POR STATUS','etapas do CRM Focal',bars(rows,'c','#0dcaf0')+`<div class="sub mt-1" style="font-size:11px">Ponte: ${door({},N(cs.length)+' clientes')} = ${rows.filter(r=>r[1]).map(r=>N(r[1])+' '+E(r[0].toLowerCase())).join(' + ')||'0'} ${tot===cs.length?'<span style="color:#198754">✓</span>':''}</div>`)}
 const v3=cardBody('POR ORIGEM DA VISITA');if(v3&&!v3.dataset.v295){const rows=cfg().canais.map(k=>[k,vis.filter(v=>{const c=contato(v.cid);return c&&c.canal===k}).length,{canal:k}]).filter(r=>r[1]);setCard(v3,'POR ORIGEM DA VISITA','canal do cliente',bars(rows,'v','#c2185b'))}
 const v4=cardBody('POR CONSULTOR');if(v4&&!v4.dataset.v295){const nomes=[...new Set([...cfg().consultoras,...vis.map(v=>v.cons).filter(Boolean)])];const rows=nomes.map(k=>[k,vis.filter(v=>v.cons===k).length,{cons:k}]).filter(r=>r[1]);setCard(v4,'POR CONSULTOR','quem atendeu a visita',bars(rows,'v','#0d6efd'))}
 const v5=cardBody('TEMPO DE PERMANÊNCIA NA LOJA');if(v5&&!v5.dataset.v295){const rows=TEMPOS.map(([t])=>[t,vis.filter(v=>v.t===t).length,{t}]);const sem=vis.filter(v=>!v.t).length;if(sem)rows.push(['sem registro',sem,{t:''}]);setCard(v5,'TEMPO DE PERMANÊNCIA NA LOJA','da visita registrada',bars(rows.filter(r=>r[1]),'v','#6f42c1'))}}
(function(){const rm=W.renderMain;const g=function(){const r=rm.apply(this,arguments);try{boutique();preencheLoja();const k=tela();
  if(k==='fcclientes'&&S._fcFicha){const id=S._fcFicha;S._fcFicha=null;setTimeout(()=>ficha(contato(id)),40)}}catch(e){console.error('v295',e)}return r};g.__v295=true;W.renderMain=g;try{renderMain=g}catch(e){}})();
/* filtros: entrar pelo menu limpa; entrar por um número (porta) mantém */
let ultK=null;W.addEventListener('hashchange',()=>{closeDr();const k=tela();if(k!==ultK){if(k==='fcclientes'&&!S._fcKeep)S.fcF={};if(k==='fcvisitas'&&!S._fcKeepV)S.fcFv={};if(k==='dbfocal'&&ultK!=='dbfocal'){S.fcFb={};S.fcFbv={}}}S._fcKeep=S._fcKeepV=false;ultK=k;setTimeout(()=>{try{boutique()}catch(e){}},300)});
setInterval(()=>{try{if(tela()==='gestao'&&S.gSub==='boutique'){const c=cardBody('POR ORIGEM DA VISITA');if(c&&!c.dataset.v295)boutique()}}catch(e){}},700);

/* ───────── busca do topo: acha um contato da Focal ───────── */
document.addEventListener('keydown',e=>{const t=e.target;if(!t||t.id!=='q'||e.key!=='Enter')return;const q=String(t.value||'').trim();if(q.length<2)return;
 const nq=norm(q);const temCli=(S.db.clientes||[]).some(c=>norm(c.nome).includes(nq)||norm(c.sigla)===nq)||(S.db.propostas||[]).some(p=>norm(p.numero)===nq||norm(p.nome).includes(nq));if(temCli)return;
 const hit=D.c.filter(c=>norm(c.nome).includes(nq)||(telN(q).length>=4&&telN(c.tel).includes(telN(q))));if(!hit.length||!pode('fcclientes'))return;
 e.preventDefault();e.stopImmediatePropagation();t.blur();if(hit.length===1){abrirFicha(hit[0].id)}else abrirClientes({q})},true);

/* ───────── acesso: o perfil Comercial (que já usa o CRM) lança em Base › Focal (CRM) ───────── */
function quandoPronto(fn){if(W.__TREINO||!W.NUVEM_CONFIG||!W.NUVEM_CONFIG.url){setTimeout(fn,1500);return}if(W.__v172pronto){fn();return}W.addEventListener('v172-pronta',()=>setTimeout(fn,300),{once:true})}
quandoPronto(()=>{try{if(S.db.__acesso295||(W.NUVEM_CONFIG&&W.NUVEM_CONFIG.somenteLeitura))return;const p=(S.db.perfisAcesso||[]).find(x=>x.id==='comercial');if(!p)return;p.regra=p.regra||{dep:{},tela:{}};p.regra.tela=p.regra.tela||{};if(p.regra.tela.dbfocal==null)p.regra.tela.dbfocal=2;S.db.__acesso295=new Date().toISOString();grava()}catch(e){}});

W.V295={railCRM,contato,propsDe,stP,valorP,F,eventos,histCli:(id,t)=>histCli(contato(id),t),abrirClientes,abrirVisitas,ficha:id=>ficha(contato(id)),fazProposta,propostaFocal,venderProposta,perderProposta,totais:()=>totais(),vendidoFocal,etapaDe:id=>etapaDe(contato(id)),cfg,_dados:D};
css();try{if(ehFocal(tela())||tela()==='dbfocal'||tela()==='gestao')render()}catch(e){}
})();
