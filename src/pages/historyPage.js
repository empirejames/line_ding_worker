import { renderLayout } from './layout.js';

export function renderHistoryPage(settings) {
    const content = `
    <div class="page-header">
        <div class="container">
            <h1><i class="fa-solid fa-magnifying-glass"></i> 訂單進度查詢</h1>
            <p>輸入單號或手機號碼，即時掌握餐點製作狀態</p>
        </div>
    </div>

    <div class="container" style="padding: 2rem 1rem 4rem; max-width: 780px;">
        <div class="glass-card" style="background:#fff; padding:1.5rem; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.06); margin-bottom:1.5rem;">
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap;">
                <input id="track-input" placeholder="請輸入單號 (例如 LD-261231-xxxx) 或手機號碼" style="flex:1; min-width:220px; padding:0.75rem; border:1.5px solid #06C755; border-radius:10px; font-size:1rem;">
                <button type="button" onclick="trackOrders()" class="btn btn-primary" style="padding:0.75rem 1.5rem;">查詢進度</button>
            </div>
        </div>
        <div id="track-results"></div>
    </div>`;

    const extraScripts = `
    <script>
        const trackInput = document.getElementById('track-input');
        const lastOrder = localStorage.getItem('linedine_last_order') || '';
        const lastPhone = localStorage.getItem('linedine_member_phone') || '';
        trackInput.value = lastOrder || lastPhone;

        async function trackOrders() {
            const q = trackInput.value.trim();
            const box = document.getElementById('track-results');
            if (!q) {
                box.innerHTML = '<p style="color:#64748b; text-align:center;">請輸入單號或手機號碼查詢。</p>';
                return;
            }
            const isOrderNo = q.toUpperCase().startsWith('LD-');
            const param = isOrderNo ? 'orderNumber=' + encodeURIComponent(q) : 'phone=' + encodeURIComponent(q);
            const res = await fetch('/api/orders/track?' + param);
            const data = await res.json();
            if (!data.ok || !data.orders.length) {
                box.innerHTML = '<div class="glass-card" style="background:#fff; padding:1.5rem; border-radius:16px; text-align:center; color:#64748b;">查無符合的訂單資料。</div>';
                return;
            }
            const statusMap = {
                pending: { text: '🟡 待製作（已接單）', bg: '#fef3c7', color: '#92400e' },
                preparing: { text: '🔵 製作中（廚房準備中）', bg: '#dbeafe', color: '#1e40af' },
                completed: { text: '🟢 已完成（可取餐 / 外送中）', bg: '#dcfce7', color: '#166534' },
                cancelled: { text: '🔴 已取消', bg: '#fee2e2', color: '#991b1b' }
            };
            const methodMap = { pickup: '自取', delivery: '外送', dine_in: '內用' };
            box.innerHTML = data.orders.map(o => {
                const st = statusMap[o.status] || { text: o.status, bg: '#f1f5f9', color: '#334155' };
                const itemsHtml = (o.items || []).map(i => \`<div>\${i.name} x \${i.qty} ($\${i.price * i.qty})</div>\`).join('');
                return \`<div class="glass-card" style="background:#fff; padding:1.35rem; border-radius:16px; box-shadow:0 4px 16px rgba(0,0,0,0.06); margin-bottom:1rem;">
                    <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.5rem; margin-bottom:0.75rem;">
                        <div>
                            <strong style="font-size:1.15rem;">\${o.order_number}</strong>
                            <div style="font-size:0.82rem; color:#64748b;">\${o.tw_time || ''} · \${methodMap[o.dining_method] || o.dining_method} · 取餐：\${o.pickup_time || '盡快'}</div>
                        </div>
                        <span style="padding:0.35rem 0.85rem; border-radius:99px; font-weight:800; font-size:0.85rem; background:\${st.bg}; color:\${st.color};">\${st.text}</span>
                    </div>
                    <div style="background:#f8fafc; padding:0.75rem; border-radius:10px; font-size:0.92rem; margin-bottom:0.75rem;">\${itemsHtml}</div>
                    <div style="display:flex; justify-content:space-between; font-weight:800;">
                        <span>\${o.payment_method === 'LINEPay' ? 'LINE Pay (' + (o.payment_status === 'paid' ? '已付款' : '待付款') + ')' : '現金付款'}</span>
                        <span style="color:#ea580c; font-size:1.1rem;">總計 NT$ \${o.total_amount}</span>
                    </div>
                </div>\`;
            }).join('');
        }

        if (trackInput.value) trackOrders();
        setInterval(() => { if (trackInput.value.trim()) trackOrders(); }, 5000);
    </script>`;

    return renderLayout({ title: '訂單進度查詢', settings, content, extraScripts });
}
