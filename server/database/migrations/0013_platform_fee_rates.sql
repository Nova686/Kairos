CREATE TABLE "platform_fee_rates" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"owner_id" uuid NOT NULL,
	"platform" text NOT NULL,
	"fee_basis_points" integer DEFAULT 0 NOT NULL,
	"fixed_fee_cents" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "platform_fee_rates_fee_basis_points_check" CHECK ("platform_fee_rates"."fee_basis_points" between 0 and 10000),
	CONSTRAINT "platform_fee_rates_fixed_fee_cents_check" CHECK ("platform_fee_rates"."fixed_fee_cents" >= 0)
);
--> statement-breakpoint
ALTER TABLE "platform_fee_rates" ADD CONSTRAINT "platform_fee_rates_owner_id_users_id_fk" FOREIGN KEY ("owner_id") REFERENCES "public"."users"("id") ON DELETE restrict ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "platform_fee_rates_owner_id_platform_unique" ON "platform_fee_rates" USING btree ("owner_id",lower("platform"));