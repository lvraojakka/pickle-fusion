
import { adminDb } from '@/lib/supabase/supabase-admin';
import { shiprocket } from '@/lib/shipping/shiprocket';

type OrderRow = {
  id: string;
  order_number: string;
  customer_id: string;
  address_id: string;
  payment_status: string;
  status: string;
  stock_released_at: string | null;
  created_at: string;
  subtotal: number;
  shipment_id: string | null;
  shiprocket_order_id: string | null;
};

function required(value: string | undefined, name: string): string {
  if (!value) throw new Error(`${name} is not configured`);
  return value;
}

function splitName(fullName: string) {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  return {
    firstName: parts.shift() || 'Customer',
    lastName: parts.join(' ') || '.',
  };
}

function weightInKg(label: string): number {
  const value = label.trim().toLowerCase();
  const match = value.match(/^(\d+(?:\.\d+)?)\s*(kg|g|gm|gram|grams)?$/);

  if (!match) return 0;

  const amount = Number(match[1]);
  const unit = match[2] || 'g';

  return unit === 'kg' ? amount : amount / 1000;
}

export async function createOrderShipment(orderId: string): Promise<void> {
  const db = adminDb();

  if (!db) {
    throw new Error('Order service is not configured.');
  }

  const { data: order, error: orderError } = await db
    .from('orders')
    .select(
      'id, order_number, customer_id, address_id, payment_status, status, stock_released_at, created_at, subtotal, shipment_id, shiprocket_order_id',
    )
    .eq('id', orderId)
    .maybeSingle();

  if (orderError) throw orderError;
  if (!order) throw new Error('Order not found.');

  const typedOrder = order as OrderRow;

  // Never create a shipment for an unpaid or refund-pending order.
  if (
    typedOrder.payment_status !== 'PAID' ||
    typedOrder.status === 'REFUND_PENDING' ||
    typedOrder.stock_released_at
  ) {
    return;
  }

  // An existing shipment must never be recreated.
  if (typedOrder.shipment_id || typedOrder.shiprocket_order_id) {
    return;
  }

  const { data: claimed, error: claimError } = await db.rpc(
    'claim_shiprocket_order',
    { p_order_id: typedOrder.id },
  );

  if (claimError) throw claimError;
  if (claimed !== true) return;

  try {
    const [
      customerResult,
      addressResult,
      itemsResult,
    ] = await Promise.all([
      db
        .from('customers')
        .select('full_name, phone, email')
        .eq('id', typedOrder.customer_id)
        .maybeSingle(),
      db
        .from('addresses')
        .select('line1, line2, area, city, state, pincode')
        .eq('id', typedOrder.address_id)
        .maybeSingle(),
      db
        .from('order_items')
        .select('variant_id, product_name, weight, unit_price, quantity, line_total')
        .eq('order_id', typedOrder.id),
    ]);

    if (customerResult.error) throw customerResult.error;
    if (addressResult.error) throw addressResult.error;
    if (itemsResult.error) throw itemsResult.error;

    const customer = customerResult.data;
    const address = addressResult.data;
    const items = itemsResult.data;

    if (!customer) throw new Error('Order customer was not found.');
    if (!address) throw new Error('Order delivery address was not found.');
    if (!items?.length) throw new Error('Order has no items.');

    const { firstName, lastName } = splitName(customer.full_name || '');

    const pickupLocation = required(
      process.env.SHIPROCKET_PICKUP_LOCATION,
      'SHIPROCKET_PICKUP_LOCATION',
    );
console.log('pickupLocation=====', pickupLocation);

    const length = Number(process.env.SHIPROCKET_LENGTH_CM || 15);
    const breadth = Number(process.env.SHIPROCKET_BREADTH_CM || 15);
    const height = Number(process.env.SHIPROCKET_HEIGHT_CM || 20);
    const defaultWeight = Number(
      process.env.SHIPROCKET_DEFAULT_WEIGHT_KG || 1,
    );

    if (
      !Number.isFinite(length) || length <= 0 ||
      !Number.isFinite(breadth) || breadth <= 0 ||
      !Number.isFinite(height) || height <= 0 ||
      !Number.isFinite(defaultWeight) || defaultWeight <= 0
    ) {
      throw new Error('Invalid Shiprocket parcel dimensions or weight.');
    }

    // Estimate parcel weight from item labels and quantities.
    // Use the configured default as the minimum packed weight.
    const netWeight = items.reduce((sum, item) => {
      return sum + weightInKg(String(item.weight || '')) * Number(item.quantity);
    }, 0);

    const parcelWeight = Math.max(
      defaultWeight,
      netWeight > 0 ? netWeight * 1.2 + 0.1 : defaultWeight,
    );

    const orderDate = new Date(typedOrder.created_at)
      .toISOString()
      .slice(0, 16)
      .replace('T', ' ');

    const addressLine2 = [address.line2, address.area]
      .filter(Boolean)
      .join(', ');

    const orderItems = items.map((item, index) => ({
      name: `${item.product_name} ${item.weight || ''}`.trim(),
      sku: `${item.variant_id || 'ITEM'}-${index + 1}`,
      units: Number(item.quantity),
      selling_price: Number(item.unit_price),
      discount: '0',
      tax: '0',
      hsn: '',
    }));

   const payload: import('@/lib/shipping/shiprocket').ShiprocketOrder = {
      order_id: typedOrder.order_number,
      order_date: orderDate,
      pickup_location: pickupLocation,
      channel_id: '',
      comment: '',
      billing_customer_name: firstName,
      billing_last_name: lastName,
      billing_address: address.line1,
      billing_address_2: addressLine2,
      billing_city: address.city,
      billing_state: address.state,
      billing_country: 'India',
      billing_pincode: String(address.pincode),
      billing_email: customer.email || '',
      billing_phone: String(customer.phone || ''),
      shipping_is_billing: true,
      order_items: orderItems,
      payment_method: 'Prepaid',
      shipping_charges: 0,
      giftwrap_charges: 0,
      transaction_charges: 0,
      total_discount: 0,
      sub_total: Number(typedOrder.subtotal),
      length,
      breadth,
      height,
      weight: Number(parcelWeight.toFixed(3)),
    };

    const result = await shiprocket.createOrder(payload);

    const shiprocketOrderId = String(result.order_id);
    const shipmentId = String(result.shipment_id);

    const { error: saveError } = await db
      .from('orders')
      .update({
        shiprocket_order_id: shiprocketOrderId,
        shipment_id: shipmentId,
        shipment_creation_status: 'CREATED',
        shipment_creation_error: null,
        shipment_created_at: new Date().toISOString(),
        shipping_status: 'READY_TO_SHIP',
      })
      .eq('id', typedOrder.id)
      .eq('shipment_creation_status', 'CREATING');

    if (saveError) {
      // Shiprocket may already have accepted the order. Do not blindly retry.
      await db
        .from('orders')
        .update({
          shipment_creation_status: 'UNKNOWN',
          shipment_creation_error:
            'Shiprocket order may have been created; database save failed. Reconcile before retrying.',
        })
        .eq('id', typedOrder.id)
        .eq('shipment_creation_status', 'CREATING');

      throw new Error(
        'Shiprocket accepted the request or may have accepted it, but saving the result failed. Reconcile the shipment before retrying.',
      );
    }
  } catch (error) {
    const message =
      error instanceof Error ? error.message : 'Unknown Shiprocket error';

    // Avoid automatic retries: a network error can occur after Shiprocket
    // accepts the request. Reconcile uncertain outcomes before retrying.
    await db
      .from('orders')
      .update({
        shipment_creation_status: 'UNKNOWN',
        shipment_creation_error: message.slice(0, 1000),
      })
      .eq('id', typedOrder.id)
      .eq('shipment_creation_status', 'CREATING');

    throw error;
  }
}
