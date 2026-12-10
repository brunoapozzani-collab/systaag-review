# Auditoria da tela nova de proposta — estado e passagem de bastão

Atualizado: 02/12/2026 03:40 (horário do contêiner). Pedido do Bruno (30/11–01/12/2026): auditar a tela nova de proposta inteira
(passos 1 Cadastro a 7 Mais, cada botão/link/cartão/campo, 9 tipos × 3 estados, Modo cliente, Consolidado, cada documento gerado e aberto)
na build de produção, corrigir cada defeito real num PR pequeno (merge + deploy), e entregar o relatório em Excel com filtros.

## Regras (valem para qualquer sessão que continue)
- **Só leitura nos registros reais.** Rodar sempre numa cópia que NÃO é o endereço oficial: o `nuvem-config.js` deixa toda cópia fora de
  systaag-review-tau.vercel.app só leitura, e os scripts ainda abortam (e contam) toda escrita ao Supabase. Tem de dar 0.
- **Escrita só nas cópias rotuladas “TESTE v254 — não é proposta real”** que o próprio teste cria (`aud-page.js › criaFixtures`).
- **Nunca chamar `load()`; nunca deixar dado de semente/teste sincronizar** com a Base compartilhada.
- **Cada defeito real = um PR pequeno**, merge quando os checks (Vercel) ficarem verdes, confirmar o deploy em produção (commit no alias
  systaag-review-tau.vercel.app). Branch de trabalho: `claude/wizardly-euler-gdpndc` (só ela recebe push).
- O navegador do contêiner não pode abrir o endereço oficial (permissão negada); a conferência é feita na build de produção servida
  localmente (`node build.mjs`, igual à Vercel) — com os CDNs reais.
- Postar uma linha ao Bruno a cada fatia que termina; atualizar este arquivo e o Excel.

## CONCLUÍDA — 02/12/2026 03:40
**27 de 27 fatias feitas** (+2 refeitas extras), Base real inteira (1.564 propostas, 16.965 conferências, 12.273 arquivos, 0 problema).
Tela: 11.531 conferências · 11.206 ok · 325 marcadas = **322 ambiente** (base da Acústica / Acoustaag Pro, outro Supabase que a rede deste
contêiner recusa) + **3 executor** (volta à foto faz o nome na NF oscilar; sem ela, estável) · **0 defeito da tela em aberto**.
Escritas abortadas pelo teste na tela: 2 (as 2 fatias de Acústica, build anterior ao v273) — origem achada e corrigida (v273).
Defeitos corrigidos nesta sessão: v267 gravação (PR #20, 4e02921), v268 digitação cortada pelo redesenho da nuvem (PR #21, 8a022ec),
v273 cópia só leitura gravava na base da Acústica (PR #30, 3c98d57) — todos no ar. Relatório: `auditoria-tela-nova-proposta.xlsx`
(abas Resumo · Conferências com “Classe do problema” · Defeitos e correções · Fatias com o commit da build de cada fatia).
Resultados de cada fatia rodada nesta sessão: `resultados/` (json.gz + log).

## Sessão de 01/12 (noite) — session_01VRdCzykkBaMyh5mUsgVuwX (assumiu da session_01VRdCzwRv3hT9bFd21CtD2y)
Branch de trabalho desta sessão: `claude/gallant-meitner-jozobm`. Pasta de trabalho `W=/tmp/claude-0/-home-user-systaag-review/ebae30d7-3c49-5211-9a3a-2cee5479fca0/scratchpad`.
1. **Gravação congelando a tela — FEITO, no ar.** PR #20 (`ee50338`, merge `4e02921`), deploy de produção `dpl_7cejqceKAcRFpvA5186xwzBQZn7r`
   (READY, alias systaag-review-tau.vercel.app). Medido na build de produção, proposta TESTE, navegador sozinho:
   **antes** cada campo ≈2,0 s de tela presa (1,1–1,6 s na hora — `save` 0,26–0,42 s + redesenho — e mais ≈0,8 s logo depois: compressão +
   comparação da nuvem); **depois** 0,16–0,23 s por campo (`save` 11–19 ms); a sincronização completa roda uma vez quando a pessoa para
   (3 s sem tecla/clique; máx. 60 s), em partes de 0,3–0,6 s, ao trocar de tela e ao sair da aba. Provas: ponto fixo (rodar tudo de novo
   depois do adiado não muda nenhuma tabela), gravação local = memória, troca de tela e pagehide descarregam, 0 erro, 0 escrita.
   Medidor: `h/profsave.cjs` e `h/prova.cjs` (pasta W). Observação fora do escopo: há uma rotina que muda `negociacoes[].planilha.linha`
   na memória sem gravar (igual na build antiga; vai para o disco na próxima gravação).
2. **Digitação cortada pelo redesenho da nuvem — FEITO, no ar.** Provado à mão (`h/redesenho.cjs`): com a pessoa digitando no endereço
   da obra, um registro que chega de outro computador redesenhava a tela 3×, cortava o texto (“…abcd”), tirava o foco e as letras seguintes
   viravam atalhos (tela Hoje) — igual na build anterior ao PR #20. PR #21 (v268, merge `8a022ec`), deploy `dpl_DAxgSYNLwdVfJuU6eqPQUu7K2hD6`
   no alias. Depois: 0 redesenho durante a digitação, texto inteiro gravado, dado de fora aplicado. O clique num botão de passo não se perdia.
   O executor contava “o elemento sumiu” (redesenho da nuvem) como clique — corrigido (`c138e88`); as fatias em curso foram reiniciadas.
6. **Escrita na base real da Acústica a partir de cópia só leitura — FEITO.** A reprodução registrou `PATCH propostas_acustica?id=eq.prop_68089_930515
   {"proposta_numero":"TESTE-20-env"}` (vincular ao Acoustaag). A trava do `nuvem-config.js` só cobria a base compartilhada. PR #30 (v273, merge
   `3c98d57`): a trava vale para todo `*.supabase.co` (menos `/auth/v1/`). Prova `h/acu-escrita.cjs`: antes o PATCH sai da página; depois nada sai. Deploy `dpl_4mRPZrAdcy9Hrd1s2H8gkKVv2dYV` no alias.
5. **02/12 ~01h50 — o contêiner reiniciou** (a pasta W sobreviveu). Retomado com `h/retoma.sh` (W): Acústica · rascunho (de novo do início),
   projeto + cabeamento · rascunho e Upgrade · rascunho (extras) e `dbg-acu-env` — Acústica · enviada de novo com registro de escrita, porque a
   rodada dela (568 checagens, 0 problema) registrou **1 escrita abortada** ao Supabase (nada saiu; a regra é 0): investigar a origem.
4. **Também refeitas** (não estavam na lista, mas tinham 19 + 2 “clique perdido” de antes do PR #16): projeto + cabeamento · rascunho e
   Upgrade · rascunho (`h/extra.sh`, build 8a022ec). Acústica e Venda Focal rodam com limite de 3 h (`h/acu.sh`, `h/foc.sh`; a de 90 min estourou).
   Executor corrigido nesta sessão: clique só conta se mudou o endereço/abriu janela; foto tirada com a base sincronizada (v267); número da cópia
   TESTE sem o tipo (“focal” no número impresso virava marca); base da Acústica (outro Supabase, bloqueado aqui) = ambiente.
   Excel: coluna “Classe do problema” e aba “Fatias” (commit da build de cada fatia).
3. **Fatias:** as que começaram depois das 21h10 rodam na build com o v268 (porta 4106, `COMMIT=8a022ec`); sistema · rascunho/enviada e
   adicional · rascunho rodam na `4e02921`. Os resultados das 15 feitas se perderam com a pasta da sessão anterior; as 14 mantidas foram **recuperadas do Excel**
   (`auditoria/recuperar.py`, contagens iguais à tabela) e têm trava em `$W/trava`. Rodando na build com a correção (`COMMIT=4e02921`) as 13:
   adicional · rascunho, acústica × 3 e as 9 refeitas (sistema · rascunho/enviada, adicional · enviada, projeto + cabeamento · enviada,
   Venda Focal × 3, Cabeamento · rascunho/enviada). Resultado de cada fatia terminada é copiado para `.github/nova-proposta/resultados/`
   (commitado) — depois de um reinício: `cp .github/nova-proposta/resultados/aud-* $W/`, criar a trava de cada uma e rodar a fila.

## Base real — FEITA
1.564 propostas (todas), só leitura, na build no ar: cada passo desenhado, Conferência (x de y = linhas), vista do cliente, e **todos** os
cartões de documento gerados e **abertos** com leitor independente (pdf.js, SheetJS, JSZip, texto). **16.965 conferências, 12.273 arquivos,
0 problema, 0 escrita.** Resultado: `aud-pop-0a1200.json` + `aud-pop-1200.json` (pasta de trabalho) e no Excel.

## Tela — 27 fatias (tipo × estado), propostas TESTE
**Situação (01/12, fim da tarde):** 20 de 27 feitas; 0 defeito real sem explicação — todo “com problema” cai numa das classes da coluna
Achados: (1) clique perdido = o defeito corrigido no PR #16 (ou o tempo do próprio teste antes dele); (2) executor (campo achado pelo valor,
estado de tela, volta da foto) — corrigido no executor; (3) nome da cópia TESTE com “focal” — corrigido; (4) ambiente: Acoustaag Pro.
**Faltam rodar (7):** adicional · rascunho, acústica · rascunho / enviada / vendida, projeto + cabeamento · rascunho, upgrade · rascunho / enviada.
**Refazer no fim (rodaram antes do PR #16 e/ou das correções do executor):** sistema · rascunho, sistema · enviada, adicional · enviada,
projeto + cabeamento · enviada, Venda Focal · rascunho / enviada / vendida, Cabeamento · rascunho / enviada — para cada uma: apagar
\`$W/trava/<tipo>-<estado>\`, mover \`aud-<tipo>-<estado>.*\` para \`velhos/\` e rodar a fila.
**Limites do ambiente de teste (não são defeitos):** propostas de Acústica carregam o Acoustaag Pro (\`acoustaag-pro.vercel.app\`); daqui ele
responde 403 (login da Vercel) ou cai no proxy (ERR_TUNNEL) — o executor registra como “ambiente”. O endereço oficial não abre deste contêiner
(permissão negada); a conferência é na build de produção servida localmente.

| Fatia | Estado | Checagens | Com problema | Achados | Resultado |
|---|---|---|---|---|---|
| sistema · rascunho | feita | 470 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-sistema-rascunho.json` |
| sistema · enviada | feita | 492 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-sistema-enviada.json` |
| sistema · vendida | feita | 430 | 0 | — | `aud-sistema-vendida.json` |
| adicional · rascunho | feita | 471 | 2 | 1 executor: volta à foto faz o nome na NF oscilar (sem ela, estável em 6 sincronizações; clique à mão ok); 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-adicional-rascunho.json` |
| adicional · enviada | feita | 493 | 2 | 1 executor: volta à foto faz o nome na NF oscilar (sem ela, estável em 6 sincronizações; clique à mão ok); 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-adicional-enviada.json` |
| adicional · vendida | feita | 431 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-adicional-vendida.json` |
| projeto · rascunho | feita | 306 | 0 | — | `aud-projeto-rascunho.json` |
| projeto · enviada | feita | 306 | 0 | — | `aud-projeto-enviada.json` |
| projeto · vendida | feita | 296 | 0 | — | `aud-projeto-vendida.json` |
| acustica · rascunho | feita | 546 | 1 | 1 executor: volta à foto faz o nome na NF oscilar (sem ela, estável em 6 sincronizações; clique à mão ok) | `aud-acustica-rascunho.json` |
| acustica · enviada | feita | 568 | 0 | — | `aud-acustica-enviada.json` |
| acustica · vendida | feita | 467 | 313 | 313 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-acustica-vendida.json` |
| projeto_cabeamento · rascunho | feita | 500 | 0 | — | `aud-projeto_cabeamento-rascunho.json` |
| projeto_cabeamento · enviada | feita | 522 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-projeto_cabeamento-enviada.json` |
| projeto_cabeamento · vendida | feita | 426 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-projeto_cabeamento-vendida.json` |
| focal · rascunho | feita | 413 | 0 | — | `aud-focal-rascunho.json` |
| focal · enviada | feita | 433 | 0 | — | `aud-focal-enviada.json` |
| focal · vendida | feita | 391 | 0 | — | `aud-focal-vendida.json` |
| cabeamento · rascunho | feita | 499 | 0 | — | `aud-cabeamento-rascunho.json` |
| cabeamento · enviada | feita | 521 | 0 | — | `aud-cabeamento-enviada.json` |
| cabeamento · vendida | feita | 425 | 0 | — | `aud-cabeamento-vendida.json` |
| posvenda · rascunho | feita | 246 | 0 | — | `aud-posvenda-rascunho.json` |
| posvenda · enviada | feita | 246 | 0 | — | `aud-posvenda-enviada.json` |
| posvenda · vendida | feita | 238 | 0 | — | `aud-posvenda-vendida.json` |
| upgrade · rascunho | feita | 471 | 0 | — | `aud-upgrade-rascunho.json` |
| upgrade · enviada | feita | 493 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-upgrade-enviada.json` |
| upgrade · vendida | feita | 431 | 1 | 1 ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner | `aud-upgrade-vendida.json` |

Pasta de trabalho desta sessão (some se o contêiner for trocado): `/tmp/claude-0/-home-user-systaag-review/b19809b8-6e9a-534c-9878-4a3afafd1885/scratchpad` (resultados `aud-<tipo>-<estado>.json/.log`, `fatias.log`,
build de produção em `prod/` servida na porta 4103). Uma sessão nova recomeça as fatias que não estiverem “feita” (comandos abaixo).

## Defeitos achados e corrigidos (no ar)
| Onde | Defeito | Correção | Commit (merge no ar) |
|---|---|---|---|
| 6 Arquivos gerados · Gerar .pptx | não baixava no ar (biblioteca só do CDN; download segundos depois do clique, o navegador podia barrar; o gerador gravava o histórico antes do arquivo e uma gravação recusada impedia o arquivo) | PowerPoint em `vendor/`; arquivo pego e baixado por nós + link “⬇ Baixar” no cartão; histórico não bloqueia; erro no cartão | c0fcc37 (PR #13) |
| 6 Arquivos gerados · rodapé | linha “← Pagamento e NF / Próximo: Mais →” duas vezes | o passo 6 não desenha a sua | c0fcc37 |
| Lista interna .csv | ponto decimal; total da linha sem miscelânea | vírgula decimal; total com miscelânea | c0fcc37 |
| Nome dos arquivos | data 2026-11-30 | data dd-mm-aaaa | c0fcc37 |
| Gravação (abertura) | “uma-obra … reading 'nome'” | guarda | c0fcc37 |
| Modo cliente + .pptx | cliente “… (Focal)” mostrava a marca | marca do catálogo sai do nome do cliente/obra (sem parênteses vazios) | c0fcc37 |
| 7 Mais › Documentos · botão antigo “Gerar apresentação (.pptx)” | mesmo caminho que falhou no ar (biblioteca só do CDN; histórico gravado antes do arquivo) | gerador antigo carrega de \`vendor/\` e o histórico não impede o arquivo | 8644169 (PR #15) |
| Tela da proposta · clique depois de digitar | digitar num campo e clicar num botão (ex.: um passo) não fazia nada — 0 de 16 (a gravação do campo redesenhava a tela no meio do clique) | o clique vai para o botão equivalente da tela nova — 16 de 16 | 395d3aa (PR #16) |
| Gravação de um campo | cada campo segurava a tela ≈2,0 s (1,1–1,6 s na hora + ≈0,8 s depois): sincronizações e gravação da base inteira a cada campo | v267: grava só o registro; sincronização completa e gravação local quando a pessoa para, ao trocar de tela, ao sair da aba — 0,16–0,23 s por campo | 4e02921 (PR #20) |
| Campo de digitação + dado de outro computador | o redesenho da nuvem trocava o campo no meio da digitação: texto cortado, foco perdido, letras viravam atalhos (tela Hoje) | v268: o redesenho espera a pessoa sair do campo/parar 1,5 s | 8a022ec (PR #21) |
| 7 Mais › Proposta (Acústica) · vincular ao Acoustaag | cópia só leitura gravava na base da Acústica (PATCH proposta_numero da proposta TESTE num orçamento real) | v273: a trava de só leitura vale para todo Supabase (login continua) | 3c98d57 (PR #30) |
| 7 Mais · link “Obra” / telas da Operação | aba aberta há tempo: “Maximum call stack size exceeded” (v157 e v161 reembrulhavam Obras/Painel a cada visita: 22–25 camadas) | `semLegado` (v157) guarda as marcas do que embrulha: 1 camada | e3c4b2c (PR #14) |

## Comandos
Pasta de trabalho `W` (qualquer; ex.: o scratchpad). Bibliotecas de leitura dos arquivos, uma vez:
```bash
mkdir -p $W/libs && cd $W/libs && npm init -y >/dev/null && npm i pdf-parse@1.1.1 xlsx@0.18.5 jszip@3 @supabase/supabase-js@2
```
Build de produção (como a Vercel) servida só leitura:
```bash
cd /home/user/systaag-review && node build.mjs && rm -rf $W/prod && cp -r dist $W/prod && (nohup node .github/rebuild/serve.mjs $W/prod 4103 >/dev/null 2>&1 &)
```
Uma fatia só (ex.: Venda Focal · vendida):
```bash
cd $W && LIBS=$W/libs/node_modules COMMIT=<commit no ar> node /home/user/systaag-review/.github/nova-proposta/auditoria/audita-tela.cjs http://localhost:4103/ aud-focal-vendida.json focal vendida > aud-focal-vendida.log 2>&1
```
Todas as que faltam, em fila (3–4 faixas; cada fatia que já tem trava em `$W/trava` é pulada — apague a trava de uma fatia para refazê-la):
```bash
cd /home/user/systaag-review/.github/nova-proposta/auditoria && for i in 1 2 3 4; do DIR=$W URL=http://localhost:4103/ LIBS=$W/libs/node_modules COMMIT=<commit no ar> nohup ./fila.sh >/dev/null 2>&1 & sleep 2; done
```
Base real inteira (em lotes; `DESDE=<n>` retoma):
```bash
cd $W && LOTE=40 node /home/user/systaag-review/.github/nova-proposta/auditoria/audita-populacao.cjs http://localhost:4103/ aud-pop-0.json
```
Estado das fatias (tabela para este arquivo) e relatório Excel (lê tudo o que já existe em `$W`):
```bash
python3 /home/user/systaag-review/.github/nova-proposta/auditoria/estado.py $W
python3 /home/user/systaag-review/.github/nova-proposta/auditoria/relatorio.py $W /home/user/systaag-review/.github/nova-proposta/auditoria-tela-nova-proposta.xlsx
```
Os tipos que não existem na Base (Cabeamento, Upgrade, Proposta adicional) são cópias TESTE de propostas reais com o `tipo` trocado.

## Armadilhas do executor (já corrigidas — não desfazer)
1. **Volta do estado de tela só em valores simples.** `S.changed` é um Set do sistema; transformá-lo em objeto quebra toda gravação
   (“S.changed.clear is not a function”). `aud-page.js › snap/uiVolta` só guarda texto/número/lista/objeto comum.
2. **Seletor de kit aberto entre cliques** (`S.kitPr`): se não voltar, os “Usar Kit” do passo 7 › Documentos “somem ao reabrir”.
3. **A obra de teste nasce pela ação do sistema** (`A.novaObra`, a “Nova obra” do usuário) — uma obra clonada de outra quebra telas da
   Operação e confunde a auditoria.
4. **“vendida” de teste precisa do registro do Financeiro** (`fin`), como toda venda real (as 1.034 vendidas da Base têm) — sem ele a
   Visão CEO dá “comissao_pct of undefined”.
5. **Elementos achados por chave estável** (tipo + texto + ação + n-ésimo igual), não por posição: o cartão ganha o link “⬇ Baixar” depois
   de gerar e desloca os índices. Elemento não achado ao reabrir conta como problema.
6. **Clique que troca a tela** (o elemento some): conta como clicado se o endereço mudou, abriu janela ou o elemento saiu da tela.
7. **Esperar a tela parar** (`__AUD.estavel`) antes de marcar e clicar — a troca de endereço redesenha um instante depois.
8. **Volta da foto só quando algo gravou** (embrulho em put/save marca “sujo”); a foto não inclui o catálogo (produtos).
9. **Trava v197** (“N exclusões de uma vez — BLOQUEADAS”): apareceu quando a foto voltava inteira depois de cliques que gravam; numa cópia
   só leitura nada sai, mas o executor registra o que a trava prendeu (`__AUD.presos`) — se aparecer de novo, investigar antes de ignorar.
10. **PDF medido antes do pdf.js** (ele toma o buffer) e o leitor da Base em lotes (o navegador não aguenta 12 mil arquivos de uma vez).
12. **Clique em botão de passo engolido pelo redesenho atrasado** da volta de endereço do próprio teste (12 de 12 cliques reais funcionam):
    o executor tenta mais uma vez e registra “2ª tentativa”. As fatias sistema · rascunho/enviada/vendida começaram antes desta correção —
    **refazer as três no fim** (apagar \`trava/sistema-*\` e rodar a fila de novo).
13. **Cartão de documento sem download** (Briefing/Cronograma numa fatia): 8 de 8 cliques diretos baixam — o executor agora tenta mais uma vez.
14. **Acoustaag Pro** (\`acoustaag-pro.vercel.app\`, carregado dentro das propostas de Acústica): liberado na rede deste ambiente em 01/12, mas responde
    **403** (proteção de login da Vercel). O executor conta essas falhas como “ambiente” e não como defeito da tela.
    (Antes:) **“Failed to load resource” ao escolher Acústica** (7 Mais › Proposta): é o Acoustaag Pro (\`acoustaag-pro.vercel.app\`), que este contêiner
    não alcança — limite do ambiente de teste, não defeito da tela.
15. **Navegação do próprio teste** (o \`__AUD.ir\` agora é assíncrono e espera a troca de endereço terminar de redesenhar). Parado, nenhuma proposta
    se redesenha sozinha (rascunho, enviada e reais, 10 s cada) — os cliques “perdidos” eram do teste. **Refazer no fim** as fatias que rodaram
    antes desta correção: sistema · rascunho, sistema · enviada, adicional · enviada (e as que estavam rodando quando ela entrou),
    Venda Focal · enviada e · vendida, Cabeamento · rascunho e · enviada, projeto + cabeamento · enviada (rodaram antes do PR #16 e/ou da chave de campo),
    e Venda Focal · rascunho (o nome da cópia TESTE tinha “focal” e virava “marca”; corrigido: nome sem o tipo, campo achado pela ação).
16. **Reinício do contêiner/worker** mata o servidor (4103) e as faixas: recomeçar o servidor, apagar as travas das fatias que não têm “linhas” no .log
    e rodar \`fila.sh\` de novo (3–4 faixas).
11. **Tempo**: ~5–8 s por elemento (cada gravação roda as sincronizações do sistema sobre 1.564 propostas); 3 fatias ao mesmo tempo; uma
    fatia leva ~25–60 min. `timeout` por fatia: 5.400 s.

## Entrega
Relatório: `.github/nova-proposta/auditoria-tela-nova-proposta.xlsx` (abas Resumo · Conferências (uma linha por conferência: passo,
elemento, tipo, estado, esperado, resultado, OK, defeito, correção, commit, proposta, origem; com filtros) · Defeitos e correções).
Ao terminar as 27 fatias: refazer o Excel, PR final com o relatório e este arquivo, merge, confirmar o deploy, e responder ao Bruno com a
tabela e a seção de responsabilidade (o que a prova anterior não pegou e por quê: rodou numa build sem foto (SEM_FOTO) e com a biblioteca do
PowerPoint servida localmente, o navegador de teste aceita todo download, e não havia conferência de repetição na tela).

> **10/12/2026 — segurança (camada 25b):** as 6 planilhas `.xlsx` desta pasta (dados da base real) saíram do repositório, que é PÚBLICO.
> Ficam com o Bruno, fora do GitHub. Nenhum relatório com dados reais volta a ser gravado aqui: gere-os na pasta de trabalho e entregue-os direto.
