/* v300 · unir os clientes repetidos "claros" (Bruno, 10/12/2026)
   Roda UMA vez, no navegador, numa aba do SYSTAAG já aberta (perfil Gestor).
   Regra de "claro": mesmo nome; no máximo um dos cadastros tem obras/propostas; cidades não se contradizem.
   O cadastro que tem obras/propostas FICA; o outro (só negociação do Pipeline) tem as negociações e as anotações do
   histórico passadas para o que fica, o nome dele vira apelido (alias), e ele vai para a Lixeira (restaurável).
   Antes de gravar: (1) cópia da base inteira em Zona de risco (V139.guardar); (2) S.db._v300_undo com o estado
   anterior de cada registro tocado. Nada de dado de cliente fica no repositório.
   Uso:  await V300U.ensaio()   → só conta, não grava
         await V300U.gravar()   → grava (pede os ids do ensaio) */
(function(){
'use strict';
const nb=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase().replace(/\s+/g,' ').trim()
  .replace(/^[a-z0-9]{1,6}\s*-\s*/,'').replace(/[^a-z0-9 ]/g,' ').replace(/\s+/g,' ').trim();
const clone=o=>JSON.parse(JSON.stringify(o));
function plano(){const db=S.db;const by={};db.clientes.forEach(c=>{const k=nb(c.nome);if(k)(by[k]=by[k]||[]).push(c)});
  const out=[];Object.values(by).filter(a=>a.length>1).forEach(g=>{
    const info=g.map(c=>{const ob=db.obras.filter(o=>o.cliente_id===c.id);const oi=new Set(ob.map(o=>o.id));
      return{c,ob:ob.length,pr:db.propostas.filter(p=>p.cliente_id===c.id||oi.has(p.obra_id)).length,ng:db.negociacoes.filter(n=>n.cliente_id===c.id).length,cid:(c.cidade||'').toLowerCase()}});
    const proj=info.filter(x=>x.ob+x.pr>0);const cids=new Set(info.map(x=>x.cid).filter(Boolean));
    if(proj.length<=1&&cids.size<=1){const t=proj[0]||info.slice().sort((a,b)=>b.ng-a.ng)[0];out.push({alvo:t.c.id,outros:info.filter(x=>x!==t).map(x=>x.c.id)})}});
  return out}
function conta(p){const db=S.db;const os=new Set(p.flatMap(x=>x.outros));
  return{grupos:p.length,saem:os.size,negociacoes:db.negociacoes.filter(n=>os.has(n.cliente_id)).length,
    historico:(db.historico_cliente||[]).filter(e=>os.has(e.cli)).length,
    obrasOuPropostasNosQueSaem:db.obras.filter(o=>os.has(o.cliente_id)).length+db.propostas.filter(x=>os.has(x.cliente_id)).length}}
window.V300U={
  async ensaio(){const p=plano();window.__v300u=p;return conta(p)},
  async gravar(){
    const p=window.__v300u;if(!p)throw new Error('rode o ensaio antes');
    const c0=conta(p);if(c0.obrasOuPropostasNosQueSaem)throw new Error('um cadastro que sairia tem obra/proposta — parado');
    if(!(window.V155&&V155.pode&&V155.pode()))throw new Error('sem a permissão Excluir registros');
    const db=S.db,os=new Set(p.flatMap(x=>x.outros));
    if(window.V139&&typeof V139.guardar==='function')V139.guardar('antes de unir clientes repetidos (v300)');
    db._v300_undo={quando:new Date().toISOString(),plano:clone(p),
      clientes:db.clientes.filter(c=>p.some(x=>x.alvo===c.id||x.outros.includes(c.id))).map(clone),
      negociacoes:db.negociacoes.filter(n=>os.has(n.cliente_id)).map(clone),
      historico:(db.historico_cliente||[]).filter(e=>os.has(e.cli)).map(clone)};
    let ok=0;const falhas=[];
    for(const g of p){const alvo=db.clientes.find(c=>c.id===g.alvo);if(!alvo){falhas.push(g.alvo);continue}
      for(const oid of g.outros){const o=db.clientes.find(c=>c.id===oid);if(!o){falhas.push(oid);continue}
        db.negociacoes.filter(n=>n.cliente_id===oid).forEach(n=>{put('negociacoes',{...n,cliente_id:alvo.id},'v300: negociação passou para '+(alvo.sigla||alvo.nome))});
        (db.historico_cliente||[]).filter(e=>e.cli===oid).forEach(e=>{put('historico_cliente',{...e,cli:alvo.id},'v300: anotação passou para '+(alvo.sigla||alvo.nome))});
        const al=Array.isArray(alvo.aliases)?alvo.aliases.slice():String(alvo.aliases||'').split(',').map(s=>s.trim()).filter(Boolean);
        [o.nome,o.sigla].filter(Boolean).forEach(x=>{if(!al.includes(x)&&x!==alvo.nome&&x!==alvo.sigla)al.push(x)});
        const pa=Array.isArray(alvo.parceiros)?alvo.parceiros.slice():[];(Array.isArray(o.parceiros)?o.parceiros:[]).forEach(x=>{if(!pa.some(y=>y.id===x.id))pa.push(x)});
        const novo={...alvo,aliases:al,parceiros:pa,arquiteto:alvo.arquiteto||o.arquiteto||'',arquiteto_id:alvo.arquiteto_id||o.arquiteto_id||'',cidade:alvo.cidade||o.cidade||'',origem:alvo.origem||o.origem||''};
        put('clientes',novo,'v300: unido com '+(o.sigla||o.nome));Object.assign(alvo,novo);
        const x=V155.plano('clientes',oid);V155.mover(x);ok++}}
    try{save()}catch(e){}
    return{unidos:ok,falhas,depois:conta(plano())}}
};
})();
