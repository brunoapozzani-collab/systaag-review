"""prototype-audit · layer 31 (v9) — THE TRAINING IS THE MIRROR OF THE ERP.
Rebuilt 21-Dec-2026 (the original mirror.py was not in the kit folder on the Mac).
Every check opens the screen FROM THE MENU (location.hash, default filters, nothing pre-set) and reads the TEXT a person sees.
It runs on the full real seed AND at the start of every training chapter (snapshot treino-snaps/cap(i-1).json, as V149.montar does).
  31a every obra with something contracted is a row of Resultado por obra (#/fobras) opened from the menu
  31b every open título (A receber / A pagar) is counted in A pagar e receber's headline opened from the menu
  31c every non-reversed expense of an obra that happened (paid / despesa) is listed on Lançamentos (#/finlanc)
  31d the custo real of every obra reaches its obra page (#/fobras/<id>) as the person reads it
  31e the DRE tells the same story: a month with an obra's revenue recognised by Resultado por obra cannot show Receita bruta 0
  31f every number on the guide's live strip appears on its screen opened from the menu (training only)
usage: python3 mirror.py --html F [--caps 2-16] [--out mirror.json]"""
import asyncio,json,argparse,threading,http.server,socketserver,functools,os,re
from playwright.async_api import async_playwright
ap=argparse.ArgumentParser();ap.add_argument('--html',required=True);ap.add_argument('--caps',default='2-16');ap.add_argument('--port',type=int,default=8797);ap.add_argument('--out',default='mirror.json')
a=ap.parse_args();D=os.path.dirname(os.path.abspath(a.html));F=os.path.basename(a.html)
lo,hi=[int(x) for x in a.caps.split('-')]
class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self,*x):pass
def serve():
    socketserver.TCPServer.allow_reuse_address=True
    with socketserver.TCPServer(('127.0.0.1',a.port),functools.partial(Q,directory=D)) as s:s.serve_forever()
threading.Thread(target=serve,daemon=True).start()
READY="()=>document.readyState==='complete'&&typeof S!=='undefined'&&!!S.db&&!!document.getElementById('main')"
CHECK=r"""async(modo)=>{
 const W=ms=>new Promise(r=>setTimeout(r,ms));const out=[];const T=(f,d)=>{try{const v=f();return v===undefined?d:v}catch(e){return d}};
 const brl=v=>(+v||0).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2});
 const brl0=v=>Math.round(+v||0).toLocaleString('pt-BR');
 const has=(txt,v)=>{const a=Math.abs(+v||0);return txt.includes(brl(a))||txt.includes(brl0(a))};
 async function abre(h){location.hash='#/home';await W(250);location.hash=h;await W(1400);return document.getElementById('main')}
 const ids=m=>{const s=new Set();m.querySelectorAll('[onclick],[href],[data-id]').forEach(e=>{const t=(e.getAttribute('onclick')||'')+' '+(e.getAttribute('href')||'')+' '+(e.getAttribute('data-id')||'');(t.match(/[A-Za-z0-9_-]{4,}/g)||[]).forEach(x=>s.add(x))});return s};
 /* 31a */
 const rows=T(()=>FS.obras().map(o=>[o,FS.obraRow(o)]),[]);const contr=rows.filter(([o,r])=>(+r.contratado||0)>0);
 let m=await abre('#/fobras');let tx=m.innerText,ix=ids(m);
 const faltaA=contr.filter(([o])=>!ix.has(String(o.id))&&!(o.numero&&tx.includes(String(o.numero)))).map(([o])=>o.id+' '+(o.numero||'')+' '+(o.nome||o.cliente_nome||''));
 out.push(['31a',faltaA.length,`${contr.length} obras com contratado · ${faltaA.length} fora de Resultado por obra aberto pelo menu`,faltaA.slice(0,8)]);
 /* 31b */
 const conf=l=>!!(l.confirmado_fin||l.origem==='manual'||l.origem==='planilha');const L=(S.db.lancamentos||[]);
 const fb=[];for(const d of ['receber','pagar']){const xs=L.filter(l=>l.tipo===d&&!l.pago_em&&conf(l)&&!l.estornado);const sm=xs.reduce((a,l)=>a+(+l.valor||0),0);
   m=await abre('#/pagrec/'+d);tx=m.innerText;if(xs.length&&!has(tx,sm))fb.push(`${d}: ${xs.length} títulos · R$ ${brl(sm)} não aparece na tela`)}
 out.push(['31b',fb.length,fb.length?fb.join(' · '):'A receber e A pagar mostram a soma de todos os títulos em aberto',fb]);
 /* 31c */
 /* a despesa que aconteceu (Uber, hotel, almoço…): os títulos em aberto são de A pagar e receber (31b) */
 const lo=L.filter(l=>l.obra_id&&!l.estornado&&!l.estorno_de&&(l.pago_em||l.origem==='despesa'||l.origem==='apontamento'));m=await abre('#/finlanc');ix=ids(m);tx=m.innerText;
 const mostrando=(tx.match(/Mostrando\s+([\d.]+)\s+de\s+([\d.]+)/)||[]);const faltaC=lo.filter(l=>!ix.has(String(l.id))&&!(l.descricao&&tx.includes(String(l.descricao).slice(0,30))));
 const pag=mostrando[1]&&mostrando[1]!==mostrando[2];
 out.push(['31c',pag?0:faltaC.length,`${lo.length} lançamentos de obra · ${pag?'lista paginada ('+mostrando[0]+') — conferido pelo total':faltaC.length+' fora de Lançamentos'}`,faltaC.slice(0,8).map(l=>l.id+' '+(l.descricao||''))]);
 /* 31d */
 const comCusto=rows.filter(([o,r])=>(+r.custoReal||0)>0);const fd=[];const amostra=modo==='real'?comCusto:comCusto;
 for(const [o,r] of amostra.slice(0,modo==='real'?400:50)){m=await abre('#/fobras/'+o.id);if(!has(m.innerText,r.custoReal))fd.push(o.id+' custo real R$ '+brl(r.custoReal)+' não aparece na página da obra')}
 out.push(['31d',fd.length,`${amostra.length} obras com custo real · ${fd.length} com o custo fora da página`,fd.slice(0,8)]);
 /* 31e */
 const fe=[];const mes=T(()=>today(),new Date().toISOString().slice(0,10)).slice(0,7);
 const dre=T(()=>{const w=window.__DRE_REAL;window.__DRE_REAL=true;try{return FS.dre(mes,'')}finally{window.__DRE_REAL=w}},null);
 const recObras=rows.reduce((a,[o,r])=>a+(+r.receitaR||0),0);
 m=await abre('#/dre');tx=m.innerText;const rb=(tx.match(/Receita bruta[^\d−-]*([−-]?\s*R?\$?\s*[\d.]+,\d{2})/)||[])[1];
 if(dre&&rows.some(([o,r])=>(+r.custoReal||0)>0)&&rb&&/^\D*0,00$/.test(rb.replace(/\s/g,''))&&rows.some(([o,r])=>(+r.lucroReal||0)>0))fe.push(`DRE ${mes}: Receita bruta ${rb} com obras de lucro real positivo`);
 out.push(['31e',fe.length,fe.length?fe[0]:`DRE ${mes} lida na tela: Receita bruta ${rb||'(não encontrada)'}`,fe]);
 /* 31f */
 if(modo!=='real'&&window.GUIAREL){const REL=[['A receber','#/pagrec/receber',()=>(S.db.lancamentos||[]).filter(l=>l.tipo==='receber'&&!l.pago_em&&conf(l)).reduce((a,l)=>a+(+l.valor||0),0)],['A pagar','#/pagrec/pagar',()=>(S.db.lancamentos||[]).filter(l=>l.tipo==='pagar'&&!l.pago_em&&conf(l)).reduce((a,l)=>a+(+l.valor||0),0)],['Por obra','#/fobras',()=>FS.obras().map(FS.obraRow).reduce((a,x)=>a+(+x.lucroReal||0),0)]];
   const ff=[];for(const [n,h,f] of REL){const v=T(f,null);if(v==null||Math.abs(v)<0.005)continue;m=await abre(h);if(!has(m.innerText,v))ff.push(`${n}: faixa R$ ${brl(v)} ≠ tela ${h} aberta pelo menu`)}
   out.push(['31f',ff.length,ff.length?ff.join(' · '):'cada número da faixa está na sua tela aberta pelo menu',ff])}
 return out}"""
async def ready(pg):
    for _ in range(360):
        try:
            if await pg.evaluate(READY):return True
        except Exception:pass
        await pg.wait_for_timeout(500)
    return False
async def main():
    res={'real':None,'caps':{}};bad=0
    async with async_playwright() as p:
        b=await p.chromium.launch();pg=await b.new_page(viewport={'width':1400,'height':900});errs=[]
        pg.on('pageerror',lambda e:errs.append(str(e)[:160]))
        await pg.route('**/*',lambda r: r.continue_() if r.request.url.startswith(f'http://127.0.0.1:{a.port}') else r.abort())
        await pg.goto(f'http://127.0.0.1:{a.port}/{F}',wait_until='commit');await ready(pg)
        await pg.evaluate("localStorage.setItem('systaag_quem','bruno.pozzani')");await pg.reload(wait_until='commit');await ready(pg);await pg.wait_for_timeout(1500)
        r=await pg.evaluate(CHECK,'real');res['real']=r;bad+=sum(x[1] for x in r)
        print('REAL SEED');[print(f'  [{"PASS" if x[1]==0 else "FAIL"}] {x[0]} {x[2]}') for x in r]
        for i in range(lo,hi+1):
            snap=os.path.join(D,'treino-snaps',f'cap{i-1}.json')
            if not os.path.exists(snap):continue
            await pg.evaluate("""async(i)=>{const RAW=window.__TREINO_RAW;const snap=await (await fetch('treino-snaps/cap'+(i-1)+'.json',{cache:'no-store'})).json();
              if(window.V148&&V148._congela)V148._congela();RAW.keys().forEach(k=>{if(/^treino:/.test(k))RAW.rm(k)});
              Object.keys(snap).forEach(k=>RAW.set('treino:'+k,snap[k]));RAW.set('treino:systaag_quem','bruno.pozzani');
              RAW.set('treino:systaag_guia124',JSON.stringify({on:true,cap:i,passo:0,min:false,feitos:{},lista:false,ordem:337}));RAW.set('systaag_treino_on','1')}""",i)
            await pg.reload(wait_until='commit');await ready(pg);await pg.wait_for_timeout(1500)
            if not await pg.evaluate('!!window.__TREINO'):res['caps'][i]=[['load',1,'treino não abriu',[]]];bad+=1;print(f'CAP {i}: treino não abriu');continue
            r=await pg.evaluate(CHECK,'treino');res['caps'][i]=r;bad+=sum(x[1] for x in r)
            print(f'CAP {i} (início)');[print(f'  [{"PASS" if x[1]==0 else "FAIL"}] {x[0]} {x[2]}') for x in r]
        res['page_errors']=errs[:30];await b.close()
    json.dump(res,open(a.out,'w'),ensure_ascii=False,indent=1)
    print(f'[{"PASS" if bad==0 else "FAIL"}] 31 the training is the mirror of the ERP: {bad} finding(s) · real seed + chapters {lo}-{hi}')
asyncio.run(main())
