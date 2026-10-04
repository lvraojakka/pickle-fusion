import { OrderStatus } from '@/components/order-status';

export default async function OrderTrackingPage({ params, searchParams }: { params: Promise<{ orderNumber: string }>; searchParams: Promise<{ orderId?: string; accessToken?: string }> }) {
  const [{ orderNumber }, query] = await Promise.all([params, searchParams]);
  return <OrderStatus orderNumber={orderNumber} initialOrderId={query.orderId} initialToken={query.accessToken} />;
}
