'use client';

import Link from 'next/link';
import { useEffect, useState } from 'react';

type OrderStatusData = { order_number: string; status: string; payment_status: string; shipping_status: string; created_at: string; total: number };

export function OrderStatus({ orderNumber, initialOrderId, initialToken }: { orderNumber: string; initialOrderId?: string; initialToken?: string }) {
  const [order, setOrder] = useState<OrderStatusData | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    const params = new URLSearchParams(window.location.hash.replace(/^#/, ''));
    const orderId = initialOrderId || params.get('orderId') || sessionStorage.getItem(`pf-order-id:${orderNumber}`) || '';
    const token = initialToken || params.get('accessToken') || sessionStorage.getItem(`pf-order-token:${orderNumber}`) || '';
    if (window.location.hash) window.history.replaceState(null, '', window.location.pathname + window.location.search);
    if (!orderId || !token) {
      setError('This order link is missing its secure access details. Use the link from your order confirmation.');
      setLoading(false);
      return () => { active = false; };
    }
    sessionStorage.setItem(`pf-order-id:${orderNumber}`, orderId);
    sessionStorage.setItem(`pf-order-token:${orderNumber}`, token);
    fetch(`/api/checkout/${encodeURIComponent(orderId)}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accessToken: token }),
      cache: 'no-store',
    })
      .then(async (response) => {
        const data = await response.json();
        if (!response.ok) throw new Error(data.error || 'We could not load your order.');
        return data as OrderStatusData;
      })
      .then((data) => { if (active) setOrder(data); })
      .catch((reason: unknown) => { if (active) setError(reason instanceof Error ? reason.message : 'We could not load your order.'); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [initialOrderId, initialToken, orderNumber]);

  return <main className="wrap page prose order-status"><p className="eyebrow">PICKLE FUSION · ORDER UPDATE</p><h1>{order ? (order.payment_status === 'PAID' ? 'Your order is confirmed.' : 'Your order status') : 'Order update'}</h1>{loading ? <div className="notice" aria-live="polite">Loading your secure order details…</div> : error ? <div className="notice" role="alert"><p>{error}</p></div> : order && <><p>Order <strong>{order.order_number || orderNumber}</strong></p><div className="facts"><span>Order status</span><strong>{order.status.replaceAll('_', ' ')}</strong><span>Payment</span><strong>{order.payment_status.replaceAll('_', ' ')}</strong><span>Shipping</span><strong>{order.shipping_status.replaceAll('_', ' ')}</strong></div><p className="muted">Shipping progress will appear here as it is updated.</p></>}<Link className="button outline" href="/shop">Continue shopping</Link></main>;
}
