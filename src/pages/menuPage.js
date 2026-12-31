import { escapeHtml, renderLayout } from './layout.js';

export function renderMenuPage(settings, menuItems) {
    const categories = [...new Set(menuItems.map(i => i.category))];
    const filterButtons = [
        '<button class="filter-btn active" data-filter="all">全部餐點</button>',
        ...categories.map(cat => `<button class="filter-btn" data-filter="${escapeHtml(cat)}">${escapeHtml(cat)}</button>`)
    ].join('');

    const cards = menuItems.map(item => {
        const isSoldOut = !item.in_stock;
        const name = escapeHtml(item.name);
        const cat = escapeHtml(item.category);
        const desc = escapeHtml(item.description);
        const img = escapeHtml(item.image);

        return `
        <div class="menu-card${isSoldOut ? ' sold-out' : ''}" data-category="${cat}">
            <div class="card-img-container">
                <img src="${img}" alt="${name}" class="card-img">
                ${isSoldOut ? '<div class="sold-out-overlay"><span>已售完</span></div>' : ''}
            </div>
            <div class="card-body">
                <div class="card-header">
                    <div>
                        <h3 class="card-title">${name}</h3>
                    </div>
                    <span class="card-price">NT$ ${item.price}</span>
                </div>
                <span class="category-badge">${cat}</span>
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
    <div class="page-header">
        <div class="container">
            <h1>瑞哥私房菜單</h1>
            <p>保證讓你吃好吃滿，沒吃飽不准走！</p>
        </div>
    </div>

    <div class="container menu-page-content">
        <div class="category-filters">
            ${filterButtons}
        </div>
        <div class="menu-grid full-menu">
            ${cards}
        </div>
    </div>`;

    const extraScripts = `
    <script>
        document.addEventListener('DOMContentLoaded', () => {
            const filterBtns = document.querySelectorAll('.filter-btn');
            const menuCards = document.querySelectorAll('.menu-card');
            filterBtns.forEach(btn => {
                btn.addEventListener('click', () => {
                    filterBtns.forEach(b => b.classList.remove('active'));
                    btn.classList.add('active');
                    const filterValue = btn.getAttribute('data-filter');
                    menuCards.forEach(card => {
                        if (filterValue === 'all' || card.getAttribute('data-category') === filterValue) {
                            card.style.display = 'block';
                        } else {
                            card.style.display = 'none';
                        }
                    });
                });
            });
        });
    </script>`;

    return renderLayout({ title: '最新菜單', settings, content, extraScripts });
}
