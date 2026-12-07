# Recupera os resultados de fatias já feitas a partir do Excel commitado (quando a pasta de trabalho da sessão anterior se perdeu).
# Uso: python3 recuperar.py <xlsx> <DIR> <fatias a manter, ex.: sistema-vendida,projeto-rascunho,...>
import json, sys, os
from openpyxl import load_workbook
xl, D, manter = sys.argv[1], sys.argv[2], set(sys.argv[3].split(','))
TIPO = {'Sistema completo':'sistema','Proposta de projeto':'projeto','Projeto + cabeamento':'projeto_cabeamento','Cabeamento':'cabeamento','Upgrade':'upgrade',
        'Proposta adicional':'adicional','Acústica':'acustica','Venda Focal':'focal','Atendimento / Pós-venda':'posvenda'}
PASSO = {'1 Cadastro':'cad','2 Sistemas':'sis','2 Escopo do projeto':'esc','2 Cabeamento':'cab','2 Ambiente acústico':'acu','2 Produtos Focal':'foc','2 Atendimento':'pv',
         '3 Projeto':'plan','3 Plantas':'plan','4 Valores e margem':'val','5 Pagamento e NF':'pag','6 Arquivos gerados':'arq','7 Mais':'mais'}
def passo(s):
    if s and s.startswith('7 Mais › '): return 'mais/'+s.split('› ',1)[1]
    return PASSO.get(s, s)
wb = load_workbook(xl, read_only=True)
tela = {}; pend = []; pop = []
for r in wb['Conferências'].iter_rows(min_row=2, values_only=True):
    o = dict(passo=passo(r[0]), elemento=r[1], esperado=r[4] or '', resultado=r[5] or '', ok=r[6]=='sim', defeito=r[7] or '', correcao=r[8] or '', commit=r[9] or '')
    if r[11].startswith('Base'):
        pop.append(dict(o, tipo=TIPO.get(r[2], r[2]), estado='vendida' if r[3]=='vendida em andamento' else r[3], pid=r[10])); continue
    if r[2] is None: pend.append(o); continue   # (abertura): vai com a fatia seguinte
    k = TIPO[r[2]] + '-' + ('vendida' if r[3]=='vendida em andamento' else r[3])
    o.update(tipo=TIPO[r[2]], estado=r[3])
    if k not in tela: tela[k] = [dict(x, tipo='', estado='') for x in pend]; pend = []
    tela[k].append(o)
res = {r[0]: r[1] for r in wb['Resumo'].iter_rows(values_only=True) if r and r[0]}
for k, rows in tela.items():
    if k not in manter: continue
    json.dump({'rows': rows, 'recuperado': 'do relatório de 01/12/2026 17:29'}, open(os.path.join(D, f'aud-{k}.json'), 'w'), ensure_ascii=False)
    open(os.path.join(D, f'aud-{k}.log'), 'w').write(f'linhas {len(rows)} (recuperadas do relatório de 01/12/2026 17:29)\n')
    print(k, len(rows))
json.dump({'n': res.get('Base real: propostas conferidas', 0), 'arquivos': res.get('Base real: arquivos gerados e abertos', 0), 'abortados': res.get('Escritas na Base (abortadas)', 0), 'linhas': pop},
          open(os.path.join(D, 'aud-pop-recuperado.json'), 'w'), ensure_ascii=False)
print('base', len(pop), res.get('Base real: propostas conferidas'), res.get('Base real: arquivos gerados e abertos'))
