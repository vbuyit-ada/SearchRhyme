# SearchRhyme 韻書・辭典・粵音查詢

![Platform](https://img.shields.io/badge/Platform-localhost-0078D6)
![Node.js](https://img.shields.io/badge/Node.js-18%2B-339933?logo=node.js&logoColor=white)
![Dependencies](https://img.shields.io/badge/Dependencies-Zero-success)
![Data](https://img.shields.io/badge/Rhyme%20Books-4%20%C2%B7%2036%2C945%20records-00A98F)
![License](https://img.shields.io/github/license/vbuyit-ada/SearchRhyme)

![SearchRhyme 介面](docs/screenshot.png)

一頁查晒：教育部《重編國語辭典修訂本》釋義/注音/拼音、粵語拼音（Jyutping）、
四部韻書平仄。**平仄以韻書為準，絕不由國語注音/拼音推導**（國語無入聲，
入聲字喺國語多變平聲）；多音字全部讀音列出，讀者自選。

## 功能

- 查字詞：釋義、例句、書證、部首筆畫、粵音、逐字四部韻書（部/聲/韻/反切），
  附中大《粵語審音配詞字庫》查證連結
- 模式搜尋（教育部簡化符號，唔用真 regex）：`^`開頭 `$`結尾 `.`任何一字
  `*`任何多字 `~n`總字數 `-排除` 空格=AND `^3不`=第三字係不、注音搜尋、
  聲調序列（如 `1234`）；結果分頁，可篩尾字平聲（韻腳）
- 部首筆畫查詢；簡體輸入自動轉繁體先查

## 安裝 / Installation

需要 Node.js 18+（https://nodejs.org）。唔使 npm install，零依賴。

```bash
git clone https://github.com/vbuyit-ada/SearchRhyme.git
cd SearchRhyme
node server.js        # http://localhost:3200
```

改 port：`PORT=8080 node server.js`

## 資料

| 資料 | 條數 | 來源 |
|---|---|---|
| 晚翠軒詞韻 | 7,827 | 見下 |
| 詞林正韻（含反切） | 12,962 | 見下 |
| 佩文詩韻（平水韻） | 10,289 | 見下 |
| 中原音韻 | 5,867 | 見下 |
| 重編國語辭典修訂本 | 161,194 | 教育部，經 g0v/moedict-data JSON 轉換 |
| 粵音詞庫（字+詞） | 128,818 | rime-cantonese |
| 簡轉繁對照 | 4,012 | OpenCC STCharacters（取第一對應） |

辭典資料分檔 `data/dict/dict-*.json`（每檔 <1.2MB），粵音 `data/cantonese-*.json`，
韻書 `data/*.json`，server 啟動時合併。重新下載/轉換：`python3 tools/fetch_data.py`。
`rhyme.json` 全檔版同 `rhyme.db` 因大小未入 repo。命令行查韻（零依賴，
Python 3 stdlib）：先 `python3 build_db.py` 由 `data/*.json` 重建 `rhyme.db`，
再 `python3 rhyme.py 重` 查字、`python3 rhyme.py --same 東` 查同韻字
（可加書名，如 `python3 rhyme.py --same 東 詞林正韻`；唔加書名會逐本書分開列，
唔會將唔同韻書嘅同名部/聲合併）。

## API（俾 LongTermMemAI 等程式用）

- `GET /api/lookup?q=首相` — 辭典條目 + 粵音 + 逐字韻書（`?char=` 亦可）
- `GET /api/search?q=^一%20$得&page=1&per=50&finalPing=1` — 模式搜尋，分頁
- `GET /api/radical?radical=水&strokes=10` — 部首筆畫
- `GET /api/same?char=東&book=詞林正韻` — 同韻字（揀韻腳）
- `GET /api/meta` — 資料來源同條數

事實由資料俾，模型照住答，唔好靠模型自己識韻。唔好放入 ChromaDB 向量檢索：
查韻/查辭典係精確查詢，embedding 對單字/韻部唔可靠。


## 🔄 系統架構與運作流程 (Architecture & Workflow)

```mermaid
flowchart TD
    A["🧑 查字 / 模式搜尋 / API 請求"] --> B["Node.js server (localhost:3200)<br/>零依賴"]
    B --> C{"查詢類型"}
    C -- 查字詞 --> D["教育部辭典 + 粵音<br/>釋義 / 注音 / Jyutping"]
    C -- 查平仄韻部 --> E["四部韻書<br/>晚翠軒詞韻 / 詞林正韻 / 佩文詩韻 / 中原音韻"]
    C -- 模式搜尋 --> F["簡化模式引擎<br/>^ $ . * ~n 排除 注音 聲調序列"]
    C -- 部首筆畫 --> G["部首筆畫索引"]
    D --> H["合併結果<br/>多音字全部列出"]
    E --> H
    F --> H
    G --> H
    H --> I["一頁顯示 / JSON API 回傳"]
    I --> J["俾人查證，或俾 AI 照資料答<br/>唔靠模型自己識韻"]

    style A fill:#e1f5fe,stroke:#0288d1
    style E fill:#e8f5e9,stroke:#388e3c
    style B fill:#fff3e0,stroke:#f57c00
    style J fill:#f3e5f5,stroke:#7b1fa2
```

## 限制

- 異體字暫未處理（查唔到就係查唔到，唔會自動轉異體）
- 簡轉繁有歧義，轉換錯誤無可避免（如里→裡/里、云→云/雲，只取第一對應）
- 生僻字：資料有就顯示，冇就標明查無
- 資料不設更新機制（中文好少新增字）
- 辭典內少數造字（PUA）條目以 `{[xxxx]}` 形式保留，模式搜尋會略過

## 資料來源 / References（全部資源）

- 辭典：[教育部《重編國語辭典修訂本》](https://language.moe.gov.tw/001/Upload/Files/site_content/M0001/respub/dict_reviseddict_download.html)
  （CC BY-ND 3.0 TW，姓名標示：教育部；條目內容未經改作，只作格式轉換），
  JSON 轉換自 [g0v/moedict-data](https://github.com/g0v/moedict-data)
- 粵音：[rime-cantonese](https://github.com/rime/rime-cantonese) 詞庫
  （CanCLID，CC BY 4.0）；查證連結：中大[《粵語審音配詞字庫》](https://humanum.arts.cuhk.edu.hk/Lexis/lexi-can/)
  （本專案未使用其資料，授權申請中）
- 韻書文字：[hantang/rhyme](https://github.com/hantang/rhyme)
  （經 [vbuyit-ada/rhyme](https://github.com/vbuyit-ada/rhyme) fork），
  CC-BY-NC-SA-4.0；韻書原文屬公有領域。廣韻未加入
- 簡轉繁：[OpenCC](https://github.com/BYVoid/OpenCC) STCharacters（Apache-2.0）

## License

程式碼自由使用；資料跟隨各來源授權（見上），韻書整理資料 CC-BY-NC-SA-4.0 不得商用，
辭典條目 CC BY-ND 3.0 TW 不得改作。

## Acknowledgements

Special thanks to Muse, our personal AI assistant, for its help in maintaining and improving this project — from researching and organizing information to editing documentation like this README. We appreciate Muse's thoughtful assistance and support.
