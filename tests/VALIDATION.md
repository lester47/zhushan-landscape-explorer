# 驗證紀錄

## 已實際通過

- `npx vitest run tests/game.test.ts tests/app.test.tsx`：25 / 25 通過（17項純函式、8項模擬DOM UI整合）。
- `npx eslint tests playwright.config.ts`：通過。
- `npx playwright test --list`：5 項端對端情境成功載入，僅確認腳本可載入，不是端對端通過。

### 17項純函式測試

涵蓋七關每關20分、滿分140分（含第七關挑錯偵探判斷與錯誤類型計分、六關舊存檔升級）、未解鎖或未完成任務禁止提交、首次分數不變、重試取最高分而非累加、低分提交仍解鎖、年代相鄰配對計分、觀察證據完整性、待查證分類、設施成本共用與預算、存檔深拷貝、版本及外層格式驗證、超長文字、重複年代／訪談／設施ID、NaN／Infinity位置和成本、異常分數與跳關、false形狀結果拒絕。

### 8項happy-dom UI整合測試

在happy-dom模擬DOM中渲染真正的App與關卡，用Testing Library / user-event操作；沒有替換計分、解鎖或關卡邏輯。測試將navigator設為離線，mock scrollTo、confirm；標註測試mock prompt及影像容器尺寸。不是實際Chromium、Safari或iPad驗收。

1. 由首頁完整七關互動通關140分，筆記與提案在卸載／重掛App後恢復；重試不重複加分；相機捕捉不重複。
2. 未解鎖路由與未完成必做任務禁止提交。
3. 拒絕不相容JSON；有效備份確認後可匯入並恢復筆記。
4. 清除進度需要第二次確認，取消可保留資料。
5. 超額預算無法新增設施；移除與復原配置正確。
6. 影像標註保存正規化位置、文字，並可移除。
7. 真實照片具有來源與CC BY-SA授權、可放大；載入失敗時明示插畫替代。
8. 離線地圖明示為本機示意，地址仍可完成定位；網路恢復事件切回地圖容器。

## 瀏覽器情境已備妥，尚待執行

`tests/e2e/game.spec.ts` 包含：

1. 透過UI完整七關通關140分、刷新恢復、低分重試不降低最佳分數、JSON/CSV/SVG下載。
2. 錯誤版本JSON匯入拒絕、清除流程二次確認。
3. 1440×900、1024×768、768×1024、390×844首頁與七關截圖、水平溢出檢查、10枚預算上限與復原、A4列印PDF。
4. 離線事件使真實地圖切換本機示意，並可完成任務。
5. iPad尺寸觸控新增、鍵盤移動設施及刷新保存。

在可正常啟動HTTP服務與瀏覽器的電腦，先啟動Vite，然後執行：

```sh
npx playwright install chromium
PREVIEW_URL='http://localhost:3000/' npm run test:e2e
```

使用系統Chromium時可設定：

```sh
PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium PREVIEW_URL='http://localhost:3000/' npm run test:e2e
```

受管理Cloud環境需使用支援的preview工具傳回的完整URL，不要自行另開server或改管理政策。成功執行後截圖會存於 `screenshots/`，HTML測試報告於 `test-report/`。在實際執行之前，這些情境不算已通過。

## 環境阻擋

- 主代理兩次嘗試 `sites-preview start /workspace/zhushan`，browser relay（4173）逾時，預覽狀態為 stopped。
- 主代理回報 CUA `getState` 無法初始化：`gaas-browser node_repl sandbox cannot be disabled`。
- 曾實際嘗試系統Chromium載入正式 `dist/index.html`，被管理政策以 `net::ERR_BLOCKED_BY_ADMINISTRATOR` 拒絕；瀏覽器已關閉，沒有修改或繞過政策，不再使用file載入替代方式。
- 因此目前尚無瀏覽器逐關實測、視覺目視驗收或正式截圖；不可把happy-dom或單元測試當作這些項目通過。

## 正式部署後Chromium實測

2026-12-03，正式網址 https://lester47.github.io/zhushan-landscape-explorer/ 。

`PREVIEW_URL=https://lester47.github.io/zhushan-landscape-explorer/ PLAYWRIGHT_CHROMIUM_EXECUTABLE=/usr/bin/chromium npm run test:e2e -- --max-failures=1`：**5 / 5 通過，53.1秒**。原先預覽環境阻擋已透過正式HTTP網址解除，未更改瀏覽器政策。

產出四尺寸首頁與七關截圖、實際通關截圖及handbook-print.pdf。觸控是Chromium hasTouch模擬，不等於實體iPad Safari。人工抽查桌面首頁／第六關與手機建築觀察，其他尺寸已自動檢查水平溢出；PDF尚待逐頁目視。

## 教學翻修版（分支 claude/voice-word-export，2026-12-03）

- `npm run lint`、`npx tsc -b`、`npm run build`：通過。
- `npm test`：34 / 34 通過（新增：舊存檔相容、回憶判斷必做、Word 內容、docx 產生、語音輸入（模擬辨識）、無語音辨識時的提示、教師通關密語、換下一位同學二次確認）。
- `PREVIEW_URL=http://localhost:4174/ npm run test:e2e`（vite preview＋Chromium）：5 / 5 通過，含下載 Word 並檢查為有效 .docx（ZIP 標頭）。
- 下載的 Word 已用 LibreOffice 轉 PDF 目視檢查版面。
- 尚未驗證：實體 iPad Safari 的語音辨識與 Word 存檔流程。


## 2026-12-03 第七關更新

本機 `vite preview` 以 Chromium 執行 Playwright 6/6 通過；Vitest 41/41 通過。
