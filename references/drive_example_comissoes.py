"""prototype-audit · layer 13 — COMISSÕES (reconstruída em 10/12/2026 a partir das regras do Bruno).

Regras (Bruno, 10/12/2026):
  · Comissão = SÓ a regra que cada pessoa tem em Pessoas › RH › Remuneração e comissão, em % da Margem TAAG
    (depois de custo, impostos, RT e bonificação), separada mão de obra × equipamentos por unidade. Sem regra → sem comissão.
  · Os 4,5% de "bonificação" = despesas administrativas da TAAG dentro da margem. Nunca vira comissão, conta ou pagamento.
    Padrão em Base › Parâmetros financeiros; cada unidade pode sobrescrever lá.
  · Venda de equipe paga o % da equipe UMA vez (nunca 1% + 1%). Bônus por meta não é regra: é "Bônus do mês" no Financeiro.
    Salário fixo fica no sistema (para "recebe o maior").

Tudo por clique. As checagens só LEEM o motor (V290) para comparar o número da tela com a conta que o dono do número faz.
run: DIR=<pasta do site> FILE=index.html PORT=8851 OUT=drive-comissoes.json PYTHONPATH=scripts python3 references/drive_example_comissoes.py
"""
import asyncio,sys,os
sys.path.insert(0,os.path.join(os.path.dirname(os.path.abspath(__file__)),'..','scripts'))
from drive import run
P='env_1tA2rKYmr0dZ'   # proposta 13228 (TAAG, consultor André)
BR=lambda js:"((v)=>'R$ '+Math.abs(v).toLocaleString('pt-BR',{minimumFractionDigits:2,maximumFractionDigits:2}))("+js+")"

async def abre_regras(d):
    await d.go('rh');await d.pg.wait_for_timeout(500)
    await d.click('Remuneração e comissão',exact=False);await d.pg.wait_for_timeout(500)

async def wizard(d,pessoa_js,status,degrau=None,unidades=('TAAG',),equipe=False,membros_js=(),eDe='team',pct=None,sal=None):
    await d.clickon('V290H.novo()');await d.pg.wait_for_timeout(300)
    fid=await d.ev(pessoa_js+'.id');await d.select('#v290_fid',fid);await d.pg.wait_for_timeout(150)
    await d.click(status,exact=False,scope='#v290w');await d.click('Continuar',scope='#v290w')
    if degrau:await d.click(degrau,scope='#v290w');await d.click('Continuar',scope='#v290w')
    for u in unidades:await d.click(u,exact=False,scope='#v290w')
    await d.click('Continuar',scope='#v290w')
    await d.clickon("V290H.set('equipe',true)" if equipe else "V290H.set('equipe',false)");await d.pg.wait_for_timeout(250)
    if equipe:
        for mj in membros_js:
            mid=await d.ev(mj+'.id');await d.clickon(f"V290H.tog('membros','{mid}')")
        await d.pg.select_option('#v290w select[aria-label="Até onde vai a equipe"]',eDe)
        for (u,parte),v in (pct or {}).items():
            if parte.endswith('·team'):
                sel=f'#v290w input[aria-label="{u} · {parte[:-5]} · vendas da equipe (%)"]';await d.pg.fill(sel,str(v));await d.pg.dispatch_event(sel,'input')
    await d.click('Continuar',scope='#v290w')
    for (u,parte),v in (pct or {}).items():
        if parte.endswith('·team'):continue
        quem,fl=parte.split('|');sel=f'#v290w input[aria-label^="{u} · {quem} · {fl}"]'
        await d.pg.fill(sel,str(v));await d.pg.dispatch_event(sel,'input')
    await d.click('Continuar',scope='#v290w')
    if sal:
        await d.clickon("V290H.set('sal',true)");await d.pg.wait_for_timeout(200)
        sel='#v290w input[aria-label="Salário fixo mensal (R$)"]';await d.pg.fill(sel,str(sal[0]));await d.pg.dispatch_event(sel,'input')
        await d.click(sal[1],exact=False,scope='#v290w')
    else:await d.clickon("V290H.set('sal',false)")
    await d.click('Continuar',scope='#v290w')
    await d.click('Salvar regras',scope='#v290w');await d.pg.wait_for_timeout(400)

async def steps(d):
    AN="V290.pessoaDe('André')"
    # 0 · sem regra → sem comissão
    await d.check('0 · nenhuma regra de fábrica para o André (tudo começa vazio)',f"!({AN}.com_regras||[]).length")
    await d.go(f'editor/{P}');await d.pg.wait_for_timeout(600)
    await d.clickon(f'NP.go("{P}",\'val\')');await d.pg.wait_for_timeout(700)
    await d.check('0 · a proposta 13228 diz que ninguém tem regra (o consultor não recebe)',"(document.getElementById('v290_prop')||{innerText:''}).innerText.includes('Ninguém tem regra')")
    # 1 · Base › Parâmetros financeiros: a bonificação é despesa administrativa, padrão 4,5%
    await d.go('parametros');await d.pg.wait_for_timeout(800)
    await d.check('1 · Base › Parâmetros: "Bonificação · despesas administrativas", padrão de todas as unidades = 4,5% e o texto diz que nunca vira título, pagamento nem comissão',"(()=>{const m=document.getElementById('main');const t=m.innerText;const lb=[...m.querySelectorAll('label,div,span')].find(e=>/^Padrão — todas as unidades/.test((e.innerText||'').trim()));const inp=lb&&(lb.querySelector('input')||lb.parentElement.querySelector('input'));return /Bonificação · despesas administrativas/.test(t)&&/não vira título, pagamento nem comissão/.test(t)&&!!inp&&Math.abs(parseFloat(String(inp.value).replace(',','.'))-4.5)<1e-9})()")
    # 2 · regra do André pelo assistente (cliques)
    await abre_regras(d)
    await wizard(d,AN,'Vendedores','Vendedor pleno',('TAAG',),pct={('TAAG','Mão de obra|vendas próprias'):5,('TAAG','Equipamentos|vendas próprias'):3},sal=(3000,'Recebe o maior'))
    await d.check('2 · gravou: André vendedor pleno, 5% MO + 3% equip. nas vendas próprias TAAG, salário fixo "recebe o maior"',
      f"(()=>{{const f={AN};const r=f.com_regras||[];return f.com_nivel==='vend'&&f.com_degrau==='pleno'&&r.length===2&&r.some(x=>x.un==='taag'&&x.parte==='serv'&&+x.pct===5&&x.de==='own')&&r.some(x=>x.un==='taag'&&x.parte==='equip'&&+x.pct===3&&x.de==='own')&&f.com_sal&&f.com_sal.modo==='maior'}})()")
    await d.check('2 · o cartão do André na tela de regras mostra 5% e 3%',"(()=>{const t=document.getElementById('main').innerText;return /André/.test(t)&&/5%\\s*da margem TAAG · mão de obra/.test(t)&&/3%\\s*da margem TAAG · equipamentos/.test(t)})()")
    # 3 · Testar numa proposta: o número da tela = a conta do motor (5% da margem MO + 3% da margem equip.)
    await d.select('#v290_teste',P);await d.pg.wait_for_timeout(500)
    await d.check('3 · teste na 13228: comissão do André na tela = 5% × margem MO + 3% × margem equipamentos',
      f"(()=>{{const p=get('propostas','{P}');const m=V290.margens(p);const v=m.s*0.05+m.e*0.03;const t=document.getElementById('main').innerText;return t.includes({BR('v')})&&t.includes({BR('m.t')})}})()")
    await d.check('3 · a ponte fecha na tela: margem = comissões + o que fica com a unidade',"/de margem = R\\$ [\\d.,]+ em comissões \\+ R\\$ [\\d.,]+ que fica com a unidade TAAG/.test(document.getElementById('main').innerText)")
    await d.check('3 · a base é a Margem TAAG: total = MO + equipamentos',f"(()=>{{const m=V290.margens(get('propostas','{P}'));return m.t>0&&Math.abs(m.t-(m.s+m.e))<0.01}})()")
    # 4 · equipe: um gerente com 1% de equipe sobre dois vendedores da mesma venda → 1% UMA vez
    G="V290.pessoaDe('Rodolfo')";V2="V290.pessoaDe('Renata')"
    await d.check('4 · as pessoas do teste existem no cadastro único (Rodolfo = gerente, Renata = 2ª vendedora)',f"!!{G}&&!!{V2}&&{G}.id!=={V2}.id&&{G}.id!=={AN}.id&&{V2}.id!=={AN}.id")
    await wizard(d,V2,'Vendedores','Vendedor júnior',('TAAG',),pct={('TAAG','Mão de obra|vendas próprias'):2,('TAAG','Equipamentos|vendas próprias'):2})
    await wizard(d,G,'Gerentes',None,('TAAG',),equipe=True,membros_js=(AN,V2),eDe='team',pct={('TAAG','Mão de obra·team'):1,('TAAG','Equipamentos·team'):1})
    await d.check('4 · gravou: gerente com 1% de equipe (MO e equip.) e os dois vendedores debaixo dele',
      f"(()=>{{const g={G};const r=g.com_regras||[];return g.com_nivel==='gerente'&&r.filter(x=>x.de==='team'&&+x.pct===1).length===2&&{AN}.com_gestor===g.id&&{V2}.com_gestor===g.id}})()")
    # a venda passa a ter os dois vendedores — pela tela da proposta (chips de consultor)
    await d.go(f'editor/{P}');await d.pg.wait_for_timeout(600)
    await d.clickon(f'NP.go("{P}",\'cad\')');await d.pg.wait_for_timeout(600)
    await d.clickon(f'A.toggleConsultor(&quot;{P}&quot;,&quot;Renata&quot;)'.replace('&quot;','"'))
    await d.check('4 · a venda 13228 tem os dois vendedores da equipe',f"(get('propostas','{P}').consultores||[]).length===2")
    await d.check('4 · a equipe ganha 1% UMA vez (nunca 1% + 1%)',f"(()=>{{const o=V290.pctsDa(get('propostas','{P}')).out[{G}.id];return !!o&&Math.abs(o.serv-1)<1e-9&&Math.abs(o.equip-1)<1e-9}})()")
    await abre_regras(d);await d.select('#v290_teste',P);await d.pg.wait_for_timeout(500)
    await d.check('4 · na tela de teste o gerente aparece com 1% (uma vez) da margem',f"(()=>{{const t=document.getElementById('main').innerText;const g={G};const m=V290.margens(get('propostas','{P}'));return t.includes(g.nome)&&t.includes({BR('m.s*0.01')})&&t.includes({BR('m.e*0.01')})}})()")
    # 5 · a proposta mostra as comissões desta proposta (passo 4) com o mesmo número
    await d.go(f'editor/{P}');await d.pg.wait_for_timeout(600)
    await d.clickon(f'NP.go("{P}",\'val\')');await d.pg.wait_for_timeout(700)
    await d.check('5 · "Comissões desta proposta" lista André, o 2º vendedor e o gerente — e ninguém pela bonificação',
      f"(()=>{{const t=(document.getElementById('v290_prop')||{{innerText:''}}).innerText;return t.includes('André')&&t.includes({V2}.nome)&&t.includes({G}.nome)&&!/bonifica[cç][aã]o.*R\\$/i.test(t.split('Margem TAAG').pop()||'')}})()")
    # 6 · Financeiro › Comissões: as regras aparecem só para leitura, a forma de pagamento é do Financeiro, o Bônus do mês existe e não é regra
    await d.go('fcontas/comissoes');await d.pg.wait_for_timeout(800)
    await d.check('6 · Financeiro › Comissões mostra as pessoas com regra (só leitura) e o Bônus do mês',
      f"(()=>{{const t=document.getElementById('main').innerText;return t.includes('André')&&t.includes({G}.nome)&&/Bônus do mês/.test(t)}})()")
    await d.check('6 · nenhuma conta a pagar nasce da bonificação',"!S.db.lancamentos.some(l=>/bonifica/i.test(String(l.origem||'')+' '+String(l.sub||'')+' '+String(l.papel||'')+' '+String(l.categoria||'')))")

if __name__=='__main__':asyncio.run(run(steps))
