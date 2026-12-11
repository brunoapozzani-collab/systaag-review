"""Layer 13 — bonificação travada (s94): shown on the proposal, editable only by a gestor (Base access); engine refuses everyone else; new propostas inherit the Base value."""
import asyncio,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from drive import run
async def switch(d,login):
    await d.pg.click('.userpill');await d.pg.wait_for_timeout(300);await d.click(login,exact=False,first=True);await d.pg.wait_for_timeout(400)
async def steps(d):
    print('\n=== bonificação travada')
    pr=await d.ev("S.db.propostas.find(p=>p.linha==='taag'&&M.resumo(p).tot>0).id")
    await d.check('Base: padrão 4,5% guardado nas regras',"S.db.regras.bonificacao_padrao===4.5")
    await switch(d,'izaque.ventura');await d.check('usuário trocado por clique (sem prompt): operador',"S.user==='izaque.ventura'&&papelDoUsuario()==='operador'")
    await d.go('editor/'+pr,800)
    await d.check('operador: bonificação aparece travada (cadeado), sem campo editável',"(t=>t.includes('BONIFICAÇÃO'))(document.getElementById('main').innerText)&&!document.querySelector('#main input[onchange*=\"\\'bonificacao\\'\"]')&&!!document.querySelector('#main span[title*=\"só gestores\"]')")
    await d.check('operador: RT e negociação continuam editáveis',"!!document.querySelector('#main input[onchange*=\"\\'rt\\'\"]')&&!!document.querySelector('#main input[onchange*=\"\\'negociacao\\'\"]')")
    await d.go('dblistas/regras');await d.check('operador: Base mostra o padrão travado',"(t=>t.includes('Bonificação do vendedor · padrão')&&t.includes('só gestores alteram'))(document.getElementById('main').innerText)&&!document.querySelector('#main input[onchange*=bonificacao_padrao]')")
    await switch(d,'bruno.pozzani');await d.check('gestor de volta',"papelDoUsuario()==='gestor'")
    await d.go('editor/'+pr,800);await d.check('gestor: campo editável',"!!document.querySelector('#main input[onchange*=\"\\'bonificacao\\'\"]')")
    await d.fillc('#main input[onchange*="\'bonificacao\'"]','5')
    await d.check('gestor altera e fica no rastro',f"get('propostas','{pr}').bonificacao===5&&S.eventos.some(e=>/bonificação 4.5% → 5%/.test(e.acao))")
    await d.fillc('#main input[onchange*="\'bonificacao\'"]','4.5')
    await d.go('dblistas/regras');await d.fillc('#main input[onchange*=bonificacao_padrao]','5')
    await d.check('gestor altera o padrão na Base',"S.db.regras.bonificacao_padrao===5")
    await d.go('pipeline');await d.click('Nova oportunidade');await d.click('Cliente novo do zero')
    await d.fill('#wz_nome','Cliente Bonif Drive');await d.fill('#wz_cod','CBD');await d.select('#wz_fr','taag');await d.select('#wz_cons','Isabela');await d.pg.select_option('#wz_arq',index=1);await d.click('Criar oportunidade')
    await d.click('Montar proposta de Sistema',exact=False)
    await d.check('proposta nova nasce com a bonificação da Base (5%)',"S.db.propostas.slice(-1)[0].bonificacao===5")
    await d.go('dblistas/regras');await d.fillc('#main input[onchange*=bonificacao_padrao]','4.5')
if __name__=="__main__":asyncio.run(run(steps))
