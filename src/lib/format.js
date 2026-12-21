// Change the currency symbol here and it updates everywhere
export const CURRENCY = '$';

export function formatPrice(value) {
  const n = Number(value);
  return `${CURRENCY}${Number.isFinite(n) ? n.toFixed(2) : '0.00'}`;
}

export function formatDate(iso) {
  try {
    return new Date(iso).toLocaleString(undefined, { year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return String(iso);
  }
}

export function shortOrderId(id) {
  return `#${String(id).slice(0, 8).toUpperCase()}`;
}

export function statusLabel(status) {
  return { pending: 'Pending', confirmed: 'Confirmed', shipped: 'Shipped', delivered: 'Delivered', cancelled: 'Cancelled' }[status] ?? status;
}

export function paymentLabel(method, status) {
  if (method === 'card') return status === 'paid' ? 'Card (paid)' : `Card (${status})`;
  return status === 'paid' ? 'Cash on delivery (paid)' : 'Cash on delivery (pay when it arrives)';
}

export function formatShortDate(iso) {
  try {
    return new Date(iso).toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' });
  } catch {
    return String(iso);
  }
}
