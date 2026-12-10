/* =====================================================================================================
   v301 · FECHAMENTO, NOTA FISCAL E RT — uma fonte só (auditoria macro, 09/12/2026 · findings B#2 B#3 B#6 B#7
   B#8 B#9 B#10 B#11 B#12 B#14 B#22 · D#8 D#9)
   Regras do dono (não reinterpretar):
   · O CNPJ emissor é escolhido por proposta, nunca adivinhado. Campo único: emissor_equip / emissor_serv (FTX).
       Antes da venda a escolha fica no Fechamento (p.fechamento.emissor_*); no VENDIDO ela passa para p.fin.emissor_*
       e sai do Fechamento — continua um lugar só. p.fin.empresa e p.fin.emissores deixam de ser lidos.
   · Base › Empresas é a única tabela: TAAG Valverde (Lucro Real), TG Prestadora de Serviços (Simples Nacional),
     TG Acústica (Simples Nacional), Hades Tec (regime a definir). Nada criado pelo usuário é apagado.
   · Filial escolhida no Fechamento e do MESMO estado (UF) da obra. Base › Filiais ganha o campo UF.
   · Condições de pagamento vêm do Fechamento — nunca inventadas. Fechamento novo começa vazio.
   · VENDIDO exige: emissores, filial (UF da obra), forma + parcelas + 1º vencimento, plano = 100%, nome e CPF/CNPJ da NF.
   · Parcelas arredondadas ao centavo, o resto na última (tolerância 0,01).
   · RT só do tipo de parceria do parceiro (15 exclusivo/representante · 12 especial · 10 indica · 5 cotação); sem parceiro
     = 0%; travada em todo lugar; uma função rtDe(p); paga proporcionalmente a cada parcela recebida.
   · Oportunidade → proposta: a obra vem do negócio (n.obra_id) ou fica vazia — nunca a 1ª obra do cliente.
   Migrações idempotentes (S.db.mig_v301), só depois de a nuvem ter sido lida. Títulos pagos nunca são tocados.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v301)return;window.__v301=true;
if(typeof S==='undefined'||!S.db||typeof A!=='object'||typeof SCREENS!=='object')return;

const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const Err=m=>{try{return new RuleError(m)}catch(e){return new Error(m)}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>String(s==null?'':s).replace(/\\/g,'\\\\').replace(/'/g,"\\'");
const brl=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const pBR=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/\s+/g,' ').trim();
const hoje=()=>T(()=>today(),new Date().toISOString().slice(0,10));
const prop=pr=>typeof pr==='object'?pr:T(()=>get('propostas',pr),null);
const salvar=()=>T(()=>save());
const VEND=['vendida','em_obra','concluida'];
/* vendida = já tem financeiro ou está num estado de venda. As vendidas guardam a RT que já têm. */
const vendida=p=>!!p&&(!!p.fin||VEND.includes(p.estado));
const UFS=new Set('AC AL AP AM BA CE DF ES GO MA MT MS MG PA PB PR PE PI RJ RN RS RO RR SC SP SE TO'.split(' '));
const V=window.V301={};
const mig=()=>{S.db.mig_v301=S.db.mig_v301&&typeof S.db.mig_v301==='object'?S.db.mig_v301:{};return S.db.mig_v301};

/* ═════════════ 1 · Base › Empresas — uma tabela (B#22) ═════════════ */
const CANON=[
  {id:'e_matriz', re:/valverde|matriz/i,  nome:'TAAG Valverde',             regime:'Lucro Real',       fonte:'contabilidade', emite:['equip','serv']},
  {id:'e_tg',     re:/prestadora/i,       nome:'TG Prestadora de Serviços', regime:'Simples Nacional', fonte:'contabilidade', emite:['serv']},
  {id:'e_tgacust',re:/ac[úu]stica/i,      nome:'TG Acústica',               regime:'Simples Nacional', fonte:'contabilidade', emite:['equip','serv']},
  {id:'e_hades',  re:/hades/i,            nome:'Hades Tec',                 regime:'a definir',        fonte:'a definir',     emite:['equip','serv']}];
const EMPS=()=>{const r=S.db.regras=S.db.regras||{};if(!Array.isArray(r.empresas))r.empresas=[];return r.empresas};
const empGet=id=>id?EMPS().find(e=>e&&(e.id===id||e.nome===id||e.nome_fiscal===id)):null;
const ativas=()=>EMPS().filter(e=>e&&!e.inativa);
V.empresas=ativas;
function unificaEmpresas(){const m=mig();let n=0;
  /* lista antiga de nomes (regras.empresas = ['TAAG Matriz', …]) vira registro */
  const arr=EMPS();for(let i=0;i<arr.length;i++){if(typeof arr[i]==='string'){const nome=arr[i];const c=CANON.find(x=>x.re.test(nome));arr[i]={id:c&&!arr.some(o=>o&&o.id===c.id)?c.id:'e_'+Math.random().toString(36).slice(2,8),nome,cnpj:'',regime:'a definir',emite:['equip','serv']};n++}}
  CANON.forEach(c=>{let e=EMPS().find(x=>x&&x.id===c.id)||EMPS().find(x=>x&&c.re.test(String(x.nome||''))&&!/showroom|focal/i.test(String(x.nome||'')));
    if(!e){e={id:c.id,nome:c.nome,cnpj:'',regime:c.regime,regime_fiscal:c.regime,regime_fonte:c.fonte,emite:c.emite.slice()};EMPS().push(e);n++;return}
    if(!m.empresas){ /* 1ª vez: nome e regime oficiais (a contabilidade); depois disso quem manda é a Base */
      if(e.nome!==c.nome){e.nome_antigo=e.nome_antigo||e.nome;e.nome=c.nome;n++}
      if(e.nome_fiscal&&e.nome_fiscal!==e.nome){delete e.nome_fiscal;n++}
      if(e.regime_fiscal!==c.regime||e.regime!==c.regime){e.regime=c.regime;e.regime_fiscal=c.regime;e.regime_fonte=c.fonte;n++}
      if(!Array.isArray(e.emite)||!e.emite.length){e.emite=c.emite.slice();n++}}
    if(e.regime!==e.regime_fiscal&&e.regime_fiscal){e.regime=e.regime_fiscal;n++}});
  /* Showroom / Focal era semente (não do usuário) e emite sob o CNPJ da TAAG Valverde: fica só como histórico */
  EMPS().forEach(e=>{if(e&&e.id==='e_focal'&&!e.inativa){e.inativa=true;e.nota_v301='mesclada: as notas saem pelo CNPJ da TAAG Valverde (emite sob e_matriz) — guardada só pelo histórico';n++}});
  /* empresa padrão = adivinhar o emissor: sai */
  if(S.db.regras.empresa_padrao!=null){m.empresa_padrao_antiga=S.db.regras.empresa_padrao;delete S.db.regras.empresa_padrao;n++}
  if(!m.empresas){m.empresas=hoje();n++}
  return n}
V.unificaEmpresas=unificaEmpresas;

/* ═════════════ 2 · CNPJ emissor — um campo só (B#2 B#3) ═════════════ */
const partes=p=>T(()=>FTX.partesDaProposta(p),null)||T(()=>{const R=M.resumo(p);return {equip:r2(R.e.venda),serv:r2(R.s.venda),tot:r2(R.e.venda+R.s.venda)}},{equip:0,serv:0,tot:0});
/* a escolha da proposta: no financeiro (vendida) ou no fechamento (antes da venda) */
function emissoresDe(p){p=prop(p);if(!p)return null;
  if(p.fin&&(p.fin.emissor_equip||p.fin.emissor_serv))return {equip:p.fin.emissor_equip||null,serv:p.fin.emissor_serv||null,por:p.fin.emissores_por||'',em:p.fin.emissores_em||'',onde:'fin'};
  const f=p.fechamento||{};if(f.emissor_equip||f.emissor_serv)return {equip:f.emissor_equip||null,serv:f.emissor_serv||null,por:f.emissores_por||'',em:f.emissores_em||'',onde:'fechamento'};
  return null}
V.emissoresDe=emissoresDe;
function faltaEmissor(p){const pt=partes(p);const es=emissoresDe(p)||{};const f=[];
  if(pt.equip>0&&!es.equip)f.push('o CNPJ que fatura o EQUIPAMENTO ('+brl(pt.equip)+')');
  if(pt.serv>0&&!es.serv)f.push('o CNPJ que fatura o SERVIÇO ('+brl(pt.serv)+')');
  return f}
if(window.FTX&&typeof FTX.definirEmissores==='function'&&!FTX.definirEmissores.__v301){
  const _def=FTX.definirEmissores;
  FTX.definirEmissores=function(prId,equipId,servId,quem){const p=prop(prId);
    if(p&&p.fin)return _def.apply(this,arguments);
    /* antes da venda: mesma validação, guardado no Fechamento até o VENDIDO */
    if(!p)throw Err('Proposta não encontrada.');
    const pt=partes(p);
    if(pt.equip>0&&!equipId)throw Err('Diga qual CNPJ fatura o EQUIPAMENTO desta proposta.');
    if(pt.serv>0&&!servId)throw Err('Diga qual CNPJ fatura o SERVIÇO desta proposta.');
    [[equipId,'EQUIPAMENTO','equip',pt.equip],[servId,'SERVIÇO','serv',pt.serv]].forEach(x=>{if(!x[0])return;const e=empGet(x[0]);
      if(!e||e.inativa)throw Err('Empresa do '+x[1].toLowerCase()+' não encontrada em Base › Empresas.');
      if(Array.isArray(e.emite)&&e.emite.length&&!e.emite.includes(x[2]))throw Err(e.nome+' não emite nota de '+x[1].toLowerCase()+' (Base › Empresas).');
      if(x[3]>0){const cl=T(()=>FTX.classeMotivo(e.id),{classe:'tributa'});if(cl&&cl.classe!=='tributa')throw Err('Não posso pôr o '+x[1]+' desta proposta ('+brl(x[3])+') no CNPJ '+e.nome+': '+(cl.motivo||'regime sem imposto apurado')+'.')}});
    p.fechamento=p.fechamento||{};
    p.fechamento.emissor_equip=pt.equip>0?(equipId||null):null;p.fechamento.emissor_serv=pt.serv>0?(servId||null):null;
    p.fechamento.emissores_por=quem||T(()=>me().login,'comercial');p.fechamento.emissores_em=hoje();
    T(()=>put('propostas',p,'CNPJ emissor escolhido no fechamento'));salvar();
    return {proposta:p.id,equip:p.fechamento.emissor_equip,serv:p.fechamento.emissor_serv,reprovisionado:null}};
  FTX.definirEmissores.__v301=1}
/* nota de venda sem escolha: nenhum CNPJ é suposto (o padrão / p.fin.emissores / p.fin.empresa não decidem mais) */
if(window.FTX&&typeof FTX.basesNF==='function'&&!FTX.basesNF.__v301){
  const _bases=FTX.basesNF;
  FTX.basesNF=function(l){if(!l)return [];const p=T(()=>get('propostas',l.origem_id),null);
    if(!p||T(()=>FTX.escolha(p),null))return _bases.apply(this,arguments);
    const pt=partes(p);const v=r2(l.valor);const fonte='sem CNPJ emissor escolhido na proposta — escolha em Impostos › Emissores (nada é suposto)';
    if(pt.tot>0&&pt.equip>0&&pt.serv>0){const bEq=r2(v*pt.equip/pt.tot);return [{empresa_id:null,tipo:'equip',base:bEq,fonte,pendente:true},{empresa_id:null,tipo:'serv',base:r2(v-bEq),fonte,pendente:true}]}
    return [{empresa_id:null,tipo:pt.serv>0&&pt.equip<=0?'serv':'equip',base:v,fonte,pendente:true}]};
  FTX.basesNF.__v301=1}
/* as duas telas antigas de escolha (empresa única · emissores) passam a apontar para o único lugar */
A.setEmpresa=function(){throw Err('O CNPJ emissor tem um lugar só: escolha no Fechamento da proposta (antes do VENDIDO) ou em Impostos › Emissores. "Empresa emissora" saiu.')};
A.setEmissor=function(){throw Err('O CNPJ emissor tem um lugar só: escolha no Fechamento da proposta (antes do VENDIDO) ou em Impostos › Emissores.')};
/* migração: só escolhas FEITAS por alguém (diferentes do padrão que o sistema punha sozinho), só onde o FTX está vazio */
function migraEmissores(){const m=mig();if(m.emissores)return 0;let n=0,parcial=0;
  const pad=m.empresa_padrao_antiga||'e_matriz';const padEq=x=>{const e=empGet(x);return !!e&&(e.id===(empGet(pad)||{}).id||e.id==='e_matriz'||e.id==='e_focal')};const padSv=x=>{const e=empGet(x);return !!e&&e.id==='e_tg'};
  (S.db.propostas||[]).forEach(p=>{const f=p&&p.fin;if(!f||f.emissor_equip||f.emissor_serv)return;
    let eq=null,sv=null;
    if(f.emissores&&typeof f.emissores==='object'){if(f.emissores.equip&&!padEq(f.emissores.equip))eq=empGet(f.emissores.equip);if(f.emissores.serv&&!padSv(f.emissores.serv))sv=empGet(f.emissores.serv)}
    if(f.empresa&&!padEq(f.empresa)&&!/showroom|focal/i.test(String(f.empresa))){const e=empGet(f.empresa);if(e){if(!eq&&(e.emite||[]).includes('equip'))eq=e;if(!sv&&(e.emite||[]).includes('serv'))sv=e}}
    if(!eq&&!sv)return;
    const pt=partes(p);if((pt.equip>0&&!eq)||(pt.serv>0&&!sv)){f.emissores_legado_parcial={equip:eq?eq.id:null,serv:sv?sv.id:null};parcial++;return}
    f.emissor_equip=pt.equip>0&&eq?eq.id:null;f.emissor_serv=pt.serv>0&&sv?sv.id:null;f.emissores_por='migração v301 (escolha anterior)';f.emissores_em=hoje();n++});
  m.emissores={em:hoje(),migradas:n,parciais:parcial};return n}
V.migraEmissores=migraEmissores;

/* ═════════════ 3 · Filial com UF (B#6) ═════════════ */
const filiais=()=>T(()=>{FIL.lista();return S.db.cad.filiais},[])||[];
function filialUF(nome){const f=filiais().find(x=>nz(x.nome)===nz(nome));if(!f)return '';if(f.uf)return String(f.uf).toUpperCase();const k=nz(f.nome);return UFS.has(k)?k:''}
V.filialUF=filialUF;
function ufFiliais(){let n=0;filiais().forEach(f=>{if(f&&f.uf===undefined){const k=nz(f.nome);f.uf=UFS.has(k)?k:'';n++}});return n}
/* UF da obra, sem olhar a filial da própria proposta (senão a conferência compara a filial com ela mesma) */
function ufObra(p){if(!p)return {uf:'',de:''};const q=Object.assign({},p,{filial:'',estado:'aprovada_cliente',fonte_linha:p.fonte_linha});
  const u=T(()=>window.V161.ufDe(q),null);if(!u||!u.uf||/filial/.test(u.de||''))return {uf:'',de:''};return u}
V.ufObra=ufObra;
V.setFilialUF=function(nome,uf){uf=String(uf||'').toUpperCase().trim();if(uf&&!UFS.has(uf))throw Err('UF inválida: '+uf);const f=filiais().find(x=>nz(x.nome)===nz(nome));if(!f)throw Err('Filial não encontrada.');f.uf=uf;T(()=>log('cad','filiais','UF',null,nome+' = '+uf));salvar();T(()=>renderMain())};
if(window.FIL&&typeof FIL.add==='function'&&!FIL.add.__v301){const _add=FIL.add;FIL.add=function(nome,desc,uf){const r=_add.apply(this,arguments);const f=filiais().find(x=>nz(x.nome)===nz(r));if(f){const u=String(uf||'').toUpperCase().trim();f.uf=UFS.has(u)?u:(UFS.has(nz(f.nome))?nz(f.nome):'');salvar()}return r};FIL.add.__v301=1}

/* ═════════════ 4 · RT — uma função (B#9 B#11 B#12 D#9) ═════════════ */
const DEF_RT={exclusivo:15,representante:15,especial:12,indica:10,cotacao:5};
const TIPO_LB={exclusivo:'Só trabalha com a TAAG',representante:'Representante',especial:'Acordo especial',indica:'Indica a TAAG e outros',cotacao:'Só pediu proposta (3 orçamentos)'};
const parcOf=id=>id==null?null:((S.db.parceiros||[]).find(x=>x&&x.id===id)||(S.db.indicadores||[]).find(x=>x&&x.id===id)||null);
const parcNome=nm=>{const k=nz(nm);return k?(S.db.parceiros||[]).find(x=>x&&!x.inativo&&nz(x.nome)===k)||null:null};
/* o % do parceiro: o do TIPO de parceria (Base › Parceiros); sem tipo, o % gravado no cadastro dele */
function pctParceiro(pa){if(!pa)return 0;const t=pa.rt_tipo;if(t&&DEF_RT[t]!=null){const v=T(()=>S.db.regras.rt_tipos[t],null);return v==null||v===''?DEF_RT[t]:+v}return +pa.rt_pct||0}
V.pctParceiro=pctParceiro;
const dealDe=p=>p?(S.db.negociacoes||[]).find(n=>(n.proposta_ids||[]).includes(p.id)):null;
const negada=p=>!!p&&p.rt_aprovado===false&&T(()=>{const h=((p.aprov||{}).hist||[]).filter(x=>/Diretoria (aprovou|negou) RT/.test(String(x.o||'')));return !!h.length&&/negou/.test(h[h.length-1].o)},false);
/* quem recebe: a lista da RT (negócio ou proposta); sem lista, o mesmo parceiro que o VENDIDO pagaria (indicador / arquitetura / gerenciadora do negócio, arquiteto do cliente) */
function recebedores(p){const l=(T(()=>RTF2.lista(p),null)||p.rt_rec||[]).map(x=>parcOf(x.pid)).filter(Boolean);if(l.length)return l;
  const n=dealDe(p);const c=(S.db.clientes||[]).find(x=>x.sigla===p.sigla)||T(()=>get('clientes',(get('obras',p.obra_id)||{}).cliente_id),null);
  const cands=[n&&n.fontes&&n.fontes.indicador,n&&n.fontes&&n.fontes.arquitetura,n&&n.cadeia&&n.cadeia.escritorio,n&&n.fontes&&n.fontes.gerenciadora,c&&c.arquiteto].filter(Boolean);
  for(const nm of cands){const pa=parcNome(nm);if(pa)return [pa]}return []}
const _rtVerdadeOrig=typeof window.rtVerdade==='function'?window.rtVerdade:null;
/* a RT de uma venda é a que o Financeiro paga (a mesma regra do rtVenda: participantes da venda confirmada, senão os indicadores) */
function rtVendida(p){const f=p.fin||{};
  if(f.confirmada&&Array.isArray(f.participantes))return r2(f.participantes.filter(x=>x&&x.papel==='rt').reduce((a,x)=>a+(+x.pct||0),0));
  if(Array.isArray(f.indicadores)&&f.indicadores.length)return r2(f.indicadores.reduce((a,x)=>a+(+x.pct||0),0));
  if(f.confirmada)return 0;
  return +p.rt||0}
function rtDe(p){p=prop(p);if(!p)return 0;
  if(vendida(p))return VEND.includes(p.estado)&&_rtVerdadeOrig?T(()=>+_rtVerdadeOrig(p)||0,rtVendida(p)):rtVendida(p);
  if(negada(p))return 0;
  /* decisão pendente do dono (S.db.regras.v301_rt_enviadas): 'parceiro' (padrão = a regra) recalcula também as já enviadas ao cliente;
     'manter' deixa as enviadas / alternativas / aprovadas com a RT que já têm (como o v187 fazia) — rascunho e pré-vendas seguem sempre o parceiro */
  if(T(()=>S.db.regras.v301_rt_enviadas,'')==='manter'&&!['rascunho','em_prevendas'].includes(p.estado)&&p.rt!=null)return +p.rt||0;
  return r2(recebedores(p).reduce((a,pa)=>a+pctParceiro(pa),0))}
window.rtDe=rtDe;V.rtDe=rtDe;
/* as camadas de fora (nova proposta, cockpit) já leem window.rtVerdade: passa a ser a mesma função */
window.rtVerdade=rtDe;
if(window.RTF2&&typeof RTF2.total==='function'&&!RTF2.total.__v301){const _tot=RTF2.total;RTF2.total=function(p){p=prop(p);if(!p||vendida(p))return _tot.apply(this,arguments);
  const l=(T(()=>RTF2.lista(p),[])||[]);return r2(l.reduce((a,x)=>{const pa=parcOf(x.pid);return a+(pa?pctParceiro(pa):0)},0))};RTF2.total.__v301=1}
/* p.rt é só o espelho gravado de rtDe(p) nas propostas não vendidas (a margem, o Excel e o VENDIDO leem p.rt) */
function espelhaRT(p){if(!p||vendida(p)||p.estado==='perdida')return false;const d=Object.getOwnPropertyDescriptor(p,'rt');if(d&&d.get)return false;
  const v=rtDe(p);if(+p.rt===v&&p.rt!=null)return false;p.rt=v;return true}
V.espelhaRT=espelhaRT;
function semGetters(){let n=0;(S.db.propostas||[]).forEach(p=>{if(!p)return;
  const fix=(o,k)=>{if(!o)return;const d=Object.getOwnPropertyDescriptor(o,k);if(d&&d.get){let v=0;try{v=+d.get.call(o)||0}catch(e){}delete o[k];o[k]=r2(v);n++}};
  fix(p,'rt');fix(p.fechamento,'arquiteto_comissao');fix(p.fin,'rt_pct');
  /* venda que perdeu p.rt (o getter antigo não era gravado): volta o que a venda paga — nunca um padrão */
  if(vendida(p)&&p.rt==null){p.rt=rtVendida(p);n++}});return n}
V.semGetters=semGetters;
function espelhaTodas(){let n=0;(S.db.propostas||[]).forEach(p=>{if(espelhaRT(p))n++});return n}
V.espelhaTodas=espelhaTodas;
/* nada de RT 10% "padrão": a gravação de qualquer proposta não vendida leva a RT do parceiro (0 sem parceiro) */
{const _put=window.put;if(typeof _put==='function'&&!_put.__v301){const w=function(t,r){try{if(t==='propostas'&&r&&!vendida(r)&&r.estado!=='perdida'){const d=Object.getOwnPropertyDescriptor(r,'rt');if(!(d&&d.get))r.rt=rtDe(r)}}catch(e){}return _put.apply(this,arguments)};w.__v301=1;window.put=w}}
if(window.M&&typeof M.resumo==='function'&&!M.resumo.__v301){const _res=M.resumo;M.resumo=function(p){try{espelhaRT(p)}catch(e){}return _res.apply(this,arguments)};Object.keys(_res).forEach(k=>{try{M.resumo[k]=_res[k]}catch(e){}});M.resumo.__v301=1}
const travaMsg=p=>{const ps=p?recebedores(p):[];const quem=ps.length?ps.map(pa=>pa.nome+' ('+(TIPO_LB[pa.rt_tipo]||'sem tipo de parceria')+' = '+pBR(pctParceiro(pa))+'%)').join(' + '):'ninguém — proposta sem parceiro = RT 0%';
  return 'A RT não se digita: vem do "Tipo de parceria" do parceiro (CRM › Parceiros › Editar ou Base › Parceiros). Nesta proposta: '+quem+'.'};
V.travaMsg=travaMsg;
const wrapA=(k,fn)=>{if(typeof A[k]!=='function'||A[k].__v301)return;const f=A[k];A[k]=fn(f);A[k].__v301=1};
wrapA('setP',f=>function(pr,k){if(k==='rt')throw Err(travaMsg(prop(pr)));return f.apply(this,arguments)});
wrapA('setFin',f=>function(pr,k){if(k==='rt_pct'||k==='indicador_pct')throw Err(travaMsg(prop(pr)));return f.apply(this,arguments)});
wrapA('setFech',f=>function(pr,k){if(k==='arquiteto_comissao')throw Err(travaMsg(prop(pr)));return f.apply(this,arguments)});
wrapA('addIndProposta',f=>function(pr,id,pct){const pa=parcOf(id);if(!id)return f.apply(this,arguments);const v=pctParceiro(pa);
  if(pct!==undefined&&pct!==null&&String(pct).trim()!==''&&Math.abs(+pct-v)>0.001)throw Err('A RT de '+(pa?pa.nome:'este parceiro')+' é '+pBR(v)+'% — vem do "Tipo de parceria" dele (CRM › Parceiros › Editar). Não se digita aqui.');
  return f.call(this,pr,id,v)});
wrapA('addIndicador',f=>function(nome,tipo,doc){return f.call(this,nome,tipo,doc,0)});
wrapA('rtRecPct',f=>function(nid,pid,v){const pa=parcOf(pid);if(pa&&Math.abs(+v-pctParceiro(pa))>0.001)throw Err('A RT de '+pa.nome+' é '+pBR(pctParceiro(pa))+'% — vem do "Tipo de parceria" dele. Para mudar, mude o tipo no parceiro.');return f.apply(this,arguments)});
if(window.RTF2&&typeof RTF2.pct==='function'&&!RTF2.pct.__v301){const _p=RTF2.pct;RTF2.pct=function(pr,pid,v){const pa=parcOf(pid);if(!pa||Math.abs(+v-pctParceiro(pa))>0.001)throw Err((pa?'A RT de '+pa.nome+' é '+pBR(pctParceiro(pa))+'%. ':'')+'A RT vem do "Tipo de parceria" do parceiro (CRM › Parceiros › Editar) — não se digita.');return _p.apply(this,arguments)};RTF2.pct.__v301=1}

/* ═════════════ 5 · RT paga proporcional ao recebimento (D#8) ═════════════ */
const C=window.V123C;
if(C&&typeof C.modoPadrao==='function'&&!C.modoPadrao.__v301){
  const _mp=C.modoPadrao;C.modoPadrao=function(x){if(x&&x.papel==='rt')return {modo:'proporcional',meses:1};return _mp.apply(this,arguments)};C.modoPadrao.__v301=1;
  const _cfg=C.cfg;C.cfg=function(p,x){const c=_cfg.apply(this,arguments);if(x&&x.papel==='rt'&&c)c.modo='proporcional';return c};
  if(typeof C.modoCells==='function'){const _mc=C.modoCells;C.modoCells=function(p,x){if(x&&x.papel==='rt')return '<span class="sub" title="Regra: a RT é paga a cada parcela que o cliente paga — não se escolhe">Proporcional ao recebimento · a cada recebimento do cliente</span>';return _mc.apply(this,arguments)}}}
wrapA('setModoParceiro',f=>function(id,k,v){if(k==='modo'&&v!=='proporcional')throw Err('A RT é paga sempre proporcional ao recebimento (a cada parcela que o cliente paga) — não existe à vista nem mensal para RT.');if(k==='meses')return;return f.apply(this,arguments)});
wrapA('setModoPart',f=>function(pr,nome,k,v){const p=prop(pr);const nm=T(()=>decodeURIComponent(nome),nome);const x=p&&p.fin&&(p.fin.participantes||[]).find(y=>y.nome===nm);
  if(x&&x.papel==='rt'&&(k==='modo'||k==='meses'||k==='primeiro')&&!(k==='modo'&&v==='proporcional'))throw Err('A RT é paga sempre proporcional ao recebimento — não existe à vista nem mensal para RT.');return f.apply(this,arguments)});
function rtModoProporcional(){let n=0;(S.db.parceiros||[]).forEach(pa=>{if(pa&&pa.rt_modo!=='proporcional'){pa.rt_modo='proporcional';n++}});return n}

/* ═════════════ 6 · Fechamento novo começa vazio (B#7) e oportunidade → proposta (B#14) ═════════════ */
function fechVazio(p){const c=cliDe(p)||{};const fa=c.faturamento||{};
  return {forma:'',metodo:'',parcelas:'',sinal_pct:'',primeiro:'',nf_nome:fa.razao||c.nome||'',nf_cpf:fa.doc||'',v301_vazio:hoje()}}
function cliDe(p){if(!p)return null;const o=p.obra_id?T(()=>get('obras',p.obra_id),null):null;return (o&&T(()=>get('clientes',o.cliente_id),null))||(p.cliente_id&&T(()=>get('clientes',p.cliente_id),null))||(S.db.clientes||[]).find(c=>c.sigla===p.sigla)||null}
wrapA('novaProposta',f=>function(fx){const id=f.apply(this,arguments);T(()=>{const p=get('propostas',id);if(!p)return;
  if(p.linha!=='focal'){const fe=p.fechamento||{};p.fechamento=Object.assign(fechVazio(p),{termino:fe.termino,nf_end:fe.nf_end})}
  p.rt=rtDe(p)});return id});
wrapA('npIniciarFech',f=>function(pr){const p=prop(pr);if(!p)throw Err('Proposta não encontrada.');if(p.fechamento)return;p.fechamento=fechVazio(p);T(()=>put('propostas',p,'fechamento iniciado (em branco)'))});
wrapA('montarProposta',f=>function(nid){const pid=f.apply(this,arguments);T(()=>{const n=get('negociacoes',nid);const p=get('propostas',pid);if(!n||!p)return;
  /* a obra do negócio; sem ela, só a ÚNICA obra do cliente (regra "toda proposta mora numa obra"); com 2+ obras fica em branco para alguém escolher */
  const ob=n.obra_id&&T(()=>get('obras',n.obra_id),null);const obs=(S.db.obras||[]).filter(o=>o.cliente_id===(n.cliente_id||p.cliente_id));
  const certa=ob?ob.id:(obs.length===1?obs[0].id:null);
  if(p.obra_id!==certa){p.obra_id=certa;p.categoria=certa&&(S.db.propostas||[]).some(x=>x.obra_id===certa&&x.id!==p.id)?'Adicional':'Original';
    if(!certa)p.obra_v301='o negócio não diz a obra e o cliente tem '+obs.length+' obras — escolha a obra no Cadastro da proposta';
    T(()=>log('propostas',p.id,certa?'obra do negócio':'obra em branco — escolher no Cadastro',null,certa));T(()=>S.changed.add('propostas'))}
  p.rt=rtDe(p)});return pid});

/* ═════════════ 7 · VENDIDO: a porta (B#2 B#6 B#7 B#8) ═════════════ */
const focalBalcao=p=>p&&p.linha==='focal'&&!p.obra_id;
/* a loja Focal (venda de balcão, sem obra) usa a escolha feita UMA vez em Base › Empresas — nunca um padrão do sistema */
const regraFocal=()=>{const r=S.db.regras||{};return {equip:r.v301_focal_emissor_equip||null,serv:r.v301_focal_emissor_serv||null,filial:r.v301_focal_filial||null,exigeDoc:!!r.v301_focal_exige_cpf}};
V.setFocal=function(k,v){if(!['v301_focal_emissor_equip','v301_focal_emissor_serv','v301_focal_filial','v301_focal_exige_cpf'].includes(k))throw Err('Campo inválido.');if(k.includes('emissor')&&v&&!empGet(v))throw Err('Empresa não encontrada.');S.db.regras[k]=k==='v301_focal_exige_cpf'?!!v:(v||null);T(()=>log('params','empresas',k,null,v));salvar();T(()=>renderMain())};
function planoDaProposta(p){const rows=T(()=>window.__planoCom(p),null);return Array.isArray(rows)?rows:null}
function faltas(p){const f=p.fechamento||{};const out=[];
  /* 1 · CNPJ emissor */
  if(focalBalcao(p)&&!emissoresDe(p)){const rf=regraFocal();const pt=partes(p);if((pt.equip>0&&!rf.equip)||(pt.serv>0&&!rf.serv))out.push('o CNPJ que emite a nota da loja Focal (Base › Empresas › "Loja Focal emite por")')}
  else faltaEmissor(p).forEach(x=>out.push(x+' — escolha no Fechamento, quadro "CNPJ emissor"'));
  /* 2 · filial = estado da obra */
  if(focalBalcao(p)){if(!(T(()=>FIL.escolhida(p),false))&&!regraFocal().filial)out.push('a filial da loja Focal (Base › Empresas › "Loja Focal")')}
  else{const esc=T(()=>FIL.escolhida(p),false);
    if(!esc)out.push('a FILIAL desta venda — escolha no Fechamento, quadro "Filial desta proposta"');
    else{const fu=filialUF(p.filial);const ou=ufObra(p);
      if(!fu)out.push('a UF da filial '+p.filial+' (Base › Filiais)');
      else if(!ou.uf)out.push('o estado (UF) da obra — complete o endereço/cidade da obra para conferir com a filial '+p.filial);
      else if(fu!==ou.uf)out.push('filial do mesmo estado da obra: a obra é '+ou.uf+' ('+ou.de+') e a filial '+p.filial+' é '+fu)}}
  /* 3 · condições de pagamento */
  if(!String(f.forma||'').trim())out.push('a FORMA de pagamento');
  const n=f.forma==='À vista'?1:+f.parcelas;if(f.forma!=='À vista'&&!(Number.isInteger(n)&&n>=1))out.push('o Nº de PARCELAS');
  if(!f.primeiro)out.push('o 1º VENCIMENTO');
  const sp=f.sinal_pct===''||f.sinal_pct==null?0:+f.sinal_pct;if(!(sp>=0&&sp<=100))out.push('um sinal entre 0% e 100%');
  if(f.divisao==='custom'){const s=(f.pcts||[]).reduce((a,x)=>a+(+x||0),0);if(Math.abs(s-100)>0.01)out.push('a divisão das parcelas somar 100% (hoje '+pBR(s)+'%)')}
  if(String(f.forma||'').trim()&&f.primeiro){const rows=planoDaProposta(p);const soma=rows?rows.reduce((a,r)=>a+(+r.pct||0),0):0;if(!rows||!rows.length)out.push('um plano de pagamento (o total da proposta está zerado?)');else if(Math.abs(soma-100)>0.01)out.push('o plano de pagamento fechar em 100% (hoje '+pBR(soma)+'%)')}
  /* 4 · dados da nota */
  const nf=nfDe(p);if(!nf.nome)out.push('o NOME na nota fiscal');
  if(!nf.doc&&!(focalBalcao(p)&&!regraFocal().exigeDoc))out.push('o CPF/CNPJ da nota fiscal (cadastro do cliente ou Fechamento)');
  return out}
V.faltas=p=>faltas(prop(p));
function nfDe(p){const f=p.fechamento||{};const c=cliDe(p)||{};const fa=c.faturamento||{};return {nome:String(f.nf_nome||fa.razao||c.nome||'').trim(),doc:String(f.nf_cpf||fa.doc||'').trim(),end:String(f.nf_end||fa.endereco||'').trim()}}
const PEND={};
wrapA('vendido',f=>function(pr){const p=prop(pr);
  if(p&&p.estado==='aprovada_cliente'&&!(p.fin&&p.fin.confirmada)){const fx=faltas(p);
    if(fx.length)throw Err('Para marcar VENDIDO falta: '+fx.map((x,i)=>(i+1)+') '+x).join(' · ')+'.');
    const es=emissoresDe(p)||(focalBalcao(p)?Object.assign({},regraFocal(),{por:'Base › Empresas (loja Focal)',em:hoje()}):{});const pt=partes(p);
    const nf=nfDe(p);const fe=p.fechamento||{};
    PEND[p.id]={equip:pt.equip>0?es.equip:null,serv:pt.serv>0?es.serv:null,por:es.por||'',em:es.em||hoje(),nf,
      sinal:fe.sinal_pct===''||fe.sinal_pct==null?0:+fe.sinal_pct,parcelas:fe.forma==='À vista'?1:+fe.parcelas,primeiro:fe.primeiro,
      rt:recebedores(p).map(pa=>({id:pa.id,pct:pctParceiro(pa)})),rtTotal:rtDe(p),negada:negada(p)};
    if(focalBalcao(p)&&!T(()=>FIL.escolhida(p),false)&&regraFocal().filial){p.filial=regraFocal().filial;p.filial_em=hoje()}}
  const k=typeof pr==='object'?pr&&pr.id:pr;let r;
  try{r=f.apply(this,arguments)}catch(e){delete PEND[k];throw e}
  T(()=>aplica(pr));delete PEND[k];return r});
/* o que o Fechamento decidiu entra no p.fin antes de os títulos nascerem (e nada é inventado no caminho) */
function aplica(pr){const p=prop(pr);const P=p&&PEND[p.id];if(!P||!p.fin||P.feito)return;P.feito=true;const fi=p.fin;
  fi.emissor_equip=P.equip||null;fi.emissor_serv=P.serv||null;fi.emissores_por=P.por||T(()=>me().login,'comercial');fi.emissores_em=P.em||hoje();
  if(p.fechamento){delete p.fechamento.emissor_equip;delete p.fechamento.emissor_serv;delete p.fechamento.emissores_por;delete p.fechamento.emissores_em}
  delete fi.empresa;delete fi.emissores;
  fi.faturar_para=P.nf.nome;fi.cnpj=P.nf.doc;fi.faturar={outro:!!(P.nf.nome&&(cliDe(p)||{}).nome&&P.nf.nome!==(cliDe(p)||{}).nome),razao:P.nf.nome,doc:P.nf.doc,endereco:P.nf.end};
  fi.sinal_pct=P.sinal;fi.parcelas=P.parcelas;fi.primeiro=P.primeiro;
  /* RT: o % do tipo de cada parceiro (o mesmo que a margem mostrou) */
  if(P.negada){fi.indicadores=[];fi.indicador=''}
  else if(Array.isArray(fi.indicadores)&&fi.indicadores.length){fi.indicadores.forEach(x=>{const pa=parcOf(x.id);if(pa)x.pct=pctParceiro(pa)})}
  else if(P.rt.length&&P.rtTotal>0){fi.indicadores=P.rt.map(x=>({id:x.id,pct:x.pct}));fi.indicador=(parcOf(P.rt[0].id)||{}).nome||''}
  const d=Object.getOwnPropertyDescriptor(fi,'rt_pct');if(!(d&&d.get))fi.rt_pct=r2((fi.indicadores||[]).reduce((a,x)=>a+(+x.pct||0),0));
  const dr=Object.getOwnPropertyDescriptor(p,'rt');if(!(dr&&dr.get))p.rt=fi.rt_pct;
  T(()=>put('propostas',p,'VENDIDO: emissores, NF, condições e RT do Fechamento'))}
V.aplica=aplica;
/* parcelas ao centavo, o resto na última aberta (B#10) */
function centavos(pr){const p=prop(pr);if(!p||!p.fin)return 0;const ls=(S.db.lancamentos||[]).filter(l=>l.tipo==='receber'&&l.origem_id===p.id&&!/Aditivo/.test(l.categoria||''));if(!ls.length)return 0;
  let n=0;ls.forEach(l=>{if(l.pago_em)return;const v=r2(l.valor);if(v!==l.valor){l.valor=v;n++}});
  const diff=r2(T(()=>M.total(p),0)-ls.reduce((a,l)=>a+(+l.valor||0),0));const ab=ls.filter(l=>!l.pago_em).sort((a,b)=>String(a.vencimento||'').localeCompare(String(b.vencimento||'')));
  if(Math.abs(diff)>=0.01&&ab.length){const u=ab[ab.length-1];u.valor=r2(u.valor+diff);n++}
  if(n)T(()=>S.changed.add('lancamentos'));return n}
V.centavos=centavos;
wrapA('confirmarVenda',f=>function(pr){const p=prop(pr);T(()=>aplica(pr));const tinha=!!(p&&p.fin&&Object.prototype.hasOwnProperty.call(p.fin,'empresa'));
  const r=f.apply(this,arguments);
  T(()=>{const q=prop(pr);if(q&&q.fin&&!tinha)delete q.fin.empresa;centavos(pr)});return r});

/* ═════════════ 8 · telas ═════════════ */
const wrapS=(k,fn)=>{const f=SCREENS[k];if(typeof f!=='function')return;const w=function(){const h=f.apply(this,arguments);try{return typeof h==='string'?fn(h,arguments[0]):h}catch(e){console.warn('v301 '+k,e);return h}};w.__v301=1;Object.keys(f).forEach(x=>{try{w[x]=f[x]}catch(e){}});SCREENS[k]=w};
/* RT: todo campo de digitar vira o número travado */
function rtTravado(h){
  h=h.replace(/<input([^>]*?)onchange="run\(\(\)=>A\.setP\('([^']+)','rt',\+this\.value\),'RT \/ COMISSÃO salvo'\)"([^>]*)>/g,(m,a,id)=>{const p=prop(id);return `<input type="number" class="form-control form-control-sm" style="width:72px;font-weight:700" value="${p?rtDe(p):0}" disabled title="${E(travaMsg(p))}" data-v301rt="${E(id)}">`});
  h=h.replace(/<input([^>]*?)onchange="run\(\(\)=>A\.setFin\('([^']+)','rt_pct',\+this\.value\),''\)"([^>]*)>/g,(m,a,id)=>{const p=prop(id);return `<input type="number" class="form-control form-control-sm" value="${p?rtDe(p):0}" disabled title="${E(travaMsg(p))}" data-v301rt="${E(id)}">`});
  h=h.replace(/<input([^>]*?)onchange="run\(\(\)=>A\.setFech\('([^']+)','arquiteto_comissao',\+this\.value\),''\)"([^>]*)>/g,(m,a,id)=>{const p=prop(id);return `<input type="number" class="form-control form-control-sm" value="${p?rtDe(p):0}" disabled title="${E(travaMsg(p))}" data-v301rt="${E(id)}">`});
  /* RT paga: sem escolha */
  h=h.replace(/<select id="indm_[^"]*"[\s\S]*?<\/select>/g,'<span class="sub" title="Regra: a RT é paga a cada parcela recebida">Proporcional ao recebimento</span>');
  return h}
V.rtTravado=rtTravado;
['editor','np','nova','vendas','receber','fcontas','remuneracao','comissoes'].forEach(k=>wrapS(k,rtTravado));
/* Remuneração › Por proposta: os seletores antigos de "empresa emissora" / emissores saem (o lugar é Impostos › Emissores) */
wrapS('remuneracao',h=>h.replace(/<select class="form-select form-select-sm mt-1" onchange="run\(\(\)=>A\.(setEmissor|setEmpresa)\('([^']+)'[\s\S]*?<\/select>/g,(m,fn,id)=>{if(fn==='setEmissor'&&/'serv'/.test(m))return '';const es=emissoresDe(id);
  return `<div class="sub mt-1" style="font-size:12px" data-v301emissor="${E(id)}">CNPJ emissor: ${es?E(((empGet(es.equip)||{}).nome||'—')+' (equip.) · '+((empGet(es.serv)||{}).nome||'—')+' (serviço)'):'<b style="color:#b45309">não escolhido</b> — <a href="#/impostos">Impostos › Emissores</a>'}</div>`}));
/* o texto do v234 que prometia o padrão "3×, PIX, sinal 5%, 10 dias" */
['editor','np','nova'].forEach(k=>wrapS(k,h=>h.replace('Começa com o padrão do editor de hoje: parcelado em 3, PIX, sinal 5%, 1º vencimento em 10 dias — depois ajuste.','Começa em branco: preencha forma, parcelas e 1º vencimento — o sistema não inventa condições de pagamento.')));

/* Fechamento: quadro do CNPJ emissor, conferência da filial × UF da obra, pagamento sem padrão inventado */
if(typeof paneFechamento==='function'&&!paneFechamento.__v301){const _pf=paneFechamento;
  const w=function(p,R){let h=_pf.apply(this,arguments);if(typeof h!=='string'||!p)return h;try{
    const id=p.id;const f=p.fechamento||{};const vend=vendida(p);
    /* selects de forma / método sem escolha: opção vazia em vez de mostrar a 1ª como se estivesse escolhida */
    ['forma','metodo'].forEach(k=>{if(String(f[k]||'').trim())return;h=h.replace(`<select class="form-select form-select-sm" onchange="run(()=>A.setFech('${id}','${k}',this.value),'')">`,m=>m+'<option value="" selected disabled>— escolha —</option>')});
    /* tabela de títulos: o plano real (ao centavo), não um sinal de 5% suposto */
    h=h.replace(/<div class="mt-3"><table class="tbl"><thead><tr><th>Título<\/th>[\s\S]*?<\/table><\/div>/,()=>tabelaPlano(p));
    h=rtTravado(h);
    /* CNPJ emissor */
    const pt=partes(p);const es=emissoresDe(p)||{};const opts=(k,cur)=>`<option value="">— escolha —</option>`+ativas().filter(e=>!Array.isArray(e.emite)||!e.emite.length||e.emite.includes(k)).map(e=>`<option value="${E(e.id)}" ${cur===e.id?'selected':''}>${E(e.nome)} · ${E(e.regime_fiscal||e.regime||'a definir')}</option>`).join('');
    const card=`<div class="card p-3 mb-3" id="v301_emissor" data-equip="${E(es.equip||'')}" data-serv="${E(es.serv||'')}" style="border-left:4px solid ${faltaEmissor(p).length?'#d97706':'#198754'};display:block"><div class="sub" style="font-size:11px;font-weight:700;letter-spacing:.06em">CNPJ EMISSOR DESTA PROPOSTA</div><div class="sub mb-2" style="font-size:12px">Quem fatura cada parte da nota. Escolha obrigatória para o VENDIDO — o sistema não supõe nenhum CNPJ.</div>
      <div class="row g-2">${pt.equip>0?`<div class="col-md-6"><label class="sub">Equipamento · ${brl(pt.equip)}</label><select id="v301_eq_${E(id)}" class="form-select form-select-sm" ${vend?'disabled':''}>${opts('equip',es.equip)}</select></div>`:''}${pt.serv>0?`<div class="col-md-6"><label class="sub">Serviço · ${brl(pt.serv)}</label><select id="v301_sv_${E(id)}" class="form-select form-select-sm" ${vend?'disabled':''}>${opts('serv',es.serv)}</select></div>`:''}${!(pt.equip>0)&&!(pt.serv>0)?'<div class="col-12 sub">A proposta ainda não tem valor de equipamento nem de serviço.</div>':''}</div>
      ${vend?`<div class="sub mt-1" style="font-size:11.5px">Venda feita: troca só em Impostos › Emissores.</div>`:`<button class="btn-apple mt-2" onclick="run(()=>{const a=document.getElementById('v301_eq_${J(id)}'),b=document.getElementById('v301_sv_${J(id)}');return FTX.definirEmissores('${J(id)}',a?a.value||null:null,b?b.value||null:null)},'CNPJ emissor salvo')">Salvar CNPJ emissor</button>`}</div>`;
    /* filial × UF da obra (o quadro da filial já existe: acrescenta a conferência) */
    const fu=p.filial?filialUF(p.filial):'';const ou=ufObra(p);
    const conf=`<div class="sub mt-1" id="v301_uf" data-obra="${E(ou.uf)}" data-filial="${E(fu)}" style="font-size:11.5px;color:${ou.uf&&fu&&ou.uf===fu?'#198754':'#b45309'}">${ou.uf?`Obra em <b>${E(ou.uf)}</b> (${E(ou.de)})`:'Estado da obra desconhecido — complete o endereço/cidade da obra'} · ${p.filial&&T(()=>FIL.escolhida(p),false)?`filial ${E(p.filial)} = <b>${E(fu||'UF não cadastrada')}</b>${ou.uf&&fu?(ou.uf===fu?' ✓ mesmo estado':' ✗ estados diferentes — o VENDIDO não passa'):''}`:'filial ainda não escolhida'}</div>`;
    const i=h.indexOf('id="fil_fech"');if(i>=0){const k=h.lastIndexOf('<div',i);const fim=fechaDiv(h,k);if(fim>0)h=h.slice(0,fim-6)+conf+h.slice(fim-6)}
    /* pendências do VENDIDO, numa linha */
    const fx=!vend&&p.estado==='aprovada_cliente'?faltas(p):[];
    const aviso=fx.length?`<div class="card p-3 mb-3" id="v301_faltas" data-n="${fx.length}" style="border-left:4px solid #dc3545;display:block"><b>Antes do VENDIDO falta (${fx.length}):</b><ol class="mb-0 mt-1" style="font-size:12.5px">${fx.map(x=>`<li>${E(x)}</li>`).join('')}</ol></div>`:'';
    const at=h.indexOf('<div class="card p-3 mb-3"><h6>Dados do cliente e da nota fiscal</h6>');
    if(at>=0)h=h.slice(0,at)+aviso+card+h.slice(at);else h=aviso+card+h;
  }catch(e){console.warn('v301 fechamento',e)}return h};
  w.__v301=1;paneFechamento=w;try{window.paneFechamento=w}catch(e){}}
function fechaDiv(h,i){if(i<0)return -1;let d=0;const re=/<div\b|<\/div>/g;re.lastIndex=i;let m;while((m=re.exec(h))){d+=m[0]==='</div>'?-1:1;if(d===0)return m.index+6}return -1}
function tabelaPlano(p){const f=p.fechamento||{};const rt=rtDe(p);const bon=+p.bonificacao||0;
  if(!String(f.forma||'').trim()||!f.primeiro||(f.forma!=='À vista'&&!(+f.parcelas>=1)))return `<div class="mt-3 sub" id="v301_plano" data-ok="0" style="font-size:12.5px">Preencha <b>forma</b>, <b>nº de parcelas</b> e <b>1º vencimento</b> — os títulos aparecem aqui, ao centavo. Nada é suposto.</div>`;
  let ts=[];const tot=T(()=>M.total(p),0);try{ts=planoPagamento(p,tot)}catch(e){}
  ts=ts.map(t=>Object.assign({},t,{valor:r2(t.valor)}));const s=r2(ts.reduce((a,t)=>a+t.valor,0));if(ts.length&&Math.abs(r2(tot-s))>=0.01)ts[ts.length-1].valor=r2(ts[ts.length-1].valor+tot-s);
  const soma=r2(ts.reduce((a,t)=>a+t.valor,0));
  return `<div class="mt-3" id="v301_plano" data-ok="1" data-total="${r2(tot)}" data-soma="${soma}"><table class="tbl"><thead><tr><th>Título</th><th>Vencimento</th><th class="text-end">Valor</th><th class="text-end">Bonificação ${pBR(bon)}%</th><th class="text-end">RT ${pBR(rt)}%</th></tr></thead><tbody>${ts.map(t=>`<tr><td>${E(t.categoria)}</td><td>${E(dBR(t.vencimento))}</td><td class="text-end">${brl(t.valor)}</td><td class="text-end">${brl(t.valor*bon/100)}</td><td class="text-end">${brl(t.valor*rt/100)}</td></tr>`).join('')}<tr><td colspan="2"><b>${ts.length} título${ts.length===1?'':'s'} = total da proposta</b></td><td class="text-end"><b>${brl(soma)}</b></td><td></td><td></td></tr></tbody></table></div>`}

/* Base › Filiais: coluna UF */
wrapS('dbfiliais',h=>{filiais().forEach(f=>{const u=filialUF(f.nome);const sel=`<td><select class="form-select form-select-sm" style="width:auto" data-v301uf="${E(f.nome)}" onchange="run(()=>V301.setFilialUF('${J(f.nome)}',this.value),'UF da filial salva')"><option value="">—</option>${[...UFS].sort().map(x=>`<option ${x===u?'selected':''}>${x}</option>`).join('')}</select></td>`;
    h=h.replace(`<tr><td><b>${E(f.nome)}</b></td><td class="sub">`,`<tr><td><b>${E(f.nome)}</b></td>${sel}<td class="sub">`)});
  return h.replace('<th>Filial</th><th>Descrição</th>','<th>Filial</th><th>UF</th><th>Descrição</th>').replace(/<tr><td><b>Administrativo<\/b><\/td>/,'<tr><td><b>Administrativo</b></td><td class="sub">—</td>')
    .replace('Cada proposta escolhe a filial no Fechamento.','Cada proposta escolhe a filial no Fechamento — e ela tem de ser do mesmo estado (UF) da obra.')});

/* Base › Empresas: a tabela única */
const REGIMES=()=>T(()=>FTX.REGIMES.slice(),null)||['Simples Nacional','Lucro Real','Lucro Presumido','a definir'];
V.setEmpresa=function(id,k,v){const e=empGet(id);if(!e)throw Err('Empresa não encontrada.');
  if(k==='regime'){if(window.FTX&&FTX.setRegime)FTX.setRegime(e.id,v);else e.regime_fiscal=v;e.regime=v}
  else if(k==='emite_equip'||k==='emite_serv'){const t=k==='emite_equip'?'equip':'serv';e.emite=(e.emite||[]).filter(x=>x!==t);if(v)e.emite.push(t)}
  else if(k==='nome'||k==='cnpj'){if(k==='nome'&&!String(v||'').trim())throw Err('Informe o nome.');e[k]=String(v||'').trim();if(k==='nome')delete e.nome_fiscal}
  else throw Err('Campo inválido.');T(()=>log('params','empresas',k,null,e.nome+': '+v));salvar();T(()=>renderMain())};
V.addEmpresa=function(nome,cnpj){nome=String(nome||'').trim();if(!nome)throw Err('Informe o nome.');if(EMPS().some(e=>e&&nz(e.nome)===nz(nome)))throw Err('Essa empresa já existe.');
  EMPS().push({id:'e_'+Math.random().toString(36).slice(2,9),nome,cnpj:String(cnpj||'').trim(),regime:'a definir',regime_fiscal:'a definir',regime_fonte:'a definir',emite:['equip','serv']});T(()=>log('params','empresas','cadastrada',null,nome));salvar();T(()=>renderMain())};
const usoEmp=id=>(S.db.propostas||[]).filter(p=>p&&((p.fin&&(p.fin.emissor_equip===id||p.fin.emissor_serv===id))||(p.fechamento&&(p.fechamento.emissor_equip===id||p.fechamento.emissor_serv===id)))).length;
SCREENS.dbempresas=function(){const es=ativas();const rf=regraFocal();const hist=EMPS().filter(e=>e&&e.inativa);
  const row=e=>`<tr data-emp="${E(e.id)}"><td><input class="form-control form-control-sm" value="${E(e.nome)}" onchange="run(()=>V301.setEmpresa('${J(e.id)}','nome',this.value),'Salvo')"></td><td><input class="form-control form-control-sm mono" value="${E(e.cnpj||'')}" placeholder="00.000.000/0000-00" onchange="run(()=>V301.setEmpresa('${J(e.id)}','cnpj',this.value),'Salvo')"></td>
    <td><select class="form-select form-select-sm" onchange="run(()=>V301.setEmpresa('${J(e.id)}','regime',this.value),'Regime salvo')">${REGIMES().map(r=>`<option ${r===(e.regime_fiscal||'a definir')?'selected':''}>${E(r)}</option>`).join('')}</select></td>
    <td class="text-center"><input type="checkbox" ${(e.emite||[]).includes('equip')?'checked':''} onchange="run(()=>V301.setEmpresa('${J(e.id)}','emite_equip',this.checked),'Salvo')"></td><td class="text-center"><input type="checkbox" ${(e.emite||[]).includes('serv')?'checked':''} onchange="run(()=>V301.setEmpresa('${J(e.id)}','emite_serv',this.checked),'Salvo')"></td>
    <td class="text-end"><a href="#/impostos">${usoEmp(e.id).toLocaleString('pt-BR')}</a></td></tr>`;
  const sel=(k,cur,tipo)=>`<select class="form-select form-select-sm" style="width:auto" onchange="run(()=>V301.setFocal('${k}',this.value),'Salvo')"><option value="">— escolha —</option>${es.filter(e=>(e.emite||[]).includes(tipo)).map(e=>`<option value="${E(e.id)}" ${cur===e.id?'selected':''}>${E(e.nome)}</option>`).join('')}</select>`;
  const fsel=`<select class="form-select form-select-sm" style="width:auto" onchange="run(()=>V301.setFocal('v301_focal_filial',this.value),'Salvo')"><option value="">— escolha —</option>${T(()=>FIL.lista(),[]).map(n=>`<option ${rf.filial===n?'selected':''}>${E(n)}</option>`).join('')}</select>`;
  return (typeof head==='function'?head('Base de dados › Empresas','Os CNPJs que emitem nota. Cada proposta escolhe, no Fechamento, quem fatura o equipamento e quem fatura o serviço — o sistema nunca supõe.'):'<h4>Base de dados › Empresas</h4>')+
  `<div class="card p-0 mb-3" id="v301_empresas" data-n="${es.length}"><table class="tbl no-filter" style="width:100%"><thead><tr><th>Empresa</th><th>CNPJ</th><th>Regime</th><th class="text-center">Emite equip.</th><th class="text-center">Emite serviço</th><th class="text-end">Propostas</th></tr></thead><tbody>${es.map(row).join('')}</tbody></table></div>
  <div class="card p-3 mb-3"><h6 class="mb-1">Loja Focal (venda de balcão, sem obra)</h6><div class="sub mb-2" style="font-size:12px">A venda de balcão não passa pelo Fechamento: a loja usa a escolha feita aqui, uma vez, por alguém — nunca um padrão do sistema. Sem esta escolha a loja não marca VENDIDO.</div>
   <div class="d-flex flex-wrap gap-3 align-items-center" style="font-size:13px"><span>Equipamento: ${sel('v301_focal_emissor_equip',rf.equip,'equip')}</span><span>Serviço: ${sel('v301_focal_emissor_serv',rf.serv,'serv')}</span><span>Filial: ${fsel}</span><label><input type="checkbox" ${rf.exigeDoc?'checked':''} onchange="run(()=>V301.setFocal('v301_focal_exige_cpf',this.checked),'Salvo')"> exigir CPF na nota da loja</label></div></div>
  <div class="card p-3 mb-3"><h6 class="mb-2">Nova empresa</h6><div class="row g-2 align-items-end"><div class="col-md-5"><input id="v301_en" class="form-control form-control-sm" placeholder="Nome"></div><div class="col-md-4"><input id="v301_ec" class="form-control form-control-sm" placeholder="CNPJ"></div><div class="col-md-3"><button class="btn-apple w-100" onclick="run(()=>V301.addEmpresa(v301_en.value,v301_ec.value),'Empresa criada')">Adicionar</button></div></div><div class="sub mt-2" style="font-size:12px">Regime começa "a definir": enquanto não for definido, a empresa não pode faturar (não teria imposto apurado).</div></div>`+
  (hist.length?`<div class="sub" style="font-size:12px">Histórico (não aparecem para escolha): ${hist.map(e=>E(e.nome)+(e.nota_v301?' — '+E(e.nota_v301):'')).join(' · ')}</div>`:'')};
try{SEC_OF.dbempresas='bd';LABEL.dbempresas='Empresas';OWNER.dbempresas=OWNER.dblistas||'bd'}catch(e){}
try{const bd=NAV.find(s=>s.id==='bd');if(bd&&!bd.items.some(([k])=>k==='dbempresas')){const i=bd.items.findIndex(([k])=>k==='dbfiliais');bd.items.splice(i>=0?i:bd.items.length,0,['dbempresas','Empresas'])}}catch(e){}
/* Parâmetros: o cartão antigo de empresas (com "padrão equip./serv.") sai — o lugar é Base › Empresas */
wrapS('parametros',h=>{const i=h.indexOf('<h6 class="mb-0">Empresas (CNPJs) que emitem nota</h6>');if(i<0)return h;const k=h.lastIndexOf('<div class="card p-3 mb-3">',i);const fim=fechaDiv(h,k);if(k<0||fim<0)return h;
  return h.slice(0,k)+`<div class="card p-3 mb-3" id="v301_emp_link" style="display:block"><b>Empresas (CNPJs)</b> — agora ficam num lugar só: <a href="#/dbempresas">Base de dados › Empresas</a>. Sem "empresa padrão": cada proposta escolhe o CNPJ emissor no Fechamento.</div>`+h.slice(fim)});

/* ═════════════ 9 · migrações: só depois de a nuvem ter sido lida ═════════════ */
function migrar(){const m=mig();if(S.db.regras&&S.db.regras.v301_rt_enviadas==null)S.db.regras.v301_rt_enviadas='parceiro';const r={empresas:0,emissores:0,filiais:0,getters:0,rt:0,rtModo:0};
  T(()=>{r.empresas=unificaEmpresas()});T(()=>{r.emissores=migraEmissores()});T(()=>{r.filiais=ufFiliais()});
  T(()=>{r.getters=semGetters()});T(()=>{r.rt=espelhaTodas()});T(()=>{r.rtModo=rtModoProporcional()});
  m.ultima=hoje();const n=Object.values(r).reduce((a,x)=>a+(+x||0),0);if(n)salvar();V.ultimaMigracao=r;return r}
V.migrar=migrar;
function quandoPronto(fn){if(window.__TREINO||!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url){setTimeout(fn,1200);return}
  if(window.__v172pronto){setTimeout(fn,300);return}window.addEventListener('v172-pronta',()=>setTimeout(fn,500),{once:true})}
quandoPronto(()=>{T(migrar);setInterval(()=>T(()=>{ufFiliais();espelhaTodas()}),120000)});
/* os getters antigos (RT não gravada) saem já no arranque — não dependem da nuvem e não gravam nada sozinhos */
T(semGetters);
})();

/* v301b (10/12/2026) — Loja Focal: decisão do dono, 20/10/2026 — "vendas do Showroom/Focal saem pela TAAG Valverde até a
   contabilidade dizer outra coisa". Isso é a escolha dele (não um palpite), então vale como a escolha inicial da loja.
   Só preenche o que está vazio; quem mudar em Base › Empresas › "Loja Focal" manda. Filial: a filial de UF SP. */
(function(){
  function aplica(){try{
    if(typeof S==='undefined'||!S||!S.db)return;const r=S.db.regras=S.db.regras||{};if(r.v301b_focal)return;
    if(!r.v301_focal_emissor_equip)r.v301_focal_emissor_equip='e_matriz';
    if(!r.v301_focal_emissor_serv)r.v301_focal_emissor_serv='e_matriz';
    if(!r.v301_focal_filial){var fs=[];try{FIL.lista();fs=S.db.cad.filiais||[]}catch(e){}
      var sp=fs.find(function(f){return f&&String(f.uf||f.nome||'').toUpperCase()==='SP'});if(sp)r.v301_focal_filial=sp.nome||sp.id}
    r.v301_focal_origem='Decisão do dono 20/10/2026: Showroom/Focal emitem pela TAAG Valverde';r.v301b_focal=1;
    if(typeof save==='function')save()}catch(e){}}
  if(document.readyState==='complete')setTimeout(aplica,0);else window.addEventListener('load',function(){setTimeout(aplica,0)});
  setInterval(aplica,5000);
})();

/* v301c (10/12/2026) — Focal usa a mesma bonificação das outras unidades (4,5%, decisão do dono 10/12/2026).
   O padrão antigo da loja era 2%: se a Base ainda tiver exatamente esse valor antigo para Focal, ele sai e Focal segue o padrão. */
(function(){
  function aplica(){try{
    if(typeof S==='undefined'||!S||!S.db)return;const r=S.db.regras=S.db.regras||{};if(r.v301c_bonif)return;
    var u=r.bonificacao_unidade;if(u&&(+u.focal===2))delete u.focal;
    if(+r.incentivo_loja===2)r.incentivo_loja=null;
    r.v301c_bonif=1;if(typeof save==='function')save()}catch(e){}}
  if(document.readyState==='complete')setTimeout(aplica,0);else window.addEventListener('load',function(){setTimeout(aplica,0)});
  setInterval(aplica,5000);
})();
