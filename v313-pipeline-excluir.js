/* v313 · Excluir a negociação de dentro do Pipeline — 15/12/2026 (Bruno, 17:14)
   "whenever I click inside the client name inside the pipeline, I should be able to delete if I wanted to.
    Make it hard in a sense of having to confirm the deletion… for example, those empty ones."
   Muda a regra de 05/11 ("excluir só na Base") SÓ para a negociação aberta no Pipeline.
   · o botão fica no fim da ficha da negociação (qualquer aba), discreto;
   · a confirmação é difícil de propósito: mostra o que vai junto e só libera depois de digitar EXCLUIR;
   · é o MESMO motor da Base (v155): a negociação vai para Base › Lixeira e volta com Restaurar; entra na Auditoria;
   · quem pode (Bruno, 17:23): o CONSULTOR da própria negociação exclui a dele ("if edson is the consultant he can delete his own");
     quem tem a permissão "Excluir registros" (os gestores) exclui qualquer uma.
   Guarda própria (__v313pex). */
(function(){
if(window.__v313pex)return;window.__v313pex=true;
const st=window.V313=window.V313||{};
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const cur=()=>(location.hash||'').split('?')[0];
const gestor=()=>T(()=>!!(window.V155&&V155.pode()),false);
const nz=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const eu=()=>T(()=>me(),null);
/* a negociação é minha? o consultor dela (negCons) é a pessoa que está usando o sistema.
   A planilha às vezes traz só o primeiro nome ("André"): vale quando só UMA pessoa ativa tem esse primeiro nome. */
function minha(n){const u=eu();if(!u||u.ativo===false||!n)return false;const un=nz(u.nome);if(!un)return false;const ut=un.split(' ');
  return T(()=>negCons(n),[]).some(c=>{const cn=nz(c);if(!cn)return false;if(cn===un)return true;const ct=cn.split(' ');if(ct[0]!==ut[0])return false;
    if(ct.length===1||ut.length===1)return T(()=>S.db.usuarios.filter(x=>x&&x.ativo!==false&&nz(x.nome).split(' ')[0]===ct[0]).length,0)===1;
    const [a,b]=ct.length<=ut.length?[ct,ut]:[ut,ct];return a.every(t=>b.includes(t))})}
const pode=n=>gestor()||minha(n);
/* o motor da Base (v155) só move para a Lixeira quem tem a permissão. Para o consultor excluir a PRÓPRIA negociação, a permissão
   vale só durante esta chamada e fica INVISÍVEL para a gravação (propriedade não enumerável): o cadastro da pessoa não muda,
   nem na Base nem na base compartilhada. Se um gestor desligou a exclusão desta pessoa de propósito, isso continua valendo. */
function mover(n){const x=V155.plano('negociacoes',n.id);if(gestor())return V155.mover(x);
  if(!minha(n))throw new Error('Esta negociação é de outro consultor.');
  const u=eu();let desfaz;
  if(!u.acoes){Object.defineProperty(u,'acoes',{value:{excluir:true},enumerable:false,configurable:true,writable:true});desfaz=()=>{delete u.acoes}}
  else if(typeof u.acoes.excluir!=='boolean'){Object.defineProperty(u.acoes,'excluir',{value:true,enumerable:false,configurable:true});desfaz=()=>{delete u.acoes.excluir}}
  else throw new Error('A sua permissão de excluir foi desligada em Base › Usuários e permissões.');
  try{return V155.mover(x)}finally{desfaz()}}

const neg=id=>T(()=>S.db.negociacoes.find(n=>String(n.id)===String(id)),null);

function css(){if(document.getElementById('v313-css'))return;const s=document.createElement('style');s.id='v313-css';
  s.textContent=`.v313-zona{margin-top:28px;padding-top:12px;border-top:1px dashed rgba(198,40,40,.35);display:flex;justify-content:flex-start;align-items:center;gap:12px;flex-wrap:wrap}
.v313-zona .sub{font-size:11.5px}
.v313-bt{border:1px solid #c62828;background:transparent;color:#c62828;border-radius:10px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer}
.v313-bt:hover{background:#c62828;color:#fff}.v313-bt:focus-visible{outline:2px solid #c62828;outline-offset:2px}
#v313-ov{position:fixed;inset:0;background:rgba(10,12,18,.55);z-index:4000;display:flex;align-items:center;justify-content:center;padding:16px}
#v313-dlg{background:var(--card,#fff);color:var(--tx,#111);border-radius:16px;max-width:460px;width:100%;padding:22px;box-shadow:0 20px 60px rgba(0,0,0,.35)}
#v313-dlg h5{margin:0 0 8px;font-size:17px}#v313-dlg p{font-size:13.5px;margin:0 0 10px}
#v313-dlg ul{font-size:13px;margin:0 0 10px;padding-left:18px}
#v313-dlg label{font-size:12.5px;font-weight:600;display:block;margin:12px 0 4px}
#v313-in{width:100%;border:1px solid rgba(0,0,0,.25);border-radius:10px;padding:8px 10px;font-size:14px;letter-spacing:.06em;background:transparent;color:inherit}
#v313-in:focus{outline:2px solid #c62828;outline-offset:1px}
#v313-dlg .acts{display:flex;justify-content:flex-end;gap:8px;margin-top:16px}
#v313-dlg .c{border:1px solid rgba(0,0,0,.2);background:transparent;color:inherit;border-radius:10px;padding:8px 14px;font-size:13px;cursor:pointer}
#v313-ok{border:0;background:#c62828;color:#fff;border-radius:10px;padding:8px 14px;font-size:13px;font-weight:700;cursor:pointer}
#v313-ok[disabled]{opacity:.35;cursor:not-allowed}`;document.head.appendChild(s)}

function fechar(){const o=document.getElementById('v313-ov');if(o)o.remove();document.removeEventListener('keydown',esc,true)}
function esc(ev){if(ev.key==='Escape'){ev.stopPropagation();fechar()}}

st.pede=function(id){css();fechar();
  const n=neg(id);if(!n){T(()=>toast('Negociação não encontrada — talvez já esteja na Lixeira.',true));return}
  if(!pode(n)){T(()=>toast('Só o consultor desta negociação ou um gestor pode excluí-la.',true));return}
  const x=T(()=>V155.plano('negociacoes',n.id),null);if(!x){T(()=>toast('Não consegui preparar a exclusão.',true));return}
  const nome=n.cliente_nome||n.codinome||String(n.id);
  const junto=Math.max(0,T(()=>x.seen.size,1)-1);const props=(n.proposta_ids||[]).length;const bloq=(x.bloqs||[]).length>0;
  const ov=document.createElement('div');ov.id='v313-ov';
  ov.innerHTML=`<div id="v313-dlg" role="dialog" aria-modal="true" aria-labelledby="v313-t">
<h5 id="v313-t"><i class="bi bi-trash3 me-1" style="color:#c62828"></i>Excluir a negociação «${E(nome)}»?</h5>
<p>Ela sai do Pipeline, da Gestão e do CRM › Oportunidades.</p>
<ul>${junto?`<li><b>${junto}</b> ${junto===1?'registro ligado vai':'registros ligados vão'} junto (tarefas desta negociação)</li>`:'<li>Nada mais está ligado a ela</li>'}
${props?`<li><b>${props}</b> ${props===1?'proposta fica':'propostas ficam'} — só deixam de apontar para esta negociação</li>`:''}
<li>Fica guardada em <b>Base › Lixeira</b> e volta igual com <b>Restaurar</b></li></ul>
${bloq?`<p style="color:#c62828"><b>Não dá para excluir agora:</b> ${x.bloqs.join(' ')}</p>`:`<label for="v313-in">Para confirmar, digite EXCLUIR</label><input id="v313-in" type="text" autocomplete="off" autocapitalize="characters" spellcheck="false" placeholder="EXCLUIR">`}
<div class="acts"><button type="button" class="c" id="v313-no">Cancelar</button>${bloq?'':`<button type="button" id="v313-ok" disabled>Excluir negociação</button>`}</div></div>`;
  document.body.appendChild(ov);document.addEventListener('keydown',esc,true);
  ov.addEventListener('click',e=>{if(e.target===ov)fechar()});ov.querySelector('#v313-no').onclick=fechar;
  const inp=ov.querySelector('#v313-in'),ok=ov.querySelector('#v313-ok');if(!inp||!ok){ov.querySelector('#v313-no').focus();return}
  const certo=()=>inp.value.trim().toUpperCase()==='EXCLUIR';
  inp.addEventListener('input',()=>{ok.disabled=!certo()});
  inp.addEventListener('keydown',e=>{if(e.key==='Enter'&&certo())ok.click()});
  ok.onclick=()=>{if(!certo())return;
    try{if(!pode(n))throw new Error('Só o consultor desta negociação ou um gestor pode excluí-la.');const b=mover(n);fechar();if(String(S.deal)===String(n.id))S.deal=null;
      T(()=>toast(`«${E(T(()=>b.raiz.nome,nome))}» foi para a Lixeira. <a href="#/dblixeira" style="color:inherit;text-decoration:underline">Abrir a Lixeira</a>`));
      T(()=>render())}
    catch(e){T(()=>toast(E(e&&e.message||String(e)),true))}};
  setTimeout(()=>inp.focus(),30)};

/* o botão: no fim da ficha da negociação aberta no Pipeline */
function embrulha(){const d0=window.dealDrawer;if(typeof d0!=='function'||d0.__v313)return;
  const g=function(){const h=d0.apply(this,arguments);
    try{if(typeof h==='string'&&S.deal&&cur()==='#/pipeline'&&pode(neg(S.deal))&&h.indexOf('data-v313')<0){css();
      /* dentro do cartão da ficha (fora dele o cartão cobre o botão) e com o botão à ESQUERDA (à direita fica o balão de Mensagens) */
      const z=`<div class="v313-zona" data-v313="1"><button type="button" class="v313-bt" onclick="V313.pede('${J(E(S.deal))}')"><i class="bi bi-trash3 me-1"></i>Excluir negociação</button><span class="sub">Criada por engano ou vazia? Ela vai para a Base › Lixeira e pode ser restaurada.</span></div>`;
      const i=h.lastIndexOf('</div>');return i>=0?h.slice(0,i)+z+h.slice(i):h+z}}catch(e){}
    return h};
  g.__v313=true;for(const k in d0)if(!(k in g))T(()=>{g[k]=d0[k]});window.dealDrawer=g;T(()=>{dealDrawer=g})}
embrulha();window.addEventListener('hashchange',embrulha);
})();
