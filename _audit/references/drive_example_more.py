"""Worked example for layer 13 (updated 30-Sep: select-then-confirm separation, one proposta page).
   PYTHONPATH=../scripts DIR=<folder of the html> FILE=<file.html> OUT=drive.json python3 drive_example_more.py
"""
"""FULL DRIVE 2–4 — Focal store sale, Pós-venda (OS → upgrade), Acústica."""
import asyncio;from drive import *;
from drive_example_taag import see,SEE
async def fin_confirm_and_receive(d,pr):
    await d.go('vendas');await d.clickon(f"vendaAberta==='{pr}'");await d.click('Confirmar venda e abrir no Financeiro')
    ok=await d.check('Financeiro confirmou: títulos = valor',f"Math.abs(S.db.lancamentos.filter(l=>l.origem_id==='{pr}'&&l.tipo==='receber').reduce((a,l)=>a+l.valor,0)-M.total(get('propostas','{pr}')))<1")
    for lid in await d.ev(f"S.db.lancamentos.filter(l=>l.origem_id==='{pr}'&&l.tipo==='receber'&&!l.pago_em).map(l=>l.id)"):
        await d.go('receber');await d.clickon(f"A.receber('{lid}'")
    await d.check('tudo recebido',f"S.db.lancamentos.filter(l=>l.origem_id==='{pr}'&&l.tipo==='receber').every(l=>l.pago_em)")
async def separate_dispatch(d,pr):
    await d.go(f'ocprop/{pr}')
    for pid in await d.ev(f"tPropostaB('{pr}').rows.filter(r=>r.pend>0&&!isMedido(r.pid)).map(r=>r.pid)"):
        await d.tick(f'[data-sel="{pid}"]')
    await d.click('Separar…');await d.click('Confirmar separação')
    bat=await d.ev(f"(S.db.bateladas.filter(b=>b.proposta_id==='{pr}').slice(-1)[0]||{{}}).id")
    await d.go('separacao/'+bat.replace('#','%23'));await d.click('Despachar')
    await d.check('Estoque separou e entregou tudo',f"tPropostaB('{pr}').pendente===0&&tPropostaB('{pr}').cliente===tPropostaB('{pr}').req")
async def focal(d):
    print('\n=== FOCAL — venda de loja (PIX, retirada)')
    await d.go('focal');await d.clickon("cartAdd('p3',1)");await d.clickon("cartAdd('p4',1)");await d.clickon("cartAdd('p4',1)")
    await d.clickon("S.fview='checkout'",nth=-1);await d.fill('#fc_nome','Carolina Mendes');await d.pg.dispatch_event('#fc_nome','change');await d.fill('#fc_zap','(11) 98888-1234');await d.pg.dispatch_event('#fc_zap','change')
    await d.click('⚡ PIX',exact=False);await d.click('🏪 Retirar na loja',exact=False);await d.click('Confirmar pedido')
    pr=await d.ev("S.db.propostas.filter(p=>p.linha==='focal').slice(-1)[0].id");num=await d.ev(f"get('propostas','{pr}').numero")
    await d.check('pedido da loja virou proposta Focal vendida (cliente novo criado)',f"get('propostas','{pr}').estado==='vendida'&&S.db.clientes.some(c=>c.nome==='Carolina Mendes')")
    await see(d,'aparece nos Pedidos da loja','focal',num) if False else None
    await d.go('focal');await d.clickon("S.fview='pedidos'");await d.check('Focal › Pedidos mostra o pedido',f"document.getElementById('main').innerText.includes('Carolina')")
    await see(d,'Financeiro › Vendas a confirmar','vendas','Carolina Mendes')
    await see(d,'Estoque › Obras & Compras mostra o que o pedido pede','ocprop/'+pr,num)
    await d.check('plano PIX à vista, 5% de desconto aplicado',f"(p=>p.fin.plano_pag&&p.fin.plano_pag.length===1&&p.ajuste<0)(get('propostas','{pr}'))")
    await fin_confirm_and_receive(d,pr)
    await separate_dispatch(d,pr)
    await d.check('retirada na loja → venda CONCLUÍDA (não fica "em obra")',f"get('propostas','{pr}').estado==='concluida'")
    await d.check('invariantes','ASM.ok()')
    return pr
async def posvenda(d):
    print('\n=== PÓS-VENDA — OS → proposta de upgrade → obra existente')
    await d.go('posvenda');await d.clickon("S.pvTab='os'",nth=0)
    await d.select('#os_cli','c2');await d.fill('#os_tit','Keypad da suíte não responde + quer mais 2 keypads');await d.select('#os_obra','o2');await d.select('#os_tipo','Visita técnica')
    await d.click('+ Abrir OS')
    osid=await d.ev("S.db.os.slice(-1)[0].id")
    await d.check('OS aberta ligada à obra Apto MLC (o2)',f"get('os','{osid}').obra_id==='o2'")
    await d.clickon("S.pvTab='hoje'",nth=0);await d.clickon(f"A.osViraProposta('{osid}')");pr=await d.ev("location.hash.split('/')[2]");num=await d.ev(f"get('propostas','{pr}').numero")
    await d.check('proposta pós-venda na obra da OS',f"get('propostas','{pr}').linha==='posvenda'&&get('propostas','{pr}').obra_id==='o2'")
    await d.fill('#nb','Suíte master');await d.click('Criar');bid=await d.ev(f"blocosDe(get('propostas','{pr}'))[0].id")
    await d.select(f'#lp_{bid}','p4');await d.fill(f'#lq_{bid}',3);await d.click('Adicionar')
    await d.clickon(f"blocos.find(x=>x.id==='{bid}')._tab='sv'");await d.fillc(f"input[onchange*=\"setServ('{pr}','{bid}','instalacao'\"]",1)
    await d.click('Enviar para pré-vendas (cria versão)');await d.click('Guilherme validou');await d.click('Enviar para Proposta');await d.click('Rodolfo assina');await d.click('Thaís assina')
    await d.click('O cliente disse sim (sinal + assinatura)');await d.click('VENDIDO — Financeiro → Projetos → Estoque',exact=False)
    await d.check('upgrade VENDIDO',f"get('propostas','{pr}').estado==='vendida'")
    await see(d,'Operação › Apto MLC mostra a proposta nova','obras/o2',num)
    await fin_confirm_and_receive(d,pr)
    await separate_dispatch(d,pr)
    await d.go('obras/o2');i=await d.ev("get('obras','o2').etapas.findIndex(e=>e.subetapa==='Instalação de Keypads')")
    await d.select(f"[onchange*=\"oset('o2','etapas.{i}.status'\"]",'Finalizado');await d.pg.wait_for_timeout(250)
    await d.go('posvenda');await d.clickon("S.pvTab='os'",nth=0);await d.clickon(f"A.concluirOS('{osid}')")
    await d.check('OS concluída',f"get('os','{osid}').estado==='concluida'")
    await d.check('invariantes','ASM.ok()')
    return pr
async def acustica(d):
    print('\n=== ACÚSTICA — cliente que já existe (GDS)')
    await d.go('pipeline');await d.click('Nova oportunidade');await d.click('Proposta para cliente que JÁ existe')
    await d.select('#wz_cli','c7');await d.fill('#wz_cod','GDA');await d.select('#wz_fr','acustica');await d.select('#wz_cons','Edson');await d.click('Criar oportunidade')
    await d.click('Montar proposta de Sistema',exact=False);pr=await d.ev("location.hash.split('/')[2]")
    await d.check('proposta de Acústica na obra do cliente (Casa GDS)',f"get('propostas','{pr}').linha==='acustica'&&get('propostas','{pr}').obra_id==='o6'")
    await d.fill('#nb','Home theater — tratamento acústico');await d.click('Criar');bid=await d.ev(f"blocosDe(get('propostas','{pr}'))[0].id")
    await d.select(f'#lp_{bid}','p2');await d.fill(f'#lq_{bid}',1);await d.click('Adicionar')
    await d.clickon(f"blocos.find(x=>x.id==='{bid}')._tab='sv'");await d.fillc(f"input[onchange*=\"setServ('{pr}','{bid}','instalacao'\"]",3)
    await d.click('Enviar para pré-vendas (cria versão)');await d.click('Guilherme validou');await d.click('Enviar para Proposta');await d.click('Rodolfo assina');await d.click('Thaís assina')
    await d.click('O cliente disse sim (sinal + assinatura)');await d.click('VENDIDO — Financeiro → Projetos → Estoque',exact=False)
    await d.check('Acústica VENDIDO',f"get('propostas','{pr}').estado==='vendida'")
    num=await d.ev(f"get('propostas','{pr}').numero")
    await see(d,'Propostas lista a venda de Acústica','propostas',num)
    await d.check('a negociação de Acústica fechou (Pipeline › Fechadas)',f"S.db.negociacoes.some(n=>n.frente==='acustica'&&n.proposta_ids.includes('{pr}')&&n.resultado==='fechada')")
    oid=await d.ev(f"get('propostas','{pr}').obra_id");await see(d,'Operação › Casa GDS mostra a proposta de Acústica','obras/'+oid,num)
    await separate_dispatch(d,pr)
    await fin_confirm_and_receive(d,pr)
    await d.check('invariantes','ASM.ok()')
    return pr
async def steps(d):
    for f in [focal,posvenda,acustica]:
        try:await f(d)
        except Exception as e:print('!! STOPPED in',f.__name__,':',str(e)[:300]);d.log.append(['STOP',f.__name__+': '+str(e)[:300],False,''])
if __name__=="__main__":asyncio.run(run(steps))
