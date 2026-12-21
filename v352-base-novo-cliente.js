/* =====================================================================================================
   v352 · BASE › CLIENTES GANHA "NOVO CLIENTE" (auditoria completa, 21/12/2026)
   Regra do Bruno (01/11): a Base alimenta o sistema todo e cada cliente é um registro num lugar só. A tela
   Base › Clientes · Obras · Propostas era esse lugar, mas não tinha como cadastrar um cliente novo — só dava
   para criar cliente a partir de uma negociação ("É outra pessoa — criar cliente"). A camada 11 da auditoria
   (a empresa consegue crescer?) pegou a falta. Aqui o botão usa o mesmo formulário de sempre (clienteForm →
   L.clienteAdd, que já recusa nome vazio e sigla repetida). Nenhum outro caminho novo de cadastro é criado.
   ===================================================================================================== */
(function(){'use strict';
if(window.__v352cli)return;window.__v352cli=true;
const BTN='<button class="btn-apple" data-v352="novo-cliente" onclick="V352.novo()"><i class="bi bi-person-plus me-1"></i>Novo cliente</button>';
function liga(){
  if(typeof SCREENS==='undefined'||typeof SCREENS.dbclientes!=='function'||typeof window.clienteForm!=='function')return false;
  if(SCREENS.dbclientes.__v352)return true;
  const antes=SCREENS.dbclientes;
  const nova=function(){const h=antes.apply(this,arguments);if(typeof h!=='string'||h.includes('data-v352='))return h;
    const vazio='<div class="d-flex gap-2 flex-wrap"></div></div>';const i=h.indexOf(vazio);
    return i>=0?h.slice(0,i)+'<div class="d-flex gap-2 flex-wrap">'+BTN+'</div></div>'+h.slice(i+vazio.length):'<div class="d-flex justify-content-end mb-2">'+BTN+'</div>'+h};
  nova.__v352=true;SCREENS.dbclientes=nova;return true}
/* depois de salvar, a árvore abre já filtrada no cliente novo (a lista tem 1.000+ clientes em ordem alfabética) */
window.V352={novo(){const ids=new Set((S.db.clientes||[]).map(c=>c.id));clienteForm();let n=0;const t=setInterval(()=>{n++;const c=(S.db.clientes||[]).find(x=>!ids.has(x.id));
  if(c){clearInterval(t);S.bdQ=c.nome;if(location.hash!=='#/dbclientes')location.hash='#/dbclientes';else if(typeof renderMain==='function')renderMain();else if(typeof render==='function')render()}
  else if(n>600)clearInterval(t)},300)}};
liga();setInterval(liga,1000);
})();
