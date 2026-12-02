# Tabela do estado das 27 fatias (para o AUDITORIA-ESTADO.md). Uso: python3 estado.py <DIR>
import json, os, sys, subprocess
D = sys.argv[1]
T = ['sistema','adicional','projeto','acustica','projeto_cabeamento','focal','cabeamento','posvenda','upgrade']; E = ['rascunho','enviada','vendida']
rodando = subprocess.run(['pgrep','-fa','^node .*audita-tela.cjs'], capture_output=True, text=True).stdout
def classe(r):
    t=r.get('resultado','');e=r.get('elemento','')
    if 'Nome na NF' in e and ('NÃO clicou' in t or 'NÃO encontrado' in t): return 'executor: volta à foto faz o nome na NF oscilar (sem ela, estável em 6 sincronizações; clique à mão ok)'
    if '2ª tentativa' in t or 'NÃO clicou' in t or 'não levou ao passo' in r.get('defeito','') or 'NENHUM arquivo' in t: return 'clique perdido (defeito do PR #16 / tempo do teste)'
    if 'ERR_TUNNEL' in t or 'acoustaag' in t.lower(): return 'ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner'
    if 'marca' in t and 'Focal' in t: return 'nome da cópia TESTE com “focal”'
    if 'NÃO encontrado' in t: return 'executor: campo/estado de tela'
    if 'v197' in t or 'S.changed' in t or 'comissao_pct' in t: return 'executor: volta da foto'
    return 'VER: '+r.get('passo','')+' '+e[:40]
print('| Fatia | Estado | Checagens | Com problema | Achados | Resultado |'); print('|---|---|---|---|---|---|')
for t in T:
    for e in E:
        j = os.path.join(D, f'aud-{t}-{e}.json'); lg = os.path.join(D, f'aud-{t}-{e}.log')
        fim = os.path.exists(lg) and any(l.startswith('linhas') for l in open(lg, errors='ignore'))
        st = 'feita' if fim else ('rodando' if f'aud-{t}-{e}.json' in rodando else ('parou — refazer' if os.path.exists(lg) else 'na fila'))
        n = b = ''; ach=''
        if os.path.exists(j):
            try:
                r = json.load(open(j))['rows']; n = len(r); b = sum(1 for x in r if not x['ok'])
                import collections; c=collections.Counter(classe(x) for x in r if not x['ok']); ach='; '.join(f'{v} {k}' for k,v in c.most_common()) or '—'
            except Exception: pass
        print(f'| {t} · {e} | {st} | {n} | {b} | {ach} | `aud-{t}-{e}.json` |')
