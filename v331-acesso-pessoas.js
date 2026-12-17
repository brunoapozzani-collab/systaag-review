/* =====================================================================================================
   v331 · ACESSO DE PESSOAS & CULTURA (Bruno, 17/12/2026: “ana and thais not geise”)
   Não havia nenhum perfil com Pessoas & Cultura: o RH não podia receber acesso nem pelo passo 7 da admissão.
     1. Perfil novo “Pessoas & Cultura”: Pessoas e RH para editar, mais nada. Não abre Usuários e permissões (só Gestor).
     2. UMA vez por base, nunca no Modo treino, só depois de a base compartilhada chegar:
        · Ana Paula Camillo Ramos ganha usuário com esse perfil;
        · Thais Andreazzi continua no perfil Financeiro e ganha, só ela, as telas de Pessoas (exceções por tela).
   Salário continua atrás da senha do RH (v333). Desfazer: ACESSO_PESSOAS.desfazer().
   ===================================================================================================== */
(function(){'use strict';
if(window.ACESSO_PESSOAS)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const ANA='FUN_yc2020',THAIS='FUN_thais1',PERFIL='pessoas';
/* v334: Comunicados é aberto por Pessoas › Cultura, embora more em Operação — sem ele o botão dava em “Sem acesso” */
const TELAS=['comunicados','pchome','pcpessoas','pcpessoa','pcadmissao','pcentrada','pctreinos','pcmetas','pccultura','fcmanut'];
function perfil(){const P=S.db.perfisAcesso;if(!Array.isArray(P)||!P.length||P.some(p=>p&&p.id===PERFIL))return false;
  P.push({id:PERFIL,nome:'Pessoas & Cultura',desc:'Pessoas e RH para editar: admissão, fichas, documentos, férias. Salário só com a senha do RH.',regra:{dep:{'*':0,pes:2,dir:0},tela:{equipe:0,comunicados:2},escopo:'todos'}});return true}
function comunicados(){const m=S.db.__acessoPessoas;if(!m||m.desfeito||m.com)return false;const p=(S.db.perfisAcesso||[]).find(x=>x&&x.id===PERFIL),u=(S.db.usuarios||[]).find(x=>x&&m.excecoes&&x.id===m.excecoes.id);
  if(p&&p.regra.tela.comunicados==null)p.regra.tela.comunicados=2;if(u&&!(+(u.excecoes||{}).comunicados>=1))u.excecoes=Object.assign({},u.excecoes,{comunicados:2});m.com=1;T(()=>S.changed.add('usuarios'));return true}
function aplica(){try{
  if(typeof S==='undefined'||!S||!S.db)return;
  if(!treino()&&comunicados()){save();T(()=>renderNav())}
  const novo=perfil();if(treino()||S.db.__acessoPessoas){if(novo)T(()=>save());return}
  const U=S.db.usuarios=Array.isArray(S.db.usuarios)?S.db.usuarios:[],P=S.db.pessoas||[],on=p=>p&&p.ativo!==false&&!p.desligado;
  const a=P.find(p=>p&&p.id===ANA),t=P.find(p=>p&&p.id===THAIS);if(!a&&!t){if(novo)T(()=>save());return} /* base de demonstração */
  const m={em:new Date().toISOString(),criado:null,excecoes:null,pulados:[]};
  if(!on(a))m.pulados.push('Ana Paula: não está ativa na Base');
  else if(U.some(u=>u&&u.pessoa_id===ANA&&!u.duplicado_de))m.pulados.push('Ana Paula: já tem usuário');
  else{const n=a.nomeCompleto||a.nome;let login='ana.ramos',i=2;while(U.some(u=>u.login===login))login='ana.ramos'+(i++);
    const u={id:'usr_'+Math.random().toString(36).slice(2,8),login,nome:n,email:a.email||'',setor:a.dep||'',cargo:a.cargo||'',grupos:[],papel:'operador',ativo:true,perfil:PERFIL,excecoes:{},pessoa_id:ANA,fonte:'v331 · acesso de Pessoas & Cultura (Bruno, 17/12/2026)'};U.push(u);m.criado=u.id}
  const ut=U.find(u=>u&&u.pessoa_id===THAIS&&u.ativo!==false&&!u.duplicado_de);
  if(!on(t)||!ut)m.pulados.push('Thais: sem usuário ativo');
  else{const antes=Object.assign({},ut.excecoes);ut.excecoes=Object.assign({},ut.excecoes);TELAS.forEach(k=>{if(!(+ut.excecoes[k]>=2))ut.excecoes[k]=2});m.excecoes={id:ut.id,antes}}
  S.db.__acessoPessoas=m;T(()=>S.changed.add('usuarios'));
  T(()=>log('usuarios','v331','Acesso a Pessoas e RH: Ana Paula Ramos (perfil Pessoas & Cultura) e Thais Andreazzi (Financeiro + Pessoas)'+(m.pulados.length?' · '+m.pulados.join(' · '):'')));
  save();T(()=>renderNav());T(()=>renderMain());
}catch(e){console.error('v331',e)}}
/* v332: título de grupo do menu de Pessoas sem nenhum item à vista some (quem não é Gestor via “Acesso” vazio) */
function titulos(){document.querySelectorAll('#subnav .pc-grp').forEach(g=>{let e=g.nextElementSibling,tem=false;while(e&&!e.classList.contains('pc-grp')){if(e.matches('a')&&e.style.display!=='none')tem=true;e=e.nextElementSibling}g.style.display=tem?'':'none'})}
/* v334: ícone de departamento nunca abre em “Sem acesso”: vai para a primeira tela que a pessoa pode ver; se a única é Comunicados (aberta por Cultura), o ícone não aparece */
function icones(){document.querySelectorAll('#rail button,nav button').forEach(b=>{const m=/location\.hash='#\/([a-z0-9]+)'/.exec(b.getAttribute('onclick')||'');if(!m||m[1]==='home')return;const sec=NAV.find(x=>x.id===SEC_OF[m[1]]);if(!sec)return;
  const pode=sec.items.map(i=>i[0]).filter(k=>UQ.nivel(k)>=1);if(pode.length===1&&pode[0]==='comunicados'){b.style.display='none';return}if(pode.length&&UQ.nivel(m[1])<1)b.setAttribute('onclick',"location.hash='#/"+pode[0]+"'")})}
(function(){const f=window.renderNav;if(typeof f!=='function')return;const g=function(){const r=f.apply(this,arguments);T(titulos);T(icones);setTimeout(()=>{T(titulos);T(icones)},60);return r};Object.keys(f).forEach(k=>{g[k]=f[k]});window.renderNav=g})();
window.ACESSO_PESSOAS={aplica,TELAS,desfazer(){const m=S.db.__acessoPessoas;if(!m||m.desfeito)return false;if(m.criado)S.db.usuarios=S.db.usuarios.filter(u=>u.id!==m.criado);
  if(m.excecoes){const u=S.db.usuarios.find(x=>x.id===m.excecoes.id);if(u)u.excecoes=m.excecoes.antes}m.desfeito=new Date().toISOString();save();T(()=>renderMain());return true}};
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url||treino())setTimeout(aplica,2700);
else if(window.__v172pronto)setTimeout(aplica,900);
else window.addEventListener('v172-pronta',()=>setTimeout(aplica,900),{once:true});
})();
