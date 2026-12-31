# 來點 (LineDine) — Cloudflare Workers + D1 版本

這是一個獨立的新專案（完全不影響原本的 `my-shop`），採用 **Cloudflare Workers + D1 (SQLite)**，無需資料庫常駐連線，設定與菜單皆直接存於 D1 資料庫中。

## 1. 本機啟動測試
```bash
npm run dev
```
（目前測試伺服器已啟動於 `http://127.0.0.1:18787`）
- **顧客點餐頁**：`/`（支援桌號參數 `?table=A1`）
- **店家接單與設定後台**：`/admin`

## 2. 部署到 `workers.dev` 步驟
1. 登入 Cloudflare（首次執行）：
   ```bash
   npx wrangler login
   ```
2. 建立遠端 D1 資料庫：
   ```bash
   npx wrangler d1 create line-ding-db
   ```
   把指令輸出的 `database_id` 貼回 `wrangler.toml` 裡的 `database_id`。
3. 部署上線：
   ```bash
   npm run deploy
   ```
   *(資料表與預設菜單會在第一次收到請求時自動建立，或可用 `npm run db:init:remote` 預先建立。)*
