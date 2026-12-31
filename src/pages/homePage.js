import { escapeHtml, renderLayout } from './layout.js';

export function renderHomePage(settings, menuItems) {
    const shopName = escapeHtml(settings.store_name || '瑞哥雞肉飯 (五股店)');
    const announcementTitle = escapeHtml(settings.announcement_title || '本日公告');
    const announcementSubtitle = escapeHtml(
        settings.announcement || '營業時間:週一~週五(10:30-14:00, 16:30-20:00)。周六(10:30~14:00)'
    ).replace(/\n/g, '<br>');
    const heroImage = escapeHtml(
        settings.hero_image_url || 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=1920&q=80'
    );

    const featuredItems = menuItems.slice(0, 3);
    const featuredCards = featuredItems.map(item => {
        const isSoldOut = !item.in_stock;
        const name = escapeHtml(item.name);
        const desc = escapeHtml(item.description);
        const cat = escapeHtml(item.category);
        const img = escapeHtml(item.image);

        return `
        <div class="menu-card${isSoldOut ? ' sold-out' : ''}">
            <div class="card-img-container">
                <img src="${img}" alt="${name}" class="card-img">
                <div class="card-tag">人氣推薦</div>
                ${isSoldOut ? '<div class="sold-out-overlay"><span>已售完</span></div>' : ''}
            </div>
            <div class="card-body">
                <div class="card-header">
                    <h3 class="card-title">${name}</h3>
                    <span class="card-price">NT$ ${item.price}</span>
                </div>
                <p class="card-desc">${desc}</p>
                ${isSoldOut
                    ? '<button class="btn btn-full sold-out-btn" disabled><i class="fa-solid fa-ban"></i> 已售完</button>'
                    : `<button class="btn btn-primary btn-full btn-xl add-to-cart" data-id="${item.id}" data-name="${name}" data-category="${cat}" data-price="${item.price}" data-image="${img}" data-option-groups="${escapeHtml(JSON.stringify(item.optionGroups || []))}">
                        <i class="fa-solid fa-cart-plus"></i> 加入購物車
                       </button>`
                }
            </div>
        </div>`;
    }).join('');

    const content = `
    <style>
        .hero-section {
            background-image: url('${heroImage}');
        }
        @media (max-width: 768px) {
            .hero-section {
                background-attachment: scroll !important;
                background-size: cover;
                background-position: center bottom;
            }
        }
    </style>

    <section class="hero-section">
        <div class="hero-overlay"></div>
        <div class="container hero-content">
            <div class="hero-text glass-panel">
                <h1 class="hero-title">${announcementTitle}<br><span>${shopName}</span></h1>
                <p class="hero-subtitle">${announcementSubtitle}</p>
                <div class="hero-actions">
                    <a href="/menu" class="btn btn-primary btn-lg">立即點餐 <i class="fa-solid fa-arrow-right"></i></a>
                    <a href="#featured" class="btn btn-outline btn-lg">人氣推薦</a>
                </div>
            </div>
        </div>
    </section>

    <section id="featured" class="featured-section container">
        <div class="section-header">
            <h2 class="section-title">瑞哥激推</h2>
            <p class="section-desc">不知道吃什麼？跟著五股鄉親點就對了！</p>
        </div>

        <div class="menu-grid">
            ${featuredCards}
        </div>

        <div class="text-center" style="margin-top: 3rem;">
            <a href="/menu" class="btn btn-secondary">查看完整菜單</a>
        </div>
    </section>

    <section class="feature-highlights">
        <div class="container highlights-grid">
            <div class="highlight-item glass-card">
                <div class="highlight-icon"><i class="fa-solid fa-drumstick-bite"></i></div>
                <h3>嚴選食材</h3>
                <p>每日產地直送溫體雞，肉質鮮甜軟嫩，去骨處理方便食用。</p>
            </div>
            <div class="highlight-item glass-card">
                <div class="highlight-icon"><i class="fa-solid fa-fire-burner"></i></div>
                <h3>獨門秘製</h3>
                <p>傳承古法提煉紅蔥油，淋上特調醬油膏，鹹香對味。</p>
            </div>
            <div class="highlight-item glass-card">
                <div class="highlight-icon"><i class="fa-solid fa-seedling"></i></div>
                <h3>安心農產</h3>
                <p>採用台灣在地一等米，米粒Q彈飽滿，完美吸附醬汁精華。</p>
            </div>
        </div>
    </section>`;

    return renderLayout({ title: '首頁', settings, content });
}
