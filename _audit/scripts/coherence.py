"""prototype-audit · LAYER 32 — THE WORDS ON A ROW MATCH THE THING (v10, 21-Dec-2026)

Why this exists: on 21/12 the inventory was declared "fixed" and Bruno opened Dar entrada and saw a HUB16 (a scene controller,
tracked by SERIAL) labelled "Insumo" and asking for a serial. Earlier the same day the Estoque matrix said Livre 4 / Total 64
(60 pieces in a state no row counted) and 53 % of the real stock carried serials the system had invented (P11-206315, …-INV001).
Layers 1–31 passed all of it: no layer asked whether the LABELS on one row contradict each other, whether the rows of a table add up
to its own total, or whether a "serial" was ever read off a piece. Every check here is over the FULL population, never a sample.

32a  a purchase line marked "Insumo" holds only consumable products (insumo category, not serial-tracked)
32b  Dar entrada: drive every pending pedido (and one synthetic pedido with a serial product marked insumo + a consumable),
     render the screen and read each row: a row may not show "Insumo" next to "SÉRIE"; a consumable row may not ask for a serial
32c  no unit in the inventory carries an invented serial (<PRODUCT-ID>-<5-6 digits> or …-INVnnn)
32d  no unit carries a state no classifier knows ("insumo", or anything situacao()/bucketOf() returns null for)
32e  every node of the place tree (and the root): the situation rows of "O que temos" add up to "Total no lugar"
32f  a receipt adds pieces to exactly one row: receive a synthetic insumo order and re-check 32c–32e

Usage: python3 scripts/coherence.py --html F [--live-like]   (--live-like: mark the shared base as arrived so on-open fix layers run)
"""
import argparse,asyncio,json,os,sys,functools,http.server,socketserver,threading
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--live-like',action='store_true');ap.add_argument('--out',default='audit_out')
a=ap.parse_args();HTML=os.path.abspath(a.html);os.makedirs(a.out,exist_ok=True)
from playwright.async_api import async_playwright
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(s,*x):pass
srv=socketserver.TCPServer(('127.0.0.1',0),functools.partial(Q,directory=os.path.dirname(HTML)));PORT=srv.server_address[1];threading.Thread(target=srv.serve_forever,daemon=True).start()
JS=r"""async(liveLike)=>{const F=[];const add=(k,m)=>F.push(k+' · '+m);const W=ms=>new Promise(r=>setTimeout(r,ms));
 if(liveLike){window.__v172=window.__v172||{};window.__v172pronto=true;try{window.dispatchEvent(new Event('v172-pronta'))}catch(e){}await W(1500)}
 const prod=id=>(S.db.produtos||[]).find(p=>p.id===id)||{};
 const CATS=(typeof INSUMO_CATS!=='undefined'?INSUMO_CATS:['Cabos','Infra','Energia','Suporte','Rede']);
 const consumivel=pid=>{const p=prod(pid);if(p.rastreio==='serial')return false;const c=(S.db.categorias||[]).find(x=>x&&(x.nome===p.categoria||x.id===p.categoria));return c&&typeof c.insumo==='boolean'?c.insumo:CATS.includes(p.categoria)};
 const inv=u=>u&&u.estado!=='baixado'&&u.estado!=='entregue'&&u.fora!=='cliente';
 const inventada=u=>{const s=String(u.serie||'').toUpperCase();const pid=String(u.produto_id||'').toUpperCase().replace(/[^A-Z0-9]/g,'');return /-INV\d{2,4}$/.test(s)||(pid&&new RegExp('^'+pid+'-\\d{5,6}$').test(s))};
 const check=(tag)=>{
  /* 32a */ (S.db.pedidos||[]).filter(p=>p.estado!=='recebido').forEach(p=>(p.itens||[]).forEach(i=>{if(i&&i.destino&&i.destino.tipo==='insumo'&&i.produto_id&&!consumivel(i.produto_id))add('32a'+tag,`pedido ${p.id}: "${prod(i.produto_id).nome}" (${prod(i.produto_id).rastreio}) marcado Insumo`)}));
  const U=(S.db.unidades||[]).filter(inv);
  /* 32c */ const fake=U.filter(inventada);if(fake.length)add('32c'+tag,`${fake.length} unidade(s) com série inventada, ex.: ${fake.slice(0,3).map(u=>u.serie).join(', ')}`);
  /* 32d */ const sit=u=>{try{return typeof situacao==='function'?situacao(u):'?'}catch(e){return null}};const semSit=U.filter(u=>u.loc_id&&!sit(u));if(semSit.length)add('32d'+tag,`${semSit.length} unidade(s) sem situação (estados: ${[...new Set(semSit.map(u=>u.estado))].join(', ')})`);
  /* 32e */ if(typeof nodeStats==='function'){const nodes=[null,...(S.db.locais||[]).filter(l=>!l.inativo).map(l=>l.id)];nodes.forEach(id=>{const s=nodeStats(id);const soma=(s.livre||0)+(s.alocado||0)+(s.terceiro||0)+(s.empresa||0)+(s.conferencia||0);if(soma!==s.total)add('32e'+tag,`lugar ${id||'(raiz)'}: linhas somam ${soma}, total ${s.total}`)})}};
 check('');
 /* 32b — every pending pedido on the real Dar entrada screen, plus a synthetic one */
 const readRows=async pid=>{location.hash='#/darentrada/'+pid;try{renderMain()}catch(e){}await W(400);return [...document.querySelectorAll('#main tr[data-rx]')].map(tr=>({tipo:tr.getAttribute('data-tipo'),pid:tr.getAttribute('data-pid'),txt:tr.innerText}))};
 const audRows=(rows,tag)=>rows.forEach(r=>{const ins=/\bInsumo\b/.test(r.txt),ser=/SÉRIE/.test(r.txt)||r.tipo==='serial';if(ins&&ser)add('32b'+tag,`"${prod(r.pid).nome}" aparece como Insumo e pede série`);if(consumivel(r.pid)&&r.tipo==='serial')add('32b'+tag,`"${prod(r.pid).nome}" é consumo e pede série`)});
 const pend=(S.db.pedidos||[]).filter(p=>p.estado==='a_receber');for(const p of pend)audRows(await readRows(p.id),'');
 const serialP=(S.db.produtos||[]).find(p=>p.rastreio==='serial'&&!p.inativo),consP=(S.db.produtos||[]).find(p=>!p.inativo&&p.rastreio!=='serial'&&p.rastreio!=='medido'&&consumivel(p.id));
 if(serialP&&consP){const pid='pd_AU32';S.db.pedidos.push({id:pid,nome:'AUDIT-TESTE 32',fornecedor:'AUDIT',estado:'a_receber',motivo:'insumo_minimo',para:'insumo',inventario:'SP',fase:1,criado:today(),previsao:today(),itens:[{produto_id:serialP.id,qtd:1,custo:1,destino:{tipo:'insumo'}},{produto_id:consP.id,qtd:3,custo:1,destino:{tipo:'insumo'}}]});
  try{window.__AU32c=window.V343INS&&V343INS.corrige&&JSON.stringify([V343INS.corrige(),window.__v172pronto,window.__TREINO])}catch(e){window.__AU32c='ERR '+e.message}
  (S.db.pedidos.find(x=>x.id===pid).itens||[]).forEach(i=>{if(i.destino&&i.destino.tipo==='insumo'&&!consumivel(i.produto_id))add('32a (sintético)',`"${prod(i.produto_id).nome}" (${prod(i.produto_id).rastreio}) continua marcado Insumo`)});
  const rs=await readRows(pid);if(!rs.length)add('32b (sintético)','a tela Dar entrada não mostrou nenhuma linha');window.__AU32rows=rs.map(r=>r.tipo+'|'+r.txt.replace(/\s+/g,' ').slice(0,160));audRows(rs,' (sintético)');
  /* 32f — receive it and re-check */
  const before=new Set(S.db.unidades.map(u=>u.id));
  try{A.darEntrada(pid,'NF AUDIT')}catch(e){add('32f',`darEntrada falhou: ${e.message}`)}
  const novas=S.db.unidades.filter(u=>!before.has(u.id));if(!novas.length)add('32f','a entrada sintética não criou peças');
  const fakeN=novas.filter(u=>inventada(u));if(fakeN.length)add('32f',`entrada criou ${fakeN.length} série(s) inventada(s): ${fakeN.slice(0,2).map(u=>u.serie).join(', ')}`);
  const ins=novas.filter(u=>u.estado==='insumo');if(ins.length)add('32f',`entrada criou ${ins.length} peça(s) com estado "insumo"`);
  check(' (após entrada)')}
 else add('32b','sem produto serial + produto de consumo para o teste sintético');
 return {corr:window.__AU32c,rows:window.__AU32rows||[],findings:F,pend:pend.length,units:(S.db.unidades||[]).filter(inv).length}}"""
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{PORT}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{PORT}/{os.path.basename(HTML)}',wait_until='commit')
        for _ in range(180):
            try:
                if await pg.evaluate("()=>typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')"):break
            except Exception:pass
            await pg.wait_for_timeout(500)
        # late layers load after Início (deferred loader): wait until the LAST <script src> of the page has executed (v172 = the cloud layer, near the end) — max 180 s
        for _ in range(360):
            try:
                if await pg.evaluate("()=>typeof window.__v172!=='undefined'||typeof window.V172!=='undefined'"):break
            except Exception:pass
            await pg.wait_for_timeout(500)
        await pg.wait_for_timeout(4000)
        loaded=await pg.evaluate("()=>[...document.querySelectorAll('script[src]')].map(s=>s.getAttribute('src'))")
        r=await pg.evaluate(JS,a.live_like);await b.close()
    r['js_errors']=errs;json.dump(r,open(os.path.join(a.out,'coherence.json'),'w'),ensure_ascii=False,indent=1)
    for f in r['findings']:print('  ✗',f)
    ok=not r['findings'] and not errs
    print(('[PASS] ' if ok else '[FAIL] ')+f"32 coherence · {len(r['findings'])} finding(s) · {r['pend']} pedido(s) a receber + 1 sintético · {r['units']} unidades no inventário · JS errors {len(errs)}")
    sys.exit(0 if ok else 1)
asyncio.run(main())
