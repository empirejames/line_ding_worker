function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function renderOrderPage(settings, menuItems) {
    const storeName = escapeHtml(settings.store_name || '來點線上點餐');
    const announcement = escapeHtml(settings.announcement || '');
    const isOpen = settings.is_open !== 'false';
    const menuJson = JSON.stringify(menuItems).replace(/</g, '\\u003c');

    return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no">
    <title>${storeName} - 線上點餐</title>
    <style>
        :root { --primary: #06C755; --dark: #1e293b; --muted: #64748b; --bg: #f8fafc; }
        * { box-sizing: border-box; margin: 0; padding: 0; font-family: -apple-system, BlinkMacSystemFont, "Microsoft JhengHei", sans-serif; }
        body { background: var(--bg); color: var(--dark); padding-bottom: 90px; }
        header { background: #fff; padding: 1rem 1.25rem; border-bottom: 1px solid #e2e8f0; position: sticky; top: 0; z-index: 20; display: flex; justify-content: space-between; align-items: center; }
        .store-title { font-size: 1.2rem; font-weight: 800; }
        .badge { font-size: 0.78rem; padding: 0.25rem 0.65rem; border-radius: 99px; font-weight: 700; }
        .badge.open { background: #dcfce7; color: #166534; }
        .badge.closed { background: #fee2e2; color: #991b1b; }
        .notice { background: #fffbeb; color: #92400e; padding: 0.65rem 1.25rem; font-size: 0.88rem; border-bottom: 1px solid #fde68a; }
        .container { max-width: 720px; margin: 0 auto; padding: 1rem; }
        .cat-title { font-size: 1rem; font-weight: 800; margin: 1.25rem 0 0.75rem; color: var(--muted); }
        .item-card { background: #fff; border-radius: 14px; padding: 1rem; margin-bottom: 0.75rem; display: flex; justify-content: space-between; align-items: center; gap: 1rem; box-shadow: 0 1px 3px rgba(0,0,0,0.05); }
        .item-card.soldout { opacity: 0.55; }
        .item-name { font-weight: 700; font-size: 1.02rem; }
        .item-desc { font-size: 0.84rem; color: var(--muted); margin-top: 0.2rem; }
        .item-price { font-weight: 800; color: var(--primary); margin-top: 0.35rem; }
        .qty-ctrl { display: flex; align-items: center; gap: 0.5rem; }
        .btn-qty { width: 32px; height: 32px; border-radius: 50%; border: 1px solid #cbd5e1; background: #fff; font-size: 1.1rem; font-weight: 700; cursor: pointer; }
        .btn-add { background: var(--primary); color: #fff; border: none; padding: 0.45rem 0.9rem; border-radius: 99px; font-weight: 700; cursor: pointer; }
        .cart-bar { position: fixed; bottom: 0; left: 0; right: 0; background: #fff; border-top: 1px solid #e2e8f0; padding: 0.85rem 1.25rem; display: flex; justify-content: space-between; align-items: center; z-index: 30; }
        .cart-btn { background: var(--primary); color: #fff; border: none; padding: 0.75rem 1.5rem; border-radius: 99px; font-weight: 700; font-size: 1rem; cursor: pointer; }
        .cart-btn:disabled { background: #cbd5e1; cursor: not-allowed; }
        .modal { display: none; position: fixed; inset: 0; background: rgba(15,23,42,0.55); z-index: 50; align-items: flex-end; justify-content: center; }
        .modal.show { display: flex; }
        .sheet { background: #fff; width: 100%; max-width: 640px; border-radius: 20px 20px 0 0; padding: 1.5rem; max-height: 88vh; overflow-y: auto; }
        .field { margin-bottom: 0.9rem; }
        .field label { display: block; font-size: 0.85rem; font-weight: 700; margin-bottom: 0.35rem; }
        .field input, .field select, .field textarea { width: 100%; padding: 0.65rem 0.8rem; border: 1px solid #cbd5e1; border-radius: 10px; font-size: 0.95rem; }
        .method-tabs { display: grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem; margin-bottom: 1rem; }
        .method-tab { padding: 0.6rem; border: 1.5px solid #cbd5e1; border-radius: 10px; text-align: center; font-weight: 700; cursor: pointer; background: #fff; }
        .method-tab.active { border-color: var(--primary); background: #f0fdf4; color: #166534; }
    </style>
</head>
<body>
    <header>
        <div class="store-title">${storeName}</div>
        <div style="display:flex; gap:0.5rem; align-items:center;">
            <span class="badge ${isOpen ? 'open' : 'closed'}">${isOpen ? '營業中' : '休息中'}</span>
            <a href="/admin" style="font-size:0.8rem; color:var(--muted); text-decoration:none;">店家後台</a>
        </div>
    </header>
    ${announcement ? `<div class="notice">📢 ${announcement}</div>` : ''}

    <div class="container" id="menu-root"></div>

    <div class="cart-bar">
        <div>
            <div style="font-size:0.82rem; color:var(--muted);">已選 <span id="cart-count">0</span> 項</div>
            <div style="font-size:1.2rem; font-weight:800;">$<span id="cart-total">0</span></div>
        </div>
        <button class="cart-btn" id="open-checkout-btn" disabled onclick="openCheckout()">前往結帳</button>
    </div>

    <div class="modal" id="checkout-modal">
        <div class="sheet">
            <div style="display:flex; justify-content:space-between; align-items:center; margin-bottom:1rem;">
                <h3>確認訂單</h3>
                <button onclick="closeCheckout()" style="background:none; border:none; font-size:1.5rem; cursor:pointer;">&times;</button>
            </div>
            <div id="cart-summary" style="margin-bottom:1rem; padding-bottom:0.75rem; border-bottom:1px solid #e2e8f0; font-size:0.92rem;"></div>

            <div class="method-tabs">
                <button type="button" class="method-tab active" data-method="pickup" onclick="setMethod('pickup')">自取</button>
                <button type="button" class="method-tab" data-method="delivery" onclick="setMethod('delivery')">外送</button>
                <button type="button" class="method-tab" data-method="dine_in" onclick="setMethod('dine_in')">內用</button>
            </div>

            <div class="field" id="table-field" style="display:none;">
                <label>桌號</label>
                <input type="text" id="table-input" placeholder="例如：A1">
            </div>
            <div class="field">
                <label>稱呼 / 姓名</label>
                <input type="text" id="name-input" placeholder="請輸入您的稱呼">
            </div>
            <div class="field" id="phone-field" style="display:none;">
                <label>聯絡電話（外送必填）</label>
                <input type="tel" id="phone-input" placeholder="09xxxxxxxx">
            </div>
            <div class="field" id="address-field" style="display:none;">
                <label>外送地址（外送必填）</label>
                <input type="text" id="address-input" placeholder="請輸入完整外送地址">
            </div>
            <div class="field">
                <label>備註</label>
                <input type="text" id="notes-input" placeholder="例如：不要香菜、少油">
            </div>
            <button class="cart-btn" style="width:100%;" id="submit-btn" onclick="submitOrder()">送出訂單</button>
        </div>
    </div>

    <div class="modal" id="success-modal">
        <div class="sheet" style="text-align:center;">
            <div style="font-size:3rem;">✅</div>
            <h2 style="margin:0.5rem 0;">訂單已送出！</h2>
            <p style="color:var(--muted);">取餐單號</p>
            <div id="done-order-no" style="font-size:1.6rem; font-weight:800; color:var(--primary); margin:0.5rem 0 1rem;"></div>
            <button class="cart-btn" style="width:100%;" onclick="location.reload()">再點一單</button>
        </div>
    </div>

    <script>
        const MENU = ${menuJson};
        const IS_OPEN = ${isOpen ? 'true' : 'false'};
        const cart = {};
        let diningMethod = 'pickup';

        // 支援掃碼帶入桌號 ?table=A1
        const params = new URLSearchParams(location.search);
        if (params.get('table')) {
            diningMethod = 'dine_in';
            document.getElementById('table-input').value = params.get('table');
        }

        function renderMenu() {
            const root = document.getElementById('menu-root');
            const groups = {};
            MENU.forEach(item => {
                if (!groups[item.category]) groups[item.category] = [];
                groups[item.category].push(item);
            });
            root.innerHTML = Object.entries(groups).map(([cat, items]) => {
                const cards = items.map(item => {
                    const qty = cart[item.id] || 0;
                    const soldout = !item.in_stock;
                    const actionHtml = soldout
                        ? '<span class="badge closed">已售完</span>'
                        : (qty > 0
                            ? \`<div class="qty-ctrl">
                                <button class="btn-qty" onclick="changeQty(\${item.id}, -1)">-</button>
                                <strong>\${qty}</strong>
                                <button class="btn-qty" onclick="changeQty(\${item.id}, 1)">+</button>
                               </div>\`
                            : \`<button class="btn-add" onclick="changeQty(\${item.id}, 1)">+ 加入</button>\`);
                    return \`<div class="item-card \${soldout ? 'soldout' : ''}">
                        <div>
                            <div class="item-name">\${item.name}</div>
                            <div class="item-desc">\${item.description || ''}</div>
                            <div class="item-price">$\${item.price}</div>
                        </div>
                        <div>\${actionHtml}</div>
                    </div>\`;
                }).join('');
                return \`<div class="cat-title">\${cat}</div>\${cards}\`;
            }).join('');
        }

        function changeQty(id, delta) {
            if (!IS_OPEN) { alert('目前商店休息中'); return; }
            cart[id] = Math.max(0, (cart[id] || 0) + delta);
            if (cart[id] === 0) delete cart[id];
            renderMenu();
            updateCartBar();
        }

        function updateCartBar() {
            let count = 0, total = 0;
            for (const [id, qty] of Object.entries(cart)) {
                const item = MENU.find(m => m.id === Number(id));
                if (item) { count += qty; total += item.price * qty; }
            }
            document.getElementById('cart-count').textContent = count;
            document.getElementById('cart-total').textContent = total;
            document.getElementById('open-checkout-btn').disabled = count === 0;
        }

        function setMethod(m) {
            diningMethod = m;
            document.querySelectorAll('.method-tab').forEach(el => {
                el.classList.toggle('active', el.dataset.method === m);
            });
            document.getElementById('phone-field').style.display = m === 'delivery' ? 'block' : 'none';
            document.getElementById('address-field').style.display = m === 'delivery' ? 'block' : 'none';
            document.getElementById('table-field').style.display = m === 'dine_in' ? 'block' : 'none';
        }

        function openCheckout() {
            setMethod(diningMethod);
            const lines = Object.entries(cart).map(([id, qty]) => {
                const item = MENU.find(m => m.id === Number(id));
                return \`<div style="display:flex; justify-content:space-between; margin-bottom:0.3rem;">
                    <span>\${item.name} x \${qty}</span>
                    <strong>$\${item.price * qty}</strong>
                </div>\`;
            }).join('');
            document.getElementById('cart-summary').innerHTML = lines;
            document.getElementById('checkout-modal').classList.add('show');
        }

        function closeCheckout() {
            document.getElementById('checkout-modal').classList.remove('show');
        }

        async function submitOrder() {
            const items = Object.entries(cart).map(([id, qty]) => {
                const item = MENU.find(m => m.id === Number(id));
                return { id: item.id, name: item.name, price: item.price, qty };
            });
            const payload = {
                diningMethod,
                tableNumber: document.getElementById('table-input').value.trim(),
                name: document.getElementById('name-input').value.trim() || '顧客',
                phone: document.getElementById('phone-input').value.trim(),
                address: document.getElementById('address-input').value.trim(),
                notes: document.getElementById('notes-input').value.trim(),
                items
            };
            const btn = document.getElementById('submit-btn');
            btn.disabled = true; btn.textContent = '送出中...';
            try {
                const res = await fetch('/api/orders', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(payload)
                });
                const data = await res.json();
                if (!data.ok) { alert(data.error || '送出失敗'); return; }
                closeCheckout();
                document.getElementById('done-order-no').textContent = data.order.order_number;
                document.getElementById('success-modal').classList.add('show');
            } finally {
                btn.disabled = false; btn.textContent = '送出訂單';
            }
        }

        renderMenu();
        updateCartBar();
    </script>
</body>
</html>`;
}
