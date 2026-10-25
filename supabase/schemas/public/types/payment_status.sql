CREATE TYPE "public"."payment_status" AS ENUM (
  'PENDING',
  'PAID',
  'FAILED',
  'REFUNDED',
  'PARTIALLY_REFUNDED'
);
