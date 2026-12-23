/* =====================================================================================================
   v373 · NO TREINO, OS CHEFES DOS OUTROS SETORES TAMBÉM GANHAM EM CADA VENDA (Bruno, 23/12/2026)
   "whenever we sell a proposal, we have the commission of the salesperson as well as the commission of the managers of the other
    departments … it's not big, but it is enough … and that affects the margin of the sale … and we still get a profit."
   O motor já sabia (v290: status Gestores, % em todas as vendas da unidade); no treino só a vendedora tinha regra, então ninguém via.
   · Quatro chefes INVENTADOS (nenhum é pessoa da TAAG), só no Modo treino. % de exemplo: 1% da margem de toda venda da TAAG, cada um.
   · Quem treina configura a Beatriz (Financeiro) com as próprias mãos; os outros três já vêm com a mesma regra, assim que a vendedora tem a dela.
   · Quem pula de capítulo, ou já estava no meio do treino, recebe os quatro prontos, e a venda já feita ganha as participações deles.
   A base real nunca é tocada: sai na primeira linha fora do treino.
   ===================================================================================================== */
(function(){'use strict';
if(window.__chefesTreino)return;window.__chefesTreino=true;
if(!window.__TREINO||typeof S==='undefined'||!S.db)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const CH=[['pes_ch_fin','Beatriz Nunes','Gerente financeira','Financeiro','financeiro'],['pes_ch_ope','Paulo Ramos','Gerente de operação','Operação','operacao tecnica'],['pes_ch_prj','Sílvia Duarte','Gerente de projetos','Projetos','projetos'],['pes_ch_est','Otávio Lima','Gerente de estoque','Estoque','compras e estoque']];
const PCT=1,P=id=>(S.db.pessoas||[]).find(p=>p&&p.id===id);
const regra=f=>{f.com_nivel='gestor';f.com_degrau='';f.com_gestor='';f.com_sal={tem:false,modo:'',valor:0};f.com_regras=['serv','equip'].map(pt=>({id:'cr_'+f.id+'_'+pt,un:'taag',parte:pt,pct:PCT,de:'all'}))};
const vendas=()=>(S.db.propostas||[]).filter(p=>p&&p.fin&&p.fin.confirmada&&!p.fin.historico&&p.estado!=='perdida'&&p.estado!=='cancelada');
function garante(){let mudou=false;if(!Array.isArray(S.db.pessoas)||!Array.isArray(S.db.folha))return;
  const hoje=today();
  CH.forEach(([id,nome,cargo,dep,dpt])=>{
    if(!P(id)&&!(S.db.lixeira||[]).some(x=>JSON.stringify(x).indexOf(id)>=0)){S.db.pessoas.push({id,nome,nomeCompleto:nome,cargo,dep,departamento:dpt,setores:[],perfil:'',email:'',telefone:'',unidade:'SP',status:'Ativo',ativo:true,lider:true,liderDe:[],respProjetos:false,responsabilidade:'',competencias:'',dataAdmissao:hoje,desligado:false,validar:'',origem:'Treino · equipe da história',adm7:{criado:hoje,ativada:hoje,prazo:{},pede:{}},sem_gestor:true,gestor_id:'',com_nao:false});mudou=true}
    if(P(id)&&!S.db.folha.some(f=>f&&(f.pessoa_id===id||f.nome===nome))){S.db.folha.push({nome,cargo,dep,regime:'CLT',salario:null,classe:'adm',disc:null,he:0,falta:0,ferias:{saldo:0,prog:'a programar',status:'ok',inicio:null,fim:null},escala:'Seg–Sex',cad:{admissao:hoje,cpf:'000.000.000-00',rg:'',rg_orgao:'',ctps:'',cbo:'',telefone:'',endereco:'',banco:'',saude:{plano:'',restricoes:'',medicacao:''},obs:'',tamanhos:{camiseta:'M',calca:'42',calcado:'41'},vt_nao:true},ben:{vt:{operador:null,trechos:[]},vr:false},regras:[],ajustes:{},empresa:'e_matriz',pagto_participacao:'folha',fer:{quitado_ate:-1,seg:[]},pessoa_id:id});mudou=true}});
  const vendedor=S.db.pessoas.some(f=>f&&f.com_nivel==='vend'&&(f.com_regras||[]).some(r=>r.de==='own'));
  const vs=vendas(),cap=T(()=>GUIA.estado().cap,0),passou=vs.length>0||(vendedor&&T(()=>((window.GUIA_CAPS||[])[cap]||{}).v337,'')!=='rem'&&cap>6);
  if(vendedor||vs.length)CH.forEach(([id])=>{const f=P(id);if(f&&!f.com_nivel&&!f.com_tirada&&(id!=='pes_ch_fin'||passou)){regra(f);mudou=true}});
  /* venda feita antes de os chefes terem regra: entram uma vez; quem já está nela não é tocado */
  vs.forEach(p=>{if(p.fin.chefes_treino||!CH.every(([id])=>(P(id)||{}).com_nivel))return;p.fin.chefes_treino=true;mudou=true;
    const tem=p.fin.participantes||[],novos=T(()=>V290.partsNovas(p),[]).filter(x=>CH.some(c=>c[0]===x.pessoa_id)&&!tem.some(y=>y.papel!=='rt'&&y.nome===x.nome));if(!novos.length)return;
    p.fin.participantes=tem.concat(novos);novos.forEach(x=>T(()=>V123C.sync(p,x,'regra do treino')));put('propostas',p,'treino: os chefes dos setores entram na venda')});
  if(mudou){try{save()}catch(e){}return true}return false}
let n=0;const t=setInterval(()=>{if(++n<400&&!(window.__v337ok&&window.V290&&V290.partsNovas&&window.V123C&&window.GUIA))return;
  if(garante()&&!T(()=>document.activeElement&&/INPUT|SELECT|TEXTAREA/.test(document.activeElement.tagName),false))T(()=>renderMain())},900);
window.CHEFES={garante,lista:CH.map(c=>c[0]),pct:PCT};
})();
