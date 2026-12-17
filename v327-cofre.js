/* =====================================================================================================
   v327 · COFRE DOS SALÁRIOS (Bruno, 17/12/2026)
   A base compartilhada não tem login: quem tem o endereço consegue ler o que está nela (e cada publicação leva uma foto da
   base junto). Regra do Bruno (21/11): salário só para Pessoas & Cultura e gestão, e “esconder na tela não basta — não pode
   ir no código da página”. Por isso o salário NUNCA é gravado legível: é cifrado aqui no navegador (AES-GCM 256, chave
   derivada da senha do cofre por PBKDF2) e só o texto cifrado vai para a Base.
     S.db.cofre_rh[]      — um registro por pessoa {id: pessoa, iv, ct}. Dá para saber QUE há um salário guardado, não quanto.
     S.db.cofre_rh_meta   — sal, número de voltas e uma prova para conferir a senha. A senha não fica guardada em lugar nenhum.
   Um gestor cria a senha uma vez; RH e gestão digitam a mesma senha para abrir. Fecha sozinho ao recarregar a página.
   Sem a senha ninguém recupera os valores (nem o Claude): se for perdida, cria-se outro cofre e os salários são digitados de novo.
   No Modo treino (dados de mentira, guardados só naquele navegador) não há senha.
   ===================================================================================================== */
(function(){'use strict';
if(window.COFRE)return;
if(typeof S==='undefined'||!S||!S.db){console.error('v327 cofre: base ausente');return}
const TR=!!window.__TREINO,VOLTAS=600000,MIN=12,PROVA='taag-cofre';
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const b64=b=>btoa(String.fromCharCode(...new Uint8Array(b))),de64=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0));
const L=()=>Array.isArray(S.db.cofre_rh)?S.db.cofre_rh:[];
const meta=()=>S.db.cofre_rh_meta||null;
const pes=id=>(S.db.pessoas||[]).find(p=>p&&p.id===id);
const eu=()=>T(()=>quemSou(),'');
const gest=()=>T(()=>/^(ti|diretoria)$/.test(me().perfil),false);
let chave=null,M=new Map();
async function deriva(senha,sal,voltas){const k=await crypto.subtle.importKey('raw',new TextEncoder().encode(senha.normalize('NFKC')),'PBKDF2',false,['deriveKey']);
  return crypto.subtle.deriveKey({name:'PBKDF2',hash:'SHA-256',salt:sal,iterations:voltas},k,{name:'AES-GCM',length:256},false,['encrypt','decrypt'])}
/* o id da pessoa entra na cifra (um salário não pode ser colado noutra pessoa) e o texto tem sempre o mesmo tamanho */
async function cifra(k,id,v){const iv=crypto.getRandomValues(new Uint8Array(12));const ct=await crypto.subtle.encrypt({name:'AES-GCM',iv,additionalData:new TextEncoder().encode(id)},k,new TextEncoder().encode(JSON.stringify(v).padEnd(48,' ')));return {iv:b64(iv),ct:b64(ct)}}
async function abre(k,id,r){const t=await crypto.subtle.decrypt({name:'AES-GCM',iv:de64(r.iv),additionalData:new TextEncoder().encode(id)},k,de64(r.ct));return JSON.parse(new TextDecoder().decode(t))}
const C=window.COFRE={
  MIN,treino:TR,
  existe:()=>TR||!!meta(),
  aberto:()=>TR||!!chave,
  /* quem pode: gestão (a lista da folha) e Pessoas & Cultura. A trava de verdade é a senha; isto só evita oferecer a tela a quem não é. */
  pode(){if(T(()=>folhaVisivel(),false)||T(()=>FS.isOwner(),false)||gest())return true;const u=T(()=>me(),null);return !!u&&/pessoas|cultura|\brh\b/i.test([u.setor,u.perfil].concat(u.grupos||[]).join(' '))},
  tem:id=>{const p=pes(id);if(TR)return +T(()=>p.com_sal.valor,0)>0;return L().some(r=>r&&r.id===id&&r.ct)||+T(()=>p.com_sal.valor,0)>0},
  val:id=>{const p=pes(id);return M.has(id)?M.get(id):+T(()=>p.com_sal.valor,0)||0},
  async criar(senha){if(!gest())throw new RuleError('Só um gestor cria a senha do cofre.');if(meta())throw new RuleError('O cofre já existe.');if(String(senha||'').length<MIN)throw new RuleError('Use uma senha com pelo menos '+MIN+' caracteres.');
    const sal=crypto.getRandomValues(new Uint8Array(16)),k=await deriva(senha,sal,VOLTAS);S.db.cofre_rh_meta={v:1,sal:b64(sal),voltas:VOLTAS,prova:await cifra(k,'prova',PROVA),em:today(),por:eu()};chave=k;M=new Map();await recolhe();T(()=>log('cofre_rh','cofre','criado'));save()},
  async abrir(senha){const m=meta();if(!m)throw new RuleError('O cofre ainda não foi criado.');const k=await deriva(String(senha||''),de64(m.sal),m.voltas);let ok=false;try{ok=await abre(k,'prova',m.prova)===PROVA}catch(e){}if(!ok)throw new RuleError('Senha errada.');
    const n=new Map();for(const r of L()){try{n.set(r.id,+await abre(k,r.id,r)||0)}catch(e){console.warn('cofre: registro que esta senha não abre')}}chave=k;M=n;if(await recolhe())save()},
  fechar(){chave=null;M=new Map()},
  async guarda(id,v){v=Math.round((+v||0)*100)/100;const p=pes(id);if(!p)throw new RuleError('Pessoa não encontrada.');if(!(v>0))throw new RuleError('Digite o valor do salário.');
    if(TR){p.com_sal=Object.assign({modo:'soma'},p.com_sal,{tem:true,valor:v});const r=T(()=>ADM7.linha(p),null);if(r)r.salario=v;return}
    if(!chave)throw new RuleError('Abra o cofre para guardar o salário.');
    const c=await cifra(chave,id,v),r=Object.assign({id},c,{em:today()});if(!Array.isArray(S.db.cofre_rh))S.db.cofre_rh=[];const i=S.db.cofre_rh.findIndex(x=>x&&x.id===id);if(i>=0)S.db.cofre_rh[i]=r;else S.db.cofre_rh.push(r);M.set(id,v);
    p.com_sal=Object.assign({modo:'soma'},p.com_sal,{tem:true,valor:0,cofre:true});T(()=>S.changed.add('pessoas'));T(()=>log('cofre_rh',id,'salário guardado no cofre'))},
  tira(id){M.delete(id);if(Array.isArray(S.db.cofre_rh)){const r=S.db.cofre_rh.find(x=>x&&x.id===id);if(r){r.ct='';r.iv='';r.em=today()}}}
};
/* valores que ainda estivessem legíveis na pessoa (escada de remuneração, v290) vão para o cofre na primeira abertura */
async function recolhe(){let n=0;for(const p of (S.db.pessoas||[])){const v=+T(()=>p.com_sal.valor,0);if(v>0){await C.guarda(p.id,v);n++}}return n}
})();
