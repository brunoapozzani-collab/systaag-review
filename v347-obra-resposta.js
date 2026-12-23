/* =====================================================================================================
   v347 · A OBRA RESPONDE UMA PERGUNTA: "ESTA OBRA DÁ DINHEIRO?" (Bruno, 21/12/2026)
   Pedido dele: "redo the way obra is shown because there are stuff being repeated and it is making me lost" — e a ordem:
     1 · a resposta (sim/não, quanto fica com a TAAG, ao lado do que a proposta prometeu e da meta);
     2 · para agir hoje (comprar, aprovar, cobrar);
     3 · por quê (da proposta até a previsão, passo a passo, em palavras simples);
     4 · o que aconteceu de verdade — uma linha por setor dono do número (Financeiro, Estoque, Operação, Nota fiscal,
         Lançamentos, Pessoas), nada digitado na obra;
     5 · estamos indo na direção certa? (ritmo do gasto × avanço, quem está pagando a obra, e se os dias mudarem);
     6 · mais detalhes, fechados até pedir (títulos e caixa, linha do tempo, documentos e NFs, a proposta por frente).
   Maquete aprovada por ele no mesmo dia ("That's exactly what i was looking for").

   REGRAS DELE QUE ESTE ARQUIVO APLICA (todas de 21/12/2026, salvo indicação):
     · os 4,5% (bonificação) são a RESERVA DE COMISSÃO da proposta — "what they believe will be the cost of commission to
       the team" — e cobrem TODO MUNDO que ganha na venda (vendedor, gerente, participação nos lucros). A comissão real
       depende da margem real; o que sobra da reserva volta para o resultado, o que passa sai da margem;
     · a comissão acompanha a margem real: despesa da obra baixa a base, diária a mais NÃO baixa (09/12 e 21/12);
     · a linha de equipamentos fecha quando o produto SAI do estoque, ao custo real de compra;
     · mão de obra = diárias feitas × vendidas; a obra pode terminar MELHOR que a proposta (obra concluída COM apontamento
       fecha no real). O que não tem registro nunca vira ganho: produto sem saída do Estoque continua contado ao custo
       da proposta, e obra concluída sem diária apontada continua com a mão de obra vendida;
     · RT conta quando é paga; impostos entram pela guia lançada (as NFs emitidas aparecem na linha);
     · cada número aparece uma vez e diz de onde vem; dois números que dá para subtrair mostram a ponte.

   UMA FONTE POR NÚMERO — nada é reinventado:
     · V923.dados(oid) continua sendo a função da obra (vendido, linhas da proposta × realizado, despesas, dinheiro);
       este arquivo só acrescenta a PREVISÃO (V347OBRA.calc) e a escreve em d.fim — a lista de Obras, o Início e a
       página leem o mesmo número (o v345 já lia d.fim);
     · margem por frente = M.margemFrente (v276) · diárias = V345OBRA.calc · a comprar = FI.faltaPorDestino ·
       garantia do TAAG Care = FPV.garantiaDaObra · títulos = S.db.lancamentos · saídas do estoque = V913.saidas.
   CONSERTO ACHADO NO CAMINHO: V913.saidas contava como custo da obra a unidade que SAIU e VOLTOU (Ret/Troc): no treino,
     2 caixas devolvidas somavam R$ 4.230,00 ao custo real da Obra 1001 e ao CMV. Unidade que voltou ao estoque não é custo.
   v369 (22/12/2026): a mão de obra passa a ser prevista POR SERVIÇO e os dias de Projeto vêm do Cronograma de projetos
   (V369DP, v369-dias-de-projeto.js): a linha, a barra "Da venda até o que fica" e a corrente dos três setores são de lá.
   Nada é gravado: este arquivo só lê.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v347obraresposta)return;window.__v347obraresposta=true;
if(typeof S==='undefined'||typeof SCREENS!=='object'||!window.V923||typeof V923.dados!=='function')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>((+v||0)<-0.004?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const sg=v=>(v>0.004?'+ ':'')+brl(v);
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const pc1=v=>((+v||0)*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const dBR=d=>d?String(d).slice(0,10).split('-').reverse().join('/'):'';
const soma=(a,f)=>r2((a||[]).reduce((x,y)=>x+(+f(y)||0),0));
const hoje=()=>T(()=>today(),new Date().toISOString().slice(0,10));
const pl=(n,um,varios)=>n1(n)+' '+(Math.abs(n-1)<0.005?um:varios);
const V=window.V347OBRA={};

/* ───────────── conserto: unidade que saiu e voltou ao estoque não é custo da obra ───────────── */
V.voltou=x=>!!(x&&x.u&&x.u.estado!=='entregue'&&x.u.fora!=='cliente'&&x.u.proposta_id!==x.proposta_id);
T(()=>{const _s=V913.saidas;if(typeof _s!=='function'||_s.__v347)return;
  const w=function(){return (_s.apply(this,arguments)||[]).filter(x=>!V.voltou(x))};
  Object.keys(_s).forEach(k=>{try{w[k]=_s[k]}catch(e){}});w.__v347=1;V913.saidas=w;window.__finVer=(window.__finVer||0)+1});

/* ───────────── a previsão: UMA função (a página, a lista de Obras e o Início leem daqui, por d.fim) ───────────── */
/* memória de um tique: a lista de Obras pede a previsão de 200+ obras no mesmo desenho — o que é da base inteira
   (a comprar por destino, saídas do estoque) é lido UMA vez por desenho, não uma vez por obra */
let TIQUE=null;
function tique(){if(!TIQUE){TIQUE={};setTimeout(()=>{TIQUE=null},0)}return TIQUE}
function faltaDe(oid){const t=tique();if(!t.fal){t.fal=new Map();(T(()=>FI.faltaPorDestino(),[])||[]).forEach(y=>{if(y&&y.oid)t.fal.set(y.oid,y)})}return t.fal.get(oid)||null}
function saidasDe(oid){const t=tique();if(!t.sai){t.sai=new Map();(T(()=>V913.saidas(),[])||[]).forEach(x=>{if(!x||!x.obra_id)return;if(!t.sai.has(x.obra_id))t.sai.set(x.obra_id,[]);t.sai.get(x.obra_id).push(x)})}return t.sai.get(oid)||[]}
function compute(d){
  const o=d.o,oid=o.id;
  const c={oid,estado:!d.prs.length?'semvenda':!d.com.length?'semlista':'ok',parcial:d.com.length>0&&d.sem.length>0};
  const L={};(d.linhas||[]).forEach(l=>{L[l.k]=l});const P=k=>+(L[k]&&L[k].prop)||0,Rl=k=>+(L[k]&&L[k].real)||0;
  c.concl=/conclu/i.test(String(o.situacao||''))||!!o.finalizada_em;
  /* equipamentos, produto por produto: a linha fecha quando sai do estoque */
  const prod={},ordem=[];const pega=k=>{if(!prod[k]){prod[k]={id:k,qtd:0,cat:0,env:0,real:0,ult:''};ordem.push(k)}return prod[k]};
  d.com.forEach(y=>(y.p.blocos||[]).forEach(b=>(b.itens||[]).forEach(i=>{const q=+i.qtd||0;if(!i.produto_id||!(q>0))return;const x=pega(i.produto_id);x.qtd+=q;x.cat+=q*(+i.custo_unit||0)})));
  /* só entra na conta a saída das propostas que estão na conta (ou sem proposta, ligada à obra). O que saiu para outra
     proposta da obra — sem venda registrada — não tem preço de venda para comparar: fica fora, à vista, com a ponte */
  const naConta=new Set(d.com.map(y=>y.p.id)),foraP={};c.eqFora=0;c.eqForaUn=0;
  const sai=saidasDe(oid).filter(x=>{if(!x.proposta_id||naConta.has(x.proposta_id)||c.estado!=='ok')return true;
    const v=+x.custo||0;c.eqFora+=v;c.eqForaUn++;const q=foraP[x.proposta_id]||(foraP[x.proposta_id]={id:x.proposta_id,numero:T(()=>get('propostas',x.proposta_id).numero,'')||x.proposta_id,un:0,custo:0});q.un++;q.custo+=v;return false});
  c.eqFora=r2(c.eqFora);c.foraProps=Object.values(foraP).map(q=>(q.custo=r2(q.custo),q)).sort((a,b)=>b.custo-a.custo);
  /* a tabela de preços tem o mesmo produto em duas linhas (ex.: "HQR-VCRX-BA" e "HQR-VCRX-BA."): a proposta usa uma, o Estoque
     deu saída na outra. É a mesma peça — a saída fecha a linha da proposta, não vira "fora da lista" */
  const cod=id=>T(()=>String((get('produtos',id)||{}).nome||'').split(' — ')[0].toUpperCase().replace(/[\s.]+$/,'').replace(/\s+/g,' ').trim(),'');
  const porCod={};ordem.forEach(id=>{const c0=cod(id);if(c0&&!porCod[c0])porCod[c0]=id});
  sai.forEach(x=>{let k=T(()=>x.u.produto_id,'')||'?';if(!prod[k]){const c0=cod(k);if(c0&&porCod[c0])k=porCod[c0]}const p=pega(k);p.env++;p.real+=+x.custo||0;if(String(x.data||'')>p.ult)p.ult=String(x.data||'').slice(0,10)});
  c.prod=ordem.map(k=>{const p=prod[k];const un=p.qtd?p.cat/p.qtd:0;const f=Math.min(p.env,p.qtd);
    return {id:k,nome:T(()=>{const q=get('produtos',k);return q?(q.nome||q.modelo||k):k},k),qtd:p.qtd,env:p.env,falta:Math.max(0,p.qtd-p.env),cat:r2(p.cat),fechCat:r2(f*un),restoCat:r2((p.qtd-f)*un),real:r2(p.real),ult:p.ult}});
  c.eqProp=P('equip');c.eqRealTot=Rl('equip');c.eqReal=r2(Math.max(0,c.eqRealTot-c.eqFora));c.eqEstoque=r2(Math.max(0,(d.equipEstoque||0)-c.eqFora));c.eqDireto=r2(c.eqReal-c.eqEstoque);
  c.eqFechCat=soma(c.prod,p=>p.fechCat);c.eqEnvUn=soma(c.prod,p=>p.env);c.eqUn=soma(c.prod,p=>p.qtd);
  const fal=faltaDe(oid);
  c.falta=fal?{un:+fal.un||0,itens:+fal.itens||0,custo:r2(fal.custo)}:null;
  if(c.estado!=='ok'){c.jaCustou=r2(d.gasto);return c}
  c.eqResto=r2(Math.max(0,c.eqProp-c.eqFechCat-Math.max(0,c.eqDireto)));c.eqSemSaida=c.concl&&c.eqResto>0.004;
  c.eqComprar=c.falta?r2(Math.min(c.eqResto,c.falta.custo)):0;c.eqReserv=r2(c.eqResto-c.eqComprar);
  c.eqFim=r2(c.eqReal+c.eqResto);c.dEq=r2(c.eqProp-c.eqFim);
  /* mão de obra: enquanto a obra anda, conta o maior entre vendido e feito; concluída, fecha no que foi feito */
  c.diasFeitos=r2(Object.values(T(()=>o.fin_real.dias,{})||{}).reduce((a,v)=>a+(+v||0),0));
  c.moProp=P('mo');c.moReal=Rl('mo');c.moFechou=c.concl&&c.diasFeitos>0;c.moFim=c.moFechou?c.moReal:Math.max(c.moProp,c.moReal);c.dMo=r2(c.moProp-c.moFim);
  /* v369 (22/12/2026): a previsão passa a ser POR SERVIÇO — dia a mais de Projeto não some atrás de dia de Instalação ainda não feito */
  T(()=>{if(window.V369DP)V369DP.ajustaMo(d,c)});
  c.impProp=P('imp');c.impReal=Rl('imp');c.impFim=Math.max(c.impProp,c.impReal);c.dImp=r2(c.impProp-c.impFim);
  c.rtProp=P('rt');c.rtReal=Rl('rt');c.rtFim=Math.max(c.rtProp,c.rtReal);c.dRt=r2(c.rtProp-c.rtFim);
  c.desp=r2(d.despTotal||0);
  const g=T(()=>FPV.garantiaDaObra(oid),null)||{},f=T(()=>FPV.pvForaDaObra(oid),null)||{};
  c.gar=r2((+g.total||0)-(+g.naAgregada||0)-(+f.total||0));c.garN=+g.n||0;
  /* comissões × a reserva de 4,5% */
  c.reserva=P('bon');c.bonPct=T(()=>{const s=[...new Set(d.com.map(y=>+y.p.bonificacao||0))];return s.length===1?s[0]:null},null);
  let mS=0,mE=0;const mfs=d.com.map(y=>{const m=T(()=>M.margemFrente(y.p),null);const ok=m&&m.s&&m.e;const a=ok?+m.s.margem||0:0,b=ok?+m.e.margem||0:(+y.R.margem||0);mS+=a;mE+=b;return {p:y.p,s:a,e:b}});
  c.mS=r2(mS);c.mE=r2(mE);
  /* v370: a base da comissão para QUALQUER total de despesas — a página usa a de hoje; "se aprovar" usa a de hoje + as pendentes */
  const bases=desp=>{let e=r2(mE+c.dEq),s=r2(mS-desp);if(s<0){e=r2(e+s);s=0}return {s,e,fS:mS>0?Math.max(0,s)/mS:0,fE:mE>0?Math.max(0,e)/mE:0}};   /* a despesa que passa da margem de serviço sai da de equipamentos */
  const B0=bases(c.desp);c.baseE=B0.e;c.baseS=B0.s;
  c.base=r2(mS+mE+c.dEq-c.desp);
  const pes={},ord=[];
  mfs.forEach(x=>(T(()=>x.p.fin.participantes,[])||[]).forEach(q=>{if(!q||q.papel==='rt')return;const k=q.pessoa_id||q.nome||'?';
    if(!pes[k]){pes[k]={nome:q.nome||'—',papel:q.papel||'',vS:0,vE:0,pS:[],pE:[]};ord.push(k)}
    const ps=q.pct_serv!=null?+q.pct_serv:+q.pct||0,pe=q.pct_equip!=null?+q.pct_equip:+q.pct||0;pes[k].vS+=ps/100*x.s;pes[k].vE+=pe/100*x.e;pes[k].pS.push(ps);pes[k].pE.push(pe)}));
  const fS=B0.fS,fE=B0.fE;c.fS=fS;c.fE=fE;c.mf={};mfs.forEach(x=>{c.mf[x.p.id]={s:x.s,e:x.e}});
  c.pessoas=ord.map(k=>{const q=pes[k];const um=a=>{const s=[...new Set(a)];return s.length===1?s[0]:null};
    return {nome:q.nome,papel:q.papel,pS:um(q.pS),pE:um(q.pE),venda:r2(q.vS+q.vE),vS:q.vS,vE:q.vE,prev:r2(q.vS*fS+q.vE*fE),pago:0}});
  c.semRegra=!c.pessoas.length;
  c.comVenda=c.semRegra?c.reserva:soma(c.pessoas,q=>q.venda);
  const ids=new Set(d.prs.map(p=>p.id));
  const tit=(S.db.lancamentos||[]).filter(l=>l&&!l.estornado_por&&(l.obra_id===oid||(l.origem==='proposta'&&ids.has(l.origem_id))));
  const ehCom=l=>l.sub==='com'||/^203\.[2-5]/.test(String(l.cdc||'')),ehRt=l=>l.sub==='rt'||String(l.cdc||'')==='203.1';
  c.titCom=tit.filter(l=>l.tipo!=='receber'&&ehCom(l));c.titRt=tit.filter(l=>l.tipo!=='receber'&&ehRt(l)&&!ehCom(l));
  c.titRec=tit.filter(l=>l.tipo==='receber');
  c.comGerado=soma(c.titCom,l=>l.valor);c.comPago=soma(c.titCom.filter(l=>l.pago_em),l=>l.valor);c.comRetido=c.titCom.some(l=>l.retido&&!l.pago_em);
  c.rtGerado=soma(c.titRt,l=>l.valor);c.rtAberto=soma(c.titRt.filter(l=>!l.pago_em),l=>l.valor);
  c.nfTot=c.titRec.length;c.nfEmit=c.titRec.filter(l=>l.nf&&!/emitir/i.test(String(l.nf))).length;
  /* v370: comissão já paga é custo, mesmo que a margem caia depois; e comissão lançada à mão na obra (203.2 a 203.5) também conta */
  c.pessoas.forEach(q=>{q.pago=soma(c.titCom.filter(l=>V.fixo(l)&&l.pessoa===q.nome),l=>Math.max(0,(+(l.bruto_part!=null?l.bruto_part:l.valor)||0)-(+l.coberta_salario||0)));q.pelaMargem=q.prev;q.prev=Math.max(q.prev,q.pago)});
  c.comLanc=T(()=>+d.linhas.find(l=>l.k==='com').real,0)||0;
  /* o que foi lançado à mão soma com a regra de cada pessoa (o Financeiro ainda vai pagar a regra) — o mesmo total de Relatórios › Comissões */
  c.comMao=soma((T(()=>S.db.fin.lancamentos,[])||[]).filter(l=>l&&l.obra_id===oid&&l.tipo==='saida'&&!l.estorno_de&&!l.estornado_por&&/^203(\.[2-9]\d*)?$/.test(String(l.cdc||''))),l=>l.valor);
  const comissaoCom=desp=>{const b=bases(desp);return c.semRegra?Math.max(c.comLanc,c.reserva):r2(c.comMao+soma(c.pessoas,q=>Math.max(q.pago,r2(q.vS*b.fS+q.vE*b.fE))))};
  c.comFim=comissaoCom(c.desp);c.dCom=r2(c.reserva-c.comFim);
  c.fimCom=extra=>r2(c.fim-extra+c.comFim-comissaoCom(r2(c.desp+extra)));   /* a previsão se mais "extra" de despesa entrar na obra */
  /* a previsão */
  c.tot=r2(d.totLista);c.prop=r2(d.margem);
  c.fim=r2(c.prop+c.dEq+c.dMo+c.dImp+c.dRt-c.desp-c.gar+c.dCom);
  c.mgProp=c.tot?c.prop/c.tot:0;c.mgFim=c.tot?c.fim/c.tot:0;
  c.alvo=T(()=>+d.com[0].R.alvo,0.35)||0.35;
  c.jaCustou=r2(d.gasto);c.exec=r2(c.eqReal+c.moReal+c.desp);c.execOrc=r2(c.eqProp+c.moProp);
  return c;
}
/* embrulha V923.dados: d.fim passa a ser a previsão desta página (o v345 leva d.fim para a lista de Obras e o Início) */
let dentro=0;
T(()=>{const _d=V923.dados;if(_d.__v347)return;
  const w=function(oid){if(!dentro){const m=tique().d;if(m&&m.has(oid))return m.get(oid)}
    const d=_d.apply(this,arguments);if(!d||dentro)return d;dentro++;
    try{const t=tique();t.calc=t.calc||new Map();let c=t.calc.get(oid);if(!c){c=compute(d);t.calc.set(oid,c)}d.v347=c;if(c.estado==='ok')d.fim=c.fim}catch(e){console.error('v347 calc',e)}finally{dentro--}
    const t=tique();(t.d=t.d||new Map()).set(oid,d);return d};
  Object.keys(_d).forEach(k=>{try{w[k]=_d[k]}catch(e){}});w.__v347=1;V923.dados=w});
V.calc=oid=>T(()=>V923.dados(oid).v347,null);
V.esquece=()=>{TIQUE=null};
/* comissão que não muda mais: paga, ou dentro de uma folha já fechada (a presa pela margem ainda não entrou na folha) */
V.fixo=l=>!!(l&&(l.pago_em||(l.tipo==='folha_part'&&!l.retido&&T(()=>FFO.fechada(String(l.gerado_em||l.vencimento||'').slice(0,7)),false)===true)));

/* ───────────── estilo (a linguagem da maquete aprovada; cores de dado: verde bom · vermelho ruim · âmbar atenção) ───────────── */
(function(){if(document.getElementById('v347-css'))return;const st=document.createElement('style');st.id='v347-css';st.textContent=`
#v347{--o-card:var(--card,#fff);--o-ink:var(--tx,#28253b);--o-ink2:var(--mut,#554e7b);--o-line:var(--bd,#e9e8f3);--o-pri:#5266eb;--o-prit:#3b4bc8;--o-peri:#9cb4e8;
 --o-good:#12784f;--o-bad:#c0304a;--o-warn:#8a5a0a;--o-night:#171721;--o-night2:#1e1e2a;--o-ondark:#ededf3;--o-fog:#c3c3cc;
 --o-lav:color-mix(in srgb,#5266eb 9%,var(--o-card));--o-good2:color-mix(in srgb,#16895c 14%,var(--o-card));--o-bad2:color-mix(in srgb,#cf3f58 12%,var(--o-card));--o-warn2:color-mix(in srgb,#d99a1f 18%,var(--o-card));
 color:var(--o-ink);font-variant-numeric:tabular-nums;max-width:1180px}
[data-theme=dark] #v347{--o-good:#5fd3a6;--o-bad:#ff9aad;--o-warn:#f0c36a;--o-prit:#b3bcff}
#v347 *{box-sizing:border-box;min-width:0}
#v347 .sub a{color:var(--o-prit)}
#v347 section{margin-top:44px}
#v347 .o7-eye{font-size:12px;font-weight:600;letter-spacing:.07em;text-transform:uppercase;color:var(--o-ink2)}
#v347 h2.o7-h{font-size:clamp(20px,2.4vw,26px);font-weight:600;letter-spacing:-.01em;line-height:1.2;margin:2px 0 4px;color:var(--o-ink)}
#v347 .o7-sub{color:var(--o-ink2);font-size:15px;margin:0 0 16px;max-width:66ch}
#v347 .o7-g{color:var(--o-good)}#v347 .o7-r{color:var(--o-bad)}#v347 .o7-w{color:var(--o-warn)}#v347 .o7-m{color:var(--o-ink2)}
#v347 .o7-card{background:var(--o-card);border:1px solid var(--o-line);border-radius:12px;padding:22px}
#v347 .o7-pill{display:inline-flex;align-items:center;gap:6px;border-radius:40px;padding:4px 11px;font-size:12.5px;font-weight:500;white-space:nowrap;background:color-mix(in srgb,var(--o-ink2) 12%,var(--o-card));color:var(--o-ink)}
#v347 .o7-btn{border:0;border-radius:32px;min-height:40px;padding:0 20px;font-weight:500;font-size:14.5px;background:var(--o-lav);color:var(--o-ink);white-space:nowrap;cursor:pointer;display:inline-flex;align-items:center;text-decoration:none}
#v347 .o7-btn.o7-pri{background:var(--o-pri);color:#fff}
#v347 .o7-bridge{background:var(--o-lav);border-radius:12px;padding:13px 16px;font-size:14px;color:var(--o-ink);margin-top:14px;line-height:1.55}
#v347 .o7-bridge b{font-weight:600}
#v347 a.o7-lk,#v347 button.o7-lk{color:var(--o-prit);text-decoration:underline;text-underline-offset:3px;background:none;border:0;padding:0;font:inherit;cursor:pointer}
#v347 .o7-st{font-size:12.5px;font-weight:500;border-radius:40px;padding:3px 10px;white-space:nowrap;display:inline-block}
#v347 .o7-st.ok{background:var(--o-good2);color:var(--o-good)}#v347 .o7-st.wt{background:var(--o-lav);color:var(--o-ink2)}#v347 .o7-st.no{background:var(--o-bad2);color:var(--o-bad)}#v347 .o7-st.at{background:var(--o-warn2);color:var(--o-warn)}
/* 1 · a resposta */
/* 23/12/2026 (Bruno): "taking too much of the page — keep all the information and style but smaller": resposta à esquerda,
   as duas barras à direita, a ponte embaixo; cerca de um terço da tela, o dinheiro é o maior. Mede a largura do cartão, não a da janela. */
#v347 .o7-herow{container-type:inline-size;margin-top:8px}
#v347 .o7-hero{background:var(--o-night);color:var(--o-ondark);border-radius:16px;padding:14px 24px;display:grid;grid-template-columns:minmax(290px,.5fr) minmax(0,1fr);gap:10px 28px;align-items:center;position:relative;overflow:hidden}
#v347 .o7-hero::before{content:"";position:absolute;right:-90px;top:-130px;width:320px;height:320px;border-radius:50%;background:radial-gradient(closest-side,rgba(82,102,235,.35),transparent);pointer-events:none}
#v347 .o7-hero>div{position:relative;z-index:1}
#v347 .o7-hero .o7-eye{color:var(--o-fog);font-size:11.5px}
#v347 .o7-ans{font-size:19px;font-weight:600;line-height:1.2;letter-spacing:-.01em;margin:8px 0 4px;color:var(--o-ondark)}
#v347 .o7-ans em{font-style:normal;color:#f0c36a}#v347 .o7-ans em.g{color:#7fe0b6}#v347 .o7-ans em.r{color:#ff9aad}
#v347 .o7-stat,#v347 button.o7-nb.o7-stat{display:block;font-size:clamp(32px,4.2cqw,38px);font-weight:600;line-height:1.1;letter-spacing:-.02em;white-space:nowrap;color:var(--o-ondark);width:auto}
#v347 .o7-cap{color:var(--o-fog);font-size:13px;margin-top:4px}
#v347 .o7-track{--o-ri:100px;position:relative;height:12px;border-radius:6px;background:rgba(175,178,206,.2);margin:20px 0 24px}
#v347 .o7-fill{position:absolute;left:0;top:0;bottom:0;border-radius:6px;background:linear-gradient(90deg,#5266eb,#9cb4e8)}
#v347 .o7-tick{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--o-ondark);border-radius:2px}
#v347 .o7-lab{position:absolute;transform:translateX(-50%);text-align:center;white-space:nowrap;font-size:12px;color:var(--o-fog);font-weight:500;line-height:1.25}
#v347 .o7-lab b{font-size:14.5px;font-weight:600;color:var(--o-ondark);margin-right:5px}
#v347 .o7-lab.up{bottom:17px}#v347 .o7-lab.dn{top:18px}#v347 .o7-lab.le{transform:translateX(calc(-100% - 6px));text-align:right}#v347 .o7-lab.ri{transform:translateX(8px);text-align:left}
#v347 .o7-hero .o7-bridge{background:var(--o-night2);color:var(--o-fog);margin-top:0;padding:6px 14px;font-size:13px;line-height:1.5}
#v347 .o7-hero>.o7-ponte{grid-column:1/-1}
#v347 .o7-hero .o7-bridge b{color:var(--o-ondark)}
#v347 .o7-hero .o7-bridge .o7-lk{color:#ffb3c0}#v347 .o7-hero .o7-bridge .o7-lk.g{color:#7fe0b6}
#v347 .o7-hero .d7-full{padding-top:9px}
#v347 .o7-hero .d7-stack{height:14px;border-radius:6px;margin-top:7px}
#v347 .o7-hero .d7-legs{grid-template-columns:repeat(auto-fit,minmax(102px,1fr));gap:6px;margin-top:7px}
#v347 .o7-hero .d7-leg>span{font-size:11px;line-height:1.25;white-space:normal;overflow:visible}
#v347 .o7-hero .d7-leg>span>i{width:7px;height:7px;margin-right:4px}
#v347 .o7-hero .d7-leg b{font-size:12.5px;letter-spacing:-.015em}#v347 .o7-hero .d7-leg small{display:block;font-size:11px;line-height:1.25}
@container (max-width:760px){
 #v347 .o7-hero{grid-template-columns:minmax(0,1fr);padding:18px}
 #v347 .o7-track{--o-ri:60px;margin:40px 0 44px}#v347 .o7-lab b{display:block;margin-right:0}
}
/* 2 · agir hoje */
#v347 .o7-acts{display:grid;grid-template-columns:repeat(auto-fit,minmax(240px,1fr));gap:12px;margin-top:10px}
#v347 .o7-act{background:var(--o-card);border:1px solid var(--o-line);border-radius:12px;padding:16px 18px;display:flex;flex-direction:column;gap:6px;align-items:flex-start}
#v347 .o7-act .t{font-size:17px;font-weight:600;line-height:1.25}
#v347 .o7-act .d{color:var(--o-ink2);font-size:14px;flex:1}
#v347 .o7-act .o7-btn{margin-top:6px}
/* 3 · por quê */
#v347 .o7-wf{display:grid;gap:8px}
#v347 .o7-wfr{display:grid;grid-template-columns:minmax(150px,270px) minmax(0,1fr) 140px;gap:14px;align-items:center;background:none;border:0;padding:4px 0;text-align:left;width:100%;color:inherit;font:inherit}
#v347 button.o7-wfr{cursor:pointer}
#v347 .o7-wfr .n{font-size:15px;font-weight:500;line-height:1.25}
#v347 .o7-wfr .n small{display:block;color:var(--o-ink2);font-weight:400;font-size:12.5px}
#v347 .o7-wfr .tr{position:relative;height:28px;border-radius:8px;background:repeating-linear-gradient(90deg,transparent 0 calc(20% - 1px),var(--o-line) calc(20% - 1px) 20%)}
#v347 .o7-wfr .sg{position:absolute;top:0;bottom:0;border-radius:6px;min-width:3px}
#v347 .o7-wfr .v{text-align:right;font-weight:600;font-size:15.5px;white-space:nowrap}
#v347 .o7-wfr.tot .n,#v347 .o7-wfr.tot .v{font-weight:700}
/* 4 · o que aconteceu */
#v347 .o7-rows{display:grid;gap:8px}
#v347 details.o7-row{background:var(--o-card);border:1px solid var(--o-line);border-radius:12px}
#v347 details.o7-row>summary{list-style:none;display:grid;grid-template-columns:minmax(170px,1.1fr) minmax(140px,1.2fr) minmax(170px,auto) 20px;gap:10px 22px;align-items:center;padding:15px 20px;cursor:pointer}
#v347 details>summary::-webkit-details-marker{display:none}
#v347 .o7-row .nm{font-size:16.5px;font-weight:600}
#v347 .o7-row .nm small{display:block;font-size:13px;color:var(--o-ink2);font-weight:400;margin-top:2px;line-height:1.3}
#v347 .o7-row .viz .cap{font-size:12.5px;color:var(--o-ink2);margin-bottom:6px;font-weight:500}
#v347 .o7-meter{position:relative;height:10px;border-radius:5px;background:var(--o-lav);display:flex;gap:2px;overflow:hidden}
#v347 .o7-meter i{display:block;height:100%}
#v347 .o7-row .num{text-align:right;white-space:nowrap}
#v347 .o7-row .num b{display:block;font-size:18px;font-weight:600}
#v347 .o7-row .num small{color:var(--o-ink2);font-size:13px}
#v347 .o7-chev{color:var(--o-ink2);transition:transform .2s;font-size:18px}
#v347 details[open]>summary .o7-chev{transform:rotate(90deg)}
#v347 .o7-row .o7-body{padding:4px 20px 20px;border-top:1px solid var(--o-line)}
#v347 .o7-scroll{overflow-x:auto}
#v347 table.o7-t{width:100%;border-collapse:collapse;font-size:14px;margin-top:14px}
#v347 .o7-t th{font-size:11.5px;font-weight:600;letter-spacing:.05em;text-transform:uppercase;color:var(--o-ink2);text-align:left;padding:8px 10px;border-bottom:1px solid var(--o-line);white-space:nowrap}
#v347 .o7-t td{padding:9px 10px;border-bottom:1px solid var(--o-line);vertical-align:top}
#v347 .o7-t td.n,#v347 .o7-t th.n{text-align:right;white-space:nowrap}
#v347 .o7-t tr:last-child td{border-bottom:0}
#v347 .o7-busca{margin-top:14px;width:100%;max-width:320px;border:1px solid var(--o-line);border-radius:32px;height:40px;padding:0 16px;font:inherit;font-size:14px;background:var(--o-card);color:var(--o-ink)}
/* 5 · direção */
#v347 .o7-dir{display:grid;grid-template-columns:repeat(auto-fit,minmax(300px,1fr));gap:12px}
#v347 .o7-dir .o7-card{display:flex;flex-direction:column}
#v347 .o7-big{font-size:clamp(24px,2.1vw,30px);font-weight:600;line-height:1.1;letter-spacing:-.02em;margin:8px 0 2px;white-space:nowrap}
#v347 .o7-say{font-size:15px;font-weight:500;margin:0 0 14px}
#v347 .o7-pace{display:grid;gap:14px;margin-top:6px}
#v347 .o7-pace .lb{display:flex;width:100%;justify-content:space-between;font-size:13.5px;font-weight:500;margin-bottom:6px;gap:10px}
#v347 .o7-pace .tr{position:relative;height:14px;border-radius:7px;background:var(--o-lav)}
#v347 .o7-pace .tr i{position:absolute;left:0;top:0;bottom:0;border-radius:7px;max-width:100%}
#v347 .o7-pace .mk{position:absolute;top:-5px;bottom:-5px;width:2px;background:var(--o-ink);border-radius:2px}
#v347 .o7-chart{position:relative;height:200px;margin:30px 0 4px}
#v347 .o7-chart svg{position:absolute;inset:0;width:100%;height:100%;overflow:visible}
#v347 .o7-chart .lb{position:absolute;font-size:12px;font-weight:500;white-space:nowrap}
#v347 .o7-xax{display:flex;justify-content:space-between;font-size:12px;color:var(--o-ink2);border-top:1px solid var(--o-line);padding-top:6px;gap:8px}
#v347 .o7-sim label{display:flex;justify-content:space-between;gap:10px;font-size:14.5px;font-weight:500;margin-top:14px}
#v347 .o7-sim input[type=range]{width:100%;accent-color:var(--o-pri);margin:10px 0 2px;height:28px}
#v347 .o7-simout{margin-top:24px;padding-top:18px;border-top:1px solid var(--o-line)}
/* 6 · extras */
#v347 details.o7-ex{border-top:1px solid var(--o-line)}
#v347 details.o7-ex:last-of-type{border-bottom:1px solid var(--o-line)}
#v347 details.o7-ex>summary{list-style:none;display:flex;align-items:center;gap:12px;padding:15px 4px;cursor:pointer;font-size:15.5px;font-weight:500}
#v347 details.o7-ex>summary small{color:var(--o-ink2);font-weight:400;margin-left:auto;text-align:right}
#v347 details.o7-ex .o7-body{padding:0 4px 20px}
#v347 button.o7-nb{background:none;border:0;padding:0;margin:0;font:inherit;color:inherit;cursor:pointer;text-align:inherit;display:block;width:100%;letter-spacing:inherit}
#v347 .o7-track,#v347 .o7-fill,#v347 .o7-tick,#v347 .o7-lab{display:block}
#v347 button.o7-nb.o7-big{font-size:clamp(24px,2.1vw,30px);font-weight:600;line-height:1.1;letter-spacing:-.02em;margin:8px 0 2px;white-space:nowrap;width:auto}
#v347 button.o7-nb.o7-big.o7-g{color:var(--o-good)}#v347 button.o7-nb.o7-big.o7-r{color:var(--o-bad)}#v347 button.o7-nb.o7-big.o7-w{color:var(--o-warn)}
#v347 .o7-quad{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:14px}
#v347 .o7-quad button{background:none;border:0;padding:0;text-align:left;color:inherit;font:inherit;cursor:pointer}
#v347 .o7-quad b{display:block;font-size:19px;font-weight:600;white-space:nowrap}
@media(max-width:760px){
 #v347 details.o7-row>summary{grid-template-columns:minmax(0,1fr) 20px}#v347 .o7-row .viz{grid-column:1;grid-row:2}#v347 .o7-row .num{grid-column:1;grid-row:3;text-align:left}#v347 .o7-chev{grid-row:1;grid-column:2}
 #v347 .o7-wfr{grid-template-columns:minmax(0,1fr) auto;row-gap:4px}#v347 .o7-wfr .tr{grid-column:1/-1;grid-row:2;height:20px}
 #v347 .o7-card{padding:16px}#v347 section{margin-top:34px}
}
@media (prefers-reduced-motion:reduce){#v347 *{transition:none!important}}
`;document.head.appendChild(st)})();

/* ───────────── cliques ───────────── */
V.ir=function(id){const e=document.getElementById(id);if(!e)return;if(e.tagName==='DETAILS')e.open=true;e.scrollIntoView({behavior:'smooth',block:'center'});const s=e.querySelector('summary');if(s)T(()=>s.focus({preventScroll:true}))};
V.busca=function(inp){const q=String(inp.value||'').toLowerCase().trim();const tb=inp.parentNode.querySelector('table');if(!tb)return;let n=0,t=0;
  tb.querySelectorAll('tbody tr').forEach(tr=>{t++;const ok=!q||tr.textContent.toLowerCase().indexOf(q)>=0;tr.style.display=ok?'':'none';if(ok)n++});
  const m=inp.parentNode.querySelector('.o7-mostra');if(m)m.textContent='Mostrando '+n1(n)+' de '+n1(t)};
V.sim=function(oid,n){const c=V.calc(oid);const out=document.getElementById('v347_simout'),lb=document.getElementById('v347_simn');if(!c||!out)return;n=+n||0;if(lb)lb.textContent=n1(n);out.innerHTML=simOut(c,n)};
const lkJs=(js,txt,tit)=>`<button type="button" class="o7-lk" onclick="${js}"${tit?` title="${E(tit)}"`:''}>${txt}</button>`;
const jsCods=a=>'['+(a||[]).map(x=>"'"+String(x).replace(/[^0-9.]/g,'')+"'").join(',')+']';

/* ───────────── os blocos que continuam existindo (funcionam como antes), agora dentro de "Mais detalhes" ───────────── */
function blocosAntigos(h){
  const out={propostas:'',notas:'',pv:'',frente:'',compr:''};
  try{const t=document.createElement('template');t.innerHTML=h;const c=t.content;
    const limpa=e=>{e.classList.remove('mt-3','mb-3','mb-2');e.style.marginTop='12px';return e.outerHTML};
    const porTitulo=re=>{const h6=[...c.querySelectorAll('h6')].find(y=>re.test((y.textContent||'').trim()));const card=h6&&h6.closest('.card');return card?limpa(card):''};
    out.propostas=porTitulo(/^Propostas vinculadas/);out.notas=porTitulo(/^Notas fiscais/);
    const pv=c.querySelector('#fpv_obra_pv');if(pv)out.pv=limpa(pv);
    c.querySelectorAll('#v345_margem').forEach(e=>e.remove());const fr=c.querySelector('#v276_obra');if(fr)out.frente=fr.outerHTML;
    const k=c.querySelector('#fi_obra_compr');if(k)out.compr=limpa(k);
  }catch(e){console.warn('v347 blocos',e)}
  return out;
}

/* ───────────── a página ───────────── */
const meter=segs=>`<div class="o7-meter" aria-hidden="true">${segs.filter(s=>s[0]>0.05).map(s=>`<i style="width:${Math.min(100,s[0])}%;background:${s[1]}"></i>`).join('')}</div>`;
const row=(id,nome,origem,nota,cap,met,big,small,body,aberto)=>`<details class="o7-row" id="${id}"${aberto?' open':''}><summary>
  <div class="nm">${nome} <span class="o7-pill" style="font-size:11.5px;padding:2px 9px;margin-left:4px">${origem}</span><small>${nota}</small></div>
  <div class="viz"><div class="cap">${cap}</div>${met}</div>
  <div class="num"><b>${big}</b><small>${small}</small></div>
  <span class="o7-chev" aria-hidden="true">›</span></summary><div class="o7-body">${body}</div></details>`;
const pctDe=(a,b)=>b>0?Math.max(0,a/b*100):0;

function cabecalho(d){
  const o=d.o,x=d.x||{};const cl=T(()=>get('clientes',o.cliente_id),null)||{};
  const uni=x.unidade||T(()=>FD1.unidadeDaObra(o),'')||'';
  const cons=T(()=>[...new Set(d.prs.flatMap(p=>p.consultores||[]))].join(' + '),'')||o.comercial||'';
  const props=T(()=>(S.db.propostas||[]).filter(p=>p.obra_id===o.id),[])||[];
  const vend=d.prs.map(p=>p.vendida_em).filter(Boolean).sort()[0];
  const ent=T(()=>o.entrega.realizada||o.entrega.prevista,'')||'';
  const sub=[E(o.nome),uni?'Unidade '+E(uni):'',cons?'Consultor '+E(cons):'',vend?'vendida em '+dBR(vend):'',ent?(T(()=>o.entrega.realizada,'')?'entregue em ':'entrega prevista ')+dBR(ent):'',
    o.situacao?`<span class="chip ${/andamento/i.test(o.situacao)?'info':''}">${E(o.situacao)}</span>`:'']
    .filter(Boolean).join(' · ')+(props.length?' · '+props.map(p=>`<a href="#/editor/${E(p.id)}" title="abrir a proposta">Proposta ${E(p.numero)}</a>`).join(' · '):'');
  const tit=`${E(cl.nome||o.nome)}${cl.sigla?` <span class="chip info">${E(cl.sigla)}</span>`:''}`;
  return (typeof head==='function')?head(tit,sub,`<a class="btn-soft" href="#/fobras">← Obras</a>`):`<h4>${tit}</h4><div class="sub mb-2">${sub}</div>`;
}

function heroi(d,c){
  const id=E(d.o.id);
  if(c.estado!=='ok'){
    const semV=c.estado==='semvenda';
    return `<div class="o7-herow"><div class="o7-hero" id="v347_resposta" data-v130="v347" data-estado="${c.estado}"><div>
      <div class="o7-eye">Esta obra dá dinheiro?</div>
      <div class="o7-ans">${semV?'Ainda não foi vendida.':'Ainda não dá para responder.'}</div>
      ${semV?'<div class="o7-stat">—</div>':`<button type="button" class="o7-nb o7-stat" style="width:auto" onclick="V347OBRA.ir('v347_venda')" title="ver as parcelas">${brl(d.vendido)}</button>`}
      <div class="o7-cap">${semV?'quando uma proposta desta obra for vendida no Comercial, a resposta aparece aqui':'vendidos · '+pl(d.prs.length,'proposta','propostas')}</div></div>
     <div><div class="o7-bridge">${semV?'Nenhuma proposta vendida nesta obra.':`Falta a <b>lista de itens</b> da proposta no SYSTAAG (${d.sem.map(y=>`<a class="o7-lk g" href="#/editor/${E(y.p.id)}">${E(y.p.numero)}</a>`).join(' · ')}). Sem ela não existe custo previsto nem margem prometida — e esta tela não inventa número.`}${d.gasto>0.004?`<br>Já custou <b>${brl(d.gasto)}</b> até hoje.`:''}</div></div></div></div>`;
  }
  const lucro=c.fim>0.004,dif=r2(c.fim-c.prop),igual=Math.abs(dif)<0.005;
  const ans=!lucro?'Não, <em class="r">a obra dá prejuízo.</em>':igual?(c.jaCustou>0.004?'Sim, como prometido.':'Sim, até aqui como prometido.'):dif>0?'Sim, <em class="g">e melhor que o prometido.</em>':'Sim, <em>mas menos que o prometido.</em>';
  const max=Math.max(40,Math.ceil((Math.max(c.mgFim,c.mgProp,c.alvo)*100+5)/10)*10),x=v=>Math.max(0,Math.min(100,v*100/max*100));
  const pF=x(c.mgFim),pP=x(c.mgProp),pA=x(c.alvo);const perto=Math.abs(pF-pP)<9;
  const parcial=c.parcial?`<br>A conta é das propostas com lista de itens: <b>${brl(d.totLista)}</b> de ${brl(d.vendido)} vendidos. ${brl(d.semLista)} (${d.sem.map(y=>`<a class="o7-lk g" href="#/editor/${E(y.p.id)}">proposta ${E(y.p.numero)}</a>`).join(' · ')}) não tem lista e fica fora.`:'';
  const semCom=!c.semRegra&&c.comVenda>0.004&&c.comFim<0.005?`<br><span id="v370_semcom">Já sem comissão: a margem que pagava ${E(c.pessoas.filter(q=>q.venda>0.004).map(q=>q.nome).join(' e '))} acabou.</span>`:'';
  const metaUp=!igual&&Math.abs(pA-pF)>=30,junto=!igual&&!metaUp&&Math.abs(pA-pP)<20;   /* meta e proposta lado a lado: um rótulo para cada lado do seu traço */
  return `<div class="o7-herow"><div class="o7-hero" id="v347_resposta" data-v130="v347" data-estado="ok" data-fim="${c.fim}" data-prop="${c.prop}" data-mg-fim="${r2(c.mgFim*10000)/10000}" data-mg-prop="${r2(c.mgProp*10000)/10000}">
   <div><div class="o7-eye">Esta obra dá dinheiro?</div>
    <div class="o7-ans">${ans}</div>
    <button type="button" class="o7-nb o7-stat" style="width:auto" onclick="V347OBRA.ir('v347_aconteceu')" title="ver o que aconteceu, linha por linha">${brl(c.fim)}</button>
    <div class="o7-cap">${c.concl?'ficaram com a TAAG · obra concluída':'ficam com a TAAG no fim da obra · previsão em '+dBR(hoje())}</div></div>
   <div><button type="button" class="o7-nb" onclick="V347OBRA.ir('v347_porque')" aria-label="Previsão ${pc1(c.mgFim)}, proposta ${pc1(c.mgProp)}, meta ${pc1(c.alvo)} — ver por quê"><span class="o7-track">
      <span class="o7-fill" style="width:${pF}%"></span>
      <span class="o7-lab up" style="left:clamp(${igual?72:46}px,${pF}%,calc(100% - ${igual?72:46}px))"><b>${pc1(c.mgFim)}</b>${igual?(c.concl?'resultado = proposta':'previsão = proposta'):c.concl?'resultado':'previsão'}</span>
      ${igual?'':`<span class="o7-tick" style="left:${pP}%"></span><span class="o7-lab dn${junto?(pP<=pA?' le':' ri'):''}" style="left:${junto&&pP>pA?`min(${pP}%,calc(100% - var(--o-ri)))`:pP+'%'}"><b>${pc1(c.mgProp)}</b>proposta</span>`}
      <span class="o7-tick" style="left:${pA}%"></span><span class="o7-lab ${metaUp?'up':'dn'}${junto?(pP<=pA?' ri':' le'):''}" style="left:${junto&&pP<=pA?`min(${pA}%,calc(100% - var(--o-ri)))`:pA+'%'}"><b>${pc1(c.alvo)}</b>meta</span></span></button>${T(()=>window.V369DP?V369DP.pilha(d,c):'','')}</div>
   <div class="o7-bridge o7-ponte">A proposta prometia <a class="o7-lk g" style="font-weight:600" href="#/editor/${E(d.com[0].p.id)}" title="abrir a proposta">${brl(c.prop)}</a>. ${igual?(c.jaCustou>0.004?'A previsão continua igual.':'Nenhum custo chegou ainda: a previsão é a própria proposta.'):`${c.concl?'O resultado ficou':'A previsão está'} <button type="button" class="o7-lk${dif>0?' g':''}" onclick="V347OBRA.ir('v347_porque')">${brl(Math.abs(dif))} ${dif>0?'acima':'abaixo'}</button> — veja por quê.`}${semCom}${parcial}${c.eqFora>0.004?`<br>Fora desta conta: <button type="button" class="o7-lk" onclick="V347OBRA.ir('v347_eq')">${brl(c.eqFora)}</button> de equipamento enviado para ${pl(c.foraProps.length,'proposta','propostas')} desta obra sem venda registrada. A resposta vale para o que foi vendido.`:''}</div></div></div>`;
}

function foraLinks(c){const a=c.foraProps||[];return (a.length===1?'proposta ':'propostas ')+a.slice(0,8).map(q=>`<a class="o7-lk" href="#/editor/${E(q.id)}" title="${brl(q.custo)} em ${pl(q.un,'unidade','unidades')}">${E(q.numero)}</a>`).join(' · ')+(a.length>8?` e mais ${n1(a.length-8)}`:'')}
function acoes(d,c){
  const id=E(d.o.id),A=[];
  if(c.falta&&c.falta.custo>0.004)A.push(`<div class="o7-act"><span class="o7-st no">Estoque</span><div class="t">Comprar ${pl(c.falta.itens,'produto','produtos')}</div><div class="d">${pl(c.falta.un,'unidade','unidades')} sem estoque livre nem compra · ${brl(c.falta.custo)}</div><button type="button" class="o7-btn o7-pri" onclick="FI.cotar('${id}')">Criar cotação do que falta</button></div>`);
  if(c.eqSemSaida)A.push(`<div class="o7-act"><span class="o7-st at">Estoque</span><div class="t">Conferir ${brl(c.eqResto)} sem saída</div><div class="d">A obra está concluída, mas parte do equipamento da proposta não tem saída do Estoque registrada. Até registrar, a conta mantém o custo da proposta.</div><button type="button" class="o7-btn" onclick="V347OBRA.ir('v347_eq')">Ver os produtos</button></div>`);
  const xs=(c.prod||[]).filter(p=>!(p.qtd>0)&&p.real>0.004);
  if(c.estado==='ok'&&xs.length)A.push(`<div class="o7-act"><span class="o7-st at">Comercial</span><div class="t">Conferir ${pl(xs.length,'produto','produtos')} fora da proposta</div><div class="d">${brl(soma(xs,p=>p.real))} de equipamento saíram do Estoque para esta obra e não estão na lista de itens da proposta. Se o cliente pediu, cabe um aditivo.</div><button type="button" class="o7-btn" onclick="V347OBRA.ir('v347_eq')">Ver os produtos</button></div>`);
  if(c.eqFora>0.004)A.push(`<div class="o7-act"><span class="o7-st at">Comercial</span><div class="t">Registrar a venda de ${pl(c.foraProps.length,'proposta','propostas')}</div><div class="d">${brl(c.eqFora)} de equipamento saíram do Estoque para ${foraLinks(c)}, que não têm venda registrada. Sem o valor vendido, elas ficam fora desta conta.</div><button type="button" class="o7-btn" onclick="V347OBRA.ir('v347_eq')">Ver os produtos</button></div>`);
  const k=T(()=>V345OBRA.calc(d.o.id),null);
  if(k&&k.pend&&k.pend.length)A.push(`<div class="o7-act"><span class="o7-st at">Lançamentos</span><div class="t">Aprovar ${pl(k.pend.length,'despesa','despesas')}</div><div class="d">${brl(k.pendTot)} esperando aprovação (${n1(k.pendGestor)} com o gestor · ${n1(k.pendFin)} com o Financeiro) — ainda fora da conta${c.estado==='ok'?`; aprovadas, a previsão vai para ${brl(c.fimCom(k.pendTot))}`:''}</div><a class="o7-btn" href="#/pagrec/pagar">Abrir as despesas</a></div>`);
  if(k&&k.diasAcima>0.004&&d.prs.length)A.push(`<div class="o7-act"><span class="o7-st at">Comercial</span><div class="t">Avaliar aditivo de ${pl(k.diasAcima,'diária','diárias')}</div><div class="d">A equipe fez ${n1(k.diasFeitos)} e a proposta vendeu ${n1(k.diasVend)}. Se a mudança foi pedida pelo cliente, dá para cobrar.</div><button type="button" class="o7-btn" onclick="V347OBRA.ir('v347_mo')">Ver as diárias</button></div>`);
  const ab=(d.titRec||[]).slice().sort((a,b)=>String(a.vencimento||'9').localeCompare(String(b.vencimento||'9')))[0];
  if(ab){const atras=ab.vencimento&&String(ab.vencimento)<hoje();const semNf=!ab.nf||/emitir/i.test(String(ab.nf));
    A.push(`<div class="o7-act"><span class="o7-st ${atras?'no':'wt'}">Financeiro</span><div class="t">${semNf?'Emitir NF e cobrar':'Cobrar'}: ${E(ab.categoria||'parcela')}</div><div class="d">${ab.vencimento?(atras?'Venceu em ':'Vence em ')+dBR(ab.vencimento):'Sem data de vencimento'}${semNf?' · a NF ainda não foi emitida':''}</div><button type="button" class="o7-btn" onclick="V347OBRA.ir('v347_venda')">Ver as parcelas</button></div>`)}
  return `<div class="o7-eye" style="margin-top:26px" id="v347_agir">Para agir hoje</div>`+(A.length?`<div class="o7-acts">${A.join('')}</div>`:`<div class="o7-sub" style="margin:6px 0 0">Nada pendente nesta obra hoje.</div>`);
}

function passos(d,c){
  const k=T(()=>V345OBRA.calc(d.o.id),null)||{};const out=[];
  const add=(v,nome,sub,alvo)=>{if(Math.abs(v)>0.004)out.push({v:r2(v),nome,sub,alvo})};
  const dd=r2((k.diasFeitos||0)-(k.diasVend||0));
  add(c.dMo,T(()=>V369DP.nomeMo(c),null)||(c.dMo<0?(dd>0.004?pl(dd,'diária a mais que o vendido','diárias a mais que o vendido'):'Mão de obra acima do vendido'):(dd<-0.004?pl(-dd,'diária a menos que o vendido','diárias a menos que o vendido'):'Mão de obra abaixo do vendido')),`${n1(k.diasFeitos||0)} feitas · ${n1(k.diasVend||0)} vendidas`,'v347_mo');
  const nomes=[...new Set((d.desp||[]).map(y=>String(y.nome||'').split(' / ')[0]))].filter(Boolean);
  add(-c.desp,(nomes.length?nomes.slice(0,2).join(' e ')+(nomes.length>2?' e outras despesas':''):'Despesas da obra')+' que a proposta não previa',pl(d.nLanc?soma(d.desp,y=>y.n):0,'lançamento','lançamentos'),'v347_desp');
  /* o que foi enviado e não está na lista da proposta é outra história que "saiu mais caro": mostra separado, a soma é a mesma */
  const extras=(c.prod||[]).filter(p=>!(p.qtd>0)&&p.real>0.004),ext=r2(Math.min(soma(extras,p=>p.real),Math.max(0,-c.dEq)));
  add(-ext,'Equipamento enviado que não está na proposta',pl(soma(extras,p=>p.env),'unidade','unidades')+' de '+pl(extras.length,'produto','produtos')+' fora da lista de itens','v347_eq');
  const dPreco=r2(c.dEq+ext);
  add(dPreco,dPreco>0?'Equipamentos saíram mais baratos':'Equipamentos saíram mais caros','custo de compra × custo da proposta, no que já saiu do estoque','v347_eq');
  add(c.dImp,'Impostos acima do previsto','guias lançadas na obra','v347_imp');
  add(c.dRt,'RT acima do previsto','RT paga ligada à obra','v347_rt');
  add(-c.gar,c.gar>0?'TAAG Care em garantia':'Diárias que eram do TAAG Care',c.gar>0?pl(c.garN,'OS em garantia nesta obra','OS em garantia nesta obra'):'apontadas aqui e cobradas do cliente','v347_gar');
  add(c.dCom,c.dCom>0?`Comissões ficaram abaixo ${c.bonPct!=null?'dos '+n1(c.bonPct)+'% previstos':'do previsto'}`:`Comissões passaram ${c.bonPct!=null?'dos '+n1(c.bonPct)+'% previstos':'do previsto'}`,`${brl(c.comFim)} de ${brl(c.reserva)}`,'v347_com');
  return out;
}

function porque(d,c){
  const P=passos(d,c);
  if(!P.length)return `<section id="v347_porque"><div class="o7-eye">Por quê</div><h2 class="o7-h">Nada tirou a obra do prometido</h2><p class="o7-sub">${c.jaCustou>0.004?'O que foi gasto até aqui está dentro das linhas da proposta.':'Nenhum custo chegou nesta obra ainda. Quando chegar, cada diferença aparece aqui, passo a passo.'}</p></section>`;
  let run=c.prop,lo=Math.min(0,c.prop,c.fim),hi=Math.max(c.prop,c.fim,0);const pts=[];P.forEach(s=>{const a=run;run=r2(run+s.v);pts.push([a,run]);lo=Math.min(lo,run);hi=Math.max(hi,run)});
  const span=(hi-lo)||1,x=v=>(v-lo)/span*100;
  const linhas=P.map((s,i)=>{const a=pts[i][0],b=pts[i][1];return `<button type="button" class="o7-wfr" onclick="V347OBRA.ir('${s.alvo}')" title="ver de onde vem"><span class="n">${E(s.nome)}<small>${E(s.sub)}</small></span><span class="tr" aria-hidden="true"><span class="sg" style="left:${x(Math.min(a,b))}%;width:${Math.abs(b-a)/span*100}%;background:${s.v<0?'#cf3f58':'#16895c'}"></span></span><span class="v ${s.v<0?'o7-r':'o7-g'}">${sg(s.v)}</span></button>`}).join('');
  const tot=(nome,v,cor)=>`<div class="o7-wfr tot"><span class="n">${nome}</span><span class="tr" aria-hidden="true"><span class="sg" style="left:${x(Math.min(0,v))}%;width:${Math.abs(v)/span*100}%;background:${cor}"></span></span><span class="v${v<0?' o7-r':''}">${brl(v)}</span></div>`;
  return `<section id="v347_porque" data-passos="${P.length}" data-soma="${r2(P.reduce((a,s)=>a+s.v,0))}"><div class="o7-eye">Por quê</div><h2 class="o7-h">${c.fim<c.prop-0.004?'O que tirou a obra do prometido':c.fim>c.prop+0.004?'O que levou a obra além do prometido':'O que mexeu na obra'}</h2>
  <p class="o7-sub">Da proposta até ${c.concl?'o resultado':'a previsão'}, passo a passo. Vermelho tira, verde devolve. Toque numa linha para ver de onde vem.</p>
  <div class="o7-card"><div class="o7-wf">${tot('A proposta prometia',c.prop,'#9cb4e8')}${linhas}${tot(c.concl?'Resultado da obra':'Previsão no fim',c.fim,'#5266eb')}</div></div></section>`;
}

function linhaVenda(d,c){
  const id=E(d.o.id),n=d.din,v=d.vendido;
  const tit=(c.titRec||(d.titRec||[])).slice().sort((a,b)=>String(a.vencimento||'9').localeCompare(String(b.vencimento||'9')));
  const tb=tit.length?`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Parcela</th><th>Vencimento</th><th>Situação</th><th>Nota fiscal</th><th class="n">Valor</th></tr></thead><tbody>${tit.map(l=>{const pg=!!l.pago_em,at=!pg&&l.vencimento&&String(l.vencimento)<hoje();const nf=l.nf&&!/emitir/i.test(String(l.nf));
    return `<tr><td>${E(l.descricao||l.categoria||'')}</td><td>${dBR(l.vencimento)||'—'}</td><td><span class="o7-st ${pg?'ok':at?'no':'wt'}">${pg?'recebido em '+dBR(l.pago_em):at?'vencido':'a receber'}</span></td><td>${nf?'NF '+E(l.nf):'<span class="o7-m">a emitir</span>'}</td><td class="n">${brl(l.valor)}</td></tr>`}).join('')}</tbody></table></div>`:'<div class="o7-m" style="margin-top:12px">Nenhum título a receber ligado a esta obra.</div>';
  const dif=n.semTitulo;
  const ponte=`<div class="o7-bridge">Vendido ${brl(v)} = recebido <b>${brl(n.recebido)}</b> + a receber <b>${brl(n.aReceber)}</b>${Math.abs(dif)<0.005?' ✓':dif>0?` + <b>${brl(dif)}</b> ainda sem título a receber`:` − <b>${brl(-dif)}</b> recebido a mais que o vendido cadastrado`}.</div>`;
  return row('v347_venda','Venda','Financeiro','Conta o que o cliente já pagou',`${pc1(v?n.recebido/v:0)} recebido`,meter([[pctDe(n.recebido,v),'#16895c']]),brl(n.recebido),`de ${brl(v)} vendidos`,tb+ponte);
}
function linhaEquip(d,c){
  const ok=c.estado==='ok';
  const st=p=>p.qtd<=0?['at','fora da lista da proposta']:p.env>=p.qtd?['ok','Enviado']:p.env>0?['wt',`${n1(p.env)} de ${n1(p.qtd)} enviados`]:['wt','Aguardando envio'];
  const busca='';
  const tb=c.prod.length?`<div>${busca}<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Produto</th><th class="n">Qtd</th><th>Situação</th><th class="n">Custo na proposta</th><th class="n">Custo real de compra</th></tr></thead><tbody>${c.prod.map(p=>{const s=st(p);
    return `<tr><td><a class="o7-lk" href="#/produto/${E(p.id)}">${E(p.nome)}</a></td><td class="n">${n1(p.qtd||p.env)}</td><td><span class="o7-st ${s[0]}">${s[1]}</span>${p.ult?` <span class="o7-m" style="font-size:12.5px">${dBR(p.ult)}</span>`:''}</td><td class="n">${p.qtd?brl(p.cat):'—'}</td><td class="n">${p.env?brl(p.real):'<span class="o7-m">fecha quando sair do estoque</span>'}</td></tr>`}).join('')}</tbody></table></div></div>`:'<div class="o7-m" style="margin-top:12px">Sem lista de itens e sem saída do Estoque para esta obra.</div>';
  let ponte='';
  if(ok){const itens=soma(c.prod,p=>p.cat);
    const dir=r2(c.eqProp-c.eqFechCat-c.eqResto);
    ponte=`<div class="o7-bridge">${brl(c.eqProp)} na proposta = <b>${brl(c.eqFechCat)}</b> já enviados${c.eqSemSaida?` + <b class="o7-w">${brl(c.eqResto)}</b> sem saída do Estoque (a obra está concluída: conferir)`:c.eqResto>0.004||c.eqComprar>0.004?` + <b>${brl(c.eqReserv)}</b> cobertos pelo estoque ou por compra + <b>${brl(c.eqComprar)}</b> a comprar`:''}${dir>0.01?` + <b>${brl(dir)}</b> comprado direto na obra`:''}.<br>O que saiu do Estoque custou de verdade <b>${brl(c.eqEstoque)}</b> (custo de compra)${c.eqDireto>0.004?`, mais ${brl(c.eqDireto)} de compra lançada direto na obra`:''}.${Math.abs(itens-c.eqProp)>0.01?`<br><span class="o7-m">A lista de produtos soma ${brl(itens)}; a linha da proposta, ${brl(c.eqProp)} (${brl(r2(c.eqProp-itens))} de equipamento fora da lista de itens).</span>`:''}${c.eqFora>0.004?`<br><span id="v347_fora">Saiu do Estoque para esta obra: <b>${brl(c.eqRealTot)}</b> = ${brl(c.eqReal)} das propostas desta conta + <b class="o7-w">${brl(c.eqFora)}</b> (${pl(c.eqForaUn,'unidade','unidades')}) de ${foraLinks(c)}, sem venda registrada — fora da conta.</span>`:''}</div>`}
  const env=soma(c.prod,p=>Math.min(p.env,p.qtd||p.env)),fal=soma(c.prod,p=>p.falta);
  const cap=c.prod.length?`${n1(env)} un. enviadas${fal>0?` · ${n1(fal)} a enviar`:''}${c.falta?` · ${n1(c.falta.un)} a comprar`:''}`:'nada saiu do Estoque ainda';
  const met=ok?meter([[pctDe(c.eqFechCat,c.eqProp),'#16895c'],[pctDe(c.eqReserv,c.eqProp),'#9cb4e8'],[pctDe(c.eqComprar,c.eqProp),'#cf3f58']]):meter([]);
  return row('v347_eq','Equipamentos','Estoque','Fecha quando o produto sai do estoque, ao custo real de compra',cap,met,brl(c.eqReal),ok?`de ${brl(c.eqProp)} na proposta`:'já saiu para a obra',tb+ponte);
}
function linhaMo(d,c){
  {const nova=T(()=>window.V369DP?V369DP.linhaMo(d,c,{row,meter}):null,null);if(nova)return nova}   /* v369: por serviço, com a previsão e a origem de cada um */
  const k=T(()=>V345OBRA.calc(d.o.id),null)||{diasVend:0,diasFeitos:0,diasAcima:0};const ok=c.estado==='ok';
  const dz=T(()=>d.o.fin_real.dias,{})||{},rt=T(()=>S.db.rates,{})||{};
  const vend={};d.prs.forEach(p=>T(()=>(p.blocos||[]).forEach(b=>Object.keys(b.servicos||{}).forEach(q=>{vend[q]=(vend[q]||0)+(+b.servicos[q]||0)}))));
  const ks=[...new Set([...Object.keys(vend),...Object.keys(dz)])].filter(q=>(+vend[q]||0)>0||(+dz[q]||0)>0);
  const tb=ks.length?`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Serviço</th><th class="n">Diárias vendidas</th><th class="n">Diárias feitas</th><th class="n">Custo da diária</th><th class="n">Custo do que foi feito</th></tr></thead><tbody>${ks.map(q=>{const f=+dz[q]||0,v=+vend[q]||0,cu=+((rt[q]||{}).custo)||0;
    return `<tr><td>${E((rt[q]||{}).lb||q)}</td><td class="n">${n1(v)}</td><td class="n${f>v+0.004?' o7-r':''}">${n1(f)}</td><td class="n">${brl(cu)}</td><td class="n">${brl(f*cu)}</td></tr>`}).join('')}</tbody></table></div>`:'';
  const dif=r2((k.diasFeitos||0)-(k.diasVend||0));
  const ponte=`<div class="o7-bridge">${n1(k.diasFeitos)} feitas ${dif>0.004?`= ${n1(k.diasVend)} vendidas + <b class="o7-r">${n1(dif)} a mais</b>`:dif<-0.004?`· ${n1(k.diasVend)} vendidas · <b>faltam ${n1(-dif)}</b> para o vendido`:`= as ${n1(k.diasVend)} vendidas`}. As diárias vêm do apontamento da Operação; o custo da diária, de Base › Serviços &amp; diárias.${ok&&!c.moFechou&&c.moReal<c.moProp-0.004?(c.concl?`<br>A obra está concluída mas não tem diária apontada: a conta mantém a mão de obra vendida (${brl(c.moProp)}).`:`<br>Enquanto a obra anda, a previsão conta as diárias vendidas inteiras (${brl(c.moProp)}). Se terminar com menos, a sobra entra no resultado.`):''}</div>`;
  const tot=Math.max(k.diasVend||0,k.diasFeitos||0)||1;
  return row('v347_mo','Mão de obra','Operação','Diárias feitas contra diárias vendidas',`<span${dif>0.004?' class="o7-r"':''}>${pl(k.diasFeitos||0,'diária feita','diárias feitas')}</span> · ${n1(k.diasVend||0)} vendidas`,
    meter([[Math.min(k.diasFeitos||0,k.diasVend||0)/tot*100,'#6b6790'],[Math.max(0,dif)/tot*100,'#cf3f58']]),brl(c.moReal!=null?c.moReal:0),ok?`de ${brl(c.moProp)} vendidos`:'já apontado',tb+ponte);
}
function linhaSimples(id,nome,origem,nota,cap,real,prop,corpo){return row(id,nome,origem,nota,cap,meter([[pctDe(real,prop),real>prop+0.004?'#cf3f58':'#6b6790']]),brl(real),`de ${brl(prop)} na proposta`,corpo)}
function linhaDesp(d,c){
  const id=E(d.o.id);
  const linha=y=>`<tr><td>${lkJs(`V923.lanc('${id}',${y.cdc?jsCods([y.cdc]):'null'},'saida')`,E(y.nome),'abrir em Lançamentos, filtrado nesta obra')}</td><td>${n1(y.n)}</td><td>${y.ult?dBR(y.ult):'—'}</td><td class="n">${brl(y.valor)}</td></tr>`;
  const extra=Math.abs(d.semRegistro||0)>0.005?`<tr><td>Outros custos da obra, sem lançamento individual <span class="o7-st at">conferir</span></td><td>—</td><td>—</td><td class="n">${brl(d.semRegistro)}</td></tr>`:'';
  const tb=(d.desp||[]).length||extra?`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Tipo de despesa</th><th>Lançamentos</th><th>Último</th><th class="n">Valor</th></tr></thead><tbody>${d.desp.map(linha).join('')}${extra}</tbody></table></div>`:'<div class="o7-m" style="margin-top:12px">Nenhuma despesa lançada nesta obra ainda.</div>';
  const n=soma(d.desp,y=>y.n),ult=(d.desp||[]).map(y=>y.ult).filter(Boolean).sort().pop();
  return row('v347_desp','Despesas da obra','Lançamentos','Não estavam na proposta: viagem, hotel, alimentação, terceiros, frete',d.despTotal>0.004?`${pl(n,'lançamento','lançamentos')}${ult?' · último em '+dBR(ult):''}`:'nenhuma até agora',meter([[d.despTotal>0.004?100:0,'#cf3f58']]),brl(d.despTotal),'fora da proposta',tb+`<div style="margin-top:12px">${lkJs(`V923.lanc('${id}',null,'saida')`,'Ver todos nos Lançamentos','abrir em Lançamentos, filtrado nesta obra')}</div>`);
}
function linhaCom(d,c){
  const pct=c.bonPct!=null?n1(c.bonPct)+'%':'uma parte';
  const pcs=q=>q.pS==null||q.pE==null?'regras diferentes por proposta':q.pS===q.pE?n1(q.pS)+'%':`${n1(q.pS)}% serviço · ${n1(q.pE)}% equip.`;
  const tb=c.semRegra?`<div class="o7-bridge" style="background:var(--o-warn2)">Nenhuma pessoa com regra de comissão nesta venda (Pessoas › RH › Remuneração e comissão). Por isso a conta mantém os <b>${brl(c.reserva)}</b> inteiros como custo — o mesmo que a proposta previa.</div>`
    :`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Quem recebe</th><th>% da margem</th><th class="n">Pela margem da venda</th><th class="n">Pela margem real</th></tr></thead><tbody>${c.pessoas.map(q=>`<tr><td>${E(q.nome)}${q.papel?` <span class="o7-m" style="font-size:12.5px">${E(q.papel)}</span>`:''}</td><td>${pcs(q)}</td><td class="n">${brl(q.venda)}</td><td class="n">${brl(q.prev)}${q.pago>q.pelaMargem+0.004?`<div class="o7-w" style="font-size:12.5px">já paga; pela margem seriam ${brl(q.pelaMargem)}</div>`:''}</td></tr>`).join('')}${c.comMao>0.004?`<tr><td>Comissões lançadas à mão na obra</td><td>—</td><td class="n">—</td><td class="n">${brl(c.comMao)}</td></tr>`:''}</tbody></table></div>
    <div class="o7-bridge">Margem que paga as comissões: <b>${brl(c.base)}</b> = margem da proposta ${brl(c.prop)}${Math.abs(c.dEq)>0.004?` ${c.dEq>0?'+':'−'} equipamento ${c.dEq>0?'mais barato':'mais caro'} ${brl(Math.abs(c.dEq))}`:''}${c.desp>0.004?` − despesas da obra ${brl(c.desp)}`:''}. As diárias a mais <b>não</b> baixam essa margem.<br>
    ${brl(c.reserva)} previstos na proposta − ${brl(c.comFim)} de comissões = <b class="${c.dCom>=0?'o7-g':'o7-r'}">${brl(Math.abs(c.dCom))}</b> ${c.dCom>=0?'que voltam para o resultado':'que saem da margem'}. A conta só enxerga quem tem regra de comissão nesta venda (Pessoas › RH): se faltar alguém, essa sobra diminui.${c.comGerado>0.004?`<br><span class="o7-m">Já gerado pelo sistema conforme o cliente paga: ${brl(c.comGerado)} · pago ${brl(c.comPago)}${c.comRetido?' · retido pela regra da margem mínima':''}.</span>`:''}</div>`;
  return row('v347_com','Comissões','Pessoas',`A proposta prevê ${pct} para comissões · o real depende da margem`,c.semRegra?'sem regra de comissão cadastrada':`${pc1(c.reserva?c.comFim/c.reserva:0)} do previsto usado`,
    meter([[pctDe(c.comFim,c.reserva),c.comFim>c.reserva+0.004?'#cf3f58':'#6b6790']]),brl(c.comFim),`de ${brl(c.reserva)} previstos`,tb);
}

function aconteceu(d,c){
  const id=E(d.o.id),ok=c.estado==='ok';let h=linhaVenda(d,c)+linhaEquip(d,c)+linhaMo(d,c);
  if(ok){
    h+=linhaSimples('v347_imp','Impostos','Nota fiscal','Entram quando a guia é lançada na obra',c.nfTot?`${n1(c.nfEmit)} de ${pl(c.nfTot,'NF emitida','NFs emitidas')}`:'sem parcelas a faturar',c.impReal,c.impProp,
      `<div class="o7-bridge">Previsto na proposta: <b>${brl(c.impProp)}</b>. Lançado em guias ligadas à obra: ${c.impReal>0.004?lkJs(`V923.lanc('${id}',${jsCods(T(()=>d.linhas.find(l=>l.k==='imp').cods,[]))},'saida')`,brl(c.impReal)):'<b>'+brl(0)+'</b>'}. O imposto nasce em cada NF emitida e é pago na guia do mês.</div>`);
    const pago=c.rtReal,share=d.vendido?d.din.recebido/d.vendido:0;
    h+=linhaSimples('v347_rt','RT do parceiro','Financeiro','Conta quando é paga · gerada na proporção do que o cliente pagou',`${pc1(c.rtProp?pago/c.rtProp:0)} paga · cliente pagou ${pc1(share)}`,pago,c.rtProp,
      c.titRt.length?`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Parceiro</th><th>Parcela</th><th>Vencimento</th><th>Situação</th><th class="n">Valor</th></tr></thead><tbody>${c.titRt.map(l=>`<tr><td>${E(l.pessoa||l.quem||'—')}</td><td>${E(l.parcela||'')}</td><td>${dBR(l.vencimento)||'—'}</td><td><span class="o7-st ${l.pago_em?'ok':l.retido?'at':'wt'}">${l.pago_em?'paga em '+dBR(l.pago_em):l.retido?'retida':'a pagar'}</span></td><td class="n">${brl(l.valor)}</td></tr>`).join('')}</tbody></table></div><div class="o7-bridge">Gerado até agora ${brl(c.rtGerado)} = pago ${brl(r2(c.rtGerado-c.rtAberto))} + em aberto ${brl(c.rtAberto)}. O resto nasce quando as próximas parcelas entrarem.</div>`
       :`<div class="o7-bridge">Nenhum título de RT gerado ainda: ele nasce quando o cliente paga cada parcela.</div>`);
  }
  h+=linhaDesp(d,c);
  if(ok){h+=linhaCom(d,c);
    if(Math.abs(c.gar)>0.004)h+=row('v347_gar','TAAG Care em garantia','TAAG Care','Atendimento em garantia é custo da obra que vendeu',pl(c.garN,'OS em garantia','OS em garantia'),meter([[100,'#cf3f58']]),brl(c.gar),'fora da proposta',
      `<div class="o7-bridge">Custo das OS em garantia desta obra, recalculado a cada leitura. <a class="o7-lk" href="#/fpvgar/${id}">Abrir as OS em garantia</a></div>`)}
  return `<section id="v347_aconteceu"><div class="o7-eye">O que aconteceu de verdade</div><h2 class="o7-h">Cada linha vem do setor que é dono dela</h2>
  <p class="o7-sub">Nada aqui é digitado na obra. A barra mostra quanto já aconteceu; abra a linha para ver os registros.</p><div class="o7-rows">${h}</div></section>`;
}

/* dinheiro que entrou × custo, no tempo — só desenha quando TODAS as datas existem e as somas fecham */
function serie(d,c){
  const oid=d.o.id;const ent=(T(()=>FST.lancamentos,[])||[]).filter(l=>l&&l.obra_id===oid&&l.tipo==='entrada'&&!l.estorno_de&&!l.estornado_por&&l.data).map(l=>[String(l.data).slice(0,10),+l.valor||0]);
  const cu=[];saidasDe(oid).forEach(x=>cu.push([String(x.data||'').slice(0,10),+x.custo||0]));
  (T(()=>V916.lancObra(oid),[])||[]).forEach(l=>cu.push([String(l.data||'').slice(0,10),+l.valor||0]));
  const rt=T(()=>S.db.rates,{})||{};(S.db.apontamentos||[]).filter(a=>a&&a.obra_id===oid).forEach(a=>cu.push([String(a.data||'').slice(0,10),(+a.dias||0)*(+((rt[a.disc]||{}).custo)||0)]));
  if(cu.some(x=>!x[0])||ent.some(x=>!x[0]))return null;
  if(Math.abs(soma(cu,x=>x[1])-c.jaCustou)>0.01||Math.abs(soma(ent,x=>x[1])-d.din.recebido)>0.01)return null;
  return {ent:ent.sort((a,b)=>a[0].localeCompare(b[0])),cu:cu.sort((a,b)=>a[0].localeCompare(b[0]))};
}
function grafico(d,c){
  const s=serie(d,c);if(!s)return '';
  const dia=t=>Date.parse(t+'T00:00:00Z'),H=hoje();
  const ab=(d.titRec||[]).filter(l=>l.vencimento).map(l=>[String(l.vencimento).slice(0,10),+l.valor||0]).sort((a,b)=>a[0].localeCompare(b[0]));
  const vend=d.prs.map(p=>p.vendida_em).filter(Boolean).sort()[0];
  if(!s.ent.length&&!s.cu.length&&!ab.length)return '';
  const entg=T(()=>String(d.o.entrega.realizada||d.o.entrega.prevista||'').slice(0,10),'');const entFut=entg&&entg>H?entg:'';
  const datas=[...s.ent,...s.cu,...ab].map(x=>x[0]).concat([H,vend||H]).concat(entFut?[entFut]:[]).sort();
  const custoFim0=c.estado==='ok'?r2(c.tot-c.fim):0;
  let d0=dia(datas[0]),d1=Math.max(dia(datas[datas.length-1]),dia(H))+86400000;if(d1-d0<86400000*2)return '';
  /* sem data futura (entrega ou parcela) e com custo ainda por vir: o gráfico reserva um trecho "até o fim da obra" */
  const semFim=dia(datas[datas.length-1])<=dia(H)&&custoFim0>c.jaCustou+0.004&&!c.concl;if(semFim)d1+=Math.max(86400000*30,(d1-d0)*0.4);
  const custoFim=c.estado==='ok'?r2(c.tot-c.fim):0;
  const top=Math.max(d.vendido,c.jaCustou,custoFim,d.din.recebido+soma(ab,x=>x[1]))||1;
  const X=t=>(dia(t)-d0)/(d1-d0)*100,Y=v=>100-v/top*100;
  const degraus=(ev,ate)=>{let a=0;const p=[[0,Y(0)]];ev.forEach(e=>{p.push([X(e[0]),Y(a)]);a+=e[1];p.push([X(e[0]),Y(a)])});p.push([X(ate),Y(a)]);return {p,a}};
  const path=p=>p.map((q,i)=>(i?'L':'M')+q[0].toFixed(2)+' '+q[1].toFixed(2)).join(' ');
  const E1=degraus(s.ent,H),C1=degraus(s.cu,H);
  let fut='';if(ab.length){let a=E1.a;const p=[[X(H),Y(a)]];ab.forEach(e=>{const x=Math.max(X(e[0]),X(H));p.push([x,Y(a)]);a+=e[1];p.push([x,Y(a)])});p.push([100,Y(a)]);fut=`<path d="${path(p)}" fill="none" stroke="#16895c" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" opacity=".6"/>`}
  const tx=X(H);
  /* onde a TAAG banca: a faixa entre o que já custou e o que entrou, até hoje */
  const val=(ev,t)=>ev.reduce((a,e)=>a+(e[0]<=t?e[1]:0),0);
  const cortes=[...new Set([...s.ent,...s.cu].map(e=>e[0]).filter(t=>t<=H))].sort();let faixa='';
  cortes.forEach((t,i)=>{const cv=val(s.cu,t),ev=val(s.ent,t);if(cv>ev+0.004){const x0=X(t),x1=i+1<cortes.length?X(cortes[i+1]):tx;if(x1>x0)faixa+=`<rect x="${x0.toFixed(2)}" y="${Y(cv).toFixed(2)}" width="${(x1-x0).toFixed(2)}" height="${(Y(ev)-Y(cv)).toFixed(2)}" fill="#cf3f58" opacity=".13"/>`}});
  /* para onde o custo vai: de hoje até o fim, no custo total da previsão */
  const proj=custoFim>C1.a+0.004&&tx<99?`<line x1="${tx.toFixed(2)}" y1="${Y(C1.a).toFixed(2)}" x2="100" y2="${Y(custoFim).toFixed(2)}" stroke="#cf3f58" stroke-width="2" stroke-dasharray="5 5" vector-effect="non-scaling-stroke" opacity=".6"/>`:'';
  const aRec=r2(E1.a+soma(ab,x=>x[1]));
  const semRec=Math.abs(aRec-d.vendido)>0.01&&d.vendido>0.004;   /* as parcelas não chegam ao vendido: o vendido aparece como linha de referência */
  const ref=semRec?`<line x1="0" x2="100" y1="${Y(d.vendido).toFixed(2)}" y2="${Y(d.vendido).toFixed(2)}" stroke="#16895c" stroke-width="1.5" stroke-dasharray="2 5" vector-effect="non-scaling-stroke" opacity=".7"/>`:'';
  return `<div class="o7-chart" role="img" aria-label="Dinheiro que entrou contra o que a obra já custou, de ${dBR(datas[0])} até hoje">
    <svg viewBox="0 0 100 100" preserveAspectRatio="none"><line x1="${tx}" x2="${tx}" y1="0" y2="100" stroke="#a3a3b3" stroke-dasharray="3 4" vector-effect="non-scaling-stroke"/>${ref}${faixa}${fut}${proj}
     <path d="${path(E1.p)}" fill="none" stroke="#16895c" stroke-width="2.5" vector-effect="non-scaling-stroke"/><path d="${path(C1.p)}" fill="none" stroke="#cf3f58" stroke-width="2.5" vector-effect="non-scaling-stroke"/></svg>
    <span class="lb o7-g" style="left:0;top:${Math.max(0,Y(E1.a))}%;transform:translateY(-120%)">entrou</span>
    <span class="lb o7-r" style="right:${Math.max(0,100-tx)+1}%;top:${Math.max(0,Y(C1.a))}%;transform:translateY(${Y(C1.a)<Y(E1.a)?'-120%':'20%'})">já custou</span>
    <span class="lb o7-m" style="left:${tx}%;top:0;transform:translate(-50%,-115%)">hoje</span>${ab.length&&tx<90?`<span class="lb o7-m" style="right:0;top:${Math.max(0,Y(aRec))}%;transform:translateY(-120%)">${Math.abs(aRec-d.vendido)<0.01?'vendido':'a receber'}</span>`:''}${semRec?`<span class="lb o7-g" style="left:0;top:${Math.max(0,Y(d.vendido))}%;transform:translateY(20%)">vendido ${brl(d.vendido)}</span>`:''}${proj?`<span class="lb o7-r" style="right:0;top:${Math.max(0,Y(custoFim))}%;transform:translateY(-120%);opacity:.8">custo previsto ${brl(custoFim)}</span>`:''}
   </div><div class="o7-xax"><span>${dBR(datas[0])}</span>${ab.length?`<span>parcela ${dBR(ab[0][0])}</span>`:''}${semFim?`<span>fim da obra</span>`:`<span>${entFut&&dia(entFut)+86400000>=d1?'entrega ':''}${dBR(new Date(d1-86400000).toISOString().slice(0,10))}</span>`}</div>`;
}
function custoDia(d,c){const k=T(()=>V345OBRA.calc(d.o.id),null)||{};const dz=T(()=>d.o.fin_real.dias,{})||{},rt=T(()=>S.db.rates,{})||{};
  const feitos=k.diasFeitos||0;if(feitos>0&&c.moReal>0)return {v:c.moReal/feitos,k};
  if(k.diasVend>0&&c.moProp>0)return {v:c.moProp/k.diasVend,k};return {v:0,k}}
function simOut(c,n){const d=T(()=>V923.dados(c.oid),null);if(!d)return '';const q=custoDia(d,c);const n0=Math.max(0,r2((q.k.diasVend||0)-(q.k.diasFeitos||0)));
  const base=c.moFim-c.moReal;                        /* o que a previsão já conta de mão de obra daqui até o fim */
  const sim=r2(c.fim+base-n*q.v),dif=r2(sim-c.fim);
  return `<div class="o7-eye">A obra terminaria com</div><button type="button" class="o7-nb o7-big${sim>=c.prop-0.004?' o7-g':''}" onclick="V347OBRA.ir('v347_mo')" title="ver as diárias">${brl(sim)}</button>
   <p class="o7-say" style="margin:0">${pc1(c.tot?sim/c.tot:0)} · ${Math.abs(dif)<0.005?'igual à previsão de hoje':`<span class="${dif>0?'o7-g':'o7-r'}">${sg(dif)}</span> sobre a previsão de hoje`} · ${sim>=c.prop-0.004?'<span class="o7-g">'+(sim>c.prop+0.004?'acima da proposta':'como a proposta')+'</span>':'abaixo da proposta'}</p>
   <div class="o7-m" style="font-size:12.5px;margin-top:8px">Cada diária custa em média ${brl(q.v)} nesta obra (${n1(n0)} é o que falta para as vendidas).</div>`}

function direcao(d,c){
  const id=E(d.o.id);const k=T(()=>V345OBRA.calc(d.o.id),null)||{};
  const av=Math.max(0,Math.min(1,d.av||0)),pg=av*100,ex=c.execOrc?c.exec/c.execOrc*100:0;
  const esc=Math.max(100,ex,c.eqProp?c.eqReal/c.eqProp*100:0,c.moProp?c.moReal/c.moProp*100:0)/100;
  const bar=(lb,val,cor,txt,alvo)=>`<button type="button" class="o7-nb" onclick="V347OBRA.ir('${alvo}')" title="ver a linha"><span class="lb"><span>${lb}</span><span${val>100.05?' class="o7-r"':''}>${txt}</span></span><span class="tr" aria-hidden="true" style="display:block"><i style="width:${Math.min(100,val/esc)}%;background:${cor}"></i><span class="mk" style="left:${pg/esc}%"></span></span></button>`;
  const ritmo=`<div class="o7-card" id="v347_ritmo" data-exec="${c.exec}" data-orc="${c.execOrc}"><div class="o7-eye">O gasto acompanha a obra?</div>
    <button type="button" class="o7-nb o7-big ${ex>pg+5?'o7-w':'o7-g'}" onclick="V347OBRA.ir('v347_aconteceu')" title="ver o que foi gasto, linha por linha">${pc1(c.execOrc?c.exec/c.execOrc:0)}</button>
    <p class="o7-say">do orçamento de execução gasto, com ${pc1(av)} da obra feita.</p>
    <div class="o7-pace"><button type="button" class="o7-nb" onclick="V347OBRA.ir('v347_x_tempo')" title="ver a linha do tempo"><span class="lb"><span>Obra feita <span class="o7-m">· Operação</span></span><span>${pc1(av)}</span></span><span class="tr" aria-hidden="true" style="display:block"><i style="width:${pg/esc}%;background:#5266eb"></i></span></button>
     ${bar('Equipamentos',c.eqProp?c.eqReal/c.eqProp*100:0,'#16895c',pc1(c.eqProp?c.eqReal/c.eqProp:0),'v347_eq')}${bar('Mão de obra',c.moProp?c.moReal/c.moProp*100:0,c.moReal>c.moProp+0.004?'#cf3f58':'#16895c',pc1(c.moProp?c.moReal/c.moProp:0),'v347_mo')}</div>
    <div class="o7-bridge">O traço é onde a obra está. Gasto de execução: <b>${brl(c.exec)}</b> de ${brl(c.execOrc)} previstos (equipamentos + mão de obra${c.desp>0.004?'; as despesas da obra não tinham orçamento':''}).</div></div>`;
  const n=d.din,banca=r2(c.jaCustou-n.recebido);
  const partes=[['execução',c.exec],['impostos',c.impReal],['RT',c.rtReal],['comissões pagas',T(()=>+d.linhas.find(l=>l.k==='com').real,0)||0]].filter(p=>p[1]>0.004);
  const resto=r2(c.jaCustou-soma(partes,p=>p[1]));if(c.eqFora>0.004&&resto>=c.eqFora-0.01)partes.push(['equipamento de propostas sem venda registrada',c.eqFora]);const resto2=r2(c.jaCustou-soma(partes,p=>p[1]));if(Math.abs(resto2)>0.01)partes.push(['outros lançamentos',resto2]);
  const dinheiro=`<div class="o7-card" id="v347_caixa" data-eventos="${(c.jaCustou>0.004||n.recebido>0.004||(d.titRec||[]).some(l=>l.vencimento))?1:0}" data-custou="${c.jaCustou}" data-recebido="${n.recebido}"><div class="o7-eye">Quem está pagando a obra?</div>
    <button type="button" class="o7-nb o7-big ${banca>0.004?'o7-r':'o7-g'}" onclick="V347OBRA.ir('v347_venda')" title="ver o que o cliente já pagou">${brl(Math.abs(banca))}</button>
    <p class="o7-say">${banca>0.004?'a TAAG está bancando: a obra já custou mais do que o cliente pagou.':banca<-0.004?'o cliente está na frente: já pagou mais do que a obra custou.':'empate: o cliente pagou exatamente o que a obra custou.'}</p>
    ${T(()=>grafico(d,c),'')||`<div class="o7-pace"><button type="button" class="o7-nb" onclick="V347OBRA.ir('v347_venda')" title="ver as parcelas"><span class="lb"><span>Entrou</span><span>${brl(n.recebido)}</span></span><span class="tr" aria-hidden="true" style="display:block"><i style="width:${pctDe(n.recebido,Math.max(d.vendido,c.jaCustou))}%;background:#16895c"></i></span></button><button type="button" class="o7-nb" onclick="V347OBRA.ir('v347_aconteceu')" title="ver o que foi gasto"><span class="lb"><span>Já custou</span><span>${brl(c.jaCustou)}</span></span><span class="tr" aria-hidden="true" style="display:block"><i style="width:${pctDe(c.jaCustou,Math.max(d.vendido,c.jaCustou))}%;background:#cf3f58"></i></span></button></div>`}
    <div class="o7-bridge">Já custou ${lkJs(`V347OBRA.ir('v347_aconteceu')`,'<b>'+brl(c.jaCustou)+'</b>','o mesmo Custo real da lista de Obras')}${partes.length>1?' = '+partes.map(p=>p[0]+' '+brl(p[1])).join(' + '):''}. Entraram ${lkJs(`V347OBRA.ir('v347_venda')`,brl(n.recebido))}.${Math.abs(c.gar)>0.004?` A garantia do TAAG Care (${brl(c.gar)}) entra na previsão, fora deste custo.`:''}</div></div>`;
  let sim='';
  if(c.concl)sim=`<div class="o7-card"><div class="o7-eye">E se algo mudar?</div><div class="o7-big">Obra concluída</div><p class="o7-say">A previsão virou resultado. Daqui em diante só mudam o número novas despesas, garantia, comissões ou um registro que faltava.</p></div>`;
  else{const q=custoDia(d,c);const n0=Math.max(0,r2((k.diasVend||0)-(k.diasFeitos||0)));const max=Math.ceil(n0)+8;
    sim=q.v>0?`<div class="o7-card o7-sim"><div class="o7-eye">E se os dias mudarem?</div>
     <label for="v347_sd"><span>Diárias que ainda faltam</span><button type="button" class="o7-nb" style="width:auto;font-weight:700" id="v347_simn" onclick="V347OBRA.ir('v347_mo')" title="ver as diárias">${n1(n0)}</button></label>
     <input id="v347_sd" type="range" min="${r2(n0%1)}" max="${r2(n0%1+max)}" step="1" value="${n0}" oninput="V347OBRA.sim('${id}',this.value)" aria-describedby="v347_simout">
     <div class="o7-m" style="font-size:12.5px">Menos dias, mais sobra. Mais dias, menos.</div>
     <div class="o7-simout" id="v347_simout" aria-live="polite">${simOut(c,n0)}</div></div>`
     :`<div class="o7-card"><div class="o7-eye">E se os dias mudarem?</div><p class="o7-say" style="margin-top:10px">Esta obra não tem diárias vendidas nem apontadas: não há o que simular.</p></div>`}
  return `<section id="v347_direcao"><div class="o7-eye">Estamos indo na direção certa?</div><h2 class="o7-h">Ritmo, dinheiro e previsão</h2><p class="o7-sub">Três perguntas, uma resposta cada.</p><div class="o7-dir">${ritmo}${dinheiro}${sim}</div></section>`;
}

function extras(d,c,B){
  const id=E(d.o.id),n=d.din;
  const q=(lb,v,js,s)=>`<button type="button" onclick="${js}"><span class="o7-eye">${lb}</span><b>${brl(v)}</b>${s?`<span class="o7-m" style="font-size:12.5px">${s}</span>`:''}</button>`;
  const caixa=`<div class="o7-quad">${q('Recebido',n.recebido,`V923.lanc('${id}',null,'entrada')`,n.recebidoLanc?brl(n.recebidoLanc)+' lançado direto':'')}${q('A receber',n.aReceber,`V923.titulos('${id}','rec')`,pl(n.nRec,'título em aberto','títulos em aberto'))}${q('Pago',n.pago,`V923.lanc('${id}',null,'saida')`,'saiu do caixa')}${q('A pagar',n.aPagar,`V923.titulos('${id}','pag')`,pl(n.nPag,'título em aberto','títulos em aberto'))}</div>
   <div class="o7-bridge">Pago é caixa; “já custou” é custo. Pago ${brl(n.pago)}${n.pagoErp?` inclui ${brl(n.pagoErp)} de títulos do sistema (compra de equipamento, RT, comissões)`:''}. O equipamento vira custo quando sai do Estoque, e as diárias da equipe são custo sem ser pagamento da obra (o salário sai pela Folha).</div>${B.compr||''}`;
  /* linha do tempo: só o que tem data registrada */
  const ev=[];const oid=d.o.id;
  d.prs.forEach(p=>{if(p.vendida_em)ev.push([p.vendida_em,`Proposta ${p.numero} vendida`,'Comercial'])});
  const porData=(arr,fd,fv)=>{const G={};arr.forEach(x=>{const k=String(fd(x)||'').slice(0,10);if(!k)return;G[k]=G[k]||{n:0,v:0};G[k].n++;G[k].v+=+fv(x)||0});return G};
  const sa=porData(saidasDe(oid),x=>x.data,x=>x.custo);Object.keys(sa).forEach(k=>ev.push([k,`Estoque enviou ${pl(sa[k].n,'unidade','unidades')} · ${brl(sa[k].v)}`,'Estoque']));
  const ap=porData((S.db.apontamentos||[]).filter(a=>a&&a.obra_id===oid),a=>a.data,a=>a.dias);Object.keys(ap).forEach(k=>ev.push([k,`${pl(ap[k].v,'diária apontada','diárias apontadas')}`,'Operação']));
  (T(()=>V916.lancObra(oid),[])||[]).forEach(l=>{if(l.data)ev.push([String(l.data).slice(0,10),`${l.descricao||l.favorecido||'Lançamento'} · ${brl(l.valor)}`,'Lançamentos'])});
  (c.titRec||d.titRec||[]).forEach(l=>{if(l.pago_em)ev.push([String(l.pago_em).slice(0,10),`Recebido: ${l.descricao||l.categoria||''} · ${brl(l.valor)}`,'Financeiro']);else if(l.vencimento)ev.push([String(l.vencimento).slice(0,10),`Vence: ${l.descricao||l.categoria||''} · ${brl(l.valor)}`,'Financeiro'])});
  const ent=T(()=>d.o.entrega,null)||{};if(ent.realizada)ev.push([ent.realizada,'Entrega técnica realizada','Operação']);else if(ent.prevista)ev.push([ent.prevista,'Entrega prevista','Operação']);
  ev.sort((a,b)=>String(a[0]).localeCompare(String(b[0])));
  const tl=ev.length?`<div class="o7-scroll" tabindex="0" role="region" aria-label="Tabela — role para o lado se não couber"><table class="o7-t no-filter"><thead><tr><th>Data</th><th>O que aconteceu</th><th>De onde vem</th></tr></thead><tbody>${ev.map(e=>`<tr><td>${dBR(e[0])}</td><td>${E(e[1])}</td><td><span class="o7-pill" style="font-size:11.5px;padding:2px 9px">${e[2]}</span></td></tr>`).join('')}</tbody></table></div>`:'<div class="o7-m">Nenhuma data registrada nesta obra ainda.</div>';
  const ex=(idx,tit,sub,corpo)=>corpo?`<details class="o7-ex" id="${idx}"><summary><span class="o7-chev" aria-hidden="true">›</span>${tit}<small>${sub}</small></summary><div class="o7-body">${corpo}</div></details>`:'';
  return `<section id="v347_extras"><div class="o7-eye">Mais detalhes</div><h2 class="o7-h" style="margin-bottom:14px">Fechado até você pedir</h2>
   ${ex('v347_x_caixa','Títulos e caixa',`${pl(n.nRec+n.nPag,'título em aberto','títulos em aberto')}`,`<div data-v130="v347">${caixa}</div>`)}
   ${ex('v347_x_tempo','Linha do tempo',`${pl(ev.length,'data','datas')}`,`<div data-v130="v347">${tl}</div>`)}
   ${ex('v347_x_docs','Documentos e NFs','propostas, notas fiscais e a cadeia de status',(B.propostas||'')+(B.notas||''))}
   ${ex('v347_x_frente','A proposta por frente','serviço × equipamentos, como foi vendido',B.frente)}
   ${ex('v347_x_pv','TAAG Care nesta obra','resultado dos atendimentos cobrados',B.pv)}</section>`;
}

function pagina(d,velha){
  const c=d.v347||compute(d);const B=blocosAntigos(velha);
  let h=`<div id="v347" data-obra="${E(d.o.id)}" data-estado="${c.estado}" data-vendido="${d.vendido}" data-gasto="${d.gasto}"${c.estado==='ok'?` data-fim="${c.fim}" data-prop="${c.prop}"`:''}>`+cabecalho(d)+T(()=>window.V369DP?V369DP.corrente(d.o.id,'financeiro'):'','')+heroi(d,c)+acoes(d,c);
  if(c.estado==='ok')h+=porque(d,c);
  if(c.estado!=='semvenda'||d.gasto>0.004||d.din.recebido>0.004)h+=aconteceu(d,c);
  if(c.estado==='ok')h+=direcao(d,c);
  return h+extras(d,c,B)+'</div>';
}
V.pagina=pagina;V.compute=compute;V.passos=(oid)=>T(()=>{const d=V923.dados(oid);return passos(d,d.v347)},[]);

/* ───────────── o embrulho: a página da obra passa a ser esta; a lista de Obras não muda ───────────── */
function embrulha(_f){
  if(typeof _f!=='function')return _f;
  const g=function(arg){
    let velha,quebrou=null;
    try{velha=_f.apply(this,arguments)}catch(e){if(!arg)throw e;quebrou=e}
    if(quebrou){   /* a página antiga quebra na obra cujo cliente não está no cadastro (OBR-M0354): esta página não depende dele */
      const d=T(()=>V923.dados(String(arg).split('?')[0]),null);if(!d)throw quebrou;
      try{return pagina(d,'')}catch(e){throw quebrou}}
    if(!arg||typeof velha!=='string')return velha;
    try{
      if(velha.indexOf('id="v347"')>=0)return velha;                     /* já é esta página (uma cópia de baixo na corrente) */
      if(velha.indexOf('id="v923_obra"')<0)return velha;                 /* obra não encontrada / sem acesso: vale a resposta antiga */
      const d=V923.dados(String(arg).split('?')[0]);if(!d)return velha;
      return pagina(d,velha);
    }catch(e){console.error('v347 obra',e);return velha}
  };
  Object.keys(_f).forEach(k=>{try{g[k]=_f[k]}catch(e){}});g.__v347=1;return g;
}
/* O v276 guarda SCREENS.fobras atrás de um get/set (quem trocar a função recebe o quadro dele por cima). Esta página entra
   no MESMO ponto: o get devolve sempre "esta página por cima do que estiver lá" — na hora, sem esperar relógio, e sem
   empilhar embrulhos (um embrulho novo só quando a função de baixo muda). Sem o get/set do v276, cai no modo simples. */
function instala(){
  if(typeof SCREENS!=='object')return false;
  const d=Object.getOwnPropertyDescriptor(SCREENS,'fobras');
  if(d&&d.get&&d.get.__v347)return true;
  if(d&&d.get&&d.set&&d.configurable){
    let base=null,cima=null;
    const get=function(){const cur=d.get.call(SCREENS);if(cur!==base){base=cur;cima=embrulha(cur)}return cima};
    Object.keys(d.get).forEach(k=>{try{get[k]=d.get[k]}catch(e){}});get.__v347=1;
    try{Object.defineProperty(SCREENS,'fobras',{configurable:true,enumerable:true,get,set(v){d.set.call(SCREENS,v)}});return true}catch(e){}
  }
  if(typeof SCREENS.fobras!=='function')return false;
  if(SCREENS.fobras.__v347)return true;
  SCREENS.fobras=embrulha(SCREENS.fobras);return true;
}
instala();
setInterval(()=>{T(()=>instala())},1500);
})();
