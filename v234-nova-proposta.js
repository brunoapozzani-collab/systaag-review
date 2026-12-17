/* =====================================================================================================
   v234 · NOVA PROPOSTA — a tela nova de proposta dentro do SYSTAAG (Bruno, 25/11/2026)
   Rascunho aprovado: claude.ai/artifact/DNf65pDSGqXM8aydKVTuuD (fluxo e desenho). Regras do Bruno no BRIEF de 25/11.
   Como foi feita (para os números serem os de hoje e baterem com o Excel):
     · NENHUM motor novo: todo número vem de M.resumo / M.equip / M.serv / M.dias / calcXlHtml (o mesmo do editor de hoje,
       conferido com a calculadora SERVIÇOS do Excel: 36,68 diárias, colunas 34,37);
     · NENHUMA escrita nova: toda mudança passa pelas ações A.* que o editor de hoje já usa (mesmos registros, mesmo formato,
       mesma fila para a nuvem). As poucas ações novas (A.npUsarKit, A.npTrocarLinha, A.npOpcao) montam o mesmo formato que
       A.addBloco + A.addLinha montam;
     · kits = os 52 kits da Base (S.db.kits), pelo ID do produto — preço e custo de cada linha vêm do catálogo (Base › Produtos);
     · produtos filtrados pela Categoria comercial (v233); Focal vende qualquer produto do catálogo;
     · diárias: a Contagem da obra só sugere; o que a pessoa digita em cada sistema é o que vale;
     · proposta vendida abre e edita: troca de produto = substituição com preço mantido (A.rtSubst, regra de 12/11: o cliente
       paga o contratado, a diferença de custo vai para a margem, a linha original fica à vista como trocada); item a mais = Ret/Troc;
     · propostas salvas são lidas como estão — sem migração.
     · v234c (26/11/2026): mão de obra igual ao Excel — cada linha de diária = diárias × valor + a miscelânea DAQUELA linha
       (coluna M "Miscelâneas a distribuir"). A miscelânea é uma avulsa com fase; o motor de preço não mudou.
   Tela: #/editor/<id> (desde 26/11/2026 a tela nova É o editor de proposta, para todos — Bruno). #/np/<id> leva para lá.
   O editor antigo fica no código, sem caminho na interface, em window.__editorClassico (volta: SCREENS.editor=__editorClassico).
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v234)return;window.__v234=true;
if(typeof S==='undefined'||!S.db||typeof SCREENS!=='object')return;
const NP=window.NP={};
const T=(f,d)=>{try{const v=f();return v==null?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=v=>E(JSON.stringify(v));                       /* valor JS seguro dentro de atributo onclick="" */
const N0=v=>Math.round(+v||0).toLocaleString('pt-BR');
const RS=v=>(v<-0.5?'−':'')+'R$ '+N0(Math.abs(+v||0));
const N2=v=>(Math.round((+v||0)*100)/100).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:2});
const PC=v=>(Math.round((+v||0)*1000)/10).toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+'%';
const nz=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const login=()=>T(()=>me().login,'')||'';
NP.pode=()=>true;
const veTudo=()=>T(()=>window.V182.veTudo(),true);   /* v182: quadro financeiro completo, Raio-X e Fechamento só Gestão/Diretoria/TI/Financeiro */
NP.veTudo=veTudo;
const prod=id=>T(()=>get('produtos',id),null);
const prop=id=>T(()=>get('propostas',id),null);
const vendida=p=>!!p&&(['vendida','em_obra','concluida'].includes(p.estado)||!!p.vendida_em);
const FECHADA=p=>!!p&&['perdida','cancelada'].includes(p.estado);
const rer=()=>{try{render()}catch(e){try{renderMain()}catch(_){}}};
const UI=S.np=S.np||{passo:{},aberto:{},busca:{},fam:null,cmp:null};

/* ───── tipos (os 7 do SYSTAAG + Focal + Pós-venda) e os passos de cada um — rascunho aprovado ───── */
const FRENTES={TAAG:'#2563EB','Acústica':'#f27d26',Focal:'#0f172a','Pós-venda':'#16a34a'};
const TIPOS={
 sistema:{frente:'TAAG',ic:'🏠',nome:'Sistema completo',s:'Projeto incluso (2 por 1) + cabeamento + equipamentos + serviços',passos:['cad','sis','plan','val','pag','arq','mais']},
 projeto:{frente:'TAAG',ic:'📐',nome:'Proposta de projeto',s:'Só o projeto: análise técnica e desenho — preço do Projetos',passos:['cad','esc','plan','val','pag','arq','mais']},
 projeto_cabeamento:{frente:'TAAG',ic:'🧵',nome:'Projeto + cabeamento',s:'Projeto e a infraestrutura de cabos, sem equipamentos',passos:['cad','cab','plan','val','pag','arq','mais']},
 cabeamento:{frente:'TAAG',ic:'🔌',nome:'Cabeamento',s:'Projeto incluso + cabos + diárias de infraestrutura',passos:['cad','cab','plan','val','pag','arq','mais']},
 upgrade:{frente:'TAAG',ic:'⬆️',nome:'Upgrade',s:'Troca ou melhora de sistema em obra já entregue',passos:['cad','sis','plan','val','pag','arq','mais']},
 adicional:{frente:'TAAG',ic:'➕',nome:'Proposta adicional',s:'Algo a mais numa obra em andamento',passos:['cad','sis','plan','val','pag','arq','mais']},
 acustica:{frente:'Acústica',ic:'🎚️',nome:'Acústica',s:'Tratamento acústico orçado no Acoustaag',passos:['cad','acu','plan','val','pag','arq','mais']},
 focal:{frente:'Focal',ic:'🛍️',nome:'Venda Focal (loja)',s:'Qualquer produto do catálogo, sem instalação: entrega ou retirada',passos:['cad','foc','val','pag','arq','mais']},
 posvenda:{frente:'Pós-venda',ic:'🛠️',nome:'Atendimento / Pós-venda',s:'Visita técnica, manutenção ou peça para obra entregue',passos:['cad','pv','val','pag','arq','mais']},
};
const PASSOS={mais:{t:'Mais',s:'Detalhes, documentos, Raio-X'},cad:{t:'Cadastro',s:'Tipo, cliente, obra e parceiro'},sis:{t:'Sistemas',s:'Kits, produtos e diárias'},esc:{t:'Escopo do projeto',s:'O que o Projetos vai desenhar'},
 cab:{t:'Cabeamento',s:'Cabos, pontos e diárias de infra'},acu:{t:'Ambiente acústico',s:'Orçamento do Acoustaag'},foc:{t:'Produtos',s:'Itens, quantidades e entrega'},
 pv:{t:'Atendimento',s:'Visitas, peças e garantia'},plan:{t:'Projeto',s:'Onde cada coisa fica'},val:{t:'Valores e margem',s:'Preço final e o que sobra'},
 pag:{t:'Pagamento e NF',s:'Como paga e quem fatura'},arq:{t:'Arquivos gerados',s:'Conferir e gerar documentos'}};
NP.TIPOS=TIPOS;
const tipoDe=p=>{if(!p)return 'sistema';if(p.linha==='posvenda')return 'posvenda';if(p.linha==='focal')return 'focal';if(p.linha==='acustica'||p.tipo==='acustica')return 'acustica';
 if(p.produto==='projeto'||p.tipo==='projeto')return 'projeto';if(TIPOS[p.tipo])return p.tipo;return 'sistema'};
NP.tipoDe=tipoDe;

/* ───── famílias de kit = grupos dos kits da Base ───── */
const FAMILIAS=[
 {id:'ht',nome:'Home Theater / Cinema',ic:'🎬',re:/home (theater|cinema)|extensor de av/i},
 {id:'som',nome:'Som ambiente',ic:'🔊',re:/som ambiente/i},
 {id:'ilum',nome:'Iluminação',ic:'💡',re:/ilumina/i},
 {id:'rede',nome:'Rede e Wi-Fi',ic:'📶',re:/^rede/i},
 {id:'cam',nome:'Câmeras',ic:'📷',re:/c[aâ]mera/i},
 {id:'ac',nome:'Ar-condicionado',ic:'❄️',re:/controle ac|ar.condicionado/i},
 {id:'rack',nome:'Gerenciamento do rack',ic:'🗄️',re:/gerenciamento|r[eé]gua/i},
];
const kits=()=>(S.db.kits||[]).filter(k=>k&&!k._apagado);
const famDoKit=k=>(FAMILIAS.find(f=>f.re.test(k.grupo||''))||{id:'outros'}).id;
/* valor de um kit = soma das linhas pelo catálogo de hoje (o mesmo que A.addLinha grava) */
const kitValor=k=>{let v=0,falta=[];(k.itens||[]).forEach(i=>{const pr=prod(i.produto_id);if(!pr){falta.push(i.nome||i.produto_id);return}v+=(+i.qtd||0)*(+pr.preco||0)});return {v,falta}};
NP.kitValor=kitValor;NP.FAMILIAS=FAMILIAS;NP.famDoKit=famDoKit;NP.kits=kits;

/* ───── ações novas (mesmo formato do editor de hoje; nada além de blocos/linhas) ───── */
const travaVendida=(p,o)=>{if(vendida(p))throw new RuleError('Proposta vendida: '+(o||'a composição muda por substituição (preço mantido) ou Ret/Troc.'))};
/* ───── miscelânea POR LINHA DE DIÁRIA (Bruno, 26/11/2026 — caso Giovana Bartelle #13459) ─────
   No Excel cada linha de diária = diárias × valor da diária + "Miscelâneas a distribuir" (coluna M) DAQUELA linha.
   Aqui ela é uma linha de serviço avulsa marcada com a fase (fase:'projeto'|'estrutural'|'instalacao'|'programacao'):
   o motor (M.serv / blocoEfetivo) já soma todas as avulsas em misc_serv, então totais, margem e documentos não mudam de regra.
   Avulsas antigas sem fase continuam valendo e aparecem como "outras miscelâneas de serviço". */
const nzF=t=>String(t||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toLowerCase();
const faseDe=x=>{if(!x||x.tipo!=='avulso')return null;if(x.fase&&DISC.includes(x.fase))return x.fase;
 const m=/na linha (projeto|estrutural|instalacao|programacao)\b/.exec(nzF(x.nome));return m?m[1]:null};
const miscFase=(b,k)=>(b.serv_linhas||[]).filter(x=>faseDe(x)===k).reduce((a,x)=>a+(+x.valor||0),0);
const valDia=(p,k)=>{const fr=((p&&p.rates_frozen)||{})[k];return +(fr&&fr.venda!=null?fr.venda:RATE[k].venda)||0};
const numBR=v=>{const t=String(v==null?'':v).trim().replace(/^R\$\s*/,'').replace(/\s/g,'');if(!t)return 0;
 if(t.includes(','))return +t.replace(/\./g,'').replace(',','.');      /* 23.000,50 */
 if(/^-?\d{1,3}(\.\d{3})+$/.test(t))return +t.replace(/\./g,'');     /* 23.000 = vinte e três mil */
 return +t};
const NBR2=v=>{const x=Math.round((+v||0)*100)/100;return x.toLocaleString('pt-BR',{minimumFractionDigits:x%1?2:0,maximumFractionDigits:2})};
NP.faseDe=faseDe;NP.miscFase=miscFase;
/* preços do Excel guardados sem arredondar (13263.15789…) aparecem com 2 casas nos campos numéricos do editor clássico (etapa Mais); o valor salvo não muda */
(function(){let q=0;const fix=()=>{q=0;document.querySelectorAll('.np input[type=number]').forEach(i=>{if(i===document.activeElement)return;const v=i.value;if(/\.\d{3,}$/.test(v)){i.value=String(Math.round(+v*100)/100)}})};
 try{new MutationObserver(()=>{if(!q)q=requestAnimationFrame(fix)}).observe(document.body,{childList:true,subtree:true})}catch(e){}})();
A.npMiscFase=function(pr,bid,k,v){
 const p=get('propostas',pr);if(!p)throw new RuleError('Proposta não encontrada.');travaVendida(p,'a mão de obra muda por Ret/Troc.');
 const b=blocosDe(p).find(x=>x.id===bid);if(!b)throw new RuleError('Sistema não encontrado.');
 if(!DISC.includes(k))throw new RuleError('Fase de diária inválida.');
 const val=Math.round(numBR(v)*100)/100;if(!isFinite(val)||val<0)throw new RuleError('Valor inválido — digite um valor em R$ (ex.: 23.000 ou 510,10).');
 b.serv_linhas=(b.serv_linhas||[]).filter(x=>faseDe(x)!==k);
 if(val>0)b.serv_linhas.push({id:uid('sl'),tipo:'avulso',fase:k,nome:'Miscelânea da linha '+RATE[k].lb,valor:val,origem:'misc da linha de diária (coluna M do Excel)'});
 T(()=>blocoEfetivo(b));put('propostas',p,'misc da linha '+RATE[k].lb+': R$ '+N2(val))};
A.npUsarKit=function(pr,kid,nome){
 const p=get('propostas',pr);if(!p)throw new RuleError('Proposta não encontrada.');travaVendida(p,'kit novo entra por Ret/Troc.');
 const k=kits().find(x=>x.id===kid);if(!k)throw new RuleError('Kit não encontrado na Base.');
 const falta=(k.itens||[]).filter(i=>!prod(i.produto_id));
 if(falta.length)throw new RuleError('Este kit tem '+falta.length+' produto(s) que não estão mais na Base ('+falta.map(i=>i.nome||i.produto_id).slice(0,3).join(', ')+'). Corrija o kit em Base › Kits.');
 const b={id:uid('b'),nome:String(nome||k.nome).trim()||k.nome,kit:k.grupo+' · '+k.nome,kit_id:k.id,itens:[],servicos:{}};
 (k.itens||[]).forEach(i=>{const x=prod(i.produto_id);b.itens.push({id:uid('ln'),produto_id:x.id,qtd:+i.qtd||1,preco_unit:x.preco,custo_unit:x.custo,misc:0,ocultar:false,numero_proposta:p.numero,preco:x.preco,do_kit:k.id})});
 blocosDe(p).push(b);syncItens(p);T(()=>blocoEfetivo(b));put('propostas',p,'kit '+k.nome);return b.id};
/* trocar o produto de UMA linha antes da venda: entra o preço e o custo do catálogo do produto novo */
A.npTrocarLinha=function(pr,lid,pid){
 const p=get('propostas',pr);travaVendida(p);const x=prod(pid);if(!x)throw new RuleError('Escolha o produto.');
 let ok=false;blocosDe(p).forEach(b=>b.itens.forEach(l=>{if(l.id===lid){l.produto_id=x.id;l.preco_unit=x.preco;l.preco=x.preco;l.custo_unit=x.custo;ok=true}}));
 if(!ok)throw new RuleError('Linha não encontrada.');syncItens(p);put('propostas',p,'linha trocada: '+x.nome.slice(0,40))};
/* nova opção: cópia da proposta (mesmo cadastro), marcada como opção do mesmo grupo */
A.npOpcao=function(pr){
 const p=get('propostas',pr);if(!p)throw new RuleError('Proposta não encontrada.');if(vendida(p))throw new RuleError('Proposta vendida não recebe opção nova.');
 const grupo=p.opcao_de||p.id;const irmas=grupoDe(p);const letra=String.fromCharCode(65+irmas.length);
 const id=A.duplicar(pr);const c=get('propostas',id);
 c.categoria=p.categoria||'Original';c.opcao_de=grupo;c.opcao=letra;c.opcoes=[letra];c.nome=String(p.nome||'').replace(/\s*\(cópia\)$/,'').replace(/\s*—\s*Opção [A-Z]$/,'')+' — Opção '+letra;
 if(p.negociacao_id)c.negociacao_id=p.negociacao_id;
 if(!p.opcao_de){const pp=get('propostas',grupo);if(pp&&!pp.opcao)pp.opcao='A'}
 put('propostas',c,'opção '+letra+' de '+p.numero);return id};
/* cadastro compartilhado entre as opções: muda numa, muda em todas */
const COMPART=['cliente_id','sigla','obra_id','consultores','distancia','porte','rt'];
A.npSetCad=function(pr,k,v){const p=get('propostas',pr);if(!p)return;if(!COMPART.includes(k))throw new RuleError('Campo fora do cadastro.');
 if(vendida(p)&&['cliente_id','obra_id'].includes(k))throw new RuleError('Venda feita: cliente e obra ficam como foram vendidos.');
 grupoDe(p).forEach(q=>{if(vendida(q)&&q!==p)return;A.setP(q.id,k,v)})};

/* opções do mesmo grupo: mesmo opcao_de, ou mesma negociação (propostas lidas do Excel, opção principal + alternativas) */
function grupoDe(p){if(!p)return [];const raiz=p.opcao_de||p.id;
 let g=S.db.propostas.filter(q=>q&&!q._apagado&&(q.id===raiz||q.opcao_de===raiz));
 if(p.negociacao_id&&p.env){const n=S.db.propostas.filter(q=>q&&!q._apagado&&q.negociacao_id===p.negociacao_id&&q.env&&!FECHADA(q));n.forEach(q=>{if(!g.includes(q))g.push(q)})}
 if(!g.includes(p))g.unshift(p);
 return g.sort((a,b)=>String(a.opcao||'').localeCompare(String(b.opcao||''))||String(a.numero).localeCompare(String(b.numero)))}
NP.grupoDe=grupoDe;
const letraDe=(p,i)=>{const m=String(p.numero||'').match(/[\s-]([A-Z])$/);if(m)return m[1];if(p.opcao_de&&p.opcao&&/^[A-Z]$/.test(p.opcao))return p.opcao;return String.fromCharCode(65+i)};

/* ───── números: só M.* ───── */
function numeros(p){const R=T(()=>M.resumo(p),null)||{tot:0,e:{venda:0,custo:0,misc:0},s:{venda:0,custo:0,dias:{}},margem:0,mg:0};
 const F=T(()=>faltaParaMargem(p),null);const alvo=R.alvo!=null?R.alvo:T(()=>margemAlvo(p)/100,0.3);
 const mo=R.tot?R.s.venda/R.tot:0;return {R,F,alvo,mo,neg:(+p.negociacao||0)/100}}
NP.numeros=numeros;

/* ───── CSS (escopo .np — não mexe no resto do sistema) ───── */
const CSS=`
.np{--ink:#0b1220;--mut:#64748b;--bd:#e2e8f0;--card:#fff;--acc:#2563EB;font-family:'Plus Jakarta Sans',system-ui,-apple-system,sans-serif;color:var(--ink)}
.np .np-crumbs{display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px}.np .np-crumbs span{background:#f1f5f9;border-radius:10px;padding:5px 11px;font-size:12.5px}
.np .np-hero{background:#0b0f19;color:#fff;border-radius:22px;padding:22px 24px 0;margin-bottom:14px}
.np .np-eb{font-size:11px;letter-spacing:.18em;color:#94a3b8;text-transform:uppercase}
.np .np-hero h1{font-size:28px;font-weight:700;margin:6px 0 8px;color:#fff}.np .np-hero h1 small{color:#94a3b8;font-weight:500}
.np .np-pills{display:flex;gap:6px;flex-wrap:wrap;align-items:center;font-size:12.5px;color:#cbd5e1}
.np .pill{border-radius:999px;padding:3px 10px;background:#1e293b;color:#e2e8f0;font-weight:600;font-size:12px}.np .pill.draft{background:#facc15;color:#422006}.np .pill.sold{background:#16a34a;color:#fff}
.np .np-opts{display:flex;gap:8px;align-items:flex-end;margin-top:16px;flex-wrap:wrap}
.np .opt{border:0;border-radius:14px 14px 0 0;padding:10px 16px;background:#1e293b;color:#cbd5e1;text-align:left;min-width:170px;cursor:pointer}
.np .opt b{display:block;font-size:14px;color:#fff}.np .opt span{font-size:12px}.np .opt.on{background:#fff;color:#0b1220}.np .opt.on b{color:#0b1220}
.np .opt.add{background:transparent;border:1px dashed #475569;min-width:auto}
.np .hbtn{border:1px solid #334155;background:#111827;color:#fff;border-radius:10px;padding:7px 13px;font-size:13px;font-weight:600;margin-bottom:8px;cursor:pointer}.np .hbtn.purple{background:#7c3aed;border-color:#7c3aed}
.np .sp{flex:1}
.np .np-steps{display:grid;gap:10px;margin-bottom:16px}
.np .step{display:flex;gap:10px;align-items:flex-start;background:#fff;border:1px solid var(--bd);border-radius:14px;padding:12px;text-align:left;cursor:pointer}
.np .step .n{width:26px;height:26px;border-radius:50%;border:1px solid #cbd5e1;display:flex;align-items:center;justify-content:center;font-size:12px;flex:none}
.np .step b{display:block;font-size:14px}.np .step span span{font-size:11.5px;color:var(--mut)}
.np .step.on{border-color:var(--acc);box-shadow:0 0 0 3px rgba(37,99,235,.12)}.np .step.on .n{background:var(--acc);color:#fff;border-color:var(--acc)}
.np .step.ok .n{background:#dcfce7;border-color:#22c55e;color:#15803d}
.np .np-grid{display:grid;grid-template-columns:minmax(0,1fr) 330px;gap:18px;align-items:start}
.np .np-grid>*{min-width:0}
.np .np-steps{overflow-x:auto;-webkit-overflow-scrolling:touch}
.np .ccard{overflow-x:auto}
.np .sys-h{flex-wrap:wrap}.np .sys-h>div{min-width:0}
.np input.form-control-sm[type=number]{width:118px!important;max-width:100%}
.np h2{font-size:22px;font-weight:700;margin:0 0 4px}.np .intro p{color:var(--mut);margin:0 0 14px;font-size:13.5px}
.np .ccard{background:var(--card);border:1px solid var(--bd);border-radius:16px;padding:16px;margin-bottom:14px}
.np .fams{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-bottom:16px}
.np .fam{background:#fff;border:1px solid var(--bd);border-radius:16px;padding:14px;cursor:pointer;text-align:left}.np .fam:hover{border-color:var(--acc)}
.np .fam .ic{font-size:22px}.np .fam b{display:block;margin-top:8px;font-size:14px}.np .fam span{font-size:12px;color:var(--mut)}
.np .sys{background:#fff;border:1px solid var(--bd);border-radius:16px;margin-bottom:10px}
.np .sys-h{display:flex;gap:12px;align-items:center;padding:14px 16px;cursor:pointer}.np .sys-h b{font-size:15px}.np .sys-h .sub2{font-size:12px;color:var(--mut)}
.np .sys-b{border-top:1px solid var(--bd);padding:12px 16px}
.np table.t{width:100%;border-collapse:collapse;font-size:12.5px}.np table.t th{font-size:10.5px;letter-spacing:.06em;color:var(--mut);text-transform:uppercase;font-weight:700;text-align:left;padding:6px 6px;border-bottom:1px solid var(--bd)}
.np table.t td{padding:6px;border-bottom:1px solid #f1f5f9;vertical-align:middle}.np table.t .r{text-align:right}.np .mono{font-family:'JetBrains Mono',ui-monospace,monospace}
.np input.in{width:76px;border:1px solid #cbd5e1;border-radius:8px;padding:3px 6px;font-size:12.5px;text-align:right}.np input.in.wide{width:100%;text-align:left}
.np select.in{border:1px solid #cbd5e1;border-radius:8px;padding:3px 6px;font-size:12.5px}
.np .sys,.np .sys-b,.np .ccard{min-width:0;max-width:100%}
.np .np-tw{width:100%;max-width:100%;overflow-x:auto;-webkit-overflow-scrolling:touch}
.np table.t td,.np table.t th{padding:6px 5px}
.np table.t td input.in{width:100%;min-width:46px;max-width:104px;box-sizing:border-box}
.np table.np-prod,.np table.np-dias{table-layout:fixed;width:100%;min-width:540px}
.np table.np-prod td:first-child{word-break:break-word}
.np table.np-prod th:nth-child(2){width:11%}.np table.np-prod th:nth-child(3){width:17%}.np table.np-prod th:nth-child(4){width:14%}.np table.np-prod th:nth-child(5){width:15%}.np table.np-prod th:nth-child(6){width:9%}
.np table.np-dias th:first-child{width:17%}.np table.np-dias th:last-child{width:15%}
.np table.t td input.in{max-width:none}
.np table.np-prod td.r.mono,.np table.np-prod th.r{white-space:nowrap}
.np table.np-prod tr.np-tot td{border-top:2px solid var(--bd);border-bottom:0;background:#f8fafc}
.np table.np-dias td:first-child{white-space:nowrap;padding-right:8px}
.np table.np-dias td.mono{white-space:nowrap}
.np textarea.np-end{width:100%;border:1px solid #cbd5e1;border-radius:8px;padding:5px 8px;font:inherit;font-size:13px;resize:vertical}
.np .chipc{display:inline-block;border-radius:999px;padding:1px 8px;font-size:10.5px;background:#eef2ff;color:#3730a3;font-weight:600}
.np .chipc.warn{background:#fef3c7;color:#92400e}.np .chipc.bad{background:#fee2e2;color:#991b1b}.np .chipc.ok{background:#dcfce7;color:#166534}
.np .lnk{border:0;background:none;color:var(--acc);font-weight:600;font-size:12px;cursor:pointer;padding:0}
.np .btn2{border:1px solid #cbd5e1;background:#fff;border-radius:10px;padding:6px 12px;font-size:12.5px;font-weight:600;cursor:pointer}.np .btn2.pri{background:var(--acc);border-color:var(--acc);color:#fff}
.np .btn2:disabled{opacity:.45;cursor:not-allowed}
.np .meter{position:sticky;top:var(--k306-top,72px)}/* v306: para logo abaixo da barra de cima e acompanha a rolagem (ver v306-kit-na-solucao.js) */
.np table.np-l2{border-collapse:collapse;width:100%;table-layout:fixed}.np table.np-l2 col.c-q{width:84px}.np table.np-l2 col.c-m{width:120px}.np table.np-l2 col.c-v{width:124px}.np table.np-l2 thead.np-sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0)}
.np table.np-l2 tbody td{padding:11px 8px;border-top:1px solid #f1f5f9;vertical-align:middle;overflow-wrap:anywhere}.np table.np-l2 td.np-q{padding-left:0}
.np .np-tile{background:#f1f5f9;color:#475569;border-radius:12px;text-align:center;padding:6px 2px;line-height:1.1;width:72px}.np .np-tile.pl{background:#ecfeff;color:#155e75}
.np .np-tile b{font-size:20px;display:block}.np .np-tile span{font-size:9px;letter-spacing:.04em;text-transform:uppercase;display:block;white-space:nowrap}
.np .np-tile input.in{width:56px;height:30px;text-align:center;font-weight:700;font-size:16px;padding:2px;background:#fff;border:1px solid #cbd5e1;border-radius:8px;margin:0 auto 2px;display:block}
.np .np-tile.pl input.in{background:#fff;border-color:#a5f3fc;color:#155e75}
.np td.np-p h4{margin:0;font-size:14px;font-weight:700;color:#0f172a}.np td.np-p .np-mod{font-size:12.5px;color:#334155;margin-top:2px}.np td.np-p em{font-style:normal;color:#64748b}.np td.np-p .np-desc{font-size:11.5px;color:#64748b;display:-webkit-box;-webkit-line-clamp:1;-webkit-box-orient:vertical;overflow:hidden}
.np td.np-p .np-det{display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px}.np .np-un{font-size:11.5px;color:#64748b;display:inline-flex;gap:4px;align-items:center;margin:0}
.np table.np-l2 tr.np-pick-tr td{border-top:0;padding:0 8px 12px 92px}@media(max-width:640px){.np table.np-l2 tr.np-pick-tr td{padding-left:0}.np table.np-l2 .np-pick>button:not(.lnk){flex-wrap:wrap}.np table.np-l2 .np-pick{max-width:calc(100vw - 140px)}}.np .np-pick{background:#f8fafc;border-radius:12px;padding:10px;display:grid;gap:6px;max-width:480px}.np .np-pick-t{font-size:12.5px;color:#0f172a;font-weight:600}.np .np-pick>button:not(.lnk){display:flex;justify-content:space-between;gap:10px;align-items:center;text-align:left;background:#fff;border:1px solid #e2e8f0;border-radius:8px;padding:8px 10px;font-size:13px;color:#0f172a;cursor:pointer}.np .np-pick>button:not(.lnk):hover{border-color:#2563eb}.np .np-pick em{font-style:normal;color:#64748b}.np .np-pick .lnk{justify-self:start;font-size:12.5px}
.np .np-fold-sis{background:#fff;border:1px solid #e2e8f0;border-radius:16px;padding:4px 16px;margin:0 0 14px}.np .np-fold-sis .np-fold{border-top:0}.np .np-fold-sis .np-fold-b{padding-bottom:12px}
.np table.np-l2 td .np-un input.in{width:92px;max-width:92px;flex:none;height:26px;font-size:12px;padding:2px 6px;text-align:right}
.np .np-esc{border:1.5px dashed #94a3b8;background:#fff;border-radius:9px;padding:6px 14px;font-weight:600;font-size:12.5px;color:#2563eb;margin-top:4px;cursor:pointer}.np .np-esc:hover{border-color:#2563eb}
.np .np-cap{font-size:9.5px;color:#64748b;text-transform:uppercase;letter-spacing:.06em}.np td.np-m input.in{width:96px;height:30px;text-align:right;font-size:12.5px}
.np td.np-v{font-weight:600;white-space:nowrap}.np table.np-l2 tfoot td{padding:10px 8px;border-top:1px solid #e2e8f0}
.np .np-fold{display:flex;gap:8px;align-items:center;width:100%;background:none;border:0;border-top:1px solid #f1f5f9;padding:11px 2px;text-align:left;font-size:13px;cursor:pointer;color:#0f172a}
.np .np-fold b{font-weight:600}.np .np-fold span{color:#64748b}.np .np-fold .r{margin-left:auto;color:#0f172a;white-space:nowrap}.np .np-fold:hover{background:#f8fafc}.np .np-fold-b{padding:4px 0 12px}
@media(max-width:640px){.np table.np-l2 col.c-q{width:66px}.np table.np-l2 col.c-m{width:84px}.np table.np-l2 col.c-v{width:92px}.np td.np-m input.in{width:72px}.np .np-tile{width:60px}.np .np-tile span{font-size:8px}.np td.np-v{font-size:12px}}
.np .np-filtros{display:flex;gap:8px;align-items:flex-end;flex-wrap:wrap}.np .np-filtros label{display:flex;flex-direction:column;gap:2px;margin:0;flex:0 1 190px;min-width:140px}
.np .np-filtros label span{font-size:10.5px;letter-spacing:.08em;text-transform:uppercase;color:#64748b;font-weight:700}
.np .np-filtros select.in{width:100%;height:34px;padding:4px 8px;font-size:13px;background:#fff}.np .np-filtros input.in.wide{flex:1 1 240px;width:auto;height:34px;min-width:200px}.np .mcard{background:#0b0f19;color:#e2e8f0;border-radius:18px;padding:16px}
.np .mcard .lbl{font-size:10.5px;letter-spacing:.14em;color:#94a3b8;text-transform:uppercase;margin-bottom:6px}
.np .mcard .big{font-size:24px;font-weight:700}.np .mrow{display:flex;justify-content:space-between;gap:8px;padding:7px 0;border-top:1px solid #1e293b;font-size:12.5px}
.np .mrow b{font-family:'JetBrains Mono',ui-monospace,monospace;color:#fff}.np .ok{color:#4ade80!important}.np .bad{color:#f87171!important}.np .warn{color:#fbbf24!important}
.np .gauge{height:10px;background:#1e293b;border-radius:99px;position:relative;margin:12px 0 18px}.np .gauge .fill{height:100%;border-radius:99px}
.np .gauge .mk{position:absolute;top:-4px;width:2px;height:18px;background:#fff}.np .gauge .mk span{position:absolute;top:18px;left:-24px;font-size:10px;color:#94a3b8;white-space:nowrap}
.np .mlight{background:#f8fafc;border:1px solid var(--bd);border-radius:14px;padding:12px;margin-top:10px;font-size:12px;color:#475569}
.np .navbar2{display:flex;justify-content:space-between;margin:18px 0 6px}
.np .tipos{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:10px}
.np .tipo{background:#fff;border:1px solid var(--bd);border-radius:14px;padding:12px;cursor:pointer;text-align:left}.np .tipo.on{border-color:var(--acc);box-shadow:0 0 0 3px rgba(37,99,235,.12)}
.np .tipo b{display:block;font-size:14px;margin-top:4px}.np .tipo span{font-size:12px;color:var(--mut)}
.np .frm{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:12px}.np .frm label{font-size:11.5px;color:var(--mut);font-weight:600;display:block;margin-bottom:3px}
.np .frm select,.np .frm input{width:100%;border:1px solid #cbd5e1;border-radius:10px;padding:7px 10px;font-size:13.5px;background:#fff}
.np .sold-line{background:#fff7ed}.np .swapped{text-decoration:line-through;color:#94a3b8}
.np .res{max-height:260px;overflow:auto;border:1px solid var(--bd);border-radius:10px;margin-top:6px}
.np .res div{display:flex;justify-content:space-between;gap:8px;padding:6px 10px;border-bottom:1px solid #f1f5f9;font-size:12.5px;cursor:pointer}.np .res div:hover{background:#eff6ff}
.np .cats{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}.np .cats button{border:1px solid #cbd5e1;background:#fff;border-radius:999px;padding:3px 10px;font-size:11.5px;cursor:pointer}.np .cats button.on{background:#0b1220;color:#fff;border-color:#0b1220}
.np .legacy{border:1px dashed #cbd5e1;border-radius:14px;padding:6px}
.np-ov{position:fixed;inset:0;background:rgba(15,23,42,.45);z-index:90;display:flex;align-items:center;justify-content:center}
.np-ov .box{background:#fff;border-radius:18px;padding:18px;width:min(920px,94vw);max-height:86vh;overflow:auto;font-family:'Plus Jakarta Sans',system-ui,sans-serif}
@media (max-width:640px){.np .np-steps{grid-template-columns:repeat(2,minmax(0,1fr))!important}}
@media (max-width:1100px){.np .np-grid{grid-template-columns:minmax(0,1fr)}.np .fams{grid-template-columns:repeat(2,1fr)}.np .tipos{grid-template-columns:1fr 1fr}}
`;
function css(){if(document.getElementById('np-css'))return;const s=document.createElement('style');s.id='np-css';s.textContent=CSS;document.head.appendChild(s)}

/* ───── modal ───── */
NP.fecha=()=>{const m=document.getElementById('np-ov');if(m)m.remove()};
function abreModal(html){NP.fecha();const d=document.createElement('div');d.id='np-ov';d.className='np-ov';d.innerHTML=`<div class="box np">${html}</div>`;d.onclick=e=>{if(e.target===d)NP.fecha()};document.body.appendChild(d)}
NP.modal=abreModal;

/* ───── navegação ───── */
NP.go=(pid,passo)=>{UI.passo[pid]=passo;rer();T(()=>window.scrollTo({top:0,behavior:'smooth'}))};
NP.abrir=id=>{location.hash='#/editor/'+id};
NP.toggle=k=>{UI.aberto[k]=!UI.aberto[k];rer()};
/* 17/12/2026 (Bruno): o "Detalhe do projeto" fechava sozinho a cada clique ou número digitado — a tela é redesenhada e a dobra nascia fechada.
   Agora a tela lembra se ela está aberta (sem redesenhar nada ao abrir/fechar). */
NP.guarda=(k,v)=>{UI.aberto[k]=!!v};
const passos=p=>TIPOS[tipoDe(p)].passos;
function passoAtual(p){const ps=passos(p);let s=UI.passo[p.id];if(!ps.includes(s))s=vendida(p)?(ps.includes('sis')?'sis':ps[1]||'cad'):'cad';return s}
function passoOk(p,s){const bl=T(()=>blocosDe(p),[]);const R=numeros(p).R;
 if(s==='cad')return !!(p.cliente_id||p.sigla||p.obra_id)&&!!(p.consultores&&p.consultores.length);
 if(['sis','cab','foc','acu'].includes(s))return bl.some(b=>b.itens&&b.itens.length);
 if(s==='esc')return +p.honorarios>0||bl.some(b=>+((b.servicos||{}).projeto)>0);
 if(s==='pv')return R.tot>0;
 if(s==='plan')return planta(p).length>0||T(()=>window.PLANTANP.plantaDe(p).itens.length>0,false);
 if(s==='val')return R.tot>0&&(numeros(p).F?numeros(p).F.ok:true);
 if(s==='pag')return !!(p.fechamento&&p.fechamento.forma);
 if(s==='brf')return T(()=>NPBRF.completo(p),false);/* v325 */
 return false}

/* ───── cabeçalho (hero + opções + passos) ───── */
function hero(p){const t=TIPOS[tipoDe(p)];const g=grupoDe(p);const o=p.obra_id?T(()=>get('obras',p.obra_id),null):null;
 const cli=T(()=>cliente(p.id),p.sigla||'');const est=vendida(p)?'<span class="pill sold">Vendida</span>':`<span class="pill draft">${E(T(()=>({rascunho:'Rascunho',enviada:'Enviada',alternativa:'Alternativa',em_prevendas:'Pré-vendas',revisao:'Revisão',aprovada_cliente:'Aprovada pelo cliente',perdida:'Perdida'})[p.estado],p.estado)||p.estado)}</span>`;
 const tabs=g.map((q,i)=>{const R=numeros(q).R;return `<button class="opt ${q.id===p.id?'on':''}" ${q.id===p.id?'disabled aria-current="page" title="Opção aberta agora"':`onclick="NP.abrir(${J(q.id)})"`}><b>Opção ${E(letraDe(q,i))} · #${E(q.numero)}</b><span>${RS(R.tot)}${q.estado==='alternativa'?' · alternativa':''}</span></button>`}).join('');
 return `<div class="np-crumbs"><span>Unidade: <b style="color:${FRENTES[t.frente]}">${E(t.frente)}</b></span><span>Obra: ${o?'<b>'+E(o.numero?'Obra '+o.numero:o.nome)+'</b>':'—'}</span><span><a href="#/propostas">← Propostas</a></span></div>
 <section class="np-hero"><div class="np-eb">Comercial · Proposta</div><h1>${E(cli)}${o?' — '+E(String(o.nome||'').split('—')[0].trim()):''} <small>#${E(p.numero)}</small></h1>
 <div class="np-pills"><span class="pill" style="background:${FRENTES[t.frente]};color:#fff">${E(t.frente)}</span><span class="pill">${t.ic} ${E(t.nome)}</span>${p.categoria?`<span class="pill">${E(p.categoria)}</span>`:''}${est}<span>${E((p.consultores||[]).join(', ')||'sem consultor')} · ${E(rtTexto(p))}</span></div>
 <div class="np-opts">${tabs}${vendida(p)?'':`<button class="opt add" onclick="const id=run(()=>A.npOpcao(${J(p.id)}),'Nova opção criada (mesmo cadastro)');if(id)NP.abrir(id)">+ Nova opção</button>`}<span class="sp"></span>
 <button class="hbtn" onclick="NP.cliente(${J(p.id)})">👁 Modo cliente</button>${g.length>1?`<button class="hbtn purple" style="margin-left:8px" onclick="NP.comparar(${J(p.id)})">⇄ Comparar opções</button>`:''}</div></section>`}
/* v240 (29/11/2026) — UMA RT SÓ. Bruno: o Cadastro dizia “PAULO · RT 15%” e o Pagamento e NF dizia “Comissão % 10” (um campo
   antigo, guardado na proposta com 10 de fábrica e editável). Toda tela da proposta lê agora a mesma função (rtVerdade — a RT
   que a margem usa e que o Financeiro paga); o quadro do Pagamento mostra quem recebe e o %, travados, iguais ao Cadastro. */
function rtNum(p){return +T(()=>typeof window.rtVerdade==='function'?window.rtVerdade(p):p.rt,p.rt)||0}
function rtQuem(p){let l=T(()=>window.RTF2?window.RTF2.lista(p):null,null)||[];if(!l.length)l=T(()=>(p.fin.indicadores||[]).map(x=>({pid:x.id||x.pid})),[]);if(!l.length)l=p.rt_rec||[];return l.map(r=>T(()=>(S.db.parceiros||[]).find(x=>x.id===r.pid).nome,'')).filter(Boolean)}
function rtTexto(p){const rec=rtQuem(p);return (rec.length?rec.join(', '):'sem parceiro')+' · RT '+N2(rtNum(p))+'%'}
/* 17/12/2026 (Bruno): com 8 passos o cartão encolhia até cortar o nome ("Cada", "Proje"); agora cada passo tem largura mínima legível
   e, quando a fileira não cabe, ela quebra em duas linhas em vez de espremer. */
function steps(p){const ps=passos(p),cur=passoAtual(p);return `<div class="np-steps" style="grid-template-columns:repeat(auto-fit,minmax(136px,1fr))">${ps.map((s,i)=>{const ok=s!==cur&&passoOk(p,s);return `<button class="step ${s===cur?'on':''} ${ok?'ok':''}" onclick="NP.go(${J(p.id)},'${s}')"><span class="n">${ok?'✓':i+1}</span><span><b>${PASSOS[s].t}</b><span>${PASSOS[s].s}</span></span></button>`}).join('')}</div>`}
function navbar(p){const ps=passos(p),i=ps.indexOf(passoAtual(p));return `<div class="navbar2">${i>0?`<button class="btn2" onclick="NP.go(${J(p.id)},'${ps[i-1]}')">← ${PASSOS[ps[i-1]].t}</button>`:'<span></span>'}${i<ps.length-1?`<button class="btn2 pri" onclick="NP.go(${J(p.id)},'${ps[i+1]}')">Próximo: ${PASSOS[ps[i+1]].t} →</button>`:''}</div>`}
const intro=(t,s)=>`<div class="intro"><h2>${t}</h2><p>${s}</p></div>`;

/* ───── termômetro (ao lado enquanto monta) — números do Resumo do Excel (M.resumo) ───── */
function meter(p){const {R,F,alvo,mo,neg}=numeros(p);const nec=F&&isFinite(F.X)?R.tot+F.X:R.tot;const max=Math.max(R.tot,nec,1)*1.12;const w=v=>Math.max(0,Math.min(100,v/max*100));
 const ok=F?F.ok:true;const cor=ok?'#22c55e':'#f59e0b';const alvoPct=+T(()=>S.db.params.serv_alvo_pct,20);
 const showMO=!['focal','acustica','projeto','posvenda'].includes(tipoDe(p));
 return `<aside class="meter"><div class="mcard"><div class="lbl">Margem e miscelâneas · #${E(p.numero)}</div>
 <div class="big ${ok?'ok':'warn'}">${ok?'No alvo ✓':'Faltam '+RS(F.X)}</div><div style="font-size:12px;color:#94a3b8">${ok?'a margem fecha com '+PC(neg)+' de negociação':'de miscelânea no preço para a margem de '+PC(alvo)+' (Resumo do Excel)'}</div>
 <div class="gauge"><div class="fill" style="width:${w(R.tot)}%;background:${cor}"></div>${!ok?`<div class="mk" style="left:${w(nec)}%"><span>necessário</span></div>`:''}</div>
 <div class="mrow"><span>Equipamentos</span><b>${RS(R.e.venda)}</b></div>
 ${showMO?`<div class="mrow"><span>Mão de obra (${N2(R.s.total||0)} diárias)</span><b>${RS(R.s.venda)}</b></div>`:''}
 ${(R.s.projeto_extra)?`<div class="mrow"><span>Projeto à parte</span><b>${RS(R.s.projeto_extra)}</b></div>`:''}
 <div class="mrow"><span>Miscelânea nas linhas</span><b>${RS(R.e.misc||0)}</b></div>
 ${+p.ajuste?`<div class="mrow"><span>Ajuste</span><b>${RS(p.ajuste)}</b></div>`:''}
 <div class="mrow" style="font-size:15px"><span style="color:#fff">Total</span><b>${RS(R.tot)}</b></div>
 ${showMO?`<div class="mrow"><span>Mão de obra ÷ equipamentos</span><b class="${R.e.venda&&R.s.venda/R.e.venda*100>=alvoPct-0.05?'ok':'warn'}">${PC(R.e.venda?R.s.venda/R.e.venda:0)} <span style="font-weight:400;color:#94a3b8">· alvo ${alvoPct}%</span></b></div>`:''}
 ${window.MF&&typeof MF.meter==='function'&&veTudo()?T(()=>MF.meter(p),''):`<div class="mrow"><span>Margem TAAG</span><b class="${R.mg>=alvo-1e-9?'ok':'bad'}">${R.mg==null?'—':PC(R.mg)} <span style="font-weight:400;color:#94a3b8">· alvo ${PC(alvo)}</span></b></div>`}
 ${vendida(p)?`<div class="mrow"><span>Cenário real (trocas)</span><b>${E(T(()=>PC(M.cenarioReal(p).t.mg),'—'))}</b></div>`:''}
 ${!ok&&!vendida(p)?`<button class="btn2" style="width:100%;margin-top:10px" onclick="run(()=>A.distribuirMisc(${J(p.id)}),'Miscelânea distribuída nas linhas (regra de hoje)')">Distribuir miscelânea nas linhas</button>`:''}
 </div><div class="mlight"><b>De onde vêm:</b> o mesmo motor do editor de hoje (Resumo do Excel): imposto ${N2(T(()=>S.db.regras.imp_equip,11.61))}% equip. · ${N2(T(()=>S.db.regras.imp_serv,17))}% m.o., RT sobre o preço sem impostos, custo da diária da aba Fabricante.</div></aside>`}

/* ───── 1. CADASTRO ───── */
function opcoesClientes(sel){return (S.db.clientes||[]).filter(c=>c&&!c._apagado&&!c.merged_into).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR')).map(c=>`<option value="${E(c.id)}"${c.id===sel?' selected':''}>${E(c.nome)}${c.sigla?' · '+E(c.sigla):''}</option>`).join('')}
function opcoesObras(cid,sel){return (S.db.obras||[]).filter(o=>o&&!o._apagado&&(!cid||o.cliente_id===cid)).map(o=>`<option value="${E(o.id)}"${o.id===sel?' selected':''}>${E(o.numero?'Obra '+o.numero+' · ':'')}${E(o.nome)}</option>`).join('')}
const consultoresLista=()=>{const s=new Set();(S.db.usuarios||[]).forEach(u=>{if(u&&u.ativo!==false&&/comercial|pr[eé].?vendas/i.test((u.grupos||[]).join(' ')+' '+(u.setor||'')))s.add(String(u.nome).split(' ')[0])});(S.db.propostas||[]).slice(-300).forEach(p=>(p.consultores||[]).forEach(c=>s.add(c)));return [...s].filter(Boolean).sort((a,b)=>a.localeCompare(b,'pt-BR'))};
function cadastroNovo(){const f=UI.nova=UI.nova||{tipo:'sistema',cons:[]};const t=TIPOS[f.tipo];
 const parc=(S.db.parceiros||[]).filter(x=>x&&!x.inativo&&!x._apagado).sort((a,b)=>String(a.nome).localeCompare(String(b.nome),'pt-BR'));
 const cons=consultoresLista();
 return intro('Cadastro','Tipo, cliente, obra e quem indicou. A RT vem do cadastro do parceiro (travada). O número é dado pelo sistema.')+
 `<div class="ccard"><div class="tipos">${Object.entries(TIPOS).map(([k,x])=>`<button class="tipo ${f.tipo===k?'on':''}" onclick="S.np.nova.tipo='${k}';NP.r()"><span style="font-size:20px">${x.ic}</span><b>${E(x.nome)}</b><span>${E(x.s)}</span><div style="margin-top:4px"><span class="chipc" style="background:${FRENTES[x.frente]};color:#fff">${E(x.frente)}</span></div></button>`).join('')}</div></div>
 ${f.tipo==='posvenda'?`<div class="ccard">Proposta de pós-venda nasce do atendimento (Pós-venda › Atendimentos → "virar proposta"), que já guarda a obra entregue, a garantia e as visitas. <a href="#/posatend">Abrir Pós-venda › Atendimentos</a>. As propostas de pós-venda já feitas abrem aqui normalmente.</div>`:
 `<div class="ccard"><div class="frm">
  <div><label>Cliente</label><select id="np_cli" onchange="S.np.nova.cli=this.value;S.np.nova.obra='';NP.r()"><option value="">— escolha —</option>${opcoesClientes(f.cli)}</select></div>
  <div><label>Obra</label><select id="np_obra" onchange="S.np.nova.obra=this.value"><option value="">— escolha —</option>${f.cli?opcoesObras(f.cli,f.obra):''}${f.tipo!=='adicional'?`<option value="__nova__"${f.obra==='__nova__'?' selected':''}>+ Nova obra (número automático)</option>`:''}${f.tipo==='focal'?`<option value="__balcao__"${f.obra==='__balcao__'?' selected':''}>Venda de balcão (sem obra)</option>`:''}</select></div>
  <div><label>Consultor(es) — até 2</label><div class="cats">${cons.map(c=>`<button class="${f.cons.includes(c)?'on':''}" onclick="const a=S.np.nova.cons;const i=a.indexOf(${J(c)});if(i>=0)a.splice(i,1);else if(a.length<2)a.push(${J(c)});NP.r()">${E(c)}</button>`).join('')}</div></div>
  <div><label>Quem indicou / recebe RT</label><select id="np_rt" onchange="S.np.nova.rt=this.value"><option value="">— ninguém —</option>${parc.map(x=>`<option value="${E(x.id)}"${x.id===f.rt?' selected':''}>${E(x.nome)}${+x.rt_pct?' · RT '+N2(x.rt_pct)+'%':''}</option>`).join('')}</select></div>
  <div><label>Nome (opcional)</label><input id="np_nome" placeholder="vazio = sigla — tipo" value="${E(f.nome||'')}" oninput="S.np.nova.nome=this.value"></div>
  <div style="display:flex;align-items:flex-end"><button class="btn2 pri" onclick="NP.criar()">Criar proposta ${E(t.ic)}</button></div>
 </div></div>`}`}
NP.r=rer;
NP.criar=function(){const f=UI.nova||{};const t=f.tipo||'sistema';
 const dados={cliente_id:f.cli||'',obra_id:f.obra||'',nome:f.nome||'',tipo:t==='focal'?'sistema':t,linha:t==='focal'?'focal':(t==='acustica'?'acustica':'taag'),consultores:(f.cons||[]).slice(),rt_pid:f.rt||''};
 const id=run(()=>A.novaPropostaTipo(dados),'Proposta criada');if(id){UI.nova=null;UI.passo[id]='sis';NP.abrir(id)}};
function cadastro(p){const o=p.obra_id?T(()=>get('obras',p.obra_id),null):null;const cid=p.cliente_id||(o&&o.cliente_id)||'';const g=grupoDe(p);const vd=vendida(p);
 const dist=Object.entries(T(()=>DIST_LB,{capital:'Capital'})).map(([k,l])=>`<option value="${__H(k)}"${(p.distancia||'capital')===k?' selected':''}>${E(l)}</option>`).join('');
 return intro('Cadastro',(g.length>1?'As '+g.length+' opções usam este cadastro: mudar aqui muda em todas. ':'')+'A RT vem do cadastro do parceiro e fica travada aqui (Fechamento › RT muda).')+
 `<div class="ccard"><div class="frm">
 <div><label>Tipo</label><input value="${E(TIPOS[tipoDe(p)].nome)}" disabled></div>
 <div><label>Cliente</label><select ${vd?'disabled':''} onchange="run(()=>A.npSetCad(${J(p.id)},'cliente_id',this.value),'Cliente')"><option value=""></option>${opcoesClientes(cid)}</select></div>
 <div><label>Obra</label><select ${vd?'disabled':''} onchange="run(()=>A.npSetCad(${J(p.id)},'obra_id',this.value),'Obra')"><option value=""></option>${opcoesObras(cid,p.obra_id)}</select></div>
 <div><label>Distância da obra (diárias ÷ (1 − %), como no Excel)</label><select onchange="run(()=>A.npSetCad(${J(p.id)},'distancia',this.value),'Distância')">${dist}</select></div>
 <div><label>Consultor(es) — até 2</label><div class="cats">${consultoresLista().map(c=>`<button class="${(p.consultores||[]).includes(c)?'on':''}" onclick="run(()=>A.toggleConsultor(${J(p.id)},${J(c)}),'Consultores')">${E(c)}</button>`).join('')}</div></div>
 ${o?`<div><label>Endereço da obra</label><textarea rows="2" class="np-end" placeholder="endereço da instalação" onchange="run(()=>A.setObra(${J(o.id)},'endereco',this.value),'Endereço da obra')">${E(o.endereco||'')}</textarea></div>`:''}
 <div><label>Parceiro e RT (do cadastro do parceiro)</label><input value="${E(rtTexto(p))}" disabled></div>
 </div></div>`}

/* ───── 2. SISTEMAS ───── */
const catCom=pr=>pr&&pr.categoria_comercial||'';
const linhaTot=l=>(+l.qtd||0)*(+l.preco_unit||0)+(+l.misc||0);
function sistemas(p,modo){const bl=T(()=>blocosDe(p),[]);const vd=vendida(p);const fam=UI.fam;
 const titulo=modo==='cab'?'Cabeamento':modo==='foc'?'Produtos':modo==='acu'?'Ambiente acústico':'Sistemas';
 const famHtml=modo==='sis'&&!vd?`<div class="fams">${FAMILIAS.map(f=>{const n=kits().filter(k=>famDoKit(k)===f.id).length;return `<button class="fam" onclick="NP.familia(${J(p.id)},'${f.id}')"><div class="ic">${f.ic}</div><b>${E(f.nome)}</b><span>${n} kit${n===1?'':'s'} na Base</span></button>`}).join('')}<button class="fam" onclick="document.getElementById('np-nb').focus()"><div class="ic">🧩</div><b>Produto por produto</b><span>sem kit: monta do catálogo</span></button></div>${novoAmbiente(p)}`:
  (!vd?novoAmbiente(p,modo==='foc'?'Novo grupo de produtos':modo==='cab'?'Novo trecho de cabeamento':'Novo ambiente'):'');
 const acu=modo==='acu'?acusticaCard(p):'';
 /* v310: com sistemas já na proposta, os sistemas vêm primeiro (como no rascunho) e “acrescentar sistema” fica numa dobra, embaixo */
 const dobraSis=modo==='sis'&&!vd&&bl.length>0&&!emTreino();const faixa=modo==='sis'?T(()=>window.KITSOL.faixa(p),''):'';
 return intro(titulo,vd?'Proposta vendida: o preço do cliente fica. Trocar um produto = substituição (o cliente paga o contratado, a diferença de custo vai para a margem e a linha original fica à vista como trocada). Item a mais = Ret/Troc.':
   modo==='foc'?'Venda Focal: qualquer produto do catálogo. Sem instalação.':faixa?'A planta já trouxe o quê e quantos. Você escolhe o produto de cada linha — ou começa por um kit e ajusta.':'Escolha o sistema, depois o kit. Troque modelos ou acrescente qualquer produto. Miscelânea por linha à vista. As diárias de cada sistema são digitadas; a Contagem da obra sugere.')
 +acu+faixa+(dobraSis?'':famHtml)+(vd?`<div style="margin-bottom:12px;display:flex;gap:8px;flex-wrap:wrap"><button class="btn2 pri" onclick="rtNovoDialog(${J(p.id)})">+ Item a mais / retirada (Ret/Troc)</button><a class="btn2" style="text-decoration:none" href="#/consolidado/${E(p.id)}">Versões do consolidado</a></div>`:'')+`<h3 style="font-size:16px;font-weight:700;margin:6px 0 10px">Nesta proposta · ${bl.length}</h3>`+bl.map(b=>blocoCard(p,b,modo)).join('')+(dobraSis?`<div class="np-fold-sis">${npDobra('as:'+p.id,'＋ Acrescentar sistema','home theater, som ambiente, iluminação… ou um ambiente novo','',famHtml,false)}</div>`:'')
 +(modo==='sis'||modo==='cab'?contagemCard(p):'')}
function blocoCard(p,b,modo){const vd=vendida(p);const k='b:'+b.id;const aberto=UI.aberto[k]!==false;
 const eq=(b.itens||[]).filter(l=>!l.substituto||true).reduce((a,l)=>a+linhaTot(l),0);const ef=T(()=>blocoEfetivo(b),b.servicos||{});
 const dias=DISC.reduce((a,x)=>a+(+ef[x]||0),0);const mo=DISC.reduce((a,x)=>a+(+ef[x]||0)*valDia(p,x),0)+(b.serv_linhas||[]).filter(x=>x.tipo==='avulso').reduce((a,x)=>a+(+x.valor||0),0);
 const fam=(b.kit&&FAMILIAS.find(f=>f.re.test(b.kit)))||FAMILIAS.find(f=>f.re.test(b.nome||''))||null;
 return `<div class="sys"><div class="sys-h" onclick="NP.toggle('${k}')"><span style="font-size:22px">${fam?fam.ic:'🧩'}</span><div style="flex:1"><b>${E(b.nome)}</b><div class="sub2">${T(()=>window.KITSOL.cabec(b),'')||((b.kit?E(b.kit)+' · ':'')+(b.itens||[]).length+' linha(s)')} · ${N2(dias)} diárias${b.ocultar?' · oculto para o cliente':''}</div></div>
 <div style="text-align:right"><b class="mono">${RS(eq+mo)}</b><div class="sub2">equip. ${RS(eq)} · m.o. ${RS(mo)}</div></div><span>${aberto?'▾':'›'}</span></div>
 ${aberto?`<div class="sys-b">${modo==='sis'?T(()=>window.KITSOL.topo(p,b,vd),''):''}${linhasTab(p,b,vd,modo)}${vd?'':(modo==='sis'?npDobra('ad:'+b.id,'＋ Acrescentar produto','receiver, amplificador, cabo… qualquer produto','',addProduto(p,b,modo),emTreino()||(()=>{const q=UI.busca[b.id];return !!(q&&(q.q||q.c||q.m))})()):addProduto(p,b,modo))}${modo==='foc'?'':(modo==='sis'?npDobra('mo:'+b.id,'Mão de obra',dias>0?N2(dias)+' diárias':'0 diárias · digitar ou usar a Contagem da obra',dias>0?'<span class="mono">'+RS(mo)+'</span>':'',diasTab(p,b,ef),emTreino()):diasTab(p,b,ef))}${modo==='sis'?T(()=>window.KITSOL.rodape(p,b),''):''}
 ${vd?'':`<div style="text-align:right;margin-top:8px"><button class="lnk" style="color:#dc2626" onclick="if(askConfirm('Remover ${E(b.nome).replace(/'/g,'')} da proposta?'))run(()=>A.rmBloco(${J(p.id)},${J(b.id)}),'Removido')">remover este ${modo==='foc'?'grupo':'sistema'}</button></div>`}</div>`:''}</div>`}
/* v310 (Bruno, 15/12/2026): as linhas EXATAMENTE como no rascunho que ele aprovou no chat — o quadradinho da quantidade ("da planta"),
   o tipo em cima e o produto embaixo, "Escolher produto" quando a linha da planta ainda não tem produto, a miscelânea e o total.
   Continua sendo a mesma tabela (.np-prod), com os mesmos campos e as mesmas ações — só o desenho mudou. */
const NQ=v=>(+v||0).toLocaleString('pt-BR',{maximumFractionDigits:2});
function linhasTab(p,b,vd,modo){const L=b.itens||[];if(!L.length)return '<div class="sub2" style="color:#64748b;font-size:12.5px;margin-bottom:8px">Nenhum produto ainda.</div>';
 const D=!vd&&T(()=>window.KITSOL.dobra(b),null);const ordem=D?D.pri.concat(D.ex):L;const abx=!!UI.aberto['kx:'+b.id];
 const nTipo={};L.forEach(l=>{if(l.planta_tipo)nTipo[l.planta_tipo]=(nTipo[l.planta_tipo]||0)+1});
 const rotulo=t=>T(()=>window.KITSOL.rot(t),t);const curto=x=>String(x&&x.nome||'').split(' — ')[0];
 return `<div class="np-tw fx2-wrapped"><table class="t np-prod np-l2 no-filter"><colgroup><col class="c-q"><col><col class="c-m"><col class="c-v"></colgroup><thead class="np-sr"><tr><th>Qtd</th><th>Produto</th><th class="r">Misc. da linha</th><th class="r">Total</th></tr></thead><tbody>${ordem.map(l=>{
  const pr=prod(l.produto_id);const sub=l.substituto?prod(l.substituto):null;const esc=!!D&&D.ex.includes(l)&&!abx;const pl=!!l.planta_tipo;const fixo=pl&&nTipo[l.planta_tipo]===1;
  const qtd=(vd||fixo)?`<b class="mono">${NQ(l.qtd)}</b>`:`<input class="in" type="number" min="0" step="1" aria-label="Quantidade" value="${E(l.qtd)}" onchange="run(()=>A.setLinha(${J(p.id)},${J(l.id)},'qtd',+this.value),'Quantidade')">`;
  const troca=vd?(sub||!pr?'':`<button class="lnk" onclick="rtSubstDialog(${J(p.id)},${J(l.id)})">trocar (preço mantido)</button>`):`<button class="lnk" onclick="NP.trocar(${J(p.id)},${J(l.id)})">trocar</button>`;
  const un=!pr?'':(vd?`<span class="np-un">un. <span class="mono">${RS(l.preco_unit)}</span></span>`:`<label class="np-un">un. <input class="in" aria-label="Preço unitário" value="${E(N2(l.preco_unit))}" onchange="run(()=>A.setLinha(${J(p.id)},${J(l.id)},'preco',this.value.replace(/\\./g,'')),'Preço unitário')"></label>`);
  const marca=pr?`${E(pr.marca||'')}${pr.apelido?' · '+E(pr.apelido):''}`:'';
  const chip=pr?(catCom(pr)?`<span class="chipc">${E(catCom(pr))}</span>`:'<span class="chipc warn">sem categoria</span>'):'';
  const corpo=pl
   ?`<h4>${E(rotulo(l.planta_tipo))}</h4>${pr?`<div class="np-mod"><span class="${sub?'swapped':''}" title="${E(pr.nome)}">${E(curto(pr))}</span> <em>${marca}</em> · ${troca}</div><div class="np-det">${chip}${un}</div>`
      :(vd?'<div class="np-mod"><em>sem produto</em></div>':`<button class="np-esc" data-np-escolher aria-expanded="${UI.aberto['es:'+l.id]?'true':'false'}" onclick="NP.escolher(${J(p.id)},${J(l.id)})">Escolher produto</button>`)}`
   :`<h4 class="${sub?'swapped':''}" title="${E(pr?pr.nome:'')}">${E(pr?curto(pr):(l.produto_id||'Produto'))}</h4>${pr&&pr.nome!==curto(pr)?`<div class="np-desc">${E(String(pr.nome).slice(curto(pr).length+3))}</div>`:''}<div class="np-mod"><em>${marca}</em>${marca&&troca?' · ':''}${troca}</div><div class="np-det">${chip}${T(()=>window.KITSOL.tag(l),'')}${un}</div>`;
  return `${D&&D.ex[0]===l?D.linha(abx):''}<tr class="${sub?'sold-line':''}${pl?' k306-pl-tr':''}"${esc?' style="display:none"':''}>
  <td class="np-q"><div class="np-tile${pl?' pl':''}"${fixo&&!vd?' title="A quantidade vem da planta — para mudar, mude a planta"':''}>${qtd}<span>${pl?'da planta':'qtd'}</span></div></td>
  <td class="np-p">${corpo}${sub?`<div style="font-size:11.5px;color:#9a3412">↳ atendido com <b>${E(sub.nome)}</b> — preço do cliente mantido</div>`:''}</td>
  <td class="r np-m"><div class="np-cap">misc.</div>${vd?`<span class="mono">${RS(l.misc||0)}</span>`:`<input class="in" aria-label="Miscelânea da linha" placeholder="R$ 0" value="${+l.misc?E(N2(l.misc)):''}" onchange="run(()=>A.setLinha(${J(p.id)},${J(l.id)},'misc',+String(this.value).replace(/\\./g,'').replace(',','.')||0),'Miscelânea da linha')">`}</td>
  <td class="r mono np-v">${pr?RS(linhaTot(l)):'—'}</td></tr>${pl&&!pr&&!vd&&UI.aberto['es:'+l.id]?`<tr class="np-pick-tr"${esc?' style="display:none"':''}><td colspan="4">${npPick(p,l)}</td></tr>`:''}`}).join('')}</tbody>${(()=>{const sem=L.reduce((a,l)=>a+(+l.qtd||0)*(+l.preco_unit||0),0),mi=L.reduce((a,l)=>a+(+l.misc||0),0);
  if(modo==='sis'&&!vd)return '';return `<tfoot><tr class="np-tot"><td colspan="2"><b>Total equipamentos</b> <span style="font-size:11px;color:#64748b">preço × qtd <span class="mono">${RS(sem)}</span> + miscelânea</span></td><td class="r mono">${RS(mi)}</td><td class="r mono"><b>${RS(sem+mi)}</b></td></tr></tfoot>`})()}</table></div>`}
/* "Escolher produto": os produtos do tipo da linha aparecem ali mesmo, na linha; "ver todos" abre a busca completa */
function npPick(p,l){const rs=T(()=>window.KITSOL.doTipo(l.planta_tipo),[])||[];const tp=rs.slice(0,6);
 return `<div class="np-pick" data-np-pick><div class="np-pick-t">Produtos para esta linha:</div>${tp.map(x=>`<button onclick="run(()=>A.npTrocarLinha(${J(p.id)},${J(l.id)},${J(x.id)}),'Produto escolhido')"><span>${E(String(x.nome||'').split(' — ')[0])} <em>${E(x.marca||'')}</em></span><span class="mono">${RS(x.preco)}</span></button>`).join('')}<button class="lnk" onclick="NP.trocar(${J(p.id)},${J(l.id)})">${tp.length?(rs.length>tp.length?'ver os '+rs.length+' · buscar outro produto…':'buscar outro produto…'):'buscar no catálogo…'}</button></div>`}
NP.escolher=function(pid,lid){const k='es:'+lid;const p=prop(pid);let l=null;T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(x=>{if(x.id===lid)l=x}));
 const rs=l?(T(()=>window.KITSOL.doTipo(l.planta_tipo),[])||[]):[];if(!rs.length&&!UI.aberto[k])return NP.trocar(pid,lid);UI.aberto[k]=!UI.aberto[k];rer()};
/* uma dobra: título à esquerda, resumo, valor e a setinha — abre e fecha no lugar */
function npDobra(key,titulo,resumo,dir,html,padrao){const ab=UI.aberto[key]!=null?!!UI.aberto[key]:!!padrao;
 return `<button class="np-fold" data-np-fold="${E(key)}" aria-expanded="${ab?'true':'false'}" onclick="NP.dobra(${J(key)},${ab?'false':'true'})"><b>${titulo}</b><span>${resumo}</span><span class="r">${dir} ${ab?'▾':'›'}</span></button>${ab?`<div class="np-fold-b">${html}</div>`:''}`}
NP.dobra=function(k,v){UI.aberto[k]=!!v;rer()};
const emTreino=()=>T(()=>!!GUIA.estado().on,false);
/* v306 (Bruno, 14/12/2026): no lugar da fileira de bolhas, DUAS LISTAS — Solução (as mesmas categorias comerciais) e Marca — que
   filtram a busca. A lista de marcas mostra só as marcas que têm produto na solução escolhida. */
const semMarca='(sem marca)';const marcaDe=x=>String(x&&x.marca||'').trim()||semMarca;
function marcasDe(c){const m=new Map();(S.db.produtos||[]).forEach(x=>{if(!vendavel(x)||(c&&catCom(x)!==c))return;const k=marcaDe(x);m.set(k,(m.get(k)||0)+1)});
 return [...m.keys()].sort((a,b)=>(a===semMarca)-(b===semMarca)||a.localeCompare(b,'pt-BR',{sensitivity:'base'}))}
NP.marcasDe=marcasDe;
function filtroDe(k,modo){const q=UI.busca[k]=UI.busca[k]||{q:'',c:'',m:''};if(q.m==null)q.m='';if(modo==='cab'&&!q._pre){q._pre=1;if(!q.c&&!q.q)q.c='Cabos e infraestrutura'}return q}
function achar(q){let rs=q.q||q.c||q.m?catalogo(q.q,q.c,q.m).slice(0,40):[];let fora='';
 if(!rs.length&&q.q&&(q.c||q.m)){rs=catalogo(q.q,'','').slice(0,40);if(rs.length)fora=[q.c,q.m].filter(Boolean).join(' · ')}return {rs,fora}}
function addProduto(p,b,modo){const k=b.id;const q=filtroDe(k,modo);const cats=T(()=>V233CAT.comerciais(),[]);const ms=marcasDe(q.c);if(q.m&&!ms.includes(q.m))q.m='';
 const {rs,fora}=achar(q);
 return `<div class="np-add" style="margin-top:10px"><div class="np-filtros">
 <label><span>Solução</span><select class="in" data-np-f="c" onchange="NP.busca(${J(k)},'c',this.value)"><option value="">Todas</option>${cats.map(c=>`<option value="${E(c)}"${q.c===c?' selected':''}>${E(c)}</option>`).join('')}</select></label>
 <label><span>Marca</span><select class="in" data-np-f="m" onchange="NP.busca(${J(k)},'m',this.value)"><option value="">Todas</option>${ms.map(m=>`<option value="${E(m)}"${q.m===m?' selected':''}>${E(m)}</option>`).join('')}</select></label>
 <input class="in wide" placeholder="+ acrescentar produto: buscar por nome, marca ou modelo…" value="${E(q.q)}" oninput="NP.busca(${J(k)},'q',this.value,true)"></div>
 <div id="np-res-${E(k)}">${resultados(p,b,rs,q.q||q.c||q.m,fora)}</div></div>`}
/* v239 (29/11/2026): com uma categoria marcada, a busca só olhava dentro dela e dizia “nenhum produto” mesmo quando o produto
   existia noutra categoria (Bruno digitou THEVA N2 com “Som ambiente” marcada). Agora, se a categoria marcada não tem o que foi
   digitado, a lista mostra o que há nas outras categorias, dizendo de onde vem. (v306: vale também para a Marca escolhida.) */
function resultados(p,b,rs,ativo,fora){if(!ativo)return '';if(!rs.length)return '<div class="res"><div>nenhum produto</div></div>';
 return `<div class="res">${fora?`<div style="cursor:default;background:#fff7ed;color:#9a3412;font-size:12.5px">Nada em “${E(fora)}” com esse texto — estes são de fora desse filtro:</div>`:''}${rs.map(x=>`<div onclick="run(()=>A.addLinha(${J(p.id)},${J(b.id)},${J(x.id)},1),'Produto acrescentado')"><span><b>${E(x.nome)}</b> <span style="color:#64748b">${E(x.marca||'')}</span> ${catCom(x)?`<span class="chipc">${E(catCom(x))}</span>`:''}${x.status&&String(x.status).toUpperCase()!=='OK'?` <span class="chipc warn" title="status na Tabela de preços">${E(x.status)}</span>`:''}</span><span class="mono">${RS(x.preco)}</span></div>`).join('')}</div>`}
/* catálogo: produtos da Base que se vendem (sem os 16 de demonstração p1–p16, sem diárias/visitas, sem inativos).
   26/11: os produtos _TF (LUTRON_TF, SAVANT_TF…) são linhas reais da Tabela de preços e voltam à busca; status ≠ OK aparece marcado. */
const DEMO=/^p([1-9]|1[0-6])$/;
function vendavel(x){return x&&!x.inativo&&!x._apagado&&!x.merged_into&&!DEMO.test(x.id)&&catCom(x)!=='Serviços (não é produto)'&&!/^di[aá]ria|^visita/i.test(String(x.nome||''))}
/* busca por palavras: "300 icw6" acha "300-ICW6" (pontuação vira espaço; toda palavra digitada tem de aparecer) */
const palavras=t=>nz(t).replace(/[^a-z0-9]+/g,' ').trim();
function catalogo(q,c,m){const qs=palavras(q).split(' ').filter(Boolean);return (S.db.produtos||[]).filter(x=>{if(!vendavel(x)||(c&&catCom(x)!==c)||(m&&marcaDe(x)!==m))return false;if(!qs.length)return true;const h=' '+palavras(x.nome+' '+(x.marca||'')+' '+(x.apelido||'')+' '+x.id)+' ';const hj=h.replace(/ /g,'');return qs.every(w=>h.includes(w)||hj.includes(w))}).sort((a,b)=>((String(a.status||'OK').toUpperCase()==='OK'?0:1)-(String(b.status||'OK').toUpperCase()==='OK'?0:1))||String(a.marca+a.nome).localeCompare(String(b.marca+b.nome),'pt-BR'))}
NP.catalogo=catalogo;
NP.busca=function(k,campo,v,soLista){const q=UI.busca[k]=UI.busca[k]||{q:'',c:'',m:''};q[campo]=v;if(q.m==null)q.m='';
 if(campo==='c'&&q.m&&!marcasDe(q.c).includes(q.m))q.m='';
 if(soLista){const el=document.getElementById('np-res-'+k);const p=prop((location.hash.split('/')[2]||''));const b=p&&T(()=>blocosDe(p).find(x=>x.id===k),null);if(el&&p&&b){const {rs,fora}=achar(q);el.innerHTML=resultados(p,b,rs,q.q||q.c||q.m,fora);return}}rer()};
function diasTab(p,b,ef){const adj=b.servicos_adj||{};const vd=vendida(p);
 const outras=(b.serv_linhas||[]).filter(x=>x.tipo==='avulso'&&!faseDe(x));
 const base=k=>(+ef[k]||0)*valDia(p,k),mi=k=>miscFase(b,k),lin=k=>base(k)+mi(k);
 const soma=g=>DISC.reduce((a,k)=>a+g(k),0);
 const lbl=t=>`<td style="font-size:11.5px;color:#64748b;white-space:nowrap">${t}</td>`;
 return `<div style="margin-top:12px"><div style="font-size:10.5px;letter-spacing:.1em;color:#64748b;font-weight:700;text-transform:uppercase;margin-bottom:4px">Mão de obra — diárias × valor + miscelânea de cada linha (como no Excel)</div>
 <div class="np-tw"><table class="t np-dias"><thead><tr><th></th>${DISC.map(k=>`<th class="r">${E(RATE[k].lb)}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>
 <tr>${lbl('Diárias')}${DISC.map(k=>`<td class="r">${vd?N2(ef[k]):`<input class="in" value="${adj[k]!=null&&adj[k]!==''?E(N2(adj[k])):''}" placeholder="0" onchange="run(()=>A.setDias(${J(p.id)},${J(b.id)},'${k}',this.value),'Diárias')">`}</td>`).join('')}<td class="r mono">${N2(soma(k=>+ef[k]||0))}</td></tr>
 <tr style="color:#64748b">${lbl('× valor da diária')}${DISC.map(k=>`<td class="r mono" style="font-size:11.5px" title="${E(N2(ef[k]||0))} × R$ ${E(N2(valDia(p,k)))}">${RS(base(k))}</td>`).join('')}<td class="r mono" style="font-size:11.5px">${RS(soma(base))}</td></tr>
 <tr>${lbl('+ Miscelânea')}${DISC.map(k=>`<td class="r">${vd?`<span class="mono">${RS(mi(k))}</span>`:`<input class="in" value="${mi(k)?E(NBR2(mi(k))):''}" placeholder="R$ 0" onchange="run(()=>A.npMiscFase(${J(p.id)},${J(b.id)},'${k}',this.value),'Miscelânea da linha ${E(RATE[k].lb)}')">`}</td>`).join('')}<td class="r mono">${RS(soma(mi))}</td></tr>
 <tr style="font-weight:700">${lbl('<b style="color:#0f172a">= Linha</b>')}${DISC.map(k=>`<td class="r mono">${RS(lin(k))}</td>`).join('')}<td class="r mono">${RS(soma(lin))}</td></tr>
 </tbody></table></div>
 ${outras.length?`<table class="t" style="margin-top:6px"><tbody>${outras.map(x=>`<tr><td>Outra miscelânea de serviço (sem linha): ${E(x.nome)}</td><td class="r mono">${RS(x.valor)}</td><td class="r">${vd?'':`<button class="lnk" style="color:#dc2626" onclick="run(()=>A.rmServLinha(${J(p.id)},${J(b.id)},${J(x.id)}),'Removido')">remover</button>`}</td></tr>`).join('')}<tr style="font-weight:700"><td>Mão de obra do sistema</td><td class="r mono">${RS(soma(lin)+outras.reduce((a,x)=>a+(+x.valor||0),0))}</td><td></td></tr></tbody></table>`:''}
 ${vd?'':`<div style="margin-top:6px;display:flex;gap:6px;align-items:center;flex-wrap:wrap"><button class="btn2" onclick="run(()=>A.completarMiscBloco(${J(p.id)},${J(b.id)}),'Mão de obra completada até o alvo')">completar até ${E(T(()=>S.db.params.serv_alvo_pct,20))}% dos equip.</button></div>`}</div>`}
/* Contagem da obra: a calculadora SERVIÇOS do Excel (a mesma do editor de hoje) — só sugere */
/* abrir não grava: se a proposta ainda não tinha a calculadora, a calculadora vazia criada só para desenhar sai de novo */
const semCalc=c=>!c||(!Object.keys(c.cont||{}).length&&!Object.keys(c.forced||{}).length);
function contagemCard(p){const tinha=Object.prototype.hasOwnProperty.call(p,'calc_xl');const C=T(()=>calcXlHtml(p),null);if(!tinha&&semCalc(p.calc_xl))delete p.calc_xl;if(!C)return '';const k='cont:'+p.id;const ab=!!UI.aberto[k];
 const d=T(()=>M.dias(p),{});const tot=C.tot||{};
 return `<div class="ccard" style="border-left:4px solid #16a34a"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px;flex-wrap:wrap"><div><b>🧮 Contagem da obra</b> <span style="font-size:12px;color:#64748b">— calculadora SERVIÇOS do Excel; só sugere, o que vale é o digitado em cada sistema</span></div><button class="btn2" onclick="NP.toggle('${k}')">${ab?'fechar':'abrir a calculadora'}</button></div>
 <table class="t" style="margin-top:8px"><thead><tr><th></th>${DISC.map(x=>`<th class="r">${E(RATE[x].lb)}</th>`).join('')}<th class="r">Total</th></tr></thead><tbody>
 <tr><td>Sugerido pela contagem</td>${DISC.map(x=>`<td class="r mono">${N2(tot[x])}</td>`).join('')}<td class="r mono">${N2(C.T)}</td></tr>
 <tr><td>Digitado nos sistemas</td>${DISC.map(x=>`<td class="r mono">${N2(d[x])}</td>`).join('')}<td class="r mono">${N2(DISC.reduce((a,x)=>a+(+d[x]||0),0))}</td></tr>
 <tr style="color:#64748b"><td>Diferença</td>${DISC.map(x=>{const v=(+d[x]||0)-(+tot[x]||0);return `<td class="r mono ${Math.abs(v)<0.005?'':v<0?'bad':''}">${Math.abs(v)<0.005?'—':(v>0?'+':'')+N2(v)}</td>`}).join('')}<td class="r mono">${N2(DISC.reduce((a,x)=>a+(+d[x]||0),0)-(+C.T||0))}</td></tr></tbody></table>
 ${ab?`<div class="legacy" style="margin-top:10px">${C.html}</div>`:''}</div>`}
NP.familia=function(pid,fid){const p=prop(pid);const fam=FAMILIAS.find(f=>f.id===fid);const ks=kits().filter(k=>famDoKit(k)===fid).sort((a,b)=>String(a.grupo+a.nome).localeCompare(String(b.grupo+b.nome),'pt-BR'));
 abreModal(`<div style="display:flex;justify-content:space-between;align-items:center"><h2>${fam.ic} ${E(fam.nome)}</h2><button class="btn2" onclick="NP.fecha()">fechar</button></div><p style="color:#64748b;font-size:13px">Kits da Base (Base › Kits), pelo ID de cada produto. Valor = catálogo de hoje. Depois de usar, troque modelos e quantidades no sistema.</p>
 <div class="frm" style="grid-template-columns:1fr 1fr;margin-bottom:10px"><div><label>Ambiente (nome do sistema na proposta)</label><input id="np-kit-nome" placeholder="ex.: Living"></div></div>
 ${ks.map(k=>{const v=kitValor(k);return `<div class="ccard" style="padding:12px"><div style="display:flex;justify-content:space-between;gap:10px;align-items:center"><div><b>${E(k.nome)}</b><div style="font-size:12px;color:#64748b">${E(k.grupo)} · ${(k.itens||[]).length} produtos${v.falta.length?` · <span class="chipc bad">${v.falta.length} fora da Base</span>`:''}</div></div><div style="text-align:right"><b class="mono">${RS(v.v)}</b><div><button class="btn2 pri" ${v.falta.length?'disabled':''} onclick="const n=document.getElementById('np-kit-nome').value;const id=run(()=>A.npUsarKit(${J(pid)},${J(k.id)},n||${J(k.grupo)}),'Kit acrescentado');if(id){NP.fecha()}">usar</button></div></div></div>
 <div style="font-size:11.5px;color:#475569;margin-top:6px">${(k.itens||[]).map(i=>{const x=prod(i.produto_id);return `${E(i.qtd)}× ${E(x?x.nome:(i.nome||i.produto_id))}`}).join(' · ')}</div></div>`}).join('')||'<p>Nenhum kit nesta família.</p>'}`)};
function novoAmbiente(p,rot){return `<div class="ccard" style="padding:10px 14px;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b style="font-size:13px">${E(rot||'Novo ambiente')}</b><input id="np-nb" class="in wide" style="max-width:280px" placeholder="ex.: Sala de estar"><button class="btn2 pri" onclick="run(()=>A.addBloco(${J(p.id)},document.getElementById('np-nb').value),'Bloco criado')">Criar</button></div>`}
NP.blocoNovo=function(pid){const n=prompt('Nome do ambiente / sistema:','');if(n==null)return;run(()=>A.addBloco(pid,String(n).trim()),'Acrescentado')};
NP.trocar=function(pid,lid){const p=prop(pid);let l=null;T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(x=>{if(x.id===lid)l=x}));const pr=l&&prod(l.produto_id);const c=catCom(pr);
 const tipo=l&&l.planta_tipo||'';const tit=pr?'Trocar '+pr.nome:'Escolher produto'+(tipo?' — '+T(()=>window.KITSOL.rot(tipo),tipo):'');
 abreModal(`<div style="display:flex;justify-content:space-between;align-items:center"><h2>${E(tit)}</h2><button class="btn2" onclick="NP.fecha()">fechar</button></div><p style="color:#64748b;font-size:13px">Entra o produto escolhido com o preço e o custo do catálogo. ${tipo?'A quantidade continua a da planta':'Mesma quantidade'} (${E(l?l.qtd:'')}).</p>
 <input class="in wide" placeholder="buscar…" aria-label="Buscar produto" oninput="document.getElementById('np-tr-res').innerHTML=NP._trRes(${J(pid)},${J(lid)},this.value,'',${J(tipo)})"><div id="np-tr-res">${NP._trRes(pid,lid,'',c,tipo)}</div>`)};
/* sem texto digitado: linha da planta mostra primeiro os produtos do TIPO dela (o mesmo critério do símbolo, v277 › ALVO) */
NP._trRes=function(pid,lid,q,c,tipo){let rs=null;if(!q&&tipo)rs=T(()=>window.KITSOL.doTipo(tipo),null);if(!rs||!rs.length)rs=catalogo(q,q?'':c);rs=rs.slice(0,50);return `<div class="res" style="max-height:60vh">${rs.map(x=>`<div onclick="if(run(()=>A.npTrocarLinha(${J(pid)},${J(lid)},${J(x.id)}),'Produto escolhido')!==null)NP.fecha()"><span><b>${E(x.nome)}</b> <span style="color:#64748b">${E(x.marca||'')}</span></span><span class="mono">${RS(x.preco)}</span></div>`).join('')||'<span style="color:#64748b;font-size:12.5px">nenhum produto</span>'}</div>`};
NP.catalogoTodo=()=>catalogo('','','');

/* ───── Escopo do projeto (só projeto: Projetos dá o preço) ───── */
function escopo(p){const c=T(()=>compDe(p),null);const vd=vendida(p);
 return intro('Escopo do projeto','Proposta só de projeto: quem dá o preço é o Projetos. Aqui ficam o honorário, as revisões vendidas e os entregáveis.')+
 `<div class="ccard"><div class="frm"><div><label>Honorário do projeto (Projetos)</label><input ${vd?'disabled':''} value="${E(N2(p.honorarios||0))}" onchange="run(()=>A.compPreco(${J(p.id)},+String(this.value).replace(/\\./g,'').replace(',','.')),'Honorário')"></div>
 <div><label>Revisões do executivo vendidas</label><input ${vd?'disabled':''} type="number" min="0" value="${E(p.revisoes_vendidas!=null?p.revisoes_vendidas:3)}" onchange="run(()=>A.compRev(${J(p.id)},this.value),'Revisões')"></div></div>
 <div style="margin-top:10px;font-size:12.5px"><b>Entregáveis:</b> ${(p.entregaveis||[]).map(E).join(' · ')||'—'}</div></div>`+
 (typeof paneProjeto==='function'?`<details class="ccard"${UI.aberto['prj:'+p.id]?' open':''} ontoggle="NP.guarda(${J('prj:'+p.id)},this.open)"><summary style="cursor:pointer;font-weight:600" onclick="NP.guarda(${J('prj:'+p.id)},!this.parentNode.open)">Detalhe do projeto (o mesmo da tela de hoje)</summary><div class="legacy" style="margin-top:8px">${T(()=>paneProjeto(p,M.resumo(p)),'')}</div></details>`:'')}

/* ───── Acústica: orçamento do Acoustaag ───── */
function acusticaCard(p){const vd=vendida(p);const num=String(p.numero||'');
 /* 09/12/2026 (Bruno): dropdown legível (ambiente · cliente · valor · data), sem repetidos, os do número desta proposta primeiro,
    e o botão "Criar orçamento no Acoustaag" — abre o Acoustaag já com cliente/obra/proposta; ao voltar para esta aba a lista se atualiza sozinha. */
 const dt=s=>{const d=String(s||'').slice(0,10);return d?d.split('-').reverse().join('/'):''};
 const todos=(S.db.acoustaag||[]).filter(r=>r&&!r._apagado).slice().sort((a,b)=>String(b.atualizada_em||'').localeCompare(String(a.atualizada_em||'')));
 const vistos={};const recs=todos.filter(r=>{const k=[r.codinome||'',r.ambiente||'',Math.round(+r.total_venda||0),r.proposta_numero||''].join('|');if(vistos[k])return false;vistos[k]=1;return true});
 const lig=p.acoustaag_link?todos.find(r=>r.id===p.acoustaag_link):null;
 const rot=r=>[r.ambiente||(r.setup&&r.setup.projectName)||'ambiente',r.codinome||(r.setup&&r.setup.clientName)||'sem cliente',RS(r.total_venda),'salvo '+dt(r.atualizada_em)].filter(Boolean).join(' · ')+(r.proposta_numero?' · proposta nº '+r.proposta_numero:'');
 const link=T(()=>acuLink(p.id),'https://acoustaag-pro.vercel.app/');
 const criar=`<a class="btn2" target="_blank" rel="noopener" href="${E(link)}" onclick="NP._acuVolta=1">＋ Criar orçamento no Acoustaag ↗</a>`;
 const sync=typeof window.acuSync==='function'?`<button class="btn2" title="buscar o que foi salvo no Acoustaag" onclick="acuSync()">${S.acu&&S.acu.busy?'buscando…':'↻ atualizar lista'}</button>`:'';
 const same=recs.filter(r=>String(r.proposta_numero||'')===num),outros=recs.filter(r=>String(r.proposta_numero||'')!==num);
 const opt=r=>`<option value="${E(r.id)}">${E(rot(r))}</option>`;
 return `<div class="ccard" style="border-left:4px solid #f27d26"><b>🎚️ Orçamento do Acoustaag</b><div style="font-size:12.5px;color:#64748b;margin:4px 0 8px">Acústica é precificada no Acoustaag. Escolha o orçamento e vincule: os itens entram como um sistema desta proposta. Ainda não existe? Crie no Acoustaag — ao voltar para esta aba ele aparece na lista.</div>
 ${lig?`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">Vinculado: <b>${E(rot(lig))}</b> ${vd?'':`<button class="btn2" onclick="run(()=>A.acuAtualizar(${J(p.id)}),'Orçamento atualizado')">atualizar do Acoustaag</button>`}<a class="btn2" target="_blank" rel="noopener" href="${E(link)}" onclick="NP._acuVolta=1">Editar no Acoustaag ↗</a></div>`:
 (vd?'—':`<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select class="in" id="np-acu" style="min-width:320px;max-width:100%"><option value="">${recs.length?'— escolha o orçamento —':'— nenhum orçamento salvo no Acoustaag ainda —'}</option>${same.length?`<optgroup label="Salvos com o número ${E(num)}">${same.map(opt).join('')}</optgroup>`:''}${outros.length?`<optgroup label="Outros orçamentos no Acoustaag">${outros.map(opt).join('')}</optgroup>`:''}</select> <button class="btn2 pri" onclick="run(()=>A.acuVincular(${J(p.id)},document.getElementById('np-acu').value),'Vinculado ao Acoustaag')">vincular</button></div>
 <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">${criar}${sync}<span style="font-size:11.5px;color:#64748b">${recs.length} orçamento(s) no Acoustaag</span></div>`)}</div>`}
/* voltou do Acoustaag para esta aba → busca o que foi salvo lá (o orçamento novo entra na lista sem clicar em nada) */
if(!window.__npAcuFoco){window.__npAcuFoco=1;window.addEventListener('focus',()=>{if(NP._acuVolta&&typeof window.acuSync==='function'){NP._acuVolta=0;try{window.acuSync()}catch(e){}}})}

/* ───── Pós-venda: atendimento (valor do atendimento é do Pós-venda) ───── */
function posvenda(p){const R=numeros(p).R;return intro('Atendimento','Proposta de pós-venda: visitas, peças e garantia vêm do atendimento no Pós-venda. Peças entram como produtos abaixo.')+
 `<div class="ccard"><div style="display:flex;justify-content:space-between"><span>Valor do atendimento (Pós-venda)</span><b class="mono">${RS(R.tot)}</b></div>${p.at?`<div style="font-size:12px;color:#64748b;margin-top:4px">Atendimento ${E(typeof p.at==='object'?(p.at.numero||p.at.id||''):p.at)} · <a href="#/posatend">abrir no Pós-venda</a></div>`:''}</div>`+sistemas(p,'pv').replace(/^<div class="intro">[\s\S]*?<\/div>/,'')}

/* ───── 3. PLANTAS ───── */
function planta(p){const o=p.obra_id?T(()=>get('obras',p.obra_id),null):null;return ((o&&o.prj_files)||[]).filter(f=>f&&!f._apagado)}
function plantas(p){const o=p.obra_id?T(()=>get('obras',p.obra_id),null):null;const fs=planta(p);const d=(S.db.prevendas_diag||[]).find(x=>x.proposta_id===p.id)||{status:'A fazer',rev:'',arquivos:[],_novo:true};
 return intro('Projeto','Onde cada coisa fica. Os arquivos sobem para a obra (os mesmos que o Projetos vê em Projetos › Arquivos).')+(window.PLANTANP&&(passos(p).includes('sis')||tipoDe(p)==='projeto')?T(()=>PLANTANP.pane(p),''):'')/* v324: a proposta de projeto também desenha *//* v277: planta → proposta */+
 `<div class="ccard">${o?`<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="btn2 pri" onclick="upload97('obra',${J(o.id)},{ent:'Planta de forro'})">⬆ Subir projeto</button><button class="btn2" onclick="upload97('obra',${J(o.id)},{ent:'Estudo de pontos'})">⬆ Subir estudo de pontos</button><span style="font-size:12px;color:#64748b">Obra ${E(o.numero||'')} · ${E(o.nome)}</span></div>
 <table class="t" style="margin-top:10px"><thead><tr><th>Arquivo</th><th>Entregável</th><th>Rev.</th><th>Data</th><th>Quem</th></tr></thead><tbody>${fs.map(f=>`<tr><td>${E(f.nome)}</td><td>${E(f.entregavel||'')}</td><td>${E(f.rev||'')}</td><td>${E(f.data||'')}</td><td>${E(f.por||'')}</td></tr>`).join('')||'<tr><td colspan="5" style="color:#64748b">nenhum arquivo ainda</td></tr>'}</tbody></table>`:'<div>Sem obra: escolha a obra no Cadastro para subir o projeto.</div>'}</div>`+
 (d?`<div class="ccard"><b>Diagrama de equipamentos (pré-vendas)</b> · status <span class="chipc">${E((window.V315PP&&V315PP.diagObra(p))||d.status||'A fazer')}</span> ${d.rev?'· '+E(d.rev):''} <button class="btn2" style="margin-left:8px" onclick="diagDe(get('propostas',${J(p.id)}));upload97('diag',${J(p.id)})">⬆ subir diagrama</button>
 <div style="font-size:12px;color:#64748b;margin-top:4px">${(d.arquivos||[]).map(f=>E(f.nome)).join(' · ')||'sem arquivo'}</div></div>`:'')}

/* ───── 4. VALORES E MARGEM ───── */
function valoresSimples(p){const {R,alvo}=numeros(p);
 /* v276: o Comercial vê a margem de cada frente em % (sem os custos em R$) */
 if(window.MF&&typeof MF.html==='function'){const mf=T(()=>MF.html(p,{simples:true}),'');if(mf)return intro('Valores e margem','Margem de serviço e de equipamentos — os custos e o quadro completo ficam com a Gestão e o Financeiro.')+`<div class="ccard"><table class="t"><tbody><tr><td>Equipamentos</td><td class="r mono">${RS(R.e.venda)}</td></tr><tr><td>Mão de obra (${N2(R.s.total||0)} diárias)</td><td class="r mono">${RS(R.s.venda)}</td></tr>${+p.ajuste?`<tr><td>${+p.ajuste<0?'Desconto':'Acréscimo'}</td><td class="r mono">${RS(p.ajuste)}</td></tr>`:''}<tr><td><b>Total da proposta</b></td><td class="r mono"><b>${RS(R.tot)}</b></td></tr></tbody></table></div>`+mf}
const mg=R.mg;const cls=mg==null?'':mg>=alvo-1e-9?'ok':mg>=alvo-0.05?'warn':'bad';const txt=mg==null?'—':cls==='ok'?'dentro do alvo':cls==='warn'?'perto do alvo':'abaixo do alvo';
 return intro('Valores e margem','Indicador simples de margem — os custos e o quadro completo ficam com a Gestão e o Financeiro.')+
 `<div class="ccard"><table class="t"><tbody><tr><td>Equipamentos</td><td class="r mono">${RS(R.e.venda)}</td></tr><tr><td>Mão de obra (${N2(R.s.total||0)} diárias)</td><td class="r mono">${RS(R.s.venda)}</td></tr>${+p.ajuste?`<tr><td>${+p.ajuste<0?'Desconto':'Acréscimo'}</td><td class="r mono">${RS(p.ajuste)}</td></tr>`:''}<tr><td><b>Total da proposta</b></td><td class="r mono"><b>${RS(R.tot)}</b></td></tr>
 <tr><td><b>Margem da proposta</b></td><td class="r mono ${cls}"><b>${mg==null?'—':PC(mg)}</b> · ${txt} · alvo ${PC(alvo)}</td></tr></tbody></table></div>`}
function valores(p){if(!veTudo())return valoresSimples(p);const {R,F,alvo}=numeros(p);const vd=vendida(p);const bon=T(()=>podeEditarBonificacao(),false);
 const L=(l,v,cls)=>`<tr><td>${l}</td><td class="r mono ${cls||''}">${v}</td></tr>`;
 /* v276 (03/12/2026): o quadro “Cenário Real · margem por frente” é o quadro principal — serviço × equipamentos, base das comissões */
 const mf=window.MF&&typeof MF.html==='function'?T(()=>MF.html(p,{extra:`<tr><td>Alvo de margem (com ${N2(+p.negociacao||0)}% de negociação)</td><td></td><td></td><td>${PC(alvo)}</td><td></td></tr>${F&&!F.ok?`<tr><td>Faltam no preço (miscelânea) para o alvo</td><td></td><td></td><td style="color:#d97706;font-weight:700">${RS(F.X)}</td><td></td></tr>`:''}${+p.ajuste?`<tr><td>Ajuste no total (já rateado nas frentes acima)</td><td></td><td></td><td>${RS(p.ajuste)}</td><td></td></tr>`:''}`}),''):'';
 if(mf)return intro('Valores e margem','A margem separada em serviço e equipamentos — a mesma conta do Resumo do Excel. É daqui que saem as comissões e o que o Financeiro lê.')+mf+inputs();
 function inputs(){return `<div class="ccard"><div class="frm">
 <div><label>Negociação prevista (%)</label><input ${vd?'disabled':''} type="number" step="0.5" min="0" value="${E(+p.negociacao||0)}" onchange="run(()=>A.setP(${J(p.id)},'negociacao',+this.value),'Negociação')"></div>
 <div><label>Bonificação (%) ${bon?'':'— só Gestão'}</label><input ${bon&&!vd?'':'disabled'} type="number" step="0.5" min="0" value="${E(+p.bonificacao||0)}" onchange="run(()=>A.setP(${J(p.id)},'bonificacao',+this.value),'Bonificação')"></div>
 <div><label>RT (do cadastro do parceiro)</label><input disabled value="${E(N2(rtNum(p)))}%"></div>
 <div><label>Ajuste no total (R$)</label><input ${vd?'disabled':''} value="${E(N2(p.ajuste||0))}" onchange="run(()=>A.setP(${J(p.id)},'ajuste',+String(this.value).replace(/\\./g,'').replace(',','.')||0),'Ajuste')"></div>
 </div></div>`}
 return intro('Valores e margem','O Resumo do Excel: as mesmas contas do editor de hoje.')+
 `<div class="ccard"><table class="t"><tbody>
 ${L('Equipamentos (com miscelânea das linhas)',RS(R.e.venda))}${L('Mão de obra ('+N2(R.s.total||0)+' diárias + miscelânea de serviço)',RS(R.s.venda))}${+p.ajuste?L('Ajuste',RS(p.ajuste)):''}
 ${L('<b>Total da proposta</b>','<b>'+RS(R.tot)+'</b>')}
 ${L('Impostos equipamentos ('+N2(T(()=>S.db.regras.imp_equip,11.61))+'%)','−'+RS(R.impE))}${L('Impostos mão de obra ('+N2(T(()=>S.db.regras.imp_serv,17))+'%)','−'+RS(R.impS))}
 ${L('Custo dos equipamentos','−'+RS(R.e.custo))}${L('Custo da mão de obra','−'+RS(R.s.custo))}${L('RT '+N2(rtNum(p))+'% (sobre o preço sem impostos)','−'+RS(R.rt))}${L('Bonificação '+N2(+p.bonificacao||0)+'%','−'+RS(R.inc))}
 ${L('<b>Margem TAAG</b>','<b>'+RS(R.margem)+' · '+(R.mg==null?'—':PC(R.mg))+'</b>',R.mg>=alvo-1e-9?'ok':'bad')}
 ${L('Alvo de margem (com '+N2(+p.negociacao||0)+'% de negociação)',PC(alvo))}${F&&!F.ok?L('Faltam no preço (miscelânea) para o alvo',RS(F.X),'warn'):''}</tbody></table></div>
 <div class="ccard"><div class="frm">
 <div><label>Negociação prevista (%)</label><input ${vd?'disabled':''} type="number" step="0.5" min="0" value="${E(+p.negociacao||0)}" onchange="run(()=>A.setP(${J(p.id)},'negociacao',+this.value),'Negociação')"></div>
 <div><label>Bonificação (%) ${bon?'':'— só Gestão'}</label><input ${bon&&!vd?'':'disabled'} type="number" step="0.5" min="0" value="${E(+p.bonificacao||0)}" onchange="run(()=>A.setP(${J(p.id)},'bonificacao',+this.value),'Bonificação')"></div>
 <div><label>RT (do cadastro do parceiro)</label><input disabled value="${E(N2(rtNum(p)))}%"></div>
 <div><label>Ajuste no total (R$)</label><input ${vd?'disabled':''} value="${E(N2(p.ajuste||0))}" onchange="run(()=>A.setP(${J(p.id)},'ajuste',+String(this.value).replace(/\\./g,'').replace(',','.')||0),'Ajuste')"></div>
 </div></div>`+(vd&&typeof cenarioRealHtml==='function'?`<div class="legacy">${T(()=>cenarioRealHtml(p,false),'')}</div>`:'')}

/* ───── 5. PAGAMENTO + DADOS DO CLIENTE E DA NF (o painel de Fechamento da tela de hoje) ───── */
/* proposta sem fechamento (as lidas do Excel): começa com o mesmo padrão que o editor de hoje cria (blocosDe) — só com o clique */
A.npIniciarFech=function(pr){const p=get('propostas',pr);if(!p)throw new RuleError('Proposta não encontrada.');if(p.fechamento)return;
 p.fechamento={forma:'Parcelado',metodo:'PIX',parcelas:3,sinal_pct:5,primeiro:dplus(10)};put('propostas',p,'fechamento iniciado')};
function pagamento(p){if(!veTudo())return intro('Pagamento e NF','O Fechamento (condições de pagamento, dados da nota e RT) é da Gestão e do Financeiro.')+`<div class="ccard">Peça à Gestão ou ao Financeiro para preencher o fechamento desta proposta.</div>`;
 const R=T(()=>M.resumo(p),null);let h='';
 if(!p.fechamento)return intro('Pagamento e NF','Como o cliente paga e quem fatura.')+`<div class="ccard">Esta proposta ainda não tem as condições de pagamento (veio do arquivo Excel). <button class="btn2 pri" onclick="run(()=>A.npIniciarFech(${J(p.id)}),'Fechamento iniciado')">Começar o fechamento</button><div style="font-size:12px;color:#64748b;margin-top:6px">Começa com o padrão do editor de hoje: parcelado em 3, PIX, sinal 5%, 1º vencimento em 10 dias — depois ajuste.</div></div>`;
 /* v240: o painel antigo lia fechamento.arquiteto_comissao; enquanto ele desenha, esse campo vale a RT de verdade (nada é gravado)
    e o quadro “Arquiteto / indicador · Comissão %” (editável, solto do parceiro) dá lugar ao mesmo texto travado do Cadastro */
 const fe=p.fechamento||{};const tinha=Object.prototype.hasOwnProperty.call(fe,'arquiteto_comissao'),ac=fe.arquiteto_comissao;
 try{T(()=>{fe.arquiteto_comissao=rtNum(p)});h=typeof paneFechamento==='function'?paneFechamento(p,R):'';
  h=h.replace(/<div class="card p-3 mb-3"><h6>Arquiteto \/ indicador<\/h6>[\s\S]*?<\/div><\/div><\/div>/,()=>`<div class="card p-3 mb-3" data-v240rt="1"><h6>Parceiro e RT</h6><div class="row g-2"><div class="col-12"><label class="sub">Quem recebe · RT (do cadastro do parceiro — travada)</label><input class="form-control form-control-sm" value="${E(rtTexto(p))}" disabled></div><div class="col-12 sub">É a mesma RT do passo Cadastro e de Valores e margem. Para mudar o %, mude o tipo de parceria no cadastro do parceiro. A RT é paga por parcela recebida.</div></div></div>`)}
 catch(e){h='<div class="ccard">O painel de fechamento não abriu para esta proposta ('+E(e.message)+'). Use a tela de hoje.</div>'}
 finally{T(()=>{if(tinha)fe.arquiteto_comissao=ac;else delete fe.arquiteto_comissao})}
 return intro('Pagamento e NF','Como o cliente paga e quem fatura — o mesmo painel de Fechamento da tela de hoje (o Financeiro lê daqui).')+`<div class="legacy">${h}</div>`}

/* ───── 6. ARQUIVOS GERADOS ───── */
/* v254 (30/11/2026): o passo 6 é a Conferência + Documentos do rascunho aprovado (v254-arquivos-gerados.js); o painel abaixo fica como reserva */
function arquivos(p){if(window.NPARQ&&typeof NPARQ.tela==='function'){try{return NPARQ.tela(p)}catch(e){console.error('v254 arquivos',e)}}const ppts=p.ppts||[];let docs='';try{docs=typeof paneDocs==='function'?paneDocs(p):''}catch(e){docs=''}
 return intro('Arquivos gerados','Conferir e gerar os documentos para apresentar ao cliente — também numa proposta vendida em andamento.')+
 `<div class="ccard"><div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn2 pri" onclick="__gerarPPT(${J(p.id)})">📽 Gerar apresentação (.pptx)</button><button class="btn2" onclick="exportProposta(${J(p.id)})" title="uso interno: tem marca e modelo — não enviar ao cliente">⬇ Lista interna (.csv, com marca e modelo)</button><button class="btn2" onclick="NP.cliente(${J(p.id)})">👁 Ver como o cliente vê</button><button class="btn2" onclick="__pptPick(${J(p.id)})">📎 Anexar apresentação feita à mão</button></div>
 ${ppts.length?`<table class="t" style="margin-top:10px"><tbody>${ppts.map((x,i)=>`<tr><td>${E(x.nome)}</td><td>${E(x.data||'')}</td><td>${E(x.por||'')}</td><td class="r"><button class="lnk" style="color:#dc2626" onclick="run(()=>A.removerPPT(${J(p.id)},${i}),'Removido')">remover</button></td></tr>`).join('')}</tbody></table>`:''}</div>`+(docs?`<div class="legacy">${docs}</div>`:'')}

/* ───── modo cliente + comparação A×B ───── */
NP.cliente=function(pid){const p=prop(pid);let h='';try{h=paneCliente(p,M.resumo(p))}catch(e){h='<p>Não abriu: '+E(e.message)+'</p>'}abreModal(`<div style="display:flex;justify-content:flex-end"><button class="btn2" onclick="NP.fecha()">fechar</button></div>${h}`)};
function itensDe(p){const m=new Map();T(()=>blocosDe(p),[]).forEach(b=>(b.itens||[]).forEach(l=>{const id=l.produto_id;const x=m.get(id)||{q:0,v:0};x.q+=+l.qtd||0;x.v+=linhaTot(l);m.set(id,x)}));return m}
NP.itensDe=itensDe;
NP.comparar=function(pid){const p=prop(pid);const g=grupoDe(p);const M_=g.map(itensDe);const ids=[...new Set(M_.flatMap(m=>[...m.keys()]))];
 const nome=id=>T(()=>prod(id).nome,id);const rows=ids.map(id=>({id,c:catCom(prod(id))||'—',v:M_.map(m=>m.get(id)||{q:0,v:0})})).sort((a,b)=>a.c.localeCompare(b.c,'pt-BR')||nome(a.id).localeCompare(nome(b.id),'pt-BR'));
 const tot=g.map(q=>numeros(q).R);
 abreModal(`<div style="display:flex;justify-content:space-between;align-items:center"><h2>⇄ Comparar opções</h2><button class="btn2" onclick="NP.fecha()">fechar</button></div>
 <table class="t"><thead><tr><th></th>${g.map((q,i)=>`<th class="r">Opção ${E(letraDe(q,i))} · #${E(q.numero)}</th>`).join('')}</tr></thead><tbody>
 <tr><td><b>Total</b></td>${tot.map(R=>`<td class="r mono"><b>${RS(R.tot)}</b></td>`).join('')}</tr>
 <tr><td>Equipamentos</td>${tot.map(R=>`<td class="r mono">${RS(R.e.venda)}</td>`).join('')}</tr><tr><td>Mão de obra</td>${tot.map(R=>`<td class="r mono">${RS(R.s.venda)}</td>`).join('')}</tr>
 <tr><td>Margem TAAG</td>${tot.map(R=>`<td class="r mono">${R.mg==null?'—':PC(R.mg)}</td>`).join('')}</tr></tbody></table>
 <h3 style="font-size:15px;margin:14px 0 6px">Equipamento por equipamento</h3>
 <table class="t"><thead><tr><th>Produto</th><th>Categoria comercial</th>${g.map((q,i)=>`<th class="r">${E(letraDe(q,i))}: qtd · valor</th>`).join('')}<th>Diferença</th></tr></thead><tbody>${rows.map(r=>{const qs=r.v.map(x=>x.q);const igual=qs.every(x=>x===qs[0]);
 return `<tr><td>${E(nome(r.id))}</td><td><span class="chipc">${E(r.c)}</span></td>${r.v.map(x=>`<td class="r mono">${x.q?N2(x.q)+' · '+RS(x.v):'—'}</td>`).join('')}<td>${igual?'':qs.some(x=>!x)?'<span class="chipc warn">só em '+r.v.map((x,i)=>x.q?letraDe(g[i],i):'').filter(Boolean).join(', ')+'</span>':'<span class="chipc">quantidade</span>'}</td></tr>`}).join('')}</tbody></table>`)};

/* ───── a tela ───── */
function lista(){const ps=(S.db.propostas||[]).filter(p=>p&&!p._apagado);const ab=ps.filter(p=>['rascunho','em_prevendas','enviada','revisao','alternativa','aprovada_cliente'].includes(p.estado));
 const and=ps.filter(p=>['vendida','em_obra'].includes(p.estado));const li=(arr)=>arr.slice(0,400).map(p=>{const R=numeros(p).R;return `<tr style="cursor:pointer" onclick="NP.abrir(${J(p.id)})"><td class="mono">#${E(p.numero)}</td><td>${E(T(()=>cliente(p.id),p.sigla||''))}</td><td>${E(TIPOS[tipoDe(p)].nome)}</td><td>${E(p.estado)}</td><td class="r mono">${RS(R.tot)}</td></tr>`}).join('');
 return `<div class="ccard"><b>Começar uma proposta nova</b><div style="margin-top:8px">${cadastroNovo()}</div></div>
 <div class="ccard"><b>Em andamento (vendidas, editáveis)</b> · ${and.length}<table class="t" style="margin-top:6px"><tbody>${li(and)}</tbody></table></div>
 <div class="ccard"><b>Abertas</b> · ${ab.length}<table class="t" style="margin-top:6px"><tbody>${li(ab)}</tbody></table></div>`}
/* ───── o editor antigo, dentro da tela nova (26/11/2026, troca para todos) ─────
   O editor antigo NÃO aparece mais como tela: as partes que a tela nova não refaz entram aqui pelo próprio código antigo
   (mesmas ações, mesmos campos, mesmas camadas), sem o cabeçalho dele:
     · no topo de todo passo: os cartões "Fluxo" e "Status interno" (enviar para proposta, assinaturas, pré-vendas, cliente aceitou,
       vendido, cancelar, histórico, PowerPoint, Consolidado/PDF);
     · no passo "Mais": Detalhes (informações gerais, composição, ambientes com receitas e ocultar, duplicar, trocar produto em toda
       a proposta, conferências, garantia, especificação, comissão…), Documentos, Raio-X e Fechamento (estes dois só Gestão/Financeiro),
       Modo cliente. */
const LEG={};
function legado(id,pane){const ant=(typeof edPane!=='undefined')?edPane:'proposta';let h='';
 try{edPane=pane}catch(e){}
 try{h=String(window.__editorClassico(id)||'')}catch(e){h='<div class="ccard">Esta parte não abriu: '+E(e.message)+'</div>'}
 finally{try{edPane=ant}catch(e){}}
 const d=__DIV();d.innerHTML=h;
 const kids=[...d.children];const dk=kids.findIndex(x=>x.classList&&x.classList.contains('dk'));if(dk>=0)kids.slice(0,dk+1).forEach(x=>x.remove());   /* cabeçalho antigo e o que vinha antes dele */
 const proc=[];[...d.querySelectorAll('.card')].forEach(c=>{if(proc.some(x=>x.contains(c)))return;const b=c.querySelector('b');const t=(c.innerText||c.textContent||'');
   if((b&&/^Fluxo/.test(b.textContent.trim()))||/Status interno:/.test(t)){if(![...c.querySelectorAll('.card')].length)proc.push(c)}});
 return {d,proc}}
function processo(p){if(!window.__editorClassico)return '';const {proc}=legado(p.id,'proposta');return proc.length?`<div class="np-proc">${proc.map(c=>c.outerHTML).join('')}</div>`:''}
const PANES=[['proposta','Detalhes'],['docs','Documentos'],['raiox','Raio-X',1],['fechamento','Fechamento',1],['cliente','Modo cliente']];
NP.pane=k=>{try{edPane=k}catch(e){}UI.lastEd=k;rer()};
function mais(p){let cur=(typeof edPane!=='undefined'&&edPane)||'proposta';const vt=veTudo();if(!vt&&(cur==='raiox'||cur==='fechamento'))cur='proposta';
 const tabs=PANES.filter(x=>!x[2]||vt).map(([k,l])=>`<button class="btn2 ${cur===k?'pri':''}" onclick="NP.pane('${k}')">${l}</button>`).join(' ');
 let corpo='';try{const {d,proc}=legado(p.id,cur);proc.forEach(c=>c.remove());corpo=d.innerHTML}catch(e){corpo='<div class="ccard">Não abriu: '+E(e.message)+'</div>'}
 return intro('Mais','Tudo o que a proposta tem além dos passos: informações gerais, composição, receitas por ambiente, duplicar, trocar um produto em toda a proposta, documentos'+(vt?', Raio-X e fechamento completo':'')+'.')+`<div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:12px">${tabs}</div><div class="np-leg">${corpo}</div>`}
const CSS2=`.np .np-proc{margin-bottom:12px}.np .np-proc .card{border-radius:14px}.np .np-leg .card{border-radius:14px}`;

function telaNova(arg){css();if(!document.getElementById('np-css2')){const st=document.createElement('style');st.id='np-css2';st.textContent=CSS2;document.head.appendChild(st)}
 const p=arg?prop(arg):null;
 if(!p)return `<div class="np"><div class="ccard">Proposta não encontrada (pode ter sido apagada ou estornada). <a href="#/propostas">Voltar às Propostas</a></div></div>`;
 /* um botão antigo que troca de aba (edPane=...;render()) leva ao passo Mais */
 const ep=(typeof edPane!=='undefined'&&edPane)||'proposta';if(UI.lastEd===undefined)UI.lastEd=ep;if(ep!==UI.lastEd){UI.lastEd=ep;if(ep!=='proposta')UI.passo[p.id]='mais'}
 const s=passoAtual(p);
 const corpo={cad:()=>cadastro(p),sis:()=>sistemas(p,'sis'),cab:()=>sistemas(p,'cab'),foc:()=>sistemas(p,'foc'),acu:()=>sistemas(p,'acu'),esc:()=>escopo(p),pv:()=>posvenda(p),plan:()=>plantas(p),val:()=>valores(p),pag:()=>pagamento(p),arq:()=>arquivos(p),brf:()=>(window.NPBRF?NPBRF.tela(p):''),mais:()=>mais(p)}[s];
 let c='';try{c=corpo()}catch(e){console.error('v234',e);c=`<div class="ccard">Este passo não abriu: ${E(e.message)}.</div>`}
 let pr='';try{pr=processo(p)}catch(e){console.error('v234 processo',e)}
 const lado=['cad','pag','brf','arq','mais'].includes(s)||(s==='plan'&&window.PLANTANP&&(passos(p).includes('sis')||tipoDe(p)==='projeto'))?'':meter(p);/* v277: a planta usa a largura toda */
 return `<div class="np">${hero(p)}${pr}${steps(p)}<div class="${lado?'np-grid':''}"><div>${c}${navbar(p)}</div>${lado}</div></div>`}
NP.tela=telaNova;

/* ───── a troca: o editor de proposta (#/editor/<id>) passa a ser a tela nova, para todos ───── */
/* Uma marca só: com window.__npLegado ligada, toda camada da troca deixa passar para baixo — a cadeia antiga inteira (inclusive camadas
   que embrulham SCREENS.editor depois desta) responde. Sem a marca, quem chega ao topo vê a tela nova.
   Voltar ao editor antigo para todos (rollback): window.__npLegado=true (ou NP.voltarClassico()). */
function topo(abaixo){const f=function(id){if(window.__npLegado||NP.classico)return abaixo.apply(this,arguments);
  if(!id){setTimeout(()=>{location.hash='#/nova'},0);return ''}return telaNova(id)};f.__v234top=1;return f}
function assume(){const cur=SCREENS.editor;if(typeof cur!=='function'||cur.__v234top)return;SCREENS.editor=topo(cur)}
window.__editorClassico=function(){const a=window.__npLegado;window.__npLegado=true;try{return SCREENS.editor.apply(this,arguments)}finally{window.__npLegado=a}};
NP.voltarClassico=()=>{NP.classico=true;try{render()}catch(e){}};
assume();window.addEventListener('load',()=>setTimeout(assume,0));setTimeout(assume,4000);setTimeout(assume,15000);
/* #/np/<id> (endereço da fase de teste) vira #/editor/<id> ANTES da checagem de acesso: quem pode abrir proposta hoje abre a tela nova */
const _rmNP=window.renderMain;if(typeof _rmNP==='function')window.renderMain=function(){try{const h=location.hash||'';if(/^#\/np(\/|$)/.test(h)){const id=h.split('/')[2]||'';history.replaceState(null,'',id?'#/editor/'+id:'#/nova')}}catch(e){}return _rmNP.apply(this,arguments)};
SCREENS.np=function(arg){if(arg){try{history.replaceState(null,'','#/editor/'+arg)}catch(e){}return telaNova(arg)}setTimeout(()=>{location.hash='#/nova'},0);return ''};

/* ───── Nova proposta: o quadro da tela nova (tipos) por cima do formulário de criação de sempre (cliente novo, obra nova com
   endereço e inventário, linha, consultores, quem indicou) — ao criar, abre a tela nova ───── */
const _nova=SCREENS.nova;
if(typeof _nova==='function')SCREENS.nova=function(arg){css();let h='';try{h=String(_nova.apply(this,arguments)||'')}catch(e){h='<div class="ccard">'+E(e.message)+'</div>'}
 const pre=TIPOS[arg]?arg:'';
 const cards=Object.entries(TIPOS).map(([k,x])=>`<button class="tipo ${pre===k?'on':''}" onclick="NP.tipoNova('${k}')"><span style="font-size:20px">${x.ic}</span><b>${E(x.nome)}</b><span>${E(x.s)}</span></button>`).join('');
 return `<div class="np"><section class="np-hero" style="padding-bottom:18px"><div class="np-eb">Comercial · Nova proposta</div><h1>Nova proposta</h1><div class="np-pills"><span>Escolha o tipo e preencha o cadastro. O número é dado pelo sistema.</span></div></section>
 <div class="ccard"><div class="tipos">${cards}</div><div id="np-nova-aviso" style="font-size:12.5px;color:#64748b;margin-top:8px"></div></div><div class="np-leg">${h}</div></div>`};
NP.tipoNova=function(k){document.querySelectorAll('.np .tipo').forEach(b=>b.classList.toggle('on',b.getAttribute('onclick')===`NP.tipoNova('${k}')`));
 const av=document.getElementById('np-nova-aviso');const t=document.getElementById('n_tipo'),l=document.getElementById('n_linha');
 const set=(el,v)=>{if(el&&[...el.options].some(o=>o.value===v)){el.value=v;el.dispatchEvent(new Event('change',{bubbles:true}))}};
 if(k==='posvenda'){if(av)av.innerHTML='Proposta de pós-venda nasce do atendimento: <a href="#/posobras">Pós-venda › Obras finalizadas › Orçamento</a>.';return}
 if(av)av.textContent='';
 if(k==='focal'){set(l,'focal');set(t,'sistema')}else{set(t,k);if(k==='acustica')set(l,'acustica');else if(l&&(l.value==='acustica'||l.value==='focal'))set(l,'taag')}};/* v234b 26/11/2026: Nova proposta pertence ao Comercial nas permissões (antes ninguém fora Diretoria/TI abria: a tela não estava em nenhum departamento) */(function(){var f=function(){try{if(typeof SEC_OF==='object'){['nova','np','editor'].forEach(function(k){if(!SEC_OF[k])SEC_OF[k]='com'})}}catch(e){}};f();var r0=window.renderMain;if(typeof r0==='function'){window.renderMain=function(){f();return r0.apply(this,arguments)}}})();
/* v254: o que o passo Arquivos gerados (v254) usa desta tela */
NP._h={grupoDe,letraDe,planta,rtNum,rtQuem,rtTexto,passos,vendida,numeros,catCom,linhaTot,intro,navbar,TIPOS,PASSOS,tipoDe,RS,N2,PC,prod};
})();
