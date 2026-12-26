/* =====================================================================================================
   v380 · TAAG CARE, PROJETOS, OPERAÇÃO E COMERCIAL NO VISUAL NOVO (Bruno, 23/12/2026: "…and the rest")
   Fora desta lista, de propósito: CRM (o Bruno vai olhar primeiro), Pipeline, Gestão, Focal, a proposta aberta e a página da
   obra, que já têm o desenho deles.
   §1 A faixa: em cada tela, a primeira linha de cartões de número vira uma faixa escura com UMA frase em cima — o que a tela
      tem de mais importante. A frase lê os próprios cartões; nenhuma conta nova, e cada cartão continua abrindo o que abria.
   §2 Painéis da Operação e de Projetos: a resposta vem primeiro; as contas que conferem com a planilha ficam em
      "Como estes números se formam".
   §3 Propostas: a meta do ano na mesma faixa escura
   ===================================================================================================== */
(function(){'use strict';
if(window.__departamentosVisual)return;window.__departamentosVisual=true;
if(typeof SCREENS!=='object'||!window.NV)return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const N=v=>(+v||0).toLocaleString('pt-BR');
const pl=(n,um,muitos,zero)=>n?`${N(n)} ${n===1?um:muitos}`:zero;
/* v(/rótulo/) = o número do cartão; v.t(/rótulo/) = o texto como está escrito nele */
const FRASES={
 pospropostas:v=>[pl(v(/^em aberto/),'proposta em aberto','propostas em aberto','Nenhuma proposta em aberto'),`De ${N(v(/cadastradas/))} cadastradas.`],
 posatend:v=>[pl(v(/no intervalo/),'atendimento neste período','atendimentos neste período','Nenhum atendimento neste período')],
 posfield:v=>[pl(v(/^pendentes/),'atendimento pendente','atendimentos pendentes','Nenhum atendimento pendente'),`E ${N(v(/em andamento/))} em andamento.`],
 posrelos:v=>[pl(v(/sem relatório/),'atendimento concluído sem relatório','atendimentos concluídos sem relatório','Todo atendimento concluído tem relatório')],
 posgerencial:v=>[`Resultado líquido de ${v.t(/resultado líquido/)}`],
 posandamento:v=>[pl(v(/sem agendamento/),'proposta aprovada sem agendamento','propostas aprovadas sem agendamento','Toda proposta aprovada está agendada')],
 poscrono:v=>[pl(v(/na semana/),'atendimento nesta semana','atendimentos nesta semana','Nenhum atendimento nesta semana')],
 posobras:v=>[pl(v(/^obras finalizadas/),'obra finalizada','obras finalizadas','Nenhuma obra finalizada')],
 posresultado:v=>[`Resultado de ${v.t(/^resultado/)}`],
 posusuarios:v=>[pl(v(/^ativos/),'pessoa usa a TAAG Care','pessoas usam a TAAG Care','Ninguém usa a TAAG Care ainda')],
 prjpainel:v=>[pl(v(/atrasadas/),'entrega de projeto atrasada','entregas de projeto atrasadas','Nenhuma entrega atrasada')],
 prjcrono:v=>[pl(v(/^atrasadas/),'entrega atrasada','entregas atrasadas','Nenhuma entrega atrasada')],
 prjarquivos:()=>['Obras que esperam arquivo'],
 prjhoras:v=>[`${v.t(/horas no mês/)} neste mês`],
 copainel:v=>[pl(v(/^em andamento/),'obra em andamento','obras em andamento','Nenhuma obra em andamento'),pl(v(/atividades atrasadas/),'atividade passou do prazo.','atividades passaram do prazo.','Nenhuma atividade passou do prazo.')],
 meudia:v=>[pl(v(/atividades hoje/),'atividade para hoje','atividades para hoje','Nenhuma atividade para hoje')],
 pendencias:v=>[pl(v(/^abertas/),'pendência aberta','pendências abertas','Nenhuma pendência aberta')],
 planejamento:v=>[pl(v(/a planejar/),'obra a planejar','obras a planejar','Nenhuma obra a planejar')],
 agendaobras:v=>[pl(v(/^(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)/),'item na agenda do mês','itens na agenda do mês','Agenda do mês vazia')],
 cronogramas:v=>[`${v.t(/% geral/)} da obra concluída`],
 programacao:v=>[pl(v(/a programar/),'atividade a programar','atividades a programar','Tudo programado')],
 execucao:v=>[pl(v(/obras em andamento/),'obra em andamento','obras em andamento','Nenhuma obra em andamento'),pl(v(/^atrasadas/),'atividade atrasada.','atividades atrasadas.','Nenhuma atividade atrasada.')],
 equipes:v=>[pl(v(/pessoas ativas/),'pessoa ativa','pessoas ativas','Ninguém ativo')],
 frota:v=>[`${N(v(/dispon/))} de ${N(v(/^veículos/))} carros disponíveis`],
 comunicados:v=>[pl(v(/publicados/),'comunicado publicado','comunicados publicados','Nenhum comunicado publicado')],
 relobra:v=>[pl(v(/^obras/),'obra cadastrada','obras cadastradas','Nenhuma obra cadastrada')],
 aprovacoes:v=>[pl(v.soma(),'item espera decisão','itens esperam decisão','Nada espera decisão')],
 chamados:v=>[pl(v(/^chamados abertos/),'chamado aberto','chamados abertos','Nenhum chamado aberto')],
 posdash:v=>[pl(v(/^atendimentos/),'atendimento neste período','atendimentos neste período','Nenhum atendimento neste período')],
 posconfat:v=>[pl(v(/^atendimentos/),'atendimento em 2026','atendimentos em 2026','Nenhum atendimento em 2026')],
 prevendas:v=>[pl(v(/a fazer/),'diagrama a fazer','diagramas a fazer','Nenhum diagrama a fazer')],
 obrascompras:v=>[v(/a comprar/)?`Falta comprar ${v.t(/a comprar/)} unidades`:'Nada a comprar agora',pl(v(/em andamento/),'proposta em andamento.','propostas em andamento.','Nenhuma proposta em andamento.')],
 rettroc:v=>[pl(v(/sem classificar/),'pedido sem classificar','pedidos sem classificar','Nenhum pedido sem classificar')]};
/* ═════════ §1 ═════════ */
/* cartões antigos (rótulo · número · explicação, sem classe) passam a ter o mesmo desenho dos outros */
function vesteCartao(c){const k=c.firstElementChild;if(!k||!k.classList.contains('card')||k.classList.contains('stat')||k.children.length!==3)return;const [a,b,d]=k.children;
  if(!a.classList.contains('sub')||!/font-weight: ?800/.test(b.getAttribute('style')||'')||!d.classList.contains('sub'))return;k.classList.add('stat');a.classList.add('lb');b.classList.add('v');d.classList.add('s');b.style.removeProperty('color')}
function faixa(main,k){
  if(!main||main.querySelector('.nv-faixa')||!FRASES[k])return;
  main.querySelectorAll('.row>div').forEach(vesteCartao);
  const rows=[...main.querySelectorAll('.row')].filter(r=>{const c=[...r.children];const ok=x=>x.firstElementChild&&x.firstElementChild.classList.contains('stat');return c.filter(ok).length>=3&&c.every(x=>ok(x)||x.classList.contains('col-12'))});
  const r=rows[0];if(!r)return;
  const fora=[...r.children].filter(x=>!x.querySelector(':scope>.stat'));
  const cs=[...r.children].filter(x=>!fora.includes(x)).map(c=>({l:T(()=>c.querySelector('.lb').textContent,'').trim().toLowerCase(),t:T(()=>c.querySelector('.v').textContent,'').trim()}));
  let falta=false;const acha=re=>{const c=cs.find(x=>re.test(x.l));if(!c)falta=true;return c||{t:''}};
  const v=re=>NV.num(acha(re).t);v.t=re=>acha(re).t.replace(/\s+/g,' ');v.soma=()=>cs.reduce((a,c)=>a+NV.num(c.t),0);
  const f=FRASES[k](v);if(falta)return;                         /* cartão mudou de nome: a tela fica como era */
  const h=document.createElement('div');h.className='nv-frt';const h2=document.createElement('h2');h2.textContent=f[0];h.append(h2);if(f[1]){const p=document.createElement('p');p.textContent=f[1];h.append(p)}
  r.classList.add('nv-faixa');r.prepend(h);fora.reverse().forEach(x=>{while(x.lastElementChild){const e=x.lastElementChild;e.classList.add('mb-3');r.after(e)}x.remove()});return r}
Object.keys(FRASES).forEach(k=>NV.em(k,main=>{faixa(main,k)}));
/* ═════════ §2 ═════════ */
const cab=main=>[...main.children].find(e=>e.querySelector('h1,.h1'));
NV.em('copainel',main=>{const r=faixa(main,'copainel');if(!r)return;
  const conta=[...main.querySelectorAll('.card')].find(c=>/^Painel de Controle/.test(c.textContent.trim())&&!c.contains(r));
  if(conta){const d=NV.parte('ope','Como estes números se formam',[NV.bloco('A mesma conta da planilha',conta)]);main.append(d)}});
NV.em('prjpainel',main=>{const r=faixa(main,'prjpainel');if(!r)return;
  const conta=[...main.querySelectorAll('.card')].find(c=>/^\d[\d.]* obras na Base/.test(c.textContent.trim()));
  let b=r;while(b.parentElement&&b.parentElement!==main)b=b.parentElement;const c=cab(main);if(c&&c!==b)c.after(b);
  if(conta){const d=NV.parte('prj','Como estes números se formam',[NV.bloco('As obras da Base',conta)]);main.append(d)}});
/* ═════════ §3 ═════════ */
NV.em('propostas',main=>{const c=main&&[...main.querySelectorAll('.card')].find(x=>/META ANUAL DE VENDAS/i.test(x.textContent));if(c)c.classList.add('nv-meta')});
const M='html[data-nv] #main',F=M+' .nv-faixa';
const css=document.createElement('style');css.textContent=`
${F}{position:relative;overflow:hidden;background:#171721;border-radius:16px;margin:0 0 20px!important;padding:clamp(20px,2.6vw,30px) 14px 14px;--bs-gutter-x:0;--bs-gutter-y:0}
${F}::before{content:"";position:absolute;right:-120px;top:-180px;width:480px;height:480px;border-radius:50%;background:radial-gradient(closest-side,rgba(82,102,235,.4),transparent);pointer-events:none}
${F}>*{position:relative}${F} .nv-frt{flex:0 0 100%;width:100%;padding:0 14px 18px}${F} h2{color:#ededf3;font-size:clamp(26px,3vw,40px);font-weight:600;line-height:1.1;letter-spacing:-.02em;margin:0;text-wrap:balance}${F} .nv-frt p{color:#c3c3cc;font-size:15px;margin:8px 0 0}
${F} .card.stat{background:none!important;border:0!important;box-shadow:none!important;padding:12px 14px!important;border-radius:12px;height:100%;justify-content:flex-start!important}${F} :is(.card.stat.fx2-door,.card.stat.rowlink,.card.stat[onclick],.card.stat[role]):hover{background:rgba(255,255,255,.09)!important}
${F} .card.stat .lb{color:#c3c3cc!important;font-size:13px!important;font-weight:500;letter-spacing:0!important;text-transform:none}${F} .card.stat .lb::first-letter{text-transform:uppercase}
${F} .card.stat .v,${F} .card.stat .v *{color:#ededf3!important;font-size:clamp(20px,2vw,26px)!important;font-weight:600;letter-spacing:-.02em;font-family:inherit}${F} .card.stat .v.rd,${F} .card.stat .v[style*="#dc2626"]{color:#ff9aad!important}
${F} .card.stat .s,${F} .card.stat .s *{color:#c3c3cc!important;font-size:13px!important}
@media(max-width:600px){${F}{padding:20px 6px 8px}${F}>:not(.nv-frt){flex:0 0 50%!important;width:50%!important;max-width:50%!important}${F} .nv-frt{padding:0 12px 10px}${F} .card.stat{padding:8px 12px!important}}
${M} .nv-meta{background:#171721!important;color:#ededf3!important;border:0!important;padding:26px 30px!important;border-radius:16px}${M} .nv-meta *{color:#ededf3!important}${M} .nv-meta .sub{color:#c3c3cc!important}${M} .nv-meta .progress,${M} .nv-meta [style*="height:8px"]{background-color:rgba(255,255,255,.16)}
${M} .nv-meta .progress-bar,${M} .nv-meta [style*="height:8px"]>*{background:#7f90ff!important}
${M} .card[style*="border-top"]{border-top-width:1px!important;border-top-color:var(--nvb)!important}
`;document.head.appendChild(css);
})();
