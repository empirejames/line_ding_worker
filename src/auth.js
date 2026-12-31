// Cloudflare Workers 原生 WebCrypto HMAC-SHA256 後台登入驗證

const COOKIE_NAME = 'ld_admin';

async function signPayload(payload, secret) {
    const enc = new TextEncoder();
    const key = await crypto.subtle.importKey(
        'raw',
        enc.encode(secret),
        { name: 'HMAC', hash: 'SHA-256' },
        false,
        ['sign']
    );
    const sig = await crypto.subtle.sign('HMAC', key, enc.encode(payload));
    const hex = Array.from(new Uint8Array(sig)).map(b => b.toString(16).padStart(2, '0')).join('');
    return `${payload}.${hex}`;
}

export async function createAdminCookie(adminPassword, isHttps) {
    const exp = Date.now() + 24 * 60 * 60 * 1000; // 24 小時有效
    const token = await signPayload(String(exp), `linedine-secret:${adminPassword}`);
    return `${COOKIE_NAME}=${token}; Path=/; HttpOnly; SameSite=Lax; Max-Age=86400${isHttps ? '; Secure' : ''}`;
}

export function clearAdminCookie() {
    return `${COOKIE_NAME}=; Path=/; HttpOnly; SameSite=Lax; Max-Age=0`;
}

export async function verifyAdminRequest(request, adminPassword) {
    const cookieHeader = request.headers.get('Cookie') || '';
    const match = cookieHeader.match(/(?:^|;\s*)ld_admin=([^;]+)/);
    if (!match) return false;

    const raw = match[1];
    const dotIdx = raw.lastIndexOf('.');
    if (dotIdx <= 0) return false;

    const expStr = raw.slice(0, dotIdx);
    const exp = Number(expStr);
    if (!exp || Date.now() > exp) return false;

    const expected = await signPayload(expStr, `linedine-secret:${adminPassword}`);
    return expected === raw;
}
