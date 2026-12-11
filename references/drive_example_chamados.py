"""Layer 13 — Chamados e OS (the Pós-venda nav's 'posvenda' route): abrir OS → OS vira proposta na obra certa → proposta aparece em Propostas AT → concluir OS."""
import asyncio,sys,os
from drive import run
async def steps(d):
    print('\n=== CHAMADOS E OS — OS → proposta de upgrade → OS concluída')
    await d.go('posvenda');n0=await d.ev("S.db.os.length")
    await d.clickon("S.pvTab='os'",nth=0)
    await d.select('#os_cli','c2');await d.fill('#os_tit','Keypad da suíte não responde + quer mais 2 keypads');await d.select('#os_obra','o2');await d.select('#os_tipo','Visita técnica')
    await d.click('+ Abrir OS')
    osid=await d.ev("S.db.os.slice(-1)[0].id")
    await d.check('OS aberta ligada à obra Apto MLC (o2)',f"S.db.os.length==={n0+1}&&get('os','{osid}').obra_id==='o2'")
    await d.check('Chamados › OS lista a OS nova',"[...document.querySelectorAll('#main table input')].some(i=>i.value.includes('Keypad da suíte não responde'))")
    await d.clickon("S.pvTab='hoje'",nth=0);await d.clickon(f"A.osViraProposta('{osid}')");pr=await d.ev("location.hash.split('/')[2]")
    await d.check('proposta pós-venda na obra da OS',f"get('propostas','{pr}').linha==='posvenda'&&get('propostas','{pr}').obra_id==='o2'")
    await d.check('a mesma proposta está em Pós-venda › Propostas AT (uma tabela só)',f"S.db.at_propostas.some(p=>p.id==='{pr}')")
    await d.go('pospropostas');await d.check('Propostas AT mostra a proposta do chamado',f"document.getElementById('main').innerText.includes(String(get('propostas','{pr}').numero))")
    await d.go(f'pospropostas/{pr}');await d.check('ficha AT: obra Apto MLC + contato/CEP herdados da obra',f"(p=>p.obra_id==='o2'&&document.getElementById('main').innerText.includes('ficha da obra'))(S.db.at_propostas.find(p=>p.id==='{pr}'))")
    await d.go('posvenda');await d.clickon("S.pvTab='os'",nth=0);await d.clickon(f"A.concluirOS('{osid}')")
    await d.check('OS concluída',f"get('os','{osid}').estado==='concluida'")
    await d.check('nova OS tem o shape das seeds',f"(()=>{{const k=Object.keys(S.db.os[0]).filter(k=>!(k in get('os','{osid}')));return k.length?{{ok:false,missing:k}}:true}})()")
asyncio.run(run(steps))
