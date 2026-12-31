// Cloudflare Workers 原生 WebCrypto LINE Pay v3 API 串接

async function signLinePay(channelSecret, uri, bodyStr, nonce) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(channelSecret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const data = channelSecret + uri + bodyStr + nonce;
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(data));
    const bytes = new Uint8Array(sig);
    let binary = '';
    for (let i = 0; i < bytes.length; i++) binary += String.fromCharCode(bytes[i]);
    return btoa(binary);
}

export async function requestLinePayPayment({ channelId, channelSecret, sandbox, order, confirmUrl, cancelUrl }) {
    const host = sandbox ? 'https://sandbox-api-pay.line.me' : 'https://api-pay.line.me';
    const uri = '/v3/payments/request';
    const nonce = crypto.randomUUID();
    const body = {
        amount: Number(order.total_amount),
        currency: 'TWD',
        orderId: order.order_number,
        packages: [
            {
                id: 'pkg-1',
                amount: Number(order.total_amount),
                products: [
                    {
                        name: `訂單 ${order.order_number}`,
                        quantity: 1,
                        price: Number(order.total_amount)
                    }
                ]
            }
        ],
        redirectUrls: { confirmUrl, cancelUrl }
    };
    const bodyStr = JSON.stringify(body);
    const sig = await signLinePay(channelSecret, uri, bodyStr, nonce);

    const res = await fetch(host + uri, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-LINE-ChannelId': channelId,
            'X-LINE-Authorization-Nonce': nonce,
            'X-LINE-Authorization': sig
        },
        body: bodyStr
    });
    return res.json();
}

export async function confirmLinePayPayment({ channelId, channelSecret, sandbox, transactionId, amount }) {
    const host = sandbox ? 'https://sandbox-api-pay.line.me' : 'https://api-pay.line.me';
    const uri = `/v3/payments/${transactionId}/confirm`;
    const nonce = crypto.randomUUID();
    const bodyStr = JSON.stringify({ amount: Number(amount), currency: 'TWD' });
    const sig = await signLinePay(channelSecret, uri, bodyStr, nonce);

    const res = await fetch(host + uri, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json',
            'X-LINE-ChannelId': channelId,
            'X-LINE-Authorization-Nonce': nonce,
            'X-LINE-Authorization': sig
        },
        body: bodyStr
    });
    return res.json();
}
