CREATE TABLE "public"."checkout_rate_limits" (
  "identity_hash" text                     NOT NULL,
  "window_start"  timestamp with time zone NOT NULL,
  "request_count" integer                  NOT NULL DEFAULT 0,
  CONSTRAINT "checkout_rate_limits_pkey" PRIMARY KEY (identity_hash, window_start)
);

ALTER TABLE "public"."checkout_rate_limits"
  ENABLE ROW LEVEL SECURITY;

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checkout_rate_limits" TO "anon", "authenticated";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checkout_rate_limits" TO "service_role";

REVOKE ALL ON TABLE "public"."checkout_rate_limits" FROM "postgres";

GRANT DELETE, INSERT, MAINTAIN, REFERENCES, SELECT, TRIGGER, TRUNCATE, UPDATE ON TABLE "public"."checkout_rate_limits" TO "postgres";
