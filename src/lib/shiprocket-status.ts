
export type ShippingStatus =
  | 'PENDING'
  | 'READY_TO_SHIP'
  | 'SHIPPED'
  | 'IN_TRANSIT'
  | 'OUT_FOR_DELIVERY'
  | 'DELIVERED';

/** Convert Shiprocket's human-readable courier statuses into the store's enum. */
export function mapShiprocketStatus(value: unknown): ShippingStatus | null {
  if (typeof value !== 'string') return null;
  const status = value.trim().toUpperCase().replace(/[_-]+/g, ' ').replace(/\s+/g, ' ');
  if (!status) return null;
  if (/DELIVERED/.test(status)) return 'DELIVERED';
  if (/OUT FOR DELIVERY/.test(status)) return 'OUT_FOR_DELIVERY';
  if (/IN TRANSIT|REACHED.*(HUB|DESTINATION)|ARRIVED AT|DEPARTED FROM|INSCAN/.test(status)) return 'IN_TRANSIT';
  if (/SHIPPED|PICKED UP|PICKUP DONE|PICKUP COMPLETED|HANDED OVER/.test(status)) return 'SHIPPED';
  if (/READY TO SHIP|PICKUP SCHEDULED|AWB ASSIGNED|LABEL GENERATED/.test(status)) return 'READY_TO_SHIP';
  if (/PENDING|NEW/.test(status)) return 'PENDING';
  return null;
}

