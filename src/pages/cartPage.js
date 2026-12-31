import { renderLayout } from './layout.js';

export function renderCartPage(settings) {
    const hasLinePay = !!settings.linepay_channel_id;
    const content = `
    <div class="page-header">
        <div class="container">
            <h1>購物車與結帳</h1>
            <p>確認餐點與取餐方式，送出後立即為您製作</p>
        </div>
    </div>

    <div class="container" style="padding: 2rem 1rem 4rem; max-width: 960px;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(300px, 1fr)); gap: 1.5rem; align-items: start;">
            <div class="glass-card" style="background: #fff; padding: 1.5rem; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
                <h3 style="margin-bottom: 1rem;"><i class="fa-solid fa-basket-shopping"></i> 已選餐點</h3>
                <div id="cart-items-box"></div>
                <div style="display:flex; gap:0.4rem; margin-top:1rem;">
                    <input id="promo-input" placeholder="優惠碼 (選填)" style="flex:1; padding:0.55rem 0.75rem; border:1px solid #cbd5e1; border-radius:8px;">
                    <button type="button" onclick="applyPromoCode()" class="btn btn-outline" style="padding:0 0.9rem;">套用</button>
                </div>
                <div id="promo-msg" style="font-size:0.84rem; margin-top:0.35rem;"></div>
                <div id="discount-row" style="display:none; justify-content:space-between; margin-top:0.75rem; color:#06C755; font-weight:700;">
                    <span>優惠折抵</span>
                    <span>- NT$ <span id="cart-discount">0</span></span>
                </div>
                <div style="display: flex; justify-content: space-between; align-items: center; margin-top: 1rem; padding-top: 1rem; border-top: 2px dashed #e2e8f0; font-size: 1.2rem; font-weight: 800;">
                    <span>總計金額</span>
                    <span style="color: #ea580c;">NT$ <span id="cart-grand-total">0</span></span>
                </div>
            </div>

            <div class="glass-card" style="background: #fff; padding: 1.5rem; border-radius: 16px; box-shadow: 0 4px 20px rgba(0,0,0,0.06);">
                <h3 style="margin-bottom: 1rem;"><i class="fa-solid fa-clipboard-list"></i> 取餐與聯絡資訊</h3>
                <form id="worker-checkout-form">
                    <div style="margin-bottom: 1rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.4rem;">用餐方式</label>
                        <div style="display:grid; grid-template-columns: repeat(3, 1fr); gap: 0.5rem;">
                            <button type="button" class="btn btn-outline method-btn active" data-method="pickup" onclick="setDiningMethod('pickup', this)">自取</button>
                            <button type="button" class="btn btn-outline method-btn" data-method="delivery" onclick="setDiningMethod('delivery', this)">外送</button>
                            <button type="button" class="btn btn-outline method-btn" data-method="dine_in" onclick="setDiningMethod('dine_in', this)">內用</button>
                        </div>
                    </div>

                    <div id="table-group" style="display:none; margin-bottom: 0.9rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.35rem;">桌號</label>
                        <input id="table-number" type="text" placeholder="例如：A1" style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                    </div>

                    <div style="margin-bottom: 0.9rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.35rem;">聯絡姓名</label>
                        <input id="cust-name" type="text" placeholder="請輸入您的稱呼" style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                    </div>

                    <div id="phone-group" style="display:block; margin-bottom: 0.9rem;">
                        <label id="phone-label" style="display:block; font-weight:700; margin-bottom:0.35rem;">聯絡電話（選填，滿 $100 可集點＋領抽獎券）</label>
                        <input id="cust-phone" type="tel" placeholder="09xxxxxxxx" style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                    </div>

                    <div id="address-group" style="display:none; margin-bottom: 0.9rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.35rem;">外送地址（外送必填）</label>
                        <div style="display:flex; gap:0.4rem;">
                            <input id="cust-address" type="text" placeholder="請輸入完整外送地址（例如：新北市新莊區五權一路100號）" style="flex:1; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                            <button type="button" onclick="checkDeliveryDistance()" class="btn btn-outline" style="padding:0 0.9rem; white-space:nowrap;">檢查距離</button>
                        </div>
                        <div id="distance-status" style="font-size:0.84rem; margin-top:0.35rem;"></div>
                    </div>

                    <div style="margin-bottom: 0.9rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.35rem;">預計取餐／送達時間</label>
                        <select id="pickup-time" style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                            <option value="盡快">盡快製作（約 15–20 分鐘）</option>
                            <option value="11:00~11:30">11:00 ~ 11:30</option>
                            <option value="11:30~12:00">11:30 ~ 12:00</option>
                            <option value="12:00~12:30">12:00 ~ 12:30</option>
                            <option value="12:30~13:00">12:30 ~ 13:00</option>
                            <option value="17:00~17:30">17:00 ~ 17:30</option>
                            <option value="17:30~18:00">17:30 ~ 18:00</option>
                            <option value="18:00~18:30">18:00 ~ 18:30</option>
                            <option value="18:30~19:00">18:30 ~ 19:00</option>
                        </select>
                    </div>

                    <div style="margin-bottom: 0.9rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.35rem;">付款方式</label>
                        <select id="payment-method" style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                            <option value="Cash">現場現金付款</option>
                            ${hasLinePay ? '<option value="LINEPay">LINE Pay 線上付款</option>' : ''}
                        </select>
                    </div>

                    <div style="margin-bottom: 1.25rem;">
                        <label style="display:block; font-weight:700; margin-bottom:0.35rem;">備註</label>
                        <input id="cust-notes" type="text" placeholder="例如：不要香菜、少油" style="width:100%; padding:0.65rem; border:1px solid #cbd5e1; border-radius:10px;">
                    </div>

                    <button type="submit" id="checkout-submit" class="btn btn-primary btn-full btn-xl">
                        <i class="fa-solid fa-paper-plane"></i> 送出訂單
                    </button>
                </form>
            </div>
        </div>
    </div>`;

    const extraScripts = `
    <style>
        .method-btn.active { background: #ea580c !important; color: #fff !important; border-color: #ea580c !important; }
    </style>
    <script>
        let currentMethod = 'pickup';
        let deliveryAllowed = true;
        let appliedPromo = { code: '', discountAmount: 0 };

        async function applyPromoCode() {
            const code = document.getElementById('promo-input').value.trim().toUpperCase();
            const msgEl = document.getElementById('promo-msg');
            const items = window.CartStore.get();
            const subtotal = items.reduce((s, i) => s + i.price * i.qty, 0);
            if (!code) {
                appliedPromo = { code: '', discountAmount: 0 };
                msgEl.textContent = '';
                renderCart();
                return;
            }
            const res = await fetch('/api/promo/check', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ code, subtotal })
            });
            const data = await res.json();
            if (!data.valid) {
                appliedPromo = { code: '', discountAmount: 0 };
                msgEl.innerHTML = '<span style="color:#ef4444;">❌ ' + (data.error || '優惠碼無效') + '</span>';
            } else {
                appliedPromo = { code, discountAmount: data.discountAmount };
                msgEl.innerHTML = '<span style="color:#06C755; font-weight:700;">✅ 已套用 ' + code + '，折抵 $' + data.discountAmount + '</span>';
            }
            renderCart();
        }

        async function checkDeliveryDistance() {
            const addr = document.getElementById('cust-address').value.trim();
            const statusEl = document.getElementById('distance-status');
            if (!addr) { statusEl.textContent = ''; deliveryAllowed = true; return true; }
            statusEl.innerHTML = '<span style="color:#64748b;">⏳ 正在計算外送距離...</span>';
            try {
                const res = await fetch('/api/delivery/check', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ address: addr })
                });
                const data = await res.json();
                if (!data.ok) return true;
                if (!data.found) {
                    deliveryAllowed = true;
                    statusEl.innerHTML = '<span style="color:#d97706;">⚠️ ' + (data.message || '無法自動定位，將由店家人工確認') + '</span>';
                    return true;
                }
                deliveryAllowed = !!data.allowed;
                if (data.allowed) {
                    statusEl.innerHTML = '<span style="color:#06C755; font-weight:700;">✅ 距離本店約 ' + data.distanceMeters + ' 公尺（外送範圍 ' + data.radiusMeters + ' 公尺內）</span>';
                } else {
                    statusEl.innerHTML = '<span style="color:#ef4444; font-weight:700;">❌ 距離本店約 ' + data.distanceMeters + ' 公尺，已超過 ' + data.radiusMeters + ' 公尺外送範圍！</span>';
                }
                return deliveryAllowed;
            } catch (_) {
                deliveryAllowed = true;
                return true;
            }
        }

        function setDiningMethod(method, btn) {
            currentMethod = method;
            document.querySelectorAll('.method-btn').forEach(b => b.classList.remove('active'));
            if (btn) btn.classList.add('active');
            document.getElementById('phone-label').textContent = method === 'delivery'
                ? '聯絡電話（外送必填，滿 $100 可集點＋抽獎）'
                : '聯絡電話（選填，滿 $100 可集點＋領抽獎券）';
            document.getElementById('address-group').style.display = method === 'delivery' ? 'block' : 'none';
            document.getElementById('table-group').style.display = method === 'dine_in' ? 'block' : 'none';
        }

        function renderCart() {
            const box = document.getElementById('cart-items-box');
            const totalEl = document.getElementById('cart-grand-total');
            const items = window.CartStore.get();
            if (items.length === 0) {
                box.innerHTML = '<p style="color:#64748b; padding:1rem 0;">購物車目前是空的，<a href="/menu" style="color:#ea580c; font-weight:700;">去逛逛菜單</a>！</p>';
                totalEl.textContent = '0';
                return;
            }
            let total = 0;
            box.innerHTML = items.map((item, idx) => {
                total += item.price * item.qty;
                return \`<div style="display:flex; justify-content:space-between; align-items:center; padding:0.75rem 0; border-bottom:1px solid #f1f5f9;">
                    <div>
                        <div style="font-weight:700;">\${item.name}</div>
                        <div style="font-size:0.85rem; color:#64748b;">NT$ \${item.price} x \${item.qty}</div>
                    </div>
                    <div style="display:flex; align-items:center; gap:0.4rem;">
                        <button type="button" onclick="updateQty(\${idx}, -1)" style="width:28px; height:28px; border-radius:50%; border:1px solid #cbd5e1; background:#fff; cursor:pointer;">-</button>
                        <strong>\${item.qty}</strong>
                        <button type="button" onclick="updateQty(\${idx}, 1)" style="width:28px; height:28px; border-radius:50%; border:1px solid #cbd5e1; background:#fff; cursor:pointer;">+</button>
                    </div>
                </div>\`;
            }).join('');
            totalEl.textContent = Math.max(0, total - (appliedPromo.discountAmount || 0));
            const discRow = document.getElementById('discount-row');
            if (appliedPromo.discountAmount > 0) {
                discRow.style.display = 'flex';
                document.getElementById('cart-discount').textContent = appliedPromo.discountAmount;
            } else {
                discRow.style.display = 'none';
            }
        }

        window.updateQty = function(idx, delta) {
            const items = window.CartStore.get();
            if (!items[idx]) return;
            items[idx].qty += delta;
            if (items[idx].qty <= 0) items.splice(idx, 1);
            window.CartStore.save(items);
            renderCart();
        };

        document.addEventListener('DOMContentLoaded', () => {
            const savedTable = sessionStorage.getItem('dineInTable');
            if (savedTable) {
                document.getElementById('table-number').value = savedTable;
                const dineBtn = document.querySelector('.method-btn[data-method="dine_in"]');
                setDiningMethod('dine_in', dineBtn);
            }
            renderCart();

            document.getElementById('cust-address').addEventListener('blur', () => {
                if (currentMethod === 'delivery') checkDeliveryDistance();
            });

            document.getElementById('worker-checkout-form').addEventListener('submit', async (e) => {
                e.preventDefault();
                const items = window.CartStore.get();
                if (items.length === 0) return Swal.fire('購物車是空的', '請先挑選餐點再結帳', 'warning');

                if (currentMethod === 'delivery') {
                    const ok = await checkDeliveryDistance();
                    if (!ok) return Swal.fire('超出外送範圍', '該地址超過本店外送距離，請改選「自取」或更換地址。', 'error');
                }

                const payload = {
                    diningMethod: currentMethod,
                    tableNumber: document.getElementById('table-number').value.trim(),
                    name: document.getElementById('cust-name').value.trim() || '顧客',
                    phone: document.getElementById('cust-phone').value.trim(),
                    address: document.getElementById('cust-address').value.trim(),
                    pickupTime: document.getElementById('pickup-time').value,
                    promoCode: appliedPromo.code,
                    paymentMethod: document.getElementById('payment-method').value,
                    notes: document.getElementById('cust-notes').value.trim(),
                    lineUserId: window.lineUserProfile?.userId || '',
                    lineDisplayName: window.lineUserProfile?.displayName || '',
                    items
                };

                const btn = document.getElementById('checkout-submit');
                btn.disabled = true;
                try {
                    const res = await fetch('/api/orders', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(payload)
                    });
                    const data = await res.json();
                    if (!data.ok) return Swal.fire('送出失敗', data.error || '請檢查欄位', 'error');

                    if (payload.phone) localStorage.setItem('linedine_member_phone', payload.phone);
                    localStorage.setItem('linedine_last_order', data.order.order_number);
                    window.CartStore.save([]);

                    if (data.linePayUrl) {
                        location.href = data.linePayUrl;
                        return;
                    }

                    const rewardHtml = data.order.pointsEarned > 0
                        ? '<p style="margin-top:0.6rem; color:#06C755; font-weight:700;">🎁 本單獲得 ' + data.order.pointsEarned + ' 點' + (data.order.ticketSerial ? ' ＋ 抽獎券 ' + data.order.ticketSerial : '') + '</p>'
                        : '';
                    await Swal.fire({
                        icon: 'success',
                        title: '訂單已送出！',
                        html: '<p>取餐單號：</p><h2 style="color:#ea580c; margin-top:0.5rem;">' + data.order.order_number + '</h2>' + rewardHtml,
                        confirmButtonText: '查看製作進度'
                    });
                    location.href = '/history';
                } finally {
                    btn.disabled = false;
                }
            });
        });
    </script>`;

    return renderLayout({ title: '購物車與結帳', settings, content, extraScripts });
}
