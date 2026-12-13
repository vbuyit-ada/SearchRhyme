// 韻書查詢 localhost app — no dependencies, Node 18+
// Usage: node server.js  ->  http://localhost:3200
const http = require('http');
const fs = require('fs');
const path = require('path');
const meta = require('./data/meta.json');
const records = ['wancuixuan','cilinzhengyun','peiwen','zhongyuan']
  .flatMap(f => require('./data/' + f + '.json'));
const byChar = {};
for (const r of records) (byChar[r.char] ||= []).push(r);
const data = { meta, records };

function send(res, code, type, body) {
  res.writeHead(code, { 'Content-Type': type + '; charset=utf-8' });
  res.end(body);
}
const server = http.createServer((req, res) => {
  const url = new URL(req.url, 'http://localhost');
  if (url.pathname === '/') {
    return send(res, 200, 'text/html', fs.readFileSync(path.join(__dirname, 'public/index.html')));
  }
  if (url.pathname === '/api/lookup') {
    const chars = [...(url.searchParams.get('char') || '')];
    const out = {};
    for (const c of chars) out[c] = byChar[c] || [];
    return send(res, 200, 'application/json', JSON.stringify(out));
  }
  if (url.pathname === '/api/same') {
    const ch = url.searchParams.get('char') || '';
    const book = url.searchParams.get('book') || '';
    const mine = (byChar[ch] || []).filter(r => !book || r.book === book);
    const groups = mine.map(m => ({
      book: m.book, bu: m.bu, tone: m.tone, rhyme: m.rhyme,
      chars: [...new Set(records.filter(r => r.book === m.book && r.bu === m.bu && r.tone === m.tone).map(r => r.char))].join('')
    }));
    return send(res, 200, 'application/json', JSON.stringify(groups));
  }
  if (url.pathname === '/api/meta') {
    return send(res, 200, 'application/json', JSON.stringify(data.meta));
  }
  send(res, 404, 'text/plain', 'not found');
});
const PORT = process.env.PORT || 3200;
server.listen(PORT, () => console.log(`韻書查詢 http://localhost:${PORT}  (${data.meta.total} records)`));
