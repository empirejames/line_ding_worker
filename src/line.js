// Cloudflare Workers 原生 fetch 呼叫 LINE Messaging API（無需 Node SDK）

export async function pushLineMessages(token, toUserId, messages) {
    if (!token || !toUserId || !toUserId.startsWith('U')) return { skipped: true };
    const res = await fetch('https://api.line.me/v2/bot/message/push', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ to: toUserId, messages })
    });
    return { ok: res.ok, status: res.status };
}

export async function replyLineMessages(token, replyToken, messages) {
    if (!token || !replyToken) return { skipped: true };
    await fetch('https://api.line.me/v2/bot/message/reply', {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ replyToken, messages })
    });
}

export function buildOrderConfirmMessage(order, storeName) {
    const items = Array.isArray(order.items) ? order.items : JSON.parse(order.items_json || '[]');
    const itemRows = items.map(i => ({
        type: 'box',
        layout: 'horizontal',
        contents: [
            { type: 'text', text: `${i.name} x${i.qty}`, size: 'sm', color: '#334155', flex: 3, wrap: true },
            { type: 'text', text: `$${Number(i.price) * Number(i.qty || 1)}`, size: 'sm', color: '#1e293b', align: 'end', flex: 1 }
        ]
    }));

    const methodMap = { pickup: '自取', delivery: '外送', dine_in: '內用' };
    return {
        type: 'flex',
        altText: `✅ 已收到您的訂單 ${order.order_number}（總計 $${order.total_amount}）`,
        contents: {
            type: 'bubble',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#06C755',
                contents: [
                    { type: 'text', text: '✅ 訂單成立通知', color: '#FFFFFF', weight: 'bold', size: 'md' },
                    { type: 'text', text: `${storeName}｜${order.order_number}`, color: '#DCFCE7', size: 'xs', margin: 'xs' }
                ]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                spacing: 'sm',
                contents: [
                    { type: 'text', text: `取餐方式：${methodMap[order.dining_method] || order.dining_method}${order.table_number ? ' (' + order.table_number + '桌)' : ''}`, size: 'sm', weight: 'bold' },
                    { type: 'separator', margin: 'sm' },
                    ...itemRows,
                    { type: 'separator', margin: 'sm' },
                    {
                        type: 'box',
                        layout: 'horizontal',
                        contents: [
                            { type: 'text', text: '總計金額', weight: 'bold', size: 'md' },
                            { type: 'text', text: `NT$ ${order.total_amount}`, weight: 'bold', size: 'md', color: '#EA580C', align: 'end' }
                        ]
                    }
                ]
            }
        }
    };
}

export function buildOrderReadyMessage(order, storeName) {
    return {
        type: 'flex',
        altText: `🔔 您的餐點 ${order.order_number} 已經準備好了！`,
        contents: {
            type: 'bubble',
            header: {
                type: 'box',
                layout: 'vertical',
                backgroundColor: '#EA580C',
                contents: [
                    { type: 'text', text: '🔔 餐點完成叫號通知', color: '#FFFFFF', weight: 'bold', size: 'md' }
                ]
            },
            body: {
                type: 'box',
                layout: 'vertical',
                spacing: 'sm',
                contents: [
                    { type: 'text', text: `${storeName}`, weight: 'bold', size: 'lg' },
                    { type: 'text', text: `您的訂單 ${order.order_number} 已經製作完成！請前往櫃檯取餐（外送單將盡速出發）。`, wrap: true, size: 'sm', color: '#334155' }
                ]
            }
        }
    };
}
