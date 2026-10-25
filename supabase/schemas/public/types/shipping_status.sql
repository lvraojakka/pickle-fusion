CREATE TYPE "public"."shipping_status" AS ENUM (
  'PENDING',
  'READY_TO_SHIP',
  'SHIPPED',
  'IN_TRANSIT',
  'OUT_FOR_DELIVERY',
  'DELIVERED'
);
