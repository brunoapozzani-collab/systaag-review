/* =====================================================================================================
   v323 · ARQUIVOS DO PROJETO — O TRABALHO DA EQUIPE DE PROJETOS MORA NA OBRA (Bruno, 17/12/2026)
   Bruno: "I want to be able to put the information of the project in here so that the people who create the project can put
   their work in here like their pdfs, and other documents."
   O que havia: Projetos › Projetos por obra › a obra › aba "Arquivos recebidos" só mostrava o que CHEGA de fora (arquiteto,
   Drive). O botão "Enviar arquivo" (upload97) guardava o arquivo só na memória do navegador de quem subiu — fechou a aba, sumiu;
   nenhum colega via.
   O que muda:
     1. o arquivo sobe de verdade (Vercel Blob, pela licença de /api/arquivo-projeto) e a obra guarda o endereço — todo
        computador vê e abre. Vale para TODOS os botões que já usavam upload97 (entregáveis, passo "Projeto" da proposta,
        diagrama do pré-vendas): uma fonte só, a lista de arquivos da obra (obra.prj_files);
     2. a aba ganha o quadro "Arquivos do projeto": Enviar arquivos (vários de uma vez, ou arrastando), para qual entregável
        (ou geral), e a lista — arquivo, entregável, tamanho, data, quem — com abrir e remover;
     3. no Modo treino e nas cópias de teste nada sobe: o arquivo fica só na sessão, como antes (a base real não é tocada).
   Remover = sai da lista (o registro fica marcado na obra; o arquivo não é apagado do cofre).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v323)return;window.__v323=true;
if(typeof S==='undefined'||!S||!S.db)return;
const V=window.V323={};
/* 17/12/2026 (conserto): o C das telas de Projetos é o window.COP — não existe solto fora delas. Sem esta linha todo envio parava em “Can't find variable: C”. */
const C=window.COP;if(!C){console.error('v323: COP ausente');return}
const OFICIAL='systaag-review-tau.vercel.app';
const MAX=200*1024*1024;
const H=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const avisa=(m,bad)=>{try{toast(m,bad)}catch(e){console.log(m)}};
const real=()=>!window.__TREINO&&location.hostname===OFICIAL;
V.real=real;
const UI=V.ui={ent:{},rm:null,enviando:0};

/* ───── tamanho e data como a tela mostra (pt-BR) ───── */
const tam=n=>{n=+n||0;if(n>=1048576)return (n/1048576).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' MB';return Math.max(1,Math.round(n/1024)).toLocaleString('pt-BR')+' KB'};
V.tam=tam;
const dataBR=d=>T(()=>C.fmtD(d),'')||(String(d||'').slice(0,10).split('-').reverse().join('/'));
const icone=n=>{const x=(String(n||'').split('.').pop()||'').toLowerCase();
  if(x==='pdf')return 'bi-file-earmark-pdf';if(/^(dwg|dxf|rvt|skp|ifc)$/.test(x))return 'bi-rulers';if(/^(png|jpe?g|webp|gif|heic|svg)$/.test(x))return 'bi-file-earmark-image';
  if(/^(xlsx?|xlsb|csv)$/.test(x))return 'bi-file-earmark-spreadsheet';if(/^(docx?|txt|rtf)$/.test(x))return 'bi-file-earmark-text';if(/^(pptx?|key)$/.test(x))return 'bi-file-earmark-slides';
  if(/^(zip|rar|7z)$/.test(x))return 'bi-file-earmark-zip';return 'bi-file-earmark'};
const quem=l=>T(()=>{const u=(S.db.usuarios||[]).find(u=>u.login===l);return u&&u.nome},null)||l||'—';

/* ───── subir: o cliente do Blob só é baixado quando alguém envia o primeiro arquivo ───── */
let CLI=null;
function cliente(){if(CLI)return CLI;CLI=new Promise((ok,no)=>{if(window.VercelBlobClient)return ok(window.VercelBlobClient);
  const s=document.createElement('script');s.src='vendor/vercel-blob-client.js';s.onload=()=>window.VercelBlobClient?ok(window.VercelBlobClient):no(new Error('o envio de arquivos não carregou'));
  s.onerror=()=>{CLI=null;no(new Error('sem ligação para enviar arquivos'))};document.head.appendChild(s)});return CLI}
const limpo=n=>String(n||'arquivo').normalize('NFD').replace(/[\u0300-\u036f]/g,'').replace(/[^\w.\-]+/g,'_').replace(/_+/g,'_').slice(-100)||'arquivo';
async function sobe(file,pasta,dono){const c=await cliente();
  const r=await c.upload(pasta+'/'+limpo(dono)+'/'+limpo(file.name),file,{access:'public',handleUploadUrl:'/api/arquivo-projeto',contentType:file.type||'application/octet-stream',multipart:file.size>8*1024*1024});
  if(!r||!r.url)throw new Error('o cofre não devolveu o endereço');return r.url}
V._sobe=sobe;

/* ───── o registro entra na obra (ou no diagrama do pré-vendas) — as mesmas regras do upload97 de antes ───── */
function registra(kind,id,rec){
  if(kind==='diag'){const d=(S.db.prevendas_diag||[]).find(x=>x.proposta_id===id);if(!d)return false;d.arquivos=d.arquivos||[];d.arquivos.push(rec);if(d.status==='A fazer')d.status='Em elaboração';
    T(()=>log('propostas',id,'diagrama: arquivo '+rec.nome));return true}
  const o=T(()=>C.obra(id),null);if(!o)return false;o.prj_files=o.prj_files||[];o.prj_files.push(rec);
  const e=(o.entregaveis||[]).find(x=>x.nome===rec.entregavel);
  if(e){if(e.status==='N/A'||e.status==='Sem informação'||!e.status)e.status='Em elaboração';e.enviado=C.today();if(rec.rev)e.rev=rec.rev}
  T(()=>{o.atualizadoEm=new Date().toISOString()});
  T(()=>log('obras',id,'projetos: arquivo '+rec.nome+(rec.entregavel?' → '+rec.entregavel:'')));return true}

V.envia=async function(kind,id,extra,files){
  files=[].slice.call(files||[]).filter(Boolean);if(!files.length)return;
  const grandes=files.filter(f=>f.size>MAX);if(grandes.length){avisa('Grande demais (máx. 200 MB por arquivo): '+grandes.map(f=>f.name).join(', '),true);files=files.filter(f=>f.size<=MAX);if(!files.length)return}
  const naNuvem=real();let ok=0;const falhas=[];UI.enviando+=files.length;T(()=>render());
  for(let i=0;i<files.length;i++){const f=files[i];
    try{
      if(files.length>1||f.size>3*1024*1024)avisa('Enviando '+(i+1)+' de '+files.length+': '+f.name+'…');
      const rec={id:uid('f'),nome:f.name,tam:f.size,tipo:f.type||'',data:C.today(),por:S.user||'projetos',rev:(extra&&extra.rev)||'',entregavel:(extra&&extra.ent)||''};
      if(naNuvem)rec.url=await sobe(f,kind==='diag'?'diagramas':'projetos',id);
      else{window.FILES97=window.FILES97||{};window.FILES97[rec.id]={blob:f,nome:f.name}}
      if(!registra(kind,id,rec))throw new Error('a obra não está mais na Base');
      ok++}
    catch(e){falhas.push(f.name+' ('+String(e&&e.message||e).slice(0,90)+')')}
    finally{UI.enviando--}}
  T(()=>save());T(()=>render());
  if(falhas.length)avisa('Não subiu: '+falhas.join(' · '),true);
  else avisa(ok===1?'Arquivo enviado'+(naNuvem?' — todo mundo já vê':' (só nesta sessão: '+(window.__TREINO?'modo treino':'cópia de teste')+')'):ok+' arquivos enviados'+(naNuvem?' — todo mundo já vê':''))};

/* todos os botões "Enviar arquivo" do sistema passam por aqui (mesma assinatura de antes) */
window.upload97=function(kind,id,extra){const inp=document.createElement('input');inp.type='file';inp.multiple=true;
  inp.onchange=()=>{V.envia(kind,id,extra,inp.files)};inp.click()};

/* abrir: com endereço, abre o arquivo guardado; sem endereço (envio antigo, treino), o caminho de antes */
function acha(id){let r=null;(S.db.obras||[]).some(o=>(o.prj_files||[]).some(f=>f&&f.id===id&&(r=f)));
  if(!r)(S.db.prevendas_diag||[]).some(d=>(d.arquivos||[]).some(f=>f&&f.id===id&&(r=f)));return r}
const _baixar=window.baixar97;
window.baixar97=function(id){const r=acha(id);if(r&&r.url){window.open(r.url,'_blank','noopener');return}
  if(typeof _baixar==='function')return _baixar.apply(this,arguments)};
const _btn=window.fileBtn97;
window.fileBtn97=function(rec){if(!rec||!rec.url)return typeof _btn==='function'?_btn.apply(this,arguments):'';
  return `<a class="btn-soft" style="font-size:11px;text-decoration:none" href="${H(rec.url)}" target="_blank" rel="noopener" title="Abrir o arquivo"><i class="bi ${icone(rec.nome)} me-1"></i>${H(rec.nome)} <span class="sub">${rec.rev?H(rec.rev)+' · ':''}${tam(rec.tam)} · ${dataBR(rec.data)}</span></a>`};

/* ───── remover da lista (dois toques, sem janela de confirmação) ───── */
V.pedeRemover=function(fid){UI.rm=fid;T(()=>render())};
V.desiste=function(){UI.rm=null;T(()=>render())};
V.remove=function(oid,fid){const o=T(()=>C.obra(oid),null);const f=o&&(o.prj_files||[]).find(x=>x&&x.id===fid);UI.rm=null;if(!f)return;
  f._apagado=true;f.apagado_por=S.user||'';f.apagado_em=C.today();T(()=>{o.atualizadoEm=new Date().toISOString()});
  T(()=>log('obras',oid,'projetos: arquivo removido da lista — '+f.nome));T(()=>save());T(()=>render());avisa('Removido da lista')};
V.entregavel=function(oid,v){UI.ent[oid]=v||''};
V.solta=function(ev,oid){ev.preventDefault();const el=ev.currentTarget;if(el)el.classList.remove('v323-sobre');
  const fs=ev.dataTransfer&&ev.dataTransfer.files;if(fs&&fs.length)V.envia('obra',oid,{ent:UI.ent[oid]||''},fs)};
V.escolhe=function(oid){window.upload97('obra',oid,{ent:UI.ent[oid]||''})};

/* ───── o quadro "Arquivos do projeto" (entra no topo da aba Arquivos recebidos) ───── */
function css(){if(document.getElementById('v323-css'))return;const s=document.createElement('style');s.id='v323-css';
  s.textContent=`.v323 .v323-zona{border:1.5px dashed rgba(120,130,150,.45);border-radius:14px;padding:18px 16px;text-align:center;cursor:pointer;transition:background .15s,border-color .15s}
.v323 .v323-zona:hover,.v323.v323-sobre .v323-zona{border-color:#0071e3;background:rgba(0,113,227,.06)}
.v323 .v323-zona i{font-size:26px;color:#0071e3;display:block;margin-bottom:4px}
.v323 .v323-zona b{font-size:14.5px}.v323 .v323-zona span{display:block;font-size:12px;opacity:.65;margin-top:2px}
.v323 .v323-n{font-variant-numeric:tabular-nums}
.v323 td a.v323-arq{font-weight:600;text-decoration:none}.v323 td a.v323-arq:hover{text-decoration:underline}
.v323 .v323-rm{border:0;background:none;color:inherit;opacity:.55;padding:2px 6px;border-radius:8px}.v323 .v323-rm:hover{opacity:1;background:rgba(220,38,38,.1);color:#dc2626}
.v323 select.form-select{width:auto;min-width:210px;font-size:13px}`;document.head.appendChild(s)}
V.secao=function(o){try{css();if(!o)return '';
  const fs=(o.prj_files||[]).filter(f=>f&&!f._apagado).slice().sort((a,b)=>String(b.data||'').localeCompare(String(a.data||'')));
  const ents=(o.entregaveis||[]).map(e=>e&&e.nome).filter(Boolean);const sel=UI.ent[o.id]||'';const J=v=>H(JSON.stringify(v));
  const total=fs.reduce((a,f)=>a+(+f.tam||0),0);
  const linhas=fs.map(f=>{const abre=f.url?`<a class="v323-arq" href="${H(f.url)}" target="_blank" rel="noopener"><i class="bi ${icone(f.nome)} me-1"></i>${H(f.nome)}</a>`
      :`<a class="v323-arq" href="javascript:void 0" onclick="baixar97(${J(f.id)})" title="Enviado antes de os arquivos ficarem guardados — só abre no computador e na sessão em que foi enviado"><i class="bi ${icone(f.nome)} me-1"></i>${H(f.nome)}</a> <span class="chip warn" style="font-size:10.5px">só na sessão de quem enviou</span>`;
    const rm=UI.rm===f.id?`<span style="white-space:nowrap;font-size:12px">Remover? <button class="btn-soft" style="font-size:11.5px;padding:2px 9px" onclick="V323.remove(${J(o.id)},${J(f.id)})">Sim</button> <button class="btn-soft" style="font-size:11.5px;padding:2px 9px" onclick="V323.desiste()">Não</button></span>`
      :`<button class="v323-rm" title="Remover da lista" aria-label="Remover ${H(f.nome)} da lista" onclick="V323.pedeRemover(${J(f.id)})"><i class="bi bi-x-lg"></i></button>`;
    return `<tr><td>${abre}</td><td>${f.entregavel?H(f.entregavel):'<span class="sub">geral</span>'}</td><td class="mono">${H(f.rev||'—')}</td><td class="v323-n" style="white-space:nowrap">${tam(f.tam)}</td><td style="white-space:nowrap">${dataBR(f.data)}</td><td>${H(quem(f.por))}</td><td style="text-align:right">${rm}</td></tr>`}).join('');
  const aviso=real()?'':`<div class="chip warn" style="margin-bottom:8px">${window.__TREINO?'Modo treino':'Cópia de teste'}: o arquivo fica só nesta sessão — nada sobe para o cofre real.</div>`;
  return `<div class="card p-3 mb-3 v323" data-v323="${H(o.id)}" ondragover="event.preventDefault();this.classList.add('v323-sobre')" ondragleave="this.classList.remove('v323-sobre')" ondrop="V323.solta(event,${J(o.id)})">
  <div class="d-flex justify-content-between align-items-center mb-2 gap-2 flex-wrap"><div><h6 class="m-0">Arquivos do projeto · <span class="v323-n">${fs.length.toLocaleString('pt-BR')}</span>${fs.length?` <span class="sub" style="font-weight:400">· ${tam(total)}</span>`:''}</h6>
   <div class="sub" style="font-size:12px">O trabalho da equipe de Projetos nesta obra — PDF, DWG, planilha, imagem, o que for. Fica guardado e todo mundo vê.</div></div>
   <div class="d-flex gap-2 flex-wrap align-items-center"><select class="form-select" aria-label="Para qual entregável" onchange="V323.entregavel(${J(o.id)},this.value)"><option value="">Geral (sem entregável)</option>${ents.map(n=>`<option value="${H(n)}"${n===sel?' selected':''}>${H(n)}</option>`).join('')}</select>
   <button class="btn-apple" onclick="V323.escolhe(${J(o.id)})"><i class="bi bi-upload me-1"></i>Enviar arquivos</button></div></div>
  ${aviso}<div class="v323-zona" role="button" tabindex="0" onclick="V323.escolhe(${J(o.id)})" onkeydown="if(event.key==='Enter'||event.key===' '){event.preventDefault();V323.escolhe(${J(o.id)})}"><i class="bi bi-cloud-arrow-up"></i><b>${UI.enviando>0?'Enviando…':'Arraste os arquivos para cá'}</b><span>ou clique para escolher · vários de uma vez · até 200 MB cada</span></div>
  ${fs.length?`<div class="tblwrap" style="margin-top:12px"><table class="tbl"><thead><tr><th>Arquivo</th><th>Entregável</th><th>Rev.</th><th>Tamanho</th><th>Enviado em</th><th>Por</th><th></th></tr></thead><tbody>${linhas}</tbody></table></div>`:''}
 </div>`}catch(e){console.warn('v323',e);return ''}};
})();
