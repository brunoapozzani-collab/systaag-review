// AUDITORIA — TODAS AS PROPOSTAS REAIS, SÓ LEITURA (v254b, 30/11/2026) — teste permanente
// Uso: node audita-populacao.cjs <url-da-build> <saida.json>
// Para cada proposta real (todas): cada passo desenhado (abre? algo repetido? erro?), a Conferência (x de y = linhas), a vista do cliente
// (sem marca/modelo, total do motor) e TODOS os cartões de documento gerados e ABERTOS com um leitor independente na página:
// PDF → pdf.js · xlsx → SheetJS (leitura) · pptx → JSZip · csv → texto. O .pptx usa uma cópia “TESTE” da proposta (o gerador grava o
// histórico de apresentações); nada mais escreve. Escritas ao Supabase: abortadas e contadas (tem de dar 0).
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const [,,URL0,SAIDA]=process.argv;
(async()=>{const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:1000}});
let abortados=0;await ctx.route(/supabase\.co/,r=>{const m=r.request().method();if(['GET','HEAD','OPTIONS'].includes(m))return r.continue();abortados++;/* 02/12: registra o que tentou escrever (deve ser 0) */try{const q=r.request();console.log('ESCRITA ABORTADA',m,q.url().slice(0,200),String(q.postData()||'').slice(0,300),'· marca',typeof marca!=='undefined'?marca:'')}catch(e){}return r.abort()});
const p=await ctx.newPage();const ev=[];p.on('console',m=>{if(m.type()==='error')ev.push(m.text().slice(0,300))});p.on('pageerror',e=>ev.push('PAGEERROR '+String(e).slice(0,300)));
await p.goto(URL0);for(let i=0;i<180;i++){if(await p.evaluate(()=>!!window.__tRender).catch(()=>false))break;const q=await p.$('text=Bruno Pozzani');if(q)try{await q.click({timeout:1500})}catch(e){}await p.waitForTimeout(1000)}
await p.waitForFunction(()=>!!window.__tRender,null,{timeout:240000});await p.waitForFunction(()=>!!window.__v172pronto,null,{timeout:240000}).catch(()=>{});await p.waitForTimeout(3000);
if(!await p.evaluate(()=>!!(window.NUVEM_CONFIG&&NUVEM_CONFIG.somenteLeitura))){console.log('ABORT: não está só leitura');process.exit(1)}
const boot=ev.splice(0);
await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'aud-page.js'),'utf8')});
await p.evaluate(async()=>{window.__POP=async(desde,ate)=>{
  const carrega=src=>new Promise((ok,er)=>{const s=document.createElement('script');s.src=src;s.onload=ok;s.onerror=()=>er(new Error(src));document.head.appendChild(s)});
  if(!window.pdfjsLib)await carrega('https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js');pdfjsLib.GlobalWorkerOptions.workerSrc='https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
  if(!window.JSZip)await carrega('https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js');await NPARQ.lib('xlsx');
  const ISO=/\b20\d\d-\d\d-\d\d\b/;const rsBad=t=>(t.match(/R\$\s?-?[\d.,]+/g)||[]).filter(x=>!/^\d{1,3}(\.\d{3})*(,\d{2})?$/.test(x.replace(/R\$\s?-?/,'')));
  const nz=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();
  async function abre(f){const ext=f.nome.split('.').pop().toLowerCase();const buf=new Uint8Array(await f.blob.arrayBuffer());const n=buf.length;let tx='',info='';
    if(ext==='pdf'){const d=await pdfjsLib.getDocument({data:buf.slice()}).promise;info=d.numPages+' pág.';for(let i=1;i<=d.numPages;i++){const c=await(await d.getPage(i)).getTextContent();tx+=c.items.map(x=>x.str).join(' ')+'\n'}try{await d.destroy()}catch(e){}}
    else if(ext==='xlsx'){const wb=XLSX.read(buf,{type:'array'});info=wb.SheetNames.length+' abas';tx=wb.SheetNames.map(n=>XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n')}
    else if(ext==='pptx'){const z=await JSZip.loadAsync(buf);const sl=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f));info=sl.length+' slides';for(const s of sl){const x=await z.file(s).async('string');tx+=(x.match(/<a:t>([^<]*)<\/a:t>/g)||[]).map(s=>s.replace(/<\/?a:t>/g,'')).join(' ')+'\n'}tx=tx.replace(/&amp;/g,'&')}
    else if(ext==='csv'){tx=new TextDecoder().decode(buf)}
    return {ext,n,tx,info}}
  const ps=S.db.propostas.filter(x=>x&&!x._apagado&&!/^TESTE/.test(x.id)).slice(desde,ate);const out={n:ps.length,passos:0,arquivos:0,prob:[],porDoc:{},conferencia:{bate:0,nao:0},cliente:{ok:0,prob:0},linhas:[]};
  const add=(pid,tipo,estado,passo,elemento,esperado,resultado,ok,defeito)=>{out.linhas.push({pid,tipo,estado,passo,elemento,esperado,resultado,ok,defeito:defeito||''});if(!ok)out.prob.push(pid+' '+passo+' '+elemento+': '+resultado.slice(0,160))};
  let k=0;
  for(const p of ps){k++;const tipo=NP.tipoDe(p),estado=['vendida','em_obra','concluida'].includes(p.estado)?'vendida':p.estado;const esp=__AUD.esperado(p.id);
    /* cada passo, desenhado */
    const ruins=[];for(const s of NP.TIPOS[tipo].passos){out.passos++;let h='';try{S.np.passo[p.id]=s;h=SCREENS.editor(p.id)}catch(e){ruins.push(s+': erro '+e.message)}finally{delete S.np.passo[p.id]}
      const c=re=>(h.match(re)||[]).length;const nav=c(/class="navbar2"/g),hero=c(/class="np-hero"/g),stp=c(/class="np-steps"/g),v=c(/class="v254"/g);
      if(/Este passo não abriu/.test(h))ruins.push(s+': não abriu');if(nav!==1||hero!==1||stp!==1||v>1)ruins.push(s+': repetido (navegação '+nav+', cabeçalho '+hero+', passos '+stp+', arquivos '+v+')')}
    add(p.id,tipo,estado,'1–7 (todos)','cada passo desenhado','abre; nada repetido',ruins.join(' · ')||'todos abrem, nada repetido',!ruins.length,ruins.length?'passo com problema':'');
    /* Conferência: x de y = linhas */
    S.np.passo[p.id]='arq';const d=document.createElement('div');d.innerHTML=SCREENS.editor(p.id);delete S.np.passo[p.id];
    const lin=[...d.querySelectorAll('.v254 .ck')];const ok=lin.filter(x=>x.dataset.ok==='1').length;const st=(d.querySelector('.v254 .stat')||{}).textContent;const conf=NPARQ.conferencia(p.id);
    const bate=st===ok+' de '+lin.length+' ok'&&lin.length===conf.length&&ok===conf.filter(x=>x.ok).length;out.conferencia[bate?'bate':'nao']++;
    add(p.id,tipo,estado,'6 Arquivos gerados','Conferência “x de y ok”','= linhas mostradas e = proposta na Base',st+' · '+lin.length+' linhas',bate,bate?'':'contagem não bate');
    /* vista do cliente (o que o link e o PDF mostram) */
    let vc='';try{vc=paneCliente(p,M.resumo(p))}catch(e){vc='ERRO '+e.message}const dv=document.createElement('div');dv.innerHTML=vc;const tv=' '+nz(dv.innerText)+' ';
    const vm=esp.marcas.filter(m=>tv.includes(' '+nz(m)+' ')),vo=esp.modelos.filter(m=>tv.includes(' '+nz(m)+' '));const okc=!/^ERRO/.test(vc)&&!vm.length&&!vo.length;out.cliente[okc?'ok':'prob']++;
    add(p.id,tipo,estado,'Modo cliente','vista do cliente (link/PDF)','só nome genérico',(vm.length||vo.length)?'marca '+vm.join(',')+' modelo '+vo.join(','):(/^ERRO/.test(vc)?vc:'só nome genérico'),okc,okc?'':'marca/modelo na vista do cliente');
    /* cada cartão: gera e abre o arquivo */
    const docs=NPARQ.docsDe(p).map(x=>x.id).concat(NPARQ.docsDe(p).some(x=>x.id==='consolidado')?['consolidado_xlsx']:[]);
    for(const id of docs){let pid=p.id,copia=null;
      if(id==='pptx'){copia=JSON.parse(JSON.stringify(p));copia.id='TESTE-pop-'+p.id;copia.numero='TESTE-'+p.numero;copia.nome='TESTE v254 — não é proposta real';delete copia.opcao_de;delete copia.negociacao_id;S.db.propostas.push(copia);pid=copia.id}
      let f=null,erro='';try{f=await NPARQ.gera(pid,id,true)}catch(e){erro=String(e.message||e)}
      if(copia)S.db.propostas=S.db.propostas.filter(x=>x.id!==copia.id);
      const prob=[];let info='';if(!f||!f.blob){prob.push('não gerou: '+erro)}else{try{const a=await abre(f);info=f.nome+' · '+a.n+' bytes · '+a.info;out.arquivos++;out.porDoc[id]=(out.porDoc[id]||0)+1;
        if(!a.n)prob.push('vazio');if(!a.tx.trim())prob.push('sem texto');if(ISO.test(a.tx))prob.push('data '+a.tx.match(ISO)[0]);const rb=rsBad(a.tx);if(rb.length)prob.push('número fora do pt-BR '+rb.slice(0,2).join(','));
        if(['cliente','contrato','pptx'].includes(id)){const T=' '+nz(a.tx)+' ';const m=esp.marcas.filter(x=>T.includes(' '+nz(x)+' ')),o=esp.modelos.filter(x=>T.includes(' '+nz(x)+' '));if(m.length)prob.push('marca '+m.join(','));if(o.length)prob.push('modelo '+o.join(','))}
        if(['cliente','contrato','financeiro','csv','pedido'].includes(id)&&![esp.tot2,esp.tot0,esp.tot2n].some(s=>a.tx.includes(s)))prob.push('total '+esp.tot2+' não aparece');
        if(id==='pptx'&&!a.tx.includes(esp.tot0)&&!a.tx.includes(esp.tot2))prob.push('total '+esp.tot0+' não aparece no pptx');
      }catch(e){prob.push('não abre: '+String(e.message||e).slice(0,100))}}
      add(p.id,tipo,estado,'6 Arquivos gerados','cartão '+id,'gera, abre, conteúdo certo',info+(prob.length?' · PROBLEMA: '+prob.join('; '):' · abre ok'),!prob.length,prob.length?'documento com problema':'')}
    if(k%50===0)await new Promise(r=>setTimeout(r,0))}
  out.probN=out.prob.length;return out};window.__POPN=S.db.propostas.filter(x=>x&&!x._apagado&&!/^TESTE/.test(x.id)).length;return 1});
/* em lotes: o navegador não guarda milhares de arquivos de uma vez */
const N=await p.evaluate(()=>__POPN);const LOTE=+process.env.LOTE||40;const res={n:0,passos:0,arquivos:0,prob:[],probN:0,porDoc:{},conferencia:{bate:0,nao:0},cliente:{ok:0,prob:0},linhas:[]};
for(let i=+process.env.DESDE||0;i<N;i+=LOTE){const o=await p.evaluate(([a,z])=>__POP(a,z),[i,Math.min(N,i+LOTE)]);
  res.n+=o.n;res.passos+=o.passos;res.arquivos+=o.arquivos;res.probN+=o.probN;res.prob.push(...o.prob.slice(0,50));res.linhas.push(...o.linhas);Object.entries(o.porDoc).forEach(([k,v])=>res.porDoc[k]=(res.porDoc[k]||0)+v);
  ['bate','nao'].forEach(k=>res.conferencia[k]+=o.conferencia[k]);['ok','prob'].forEach(k=>res.cliente[k]+=o.cliente[k]);
  console.log('lote',i,'→',Math.min(N,i+LOTE),'de',N,'problemas até aqui',res.probN);res.boot=boot;res.abortados=abortados;res.ev=ev.slice(0,50);fs.writeFileSync(SAIDA,JSON.stringify(res))}
res.boot=boot;res.abortados=abortados;res.ev=ev.slice(0,50);fs.writeFileSync(SAIDA,JSON.stringify(res));
console.log('propostas',res.n,'passos',res.passos,'arquivos',res.arquivos,'problemas',res.probN,'conferência',JSON.stringify(res.conferencia),'cliente',JSON.stringify(res.cliente),'escritas abortadas',abortados,'erros',ev.length);await b.close()})();
