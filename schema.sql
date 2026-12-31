-- 來點 (LineDine) D1 (SQLite) 資料表結構
CREATE TABLE IF NOT EXISTS settings (
    key TEXT PRIMARY KEY,
    value TEXT NOT NULL,
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS menu_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    category TEXT NOT NULL DEFAULT '主食',
    price INTEGER NOT NULL,
    description TEXT DEFAULT '',
    image TEXT DEFAULT 'https://images.unsplash.com/photo-1516684732162-798a0062be99?auto=format&fit=crop&w=800&q=80',
    in_stock INTEGER NOT NULL DEFAULT 1,
    stock_count INTEGER NOT NULL DEFAULT -1,
    option_groups_json TEXT NOT NULL DEFAULT '[]',
    sort_order INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_number TEXT UNIQUE NOT NULL,
    dining_method TEXT NOT NULL DEFAULT 'pickup',
    table_number TEXT DEFAULT '',
    customer_name TEXT DEFAULT '',
    customer_phone TEXT DEFAULT '',
    customer_address TEXT DEFAULT '',
    notes TEXT DEFAULT '',
    pickup_time TEXT DEFAULT '盡快',
    promo_code TEXT DEFAULT '',
    discount_amount INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'Cash',
    payment_status TEXT NOT NULL DEFAULT 'unpaid',
    items_json TEXT NOT NULL,
    total_amount INTEGER NOT NULL,
    line_user_id TEXT DEFAULT '',
    line_display_name TEXT DEFAULT '',
    status TEXT NOT NULL DEFAULT 'pending',
    is_printed INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS group_orders (
    group_id TEXT PRIMARY KEY,
    host_name TEXT NOT NULL,
    title TEXT NOT NULL DEFAULT '辦公室揪團',
    status TEXT NOT NULL DEFAULT 'Open',
    order_number TEXT DEFAULT '',
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS group_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    group_id TEXT NOT NULL,
    member_name TEXT NOT NULL,
    item_id INTEGER,
    item_name TEXT NOT NULL,
    price INTEGER NOT NULL,
    qty INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS members (
    phone TEXT PRIMARY KEY,
    name TEXT DEFAULT '',
    points INTEGER NOT NULL DEFAULT 0,
    total_spent INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS lottery_tickets (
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
);

CREATE TABLE IF NOT EXISTS attendance_logs (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    employee_name TEXT NOT NULL,
    action TEXT NOT NULL,
    lat REAL NOT NULL,
    lng REAL NOT NULL,
    distance_meters INTEGER NOT NULL,
    created_at TEXT DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS promo_codes (
    code TEXT PRIMARY KEY,
    discount_type TEXT NOT NULL DEFAULT 'fixed',
    discount_value INTEGER NOT NULL DEFAULT 0,
    min_amount INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT DEFAULT (datetime('now'))
);
