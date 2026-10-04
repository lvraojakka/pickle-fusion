export type RazorpayOrder = { id: string; amount: number; currency: string; receipt: string; status: string };
export async function createRazorpayOrder(input: { amount: number; receipt: string; keyId: string; keySecret: string }): Promise<RazorpayOrder> {
  const response = await fetch('https://api.razorpay.com/v1/orders', {
    method: 'POST',
    headers: { Authorization: `Basic ${Buffer.from(`${input.keyId}:${input.keySecret}`).toString('base64')}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ amount: input.amount, currency: 'INR', receipt: input.receipt, payment_capture: 1 }),
    cache: 'no-store',
  });
  const data = await response.json().catch(() => null) as RazorpayOrder | null;
  if (!response.ok || !data?.id || data.amount !== input.amount || data.currency !== 'INR') throw new Error('Payment provider could not create an order');
  return data;
}
