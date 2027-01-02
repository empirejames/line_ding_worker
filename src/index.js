import {
    ensureSchema,
    getSettings,
    updateSettings,
    getMenu,
    addMenuItem,
    updateMenuItem,
    deleteMenuItem,
    reorderMenuItems,
    toggleMenuStock,
    createOrder,
    listOrders,
    updateOrderStatus,
    getOrderHistoryAndStats,
    markOrderPrinted,
    createGroupOrder,
    getGroupOrder,
    addGroupItem,
    removeGroupItem,
    checkoutGroupOrder,
    getMemberAndTickets,
    redeemMemberPoints,
    getAdminLotteryData,
    drawLotteryWinners,
    redeemLotteryTicket,
    recordAttendance,
    listAttendance,
    validatePromoCode,
    listPromoCodes,
    savePromoCode,
    deletePromoCode,
    queryCustomerOrders,
    markOrderPaid
} from './db.js';
import { renderHomePage } from './pages/homePage.js';
import { renderMenuPage } from './pages/menuPage.js';
import { renderCartPage } from './pages/cartPage.js';
import { renderAdminPage, renderAdminLoginPage } from './pages/adminPage.js';
import { createAdminCookie, clearAdminCookie, verifyAdminRequest } from './auth.js';
import { renderGroupLobbyPage, renderGroupRoomPage } from './pages/groupPage.js';
import { renderPointsPage } from './pages/pointsPage.js';
import { renderCheckinPage } from './pages/checkinPage.js';
import { renderHistoryPage } from './pages/historyPage.js';
import { requestLinePayPayment, confirmLinePayPayment } from './linepay.js';
import { askGeminiStoreAssistant } from './ai.js';
import {
    pushLineMessages,
    replyLineMessages,
    buildOrderConfirmMessage,
    buildOrderReadyMessage
} from './line.js';

function json(data, status = 200) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            'Access-Control-Allow-Origin': '*'
        }
    });
}

function haversineMeters(lat1, lon1, lat2, lon2) {
    const R = 6371000;
    const toRad = d => (d * Math.PI) / 180;
    const dLat = toRad(lat2 - lat1);
    const dLon = toRad(lon2 - lon1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
    return Math.round(R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));
}

async function geocodeTaiwanAddress(rawAddress) {
    const cleaned = String(rawAddress || '').split(',')[0].replace(/\d+[F樓].*$/i, '').trim();
    const stripNumber = cleaned.replace(/\d+號.*$/, '').trim();
    const candidates = [...new Set([cleaned, stripNumber])].filter(Boolean);

    for (const q of candidates) {
        const apiUrl = `https://nominatim.openstreetmap.org/search?q=${encodeURIComponent(q)}&format=json&limit=1&countrycodes=tw`;
        const res = await fetch(apiUrl, {
            headers: {
                'User-Agent': 'LineDineWorker/1.0 (https://line-ding-worker.lineding.workers.dev)',
                'Accept-Language': 'zh-TW,zh;q=0.9'
            }
        });
        if (!res.ok) continue;
        const arr = await res.json();
        if (Array.isArray(arr) && arr.length > 0) {
            return { lat: Number(arr[0].lat), lng: Number(arr[0].lon), displayName: arr[0].display_name };
        }
    }
    return null;
}

function html(content, status = 200) {
    return new Response(content, {
        status,
        headers: { 'Content-Type': 'text/html; charset=utf-8' }
    });
}

export default {
    async fetch(request, env, ctx) {
        const url = new URL(request.url);
        const path = url.pathname;
        const method = request.method;

        if (method === 'OPTIONS') {
            return new Response(null, {
                headers: {
                    'Access-Control-Allow-Origin': '*',
                    'Access-Control-Allow-Methods': 'GET, POST, PUT, PATCH, DELETE, OPTIONS',
                    'Access-Control-Allow-Headers': 'Content-Type'
                }
            });
        }

        try {
            await ensureSchema(env.DB);

            // 頁面路由（與原專案一致：首頁 /、菜單 /menu、購物車 /cart、後台 /admin）
            if (method === 'GET' && path === '/') {
                const [settings, menu] = await Promise.all([
                    getSettings(env.DB),
                    getMenu(env.DB)
                ]);
                return html(renderHomePage(settings, menu));
            }

            if (method === 'GET' && path === '/menu') {
                const [settings, menu] = await Promise.all([
                    getSettings(env.DB),
                    getMenu(env.DB)
                ]);
                return html(renderMenuPage(settings, menu));
            }

            if (method === 'GET' && path === '/cart') {
                const settings = await getSettings(env.DB);
                return html(renderCartPage(settings));
            }

            if (method === 'GET' && path === '/admin') {
                const settings = await getSettings(env.DB);
                const adminPwd = env.ADMIN_PASSWORD || settings.admin_password || '123456';
                const isAuthed = await verifyAdminRequest(request, adminPwd);
                if (!isAuthed) return html(renderAdminLoginPage(settings));
                return html(renderAdminPage(settings));
            }

            if (method === 'GET' && path === '/group') {
                const settings = await getSettings(env.DB);
                return html(renderGroupLobbyPage(settings));
            }

            if (method === 'GET' && path === '/points') {
                const settings = await getSettings(env.DB);
                return html(renderPointsPage(settings));
            }

            if (method === 'GET' && path === '/checkin') {
                const settings = await getSettings(env.DB);
                return html(renderCheckinPage(settings));
            }

            if (method === 'GET' && path === '/history') {
                const settings = await getSettings(env.DB);
                return html(renderHistoryPage(settings));
            }

            const groupPageMatch = path.match(/^\/group\/([A-Za-z0-9-]+)$/);
            if (method === 'GET' && groupPageMatch) {
                const [settings, group, menu] = await Promise.all([
                    getSettings(env.DB),
                    getGroupOrder(env.DB, groupPageMatch[1]),
                    getMenu(env.DB)
                ]);
                if (!group) return html('<h1>找不到此揪團連結</h1><a href="/group">回揪團首頁</a>', 404);
                return html(renderGroupRoomPage(settings, group, menu));
            }

            // API 路由
            if (method === 'GET' && path === '/api/health') {
                return json({ ok: true, runtime: 'cloudflare-workers', db: 'd1' });
            }

            // 管理員登入 / 登出 API
            if (method === 'POST' && path === '/api/admin/login') {
                const body = await request.json();
                const settings = await getSettings(env.DB);
                const adminPwd = env.ADMIN_PASSWORD || settings.admin_password || '123456';
                if (String(body.password || '') !== String(adminPwd)) {
                    return json({ ok: false, error: '密碼錯誤' }, 401);
                }
                const cookie = await createAdminCookie(adminPwd, url.protocol === 'https:');
                return new Response(JSON.stringify({ ok: true }), {
                    status: 200,
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8',
                        'Set-Cookie': cookie
                    }
                });
            }

            if (method === 'POST' && path === '/api/admin/logout') {
                return new Response(JSON.stringify({ ok: true }), {
                    status: 200,
                    headers: {
                        'Content-Type': 'application/json; charset=utf-8',
                        'Set-Cookie': clearAdminCookie()
                    }
                });
            }

            // 權限檢查輔助函式：保護所有後台管理 API
            const requireAdmin = async () => {
                const s = await getSettings(env.DB);
                const adminPwd = env.ADMIN_PASSWORD || s.admin_password || '123456';
                const ok = await verifyAdminRequest(request, adminPwd);
                return ok ? null : json({ ok: false, error: '未登入後台或登入已過期' }, 401);
            };

            if (method === 'GET' && path === '/api/settings') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const s = await getSettings(env.DB);
                const safe = { ...s, line_channel_token: s.line_channel_token ? '******' : '', linepay_channel_secret: s.linepay_channel_secret ? '******' : '', gemini_api_key: s.gemini_api_key ? '******' : '', admin_password: '******' };
                return json({ ok: true, settings: safe });
            }

            if (method === 'POST' && path === '/api/settings') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                if (body.line_channel_token === '******' || body.line_channel_token === '') {
                    delete body.line_channel_token;
                }
                if (body.linepay_channel_secret === '******' || body.linepay_channel_secret === '') {
                    delete body.linepay_channel_secret;
                }
                if (body.gemini_api_key === '******' || body.gemini_api_key === '') {
                    delete body.gemini_api_key;
                }
                if (body.admin_password === '******' || body.admin_password === '') {
                    delete body.admin_password;
                }
                const updated = await updateSettings(env.DB, body);
                const safe = { ...updated, line_channel_token: updated.line_channel_token ? '******' : '', linepay_channel_secret: updated.linepay_channel_secret ? '******' : '', gemini_api_key: updated.gemini_api_key ? '******' : '', admin_password: '******' };
                return json({ ok: true, settings: safe });
            }

            if (method === 'GET' && path === '/api/menu') {
                return json({ ok: true, items: await getMenu(env.DB) });
            }

            if (method === 'POST' && path === '/api/menu') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                if (!body.name || !body.price) {
                    return json({ ok: false, error: '請填寫品項名稱與價格' }, 400);
                }
                const id = await addMenuItem(env.DB, body);
                return json({ ok: true, id }, 201);
            }

            if (method === 'POST' && path === '/api/menu/reorder') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                await reorderMenuItems(env.DB, body.orderedIds);
                return json({ ok: true });
            }

            const menuItemMatch = path.match(/^\/api\/menu\/(\d+)$/);
            if (method === 'PUT' && menuItemMatch) {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                await updateMenuItem(env.DB, menuItemMatch[1], body);
                return json({ ok: true });
            }
            if (method === 'DELETE' && menuItemMatch) {
                const deny = await requireAdmin();
                if (deny) return deny;
                await deleteMenuItem(env.DB, menuItemMatch[1]);
                return json({ ok: true });
            }

            const stockMatch = path.match(/^\/api\/menu\/(\d+)\/stock$/);
            if (method === 'PATCH' && stockMatch) {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                await toggleMenuStock(env.DB, stockMatch[1], body.in_stock);
                return json({ ok: true });
            }

            if (method === 'GET' && path === '/api/orders') {
                const deny = await requireAdmin();
                if (deny) return deny;
                return json({ ok: true, orders: await listOrders(env.DB) });
            }

            if (method === 'GET' && path === '/api/orders/history') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const startDate = url.searchParams.get('start') || '';
                const endDate = url.searchParams.get('end') || '';
                const status = url.searchParams.get('status') || 'all';
                const q = url.searchParams.get('q') || '';
                const result = await getOrderHistoryAndStats(env.DB, { startDate, endDate, status, q });
                return json({ ok: true, ...result });
            }

            if (method === 'POST' && path === '/api/orders') {
                const body = await request.json();
                if (!Array.isArray(body.items) || body.items.length === 0) {
                    return json({ ok: false, error: '購物車是空的' }, 400);
                }
                if (body.diningMethod === 'delivery' && (!body.phone || !body.address)) {
                    return json({ ok: false, error: '外送訂單請填寫電話與地址' }, 400);
                }
                const order = await createOrder(env.DB, body);
                const settings = await getSettings(env.DB);
                const lineToken = env.LINE_CHANNEL_ACCESS_TOKEN || settings.line_channel_token;
                if (lineToken && order.line_user_id && settings.line_notify_enabled !== 'false') {
                    const task = pushLineMessages(lineToken, order.line_user_id, [
                        buildOrderConfirmMessage(order, settings.store_name || '來點線上點餐')
                    ]).catch(() => {});
                    if (ctx?.waitUntil) ctx.waitUntil(task);
                }
                let linePayUrl = '';
                if (body.paymentMethod === 'LINEPay' && settings.linepay_channel_id && (env.LINE_PAY_CHANNEL_SECRET || settings.linepay_channel_secret)) {
                    const lpRes = await requestLinePayPayment({
                        channelId: settings.linepay_channel_id,
                        channelSecret: env.LINE_PAY_CHANNEL_SECRET || settings.linepay_channel_secret,
                        sandbox: settings.linepay_sandbox !== 'false',
                        order,
                        confirmUrl: `${url.origin}/api/linepay/confirm?orderNumber=${encodeURIComponent(order.order_number)}&amount=${order.total_amount}`,
                        cancelUrl: `${url.origin}/history`
                    });
                    if (lpRes?.returnCode === '0000' && lpRes.info?.paymentUrl?.web) {
                        linePayUrl = lpRes.info.paymentUrl.web;
                    }
                }
                return json({ ok: true, order, linePayUrl }, 201);
            }

            // 顧客查單進度與優惠碼驗證 API
            if (method === 'GET' && path === '/api/orders/track') {
                const orderNumber = url.searchParams.get('orderNumber') || '';
                const phone = url.searchParams.get('phone') || '';
                const orders = await queryCustomerOrders(env.DB, { orderNumber, phone });
                return json({ ok: true, orders });
            }

            if (method === 'POST' && path === '/api/promo/check') {
                const body = await request.json();
                const res = await validatePromoCode(env.DB, body.code, body.subtotal);
                return json(res);
            }

            if (method === 'GET' && path === '/api/admin/promos') {
                const deny = await requireAdmin();
                if (deny) return deny;
                return json({ ok: true, promos: await listPromoCodes(env.DB) });
            }

            if (method === 'POST' && path === '/api/admin/promos') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                await savePromoCode(env.DB, body);
                return json({ ok: true }, 201);
            }

            const promoDelMatch = path.match(/^\/api\/admin\/promos\/([^/]+)$/);
            if (method === 'DELETE' && promoDelMatch) {
                const deny = await requireAdmin();
                if (deny) return deny;
                await deletePromoCode(env.DB, decodeURIComponent(promoDelMatch[1]));
                return json({ ok: true });
            }

            if (method === 'GET' && path === '/api/linepay/confirm') {
                const transactionId = url.searchParams.get('transactionId') || '';
                const orderNumber = url.searchParams.get('orderNumber') || '';
                const amount = Number(url.searchParams.get('amount') || 0);
                const settings = await getSettings(env.DB);
                const secret = env.LINE_PAY_CHANNEL_SECRET || settings.linepay_channel_secret;
                if (transactionId && orderNumber && settings.linepay_channel_id && secret) {
                    const conf = await confirmLinePayPayment({
                        channelId: settings.linepay_channel_id,
                        channelSecret: secret,
                        sandbox: settings.linepay_sandbox !== 'false',
                        transactionId,
                        amount
                    });
                    if (conf?.returnCode === '0000') {
                        await markOrderPaid(env.DB, orderNumber);
                    }
                }
                return Response.redirect(`${url.origin}/history`, 302);
            }

            const statusMatch = path.match(/^\/api\/orders\/([^/]+)\/status$/);
            if (method === 'PATCH' && statusMatch) {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                await updateOrderStatus(env.DB, statusMatch[1], body.status);
                if (body.status === 'completed') {
                    const order = await env.DB.prepare('SELECT * FROM orders WHERE order_number = ?').bind(statusMatch[1]).first();
                    const settings = await getSettings(env.DB);
                    const lineToken = env.LINE_CHANNEL_ACCESS_TOKEN || settings.line_channel_token;
                    if (order && lineToken && order.line_user_id && settings.line_notify_enabled !== 'false') {
                        const task = pushLineMessages(lineToken, order.line_user_id, [
                            buildOrderReadyMessage(order, settings.store_name || '來點線上點餐')
                        ]).catch(() => {});
                        if (ctx?.waitUntil) ctx.waitUntil(task);
                    }
                }
                return json({ ok: true });
            }

            // LINE Bot Webhook（支援尖峰忙碌時段自動回覆 + 關鍵字觸發 AI 客服）
            if (method === 'POST' && path === '/webhook') {
                const body = await request.json().catch(() => ({}));
                const settings = await getSettings(env.DB);
                const lineToken = env.LINE_CHANNEL_ACCESS_TOKEN || settings.line_channel_token;
                const events = body.events || [];

                // 1. 檢查是否在「尖峰忙碌時段」（台灣時間 UTC+8）
                let inBusyWindow = false;
                if (settings.busy_mode_enabled === 'true') {
                    const twNow = new Date(Date.now() + 8 * 60 * 60 * 1000);
                    const hhmm = twNow.toISOString().slice(11, 16); // "HH:MM"
                    const start = settings.busy_start_time || '11:30';
                    const end = settings.busy_end_time || '12:30';
                    inBusyWindow = start <= end
                        ? (hhmm >= start && hhmm <= end)
                        : (hhmm >= start || hhmm <= end);
                }

                if (inBusyWindow && lineToken && events.length > 0) {
                    const busyMsg = settings.busy_reply_message || '您好！目前正值尖峰忙碌時段，請於 12:30 後店內有空檔時再為您回覆訊息，感謝您的體諒！';
                    for (const ev of events) {
                        if (ev.type === 'message' && ev.replyToken) {
                            const task = replyLineMessages(lineToken, ev.replyToken, [{ type: 'text', text: busyMsg }]).catch(() => {});
                            if (ctx?.waitUntil) ctx.waitUntil(task);
                        }
                    }
                    return json({ ok: true });
                }

                const geminiKey = env.GEMINI_API_KEY || settings.gemini_api_key;
                const aiEnabled = settings.ai_reply_enabled === 'true';

                if (aiEnabled && geminiKey && lineToken && events.length > 0) {
                    const rawKw = settings.ai_keywords ?? '菜單,點餐,價格,多少錢,營業,幾點,公休,地址,哪裡,電話,外送,還有嗎,賣完,售完,揪團,集點,抽獎,優惠,查單';
                    const keywords = rawKw.split(/[,，\n]/).map(s => s.trim()).filter(Boolean);

                    const textEvents = events.filter(ev => {
                        if (ev.type !== 'message' || ev.message?.type !== 'text' || !ev.replyToken) return false;
                        if (keywords.length === 0) return true; // 若刻意清空關鍵字代表不限關鍵字
                        const msgText = (ev.message.text || '').toLowerCase();
                        return keywords.some(kw => msgText.includes(kw.toLowerCase()));
                    });

                    if (textEvents.length > 0) {
                        const [menuItems, promos] = await Promise.all([
                            getMenu(env.DB),
                            listPromoCodes(env.DB)
                        ]);
                        for (const ev of textEvents) {
                            const task = (async () => {
                                const replyText = await askGeminiStoreAssistant({
                                    apiKey: geminiKey,
                                    userMessage: ev.message.text,
                                    settings,
                                    menuItems,
                                    promos,
                                    baseUrl: url.origin
                                });
                                if (replyText) {
                                    await replyLineMessages(lineToken, ev.replyToken, [{ type: 'text', text: replyText }]);
                                }
                            })().catch(() => {});
                            if (ctx?.waitUntil) ctx.waitUntil(task);
                        }
                    }
                }
                return json({ ok: true });
            }

            const printMatch = path.match(/^\/api\/orders\/([^/]+)\/printed$/);
            if (method === 'POST' && printMatch) {
                const deny = await requireAdmin();
                if (deny) return deny;
                await markOrderPrinted(env.DB, printMatch[1]);
                return json({ ok: true });
            }

            // 揪團點餐 API
            if (method === 'POST' && path === '/api/group') {
                const body = await request.json();
                const group = await createGroupOrder(env.DB, body);
                return json({ ok: true, group }, 201);
            }

            const groupApiMatch = path.match(/^\/api\/group\/([A-Za-z0-9-]+)$/);
            if (method === 'GET' && groupApiMatch) {
                const group = await getGroupOrder(env.DB, groupApiMatch[1]);
                if (!group) return json({ ok: false, error: '找不到此揪團' }, 404);
                return json({ ok: true, group });
            }

            const groupItemsMatch = path.match(/^\/api\/group\/([A-Za-z0-9-]+)\/items$/);
            if (method === 'POST' && groupItemsMatch) {
                const body = await request.json();
                const group = await addGroupItem(env.DB, groupItemsMatch[1], body);
                return json({ ok: true, group }, 201);
            }

            const groupItemDelMatch = path.match(/^\/api\/group\/([A-Za-z0-9-]+)\/items\/(\d+)$/);
            if (method === 'DELETE' && groupItemDelMatch) {
                const group = await removeGroupItem(env.DB, groupItemDelMatch[1], groupItemDelMatch[2]);
                return json({ ok: true, group });
            }

            const groupCheckoutMatch = path.match(/^\/api\/group\/([A-Za-z0-9-]+)\/checkout$/);
            if (method === 'POST' && groupCheckoutMatch) {
                const body = await request.json();
                const result = await checkoutGroupOrder(env.DB, groupCheckoutMatch[1], body);
                return json({ ok: true, ...result });
            }

            // 會員集點與抽獎 API
            if (method === 'GET' && path === '/api/points') {
                const phone = url.searchParams.get('phone') || '';
                const data = await getMemberAndTickets(env.DB, phone);
                return json({ ok: true, ...data });
            }

            if (method === 'POST' && path === '/api/points/redeem') {
                const body = await request.json();
                const res = await redeemMemberPoints(env.DB, body.phone, body.cost);
                return json({ ok: true, ...res });
            }

            if (method === 'GET' && path === '/api/admin/lottery') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const month = url.searchParams.get('month') || '';
                const data = await getAdminLotteryData(env.DB, month);
                return json({ ok: true, ...data });
            }

            if (method === 'POST' && path === '/api/admin/lottery/draw') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                const winners = await drawLotteryWinners(env.DB, body);
                return json({ ok: true, winners });
            }

            if (method === 'POST' && path === '/api/admin/lottery/redeem') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const body = await request.json();
                await redeemLotteryTicket(env.DB, body.serialNumber);
                return json({ ok: true });
            }

            // OpenStreetMap 外送距離判定 API
            if (method === 'POST' && path === '/api/delivery/check') {
                const body = await request.json();
                const address = String(body.address || '').trim();
                if (!address) return json({ ok: false, error: '請輸入外送地址' }, 400);

                const settings = await getSettings(env.DB);
                const shopLat = Number(settings.shop_lat || 25.0658841);
                const shopLng = Number(settings.shop_lng || 121.4581752);
                const radiusMeters = Number(settings.delivery_radius || 3000);

                const geo = await geocodeTaiwanAddress(address);
                if (!geo) {
                    return json({ ok: true, found: false, allowed: true, radiusMeters, message: '無法精確定位該地址，將由店家人工確認' });
                }
                const distanceMeters = haversineMeters(shopLat, shopLng, geo.lat, geo.lng);
                const allowed = distanceMeters <= radiusMeters;
                return json({
                    ok: true,
                    found: true,
                    distanceMeters,
                    radiusMeters,
                    allowed,
                    matchedAddress: geo.displayName
                });
            }

            // 員工 GPS 打卡 API
            if (method === 'POST' && path === '/api/attendance/checkin') {
                const body = await request.json();
                const employeeName = String(body.employeeName || '').trim();
                const action = body.action === 'clock_out' ? 'clock_out' : 'clock_in';
                const lat = Number(body.lat);
                const lng = Number(body.lng);
                if (!employeeName || isNaN(lat) || isNaN(lng)) {
                    return json({ ok: false, error: '請提供姓名與 GPS 座標' }, 400);
                }

                const settings = await getSettings(env.DB);
                const shopLat = Number(settings.shop_lat || 25.0658841);
                const shopLng = Number(settings.shop_lng || 121.4581752);
                const checkinRadius = Number(settings.checkin_radius || 200);
                const distanceMeters = haversineMeters(shopLat, shopLng, lat, lng);

                if (distanceMeters > checkinRadius) {
                    return json({
                        ok: false,
                        error: `距離門市 ${distanceMeters} 公尺，超出打卡範圍 (${checkinRadius} 公尺)`,
                        distanceMeters
                    }, 403);
                }
                const log = await recordAttendance(env.DB, { employeeName, action, lat, lng, distanceMeters });
                return json({ ok: true, ...log }, 201);
            }

            if (method === 'GET' && path === '/api/admin/attendance') {
                const deny = await requireAdmin();
                if (deny) return deny;
                const logs = await listAttendance(env.DB);
                return json({ ok: true, logs });
            }

            return json({ ok: false, error: 'Not Found' }, 404);
        } catch (err) {
            return json({ ok: false, error: err.message || 'Internal Server Error' }, 500);
        }
    }
};
