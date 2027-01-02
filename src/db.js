// D1 資料庫層：無常駐連線，透過 env.DB 直接執行 SQLite 查詢

let schemaReady = false;
const DEFAULT_IMG = 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=800&q=80';

export async function ensureSchema(db) {
    if (schemaReady) return;

    await db.batch([
        db.prepare(`CREATE TABLE IF NOT EXISTS settings (
            key TEXT PRIMARY KEY,
            value TEXT NOT NULL,
            updated_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS menu_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            category TEXT NOT NULL DEFAULT '主食',
            price INTEGER NOT NULL,
            description TEXT DEFAULT '',
            image TEXT DEFAULT '${DEFAULT_IMG}',
            in_stock INTEGER NOT NULL DEFAULT 1,
            stock_count INTEGER NOT NULL DEFAULT -1,
            option_groups_json TEXT NOT NULL DEFAULT '[]',
            sort_order INTEGER NOT NULL DEFAULT 0
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            order_number TEXT UNIQUE NOT NULL,
            dining_method TEXT NOT NULL DEFAULT 'pickup',
            table_number TEXT DEFAULT '',
            customer_name TEXT DEFAULT '',
            customer_phone TEXT DEFAULT '',
            customer_address TEXT DEFAULT '',
            notes TEXT DEFAULT '',
            items_json TEXT NOT NULL,
            total_amount INTEGER NOT NULL,
            line_user_id TEXT DEFAULT '',
            line_display_name TEXT DEFAULT '',
            status TEXT NOT NULL DEFAULT 'pending',
            is_printed INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS group_orders (
            group_id TEXT PRIMARY KEY,
            host_name TEXT NOT NULL,
            title TEXT NOT NULL DEFAULT '辦公室揪團',
            status TEXT NOT NULL DEFAULT 'Open',
            order_number TEXT DEFAULT '',
            created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS group_items (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            group_id TEXT NOT NULL,
            member_name TEXT NOT NULL,
            item_id INTEGER,
            item_name TEXT NOT NULL,
            price INTEGER NOT NULL,
            qty INTEGER NOT NULL DEFAULT 1,
            created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS members (
            phone TEXT PRIMARY KEY,
            name TEXT DEFAULT '',
            points INTEGER NOT NULL DEFAULT 0,
            total_spent INTEGER NOT NULL DEFAULT 0,
            updated_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS lottery_tickets (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            serial_number TEXT UNIQUE NOT NULL,
            month TEXT NOT NULL,
            phone TEXT NOT NULL,
            customer_name TEXT DEFAULT '',
            order_number TEXT DEFAULT '',
            prize_name TEXT DEFAULT '',
            is_winner INTEGER NOT NULL DEFAULT 0,
            is_redeemed INTEGER NOT NULL DEFAULT 0,
            created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS attendance_logs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            employee_name TEXT NOT NULL,
            action TEXT NOT NULL,
            lat REAL NOT NULL,
            lng REAL NOT NULL,
            distance_meters INTEGER NOT NULL,
            created_at TEXT DEFAULT (datetime('now'))
        )`),
        db.prepare(`CREATE TABLE IF NOT EXISTS promo_codes (
            code TEXT PRIMARY KEY,
            discount_type TEXT NOT NULL DEFAULT 'fixed',
            discount_value INTEGER NOT NULL DEFAULT 0,
            min_amount INTEGER NOT NULL DEFAULT 0,
            active INTEGER NOT NULL DEFAULT 1,
            created_at TEXT DEFAULT (datetime('now'))
        )`)
    ]);

    // 若舊表尚未有 image / stock_count / option_groups_json 欄位，安全補上
    try { await db.prepare(`ALTER TABLE menu_items ADD COLUMN image TEXT DEFAULT '${DEFAULT_IMG}'`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE menu_items ADD COLUMN stock_count INTEGER NOT NULL DEFAULT -1`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE menu_items ADD COLUMN option_groups_json TEXT NOT NULL DEFAULT '[]'`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN line_user_id TEXT DEFAULT ''`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN line_display_name TEXT DEFAULT ''`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN pickup_time TEXT DEFAULT '盡快'`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN promo_code TEXT DEFAULT ''`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN discount_amount INTEGER NOT NULL DEFAULT 0`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN payment_method TEXT NOT NULL DEFAULT 'Cash'`).run(); } catch (_) {}
    try { await db.prepare(`ALTER TABLE orders ADD COLUMN payment_status TEXT NOT NULL DEFAULT 'unpaid'`).run(); } catch (_) {}

    // 預設設定寫入資料庫（取代本地設定檔）
    const defaultSettings = [
        ['store_name', '瑞哥雞肉飯 (五股店)'],
        ['announcement_title', '本日公告'],
        ['announcement', '營業時間:週一~週五(10:30-14:00, 16:30-20:00)。周六(10:30~14:00)'],
        ['hero_image_url', 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=1920&q=80'],
        ['address', '新莊區五權一路50號'],
        ['phone', '02-2345-6789'],
        ['open_time', '11:00'],
        ['close_time', '20:00'],
        ['shop_lat', '25.0658841'],
        ['shop_lng', '121.4581752'],
        ['delivery_radius', '3000'],
        ['checkin_radius', '200'],
        ['admin_password', '123456'],
        ['linepay_sandbox', 'true'],
        ['ai_keywords', '菜單,點餐,價格,多少錢,營業,幾點,公休,地址,哪裡,電話,外送,還有嗎,賣完,售完,揪團,集點,抽獎,優惠,查單'],
        ['ai_custom_rules', '只回答營業時間、地址電話、菜單價格、售完狀態、外送範圍與點餐連結；若遇改單、客訴或無法回答的問題，請回傳 [NO_REPLY]。'],
        ['busy_mode_enabled', 'false'],
        ['busy_start_time', '11:30'],
        ['busy_end_time', '12:30'],
        ['busy_reply_message', '您好！目前正值尖峰忙碌時段，店內人手較忙無法即時看訊息，預計 12:30 後店內有空檔時再為您回覆訊息，感謝您的體諒！'],
        ['is_open', 'true'],
        ['paper_width', '80']
    ];
    await db.batch(
        defaultSettings.map(([k, v]) =>
            db.prepare('INSERT OR IGNORE INTO settings (key, value) VALUES (?, ?)').bind(k, v)
        )
    );

    // 預設菜單寫入資料庫
    const existingMenu = await db.prepare('SELECT id FROM menu_items LIMIT 1').first();
    if (!existingMenu) {
        const seedItems = [
            ['招牌手撕雞肉飯 (大)', '主食', 85, '嚴選去骨雞腿絲搭配特製油蔥醬，五股鄉親必點！', 'https://images.unsplash.com/photo-1604908176997-125f25cc6f3d?auto=format&fit=crop&w=800&q=80', 1, 1],
            ['香滷控肉飯', '主食', 95, '入口即化五花肉，附酸菜與半顆滷蛋', 'https://images.unsplash.com/photo-1555126634-323283e090fa?auto=format&fit=crop&w=800&q=80', 1, 2],
            ['燙青菜 (地瓜葉)', '小菜', 40, '淋上蒜香雞油，清爽解膩', 'https://images.unsplash.com/photo-1540420773420-3366772f4999?auto=format&fit=crop&w=800&q=80', 1, 3],
            ['古早味滷豆腐', '小菜', 30, '慢火滷製入味，滑嫩多汁', 'https://images.unsplash.com/photo-1546069901-ba9599a7e63c?auto=format&fit=crop&w=800&q=80', 1, 4],
            ['無糖冷泡烏龍茶', '湯品', 35, '台灣高山茶葉冷泡回甘', 'https://images.unsplash.com/photo-1556679343-c7306c1976bc?auto=format&fit=crop&w=800&q=80', 1, 5]
        ];
        await db.batch(
            seedItems.map(item =>
                db.prepare('INSERT INTO menu_items (name, category, price, description, image, in_stock, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?)')
                  .bind(...item)
            )
        );
    }

    schemaReady = true;
}

export async function getSettings(db) {
    const { results } = await db.prepare('SELECT key, value FROM settings').all();
    const map = {};
    for (const row of results) {
        map[row.key] = row.value;
    }
    return map;
}

export async function updateSettings(db, updates) {
    const stmts = Object.entries(updates).map(([key, value]) =>
        db.prepare(`INSERT INTO settings (key, value, updated_at)
                    VALUES (?, ?, datetime('now'))
                    ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = datetime('now')`)
          .bind(key, String(value))
    );
    if (stmts.length > 0) await db.batch(stmts);
    return getSettings(db);
}

export async function getMenu(db) {
    const { results } = await db.prepare('SELECT * FROM menu_items ORDER BY sort_order ASC, id ASC').all();
    return results.map(item => {
        let optionGroups = [];
        try { optionGroups = JSON.parse(item.option_groups_json || '[]'); } catch (_) {}
        return {
            ...item,
            image: item.image || DEFAULT_IMG,
            stock_count: item.stock_count ?? -1,
            optionGroups
        };
    });
}

export async function addMenuItem(db, { name, category, price, description, image, stock_count, optionGroups }) {
    const stockVal = stock_count !== undefined && stock_count !== '' ? Number(stock_count) : -1;
    const inStock = stockVal === 0 ? 0 : 1;
    const optJson = JSON.stringify(Array.isArray(optionGroups) ? optionGroups : []);
    const res = await db.prepare(
        'INSERT INTO menu_items (name, category, price, description, image, in_stock, stock_count, option_groups_json, sort_order) VALUES (?, ?, ?, ?, ?, ?, ?, ?, 99)'
    ).bind(name, category || '主食', Number(price), description || '', image || DEFAULT_IMG, inStock, stockVal, optJson).run();
    return res.meta?.last_row_id;
}

export async function updateMenuItem(db, id, { name, category, price, description, image, stock_count, optionGroups, in_stock }) {
    const stockVal = stock_count !== undefined && stock_count !== '' ? Number(stock_count) : -1;
    const inStockVal = stockVal === 0 ? 0 : (in_stock !== undefined ? (in_stock ? 1 : 0) : 1);
    const optJson = JSON.stringify(Array.isArray(optionGroups) ? optionGroups : []);
    await db.prepare(
        `UPDATE menu_items
         SET name = ?, category = ?, price = ?, description = ?, image = ?, in_stock = ?, stock_count = ?, option_groups_json = ?
         WHERE id = ?`
    ).bind(
        name,
        category || '主食',
        Number(price),
        description || '',
        image || DEFAULT_IMG,
        inStockVal,
        stockVal,
        optJson,
        Number(id)
    ).run();
}

export async function deleteMenuItem(db, id) {
    await db.prepare('DELETE FROM menu_items WHERE id = ?').bind(Number(id)).run();
}

export async function reorderMenuItems(db, orderedIds) {
    const ids = Array.isArray(orderedIds) ? orderedIds : [];
    const stmts = ids.map((id, idx) =>
        db.prepare('UPDATE menu_items SET sort_order = ? WHERE id = ?').bind(idx + 1, Number(id))
    );
    if (stmts.length > 0) await db.batch(stmts);
}

export async function toggleMenuStock(db, id, inStock) {
    await db.prepare('UPDATE menu_items SET in_stock = ? WHERE id = ?').bind(inStock ? 1 : 0, Number(id)).run();
}

export async function createOrder(db, payload) {
    const now = new Date();
    const twTime = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    const ymd = twTime.toISOString().slice(2, 10).replace(/-/g, '');
    const rand = String(Math.floor(1000 + Math.random() * 9000));
    const orderNumber = `LD-${ymd}-${rand}`;

    const items = Array.isArray(payload.items) ? payload.items : [];
    const subtotal = items.reduce((sum, item) => sum + Number(item.price) * Number(item.qty || 1), 0);

    let promoCode = String(payload.promoCode || '').trim().toUpperCase();
    let discountAmount = 0;
    if (promoCode) {
        const check = await validatePromoCode(db, promoCode, subtotal);
        if (check.valid) {
            discountAmount = check.discountAmount;
        } else {
            promoCode = '';
        }
    }
    const totalAmount = Math.max(0, subtotal - discountAmount);

    await db.prepare(
        `INSERT INTO orders (
            order_number, dining_method, table_number, customer_name, customer_phone,
            customer_address, notes, pickup_time, promo_code, discount_amount,
            payment_method, payment_status, items_json, total_amount, line_user_id, line_display_name, status, is_printed
        ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'unpaid', ?, ?, ?, ?, 'pending', 0)`
    ).bind(
        orderNumber,
        payload.diningMethod || 'pickup',
        payload.tableNumber || '',
        payload.name || payload.lineDisplayName || '顧客',
        payload.phone || '',
        payload.address || '',
        payload.notes || '',
        payload.pickupTime || '盡快',
        promoCode,
        discountAmount,
        payload.paymentMethod || 'Cash',
        JSON.stringify(items),
        totalAmount,
        payload.lineUserId || '',
        payload.lineDisplayName || ''
    ).run();

    // 自動扣減有限量設定之庫存 (stock_count >= 0)
    const stockUpdates = items
        .filter(i => i.id)
        .map(i =>
            db.prepare(
                `UPDATE menu_items
                 SET stock_count = CASE WHEN stock_count >= 0 THEN MAX(0, stock_count - ?) ELSE stock_count END,
                     in_stock = CASE WHEN stock_count >= 0 AND (stock_count - ?) <= 0 THEN 0 ELSE in_stock END
                 WHERE id = ?`
            ).bind(Number(i.qty || 1), Number(i.qty || 1), Number(i.id))
        );
    if (stockUpdates.length > 0) await db.batch(stockUpdates);

    // 若有填寫手機號碼（>=8碼），自動累計集點（每滿$100得1點）並發放當月抽獎券（滿$100贈1張）
    let pointsEarned = 0;
    let ticketSerial = '';
    const cleanPhone = String(payload.phone || '').replace(/\D/g, '');
    if (cleanPhone.length >= 8 && totalAmount >= 100) {
        pointsEarned = Math.floor(totalAmount / 100);
        await db.prepare(
            `INSERT INTO members (phone, name, points, total_spent, updated_at)
             VALUES (?, ?, ?, ?, datetime('now'))
             ON CONFLICT(phone) DO UPDATE SET
                name = CASE WHEN excluded.name != '' THEN excluded.name ELSE members.name END,
                points = members.points + excluded.points,
                total_spent = members.total_spent + excluded.total_spent,
                updated_at = datetime('now')`
        ).bind(cleanPhone, payload.name || '會員', pointsEarned, totalAmount).run();

        const twMonth = twTime.toISOString().slice(0, 7); // YYYY-MM
        const yymm = twMonth.slice(2, 7).replace('-', '');
        const tRand = String(Math.floor(1000 + Math.random() * 9000));
        ticketSerial = `TW-${yymm}-${tRand}`;
        await db.prepare(
            `INSERT INTO lottery_tickets (serial_number, month, phone, customer_name, order_number)
             VALUES (?, ?, ?, ?, ?)`
        ).bind(ticketSerial, twMonth, cleanPhone, payload.name || '會員', orderNumber).run();
    }

    const created = await db.prepare('SELECT * FROM orders WHERE order_number = ?').bind(orderNumber).first();
    return { ...created, pointsEarned, ticketSerial };
}

export async function listOrders(db, limit = 50) {
    const { results } = await db.prepare('SELECT * FROM orders ORDER BY id DESC LIMIT ?').bind(limit).all();
    return results.map(row => ({
        ...row,
        items: JSON.parse(row.items_json || '[]')
    }));
}

export async function updateOrderStatus(db, orderNumber, status) {
    const allowed = ['pending', 'preparing', 'completed', 'cancelled'];
    if (!allowed.includes(status)) {
        throw new Error('無效的訂單狀態');
    }
    await db.prepare('UPDATE orders SET status = ? WHERE order_number = ?').bind(status, orderNumber).run();
}

export async function getOrderHistoryAndStats(db, { startDate, endDate, status, q } = {}) {
    // 計算台灣時間 (UTC+8) 的今日與本月起點（對應 SQLite datetime('now') 的 UTC 字串）
    const now = new Date();
    const twNow = new Date(now.getTime() + 8 * 60 * 60 * 1000);
    const twTodayStr = twNow.toISOString().slice(0, 10); // YYYY-MM-DD
    const twMonthStr = twTodayStr.slice(0, 7); // YYYY-MM

    const allValidRows = (await db.prepare(
        `SELECT order_number, total_amount, items_json, created_at,
                date(created_at, '+8 hours') AS tw_date
         FROM orders
         WHERE status != 'cancelled'
         ORDER BY id DESC`
    ).all()).results || [];

    let todayRevenue = 0;
    let todayCount = 0;
    let monthRevenue = 0;
    let monthCount = 0;
    const itemSalesMap = {};

    for (const row of allValidRows) {
        const twDate = row.tw_date || '';
        const amt = Number(row.total_amount || 0);
        if (twDate === twTodayStr) {
            todayRevenue += amt;
            todayCount += 1;
        }
        if (twDate.startsWith(twMonthStr)) {
            monthRevenue += amt;
            monthCount += 1;
            try {
                const items = JSON.parse(row.items_json || '[]');
                for (const item of items) {
                    const key = item.name || '未命名品項';
                    if (!itemSalesMap[key]) itemSalesMap[key] = { name: key, qty: 0, revenue: 0 };
                    const qty = Number(item.qty || 1);
                    itemSalesMap[key].qty += qty;
                    itemSalesMap[key].revenue += Number(item.price || 0) * qty;
                }
            } catch (_) {}
        }
    }

    const topItems = Object.values(itemSalesMap)
        .sort((a, b) => b.qty - a.qty)
        .slice(0, 5);

    // 組合篩選查詢
    const conditions = [];
    const bindings = [];

    if (startDate) {
        conditions.push("date(created_at, '+8 hours') >= ?");
        bindings.push(startDate);
    }
    if (endDate) {
        conditions.push("date(created_at, '+8 hours') <= ?");
        bindings.push(endDate);
    }
    if (status && status !== 'all') {
        conditions.push('status = ?');
        bindings.push(status);
    }
    if (q) {
        conditions.push('(order_number LIKE ? OR customer_name LIKE ? OR customer_phone LIKE ?)');
        const like = `%${q}%`;
        bindings.push(like, like, like);
    }

    const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
    const sql = `SELECT *, datetime(created_at, '+8 hours') AS tw_created_at
                 FROM orders ${whereClause}
                 ORDER BY id DESC LIMIT 200`;
    const filtered = (await db.prepare(sql).bind(...bindings).all()).results || [];

    return {
        summary: {
            todayDate: twTodayStr,
            month: twMonthStr,
            todayRevenue,
            todayCount,
            monthRevenue,
            monthCount,
            topItems
        },
        orders: filtered.map(row => ({
            ...row,
            items: JSON.parse(row.items_json || '[]')
        }))
    };
}

export async function markOrderPrinted(db, orderNumber) {
    await db.prepare('UPDATE orders SET is_printed = 1 WHERE order_number = ?').bind(orderNumber).run();
}

// --- 揪團點餐 (Group Ordering) ---
export async function createGroupOrder(db, { hostName, title }) {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    let code = '';
    for (let i = 0; i < 6; i++) code += chars[Math.floor(Math.random() * chars.length)];
    const groupId = `GRP-${code}`;
    await db.prepare(
        'INSERT INTO group_orders (group_id, host_name, title, status) VALUES (?, ?, ?, ?)'
    ).bind(groupId, hostName || '主揪', title || '大家一起點餐', 'Open').run();
    return db.prepare('SELECT * FROM group_orders WHERE group_id = ?').bind(groupId).first();
}

export async function getGroupOrder(db, groupId) {
    const group = await db.prepare('SELECT * FROM group_orders WHERE group_id = ?').bind(groupId).first();
    if (!group) return null;
    const { results } = await db.prepare('SELECT * FROM group_items WHERE group_id = ? ORDER BY id ASC').bind(groupId).all();
    const totalAmount = results.reduce((sum, i) => sum + Number(i.price) * Number(i.qty || 1), 0);
    return { ...group, items: results, totalAmount };
}

export async function addGroupItem(db, groupId, { memberName, itemId, name, price, qty }) {
    const group = await db.prepare('SELECT status FROM group_orders WHERE group_id = ?').bind(groupId).first();
    if (!group) throw new Error('找不到此揪團');
    if (group.status !== 'Open') throw new Error('此揪團已結單關閉');

    await db.prepare(
        'INSERT INTO group_items (group_id, member_name, item_id, item_name, price, qty) VALUES (?, ?, ?, ?, ?, ?)'
    ).bind(groupId, memberName || '團員', itemId ? Number(itemId) : null, name, Number(price), Number(qty || 1)).run();
    return getGroupOrder(db, groupId);
}

export async function removeGroupItem(db, groupId, rowId) {
    const group = await db.prepare('SELECT status FROM group_orders WHERE group_id = ?').bind(groupId).first();
    if (!group || group.status !== 'Open') throw new Error('此揪團已結單無法刪除');
    await db.prepare('DELETE FROM group_items WHERE id = ? AND group_id = ?').bind(Number(rowId), groupId).run();
    return getGroupOrder(db, groupId);
}

export async function checkoutGroupOrder(db, groupId, payload) {
    const groupData = await getGroupOrder(db, groupId);
    if (!groupData) throw new Error('找不到此揪團');
    if (groupData.status !== 'Open') throw new Error('此揪團已經結單過了');
    if (!groupData.items.length) throw new Error('團購車目前沒有任何餐點');

    const orderItems = groupData.items.map(i => ({
        id: i.item_id,
        name: `[${i.member_name}] ${i.item_name}`,
        price: Number(i.price),
        qty: Number(i.qty || 1)
    }));

    const order = await createOrder(db, {
        ...payload,
        name: `${groupData.host_name} (揪團:${groupId})`,
        notes: [payload.notes, `揪團標題:${groupData.title}`].filter(Boolean).join(' / '),
        items: orderItems
    });

    await db.prepare("UPDATE group_orders SET status = 'Closed', order_number = ? WHERE group_id = ?")
        .bind(order.order_number, groupId).run();

    return { order, group: await getGroupOrder(db, groupId) };
}

// --- 會員集點與幸運抽獎 ---
function getTaiwanMonth() {
    const twNow = new Date(Date.now() + 8 * 60 * 60 * 1000);
    return twNow.toISOString().slice(0, 7);
}

export async function getMemberAndTickets(db, phone) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const month = getTaiwanMonth();
    const member = cleanPhone
        ? await db.prepare('SELECT * FROM members WHERE phone = ?').bind(cleanPhone).first()
        : null;
    const tickets = cleanPhone
        ? (await db.prepare('SELECT * FROM lottery_tickets WHERE phone = ? AND month = ? ORDER BY id DESC').bind(cleanPhone, month).all()).results
        : [];
    const winners = (await db.prepare(
        'SELECT serial_number, customer_name, prize_name, is_redeemed FROM lottery_tickets WHERE month = ? AND is_winner = 1 ORDER BY id DESC LIMIT 20'
    ).bind(month).all()).results || [];

    return {
        month,
        member: member || { phone: cleanPhone, name: '', points: 0, total_spent: 0 },
        tickets: tickets || [],
        winners
    };
}

export async function redeemMemberPoints(db, phone, cost) {
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    const pts = Number(cost || 0);
    if (!cleanPhone || pts <= 0) throw new Error('無效的電話或點數');
    const member = await db.prepare('SELECT points FROM members WHERE phone = ?').bind(cleanPhone).first();
    if (!member || member.points < pts) throw new Error('點數不足');

    await db.prepare("UPDATE members SET points = points - ?, updated_at = datetime('now') WHERE phone = ?")
        .bind(pts, cleanPhone).run();
    const code = 'PT-' + Math.random().toString(36).slice(2, 8).toUpperCase();
    return { remainingPoints: member.points - pts, redeemCode: code };
}

export async function getAdminLotteryData(db, month) {
    const targetMonth = month || getTaiwanMonth();
    const tickets = (await db.prepare(
        'SELECT * FROM lottery_tickets WHERE month = ? ORDER BY is_winner DESC, id DESC'
    ).bind(targetMonth).all()).results || [];
    const totalCount = tickets.length;
    const winners = tickets.filter(t => t.is_winner === 1);
    return { month: targetMonth, totalCount, winners, tickets };
}

export async function drawLotteryWinners(db, { month, prizeName, count }) {
    const targetMonth = month || getTaiwanMonth();
    const drawCount = Math.max(1, Number(count || 1));
    const pool = (await db.prepare(
        'SELECT id, serial_number, phone, customer_name FROM lottery_tickets WHERE month = ? AND is_winner = 0'
    ).bind(targetMonth).all()).results || [];

    if (pool.length === 0) throw new Error('本月目前沒有未中獎的抽獎券');

    // Fisher-Yates 洗牌抽出
    for (let i = pool.length - 1; i > 0; i--) {
        const j = Math.floor(Math.random() * (i + 1));
        [pool[i], pool[j]] = [pool[j], pool[i]];
    }
    const picked = pool.slice(0, Math.min(drawCount, pool.length));
    const prize = prizeName || '幸運免費餐點';

    await db.batch(
        picked.map(t =>
            db.prepare('UPDATE lottery_tickets SET is_winner = 1, prize_name = ? WHERE id = ?').bind(prize, t.id)
        )
    );
    return picked;
}

export async function redeemLotteryTicket(db, serialNumber) {
    await db.prepare('UPDATE lottery_tickets SET is_redeemed = 1 WHERE serial_number = ?').bind(serialNumber).run();
}

// --- 員工 GPS 打卡考勤 ---
export async function recordAttendance(db, { employeeName, action, lat, lng, distanceMeters }) {
    await db.prepare(
        'INSERT INTO attendance_logs (employee_name, action, lat, lng, distance_meters) VALUES (?, ?, ?, ?, ?)'
    ).bind(employeeName, action, Number(lat), Number(lng), Number(distanceMeters)).run();
    const twNow = new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().replace('T', ' ').slice(0, 19);
    return { employeeName, action, distanceMeters, twTime: twNow };
}

export async function listAttendance(db, limit = 100) {
    const { results } = await db.prepare(
        "SELECT *, datetime(created_at, '+8 hours') AS tw_time FROM attendance_logs ORDER BY id DESC LIMIT ?"
    ).bind(limit).all();
    return results || [];
}

// --- 優惠碼與顧客查單 ---
export async function validatePromoCode(db, code, subtotal = 0) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean) return { valid: false, error: '請輸入優惠碼' };
    const promo = await db.prepare('SELECT * FROM promo_codes WHERE code = ? AND active = 1').bind(clean).first();
    if (!promo) return { valid: false, error: '優惠碼無效或已停用' };
    if (Number(subtotal) < Number(promo.min_amount || 0)) {
        return { valid: false, error: `需消費滿 $${promo.min_amount} 才可使用此優惠碼` };
    }
    let discountAmount = 0;
    if (promo.discount_type === 'percent') {
        discountAmount = Math.round(Number(subtotal) * (Number(promo.discount_value) / 100));
    } else {
        discountAmount = Math.min(Number(subtotal), Number(promo.discount_value));
    }
    return { valid: true, promo, discountAmount };
}

export async function listPromoCodes(db) {
    const { results } = await db.prepare('SELECT * FROM promo_codes ORDER BY created_at DESC').all();
    return results || [];
}

export async function savePromoCode(db, { code, discountType, discountValue, minAmount }) {
    const clean = String(code || '').trim().toUpperCase();
    if (!clean || !discountValue) throw new Error('請填寫優惠碼與折抵數值');
    await db.prepare(
        `INSERT INTO promo_codes (code, discount_type, discount_value, min_amount, active)
         VALUES (?, ?, ?, ?, 1)
         ON CONFLICT(code) DO UPDATE SET discount_type = excluded.discount_type, discount_value = excluded.discount_value, min_amount = excluded.min_amount, active = 1`
    ).bind(clean, discountType === 'percent' ? 'percent' : 'fixed', Number(discountValue), Number(minAmount || 0)).run();
}

export async function deletePromoCode(db, code) {
    await db.prepare('DELETE FROM promo_codes WHERE code = ?').bind(String(code).toUpperCase()).run();
}

export async function queryCustomerOrders(db, { orderNumber, phone }) {
    const cleanOrder = String(orderNumber || '').trim().toUpperCase();
    const cleanPhone = String(phone || '').replace(/\D/g, '');
    let rows = [];
    if (cleanOrder) {
        rows = (await db.prepare(
            "SELECT order_number, dining_method, table_number, pickup_time, promo_code, discount_amount, payment_method, payment_status, total_amount, status, items_json, datetime(created_at, '+8 hours') AS tw_time FROM orders WHERE order_number = ? ORDER BY id DESC LIMIT 20"
        ).bind(cleanOrder).all()).results || [];
    } else if (cleanPhone) {
        rows = (await db.prepare(
            "SELECT order_number, dining_method, table_number, pickup_time, promo_code, discount_amount, payment_method, payment_status, total_amount, status, items_json, datetime(created_at, '+8 hours') AS tw_time FROM orders WHERE customer_phone = ? ORDER BY id DESC LIMIT 20"
        ).bind(cleanPhone).all()).results || [];
    }
    return rows.map(r => ({ ...r, items: JSON.parse(r.items_json || '[]') }));
}

export async function markOrderPaid(db, orderNumber) {
    await db.prepare("UPDATE orders SET payment_status = 'paid' WHERE order_number = ?").bind(orderNumber).run();
}
