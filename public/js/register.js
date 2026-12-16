// const API_BASE = 'http://localhost:3001'; // 本地開發環境 - 生產環境使用相對路徑

document.getElementById('registerForm').onsubmit = async function(e) {
  e.preventDefault();
  const msgEl = document.getElementById('registerMsg');
  const username = this.username.value.trim();
  if (!/^09[0-9]{8}$/.test(username)) {
    msgEl.textContent = '請輸入正確的手機門號';
    return;
  }

  msgEl.textContent = '註冊中...';
  try {
    const res = await fetch('/api/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ username, role: 'user' })
    });
    const text = await res.text();
    let data = {};
    try {
      data = text ? JSON.parse(text) : {};
    } catch {
      msgEl.textContent = res.status >= 500
        ? '伺服器暫時無法處理註冊，請稍後再試'
        : '註冊失敗，請稍後再試';
      return;
    }

    if (data.success) {
      window.location.href = '/login.html?username=' + encodeURIComponent(username);
      return;
    }
    msgEl.textContent = data.message || '註冊失敗';
  } catch (err) {
    console.error('註冊請求失敗:', err);
    msgEl.textContent = '網路異常，請檢查連線後再試';
  }
};
