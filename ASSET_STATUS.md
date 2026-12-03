# 素材狀態與待補資料

更新：2026-12-03。網站允許用清楚標示的示意素材完成可玩流程；示意圖不能當作學生歷史推論的照片證據。

## 已取得並可使用

| assetId | 本機檔案 | 類型／拍攝日 | 作者／授權 | 驗證 |
|---|---|---|---|---|
| scene-illustration | src/components/Scene.tsx | 原創SVG／2026-12-03製作 | 本專案／MIT | 教學示意，不是精確測繪或歷史照片 |
| exterior-2020 | public/assets/zhushan-tobacco/exterior-2020-pbdragonwang.jpg | 實景照片／2020-06-07 | Pbdragonwang／CC BY-SA4.0 | 已查Commons metadata並目視確認 |
| front-2020 | public/assets/zhushan-tobacco/front-2020-kai3952.jpg | 實景照片／2020-10-05 | Kai3952／CC BY-SA4.0 | 正面前廊，已查metadata並目視確認 |
| side-2020 | public/assets/zhushan-tobacco/side-2020-kai3952.jpg | 實景照片／2020-10-05 | Kai3952／CC BY-SA4.0 | 入口右側視角，已查metadata並目視確認 |
| plaza-2020 | public/assets/zhushan-tobacco/plaza-2020-kai3952.jpg | 實景照片／2020-10-05 | Kai3952／CC BY-SA4.0 | 戶外廣場，已查metadata並目視確認 |
| gate-2020 | public/assets/zhushan-tobacco/gate-2020-kai3952.jpg | 實景照片／2020-10-05 | Kai3952／CC BY-SA4.0 | 入口石柱，已查metadata並目視確認 |

完整來源連結見 SOURCES.md、src/data/sources.json；素材欄位見 public/assets/zhushan-tobacco/manifest.json。

## 尚待補充

| 素材／資料 | 現況 | 補充方式 |
|---|---|---|
| 修復前照片 | 論文已核實作者蔡柏儀、印刷p.55／PDF p.64、圖3-41；拍攝日未知，未取得再利用授權 | 洽作者或權利人取得書面授權，記錄拍攝日期與限制；未取得前顯示來源連結與教學示意 |
| 室內木樑、窗、桌椅局部照片 | 2020／2021商業報導有線索，但未取得再利用授權 | 教師自行拍攝並確認場域攝影規則，或向攝影者取得授權；示意圖可供操作練習但不冒充現場照片 |
| 同角度今昔影像 | 未確認；已取得2020照片不保證與論文照片同視點 | 人工比對視角、鏡位、遮擋與尺度，確認後設定sameViewGroup；確認前不啟用滑桿疊圖 |
| 2026即時營運與開放資訊 | 官方記錄載2022年6月營運者變更；不代表2026當日情形 | 向竹山鎮公所、管理單位或實地確認，不把舊報導營業時間作現況 |
| 所有木構件原件比例 | 無構件調查、修復圖說與材料檢驗 | 取得修復報告與構件清冊，仍不能僅憑色澤判斷年代 |
| 精確入口點與無障礙路線 | 官方登錄經緯度已核實，入口與路線未測繪 | 實地確認；網站點位僅作景點定位，不作導航安全保證 |
| 真實居民訪談 | 無經同意取得的口述訪談 | 與受訪者確認同意、可公開內容及引用方式；目前人物與台詞皆為虛構教學角色 |

## Word 教材素材檢查

已完整讀取《竹山菸草站_Wildcard踏查遊戲.docx》。內嵌4個PNG為史料來源QR Code，文件也明載未嵌入照片原檔。不能從QR Code存在推定已取得照片再利用權。

## 後續替換流程

1. 取得自有或可再利用影像，保存授權依據；不得只複製網頁截圖或熱連結圖片。
2. 將檔案存入 public/assets/zhushan-tobacco/，採穩定ASCII檔名。
3. 更新site.assets與manifest：path、alt、kind、date／datePrecision、sourceId、credit、license、permissionStatus、verified、sameViewGroup；來源加入sources.json。
4. 將相關scene.assetId、照片檢視與成果手冊顯示指向新素材；保留明確年代、作者、來源及修改說明。
5. 依不同圖片重新定位0–1熱點；觀察圖與局部檢視須吻合，不能沿用錯誤熱點。
6. 測試圖片失敗時的明示佔位、鍵盤／觸控、放大、標註與列印。若確認為同角度，才增加疊圖功能及驗證。

照片使用CC BY-SA4.0時，保留[授權連結](https://creativecommons.org/licenses/by-sa/4.0/)、作者、來源與修改註記；改作影像需相同方式分享。程式與原創示意插畫的MIT授權不涵蓋第三方照片。

## 視覺更新：ImageGen探索插畫

`explorer-watercolor.webp` 為2026-12-03以OpenAI ImageGen生成的水彩情境插畫，使用於首頁、場域介紹與任務地圖。建築、人物、街景均為教學想像，頁面明示「AI情境插畫・非史料或實景」，不作為觀察關卡的照片或任何歷史證據。原始PNG保留於執行環境generated_images；網站採WebP編碼以降低下載量。所有五張2020真實照片與原授權標示均保留。
