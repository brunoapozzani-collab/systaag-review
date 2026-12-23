/* =====================================================================================================
   v370 · A COMISSÃO QUE O FINANCEIRO PAGA SEGUE A MARGEM REAL DA OBRA (Bruno, 22/12/2026)
   Teste dele: obra com previsão de R$ 24.658,04; lançou R$ 24.863,24 de despesa esperando prejuízo e a obra mostrou
   + R$ 855,75. A despesa entrou inteira. O que não fechava era a comissão, com duas contas para a mesma coisa:
     · a página da obra: comissão pela margem REAL (regra dele de 21/12: "of course! they get from the margin") = R$ 0,00;
     · o Financeiro (V123C.numeros / gerarProp / sync, Relatórios, Comissões): % da margem DA VENDA = R$ 1.060,95, e era
       isso que virava título quando o cliente pagava. A obra terminaria em −R$ 205,20, não em + R$ 855,75.
   Agora:
     1 · uma conta só: o motor usa a mesma proporção da obra (V347OBRA.calc → fS, fE). Despesa da obra e custo real do
         equipamento mudam a comissão; diária a mais não (09/12). RT e o plano da venda (FN.propPlano) não mudam;
     2 · título de comissão ainda ABERTO acompanha: a margem caiu, ele diminui (ou sai); a despesa foi estornada, ele volta.
         Título pago, ou de folha já fechada, nunca é tocado — e, na obra, o que já foi pago conta como custo (v347);
     3 · só vendas confirmadas no SYSTAAG com a regra por pessoa (v290). Venda histórica não muda;
     4 · abrir uma tela direto pelo link desenhava a versão antiga dela (camadas que se instalam por temporizador, depois
         do primeiro desenho): Resultado por obra mostrava 856 num cartão e −205,19 na tabela. Agora redesenha uma vez.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v370comissaoObra)return;window.__v370comissaoObra=true;
if(typeof S==='undefined'||!window.V123C||!window.V347OBRA)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const C=window.V123C,V=window.V370={};

/* ───── 1 · o fator da obra sobre a comissão desta pessoa nesta venda (1 = a margem da venda se manteve) ───── */
V.vale=(p,x)=>!!(p&&p.obra_id&&p.fin&&p.fin.confirmada&&!p.fin.historico&&x&&x.papel!=='rt'&&x.regra_v290);
let calculando=false;
V.fator=function(p,x){
  if(calculando||!V.vale(p,x))return 1;calculando=true;
  try{const c=V347OBRA.calc(p.obra_id);const m=c&&c.estado==='ok'&&c.mf&&c.mf[p.id];if(!m)return 1;
    const ps=x.pct_serv!=null?+x.pct_serv:+x.pct||0,pe=x.pct_equip!=null?+x.pct_equip:+x.pct||0;
    const venda=ps*m.s+pe*m.e;return venda>0?Math.max(0,(ps*m.s*c.fS+pe*m.e*c.fE)/venda):1}
  catch(e){return 1}finally{calculando=false}};
let real=0;
const _T=C.T;C.T=function(p,x){const t=_T.apply(this,arguments);return real?r2(t*V.fator(p,x)):t};
['numeros','gerarProp','sync','comprometido','previstas13'].forEach(k=>{const f=C[k];if(typeof f!=='function')return;
  C[k]=function(){if(k==='gerarProp'||k==='sync')T(()=>V347OBRA.esquece());real++;try{return f.apply(this,arguments)}finally{real--}}});

/* ───── 2 · os títulos abertos acompanham ───── */
const bruto=l=>l.bruto_part!=null?+l.bruto_part||0:+l.valor||0;
let toque=0;['pointerdown','keydown'].forEach(e=>window.addEventListener(e,()=>{toque=Date.now()},true));
V.ajusta=function(criar){let n=0;
  (S.db.propostas||[]).forEach(p=>{if(!p||!p.fin||!p.fin.confirmada||p.fin.historico)return;
    (p.fin.participantes||[]).forEach(x=>{if(!V.vale(p,x))return;const rs=C.recs(p,x);const m=C.numeros(p,x);
      const fixo=l=>V347OBRA.fixo(l);const pago=rs.filter(fixo).reduce((a,l)=>a+bruto(l),0),ab=rs.filter(l=>!fixo(l));
      const devido=m.modo==='proporcional'?Math.min(m.T,m.T*C.fracRec(p)):m.T;const alvo=r2(Math.max(0,devido-pago));let soma=r2(ab.reduce((a,l)=>a+bruto(l),0));
      if(soma>alvo+0.05){   /* diminui do último para o primeiro: o mesmo resultado em qualquer computador */
        for(let i=ab.length-1;i>=0&&soma>alvo+0.004;i--){const l=ab[i],b=bruto(l),fica=r2(Math.max(0,b-(soma-alvo)));soma=r2(soma-b+fica);n++;
          if(fica<0.5){S.db.lancamentos=S.db.lancamentos.filter(y=>y!==l);T(()=>log('lancamentos',l.id,'comissão retirada: a margem real da obra não paga mais esta parte'));continue}
          l.valor=r2((+l.valor||0)*fica/b);l.bruto_part=fica;
          put('lancamentos',l,'comissão ajustada à margem real da obra')}}
      else if(criar&&rs.length+(m.modo==='proporcional'?1:0)>0&&alvo-soma>=0.5){n++;if(m.modo==='proporcional')C.gerarProp(p,'ajuste pela margem real da obra');else if(!rs.some(l=>!l.pago_em&&V347OBRA.fixo(l)))C.sync(p,x,'margem real da obra')}
    })});
  if(n){window.__finVer=(window.__finVer||0)+1;T(()=>V347OBRA.esquece());T(()=>save())}
  return n};
let ult='';
const carimbo=()=>{const F=T(()=>S.db.fin.lancamentos,[])||[];return [T(()=>window.__v153_stamp?__v153_stamp():'',''),F.length,(S.db.lancamentos||[]).length,window.__finVer||0].join('|')};
const confere=()=>{if(window.__BOOT||!Array.isArray(S.db.propostas))return;const k=carimbo();if(k===ult)return;ult=k;
  const n=T(()=>V.ajusta(Date.now()-toque<15000),0);ult=carimbo();if(n)T(()=>renderMain())};
/* estorno, conferência e recebimento: acerta na hora, já com o que volta a ser devido */
T(()=>[[A,'estornarMov'],[A,'receber'],[A,'receberParcial'],[window.V184,'conferir']].forEach(([o,k])=>{const f=o&&o[k];if(typeof f!=='function'||f.__v370)return;
  o[k]=function(){const r=f.apply(this,arguments);T(()=>V.ajusta(true));return r};Object.keys(f).forEach(q=>{try{o[k][q]=f[q]}catch(e){}});o[k].__v370=1}));
let espera=0;
const liga=()=>{const f=window.renderMain;if(typeof f!=='function'||f.__v370)return;
  const g=function(){const r=f.apply(this,arguments);clearTimeout(espera);espera=setTimeout(confere,60);return r};Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__v370=1;window.renderMain=g};
liga();setTimeout(liga,3000);

/* ───── 4 · a tela aberta direto pelo link: se uma camada chegou depois do primeiro desenho, desenha de novo (uma vez por mudança) ───── */
(function(){
  const rota=()=>{const m=/^#\/([^/?]+)(?:\/([^?]*))?/.exec(location.hash||'');return m?[m[1],m[2]?decodeURIComponent(m[2]):undefined]:['home',undefined]};
  const R0={};Object.keys(SCREENS).forEach(k=>{R0[k]=T(()=>SCREENS[k],null)});
  const texto=h=>{const t=document.createElement('template');t.innerHTML=String(h||'');t.content.querySelectorAll('script,style').forEach(e=>e.remove());return t.content.textContent.replace(/\s+/g,' ')};
  let [k]=rota(),fn=R0[k],hash=location.hash,n=0;
  const iv=setInterval(()=>{if(window.__BOOT)return;if(++n>18)clearInterval(iv);
    const [k1,arg]=rota();if(location.hash!==hash){hash=location.hash;k=k1;fn=T(()=>SCREENS[k1],null);return}
    const agora=T(()=>SCREENS[k],null);if(!agora||agora===fn||k==='home')return;
    const a=document.activeElement;if((a&&/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName))||document.querySelector('.modal.show'))return;
    const antes=T(()=>texto(fn?fn(arg):''),''),depois=T(()=>texto(agora(arg)),antes);fn=agora;
    if(antes!==depois)T(()=>renderMain())},500);
})();
})();
