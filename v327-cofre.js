/* =====================================================================================================
   v327 · COFRE DOS SALÁRIOS (Bruno, 17/12/2026)
   A base compartilhada não tem login: quem tem o endereço consegue ler o que está nela (e cada publicação leva uma foto da
   base junto). Regra do Bruno (21/11): salário só para Pessoas & Cultura e gestão, e “esconder na tela não basta — não pode
   ir no código da página”. Por isso o salário NUNCA é gravado legível: é cifrado aqui no navegador (AES-GCM 256, chave
   derivada da senha do cofre por PBKDF2) e só o texto cifrado vai para a Base.
     S.db.cofre_rh[]      — um registro por pessoa {id: pessoa, iv, ct}. Dá para saber QUE há um salário guardado, não quanto.
     O sal é fixo: todos os computadores chegam à mesma chave, e nada precisa ser criado antes do primeiro uso.
   v333 (Bruno, 17/12: “they shouldn't be able to create a password. there is only one password”): ninguém cria nem troca senha.
   A senha é a do RH (v332-senha-rh.js): ao abrir o RH, os salários abrem junto; ao trancar, fecham.
   ATENÇÃO: com a senha única no código da página, a cifra só evita a leitura direta da Base. Não é sigilo contra quem sabe programar.
   No Modo treino (dados de mentira, guardados só naquele navegador) não há senha.
   ===================================================================================================== */
(function(){'use strict';
if(window.COFRE)return;
if(typeof S==='undefined'||!S||!S.db){console.error('v327 cofre: base ausente');return}
const TR=!!window.__TREINO,VOLTAS=600000,SAL='taag-cofre-rh-1';
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const L=()=>Array.isArray(S.db.cofre_rh)?S.db.cofre_rh:[];
const pes=id=>(S.db.pessoas||[]).find(p=>p&&p.id===id);
const gest=()=>T(()=>/^(ti|diretoria)$/.test(me().perfil),false);
let chave=null,ligando=null,M=new Map(),lendo=false;
const livre=()=>!window.SENHARH||SENHARH.aberto();
async function deriva(senha,sal,voltas){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:voltas},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
/* o id da pessoa entra na cifra (um salário não pode ser colado noutra pessoa) e o texto tem sempre o mesmo tamanho */
async function cifra(k,id,v){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(id)},k,new TextEncoder().encode(JSON.stringify(v).padEnd(48,' ')));return {iv:b64(iv),ct:b64(ct)}}
async function abre(k,id,r){const t=await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(r.iv),additionalData:new TextEncoder().encode(id)},k,de64(r.ct));return JSON.parse(new TextDecoder().decode(t))}
const C=window.COFRE={
  treino:TR,
  aberto:()=>TR||(!!chave&&livre()),
  daCasa(){if(T(()=>folhaVisivel(),false)||T(()=>FS.isOwner(),false)||gest())return true;const u=T(()=>me(),null);return !!u&&/pessoas|cultura|\brh\b/i.test([u.setor,u.perfil].concat(u.grupos||[]).join(' '))},
  tem:id=>{const p=pes(id);if(TR)return +T(()=>p.com_sal.valor,0)>0;return L().some(r=>r&&r.id===id&&r.ct)||+T(()=>p.com_sal.valor,0)>0},
  val(id){if(!TR&&!C.aberto())return 0;const r=L().find(x=>x&&x.id===id&&x.ct),c=M.get(id);if(r){if(c&&c.iv===r.iv)return c.v;le();return 0}return +T(()=>pes(id).com_sal.valor,0)||0},
  /* chamado só pela senha do RH */
  liga(senha,guardar){if(TR||chave)return Promise.resolve();return ligando=ligando||(async()=>{try{chave=await deriva(senha,new TextEncoder().encode(SAL),VOLTAS);await le();if(guardar&&await recolhe())save()}finally{ligando=null}})()},
  fechar(){chave=null;M=new Map()},
  async guarda(id,v){v=Math.round((+v||0)*100)/100;const p=pes(id);if(!p)throw new RuleError('Pessoa não encontrada.');if(!(v>0))throw new RuleError('Digite o valor do salário.');
    if(TR){p.com_sal=Object.assign({modo:'soma'},p.com_sal,{tem:true,valor:v});const r=T(()=>ADM7.linha(p),null);if(r)r.salario=v;return}
    if(!C.aberto())throw new RuleError('Abra o RH com a senha para guardar o salário.');
    const c=await cifra(chave,id,v),r=Object.assign({id},c,{em:today()});if(!Array.isArray(S.db.cofre_rh))S.db.cofre_rh=[];const i=S.db.cofre_rh.findIndex(x=>x&&x.id===id);if(i>=0)S.db.cofre_rh[i]=r;else S.db.cofre_rh.push(r);M.set(id,{iv:r.iv,v});
    p.com_sal=Object.assign({modo:'soma'},p.com_sal,{tem:true,valor:0,cofre:true});T(()=>S.changed.add('pessoas'));T(()=>log('cofre_rh',id,'salário guardado'))},
  tira(id){M.delete(id);if(Array.isArray(S.db.cofre_rh)){const r=S.db.cofre_rh.find(x=>x&&x.id===id);if(r){r.ct='';r.iv='';r.em=today()}}}
};
/* lê o que ainda não foi lido: a Base da nuvem chega depois da página, e um colega pode mudar um salário com a tela aberta */
async function le(){if(lendo||!chave)return;lendo=true;let n=0;const k=chave;try{for(const r of L()){if(!r||!r.ct)continue;const c=M.get(r.id);if(c&&c.iv===r.iv)continue;let v=0;try{v=+await abre(k,r.id,r)||0}catch(e){console.warn('salário que não abre com esta senha')}if(chave!==k)return;M.set(r.id,{iv:r.iv,v});n++}}finally{lendo=false}if(n)redesenha()}
function redesenha(i){const a=document.activeElement;if(a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName)&&(i||0)<20){setTimeout(()=>redesenha((i||0)+1),500);return}T(()=>renderMain())}
/* valores que ainda estivessem legíveis na pessoa (escada de remuneração, v290) vão para o cofre na primeira abertura */
async function recolhe(){let n=0;for(const p of (S.db.pessoas||[])){const v=+T(()=>p.com_sal.valor,0);if(v>0){await C.guarda(p.id,v);n++}}return n}
})();
