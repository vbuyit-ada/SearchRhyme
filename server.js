// SearchRhyme — 韻書 + 國語辭典 + 粵音 localhost app，零依賴 Node 18+
// Usage: node server.js -> http://localhost:3200
// 平仄以韻書為準，絕不由國語注音/拼音推導（國語無入聲）。
const http = require('http'), fs = require('fs'), path = require('path');
const D = p => path.join(__dirname, 'data', p);
const meta = require(D('meta.json'));
const rhyme = ['wancuixuan','cilinzhengyun','peiwen','zhongyuan'].flatMap(f => require(D(f + '.json')));
const byChar = {}; for (const r of rhyme) (byChar[r.char] ||= []).push(r);
const dictFiles = fs.readdirSync(D('dict')).filter(f => f.endsWith('.json')).sort();
const dict = dictFiles.flatMap(f => require(D('dict/' + f)));
const byTitle = new Map(); for (const e of dict) if (!byTitle.has(e.t)) byTitle.set(e.t, e);
const cantonese = {};
for (const f of fs.readdirSync(D('')).filter(f => /^cantonese-\d+\.json$/.test(f)).sort()) {
  const part = require(D(f));
  if (Array.isArray(part)) for (const o of part) Object.assign(cantonese, o);
  else Object.assign(cantonese, part);
}
const stMap = require(D('st-map.json'));
const toTrad = s => [...s].map(c => stMap[c] || c).join('');
const PING = new Set(['平聲','上平聲','下平聲','平聲陰','平聲陽']);
const isPing = c => (byChar[c] || []).some(r => PING.has(r.tone));
const CUHK = 'https://humanum.arts.cuhk.edu.hk/Lexis/lexi-can/';
function charInfo(c) {
  const e = byTitle.get(c);
  return { char: c, found: !!(e || byChar[c] || cantonese[c]),
    radical: e?.r || null, strokes: e?.s ?? null, nonRadicalStrokes: e?.n ?? null,
    cantonese: cantonese[c] || [], cuhk: CUHK,
    rhyme: byChar[c] || [] };
}
function lookup(qRaw) {
  const q = toTrad((qRaw || '').trim());
  const e = byTitle.get(q);
  return { query: qRaw, converted: q !== qRaw ? q : null, found: !!e,
    entry: e || null, cantonese: cantonese[q] || [],
    chars: [...q].map(charInfo) };
}
// MOE simplified search symbols: =exact ^start $end . any1 * any ~n length
// -exclude, ^nX nth char, space=AND, bopomofo, tone digits 1234. No real regex.
function toneSeq(b) {
  return (b || '').split(/\s+/).filter(s => /[ㄅ-ㄩ]/.test(s)).map(s =>
    s.includes('ˊ') ? '2' : s.includes('ˇ') ? '3' : s.includes('ˋ') ? '4' : s.includes('˙') ? '5' : '1').join('');
}
function tokenMatch(tok, e) {
  const t = e.t;
  if (tok.startsWith('=')) return t === tok.slice(1);
  if (tok.startsWith('~')) return [...t].length === parseInt(tok.slice(1), 10);
  if (tok.startsWith('-')) return !t.includes(tok.slice(1));
  const nth = tok.match(/^\^(\d+)(.+)$/);
  if (nth) return [...t][+nth[1] - 1] === nth[2];
  if (/^[ㄅ-ㄩ]/.test(tok)) return e.h.some(h => (h.b || '').replace(/\s/g, '').startsWith(tok));
  if (/^[1-5]+$/.test(tok)) return e.h.some(h => toneSeq(h.b) === tok);
  let pat = tok, anchorS = false, anchorE = false;
  if (pat.startsWith('^')) { anchorS = true; pat = pat.slice(1); }
  if (pat.startsWith('$')) { anchorE = true; pat = pat.slice(1); }
  if (pat.endsWith('$') && pat.length > 1) { anchorE = true; pat = pat.slice(0, -1); }
  if (!pat.includes('.') && !pat.includes('*')) {
    if (anchorS && anchorE) return t === pat;
    if (anchorS) return t.startsWith(pat);
    if (anchorE) return t.endsWith(pat);
    return t.includes(pat);
  }
  const re = new RegExp((anchorS ? '^' : '') +
    [...pat].map(c => c === '.' ? '.' : c === '*' ? '.*' : c.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('') +
    (anchorE ? '$' : ''), 'u');
  return re.test(t);
}
function search(qRaw, page, per, finalPing) {
  const q = toTrad((qRaw || '').trim());
  const toks = q.split(/\s+/).filter(Boolean);
  let hits = toks.length ? dict.filter(e => !e.t.includes('{[') && toks.every(tk => tokenMatch(tk, e))) : [];
  if (finalPing) hits = hits.filter(e => isPing([...e.t].at(-1)));
  const total = hits.length, pages = Math.max(1, Math.ceil(total / per));
  page = Math.min(Math.max(1, page), pages);
  return { query: qRaw, converted: q !== qRaw ? q : null, total, page, pages, per,
    results: hits.slice((page - 1) * per, page * per).map(e => ({
      title: e.t, bopomofo: e.h.map(h => h.b), pinyin: e.h.map(h => h.p),
      cantonese: cantonese[e.t] || [],
      finalCharPing: isPing([...e.t].at(-1)),
      firstDef: e.h[0]?.d[0]?.d || '' })) };
}
function radicalSearch(rad, strokes, nonRad) {
  const r = toTrad((rad || '').trim());
  const hits = dict.filter(e => [...e.t].length === 1 && e.r === r &&
    (strokes == null || e.s === strokes) && (nonRad == null || e.n === nonRad))
    .sort((a, b) => (a.s ?? 99) - (b.s ?? 99));
  return { radical: r, total: hits.length,
    results: hits.slice(0, 500).map(e => ({ char: e.t, strokes: e.s, nonRadicalStrokes: e.n,
      bopomofo: e.h.map(h => h.b), cantonese: cantonese[e.t] || [] })) };
}
function send(res, code, type, body) { res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' }); res.end(body); }
const json = (res, o) => send(res, 200, 'application/json', JSON.stringify(o));
http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost'), p = url.searchParams;
  try {
    if (url.pathname === '/') return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'public/index.html')));
    if (url.pathname === '/api/lookup') return json(res, lookup(p.get('q') || p.get('char') || ''));
    if (url.pathname === '/api/search') return json(res, search(p.get('q') || '',
      parseInt(p.get('page') || '1', 10), Math.min(200, parseInt(p.get('per') || '50', 10)),
      p.get('finalPing') === '1'));
    if (url.pathname === '/api/radical') return json(res, radicalSearch(p.get('radical') || '',
      p.get('strokes') ? +p.get('strokes') : null, p.get('nonRadical') ? +p.get('nonRadical') : null));
    if (url.pathname === '/api/same') {
      const ch = toTrad(p.get('char') || ''), book = p.get('book') || '';
      return json(res, (byChar[ch] || []).filter(r => !book || r.book === book).map(m => ({
        book: m.book, bu: m.bu, tone: m.tone, rhyme: m.rhyme,
        chars: [...new Set(rhyme.filter(r => r.book === m.book && r.bu === m.bu && r.tone === m.tone).map(r => r.char))].join('') })));
    }
    if (url.pathname === '/api/meta') return json(res, { ...meta,
      dictionary: { source: '教育部《重編國語辭典修訂本》via g0v/moedict-data, CC BY-ND 3.0 TW', entries: dict.length },
      cantonese: { source: 'rime-cantonese (CanCLID), CC BY 4.0', entries: Object.keys(cantonese).length } });
  } catch (err) { return send(res, 500, 'text/plain', String(err)); }
  send(res, 404, 'text/plain', 'not found');
}).listen(process.env.PORT || 3200, () =>
  console.log(`SearchRhyme http://localhost:${process.env.PORT || 3200} (韻書 ${meta.total} / 辭典 ${dict.length} / 粵音 ${Object.keys(cantonese).length})`));
