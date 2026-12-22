/* =====================================================================================================
   v344 · PÓS-VENDA AGORA É TAAG CARE (Bruno, 21/12/2026): "I need that pos-venda tab and everything that has to do
   with pos-venda sale be called TAAG Care."
   A v341 trocou só a LINHA DE VENDA e deixou o departamento com o nome antigo. Agora tudo o que a pessoa lê vira TAAG Care:
   o menu, os títulos das telas, os capítulos e passos do Aprender fazendo, as listas de unidade, os relatórios.
   As CHAVES gravadas na base não mudam (linha 'posvenda', unidade 'Pós-venda', rotas #/pos…) — só o texto na tela,
   para nenhum registro antigo se perder. O treino e o ERP usam a mesma camada: o mesmo nome nos dois.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v344care)return; window.__v344care=true;
const NOME='TAAG Care';
/* a frase em português: "do Pós-venda" → "da TAAG Care" etc. A ordem importa: as formas com artigo primeiro. */
const REG=[
  [/\b([Dd])os? Pós[- ][Vv]endas?\b/g,(m,d)=>d+'a '+NOME],
  [/\b([Nn])os? Pós[- ][Vv]endas?\b/g,(m,n)=>n+'a '+NOME],
  [/\b([Pp])elos? Pós[- ][Vv]endas?\b/g,(m,p)=>p+'ela '+NOME],
  [/\b([Aa])os? Pós[- ][Vv]endas?\b/g,(m,a)=>(a==='A'?'À ':'à ')+NOME],
  [/(^|[\s(“"'])([Oo]) Pós[- ][Vv]endas?\b/g,(m,s,o)=>s+(o==='O'?'A ':'a ')+NOME],
  [/\b(?:[Pp]ós[- ][Vv]endas?|PÓS[- ]VENDAS?|Pos[- ]venda)\b/g,()=>NOME],
  [/(^|[^\wÀ-ÿ])pós[- ]vendas?(?![\wÀ-ÿ])/g,(m,s)=>s+NOME],
  [/(^|[^\wÀ-ÿ])(?:Pós|pós|PÓS)[- ](?:[Vv]endas?|VENDAS?)(?![\wÀ-ÿ])/g,(m,s)=>s+NOME]
];
const TEM=/[Pp]ós[- ]?[Vv]enda|PÓS[- ]?VENDA|Pos[- ]venda/;
const V343=window.V343={NOME};
V343.txt=function(t){ if(typeof t!=='string'||!TEM.test(t))return t; let s=t; REG.forEach(([r,f])=>{s=s.replace(r,f)}); return s; };
const T=V343.txt;
const PULA={SCRIPT:1,STYLE:1,TEXTAREA:1,NOSCRIPT:1};
const ATTR=['title','placeholder','aria-label','data-label','alt'];
/* v368 (22/12/2026): <option>Pós-venda</option> sem atributo value usa o TEXTO como valor — trocar o texto trocava a chave que o
   formulário grava (o lançamento saía com unidade "TAAG Care" em vez de 'Pós-venda'). O valor é fixado antes de o texto mudar. */
function fixaValor(el){ try{ if(el&&el.tagName==='OPTION'&&!el.hasAttribute('value'))el.setAttribute('value',el.value); }catch(e){} }
function trocaNo(root){ try{
  if(!root)return;
  if(root.nodeType===3){ const p=root.parentElement; if(p&&!PULA[p.tagName]&&!p.isContentEditable){ const v=T(root.nodeValue); if(v!==root.nodeValue){ fixaValor(p); root.nodeValue=v; } } return; }
  if(root.nodeType!==1||PULA[root.tagName])return;
  const w=document.createTreeWalker(root,NodeFilter.SHOW_TEXT); let n; const mud=[];
  while((n=w.nextNode())){ const p=n.parentElement; if(!p||PULA[p.tagName]||p.isContentEditable)continue; const t=n.nodeValue; if(!t||!TEM.test(t))continue; mud.push([n,T(t)]); }
  mud.forEach(([x,v])=>{ if(x.nodeValue!==v){ fixaValor(x.parentElement); x.nodeValue=v; } });
  const els=root.querySelectorAll?[root,...root.querySelectorAll('['+ATTR.join('],[')+']')]:[];
  els.forEach(el=>ATTR.forEach(a=>{ const v=el.getAttribute&&el.getAttribute(a); if(v&&TEM.test(v))el.setAttribute(a,T(v)); }));
}catch(e){} }
function titulo(){ if(TEM.test(document.title))document.title=T(document.title); }
V343.tudo=()=>{ trocaNo(document.body); titulo(); };
/* só o que mudou é relido (a página inteira só na primeira vez e a cada troca de tela) */
const fila=new Set(); let ag=false;
const roda=()=>{ ag=false; const xs=[...fila]; fila.clear(); xs.forEach(trocaNo); titulo(); };
const obs=new MutationObserver(ms=>{ ms.forEach(m=>{ if(m.type==='characterData')fila.add(m.target); else m.addedNodes.forEach(x=>fila.add(x)); if(m.type==='attributes')fila.add(m.target); }); if(!ag){ ag=true; requestAnimationFrame(roda); } });
const liga=()=>{ try{ obs.observe(document.body,{childList:true,subtree:true,characterData:true,attributes:true,attributeFilter:ATTR}); }catch(e){} V343.tudo(); };
if(document.readyState==='loading')document.addEventListener('DOMContentLoaded',liga); else liga();
window.addEventListener('hashchange',()=>setTimeout(V343.tudo,60));
/* o Aprender fazendo fala o mesmo nome: capítulos, passos e os textos que o guia procura na tela */
function guia(){ const C=window.GUIA_CAPS; if(!Array.isArray(C))return false;
  /* só os campos de texto do guia — nunca entra em registros nem em funções */
  const CAMPOS=['titulo','sub','fase','faca','porque','ver','digite','alt','nota','objetivo','depto','resumo','dica','fim','menu'];
  const fix=o=>{ if(!o||typeof o!=='object')return; CAMPOS.forEach(k=>{ try{ const d=Object.getOwnPropertyDescriptor(o,k); if(!d||!('value' in d)||typeof d.value!=='string'||!d.writable)return; const v=T(d.value); if(v!==d.value)o[k]=v; }catch(e){} });
    try{ const a=o.alvo; if(a&&typeof a==='object')['texto','css'].forEach(k=>{ const d=Object.getOwnPropertyDescriptor(a,k); if(d&&'value' in d&&typeof d.value==='string'&&d.writable){ const v=T(d.value); if(v!==d.value)a[k]=v; } }); }catch(e){}
    ['aprendeu','menu'].forEach(k=>{ try{ const v=o[k]; if(Array.isArray(v))v.forEach((x,i)=>{ if(typeof x==='string'){ const y=T(x); if(y!==x)v[i]=y; } }); }catch(e){} }); };
  C.forEach(c=>{ fix(c); (c.passos||[]).forEach(fix); });
  return true; }
V343.guia=guia;
/* o guia monta a lista de capítulos de novo depois de carregar (v337): renomeia sempre que a lista muda de identidade,
   e antes de cada vez que o guia desenha (o painel e o "Me mostre onde" leem estes textos). */
/* outras camadas reescrevem passos depois de carregar: passa de novo a cada segundo (só testa texto; escreve só o que mudou) */
/* o menu nasce com o nome novo: os rótulos do NAV (o trilho e o guia comparam o título do botão com este rótulo) */
const nav=()=>{ try{ if(typeof NAV==='undefined'||!Array.isArray(NAV))return; const f=x=>{ if(!x||typeof x!=='object')return; ['label','titulo','nome','title'].forEach(k=>{ if(typeof x[k]==='string'){ const v=T(x[k]); if(v!==x[k])x[k]=v; } }); ['items','itens','children','sub','grupos'].forEach(k=>{ if(Array.isArray(x[k]))x[k].forEach(f); }); }; NAV.forEach(f); }catch(e){} };
const g=()=>{ nav(); guia(); };
setInterval(g,1000); g();
const embrulha=()=>{ const G=window.GUIA; if(!G||G.__v344care)return false; ['render','abrir','mostrar','desenha','painel'].forEach(f=>{ if(typeof G[f]==='function'){ const o=G[f]; G[f]=function(){ guia(); return o.apply(this,arguments); }; } }); G.__v344care=true; return true; };
let te=0; const e2=()=>{ if(!embrulha()&&++te<60)setTimeout(e2,500); }; e2();
})();
