# Tabela do estado das 27 fatias (para o AUDITORIA-ESTADO.md). Uso: python3 estado.py <DIR>
import json, os, sys, subprocess
D = sys.argv[1]
T = ['sistema','adicional','projeto','acustica','projeto_cabeamento','focal','cabeamento','posvenda','upgrade']; E = ['rascunho','enviada','vendida']
rodando = subprocess.run(['pgrep','-fa','^node .*audita-tela.cjs'], capture_output=True, text=True).stdout
print('| Fatia | Estado | Checagens | Com problema | Resultado |'); print('|---|---|---|---|---|')
for t in T:
    for e in E:
        j = os.path.join(D, f'aud-{t}-{e}.json'); lg = os.path.join(D, f'aud-{t}-{e}.log')
        fim = os.path.exists(lg) and any(l.startswith('linhas') for l in open(lg, errors='ignore'))
        st = 'feita' if fim else ('rodando' if f'aud-{t}-{e}.json' in rodando else ('parou — refazer' if os.path.exists(lg) else 'na fila'))
        n = b = ''
        if os.path.exists(j):
            try: r = json.load(open(j))['rows']; n = len(r); b = sum(1 for x in r if not x['ok'])
            except Exception: pass
        print(f'| {t} · {e} | {st} | {n} | {b} | `aud-{t}-{e}.json` |')
