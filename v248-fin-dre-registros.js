/* v248 · A TELA DA DRE DO FINANCEIRO: TODO NÚMERO É A SOMA DOS LANÇAMENTOS QUE O CLIQUE ABRE (30/11/2026)
   Par do v248-fin-integracao.js (FS.dre com window.__DRE_REAL). Este arquivo é o ÚLTIMO a embrulhar SCREENS.dre:
   liga a chave enquanto a tela (e todas as camadas dela) é desenhada, e acerta os rótulos que ainda falavam do modelo
   ou da planilha. Nada é calculado aqui. */
(function(){
'use strict';
if(window.__v248dre||typeof SCREENS!=='object'||typeof SCREENS.dre!=='function')return; window.__v248dre=true;
const T_=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const f=SCREENS.dre;
const w=function(){ const was=window.__DRE_REAL; window.__DRE_REAL=true; let h;
  try{ h=f.apply(this,arguments); }finally{ window.__DRE_REAL=was; }
  if(typeof h!=='string')return h;
  return T_(()=>{ const d=document.createElement('div'); d.innerHTML=h;
    const w2=document.createTreeWalker(d,NodeFilter.SHOW_TEXT); let n; const ns=[]; while((n=w2.nextNode()))ns.push(n);
    ns.forEach(x=>{ let v=x.nodeValue; if(!v)return; const v0=v;
      v=v.replace('lançamentos do mês (planilha + ERP) pela linha do plano de contas','os lançamentos do mês, cada código do plano de contas na sua linha')
         .replace('obras confirmadas × avanço físico + orçamento fixo','os lançamentos do mês, cada código do plano de contas na sua linha')
         .replace(/^EBITDA GERENCIAL$/,'EBITDA').replace('= EBITDA gerencial','= EBITDA').replace('Viagens e obra (204.1–204.5)','Viagens e obra (201.4 · 201.7 · 201.8)');
      if(v!==v0)x.nodeValue=v; });
    return d.innerHTML; },h); };
Object.keys(f).forEach(k=>{try{w[k]=f[k]}catch(e){}}); SCREENS.dre=w;
})();
