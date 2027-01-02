// 使用 Google Gemini REST API 根據 D1 即時菜單與商店設定回覆顧客

export async function askGeminiStoreAssistant({ apiKey, userMessage, settings, menuItems, promos, baseUrl }) {
    if (!apiKey || !userMessage) return null;

    const menuText = (menuItems || []).map(m => {
        const status = m.in_stock ? (m.stock_count >= 0 ? `供應中(餘${m.stock_count}份)` : '供應中') : '已售完';
        return `- ${m.name}（${m.category}）：$${m.price}｜${status}`;
    }).join('\n');

    const promoText = (promos || []).filter(p => p.active).map(p =>
        `- 優惠碼 ${p.code}：${p.discount_type === 'percent' ? `折 ${p.discount_value}%` : `折 $${p.discount_value}`}（低消 $${p.min_amount}）`
    ).join('\n') || '目前無公開優惠碼';

    const systemPrompt = `你是「${settings.store_name || '瑞哥雞肉飯'}」的親切 LINE 客服小編。
請用自然、簡潔、有禮貌的台灣繁體中文回答客人問題（控制在 120 字以內，方便手機閱讀）。

【店家即時資料】
- 目前狀態：${settings.is_open === 'false' ? '休息中（暫停接單）' : '營業中'}
- 營業時間：${settings.open_time || '11:00'} - ${settings.close_time || '20:00'}
- 地址：${settings.address || ''}
- 電話：${settings.phone || ''}
- 公告：${settings.announcement || ''}
- 外送範圍：門市方圓 ${settings.delivery_radius || '3000'} 公尺內

【即時菜單】
${menuText}

【優惠活動】
${promoText}

【常用連結】
- 線上點餐：${baseUrl}/menu
- 揪團點餐：${baseUrl}/group
- 集點與抽獎：${baseUrl}/points
- 查詢訂單進度：${baseUrl}/history

【店家自訂規則與補充說明】
${settings.ai_custom_rules || '只回答營業時間、地址電話、菜單價格、售完狀態、外送範圍與點餐連結。'}

【重要規則】
1. 只能依據上方真實資料與自訂規則回答，絕對不可自行編造菜色、價格或答應免運/退費。
2. 若客人詢問的餐點標記為「已售完」，請禮貌告知並推薦其他供應中的餐點。
3. 若客人問題超出允許範圍、屬於客訴、要求修改/取消訂單、或單純打招呼不需要回覆，請「只輸出」四個字元（不要加其他文字）：[NO_REPLY]`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userMessage }] }],
            generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 300
            }
        })
    });

    if (!res.ok) return null;
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) return null;
    const trimmed = reply.trim();
    if (trimmed.includes('[NO_REPLY]')) return null;
    return trimmed;
}
