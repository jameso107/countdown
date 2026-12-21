// Coupon book client. The server keeps the shared state; this just talks to it.

async function call(init) {
  let res;
  try {
    res = await fetch('/api/coupons', { cache: 'no-store', ...init });
  } catch {
    throw new Error('No connection. Try again in a moment.');
  }
  let data = null;
  try { data = await res.json(); } catch { /* not JSON */ }
  if (!res.ok) {
    const err = new Error(data?.error || 'Something went wrong. Try again?');
    err.state = data?.state;
    throw err;
  }
  return data;
}

export const loadCoupons = () => call({ method: 'GET' });

export const couponAction = (body) =>
  call({ method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
