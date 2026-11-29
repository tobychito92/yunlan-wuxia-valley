# 雲嵐江湖｜升級進度

M0 / M1 候選版。基準 `27cfd1d473cbb635dc0db9b9d78fb9ed6b987bf0`。公開入口 [雲嵐江湖](https://tobychito92.github.io/yunlan-wuxia-valley/)。

| 卡 | 交付 | 驗收 |
|---|---|---|
| 30 存檔 | 舊 v1/v2 遷移、3 個獨立存檔、判決前另存、存檔碼、最近副本 | PASS：舊檔裝備和點數、空槽轉入、錯碼、寫入配額、損壞單槽回復 |
| 29 操作 | 多指移動加動作、取消／轉向清理、放大按鈕、減少鏡頭晃動 | PASS：Chrome 模擬多指及橫向版面。iPhone Safari 和 Android Chrome 實機 NOT TESTED |
| 31 效能 | 流暢模式簡化地形及水面渲染、粒子有上限、降低反射更新率、畫面外敵影剔除、HUD 降低更新頻率 | PASS：Chrome SwiftShader WebGL2 開場。實機 P95 ≤33.3 ms 及實機 20 分鐘混合路線 NOT TESTED |
| 27 戰鬥 | 兩輕接重破架、精準格擋接反斬武技、側閃接突刺，陸衡兩階段切磋與即時重試 | PASS：真實遊戲函數及鍵盤事件跑過三條連技、格擋打法及側閃打法各自打贏兩階段、重試、舊檔 |
| 10 非戰鬥 | 跟腳夫與驗藥查帳，兩條路可全程零擊殺 | PASS：靠太近會被發現及重試；錯樣本可更正；兩條路證據和目標正確 |
| 9 後果 | 查封後醫館補藥、保護線人後開暗渡 | PASS：兩個判決離城重載與獎勵；暗渡可來回、首渡只領一次 |
| 7 主線 | 茶樓傳聞、雙查證、判決及回城後續；兼容前一版口供與判決 | PASS：四個查證／判決組合、舊回龍橋兩條路、護送及承天宮終章 |
| 28 新手引導 | 起步、客棧、橋頭提示及紅楓操作說明，可關閉或重播 | PASS：正常入口、提示選項保存。首次玩家十分鐘觀察 NOT TESTED |

## 重跑驗收

- `node qa/regression.cjs index.html` 檢查任務、戰鬥、兩代存檔及輸入。此測試以 WebGL stub 執行真實遊戲邏輯。
- `YUNLAN_CHROME=/absolute/path/to/chrome-headless-shell node qa/browser.cjs index.html` 檢查落地頁、WebGL2 開場、模擬觸控和畫質選項。SwiftShader 幀時間只供比較當次本機測試，與手機 GPU 門檻分開記錄。
- 下一次實機驗收由舊檔入谷，跑聽雨茶樓、西市貨路、紅楓混戰、開合背包及回城，記錄機型、瀏覽器與高低畫質第 95 百分位幀時間。重複跑至少 20 分鐘檢查資源累積與頁面穩定性。首次玩家另外觀察可否十分鐘內自行揀回龍橋路線。
- 下一項內容工作按 Master Plan M2 第 1 卡開始。以現有滄瀾市集、回龍山路與暗渡作三區基準，量度三區嘅玩家行為和效果，再改最重複嘅一區。

[Master Plan](https://chatgpt.com/library?file_id=libfile_92f1eecd08e8819184ec07e6ef017189&account_id=personal)
