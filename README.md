# 穿越時光・竹山菸草站探險記

正式網站：https://lester47.github.io/zhushan-landscape-explorer/

已啟用GitHub Actions自動部署；推送main會先執行lint、25項測試與build，再發布GitHub Pages。

國小四年級社會科「景觀與生活」的虛擬踏查學習遊戲。React 19、TypeScript、Vite、Leaflet；純前端，無須帳號、後端或 API 金鑰。第一個研究場域是竹山菸草站。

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
2. 以同一裝置、同一瀏覽器進行六關調查；匿名暱稱不要使用真實姓名或個資。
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

瀏覽器測試包含完整六關、刷新存檔、下載、離線地圖、四尺寸截圖、預算限制及觸控／鍵盤操作。測試腳本已備妥，但本次Cloud的preview relay與瀏覽器政策阻擋，尚未完成實際瀏覽器及視覺驗收。已通過的happy-dom模擬DOM整合測試不能取代真實iPad／瀏覽器驗收；詳細證據見 `tests/VALIDATION.md`。
