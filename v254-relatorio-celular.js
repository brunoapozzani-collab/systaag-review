/* v254 · Relatório do atendimento no celular (Bruno, 30/11/2026)
   O técnico preenche no telefone: uma tela por assunto, botões grandes, rascunho salvo sozinho, nada de excluir.
   A gravação é a MESMA do formulário do computador (mesmas regras) — aqui só muda a forma de preencher. */
(function(){'use strict';if(!window.COP)return;
const E=s=>String(s==null?'':s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const dt=v=>{if(!v)return '—';const m=String(v).replace('T',' ').match(/^(\d{4})-(\d{2})-(\d{2})[ ]?(\d{2}:\d{2})?/);return m?m[3]+'/'+m[2]+'/'+m[1]+(m[4]?' '+m[4]:''):v};
const loc=v=>v?String(v).replace(' ','T').slice(0,16):'';
let X=null;
const CSS=`#rc{position:fixed;inset:0;z-index:2147483000;background:var(--bg,#f5f7fb);color:var(--tx,#111);display:flex;flex-direction:column;font-size:16px}
#rc header{padding:14px 16px 10px;background:var(--card,#fff);border-bottom:1px solid var(--bd,#e3e7ee)}
#rc .rc-top{display:flex;justify-content:space-between;align-items:center;gap:12px}
#rc .rc-x{border:0;background:none;font-size:15px;color:var(--mut,#6b7280);padding:8px 0;min-height:44px}
#rc .rc-bar{display:flex;gap:6px;margin-top:8px}#rc .rc-bar i{flex:1;height:4px;border-radius:2px;background:var(--bd,#e3e7ee)}#rc .rc-bar i.on{background:var(--bd-focus,#0071e3)}
#rc h2{font-size:22px;margin:10px 0 0;font-weight:700}
#rc main{flex:1;overflow:auto;padding:16px;-webkit-overflow-scrolling:touch}
#rc label.rc-l{display:block;font-size:14px;font-weight:600;margin:16px 0 6px}
#rc input[type=text],#rc input[type=datetime-local],#rc textarea,#rc select{width:100%;font-size:16px;padding:13px 12px;border:1px solid var(--bd,#cfd6e0);border-radius:12px;background:var(--card,#fff);color:inherit;min-height:50px}
#rc textarea{min-height:130px;line-height:1.4}
#rc .rc-seg{display:flex;gap:8px}#rc .rc-seg button{flex:1;min-height:52px;border-radius:12px;border:1px solid var(--bd,#cfd6e0);background:var(--card,#fff);font-size:16px;color:inherit}
#rc .rc-seg button.on{background:var(--bd-focus,#0071e3);border-color:var(--bd-focus,#0071e3);color:#fff;font-weight:600}
#rc .rc-ro{background:var(--card,#fff);border:1px solid var(--bd,#e3e7ee);border-radius:12px;padding:12px 14px;margin-top:10px}
#rc .rc-ro small{display:block;color:var(--mut,#6b7280);font-size:13px}
#rc footer{display:flex;gap:10px;padding:12px 16px calc(12px + env(safe-area-inset-bottom));background:var(--card,#fff);border-top:1px solid var(--bd,#e3e7ee)}
#rc footer button{min-height:54px;border-radius:14px;font-size:17px;border:1px solid var(--bd,#cfd6e0);background:var(--card,#fff);color:inherit;padding:0 18px}
#rc footer .rc-go{flex:1;background:var(--bd-focus,#0071e3);border-color:var(--bd-focus,#0071e3);color:#fff;font-weight:600}
#rc .rc-err{color:#b42318;font-size:15px;margin-top:12px;font-weight:600}
#rc .rc-cam{display:flex;align-items:center;justify-content:center;gap:10px;min-height:64px;border:2px dashed var(--bd-focus,#0071e3);border-radius:14px;color:var(--bd-focus,#0071e3);font-weight:600;font-size:17px;background:var(--card,#fff)}
#rc .rc-ph{display:flex;gap:12px;align-items:flex-start;background:var(--card,#fff);border:1px solid var(--bd,#e3e7ee);border-radius:12px;padding:10px;margin-top:10px}
#rc .rc-ph img{width:72px;height:72px;object-fit:cover;border-radius:8px;flex:none;background:var(--bd,#e3e7ee)}
#rc .rc-ph a{font-size:13px;color:var(--mut,#6b7280);display:inline-block;padding:8px 0}
#rc .rc-sum div{padding:10px 0;border-bottom:1px solid var(--bd,#e3e7ee)}#rc .rc-sum small{display:block;color:var(--mut,#6b7280);font-size:13px}
#rc .rc-sum a{float:right;font-size:14px}`;
const PASSOS=['O atendimento','O que foi feito','Equipamentos','Fotos','Conferir e enviar'];
const chaveR=()=>'systaag_rel_rascunho_'+(X.r.card_id||'avulso');
const guarda=()=>{try{localStorage.setItem(chaveR(),JSON.stringify({v:X.v,fotos:X.fotos.map(f=>({id:f.id,filename:f.filename,description:f.description})),em:Date.now()}))}catch(e){}};
const seg=(k,ops)=>`<div class="rc-seg">${ops.map(o=>`<button type="button" class="${X.v[k]===o?'on':''}" onclick="COP.relCel.set('${k}','${o}',1)">${o}</button>`).join('')}</div>`;
const txt=(k,ph)=>`<input type="text" value="${E(X.v[k]||'')}" placeholder="${E(ph||'')}" oninput="COP.relCel.set('${k}',this.value)">`;
const area=(k,ph)=>`<textarea placeholder="${E(ph||'')}" oninput="COP.relCel.set('${k}',this.value)">${E(X.v[k]||'')}</textarea>`;
const L=t=>`<label class="rc-l">${t}</label>`;
function corpo(){const v=X.v,lk=X.o.linked;
  if(X.i===0)return (lk?`<div class="rc-ro"><small>O.S.</small>${E(v.os_title)}</div><div class="rc-ro"><small>Cliente</small>${E(v.client_name)}</div><div class="rc-ro"><small>Chegada e saída (do check-in e do check-out)</small>${dt(X.r.arrival_at)} até ${dt(X.r.departure_at)}</div>`
      :L('O.S.')+txt('os_title','Nome do atendimento')+L('Cliente')+txt('client_name')+L('Chegada')+`<input type="datetime-local" value="${E(v.arrival_at||'')}" onchange="COP.relCel.set('arrival_at',this.value)">`+L('Saída')+`<input type="datetime-local" value="${E(v.departure_at||'')}" onchange="COP.relCel.set('departure_at',this.value)">`)
    +L('Quem acompanhou no cliente')+txt('companion_name','Nome de quem recebeu a equipe');
  if(X.i===1)return L('Motivo do atendimento')+area('reason','O que o cliente pediu')+L('Serviços realizados')+area('services_performed','O que foi feito no local');
  if(X.i===2)return L('Limpeza do rack ou dos equipamentos')+seg('rack_cleaning',['Não','Sim'])
    +L('Retirou equipamento para assistência')+seg('equipment_removed',['Não','Sim'])+(v.equipment_removed==='Sim'?L('Qual equipamento foi retirado')+txt('equipment_removed_notes'):'')
    +L('Trocou ou instalou equipamento')+seg('equipment_changed',['Não','Sim'])+(v.equipment_changed==='Sim'?L('Qual equipamento foi trocado ou instalado')+txt('equipment_changed_notes'):'')
    +L('Sistema de câmeras')+seg('camera_system',['Não se aplica','Não','Sim'])
    +(X.o.rm?[['rm_nuc','Gerenciamento remoto: NUC'],['rm_nb','NoBreak'],['rm_rg','Régua gerenciável'],['rm_io','Interface I/O']].map(([k,l])=>L(l)+seg(k,['Não','Sim'])).join(''):'')
    +L('Precisa de novo agendamento')+seg('needs_return',['Não','Sim'])+(v.needs_return==='Sim'?L('O que ficou pendente')+area('pending_notes'):'');
  if(X.i===3)return `<label class="rc-cam"><i class="bi bi-camera"></i>Tirar ou escolher fotos<input type="file" accept="image/*" multiple style="display:none" onchange="COP.relCel.fotos(this.files);this.value=''"></label>`
    +`<div style="font-size:14px;color:var(--mut,#6b7280);margin-top:8px">${X.fotos.length?X.fotos.length+' foto(s). Escreva em cada uma o que ela mostra.':'Nenhuma foto ainda.'} Por enquanto ficam gravados o nome e a legenda de cada foto.</div>`
    +X.fotos.map((f,i)=>`<div class="rc-ph">${f.url?`<img src="${f.url}" alt="">`:`<img alt="">`}<div style="flex:1;min-width:0"><input type="text" value="${E(f.description||'')}" placeholder="O que a foto mostra" oninput="COP.relCel.leg(${i},this.value)"><a href="#" onclick="COP.relCel.tira(${i});return false">Tirar esta foto</a></div></div>`).join('');
  const lin=(t,val,i)=>`<div><a href="#" onclick="COP.relCel.ir(${i});return false">Alterar</a><small>${t}</small>${E(val||'—')}</div>`;
  return `<div class="rc-sum">${lin('O.S.',v.os_title,0)}${lin('Cliente',v.client_name,0)}${lin('Chegada e saída',lk?dt(X.r.arrival_at)+' até '+dt(X.r.departure_at):dt(v.arrival_at)+' até '+dt(v.departure_at),0)}${lin('Serviços realizados',v.services_performed,1)}${lin('Equipamentos','Retirada: '+v.equipment_removed+' · Troca ou instalação: '+v.equipment_changed+' · Novo agendamento: '+v.needs_return,2)}${lin('Fotos',X.fotos.length+' foto(s)',3)}</div>`}
function falta(){const v=X.v;if(X.i===0&&!X.o.linked){if(!String(v.os_title||'').trim())return 'Escreva a O.S.';if(!String(v.client_name||'').trim())return 'Escreva o cliente.';if(!v.arrival_at||!v.departure_at)return 'Informe a chegada e a saída.';if(v.departure_at<v.arrival_at)return 'A saída não pode ser antes da chegada.'}
  if(X.i===1&&!String(v.services_performed||'').trim())return 'Escreva os serviços realizados.';return ''}
function pinta(){let el=document.getElementById('rc');if(!el){el=document.createElement('div');el.id='rc';document.body.appendChild(el);if(!document.getElementById('rc-css')){const s=document.createElement('style');s.id='rc-css';s.textContent=CSS;document.head.appendChild(s)}}
  const ult=X.i===PASSOS.length-1;
  el.innerHTML=`<header><div class="rc-top"><span style="font-size:14px;color:var(--mut,#6b7280)">Relatório · ${X.i+1} de ${PASSOS.length}</span><button class="rc-x" onclick="COP.relCel.fecha()">Sair e continuar depois</button></div><div class="rc-bar">${PASSOS.map((_,j)=>`<i class="${j<=X.i?'on':''}"></i>`).join('')}</div><h2>${PASSOS[X.i]}</h2></header>
  <main>${corpo()}${X.erro?`<div class="rc-err">${E(X.erro)}</div>`:''}</main>
  <footer>${X.i?`<button onclick="COP.relCel.ir(${X.i-1})">Voltar</button>`:''}<button class="rc-go" onclick="COP.relCel.${ult?'envia()':'segue()'}">${ult?'Enviar relatório':'Continuar'}</button></footer>`;
  el.querySelector('main').scrollTop=0}
COP.relCel=function(r,o){const K=['os_title','call_type','client_name','address','assigned_team','responsible','service_type','system_type','reason','services_performed','needs_return','camera_system','recording_configuration','rack_cleaning','equipment_removed','equipment_removed_notes','equipment_changed','equipment_changed_notes','pending_notes','companion_name','contact_name','contact_company','contact_phone','contact_email'];
  const v={};K.forEach(k=>v[k]=r[k]==null?'':r[k]);v.arrival_at=loc(r.arrival_at);v.departure_at=loc(r.departure_at);if(o.rm){const m=r.rm||{};v.rm_nuc=m.nuc||'Não';v.rm_nb=m.nb||'Não';v.rm_rg=m.rg||'Não';v.rm_io=m.io||'Não'}
  X={r:r,o:o,v:v,i:0,fotos:[],erro:''};
  try{const d=JSON.parse(localStorage.getItem(chaveR())||'null');if(d&&d.v&&Date.now()-d.em<7*864e5){Object.assign(X.v,d.v);X.fotos=(d.fotos||[]).map(f=>({...f,url:''}))}}catch(e){}
  pinta()};
Object.assign(COP.relCel,{
  set(k,val,re){X.v[k]=val;X.erro='';guarda();if(re)pinta()},
  ir(i){X.i=i;X.erro='';pinta()},
  segue(){const e=falta();if(e){X.erro=e;pinta();return}X.i++;X.erro='';pinta()},
  fotos(fs){[...fs].forEach(f=>X.fotos.push({id:'ph_'+Math.random().toString(36).slice(2,8),filename:f.name,description:'',url:URL.createObjectURL(f)}));guarda();pinta()},
  leg(i,t){X.fotos[i].description=t;guarda()},
  tira(i){X.fotos.splice(i,1);guarda();pinta()},
  fecha(){guarda();const el=document.getElementById('rc');if(el)el.remove();if(window.toast)toast('Rascunho guardado neste aparelho')},
  envia(){X.r.photos=X.fotos.map(f=>({id:f.id,filename:f.filename,category:'Durante o serviço',description:f.description||''}));
    try{X.o.salvar(Object.assign({},X.v));if(typeof save==='function')save();try{localStorage.removeItem(chaveR())}catch(e){}
      const el=document.getElementById('rc');if(el)el.remove();if(window.toast)toast('Relatório enviado');if(typeof render==='function')render()}
    catch(e){X.erro=e&&e.message||'Não foi possível enviar.';pinta()}}});
})();
