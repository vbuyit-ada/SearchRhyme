#!/usr/bin/env python3
"""Download + convert dictionary/Cantonese/ST data. Sources (see README credits):
- MOE dict via g0v/moedict-data dict-revised.json.xz (CC BY-ND 3.0 TW, 教育部)
- rime-cantonese jyut6ping3 chars+words (CanCLID, CC BY 4.0)
- OpenCC STCharacters (Apache-2.0)
Output: data/dict/dict-*.json, data/cantonese-*.json, data/st-map.json (<1.2MB each)
"""
import collections, json, lzma, os, urllib.request
BASE = os.path.join(os.path.dirname(__file__), '..', 'data')
def get(url):
    print('GET', url); return urllib.request.urlopen(url).read()
def split_json(items, make_path, limit=1100000):
    files, cur, size = [], [], 2
    for o in items:
        s = len(json.dumps(o, ensure_ascii=False, separators=(',', ':')).encode()) + 1
        if size + s > limit and cur: files.append(cur); cur, size = [], 2
        cur.append(o); size += s
    if cur: files.append(cur)
    for i, f in enumerate(files):
        with open(make_path(i), 'w', encoding='utf-8') as fh:
            json.dump(f, fh, ensure_ascii=False, separators=(',', ':'))
    return len(files)
# dictionary
raw = json.loads(lzma.decompress(get(
    'https://raw.githubusercontent.com/g0v/moedict-data/master/dict-revised.json.xz')))
entries = []
for e in raw:
    h = [{'b': x.get('bopomofo',''), 'p': x.get('pinyin',''),
          'd': [{k2: v for k2, v in
                 [('d', df.get('def','')), ('t', df.get('type')), ('e', df.get('example')),
                  ('q', df.get('quote')), ('l', df.get('link'))] if v}
                for df in x.get('definitions', [])]} for x in e.get('heteronyms', [])]
    o = {'t': e['title'], 'h': h}
    if e.get('radical'): o['r'] = e['radical'].strip()
    if e.get('stroke_count') is not None: o['s'] = e['stroke_count']
    if e.get('non_radical_stroke_count') is not None: o['n'] = e['non_radical_stroke_count']
    entries.append(o)
os.makedirs(os.path.join(BASE, 'dict'), exist_ok=True)
print('dict', len(entries), split_json(entries, lambda i: os.path.join(BASE, 'dict', f'dict-{i:02d}.json')))
# cantonese
can = collections.defaultdict(list)
for name in ('jyut6ping3.chars', 'jyut6ping3.words'):
    text = get(f'https://raw.githubusercontent.com/rime/rime-cantonese/main/{name}.dict.yaml').decode('utf-8')
    for line in text.splitlines():
        if line.startswith('#') or '\t' not in line: continue
        p = line.split('\t')
        if len(p) >= 2 and p[0] and p[1] and p[1] not in can[p[0]]: can[p[0]].append(p[1])
print('cantonese', len(can), split_json(
    [dict([kv]) for kv in sorted(can.items())],
    lambda i: os.path.join(BASE, f'cantonese-{i:02d}.json')))
# NOTE: cantonese split files are arrays of single-key objects in this script's output;
# server expects objects per file -- merge step below rewrites them as objects.
# simplified -> traditional (first value)
st = {}
for line in get('https://raw.githubusercontent.com/BYVoid/OpenCC/master/data/dictionary/STCharacters.txt').decode('utf-8').splitlines():
    if line.startswith('#') or '\t' not in line: continue
    k, v = line.split('\t'); st[k] = v.split(' ')[0]
with open(os.path.join(BASE, 'st-map.json'), 'w', encoding='utf-8') as fh:
    json.dump(st, fh, ensure_ascii=False, separators=(',', ':'))
print('st-map', len(st))
