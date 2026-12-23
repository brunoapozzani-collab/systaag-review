/* =====================================================================================================
   v345 · A OBRA: DIAS USADOS × DIAS VENDIDOS E A MARGEM QUE CAI (Bruno, 21/12/2026)
   Pedido dele: "see if we are able to overdo the amount of days, and we can see the profit going down accordingly to
   the margin that we set for this proposal… equipment, hotels, food, days of the technicians".
   Simulação no Modo treino (obra 1001, 14 diárias vendidas, +4 apontadas, hotel R$ 1.800, alimentação R$ 600) achou:
     1 · a margem % não mudava em lugar nenhum (21,2% antes e depois de a obra perder R$ 7.197,30) — a queda só
         aparecia numa frase no rodapé da tabela;
     2 · "18 de 14 diárias" só aparecia escondido na nota da linha de mão de obra;
     3 · Lucro projetado da LISTA (FN.obra → buckets, R$ 14.944,20) ≠ o da PÁGINA da obra (V923.dados.fim, R$ 14.021,69)
         — duas funções para o mesmo número;
     4 · hotel, alimentação e Uber caíam numa linha só ("Locomoção - Alimentação", 201.4);
     5 · despesa à espera do gestor/Financeiro não aparecia na obra (um hotel de R$ 2.000 sumia);
     6 · "Margem com os custos reais R$ 85.395,30" não é margem (é vendido − o que já foi gasto das linhas);
     7 · "Pago R$ 3.996,30 ≠ Gasto R$ 18.601,00": a própria tela acusava diferença que é das diárias (custo, não pagamento).
   Agora:
     · V345.calc(oid) — UMA função: dias vendidos (as diárias da(s) proposta(s) vendida(s), regra de 09/12) × dias
       apontados (Operação › apontamento), margem vendida %, margem projetada % (= V923.dados.fim ÷ vendido),
       mínimo de margem (S.db.params.margem_final, a regra dos 30% depois do desconto), despesas à espera de aprovação;
     · FN.obra(o).resProj / margProj / custoProj passam a vir de V345.calc quando a obra tem a lista de itens — a lista
       de Obras, o Início e a página da obra leem o MESMO número;
     · a página da obra ganha, logo abaixo dos três números, o cartão "A margem desta obra": vendida → projetada hoje,
       a barra contra o mínimo, os dias "18 de 14 (+4)" em vermelho quando passam, e o aviso das despesas à espera;
     · "Despesas da obra" separa por tipo (Uber / transporte, Hotel, Alimentação / diárias, Terceiros, Frete);
     · as duas frases enganosas são reescritas.
   v347 (21/12/2026): a previsão (d.fim) passa a vir de V347OBRA.calc — inclusive nas obras com proposta sem lista
   (a conta é das propostas com lista); o cartão "A margem desta obra" sai da página (a página nova é do v347).
   Nada é gravado: este arquivo só lê.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v345obradias)return;window.__v345obradias=true;
if(typeof S==='undefined'||typeof SCREENS!=='object')return;
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const r2=v=>Math.round((+v||0)*100)/100;
const brl=v=>((+v||0)<0?'−':'')+'R$ '+Math.abs(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const n1=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
const pc1=v=>((+v||0)*100).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const V=window.V345OBRA={};

/* tipos de despesa de obra: o apontamento grava l.viagem; os códigos 204.x antigos também valem */
const TIPO={uber:'Uber / transporte',hotel:'Hotel',diaria:'Alimentação / diárias',alimentacao:'Alimentação / diárias',terceiros:'Terceiros',frete:'Frete'};
const TIPO_204={'204.1':'uber','204.2':'hotel','204.3':'diaria','204.4':'terceiros','204.5':'frete'};
const tipoDe=l=>{const v=String(l.viagem||'').toLowerCase();if(TIPO[v])return v;if(TIPO_204[l.cdc])return TIPO_204[l.cdc];
  const t=(l.descricao||'')+' '+(l.favorecido||'');if(/hotel|hosped/i.test(t))return 'hotel';if(/uber|t[áa]xi|combust|transporte/i.test(t))return 'uber';if(/aliment|almo[çc]o|refei|diária/i.test(t))return 'diaria';if(/frete/i.test(t))return 'frete';if(/terceir/i.test(t))return 'terceiros';return ''};

/* memória de um tique: a lista de Obras pede o mesmo cálculo várias vezes por desenho */
/* v345b (21/12): a memória também cai a cada gravação (o carimbo do v153 muda em put/save) — aprovar e conferir uma
   despesa no MESMO instante deixava a margem velha na tela até a próxima navegação (achado pela auditoria, camada 8). */
let MEMO=null,MEMO_K='';const carimbo=()=>{try{return (window.__v153_stamp?__v153_stamp():'')+'|'+((S.db.fin&&S.db.fin.lancamentos)||[]).length+'|'+((S.db.fin&&S.db.fin.despAprov)||[]).map(x=>x.status).join('')+'|'+(S.db.apontamentos||[]).length}catch(e){return ''}};
const memo=()=>{const k=carimbo();if(!MEMO||k!==MEMO_K){MEMO=new Map();MEMO_K=k;setTimeout(()=>{MEMO=null},0)}return MEMO};
let dentro=0;

V.calc=function(oid){
  const K=memo();if(K.has(oid))return K.get(oid);
  let out=null;dentro++;
  try{
    const d=T(()=>V923.dados(oid),null);const o=T(()=>get('obras',oid),null);
    if(d&&o){
      const prs=d.prs||[];
      const diasProp=prs.map(p=>T(()=>+__diariasDe(p),0)||0).reduce((a,v)=>a+v,0);
      const diasVend=r2(diasProp>0?diasProp:(+o.diariasContratadas||0));
      const dz=T(()=>o.fin_real.dias,{})||{};const diasFeitos=r2(Object.values(dz).reduce((a,v)=>a+(+v||0),0));
      const vendido=+d.vendido||0;
      const fila=T(()=>S.db.fin.despAprov,[])||[];
      const pend=fila.filter(x=>x&&x.obra_id===oid&&(x.status==='gestor'||x.status==='financeiro'));
      const pendTot=r2(pend.reduce((a,x)=>a+(+x.valor||0),0));
      const minimo=T(()=>+S.db.params.margem_final,30);
      out={oid,d,vendido,diasVend,diasFeitos,diasAcima:r2(Math.max(0,diasFeitos-diasVend)),
        margemVenda:d.margem,mgVenda:vendido&&d.margem!=null?d.margem/vendido:null,
        fim:d.fim,mgProj:vendido&&d.fim!=null?d.fim/vendido:null,perda:d.margem!=null&&d.fim!=null?r2(d.margem-d.fim):null,
        pend,pendTot,pendGestor:pend.filter(x=>x.status==='gestor').length,pendFin:pend.filter(x=>x.status==='financeiro').length,
        fimComPend:d.fim!=null?(d.v347&&d.v347.fimCom?d.v347.fimCom(pendTot):r2(d.fim-pendTot)):null,minimo:minimo/100};
    }
  }catch(e){out=null}
  dentro--;K.set(oid,out);return out;
};

/* despesas da obra por TIPO (hotel ≠ alimentação ≠ Uber), mesmo total */
const _dados=T(()=>V923.dados,null);
if(typeof _dados==='function'&&!_dados.__v345){
  const w=function(oid){const d=_dados.apply(this,arguments);if(!d)return d;
    T(()=>{const o=d.o;const L=(T(()=>V916.lancObra(o.id),null)||(T(()=>S.db.fin.lancamentos,[])||[]).filter(l=>l&&l.obra_id===o.id&&l.tipo==='saida'));
      const div=new Set(d.desp.map(x=>x.cdc));const novos=[];
      d.desp.forEach(x=>{const ls=L.filter(l=>String(l.cdc||'')===x.cdc&&!/^(201\.(1|9)|202|102|203)/.test(String(l.cdc||'')));
        const G={};ls.forEach(l=>{const t=tipoDe(l);(G[t]=G[t]||{n:0,valor:0,ult:''});G[t].n++;G[t].valor+=+l.valor||0;if(String(l.data||'')>G[t].ult)G[t].ult=String(l.data||'')});
        const ks=Object.keys(G);
        if(ks.length<1||(ks.length===1&&!ks[0])||Math.abs(ks.reduce((a,k)=>a+G[k].valor,0)-x.valor)>0.01){novos.push(x);return}
        ks.forEach(k=>novos.push({cdc:x.cdc,tipo:k,nome:TIPO[k]||x.nome,n:G[k].n,valor:r2(G[k].valor),ult:G[k].ult}))});
      d.desp=novos.sort((a,b)=>b.valor-a.valor);},null);
    return d};
  w.__v345=1;V923.dados=w;
}

/* UMA projeção: a lista, o Início e a página leem a mesma */
if(typeof FN==='object'&&typeof FN.obra==='function'&&!FN.obra.__v345){
  const _o=FN.obra;const g=function(o){const r=_o.apply(this,arguments);if(!r||!o||dentro)return r;
    T(()=>{const c=V.calc(o.id);if(c&&c.fim!=null&&(c.d.tudoComLista||c.d.v347)){r.resProj=c.fim;r.custoProj=r2((+r.v||0)-c.fim);r.margProj=r.v?c.fim/r.v:0;r.v345=c}},null);return r};
  Object.keys(_o).forEach(k=>{try{g[k]=_o[k]}catch(e){}});g.__v345=1;FN.obra=g;
}

/* o cartão "A margem desta obra" */
V.cartao=function(oid){
  const c=V.calc(oid);if(!c||c.mgVenda==null)return '';
  const cor=v=>v==null?'':v<c.minimo-0.0005?'#dc3545':v<c.mgVenda-0.0005?'#e8a33d':'#198754';
  const bar=v=>{const w=Math.max(0,Math.min(100,(v||0)*100/Math.max(0.5,c.minimo*1.5)));return `<div style="height:10px;background:var(--bd,#e9ecef);border-radius:6px;position:relative;margin-top:6px"><div style="width:${w}%;height:100%;background:${cor(v)};border-radius:6px"></div><div title="mínimo ${pc1(c.minimo)}" style="position:absolute;top:-4px;bottom:-4px;left:${Math.min(100,100/1.5)}%;border-left:2px dashed #212529"></div></div>`};
  const dCor=c.diasAcima>0?'#dc3545':'inherit';
  const barDias=()=>{const w=c.diasVend?Math.min(100,c.diasFeitos*100/(c.diasVend*1.5)):0;return `<div style="height:10px;background:var(--bd,#e9ecef);border-radius:6px;position:relative;margin-top:6px"><div style="width:${w}%;height:100%;background:${c.diasAcima>0?'#dc3545':'#198754'};border-radius:6px"></div><div title="${n1(c.diasVend)} vendidas" style="position:absolute;top:-4px;bottom:-4px;left:${100/1.5}%;border-left:2px dashed #212529"></div></div>`};
  const pendTxt=c.pend.length?`<div class="mt-2 p-2" id="v345_pend" data-total="${c.pendTot}" style="font-size:12.5px;background:rgba(255,193,7,.14);border-radius:8px">⏳ <b>${brl(c.pendTot)}</b> em ${n1(c.pend.length)} despesa(s) desta obra esperando aprovação (${n1(c.pendGestor)} com o gestor · ${n1(c.pendFin)} com o Financeiro) — ainda <b>não</b> entraram na conta. Se forem aprovadas, a obra termina com <b>${brl(c.fimComPend)}</b> (${pc1(c.fimComPend/c.vendido)}). <a href="#/pagrec/pagar">Abrir as despesas a aprovar</a></div>`:'';
  return `<div class="card p-3 mb-3" id="v345_margem" data-mg-venda="${r2(c.mgVenda*10000)/10000}" data-mg-proj="${c.mgProj==null?'':r2(c.mgProj*10000)/10000}" data-fim="${c.fim==null?'':c.fim}" data-dias-vend="${c.diasVend}" data-dias-feitos="${c.diasFeitos}" data-pend="${c.pendTot}">
  <h6 class="mb-1">A margem desta obra</h6>
  <div class="row g-3">
   <div class="col-12 col-md-4"><div class="sub" style="font-size:11px;letter-spacing:.06em">MARGEM VENDIDA</div><div style="font-size:26px;font-weight:800">${pc1(c.mgVenda)}</div><div class="sub" style="font-size:12px">${brl(c.margemVenda)} na proposta</div>${bar(c.mgVenda)}</div>
   <div class="col-12 col-md-4" style="cursor:pointer" onclick="V923.ir('v923_tab')" title="ver de onde vem"><div class="sub" style="font-size:11px;letter-spacing:.06em">MARGEM PROJETADA HOJE</div><div style="font-size:26px;font-weight:800;color:${cor(c.mgProj)}">${c.mgProj==null?'—':pc1(c.mgProj)}</div><div class="sub" style="font-size:12px">${c.fim==null?'sem a lista de itens':brl(c.fim)+(c.perda>0.005?` · <span style="color:#dc3545">−${brl(c.perda)} desde a venda</span>`:' · igual à venda')}</div>${bar(c.mgProj)}</div>
   <div class="col-12 col-md-4" style="cursor:pointer" onclick="V923.ir('v923_tab')" title="diárias apontadas na obra × diárias da proposta"><div class="sub" style="font-size:11px;letter-spacing:.06em">DIÁRIAS DA EQUIPE</div><div style="font-size:26px;font-weight:800;color:${dCor}">${n1(c.diasFeitos)} <span style="font-size:15px;font-weight:600" class="sub">de ${n1(c.diasVend)} vendidas</span></div><div class="sub" style="font-size:12px">${c.diasAcima>0?`<span style="color:#dc3545">+${n1(c.diasAcima)} diária(s) além da proposta</span>`:c.diasVend>c.diasFeitos?`faltam ${n1(r2(c.diasVend-c.diasFeitos))} para o vendido`:'exatamente o vendido'}</div>${barDias()}</div>
  </div>
  <div class="sub mt-2" style="font-size:12.5px">Margem projetada ${c.fim==null?'—':brl(c.fim)} = margem vendida ${brl(c.margemVenda)} − despesas da obra ${brl(c.d.despTotal)}${c.d.acima>0.005?` − o que já passou das linhas da proposta ${brl(c.d.acima)} (ex.: diárias além das vendidas)`:''} · mínimo da regra ${pc1(c.minimo)} (depois do desconto de negociação) — a linha tracejada.</div>
  ${pendTxt}</div>`;
};


/* a lista de Obras: "Lucro projetado (hoje)" = o mesmo número da página da obra (antes: FN.obra, que nas obras reais
   da base devolve nada — a coluna ficava R$ 0,00 — e no treino dava R$ 14.944,20 contra R$ 14.021,69 da página) */
const parse=t=>{const m=/(−|-)?\s*R\$\s*([\d.]+,\d{2})/.exec(String(t||'').replace(/<[^>]+>/g,''));return m?(m[1]?-1:1)*+m[2].replace(/\./g,'').replace(',','.'):null};
const colsDe=row=>{const out=[];const re=/<t[dh]\b([^>]*)>([\s\S]*?)<\/t[dh]>/g;let m;while((m=re.exec(row))){const cs=+((/colspan="(\d+)"/.exec(m[1])||[,1])[1]);out.push({i:m.index,len:m[0].length,cs,html:m[0],txt:m[2]})}return out};
V.lista=function(h){
  try{
    const th=/<thead>([\s\S]*?)<\/thead>/.exec(h);if(!th)return h;const H=colsDe(th[1]);let col=-1,k=0;
    H.forEach(c=>{if(col<0&&/Lucro projetado/i.test(c.txt))col=k;k+=c.cs});if(col<0)return h;
    let tot=0,mudou=false;
    h=h.replace(/<tr\b[^>]*onclick="location\.hash='#\/fobras\/([^']+)'"[^>]*>[\s\S]*?<\/tr>/g,(row,id)=>{
      const c=V.calc(id);const C=colsDe(row);let kk=0,j=-1;for(let q=0;q<C.length;q++){if(kk===col){j=q;break}kk+=C[q].cs}
      if(j<0)return row;const old=parse(C[j].txt);
      if(!c||c.fim==null||!(c.d.tudoComLista||c.d.v347)){tot+=old||0;return row}
      tot+=c.fim;mudou=true;
      const cor=c.mgProj!=null&&c.mgProj<c.minimo-0.0005?'color:#dc3545;':'';
      const cell=C[j].html.replace(/>[\s\S]*<\/t([dh])>$/,`><span style="${cor}" title="margem projetada ${pc1(c.mgProj)} · ${n1(c.diasFeitos)} de ${n1(c.diasVend)} diárias${c.pendTot?' · '+brl(c.pendTot)+' à espera de aprovação':''}">${brl(c.fim)}</span><div class="sub" style="font-size:11px">${pc1(c.mgProj)}${c.diasAcima>0?' · +'+n1(c.diasAcima)+' diária(s)':''}</div></t$1>`);
      return row.slice(0,C[j].i)+cell+row.slice(C[j].i+C[j].len)});
    if(mudou){h=h.replace(/(<tfoot>[\s\S]*?<tr[^>]*>)([\s\S]*?)(<\/tr>)/,(m,a,body,z)=>{const C=colsDe(body);let kk=0;for(let q=0;q<C.length;q++){if(kk===col){const cell=C[q].html.replace(/>[\s\S]*<\/t([dh])>$/,`>${brl(r2(tot))}</t$1>`);return a+body.slice(0,C[q].i)+cell+body.slice(C[q].i+C[q].len)+z}kk+=C[q].cs}return m})}
  }catch(e){}
  return h};

/* a página da obra (#/fobras/<id>): o cartão logo abaixo dos três números + as duas frases reescritas */
let MEU=null;   /* identidade, não marca: as outras camadas copiam as marcas (Object.keys) quando embrulham por cima */
const instala=()=>{
  if(typeof SCREENS.fobras!=='function'||SCREENS.fobras===MEU)return SCREENS.fobras===MEU;
  const _f=SCREENS.fobras;
  const g=function(arg){let h=_f.apply(this,arguments);if(typeof h!=='string')return h;if(!arg)return V.lista(h);
    try{const oid=String(arg).split('?')[0];const c=V.calc(oid);if(!c)return h;
      if(h.indexOf('id="v347"')>=0)return h;          /* v347: a página da obra é outra — sem o cartão e sem as frases reescritas */
      if(h.indexOf('id="v345_margem"')>=0)return h;   /* já posto por uma cópia de baixo */
      const card=V.cartao(oid);
      const i1=h.indexOf('<div id="v276_obra">');const i2=h.indexOf('<div class="card p-3 mb-3" id="v923_tab"');const j=i1>=0?i1:i2;
      if(card&&j>=0)h=h.slice(0,j)+card+h.slice(j);
      h=h.replace(/Margem com os custos reais (R\$ [\d.,]+|−R\$ [\d.,]+)/,'Vendido − linhas da proposta já gastas = $1 (ainda não é margem: equipamento, impostos e RT entram quando acontecem)');
      const dz=T(()=>V916.diarias(c.d.o),{v:0});
      if(dz.v>0.005)h=h.replace(/Pago (R\$ [\d.,]+) = o “Gasto até agora” <span class="neg">≠ (R\$ [\d.,]+)<\/span>/,(m,pago,gasto)=>{const ok=Math.abs((+c.d.din.pago||0)+dz.v-(+c.d.gasto||0))<0.01;return `Gasto ${gasto} = pago $1 + ${brl(dz.v)} de diárias da equipe (custo da mão de obra; o salário é pago pela Folha, não por esta obra) ${ok?'<span class="pos">✓</span>':'<span class="neg">≠</span>'}`.replace('$1',pago)});
    }catch(e){}
    return h};
  Object.keys(_f).forEach(k=>{try{g[k]=_f[k]}catch(e){}});g.__v345=1;SCREENS.fobras=g;MEU=SCREENS.fobras;   /* o v276 guarda um getter que embrulha o que for posto: o que fica é o embrulho dele */
  try{if(window.FPV&&FPV.__vivos&&FPV.__vivos['SCREENS.fobras']===_f){FPV.__vivos['SCREENS.fobras']=g}}catch(e){}
  return true;
};
instala();
/* outras camadas reembrulham SCREENS.fobras depois (o v923 aos 6 s, a troca para o treino…) — fica sempre por cima */
setInterval(()=>{try{if(SCREENS.fobras&&SCREENS.fobras!==MEU)instala()}catch(e){}},1500);
})();
