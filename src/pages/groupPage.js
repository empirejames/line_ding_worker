import { escapeHtml, renderLayout } from './layout.js';

export function renderGroupLobbyPage(settings) {
    const content = `
    <div class="page-header">
        <div class="container">
            <h1><i class="fa-solid fa-people-group"></i> 辦公室揪團點餐</h1>
            <p>一人開團分享連結，大家一起選餐、最後統一結帳出單！</p>
        </div>
    </div>

    <div class="container" style="padding: 2.5rem 1rem 4rem; max-width: 560px;">
        <div class="glass-card" style="background: #fff; padding: 2rem; border-radius: 18px; box-shadow: 0 8px 30px rgba(0,0,0,0.08);">
            <h2 style="margin-bottom: 1.25rem; font-size: 1.35rem;">發起新揪團</h2>
            <form id="create-group-form">
                <div style="margin-bottom: 1rem;">
                    <label style="display:block; font-weight:700; margin-bottom:0.4rem;">主揪稱呼 *</label>
                    <input id="host-name" required placeholder="例如：小朱 / 業務部" style="width:100%; padding:0.75rem; border:1px solid #cbd5e1; border-radius:10px; font-size:1rem;">
                </div>
                <div style="margin-bottom: 1.4rem;">
                    <label style="display:block; font-weight:700; margin-bottom:0.4rem;">揪團名稱</label>
                    <input id="group-title" value="大家一起點餐" placeholder="例如：週四午餐團" style="width:100%; padding:0.75rem; border:1px solid #cbd5e1; border-radius:10px; font-size:1rem;">
                </div>
                <button type="submit" id="create-group-btn" class="btn btn-primary btn-full btn-xl">
                    <i class="fa-solid fa-rocket"></i> 建立揪團並產生連結
                </button>
            </form>
        </div>
    </div>`;

    const extraScripts = `
    <script>
        document.getElementById('create-group-form').addEventListener('submit', async (e) => {
            e.preventDefault();
            const hostName = document.getElementById('host-name').value.trim();
            const title = document.getElementById('group-title').value.trim() || '大家一起點餐';
            const btn = document.getElementById('create-group-btn');
            btn.disabled = true;
            try {
                const res = await fetch('/api/group', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ hostName, title })
                });
                const data = await res.json();
                if (!data.ok) return Swal.fire('建立失敗', data.error || '請稍後再試', 'error');
                localStorage.setItem('linedine_member_name', hostName);
                location.href = '/group/' + data.group.group_id;
            } finally {
                btn.disabled = false;
            }
        });
    </script>`;

    return renderLayout({ title: '揪團點餐', settings, content, extraScripts });
}

export function renderGroupRoomPage(settings, group, menuItems) {
    const groupId = escapeHtml(group.group_id);
    const title = escapeHtml(group.title);
    const hostName = escapeHtml(group.host_name);
    const isOpen = group.status === 'Open';

    const menuCards = menuItems.map(item => {
        const isSoldOut = !item.in_stock;
        const name = escapeHtml(item.name);
        const cat = escapeHtml(item.category);
        return `
        <div style="background:#fff; border:1px solid #e2e8f0; border-radius:12px; padding:0.9rem; display:flex; justify-content:space-between; align-items:center; gap:0.75rem; opacity:${isSoldOut ? '0.5' : '1'};">
            <div>
                <div style="font-weight:700;">${name} <span style="font-size:0.78rem; color:#64748b;">(${cat})</span></div>
                <div style="color:#ea580c; font-weight:800; margin-top:0.2rem;">NT$ ${item.price}</div>
            </div>
            ${isSoldOut || !isOpen
                ? `<span style="font-size:0.8rem; color:#94a3b8; font-weight:700;">${!isOpen ? '已結單' : '已售完'}</span>`
                : `<button type="button" class="btn btn-primary group-add-btn"
                    data-id="${item.id}" data-name="${name}" data-price="${item.price}"
                    data-option-groups="${escapeHtml(JSON.stringify(item.optionGroups || []))}"
                    style="padding:0.45rem 0.9rem; border-radius:99px; font-size:0.88rem;">
                    + 點這道
                   </button>`
            }
        </div>`;
    }).join('');

    const content = `
    <div class="page-header">
        <div class="container">
            <h1><i class="fa-solid fa-people-group"></i> ${title}</h1>
            <p>主揪：${hostName} ｜ 團號：<strong>${groupId}</strong> ｜ 狀態：<strong>${isOpen ? '🟢 開放點餐中' : '🔒 已結單 (' + escapeHtml(group.order_number) + ')'}</strong></p>
            <div style="margin-top: 1rem;">
                <button type="button" onclick="copyGroupLink()" class="btn btn-outline" style="background:#fff; color:#1e293b;">
                    <i class="fa-solid fa-share-nodes"></i> 複製揪團連結分享給同事
                </button>
            </div>
        </div>
    </div>

    <div class="container" style="padding: 2rem 1rem 4rem; max-width: 1080px;">
        <div style="display: grid; grid-template-columns: repeat(auto-fit, minmax(320px, 1fr)); gap: 1.5rem; align-items: start;">
            <!-- 左側：選餐區 -->
            <div>
                <div class="glass-card" style="background:#fff; padding:1.25rem; border-radius:16px; box-shadow:0 4px 16px rgba(0,0,0,0.06); margin-bottom:1rem;">
                    <label style="display:block; font-weight:700; margin-bottom:0.4rem;">🙋 你的名字（會印在品項上方便發餐）</label>
                    <input id="member-name" placeholder="請先輸入你的名字，例如：阿明" style="width:100%; padding:0.65rem; border:1.5px solid #06C755; border-radius:10px; font-size:1rem;">
                </div>
                <div style="display:grid; gap:0.75rem;">
                    ${menuCards}
                </div>
            </div>

            <!-- 右側：即時團購車與主揪結單 -->
            <div class="glass-card" style="background:#fff; padding:1.5rem; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.08); position:sticky; top:90px;">
                <h3 style="margin-bottom:0.75rem;"><i class="fa-solid fa-receipt"></i> 大家的團購明細（即時同步）</h3>
                <div id="group-items-box" style="max-height:320px; overflow-y:auto; margin-bottom:1rem;"></div>
                <div style="display:flex; justify-content:space-between; font-size:1.25rem; font-weight:900; padding:0.8rem 0; border-top:2px dashed #e2e8f0;">
                    <span>全團總計</span>
                    <span style="color:#ea580c;">NT$ <span id="group-total">0</span></span>
                </div>

                ${isOpen ? `
                <div style="border-top:1px solid #e2e8f0; padding-top:1rem; margin-top:0.5rem;">
                    <h4 style="margin-bottom:0.6rem;">主揪統一結單</h4>
                    <select id="g-method" onchange="toggleGroupDelivery()" style="width:100%; padding:0.6rem; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:0.6rem;">
                        <option value="pickup">自取</option>
                        <option value="delivery">外送</option>
                        <option value="dine_in">內用</option>
                    </select>
                    <input id="g-phone" type="tel" placeholder="聯絡電話（外送必填）" style="display:none; width:100%; padding:0.6rem; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:0.6rem;">
                    <input id="g-address" placeholder="外送地址（外送必填）" style="display:none; width:100%; padding:0.6rem; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:0.6rem;">
                    <input id="g-notes" placeholder="整團備註（選填）" style="width:100%; padding:0.6rem; border:1px solid #cbd5e1; border-radius:8px; margin-bottom:0.8rem;">
                    <button type="button" id="g-checkout-btn" onclick="checkoutGroup()" class="btn btn-primary btn-full btn-xl">
                        <i class="fa-solid fa-check-double"></i> 統一送出整團訂單
                    </button>
                </div>` : `
                <div style="background:#f0fdf4; color:#166534; padding:1rem; border-radius:12px; font-weight:700; text-align:center;">
                    ✅ 本團已結單！取餐單號：${escapeHtml(group.order_number)}
                </div>`}
            </div>
        </div>
    </div>`;

    const extraScripts = `
    <script>
        const GROUP_ID = '${groupId}';
        const IS_OPEN = ${isOpen ? 'true' : 'false'};

        const memberInput = document.getElementById('member-name');
        memberInput.value = localStorage.getItem('linedine_member_name') || '';
        memberInput.addEventListener('input', () => {
            localStorage.setItem('linedine_member_name', memberInput.value.trim());
        });

        function copyGroupLink() {
            navigator.clipboard.writeText(location.href);
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '已複製揪團連結！', showConfirmButton: false, timer: 1600 });
        }

        function toggleGroupDelivery() {
            const m = document.getElementById('g-method').value;
            document.getElementById('g-phone').style.display = m === 'delivery' ? 'block' : 'none';
            document.getElementById('g-address').style.display = m === 'delivery' ? 'block' : 'none';
        }

        async function loadGroupState() {
            const res = await fetch('/api/group/' + GROUP_ID);
            const data = await res.json();
            if (!data.ok) return;
            const g = data.group;
            const box = document.getElementById('group-items-box');
            if (!g.items.length) {
                box.innerHTML = '<p style="color:#64748b; padding:0.75rem 0;">還沒有人點餐，快當第一個！</p>';
            } else {
                box.innerHTML = g.items.map(i => \`
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:0.55rem 0; border-bottom:1px solid #f1f5f9; font-size:0.92rem;">
                        <div>
                            <span style="background:#e0f2fe; color:#0369a1; font-size:0.75rem; font-weight:700; padding:2px 6px; border-radius:6px;">\${i.member_name}</span>
                            <strong style="margin-left:0.3rem;">\${i.item_name}</strong> x \${i.qty}
                        </div>
                        <div style="display:flex; align-items:center; gap:0.5rem;">
                            <strong>$\${i.price * i.qty}</strong>
                            \${g.status === 'Open' ? \`<button type="button" onclick="removeGroupItem(\${i.id})" style="border:none; background:none; color:#ef4444; cursor:pointer; font-weight:700;">&times;</button>\` : ''}
                        </div>
                    </div>
                \`).join('');
            }
            document.getElementById('group-total').textContent = g.totalAmount || 0;
            if (IS_OPEN && g.status !== 'Open') location.reload();
        }

        async function postGroupItem(itemId, name, price) {
            const memberName = memberInput.value.trim();
            if (!memberName) {
                memberInput.focus();
                return Swal.fire('請先輸入你的名字', '這樣發餐時才知道是誰點的喔！', 'warning');
            }
            const res = await fetch('/api/group/' + GROUP_ID + '/items', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ memberName, itemId, name, price, qty: 1 })
            });
            const data = await res.json();
            if (!data.ok) return Swal.fire('加入失敗', data.error, 'error');
            Swal.fire({ toast: true, position: 'top-end', icon: 'success', title: '已加入團購：' + name, showConfirmButton: false, timer: 1200 });
            loadGroupState();
        }

        async function removeGroupItem(rowId) {
            await fetch('/api/group/' + GROUP_ID + '/items/' + rowId, { method: 'DELETE' });
            loadGroupState();
        }

        async function checkoutGroup() {
            const diningMethod = document.getElementById('g-method').value;
            const phone = document.getElementById('g-phone').value.trim();
            const address = document.getElementById('g-address').value.trim();
            const notes = document.getElementById('g-notes').value.trim();
            if (diningMethod === 'delivery' && (!phone || !address)) {
                return Swal.fire('外送資訊不完整', '請填寫聯絡電話與外送地址', 'warning');
            }
            const btn = document.getElementById('g-checkout-btn');
            btn.disabled = true;
            try {
                const res = await fetch('/api/group/' + GROUP_ID + '/checkout', {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ diningMethod, phone, address, notes })
                });
                const data = await res.json();
                if (!data.ok) return Swal.fire('結單失敗', data.error, 'error');
                await Swal.fire('🎉 全團訂單已送出！', '取餐單號：' + data.order.order_number, 'success');
                location.reload();
            } finally {
                btn.disabled = false;
            }
        }

        document.querySelectorAll('.group-add-btn').forEach(btn => {
            btn.addEventListener('click', async () => {
                let optionGroups = [];
                try { optionGroups = JSON.parse(btn.dataset.optionGroups || '[]'); } catch (_) {}
                const id = Number(btn.dataset.id);
                const name = btn.dataset.name;
                const price = Number(btn.dataset.price);
                if (!optionGroups.length) return postGroupItem(id, name, price);

                const htmlGroups = optionGroups.map((g, gi) => {
                    const choices = (g.choices || []).map((c, ci) => {
                        const label = typeof c === 'string' ? c : (c.label || c.name || '');
                        return '<label style="display:inline-flex;align-items:center;gap:0.35rem;margin:0.25rem 0.45rem 0.25rem 0;padding:0.4rem 0.7rem;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;">' +
                            '<input type="radio" name="gopt_' + gi + '" value="' + label.replace(/"/g, '&quot;') + '" ' + (ci === 0 ? 'checked' : '') + '> ' + label + '</label>';
                    }).join('');
                    return '<div style="text-align:left;margin-bottom:0.8rem;"><div style="font-weight:700;margin-bottom:0.3rem;">' + (g.name || '選項') + '</div><div>' + choices + '</div></div>';
                }).join('');

                const res = await Swal.fire({
                    title: name,
                    html: htmlGroups,
                    showCancelButton: true,
                    confirmButtonText: '加入團購',
                    cancelButtonText: '取消',
                    confirmButtonColor: '#06C755',
                    preConfirm: () => {
                        const chosen = [];
                        let extra = 0;
                        optionGroups.forEach((_, gi) => {
                            const sel = document.querySelector('input[name="gopt_' + gi + '"]:checked');
                            if (sel) {
                                chosen.push(sel.value);
                                const m = sel.value.match(/\\+(\\d+)/);
                                if (m) extra += Number(m[1]);
                            }
                        });
                        return { chosen, extra };
                    }
                });
                if (!res.isConfirmed) return;
                const filtered = res.value.chosen.filter(x => x !== '正常');
                const finalName = filtered.length ? name + ' (' + filtered.join('/') + ')' : name;
                postGroupItem(id, finalName, price + res.value.extra);
            });
        });

        loadGroupState();
        setInterval(loadGroupState, 3000);
    </script>`;

    return renderLayout({ title: `${group.title} - 揪團點餐`, settings, content, extraScripts });
}
