# ❄️ ColdPulse HK · 香港降溫預報・冷鋒追蹤

> 冷鋒幾時到、跌幾多度、邊區最凍、出門點着 —— 一頁睇齊。

**Live:** https://coldpulse-hk.vercel.app

ColdPulse HK 係一個香港天文台開放數據驅動嘅降溫儀表板：由 9 日預報自動搵出冷鋒抵港日、計好降溫幅度同倒數，
再把全港 27 個氣象站嘅實時氣溫、風寒體感同洋蔥式穿衣建議排成一個暗色冰川風格嘅版面。

![ColdPulse HK desktop](docs/screenshot-desktop.png)

## 功能

| 功能 | 說明 |
| --- | --- |
| **冷鋒抵港倒數** | 讀天文台 `generalSituation` 解析「冷鋒會在星期六橫過華南沿岸」，無提及時改用氣溫斷崖推算，顯示日／時／分倒數同嚴重程度分數（0–100） |
| **9 日氣溫斷崖** | 自製 SVG 雙線圖（日間最高／晚間最低），虛線標示冷鋒日，可拖動或點擊睇每日詳情，撳日期卡同步選中 |
| **分區實時溫差** | 27 個天文台氣象站即時讀數，覆蓋全港 18 區；顯示與天文台總部嘅溫差、體感、冷極三強，可按地區篩選同排序 |
| **我嘅地區（收藏站）** | 撳星標記自己嗰區嘅氣象站，置頂卡顯示即時氣溫、體感、與天文台總部溫差同全港凍排名；選擇存喺瀏覽器 `localStorage`，下次開自動顯示，唔會上傳 |
| **體感風寒計算機** | 拉動氣溫同風速即時計 JAG/TI 風寒指數（低溫）或 Rothfusz 酷熱指數（高溫），預設帶入冷鋒日情境 |
| **洋蔥式穿衣指南** | 依預計最低溫同預報風力分 7 級，列出底層／中層／外層／配件四層建議，標明邊件「必帶」 |
| **長者／小童穿衣模式** | 穿衣對象可揀成人／長者／小童：長者保暖門檻下調 3°C、小童下調 2°C（大約多一層），配件（頸巾／帽）變必帶，畫面會標明等效體感；22°C 以上唔下調門檻，改加強防曬補水，唔會弱化酷熱提示。選擇存 `localStorage`；屬一般穿衣參考，唔代替醫護建議 |
| **天氣警告** | 直接顯示 `warnsum` 警告（寒冷、季候風、霜凍等），無警告時照實講，並提示 12°C 寒冷警告門檻 |
| **四季自動模式** | 全週 30°C+ 自動轉「酷熱模式」（暖色 accent、酷熱預警），冬季則以冷鋒為主軸 |
| **優雅降級** | API 任何一個端點失敗都會用內置快照補上，並標示「快取數據」，唔會白屏 |

## 資料來源

全部來自香港天文台開放數據 API（`data.weather.gov.hk`），繁體中文：

| 用途 | 端點 |
| --- | --- |
| 9 日天氣預報 | `?dataType=fnd&lang=tc` |
| 實時氣溫・濕度・紫外線 | `?dataType=rhrread&lang=tc` |
| 天氣警告摘要 | `?dataType=warnsum&lang=tc` |

- 伺服器端每 5 分鐘 revalidate，客戶端每 5 分鐘同分頁重新可見時刷新。
- **風寒指數說明**：`rhrread` 唔提供逐站實時風速，所以體感以「天文台當日預報風力（蒲福氏風級）」換算風速估算，屬參考值。
- 本項目非官方，資料以香港天文台公布為準。

## 技術

- Next.js 15 App Router · TypeScript · Tailwind CSS
- Lucide React 圖標；圖表係手寫 SVG（無 Recharts，首屏 JS 約 118 kB）
- API Route + ISR（`s-maxage=300`, `stale-while-revalidate=1800`）
- Vercel Function Region：`hkg1`（香港）
- Vitest 單元測試 31 個 · Playwright E2E 6 個 × 3 種視窗（1440×900 / 980×1400 / 390×844）

## 本機執行

```bash
npm install
npm run dev        # http://localhost:3000
npm test           # Vitest 單元測試
npm run test:e2e   # Playwright（需先 npm run build）
npm run build
```

## 專案結構

```
src/
  app/
    api/coldpulse/route.ts   # 天文台三端點整合，失敗時回快取
    page.tsx                 # 伺服器渲染 + ISR
    globals.css              # 冰川玻璃主題、動效、響應式
  components/
    ColdPulseApp.tsx         # 版面、時鐘、刷新、scroll spy
    Hero.tsx                 # 即時氣溫 + 冷鋒倒數
    ColdSurgeCurve.tsx       # 9 日斷崖圖 + 每日詳情
    DayStrip.tsx             # 9 日卡
    DistrictGrid.tsx         # 27 站分區溫差 + 我嘅地區星標（localStorage）
    ChillCalculator.tsx      # 風寒／酷熱計算機
    OutfitGuide.tsx          # 穿衣指南 + 成人／長者／小童模式
    Warnings.tsx             # 警告與官方概況
  lib/
    coldpulse.ts             # 解析、冷鋒偵測、體感數學、穿衣分級（含長者／小童門檻）
    preferences.ts           # localStorage 偏好（收藏站、穿衣對象），讀寫皆驗證
    chart.ts                 # SVG 幾何（Catmull-Rom 平滑曲線）
    feed.ts                  # 抓取、快取、降級
    fixtures/                # 內置真實快照（2026-12-14 09:02）
tests/                       # Vitest
e2e/                         # Playwright
```

## License

MIT © Jacky
