import { renderLayout } from './layout.js';

export function renderCheckinPage(settings) {
    const radius = settings.checkin_radius || '200';
    const content = `
    <div class="page-header">
        <div class="container">
            <h1><i class="fa-solid fa-clock"></i> 員工 GPS 上下班打卡</h1>
            <p>需在門市方圓 ${radius} 公尺內定位打卡</p>
        </div>
    </div>

    <div class="container" style="padding: 2rem 1rem 4rem; max-width: 580px;">
        <div class="glass-card" style="background:#fff; padding:1.75rem; border-radius:18px; box-shadow:0 8px 30px rgba(0,0,0,0.08); margin-bottom:1.5rem;">
            <div style="margin-bottom:1rem;">
                <label style="display:block; font-weight:700; margin-bottom:0.4rem;">員工姓名 *</label>
                <input id="emp-name" placeholder="請輸入您的姓名" style="width:100%; padding:0.75rem; border:1.5px solid #cbd5e1; border-radius:10px; font-size:1rem;">
            </div>
            <div style="display:grid; grid-template-columns: 1fr 1fr; gap:0.75rem;">
                <button type="button" onclick="doCheckin('clock_in')" class="btn btn-primary btn-xl" style="background:#06C755;">
                    <i class="fa-solid fa-right-to-bracket"></i> 上班打卡
                </button>
                <button type="button" onclick="doCheckin('clock_out')" class="btn btn-xl" style="background:#ef4444; color:#fff; border:none;">
                    <i class="fa-solid fa-right-from-bracket"></i> 下班打卡
                </button>
            </div>
            <div id="checkin-msg" style="margin-top:1rem; font-size:0.92rem; text-align:center;"></div>
        </div>
    </div>`;

    const extraScripts = `
    <script>
        const empInput = document.getElementById('emp-name');
        empInput.value = localStorage.getItem('linedine_emp_name') || '';

        async function doCheckin(action) {
            const employeeName = empInput.value.trim();
            if (!employeeName) {
                empInput.focus();
                return Swal.fire('請輸入姓名', '', 'warning');
            }
            localStorage.setItem('linedine_emp_name', employeeName);

            const msgEl = document.getElementById('checkin-msg');
            if (!navigator.geolocation) {
                return Swal.fire('裝置不支援定位', '請使用手機或支援 GPS 的瀏覽器', 'error');
            }

            msgEl.innerHTML = '<span style="color:#64748b;">📡 正在取得 GPS 定位中...</span>';
            navigator.geolocation.getCurrentPosition(async (pos) => {
                try {
                    const res = await fetch('/api/attendance/checkin', {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({
                            employeeName,
                            action,
                            lat: pos.coords.latitude,
                            lng: pos.coords.longitude
                        })
                    });
                    const data = await res.json();
                    if (!data.ok) {
                        msgEl.innerHTML = '<span style="color:#ef4444; font-weight:700;">❌ ' + data.error + '</span>';
                        return Swal.fire('打卡失敗', data.error, 'error');
                    }
                    const label = action === 'clock_in' ? '上班打卡成功' : '下班打卡成功';
                    msgEl.innerHTML = '<span style="color:#06C755; font-weight:700;">✅ ' + label + '（' + data.twTime + '，距離門市 ' + data.distanceMeters + ' 公尺）</span>';
                    Swal.fire('✅ ' + label, '時間：' + data.twTime + '<br>距離門市：' + data.distanceMeters + ' 公尺', 'success');
                } catch (e) {
                    Swal.fire('連線錯誤', e.message, 'error');
                }
            }, (err) => {
                msgEl.innerHTML = '<span style="color:#ef4444;">⚠️ 請允許瀏覽器存取位置權限</span>';
                Swal.fire('無法取得定位', '請開啟手機定位並允許瀏覽器存取位置', 'warning');
            }, { enableHighAccuracy: true, timeout: 10000 });
        }
    </script>`;

    return renderLayout({ title: '員工打卡', settings, content, extraScripts });
}
