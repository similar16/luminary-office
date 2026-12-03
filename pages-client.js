const officeBase = 'https://gfvaeeopdgzhyimwcpqz.supabase.co/functions/v1/office/';
const sessionKey = 'luminary-academy-session';
async function officeFetch(path, options = {}) {
  const headers = new Headers(options.headers);
  const token = sessionStorage.getItem(sessionKey);
  if (token) headers.set('x-office-session', token);
  const logout = path === '/api/logout';
  if (logout) sessionStorage.removeItem(sessionKey);
  const response = await fetch(officeBase + path.slice('/api/'.length), {...options, headers, credentials:'omit'});
  if (logout) return response;
  if (sessionStorage.getItem(sessionKey) !== token) throw Error('账号已切换，请重新操作。');
  const next = response.headers.get('x-office-session');
  if (next) sessionStorage.setItem(sessionKey, next);
  if (next === '' || response.status === 401) sessionStorage.removeItem(sessionKey);
  if (token && response.status === 401 && path !== '/api/login') window.dispatchEvent(new Event('office-session-expired'));
  return response;
}
document.addEventListener('click', async event => {
  const link = event.target.closest?.('a[data-office-download]');
  if (!link) return;
  event.preventDefault();
  try {
    const response = await officeFetch(link.getAttribute('href'));
    if (!response.ok) throw Error('下载失败，请重新登录后再试。');
    const url = URL.createObjectURL(await response.blob());
    const a = document.createElement('a');
    a.href = url;
    const filename = response.headers.get('content-disposition')?.match(/filename\*=UTF-8''([^;]+)/i)?.[1];
    a.download = filename ? decodeURIComponent(filename) : (link.href.includes('/export?') ? '出勤统计.csv' : '资料');
    document.body.append(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  } catch (err) { alert(err.message); }
});

