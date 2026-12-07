/* v255 · O título vem primeiro (Bruno, 30/11/2026)
   Nas telas do Pós-venda o nome da tela ficava embaixo de duas faixas de aviso. Agora é como na Central:
   título, e logo abaixo UMA linha discreta com o escopo dos números e o perfil de quem está vendo.
   A explicação do perfil e a contagem de pessoas continuam inteiras em "Usuários e técnicos", que é a tela delas. */
(function(){'use strict';if(!window.COP)return;
const T=(f,d)=>{try{return f()}catch(e){return d}};
const CSS=`#main .pos-topo{display:flex;align-items:center;justify-content:space-between;gap:12px 20px;flex-wrap:wrap;
  margin:-4px 0 18px;padding:9px 0 13px;border-bottom:1px solid var(--bd,#e2e8f0);font-size:12.5px;color:var(--mut,#64748b)}
#main .pos-topo .pos-topo-e{flex:1 1 360px;min-width:0;line-height:1.45}
#main .pos-topo .pos-topo-d{display:flex;align-items:center;gap:8px;flex:none}
#main .pos-topo select{font-size:12.5px;padding:5px 26px 5px 9px;border:1px solid var(--bd,#e2e8f0);border-radius:8px;
  background:var(--card,#fff);color:var(--tx,#0f172a);max-width:260px}
#main .pos-topo.pos-topo-so-perfil{justify-content:flex-start;border-bottom:0;padding-bottom:4px}
#main .pos-topo.pos-topo-so-perfil .pos-topo-e{display:none}
#main .pos-topo .pos-topo-faixa{margin:0!important;padding:0!important;background:none!important;border-radius:0!important;font-size:12.5px}
#main .pos-topo b{color:var(--tx,#0f172a);font-weight:600}
/* 5 indicadores do Dashboard de Atendimento cabem numa linha só — nada de um card órfão embaixo */
@media(min-width:1200px){#main .dash5>[class*="col-"]{flex:0 0 20%;max-width:20%}}
/* lista "aguardando relatório": texto à esquerda, botão sempre à direita, mesmo quando a linha quebra */
#main .rel-pend{padding:9px 0}
#main .rel-pend>span{flex:1 1 320px;min-width:0}
#main .rel-pend>button,#main .rel-pend>a{flex:none;margin-left:auto}
@media(max-width:640px){#main .pos-topo{margin-bottom:14px}#main .pos-topo .pos-topo-d{width:100%}#main .pos-topo select{flex:1;max-width:none}}`;
function estilo(){if(document.getElementById('v255-css'))return;const s=document.createElement('style');s.id='v255-css';s.textContent=CSS;document.head.appendChild(s)}
function arruma(){const m=document.getElementById('main');if(!m)return;
  const faixa=m.querySelector(':scope > [data-v248]'),barra=m.querySelector(':scope > [data-rolebar]');
  if(!faixa&&!barra)return;
  const h1=m.querySelector('h1');const anc=h1&&h1.closest('div.d-flex');if(!anc)return;
  if(T(()=>route().k,'')==='posusuarios'){ /* a tela dona do assunto mostra tudo — só que depois do título */
    /* v283 (07/12): só move se ainda não estiver no lugar — mover sempre disparava o observador de novo, sem fim (a tela congelava) */
    if(faixa&&anc.nextElementSibling!==faixa)anc.after(faixa);if(barra){const ref=faixa||anc;if(ref.nextElementSibling!==barra)ref.after(barra)}return}
  let topo=m.querySelector(':scope > .pos-topo');const novo=!topo;
  if(novo){topo=document.createElement('div');topo.className='pos-topo';
    const e0=document.createElement('div');e0.className='pos-topo-e';topo.appendChild(e0)}
  const esq=topo.querySelector('.pos-topo-e');
  /* a faixa entra inteira (o elemento, não uma cópia): assim quem a procura continua achando e não insere outra */
  if(faixa){esq.innerHTML='';faixa.classList.add('pos-topo-faixa');esq.appendChild(faixa)}
  let dir=topo.querySelector('.pos-topo-d');if(!dir){dir=document.createElement('div');dir.className='pos-topo-d'}
  const chip=barra&&barra.querySelector('.chip'),sel=barra&&barra.querySelector('select');
  if(sel){dir.insertAdjacentHTML('beforeend','<span>Vendo como</span>');dir.appendChild(sel)}
  else if(chip)dir.innerHTML='<span>Vendo como <b>'+chip.textContent.trim().replace(/[&<>]/g,'')+'</b></span>';
  /* sem a faixa do escopo, o perfil não fica boiando sozinho na direita: vai para a esquerda, na borda do conteúdo */
  topo.classList.toggle('pos-topo-so-perfil',!esq.innerHTML);
  if(!esq.innerHTML&&!dir.innerHTML)return;      /* nada a mostrar: não mexe em nada */
  if(!dir.parentNode)topo.appendChild(dir);
  if(barra)barra.remove();
  if(novo||topo.previousElementSibling!==anc)anc.after(topo);
  /* qualquer faixa solta que outra camada tenha inserido depois vai para a linha */
  m.querySelectorAll(':scope > [data-v248]').forEach(f=>{esq.innerHTML='';f.classList.add('pos-topo-faixa');esq.appendChild(f)})}
try{estilo();const _rm=window.renderMain;window.renderMain=function(){const r=_rm.apply(this,arguments);T(arruma);return r};T(arruma);
  /* alguma camada insere a faixa do escopo depois do render; o observador pega isso e a leva para a linha do título */
  T(()=>{const alvo=document.getElementById('main');if(!alvo||!window.MutationObserver)return;let dentro=false;
    new MutationObserver(ms=>{if(dentro)return;
      const nova=ms.some(x=>[...x.addedNodes].some(n=>n.nodeType===1&&(n.matches&&(n.matches('[data-v248]')||n.matches('[data-rolebar]')))));
      if(!nova)return;dentro=true;try{arruma()}catch(e){}dentro=false}).observe(alvo,{childList:true})})}catch(e){console.error('v255',e)}
})();
