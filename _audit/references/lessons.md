# Lessons — what went wrong, how it was caught

Each entry: symptom → root cause → the check that now catches it. Use these to write the spec for a new prototype; most will apply.

## One model
- **Régua said Livre 57, macro screen said Livre 82.** Two functions defined "livre" differently (one subtracted reserved). Fix: redefine the legacy tuple on top of the canonical functions; every legacy screen inherited the right numbers at once. Check: layer 5 (canon scraper) with `livre` label.
- **Rolos counted as units.** Legacy totals said 110/94; canonical 104/88. Fix: exclude `medido` products in the legacy counter. Check: layer 5 (`no inventário` label).
- **Consignado counted as livre in one tuple and travado in another.** Fix: `situacao(u)` is the only bucket function. Check: layer 4 + 5.

## Sets, not sums
- **"3 propostas" agreed everywhere; cadastro had 9.** Screens only listed sold proposals and never said so. Fix: show the whole tree, label unsold as "não vendida — não gera demanda". Check: layer 6 `presence` (every id in cadastro must appear on the listed screens; header counts must equal cadastro counts).
- **Proposal 13380 was in no list, not even the cadastro.** Its sigla had no client record. Fix: auto-create the client and flag "cadastro incompleto"; audit fails on orphans. Check: layer 6 `integrity` expressions.

## Per-entity agreement
- **13401 read "16/25 · faltam comprar" on the CEP list, "24 · coberta" on Obras & Compras.** The list still used the old per-proposal function that counted the cable line. Fix: one per-proposal function. Check: layer 6 `agreement` (tuple read from each screen by regex).
- **CEP detail header "Requeridos 25 · Entregue 1"** — same cause, missed because the first per-entity check only covered lists. Add every detail page to the agreement screens.
- **Painel de Obras column titled "Pedido p/ propostas" held pendente.** Wording sweep renamed the header, not the semantics. Check: header/label names are part of the agreement regex.

## Cadastro
- **prompt() boxes everywhere.** Not a form. Fix: a form engine; a DOM sweep routes any leftover `prompt(` handler to the right form. Check: layer 2 counts `prompt(`/`confirm(` in rendered HTML per route.
- **Stub buttons** ("PDF gerado (fake)"). Fix: delete or implement; ruling was delete. Check: layer 2 stub patterns.
- **Missing fields vs the real system** (descrição on marca/categoria, cidade/UF on obra, photo gallery and ports on product). Fix by reading the live system's form. Check: manual — compare field lists against the source system before writing the form.
- **Product approval flow absent** (live system has "Ver pendentes"). Check: forms layer includes the role-based create → pending → approve sequence.

## Loops
- **Return attached the unit to the client.** Ruling: a unit is never attached; return goes to conferência (ok / assistência / baixa), proposal owes again. Check: loop step expectations (`prop cli 2 → 0, pend +2, unit estado 'conferencia'`).
- **RMA kept the unit "no cliente".** Ruling: RMA = assistência inside the galpão. Check: loop steps 12–13.
- **Montagem trocar cliente broke the proposal identity** (alocado > sold). Fix: adding a unit with a client's name adds the line to that client's proposal ("Extras da montagem"). Check: montagem loop asserts invariant after trocar and after enviar.
- **Cross-inventory**: separating for RJ used SP units silently. Ruling: explicit transfer, visible on both sides. Check: transfer loop (refuse → transfer → allowed → arrival).

## Scraper hygiene
- Chart legends ("Vídeo 2 / livre · alocado") and per-row phrases ("16/24 no cliente") produce false hits. Rule: rewrite the wording to be unambiguous ("no cliente 16 de 24 vendidas") or declare scopes; never loosen the regex.
- Wrapper order: post-render sweeps must run *after* any script that reassigns `renderMain` (in SysTAAG the DEPT script does); otherwise the sweep never runs and the audit reports leftovers.

## Pixels
- Rules box rendered as one bold word per line; toasts stacked over the tree; drawer left open in screenshots. All passed text layers. Look at the pictures.

## Roles
- Approval and baixa must be *refused* for operators with a message naming the role; the "quem autorizou" prompt became a picker of approvers; every action logs the actor. Check: forms layer `role` cases.

## Found by the skill's own first run (session 39) — proof the layers earn their keep
- **107 native confirm() boxes** ("Desativar", "não vai chegar", RMA troca) survived three "zero prompt()" audits because the check only grepped `prompt(`. Layer 2 now counts `prompt(` *and* `confirm(`. Fix: in-app `confirmModal` card + render sweep; the card also dies on `hashchange` (a screenshot showed it floating over the next page).
- **Naturezas page counted rolos medidos as units** (À venda 92, Livre 89 vs canon 82) and grouped sub-states by raw `estado`, so a consignado unit with estado 'livre' sat under Livre. Caught by layer 5 (label regex on a cadastro page). Fix: count from the same bucket function, show rolos on their own row, print the identity line.
- **Chart legend "Vídeo 2 / livre · alocado"** — a number next to the word livre. Wording fix ("Legenda: …"), never a regex loosen.
- **Painel de Obras rows are per obra**, so a per-proposta regex found nothing there. Agreement screens must match the row grain: proposta tuples on proposta screens, obra sums on obra screens. Both are in the spec now.
- **Conferência broke `inv = livre + alocado + nao_venda`** — the wrapper that pulled conferência out of 'empresa' never put it back into não à venda, and it clamped real patrimônio to 0. The fresh seed has no unit in conferência, so no screen and no earlier audit ever saw it; the return step of the loop did. Lesson: loops must pass through every state the seed does not contain.
- **Units in trânsito** counted for RJ in "cobre" (by `invDeUnit`) but for SP in "livre" (by physical tree), so `livre = cobre + sem_proposito` failed mid-transfer. Fix: `invDemand` moves a transit unit's count to the destination and exposes `transito_chegando / transito_saindo`; lugar/SP shows a notice with the count-for numbers next to the physical tree.
- **Scratch globals collided with page constants** (`window.M` vs a page-level `const M`). Prefix them (`AU_`).
- **The container that built the skill was lost before it was delivered** (session 40 had to rebuild it from the transcript). Package and hand over the `.skill` in the same turn the audit passes; never leave a finished skill only on disk.

## Found by Bruno, missed by all ten layers (session 40) — the growth class
- **There was nowhere to add a third inventário** (new state/filial). `L.add` even threw "Só existem dois inventários: SP e RJ"; `invNode`, `invDeUnit`, `fisico`, `CANON`, the Painel table, the Estoque matrix header, the obra form, the transfer dialog and ~20 other places had `'SP'`/`'RJ'` typed in. Every one of the ten layers passed, because they audit what is on the screens, and the screens were internally consistent for two inventories. Fix: inventários became data (N1 nodes with a `sigla`; `INVS()` is the only list), "+ Inventário" button, sigla in the form, transfer destination is a choice, per-inventário rows/columns generated. **Check: layer 11** — 11a every table/level has an add affordance on screen; 11b add one through the real UI and read it back on every screen + use it (obra served by it, transfer to it, its own lugar/área/prateleira); 11c the source must not contain the enumeration as a literal. Run on the old file, layer 11 fails three ways (no affordance, no way to add from the UI, enumeration is not data).
- Rule that generalises it: **"can the company grow along this axis without a developer?"** is a question the spec must ask for every axis in the growth checklist (SKILL.md), before any screen is judged done.


## v3 lessons — the unified SYSTAAG ERP (30-Sep-2026): what 11 "ALL PASS" layers missed

- **Calling a function is not clicking a button.** Every loop passed because it called `A.vendido()`, `A.separar()`… The buttons behind them were a different question. → layer 12 + 13.
- **A global click guard can kill every inline handler.** `window.addEventListener('click', …, true)` + `stopImmediatePropagation()` on `<a href>` stopped the element's own `onclick` from ever running. Guard links with `preventDefault()` only, and let `onclick` run.
- **`data-bs-toggle` without Bootstrap's JS is dead markup.** CSS-only Bootstrap renders a beautiful menu that never opens.
- **A toast is not an action.** "Excel da proposta (fake)", "ação do CEP real — mantida como no SysTAAG", "abra um chamado" all passed the stub layer because it only read screen text, not toasts.
- **An apostrophe in data breaks an inline handler** (`'Excluir TV's'` → `missing ) after argument list`). Escape names inside `onclick` strings; click the delete of the ugliest name in the list.
- **Offer what the database has.** The wizard had free text for the indicador and a `datalist` of 8/14 for arquitetura; the Base de dados had 20 partners in 5 types. The pickers layer compares the options with the table.
- **Creation paths drift from seeds.** A new deal had no `ajuda` array (drawer crashed); an obra created in Operação had no checklist while one created in Comercial had 17; a legacy migration later rebuilt the Comercial one from a typed list of 7. Diff the key sets.
- **Hand-offs between departments are where money leaks.** RT negotiated in Comercial reached Financeiro with nobody to pay; the confirmation preview showed 3 equal parcelas while Confirm created 40/30/30; the technicians Operação scheduled never became labour cost in Resultado por obra. Only an end-to-end drive that checks the other department's screen after each hand-off finds these.
- **State that nobody closes.** A store pickup sale stayed "Em obra" forever (no obra, no entrega técnica). Every journey must end in a terminal state on every screen.

- **Two cards, same words, different numbers** (30-Sep, Bruno on Painel Geral): "Sem propósito 57 un. — livres que nenhuma proposta pede" and "Capital parado — 82 un. livres que nenhuma proposta pede". A vocabulary sweep renamed the old meaning ("livres e sem reserva" = all free) to the new phrase without recomputing the number. The canon layer only checks labels someone declared, so it was blind. → layer 18 compares every phrase with every other phrase on the screen, declared or not. Same day: "Inventário SP 93" (cards) vs "87" (table) on Estoque, "Livre 83" (tiles, all naturezas) vs "Livre 82" (table).
- **Less is more.** A screen that shows the same idea three times (card, table, bottom row) will eventually show it with three numbers. Keep one place per idea; drill down for detail (Inventário → Lugar → Área → Prateleira → unidades), don't repeat it.

- **A number you can't open is a number you have to believe** (30-Sep, Bruno on Painel Geral: "it doesn't bring me anywhere… this information you brought out of your ass"). Por categoria, Por obra, Compras por fornecedor, Demanda aberta and Não à venda — por quê all showed figures with no way down to the units behind them. Clicking audits only click what is clickable; they never ask "should this be clickable?". → layer 19 lists every figure on an overview that opens nothing.

- **Run the layers on the whole department, not the screen that was complained about** (30-Sep: after Painel Geral was fixed, the same "number with no door" existed on 9 more Estoque screens — 42 numbers). When Bruno flags one screen, run clickaudit + oneidea + doors + uiaudit on every route of that department before answering.
- **Hiding a Bootstrap `.d-flex` row with `style.display='none'` does nothing** (`.d-flex{display:flex!important}`). A filter can then say "3" while 9 rows stay on screen. Hide with `style.setProperty('display','none','important')` and check what is visible (`offsetParent`), not what was flagged.

- **A row that navigates away is a trap on a work page** (30-Sep, Bruno: "I click the product I want to remove and it goes to the product description"). The generic "rows are doors" rule is for overviews; on a page where the user acts on lines (a proposta's items), a row click must only SELECT. Actions that change stock (Separar, Retirar, Ret/Troc) need select → choose → confirm, never one click. Drive them that way in layer 13 and assert that a row click changed nothing.

- **Keep the axes apart: place ≠ natureza ≠ situação** (30-Sep, Bruno: "why are patrimônio and showroom together? didn't you check the structure?"). In SYSTAAG a showroom is a PLACE (N2 lugar), patrimônio is a NATUREZA (à venda · consignado · patrimônio), livre/separado/em montagem is a SITUAÇÃO. A label or filter that merges two axes ("Patrimônio / showroom") is a structure bug even when the counts are right. Check every new label against the company's model before shipping it.
- **A broken script block fails silently into the past.** One unescaped quote in the last script left every new screen undefined and the old ones on display; checks that count things kept passing. Syntax-check every block first.

- **The audit checked what was built, never what was missing** (01-Oct, Bruno: "don't you think it is a super important part and we just left it pass by? Shouldn't the audit have caught this?"). A unit's page said "Histórico: sem eventos nesta sessão" — there was no product history at all, and every layer was green because nothing asked for one. → layer 21 keeps the business's questions per entity and fails when no screen answers them. Run on the version before the fix it scored 1/8; after, 8/8.
- **Every write to a tracked thing must leave a trace, recorded at the write itself** (wrapping the store's put), never by remembering to log in each action. Watch for code that mutates a record in place before saving it: diff against a shadow snapshot, or the change is invisible.
- **Rebuilding from a live system: survey every layer, then a second pass hunting for what is BROKEN** (the exchange-rate prompt that froze the page, the edit page with no "add item", three different counts for one idea), keep the good, fix the bad, and say which is which.

- **A dead button inside a dialog passed every layer** (01-Oct, Bruno: "kits is not working"). Montar kit, Montagem, Mover, Transferir and Devolver ao estoque built their onclick with a JSON list in double quotes, which ended the attribute early — the button did nothing, no error. The click layer never got there: "Montar kit" with nothing selected answers "selecione produtos" (a correct guard) and the dialog never opened. Now layer 12 (a) selects a row and clicks again whenever a control asks for a selection, and (b) compiles every inline handler on the page AND in every dialog a click opens. Run on the broken version it flagged Montar kit and Mover at once. The build also escapes the pattern everywhere.
- **Every department needs its own click-by-click drive, not only the sales story** — drive_example_estoque.py walks kit (montar → sair → voltar), montagem, transferência SP→RJ and chegada, mover, baixa, manutenção, travas, entrada manual.
- **A lock has a place** (Bruno: "showroom is where it is locked, but the location is TAAG or Focal"). Showroom → N2 TAAG Showroom / Focal; Backup and Assistência → área › obra · cliente; Patrimônio → natureza (not a place). Check both directions: every showroom lock stands in a showroom, and no piece for sale stands in a showroom unlocked.
- **Writing a location must write the location text with it** — older code re-derives the place from the text and silently undoes the move.


## 02-Oct-2026 — the serial that vanished on a shelf move (caught by nothing; now layer 22)
- The unit edit form was produced by regex-replacing the VIEW html and injecting `value="${...}"` with a value that had meanwhile become a `<span class="chip">…` — the input showed `<span class=` and Salvar wrote it back as `serie`; custo/preço/garantia were blanked the same way. Every unit state was affected. Twenty-one layers said PASS because none of them diffs the record before/after a click.
- Estoque Geral unit checkboxes had no `value` and no handler; every action read the PRODUCT set and took "the first free unit". The product set was never pruned on filter, so a hidden product drove the Separar dialog ("Separar — SIG-L8" while the ticked unit was a Host Pro). Layer 23 now requires checkbox value = unit id and prunes/selection checks; layer 22 separates the ticked unit and checks it is THAT unit.
- The movement history card was injected on TOP of the unit page by a post-render hook; the operator reads identity → where → actions → history. Layer 23 asserts the order per page family.
- Rule: never build an edit form by regex over a rendered view. Render it from the record, escape every value, and never let a save rewrite an identity field it did not show.

## 02-Oct-2026 — "zero JS errors" said after only loading routes; a sub-tab did nothing when tapped
- Loading a route is not using it. A tab/pill/filter chip whose onclick only calls renderMain() is a control like any other: layer 12 must click it, on desktop and on the phone, and confirm the DOM changed. runall.py now lists every such sub-tab in the manifest so a skipped one is visible.
- Reporting rule: the sentence must be literal to what was exercised. "93 routes load" ≠ "it works". "Works" = every tab/button/edit clicked and its effect confirmed. The coverage manifest in audit_out/report.md is the only basis for a claim; what is not in it was not tested.
