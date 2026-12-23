/* =====================================================================================================
   v290 · REMUNERAÇÃO E COMISSÃO NA PESSOA (Bruno, 03–09/12/2026)
   As regras desenhadas com o Bruno no canvas “Regras de comissão — cadastro” entram no SYSTAAG:
   1 · Pessoas › RH › “Remuneração e comissão” (antes “Comissões & RT”): é ONDE SE DEFINE quanto cada pessoa ganha —
       status (Sócios › Gestores › Gerentes › Vendedores júnior/pleno/sênior), unidades (TAAG, Focal, Acústica, Pós-venda),
       % por frente (mão de obra × equipamentos; Pós-venda = contrato inteiro) sobre: todas as vendas da unidade,
       vendas próprias e vendas da equipe (direta / inteira / só abaixo), salário fixo (recebe o maior ou salário + comissão).
       Tudo começa vazio: nada é pré-determinado. Quem vê: dono/Financeiro (FS.isOwner) e Pessoas & Cultura.
   2 · O MOTOR (V123C.defaultParts) passa a ler SÓ essas regras (o motor antigo — % da venda sobre bruto/líquido,
       % do lucro da obra, % do lucro da empresa/EBITDA — foi aposentado). A base é a Margem TAAG de cada frente
       (M.margemFrente / v276). O % de equipe conta UMA vez por venda (nunca 1% + 1%). RT dos parceiros continua igual.
       Vendas já confirmadas guardam as participações delas — nada do passado muda.
   3 · Financeiro › Comissões › “Pessoas e regras”: só leitura das regras + a FORMA DE PAGAMENTO escolhida por pessoa
       (proporcional ao recebimento / à vista / mensal) + o Bônus do mês (decisão dos sócios com os gerentes, fora das regras).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v290)return;window.__v290=true;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object')return;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const num=x=>{const v=parseFloat(String(x==null?'':x).replace(',','.'));return isFinite(v)?v:NaN};
const pc=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2})+'%';
const RS=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const T0=()=>{try{return today()}catch(e){return new Date().toISOString().slice(0,10)}};
const UN={taag:'TAAG',focal:'Focal',acu:'Acústica',pv:'Pós-venda'};
const UNS=['taag','focal','acu','pv'];
const PARTES=u=>u==='pv'?[['toda','Contrato inteiro']]:[['serv','Mão de obra'],['equip','Equipamentos']];
const PARTE_TX={toda:'',serv:' · mão de obra',equip:' · equipamentos'};
const NIV={socio:['Sócios','Participação no lucro total das unidades de venda','#4b2fb0','#efeafd'],gestor:['Gestores','Participação parcial nos lucros das unidades','#1f5fbf','#e6effb'],gerente:['Gerentes','Comissão sobre as próprias vendas e as da equipe','#a35a10','#fdf0dc'],vend:['Vendedores','Comissão sobre as próprias vendas','#0a7d3c','#e4f4ea']};
const ORD=['socio','gestor','gerente','vend'];
const DEG={senior:'Vendedor sênior',pleno:'Vendedor pleno',junior:'Vendedor júnior'};
const DE={all:'em todas as vendas da unidade',own:'nas vendas próprias',team:'nas vendas da equipe direta',teamall:'nas vendas da equipe inteira',sub:'nas vendas das equipes abaixo'};
const REACH={team:'Só a equipe direta',teamall:'Equipe inteira (inclui gerentes abaixo e as equipes deles)',sub:'Só as equipes abaixo (indiretas)'};
const TEAMT=['team','teamall','sub'];
const MODOS={proporcional:'Proporcional ao que o cliente paga',avista:'À vista (na confirmação da venda)',mensal:'Mensal (N parcelas iguais)'};
const folha=()=>S.db.pessoas||[];
const normN=x=>String(x||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9]+/g,' ').trim();
/* quem é o consultor no cadastro único (Base › Pessoas): id, nome, nome completo ou 1º nome ÚNICO */
const pessoaDe=c=>{if(c==null||c==='')return null;if(typeof c==='object')c=c.id||c.nome||'';const P=folha();const byId=P.find(f=>f.id===c);if(byId)return byId;const n=normN(c);if(!n)return null;
  let ex=P.filter(f=>normN(f.nome)===n||normN(f.nomeCompleto)===n);if(ex.length===1)return ex[0];if(ex.length>1){const at=ex.filter(f=>!f.desligado);if(at.length===1)return at[0]}
  if(n.indexOf(' ')<0){const fw=P.filter(f=>!f.desligado&&normN(f.nome).split(' ')[0]===n);if(fw.length===1)return fw[0]}return null};
const porId=id=>folha().find(f=>f.id===id);
const nomeDe=id=>(porId(id)||{}).nome||'—';
const temRegra=f=>!!(f&&f.com_nivel);
const acesso=()=>{try{if(typeof FS==='object'&&FS.isOwner&&FS.isOwner())return true}catch(e){}try{const u=me();return /pessoas|cultura|\brh\b/i.test(((u&&u.setor)||'')+' '+((u&&u.grupos)||[]).join(' '))}catch(e){return false}};
const unKey=p=>{let u='';try{u=unidadeDaProposta(p)}catch(e){u=''}return u==='Focal'?'focal':u==='Acústica'?'acu':u==='Pós-venda'?'pv':'taag'};
/* cadeia de gestores acima de uma pessoa (sem laço) */
const acima=fid=>{const out=[],seen={};let c=porId(fid);while(c&&c.com_gestor&&!seen[c.com_gestor]){seen[c.com_gestor]=1;out.push(c.com_gestor);c=porId(c.com_gestor)}return out};
const nivelLb=f=>f.com_nivel==='vend'?(DEG[f.com_degrau]||'Vendedor'):(NIV[f.com_nivel]||[''])[0].replace(/s$/,'').replace(/Gestore$/,'Gestor').replace(/Gerente$/,'Gerente');
const regraTx=r=>`${pc(r.pct)} da margem ${UN[r.un]||r.un}${PARTE_TX[r.parte||'toda']} ${DE[r.de]||''}`;
const unsDe=f=>UNS.filter(u=>(f.com_regras||[]).some(r=>r.un===u)).map(u=>UN[u]).join(' · ');
/* v327: o valor do salário mora no cofre (v327-cofre.js); aqui só aparece com o cofre aberto */
const salDe=f=>window.COFRE?COFRE.val(f.id):+((f.com_sal||{}).valor)||0;
const salTx=f=>!f.com_sal?'salário ainda não informado':!f.com_sal.tem?'Sem salário fixo':'Salário fixo'+(salDe(f)>0?' '+RS(salDe(f)):f.com_sal.cofre?' (guardado)':'')+(f.com_sal.modo==='maior'?' · recebe o maior (salário ou comissão)':f.com_sal.modo==='soma'?' · salário + comissão':'');

/* ───────────────────────── 2 · o motor ───────────────────────── */
const MF_=()=>window.MF;
function margens(p){const mf=MF_();const b=k=>{try{return +mf.base(p,k)||0}catch(e){return 0}};return {s:b('margem_servico'),e:b('margem_equip'),t:b('margem_total')}}
/* % por frente que cada pessoa ganha numa proposta: {fid:{serv,equip,toda,det:[...]}} — equipe conta uma vez por venda */
function pctsDa(p){const key=unKey(p);const sellers=[];
  (p.consultores||[]).forEach(c=>{const f=pessoaDe(c);if(f&&!sellers.includes(f))sellers.push(f)});
  const split=(p.fin&&p.fin.split)||{};
  const share=f=>{const k=(p.consultores||[]).find(c=>pessoaDe(c)===f);return (k!=null&&split[k]!=null)?(+split[k]||0)/100:1/Math.max(1,sellers.length)};
  const out={};
  folha().forEach(f=>{const rs=(f.com_regras||[]).filter(r=>r.un===key&&+r.pct>0);if(!rs.length)return;
    (key==='pv'?['toda']:['serv','equip']).forEach(pt=>{const R=rs.filter(r=>(r.parte||'toda')===pt);let v=0;const det=[];
      R.filter(r=>r.de==='all').forEach(r=>{v+=+r.pct;det.push(pc(r.pct)+' '+DE.all)});
      if(sellers.includes(f))R.filter(r=>r.de==='own').forEach(r=>{const x=+r.pct*share(f);v+=x;det.push(pc(x)+' '+DE.own)});
      sellers.forEach(sv=>{if(sv===f)return;const a=acima(sv.id);let best=null;R.filter(r=>TEAMT.includes(r.de)).forEach(r=>{const ok=(r.de==='team'&&a[0]===f.id)||(r.de==='sub'&&a.indexOf(f.id)>0)||(r.de==='teamall'&&a.indexOf(f.id)>=0);if(ok&&(!best||+r.pct>+best.pct))best=r});
        if(best){const x=+best.pct*share(sv);v+=x;det.push(pc(x)+' '+DE[best.de]+' ('+sv.nome+')')}});
      if(v>0){const o=out[f.id]=out[f.id]||{f,serv:0,equip:0,toda:0,det:[]};o[pt]+=v;det.forEach(d=>o.det.push((pt==='toda'?'':(pt==='serv'?'mão de obra: ':'equipamentos: '))+d))}})});
  return {out,sellers,key}}
/* participações novas: UMA por pessoa (o motor v123 acha os títulos pelo nome), na base Margem TAAG total, com o % efetivo
   que dá exatamente mão de obra × % + equipamentos × %; o detalhe por frente fica guardado na participação */
function partsNovas(p){const {out,sellers,key}=pctsDa(p);const m=margens(p);const res=[];
  Object.values(out).forEach(o=>{let valor,pct;
    if(key==='pv'){pct=o.toda;valor=m.t*pct/100}else{valor=m.s*o.serv/100+m.e*o.equip/100;pct=m.t>0?valor/m.t*100:0}
    if(!(pct>0))return;
    res.push({nome:o.f.nome,pessoa_id:o.f.id||null,papel:sellers.includes(o.f)?'consultor':(o.f.com_nivel==='socio'?'socio':'equipe'),pct:Math.round(pct*10000)/10000,base:'margem_total',origem:'regra',regra_v290:true,pct_serv:o.serv,pct_equip:o.equip,pct_contrato:o.toda,detalhe:o.det.join(' · ')})});
  return res}
window.V290={pctsDa,partsNovas,margens,pessoaDe};
function ligaMotor(){const C=window.V123C;if(!C||typeof C.defaultParts!=='function'||C.defaultParts.__v290)return !!(C&&C.defaultParts&&C.defaultParts.__v290);
  const _dp=C.defaultParts;C.defaultParts=function(p){let rt=[];try{rt=_dp.apply(this,arguments).filter(x=>x.papel==='rt')}catch(e){}let n=[];try{n=partsNovas(p)}catch(e){console.warn('v290 parts',e)}
    n.forEach(x=>{try{const c=C.cfg(p,x);x.modo=c.modo;x.meses=c.meses;x.primeiro=c.primeiro}catch(e){}});return n.concat(rt)};C.defaultParts.__v290=1;
  const _mp=C.modoPadrao;C.modoPadrao=function(x){if(x&&x.papel!=='rt'){const f=folha().find(f=>f.nome===x.nome);if(f&&f.com_pag&&MODOS[f.com_pag.modo])return {modo:f.com_pag.modo,meses:Math.max(1,+f.com_pag.meses||3)}}return _mp.apply(this,arguments)};
  /* motor antigo aposentado: lucro da obra e lucro da empresa não distribuem mais nada */
  try{if(typeof FN20==='object')FN20.participantesObra=()=>[]}catch(e){}
  return true}
if(!ligaMotor())setTimeout(ligaMotor,0);

/* ───────────────────────── 1 · a escada (Pessoas › RH) ───────────────────────── */
const W0=()=>({step:1,fid:'',nivel:'',degrau:'',unidades:[],equipe:null,membros:[],eDe:'team',gestor:'',pcts:{},sal:null,salValor:'',salModo:'',err:''});
let W=null;let TESTE={pid:'',quem:''};
const STEPS=7;
const val=(u,pt,f)=>(((W.pcts[u]||{})[pt]||{})[f])||'';
function wRegras(){const rs=[];W.unidades.forEach(u=>PARTES(u).forEach(([pt])=>{['all','own'].concat(W.equipe?['team']:[]).forEach(f=>{const v=num(val(u,pt,f));if(v>0)rs.push({un:u,parte:pt,pct:v,de:f==='team'?W.eDe:f})})}));return rs}
function abrirDe(f){W=W0();if(!f)return;W.fid=f.id;W.nivel=f.com_nivel||'';W.degrau=f.com_degrau||'';W.gestor=f.com_gestor||'';
  const rs=f.com_regras||[];W.unidades=UNS.filter(u=>rs.some(r=>r.un===u));
  const team=rs.filter(r=>TEAMT.includes(r.de));W.equipe=team.length?true:(folha().some(x=>x.com_gestor===f.id)?true:false);if(team[0])W.eDe=team[0].de;
  W.membros=folha().filter(x=>x.com_gestor===f.id).map(x=>x.id);
  rs.forEach(r=>{const fld=TEAMT.includes(r.de)?'team':r.de;const pu=W.pcts[r.un]=W.pcts[r.un]||{};const pp=pu[r.parte||'toda']=pu[r.parte||'toda']||{};pp[fld]=String(r.pct)});
  W.sal=f.com_sal?!!f.com_sal.tem:(f.com_nivel?'?':null);W.salValor=salDe(f)>0?String(salDe(f)):'';W.salModo=(f.com_sal&&f.com_sal.modo)||''}
const rr=()=>{try{render()}catch(e){}};
let RM=null,SR=false;
const H=window.V290H={
  novo(){W=W0();rr()},editar(id){abrirDe(porId(id));rr()},fechar(){W=null;rr()},
  set(k,v){W[k]=v;W.err='';if(k==='nivel'){W.degrau=v==='vend'?W.degrau:'';}rr()},
  tog(k,v){const a=W[k];const i=a.indexOf(v);if(i>=0)a.splice(i,1);else a.push(v);W.err='';rr()},
  pct(u,pt,f,v){const pu=W.pcts[u]=W.pcts[u]||{};const pp=pu[pt]=pu[pt]||{};pp[f]=v;W.err=''},
  voltar(){W.step=W.step===3&&W.nivel!=='vend'?1:Math.max(1,W.step-1);W.err='';rr()},
  avancar(){const e=valida();if(e){W.err=e;rr();return}if(W.step===STEPS){try{run(()=>A.v290salvar(),'Regras salvas')}catch(err){W.err=err.message;rr()}return}W.step=W.step===1&&W.nivel!=='vend'?3:W.step+1;rr()},
  teste(k,v){TESTE[k]=v;rr()},
  rem(id){RM=id||null;rr()},
  sr(){SR=!SR;rr()},
  w:()=>W,t:()=>TESTE};
function valida(){const f=porId(W.fid);const rs=wRegras();
  if(W.step===1&&(!f||!W.nivel))return 'Escolha a pessoa e o status';
  if(W.step===2&&!W.degrau)return 'Escolha o degrau';
  if(W.step===3&&!W.unidades.length)return 'Marque pelo menos uma unidade';
  if(W.step===4&&W.equipe===null)return 'Responda sim ou não';
  if(W.step===4&&W.equipe&&!W.membros.length)return 'Marque quem faz parte da equipe';
  if(W.step===4&&W.equipe&&!W.unidades.some(u=>PARTES(u).some(([pt])=>num(val(u,pt,'team'))>0)))return 'Digite o % que a pessoa ganha nas vendas da equipe';
  if(W.step===4&&W.gestor&&(W.gestor===W.fid||acima(W.gestor).includes(W.fid)))return 'O gestor escolhido está abaixo desta pessoa';
  if(W.step===5&&!rs.length)return 'Preencha pelo menos um %';
  if(W.step===6&&W.sal===null)return 'Responda sim ou não';
  if(W.step===6&&W.sal===true&&!(num(W.salValor)>0)&&!(f&&window.COFRE&&!COFRE.aberto()&&COFRE.tem(f.id)))return 'Digite o valor do salário fixo';if(W.step===6&&W.sal===true&&num(W.salValor)>0&&window.COFRE&&!COFRE.aberto())return 'Para guardar o salário, abra o RH com a senha e volte aqui';
  if(W.step===6&&W.sal===true&&!W.salModo)return 'Escolha como a comissão entra no mês';
  return ''}
if(typeof A==='object')Object.assign(A,{
  v290salvar(){if(!acesso())throw new Error('Só Pessoas & Cultura e a gestão definem remuneração.');const f=porId(W.fid);if(!f)throw new Error('Pessoa não encontrada.');
    const antes=JSON.stringify({n:f.com_nivel,r:f.com_regras,s:f.com_sal,g:f.com_gestor});
    f.com_nivel=W.nivel;f.com_degrau=W.nivel==='vend'?W.degrau:'';f.com_gestor=W.gestor||'';
    f.com_regras=wRegras().map(r=>({id:(typeof uid==='function'?uid('cr'):'cr'+Math.random().toString(36).slice(2,8)),...r}));
    /* v336: “Ainda não sei” não grava nada sobre salário — nem “sem salário” */
    if(W.sal!=='?'){const v=W.sal?num(W.salValor):0,cf=window.COFRE&&!COFRE.treino;f.com_sal={tem:!!W.sal,modo:W.sal?W.salModo:'',valor:cf?0:(v||0)};if(cf&&W.sal)f.com_sal.cofre=true;if(cf&&!W.sal)COFRE.tira(f.id);if(cf&&v>0)COFRE.guarda(f.id,v).then(()=>save(),e=>{try{toast(e.message,true)}catch(x){}})}
    folha().forEach(x=>{if(x.id===f.id)return;if(W.equipe&&W.membros.includes(x.id))x.com_gestor=f.id;else if(x.com_gestor===f.id&&!(W.equipe&&W.membros.includes(x.id)))x.com_gestor=''});
    try{log('pessoas',f.id,'remuneração e comissão',antes,JSON.stringify({n:f.com_nivel,r:f.com_regras,s:f.com_sal,g:f.com_gestor}))}catch(e){}
    W=null},
  v290limpar(id){if(!acesso())throw new Error('Só Pessoas & Cultura e a gestão definem remuneração.');const f=porId(id);if(!f)return;f.com_nivel='';f.com_degrau='';f.com_regras=[];f.com_sal=null;folha().forEach(x=>{if(x.com_gestor===f.id)x.com_gestor=''});try{log('pessoas',f.id,'remuneração e comissão removida',null,'')}catch(e){}},
  v290modo(id,k,v){if(!(typeof FS==='object'&&FS.isOwner&&FS.isOwner()))throw new Error('Só o Financeiro escolhe a forma de pagamento.');const f=porId(id);if(!f)return;f.com_pag=f.com_pag||{modo:'proporcional',meses:3};if(k==='modo'&&!MODOS[v])throw new Error('Forma inválida.');f.com_pag[k]=k==='meses'?Math.max(1,Math.min(60,Math.round(+v)||1)):v;try{log('pessoas',f.id,'forma de pagamento da comissão',null,k+'='+v)}catch(e){}},
  v290bonus(){if(!(typeof FS==='object'&&FS.isOwner&&FS.isOwner()))throw new Error('Só o Financeiro lança o bônus.');const g=id=>(document.getElementById(id)||{}).value||'';
    const f=porId(g('v290b_p'));const v=num(g('v290b_v'));const mes=g('v290b_m');const motivo=g('v290b_mot').trim();const por=g('v290b_por').trim();
    if(!f)throw new Error('Escolha a pessoa.');if(!(v>0))throw new Error('Digite o valor do bônus.');if(!/^\d{2}\/\d{4}$/.test(mes))throw new Error('Mês no formato mm/aaaa.');
    const [mm,yy]=mes.split('/');const fim=new Date(+yy,+mm,0);const venc=yy+'-'+mm+'-'+String(fim.getDate()).padStart(2,'0');
    S.db.com_bonus=S.db.com_bonus||[];const b={id:uid('bn'),pessoa_id:f.id,pessoa:f.nome,mes,valor:Math.round(v*100)/100,motivo:motivo||'Bônus do mês',por,em:T0()};S.db.com_bonus.push(b);
    put('lancamentos',{id:uid('l'),tipo:'pagar',origem:'bonus',origem_id:b.id,valor:b.valor,vencimento:venc,pago_em:null,categoria:'Comissão / RT',sub:'bonus',papel:'bonus',pessoa:f.nome,pessoa_id:f.id,quem:f.nome+' · bônus do mês',parcela:'bônus '+mes+(motivo?' · '+motivo:''),gerado_em:T0()},'bônus do mês · '+f.nome)}});

/* blocos de tela */
const chip=(t,c,bg)=>`<span style="font-size:12px;font-weight:600;padding:3px 9px;border-radius:12px;background:${bg};color:${c};white-space:nowrap">${E(t)}</span>`;
const pill=on=>`border:${on?'2px solid #1d1d1f;background:#f5f5f7':'1px solid #d2d2d7;background:#fff'};border-radius:12px;padding:10px 16px;font-size:14px;color:#1d1d1f`;
const yn=(k,on)=>[['Sim',true],['Não',false]].map(([l,v])=>`<button type="button" style="${pill(on===v)}" onclick="V290H.set('${k}',${v})">${l}</button>`).join(' ');
const inp=(oninput,v,ph,w,al)=>`<input type="number" min="0" max="100" step="0.01" class="form-control form-control-sm" aria-label="${E(al||'%')}" style="${w?'width:'+w:''}" value="${E(v)}" placeholder="${ph||'%'}" oninput="${oninput}">`;
function passo(){const f=porId(W.fid);const nm=f?f.nome:'A pessoa';const nv=W.nivel?NIV[W.nivel]:null;
  if(W.step===1){const opts=folha().filter(x=>!x.desligado).slice().sort((a,b)=>a.nome.localeCompare(b.nome)).map(x=>`<option value="${E(x.id)}" ${x.id===W.fid?'selected':''}>${E(x.nome)}${temRegra(x)?' · já tem regra':''}</option>`).join('');
    return `<h5 class="mb-3">Quem e qual o status?</h5><label class="sub">Pessoa <span style="font-size:11px">(o cadastro único de Base › Pessoas)</span></label><select id="v290_fid" aria-label="Pessoa" class="form-select mb-3" style="max-width:380px" onchange="V290H.set('fid',this.value)"><option value="">Escolha…</option>${opts}</select>
    <div class="row g-2">${ORD.map((n,i)=>`<div class="col-6 col-lg-3"><button type="button" onclick="V290H.set('nivel','${__J(n)}')" style="width:100%;height:100%;text-align:left;border-radius:14px;padding:14px;background:${NIV[n][3]};color:${NIV[n][2]};border:2.5px solid ${W.nivel===n?NIV[n][2]:'transparent'}"><div style="font-size:11px;opacity:.8">Status ${i+1}${i===0?' · o mais alto':''}</div><div style="font-size:17px;font-weight:700">${NIV[n][0]}</div><div style="font-size:12.5px;line-height:1.35">${NIV[n][1]}</div></button></div>`).join('')}</div>`}
  if(W.step===2)return `<h5 class="mb-3">Qual degrau dentro de Vendedores?</h5><div class="d-flex flex-wrap gap-2">${Object.entries(DEG).map(([k,l])=>`<button type="button" style="${pill(W.degrau===k)}" onclick="V290H.set('degrau','${k}')">${l}</button>`).join('')}</div><div class="sub mt-2">O degrau é só a posição. Os percentuais vêm depois, em branco.</div>`;
  if(W.step===3)return `<h5 class="mb-1">Em quais unidades ${E(nm)} participa?</h5><div class="sub mb-3">Só as unidades marcadas geram ganho.</div><div class="row g-2">${UNS.map(u=>{const on=W.unidades.includes(u);return `<div class="col-6 col-lg-3"><button type="button" onclick="V290H.tog('unidades','${u}')" style="width:100%;text-align:left;border-radius:14px;padding:16px;${on?'border:2px solid #1d1d1f;background:#1d1d1f;color:#fff':'border:1px solid #d2d2d7;background:#fff;color:#1d1d1f'}"><div style="font-size:17px;font-weight:700">${UN[u]}</div><div style="font-size:12.5px">${on?'Marcada':'Toque para marcar'}</div></button></div>`}).join('')}</div>`;
  if(W.step===4){const exP=(()=>{for(const u of W.unidades)for(const [pt] of PARTES(u)){const v=num(val(u,pt,'team'));if(v>0)return v}return 1})();const m1=(W.membros.map(nomeDe)[0])||'alguém da equipe';
    const cands=folha().filter(x=>!x.desligado&&x.id!==W.fid&&!acima(W.fid).includes(x.id));
    return `<h5 class="mb-1">${E(nm)} tem uma equipe?</h5><div class="sub mb-3">Um gerente pode ter outros gerentes abaixo dele. O ganho de equipe sai da margem da própria unidade (TAAG, Focal, Acústica ou Pós-venda).</div><div class="d-flex gap-2">${yn('equipe',W.equipe)}</div>
    ${W.equipe?`<div class="sub mt-3 mb-1">Quem faz parte da equipe? (toque para marcar)</div><div class="d-flex flex-wrap gap-2">${cands.map(x=>{const on=W.membros.includes(x.id);return `<button type="button" onclick="V290H.tog('membros','${E(x.id)}')" style="border-radius:20px;padding:6px 13px;font-size:13px;${on?'border:2px solid #0a7d3c;background:#e4f4ea':'border:1px solid #d2d2d7;background:#fff'}">${E(x.nome)}</button>`}).join('')}</div>
    <label class="sub mt-3">Até onde vai a equipe?</label><select aria-label="Até onde vai a equipe" class="form-select form-select-sm" style="max-width:460px" onchange="V290H.set('eDe',this.value)">${Object.entries(REACH).map(([k,l])=>`<option value="${__H(k)}" ${W.eDe===k?'selected':''}>${__H(l)}</option>`).join('')}</select>
    <div class="card p-3 mt-3" style="background:#f5f5f7;border:0"><b class="mb-1">Como funciona (exemplo com margem de R$ 1.000,00 e ${pc(exP)} de equipe)</b>
     <div style="font-size:13.5px;border-top:1px solid #e5e5ea;padding:6px 0">① ${E(m1)} (da equipe de ${E(nm)}) vende → ${E(nm)} ganha ${pc(exP)} = ${RS(10*exP)}. Uma vez só.</div>
     <div style="font-size:13.5px;border-top:1px solid #e5e5ea;padding:6px 0">② Alguém da equipe de ${E(m1)} vende → ${E(m1)} ganha o % de equipe dela(e). ${E(nm)} ${W.eDe==='team'?'não ganha nada (só equipe direta).':'ganha '+pc(exP)+' = '+RS(10*exP)+', uma vez só.'}</div>
     <div style="font-size:13.5px;border-top:1px solid #e5e5ea;padding:6px 0">③ O % de “todas as vendas da unidade” (sócio) é outra coisa: soma por ser sócio(a), não por ter equipe.</div>
     <div style="font-size:13.5px;font-weight:700;color:#0a7d3c;margin-top:4px">Cada venda paga o % de equipe uma vez só. Nunca 1% + 1% na mesma venda.</div></div>
    <div class="mt-3" style="font-weight:600">Quanto ${E(nm)} ganha quando a equipe vende?</div><div class="sub mb-2">% sobre a margem de cada venda da equipe.</div>
    <div class="row g-2">${W.unidades.map(u=>`<div class="col-md-6"><div class="card p-2"><b>${UN[u]}</b><div class="d-flex gap-2 mt-1">${PARTES(u).map(([pt,l])=>`<label class="sub" style="flex:1">${l} (%)${inp(`V290H.pct('${u}','${pt}','team',this.value)`,val(u,pt,'team'),'','',UN[u]+' · '+l+' · vendas da equipe (%)')}</label>`).join('')}</div></div></div>`).join('')}</div>`:''}
    <label class="sub mt-3">E quem é o gestor de ${E(nm)}?</label><select aria-label="Gestor" class="form-select form-select-sm" style="max-width:320px" onchange="V290H.set('gestor',this.value)"><option value="">Ninguém acima</option>${folha().filter(x=>!x.desligado&&x.id!==W.fid).map(x=>`<option value="${E(x.id)}" ${W.gestor===x.id?'selected':''}>${E(x.nome)}</option>`).join('')}</select>`}
  if(W.step===5)return `<h5 class="mb-1">Quanto ${E(nm)} ganha em cada unidade?</h5><div class="sub mb-3">Todas as vendas da unidade = qualquer pessoa que vender. Vendas próprias = só quando ${E(nm)} vende. A equipe já foi definida no passo anterior. Deixe em branco o que não se aplica.</div>
    ${W.unidades.map(u=>`<div class="card p-3 mb-2"><b class="mb-2">${UN[u]}</b><div class="tblwrap"><table class="tbl" style="font-size:13px"><thead><tr><th></th><th>Todas as vendas da unidade (%)</th><th>Vendas próprias (%)</th></tr></thead><tbody>${PARTES(u).map(([pt,l])=>`<tr><td><b>${l}</b></td><td>${inp(`V290H.pct('${u}','${pt}','all',this.value)`,val(u,pt,'all'),'','',UN[u]+' · '+l+' · todas as vendas da unidade (%)')}</td><td>${inp(`V290H.pct('${u}','${pt}','own',this.value)`,val(u,pt,'own'),'','',UN[u]+' · '+l+' · vendas próprias (%)')}</td></tr>`).join('')}</tbody></table></div></div>`).join('')}`;
  if(W.step===6)return `<h5 class="mb-3">Tem salário fixo?</h5><div class="d-flex gap-2">${yn('sal',W.sal)} <button type="button" style="${pill(W.sal==='?')}" onclick="V290H.set('sal','?')">Ainda não sei</button></div>${W.sal===true?`<label class="sub mt-3">Salário fixo mensal (R$)</label><input type="number" min="0" step="1" aria-label="Salário fixo mensal (R$)" class="form-control form-control-sm" style="max-width:220px" value="${E(W.salValor)}" oninput="W_set('salValor',this.value)">
    <div class="sub mt-3 mb-1">Como a comissão entra no mês?</div><div class="d-flex flex-wrap gap-2">${[['maior','Recebe o maior','No fim do mês compara: se a comissão passar do salário fixo, recebe a comissão; senão, o salário.'],['soma','Salário + comissão','Recebe o salário fixo e mais a comissão do mês.']].map(([k,l,d])=>`<button type="button" style="${pill(W.salModo===k)};text-align:left;max-width:320px" onclick="V290H.set('salModo','${k}')"><b>${l}</b><div class="sub" style="font-size:12.5px">${d}</div></button>`).join('')}</div>`:''}
    <div class="card p-3 mt-3" style="background:#f5f5f7;border:0;font-size:13.5px">Bônus por meta não é regra: sócios e gerentes decidem no fim do mês e o Financeiro lança em Financeiro › Comissões › Bônus do mês.</div>`;
  /* 7 · revisar */
  const rs=wRegras();const cel=(u,pt,fl)=>{const v=num(val(u,pt,fl));return v>0?pc(v):'—'};
  const linhas=[];W.unidades.forEach(u=>PARTES(u).forEach(([pt,l])=>{if(['all','own','team'].some(fl=>num(val(u,pt,fl))>0))linhas.push(`<tr><td><b>${UN[u]}</b></td><td>${l}</td><td>${cel(u,pt,'all')}</td><td>${cel(u,pt,'own')}</td><td>${W.equipe?cel(u,pt,'team'):'—'}</td></tr>`)}));
  return `<h5 class="mb-2">Revisar ${E(nm)}</h5><div class="d-flex flex-wrap gap-2 mb-3">${nv?chip(nv[0]+(W.nivel==='vend'?' › '+(DEG[W.degrau]||''):''),nv[2],nv[3]):''}${chip(W.sal==='?'?'Salário: ainda não informado':W.sal?('Salário fixo '+(num(W.salValor)>0?RS(num(W.salValor)):'')+(W.salModo==='maior'?' · recebe o maior':' · salário + comissão')):'Sem salário fixo','#3a3a3c','#f2f2f7')}${chip('Gestor: '+(W.gestor?nomeDe(W.gestor):'ninguém acima')+(W.membros.length?' · Equipe: '+W.membros.map(nomeDe).join(', '):''),'#3a3a3c','#f2f2f7')}</div>
   <div class="tblwrap"><table class="tbl" style="font-size:13.5px"><thead><tr><th>Unidade</th><th>Frente</th><th>Todas as vendas da unidade</th><th>Vendas próprias</th><th>Vendas da equipe${W.equipe?' ('+(REACH[W.eDe]||'').split(' (')[0].toLowerCase()+')':''}</th></tr></thead><tbody>${linhas.join('')||'<tr><td colspan="5" class="sub">Nenhum % preenchido.</td></tr>'}</tbody></table></div>
   <div class="sub mt-2">${rs.length} regra(s). Ao salvar, valem para as vendas que ainda não foram confirmadas; vendas já confirmadas guardam as participações delas.</div>`}
window.W_set=(k,v)=>{if(W){W[k]=v;W.err=''}};
function escada(){return `<div id="v290w" class="card p-3 mb-3" style="max-width:920px"><div class="d-flex gap-1 mb-3" aria-hidden="true">${Array.from({length:STEPS},(_,i)=>`<div style="flex:1;height:5px;border-radius:3px;background:${i<W.step?'#1d1d1f':'#e5e5ea'}"></div>`).join('')}</div><div class="sub mb-1">Passo ${W.step} de ${STEPS}</div>${passo()}
  ${W.err?`<div style="color:#c0392b;font-size:13px;margin-top:10px">${E(W.err)}</div>`:''}
  <div class="d-flex justify-content-between mt-3"><div class="d-flex gap-2"><button type="button" class="btn-soft" onclick="V290H.voltar()">Voltar</button><button type="button" class="btn-soft" onclick="V290H.fechar()">Cancelar</button></div><button type="button" id="v290_av" class="btn btn-dark" onclick="V290H.avancar()">${W.step===STEPS?'Salvar regras':'Continuar'}</button></div></div>`}
function cartaoPessoa(f){const nv=NIV[f.com_nivel]||['','','#3a3a3c','#f2f2f7'];const eq=folha().filter(x=>x.com_gestor===f.id).map(x=>x.nome);
  return `<div class="card p-3 mb-2"><div class="d-flex flex-wrap justify-content-between gap-2"><div><b style="font-size:15px">${E(f.nome)}</b> ${chip(nivelLb(f),nv[2],nv[3])}<div class="sub">${E(unsDe(f)||'sem unidade')} · ${E(salTx(f))}${f.com_gestor?' · gestor: '+E(nomeDe(f.com_gestor)):''}${eq.length?' · equipe: '+E(eq.join(', ')):''}</div></div>
  <div class="d-flex gap-2 align-items-start"><button type="button" class="btn-soft" onclick="V290H.editar('${E(f.id)}')">Editar</button>${RM===f.id?`<span class="sub" style="font-size:12.5px;align-self:center">Remover as regras de ${E(f.nome)}?</span><button type="button" class="btn-soft" style="color:#c0392b;font-weight:600" onclick="V290H.rem(null);run(()=>A.v290limpar('${E(f.id)}'),'Regras removidas')">Sim, remover</button><button type="button" class="btn-soft" onclick="V290H.rem(null)">Não</button>`:`<button type="button" class="btn-soft" onclick="V290H.rem('${E(f.id)}')">Remover regras</button>`}</div></div>
  <div class="mt-1">${(f.com_regras||[]).map(r=>`<div style="font-size:13px;padding:4px 0;border-top:1px solid #f0f0f3"><b style="color:#b4691a">${pc(r.pct)}</b> da margem ${UN[r.un]}${PARTE_TX[r.parte||'toda']} <span class="sub">${DE[r.de]}</span></div>`).join('')||'<div class="sub">Sem %.</div>'}</div></div>`}
const cliNome=x=>{const t=f=>{try{return f()||''}catch(e){return ''}};return t(()=>x.cliente_nome)||t(()=>get('clientes',x.cliente_id).nome)||t(()=>get('clientes',get('obras',x.obra_id).cliente_id).nome)||t(()=>get('clientes',get('negociacoes',x.negociacao_id).cliente_id).nome)||t(()=>typeof cliente==='function'?cliente(x.id):'')||t(()=>x.nome)||'sem cliente'};
function teste(){const props=(S.db.propostas||[]).filter(p=>p&&p.numero).slice().sort((a,b)=>String(b.data||b.criado_em||'').localeCompare(String(a.data||a.criado_em||'')));/* 10/12/2026 (auditoria, camada 14): oferece TODAS as propostas, não só as 200 mais recentes */
  const p=TESTE.pid?(S.db.propostas||[]).find(x=>x.id===TESTE.pid):null;let corpo='<div class="sub">Escolha uma proposta para ver quem ganha o quê, com as regras de hoje.</div>';
  if(p){const m=margens(p);const ps=partsNovas(p);const key=unKey(p);let tot=0;const rows=ps.map(x=>{const v=key==='pv'?m.t*x.pct_contrato/100:m.s*x.pct_serv/100+m.e*x.pct_equip/100;const c=Math.round(v*100);tot+=c;return `<tr><td><b>${E(x.nome)}</b><div class="sub" style="font-size:11.5px">${E(x.detalhe)}</div></td><td class="text-end">${key==='pv'?'—':(x.pct_serv?pc(x.pct_serv)+' = '+RS(m.s*x.pct_serv/100):'—')}</td><td class="text-end">${key==='pv'?'—':(x.pct_equip?pc(x.pct_equip)+' = '+RS(m.e*x.pct_equip/100):'—')}</td><td class="text-end"><b>${RS(c/100)}</b></td></tr>`});
    const mt=Math.round(m.t*100);
    corpo=`<div class="tblwrap"><table class="tbl" style="font-size:13px"><thead><tr><th></th><th class="text-end">MÃO DE OBRA</th><th class="text-end">EQUIPAMENTOS</th><th class="text-end">TOTAL</th></tr></thead><tbody><tr><td>Margem ${UN[key]} da proposta</td><td class="text-end">${key==='pv'?'—':RS(m.s)}</td><td class="text-end">${key==='pv'?'—':RS(m.e)}</td><td class="text-end">${RS(m.t)}</td></tr>${rows.join('')||'<tr><td colspan="4" class="sub">Ninguém tem regra que valha para esta venda.</td></tr>'}</tbody></table></div>
    <div class="card p-2 mt-2" style="background:#f5f5f7;border:0;font-size:13.5px">${RS(mt/100)} de margem = ${RS(tot/100)} em comissões + ${RS((mt-tot)/100)} que fica com a unidade ${UN[key]}</div>`}
  return `<div class="card p-3 mb-3"><b>Testar numa proposta</b><div class="sub mb-2">Usa a margem por frente da própria proposta (a mesma da tela da proposta). Só mostra — não grava nada.</div><select id="v290_teste" aria-label="Proposta para testar" class="form-select form-select-sm mb-2" style="max-width:520px" onchange="V290H.teste('pid',this.value)"><option value="">Escolha a proposta…</option>${props.map(x=>`<option value="${E(x.id)}" ${x.id===TESTE.pid?'selected':''}>${E(x.numero)} · ${E(cliNome(x))} · ${E(unidadeDaProposta?unidadeDaProposta(x):'')}</option>`).join('')}</select>${corpo}</div>`}
function telaRegras(){if(!acesso())return `<div class="card p-3"><b>Remuneração e comissão</b><div class="sub">Visível só para Pessoas & Cultura e a gestão.</div></div>`;
  if(W)return escada();
  const com=folha().filter(temRegra);const sem=folha().filter(x=>!temRegra(x)&&!x.desligado);
  return `<div class="card p-3 mb-3" style="border-left:4px solid #0d6efd"><div class="d-flex flex-wrap justify-content-between align-items-center gap-2"><div><b>Quanto cada pessoa ganha</b><div class="sub">Status → unidades → percentuais. Tudo sobre a margem de cada venda (mão de obra × equipamentos). Nada vem preenchido. O Financeiro escolhe como pagar cada pessoa (Financeiro › Comissões).</div></div><button type="button" id="v290_novo" class="btn btn-dark" onclick="V290H.novo()">Configurar uma pessoa</button></div></div>
   <div class="row g-2 mb-3">${ORD.map((n,i)=>{const q=com.filter(f=>f.com_nivel===n).length;return `<div class="col-6 col-lg-3"><div style="border-radius:14px;padding:12px 14px;background:${NIV[n][3]};color:${NIV[n][2]};height:100%"><div style="font-size:11px;font-weight:700;letter-spacing:.05em">${i+1} · ${NIV[n][0].toUpperCase()}</div><div style="font-size:22px;font-weight:800">${q} ${q===1?'pessoa':'pessoas'}</div><div style="font-size:12px">${NIV[n][1]}</div></div></div>`}).join('')}</div>
   ${ORD.map(n=>{const ps=com.filter(f=>f.com_nivel===n);return ps.length?`<div class="sub mb-1 mt-2" style="font-weight:700;color:${NIV[n][2]};letter-spacing:.05em">${NIV[n][0].toUpperCase()}</div>${ps.map(cartaoPessoa).join('')}`:''}).join('')||'<div class="card p-3 mb-3 sub">Ninguém tem regra ainda. Toque em “Configurar uma pessoa”.</div>'}
   ${sem.length?`<div class="card p-3 mb-3"><button type="button" class="btn-soft" style="border:0;background:none;padding:0;text-align:left" aria-expanded="${SR?'true':'false'}" onclick="V290H.sr()"><span>${SR?'▾':'▸'} <b>Sem regra</b> · ${sem.length} pessoa(s)</span></button>${SR?`<div class="d-flex flex-wrap gap-2 mt-2">${sem.map(x=>`<button type="button" class="btn-soft" onclick="V290H.editar('${E(x.id)}')">${E(x.nome)}</button>`).join('')}</div>`:''}</div>`:''}
   ${teste()}`}

/* RH hub: a aba vira “Remuneração e comissão” e mostra a escada */
if(typeof SCREENS.rh==='function'){const _rh=SCREENS.rh;SCREENS.rh=function(arg){let h=_rh.apply(this,arguments);if(typeof h!=='string')return h;
  h=h.split('Comissões &amp; RT</a>').join('Remuneração e comissão</a>').split('Comissões & RT</a>').join('Remuneração e comissão</a>').replace(/COMISSÕES &amp; RT|COMISSÕES & RT/g,'REMUNERAÇÃO E COMISSÃO').replace('quem ganha % de cada venda','quem ganha o quê e quanto');
  if(arg!=='comissoes')return h;
  h=h.replace(/RH › Comissões (&amp;|&) RT/,'RH › Remuneração e comissão');
  const a=h.indexOf('class="d-flex flex-wrap gap-1 mb-3"');if(a<0)return h;const b=h.indexOf('</div>',a);if(b<0)return h;
  return h.slice(0,b+6)+telaRegras()}}

/* ───────────────────────── 3 · Financeiro › Comissões › Pessoas e regras ───────────────────────── */
const quadro=f=>{const rs=f.com_regras||[];if(!rs.length)return '<span class="sub">Sem %.</span>';const us=UNS.filter(u=>rs.some(r=>r.un===u));const cols=[['all','Todas da unidade'],['own','Próprias'],['team','Equipe']].filter(([k])=>rs.some(r=>k==='team'?/^(team|teamall|sub)$/.test(r.de):r.de===k));
  const v=(u,pt,k)=>{const x=rs.filter(r=>r.un===u&&(r.parte||'toda')===pt&&(k==='team'?/^(team|teamall|sub)$/.test(r.de):r.de===k));return x.length?x.map(r=>pc(r.pct)).join(' + '):'—'};
  return `<table class="tbl" style="font-size:12px;margin:0"><thead><tr><th style="padding:2px 6px"></th>${cols.map(([,l])=>`<th class="text-end" style="padding:2px 6px">${l}</th>`).join('')}</tr></thead><tbody>${us.map(u=>PARTES(u).map(([pt,l])=>`<tr><td style="padding:2px 6px;white-space:nowrap"><b>${UN[u]}</b> · ${l.toLowerCase()}</td>${cols.map(([k])=>`<td class="text-end" style="padding:2px 6px">${v(u,pt,k)}</td>`).join('')}</tr>`).join('')).join('')}</tbody></table>`};
function telaFin(){const owner=(()=>{try{return FS.isOwner()}catch(e){return false}})();const com=folha().filter(temRegra);const ym=T0().slice(0,7);
  const comMes=f=>(S.db.lancamentos||[]).filter(l=>l.categoria==='Comissão / RT'&&l.pessoa===f.nome&&l.sub!=='bonus'&&String(l.gerado_em||l.vencimento||'').slice(0,7)===ym).reduce((a,l)=>a+(+l.valor||0)+(+l.coberta_salario||0),0);
  const linhas=com.map(f=>{const pg=f.com_pag||{modo:'proporcional',meses:3};const cm=comMes(f);let maior='—';
    if(f.com_sal&&f.com_sal.tem&&f.com_sal.modo==='maior'){const s=salDe(f);maior=!(s>0)&&f.com_sal.cofre?`comissão ${RS(cm)} · abra o RH com a senha para comparar com o salário`:cm>s?`<span style="color:#0a7d3c">comissão ${RS(cm)} &gt; salário ${RS(s)} → recebe a comissão</span>`:`salário ${RS(s)} ≥ comissão ${RS(cm)} → recebe o salário`}
    else if(f.com_sal&&f.com_sal.tem)maior=`salário ${(salDe(f)>0?RS(salDe(f)):'guardado')} + comissão ${RS(cm)}`;else maior=`comissão ${RS(cm)}`;
    const sel=owner?`<select aria-label="Como pagar ${E(f.nome)}" class="form-select form-select-sm" style="width:auto;font-size:12.5px" onchange="run(()=>A.v290modo('${E(f.id)}','modo',this.value),'Forma de pagamento salva')">${Object.entries(MODOS).map(([k,l])=>`<option value="${__H(k)}" ${pg.modo===k?'selected':''}>${__H(l)}</option>`).join('')}</select>${pg.modo==='mensal'?` <input type="number" min="1" max="60" aria-label="Parcelas" class="form-control form-control-sm d-inline-block text-end" style="width:62px" value="${+pg.meses||3}" onchange="run(()=>A.v290modo('${E(f.id)}','meses',this.value),'Parcelas salvas')">×`:''}`:E(MODOS[pg.modo]||'');
    return `<tr><td><b>${E(f.nome)}</b><div class="sub">${E(nivelLb(f))} · ${E(unsDe(f))}</div></td><td>${quadro(f)}</td><td style="font-size:12.5px">${maior}</td><td>${sel}</td></tr>`});
  const bon=(S.db.com_bonus||[]).slice().reverse();const pessoasOpt=folha().filter(x=>!x.desligado).slice().sort((a,b)=>a.nome.localeCompare(b.nome,'pt')).map(x=>`<option value="${E(x.id)}">${E(x.nome)}</option>`).join('');const mm=T0().slice(5,7)+'/'+T0().slice(0,4);
  return `<div id="v123-semfolha" hidden></div><div class="card p-3 mb-3" style="border-left:4px solid #0d6efd"><b>Quem ganha o quê e como o Financeiro paga</b><div class="sub" style="font-size:13px">As regras de cada pessoa são definidas em <a href="#/rh/comissoes">Pessoas › RH › Remuneração e comissão</a> (Pessoas & Cultura e gestão). Aqui o Financeiro escolhe, por pessoa, como a comissão é paga. Tudo nasce na margem de cada venda (mão de obra × equipamentos); vendas já confirmadas guardam as participações delas.</div></div>
   <div class="card p-3 mb-3"><div class="tblwrap"><table class="tbl" style="font-size:13px"><thead><tr><th>Pessoa</th><th>Regras</th><th>Este mês</th><th>Como pagar</th></tr></thead><tbody>${linhas.join('')||'<tr><td colspan="4" class="sub">Ninguém tem regra ainda — defina em Pessoas › RH › Remuneração e comissão.</td></tr>'}</tbody></table></div></div>
   <div class="card p-3 mb-3"><b>Bônus do mês</b><div class="sub mb-2">Não é regra nem comissão: sócios e gerentes decidem no fim do mês. Ao lançar, vira um título em A pagar.</div>
   ${owner?`<div class="row g-2 align-items-end"><div class="col-md-3"><label class="sub">Pessoa</label><select id="v290b_p" aria-label="Pessoa do bônus" class="form-select form-select-sm">${pessoasOpt}</select></div><div class="col-md-2"><label class="sub">Mês (mm/aaaa)</label><input id="v290b_m" aria-label="Mês do bônus (mm/aaaa)" class="form-control form-control-sm" value="${mm}"></div><div class="col-md-2"><label class="sub">Valor (R$)</label><input id="v290b_v" aria-label="Valor do bônus (R$)" type="number" min="0" step="1" class="form-control form-control-sm"></div><div class="col-md-3"><label class="sub">Motivo</label><input id="v290b_mot" aria-label="Motivo do bônus" class="form-control form-control-sm" placeholder="ex.: bateu a meta da equipe"></div><div class="col-md-2"><label class="sub">Decidido por</label><input id="v290b_por" aria-label="Decidido por" class="form-control form-control-sm"></div></div><button type="button" class="btn btn-dark btn-sm mt-2" onclick="run(()=>A.v290bonus(),'Bônus lançado em A pagar')">Lançar bônus</button>`:'<div class="sub">Só o Financeiro lança.</div>'}
   <div class="mt-2">${bon.map(b=>`<div class="d-flex justify-content-between" style="font-size:13px;border-top:1px solid #f0f0f3;padding:6px 0"><span><b>${E(b.pessoa)}</b> · ${E(b.mes)}<div class="sub">${E(b.motivo)}${b.por?' · decidido por '+E(b.por):''}</div></span><b>${RS(b.valor)}</b></div>`).join('')||'<div class="sub">Nenhum bônus lançado ainda.</div>'}</div></div>`}
if(typeof SCREENS.fcontas==='function'){const _fc=SCREENS.fcontas;SCREENS.fcontas=function(arg){let h=_fc.apply(this,arguments);if(typeof h!=='string'||arg!=='comissoes')return h;
  try{/* abas aposentadas */h=h.replace(/<button[^>]*>Por obra \(lucro\)<\/button>/g,'').replace(/<button[^>]*>Lucro da empresa<\/button>/g,'').replace('Comissões e RT nascem por parcela recebida; participações dos sócios pelo resultado do mês.','Comissões e RT: regras em Pessoas › RH; forma de pagamento escolhida aqui, por pessoa.').replace('Remuneração ligada às vendas e ao lucro','Comissões e RT').replace('Quem ganha % de quê: da venda (fechou), do lucro da obra (entregou) ou do lucro da empresa (mês). Regras por pessoa, herdadas por proposta e obra, pagas só com dinheiro real.','Tudo nasce na margem de cada venda (mão de obra × equipamentos). As regras ficam em Pessoas › RH; aqui o Financeiro escolhe como pagar.');
    h=h.replace(/Quem ganha % de quê: da venda \(fechou\), do lucro da obra \(entregou\),? (ou )?do lucro da empresa \(mês\)[^<]*/g,'Tudo nasce na margem de cada venda (mão de obra × equipamentos). As regras ficam em Pessoas › RH; aqui o Financeiro escolhe como pagar.').replace(/Remuneração ligada às vendas e ao lucro/g,'Comissões e RT');
    const sub=(location.hash.split('/')[3]||'').replace(/[^a-z]/g,'')||'pessoas';
    if(sub==='obras'||sub==='mes')return h.replace(/(<div class="tabs">(?:(?!<\/div>)[\s\S])*<\/div>)[\s\S]*$/,'$1')+'<div class="card p-3 sub">Esta regra foi aposentada (Bruno, 09/12/2026): toda comissão nasce na margem de cada venda.</div>';
    if(sub!=='pessoas')return h;
    const k=h.indexOf('Três motivações, um motor');if(k<0)return h;const s=h.lastIndexOf('<div class="card',k);if(s<0)return h;
    return h.slice(0,s)+telaFin()}catch(e){console.warn('v290 fin',e);return h}}}

/* ───── 10/12 (Bruno): a comissão de uma proposta é SÓ a regra que a pessoa tem em Pessoas › RH,
   em % da Margem TAAG (depois de custo, impostos, RT e bonificação). Os 4,5% (bonificação) nunca pagam ninguém. ───── */
const CATC='Comissão / RT';
const ehBonif=x=>x&&x.origem==='bonificação da proposta';
/* 1 · um gancho antigo (Confirmar venda) punha o consultor com o % da bonificação quando ninguém tinha regra: sai,
      e o que ele gerou na mesma confirmação também sai; entram as regras de cada pessoa */
if(typeof A==='object'&&typeof A.confirmarVenda==='function'&&!A.confirmarVenda.__v290b){const _cv=A.confirmarVenda;
  A.confirmarVenda=function(pr){const antes=(S.db.lancamentos||[]).length;const r=_cv.apply(A,arguments);
    try{const p=get('propostas',pr);const ps=p&&p.fin&&p.fin.participantes;if(ps&&ps.some(ehBonif)){
      const ruins=new Set(ps.filter(ehBonif).map(x=>x.nome));
      S.db.lancamentos=(S.db.lancamentos||[]).filter((l,i)=>!(i>=antes&&l.categoria===CATC&&l.origem_id===p.id&&!l.pago_em&&ruins.has(l.pessoa)&&l.papel==='consultor'));
      p.fin.participantes=ps.filter(x=>!ehBonif(x));
      const C=window.V123C;let novos=[];try{novos=(C.defaultParts(p)||[]).filter(x=>x.papel!=='rt'&&!p.fin.participantes.some(y=>y.nome===x.nome&&y.papel===x.papel))}catch(e){}
      novos.forEach(x=>p.fin.participantes.push(x));put('propostas',p,'participações pelas regras de cada pessoa (a bonificação não é comissão)');
      if(p.fin.confirmada)novos.forEach(x=>{try{C.sync(p,x,'regra da pessoa')}catch(e){}})}}catch(e){console.warn('v290 conf',e)}
    return r};A.confirmarVenda.__v290b=1}
/* 2 · bônus por meta não é regra (é o Bônus do mês): o % é só o da regra */
try{if(window.V123C)window.V123C.pctEff=(p,x)=>+x.pct||0}catch(e){}
/* 3 · nenhuma participação antiga com a bonificação é lida como comissão */
try{const C=window.V123C;if(C&&typeof C.parts==='function'&&!C.parts.__v290b){const _pa=C.parts;C.parts=function(p){const a=_pa.apply(this,arguments)||[];return a.some(ehBonif)?a.filter(x=>!ehBonif(x)):a};C.parts.__v290b=1}}catch(e){}
/* 4 · a proposta mostra quem recebe, quanto e de onde — e o que sobra para a TAAG */
function blocoProposta(p){const C=window.V123C;if(!C||!p)return '';const conf=!!(p.fin&&p.fin.confirmada);
  let ps=[];try{ps=(conf?C.parts(p):C.defaultParts(p)).filter(x=>x.papel!=='rt')}catch(e){}
  const mt=(()=>{try{return +MF.base(p,'margem_total')||0}catch(e){return 0}})();
  const R=v=>(v<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
  const cons=(p.consultores||[]).filter(Boolean).join(', ')||'—';
  const PL={consultor:'vendeu',socio:'sócio',equipe:'equipe'};
  if(!ps.length)return `<div class="card p-3 mt-3" id="v290_prop"><b>Comissões desta proposta</b><div class="sub" style="font-size:12.5px">Ninguém tem regra para esta venda — o consultor (${E(cons)}) não recebe comissão até ter uma regra em <a href="#/rh/comissoes">Pessoas › RH › Remuneração e comissão</a>. A bonificação (despesas administrativas) não é comissão.</div></div>`;
  const rows=ps.map(x=>{const v=C.T(p,x);return `<tr><td><b>${E(x.nome)}</b> <span class="sub">· ${E(PL[x.papel]||x.papel)}</span><div class="sub" style="font-size:11.5px">${E(x.detalhe||'')}</div></td><td class="text-end">${(+x.pct||0).toLocaleString('pt-BR',{maximumFractionDigits:2})}%</td><td class="text-end"><b>${R(v)}</b></td></tr>`}).join('');
  const tot=ps.reduce((a,x)=>a+C.T(p,x),0);
  /* 23/12: quem ganha com a venda, num olhar — a barra é a margem inteira, dividida entre as pessoas e a TAAG */
  const L=ps.map(x=>({x,v:C.T(p,x)})).sort((a,b)=>b.v-a.v),COR=['#5266eb','#8a97f2','#b4bdf7','#cfd5fa','#dfe3fc'],fica=mt-tot,W=v=>mt>0?Math.max(0,Math.min(100,v/mt*100)):0;
  const quem=x=>{const f=pessoaDe(x.pessoa_id||x.nome);return x.papel==='consultor'?'vendeu':(f&&f.cargo)||PL[x.papel]||x.papel};
  return `<div class="card mt-3 gan" id="v290_prop"><b class="gt">Quem ganha com esta venda</b><div class="gs">${conf?'Venda confirmada.':'Prévia com as regras de hoje.'} Cada parte sai da margem, depois de custo, impostos, RT e bonificação.</div>
  <div class="gh"><span>Fica para a TAAG</span><strong${fica<0?' class="neg"':''}>${R(fica)}</strong><em>de ${R(mt)} de margem</em></div>
  ${mt>0&&fica>=0?`<div class="gb" role="img" aria-label="Margem dividida: ${L.map(o=>E(o.x.nome)+' '+R(o.v)).join(', ')}, TAAG ${R(fica)}">${L.map((o,i)=>`<i style="width:${W(o.v)}%;background:${COR[Math.min(i,4)]}"></i>`).join('')}<i class="tg" style="width:${W(fica)}%"></i></div>`:''}
  ${L.map((o,i)=>`<div class="gr"><i style="background:${COR[Math.min(i,4)]}"></i><span title="${E(o.x.detalhe||'')}"><b>${E(o.x.nome)}</b><small>${E(quem(o.x))}</small></span><span>${(+o.x.pct||0).toLocaleString('pt-BR',{maximumFractionDigits:2})}%</span><span><b>${R(o.v)}</b></span></div>`).join('')}
  <div class="gr tt"><i class="tg"></i><span>Margem ${R(mt)} − comissões ${R(tot)}</span><span></span><span><b>${R(fica)}</b></span></div></div>`}
{const st=document.createElement('style');st.id='gan-css';st.textContent=`.gan{padding:20px!important;border-radius:12px!important;box-shadow:none!important}.gan .gt{font-size:18px;font-weight:600}.gan .gs,.gan small,.gan .gh em,.gan .gh span{color:var(--mut,#554e7b);font-size:13px}.gan .gh{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:16px 0 10px}.gan .gh strong{font-size:28px;font-weight:600;font-variant-numeric:tabular-nums}.gan .gh .neg{color:#c0304a}.gan .gh em{font-style:normal}.gan .gb{display:flex;gap:2px;height:14px;border-radius:9px;overflow:hidden;margin-bottom:10px}.gan .gb i{display:block}.gan i.tg{background:#16895c}.gan .gr{display:grid;grid-template-columns:10px minmax(0,1fr) 56px 120px;gap:12px;align-items:center;padding:10px 0;border-top:1px solid color-mix(in srgb,currentColor 10%,transparent);font-size:15px;font-variant-numeric:tabular-nums}.gan .gr>i{width:10px;height:10px;border-radius:3px}.gan .gr span:nth-child(n+3){text-align:right;white-space:nowrap}.gan small{display:block}@media(max-width:560px){.gan .gr{grid-template-columns:10px minmax(0,1fr) 44px 98px;gap:8px;font-size:14px}}`;document.head.appendChild(st)}
window.V290.blocoProposta=blocoProposta;
const pintaProposta=()=>{try{const m=document.getElementById('main');if(!m||!/^#\/editor\//.test(location.hash))return;const old=m.querySelector('#v290_prop');
  const alvo=[...m.querySelectorAll('div')].find(d=>/^Base das comissões/.test((d.textContent||'').trim())&&d.children.length<6);if(!alvo){if(old)old.remove();return}
  const p=get('propostas',decodeURIComponent(location.hash.split('/')[2]||'').split('?')[0]);if(!p)return;const html=blocoProposta(p);
  if(old){if(old.outerHTML!==html)old.outerHTML=html;return}alvo.insertAdjacentHTML('afterend',html)}catch(e){console.warn('v290 prop',e)}};
if(typeof window.renderMain==='function'&&!window.renderMain.__v290b){const _rm=window.renderMain;window.renderMain=function(){const r=_rm.apply(this,arguments);pintaProposta();return r};window.renderMain.__v290b=1}
window.addEventListener('hashchange',()=>setTimeout(pintaProposta,60));
})();
