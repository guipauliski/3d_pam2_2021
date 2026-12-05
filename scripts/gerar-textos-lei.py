"""Gera src/data/textos-lei.json a partir do leiseca.json do app "Lei Seca" (aba do app Estudo OJ TJSP).

uso: python3 scripts/gerar-textos-lei.py <leiseca.json> [edital.json] [saida.json]

Formato da saída: { "cpc:252": { "p": [["", "Art. 252. ..."], ["inc", "I - ..."]], "rub": "...", "ex": ["..."] } }
classes: "" caput · "par" parágrafo · "inc" inciso · "ali" alínea · "pena" pena · "note" nota · "rub" rubrica
"""
import html, json, re, sys

src = sys.argv[1]
edital_p = sys.argv[2] if len(sys.argv) > 2 else 'src/data/edital.json'
out_p = sys.argv[3] if len(sys.argv) > 3 else 'src/data/textos-lei.json'

LEIS = [  # (trecho do título no leiseca.json, id da lei no edital)
    ('Código Penal', 'cp'), ('Código de Processo Penal', 'cpp'), ('Juizados Especiais Criminais', 'l9099p'),
    ('Código de Processo Civil', 'cpc'), ('Juizados Especiais Cíveis', 'l9099c'), ('Constituição Federal', 'cf'),
    ('10.261', 'l10261'), ('8.429', 'l8429'), ('Introdução às Normas', 'lindb'), ('Código Civil', 'cc'),
    ('6.830', 'lef'), ('CNJ', 'cnj354'), ('11.608', 'l11608'), ('Normas de Serviço', 'nscgj'), ('13.146', 'epd'),
]

def lei_id(titulo):
    for k, v in LEIS:
        if k in titulo:
            return v
    raise SystemExit(f'lei sem id: {titulo}')

def texto(h):
    return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<[^>]+>', '', h))).strip()

def ref(rotulo):  # "Art. 1.091-A" -> "1091-A"; "Art. 1º" -> "1"
    m = re.match(r'Art\.\s*([\d.]+)\s*[ºo°]?(-[A-Z])?', rotulo)
    return (m[1].replace('.', '') + (m[2] or '')) if m else None

def converter(a):
    h = a[3]
    ex = [texto(x) for x in re.findall(r'<div class="ex"><span>[^<]*</span>(.*?)</div>', h, flags=re.S)]
    h = re.sub(r'<div class="ex">.*?</div>', '', h, flags=re.S)
    ps = []
    for tag, attrs, inner in re.findall(r'<(p|div)([^>]*)>(.*?)</\1>', h, flags=re.S):
        c = re.search(r'class="([^"]+)"', attrs)
        t = texto(inner)
        if t:
            ps.append([c[1] if c else '', t])
    item = {'p': ps}
    if a[2]:
        item['rub'] = a[2]
    if ex:
        item['ex'] = ex
    return item

ls = json.load(open(src, encoding='utf-8'))
por_lei = {}
for sec in ls:
    for lei in sec['l']:
        lid = lei_id(lei['t'])
        for a in lei['a']:
            r = ref(a[1])
            if r:
                por_lei.setdefault(lid, {})[r] = converter(a)

def id_disp(lei, r):
    return lei + ':' + re.sub(r'[^\w-]+', '_', r, flags=re.ASCII)  # igual ao \w do JavaScript

def expandir(fx):
    out = []
    for f in fx:
        m = re.match(r'^(\d+)-(\d+)$', f)
        out += [str(i) for i in range(int(m[1]), int(m[2]) + 1)] if m else [f.strip()]
    return out

edital = json.load(open(edital_p, encoding='utf-8'))
saida, faltam = {}, []
for t in edital['topicos']:
    if not t.get('lei') or not t.get('arts'):
        continue
    arts = por_lei.get(t['lei'], {})
    for r in expandir(t['arts']):
        if r == 'Lei inteira':  # lei curta: junta todos os artigos
            ordem = sorted(arts, key=lambda x: (int(re.match(r'\d+', x)[0]), x))
            saida[id_disp(t['lei'], r)] = {'p': [p for x in ordem for p in arts[x]['p']], 'ex': [e for x in ordem for e in arts[x].get('ex', [])]}
            continue
        base = re.match(r'\d+(-[A-Z])?', r)
        chave = base[0] if base else r
        if chave in arts:
            saida[id_disp(t['lei'], r)] = arts[chave]
        else:
            faltam.append(id_disp(t['lei'], r))

json.dump(saida, open(out_p, 'w', encoding='utf-8'), ensure_ascii=False, separators=(',', ':'))
print(len(saida), 'dispositivos com texto;', len(faltam), 'sem texto:', ' '.join(faltam))
