/* =====================================================================================================
   v254 · PASSO 6 “ARQUIVOS GERADOS” = O RASCUNHO APROVADO (Bruno, 30/11/2026)
   “Por que Arquivos gerados não é igual no SYSTAAG ao que temos aqui?” — no ar o passo 6 era o painel antigo (botão .pptx, CSV, tabela do
   Consolidado, link, Briefing), com quatro botões que só mostravam um aviso (PDF sem preço, Excel interno, Contrato, Gerar briefing).
   Agora, como no rascunho:
   1. CONFERÊNCIA — “x de y ok”, uma linha por item (verde ok, âmbar falta); cada linha leva ao passo e ao campo que resolve.
      Tudo lido da proposta na Base (get('propostas',id)), nunca de uma cópia; o “x de y” é contado das próprias linhas mostradas.
   2. DOCUMENTOS — “Documentos · <tipo da proposta>”, um cartão por documento, agrupados por quem recebe (Cliente, Projetos, Operação/Técnicos,
      Estoque/Compras, Financeiro); só os que fazem sentido para o tipo (a mesma lista do rascunho). Cada cartão gera o arquivo de verdade
      com os dados da Base e o motor de hoje (M.resumo, nomeCliente, planoPagamento, M.calendario, M.serv). O que o cliente recebe usa só o
      nome genérico (sem marca, sem modelo; fotos ficam); o que é interno mantém marca e modelo. O Consolidado é o mesmo de hoje, num cartão.
   3. O que já existia continua, dentro deste desenho: .pptx, lista interna (.csv), ver como o cliente vê, anexar apresentação, link seguro,
      histórico de versões, briefing (agora o “Briefing Projetos”, que gera o PDF).
   Arquivos: PDF pelo jsPDF e Excel pelo SheetJS — os dois vêm junto com o sistema (pasta vendor/, carregados só quando se gera um arquivo).
   Números com separador pt-BR, datas dd/mm/aaaa, valores do mesmo motor do Resumo do Excel. Nada é gravado na Base ao gerar.
   ===================================================================================================== */
(function(){
'use strict';
if(window.__v254)return;window.__v254=true;
const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
const E=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const J=s=>JSON.stringify(String(s==null?'':s)).replace(/"/g,'&quot;');
const H=()=>(window.NP&&NP._h)||{};
/* ───── formatos pt-BR ───── */
const n2=v=>(Math.round((+v||0)*100)/100).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
const nq=v=>(Math.round((+v||0)*100)/100).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:2});
const R2=v=>((+v||0)<-0.004?'−':'')+'R$ '+n2(Math.abs(+v||0));
const R0=v=>((+v||0)<-0.5?'−':'')+'R$ '+Math.round(Math.abs(+v||0)).toLocaleString('pt-BR');
const pct=v=>(Math.round((+v||0)*10)/10).toLocaleString('pt-BR',{minimumFractionDigits:0,maximumFractionDigits:1})+'%';
const dt=s=>{const m=/^(\d{4})-(\d{2})-(\d{2})/.exec(String(s||''));if(m)return m[3]+'/'+m[2]+'/'+m[1];const d=s instanceof Date?s:null;return d?String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear():String(s||'')};
const hoje=()=>{const d=new Date();return String(d.getDate()).padStart(2,'0')+'/'+String(d.getMonth()+1).padStart(2,'0')+'/'+d.getFullYear()};
/* ───── a proposta da Base (nunca uma cópia) ───── */
const prop=id=>T(()=>get('propostas',id),null);
const prod=id=>T(()=>get('produtos',id),null);
const obraDe=p=>p&&p.obra_id?T(()=>get('obras',p.obra_id),null):null;
const tipo=p=>T(()=>NP.tipoDe(p),'sistema');
const TIPON=p=>T(()=>H().TIPOS[tipo(p)].nome,'Proposta');
const blocos=p=>T(()=>blocosDe(p),[])||[];
const vend=p=>T(()=>H().vendida(p),false);
const grupo=p=>{const g=T(()=>H().grupoDe(p),[p])||[p];return g.length?g:[p]};
const letra=(q,i)=>T(()=>H().letraDe(q,i),String.fromCharCode(65+i));
const clienteNome=p=>{const o=obraDe(p);const cid=p.cliente_id||(o&&o.cliente_id);const c=cid?T(()=>get('clientes',cid),null):null;return (c&&c.nome)||T(()=>cliente(p.id),'')||p.cliente_nome||''};
/* no que o cliente recebe, o nome do cliente e da obra também saem sem marca do catálogo (ex.: “Cliente X (Focal)” → “Cliente X”) */
const semMarca=t=>T(()=>String(window.nomeCliente.ambiente(String(t||''),[])).replace(/\(\s*\)/g,'').replace(/\s{2,}/g,' ').trim(),String(t||''));
const consultores=p=>(p.consultores||[]).filter(Boolean);
const resumo=p=>T(()=>M.resumo(p),null)||{tot:0,e:{venda:0,custo:0,misc:0},s:{venda:0,custo:0},mg:null};
const total=p=>+T(()=>M.total(p),resumo(p).tot)||0;
const linhaTot=l=>(+l.qtd||0)*(+l.preco_unit||0)+(+l.misc||0);
const medido=pr=>!!pr&&pr.rastreio==='medido';
const nomeInt=pr=>pr?String(pr.nome||pr.id):'(produto fora da Base)';
const nomeCli=pr=>T(()=>window.nomeCliente(pr),'Equipamento');
const ambCli=(b,p)=>T(()=>window.nomeCliente.ambiente(b.nome,blocos(p).flatMap(x=>(x.itens||[]).map(l=>prod(l.produto_id))),b),b.nome||'Ambiente');
const plano=p=>p.fechamento?T(()=>planoPagamento(p,total(p)),[])||[]:[];
const titulosVenda=p=>(S.db.lancamentos||[]).filter(l=>l&&!l._apagado&&l.tipo==='receber'&&l.origem_id===p.id);
const acuRec=p=>(S.db.acoustaag||[]).find(r=>r&&!r._apagado&&String(r.proposta_numero||'')===String(p.numero||''))||null;
const diag=p=>(S.db.prevendas_diag||[]).find(x=>x&&x.proposta_id===p.id)||null;

/* ═════════════ 1. CONFERÊNCIA ═════════════ */
/* cada item: {ok, txt, passo, campo (css do campo que resolve), pid (proposta/opção onde resolver)} */
function conferencia(id){const p=prop(id);if(!p)return [];const t=tipo(p);const ps=T(()=>H().passos(p),[])||[];const L=[];
  const add=(ok,txt,passo,campo,pid)=>L.push({ok:!!ok,txt,passo:ps.includes(passo)?passo:'cad',campo:campo||'',pid:pid||p.id});
  const cli=clienteNome(p);add(!!cli,'Cliente: '+(cli||'falta'),'cad','select[onchange*="\'cliente_id\'"]');
  add(!!String(p.numero||'').trim(),'Nº da proposta: '+(p.numero||'falta'),'cad','.np-hero');
  const cs=consultores(p);add(cs.length>0,'Consultor: '+(cs.join(', ')||'falta'),'cad','.np .frm .cats');
  const rec=T(()=>H().rtQuem(p),[])||[];const rt=+T(()=>H().rtNum(p),+p.rt||0)||0;
  add(rec.length>0,'Parceiro e RT: '+(rec.length?rec.join(', ')+' · RT '+pct(rt):rt>0?'RT '+pct(rt)+' sem parceiro definido':'falta (sem parceiro não pode enviar)'),'cad','input[disabled][value*="RT "]');
  if(['upgrade','adicional','posvenda'].includes(t)){const o=obraDe(p);add(!!o,'Obra de origem: '+(o?('Obra '+(o.numero||'')+' · '+(o.nome||'')).trim():'falta'),'cad','select[onchange*="\'obra_id\'"]')}
  /* miscelânea de cada opção: o preço cobre a margem-alvo (Resumo do Excel: faltaParaMargem) */
  grupo(p).forEach((q,i)=>{const lt='Opção '+letra(q,i)+(q.numero?' (#'+q.numero+')':'');const tot=total(q);const F=T(()=>faltaParaMargem(q),null);
    const ok=tot>0&&(!F||F.ok||vend(q));
    add(ok,lt+': '+(!tot?'sem valor ainda':(!F||F.ok)?'preço cobre a miscelânea (margem no alvo)':vend(q)?'vendida — preço do cliente fechado':'faltam '+R2(F.X)+' de miscelânea'),'val','.np .meter, .np .mcard',q.id)});
  const fe=p.fechamento;const nf=fe&&String(fe.nf_nome||'').trim();
  add(!!nf,'Nome na NF: '+(nf||'falta'),'pag','input[onchange*="\'nf_nome\'"]');
  /* parcelas: na venda, os títulos que o Financeiro já tem; antes, o plano de pagamento — contra o total da proposta */
  const tot=total(p);let soma=null,fonte='';const tv=vend(p)?titulosVenda(p):[];
  if(tv.length){soma=tv.reduce((a,l)=>a+(+l.valor||0),0);fonte='títulos do Financeiro'}else if(fe){const pl=plano(p);soma=pl.reduce((a,x)=>a+(+x.valor||0),0);fonte='plano de pagamento'}
  if(soma==null)add(false,'Parcelas somam o total: falta o plano de pagamento (total '+R2(tot)+')','pag','.np .legacy .card h6, .np .legacy');
  else{const dif=Math.round((soma-tot)*100)/100;add(Math.abs(dif)<0.01,Math.abs(dif)<0.01?'Parcelas somam o total: '+R2(soma)+' = '+R2(tot)+' ('+fonte+')':'Parcelas '+R2(soma)+' ≠ total '+R2(tot)+' · diferença '+R2(dif)+' ('+fonte+')','pag','.np .legacy table.tbl, .np .legacy')}
  /* v325: o Briefing entra na conferência quando já começou (não trava quem ainda não o usa) */
  if(ps.includes('brf')&&T(()=>NPBRF.comecou(p),false)){const c=T(()=>NPBRF.conta(p),null);if(c)add(c.branco===0,c.branco===0?'Briefing: '+c.resp+' de '+c.valem+' respondidas':'Briefing: faltam '+c.branco+' de '+c.valem,'brf','#brf-root .ponte button')}
  if(ps.includes('plan')){const n=(T(()=>H().planta(p),[])||[]).length+((diag(p)||{}).arquivos||[]).length;add(n>0,n?'Projeto: '+n+' arquivo'+(n>1?'s':'')+' na obra':'Projeto: nenhum arquivo ainda','plan','.np button[onclick*="upload97"]')}
  return L}

/* ═════════════ 2. DOCUMENTOS ═════════════ */
const GRUPOS=['Cliente','Projetos','Operação / Técnicos','Estoque / Compras','Financeiro'];
const SIS=['sistema','upgrade','adicional'],CAB=['cabeamento','projeto_cabeamento'],PRJ=['projeto','projeto_cabeamento'];
/* a lista do rascunho (app6.js), por tipo */
const DOCS=[
 {id:'cliente',nome:'Proposta para o cliente',ext:'pdf',g:'Cliente',d:'Capa, opções, valores, cronograma, condições de pagamento e garantias. Só nome genérico, sem custos.',cli:true,prev:true,tipos:'*'},
 {id:'pptx',nome:'Apresentação',ext:'pptx',g:'Cliente',d:'O PowerPoint da proposta (o mesmo gerador de hoje), só com nome genérico.',cli:true,tipos:[...SIS,...CAB,'acustica','focal']},
 {id:'contrato',nome:'Contrato — lista de equipamentos',ext:'pdf',g:'Cliente',d:'Partes, objeto com a lista de equipamentos (nome genérico), valor e condições, para assinatura.',cli:true,tipos:[...SIS,...CAB,'acustica']},
 {id:'diagramas',nome:'Diagramas de ligação',ext:'pdf',g:'Projetos',d:'Um diagrama por kit/ambiente, com o carimbo da obra.',tipos:SIS},
 {id:'briefing',nome:'Briefing Projetos',ext:'pdf',g:'Projetos',d:'Cadastro, plantas marcadas e lista por ambiente (com marca e modelo).',tipos:SIS},
 {id:'escopo',nome:'Escopo do projeto',ext:'pdf',g:'Projetos',d:'Ambientes, sistemas, revisões e prazos de anteprojeto e executivo.',tipos:PRJ},
 {id:'memorial',nome:'Memorial acústico',ext:'pdf',g:'Projetos',d:'Do Acoustaag Pro: ambiente, materiais e áreas.',tipos:['acustica']},
 {id:'consolidado',nome:'Consolidado',ext:'pdf',g:'Operação / Técnicos',d:'Documento sem preço para obra, estoque e cliente — o mesmo de hoje. Também em Excel interno (com preço e custo).',tipos:[...SIS,...CAB,'acustica','focal','posvenda']},
 {id:'cronograma',nome:'Cronograma de diárias',ext:'pdf',g:'Operação / Técnicos',d:'Diárias por fase e a previsão de implantação.',tipos:SIS},
 {id:'infra',nome:'Briefing de infraestrutura',ext:'pdf',g:'Operação / Técnicos',d:'Pontos, plantas e diárias de cabeamento.',tipos:CAB},
 {id:'os',nome:'Ordem de serviço',ext:'pdf',g:'Operação / Técnicos',d:'Atendimento, visitas, peças e garantia.',tipos:['posvenda']},
 {id:'estoque',nome:'Lista para o Estoque',ext:'xlsx',g:'Estoque / Compras',d:'O que reservar e o que comprar quando vender (livres no estoque hoje).',tipos:SIS},
 {id:'cabos',nome:'Lista de cabos',ext:'xlsx',g:'Estoque / Compras',d:'Modelo · metragem · de/para (trecho) para o Estoque comprar do mínimo.',tipos:CAB},
 {id:'materiais',nome:'Lista de materiais',ext:'xlsx',g:'Estoque / Compras',d:'Painéis, estrutura e portas por m².',tipos:['acustica']},
 {id:'pedido',nome:'Pedido de venda',ext:'pdf',g:'Estoque / Compras',d:'Itens, entrega ou retirada, frete — para a loja Focal.',tipos:['focal']},
 {id:'csv',nome:'Lista interna',ext:'csv',g:'Estoque / Compras',d:'Uso interno: com marca e modelo — não enviar ao cliente.',tipos:'*'},
 {id:'financeiro',nome:'Resumo para o Financeiro',ext:'pdf',g:'Financeiro',d:'Composição da venda, RT por parcela, impostos e margem.',tipos:'*'},
];
const docsDe=p=>{const t=tipo(p);return DOCS.filter(d=>d.tipos==='*'||d.tipos.includes(t))};

/* ───── bibliotecas (vendor/, com o CDN de reserva) ───── */
const LIBS={pdf:{ok:()=>!!(window.jspdf&&window.jspdf.jsPDF),src:['vendor/jspdf.umd.min.js','https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js']},
 xlsx:{ok:()=>!!window.XLSX,src:['vendor/xlsx.full.min.js','https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js']},
 /* v254b: o PowerPoint também vem junto com o sistema (antes só do CDN, na hora do clique) */
 pptx:{ok:()=>!!window.PptxGenJS,src:['vendor/pptxgen.bundle.js','https://cdnjs.cloudflare.com/ajax/libs/PptxGenJS/3.12.0/pptxgen.bundle.js']}};
const carregaJS=src=>new Promise((ok,err)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>{s.remove();err(new Error('não carregou '+src))};document.head.appendChild(s)});
async function lib(k){const L=LIBS[k];if(L.ok())return;for(const src of L.src){try{await carregaJS(src);if(L.ok())return}catch(e){}}throw new Error('Não deu para carregar o gerador de '+({pdf:'PDF',xlsx:'Excel',pptx:'PowerPoint'}[k])+'. Confira a internet e tente de novo.')}

/* ───── PDF: uma folha A4 simples (título, carimbo, textos, tabelas), só com o jsPDF ───── */
/* o jsPDF escreve em WinAnsi: o que não existe nela vira um equivalente */
const pdfTxt=s=>String(s==null?'':s).replace(/[→⇄]/g,'->').replace(/≠/g,'<>').replace(/[✓✔]/g,'ok').replace(/[−]/g,'-').replace(/×/g,'x').replace(/[^\x00-\xFF€–—‘’“”•…]/g,'');
function folha(titulo,sub){const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'mm',format:'a4',compress:false});
  const W=210,M=14,TX=[];let y=M;const F={doc,TX,get y(){return y},set y(v){y=v}};
  const quebra=h=>{if(y+h>297-M){doc.addPage();y=M;rodapeP()}};
  const rodapeP=()=>{doc.setFontSize(7.5);doc.setTextColor(120);doc.text(pdfTxt('TAAG · '+titulo+' · emitido em '+hoje()),M,297-7);doc.setTextColor(0)};
  F.texto=(s,o={})=>{const sz=o.size||10;doc.setFontSize(sz);doc.setFont('helvetica',o.bold?'bold':'normal');const ls=doc.splitTextToSize(pdfTxt(s),o.w||(W-2*M));ls.forEach(l=>{quebra(sz*0.45);doc.text(l,(o.x||M),y);y+=sz*0.42});y+=o.depois!=null?o.depois:1.5;TX.push(String(s));doc.setFont('helvetica','normal')};
  F.titulo=s=>{y+=2;F.texto(s,{size:13,bold:true,depois:2})};
  F.linha=()=>{quebra(3);doc.setDrawColor(200);doc.line(M,y,W-M,y);y+=3};
  F.pares=(pp)=>{pp.filter(x=>x&&x[1]!=null&&String(x[1])!=='').forEach(([k,v])=>{quebra(5);doc.setFontSize(9.5);doc.setFont('helvetica','bold');doc.text(pdfTxt(k),M,y);doc.setFont('helvetica','normal');const ls=doc.splitTextToSize(pdfTxt(v),W-2*M-48);ls.forEach((l,i)=>{if(i)quebra(4.5);doc.text(l,M+48,y);y+=4.3});TX.push(k+' '+v)});y+=1.5};
  /* tabela: cols=[{t:'Título',w:mm,a:'r'}], rows=[[...]] */
  F.tabela=(cols,rows,o={})=>{const ws=cols.map(c=>c.w);const lh=4.2;const head=()=>{quebra(7);doc.setFillColor(238,242,247);doc.rect(M,y-3.6,ws.reduce((a,b)=>a+b,0),6,'F');doc.setFontSize(8.5);doc.setFont('helvetica','bold');let x=M;cols.forEach((c,i)=>{doc.text(pdfTxt(c.t),c.a==='r'?x+ws[i]-1.5:x+1.5,y,{align:c.a==='r'?'right':'left'});x+=ws[i]});doc.setFont('helvetica','normal');y+=5};
    head();rows.forEach(r=>{doc.setFontSize(8.5);const cel=r.map((v,i)=>doc.splitTextToSize(pdfTxt(v),ws[i]-3));const h=Math.max(...cel.map(c=>c.length))*lh+1.2;if(y+h>297-M-4){doc.addPage();y=M;rodapeP();head()}
      if(o.negrito&&o.negrito(r))doc.setFont('helvetica','bold');let x=M;cel.forEach((c,i)=>{c.forEach((l,j)=>doc.text(l,cols[i].a==='r'?x+ws[i]-1.5:x+1.5,y+j*lh,{align:cols[i].a==='r'?'right':'left'}));x+=ws[i]});doc.setFont('helvetica','normal');
      y+=h;doc.setDrawColor(226);doc.line(M,y-3.2,M+ws.reduce((a,b)=>a+b,0),y-3.2);TX.push(r.join(' | '))});y+=3};
  F.imagem=(data,w,h)=>{try{quebra(h+2);doc.addImage(data,M,y,w,h);y+=h+2;return true}catch(e){return false}};
  F.caixa=(x,yy,w,h,t)=>{doc.setDrawColor(37,99,235);doc.setFillColor(239,246,255);doc.roundedRect(x,yy,w,h,2,2,'FD');doc.setFontSize(7.5);const ls=doc.splitTextToSize(pdfTxt(t),w-3);ls.slice(0,3).forEach((l,i)=>doc.text(l,x+w/2,yy+4.5+i*3.2,{align:'center'}));TX.push(t)};
  /* cabeçalho */
  doc.setFillColor(11,18,32);doc.rect(0,0,W,24,'F');doc.setTextColor(255);doc.setFontSize(9);doc.text('TAAG',M,9);doc.setFontSize(15);doc.setFont('helvetica','bold');doc.text(pdfTxt(titulo),M,17);doc.setFont('helvetica','normal');
  if(sub){doc.setFontSize(9);doc.text(pdfTxt(sub),W-M,17,{align:'right'})}doc.setTextColor(0);y=32;rodapeP();TX.push(titulo,sub||'');
  F.fim=nome=>({nome,blob:doc.output('blob'),texto:TX.join('\n'),paginas:doc.getNumberOfPages()});
  return F}
/* carimbo da obra (todos os documentos internos e o do cliente) */
function carimbo(F,p,extra){const o=obraDe(p);F.pares([['Cliente',clienteNome(p)],['Obra',o?('Obra '+(o.numero||'')+' · '+(o.nome||'')).trim():'—'],['Endereço',o&&o.endereco||''],['Proposta','#'+(p.numero||'')+(p.opcao?' · Opção '+p.opcao:'')+' · '+TIPON(p)],['Consultor',consultores(p).join(', ')||'—'],['Data',hoje()],...(extra||[])]);F.linha()}
const slug=s=>String(s||'').normalize('NFD').replace(/[̀-ͯ]/g,'').replace(/[^A-Za-z0-9]+/g,'-').replace(/^-|-$/g,'').slice(0,40);
const arq=(p,nome,ext)=>slug(nome)+'_'+slug(p.numero||p.id)+'_'+hoje().replace(/\//g,'-')+'.'+ext;   /* data dd-mm-aaaa no nome do arquivo */

/* foto do produto (fica no documento do cliente): dataURL guardado ou endereço; se não carregar, segue sem ela */
async function fotoDe(pr){const f=pr&&(pr.fotos||[])[0];const src=f&&(typeof f==='string'?f:(f.url||f.src||f.data));if(!src)return null;if(/^data:image\/(png|jpe?g)/i.test(src))return src;
  try{const ctl=new AbortController();const tm=setTimeout(()=>ctl.abort(),3500);const r=await fetch(src,{signal:ctl.signal});clearTimeout(tm);if(!r.ok)return null;const b=await r.blob();if(!/image\/(png|jpe?g)/i.test(b.type))return null;
    return await new Promise(ok=>{const fr=new FileReader();fr.onload=()=>ok(fr.result);fr.onerror=()=>ok(null);fr.readAsDataURL(b)})}catch(e){return null}}

/* linhas que o cliente vê de um ambiente: nome genérico + quantidade (a mesma regra da vista do cliente, v235) */
const linhasCli=b=>T(()=>window.nomeCliente.agrupa((b.itens||[])),[])||[];
const pontePartes=q=>T(()=>window.nomeCliente.ponte(q,resumo(q)),null);

/* ═════════════ geradores ═════════════ */
const G={};
G.cliente=async p=>{await lib('pdf');const F=folha('Proposta comercial','#'+(p.numero||''));const o=obraDe(p);
  F.pares([['Cliente',semMarca(clienteNome(p))],['Obra',o?semMarca(o.nome||''):'—'],['Endereço',o&&o.endereco||''],['Proposta','#'+(p.numero||'')],['Consultor',consultores(p).join(', ')||'—'],['Data de emissão',hoje()]]);F.linha();
  const g=grupo(p);for(let i=0;i<g.length;i++){const q=g[i];F.titulo((g.length>1?'Opção '+letra(q,i)+' · ':'')+'Composição');
    for(const b of blocos(q).filter(b=>!b.ocultar)){const ls=linhasCli(b);if(!ls.length)continue;F.texto(ambCli(b,q),{bold:true,size:10.5,depois:1});
      /* uma foto por linha, quando o produto tem foto */
      const fotos=[];for(const l of (b.itens||[]).filter(x=>T(()=>window.nomeCliente.mostra(x),false))){const pr=prod(l.produto_id);const n=nomeCli(pr);if(fotos.some(f=>f.n===n))continue;fotos.push({n,src:await fotoDe(pr)})}
      F.tabela([{t:'Item',w:132},{t:'Quantidade',w:50,a:'r'}],ls.map(([n,qt])=>[n,qt]));
      const fs=fotos.filter(f=>f.src);if(fs.length){let x=14;const y0=F.y;fs.slice(0,6).forEach(f=>{try{F.doc.addImage(f.src,x,y0,26,20);x+=29}catch(e){}});F.y=y0+23}}
    const X=pontePartes(q);F.texto('Valores',{bold:true,size:10.5,depois:1});
    F.tabela([{t:'',w:132},{t:'Valor',w:50,a:'r'}],[...(X?X.partes.map(x=>[x.lb,R0(x.r)]):[]),['Total',R0(X?X.total:total(q))]],{negrito:r=>r[0]==='Total'})}
  const cal=T(()=>M.calendario(p),[])||[];const LB={projeto:'Projeto',cabeamento:'Cabeamento',estrutural:'Estrutural',onoff:'Programação On/Off',instalacao:'Instalação final',progfinal:'Programação final',entrega:'Entrega técnica'};
  if(cal.length&&!['focal','posvenda'].includes(tipo(p))){F.titulo('Cronograma previsto');F.tabela([{t:'Fase',w:110},{t:'Início',w:36},{t:'Fim',w:36}],cal.map(c=>[LB[c.k]||c.k,dt(c.ini),dt(c.fim)]))}
  F.titulo('Condições de pagamento');const fe=p.fechamento;
  if(fe){F.pares([['Forma',fe.forma||''],['Método',fe.metodo||'']]);F.tabela([{t:'Título',w:100},{t:'Vencimento',w:36},{t:'Valor',w:46,a:'r'}],plano(p).map(t=>[t.categoria,dt(t.vencimento),R2(t.valor)]))}
  else F.texto('A combinar com o consultor.');
  const gar=T(()=>S.db.params.garantia,{})||{};F.titulo('Garantias');
  F.texto('Equipamentos: '+(gar.equip_meses||12)+' meses (ou o prazo do fabricante, quando maior). Mão de obra e instalação: '+(gar.mo_meses||3)+' meses a partir da entrega técnica.');
  F.texto('Esta proposta mostra só o nome genérico de cada item e não inclui custos.',{size:8.5});
  return F.fim(arq(p,'Proposta-cliente','pdf'))};
G.contrato=async p=>{await lib('pdf');const F=folha('Contrato — lista de equipamentos','#'+(p.numero||''));const fe=p.fechamento||{};const o=obraDe(p);
  F.pares([['Contratante',fe.nf_nome||semMarca(clienteNome(p))],['CPF / CNPJ',fe.nf_cpf||''],['Endereço',fe.nf_end||(o&&o.endereco)||''],['Contratada','TAAG'],['Proposta','#'+(p.numero||'')],['Data',hoje()]]);F.linha();
  F.titulo('Objeto');F.texto('Fornecimento e instalação dos equipamentos abaixo, nos ambientes indicados, conforme a proposta #'+(p.numero||'')+'.');
  blocos(p).filter(b=>!b.ocultar).forEach(b=>{const ls=linhasCli(b);if(!ls.length)return;F.texto(ambCli(b,p),{bold:true,depois:1});F.tabela([{t:'Equipamento',w:132},{t:'Quantidade',w:50,a:'r'}],ls)});
  const X=pontePartes(p);F.titulo('Valor');F.tabela([{t:'',w:132},{t:'Valor',w:50,a:'r'}],[...(X?X.partes.map(x=>[x.lb,R0(x.r)]):[]),['Total',R0(X?X.total:total(p))]],{negrito:r=>r[0]==='Total'});
  if(p.fechamento){F.titulo('Condições de pagamento');F.tabela([{t:'Título',w:100},{t:'Vencimento',w:36},{t:'Valor',w:46,a:'r'}],plano(p).map(t=>[t.categoria,dt(t.vencimento),R2(t.valor)]))}
  F.y+=14;F.texto('______________________________            ______________________________',{depois:0});F.texto('Contratante                                                         TAAG');
  return F.fim(arq(p,'Contrato','pdf'))};
G.diagramas=async p=>{await lib('pdf');const F=folha('Diagramas de ligação','#'+(p.numero||''));const d=diag(p);
  carimbo(F,p,[['Pré-vendas',d?(d.status||'')+(d.rev?' · rev. '+d.rev:''):'A fazer'],['Arquivos do diagrama',d&&(d.arquivos||[]).length?(d.arquivos||[]).map(x=>x.nome).join(' · '):'nenhum ainda']]);
  const bs=blocos(p).filter(b=>!b.ocultar&&(b.itens||[]).length);if(!bs.length)F.texto('Esta proposta não tem kits nem ambientes com equipamentos.');
  bs.forEach((b,bi)=>{if(bi)F.doc.addPage(),F.y=20;F.titulo(b.nome+(b.kit?' · kit '+b.kit:''));F.texto('Carimbo: Obra '+((obraDe(p)||{}).numero||'—')+' · Proposta #'+(p.numero||'')+' · '+hoje(),{size:8.5});
    /* o ambiente (bloco) no centro; cada equipamento ligado a ele */
    const its=(b.itens||[]).filter(l=>!l.ocultar&&(+l.qtd||0)>0);const y0=F.y+4;const cx=105;F.caixa(cx-30,y0,60,12,b.nome);
    const por=4,w=42,h=13;its.slice(0,24).forEach((l,i)=>{const pr=prod(l.produto_id);const r=Math.floor(i/por),c=i%por;const x=14+c*(w+3),yy=y0+24+r*(h+8);F.doc.setDrawColor(148,163,184);F.doc.line(cx,y0+12,x+w/2,yy);F.caixa(x,yy,w,h,nq(l.qtd)+'× '+nomeInt(pr))});
    F.y=y0+24+Math.ceil(Math.min(its.length,24)/por)*(h+8)+4;if(its.length>24)F.texto('… e mais '+(its.length-24)+' itens (lista completa no Briefing Projetos).',{size:8.5})});
  return F.fim(arq(p,'Diagramas','pdf'))};
const listaInt=(F,p,comPreco)=>blocos(p).filter(b=>!b.ocultar).forEach(b=>{const its=(b.itens||[]).filter(l=>!l.ocultar);F.texto(b.nome+(b.kit?' · kit '+b.kit:''),{bold:true,depois:1});
  if(!its.length){F.texto('só serviço',{size:8.5});return}
  F.tabela(comPreco?[{t:'Modelo',w:78},{t:'Marca',w:30},{t:'Qtd',w:16,a:'r'},{t:'Unit.',w:28,a:'r'},{t:'Total',w:30,a:'r'}]:[{t:'Modelo',w:92},{t:'Marca',w:34},{t:'Categoria',w:40},{t:'Qtd',w:16,a:'r'}],
   its.map(l=>{const pr=prod(l.substituto||l.produto_id);return comPreco?[nomeInt(pr),pr&&pr.marca||'',nq(l.qtd),R2(l.preco_unit),R2(linhaTot(l))]:[nomeInt(pr),pr&&pr.marca||'',pr&&(pr.categoria_comercial||pr.categoria)||'',nq(l.qtd)]}))});
const diasTab=(F,p)=>{const s=T(()=>M.serv(p),null);if(!s)return;const D=T(()=>DISC,['projeto','estrutural','instalacao','programacao']);F.tabela([{t:'Fase',w:110},{t:'Diárias',w:36,a:'r'}],D.map(k=>[T(()=>RATE[k].lb,k),nq((s.dias||{})[k])]).concat([['Total',nq(D.reduce((a,k)=>a+(+(s.dias||{})[k]||0),0))]]),{negrito:r=>r[0]==='Total'})};
G.briefing=async p=>{await lib('pdf');const F=folha('Briefing Projetos','#'+(p.numero||''));const o=obraDe(p);
  carimbo(F,p,[['Parceiro e RT',T(()=>H().rtTexto(p),'')],['Distância / porte',(p.distancia||'')+' · '+(p.porte||'')]]);
  if(p.briefing||(o&&o.briefing)){F.titulo('O que o arquiteto trouxe do cliente');F.texto(p.briefing||o.briefing)}
  F.titulo('Plantas marcadas');const fs=T(()=>H().planta(p),[])||[];F.tabela([{t:'Arquivo',w:80},{t:'Entregável',w:46},{t:'Rev.',w:14},{t:'Data',w:24},{t:'Quem',w:18}],fs.length?fs.map(f=>[f.nome,f.entregavel||'',f.rev||'',dt(f.data),f.por||'']):[['nenhuma planta ainda','','','','']]);
  F.titulo('Lista por ambiente');listaInt(F,p,false);F.titulo('Diárias por fase');diasTab(F,p);
  T(()=>window.NPBRF&&NPBRF.pdf(F,p));/* v325 */return F.fim(arq(p,'Briefing-Projetos','pdf'))};
G.escopo=async p=>{await lib('pdf');const F=folha('Escopo do projeto','#'+(p.numero||''));const c=T(()=>compDe(p),null)||p.comp||{};const R=resumo(p);
  carimbo(F,p);F.titulo('Projeto');F.pares([['Honorário',R2(+p.honorarios||(R.s&&R.s.venda)||R.tot)],['Revisões do executivo',String(p.revisoes_vendidas!=null?p.revisoes_vendidas:3)],['Entregáveis',(p.entregaveis||[]).join(' · ')||'—'],
    ['Partes',Object.entries(c).filter(([,v])=>v&&v.on).map(([k])=>({projeto:'Projeto',cabeamento:'Cabeamento',sistema:'Sistema'}[k]||k)).join(' · ')||'Projeto']]);
  if(p.escopo){F.titulo('Escopo');F.texto(p.escopo)}
  const bs=blocos(p).filter(b=>!b.ocultar);if(bs.length){F.titulo('Ambientes e sistemas');F.tabela([{t:'Ambiente',w:100},{t:'Itens',w:40,a:'r'}],bs.map(b=>[b.nome,String((b.itens||[]).length)]))}
  const cal=T(()=>M.calendario(p),[])||[];const pj=cal.find(x=>x.k==='projeto');F.titulo('Prazos');F.pares([['Anteprojeto',pj?dt(pj.ini)+' a '+dt(pj.fim):'a definir'],['Executivo',pj?'até '+dt(pj.fim):'a definir']]);
  T(()=>window.NPBRF&&NPBRF.pdf(F,p));/* v325 */return F.fim(arq(p,'Escopo-projeto','pdf'))};
G.memorial=async p=>{await lib('pdf');const F=folha('Memorial acústico','#'+(p.numero||''));const r=acuRec(p);
  carimbo(F,p,[['Acoustaag Pro',r?('orçamento '+(r.id||'')+(r.atualizada_em?' · '+dt(r.atualizada_em):'')):(p.xl&&p.xl.arquivo)||'sem orçamento vinculado']]);
  if(r){F.titulo('Ambiente');F.pares(Object.entries(r.ambiente||{}).filter(([,v])=>v!=null&&typeof v!=='object').map(([k,v])=>[k,typeof v==='number'?nq(v):String(v)]));
    if(r.setup&&typeof r.setup==='object'){F.titulo('Parâmetros');F.pares(Object.entries(r.setup).filter(([,v])=>v!=null&&typeof v!=='object').map(([k,v])=>[k,typeof v==='number'?nq(v):String(v)]))}
    F.titulo('Materiais e áreas');F.tabela([{t:'Material',w:112},{t:'Qtd',w:30,a:'r'},{t:'Unid.',w:20}],(r.itens||[]).map(i=>[i.descricao,nq(i.quantidade),i.unidade||'']))}
  else{F.titulo('Materiais e áreas (da proposta)');listaInt(F,p,false)}
  return F.fim(arq(p,'Memorial-acustico','pdf'))};
G.consolidado=async p=>{await lib('pdf');const F=folha('Consolidado — sem preço','#'+(p.numero||''));carimbo(F,p);
  /* a mesma tabela do Consolidado de hoje: blocos e linhas com “ocultar” não aparecem; cada linha com o número da proposta */
  blocos(p).filter(b=>!b.ocultar).forEach(b=>{F.texto(b.nome,{bold:true,depois:1});const its=(b.itens||[]).filter(l=>!l.ocultar);
    F.tabela([{t:'Modelo',w:72},{t:'Qtd',w:14,a:'r'},{t:'Tipo',w:36},{t:'Marca',w:34},{t:'Nº proposta',w:26}],its.length?its.map(l=>{const pr=prod(l.substituto||l.produto_id);return [nomeInt(pr),nq(l.qtd),pr&&pr.tipo||'',pr&&pr.marca||'',l.numero_proposta||p.numero||'']}):[['só serviço','','','','']])});
  return F.fim(arq(p,'Consolidado','pdf'))};
G.cronograma=async p=>{await lib('pdf');const F=folha('Cronograma de diárias','#'+(p.numero||''));carimbo(F,p,[['Porte',p.porte||''],['Distância',p.distancia||'']]);
  F.titulo('Diárias por fase');diasTab(F,p);const cal=T(()=>M.calendario(p),[])||[];const LB={projeto:'Projeto',cabeamento:'Cabeamento',estrutural:'Estrutural',onoff:'Programação On/Off',instalacao:'Instalação final',progfinal:'Programação final',entrega:'Entrega técnica'};
  F.titulo('Previsão de implantação');F.tabela([{t:'Fase',w:110},{t:'Início',w:36},{t:'Fim',w:36}],cal.map(c=>[LB[c.k]||c.k,dt(c.ini),dt(c.fim)]));
  return F.fim(arq(p,'Cronograma','pdf'))};
G.infra=async p=>{await lib('pdf');const F=folha('Briefing de infraestrutura','#'+(p.numero||''));carimbo(F,p);
  F.titulo('Pontos e cabos por trecho');listaInt(F,p,false);F.titulo('Plantas');const fs=T(()=>H().planta(p),[])||[];F.tabela([{t:'Arquivo',w:110},{t:'Entregável',w:46},{t:'Data',w:26}],fs.length?fs.map(f=>[f.nome,f.entregavel||'',dt(f.data)]):[['nenhuma planta ainda','','']]);
  F.titulo('Diárias de cabeamento');diasTab(F,p);T(()=>window.NPBRF&&NPBRF.pdf(F,p));/* v325 */return F.fim(arq(p,'Briefing-infraestrutura','pdf'))};
G.os=async p=>{await lib('pdf');const F=folha('Ordem de serviço','#'+(p.numero||''));const a=typeof p.at==='object'&&p.at?p.at:{};const gar=T(()=>S.db.params.garantia,{})||{};
  carimbo(F,p,[['Atendimento',a.name||a.numero||a.id||(typeof p.at==='string'?p.at:'')],['Tipo',a.proposal_type||''],['Executor',(a.fonteAT&&a.fonteAT.executor)||''],['Situação',a.open_status||p.estado||'']]);
  F.titulo('Visitas e serviço');F.pares([['Valor do atendimento',R2(total(p))],['Pago em',dt(a.pago_em)],['Pendência',a.pendencia||'']]);
  F.titulo('Peças');const its=blocos(p).flatMap(b=>(b.itens||[]).filter(l=>!l.ocultar));F.tabela([{t:'Peça',w:112},{t:'Marca',w:40},{t:'Qtd',w:30,a:'r'}],its.length?its.map(l=>{const pr=prod(l.produto_id);return [nomeInt(pr),pr&&pr.marca||'',nq(l.qtd)]}):[['sem peças','','']]);
  F.titulo('Garantia');F.texto('Peças: '+(gar.equip_meses||12)+' meses · mão de obra: '+(gar.mo_meses||3)+' meses.');
  return F.fim(arq(p,'Ordem-de-servico','pdf'))};
G.pedido=async p=>{await lib('pdf');const F=folha('Pedido de venda — Focal','#'+(p.numero||''));const fe=p.fechamento||{};
  carimbo(F,p,[['Entrega',p.entrega||fe.entrega||'a combinar'],['Frete',p.frete!=null?R2(p.frete):(fe.frete!=null?R2(fe.frete):'a combinar')]]);
  F.titulo('Itens');listaInt(F,p,true);const X=pontePartes(p);F.tabela([{t:'',w:132},{t:'Valor',w:50,a:'r'}],[...(X?X.partes.map(x=>[x.lb,R0(x.r)]):[]),['Total',R0(X?X.total:total(p))]],{negrito:r=>r[0]==='Total'});
  return F.fim(arq(p,'Pedido-de-venda','pdf'))};
G.financeiro=async p=>{await lib('pdf');const F=folha('Resumo para o Financeiro','#'+(p.numero||''));const R=resumo(p);const rt=+T(()=>H().rtNum(p),+p.rt||0)||0;const bon=+p.bonificacao||0;
  carimbo(F,p,[['Parceiro e RT',T(()=>H().rtTexto(p),'')],['Situação',p.estado||'']]);
  F.titulo('Composição da venda');F.tabela([{t:'',w:132},{t:'Valor',w:50,a:'r'}],[['Equipamentos (com miscelânea)',R2(R.e&&R.e.venda)],['Mão de obra',R2(R.s&&R.s.venda)],...(+p.ajuste?[['Ajuste',R2(p.ajuste)]]:[]),['Total',R2(R.tot)]],{negrito:r=>r[0]==='Total'});
  F.titulo('Impostos, RT e margem');F.tabela([{t:'',w:132},{t:'Valor',w:50,a:'r'}],[['Impostos sobre equipamentos',R2(R.impE)],['Impostos sobre mão de obra',R2(R.impS)],['RT '+pct(rt),R2(R.rt)],['Custo de equipamentos',R2(R.e&&R.e.custo)],['Custo de mão de obra',R2(R.s&&R.s.custo)],['Margem TAAG',R2(R.margem)+(R.mg==null?'':' · '+pct(R.mg*100))]]);
  const tv=vend(p)?titulosVenda(p):[];const linhas=tv.length?tv.map(l=>({categoria:l.categoria||'Título',vencimento:l.vencimento,valor:+l.valor||0})):plano(p);
  F.titulo('Parcelas e RT por parcela'+(tv.length?' (títulos do Financeiro)':''));
  F.tabela([{t:'Título',w:66},{t:'Vencimento',w:28},{t:'Valor',w:32,a:'r'},{t:'Bonif. '+pct(bon),w:28,a:'r'},{t:'RT '+pct(rt),w:28,a:'r'}],linhas.length?linhas.map(t=>[t.categoria,dt(t.vencimento),R2(t.valor),R2(t.valor*bon/100),R2(t.valor*rt/100)]).concat([['Total','',R2(linhas.reduce((a,t)=>a+t.valor,0)),'','']]):[['sem plano de pagamento','','','','']],{negrito:r=>r[0]==='Total'});
  return F.fim(arq(p,'Resumo-Financeiro','pdf'))};
/* ───── Excel ───── */
const xls=async(p,nome,abas)=>{await lib('xlsx');const wb=XLSX.utils.book_new();const tx=[];abas.forEach(([n,rows])=>{XLSX.utils.book_append_sheet(wb,XLSX.utils.aoa_to_sheet(rows),n.slice(0,31));rows.forEach(r=>tx.push(r.join(' | ')))});
  const out=XLSX.write(wb,{bookType:'xlsx',type:'array'});return {nome:arq(p,nome,'xlsx'),blob:new Blob([out],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}),texto:tx.join('\n')}};
const cab=p=>[['Proposta','#'+(p.numero||'')],['Cliente',clienteNome(p)],['Obra',T(()=>{const o=obraDe(p);return o?('Obra '+(o.numero||'')+' · '+(o.nome||'')).trim():''},'')],['Emitido em',hoje()],[]];
const livres=pid=>{const U=S.db.unidades||[];return U.filter(u=>u&&u.produto_id===pid&&u.estado!=='baixado'&&T(()=>bucketOf(u)==='livre',!u.reserva&&!u.obra_id)).length};
G.estoque=async p=>{const m=new Map();blocos(p).filter(b=>!b.ocultar).forEach(b=>(b.itens||[]).filter(l=>!l.ocultar).forEach(l=>{const id=l.substituto||l.produto_id;const x=m.get(id)||{q:0,amb:new Set()};x.q+=+l.qtd||0;x.amb.add(b.nome);m.set(id,x)}));
  const rows=[...m.entries()].map(([id,x])=>{const pr=prod(id);const lv=medido(pr)?'':livres(id);const comprar=medido(pr)?'':Math.max(0,x.q-lv);return [nomeInt(pr),pr&&pr.marca||'',pr&&pr.categoria||'',medido(pr)?'medido (m)':'unidade',x.q,lv,comprar,[...x.amb].join(' · ')]});
  return xls(p,'Lista-Estoque',[['Estoque',[...cab(p),['Produto','Marca','Categoria de estoque','Controle','Na proposta','Livres no estoque hoje','A comprar','Ambientes'],...rows]]])};
G.cabos=async p=>{const rows=[];blocos(p).filter(b=>!b.ocultar).forEach(b=>(b.itens||[]).filter(l=>!l.ocultar).forEach(l=>{const pr=prod(l.produto_id);if(!pr)return;const cabo=medido(pr)||/cabo|bobina/i.test((pr.categoria||'')+' '+pr.nome);if(!cabo)return;rows.push([nomeInt(pr),pr.marca||'',+l.qtd||0,pr.unidade||'m',b.nome])}));
  return xls(p,'Lista-cabos',[['Cabos',[...cab(p),['Modelo','Marca','Metragem','Unid.','De/para (trecho)'],...(rows.length?rows:[['sem cabos nesta proposta','','','','']])]]])};
G.materiais=async p=>{const r=acuRec(p);const rows=r?(r.itens||[]).map(i=>[i.descricao,i.unidade||'',+i.quantidade||0,i.tipo||'']):blocos(p).flatMap(b=>(b.itens||[]).filter(l=>!l.ocultar).map(l=>{const pr=prod(l.produto_id);return [nomeInt(pr),pr&&pr.unidade||'',+l.qtd||0,b.nome]}));
  return xls(p,'Lista-materiais',[['Materiais',[...cab(p),['Material','Unid.','Quantidade',r?'Tipo':'Ambiente'],...rows]]])};
G.consolidado_xlsx=async p=>{const R=resumo(p);const rows=[];blocos(p).filter(b=>!b.ocultar).forEach(b=>(b.itens||[]).filter(l=>!l.ocultar).forEach(l=>{const pr=prod(l.substituto||l.produto_id);rows.push([b.nome,nomeInt(pr),pr&&pr.marca||'',pr&&pr.tipo||'',+l.qtd||0,+l.preco_unit||0,+l.misc||0,Math.round(linhaTot(l)*100)/100,+l.custo_unit||0,Math.round((+l.qtd||0)*(+l.custo_unit||0)*100)/100,l.numero_proposta||p.numero||''])}));
  return xls(p,'Excel-interno',[['Linhas',[...cab(p),['Ambiente','Modelo','Marca','Tipo','Qtd','Preço unit.','Miscelânea','Total da linha','Custo unit.','Custo total','Nº proposta'],...rows]],
   ['Resumo',[...cab(p),['Equipamentos (com misc)',Math.round((R.e&&R.e.venda||0)*100)/100],['Mão de obra',Math.round((R.s&&R.s.venda||0)*100)/100],['Total',Math.round((R.tot||0)*100)/100],['Margem TAAG',Math.round((R.margem||0)*100)/100],['Margem %',R.mg==null?'':Math.round(R.mg*10000)/100]]]])};
/* os geradores de hoje (só disparam o download — o arquivo é o mesmo de sempre) */
/* v254b (Bruno, 30/11: “Gerar .pptx não funciona” no ar). O gerador de hoje (__gerarPPT) baixa o arquivo sozinho alguns segundos
   depois do clique — o navegador já não liga o download ao clique e pode barrá-lo (“vários downloads automáticos”), e a biblioteca
   vinha só do CDN. Agora: a biblioteca vem de vendor/; o arquivo é pego como Blob (o mesmo conteúdo do gerador de hoje) e baixado
   por nós, e o cartão mostra o link “⬇ Baixar” — clicar nele é um clique novo, que o navegador nunca barra. */
G.pptx=async p=>{await lib('pptx');const P=window.PptxGenJS.prototype;const wf=P.writeFile;let cap=null;let aviso='';
  const t0=window.toast;window.toast=function(m,bad){if(bad)aviso=String(m);return t0.apply(this,arguments)};
  P.writeFile=async function(o){const nome=(o&&(o.fileName||o))||'Apresentacao.pptx';const blob=await this.write({outputType:'blob'});cap={nome:String(nome),blob};return cap.nome};
  /* o gerador de hoje anota a apresentação no histórico da proposta (put) ANTES de escrever o arquivo: se uma regra de gravação recusar
     essa anotação, o arquivo não saía. Agora a anotação é secundária — o arquivo sai sempre, e o cartão diz se a anotação falhou. */
  const put0=window.put;let nota='';if(typeof put0==='function')window.put=function(t,row){try{return put0.apply(this,arguments)}catch(e){if(t==='propostas'&&row&&row.id===p.id){nota=String(e&&e.message||e);return row}throw e}};
  try{await window.__gerarPPT(p.id)}catch(e){throw new Error('A apresentação não foi gerada: '+String(e&&e.message||e))}finally{P.writeFile=wf;window.toast=t0;if(typeof put0==='function')window.put=put0}
  if(!cap)throw new Error('A apresentação não foi gerada'+(aviso?': '+aviso:'.'));if(nota)cap.nota='o arquivo saiu, mas o histórico de apresentações não foi anotado: '+nota;return cap};
/* lista interna (.csv): marca e modelo; números pt-BR (vírgula decimal, como o Excel em português abre) e o total da linha com a miscelânea dela */
G.csv=async p=>{const R=resumo(p);const q=v=>'"'+String(v==null?'':v).replace(/"/g,'""')+'"';const rows=[['Ambiente','Produto','Marca','Qtd','Unitário','Miscelânea','Total da linha','Nº proposta']];
  blocos(p).forEach(b=>(b.itens||[]).forEach(l=>{const pr=prod(l.produto_id)||{};rows.push([b.nome,pr.nome||l.produto_id,pr.marca||'',nq(l.qtd),n2(l.preco_unit),n2(l.misc),n2(linhaTot(l)),l.numero_proposta||p.numero||''])}));
  rows.push([],['Equipamentos (com miscelânea)','','','','','',n2(R.e&&R.e.venda),''],['Mão de obra','','','','','',n2(R.s&&R.s.venda),''],['Total da proposta','','','','','',n2(R.tot),'']);
  const csv='\ufeff'+rows.map(r=>r.map(q).join(';')).join('\r\n');return {nome:arq(p,'Lista-interna','csv'),blob:new Blob([csv],{type:'text/csv;charset=utf-8'}),texto:rows.map(r=>r.join(' | ')).join('\n')}};

/* baixar */
function baixa(f){if(!f||f.externo||!f.blob)return;const a=document.createElement('a');a.href=URL.createObjectURL(f.blob);a.download=f.nome;document.body.appendChild(a);a.click();setTimeout(()=>{URL.revokeObjectURL(a.href);a.remove()},4000)}
/* o que foi gerado nesta sessão (só na memória da página — o Aprender fazendo confere por aqui; nada vai para a Base) */
const FEITOS={},ARQS={};
async function gera(pid,docId,soGerar){const p=prop(pid);if(!p)throw new Error('Proposta não encontrada.');const g=G[docId];if(!g)throw new Error('Documento desconhecido: '+docId);
  const f=await g(p);if(!f||!f.blob||!f.blob.size)throw new Error('O arquivo saiu vazio.');
  if(!soGerar){baixa(f);FEITOS[docId+':'+pid]=Date.now();const k=pid+'|'+docId;if(ARQS[k])try{URL.revokeObjectURL(ARQS[k].url)}catch(e){}ARQS[k]={nome:f.nome,url:URL.createObjectURL(f.blob),n:f.blob.size,quando:new Date(),nota:f.nota||''}}return f}
/* o que aparece no cartão depois de gerar: o link do arquivo (um clique novo baixa de novo) ou o erro, no próprio cartão */
const kb=n=>(n<1024?n+' B':(Math.round(n/102.4)/10).toLocaleString('pt-BR')+' KB');
function linhaArq(pid,docId){const a=ARQS[pid+'|'+docId];return a?`<div class="arq-ok">✓ Gerado às ${String(a.quando.getHours()).padStart(2,'0')}:${String(a.quando.getMinutes()).padStart(2,'0')} · <a href="${a.url}" download="${E(a.nome)}">⬇ Baixar ${E(a.nome)}</a> <span style="color:#64748b">(${kb(a.n)})</span>${a.nota?`<div style="color:#92400e">${E(a.nota)}</div>`:''}</div>`:''}
function marcaCartao(pid,docId,html){const c=document.querySelector('.np .v254 .doc[data-card="'+(docId==='consolidado_xlsx'?'consolidado':docId)+'"]');if(!c)return;let d=c.querySelector('.arq-st[data-doc="'+docId+'"]');if(!d){d=document.createElement('div');d.className='arq-st';d.dataset.doc=docId;c.insertBefore(d,c.querySelector('.bt'))}d.innerHTML=html}

/* ═════════════ a tela ═════════════ */
const CSS=`.np .v254 .checks{display:grid;grid-template-columns:1fr 1fr;gap:8px 24px;margin-top:12px}
.np .v254 .ck{display:flex;gap:10px;align-items:center;font-size:13.5px;text-align:left;background:none;border:0;padding:4px 6px;border-radius:8px;cursor:pointer;color:inherit}.np .v254 .ck:hover{background:#f1f5f9}
.np .v254 .ck i{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-style:normal;font-size:12px;font-weight:700;flex:none}
.np .v254 .ck.y i{background:#dcfce7;color:#16a34a}.np .v254 .ck.n i{background:#fef3c7;color:#b45309}.np .v254 .ck.n{color:#92400e}
.np .v254 .stat{display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;border-radius:999px;padding:4px 10px}.np .v254 .stat.wait{background:#fef3c7;color:#92400e}.np .v254 .stat.ok{background:#dcfce7;color:#166534}
.np .v254 .gtit{font-size:12px;font-weight:700;letter-spacing:.08em;text-transform:uppercase;color:#7c3aed;margin:16px 0 8px}
.np .v254 .docs{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.np .v254 .doc{border:1px solid #e2e8f0;border-radius:14px;background:#fff;padding:14px;display:flex;flex-direction:column;gap:6px}
.np .v254 .doc .ty{font-family:ui-monospace,monospace;font-size:12px;color:#64748b}.np .v254 .doc b{font-size:15px}.np .v254 .doc p{margin:0;font-size:12.5px;color:#64748b;flex:1}
.np .v254 .doc .who{font-size:11.5px;font-weight:600;color:#7c3aed}.np .v254 .doc .bt{display:flex;gap:6px;flex-wrap:wrap;margin-top:4px}
.np .v254 .doc details{font-size:12px}.np .v254 .doc details .tbl{font-size:11.5px}
@media (max-width:1100px){.np .v254 .docs{grid-template-columns:1fr 1fr}}@media (max-width:720px){.np .v254 .docs,.np .v254 .checks{grid-template-columns:1fr}}
.np .v254 .arq-ok{font-size:12px;color:#166534}.np .v254 .arq-ok a{font-weight:600}.np .v254 .arq-err{font-size:12px;color:#b42318;font-weight:600}
.np .v254-alvo{outline:3px solid #f59e0b!important;outline-offset:3px;border-radius:6px;transition:outline-color .3s}`;
const css=()=>{if(!document.getElementById('v254-css')){const s=document.createElement('style');s.id='v254-css';s.textContent=CSS;document.head.appendChild(s)}};

function consolidadoTabela(p){return blocos(p).filter(b=>!b.ocultar).map(b=>`<div style="margin-top:6px"><b>${E(b.nome)}</b><table class="tbl"><thead><tr><th>Modelo</th><th>Qtd</th><th>Tipo</th><th>Marca</th><th>Nº proposta</th></tr></thead><tbody>${(b.itens||[]).filter(l=>!l.ocultar).map(l=>{const pr=prod(l.substituto||l.produto_id)||{};return `<tr><td>${E(pr.nome||l.produto_id)}</td><td>${E(nq(l.qtd))}</td><td>${E(pr.tipo||'')}</td><td>${E(pr.marca||'')}</td><td class="mono">${E(l.numero_proposta||p.numero)}</td></tr>`}).join('')||'<tr><td colspan="5" class="sub">só serviço</td></tr>'}</tbody></table></div>`).join('')}
function cartao(p,d){const pid=J(p.id);const bt=[];
  if(d.prev)bt.push(`<button class="btn2" onclick="NP.cliente(${pid})">👁 Ver como o cliente vê</button>`);
  if(d.id==='consolidado'){bt.push(`<button class="btn2 pri" data-doc="consolidado" onclick="NPARQ.baixar(${pid},'consolidado',this)">PDF sem preço</button>`,`<button class="btn2" data-doc="consolidado_xlsx" onclick="NPARQ.baixar(${pid},'consolidado_xlsx',this)">Excel interno (.xlsx)</button>`);
    if(vend(p))bt.push(`<button class="btn2" onclick="location.hash='#/consolidado/${E(p.id)}'">Versões do consolidado</button>`)}
  else bt.push(`<button class="btn2 pri" data-doc="${d.id}" onclick="NPARQ.baixar(${pid},'${d.id}',this)">Gerar .${d.ext}</button>`);
  if(d.id==='pptx')bt.push(`<button class="btn2" onclick="__pptPick(${pid})">📎 Anexar apresentação feita à mão</button>`);
  const ppts=d.id==='pptx'&&(p.ppts||[]).length?`<table class="tbl" style="font-size:12px;margin-top:4px"><tbody>${p.ppts.map((x,i)=>`<tr><td>${E(x.nome)}</td><td>${E(dt(x.data))}</td><td>${E(x.por||'')}</td><td style="text-align:right"><button class="lnk" style="color:#dc2626" onclick="run(()=>A.removerPPT(${pid},${i}),'Removido')">remover</button></td></tr>`).join('')}</tbody></table>`:'';
  const tab=d.id==='consolidado'?`<details><summary>ver a tabela do consolidado</summary><div class="sub" style="margin:4px 0">Blocos e linhas com "ocultar" não aparecem. Cada linha carrega o número da proposta.</div>${consolidadoTabela(p)}</details>`:'';
  const feitos=[d.id].concat(d.id==='consolidado'?['consolidado_xlsx']:[]).map(x=>{const h=linhaArq(p.id,x);return h?`<div class="arq-st" data-doc="${x}">${h}</div>`:''}).join('');
  return `<div class="doc" data-card="${d.id}"><span class="ty">.${d.ext}${d.cli?' · nome genérico':d.id==='pptx'?'':' · interno'}</span><b>${E(d.nome)}</b><p>${E(d.d)}</p><span class="who">para: ${E(d.g)}</span>${tab}${ppts}${feitos}<div class="bt">${bt.join('')}</div></div>`}
function envio(p){const vs=p.versoes||[];const num=String(p.numero||'');
  return `<div class="ccard"><div class="section-t" style="font-weight:700;margin-bottom:6px">🔗 Envio ao cliente</div><div style="display:grid;grid-template-columns:1fr 1fr;gap:16px">
  <div><div style="font-size:12px;color:#64748b">Link seguro para o cliente</div><div class="mono" style="font-size:12.5px">systaag.taagbrasil.com.br/p/${E(num)}-${E(p.opcao||'A')} · senha ${E(num.slice(-4))}</div><div style="font-size:12px;color:#64748b;margin-top:2px">Rastreamento: envio e primeira visualização por versão.</div></div>
  <div><div style="font-size:12px;color:#64748b">Histórico de versões</div>${vs.length?`<table class="tbl" style="font-size:12px"><thead><tr><th>v</th><th>Data</th><th>O que mudou</th><th>Vista</th></tr></thead><tbody>${vs.map(v=>`<tr><td class="mono">v${E(v.n)}</td><td>${E(dt(v.data))}</td><td>${E(v.oque||'')}</td><td>${v.visto?E(dt(v.visto)):'não aberta'}</td></tr>`).join('')}</tbody></table>`:'<div style="font-size:12.5px">Nenhuma versão enviada.</div>'}</div></div></div>`}
function tela(p0){css();const p=prop(p0.id)||p0;const ck=conferencia(p.id);const ok=ck.filter(x=>x.ok).length;const h=H();
  const intro=T(()=>h.intro('Arquivos gerados','Último passo: confira e gere os documentos de cada departamento'+(vend(p)?' — também numa proposta vendida em andamento.':'.')),'');
  const lista=docsDe(p);
  const docs=GRUPOS.map(g=>{const ds=lista.filter(d=>d.g===g);return ds.length?`<div class="gtit">${E(g)}</div><div class="docs">${ds.map(d=>cartao(p,d)).join('')}</div>`:''}).join('');
  return `<div class="v254">${intro}
  <div class="ccard" data-conf="1"><div style="display:flex;justify-content:space-between;align-items:center"><div style="font-weight:800;font-size:15px">✅ Conferência</div><span class="stat ${ok===ck.length?'ok':'wait'}" data-conta="${ok}/${ck.length}">${ok} de ${ck.length} ok</span></div>
   <div class="checks">${ck.map((c,i)=>`<button type="button" class="ck ${c.ok?'y':'n'}" data-ok="${c.ok?1:0}" title="Abrir ${E(T(()=>h.PASSOS[c.passo].t,c.passo))}" onclick="NPARQ.ir(${J(c.pid)},'${c.passo}',${J(c.campo)})"><i>${c.ok?'✓':'!'}</i>${E(c.txt)}</button>`).join('')}</div></div>
  <div style="font-weight:800;font-size:15px;margin:18px 0 0">📄 Documentos · ${E(TIPON(p))}</div>${docs}
  ${envio(p)}</div>`}/* a linha “← anterior / Próximo →” é da moldura da tela (v234), uma só — v254b: aqui ela saía de novo */

/* levar ao passo e ao campo que resolve */
let ULTIMO_IR=null;
function ir(pid,passo,campo){ULTIMO_IR={pid,passo,campo,quando:Date.now()};const atual=(location.hash.match(/^#\/editor\/([^/?]+)/)||[])[1];const vai=()=>{try{NP.go(pid,passo)}catch(e){}setTimeout(()=>marca(campo),350)};
  if(atual!==pid){location.hash='#/editor/'+pid;setTimeout(vai,500)}else vai()}
function marca(campo){if(!campo)return null;let el=null;for(const c of String(campo).split(',')){try{el=[...document.querySelectorAll(c.trim())].find(e=>e.getBoundingClientRect().width>0);if(el)break}catch(e){}}
  if(!el)return null;try{el.scrollIntoView({block:'center'});el.classList.add('v254-alvo');setTimeout(()=>el.classList.remove('v254-alvo'),2600);if(/^(INPUT|SELECT|TEXTAREA)$/.test(el.tagName)&&!el.disabled)el.focus()}catch(e){}return el}
async function baixar(pid,docId,btn){const t0=btn&&btn.textContent;try{if(btn){btn.disabled=true;btn.textContent='gerando…'}marcaCartao(pid,docId,'<div style="color:#64748b">gerando…</div>');
  const f=await gera(pid,docId);marcaCartao(pid,docId,linhaArq(pid,docId));try{toast('Gerado: '+f.nome)}catch(e){}}
  catch(e){const m=String(e&&e.message||e);marcaCartao(pid,docId,'<div class="arq-err">✗ '+E(m)+'</div>');try{toast(m,true)}catch(_){}}finally{if(btn){btn.disabled=false;btn.textContent=t0}}}

window.NPARQ={tela,conferencia,docsDe,DOCS,GRUPOS,gera,baixar,ir,marca,G,lib,feito:(doc,pid)=>!!FEITOS[doc+':'+pid],ultimoIr:()=>ULTIMO_IR};
})();
/* v254e (01/12/2026) · CLIQUE QUE SE PERDIA NA TELA DA PROPOSTA
   A auditoria achou: digitar num campo e, sem sair dele, clicar num botão (ex.: um passo) não fazia nada — 0 de 8. Ao apertar o mouse,
   o campo perde o foco, a mudança é gravada e a tela se redesenha antes de o mouse soltar: o clique cai num botão que já não existe.
   Agora: se o botão apertado foi trocado pelo redesenho, o clique vai para o botão equivalente (mesma ação) na tela nova — uma vez só. */
(function(){if(window.__v254e)return;window.__v254e=true;let pend=null;
  const sig=b=>b&&(b.getAttribute('onclick')||b.getAttribute('href')||'');
  /* lembra o botão apertado; se a tela se redesenhar antes de soltar (ex.: gravação do campo que perdeu o foco), o clique vai para o equivalente */
  document.addEventListener('pointerdown',e=>{const b=e.target&&e.target.closest&&e.target.closest('.np button, .np a[href], .np [onclick]');pend=null;const s=sig(b);if(b&&s)pend={s,el:b,t:Date.now()}},true);
  document.addEventListener('click',e=>{if(pend&&pend.el.isConnected&&(e.target===pend.el||pend.el.contains(e.target)))pend=null},true);
  document.addEventListener('pointerup',()=>{if(!pend)return;const p=pend;setTimeout(()=>{if(pend!==p)return;pend=null;if(p.el.isConnected||Date.now()-p.t>8000)return;
    const n=[...document.querySelectorAll('.np button, .np a[href], .np [onclick]')].find(x=>sig(x)===p.s);if(n)n.click()},120)},true)})();
