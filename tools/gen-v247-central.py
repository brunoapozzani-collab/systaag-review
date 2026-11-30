#!/usr/bin/env python3
"""Gera v247-central-data.js a partir do pacote de transferência da Central do Pós-venda
(posvenda_handover_2026-11-27.zip, descompactado).

uso: python3 -I tools/gen-v247-central.py <pasta do pacote> <saida.js>

Fica FORA do arquivo (o repositório é público): telefone, RG, CPF, CNH, data de nascimento e chaves de
documento das pessoas, e os telefones/e-mails dos contatos dos clientes.
"""
import csv, json, sys, collections, openpyxl

base, out = sys.argv[1].rstrip('/') + '/', sys.argv[2]
RAW = base + '08_raw_data/'


def R(name):
    return list(csv.DictReader(open(RAW + 'DB_%s.csv' % name, encoding='utf-8-sig')))


def i(v):
    return int(v) if str(v or '').strip() not in ('', 'None') else 0


def inul(v):
    return int(v) if str(v or '').strip() not in ('', 'None') else None


P, C, A, F, RP, PH, U, CL, PC = (R(n) for n in ('proposals', 'service_cards', 'assignments', 'field_service_records',
                                                   'field_reports', 'field_report_photos', 'app_users', 'clients',
                                                   'proposal_contacts'))

# contatos: só nome e papel (telefone fica fora do repositório público)
contatos = collections.defaultdict(list)
for c in PC:
    contatos[c['proposal_id']].append({'name': c['name'], 'role': c['role']})

propostas = []
for p in sorted(P, key=lambda x: (x['created_at'], x['id'])):
    try:
        pays = json.loads(p['payments_json'] or '[]')
    except Exception:
        pays = []
    propostas.append({
        'id': p['id'], 'sequence_number': i(p['sequence_number']), 'proposal_number': p['proposal_number'],
        'proposal_type': p['proposal_type'], 'request_group': p['request_group'], 'name': p['name'],
        'client_name': p['client_name'], 'postal_code': p['postal_code'], 'address': p['address'],
        'open_status': p['open_status'], 'approval_status': p['approval_status'],
        'proposal_value_cents': i(p['proposal_value_cents']), 'proposal_note': p['proposal_note'],
        'additional_value_cents': i(p['additional_value_cents']), 'additional_note': p['additional_note'],
        'discount_value_cents': i(p['discount_value_cents']), 'discount_note': p['discount_note'],
        'total_note': p['total_note'], 'created_at': p['created_at'], 'updated_at': p['updated_at'],
        'technical_delivery_date': p['technical_delivery_date'],
        'remote_management_enabled': 1 if str(p['remote_management_enabled']).lower() in ('1', 'true') else 0,
        'contract_date': p['contract_date'], 'plan_modality': p['plan_modality'], 'plan_end_date': p['plan_end_date'],
        'service_plan_tier': p['service_plan_tier'], 'first_payment_date': p['first_payment_date'],
        'payments': [{'dueDate': x.get('dueDate', ''), 'paid': bool(x.get('paid'))} for x in pays],
        'third_party_cents': i(p['third_party_cents']), 'equipment_cost_cents': i(p['equipment_cost_cents']),
        'distance_km': float(p['distance_km'] or 0), 'displacement_cost_cents': i(p['displacement_cost_cents']),
        'technical_bonus_cents': i(p['technical_bonus_cents']), 'payment_status': p['payment_status'],
        'contacts': contatos.get(p['id'], []),
    })

tecs = collections.defaultdict(list)
for a in sorted(A, key=lambda x: (x['card_id'], i(x['position']))):
    tecs[a['card_id']].append(a['technician'])

cards = []
for c in sorted(C, key=lambda x: (x['start_date'], x['id'])):
    cards.append({
        'id': c['id'], 'proposal_id': c['proposal_id'], 'work_name': c['work_name'], 'client_name': c['client_name'],
        'start_date': c['start_date'], 'end_date': c['end_date'], 'period': c['period'], 'vehicle': c['vehicle'],
        'services': c['services'], 'reason': c['reason'], 'created_at': c['created_at'], 'updated_at': c['updated_at'],
        'created_by': c['created_by'], 'billing_amount_cents': inul(c['billing_amount_cents']),
        'technicians': tecs.get(c['id'], []),
        'servicos_truncados': c['id'].startswith('392fe2ae'),
    })

fsr = {f['card_id']: {'status': f['status'], 'report': f['report'], 'pending_notes': f['pending_notes'],
                      'updated_by': f['updated_by'], 'updated_at': f['updated_at']} for f in F}

fotos = collections.defaultdict(list)
for ph in sorted(PH, key=lambda x: (x['report_id'], i(x['position']))):
    fotos[ph['report_id']].append({'id': ph['id'], 'filename': ph['filename'], 'category': ph['category'],
                                   'description': ph['description'], 'sem_arquivo': True})

REL = ['id', 'card_id', 'status', 'os_title', 'call_type', 'client_name', 'address', 'assigned_team', 'responsible',
       'service_type', 'system_type', 'reason', 'services_performed', 'needs_return', 'pending_notes', 'camera_system',
       'recording_configuration', 'rack_cleaning', 'equipment_removed', 'equipment_removed_notes', 'equipment_changed',
       'equipment_changed_notes', 'companion_name', 'arrival_at', 'departure_at', 'contact_name', 'contact_company',
       'created_by', 'updated_by', 'created_at', 'updated_at', 'remote_management_data', 'billing_status', 'billed_at',
       'billed_by']
relatorios = []
for r in sorted(RP, key=lambda x: (x['created_at'], x['id'])):
    d = {k: r[k] for k in REL}
    d['billed_amount_cents'] = inul(r['billed_amount_cents'])
    try:
        d['preventive_checks'] = json.loads(r['preventive_checks_json'] or '[]')
    except Exception:
        d['preventive_checks'] = []
    d['photos'] = fotos.get(r['id'], [])
    relatorios.append(d)

usuarios = [{'id': u['id'], 'email': u['email'], 'name': u['name'], 'role': u['role'],
             'active': 1 if str(u['active']).lower() in ('1', 'true') else 0,
             'assignment_name': u['assignment_name']} for u in sorted(U, key=lambda x: x['name'])]

clientes = [{'id': c['id'], 'name': c['name'], 'postal_code': c['postal_code'], 'address': c['address'],
             'technical_delivery_date': c['technical_delivery_date'], 'source': c['source']}
            for c in sorted(CL, key=lambda x: x['name'])]

# números de referência do pacote (04_baseline_numbers/numbers.xlsx)
wb = openpyxl.load_workbook(base + '04_baseline_numbers/numbers.xlsx', read_only=True, data_only=True)
rows = list(wb['Numbers'].iter_rows(values_only=True))[1:]
CAMPOS = ['proposal_value_cents', 'additional_value_cents', 'discount_value_cents', 'recognized_value_cents',
          'technical_cost_cents', 'displacement_cost_cents', 'total_general_cents']
por_proposta = collections.defaultdict(dict)
telas = []
for r in rows:
    nome, valor, tela, chave, tag = r[0], r[1], r[5], r[7], r[10]
    if nome in CAMPOS and chave:
        por_proposta[chave][nome] = round(float(valor) * 100) if valor is not None else None
    elif tela in ('Propostas AT', 'Field Service', 'Relatórios', 'Relatórios gerenciais',
                  'Relatórios gerenciais · Atendimentos', 'Planos de serviço', 'Equipamentos em reparo') \
            or str(tela).startswith('Dashboard de Atendimento'):
        telas.append({'tela': tela, 'nome': nome, 'valor': None if valor is None else float(valor),
                      'unidade': r[6], 'tag': tag})

D = {'quando': '2026-11-27', 'capturado_em': '2026-11-27T11:56:35Z',
     'fonte': 'Central do Pós-venda (dashboard.taagbrasil.com.br, versão 82) — pacote posvenda_handover_2026-11-27',
     'propostas': propostas, 'cards': cards, 'fsr': fsr, 'relatorios': relatorios, 'usuarios': usuarios,
     'clientes': clientes, 'ref': {'telas': telas, 'por_proposta': por_proposta}}

with open(out, 'w', encoding='utf-8') as f:
    f.write('/* v247 · CENTRAL DO PÓS-VENDA — cópia lida em 27/11/2026: %d propostas, %d atendimentos, %d relatórios, '
            '%d clientes, %d pessoas. Gerado do pacote de transferência (tools/gen-v247-central.py), nunca editado à mão. '
            'Sem telefones nem documentos pessoais. */\n' % (len(propostas), len(cards), len(relatorios), len(clientes), len(usuarios)))
    f.write('window.V247_CENTRAL=' + json.dumps(D, ensure_ascii=False, separators=(',', ':')) + ';\n')
print(len(propostas), len(cards), len(fsr), len(relatorios), sum(len(v) for v in fotos.values()), len(usuarios),
      len(clientes), len(por_proposta), len(telas))
