CREATE TYPE "public"."intake_request_status" AS ENUM('submitted', 'accepted', 'declined', 'cancelled');--> statement-breakpoint
CREATE TABLE "intake_request_items" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_id" uuid NOT NULL,
	"commodity_id" uuid NOT NULL,
	"raw_quantity" numeric(12, 3) NOT NULL,
	"raw_unit" "weight_unit" NOT NULL,
	"avg_sack_weight_kg" numeric(8, 3),
	"estimated_mt" numeric(12, 6) NOT NULL,
	"notes" text
);
--> statement-breakpoint
CREATE TABLE "intake_requests" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"request_ref" text NOT NULL,
	"requester_id" uuid NOT NULL,
	"warehouse_location" "warehouse_location" NOT NULL,
	"expected_drop_off_date" timestamp,
	"notes" text,
	"status" "intake_request_status" DEFAULT 'submitted' NOT NULL,
	"decline_reason" text,
	"reviewed_by" uuid,
	"reviewed_at" timestamp,
	"receipt_id" uuid,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"updated_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "intake_requests_request_ref_unique" UNIQUE("request_ref")
);
--> statement-breakpoint
ALTER TABLE "intake_request_items" ADD CONSTRAINT "intake_request_items_request_id_intake_requests_id_fk" FOREIGN KEY ("request_id") REFERENCES "public"."intake_requests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_request_items" ADD CONSTRAINT "intake_request_items_commodity_id_commodities_id_fk" FOREIGN KEY ("commodity_id") REFERENCES "public"."commodities"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_requests" ADD CONSTRAINT "intake_requests_requester_id_users_id_fk" FOREIGN KEY ("requester_id") REFERENCES "public"."users"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_requests" ADD CONSTRAINT "intake_requests_reviewed_by_users_id_fk" FOREIGN KEY ("reviewed_by") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "intake_requests" ADD CONSTRAINT "intake_requests_receipt_id_warehouse_receipts_id_fk" FOREIGN KEY ("receipt_id") REFERENCES "public"."warehouse_receipts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "iri_request_idx" ON "intake_request_items" USING btree ("request_id");--> statement-breakpoint
CREATE INDEX "ir_requester_idx" ON "intake_requests" USING btree ("requester_id");--> statement-breakpoint
CREATE INDEX "ir_status_idx" ON "intake_requests" USING btree ("status");