/* =====================================================================================================
   v330 · ACESSO DA EQUIPE DE PROJETOS (Bruno, 17/12/2026)
   A auditoria do Cronograma de projetos (v324) achou: Catarina Macedo (Gestora — Projetos) e Marcelo Mitsuo (Projetista)
   estão na Base › Pessoas, mas não têm usuário — a equipe que usa o cronograma não conseguia abrir Projetos.
   Bruno: "yes of course fix that!".
   O que faz (UMA vez por base; nunca no Modo treino; só depois de a base compartilhada chegar):
     · cria o usuário de cada uma dessas duas pessoas, no mesmo formato da v166 (ligado à ficha por pessoa_id), com o perfil
       "Projetos" (Projetos completo; Obras e Comercial só consulta) — o perfil que já existe em Usuários e permissões;
     · não cria se a pessoa já tiver usuário, se estiver desligada, ou se já existir usuário com o mesmo nome;
     · e-mail: lido da ficha da pessoa (uma fonte só — regra da v329); a ficha não é alterada aqui.
   Desfazer: V330.desfazer() remove exatamente os usuários que esta camada criou (ids guardados em S.db.__v330acesso). */
(function(){
'use strict';
if(window.__v330acessoprj)return;window.__v330acessoprj=true;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const treino=()=>T(()=>!!window.__TREINO||localStorage.getItem('systaag_treino_on')==='1',false);
const norm=s=>String(s||'').normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().trim();
const ALVO=['FUN_ka1465','FUN_v7xq8k']; /* Catarina Macedo · Marcelo Mitsuo */
function aplica(){try{
  if(treino()||typeof S==='undefined'||!S||!S.db)return;
  if(S.db.__v330acesso)return;
  const U=S.db.usuarios=Array.isArray(S.db.usuarios)?S.db.usuarios:[];const P=S.db.pessoas||[];
  const criados=[],pulados=[];
  ALVO.forEach(pid=>{const p=P.find(x=>x&&x.id===pid);
    if(!p){pulados.push(pid+': não está na Base');return}
    if(p.ativo===false||p.desligado){pulados.push(p.nome+': desligada');return}
    if(U.some(u=>u.pessoa_id===pid)){pulados.push(p.nome+': já tem usuário');return}
    if(U.some(u=>norm(u.nome)===norm(p.apelido||p.nome))){pulados.push(p.nome+': já existe usuário com esse nome');return}
    const t=norm(p.nome||p.nomeCompleto).replace(/[^a-z ]/g,' ').split(' ').filter(x=>x.length>1&&['da','de','do','dos','das'].indexOf(x)<0);
    const base=(t[0]||'pessoa')+(t.length>1?'.'+t[t.length-1]:''); /* nome + sobrenome: catarina.macedo, marcelo.mitsuo */let login=base,i=2;while(U.some(u=>u.login===login))login=base+(i++);
    const nu={id:'usr_'+Math.random().toString(36).slice(2,8),login,nome:p.apelido||p.nome,email:p.email||'',setor:p.dep||'Projetos',cargo:p.cargo||'',grupos:[],papel:'operador',ativo:true,perfil:'projetos',excecoes:{},pessoa_id:p.id,fonte:'v330 · acesso da equipe de Projetos (Bruno, 17/12/2026)'};
    U.push(nu);criados.push({id:nu.id,login,nome:nu.nome})});
  S.db.__v330acesso={em:new Date().toISOString(),criados,pulados};
  T(()=>log('usuarios','v330','Acesso de Projetos: '+(criados.map(c=>c.nome+' ('+c.login+')').join(', ')||'nenhum criado')+(pulados.length?' · '+pulados.join(' · '):'')));
  T(()=>save());console.info('v330: acesso de Projetos',S.db.__v330acesso);T(()=>renderMain());
}catch(e){console.error('v330',e)}}
window.V330={aplica,desfazer(){const m=S.db.__v330acesso;if(!m||!m.criados)return false;const ids=m.criados.map(c=>c.id);
  S.db.usuarios=(S.db.usuarios||[]).filter(u=>ids.indexOf(u.id)<0);m.desfeito=new Date().toISOString();m.criados=[];T(()=>save());T(()=>renderMain());return true}};
if(!window.NUVEM_CONFIG||!window.NUVEM_CONFIG.url)setTimeout(aplica,2700);
else if(window.__v172pronto)setTimeout(aplica,800);
else window.addEventListener('v172-pronta',()=>setTimeout(aplica,800),{once:true});
})();
