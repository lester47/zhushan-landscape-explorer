# 資料清冊

## 輸入文件

- 網站開發規格書V1.0：完整讀取，定義六關機制、計分、存檔、成果與驗收。
- 教師Wildcard踏查遊戲.docx：完整讀取正文及表格；四個內嵌QR Code，不含照片原檔。與網站規格的答案一致。

## 場域資料

`src/data/sites/zhushan-tobacco.json`：siteId、title、address、verifiedCoordinates（緯度／經度）、coordinateSourceId、version、levels、scenes、assets、sources。精確登錄座標已由國家文化資產網JSON核對。

每個scene有name、assetId、hotspots（name與0–1正規化x/y）、hint、sourceIds。原創SVG仍為互動示意基礎，並保留真實照片獨立素材記錄。

## 素材與來源

- 1個原創SVG場景記錄。
- 5張合法本機2020年照片：Pbdragonwang 1張、Kai3952 4張，均CC BY-SA4.0。
- 來源清單：文化資產網、南投縣資料集、蔡柏儀2013論文、小日子2020文章、鏡週刊2021文章、教育部走讀、拉拉2021文章、數位典藏目錄與Commons各檔案頁。
- 素材manifest保留kind、date、datePrecision、sourceId、credit、license、permissionStatus、verified與sameViewGroup。

## 本機學習紀錄

Game版本1，localStorage key `zhushan-explorer-v1`。儲存匿名nickname、sound、六筆results（firstScore與bestScore）與六筆drafts。drafts包括定位、景觀類型、年代卡順序、已觀察熱點、場景、訪談問題及角色、分類、觀察／推論／證據、理由、文字筆記、設施位置／類型與提案。

不含帳號、真實姓名、攝影機影像、位置追蹤或遠端班級資料。網站地圖會向OSM圖磚服務請求資料，其他進度不需後端。

## 權利與品質狀態

修復前及室內照片未獲授權；仍以示意及來源連結呈現。論文出版年不是照片拍攝年。即時營運、木料原件比例、同角度照片組待查。詳見ASSET_STATUS.md。
