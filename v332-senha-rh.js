/* =====================================================================================================
   v332 · SENHA SIMPLES NAS TELAS DE RH (Bruno, 17/12/2026: “just make a simple password to see the specific screen”)
   Pede a senha para abrir: RH (todas as abas), ficha da pessoa e Admissão. Em Base › Equipe, RG/CPF/CTPS/CBO ficam “protegido”.
   Vale até fechar a aba do navegador ou trocar de pessoa em “Quem é você?”.
   ATENÇÃO: isto tranca a TELA, não a base. A senha está neste arquivo e a base compartilhada continua sem login —
   quem souber ler a base por fora da tela não passa por aqui. Para trocar a senha, mude SENHA abaixo.
   ===================================================================================================== */
(function(){'use strict';
if(window.SENHARH)return;
if(typeof S==='undefined'||!S||!S.db||typeof SCREENS!=='object'){console.error('v332: base ausente');return}
const SENHA='12345',KEY='systaag_rh_aberto';
const eu=()=>{try{return String(me().login||'-')}catch(e){return '-'}};
let mem='',rasc='',erro=false;
const aberto=()=>{try{return (sessionStorage.getItem(KEY)||mem)===eu()}catch(e){return mem===eu()}};
const foco=()=>setTimeout(()=>{const i=document.getElementById('srh');if(i&&(document.activeElement===document.body||erro)){i.focus();if(erro)i.select()}},60);
/* a mesma senha abre os salários (v327-cofre.js): não existe outra */
const salarios=g=>{if(window.COFRE&&!COFRE.treino)COFRE.liga(SENHA,g).then(()=>{if(document.querySelector('.a7-lk .bi-hourglass-split'))renderMain()},e=>console.error('v332 salários',e))};
const V=window.SENHARH={aberto,
  digita(v){rasc=v},
  entrar(){if(rasc.trim()!==SENHA){erro=true;renderMain();return}
    mem=eu();try{sessionStorage.setItem(KEY,mem)}catch(e){}rasc='';erro=false;render();salarios(true)},
  tela(){foco();return `<div style="display:grid;place-items:center;min-height:60vh"><form class="card p-4" data-srh style="width:100%;max-width:360px;text-align:center" onsubmit="event.preventDefault();SENHARH.entrar()">
   <i class="bi bi-lock-fill" aria-hidden="true" style="font-size:34px;color:#0d6efd"></i>
   <h1 style="font-size:22px;margin:8px 0 4px">Tela do RH</h1>
   <label for="srh" style="display:block;margin-bottom:14px">Digite a senha para abrir${window.__TREINO?'. No treino é <b>'+SENHA+'</b>':''}</label>
   <input id="srh" type="password" class="form-control" autocomplete="off" style="text-align:center;font-size:20px;letter-spacing:.2em" value="${rasc.replace(/&/g,'&amp;').replace(/"/g,'&quot;').replace(/</g,'&lt;')}" oninput="SENHARH.digita(this.value)" ${erro?'aria-invalid="true" aria-describedby="srh-e"':''}>
   ${erro?'<div id="srh-e" role="alert" style="color:#b42318;margin-top:8px">Senha errada. Tente de novo.</div>':''}
   <button type="submit" class="btn-apple w-100" style="margin-top:14px">Abrir</button></form></div>`}};
/* pcpessoas sem argumento é só a lista de nomes e cargos: continua livre; com argumento é a ficha da pessoa */
[['rh',()=>true],['rhop',()=>true],['pcadmissao',()=>true],['colaboradores',a=>!!a],['pcpessoas',a=>!!a]].forEach(([k,tranca])=>{
  const f=SCREENS[k];if(typeof f!=='function')return;
  SCREENS[k]=function(arg){if(tranca(arg)&&!aberto()){if(window.COFRE)COFRE.fechar();return V.tela()}return f.apply(this,arguments)}});
window.addEventListener('hashchange',()=>{erro=false;rasc=''});
if(aberto())salarios();
if(/^#\/(rh|rhop|pcadmissao|colaboradores|pcpessoas)(\/|$)/.test(location.hash))try{renderMain()}catch(e){}
})();
