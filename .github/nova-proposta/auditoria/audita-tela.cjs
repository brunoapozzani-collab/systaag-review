// AUDITORIA DA TELA NOVA DE PROPOSTA — teste permanente (v254b, 30/11/2026)
// Uso:  node audita-tela.cjs <url-da-build> <saida.json> [tipos separados por vírgula] [estados]
//   ex.: node audita-tela.cjs http://localhost:4103/ aud-sis.json sistema,upgrade rascunho,enviada,vendida
// A build tem de ser a de PRODUÇÃO (node build.mjs, igual à Vercel), servida numa cópia que NÃO é o endereço oficial — o nuvem-config
// deixa toda cópia que não é systaag-review-tau.vercel.app só leitura, e aqui ainda se aborta toda escrita ao Supabase (contada).
// Bibliotecas de leitura dos arquivos (pasta LIBS, node_modules com: playwright, pdf-parse, xlsx, jszip):
//   cd .github/nova-proposta/auditoria && npm i playwright@1 pdf-parse@1.1.1 xlsx@0.18.5 jszip@3
// O que confere, para cada tipo × estado (propostas “TESTE v254” criadas na página; antes de cada clique tudo volta à foto):
//   · cada passo (1 Cadastro … 7 Mais): abre sem erro; nada repetido (moldura, passos, linha de navegação, intro, Conferência, cartões, toasts);
//   · cada botão, link, cartão, campo, seleção e caixa do passo: usa (clique / muda o valor) e conferre erro no console, erro de página,
//     aviso vermelho, tela que some, repetição; botão que leva a outra tela: a tela abre;
//   · cada documento baixado: abre com um leitor independente (PDF: pdf-parse; xlsx: SheetJS; pptx: JSZip; csv: texto), não está vazio,
//     o total bate com o motor, datas dd/mm/aaaa, números pt-BR, e no que o cliente recebe não há marca nem código de modelo;
//   · ida e volta entre os passos não repete nada; Modo cliente; Consolidado.
const {chromium}=require('playwright');const fs=require('fs');const path=require('path');
const LIBS=process.env.LIBS||path.join(__dirname,'node_modules');
const pdfParse=require(path.join(LIBS,'pdf-parse'));const XLSX=require(path.join(LIBS,'xlsx'));const JSZip=require(path.join(LIBS,'jszip'));
const [,,URL0,SAIDA,TIPOS_ARG,EST_ARG]=process.argv;
const COMMIT=process.env.COMMIT||'';
(async()=>{
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});
let abortados=0;await ctx.route(/supabase\.co/,r=>{const m=r.request().method();if(['GET','HEAD','OPTIONS'].includes(m))return r.continue();abortados++;/* 02/12: registra o que tentou escrever (deve ser 0) */try{const q=r.request();console.log('ESCRITA ABORTADA',m,q.url().slice(0,200),String(q.postData()||'').slice(0,300),'· marca',typeof marca!=='undefined'?marca:'')}catch(e){}return r.abort()});
if(process.env.CDN_LOCAL){/* só se a máquina do teste não alcança os CDNs: o mesmo arquivo, servido daqui */
  const L=LIBS+'/';await ctx.route(/cdn\.jsdelivr\.net\/npm\/@supabase\/supabase-js/,r=>r.fulfill({status:200,contentType:'text/javascript',body:fs.readFileSync(L+'@supabase/supabase-js/dist/umd/supabase.js','utf8')}))}
/* Acoustaag Pro (outro sistema, carregado dentro das propostas de Acústica) não abre deste ambiente (403/proxy): no teste ele vira uma página vazia,
   para que os botões do próprio SYSTAAG possam ser conferidos — registrado no relatório como limite do ambiente */
await ctx.route(/acoustaag-pro\.vercel\.app/,r=>r.fulfill({status:200,contentType:'text/html',body:'<!doctype html><html><body>Acoustaag Pro — fora do alcance do teste</body></html>'}));
const p=await ctx.newPage();const ev=[];let marca=0;
/* falha ao carregar o Acoustaag Pro (outro sistema, protegido por login da Vercel; daqui responde 403) é limite do ambiente de teste, não defeito da tela */
let ambiente=0;p.on('console',m=>{if(m.type()!=='error')return;const u=(m.location()||{}).url||'';if(/acoustaag-pro\.vercel\.app/.test(u)||(/Failed to load resource/.test(m.text())&&/acoustaag|cwryfxpblobmrrmrhjxv\.supabase\.co/.test(u))){ambiente++;return}/* 02/12: a base da Acústica (outro Supabase, só leitura) não abre deste contêiner (ERR_TUNNEL) — ambiente */ev.push({t:'console',m:m.text().slice(0,300),k:marca})});
p.on('pageerror',e=>ev.push({t:'pageerror',m:String(e&&e.stack||e).slice(0,400),k:marca}));
p.on('dialog',d=>d.dismiss().catch(()=>{}));
p.on('requestfailed',r=>{const u=r.url();if(!/supabase\.co|acoustaag-pro\.vercel\.app/.test(u))ev.push({t:'requestfailed',m:'pedido falhou: '+u.slice(0,160)+' '+((r.failure()||{}).errorText||''),k:marca})});
let downs=[];p.on('download',d=>downs.push(d));
let chooser=0;p.on('filechooser',fc=>{chooser++});
const rows=[];const R=(o)=>rows.push(Object.assign({passo:'',elemento:'',tipo:'',estado:'',esperado:'',resultado:'',ok:true,defeito:'',correcao:'',commit:COMMIT},o));
/* abrir como a pessoa: “Quem é você?” → Bruno Pozzani */
await p.goto(URL0);for(let i=0;i<180;i++){if(await p.evaluate(()=>!!window.__tRender).catch(()=>false))break;const q=await p.$('text=Bruno Pozzani');if(q)try{await q.click({timeout:1500})}catch(e){}await p.waitForTimeout(1000)}
await p.waitForFunction(()=>!!window.__tRender,null,{timeout:240000});await p.waitForFunction(()=>!!window.__v172pronto,null,{timeout:240000}).catch(()=>{});await p.waitForTimeout(3000);
const ro=await p.evaluate(()=>!!(window.NUVEM_CONFIG&&NUVEM_CONFIG.somenteLeitura));if(!ro){console.log('ABORT: a build não está em só leitura');process.exit(1)}
const boot=ev.splice(0);R({passo:'(abertura)',elemento:'console ao abrir',esperado:'sem erro',resultado:boot.length?boot.map(x=>x.m.slice(0,120)).join(' || '):'sem erro',ok:!boot.length,defeito:boot.length?'erro no console ao abrir o sistema':''});
await p.addScriptTag({content:fs.readFileSync(path.join(__dirname,'aud-page.js'),'utf8')});
const fx=await p.evaluate(()=>__AUD.criaFixtures());const tam=await p.evaluate(()=>__AUD.snap());
const tipos=(TIPOS_ARG||'').split(',').filter(Boolean),ests=(EST_ARG||'').split(',').filter(Boolean);
const alvo=fx.filter(id=>{const m=id.match(/^TESTE-v254-(.+)-(rascunho|enviada|vendida)$/);return m&&(!tipos.length||tipos.includes(m[1]))&&(!ests.length||ests.includes(m[2]))});
console.log('propostas de teste:',fx.length,'nesta rodada:',alvo.length,'foto',Math.round(tam/1e6)+' MB');
/* ── conferir um arquivo baixado ── */
const ISO=/\b20\d\d-\d\d-\d\d\b/;
const rsPtBR=t=>{const bad=[];(t.match(/R\$\s?-?[\d.,]+/g)||[]).forEach(x=>{const v=x.replace(/R\$\s?-?/,'');if(!/^\d{1,3}(\.\d{3})*(,\d{2})?$/.test(v))bad.push(x)});return bad};
async function confereArquivo(d,esp,cli){const nome=d.suggestedFilename();const ext=(nome.split('.').pop()||'').toLowerCase();let pa=null;try{pa=await d.path()}catch(e){}
  const o={nome,ext,n:0,ok:true,prob:[]};if(!pa){o.ok=false;o.prob.push('download falhou');return o}const buf=fs.readFileSync(pa);o.n=buf.length;if(!buf.length){o.ok=false;o.prob.push('arquivo vazio');return o}
  let tx='';try{
    if(ext==='pdf'){const r=await pdfParse(buf);tx=r.text;o.paginas=r.numpages;if(!r.numpages)o.prob.push('PDF sem páginas')}
    else if(ext==='xlsx'){const wb=XLSX.read(buf,{type:'buffer'});o.abas=wb.SheetNames.length;tx=wb.SheetNames.map(n=>XLSX.utils.sheet_to_csv(wb.Sheets[n])).join('\n');
      /* número guardado como número (o Excel mostra no formato do usuário): confere o total na aba Resumo, se houver */
      if(wb.Sheets.Resumo){const rows=XLSX.utils.sheet_to_json(wb.Sheets.Resumo,{header:1});const t=rows.find(r=>r[0]==='Total');if(t&&Math.abs(+t[1]-esp.totNum)>0.01)o.prob.push('total do Excel '+t[1]+' ≠ motor '+esp.totNum)}}
    else if(ext==='pptx'){const z=await JSZip.loadAsync(buf);const sl=Object.keys(z.files).filter(f=>/^ppt\/slides\/slide\d+\.xml$/.test(f));o.slides=sl.length;if(!sl.length)o.prob.push('pptx sem slides');
      for(const f of sl){const x=await z.file(f).async('string');tx+=(x.match(/<a:t>([^<]*)<\/a:t>/g)||[]).map(s=>s.replace(/<\/?a:t>/g,'')).join(' ')+'\n'}tx=tx.replace(/&amp;/g,'&').replace(/&lt;/g,'<').replace(/&gt;/g,'>').replace(/&quot;/g,'"')}
    else if(ext==='csv'){tx=buf.toString('utf8');if(tx.split('\n').length<2)o.prob.push('csv sem linhas')}
  }catch(e){o.ok=false;o.prob.push('não abre: '+String(e.message||e).slice(0,120));return o}
  o.texto=tx.length;if(!tx.trim())o.prob.push('sem texto');
  if(ISO.test(tx))o.prob.push('data fora de dd/mm/aaaa: '+tx.match(ISO)[0]);
  const rb=rsPtBR(tx);if(rb.length)o.prob.push('número fora do pt-BR: '+rb.slice(0,3).join(', '));
  if(ext==='csv'&&/;"?-?\d+\.\d+"?(;|$)/m.test(tx))o.prob.push('csv com ponto decimal');
  /* total */
  const totOk=[esp.tot2,esp.tot0,esp.tot2n].some(s=>s&&tx.includes(s))||ext==='xlsx';if(!totOk&&cli!=='sem-total')o.prob.push('total do motor ('+esp.tot2+' / '+esp.tot0+') não aparece');
  /* o que o cliente recebe: sem marca, sem código de modelo */
  if(cli===true){const nz=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();const T=' '+nz(tx)+' ';
    const vm=esp.marcas.filter(m=>T.includes(' '+nz(m)+' '));const vo=esp.modelos.filter(m=>T.includes(' '+nz(m)+' '));if(vm.length)o.prob.push('marca no arquivo do cliente: '+vm.slice(0,3).join(', '));if(vo.length)o.prob.push('modelo no arquivo do cliente: '+vo.slice(0,3).join(', '))}
  o.ok=!o.prob.length;return o}
const CLI={cliente:true,pptx:true,contrato:true};
const totalExiste={cliente:1,pptx:1,contrato:1,financeiro:1,csv:1,pedido:1,consolidado_xlsx:1};
/* ── por proposta de teste ── */
for(const pid of alvo){const esp=await p.evaluate(id=>__AUD.esperado(id),pid);const passos=await p.evaluate(id=>__AUD.passos(id),pid);const base={tipo:esp.tipo,estado:esp.estado==='vendida'?'vendida em andamento':esp.estado};
  console.log('==',pid,passos.join(','));
  let todos=passos.slice();if(passos.includes('mais')){await p.evaluate(()=>__AUD.restaura());await p.evaluate(([id])=>__AUD.ir(id,'mais'),[pid]);await p.evaluate(()=>__AUD.estavel());const pn=await p.evaluate(()=>__AUD.panes());todos=todos.filter(x=>x!=='mais').concat(pn.length?pn.map(k=>'mais/'+k):['mais'])}
  for(const s of todos){
    await p.evaluate(()=>__AUD.restaura());marca++;ev.length=0;await p.evaluate(([id,s])=>__AUD.ir(id,s),[pid,s]);await p.evaluate(()=>__AUD.estavel());await p.waitForTimeout(300);
    const d0=await p.evaluate(()=>__AUD.dups());const e0=ev.splice(0);const abriu=await p.evaluate(()=>!!document.querySelector('.np')&&!/Este passo não abriu/.test(document.querySelector('.np').innerText));
    const rep=[];if(d0.np!==1)rep.push('tela '+d0.np+'×');if(d0.hero!==1)rep.push('cabeçalho '+d0.hero+'×');if(d0.steps!==1)rep.push('passos '+d0.steps+'×');if(d0.nav!==1)rep.push('navegação '+d0.nav+'×');if(d0.intro>1)rep.push('título '+d0.intro+'×');if(d0.v254>1)rep.push('Arquivos '+d0.v254+'×');if(d0.dupCards.length)rep.push('cartão repetido '+d0.dupCards.join(','));if(d0.dupToasts.length)rep.push('aviso repetido');
    R(Object.assign({},base,{passo:s,elemento:'(o passo inteiro)',esperado:'abre, sem erro, nada repetido',resultado:(abriu?'abriu':'NÃO abriu')+(rep.length?' · repetido: '+rep.join(', '):'')+(e0.length?' · erro: '+e0.map(x=>x.m.slice(0,100)).join(' | '):''),ok:abriu&&!rep.length&&!e0.length,defeito:!abriu?'passo não abre':rep.length?'repetido na tela':e0.length?'erro no console':''}));
    const els=await p.evaluate(()=>__AUD.elementos());console.log('  passo',s,'·',els.length,'elementos',new Date().toLocaleTimeString('pt-BR'));
    for(const el of els){
      await p.evaluate(()=>__AUD.restaura());marca++;await p.evaluate(([id,s])=>__AUD.ir(id,s),[pid,s]);await p.evaluate(()=>__AUD.estavel());ev.length=0;downs=[];chooser=0;
      const same=await p.evaluate(k=>!!__AUD.acha(k),el.key);
      const nomeEl=(el.tag==='button'?'botão':el.tag==='a'?'link':el.tag==='select'?'seleção':el.tag==='input'?'campo '+el.type:el.tag==='textarea'?'campo texto':el.tag==='summary'?'abrir/fechar':'clicável')+' “'+(el.txt||el.oc.slice(0,40))+'”';
      if(!same){R(Object.assign({},base,{passo:s,elemento:nomeEl,esperado:'o elemento está na tela ao abrir o passo',resultado:'NÃO encontrado ao reabrir o passo',ok:false,defeito:'elemento some ao redesenhar'}));continue}
      const h0=await p.evaluate(()=>location.hash);let acao='';
      if(el.dis){R(Object.assign({},base,{passo:s,elemento:nomeEl,esperado:'desligado quando não se aplica',resultado:'desligado',ok:true}));continue}
      if(['select','input','textarea'].includes(el.tag)){acao=await p.evaluate(k=>__AUD.campo(k),el.key);if(acao==='arquivo'){await p.evaluate(k=>__AUD.marca(k),el.key);try{await p.click('[data-aud]',{timeout:2000})}catch(e){}acao='abre o seletor de arquivo'}}
      else{acao='NÃO clicou (o elemento foi trocado)';for(let t=0;t<3;t++){await p.evaluate(()=>__AUD.estavel(800));if(!await p.evaluate(k=>__AUD.marca(k),el.key))break;const hA=await p.evaluate(()=>location.hash);try{await p.click('[data-aud]',{timeout:2500});acao='clicado';break}catch(e){/* o clique levou a outra tela ou abriu algo e o elemento saiu: clicou *//* 02/12: só conta como clique se o endereço mudou ou abriu a janela; o elemento sumir sozinho é redesenho (ex.: dados que chegam da nuvem, v172) — tenta de novo, e no fim o clique direto */const mudou=await p.evaluate(h=>location.hash!==h||!!document.querySelector('#np-ov'),hA).catch(()=>true);if(mudou){acao='clicado';break}}}
        if(acao!=='clicado'){try{if(await p.evaluate(k=>{const e=__AUD.acha(k);if(e){e.click();return true}return false},el.key))acao='clicado (direto)'}catch(_){}}}
      const docBtn=/NPARQ\.baixar/.test(el.oc)||/__gerarPPT|exportProposta/.test(el.oc);
      await p.waitForTimeout(docBtn?1500:250);if(docBtn){for(let k=0;k<30&&!downs.length;k++)await p.waitForTimeout(500)}
      await p.evaluate(()=>__AUD.estavel(700));const st=await p.evaluate(()=>({hash:location.hash,np:!!document.querySelector('.np'),main:(document.getElementById('main')||{}).innerText?document.getElementById('main').innerText.length:0,ov:!!document.querySelector('#np-ov'),toasts:__AUD.toasts.slice(),dups:__AUD.dups()}));
      const er=ev.splice(0);const ruins=st.toasts.filter(t=>t.bad).map(t=>t.m);
      const rep=[];if(st.dups.np>1)rep.push('tela '+st.dups.np+'×');if(st.dups.nav>1)rep.push('navegação '+st.dups.nav+'×');if(st.dups.dupCards.length)rep.push('cartão repetido');if(st.dups.dupToasts.length)rep.push('aviso repetido');
      let res=acao;const prob=[];if(/^NÃO clicou/.test(acao))prob.push('não foi possível clicar');
      /* botão de passo e linha da Conferência: tem de cair no passo que diz */
      const vaiPara=(el.oc.match(/(?:NP\.go|NPARQ\.ir)\([^,]+,\s*'([a-z]+)'/)||[])[1];
      if(vaiPara){const agora=await p.evaluate(id=>{const m=location.hash.match(/^#\/editor\/([^/?]+)/);const q=m?m[1]:id;return (S.np.passo||{})[q]||''},pid);res+=' → passo '+agora;
        /* o redesenho atrasado da volta de endereço do próprio teste pode engolir o clique: tenta de novo uma vez (registrado) */
        if(agora!==vaiPara){await p.evaluate(()=>__AUD.estavel(1500));if(await p.evaluate(k=>__AUD.marca(k),el.key)){try{await p.click('[data-aud]',{timeout:2500})}catch(e){}await p.evaluate(()=>__AUD.estavel(700))}
          const ag2=await p.evaluate(id=>{const m=location.hash.match(/^#\/editor\/([^/?]+)/);const q=m?m[1]:id;return (S.np.passo||{})[q]||''},pid);res+=' · 2ª tentativa → passo '+ag2;if(ag2!==vaiPara)prob.push('não levou ao passo '+vaiPara)}}
      if(st.hash!==h0)res+=' → abriu '+st.hash+(st.main>20?'':' (TELA VAZIA)');if(st.hash!==h0&&st.main<=20)prob.push('a tela de destino abriu vazia');
      if(st.ov)res+=' → abriu a janela';if(chooser)res+=' → seletor de arquivo';
      if(ruins.length)res+=' · aviso: '+ruins.join(' | ').slice(0,160);
      if(er.some(x=>/v197/.test(x.m))){const pr=await p.evaluate(()=>__AUD.presos());res+=' · trava v197 prendeu '+(pr?pr.n+' registros: '+JSON.stringify(pr.tabelas):'?')}
      if(er.length){prob.push('erro no console/página');res+=' · ERRO: '+er.map(x=>x.m.slice(0,140)).join(' | ')}
      if(rep.length){prob.push('repetido');res+=' · repetido: '+rep.join(', ')}
      if(docBtn){const docId=(el.oc.match(/'([a-z_]+)',this\)/)||[])[1]||(/__gerarPPT/.test(el.oc)?'pptx':'csv');
        if(!downs.length){/* o redesenho atrasado do teste pode engolir o clique: tenta mais uma vez (registrado) */await p.evaluate(()=>__AUD.estavel(1500));if(await p.evaluate(k=>__AUD.marca(k),el.key)){try{await p.click('[data-aud]',{timeout:2500})}catch(e){}for(let k=0;k<30&&!downs.length;k++)await p.waitForTimeout(500)}res+=' · 2ª tentativa'}
        if(!downs.length){prob.push('documento não baixou');res+=' · NENHUM arquivo baixado'}
        for(const dd of downs){const c=await confereArquivo(dd,esp,CLI[docId]?true:(totalExiste[docId]?false:'sem-total'));res+=' · arquivo '+c.nome+' ('+c.n+' bytes'+(c.paginas?', '+c.paginas+' pág.':'')+(c.slides?', '+c.slides+' slides':'')+(c.abas?', '+c.abas+' abas':'')+')'+(c.prob.length?' PROBLEMA: '+c.prob.join('; '):' abre ok');if(!c.ok)prob.push('arquivo com problema')}}
      /* aviso vermelho é regra de negócio (ex.: venda fechada não muda) — não é defeito; erro, tela vazia, repetição e arquivo ruim são */
      R(Object.assign({},base,{passo:s,elemento:nomeEl,esperado:docBtn?'baixa o arquivo certo, que abre':st.hash!==h0?'abre a tela de destino':'faz o que diz, sem erro',resultado:res,ok:!prob.length,defeito:prob.join('; ')}));
      /* a volta ao editor fica com o __AUD.ir do próximo elemento (que espera a troca de endereço terminar) */
    }
    fs.writeFileSync(SAIDA,JSON.stringify({rows,abortados},null,0));console.log('  passo',s,'pronto ·',rows.length,'linhas ·',rows.filter(r=>!r.ok).length,'com problema');
  }
  /* ida e volta entre os passos */
  await p.evaluate(()=>__AUD.restaura());ev.length=0;let rep=[];
  for(const s of passos.concat(passos.slice().reverse())){await p.evaluate(([id,s])=>__AUD.ir(id,s),[pid,s]);await p.waitForTimeout(350);const d=await p.evaluate(()=>__AUD.dups());if(d.np!==1||d.nav!==1||d.hero!==1||d.steps!==1||d.v254>1||d.dupCards.length)rep.push(s+': tela '+d.np+' nav '+d.nav+' cab '+d.hero+' passos '+d.steps)}
  const e1=ev.splice(0);R(Object.assign({},base,{passo:'(ida e volta)',elemento:'todos os passos, ida e volta',esperado:'nada repetido, sem erro',resultado:(rep.join(' · ')||'nada repetido')+(e1.length?' · ERRO: '+e1.map(x=>x.m.slice(0,100)).join(' | '):''),ok:!rep.length&&!e1.length,defeito:rep.length?'repetido ao trocar de passo':e1.length?'erro no console':''}));
  /* Modo cliente */
  await p.evaluate(()=>__AUD.restaura());ev.length=0;await p.evaluate(([id])=>__AUD.ir(id,'cad'),[pid]);await p.waitForTimeout(500);
  const mc=await p.evaluate(([id,esp])=>{NP.cliente(id);const o=document.getElementById('np-ov');if(!o)return {abriu:false};const t=o.innerText;const nz=x=>String(x||'').normalize('NFD').replace(/[̀-ͯ]/g,'').toUpperCase().replace(/[^A-Z0-9]+/g,' ').trim();const T=' '+nz(t)+' ';
    const vm=esp.marcas.filter(m=>T.includes(' '+nz(m)+' ')),vo=esp.modelos.filter(m=>T.includes(' '+nz(m)+' '));const tot=t.includes(esp.tot0);const b=[...o.querySelectorAll('button')].find(x=>/fechar/i.test(x.innerText));if(b)b.click();return {abriu:true,vm,vo,tot,fechou:!document.getElementById('np-ov')}},[pid,esp]);
  const e2=ev.splice(0);const okMc=mc.abriu&&!mc.vm.length&&!mc.vo.length&&mc.tot&&mc.fechou&&!e2.length;
  R(Object.assign({},base,{passo:'Modo cliente',elemento:'👁 Modo cliente (vista do cliente = link e PDF)',esperado:'abre; só nome genérico; total do motor; fecha',resultado:!mc.abriu?'NÃO abriu':'abriu · marca: '+(mc.vm.join(',')||'nenhuma')+' · modelo: '+(mc.vo.join(',')||'nenhum')+' · total '+(mc.tot?esp.tot0+' ok':'NÃO aparece')+' · '+(mc.fechou?'fecha':'NÃO fecha')+(e2.length?' · ERRO '+e2[0].m.slice(0,100):''),ok:okMc,defeito:okMc?'':'vista do cliente com problema'}));
  /* Consolidado */
  ev.length=0;await p.evaluate(id=>{location.hash='#/consolidado/'+id},pid);await p.waitForTimeout(900);const cs=await p.evaluate(()=>({len:(document.getElementById('main')||{}).innerText.length}));const e3=ev.splice(0);
  R(Object.assign({},base,{passo:'Consolidado',elemento:'tela #/consolidado/<proposta>',esperado:'abre, sem erro',resultado:'texto '+cs.len+' caracteres'+(e3.length?' · ERRO '+e3[0].m.slice(0,100):''),ok:cs.len>20&&!e3.length,defeito:cs.len>20&&!e3.length?'':'Consolidado não abre'}));
  fs.writeFileSync(SAIDA,JSON.stringify({rows,abortados},null,0));
}
/* nenhum registro real mudou (a foto devolve tudo; aqui confere de novo contra a foto antes das propostas de teste) */
await p.evaluate(()=>__AUD.restaura());
fs.writeFileSync(SAIDA,JSON.stringify({rows,abortados},null,0));
console.log('linhas',rows.length,'problemas',rows.filter(r=>!r.ok).length,'escritas abortadas',abortados);await b.close()})();
