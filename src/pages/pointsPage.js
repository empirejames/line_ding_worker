import { renderLayout } from './layout.js';

export function renderPointsPage(settings) {
    const content = `
    <div class="page-header">
        <div class="container">
            <h1><i class="fa-solid fa-gift"></i> 會員集點卡 & 幸運抽獎</h1>
            <p>每消費滿 $100 自動累積 1 點，並贈送 1 張當月抽獎券！</p>
        </div>
    </div>

    <div class="container" style="padding: 2rem 1rem 4rem; max-width: 820px;">
        <div class="glass-card" style="background:#fff; padding:1.5rem; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.06); margin-bottom:1.5rem;">
            <div style="display:flex; gap:0.6rem; flex-wrap:wrap; align-items:center;">
                <input id="member-phone" type="tel" placeholder="請輸入您的手機號碼查詢點數與抽獎券" style="flex:1; min-width:220px; padding:0.75rem; border:1.5px solid #06C755; border-radius:10px; font-size:1rem;">
                <button type="button" onclick="loadMemberData()" class="btn btn-primary" style="padding:0.75rem 1.5rem;">查詢</button>
            </div>
        </div>

        <div id="member-dashboard" style="display:none;">
            <!-- 集點卡 -->
            <div class="glass-card" style="background: linear-gradient(135deg, #1e293b, #0f172a); color:#fff; padding:1.75rem; border-radius:18px; margin-bottom:1.5rem;">
                <div style="display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:0.75rem;">
                    <div>
                        <div style="font-size:0.85rem; opacity:0.8;">我的會員點數</div>
                        <div style="font-size:2.4rem; font-weight:900; color:#4ade80;"><span id="pts-val">0</span> <span style="font-size:1rem;">點</span></div>
                    </div>
                    <div style="text-align:right; font-size:0.9rem; opacity:0.85;">
                        累積消費：NT$ <span id="spent-val">0</span>
                    </div>
                </div>
                <div id="stamp-grid" style="display:grid; grid-template-columns: repeat(5, 1fr); gap:0.6rem; margin-top:1.25rem;"></div>
                <div style="display:flex; gap:0.6rem; flex-wrap:wrap; margin-top:1.25rem;">
                    <button type="button" onclick="redeemPts(5, '精選小菜乙份')" class="btn" style="background:#06C755; color:#fff; border:none; padding:0.6rem 1.1rem; border-radius:10px; cursor:pointer; font-weight:700;">🎁 5 點兌換：小菜乙份</button>
                    <button type="button" onclick="redeemPts(10, '折抵 $100 元')" class="btn" style="background:#f59e0b; color:#fff; border:none; padding:0.6rem 1.1rem; border-radius:10px; cursor:pointer; font-weight:700;">🔥 10 點兌換：折抵 $100</button>
                </div>
            </div>

            <!-- 我的抽獎券 -->
            <div class="glass-card" style="background:#fff; padding:1.5rem; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.06); margin-bottom:1.5rem;">
                <h3 style="margin-bottom:0.8rem;"><i class="fa-solid fa-ticket"></i> 我的本月抽獎券 (<span id="draw-month"></span>)</h3>
                <div id="my-tickets-box"></div>
            </div>
        </div>

        <!-- 本月中獎名單 -->
        <div class="glass-card" style="background:#fff; padding:1.5rem; border-radius:16px; box-shadow:0 4px 20px rgba(0,0,0,0.06);">
            <h3 style="margin-bottom:0.8rem;"><i class="fa-solid fa-trophy" style="color:#f59e0b;"></i> 本月中獎公告</h3>
            <div id="winners-box" style="color:#64748b;">載入中...</div>
        </div>
    </div>`;

    const extraScripts = `
    <script>
        const phoneInput = document.getElementById('member-phone');
        phoneInput.value = localStorage.getItem('linedine_member_phone') || '';

        async function loadMemberData() {
            const phone = phoneInput.value.trim();
            if (phone) localStorage.setItem('linedine_member_phone', phone);

            const res = await fetch('/api/points?phone=' + encodeURIComponent(phone));
            const data = await res.json();
            if (!data.ok) return;

            document.getElementById('draw-month').textContent = data.month;
            const winnersBox = document.getElementById('winners-box');
            if (!data.winners.length) {
                winnersBox.innerHTML = '<p style="color:#64748b;">本月尚未開獎，敬請期待！</p>';
            } else {
                winnersBox.innerHTML = data.winners.map(w => \`
                    <div style="display:flex; justify-content:space-between; padding:0.55rem 0; border-bottom:1px solid #f1f5f9;">
                        <span><strong>\${w.serial_number}</strong> · \${w.customer_name || '幸運顧客'}</span>
                        <span style="color:#ea580c; font-weight:700;">🏆 \${w.prize_name} \${w.is_redeemed ? '(已兌換)' : ''}</span>
                    </div>
                \`).join('');
            }

            if (!phone) return;
            document.getElementById('member-dashboard').style.display = 'block';
            const pts = data.member.points || 0;
            document.getElementById('pts-val').textContent = pts;
            document.getElementById('spent-val').textContent = data.member.total_spent || 0;

            // 10格集點卡視覺
            const filled = pts % 10 === 0 && pts > 0 ? 10 : pts % 10;
            let stampsHtml = '';
            for (let i = 1; i <= 10; i++) {
                const active = i <= filled;
                stampsHtml += \`<div style="height:46px; border-radius:10px; display:flex; align-items:center; justify-content:center; font-weight:800; background:\${active ? '#06C755' : 'rgba(255,255,255,0.1)'}; color:#fff;">\${active ? '★' : i}</div>\`;
            }
            document.getElementById('stamp-grid').innerHTML = stampsHtml;

            const tBox = document.getElementById('my-tickets-box');
            if (!data.tickets.length) {
                tBox.innerHTML = '<p style="color:#64748b;">本月尚未取得抽獎券，單筆消費滿 $100 並填寫手機即可獲得！</p>';
            } else {
                tBox.innerHTML = data.tickets.map(t => \`
                    <div style="display:flex; justify-content:space-between; align-items:center; padding:0.65rem 0.9rem; border-radius:10px; margin-bottom:0.5rem; background:\${t.is_winner ? '#fef3c7' : '#f8fafc'}; border:1px solid \${t.is_winner ? '#f59e0b' : '#e2e8f0'};">
                        <div>
                            <strong>🎟️ \${t.serial_number}</strong>
                            <div style="font-size:0.8rem; color:#64748b;">訂單：\${t.order_number}</div>
                        </div>
                        <div style="font-weight:700; color:\${t.is_winner ? '#b45309' : '#64748b'};">
                            \${t.is_winner ? '🎉 中獎：' + t.prize_name + (t.is_redeemed ? ' (已核銷)' : ' (請出示櫃檯核銷)') : '等待開獎'}
                        </div>
                    </div>
                \`).join('');
            }
        }

        async function redeemPts(cost, label) {
            const phone = phoneInput.value.trim();
            if (!phone) return Swal.fire('請先輸入手機號碼', '', 'warning');
            const ok = await Swal.fire({ title: '確定兌換「' + label + '」？', text: '將扣除 ' + cost + ' 點', showCancelButton: true, confirmButtonText: '確定兌換', cancelButtonText: '取消' });
            if (!ok.isConfirmed) return;

            const res = await fetch('/api/points/redeem', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ phone, cost })
            });
            const data = await res.json();
            if (!data.ok) return Swal.fire('兌換失敗', data.error, 'error');
            await Swal.fire('🎉 兌換成功！', '請向店員出示兌換碼：<strong>' + data.redeemCode + '</strong>', 'success');
            loadMemberData();
        }

        loadMemberData();
    </script>`;

    return renderLayout({ title: '會員集點與抽獎', settings, content, extraScripts });
}
