function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function renderAdminLoginPage(settings) {
    const storeName = escapeHtml(settings.store_name || '來點後台');
    return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${storeName} - 後台登入</title>
    <style>
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Microsoft JhengHei", sans-serif; }
        body { background: #0f172a; color: #0f172a; min-height: 100vh; display: flex; align-items: center; justify-content: center; padding: 1.5rem; }
        .login-card { background: #fff; width: 100%; max-width: 400px; border-radius: 20px; padding: 2rem; box-shadow: 0 20px 50px rgba(0,0,0,0.3); }
        h2 { font-size: 1.4rem; margin-bottom: 0.4rem; }
        p { font-size: 0.9rem; color: #64748b; margin-bottom: 1.5rem; }
        input { width: 100%; padding: 0.8rem 1rem; border: 1.5px solid #cbd5e1; border-radius: 10px; font-size: 1rem; margin-bottom: 1rem; }
        button { width: 100%; padding: 0.85rem; border: none; border-radius: 10px; background: #06C755; color: #fff; font-size: 1rem; font-weight: 800; cursor: pointer; }
        .err { color: #ef4444; font-size: 0.88rem; margin-bottom: 0.8rem; display: none; }
    </style>
</head>
<body>
    <div class="login-card">
        <h2>🔐 ${storeName}</h2>
        <p>請輸入管理員密碼以進入接單與設定後台</p>
        <form id="login-form">
            <input id="admin-pwd" type="password" placeholder="請輸入後台密碼" required autofocus>
            <div id="login-err" class="err"></div>
            <button type="submit">登入後台</button>
        </form>
        <div style="text-align:center; margin-top:1.25rem;">
            <a href="/" style="font-size:0.85rem; color:#64748b; text-decoration:none;">← 返回顧客點餐頁</a>
        </div>
    </div>
    <script>
        document.getElementById('login-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const errEl = document.getElementById('login-err');
            errEl.style.display = 'none';
            const password = document.getElementById('admin-pwd').value;
            const res = await fetch('/api/admin/login', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ password })
            });
            const data = await res.json();
            if (!data.ok) {
                errEl.textContent = data.error || '密碼錯誤';
                errEl.style.display = 'block';
                return;
            }
            location.reload();
        });
    </script>
</body>
</html>`;
}

export function renderAdminPage(settings) {
    const storeName = escapeHtml(settings.store_name || '來點後台');
    const announcement = escapeHtml(settings.announcement || '');
    const isOpen = settings.is_open !== 'false';
    const liffId = escapeHtml(settings.liff_id || '');
    const lineNotifyEnabled = settings.line_notify_enabled !== 'false';
    const hasToken = !!settings.line_channel_token;
    const shopLat = escapeHtml(settings.shop_lat || '25.0658841');
    const shopLng = escapeHtml(settings.shop_lng || '121.4581752');
    const deliveryRadius = escapeHtml(settings.delivery_radius || '3000');
    const checkinRadius = escapeHtml(settings.checkin_radius || '200');
    const linePayId = escapeHtml(settings.linepay_channel_id || '');
    const hasLinePaySecret = !!settings.linepay_channel_secret;
    const linePaySandbox = settings.linepay_sandbox !== 'false';
    const aiReplyEnabled = settings.ai_reply_enabled === 'true';
    const hasGeminiKey = !!settings.gemini_api_key;
    const aiKeywords = escapeHtml(settings.ai_keywords ?? '菜單,點餐,價格,多少錢,營業,幾點,公休,地址,哪裡,電話,外送,還有嗎,賣完,售完,揪團,集點,抽獎,優惠,查單');
    const aiCustomRules = escapeHtml(settings.ai_custom_rules ?? '只回答營業時間、地址電話、菜單價格、售完狀態、外送範圍與點餐連結；若遇改單、客訴或無法回答的問題，請回傳 [NO_REPLY]。');
    const busyEnabled = settings.busy_mode_enabled === 'true';
    const busyStart = escapeHtml(settings.busy_start_time || '11:30');
    const busyEnd = escapeHtml(settings.busy_end_time || '12:30');
    const busyMsg = escapeHtml(settings.busy_reply_message || '您好！目前正值尖峰忙碌時段，店內人手較忙無法即時看訊息，預計 12:30 後店內有空檔時再為您回覆訊息，感謝您的體諒！');

    return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${storeName} - 接單與設定後台</title>
    <script src="https://cdn.jsdelivr.net/npm/sortablejs@1.15.6/Sortable.min.js"></script>
    <style>
        :root { --primary: #06C755; --dark: #0f172a; --muted: #64748b; --bg: #f1f5f9; }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Microsoft JhengHei", sans-serif; }
        body { background: var(--bg); color: var(--dark); }
        header { background: var(--dark); color: #fff; padding: 1rem 1.5rem; display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 0.75rem; }
        .tabs { display: flex; gap: 0.5rem; background: #fff; padding: 0.75rem 1.5rem; border-bottom: 1px solid #cbd5e1; }
        .tab-btn { padding: 0.5rem 1rem; border-radius: 8px; border: none; background: #e2e8f0; font-weight: 700; cursor: pointer; }
        .tab-btn.active { background: var(--primary); color: #fff; }
        .container { max-width: 960px; margin: 1.25rem auto; padding: 0 1rem; }
        .card { background: #fff; border-radius: 14px; padding: 1.25rem; margin-bottom: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
        .btn { padding: 0.5rem 0.9rem; border-radius: 8px; border: none; font-weight: 700; cursor: pointer; font-size: 0.88rem; }
        .btn-green { background: var(--primary); color: #fff; }
        .btn-blue { background: #3b82f6; color: #fff; }
        .btn-red { background: #ef4444; color: #fff; }
        .btn-outline { background: #fff; border: 1px solid #cbd5e1; color: var(--dark); }
        .tag { font-size: 0.78rem; padding: 0.2rem 0.6rem; border-radius: 99px; font-weight: 700; }
        .tag-pending { background: #fef3c7; color: #92400e; }
        .tag-preparing { background: #dbeafe; color: #1e40af; }
        .tag-completed { background: #dcfce7; color: #166534; }
        .tag-cancelled { background: #fee2e2; color: #991b1b; }
        .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 0.85rem; margin-bottom: 1rem; }
        .kpi-box { background: #fff; border-radius: 14px; padding: 1rem 1.2rem; box-shadow: 0 1px 3px rgba(0,0,0,0.06); }
        .kpi-label { font-size: 0.82rem; color: var(--muted); font-weight: 700; }
        .kpi-val { font-size: 1.55rem; font-weight: 900; margin-top: 0.25rem; }
        .field { margin-bottom: 0.9rem; }
        .field label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.3rem; }
        .field input, .field select { width: 100%; padding: 0.6rem; border: 1px solid #cbd5e1; border-radius: 8px; }
    </style>
</head>
<body>
    <header>
        <div>
            <strong style="font-size:1.15rem;">${storeName}｜接單後台</strong>
        </div>
        <div style="display:flex; gap:0.5rem; align-items:center; flex-wrap:wrap;">
            <button id="sound-btn" class="btn btn-outline" onclick="unlockSound()">🔔 啟用提示音</button>
            <button id="usb-btn" class="btn btn-outline" onclick="toggleUSB()">🔌 平板 USB：未連接</button>
            <a href="/" class="btn btn-green" style="text-decoration:none;">查看點餐頁</a>
            <button class="btn btn-red" onclick="logoutAdmin()">登出</button>
        </div>
    </header>

    <div class="tabs" style="flex-wrap:wrap;">
        <button class="tab-btn active" onclick="showTab('orders', this)">📋 即時訂單</button>
        <button class="tab-btn" onclick="showTab('pos', this)">🖥️ 現場 POS</button>
        <button class="tab-btn" onclick="showTab('history', this)">📊 歷史訂單與營收</button>
        <button class="tab-btn" onclick="showTab('menu', this)">🍱 菜單與庫存</button>
        <button class="tab-btn" onclick="showTab('lottery', this)">🎁 集點與抽獎</button>
        <button class="tab-btn" onclick="showTab('attendance', this)">🕒 員工考勤</button>
        <button class="tab-btn" onclick="showTab('settings', this)">⚙️ 商店設定</button>
    </div>

    <div class="container">
        <div id="sound-banner" style="background:#fef3c7; border:1px solid #f59e0b; color:#92400e; padding:0.75rem 1rem; border-radius:12px; margin-bottom:1rem; display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
            <span>🔔 <strong>提醒：</strong>瀏覽器預設靜音，請點擊右側按鈕以解鎖新訂單自動響鈴！</span>
            <button class="btn btn-green" onclick="unlockSound()">立即啟用提示音</button>
        </div>
        <div id="tab-orders"></div>

        <div id="tab-pos" style="display:none;">
            <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(290px, 1fr)); gap:1rem; align-items:start;">
                <div class="card">
                    <h3 style="margin-bottom:0.75rem;">點選現場餐點</h3>
                    <div id="pos-menu-grid" style="display:grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap:0.6rem;"></div>
                </div>
                <div class="card">
                    <h3 style="margin-bottom:0.75rem;">🧾 現場結帳單</h3>
                    <div id="pos-cart-list" style="margin-bottom:0.75rem; min-height:60px;"></div>
                    <div style="display:flex; justify-content:space-between; font-size:1.2rem; font-weight:800; padding:0.6rem 0; border-top:2px dashed #e2e8f0;">
                        <span>應收總計</span>
                        <span style="color:var(--primary);">$<span id="pos-total">0</span></span>
                    </div>
                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.5rem; margin:0.6rem 0;">
                        <select id="pos-method" style="padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px;">
                            <option value="pickup">現場外帶</option>
                            <option value="dine_in">現場內用</option>
                        </select>
                        <input id="pos-table" placeholder="桌號 (選填)" style="padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px;">
                    </div>
                    <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.5rem; margin-bottom:0.75rem; align-items:center;">
                        <input id="pos-cash" type="number" placeholder="實收現金" oninput="updatePosChange()" style="padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px;">
                        <div style="font-weight:700; text-align:right;">找零：<span id="pos-change" style="color:#ea580c;">$0</span></div>
                    </div>
                    <div style="display:flex; gap:0.5rem;">
                        <button class="btn btn-outline" onclick="clearPosCart()">清空</button>
                        <button class="btn btn-green" style="flex:1;" onclick="submitPosOrder()">✅ 結帳並送單</button>
                    </div>
                </div>
            </div>
        </div>

        <div id="tab-history" style="display:none;">
            <div class="kpi-grid">
                <div class="kpi-box"><div class="kpi-label">今日營業額</div><div class="kpi-val" style="color:#06C755;" id="kpi-today-rev">$0</div></div>
                <div class="kpi-box"><div class="kpi-label">今日有效訂單</div><div class="kpi-val" id="kpi-today-cnt">0 單</div></div>
                <div class="kpi-box"><div class="kpi-label">本月營業額</div><div class="kpi-val" style="color:#3b82f6;" id="kpi-month-rev">$0</div></div>
                <div class="kpi-box"><div class="kpi-label">本月有效訂單</div><div class="kpi-val" id="kpi-month-cnt">0 單</div></div>
            </div>

            <div class="card">
                <h3 style="margin-bottom:0.65rem;">🔥 本月熱銷排行 Top 5</h3>
                <div id="top-items-box" style="display:flex; gap:0.6rem; flex-wrap:wrap; font-size:0.9rem;"></div>
            </div>

            <div class="card">
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:end;">
                    <div>
                        <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:0.2rem;">開始日期</label>
                        <input id="h-start" type="date" style="padding:0.45rem; border:1px solid #cbd5e1; border-radius:8px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:0.2rem;">結束日期</label>
                        <input id="h-end" type="date" style="padding:0.45rem; border:1px solid #cbd5e1; border-radius:8px;">
                    </div>
                    <div>
                        <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:0.2rem;">狀態</label>
                        <select id="h-status" style="padding:0.45rem; border:1px solid #cbd5e1; border-radius:8px;">
                            <option value="all">全部狀態</option>
                            <option value="pending">待製作</option>
                            <option value="preparing">製作中</option>
                            <option value="completed">已完成</option>
                            <option value="cancelled">已取消</option>
                        </select>
                    </div>
                    <div style="flex:1; min-width:150px;">
                        <label style="display:block; font-size:0.78rem; font-weight:700; margin-bottom:0.2rem;">搜尋單號 / 姓名 / 電話</label>
                        <input id="h-query" placeholder="關鍵字..." style="width:100%; padding:0.48rem; border:1px solid #cbd5e1; border-radius:8px;">
                    </div>
                    <button class="btn btn-green" onclick="loadHistory()">🔍 查詢</button>
                    <button class="btn btn-outline" onclick="exportHistoryCSV()">📥 匯出 CSV</button>
                </div>
            </div>

            <div id="history-list"></div>
        </div>

        <div id="tab-menu" style="display:none;">
            <div class="card">
                <h3 id="menu-form-title" style="margin-bottom:0.75rem;">新增品項</h3>
                <input type="hidden" id="edit-id">
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap:0.5rem; margin-bottom:0.5rem;">
                    <input id="new-name" placeholder="品項名稱 *" style="padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <input id="new-cat" placeholder="分類" value="主食" style="padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <input id="new-price" type="number" placeholder="價格 *" style="padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <input id="new-stock" type="number" placeholder="每日庫存 (-1=不限)" value="-1" style="padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                </div>
                <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.5rem; margin-bottom:0.5rem;">
                    <input id="new-image" placeholder="圖片網址 (選填)" style="padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <input id="new-desc" placeholder="餐點描述 (選填)" style="padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                </div>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap; align-items:center;">
                    <input id="new-options" placeholder="客製化選項 (選填，例：口味:正常,少油,不加蔥油 | 加料:加滷蛋+15)" style="flex:1; min-width:240px; padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <button class="btn btn-green" id="menu-save-btn" onclick="saveMenuItem()">+ 新增品項</button>
                    <button class="btn btn-outline" id="menu-cancel-btn" style="display:none;" onclick="resetMenuForm()">取消編輯</button>
                </div>
            </div>
            <div id="menu-list"></div>
        </div>

        <div id="tab-lottery" style="display:none;">
            <div class="card">
                <h3 style="margin-bottom:0.75rem;">🎟️ 優惠碼管理</h3>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap; margin-bottom:0.75rem;">
                    <input id="p-code" placeholder="優惠碼 (如 OPEN50)" style="padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px; text-transform:uppercase;">
                    <select id="p-type" style="padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px;">
                        <option value="fixed">折抵金額 ($)</option>
                        <option value="percent">折扣比例 (%)</option>
                    </select>
                    <input id="p-val" type="number" placeholder="數值 (如 50 或 10)" style="width:140px; padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <input id="p-min" type="number" placeholder="低消門檻" value="0" style="width:110px; padding:0.5rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <button class="btn btn-green" onclick="addPromoCode()">+ 新增優惠碼</button>
                </div>
                <div id="promo-list"></div>
            </div>
            <div class="card">
                <h3 style="margin-bottom:0.75rem;">🎉 本月幸運抽獎開獎 (<span id="lot-month"></span>)</h3>
                <p style="font-size:0.9rem; color:var(--muted); margin-bottom:0.85rem;">本月已發放抽獎券總數：<strong id="lot-total">0</strong> 張</p>
                <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                    <input id="lot-prize" placeholder="獎品名稱 (例如：免費招牌雞肉飯乙份)" style="flex:2; min-width:200px; padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <input id="lot-count" type="number" value="1" min="1" placeholder="名額" style="width:90px; padding:0.55rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <button class="btn btn-green" onclick="drawLottery()">🎲 立即抽獎</button>
                </div>
            </div>
            <div class="card">
                <h3 style="margin-bottom:0.75rem;">🏆 中獎名單與核銷</h3>
                <div id="lot-winners"></div>
            </div>
        </div>

        <div id="tab-attendance" style="display:none;">
            <div class="card">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
                    <h3>🕒 員工 GPS 打卡紀錄</h3>
                    <div style="display:flex; gap:0.5rem;">
                        <a href="/checkin" target="_blank" class="btn btn-outline" style="text-decoration:none;">開啟員工打卡頁 ↗</a>
                        <button class="btn btn-green" onclick="loadAttendanceAdmin()">🔄 重新整理</button>
                    </div>
                </div>
                <div id="attendance-list"></div>
            </div>
        </div>

        <div id="tab-settings" style="display:none;">
            <div class="card">
                <h3 style="margin-bottom:1rem;">商店設定</h3>
                <div class="field">
                    <label>店名</label>
                    <input id="set-store-name" value="${storeName}">
                </div>
                <div class="field">
                    <label>置頂公告</label>
                    <input id="set-announcement" value="${announcement}">
                </div>
                <div class="field">
                    <label>營業狀態</label>
                    <select id="set-is-open">
                        <option value="true" ${isOpen ? 'selected' : ''}>營業中（開放點餐）</option>
                        <option value="false" ${!isOpen ? 'selected' : ''}>休息中（暫停接單）</option>
                    </select>
                </div>
                <hr style="margin:1.25rem 0; border:none; border-top:1px solid #e2e8f0;">
                <h4 style="margin-bottom:0.75rem;">💬 LINE LIFF 與自動推播設定</h4>
                <div class="field">
                    <label>LINE LIFF ID（點餐用）</label>
                    <input id="set-liff-id" value="${liffId}" placeholder="例如：200xxxxxxx-xxxxxxxx">
                </div>
                <div class="field">
                    <label>LINE Channel Access Token（填一次即可，已設定會顯示為 ******）</label>
                    <input id="set-line-token" type="password" value="${hasToken ? '******' : ''}" placeholder="貼上 Messaging API Channel Access Token">
                </div>
                <div class="field">
                    <label>LINE 下單 / 叫號自動推播</label>
                    <select id="set-line-notify">
                        <option value="true" ${lineNotifyEnabled ? 'selected' : ''}>開啟</option>
                        <option value="false" ${!lineNotifyEnabled ? 'selected' : ''}>關閉</option>
                    </select>
                </div>
                <hr style="margin:1.25rem 0; border:none; border-top:1px solid #e2e8f0;">
                <h4 style="margin-bottom:0.75rem;">📍 外送距離判定設定 (OpenStreetMap)</h4>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:0.6rem;">
                    <div class="field">
                        <label>店家緯度 (Lat)</label>
                        <input id="set-shop-lat" value="${shopLat}">
                    </div>
                    <div class="field">
                        <label>店家經度 (Lng)</label>
                        <input id="set-shop-lng" value="${shopLng}">
                    </div>
                    <div class="field">
                        <label>最大外送半徑 (公尺)</label>
                        <input id="set-delivery-radius" type="number" value="${deliveryRadius}">
                    </div>
                    <div class="field">
                        <label>員工打卡允許半徑 (公尺)</label>
                        <input id="set-checkin-radius" type="number" value="${checkinRadius}">
                    </div>
                </div>
                <hr style="margin:1.25rem 0; border:none; border-top:1px solid #e2e8f0;">
                <h4 style="margin-bottom:0.75rem;">💳 LINE Pay 線上付款設定</h4>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap:0.6rem;">
                    <div class="field">
                        <label>LINE Pay Channel ID</label>
                        <input id="set-lp-id" value="${linePayId}" placeholder="選填，填入後結帳頁會顯示 LINE Pay">
                    </div>
                    <div class="field">
                        <label>LINE Pay Channel Secret</label>
                        <input id="set-lp-secret" type="password" value="${hasLinePaySecret ? '******' : ''}" placeholder="貼上 Channel Secret">
                    </div>
                    <div class="field">
                        <label>LINE Pay 環境</label>
                        <select id="set-lp-sandbox">
                            <option value="true" ${linePaySandbox ? 'selected' : ''}>Sandbox 測試環境</option>
                            <option value="false" ${!linePaySandbox ? 'selected' : ''}>正式營運環境</option>
                        </select>
                    </div>
                </div>
                <hr style="margin:1.25rem 0; border:none; border-top:1px solid #e2e8f0;">
                <h4 style="margin-bottom:0.75rem;">🤖 AI 智能客服設定 (Gemini)</h4>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(200px, 1fr)); gap:0.6rem;">
                    <div class="field">
                        <label>AI 自動回覆客人訊息</label>
                        <select id="set-ai-enabled">
                            <option value="false" ${!aiReplyEnabled ? 'selected' : ''}>關閉（由真人回覆）</option>
                            <option value="true" ${aiReplyEnabled ? 'selected' : ''}>開啟（由 Gemini 依菜單與公告自動回覆）</option>
                        </select>
                    </div>
                    <div class="field">
                        <label>Gemini API Key（填一次即可，已設定會顯示為 ******）</label>
                        <input id="set-gemini-key" type="password" value="${hasGeminiKey ? '******' : ''}" placeholder="貼上 AIza... 開頭的 Gemini API Key">
                    </div>
                </div>
                <div class="field">
                    <label>觸發 AI 回覆的關鍵字（用逗號分隔；沒提到這些字就不回覆，留空代表全句皆回）</label>
                    <input id="set-ai-keywords" value="${aiKeywords}" placeholder="菜單,點餐,價格,營業,幾點,地址,外送...">
                </div>
                <div class="field">
                    <label>AI 自訂回覆規則與補充說明（可寫店內 Q&A 或限制條件）</label>
                    <textarea id="set-ai-rules" rows="3" style="width:100%; padding:0.6rem; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">${aiCustomRules}</textarea>
                </div>
                <hr style="margin:1.25rem 0; border:none; border-top:1px solid #e2e8f0;">
                <h4 style="margin-bottom:0.75rem;">⏰ 尖峰忙碌時段自動回覆（優先於 AI，命中時段直接回固定公告）</h4>
                <div style="display:grid; grid-template-columns: repeat(auto-fit, minmax(160px, 1fr)); gap:0.6rem;">
                    <div class="field">
                        <label>忙碌時段自動回覆</label>
                        <select id="set-busy-enabled">
                            <option value="false" ${!busyEnabled ? 'selected' : ''}>關閉</option>
                            <option value="true" ${busyEnabled ? 'selected' : ''}>開啟</option>
                        </select>
                    </div>
                    <div class="field">
                        <label>開始時間 (24小時制)</label>
                        <input id="set-busy-start" type="time" value="${busyStart}">
                    </div>
                    <div class="field">
                        <label>結束時間 (24小時制)</label>
                        <input id="set-busy-end" type="time" value="${busyEnd}">
                    </div>
                </div>
                <div class="field">
                    <label>忙碌時段回覆訊息</label>
                    <textarea id="set-busy-msg" rows="2" style="width:100%; padding:0.6rem; border:1px solid #cbd5e1; border-radius:8px; font-family:inherit;">${busyMsg}</textarea>
                </div>
                <hr style="margin:1.25rem 0; border:none; border-top:1px solid #e2e8f0;">
                <div class="field">
                    <label>修改管理員登入密碼（不修改請留空）</label>
                    <input id="set-admin-pwd" type="password" placeholder="輸入新密碼後儲存">
                </div>
                <button class="btn btn-green" onclick="saveSettings()">儲存設定</button>
            </div>
        </div>
    </div>

    <script>
        let lastOrderCount = -1;
        let usbDevice = null;
        let usbOutEndpoint = 1;
        let cachedHistoryOrders = [];
        let cachedMenuItems = [];
        let posCart = [];

        function showTab(name, btn) {
            ['orders', 'pos', 'history', 'menu', 'lottery', 'attendance', 'settings'].forEach(t => {
                document.getElementById('tab-' + t).style.display = t === name ? 'block' : 'none';
            });
            document.querySelectorAll('.tab-btn').forEach(b => b.classList.remove('active'));
            btn.classList.add('active');
            if (name === 'menu') loadMenu();
            if (name === 'pos') loadPosMenu();
            if (name === 'history') loadHistory();
            if (name === 'lottery') loadLotteryAdmin();
            if (name === 'attendance') loadAttendanceAdmin();
        }

        let soundUnlocked = false;
        function unlockSound() {
            soundUnlocked = true;
            playBeep();
            const btn = document.getElementById('sound-btn');
            if (btn) btn.textContent = '🔔 提示音已啟用';
            const banner = document.getElementById('sound-banner');
            if (banner) banner.style.display = 'none';
        }

        async function logoutAdmin() {
            await fetch('/api/admin/logout', { method: 'POST' });
            location.reload();
        }

        function playBeep() {
            try {
                const ctx = new (window.AudioContext || window.webkitAudioContext)();
                const osc = ctx.createOscillator();
                osc.type = 'sine';
                osc.frequency.setValueAtTime(880, ctx.currentTime);
                osc.connect(ctx.destination);
                osc.start();
                osc.stop(ctx.currentTime + 0.25);
            } catch (e) {}
        }

        async function loadOrders() {
            const res = await fetch('/api/orders');
            const data = await res.json();
            if (!data.ok) return;
            const orders = data.orders || [];
            if (lastOrderCount !== -1 && orders.length > lastOrderCount) {
                playBeep();
                if (usbDevice && orders[0] && !orders[0].is_printed) {
                    printUSB(orders[0]);
                }
            }
            lastOrderCount = orders.length;

            const root = document.getElementById('tab-orders');
            if (orders.length === 0) {
                root.innerHTML = '<div class="card">目前還沒有訂單。</div>';
                return;
            }
            const methodMap = { pickup: '自取', delivery: '外送', dine_in: '內用' };
            const statusMap = { pending: '待製作', preparing: '製作中', completed: '已完成', cancelled: '已取消' };
            root.innerHTML = orders.map(o => {
                const itemsHtml = (o.items || []).map(i => \`<div>\${i.name} x \${i.qty} ($\${i.price * i.qty})</div>\`).join('');
                return \`<div class="card">
                    <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:0.6rem;">
                        <div>
                            <strong style="font-size:1.1rem;">\${o.order_number}</strong>
                            <span class="tag tag-\${o.status}">\${statusMap[o.status] || o.status}</span>
                            <span style="font-size:0.85rem; color:var(--muted); margin-left:0.4rem;">\${methodMap[o.dining_method] || o.dining_method} \${o.table_number ? '(' + o.table_number + '桌)' : ''}</span>
                        </div>
                        <strong style="font-size:1.15rem; color:var(--primary);">$\${o.total_amount}</strong>
                    </div>
                    <div style="font-size:0.9rem; margin-bottom:0.5rem;">
                        顧客：\${o.customer_name || '顧客'} \${o.customer_phone ? '｜ 電話：' + o.customer_phone : ''}
                        ｜ 取餐：\${o.pickup_time || '盡快'}
                        ｜ \${o.payment_method === 'LINEPay' ? 'LINE Pay (' + (o.payment_status === 'paid' ? '已付' : '未付') + ')' : '現金'}
                        \${o.promo_code ? '｜ 優惠碼：' + o.promo_code + ' (-$' + o.discount_amount + ')' : ''}
                        \${o.customer_address ? '<br>地址：' + o.customer_address : ''}
                        \${o.notes ? '<br>備註：' + o.notes : ''}
                    </div>
                    <div style="background:#f8fafc; padding:0.6rem; border-radius:8px; font-size:0.9rem; margin-bottom:0.75rem;">\${itemsHtml}</div>
                    <div style="display:flex; gap:0.5rem; flex-wrap:wrap;">
                        <button class="btn btn-blue" onclick="setOrderStatus('\${o.order_number}', 'preparing')">開始製作</button>
                        <button class="btn btn-green" onclick="setOrderStatus('\${o.order_number}', 'completed')">完成 / 叫號</button>
                        \${o.status !== 'cancelled' ? \`<button class="btn btn-red" onclick="cancelOrder('\${o.order_number}')">❌ 取消訂單</button>\` : ''}
                        <button class="btn btn-outline" onclick='printUSB(\${JSON.stringify(o)})'>\${o.is_printed ? '🖨️ 補印' : '🖨️ USB 列印'}</button>
                    </div>
                </div>\`;
            }).join('');
        }

        async function setOrderStatus(orderNo, status) {
            await fetch('/api/orders/' + encodeURIComponent(orderNo) + '/status', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ status })
            });
            loadOrders();
            if (document.getElementById('tab-history').style.display !== 'none') loadHistory();
        }

        async function cancelOrder(orderNo) {
            if (!confirm('確定要取消訂單 ' + orderNo + ' 嗎？（取消後不計入營業額）')) return;
            await setOrderStatus(orderNo, 'cancelled');
        }

        async function loadHistory() {
            const params = new URLSearchParams();
            const start = document.getElementById('h-start').value;
            const end = document.getElementById('h-end').value;
            const status = document.getElementById('h-status').value;
            const q = document.getElementById('h-query').value.trim();
            if (start) params.set('start', start);
            if (end) params.set('end', end);
            if (status) params.set('status', status);
            if (q) params.set('q', q);

            const res = await fetch('/api/orders/history?' + params.toString());
            const data = await res.json();
            if (!data.ok) return;

            const s = data.summary;
            document.getElementById('kpi-today-rev').textContent = '$' + s.todayRevenue.toLocaleString();
            document.getElementById('kpi-today-cnt').textContent = s.todayCount + ' 單';
            document.getElementById('kpi-month-rev').textContent = '$' + s.monthRevenue.toLocaleString();
            document.getElementById('kpi-month-cnt').textContent = s.monthCount + ' 單';

            const topBox = document.getElementById('top-items-box');
            topBox.innerHTML = s.topItems.length === 0
                ? '<span style="color:var(--muted);">本月尚無銷售資料</span>'
                : s.topItems.map((t, idx) => \`<div style="background:#f8fafc; border:1px solid #e2e8f0; padding:0.45rem 0.8rem; border-radius:10px;">
                    <strong>#\${idx + 1} \${t.name}</strong> · \${t.qty} 份 ($ \${t.revenue})
                </div>\`).join('');

            cachedHistoryOrders = data.orders || [];
            const methodMap = { pickup: '自取', delivery: '外送', dine_in: '內用' };
            const statusMap = { pending: '待製作', preparing: '製作中', completed: '已完成', cancelled: '已取消' };
            const listEl = document.getElementById('history-list');
            if (cachedHistoryOrders.length === 0) {
                listEl.innerHTML = '<div class="card">查無符合條件的訂單。</div>';
                return;
            }
            listEl.innerHTML = cachedHistoryOrders.map(o => {
                const itemsText = (o.items || []).map(i => \`\${i.name} x\${i.qty}\`).join('、');
                return \`<div class="card">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem;">
                        <div>
                            <strong>\${o.order_number}</strong>
                            <span class="tag tag-\${o.status}">\${statusMap[o.status] || o.status}</span>
                            <span style="font-size:0.82rem; color:var(--muted); margin-left:0.4rem;">\${o.tw_created_at || o.created_at}</span>
                        </div>
                        <strong style="font-size:1.1rem; color:\${o.status === 'cancelled' ? '#94a3b8' : 'var(--primary)'};">\${o.status === 'cancelled' ? '<s>$' + o.total_amount + '</s>' : '$' + o.total_amount}</strong>
                    </div>
                    <div style="font-size:0.88rem; margin-top:0.4rem; color:#334155;">
                        \${methodMap[o.dining_method] || o.dining_method} ｜ \${o.customer_name || '顧客'} \${o.customer_phone ? '(' + o.customer_phone + ')' : ''}
                        <div style="color:var(--muted); margin-top:0.2rem;">品項：\${itemsText}</div>
                    </div>
                    \${o.status !== 'cancelled' ? \`<div style="margin-top:0.6rem; display:flex; gap:0.5rem;">
                        <button class="btn btn-outline" onclick='printUSB(\${JSON.stringify(o)})'>🖨️ 補印</button>
                        <button class="btn btn-red" onclick="cancelOrder('\${o.order_number}')">作廢 / 取消</button>
                    </div>\` : ''}
                </div>\`;
            }).join('');
        }

        function exportHistoryCSV() {
            if (!cachedHistoryOrders.length) return alert('沒有可匯出的訂單');
            const header = ['單號', '下單時間(TW)', '方式', '顧客', '電話', '金額', '狀態', '品項'];
            const rows = cachedHistoryOrders.map(o => [
                o.order_number,
                o.tw_created_at || o.created_at,
                o.dining_method,
                o.customer_name || '',
                o.customer_phone || '',
                o.total_amount,
                o.status,
                (o.items || []).map(i => i.name + 'x' + i.qty).join('; ')
            ]);
            const csv = '\\ufeff' + [header, ...rows].map(r => r.map(v => '"' + String(v).replace(/"/g, '""') + '"').join(',')).join('\\n');
            const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
            const a = document.createElement('a');
            a.href = URL.createObjectURL(blob);
            a.download = 'linedine-orders.csv';
            a.click();
        }

        // --- POS 現場收銀 ---
        async function loadPosMenu() {
            const res = await fetch('/api/menu');
            const data = await res.json();
            cachedMenuItems = data.items || [];
            document.getElementById('pos-menu-grid').innerHTML = cachedMenuItems.map(item => {
                const disabled = !item.in_stock;
                const stockTxt = item.stock_count >= 0 ? \` (餘\${item.stock_count})\` : '';
                return \`<button \${disabled ? 'disabled' : ''} onclick="addPosItem(\${item.id})" style="padding:0.75rem; border-radius:12px; border:1px solid #cbd5e1; background:\${disabled ? '#f1f5f9' : '#fff'}; text-align:left; cursor:\${disabled ? 'not-allowed' : 'pointer'}; opacity:\${disabled ? '0.5' : '1'};">
                    <div style="font-weight:700; font-size:0.95rem;">\${item.name}</div>
                    <div style="color:var(--primary); font-weight:800; margin-top:0.25rem;">$\${item.price}\${stockTxt}</div>
                    \${disabled ? '<div style="color:#ef4444; font-size:0.75rem; font-weight:700;">已售完</div>' : ''}
                </button>\`;
            }).join('');
        }

        function addPosItem(id) {
            const item = cachedMenuItems.find(m => m.id === id);
            if (!item) return;
            const found = posCart.find(c => c.id === id);
            if (found) found.qty += 1;
            else posCart.push({ id: item.id, name: item.name, price: item.price, qty: 1 });
            renderPosCart();
        }

        function renderPosCart() {
            const box = document.getElementById('pos-cart-list');
            if (posCart.length === 0) {
                box.innerHTML = '<div style="color:var(--muted); font-size:0.9rem;">請從左側點選餐點</div>';
                document.getElementById('pos-total').textContent = '0';
                updatePosChange();
                return;
            }
            let total = 0;
            box.innerHTML = posCart.map((c, idx) => {
                total += c.price * c.qty;
                return \`<div style="display:flex; justify-content:space-between; align-items:center; padding:0.4rem 0; border-bottom:1px solid #f1f5f9;">
                    <span><strong>\${c.name}</strong> ($\${c.price})</span>
                    <span style="display:flex; align-items:center; gap:0.4rem;">
                        <button class="btn btn-outline" style="padding:2px 8px;" onclick="posCart[\${idx}].qty--; if(posCart[\${idx}].qty<=0) posCart.splice(\${idx},1); renderPosCart();">-</button>
                        <strong>\${c.qty}</strong>
                        <button class="btn btn-outline" style="padding:2px 8px;" onclick="posCart[\${idx}].qty++; renderPosCart();">+</button>
                    </span>
                </div>\`;
            }).join('');
            document.getElementById('pos-total').textContent = total;
            updatePosChange();
        }

        function updatePosChange() {
            const total = Number(document.getElementById('pos-total').textContent || 0);
            const cash = Number(document.getElementById('pos-cash').value || 0);
            const change = cash > 0 ? Math.max(0, cash - total) : 0;
            document.getElementById('pos-change').textContent = '$' + change;
        }

        function clearPosCart() {
            posCart = [];
            document.getElementById('pos-cash').value = '';
            renderPosCart();
        }

        async function submitPosOrder() {
            if (posCart.length === 0) return alert('請先點選餐點');
            const res = await fetch('/api/orders', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    diningMethod: document.getElementById('pos-method').value,
                    tableNumber: document.getElementById('pos-table').value.trim(),
                    name: '現場客',
                    items: posCart
                })
            });
            const data = await res.json();
            if (!data.ok) return alert(data.error || '送單失敗');
            if (usbDevice) await printUSB(data.order);
            const changeTxt = document.getElementById('pos-change').textContent;
            clearPosCart();
            loadPosMenu();
            loadOrders();
            alert('✅ 已送單！單號：' + data.order.order_number + (changeTxt !== '$0' ? '\\n找零：' + changeTxt : ''));
        }

        // --- 菜單與庫存完整管理 ---
        function parseOptionText(str) {
            if (!str || !str.trim()) return [];
            return str.split('|').map(part => {
                const [gName, choicesStr] = part.split(':');
                if (!choicesStr) return null;
                const choices = choicesStr.split(',').map(s => s.trim()).filter(Boolean);
                return choices.length ? { name: gName.trim(), choices } : null;
            }).filter(Boolean);
        }

        function formatOptionText(groups) {
            if (!Array.isArray(groups) || groups.length === 0) return '';
            return groups.map(g => (g.name || '選項') + ':' + (g.choices || []).join(',')).join(' | ');
        }

        let menuSortable = null;
        async function loadMenu() {
            const res = await fetch('/api/menu');
            const data = await res.json();
            cachedMenuItems = data.items || [];
            const listEl = document.getElementById('menu-list');
            listEl.innerHTML = cachedMenuItems.map((item, idx) => {
                const stockBadge = item.stock_count >= 0
                    ? \`<span class="tag" style="background:#e0f2fe; color:#0369a1;">剩餘 \${item.stock_count} 份</span>\`
                    : '<span class="tag" style="background:#f1f5f9; color:#475569;">不限量</span>';
                const optText = formatOptionText(item.optionGroups);
                return \`<div class="card menu-sort-item" data-id="\${item.id}" style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
                    <div style="display:flex; align-items:center; gap:0.6rem;">
                        <span class="drag-handle" title="按住拖曳排序" style="cursor:grab; font-size:1.2rem; color:var(--muted); padding:4px 6px; user-select:none;">☰</span>
                        <div>
                            <span class="sort-num" style="color:var(--muted); font-weight:700; margin-right:0.35rem;">#\${idx + 1}</span>
                            <strong>\${item.name}</strong> <span style="color:var(--muted);">($\${item.price} / \${item.category})</span>
                            \${stockBadge}
                            \${optText ? \`<div style="font-size:0.8rem; color:var(--muted); margin-top:0.25rem;">選項：\${optText}</div>\` : ''}
                        </div>
                    </div>
                    <div style="display:flex; gap:0.4rem; flex-wrap:wrap;">
                        <button class="btn btn-outline" \${idx === 0 ? 'disabled' : ''} onclick="moveMenuItem(\${idx}, -1)" title="上移">⬆️</button>
                        <button class="btn btn-outline" \${idx === cachedMenuItems.length - 1 ? 'disabled' : ''} onclick="moveMenuItem(\${idx}, 1)" title="下移">⬇️</button>
                        <button class="btn btn-outline" onclick="editMenuItem(\${item.id})">✏️ 編輯</button>
                        <button class="btn \${item.in_stock ? 'btn-green' : 'btn-outline'}" onclick="toggleStock(\${item.id}, \${item.in_stock ? 0 : 1})">
                            \${item.in_stock ? '供應中' : '已售完'}
                        </button>
                        <button class="btn btn-red" onclick="deleteMenuItem(\${item.id}, '\${item.name.replace(/'/g, '')}')">🗑️</button>
                    </div>
                </div>\`;
            }).join('');

            if (menuSortable) { menuSortable.destroy(); menuSortable = null; }
            if (typeof Sortable !== 'undefined') {
                menuSortable = Sortable.create(listEl, {
                    handle: '.drag-handle',
                    animation: 150,
                    onEnd: async () => {
                        const cards = Array.from(listEl.querySelectorAll('.menu-sort-item'));
                        const orderedIds = cards.map((el, i) => {
                            const numEl = el.querySelector('.sort-num');
                            if (numEl) numEl.textContent = '#' + (i + 1);
                            return Number(el.dataset.id);
                        });
                        await fetch('/api/menu/reorder', {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ orderedIds })
                        });
                        loadMenu();
                    }
                });
            }
        }

        async function moveMenuItem(idx, delta) {
            const target = idx + delta;
            if (target < 0 || target >= cachedMenuItems.length) return;
            const copy = [...cachedMenuItems];
            [copy[idx], copy[target]] = [copy[target], copy[idx]];
            const orderedIds = copy.map(i => i.id);
            await fetch('/api/menu/reorder', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ orderedIds })
            });
            loadMenu();
        }

        function editMenuItem(id) {
            const item = cachedMenuItems.find(m => m.id === id);
            if (!item) return;
            document.getElementById('edit-id').value = item.id;
            document.getElementById('new-name').value = item.name;
            document.getElementById('new-cat').value = item.category;
            document.getElementById('new-price').value = item.price;
            document.getElementById('new-stock').value = item.stock_count ?? -1;
            document.getElementById('new-image').value = item.image || '';
            document.getElementById('new-desc').value = item.description || '';
            document.getElementById('new-options').value = formatOptionText(item.optionGroups);
            document.getElementById('menu-form-title').textContent = '✏️ 編輯品項：' + item.name;
            document.getElementById('menu-save-btn').textContent = '儲存修改';
            document.getElementById('menu-cancel-btn').style.display = 'inline-block';
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }

        function resetMenuForm() {
            document.getElementById('edit-id').value = '';
            document.getElementById('new-name').value = '';
            document.getElementById('new-cat').value = '主食';
            document.getElementById('new-price').value = '';
            document.getElementById('new-stock').value = '-1';
            document.getElementById('new-image').value = '';
            document.getElementById('new-desc').value = '';
            document.getElementById('new-options').value = '';
            document.getElementById('menu-form-title').textContent = '新增品項';
            document.getElementById('menu-save-btn').textContent = '+ 新增品項';
            document.getElementById('menu-cancel-btn').style.display = 'none';
        }

        async function toggleStock(id, inStock) {
            await fetch('/api/menu/' + id + '/stock', {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ in_stock: !!inStock })
            });
            loadMenu();
        }

        async function deleteMenuItem(id, name) {
            if (!confirm('確定要刪除「' + name + '」嗎？')) return;
            await fetch('/api/menu/' + id, { method: 'DELETE' });
            loadMenu();
        }

        async function saveMenuItem() {
            const editId = document.getElementById('edit-id').value;
            const name = document.getElementById('new-name').value.trim();
            const category = document.getElementById('new-cat').value.trim() || '主食';
            const price = document.getElementById('new-price').value;
            const stock_count = Number(document.getElementById('new-stock').value || -1);
            const image = document.getElementById('new-image').value.trim();
            const description = document.getElementById('new-desc').value.trim();
            const optionGroups = parseOptionText(document.getElementById('new-options').value);

            if (!name || !price) return alert('請輸入品項與價格');

            const payload = { name, category, price: Number(price), stock_count, image, description, optionGroups };
            if (editId) {
                await fetch('/api/menu/' + editId, {
                    method: 'PUT',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            } else {
                await fetch('/api/menu', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
            }
            resetMenuForm();
            loadMenu();
        }

        // --- 抽獎、優惠碼與核銷管理 ---
        async function loadPromosAdmin() {
            const res = await fetch('/api/admin/promos');
            const data = await res.json();
            if (!data.ok) return;
            const box = document.getElementById('promo-list');
            if (!data.promos.length) { box.innerHTML = '<div style="color:var(--muted); font-size:0.88rem;">尚未建立優惠碼</div>'; return; }
            box.innerHTML = data.promos.map(p => \`
                <div style="display:flex; justify-content:space-between; align-items:center; padding:0.45rem 0; border-bottom:1px solid #f1f5f9;">
                    <span><strong>\${p.code}</strong> · \${p.discount_type === 'percent' ? p.discount_value + '% OFF' : '折 $' + p.discount_value} (低消 $\${p.min_amount})</span>
                    <button class="btn btn-red" style="padding:2px 8px;" onclick="deletePromo('\${p.code}')">刪除</button>
                </div>
            \`).join('');
        }

        async function addPromoCode() {
            const code = document.getElementById('p-code').value.trim().toUpperCase();
            const discountType = document.getElementById('p-type').value;
            const discountValue = Number(document.getElementById('p-val').value || 0);
            const minAmount = Number(document.getElementById('p-min').value || 0);
            if (!code || !discountValue) return alert('請填寫優惠碼與數值');
            await fetch('/api/admin/promos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, discountType, discountValue, minAmount })
            });
            document.getElementById('p-code').value = '';
            document.getElementById('p-val').value = '';
            loadPromosAdmin();
        }

        async function deletePromo(code) {
            await fetch('/api/admin/promos/' + encodeURIComponent(code), { method: 'DELETE' });
            loadPromosAdmin();
        }

        async function loadLotteryAdmin() {
            loadPromosAdmin();
            const res = await fetch('/api/admin/lottery');
            const data = await res.json();
            if (!data.ok) return;
            document.getElementById('lot-month').textContent = data.month;
            document.getElementById('lot-total').textContent = data.totalCount;
            const box = document.getElementById('lot-winners');
            if (!data.winners.length) {
                box.innerHTML = '<div style="color:var(--muted);">本月尚無中獎紀錄。</div>';
                return;
            }
            box.innerHTML = data.winners.map(w => \`
                <div style="display:flex; justify-content:space-between; align-items:center; padding:0.65rem 0; border-bottom:1px solid #f1f5f9; flex-wrap:wrap; gap:0.5rem;">
                    <div>
                        <strong>🎟️ \${w.serial_number}</strong> · \${w.customer_name || '顧客'} (\${w.phone})
                        <div style="font-size:0.85rem; color:#ea580c; font-weight:700;">獎品：\${w.prize_name}</div>
                    </div>
                    \${w.is_redeemed
                        ? '<span class="tag tag-completed">✅ 已核銷兌換</span>'
                        : \`<button class="btn btn-green" onclick="redeemWinner('\${w.serial_number}')">核銷兌換</button>\`
                    }
                </div>
            \`).join('');
        }

        async function drawLottery() {
            const prizeName = document.getElementById('lot-prize').value.trim() || '幸運免費餐點';
            const count = Number(document.getElementById('lot-count').value || 1);
            const res = await fetch('/api/admin/lottery/draw', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ prizeName, count })
            });
            const data = await res.json();
            if (!data.ok) return alert(data.error || '抽獎失敗');
            alert('🎉 成功抽出 ' + data.winners.length + ' 位幸運得主！');
            loadLotteryAdmin();
        }

        async function redeemWinner(serialNumber) {
            if (!confirm('確定要核銷序號 ' + serialNumber + ' 嗎？')) return;
            await fetch('/api/admin/lottery/redeem', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ serialNumber })
            });
            loadLotteryAdmin();
        }

        async function loadAttendanceAdmin() {
            const res = await fetch('/api/admin/attendance');
            const data = await res.json();
            if (!data.ok) return;
            const box = document.getElementById('attendance-list');
            if (!data.logs.length) {
                box.innerHTML = '<div style="color:var(--muted);">目前尚無打卡紀錄。</div>';
                return;
            }
            box.innerHTML = data.logs.map(l => \`
                <div style="display:flex; justify-content:space-between; align-items:center; padding:0.6rem 0; border-bottom:1px solid #f1f5f9; flex-wrap:wrap; gap:0.5rem;">
                    <div>
                        <strong>\${l.employee_name}</strong>
                        <span class="tag \${l.action === 'clock_in' ? 'tag-completed' : 'tag-cancelled'}">\${l.action === 'clock_in' ? '🟢 上班' : '🔴 下班'}</span>
                    </div>
                    <div style="font-size:0.88rem; color:var(--muted);">
                        \${l.tw_time} ｜ 距店 \${l.distance_meters} 公尺
                    </div>
                </div>
            \`).join('');
        }

        async function saveSettings() {
            const payload = {
                store_name: document.getElementById('set-store-name').value.trim(),
                announcement: document.getElementById('set-announcement').value.trim(),
                is_open: document.getElementById('set-is-open').value,
                liff_id: document.getElementById('set-liff-id').value.trim(),
                line_notify_enabled: document.getElementById('set-line-notify').value,
                shop_lat: document.getElementById('set-shop-lat').value.trim(),
                shop_lng: document.getElementById('set-shop-lng').value.trim(),
                delivery_radius: document.getElementById('set-delivery-radius').value.trim(),
                checkin_radius: document.getElementById('set-checkin-radius').value.trim(),
                linepay_channel_id: document.getElementById('set-lp-id').value.trim(),
                linepay_sandbox: document.getElementById('set-lp-sandbox').value,
                ai_reply_enabled: document.getElementById('set-ai-enabled').value,
                ai_keywords: document.getElementById('set-ai-keywords').value.trim(),
                ai_custom_rules: document.getElementById('set-ai-rules').value.trim(),
                busy_mode_enabled: document.getElementById('set-busy-enabled').value,
                busy_start_time: document.getElementById('set-busy-start').value,
                busy_end_time: document.getElementById('set-busy-end').value,
                busy_reply_message: document.getElementById('set-busy-msg').value.trim()
            };
            const lpSecret = document.getElementById('set-lp-secret').value.trim();
            if (lpSecret && lpSecret !== '******') {
                payload.linepay_channel_secret = lpSecret;
            }
            const geminiKey = document.getElementById('set-gemini-key').value.trim();
            if (geminiKey && geminiKey !== '******') {
                payload.gemini_api_key = geminiKey;
            }
            const tokenVal = document.getElementById('set-line-token').value.trim();
            if (tokenVal && tokenVal !== '******') {
                payload.line_channel_token = tokenVal;
            }
            const newPwd = document.getElementById('set-admin-pwd').value.trim();
            if (newPwd) {
                payload.admin_password = newPwd;
            }
            await fetch('/api/settings', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify(payload)
            });
            alert('設定已儲存！' + (newPwd ? '（密碼已更新，請重新登入）' : ''));
            if (newPwd) location.reload();
        }

        // Android / Chrome WebUSB 列印（自動偵測 OUT Endpoint）
        async function toggleUSB() {
            const btn = document.getElementById('usb-btn');
            if (usbDevice) {
                await usbDevice.close();
                usbDevice = null;
                btn.textContent = '🔌 平板 USB：未連接';
                return;
            }
            try {
                usbDevice = await navigator.usb.requestDevice({ filters: [] });
                await usbDevice.open();
                if (!usbDevice.configuration) await usbDevice.selectConfiguration(1);
                const iface = usbDevice.configuration.interfaces[0];
                await usbDevice.claimInterface(iface.interfaceNumber);
                const outEp = iface.alternates[0].endpoints.find(ep => ep.direction === 'out');
                usbOutEndpoint = outEp ? outEp.endpointNumber : 1;
                btn.textContent = '✅ USB 已連線';
            } catch (e) {
                usbDevice = null;
                alert('USB 連線失敗：' + e.message);
            }
        }

        async function printUSB(order) {
            if (!usbDevice) return alert('請先點擊右上角「平板 USB」連接出單機');
            const lines = [
                '=== ' + order.order_number + ' ===',
                '方式: ' + order.dining_method + (order.table_number ? ' (' + order.table_number + ')' : ''),
                '顧客: ' + (order.customer_name || '顧客'),
                order.customer_phone ? '電話: ' + order.customer_phone : '',
                order.customer_address ? '地址: ' + order.customer_address : '',
                '----------------------',
                ...(order.items || []).map(i => i.name + ' x' + i.qty + ' $' + (i.price * i.qty)),
                '----------------------',
                '總計: $' + order.total_amount,
                order.notes ? '備註: ' + order.notes : '',
                '\\n\\n\\n'
            ].filter(Boolean).join('\\n');

            const encoder = new TextEncoder();
            const textBytes = encoder.encode(lines);
            const init = new Uint8Array([0x1B, 0x40]);
            const cut = new Uint8Array([0x1B, 0x69]);
            const payload = new Uint8Array(init.length + textBytes.length + cut.length);
            payload.set(init, 0);
            payload.set(textBytes, init.length);
            payload.set(cut, init.length + textBytes.length);

            await usbDevice.transferOut(usbOutEndpoint, payload);
            await fetch('/api/orders/' + encodeURIComponent(order.order_number) + '/printed', { method: 'POST' });
            loadOrders();
        }

        loadOrders();
        setInterval(loadOrders, 3000);
    </script>
</body>
</html>`;
}
