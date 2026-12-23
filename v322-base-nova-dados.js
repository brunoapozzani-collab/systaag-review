/* =====================================================================================================
   v322 · BASE NOVA — leitura da Base (uma função por número)
   Tudo o que as telas novas mostram sai daqui, e isto só lê S.db. Os índices são refeitos a cada tela desenhada, então
   nada fica guardado numa cópia. "Livre para vender" é o que o classificador do sistema (bucketOf) chama de livre:
   consignado e patrimônio nunca entram (regra de 01/12).
   Também mora aqui "O que falta": cada buraco da Base como uma lista de registros — o número do cartão é o tamanho da
   lista que ele abre.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v322bndados)return;window.__v322bndados=true;
const BN=window.BN;if(!BN||typeof S==='undefined'||!S.db)return;
const {T,norm,f,R,dt,U,E}=BN;
const A=k=>Array.isArray(S.db[k])?S.db[k]:[];
const vivo=r=>r&&!r.inativo&&!r.merged_into;
let C=null;
const push=(m,k,v)=>{if(k==null||k==='')return;let a=m.get(k);if(!a)m.set(k,a=[]);a.push(v)};

/* estados e nomes */
const EST={concluida:['concluída','#15803d'],aprovada_cliente:['aprovada pelo cliente','#2563eb'],em_obra:['em obra','#b45309'],vendida:['vendida','#7c3aed'],enviada:['enviada','#64748b'],perdida:['perdida','#b91c1c'],alternativa:['alternativa','#64748b'],rascunho:['rascunho','#64748b'],em_prevendas:['em pré-vendas','#64748b'],revisao:['em revisão','#64748b']};
const LIN={taag:['TAAG','#2563eb'],posvenda:['Pós-venda','#0d9488'],focal:['Focal','#be185d'],acustica:['Acústica','#7c3aed']};
const EC={livre:'#15803d',entregue:'#0d9488',consignado:'#b45309','patrimônio':'#475569'};
const VEND=new Set(['vendida','em_obra','concluida','aprovada_cliente']);
const tipoPV=n=>/^110-/.test(n)?'OS da Central':/^501-/.test(n)?'Plano de serviço':'Atendimento';
/* estado da unidade como a pessoa lê: a natureza manda (consignado e patrimônio nunca são "livre") */
const estU=u=>u.natureza==='consignado'?'consignado':u.natureza==='patrimonio'?'patrimônio':(T(()=>bucketOf(u),u.estado)==='livre'?'livre':(u.estado==='entregue'?'entregue':(u.estado==='livre'&&T(()=>emShowroom(u),false)?'showroom':(u.estado||'—')))); /* v367: livre no showroom de exposição = showroom (não é vendável) */
const SOBRE_COMUM=new Set(['silva','santos','oliveira','souza','sousa','lima','pereira','costa','ferreira','almeida','carvalho','gomes','martins','rocha','ribeiro','alves','rodrigues','fernandes','araujo','barbosa','cardoso','teixeira','moreira','correia','castro','andrade','machado','mendes','nunes','vieira','monteiro','moraes','freitas','campos','junior','filho','neto','casa','apto','loja','showroom','residencia','escritorio','obra','stand','instituto','hotel']);
const sobrenome=n=>{const w=norm(String(n).replace(/\([^)]*\)/g,' ').split(/\s[-–—]\s/)[0]).replace(/[^a-z ]/g,' ').split(' ').filter(x=>x.length>=5&&!SOBRE_COMUM.has(x));return w.length>1?w[w.length-1]:''};

function monta(){
  const c={};
  c.clientes=A('clientes').filter(vivo);c.obras=A('obras').filter(vivo);c.props=A('propostas').filter(Boolean);
  c.parceiros=A('parceiros').filter(vivo);c.parcTodos=A('parceiros').filter(Boolean);c.pessoas=A('pessoas').filter(Boolean);
  c.produtos=A('produtos').filter(Boolean);c.unidades=A('unidades').filter(Boolean);c.negs=A('negociacoes').filter(Boolean);
  c.cliPor=new Map(c.clientes.map(x=>[x.id,x]));c.obraPor=new Map(c.obras.map(x=>[x.id,x]));c.propPor=new Map(c.props.map(x=>[x.id,x]));
  c.parcPor=new Map(c.parcTodos.map(x=>[x.id,x]));c.parcNome=new Map();c.parcTodos.forEach(x=>{const k=norm(x.nome).trim();if(k&&!c.parcNome.has(k))c.parcNome.set(k,x)});c.memo=new Map();c.prodPor=new Map(c.produtos.map(x=>[x.id,x]));c.pesPor=new Map(c.pessoas.map(x=>[x.id,x]));
  c.obrasDe=new Map();c.obras.forEach(o=>push(c.obrasDe,o.cliente_id,o));
  c.propsObra=new Map();c.propsCli=new Map();c.propCli=p=>p.cliente_id&&c.cliPor.has(p.cliente_id)?p.cliente_id:T(()=>c.obraPor.get(p.obra_id).cliente_id,null);
  c.props.forEach(p=>{if(p.obra_id&&c.obraPor.has(p.obra_id))push(c.propsObra,p.obra_id,p);push(c.propsCli,c.propCli(p),p)});
  c.negsCli=new Map();c.negs.forEach(n=>push(c.negsCli,n.cliente_id,n));
  c.histCli=new Map();A('historico_cliente').forEach(h=>push(c.histCli,h.cli,h));
  c.unProp=new Map();c.unProd=new Map();c.unidades.forEach(u=>{push(c.unProp,u.proposta_id,u);push(c.unProd,u.produto_id,u)});
  c.itProp=new Map();A('itens').forEach(i=>push(c.itProp,i.proposta_id,i));
  c.atCli=new Map();
  /* possíveis duplicados: o mesmo sobrenome incomum em mais de um cliente (sugestão, a pessoa decide) */
  const g=new Map();c.clientes.forEach(x=>push(g,sobrenome(x.nome),x.id));c.dup=new Map();g.forEach((ids,k)=>{if(k&&ids.length>1&&ids.length<=8)ids.forEach(id=>c.dup.set(id,ids.filter(y=>y!==id)))});
  /* parceiros de cada cliente (ids) */
  c.parcCli=x=>{const ids=[];(x.parceiros||[]).forEach(p=>{if(p&&p.id&&!ids.includes(p.id))ids.push(p.id)});if(x.arquiteto_id&&!ids.includes(x.arquiteto_id))ids.push(x.arquiteto_id);return ids.map(id=>{let p=c.parcPor.get(id);if(p&&p.merged_into)p=c.parcPor.get(p.merged_into)||p;return p}).filter(Boolean)};
  c.cliParc=new Map();c.clientes.forEach(x=>c.parcCli(x).forEach(p=>push(c.cliParc,p.id,x)));
  /* locais em árvore */
  c.locais=A('locais').filter(l=>l&&!l.inativo);c.locPor=new Map(c.locais.map(l=>[l.id,l]));c.locFilhos=new Map();c.locais.forEach(l=>push(c.locFilhos,l.pai||'raiz',l));
  c.unLoc=new Map();c.unidades.forEach(u=>{if(u.loc_id)push(c.unLoc,u.loc_id,u)});
  c.locCaminho=id=>{const p=[];let l=c.locPor.get(id),n=0;while(l&&n++<8){p.unshift(l.nome);l=c.locPor.get(l.pai)}return p.join(' › ')};
  c.locTotal=id=>{let n=(c.unLoc.get(id)||[]).length;(c.locFilhos.get(id)||[]).forEach(k=>{n+=c.locTotal(k.id)});return n};
  return c}
/* os índices valem enquanto a Base não muda: qualquer save() ou troca de tamanho das listas refaz tudo */
let SIG='',SV=0;
const sig=()=>{const d=S.db;return SV+'|'+['clientes','obras','propostas','unidades','parceiros','pessoas','produtos','negociacoes','itens','lixeira','auditoria','fornecedores','lancamentos','historico_cliente','locais','kits'].map(k=>Array.isArray(d[k])?d[k].length:0).join(',')};
let DBREF=null;
const D=BN.D={limpa(force){if(force===true){C=null;return}const g=sig();if(g!==SIG||DBREF!==S.db){C=null;SIG=g;DBREF=S.db}},muda(){SV++;C=null},get c(){return C||(C=monta())},EST,LIN,EC,VEND,tipoPV,estU};
try{if(typeof window.save==='function'&&!window.save.__bn){const _s=window.save;const g=function(){SV++;C=null;return _s.apply(this,arguments)};g.__bn=1;window.save=g}}catch(e){}

const memo=(k,fn)=>{const m=D.c.memo;if(!m.has(k))m.set(k,fn());return m.get(k)};
/* ───────── leituras por registro ───────── */
D.cliStats=x=>memo('cs:'+x.id,()=>{const c=D.c,ps=c.propsCli.get(x.id)||[],obs=c.obrasDe.get(x.id)||[],ng=c.negsCli.get(x.id)||[],h=c.histCli.get(x.id)||[];
  return {obs,ps,ng,h,un:ps.reduce((a,p)=>a+(c.unProp.get(p.id)||[]).length,0)}});
D.cliUn=x=>memo('cu:'+x.id,()=>{const s=D.cliStats(x),u=[];Object.keys(LIN).forEach(l=>{if(s.ps.some(p=>p.linha===l)||s.ng.some(n=>n.frente===l))u.push(l)});if(!u.length&&/Painel|Pipeline/i.test(x.origem||''))u.push('taag');if(!u.length&&/AT/.test(x.origem||''))u.push('posvenda');return u});
/* valor da proposta: o valor de venda gravado; nas vendas feitas no sistema, o total do plano; senão, o total que o Comercial calcula */
D.propVal=p=>memo('pv:'+p.id,()=>{const v=+p.valor_venda||+T(()=>p.fin.plano.tot,0)||0;if(v)return v;if(!(p.blocos||[]).length)return 0;const t=+T(()=>M.total(p),0);return isFinite(t)&&t>0?t:0});
D.propUn=p=>(D.c.unProp.get(p.id)||[]);
/* itens da proposta: os da própria proposta (blocos) valem primeiro; sem eles, as linhas da tabela de itens (planilha de compras) */
D.propIt=p=>memo('pi:'+p.id,()=>{const b=[];(p.blocos||[]).forEach(bl=>(bl.itens||[]).forEach(i=>{if(i&&!i.ocultar)b.push(i)}));return b.length?b:(D.c.itProp.get(p.id)||[])});
D.propEst=p=>EST[p.estado]||[p.estado||'sem estado','#64748b'];
D.propLin=p=>LIN[p.linha]||[p.linha||'—','#64748b'];
D.vendida=p=>VEND.has(p.estado);
D.plano=p=>T(()=>p.fin.plano_pag,[])||[];
D.parcProp=p=>{const c=D.c;const id=T(()=>p.fin.indicador_id)||p.indicador_id||p.parceiro_id||T(()=>p.fontes.indicador_id);if(id&&c.parcPor.has(id))return c.parcPor.get(id);
  const nome=T(()=>p.fin.indicador)||T(()=>p.fontes.indicador)||'';if(nome){const a=c.parcNome.get(norm(nome).trim());if(a)return a}return null};
D.prodUn=p=>(D.c.unProd.get(p.id)||[]);
D.prodLiv=p=>memo('pl:'+p.id,()=>D.prodUn(p).filter(u=>estU(u)==='livre').length);
D.prodCod=p=>String(p.nome||p.id).split(' — ')[0];
D.prodCat=p=>p.categoria_comercial||p.categoria||'';
D.unLocal=u=>u.loc_id&&D.c.locPor.has(u.loc_id)?D.c.locCaminho(u.loc_id):(u.local||'sem local');
D.unLocalCurto=u=>u.estado==='entregue'?'Casa do cliente':(u.loc_id&&D.c.locPor.has(u.loc_id)?D.c.locPor.get(u.loc_id).nome:(u.local||'sem local'));
D.pesAtiva=p=>p.ativo!==false&&!p.desligado;
D.pesRegra=p=>!!(p.com_nivel||(p.com_regras&&(Array.isArray(p.com_regras)?p.com_regras.length:Object.keys(p.com_regras).length)));
D.pesDep=p=>p.departamento||p.dep||'';
D.parcTipo=p=>p.rt_tipo||'';
D.rtTipos=()=>T(()=>S.db.regras.rt_tipos,{})||{};
D.nomeCli=id=>T(()=>D.c.cliPor.get(id).nome,'');
D.usuarioDe=p=>A('usuarios').find(u=>u.pessoa_id===p.id&&u.ativo!==false)||A('usuarios').find(u=>u.pessoa_id===p.id)||null;
D.perfil=id=>A('perfisAcesso').find(x=>x.id===id)||null;
D.fornTexto=()=>{const m=new Map();D.c.produtos.forEach(p=>{const t=String(p.fornecedor||'').trim();if(!t)return;const k=norm(t).replace(/\s+/g,'');let g=m.get(k);if(!g)m.set(k,g={nome:t.toUpperCase().replace(/\s+/g,' '),graf:new Set(),n:0});g.graf.add(t);g.n++});return [...m.values()].sort((a,b)=>b.n-a.n)};

/* ───────── números da casa (usados em mais de uma tela: sempre a mesma função) ───────── */
D.n=()=>memo('n',()=>{const c=D.c,u=c.unidades;const by={};u.forEach(x=>{const k=estU(x);by[k]=(by[k]||0)+1});const B=k=>by[k]||0;
  return {clientes:c.clientes.length,parceiros:c.parceiros.length,pessoas:c.pessoas.length,pesAtivas:c.pessoas.filter(D.pesAtiva).length,fornecedores:A('fornecedores').length,
    produtos:c.produtos.length,kits:A('kits').length,servicos:A('catserv').length,unidades:u.length,locais:c.locais.length,
    livre:B('livre'),entregue:B('entregue'),consignado:B('consignado'),patrimonio:B('patrimônio'),
    obras:c.obras.length,props:c.props.length,negs:c.negs.length,itens:A('itens').length,empresas:T(()=>S.db.regras.empresas.length,0),contas:A('contas').length,plano:T(()=>S.db.fin.plano.length,0)}});

/* ───────── O que falta: cada buraco = uma lista ───────── */
const liCli=x=>[U('bcliente',x.id),x.nome,(x.sigla||'')+(x.cidade?' · '+x.cidade:'')];
const liPar=x=>[U('bparceiro',x.id),x.nome,(x.tipo||'')+(x.status?' · '+x.status:'')];
const liProp=p=>[U('bproposta',p.id),(p.numero||p.id)+' · '+(p.nome||''),(p.cliente_nome||'')+' · '+D.propEst(p)[0]+(D.propVal(p)?' · '+R(D.propVal(p)):'')];
const liProd=p=>[U('bproduto',p.id),p.nome,(p.marca||'sem marca')+' · '+(D.prodCat(p)||'sem categoria')+(p.status&&p.status!=='OK'?' · '+p.status:'')];
const liUn=u=>[U('bunidade',u.id),T(()=>D.c.prodPor.get(u.produto_id).nome,'produto '+u.produto_id),'série '+(u.serie||'—')+' · '+D.unLocal(u)];
const liPes=p=>[U('bpessoa',p.id),p.nomeCompleto||p.nome,(p.cargo||'')+' · '+D.pesDep(p)];
const liNeg=n=>[U('bcliente',n.cliente_id),(n.cliente_nome||n.codinome||n.id),'etapa '+(n.etapa||'—')+' · resultado '+(n.resultado||'—')];
D.FALTA=[
 ['O dinheiro pode não chegar ao Financeiro',[
  ['parc-sem-tipo','parceiros sem tipo de parceria','Parceiros','tipo de parceria: vazio','O tipo de parceria define o RT. Sem ele, a venda usa o tipo padrão (Indica a TAAG e outros · 10%) — escolha o tipo certo quando souber.',()=>D.c.parceiros.filter(p=>!D.parcTipo(p)),()=>D.c.parceiros.length,liPar],
  ['prop-rt-sem-parc','vendas com RT e sem parceiro','Propostas','estado: vendida · RT %: preenchido · parceiro: vazio','A proposta diz quanto de RT, mas não de quem.',()=>D.c.props.filter(p=>p.estado==='vendida'&&+p.rt>0&&p.linha!=='posvenda'&&!D.parcProp(p)),()=>D.c.props.filter(p=>p.estado==='vendida'&&+p.rt>0&&p.linha!=='posvenda').length,liProp],
  ['prop-sem-plano','vendas sem plano de pagamento','Propostas','estado: vendida · plano de pagamento: vazio','Sem plano, não nasce título: o Financeiro não sabe quando recebe.',()=>D.c.props.filter(p=>p.estado==='vendida'&&!D.plano(p).length),()=>D.c.props.filter(p=>p.estado==='vendida').length,liProp],
  ['pes-sem-comissao','pessoas ativas sem regra de comissão','Equipe','regra de comissão: vazia','Sem regra, a venda desta pessoa não gera comissão (o Financeiro avisa em O que falta).',()=>D.c.pessoas.filter(p=>D.pesAtiva(p)&&!D.pesRegra(p)),()=>D.c.pessoas.filter(D.pesAtiva).length,liPes],
  ['at-pend','relatórios de campo com cobrança pendente','Pós-venda › Field Service','cobrança: pendente','',()=>A('at_relatorios').filter(r=>/pend/i.test(String(r.billing_status||''))),()=>A('at_relatorios').length,r=>[U('posfield'),r.os_title||r.client_name||r.id,(r.client_name||'')+' · '+(r.service_type||'')+' · '+dt(r.created_at)]]]],
 ['Cadastro incompleto',[
  ['forn','marcas e produtos com fornecedor só em texto','Fornecedores','fornecedor: texto, sem registro','O nome do fornecedor está escrito nos produtos, mas não existe como registro.',()=>{const k=x=>norm(x).replace(/\s+/g,'');const tem=new Set(A('fornecedores').map(x=>k(x.nome)));return D.fornTexto().filter(g=>!tem.has(k(g.nome)))},()=>D.fornTexto().length,g=>[U('bfornecedores'),g.nome,'em '+f(g.n)+' produtos · grafias: '+[...g.graf].slice(0,4).join(' · ')]],
  ['prop-sem-itens','propostas sem itens','Propostas','itens: 0','',()=>D.c.props.filter(p=>!D.propIt(p).length),()=>D.c.props.length,liProp],
  ['prod-sem-custo','produtos sem custo','Produtos','custo: vazio','',()=>D.c.produtos.filter(p=>!(+p.custo>0)),()=>D.c.produtos.length,liProd],
  ['prop-sem-obra','propostas sem obra válida','Propostas','obra: vazia ou inexistente','',()=>D.c.props.filter(p=>!p.obra_id||!D.c.obraPor.has(p.obra_id)),()=>D.c.props.length,liProp],
  ['un-sem-custo','unidades sem custo de compra','Unidades','custo: vazio · equipamento do cliente não conta','O custo de compra é o que entra na obra e no DRE na saída. As que estão em casa recebem o custo em Estoque › Produtos.',()=>D.c.unidades.filter(u=>!(+u.custo>0)&&!T(()=>V167.isCliente(u),!!u.custo_do_cliente)),()=>D.c.unidades.length,liUn],
  ['un-local-texto','unidades entregues com o local em texto','Unidades','estado: entregue · local: texto livre','Têm proposta ligada, mas o local é uma frase, não a obra.',()=>D.c.unidades.filter(u=>u.estado==='entregue'&&!u.loc_id),()=>D.c.unidades.length,liUn],
  ['un-serie','unidades com série ilegível','Unidades','série ilegível: sim','',()=>D.c.unidades.filter(u=>u.serie_ilegivel),()=>D.c.unidades.length,liUn]]],
 ['Informação que se contradiz',[
  ['neg-etapa','negociações encerradas ainda na etapa "desenvolver"','Comercial › Pipeline','resultado: fechada ou perdida · etapa: desenvolver','A limpeza de 16/12/2026 esvaziou a etapa das encerradas; o que aparecer aqui é novo.',()=>D.c.negs.filter(n=>(n.resultado==='fechada'||n.resultado==='perdida')&&n.etapa==='desenvolver'),()=>D.c.negs.length,liNeg],
  ['teste','registros com "teste" no nome','Base','nome contém "teste"','Não deveriam contar como reais: confira e exclua pela ficha.',()=>[...D.c.clientes.filter(x=>/\bteste\b/i.test(x.nome||'')).map(x=>({r:x,l:liCli(x),t:'cliente'})),...D.c.parceiros.filter(x=>/\bteste\b/i.test(x.nome||'')).map(x=>({r:x,l:liPar(x),t:'parceiro'})),...D.c.props.filter(x=>/\bteste\b/i.test((x.nome||'')+' '+(x.cliente_nome||''))).map(x=>({r:x,l:liProp(x),t:'proposta'}))],()=>0,x=>[x.l[0],x.l[1],x.t+' · '+x.l[2]]]]]];
/* listas extras (abertas por links de outras telas) */
D.LISTAS={
 'prod-revisar':['produtos com status Revisar','Produtos','status: Revisar',()=>D.c.produtos.filter(p=>/revis/i.test(p.status||'')),()=>D.c.produtos.length,liProd],
 'prod-sem-preco':['produtos sem preço','Produtos','preço: vazio',()=>D.c.produtos.filter(p=>!(+p.preco>0)),()=>D.c.produtos.length,liProd],
 'prod-fora':['produtos fora da tabela','Produtos','status: Fora da tabela',()=>D.c.produtos.filter(p=>/fora da tabela/i.test(p.status||'')),()=>D.c.produtos.length,liProd],
 'parc-rt-pend':['parceiros com RT pendente','Parceiros','RT pendente: sim',()=>D.c.parceiros.filter(p=>p.rt_pendente),()=>D.c.parceiros.length,liPar],
 'parc-inativos':['parceiros inativos (fundidos em outros)','Parceiros','inativo: sim',()=>D.c.parcTodos.filter(p=>!vivo(p)),()=>D.c.parcTodos.length,liPar],
 'cli-inativos':['clientes não marcados como ativos','Clientes','ativo: não',()=>D.c.clientes.filter(x=>x.ativo!==true),()=>D.c.clientes.length,liCli],
 'pes-desligadas':['pessoas desligadas','Equipe','desligada: sim',()=>D.c.pessoas.filter(p=>!D.pesAtiva(p)),()=>D.c.pessoas.length,liPes]};
D.falta=id=>{for(const g of D.FALTA)for(const x of g[1])if(x[0]===id)return {id,nome:x[1],onde:x[2],filtro:x[3],nota:x[4],rows:x[5],de:x[6],linha:x[7]};const l=D.LISTAS[id];return l?{id,nome:l[0],onde:l[1],filtro:l[2],nota:'',rows:l[3],de:l[4],linha:l[5]}:null};
D.faltaRows=id=>memo('fr:'+id,()=>T(()=>D.falta(id).rows(),[]));
D.faltaN=id=>D.faltaRows(id).length;
D.pontos=()=>memo('pontos',()=>D.FALTA.reduce((a,g)=>a+g[1].filter(x=>D.faltaN(x[0])>0).length,0));
})();
