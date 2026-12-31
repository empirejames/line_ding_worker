export function escapeHtml(str) {
    return String(str ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

export function renderLayout({ title, settings, content, extraScripts = '' }) {
    const shopName = escapeHtml(settings.store_name || '瑞哥雞肉飯 (五股店)');
    const address = escapeHtml(settings.address || '新莊區五權一路50號');
    const phone = escapeHtml(settings.phone || '02-2345-6789');
    const openTime = escapeHtml(settings.open_time || '11:00');
    const closeTime = escapeHtml(settings.close_time || '20:00');
    const liffId = escapeHtml(settings.liff_id || '');

    return `<!DOCTYPE html>
<html lang="zh-TW">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0, maximum-scale=1.0, user-scalable=no, viewport-fit=cover">
    <title>${escapeHtml(title)} | ${shopName}</title>
    <link href="https://fonts.googleapis.com/css2?family=Noto+Sans+TC:wght@300;400;500;700;900&display=swap" rel="stylesheet">
    <link rel="stylesheet" href="/css/style.css">
    <link rel="stylesheet" href="https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css">
    <script charset="utf-8" src="https://static.line-scdn.net/liff/edge/2/sdk.js"></script>
    <script>
        window.lineUserProfile = null;
        (function() {
            const urlParams = new URLSearchParams(window.location.search);
            const tableNo = urlParams.get('table');
            if (tableNo) sessionStorage.setItem('dineInTable', tableNo);
        })();

        document.addEventListener('DOMContentLoaded', async () => {
            const liffId = '${liffId}';
            if (!liffId || typeof liff === 'undefined') return;
            try {
                await liff.init({ liffId });
                if (liff.isLoggedIn()) {
                    window.lineUserProfile = await liff.getProfile();
                    const nameInput = document.getElementById('cust-name');
                    if (nameInput && !nameInput.value) {
                        nameInput.value = window.lineUserProfile.displayName || '';
                    }
                } else if (liff.isInClient()) {
                    liff.login();
                }
            } catch (e) {
                console.warn('[LIFF] init skipped:', e.message);
            }
        });
    </script>
</head>
<body>
    <header class="navbar">
        <div class="container nav-container">
            <a href="/" class="logo">
                <i class="fa-solid fa-bowl-rice"></i>
                ${shopName}
            </a>
            <nav class="nav-links">
                <a href="/">首頁</a>
                <a href="/menu">美味菜單</a>
                <a href="/group" style="color: #ea580c; font-weight: 700;"><i class="fa-solid fa-people-group"></i> 揪團點餐</a>
                <a href="/points"><i class="fa-solid fa-gift"></i> 集點抽獎</a>
                <a href="/history"><i class="fa-solid fa-magnifying-glass"></i> 查單進度</a>
                <a href="/cart">購物車</a>
                <a href="/admin">店家後台</a>
            </nav>
            <div class="nav-actions">
                <a href="/cart" class="cart-btn standalone">
                    <i class="fa-solid fa-cart-shopping"></i>
                    <span id="cart-badge" class="badge">0</span>
                </a>
                <button class="mobile-toggle" id="mobile-toggle" aria-label="選單">
                    <i class="fa-solid fa-bars"></i>
                </button>
            </div>
        </div>
    </header>

    <main class="main-content">
        ${content}
    </main>

    <footer class="footer">
        <div class="container">
            <div class="footer-content">
                <div class="footer-brand">
                    <h3>${shopName}</h3>
                    <p>五股鄉親認證的好味道！每天去市場親自挑的溫體雞，配上祖傳秘製紅蔥油，瑞哥拍胸脯保證，好吃才敢大聲！</p>
                </div>
                <div class="footer-links">
                    <h4>快速連結</h4>
                    <ul>
                        <li><a href="/">首頁</a></li>
                        <li><a href="/menu">線上點餐</a></li>
                        <li><a href="/cart">結帳購物車</a></li>
                        <li><a href="/checkin">員工 GPS 打卡</a></li>
                        <li><a href="/admin">店家接單後台</a></li>
                    </ul>
                </div>
                <div class="footer-contact">
                    <h4>聯絡我們</h4>
                    <p><i class="fa-solid fa-location-dot"></i> ${address}</p>
                    <p><i class="fa-solid fa-phone"></i> ${phone}</p>
                    <p><i class="fa-solid fa-clock"></i> 營業時間：${openTime} - ${closeTime}</p>
                </div>
            </div>
            <div class="footer-bottom">
                <p>&copy; 2026 ${shopName}. All rights reserved.</p>
            </div>
        </div>
    </footer>

    <script src="https://cdn.jsdelivr.net/npm/sweetalert2@11"></script>
    <script>
        const toggleBtn = document.getElementById('mobile-toggle');
        const navLinks = document.querySelector('.nav-links');
        if (toggleBtn && navLinks) {
            toggleBtn.addEventListener('click', () => navLinks.classList.toggle('active'));
        }

        const CART_KEY = 'linedine_worker_cart';
        window.CartStore = {
            get() {
                try { return JSON.parse(localStorage.getItem(CART_KEY) || '[]'); } catch { return []; }
            },
            save(items) {
                localStorage.setItem(CART_KEY, JSON.stringify(items));
                this.updateBadge();
            },
            add(item) {
                const items = this.get();
                const key = item.id + '::' + (item.optionsText || '');
                const existing = items.find(i => (i.id + '::' + (i.optionsText || '')) === key);
                if (existing) existing.qty += (item.qty || 1);
                else items.push({ ...item, qty: item.qty || 1 });
                this.save(items);
                Swal.fire({
                    toast: true,
                    position: 'top-end',
                    icon: 'success',
                    title: '已加入：' + item.name + (item.optionsText ? ' (' + item.optionsText + ')' : ''),
                    showConfirmButton: false,
                    timer: 1400
                });
            },
            updateBadge() {
                const badge = document.getElementById('cart-badge');
                if (!badge) return;
                const count = this.get().reduce((s, i) => s + (i.qty || 1), 0);
                badge.textContent = count;
            }
        };

        async function openOptionsModal(item, optionGroups) {
            const htmlGroups = optionGroups.map((g, gi) => {
                const choices = (g.choices || []).map((c, ci) => {
                    const label = typeof c === 'string' ? c : (c.label || c.name || '');
                    const checked = ci === 0 ? 'checked' : '';
                    return '<label style="display:inline-flex;align-items:center;gap:0.35rem;margin:0.25rem 0.45rem 0.25rem 0;padding:0.4rem 0.7rem;border:1px solid #cbd5e1;border-radius:8px;cursor:pointer;">' +
                        '<input type="radio" name="opt_g_' + gi + '" value="' + label.replace(/"/g, '&quot;') + '" ' + checked + '> ' + label +
                        '</label>';
                }).join('');
                return '<div style="text-align:left;margin-bottom:0.9rem;"><div style="font-weight:700;margin-bottom:0.35rem;">' + (g.name || '選項') + '</div><div>' + choices + '</div></div>';
            }).join('');

            const res = await Swal.fire({
                title: item.name,
                html: htmlGroups,
                showCancelButton: true,
                confirmButtonText: '加入購物車',
                cancelButtonText: '取消',
                confirmButtonColor: '#06C755',
                preConfirm: () => {
                    const chosen = [];
                    let extraPrice = 0;
                    optionGroups.forEach((_, gi) => {
                        const sel = document.querySelector('input[name="opt_g_' + gi + '"]:checked');
                        if (sel) {
                            const val = sel.value;
                            chosen.push(val);
                            const m = val.match(/\\+(\\d+)/);
                            if (m) extraPrice += Number(m[1]);
                        }
                    });
                    return { chosen, extraPrice };
                }
            });
            if (!res.isConfirmed) return;
            const filtered = res.value.chosen.filter(x => x !== '正常');
            window.CartStore.add({
                ...item,
                name: filtered.length ? item.name + ' (' + filtered.join('/') + ')' : item.name,
                price: item.price + res.value.extraPrice,
                optionsText: res.value.chosen.join('/')
            });
        }

        document.addEventListener('DOMContentLoaded', () => {
            window.CartStore.updateBadge();
            document.querySelectorAll('.add-to-cart').forEach(btn => {
                btn.addEventListener('click', () => {
                    let optionGroups = [];
                    try { optionGroups = JSON.parse(btn.dataset.optionGroups || '[]'); } catch (_) {}
                    const item = {
                        id: Number(btn.dataset.id),
                        name: btn.dataset.name,
                        category: btn.dataset.category,
                        price: Number(btn.dataset.price),
                        image: btn.dataset.image
                    };
                    if (optionGroups.length > 0) openOptionsModal(item, optionGroups);
                    else window.CartStore.add(item);
                });
            });
        });
    </script>
    ${extraScripts}
</body>
</html>`;
}
