/* =====================================================================================================
   v265 · APRENDER FAZENDO — PROJETOS: O PASSO “+ REVISÃO” NÃO EMPACA MAIS (Bruno, 01/12/2026)
   Bruno: “pressed + revisão 35 times and nothing changed” — o guia ficou parado no passo 9 do capítulo Projetos.
   Causa (reproduzida no treino): o passo só contava quando a revisão do executivo era EXATAMENTE “R01”. Um duplo clique
   (ou um segundo clique antes de o guia conferir) já gravava R02 — e daí em diante o passo nunca mais ficava pronto;
   cada clique a mais só somava revisões (R35 = 32 “cobráveis” no treino).
   Conserto:
   · o passo conta quando o executivo tem PELO MENOS uma revisão registrada (R01, R02… — não importa quantas);
   · “+ revisão” ignora o segundo clique que chega logo depois do primeiro (duplo clique = UMA revisão, também fora do treino,
     porque cada revisão acima das vendidas é cobrável do cliente);
   · a cadeia de Projetos (reunião 22/10) diz que o executivo só começa depois do aceite da arquitetura no anteprojeto. O guia
     mandava revisar um executivo que a própria tela mostrava “bloqueado”. Agora há um passo antes: registrar a data do aceite
     no PORTÃO do cartão roxo — o executivo destrava e ganha prazo; e “+ revisão” fica apagado enquanto o executivo ainda nem
     começou (portão fechado, sem revisão, status aguardando). Obras que já estão no executivo continuam como estão.
   · o lápis (Editar) da lista de entregáveis era BRANCO NO BRANCO — o botão de ícone (.iconbtn) usa a cor da barra preta do
     topo. Valia para ~40 botões de ícone dentro das telas (editar, remover, apagar…). Agora, fora da barra do topo, o ícone usa a
     cor do texto da tela (claro e escuro) e o fundo ao passar o mouse aparece.
   Nada é gravado na Base por esta camada: só o texto/conferência do guia, o comportamento do botão e a cor dos ícones.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v265p)return;window.__v265p=true;

/* ───── 0. botões de ícone visíveis fora da barra do topo ───── */
try{const st=document.createElement('style');st.id='v265-iconbtn';
  st.textContent='.iconbtn:not(header .iconbtn){color:var(--tx)}.iconbtn:not(header .iconbtn):hover{color:var(--tx);background:rgba(127,127,127,.16)}';
  document.head.appendChild(st)}catch(e){}

const EXEC='Infraestrutura / projeto executivo';
const revNum=e=>+String((e&&e.rev)||'').replace(/\D/g,'')||0;
const NAOCOMECOU=['','N/A','Aguardando projeto arq.'];
const fechado=o=>{try{const e=(o.entregaveis||[]).find(x=>x.nome===EXEC);if(!e)return false;
  return !((o.prj_gates||{}).arq1)&&revNum(e)===0&&NAOCOMECOU.includes(e.status||'')}catch(x){return false}};

/* ───── 1. duplo clique em “+ revisão” = uma revisão só ───── */
(function trava(){let n=0;const t=setInterval(()=>{n++;
  let ok=false;try{ok=typeof A==='object'&&typeof A.prjNovaRev==='function'}catch(e){}
  if(!ok){if(n>150)clearInterval(t);return}clearInterval(t);
  if(A.prjNovaRev.__v265)return;const orig=A.prjNovaRev;const ult={};
  const f=function(oid){const agora=Date.now();if(ult[oid]&&agora-ult[oid]<1200)return;ult[oid]=agora;return orig.apply(this,arguments)};
  f.__v265=true;A.prjNovaRev=f},100)})();

/* ───── 2. “+ revisão” apagado enquanto o executivo não começou (portão do anteprojeto fechado) ───── */
(function botao(){let n=0;const t=setInterval(()=>{n++;
  let ok=false;try{ok=typeof SCREENS==='object'&&typeof SCREENS.prjobras==='function'}catch(e){}
  if(!ok){if(n>150)clearInterval(t);return}clearInterval(t);
  const f=SCREENS.prjobras;if(f.__v265)return;
  const g=function(arg){let h=f.apply(this,arguments);if(typeof h!=='string'||!arg)return h;
    let o=null;try{o=(S.db.obras||[]).find(x=>x.id===arg)}catch(e){}
    if(!o||!fechado(o))return h;
    const b='<button class="btn-soft" style="font-size:10px" onclick="A.prjNovaRev(\''+arg+'\')">+ revisão</button>';
    return h.split(b).join('<button class="btn-soft" style="font-size:10px;opacity:.55;cursor:not-allowed" aria-disabled="true" title="O executivo ainda não começou: registre antes a data do aceite da arquitetura (anteprojeto), no portão logo acima." onclick="toast(\'O executivo ainda não começou: registre antes a data do aceite da arquitetura (anteprojeto), no portão logo acima.\',true)">+ revisão</button><div class="sub" style="font-size:10px">abre após o aceite do anteprojeto</div>')};
  g.__v265=true;SCREENS.prjobras=g;try{if(/^#\/prjobras\/./.test(location.hash)&&typeof render==='function')render()}catch(e){}},100)})();

/* ───── 3. o guia: passo do portão + passo da revisão que não empaca ───── */
const PR1="((S.db.propostas||[]).find(p=>/PROP-DEMO-001/.test(p.nome||''))||{})";
const OBRA="(get('obras',"+PR1+".obra_id)||{entregaveis:[]})";
const HOJE={campo:'Data do aceite (anteprojeto)'};Object.defineProperty(HOJE,'valor',{enumerable:true,get(){const x=new Date();return String(x.getDate()).padStart(2,'0')+'/'+String(x.getMonth()+1).padStart(2,'0')+'/'+x.getFullYear()}});
function aplica(){const caps=window.GUIA_CAPS;if(!Array.isArray(caps))return false;
  const c=caps.find(k=>(k.passos||[]).some(p=>p.id==='c2p09'));if(!c)return false;
  if(!c.__v246)return false;/* espera a v246 (ela reescreve passos e põe o “ir” das fichas) */
  if(c.__v265)return true;c.__v265=true;
  const i=c.passos.findIndex(p=>p.id==='c2p09');const ant=c.passos[i];
  ant.faca='Na mesma linha “Projeto executivo”, clique UMA vez em “+ revisão”.';
  ant.porque='A revisão R01 fica registrada e contada: 3 revisões vêm vendidas na proposta — da 4ª em diante o contador marca “cobrável”.';
  ant.pronto="(+String(("+OBRA+".entregaveis.find(e=>e.nome==='"+EXEC+"')||{}).rev||'').replace(/\\D/g,'')||0)>=1";
  const gate={id:'c2p09g',tela:ant.tela,menu:'Projetos › Projetos por obra › a obra › Fluxo de projetos (cartão roxo)',ir:ant.ir,irAbre:ant.irAbre,secao:ant.secao,
    faca:'No cartão roxo, na linha “PORTÃO · Aceite da arquitetura — anteprojeto”, clique no campo de data e digite a data de hoje — dia, mês e ano, só os números (a data está no quadro abaixo). Ou escolha “hoje” no calendário.',
    digite:[HOJE],semGuarda:true,
    alvo:{css:'#main input[type="date"][onchange*="\'arq1\'"]',texto:'',frame:null},
    porque:'Sem o aceite dos pontos pela arquitetura o executivo não começa. Com a data registrada o portão abre (cadeado verde) e o executivo ganha o prazo de 10 a 15 dias.',
    pronto:"!!(("+OBRA+".prj_gates||{}).arq1)"};
  c.passos.splice(i,0,gate);
  return true}
if(!aplica()){let n=0;const t=setInterval(()=>{if(aplica()||++n>150)clearInterval(t)},200)}
})();
