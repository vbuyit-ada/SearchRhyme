# SearchRhyme 韻書查詢

四部韻書結構化資料庫 + localhost 查詢 app。查一個字，一次列出佢喺每部韻書屬何部、何聲、何韻；多音字逐個列。

| 韻書 | 條數 | 說明 |
|---|---|---|
| 晚翠軒詞韻（陳祖耀校正） | 7,827 | 詞，19 部 |
| 詞林正韻（戈載） | 12,962 | 詞，19 部，含反切 |
| 佩文詩韻（平水韻） | 10,289 | 詩，106 韻 |
| 中原音韻（周德清，張玉來校本） | 5,867 | 曲，19 部 |
| 合計 | 36,945 | 多音字多行 |

來源文字: github.com/vbuyit-ada/rhyme（fork of hantang/rhyme），程式解析（方法A），非 AI 逐字抄錄。與原書字數差異主要為去重。廣韻未加入。

## 安裝 / Installation

需要 Node.js 18 或以上（https://nodejs.org）。唔使 npm install，零依賴。

```bash
git clone https://github.com/vbuyit-ada/SearchRhyme.git
cd SearchRhyme
node server.js
```

然後瀏覽器開 http://localhost:3200 ，輸入字按「查」。
改 port: `PORT=8080 node server.js`

## 檔案

- `server.js` + `public/index.html` — localhost 查詢 app
- `data/*.json` — 四部韻書分檔資料（server 啟動時合併）；`rhyme.json` 全檔版同 `rhyme.db` 因檔案大小未入 repo，可由 data 合併生成
- `rhyme.db` — SQLite 版，table `rhyme(book, char, bu, tone, rhyme, note)`
- `rhyme.py` — 命令行查詢: `python3 rhyme.py 重`；同韻字: `python3 rhyme.py --same 東 詞林正韻`

## API

- `GET /api/lookup?char=重` — 每部韻書嘅韻部
- `GET /api/same?char=東&book=詞林正韻` — 同韻字（揀韻腳）
- `GET /api/meta` — 資料來源同條數

## 俾 AI / LongTermMemAI 用

事實由 DB 俾，模型照住答，唔好靠模型自己識韻。data/*.json 直接 require，
查到結果注入 prompt。唔好放入 ChromaDB 向量檢索：查韻係精確查詢，
embedding 對單字/韻部唔可靠。

## License

整理資料跟隨來源 CC-BY-NC-SA-4.0，不得商用。韻書原文屬公有領域。
