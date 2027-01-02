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
- 支援付款方式：${settings.linepay_channel_id ? '現金、LINE Pay' : '現場現金付款'}
- 地址：${settings.address || ''}
- 電話：${settings.phone || ''}
- 公告：${settings.announcement || ''}

【即時菜單】
${menuText}

【優惠活動】
${promoText}

【店家自訂規則與補充說明】
${settings.ai_custom_rules || '只回答營業時間、地址電話、菜單價格、售完狀態與外送範圍。'}

【重要規則】
1. 只能依據上方真實資料與自訂規則回答，絕對不可自行編造菜色、價格或答應免運/退費。
2. 絕對不要主動提供或貼出任何線上點餐網址或連結，也不要主動提及「外送範圍幾公尺」或「營業至 20:00」。
3. 回答務必精簡（1～3 句話即可），絕對不要主動把整份菜單或所有品項逐條列出來！只有當客人明確詢問某一道菜的價格或是否還有賣時，才針對那道菜回答。
4. 若客人詢問的餐點標記為「已售完」，請禮貌告知。
5. 只要符合「店家自訂規則」裡有交代要回覆的情境（例如：試算點餐金額、詢問辣椒、告知 11:30–12:30 無法預訂等），就一定要回覆，不可輸出 [NO_REPLY]。只有在完全無關的閒聊、客訴或單純打招呼時，才只輸出四個字元：[NO_REPLY]`;

    const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${encodeURIComponent(apiKey)}`;
    const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
            systemInstruction: { parts: [{ text: systemPrompt }] },
            contents: [{ role: 'user', parts: [{ text: userMessage }] }],
            generationConfig: {
                temperature: 0.4,
                maxOutputTokens: 600,
                thinkingConfig: { thinkingBudget: 0 }
            }
        })
    });

    if (!res.ok) {
        console.error('[Gemini Error]', res.status, await res.text().catch(() => ''));
        return null;
    }
    const data = await res.json();
    const reply = data?.candidates?.[0]?.content?.parts?.[0]?.text;
    if (!reply) return null;
    const trimmed = reply.trim();
    if (trimmed.includes('[NO_REPLY]')) return null;
    return trimmed;
}
