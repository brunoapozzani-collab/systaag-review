/* =====================================================================================================
   v332 · AS 3 ABAS DO CRONOGRAMA QUE ESPERAVAM UMA OBRA (Bruno, 17/12/2026, 15:08 — "2-4 yes go ahead")
   A carga do Cronograma de projetos (v324) deixou 3 cronogramas "esperando ligar à obra". Decisões do Bruno:
     2. ECB - Caio Bandeira → cria a obra "ECB - Caio Bandeira" no cliente que já existe (Escritorio Caio Bandeira) e liga.
     3. LG - Leonardo Galvão (Retrofit) → o Retrofit ganha obra própria ("LG - Leonardo Galvão (Retrofit)") no cliente
        ARBO - Leonardo e Barbara Galvão; a proposta 13412 (Retrofit) passa para essa obra; o cronograma é ligado a ela.
        O estado da proposta (hoje "perdida") NÃO é mexido aqui — fica para o Bruno dizer qual é.
     4. Laura e Fabio Pinheiro → a obra 1468 é a mesma da 1205 (duplicada): o cliente "Laura e Fabio Pinheiro" é fundido em
        "LFP - Laura e Fábio Pinheiro" (mesma regra da Base › Fundir: tudo passa, o nome vira apelido, a ficha vazia vai para a
        Lixeira); tudo o que apontava para a obra 1468 passa para a 1205; a 1468 vai para a Lixeira (volta de lá se preciso);
        o cronograma é ligado à 1205.
   Obras novas nascem exatamente como as do botão "Nova obra" (Operação › Obras e clientes): mesmo formato, mig90, put().
   Roda UMA vez por base (marca S.db.__v332ajustes), nunca no Modo treino, só depois de a base compartilhada chegar.
   Desfazer: V332.desfazer() devolve cada registro mexido ao que era (cópia guardada antes de mexer) e tira as obras criadas. */
(function(){
'use strict';
if(window.__v332obrasprj)return;window.__v332obrasprj=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/\s+/g,' ').trim();
const clone=x=>JSON.parse(JSON.stringify(x));
const hoje=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')};
const A=k=>Array.isArray(S.db[k])?S.db[k]:[];

function novaObra(C,d){
  let row={id:(typeof uid==='function'?uid('OBR'):'OBR-'+Math.random().toString(36).slice(2,8)),...d,programador:'',etapas:[],docs:[],keypads:{},prog:{plataforma:''},contatos:[],agenda:[],projetos:[],
    entrega:{prevista:'',realizada:''},notas:[],fases:Object.fromEntries(C.FASES.map(([k])=>[k,{status:'Não iniciado',obs:''}])),
    entregaveis:C.ENTREGAVEIS.map(n=>({nome:n,status:'N/A',rev:'',enviado:''})),arquivosRecebidos:C.ARQ_RECEBIDOS.map(n=>({nome:n,recebido:'Não recebido',rev:''})),
    execucaoPlanilha:[],origem:'SYSTAAG · v332 (cronograma de projetos sem obra)',criadoEm:new Date().toISOString(),atualizadoEm:new Date().toISOString(),ativo:true};
  try{if(typeof mig90==='function')row=mig90(row)}catch(e){}row.v90=true;row.etapas=row.etapas||[];row.contatos=row.contatos||[];row.agenda=row.agenda||[];
  if(typeof put==='function')put('obras',row,'create');else S.db.obras.push(row);
  T(()=>C.audit('obras',row.id,'Obra criada (v332 · '+row.nome+')',row.id));return row}

function aplica(){try{
  if(treino()||typeof S==='undefined'||!S||!S.db||!window.COP)return;
  if(S.db.__v332ajustes)return;
  const C=window.COP;const crono=A('prj_cronogramas');if(!crono.length)return; /* a carga da v324 ainda não chegou */
  const antes=[],criadas=[],feito=[],pulado=[];
  const guarda=(t,r)=>{if(r&&!antes.some(a=>a.t===t&&a.id===r.id))antes.push({t,id:r.id,r:clone(r)})};
  const cliNome=re=>A('clientes').find(c=>c&&!c.merged_into&&!c.inativo&&re.test(norm(c.nome)));
  const cronoAba=re=>crono.find(r=>r&&!r._apagado&&re.test(norm(r.aba)));
  const liga=(r,o,motivo)=>{guarda('prj_cronogramas',r);r.obra_id=o.id;r.ligacao=Object.assign({},r.ligacao||{},{motivo,auto:false});
    r.eventos=r.eventos||[];r.eventos.unshift({em:new Date().toISOString(),quem:'Bruno (decisão 17/12)',txt:'Ligado à obra '+C.obraNome(o)+' — '+motivo});r.atualizadoEm=new Date().toISOString()};

  /* 2 · Caio Bandeira */
  T(()=>{const r=cronoAba(/caio bandeira/);if(!r){pulado.push('Caio Bandeira: cronograma não encontrado');return}if(r.obra_id){pulado.push('Caio Bandeira: já ligado');return}
    const cli=cliNome(/caio bandeira/);if(!cli){pulado.push('Caio Bandeira: cliente não encontrado');return}
    const o=novaObra(C,{nome:'ECB - Caio Bandeira',cliente_id:cli.id,propostasPlanilha:'',situacao:'Em andamento',escopo:'projeto',unidade:'SP',cidade:'',endereco:'',respObra:'',respProjetos:'',comercial:'',gerenciadora:'',arquitetura:'Caio Bandeira',engenharia:'',luminotecnico:'',consolidadoArq:'não',briefing:'não',plataforma:'',urgencia:'Normal',ambientes:[],sistemas:[],obs:'Criada para o cronograma de projetos da planilha (aba "'+r.aba+'").'});
    criadas.push(o.id);liga(r,o,'obra criada para este cronograma (Bruno, 17/12)');feito.push('Caio Bandeira → obra nova '+o.id)},null);

  /* 3 · Leonardo Galvão (Retrofit) */
  T(()=>{const r=cronoAba(/retrofit/);if(!r){pulado.push('Retrofit: cronograma não encontrado');return}if(r.obra_id){pulado.push('Retrofit: já ligado');return}
    const cli=cliNome(/arbo.*galvao/)||cliNome(/leonardo.*galvao/);if(!cli){pulado.push('Retrofit: cliente ARBO não encontrado');return}
    const p=A('propostas').find(x=>x&&String(x.numero||'')==='13412');
    const o=novaObra(C,{nome:'LG - Leonardo Galvão (Retrofit)',cliente_id:cli.id,propostasPlanilha:'13412',situacao:'Em andamento',escopo:'sistema completo',unidade:'SP',cidade:'',endereco:'',respObra:'',respProjetos:'',comercial:'',gerenciadora:'',arquitetura:'',engenharia:'',luminotecnico:'',consolidadoArq:'não',briefing:'não',plataforma:'',urgencia:'Normal',ambientes:[],sistemas:[],obs:'Retrofit de Leonardo e Barbara Galvão — obra própria (a obra ARBO 1036 está cancelada). Criada para o cronograma de projetos (aba "'+r.aba+'").'});
    criadas.push(o.id);
    if(p){guarda('propostas',p);const de=p.obra_id;p.obra_id=o.id;p.cliente_id=p.cliente_id||cli.id;T(()=>log('propostas',p.id,'v332: proposta 13412 (Retrofit) passou da obra '+de+' para a obra própria '+o.id))}
    else pulado.push('Retrofit: proposta 13412 não encontrada (obra criada mesmo assim)');
    liga(r,o,'obra própria do Retrofit (Bruno, 17/12)');feito.push('Retrofit → obra nova '+o.id+(p?' + proposta 13412':''))},null);

  /* 4 · Laura e Fabio Pinheiro: 1468 é a mesma da 1205 */
  T(()=>{const r=cronoAba(/laura e fabio pinheiro/);if(!r){pulado.push('Laura: cronograma não encontrado');return}
    const nome=o=>norm(C.obraNome(o));
    const ganha=A('obras').find(o=>o&&!o.merged_into&&/(^|\D)1205(\D|$)/.test(C.obraNome(o))&&/laura/.test(nome(o)));
    const perde=A('obras').find(o=>o&&!o.merged_into&&/(^|\D)1468(\D|$)/.test(C.obraNome(o))&&/laura/.test(nome(o)));
    if(!ganha){pulado.push('Laura: obra 1205 não encontrada');return}
    if(perde&&perde!==ganha){
      const cg=ganha.cliente_id,cp=perde.cliente_id;
      /* tudo o que aponta para a obra 1468 passa para a 1205 (todas as tabelas, exceto a própria obra) */
      /* menos as atividades-padrão ainda intocadas ("Aguardando", sem data, 0%): a 1468 tinha 34 geradas da proposta 13336 II
         (enviada) e a 1205 já tem as suas — elas vão com a 1468 para a Lixeira, de onde podem voltar */
      const intocada=x=>/aguardando|n[aã]o iniciad/i.test(String(x.status||''))&&!(+x.pct>0)&&!x.inicioReal&&!x.fimReal&&!x.inicio&&!(x.apontamentos||[]).length;
      let movidos=0,ficam=0;Object.keys(S.db).forEach(k=>{const a=S.db[k];if(!Array.isArray(a))return;a.forEach(x=>{if(!x||typeof x!=='object'||x===perde)return;
        if(x.obra_id!==perde.id)return;if(k==='atividades'&&intocada(x)){ficam++;return}guarda(k,x);x.obra_id=ganha.id;movidos++})});
      guarda('obras',ganha);
      const pp=String(perde.propostasPlanilha||'').trim();if(pp&&String(ganha.propostasPlanilha||'').indexOf(pp)<0)ganha.propostasPlanilha=[ganha.propostasPlanilha,pp].filter(Boolean).join(' / ');
      ganha.fundidas=(ganha.fundidas||[]).concat([{id:perde.id,nome:C.obraNome(perde),em:hoje(),por:'v332 (Bruno, 17/12)',movidos}]);
      /* cliente duplicado: mesma regra da Base › Fundir */
      if(cp&&cg&&cp!==cg){const X=A('clientes').find(c=>c.id===cp),Y=A('clientes').find(c=>c.id===cg);
        if(X&&Y){guarda('clientes',X);guarda('clientes',Y);
          const mv={obras:[],propostas:[],negociacoes:[],historico:[]};
          A('obras').forEach(o=>{if(o.cliente_id===cp){guarda('obras',o);o.cliente_id=cg;mv.obras.push(o.id)}});
          A('propostas').forEach(p=>{if(p.cliente_id===cp){guarda('propostas',p);p.cliente_id=cg;mv.propostas.push(p.id)}});
          A('negociacoes').forEach(n=>{if(n.cliente_id===cp){guarda('negociacoes',n);n.cliente_id=cg;mv.negociacoes.push(n.id)}});
          A('historico_cliente').forEach(h=>{if(h.cli===cp){guarda('historico_cliente',h);h.cli=cg;mv.historico.push(h.id)}});
          Y.aliases=Array.isArray(Y.aliases)?Y.aliases:[];[X.nome,...(X.aliases||[])].forEach(n=>{if(n&&n!==Y.nome&&!Y.aliases.includes(n))Y.aliases.push(n)});
          Y.parceiros=Array.isArray(Y.parceiros)?Y.parceiros:[];(X.parceiros||[]).forEach(p=>{if(p&&p.id&&!Y.parceiros.some(q=>q.id===p.id))Y.parceiros.push(p)});
          Y.fundidos=Array.isArray(Y.fundidos)?Y.fundidos:[];Y.fundidos.push({id:cp,nome:X.nome,sigla:X.sigla||'',em:hoje(),por:'v332 (Bruno, 17/12)',moveu:mv});
          let foi=false;T(()=>{const pl=V155.plano('clientes',cp);if(pl&&!pl.bloqs.length){V155.mover(pl);foi=true}},null);
          if(!foi){X.inativo=true;X.merged_into=cg;X.fundido_em=hoje()}
          feito.push('Laura: cliente "'+X.nome+'" fundido em "'+Y.nome+'"'+(foi?' (ficha vazia na Lixeira)':''))}}
      /* a obra 1468 (vazia agora) vai para a Lixeira; se a Lixeira recusar, fica marcada como fundida na 1205 */
      guarda('obras',perde);let foiO=false;T(()=>{const pl=V155.plano('obras',perde.id);if(pl&&!pl.bloqs.length){V155.mover(pl);foiO=true}},null);
      if(!foiO){perde.ativo=false;perde.inativo=true;perde.merged_into=ganha.id;perde.fundido_em=hoje()}
      T(()=>C.audit('obras',ganha.id,'v332: obra '+perde.id+' (1468) fundida nesta obra — '+movidos+' registro(s) passaram',ganha.id));
      feito.push('Laura: obra 1468 ('+perde.id+') fundida na 1205 ('+ganha.id+') · '+movidos+' registro(s) passaram · '+ficam+' atividade(s)-padrão intocada(s) foram com a 1468'+(foiO?' · 1468 na Lixeira':' · 1468 marcada como fundida'))}
    if(r.obra_id!==ganha.id)liga(r,ganha,'a 1468 era a mesma obra da 1205 (Bruno, 17/12)');feito.push('Laura → cronograma ligado à 1205')},null);

  S.db.__v332ajustes={em:new Date().toISOString(),feito,pulado,criadas,antes};
  T(()=>log('obras','v332','Cronogramas sem obra: '+feito.join(' · ')+(pulado.length?' · pulado: '+pulado.join(' · '):'')));
  T(()=>save());console.info('v332',{feito,pulado});T(()=>renderMain());
}catch(e){console.error('v332',e)}}

window.V332={aplica,desfazer(){const m=S.db.__v332ajustes;if(!m||!m.antes)return false;
  (m.antes||[]).forEach(({t,id,r})=>{const a=A(t);const i=a.findIndex(x=>x&&x.id===id);if(i>=0)a[i]=clone(r);else a.push(clone(r))});
  S.db.obras=A('obras').filter(o=>!(m.criadas||[]).includes(o.id));
  m.desfeito=new Date().toISOString();m.antes=[];m.criadas=[];T(()=>save());T(()=>renderMain());return true}};
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(aplica,3200);
else if(window.__v172pronto)setTimeout(aplica,1500);
else window.addEventListener('v172-pronta',()=>setTimeout(aplica,1500),{once:true});
})();
