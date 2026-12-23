/* =====================================================================================================
   v370 · FLUXO DE CAIXA RESPONDE UMA PERGUNTA — "VAI FALTAR DINHEIRO?" (Bruno, 22/12/2026)
   "we have a couple of payables that are being considered as paid … it's showing an amount that is not 100% sure …
    it needs to be more intuitive to the user … make it look nicer, that's why we have the awesome skill."

   O que confundia (medido no treino dele: R$ 25.136,76 hoje, tela dizendo "Caixa saudável" e R$ 83.714,26):
     1. A tela misturava dinheiro que JÁ está na conta com dinheiro que ainda é promessa. R$ 65.000,00 "entravam" na semana 1,
        dos quais R$ 30.000,00 estavam ATRASADOS desde 17/12 — e nada dizia isso.
     2. "Caixa saudável" só era verdade se todos os clientes pagassem no dia. Sem eles o caixa fica negativo em 19/01.
     3. O que foi pago HOJE sumia: o saldo caía de R$ 50.000,00 (semana passada) para R$ 25.136,76 (hoje) sem nenhuma linha no meio.
     4. A conta com vencimento estimado pelo sistema (v360) aparecia igual a uma conta com data combinada.
   Agora, de cima para baixo: a resposta · AS 13 SEMANAS, todas à vista, cada uma com a sua saúde e as contas dela
   (Bruno, 22/12 22:38: "the manager needs to see the 13 weeks … that's how he measures if the company will survive or not") ·
   o certo e a promessa · o que já aconteceu · e a tabela completa + a conferência, fechadas até alguém pedir.
   NENHUMA CONTA MUDA: tudo sai de FS.fluxo13() (o motor de sempre) e dos títulos em aberto. Aqui só se separa e se mostra.
   Visual: a linguagem da tela da obra aprovada em 21/12 (Mercury, do awesome-design-md).
   ===================================================================================================== */
(function(){'use strict';
if(window.__fluxoResponde)return;window.__fluxoResponde=true;
if(typeof S==='undefined'||typeof FS!=='object'||typeof FN!=='object'||typeof SCREENS!=='object'||!window.V921)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const brl=v=>(r2(v)<0?'−':'')+'R$\u00a0'+Math.abs(r2(v)).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const dC=d=>dBR(d).slice(0,5);
const soma=(a,f)=>r2((a||[]).reduce((x,y)=>x+(+f(y)||0),0));
const pl=(n,a,b)=>n.toLocaleString('pt-BR')+' '+(n===1?a:b);
const dias=(a,b)=>Math.round((new Date(b+'T12:00:00')-new Date(a+'T12:00:00'))/864e5);
const estimado=l=>!!T(()=>V360PAG.origem(l).estimado,false);
const quem=l=>l.quem||l.favorecido||l.pessoa||l.fornecedor||l.categoria||'—';
const nb=(js,v)=>`<button type="button" class="nb" onclick="${js}">${v}</button>`;      /* número dentro de frase: porta para os registros dele */
const V=window.FLUXOR={aberta:false,sel:null};

/* ───────── UMA leitura: tudo o que a tela mostra sai daqui ───────── */
V.calc=function(F){
  F=F||FS.fluxo13();const H=today(),min=+F.min||0,c0=r2(F.cols[0].saldoIni);
  const W=F.sem.map((w,i)=>({i,n:w.n,ini:w.inicio,fim:w.fim,ent:r2(w.entradas),sai:r2(w.saidas),fica:r2(w.saldoFinal),rec:V921.titulosDaSemana(i,'ent'),pag:V921.titulosDaSemana(i,'sai')}));
  let p=c0;W.forEach(w=>{p=r2(p-w.sai);w.pior=p});                    /* o mesmo caixa se nenhum cliente pagar */
  const rec=[].concat(...W.map(w=>w.rec)),pag=[].concat(...W.map(w=>w.pag));
  const atr=rec.filter(l=>String(l.vencimento||'')<H),prazo=rec.filter(l=>String(l.vencimento||'')>=H);
  const ent=soma(W,w=>w.ent),sai=soma(W,w=>w.sai);
  const atrasado=soma(atr,l=>l.valor),noPrazo=r2(ent-atrasado);      /* a soma fecha com as Entradas do motor, sempre */
  const pagAtr=pag.filter(l=>String(l.vencimento||'')<H),pagEst=pag.filter(estimado);
  const L=T(()=>FST.lancamentos,[]).filter(l=>l&&l.data===H&&(l.tipo==='entrada'||l.tipo==='saida'));
  const hojeE=L.filter(l=>l.tipo==='entrada'),hojeS=L.filter(l=>l.tipo==='saida');
  const falta=W.findIndex(w=>w.pior<min-0.004),faltaTodos=W.findIndex(w=>w.fica<min-0.004);
  /* o dia e o valor da falta: anda título por título até a conta passar do que há em caixa */
  let dia='',valor=0,somaAte=0;
  if(falta>=0){const ate=W.slice(0,falta+1),ts=[].concat(...ate.map(w=>w.pag)),motor=soma(ate,w=>w.sai);
    if(Math.abs(soma(ts,l=>l.valor)-motor)<0.015){const por={};ts.forEach(l=>{const d=String(l.vencimento||'')<H?H:l.vencimento;por[d]=r2((por[d]||0)+(+l.valor||0))});
      let a=0;for(const d of Object.keys(por).sort()){a=r2(a+por[d]);if(c0-a<min-0.004){dia=d;somaAte=a;break}}}
    if(!dia){dia=W[falta].fim;somaAte=motor}
    valor=r2(somaAte+min-c0)}
  const estado=c0<min-0.004?'ja':faltaTodos>=0?'sim':falta>=0?'depende':(!ent&&!sai)?'vazio':'nao';
  return {F,H,min,c0,W,rec,pag,atr,prazo,ent,sai,atrasado,noPrazo,pagAtr,pagEst,hojeE,hojeS,hojeEnt:soma(hojeE,l=>l.valor),hojeSai:soma(hojeS,l=>l.valor),
    falta,faltaTodos,dia,valor,somaAte,estado,fimTodos:W[12].fica,fimNada:W[12].pior,fim:W[12].fim}};

/* o aviso curto das outras telas (Geral, Saúde) para de prometer: "saudável" só se não depender de ninguém */
T(()=>{const f=FN.status13;if(typeof f!=='function'||f.__fluxor)return;
  const g=function(sem){const r=f.apply(this,arguments);return T(()=>{if(!r||!r.ok)return r;const s=Array.isArray(sem)&&sem.length?sem:FN.semanas13(),min=T(()=>+PF().caixaMinimo,0)||0;
    let p=r2(s[0].saldoFinal-s[0].entradas+s[0].saidas);const cai=s.some(w=>(p=r2(p-w.saidas))<min-0.004);
    return cai?Object.assign({},r,{txt:'Positivo nas 13 semanas, se os clientes pagarem no dia',depende:true}):r},r)};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__fluxor=1;FN.status13=g});

/* ───────── estilo ───────── */
if(!document.getElementById('fluxor-css'))document.head.insertAdjacentHTML('beforeend',`<style id="fluxor-css">
#fluxor{--c:var(--card,#fff);--i:var(--tx,#28253b);--i2:var(--mut,#554e7b);--l:var(--bd,#e9e8f3);--pri:#5266eb;--prt:#3b4bc8;--g:#12784f;--r:#c0304a;--w:#8a5a0a;--fog:#c3c3cc;
 --lav:color-mix(in srgb,#5266eb 8%,var(--c));--g2:color-mix(in srgb,#16895c 14%,var(--c));--r2:color-mix(in srgb,#cf3f58 12%,var(--c));--w2:color-mix(in srgb,#d99a1f 18%,var(--c));
 color:var(--i);font-variant-numeric:tabular-nums;max-width:1180px}
[data-theme=dark] #fluxor{--g:#5fd3a6;--r:#ff9aad;--w:#f0c36a;--prt:#b3bcff}
#fluxor *{box-sizing:border-box;min-width:0}
#fluxor section{margin-top:44px}
#fluxor .eye{font-size:12px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--i2)}
#fluxor h2{font-size:clamp(20px,2.4vw,26px);font-weight:600;letter-spacing:-.01em;line-height:1.2;margin:0 0 4px;color:var(--i)}
#fluxor .s{color:var(--i2);font-size:15px;line-height:1.5;margin:0 0 16px;max-width:66ch}
#fluxor .st{display:inline-block;font-size:12.5px;font-weight:500;border-radius:40px;padding:3px 10px;line-height:1.4;background:color-mix(in srgb,var(--i2) 12%,var(--c));color:var(--i)}
#fluxor .st.ok{background:var(--g2);color:var(--g)}#fluxor .st.no{background:var(--r2);color:var(--r)}#fluxor .st.at{background:var(--w2);color:var(--w)}#fluxor .st.wt{background:var(--lav);color:var(--prt)}
#fluxor .pos{color:var(--g)}#fluxor .neg{color:var(--r)}#fluxor .m{color:var(--i2)}
#fluxor button{font:inherit;color:inherit;text-align:left}
#fluxor button:focus-visible,#fluxor summary:focus-visible,#fluxor a:focus-visible{outline:2px solid var(--pri);outline-offset:2px}
#fluxor .hero{background:#171721;color:#ededf3;border-radius:16px;padding:clamp(22px,3.6vw,40px);display:grid;grid-template-columns:minmax(0,1.25fr) minmax(0,1fr);gap:28px 48px;align-items:center;position:relative;overflow:hidden}
#fluxor .hero::before{content:"";position:absolute;right:-120px;top:-160px;width:440px;height:440px;border-radius:50%;background:radial-gradient(closest-side,rgba(82,102,235,.38),transparent);pointer-events:none}
#fluxor .hero>div{position:relative}
#fluxor .hero .eye{color:var(--fog)}
#fluxor .ans{font-size:clamp(28px,3.8vw,46px);font-weight:600;line-height:1.1;letter-spacing:-.015em;margin:10px 0 16px;color:#ededf3;text-wrap:balance}
#fluxor .ans em{font-style:normal}#fluxor .ans .g{color:#7fe0b6}#fluxor .ans .w{color:#f0c36a}#fluxor .ans .r{color:#ff9aad}
#fluxor .why{font-size:16px;line-height:1.55;color:var(--fog);margin:0;max-width:52ch}#fluxor .why b{color:#ededf3;font-weight:600}
#fluxor .hs{display:grid}
#fluxor .hs button{background:none;border:0;border-top:1px solid rgba(195,195,204,.18);padding:14px 0;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:baseline;gap:2px 16px;width:100%;cursor:pointer;color:#ededf3}
#fluxor .hs button:first-child{border-top:0;padding-top:0;display:block}
#fluxor .hs button>span{font-size:14.5px;color:var(--fog)}
#fluxor .hs button>b{font-size:19px;font-weight:600}
#fluxor .hs button:first-child>b{display:block;font-size:clamp(32px,4vw,50px);letter-spacing:-.02em;line-height:1.1;margin-top:4px}
#fluxor .hs button>b.r{color:#ff9aad}
#fluxor .steps{display:grid;grid-template-columns:repeat(var(--n,5),minmax(0,1fr));border:1px solid var(--l);border-radius:12px;background:var(--c);overflow:hidden}
#fluxor .steps button{background:none;border:0;border-left:1px solid var(--l);padding:20px 18px;cursor:pointer;display:flex;flex-direction:column;align-items:flex-start;gap:8px}
#fluxor .steps button:first-child{border-left:0}
#fluxor .steps button:hover,#fluxor details.wk>summary:hover{background:var(--lav)}
#fluxor .steps .t{font-size:14px;font-weight:500;line-height:1.3}
#fluxor .steps .v{font-size:clamp(17px,1.55vw,22px);font-weight:600;letter-spacing:-.01em;white-space:nowrap}
#fluxor .steps .d{font-size:13px;color:var(--i2);line-height:1.4}
#fluxor .steps .fim{background:var(--lav)}#fluxor .steps .fim .st{background:var(--c)}
#fluxor .nb{border:0;background:none;padding:0;cursor:pointer;font-weight:600;white-space:nowrap}#fluxor .nb:hover{text-decoration:underline;text-underline-offset:3px}#fluxor .why .nb{color:#ededf3}#fluxor .vz .nb{font-weight:400}
#fluxor .note{background:var(--lav);border-radius:12px;padding:13px 16px;font-size:14px;line-height:1.55;margin-top:12px}
#fluxor .cardc{background:var(--c);border:1px solid var(--l);border-radius:12px;padding:24px 24px 18px}
#fluxor .leg{display:flex;flex-wrap:wrap;gap:8px 28px;font-size:14px}
#fluxor .leg span::before{content:"";display:inline-block;width:18px;height:0;border-top:3px solid var(--k);vertical-align:middle;margin-right:8px}
#fluxor .leg .nk{margin-left:auto;color:var(--i2);font-size:13px}#fluxor .leg .nk::before{display:none}
#fluxor .w13b{container-type:inline-size;padding:20px 18px}
#fluxor .w13{display:grid;grid-template-columns:78px repeat(13,minmax(0,1fr));margin-top:16px}
#fluxor .wl,#fluxor .wc{display:grid;grid-template-rows:44px 30px 170px repeat(5,30px);align-items:center;border:0;background:none;padding:6px 0;font-size:12px}
#fluxor .wl{color:var(--i2);font-size:12.5px;line-height:1.15}
#fluxor .wc{cursor:pointer;text-align:center;border-radius:10px;justify-items:stretch}
#fluxor .wc:hover{background:color-mix(in srgb,#5266eb 6%,transparent)}#fluxor .wc[aria-pressed=true]{background:var(--lav);box-shadow:inset 0 0 0 1.5px #5266eb}
#fluxor .wc .h b{display:block;font-size:15px;font-weight:600;line-height:1.2}#fluxor .wc .h small{font-size:12px;color:var(--i2)}
#fluxor .wc .st{justify-self:center;font-size:11.5px;padding:2px 7px}
#fluxor .wc .c{white-space:nowrap;letter-spacing:-.02em}#fluxor .w13 .c.f{font-weight:700}#fluxor .wc .c i{display:none;font-style:normal}
#fluxor .bx{position:relative;display:block;height:150px;align-self:center}
#fluxor .bx u{position:absolute;left:16%;right:16%;border-radius:4px;text-decoration:none}#fluxor .bx .bom{background:#5266eb}#fluxor .bx .ruim{background:#cf3f58}
#fluxor .bx em{position:absolute;left:4%;right:4%;height:0;border-top:3px solid #cf3f58;box-shadow:0 0 0 1.5px var(--c);transform:translateY(-1.5px)}
#fluxor .bx s{position:absolute;left:0;right:0;border-top:1px solid #a3a3b3;text-decoration:none}
#fluxor #fluxor_semana{border-top:1px solid var(--l);margin-top:14px;padding-top:18px}
#fluxor .ph{display:flex;flex-wrap:wrap;gap:6px 12px;align-items:center}#fluxor .ph h3{font-size:18px;font-weight:600;margin:0;color:var(--i)}#fluxor #fluxor_semana .s{margin:4px 0 10px}#fluxor .vaz{margin:0;font-size:14.5px}
#fluxor .wtab{display:none}
@container (max-width:989px){#fluxor .w13{grid-template-columns:repeat(13,minmax(0,1fr))}#fluxor .wl,#fluxor .wc .c{display:none}#fluxor .wc{grid-template-rows:44px 16px 170px}
 #fluxor .wc .st{width:12px;height:12px;padding:0;border-radius:50%;font-size:0;background:var(--g)}#fluxor .wc .st.at{background:#d99a1f}#fluxor .wc .st.no{background:#cf3f58}
 #fluxor .wtab{display:block;margin-top:18px;border-top:1px solid var(--l)}
 #fluxor .wtab .wr{display:grid;grid-template-columns:92px 84px repeat(4,minmax(0,1fr));gap:0 10px;align-items:center;width:100%;border:0;border-top:1px solid var(--l);background:none;padding:8px 6px;font-size:14px;cursor:pointer}
 #fluxor .wtab .wr:first-child{border-top:0;cursor:default;font-size:12.5px;color:var(--i2)}#fluxor .wtab .wr>span:nth-child(n+3){text-align:right;white-space:nowrap}#fluxor .wtab .wr .st{justify-self:start;font-size:12px;padding:2px 8px}#fluxor .wtab b{font-weight:600}}
@container (max-width:600px){#fluxor .wc .h small{display:none}#fluxor .wc{grid-template-rows:30px 16px 150px}#fluxor .bx{height:130px}#fluxor .wtab .wr{grid-template-columns:62px 76px repeat(2,minmax(0,1fr));gap:0 6px;font-size:13px}#fluxor .wtab .es{display:none}#fluxor .wtab .wr:first-child>span{white-space:normal;line-height:1.2}}
#fluxor .wks{border:1px solid var(--l);border-radius:12px;background:var(--c);overflow:hidden}
#fluxor .gr{display:grid;grid-template-columns:minmax(170px,1.5fr) minmax(110px,1fr) minmax(110px,1fr) minmax(130px,1fr) 18px;gap:6px 18px;align-items:center;padding:14px 20px}
#fluxor .gr.hd{padding:11px 20px;border-bottom:1px solid var(--l)}
#fluxor .gr>.n{text-align:right;white-space:nowrap}
#fluxor .wk,#fluxor .vz{border-top:1px solid var(--l)}#fluxor .hd+*{border-top:0}
#fluxor details.wk>summary{list-style:none;cursor:pointer}#fluxor summary::-webkit-details-marker{display:none}
#fluxor .wk .w1{font-size:15.5px;font-weight:600;line-height:1.35}#fluxor .wk .w1 small,#fluxor .fc small{display:block;font-weight:400;font-size:12.5px;color:var(--i2);line-height:1.4}
#fluxor .wk .n{font-size:15.5px}#fluxor .wk .fc{font-weight:600}#fluxor .fc small.neg{color:var(--r)}
#fluxor .wk .n i{display:none;font-style:normal;color:var(--i2);font-size:12px}
#fluxor .vz{font-size:14px;color:var(--i2)}#fluxor .vz .gr{padding:10px 20px}
#fluxor .hj{background:var(--lav)}
#fluxor .cv{color:var(--i2);transition:transform .2s}#fluxor details[open]>summary .cv{transform:rotate(90deg)}
#fluxor .its{padding:0 20px 14px}
#fluxor .it{display:grid;grid-template-columns:92px minmax(0,1fr) auto minmax(110px,auto);gap:4px 16px;align-items:center;width:100%;border:0;border-top:1px solid var(--l);background:none;padding:11px 0;cursor:pointer;font-size:14px}
#fluxor .it:hover .q{text-decoration:underline;text-underline-offset:3px}
#fluxor .it .q{font-weight:500}#fluxor .it .q small{display:block;font-weight:400;font-size:12.5px;color:var(--i2)}
#fluxor .it .v{text-align:right;font-weight:600;white-space:nowrap}
#fluxor .lk{border:0;background:none;padding:12px 0 0;color:var(--prt);text-decoration:underline;text-underline-offset:3px;cursor:pointer;font-size:14px}
#fluxor details.cf{margin-top:28px;border:1px solid var(--l);border-radius:12px;background:var(--c)}
#fluxor details.cf>summary{list-style:none;cursor:pointer;display:flex;justify-content:space-between;align-items:center;gap:12px;padding:16px 20px;font-weight:600;font-size:15.5px}
#fluxor .cf .in{padding:0 20px 20px}
@media(max-width:1000px){#fluxor .steps{grid-template-columns:1fr}#fluxor .steps button{border-left:0;border-top:1px solid var(--l);display:grid;grid-template-columns:minmax(0,1fr) auto;gap:4px 12px;padding:15px 18px;width:100%}#fluxor .steps button:first-child{border-top:0}#fluxor .steps .v{font-size:18px;text-align:right}#fluxor .steps .d{grid-column:1/-1}#fluxor .steps .st{justify-self:start;grid-column:1/-1}}
@media(max-width:760px){#fluxor section{margin-top:34px}#fluxor .hero{grid-template-columns:1fr}
 #fluxor .gr.hd{display:none}#fluxor .gr{grid-template-columns:minmax(0,1fr) auto 14px;padding:13px 14px}#fluxor .gr>.w1{grid-column:1;grid-row:1}#fluxor .gr>.fc{grid-column:2;grid-row:1}#fluxor .gr>.cv{grid-column:3;grid-row:1}
 #fluxor .wk .gr>.en{grid-column:1;text-align:left;font-size:13.5px}#fluxor .wk .gr>.sa{grid-column:2;font-size:13.5px}#fluxor .wk .n i{display:inline}
 #fluxor .fc small{white-space:normal;max-width:130px}#fluxor .vz .gr{padding:9px 14px}#fluxor .vz .en,#fluxor .vz .sa{display:none}
 #fluxor .its{padding:0 14px 12px}#fluxor .it{grid-template-columns:minmax(0,1fr) auto}#fluxor .it .dt{grid-column:1;font-size:12.5px;color:var(--i2)}#fluxor .it .q{grid-column:1/-1}#fluxor .it .v{grid-column:2;grid-row:1}#fluxor .it .pp{grid-column:1/-1}
 #fluxor .cardc{padding:18px 14px 14px}#fluxor .cf .in{padding:0 12px 14px}}
</style>`);

/* ───────── as portas: cada número abre os registros dele ───────── */
let U=null;                                                              /* a última leitura desenhada */
V.lista=function(k){if(!U)return;const M={atr:['Atrasado: devia ter entrado até hoje',U.atr,1],prazo:['Clientes que ainda vão pagar, no prazo',U.prazo,1],rec:['Tudo o que os clientes ainda vão pagar',U.rec,1],pag:['Contas a pagar em aberto',U.pag,0]}[k];if(!M)return;
  V921.gaveta(M[0]+' · 13 semanas',M[1],['Vencimento',M[2]?'Cliente':'Fornecedor','Descrição','Valor'],
    l=>`<tr style="cursor:pointer" onclick="V921.fechar();try{V907.abrir('${E(l.id)}')}catch(e){}"><td style="white-space:nowrap">${dBR(l.vencimento)}${estimado(l)?'<div class="sub">estimado</div>':''}</td><td>${E(quem(l))}</td><td>${E(l.descricao||l.categoria||'')}</td><td class="text-end" style="white-space:nowrap">${brl(l.valor)}</td></tr>`)};
const saude=(u,w)=>w.fica<u.min-0.004?['no','Falta']:w.pior<u.min-0.004?['at','Depende']:['ok','Saudável'];
V.semana=(i,vai)=>{V.sel=i;if(!U)return;document.querySelectorAll('#fluxor .w13 .wc').forEach((e,k)=>e.setAttribute('aria-pressed',k===i));const p=document.getElementById('fluxor_semana');if(p){p.innerHTML=painel(U,i);if(vai)p.scrollIntoView({behavior:'smooth',block:'center'})}};
V.abre=id=>{const e=document.getElementById(id);if(!e)return;if(e.tagName==='DETAILS')e.open=true;e.scrollIntoView({behavior:'smooth',block:'center'})};
V.conf=e=>{V.aberta=e.open};

/* ───────── 1 · a resposta ───────── */
function hero(u){
  const alvo=u.min>0?`o caixa mínimo de <b>${brl(u.min)}</b>`:'zero';const mn=u.min>0?` e o mínimo é <b>${brl(u.min)}</b>`:'';
  const R={
   ja:['Não. Já está faltando dinheiro.','r',`Hoje a conta tem ${nb("location.hash='#/fsaldos'",brl(u.c0))}, abaixo de ${alvo}.`],
   sim:[`Não. Falta dinheiro na semana ${u.faltaTodos+1}.`,'r',T(()=>{const w=u.W[u.faltaTodos];return `Na semana de <b>${dBR(w.ini)}</b> o caixa cai para ${nb("FLUXOR.semana("+u.faltaTodos+",1)",brl(w.fica))}, abaixo de ${alvo}. Sem os clientes, falta já em <b>${dBR(u.dia)}</b>.`},'')],
   depende:['Sim, se os clientes pagarem.','w',`Até <b>${dBR(u.dia)}</b> há ${nb("FLUXOR.lista('pag')",brl(u.somaAte))} de contas a pagar. Na conta há ${nb("location.hash='#/fsaldos'",brl(u.c0))}${mn}. Faltam ${nb("FLUXOR.semana("+u.falta+",1)",brl(u.valor))}, que precisam vir dos clientes até lá.`],
   nao:['Sim. Nas 13 semanas o caixa paga tudo.','g',u.sai?`As contas das 13 semanas somam ${nb("FLUXOR.lista('pag')",brl(u.sai))} e a conta já tem ${nb("location.hash='#/fsaldos'",brl(u.c0))}. Não depende de nenhum cliente.`:`Não há nenhuma conta a pagar marcada nas 13 semanas.`],
   vazio:['Nada marcado ainda.','',`Nenhum cliente a receber e nenhuma conta a pagar nas próximas 13 semanas.`]}[u.estado];
  const nT=u.W.filter(w=>w.fica>=u.min-0.004).length,nN=u.W.filter(w=>w.pior>=u.min-0.004).length;
  return `<div class="hero" id="fluxor_resposta" data-estado="${u.estado}" data-falta="${u.valor}" data-dia="${u.dia}"><div><div class="eye">A empresa está saudável nas próximas 13 semanas?</div><div class="ans"><em class="${R[1]}">${R[0]}</em></div><p class="why">${R[2]}</p></div>
   <div class="hs"><button type="button" onclick="location.hash='#/fsaldos'" title="abrir Saldos das contas"><span>Na conta hoje</span><b class="${u.c0<0?'r':''}">${brl(u.c0)}</b></button>
   <button type="button" onclick="FLUXOR.abre('fluxor_caminhos')" title="ver as 13 semanas"><span>Se todos pagarem</span><b class="${nT<13?'r':''}">${nT} de 13 semanas ${u.min>0?'acima do mínimo':'no positivo'}</b></button>
   <button type="button" onclick="FLUXOR.abre('fluxor_caminhos')" title="ver as 13 semanas"><span>Se ninguém pagar</span><b class="${nN<13?'r':''}">${nN} de 13 semanas ${u.min>0?'acima do mínimo':'no positivo'}</b></button></div></div>`}

/* ───────── 2 · a conta, com a certeza de cada parte ───────── */
function passos(u){
  const b=(js,t,v,cls,st,d,x)=>`<button type="button" class="${x||''}" onclick="${js}"><span class="t">${t}</span><span class="v ${cls}">${v}</span><span class="st ${st[0]}">${st[1]}</span><span class="d">${d}</span></button>`;
  const P=[b("location.hash='#/fsaldos'",'Na conta hoje',brl(u.c0),u.c0<0?'neg':'',['ok','Já aconteceu'],u.hojeSai||u.hojeEnt?`Já conta o que ${u.hojeSai?'saiu':'entrou'} hoje: ${brl(u.hojeSai||u.hojeEnt)}${u.hojeSai&&u.hojeEnt?' (e entrou '+brl(u.hojeEnt)+')':''}`:'Só dinheiro que entrou e saiu de verdade')];
  if(u.atrasado>0.004){const d=dias(u.atr[0].vencimento,u.H);P.push(b("FLUXOR.lista('atr')",'+ Clientes atrasados',brl(u.atrasado),'',['no','Venceu e não entrou'],`${pl(u.atr.length,'parcela','parcelas')}, a mais antiga há ${pl(d,'dia','dias')}`))}
  P.push(b("FLUXOR.lista('prazo')",'+ Clientes no prazo',brl(u.noPrazo),'',['wt','Vendido, falta receber'],u.prazo.length?`${pl(u.prazo.length,'parcela','parcelas')}, a próxima em ${dBR(u.prazo[0].vencimento)}`:'Nenhuma parcela marcada'));
  const ex=[];if(u.pagAtr.length)ex.push(`${brl(soma(u.pagAtr,l=>l.valor))} já venceu`);if(u.pagEst.length)ex.push(`${brl(soma(u.pagEst,l=>l.valor))} com data estimada, ninguém confirmou`);
  P.push(b("FLUXOR.lista('pag')",'− Contas a pagar',brl(u.sai),'',[u.pagAtr.length?'no':u.pagEst.length?'at':'wt','Ainda não foi pago'],ex.length?ex.join(' · '):u.pag.length?`${pl(u.pag.length,'conta','contas')}, a próxima em ${dBR(u.pag[0].vencimento)}`:'Nenhuma conta marcada'));
  P.push(b("FLUXOR.abre('fluxor_caminhos')",`= Em ${dBR(u.fim)}`,brl(u.fimTodos),u.fimTodos<0?'neg':'',['wt','Se tudo acontecer no dia'],'É uma previsão, não é saldo','fim'));
  return `<section id="fluxor_conta" data-c0="${u.c0}" data-atrasado="${u.atrasado}" data-prazo="${u.noPrazo}" data-sai="${u.sai}" data-fim="${u.fimTodos}"><h2>O que é certo e o que ainda é promessa</h2><p class="s">Toque em qualquer número para ver de onde ele vem.</p>
   <div class="steps" style="--n:${P.length}">${P.join('')}</div>
   <div class="note">Só entra aqui a proposta que o Comercial marcou como <b>Vendida</b>. Proposta em negociação fica de fora. Conta a pagar só sai do saldo quando alguém aperta <b>Pagar</b>.</div></section>`}

/* ───────── 2 · AS 13 SEMANAS: nenhuma escondida, nenhuma juntada, sem rolar para o lado ───────── */
function grafico(u){
  const hi=Math.max(...u.W.map(w=>Math.max(w.fica,w.pior)),u.min,0),lo=Math.min(...u.W.map(w=>Math.min(w.fica,w.pior)),0),sp=(hi-lo)||1,Y=v=>(hi-v)/sp*100,z=Y(0);
  const grande=u.W.some(w=>[w.fica,w.pior,w.ent,w.sai].some(v=>v>=1e6||v<=-1e5));          /* número comprido demais: os centavos saem da coluna (ficam no painel) */
  const n=v=>(r2(v)<0?'−':'')+Math.abs(r2(v)).toLocaleString('pt-BR',grande?{maximumFractionDigits:0}:{minimumFractionDigits:2,maximumFractionDigits:2});
  const barra=(v,c)=>`<u class="${c}" style="top:${Math.min(Y(v),z)}%;height:${Math.max(Math.abs(Y(v)-z),.6)}%"></u>`;
  const sel=V.sel!=null?V.sel:u.falta>=0?u.falta:0;   /* a semana que a pessoa escolheu; sem escolha, a primeira que preocupa */
  const col=(w,i)=>{const st=saude(u,w),ini=r2(w.fica-w.ent+w.sai);
    return `<button type="button" class="wc" id="fluxor_w${i}" aria-pressed="${sel===i}" onclick="FLUXOR.semana(${i})" aria-label="Semana ${i+1}, ${dBR(w.ini)} a ${dBR(w.fim)}: ${st[1]}. Fica com ${brl(w.fica)}; sem os clientes ${brl(w.pior)}">
     <span class="h"><b>${i+1}</b><small>${dC(w.ini)}</small></span><span class="st ${st[0]}">${st[1]}</span>
     <span class="bx" aria-hidden="true">${barra(w.fica,w.fica<u.min-0.004?'ruim':'bom')}<em style="top:${Y(w.pior)}%"></em><s style="top:${z}%"></s></span>
     <span class="c m"><i>Começa com</i>${n(ini)}</span><span class="c ${w.ent?'pos':'m'}"><i>Entra</i>${w.ent?n(w.ent):'—'}</span><span class="c ${w.sai?'neg':'m'}"><i>Sai</i>${w.sai?n(w.sai):'—'}</span>
     <span class="c f ${w.fica<0?'neg':''}"><i>Fica com</i>${n(w.fica)}</span><span class="c ${w.pior<u.min-0.004?'neg':'m'}"><i>Sem os clientes</i>${n(w.pior)}</span></button>`};
  const q=k=>u.W.filter(w=>saude(u,w)[0]===k).length,res=[[q('ok'),'ok','saudável','saudáveis'],[q('at'),'at','depende dos clientes','dependem dos clientes'],[q('no'),'no','sem dinheiro','sem dinheiro']].filter(x=>x[0]).map(x=>`<span class="st ${x[1]}">${x[0]} ${x[0]===1?x[2]:x[3]}</span>`).join(' ');
  return `<section id="fluxor_caminhos"><h2>As 13 semanas</h2><p class="s">${res}</p><div class="cardc w13b">
   <div class="leg"><span style="--k:#5266eb">Caixa se todos pagarem</span><span style="--k:#cf3f58">Caixa se nenhum cliente pagar</span><span class="nk">Valores em R$${grande?', sem centavos':''}</span></div>
   <div class="w13"><div class="wl" aria-hidden="true"><span class="h">Semana</span><span class="sx">Saúde</span><span class="bx"></span><span class="c">Começa com</span><span class="c">Entra</span><span class="c">Sai</span><span class="c f">Fica com</span><span class="c">Sem os clientes</span></div>${u.W.map(col).join('')}</div>
   <div id="fluxor_semana" aria-live="polite">${painel(u,sel)}</div>
   <div class="wtab"><div class="wr"><span>Semana</span><span>Saúde</span><span class="es">Entra</span><span class="es">Sai</span><span>Fica com</span><span>Sem os clientes</span></div>${u.W.map((w,i)=>{const st=saude(u,w);return `<button type="button" class="wr" onclick="FLUXOR.semana(${i},1)"><span><b>${i+1}</b> <span class="m">${dC(w.ini)}</span></span><span class="st ${st[0]}">${st[1]}</span><span class="es ${w.ent?'pos':'m'}">${w.ent?n(w.ent):'—'}</span><span class="es ${w.sai?'neg':'m'}">${w.sai?n(w.sai):'—'}</span><span class="${w.fica<0?'neg':''}"><b>${n(w.fica)}</b></span><span class="${w.pior<u.min-0.004?'neg':'m'}">${n(w.pior)}</span></button>`}).join('')}</div></div></section>`}

/* ───────── 4 · semana a semana ───────── */
const linha=(u,l,ent)=>{const v=String(l.vencimento||''),at=v<u.H;
  const st=at?['no',`atrasado há ${pl(dias(v,u.H),'dia','dias')}`]:!ent&&estimado(l)?['at','data estimada']:ent?['wt','falta receber']:['wt','falta pagar'];
  return `<button type="button" class="it" onclick="V907.abrir('${E(l.id)}')"><span class="dt">${dBR(v)}</span><span class="q">${E(quem(l))}<small>${E(l.descricao||l.categoria||'')}</small></span><span class="pp"><span class="st ${st[0]}">${st[1]}</span></span><span class="v ${ent?'pos':'neg'}">${ent?'+':'−'} ${brl(l.valor)}</span></button>`};
const LIM=10;
function painel(u,i){const w=u.W[i],st=saude(u,w),its=w.rec.map(l=>[l,1]).concat(w.pag.map(l=>[l,0])).sort((a,b)=>String(a[0].vencimento).localeCompare(String(b[0].vencimento)));
  const fr=st[0]==='no'?`Falta dinheiro: o caixa fecha em <b class="neg">${brl(w.fica)}</b>, mesmo com os clientes pagando.`:st[0]==='at'?`Fecha em <b>${brl(w.fica)}</b> se os clientes pagarem. Sem eles, fecha em <b class="neg">${brl(w.pior)}</b>.`:`Fecha em <b>${brl(w.fica)}</b>. Mesmo sem nenhum cliente, fecha em <b>${brl(w.pior)}</b>.`;
  return `<div class="ph"><h3>Semana ${i+1}, ${dBR(w.ini)} a ${dBR(w.fim)}</h3><span class="st ${st[0]}">${st[1]}</span></div><p class="s">${fr}</p>${its.length?its.slice(0,LIM).map(([l,e])=>linha(u,l,e)).join(''):'<p class="m vaz">Nada marcado para entrar ou sair nesta semana.</p>'}${its.length>LIM?`<button type="button" class="lk" onclick="V921.verSemana(${i},'ent')">Ver tudo o que entra (${w.rec.length})</button>&emsp;<button type="button" class="lk" onclick="V921.verSemana(${i},'sai')">Ver tudo o que sai (${w.pag.length})</button>`:''}`}
function semanas(u){
  const v=x=>x?brl(x):'<span class="m">—</span>';
  const cab=(w1,sub,e,s,f,fx,c)=>`<div class="w1">${w1}${sub?`<small>${sub}</small>`:''}</div><div class="n en ${e?'pos':''}"><i>${e?'entra ':''}</i>${v(e)}</div><div class="n sa ${s?'neg':''}"><i>${s?'sai ':''}</i>${v(s)}</div><div class="n fc">${f}${fx||''}</div>${c===false?'<span></span>':'<i class="bi bi-chevron-right cv" aria-hidden="true"></i>'}`;
  const vz=(a,b,f,txt)=>`<div class="vz"><div class="gr"><div class="w1">${dC(a)} a ${dC(b)} · ${txt}</div><div class="n en">—</div><div class="n sa">—</div><div class="n fc">${nb("FLUXOR.abre('fluxor_conta')",brl(f))}</div><span></span></div></div>`;
  let h='';
  /* o que já aconteceu */
  const ps=u.F.past||[];
  if(ps.length&&ps.every(p=>!p.entradas&&!p.saidas))h+=vz(ps[0].a,ps[ps.length-1].b,ps[ps.length-1].saldoFim,'nada entrou nem saiu');
  else ps.forEach((p,i)=>{const k=ps.length-i;h+=!p.entradas&&!p.saidas?vz(p.a,p.b,p.saldoFim,'nada entrou nem saiu'):`<details class="wk"><summary class="gr">${cab(dC(p.a)+' a '+dC(p.b),'já aconteceu',r2(p.entradas),r2(p.saidas),brl(p.saldoFim))}</summary><div class="its">${p.entradas?`<button type="button" class="lk" onclick="V921.verPassado(${k},'entrada')">Ver as entradas em Lançamentos</button>&emsp;`:''}${p.saidas?`<button type="button" class="lk" onclick="V921.verPassado(${k},'saida')">Ver as saídas em Lançamentos</button>`:''}</div></details>`});
  /* hoje */
  const hj=u.hojeE.map(l=>[l,1]).concat(u.hojeS.map(l=>[l,0]));
  h+=hj.length?`<details class="wk hj" id="fluxor_hoje" data-ent="${u.hojeEnt}" data-sai="${u.hojeSai}"><summary class="gr">${cab('Hoje, '+dC(u.H),'já entrou ou já saiu da conta',u.hojeEnt,u.hojeSai,brl(u.c0))}</summary><div class="its">${hj.slice(0,LIM).map(([l,e])=>`<button type="button" class="it" onclick="V921.verPassado(0,'${e?'entrada':'saida'}')"><span class="dt">${dBR(l.data)}</span><span class="q">${E(l.favorecido||'—')}<small>${E(l.descricao||'')}${l.conta?' · '+E(l.conta):''}</small></span><span class="pp"><span class="st ok">${e?'recebido':'pago'}</span></span><span class="v ${e?'pos':'neg'}">${e?'+':'−'} ${brl(l.valor)}</span></button>`).join('')}${hj.length>LIM?`<button type="button" class="lk" onclick="V921.verPassado(0,'${u.hojeS.length?'saida':'entrada'}')">Ver ${hj.length} em Lançamentos</button>`:''}</div></details>`
    :`<div class="vz hj"><div class="gr"><div class="w1" style="font-weight:600;color:var(--i)">Hoje, ${dC(u.H)}</div><div class="n en">—</div><div class="n sa">—</div><div class="n fc" style="color:var(--i)">${nb("location.hash='#/fsaldos'",brl(u.c0))}</div><span></span></div></div>`;
  return `<section id="fluxor_semanas"><h2>O que já aconteceu</h2><p class="s">As duas últimas semanas e hoje: é daqui que sai o saldo da conta.</p>
   <div class="wks"><div class="gr hd"><span class="eye">Quando</span><span class="eye n">Entrou</span><span class="eye n">Saiu</span><span class="eye n">Ficou com</span><span></span></div>${h}</div></section>`}

/* ───────── 5 · monta: a tela antiga vira a conferência, fechada ───────── */
V.html=function(h){
  const t=document.createElement('template');t.innerHTML=h;const c=t.content;
  const q=s=>c.querySelector(s);const tb=q('#fs_fluxo'),ponte=q('#fs_fluxo_ponte');if(!tb||!ponte)return h;
  const u=U=V.calc();
  const conf=q('#v921_conf'),prova=q('#ffo_fluxo_ponte');
  const erro=(conf&&conf.dataset.ok!=='1')||(prova&&(prova.dataset.prova!=='1'||Math.abs(+prova.dataset.dif||0)>=0.02));
  const cab=T(()=>{const a=ponte.previousElementSibling;return a&&/Fluxo de caixa/.test(a.textContent||'')?a:null},null);
  if(cab)cab.remove();
  const dentro=document.createElement('div');[ponte,tb.closest('.card')||tb,conf,prova,q('#v921_info'),q('#fs_fluxo_info'),q('#v921_nota')||q('#fs_fluxo_nota')].forEach(e=>{if(e&&!dentro.contains(e))dentro.appendChild(e)});
  const topo=document.createElement('div');topo.appendChild(c);          /* o que sobrou são avisos de outras partes (folha, instalação): continuam em cima */
  const hd=`<div class="d-flex justify-content-between align-items-start flex-wrap gap-2 mb-3"><div><h4 class="mb-1">Fluxo de caixa</h4><div class="sub">O dinheiro das próximas 13 semanas, de ${dBR(u.H)} a ${dBR(u.fim)}.</div></div><a class="btn-soft" href="#/parametros">Caixa mínimo ${brl(u.min)}</a></div>`;
  return `${topo.innerHTML}<div id="fluxor">${hd}${hero(u)}${grafico(u)}${passos(u)}${semanas(u)}
   <details class="cf" id="fluxor_conf" ${V.aberta||erro?'open':''} ontoggle="FLUXOR.conf(this)"><summary><span>Conferir cada número <span class="st ${erro?'no':'ok'}" style="margin-left:8px">${erro?'há uma diferença':'✓ tudo confere'}</span></span><i class="bi bi-chevron-right cv" aria-hidden="true"></i></summary><div class="in">${dentro.innerHTML}</div></details></div>`};
function liga(){const f=SCREENS.fluxo;if(typeof f!=='function'||f.__fluxor)return;
  const g=function(){const h=f.apply(this,arguments);if(typeof h!=='string'||h.indexOf('id="fs_fluxo"')<0)return h;
    try{return V.html(h)}catch(e){console.error('[fluxo]',e);return h}};
  Object.keys(f).forEach(k=>{try{g[k]=f[k]}catch(e){}});g.__fluxor=1;SCREENS.fluxo=g}
liga();
})();
