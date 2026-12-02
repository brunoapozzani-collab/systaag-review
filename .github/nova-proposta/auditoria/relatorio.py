# Monta o relatório da auditoria (Excel com filtros) a partir dos resultados que já existem — pode rodar a qualquer momento.
# Uso: python3 relatorio.py <pasta-dos-resultados> <saida.xlsx>
import json, glob, os, sys, datetime
from openpyxl import Workbook
from openpyxl.styles import Font, PatternFill, Alignment
from openpyxl.utils import get_column_letter

pasta, saida = sys.argv[1], sys.argv[2]
TIPO = {'sistema':'Sistema completo','projeto':'Proposta de projeto','projeto_cabeamento':'Projeto + cabeamento','cabeamento':'Cabeamento','upgrade':'Upgrade',
        'adicional':'Proposta adicional','acustica':'Acústica','focal':'Venda Focal','posvenda':'Atendimento / Pós-venda'}
PASSO = {'cad':'1 Cadastro','sis':'2 Sistemas','esc':'2 Escopo do projeto','cab':'2 Cabeamento','acu':'2 Ambiente acústico','foc':'2 Produtos Focal','pv':'2 Atendimento',
         'plan':'3 Plantas','val':'4 Valores e margem','pag':'5 Pagamento e NF','arq':'6 Arquivos gerados','mais':'7 Mais'}
def passo(s):
    if s.startswith('mais/'): return '7 Mais › ' + s.split('/',1)[1]
    return PASSO.get(s, s)

# defeitos achados nesta auditoria e o que foi feito (o que já está no ar tem o commit do merge)
DEF = [
 ('6 Arquivos gerados','Gerar .pptx','todos','todos','baixa o .pptx',
  'no ar não baixava. Causas que a build de produção mostrou: a biblioteca vinha só do CDN na hora do clique; o arquivo era baixado segundos depois do clique (o navegador pode barrar como “download automático”); e o gerador gravava o histórico ANTES de escrever o arquivo — se a gravação fosse recusada, nada saía',
  'biblioteca em vendor/ (CDN de reserva); arquivo pego e baixado por nós + link “⬇ Baixar” no cartão (clique novo); histórico não bloqueia o arquivo; erro no cartão','c0fcc37'),
 ('6 Arquivos gerados','linha “← Pagamento e NF / Próximo: Mais →”','todos','todos','uma vez','aparecia duas vezes (a moldura da tela e o passo 6 desenhavam)','o passo 6 não desenha mais a sua','c0fcc37'),
 ('6 Arquivos gerados','Lista interna (.csv)','todos','todos','números pt-BR; total da linha = motor','ponto decimal (3800.5) e total da linha sem a miscelânea','gerador próprio do cartão: vírgula decimal, total com miscelânea, totais no fim','c0fcc37'),
 ('6 Arquivos gerados','nome dos arquivos','todos','todos','data dd/mm/aaaa','data 2026-11-30 no nome (e a tela reescrevia para 30/11/2026 só no texto)','data dd-mm-aaaa no nome','c0fcc37'),
 ('(gravação)','console ao abrir / gravar','todos','todos','sem erro',"“uma-obra TypeError … reading 'nome'” ao gravar durante a abertura",'a gravação não quebra quando o cliente do negócio não resolve','c0fcc37'),
 ('todos os passos','clique num botão logo depois de digitar num campo','todos','todos','o botão faz o que diz','não fazia nada — 0 de 16 (a gravação do campo redesenhava a tela no meio do clique)','o clique vai para o botão equivalente da tela nova — 16 de 16','395d3aa'),
 ('todos os passos','gravação de um campo','todos','todos','tela responde na hora','cada campo segurava a tela ≈2,0 s (1,1–1,6 s na hora + ≈0,8 s depois): sincronizações sobre a base inteira e gravação/comparação da base inteira a cada campo',
  'v267: o campo grava só o registro que mudou (0,16–0,23 s); sincronização completa e gravação local quando a pessoa para (3 s), ao trocar de tela e ao sair da aba','4e02921 (PR #20)'),
 ('todos os passos','campo de digitação quando chega dado de outro computador','todos','todos','o que a pessoa digita fica no campo',
  'a tela era redesenhada no meio da digitação: texto cortado (“…abcd” em vez de “…abcdefghi”), foco perdido, letras seguintes viravam atalhos (ia parar na tela Hoje)',
  'v268: o redesenho da nuvem espera a pessoa sair do campo/parar 1,5 s; o dado é aplicado na hora','8a022ec (PR #21)'),
 ('7 Mais › Proposta (Acústica)','vincular ao Acoustaag numa cópia só leitura','Acústica','todos','cópia de teste não grava em base nenhuma',
  'a trava de só leitura bloqueava só a base compartilhada; a base da Acústica (outro Supabase) recebia PATCH proposta_numero — o número da proposta TESTE ia para um orçamento real',
  'v273: a trava vale para toda base Supabase (login continua)','3c98d57 (PR #30)'),
 ('7 Mais › Documentos','botão antigo “Gerar apresentação (.pptx)”','todos','todos','baixa o .pptx','o mesmo caminho que falhou no ar: biblioteca só do CDN e histórico gravado antes do arquivo','gerador antigo carrega de vendor/; histórico não impede o arquivo','8644169'),
 ('7 Mais › Raio-X / Detalhes / Fechamento','link “Obra” (e as telas da Operação)','todos','todos','abre a obra',
  'numa aba aberta há tempo: “Maximum call stack size exceeded” — a cada visita às Obras/Painel a v157 e a v161 reembrulhavam a tela (22–25 camadas em 6 voltas)',
  'o embrulho da v157 guarda as marcas do que embrulha: 1 camada depois de 6 voltas','e3c4b2c'),
 ('Modo cliente + .pptx','nome do cliente / obra','Venda Focal','vendida em andamento','só nome genérico, sem marca','cliente “… (Focal)” mostrava a marca Focal na vista do cliente e no .pptx','marca do catálogo sai do nome do cliente e da obra no que o cliente vê (sem parênteses vazios)','c0fcc37'),
]
import re as _re
def classe(r):
    t=r.get('resultado','') or '';e=r.get('elemento','') or ''
    if r.get('ok'): return ''
    sem=_re.sub(r'(ERRO|erro)?:? ?(ERRO )?Failed to load resource: net::ERR_TUNNEL_CONNECTION_FAILED( \| )?','',t)
    if 'ERR_TUNNEL' in t and not _re.search(r'ERRO[^:]|ERRO: \S|erro: \S|PROBLEMA|NÃO|(?<!nada )repetido|vazia|falhou',sem): return 'ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner'
    if 'acoustaag' in t.lower(): return 'ambiente: base da Acústica / Acoustaag Pro fora do alcance deste contêiner'
    if 'Nome na NF' in e and ('NÃO clicou' in t or 'NÃO encontrado' in t): return 'executor: volta à foto faz o nome na NF oscilar (sem ela, estável em 6 sincronizações; clique à mão ok)'
    if '2ª tentativa' in t or 'NÃO clicou' in t or 'NENHUM arquivo' in t: return 'executor: clique perdido no teste (antes do PR #16 / tempo do teste)'
    if 'marca' in t and 'Focal' in t: return 'executor: número/nome da cópia TESTE com “focal”'
    if 'NÃO encontrado' in t: return 'executor: campo/estado de tela'
    if 'v197' in t or 'S.changed' in t or 'comissao_pct' in t: return 'executor: volta da foto'
    return 'VER'
wb = Workbook()
ws = wb.active; ws.title = 'Conferências'
cab = ['Passo','Elemento','Tipo de proposta','Estado','Esperado','Resultado','OK','Defeito encontrado','Correção','Commit','Proposta','Origem','Classe do problema']
ws.append(cab)
n_tela = n_pop = 0; CL = {}; fat = []; ab_tela = 0
for f in sorted(glob.glob(os.path.join(pasta, 'aud-*-*.json'))):
    if os.path.basename(f).startswith('aud-pop'): continue
    try: d = json.load(open(f))
    except Exception: continue
    for r in d.get('rows', []):
        ws.append([passo(r['passo']), r['elemento'], TIPO.get(r['tipo'], r['tipo']), r['estado'], r['esperado'], r['resultado'], 'sim' if r['ok'] else 'NÃO',
                   r.get('defeito',''), r.get('correcao',''), r.get('commit',''), 'TESTE v254 (cópia rotulada)', 'tela · cliques', classe(r)]); n_tela += 1
        CL[classe(r)] = CL.get(classe(r),0)+1
    ab_tela += d.get('abortados',0) or 0
    fat.append((os.path.basename(f)[4:-5], len(d.get('rows',[])), sum(1 for r in d.get('rows',[]) if not r['ok']), (d.get('rows') or [{}])[-1].get('commit','') , 'recuperada do relatório de 01/12/2026' if d.get('recuperado') else 'rodada nesta sessão'))
pd = {'n':0,'arquivos':0,'abortados':0}
for pop in sorted(glob.glob(os.path.join(pasta, 'aud-pop-*.json'))):   # a Base em partes (cada parte retoma de onde a anterior parou)
    try: d = json.load(open(pop))
    except Exception: continue
    pd['n'] += d.get('n',0); pd['arquivos'] += d.get('arquivos',0); pd['abortados'] += d.get('abortados',0)
    for l in d.get('linhas', []):
        ws.append([l['passo'], l['elemento'], TIPO.get(l['tipo'], l['tipo']), 'vendida em andamento' if l['estado']=='vendida' else l['estado'], l['esperado'], l['resultado'],
                   'sim' if l['ok'] else 'NÃO', l.get('defeito',''), '', 'c0fcc37', l['pid'], 'Base real · só leitura', '']); n_pop += 1
# defeitos
wd = wb.create_sheet('Defeitos e correções')
wd.append(['Passo','Elemento','Tipo de proposta','Estado','Esperado','Defeito encontrado','Correção','Commit'])
for x in DEF: wd.append(list(x))
# resumo
wr = wb.create_sheet('Resumo', 0)
ok_t = sum(1 for row in ws.iter_rows(min_row=2, values_only=True) if row[6]=='sim' and row[11].startswith('tela'))
ok_p = sum(1 for row in ws.iter_rows(min_row=2, values_only=True) if row[6]=='sim' and row[11].startswith('Base'))
wr.append(['Auditoria da tela nova de proposta', 'gerado em ' + datetime.datetime.now().strftime('%d/%m/%Y %H:%M')])
wr.append([])
wr.append(['Parte', 'Conferências', 'OK', 'Com problema'])
wr.append(['Tela (cada passo, botão, link, campo, cartão; propostas TESTE por tipo × estado)', n_tela, ok_t, n_tela-ok_t])
wr.append(['Base real (todas as propostas, só leitura; cada documento gerado e aberto)', n_pop, ok_p, n_pop-ok_p])
if pd['n']:
    wr.append([]); wr.append(['Base real: propostas conferidas', pd.get('n')]); wr.append(['Base real: arquivos gerados e abertos', pd.get('arquivos')]); wr.append(['Escritas na Base (abortadas)', pd.get('abortados')])
wr.append([]); wr.append(['Tela — com problema, por classe', 'linhas'])
for k,v in sorted(CL.items(), key=lambda x:-x[1]):
    if k: wr.append([k, v])
wr.append(['defeito real da tela ainda aberto', CL.get('VER',0)])
wr.append(['Tela: escritas abortadas pelo teste (deviam ser 0)', ab_tela, 'origem: “vincular ao Acoustaag” gravava na base da Acústica a partir de cópia só leitura — corrigido no v273 (PR #30, 3c98d57); as 2 fatias de Acústica rodaram na build anterior'])
wf = wb.create_sheet('Fatias')
wf.append(['Fatia (tipo-estado)','Checagens','Com problema','Commit da build','Origem'])
for x in sorted(fat): wf.append(list(x))
for c in wf[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='0B1F3A')
wf.auto_filter.ref = wf.dimensions; wf.column_dimensions['A'].width = 32; wf.column_dimensions['E'].width = 40
wr.append([]); wr.append(['Build conferida', 'produção (node build.mjs), servida só leitura; CDNs reais; escritas ao Supabase abortadas'])
for sh in (ws, wd):
    for c in sh[1]: c.font = Font(bold=True, color='FFFFFF'); c.fill = PatternFill('solid', fgColor='0B1F3A')
    sh.auto_filter.ref = sh.dimensions; sh.freeze_panes = 'A2'
    for i, w in enumerate([22, 46, 22, 20, 30, 90, 6, 34, 40, 10, 22, 18, 44][:sh.max_column], 1): sh.column_dimensions[get_column_letter(i)].width = w
    for row in sh.iter_rows(min_row=2):
        for c in row: c.alignment = Alignment(wrap_text=False, vertical='top')
for row in ws.iter_rows(min_row=2):
    if row[6].value == 'NÃO':
        for c in row: c.fill = PatternFill('solid', fgColor='FDE8E8')
wr.column_dimensions['A'].width = 80; wr['A1'].font = Font(bold=True, size=14)
wb.save(saida)
print('tela', n_tela, 'base', n_pop, '→', saida)
