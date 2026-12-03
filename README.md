# 穿越時光・竹山菸草站探險記

正式網站：https://lester47.github.io/zhushan-landscape-explorer/

已啟用GitHub Actions自動部署；推送main會先執行lint、25項測試與build，再發布GitHub Pages。

國小四年級社會科「景觀與生活」的虛擬踏查學習遊戲。React 19、TypeScript、Vite、Leaflet；純前端，無須帳號、後端或 API 金鑰。第一個研究場域是竹山菸草站。

## 2026-12-03 教學翻修版（分支 `claude/voice-word-export`）

依教學評估全面翻修學生端，Codex 的 `main` 版本不受影響：

- **語音輸入**：所有書寫欄位旁有 🎤，用瀏覽器內建語音辨識（zh-TW，作法沿用鯉魚市集許願牆）；不支援時提示改用鍵盤上的麥克風鍵。辨識後可再修改。
- **少打字**：只有第5關「觀察／推論／證據」是主要書寫，其他筆記標示「選填」；每格有可點選的句子開頭。
- **學生畫面改用孩子的話**：論文頁碼、授權狀態、技術名詞移出學生畫面；年代卡、分類卡、訪談回答改寫。建議時間改為25–30分鐘，第4關改名「人物訪談」。
- **題目鑑別度**：第2關年份擦掉、改用線索推理；第4關干擾選項改成看似合理的封閉式／預設立場問題，並新增「回憶或有資料可查」判斷（必做、每題4分、即時回饋）；第6關理由改成兩難選項。配分見下方第七關說明（2026-12-03 起每關20分，總分140）。
- **第七關「挑錯偵探」**（2026-12-03 新增）：學生扮演挑毛病的人，檢查虛構同學「阿明」前六關的6段答案，判斷「有錯／沒問題」，有錯要選錯誤類型（景觀分類、年代順序、把猜的說成看到的、沒有查證就下結論、只顧保存或只顧生活），並可用語音或打字寫出正確說法。判斷對每段2分、錯誤類型對每段2分，共20分。
- **配分**：七關每關20分，總分140。舊存檔（六關、總分100）匯入時自動補上第七關，前六關原本的分數保留，重做可提高到新配分。
- **研究成果帶回家**：調查手冊可下載 Word（.docx，含各關作答、筆記、提案與「我給研究所的建議」），也可列印／存 PDF；JSON／CSV 收進「老師備份用」。不使用資料庫。
- **課堂管理**：首頁導覽移除教師專區連結；答案與本機紀錄需輸入老師通關密語 `zhushan`（僅防學生偷看，不是安全機制）。手冊底部新增「換下一位同學」（二次確認後清除本機紀錄）。

## 安裝與啟動

需要 Node.js 20.19+ 或 22.12+（本次建置使用 Node.js 24）。

```sh
npm ci
npm run dev -- --port 3000
```

瀏覽器開啟終端顯示的網址。請以 HTTP 伺服器開啟，不能直接雙擊 `dist/index.html`，因 ES modules 需要正確的服務方式。

```sh
npm run lint
npm run test
npm run build
npm run test:e2e
```

正式靜態檔位於 `dist/`。具體已執行的驗證與限制，以交付驗收報告為準。

## 課堂使用

1. 教師先閱讀網站的教師說明、資料來源與本目錄 `SOURCES.md`、`ASSET_STATUS.md`。
2. 以同一裝置、同一瀏覽器進行七關調查；匿名暱稱不要使用真實姓名或個資。
3. 依序完成定位、事件排序、觀察相機、模擬訪談、今昔比較與未來園區配置。
4. 每關完成必做項目並提交即可開下一關，不要求滿分。重試保留首次分數，最佳分數只取最大值，不累加。
5. 最後檢視研究手冊，匯出 JSON 備份、CSV 摘要，或列印／儲存為 PDF。園區規劃另可匯出 SVG。

學習紀錄只存在目前瀏覽器的 localStorage（key：`zhushan-explorer-v1`）；清除瀏覽器資料、換裝置、私密瀏覽結束都可能失去紀錄。JSON 匯入需通過版本與欄位驗證。沒有跨裝置同步或班級即時排名。教師模式提供答案與評量參考，並非安全權限控制。

## GitHub Pages 部署

專案已使用相對 `base: './'`，並採 hash 頁面導覽，可放在 GitHub 專案子路徑。

最簡單的流程：

```sh
npm ci
npm run build
```

將 **dist 內的內容** 部署到 Pages 的來源分支／資料夾（不要把 `node_modules` 上傳）。若採 GitHub Actions，建立下列檔案 `.github/workflows/deploy.yml`，並在 Repository Settings → Pages → Source 選擇 GitHub Actions：

```yaml
name: Deploy classroom site
on:
  push:
    branches: [main]
  workflow_dispatch:
permissions:
  contents: read
  pages: write
  id-token: write
concurrency:
  group: pages
  cancel-in-progress: true
jobs:
  build:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - uses: actions/setup-node@v4
        with:
          node-version: 22
          cache: npm
      - run: npm ci
      - run: npm run build
      - uses: actions/configure-pages@v5
      - uses: actions/upload-pages-artifact@v3
        with:
          path: dist
  deploy:
    needs: build
    runs-on: ubuntu-latest
    environment:
      name: github-pages
      url: ${{ steps.deployment.outputs.page_url }}
    steps:
      - name: Deploy
        id: deployment
        uses: actions/deploy-pages@v4
```

## Netlify 部署

可直接將 `dist/` 資料夾拖入 Netlify 的手動部署入口。連接 Git 儲存庫時，Build command 設 `npm run build`，Publish directory 設 `dist`，Node version 設 22。網站以 hash routing 工作，不需要另外增加 SPA rewrite。

部署前重新執行建置，並確認本機照片與來源清單一起存在。線上地圖使用 OpenStreetMap 圖磚，需要網路；網路或圖磚失敗時改用有標籤的本機示意地圖。此版本沒有 service worker，不保證首次未載入頁面時可在完全離線環境啟動。

本文件提供部署方法；是否已上線以最終交付訊息及實際部署結果為準。

## 專案結構

- `src/app/`：頁面導覽、共通介面、狀態與成果手冊。
- `src/components/`：SVG場景、街道地圖等共用元件。
- `src/levels/Levels.tsx`：六類互動研究任務。
- `src/domain/game.ts`：計分、完成判定、首次／最佳成績、存檔與匯入驗證等純函式。
- `src/data/sites/zhushan-tobacco.json`：景點、座標、場景、正規化熱點、素材清冊。
- `src/data/sources.json`：文獻與圖像來源、查核狀態。
- `public/assets/zhushan-tobacco/`：合法本機照片與素材清冊。
- `tests/`：自動化測試。
- `SOURCES.md`：史實查核與引用。
- `ASSET_STATUS.md`：缺圖、授權、替換機制與未解決事項。
- `DATA_INVENTORY.md`：資料與素材欄位清冊。
- `ADD_SITE_GUIDE.md`：新增其他景點操作手冊。

## 授權

網站原創程式與 SVG 插畫依 `LICENSE`（MIT）提供。第三方照片保留各自的 CC BY-SA 4.0 授權；照片作者、來源、日期與授權列在 `ASSET_STATUS.md` 及素材 manifest。第三方照片不因程式採 MIT 而改為 MIT。外部文獻僅連結、摘要與查證，不包含其未授權的照片或整份論文。

### 瀏覽器端對端測試

先在另一個終端啟動本機HTTP網站（例如 `npm run dev -- --port 3000`），再安裝Playwright瀏覽器及執行：

```sh
npx playwright install chromium
PREVIEW_URL=http://localhost:3000/ npm run test:e2e
```

若使用既有系統Chromium：

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium PREVIEW_URL=http://localhost:3000/ npm run test:e2e
```

瀏覽器測試包含完整七關、刷新存檔、下載、離線地圖、四尺寸截圖、預算限制及觸控／鍵盤操作。2026-12-03 已在正式網址與本機 preview 實際以 Chromium 通過 5/5 情境；仍不等於實體 iPad Safari 驗收。詳細證據見 `tests/VALIDATION.md`。

注意：部分無頭 Chromium 會把中文下載檔名改成 `download`，測試因此同時接受兩種檔名並檢查檔案內容；一般瀏覽器會使用中文檔名。
