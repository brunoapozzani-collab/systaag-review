/* =====================================================================================================
   v345e · FINANCEIRO — AUDITORIA 21/12/2026 (prototype-audit, spec Financeiro + TAAG Care)

   O QUE ESTAVA ERRADO
   1) Tarja vermelha falsa "Instalação incompleta do fechamento da folha … Recarregue a página; se continuar,
      abra um chamado" (Bruno viu em A pagar e receber, no Modo treino; a auditoria achou em #/pagar — camada 2).
      Medido: a sonda de saúde da folha (FFO.__saude) chama SCREENS.pagar com um carimbo e confere se o carimbo
      sobrevive no HTML final. Quando o endereço ainda é o antigo #/pagar (os cartões do Geral levam para
      #/pagar/30d, #/pagar/todos…), o envoltório de redirecionamento da v248 (A pagar → A pagar e receber)
      devolve só "Abrindo A pagar e receber…" e joga fora a tela — o carimbo some e a sonda grita
      "SCREENS.pagar: o envoltório foi alcançado, mas o que ele escreve NÃO sobrevive no HTML final da tela".
      Não era falha de instalação: era a sonda perguntando à tela no endereço errado.
      Além disso, se a saúde for pedida DE DENTRO de uma sonda (reentrada), ela só olhava a marca __ffo da
      função de cima — que as camadas posteriores não copiam — e acusava "marca (reentrada da sonda)".
   2) #/fiscal (endereço antigo) ficava em branco: ia para #/finlanc/notas, que por sua vez vai para #/nf —
      dois saltos, cada um com um render inteiro; a auditoria (camada 1) leu a tela vazia no meio do caminho.
      O mesmo vale para todo redirecionamento em cadeia (#/notas → #/pagar/todos → …).

   A REGRA
   · Uma conferência nunca pode acusar falha que não mediu: a sonda pergunta à tela no endereço onde ela de fato
     aparece; dentro de uma sonda, vale o veredito da sonda de fora (ou o último completo) — a detecção real fica.
   · Um endereço antigo leva direto à tela final: o render não para na metade de um redirecionamento.

   O QUE MUDOU
   A) SCREENS.pagar/receber/despaprov: durante a sonda da folha, se o endereço é o antigo (#/pagar…), a tela é
      chamada com o endereço da tela nova (#/pagrec/…) por um instante (history.replaceState não dispara
      hashchange; o endereço volta antes de qualquer um ver — mesmo truque já usado no index.html).
   B) FFO.__saude: chamada reentrante devolve o último veredito completo (sem ele, não acusa — a sonda de fora,
      que está rodando, decide). Fora da reentrada nada muda: um envoltório que realmente some continua vermelho.
   D) Segurança (auditoria 25c, 1 valor): v327-admissao.js tinha o salário zero digitado no modelo da ficha do RH. O salário
      mora no cofre — agora o modelo nasce com salario:null. Editado no próprio v327 (o modelo é uma const dentro do
      fechamento dele; uma camada não alcança). Conferido: Folha, RH, Comissões e Fluxo com uma linha salario:null na
      folha não mostram NaN/null (todo leitor usa ||0, +x, BRL() ou mostra '—').
   C) renderMain: se a tela redirecionou durante o render (o endereço mudou), a tela final é desenhada na hora;
      os hashchange que chegam depois para o MESMO endereço só repintam o menu (sem renderizar duas vezes).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345eFinCare)return; window.__v345eFinCare=true;
const T=(f,d)=>{try{return f()}catch(e){return d}};

/* ───── A · a sonda pergunta à tela no endereço novo ───── */
const NOVO={pagar:'#/pagrec/pagar',receber:'#/pagrec/receber',despaprov:'#/pagrec/pagar'};
function sondaDe(args){const s=T(()=>window.FFO&&FFO.__sonda,null);return !!(s&&s.token&&args&&args.length&&args[0]===s.token)}
function noEndereco(hash,fn){
  const antes=location.href,base=antes.replace(/#.*$/,'');
  try{history.replaceState(history.state,'',base+hash)}catch(e){return fn()}
  try{return fn()}finally{try{history.replaceState(history.state,'',antes)}catch(e){}}
}
Object.keys(NOVO).forEach(k=>{
  const f=T(()=>SCREENS[k],null);if(typeof f!=='function'||f.__v345e)return;
  const g=function(){
    const args=arguments,self=this;
    if(sondaDe(args)&&location.hash.indexOf('#/'+k)===0)return noEndereco(NOVO[k],()=>f.apply(self,args));
    return f.apply(self,args);
  };
  Object.keys(f).forEach(x=>{try{g[x]=f[x]}catch(e){}});g.__v345e=1;SCREENS[k]=g;
});

/* ───── B · saúde reentrante não acusa pela marca ───── */
(function(){
  const F=window.FFO;if(!F||typeof F.__saude!=='function'||F.__saude.__v345e)return;
  const s0=F.__saude;let ultimo=null;
  const s=function(){
    const r=s0.apply(this,arguments);
    if(!r||typeof r!=='object')return r;
    if(!r.reentrada){ultimo=r;return r}
    const nota=ultimo?'reentrada: vale o último veredito completo da sonda':'reentrada: a sonda de fora está rodando e decide';
    Object.keys(r.envolvidos||{}).forEach(k=>{
      const ok=ultimo?!!(ultimo.envolvidos||{})[k]:true;
      r.envolvidos[k]=ok;r.como[k]=nota+(ultimo&&ultimo.como&&!ok?' — '+ultimo.como[k]:'');
    });
    r.criticos=ultimo?(ultimo.criticos||[]).slice():[];
    r.faltando=Object.keys(r.envolvidos||{}).filter(k=>!r.envolvidos[k]);
    return r;
  };
  Object.keys(s0).forEach(x=>{try{s[x]=s0[x]}catch(e){}});s.__v345e=1;F.__saude=s;
})();

/* ───── C · redirecionamento em cadeia: a tela final na hora ───── */
(function(){
  const rm=window.renderMain;if(typeof rm!=='function'||rm.__v345e)return;
  const pular={};let prof=0;
  const g=function(){
    if(prof||sondaDe(arguments))return rm.apply(this,arguments);
    let cur=location.hash,r,hops=0;prof++;
    try{
      r=rm.apply(this,arguments);
      /* a tela mudou o endereço durante o render (redirecionou): desenha já a tela do endereço novo, até 3 saltos */
      while(hops<3&&location.hash!==cur){cur=location.hash;hops++;try{rm.apply(this,[])}catch(e){console.error('[v345e] tela final do redirecionamento',e);break}}
    }finally{prof--}
    if(hops)pular[location.hash]={n:hops,t:Date.now()};
    return r;
  };
  Object.keys(rm).forEach(x=>{try{g[x]=rm[x]}catch(e){}});g.__v345e=1;window.renderMain=g;
  try{renderMain=g}catch(e){}
  const rd=window.render;if(typeof rd!=='function'||rd.__v345e)return;
  const r2=function(){
    const p=pular[location.hash],ev=T(()=>window.event,null);
    /* só o hashchange que o próprio redirecionamento disparou é pulado — qualquer outro render() passa */
    if(p&&p.n>0&&ev&&ev.type==='hashchange'&&Date.now()-p.t<2000){p.n--;if(!p.n)delete pular[location.hash];try{if(typeof renderNav==='function')renderNav()}catch(e){}return}
    return rd.apply(this,arguments);
  };
  Object.keys(rd).forEach(x=>{try{r2[x]=rd[x]}catch(e){}});r2.__v345e=1;window.render=r2;
})();
})();
