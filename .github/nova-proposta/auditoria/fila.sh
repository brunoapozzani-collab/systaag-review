#!/bin/bash
# Fila única das 27 fatias da auditoria da tela (tipo × estado). Cada cópia deste script é uma "faixa": pega a próxima fatia livre
# (trava atômica com mkdir em $DIR/trava), no máximo 3 navegadores de auditoria ao mesmo tempo. Rode 3–4 faixas em paralelo:
#   DIR=<pasta de trabalho> URL=http://localhost:4103/ LIBS=<node_modules com pdf-parse, xlsx, jszip> COMMIT=<commit no ar> nohup ./fila.sh &
# Resultado de cada fatia: $DIR/aud-<tipo>-<estado>.json (+ .log); fim de cada fatia anotado em $DIR/fatias.log.
AQUI=$(cd "$(dirname "$0")" && pwd); cd "${DIR:?defina DIR}"; mkdir -p trava
for t in sistema adicional projeto acustica projeto_cabeamento focal cabeamento posvenda upgrade; do for e in rascunho enviada vendida; do
  mkdir trava/$t-$e 2>/dev/null || continue
  while [ $(pgrep -fc "^node .*audita-tela.cjs") -ge 3 ]; do sleep 20; done
  LIBS=$LIBS COMMIT=$COMMIT timeout 5400 node "$AQUI/audita-tela.cjs" "${URL:-http://localhost:4103/}" aud-$t-$e.json $t $e > aud-$t-$e.log 2>&1
  echo "$(date +%H:%M) $t $e fim: $(grep -v preload aud-$t-$e.log | tail -1)" >> fatias.log
done; done
