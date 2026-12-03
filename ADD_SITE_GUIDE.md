# 新增竹山景點操作手冊

目前是可擴充的單一場域版本。素材與場景已資料化，六種關卡仍由互動元件與純函式實作；新增第二個景點需要同時新增資料與串接場域選擇，不是只複製 JSON 即自動上線。

## 1. 建立資料與史料清單

複製 `src/data/sites/zhushan-tobacco.json` 為新檔，如 `src/data/sites/lianxing-temple.json`。替換 `siteId`、`title`、`address`、`verifiedCoordinates`、`version`、`levels`。座標順序固定為 `[緯度, 經度]`；尚未查證必須用 `null`，不可把猜測座標當成已核實。

每項地方史實要在 `src/data/sources.json` 新增來源。欄位包括 `id`、`title`、`publisher`、`url`、`date`、`accessedAt`、`page`、`claims`、`verificationStatus`。將來源 id 加入景點的 `sources`，保留日期與頁碼，區分原始史料、報導、訪談與教學模擬。

## 2. 準備合法素材

建立 `public/assets/<siteId>/`。僅放自有、明確授權或開放授權圖像。每張照片記錄作者、拍攝日期、授權及來源。網頁可公開瀏覽不代表照片可下載再利用。缺圖則建立標示「教學示意・非歷史影像」的佔位圖。

每筆 asset 應有：`id`、`path`、`alt`、`kind`（`photo`／`archive`／`illustration`）、`date`、`datePrecision`、`sourceId`、`credit`、`license`、`permissionStatus`、`verified`、`sameViewGroup`。路徑採相對 `assets/...`，由 Vite 的 base 處理子路徑。

只有人工確認年代、取景位置及角度的影像才可設定相同 `sameViewGroup` 並開啟疊圖；年份不明應保留 null 或註記，不以論文出版年冒充照片拍攝年。

## 3. 定義探索場景與熱點

`scenes` 每筆含 `name`、`assetId`、`hotspots`、`hint`、`sourceIds`。熱點座標 `x`、`y` 為圖片寬高的 0–1 比例。先在桌面及直向平板檢查熱點位置，再設定提示與觀察筆記。

為新景點繪製／替換 `Scene`，或增加按 asset kind 呈現圖片的元件。每個必要熱點均須能以按鈕及鍵盤到達；拖曳必須有點選或鍵盤替代。

## 4. 串接場域與存檔

新增場域 registry，將景點 JSON 依 `siteId` 註冊；在首頁提供場域入口，將資料透過 props 傳入地圖、任務與成果元件。移除目前竹山菸草站特定的 import、文字和座標。為每個景點分離存檔 key，例如 `landscape-explorer:<siteId>:v1`，避免互相覆蓋。

更動存檔格式時調整 `Game`、`Draft`、版本號與 `validate`，提供備份或遷移，不可靜默刪除學生資料。

## 5. 設計學習任務與評量

六種互動可沿用「定位／時間線／觀察／訪談／比較／配置」機制，但需按地方題材改寫。將答案、分數、完成條件放入 domain 純函式，課堂文字與自由提案不要用關鍵字自動打分。模擬人物清楚標為虛構，不捏造居民原話。

計分及解鎖應維持：首次分數不變、最佳分數取最大值、完成必做項目即解鎖、徽章及證據不重複新增。設施設計要讓顯示成本、實際扣款、匯入驗證及匯出圖完全一致。

## 6. 驗證與發佈

為新答案新增單元測試與逐關瀏覽器流程。檢查桌面1440×900、橫向平板1024×768、直向平板768×1024及手機390×844；包含鍵盤、觸控、重載、離線地圖、長文字、超額預算、錯誤JSON與列印。

執行 `npm run lint`、`npm run test`、`npm run build`、`npm run test:e2e`。更新 SOURCES、ASSET_STATUS 與素材 manifest，取得新場域截圖後再依 README 部署。
