-- Schema-only baseline for a new empty database; do not apply to the existing imported schema.
CREATE SCHEMA "migration_full_01";
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_capi_log" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"event_name" text NOT NULL,
	"event_id" text NOT NULL,
	"contact_id" text,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_gconv_queue" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"event" text NOT NULL,
	"order_id" text NOT NULL,
	"contact_id" text,
	"conversion_action" text NOT NULL,
	"value" double precision,
	"currency" text NOT NULL,
	"occurred_at" text NOT NULL,
	"click_kind" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"next_at" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"sent_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_leadforms" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"page_id" text NOT NULL,
	"form_id" text NOT NULL,
	"spec" text NOT NULL,
	"status" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_rule_log" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"rule_id" text NOT NULL,
	"rule_name" text NOT NULL,
	"platform" text NOT NULL,
	"campaign_id" text NOT NULL,
	"campaign_name" text NOT NULL,
	"value" double precision,
	"action" text NOT NULL,
	"result" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_gconv_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"enabled" bigint NOT NULL,
	"config" text NOT NULL,
	"last_run_at" text,
	"last_error" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_oauth_pending" (
	"nonce" text PRIMARY KEY NOT NULL,
	"platform" text NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"verifier" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"lead_ads" bigint NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."_migrations" (
	"name" text PRIMARY KEY NOT NULL,
	"applied_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ab_tests" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"page_id" text NOT NULL,
	"name" text NOT NULL,
	"status" text NOT NULL,
	"goal" text NOT NULL,
	"winner_id" text,
	"started_at" text,
	"ended_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."abuse_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"category" text NOT NULL,
	"urls" text NOT NULL,
	"explanation" text NOT NULL,
	"reporter_name" text NOT NULL,
	"reporter_email" text NOT NULL,
	"good_faith" bigint NOT NULL,
	"tenant_id" text,
	"status" text NOT NULL,
	"decision" text NOT NULL,
	"decided_at" text,
	"decided_by" text NOT NULL,
	"ip_hash" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."academy_meta" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."academy_state" (
	"user_id" text PRIMARY KEY NOT NULL,
	"tour_id" text,
	"step" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"number" text NOT NULL,
	"name" text NOT NULL,
	"type" text NOT NULL,
	"kind" text NOT NULL,
	"auto_tax" text NOT NULL,
	"grp" text NOT NULL,
	"active" bigint NOT NULL,
	"custom" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_audit" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"at" text NOT NULL,
	"user_id" text,
	"actor" text NOT NULL,
	"action" text NOT NULL,
	"entry_id" text,
	"detail" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_bank_imports" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"format" text NOT NULL,
	"txns" bigint NOT NULL,
	"new_txns" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_bank_txns" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"import_id" text,
	"booking_date" text NOT NULL,
	"value_date" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"counterparty" text NOT NULL,
	"counterparty_iban" text NOT NULL,
	"purpose" text NOT NULL,
	"end_to_end_id" text NOT NULL,
	"bank_ref" text NOT NULL,
	"account_iban" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"status" text NOT NULL,
	"match" text NOT NULL,
	"entry_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_lines" (
	"id" text PRIMARY KEY NOT NULL,
	"entry_id" text NOT NULL,
	"location_id" text NOT NULL,
	"line_no" bigint NOT NULL,
	"account" text NOT NULL,
	"side" text NOT NULL,
	"cents" bigint NOT NULL,
	"tax_code" text NOT NULL,
	"is_tax" bigint NOT NULL,
	"text" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"sha256" text NOT NULL,
	"source" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"seq" bigint NOT NULL,
	"number" text NOT NULL,
	"date" text NOT NULL,
	"doc_date" text NOT NULL,
	"due_date" text,
	"period" text NOT NULL,
	"text" text NOT NULL,
	"doc_ref" text NOT NULL,
	"source" text NOT NULL,
	"source_id" text,
	"source_key" text,
	"postings" text NOT NULL,
	"currency" text NOT NULL,
	"party_name" text NOT NULL,
	"contact_id" text,
	"receipt_id" text,
	"document_id" text,
	"reverses_id" text,
	"reversed_by" text,
	"prev_hash" text NOT NULL,
	"hash" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_periods" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"period" text NOT NULL,
	"locked_at" text,
	"locked_by" text,
	"locked_by_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"receipt_key" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."acc_receipts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"document_id" text,
	"status" text NOT NULL,
	"source" text NOT NULL,
	"supplier" text NOT NULL,
	"supplier_key" text NOT NULL,
	"supplier_vat_id" text NOT NULL,
	"invoice_no" text NOT NULL,
	"invoice_date" text,
	"due_date" text,
	"currency" text NOT NULL,
	"net_cents" bigint,
	"vat_cents" bigint,
	"gross_cents" bigint,
	"vat_rate" double precision,
	"reverse_charge" bigint NOT NULL,
	"credit_note" bigint NOT NULL,
	"lines" text NOT NULL,
	"account" text NOT NULL,
	"payment" text NOT NULL,
	"extraction" text NOT NULL,
	"iban" text NOT NULL,
	"contact_id" text,
	"entry_id" text,
	"payment_entry_id" text,
	"bank_txn_id" text,
	"note" text NOT NULL,
	"from_email" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_activity" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"campaign_id" text,
	"platform" text,
	"remote_id" text,
	"kind" text NOT NULL,
	"summary" text NOT NULL,
	"actor" text NOT NULL,
	"via" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"goal" text NOT NULL,
	"status" text NOT NULL,
	"spec" text NOT NULL,
	"remote" text NOT NULL,
	"remote_id" text,
	"currency" text NOT NULL,
	"last_error" text,
	"created_by" text,
	"created_via" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"published_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_approvals" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"campaign_id" text,
	"remote_id" text NOT NULL,
	"campaign_name" text NOT NULL,
	"action" text NOT NULL,
	"payload" text NOT NULL,
	"summary" text NOT NULL,
	"requested_by" text,
	"requested_by_name" text NOT NULL,
	"requested_via" text NOT NULL,
	"status" text NOT NULL,
	"decided_by" text,
	"decided_by_name" text NOT NULL,
	"decided_at" text,
	"result" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_audiences" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"smart_list_id" text,
	"source_id" text,
	"platform_id" text NOT NULL,
	"status" text NOT NULL,
	"spec" text NOT NULL,
	"sent" bigint NOT NULL,
	"skipped" bigint NOT NULL,
	"last_error" text,
	"last_sync_at" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_rules" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"platform" text NOT NULL,
	"campaign_ref" text NOT NULL,
	"metric" text NOT NULL,
	"op" text NOT NULL,
	"value" double precision NOT NULL,
	"window_days" bigint NOT NULL,
	"min_spend_cents" bigint NOT NULL,
	"action" text NOT NULL,
	"enabled" bigint NOT NULL,
	"last_run_at" text,
	"last_triggered_at" text,
	"times_triggered" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_payouts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"affiliate_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"method" text NOT NULL,
	"reference" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"paid_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"affiliate_id" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_login_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"affiliate_id" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"program_id" text NOT NULL,
	"contact_id" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"code" text NOT NULL,
	"status" text NOT NULL,
	"payout_method" text NOT NULL,
	"iban" text NOT NULL,
	"bic" text NOT NULL,
	"paypal_email" text NOT NULL,
	"notes" text NOT NULL,
	"source" text NOT NULL,
	"login_ip_hash" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_commissions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"program_id" text NOT NULL,
	"affiliate_id" text NOT NULL,
	"contact_id" text,
	"invoice_id" text,
	"kind" text NOT NULL,
	"base_cents" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"original_cents" bigint,
	"status" text NOT NULL,
	"note" text NOT NULL,
	"reversal_of" text,
	"payout_id" text,
	"created_at" text NOT NULL,
	"approved_at" text,
	"paid_at" text,
	"reversed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"max_daily_budget_cents" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_clicks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"affiliate_id" text NOT NULL,
	"visitor_id" text NOT NULL,
	"ip_hash" text NOT NULL,
	"landing" text NOT NULL,
	"referrer" text NOT NULL,
	"counted" bigint NOT NULL,
	"reason" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agency_api_keys" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"prefix" text NOT NULL,
	"key_hash" text NOT NULL,
	"scope" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"last_used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agency_settings" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_events" (
	"seq" bigint PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"type" text NOT NULL,
	"area" text,
	"user_id" text,
	"data" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_bridge_codes" (
	"code_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"expires_at" text NOT NULL,
	"used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_ai_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"prompt" text NOT NULL,
	"result" text NOT NULL,
	"cost_micros" bigint NOT NULL,
	"status" text NOT NULL,
	"applied_agent_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_bridge_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"device_id" text NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"cli" text NOT NULL,
	"mcp_token_hash" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"started_at" text,
	"finished_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_files" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agency_banners" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"message" text NOT NULL,
	"link_url" text NOT NULL,
	"link_label" text NOT NULL,
	"tone" text NOT NULL,
	"location_ids" text,
	"starts_at" text,
	"ends_at" text,
	"dismissible" bigint NOT NULL,
	"active" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_gpt_keys" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"prefix" text NOT NULL,
	"key_hash" text NOT NULL,
	"tools" text NOT NULL,
	"allow_write" bigint NOT NULL,
	"allow_sensitive" bigint NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_bridge_devices" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"cli" text NOT NULL,
	"clis" text NOT NULL,
	"version" text NOT NULL,
	"token_hash" text NOT NULL,
	"prefix" text NOT NULL,
	"created_at" text NOT NULL,
	"last_seen_at" text,
	"model" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_pending" (
	"id" text PRIMARY KEY NOT NULL,
	"conversation_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"agent_id" text,
	"kind" text NOT NULL,
	"call_id" text NOT NULL,
	"tool" text NOT NULL,
	"klass" text NOT NULL,
	"args" text NOT NULL,
	"args_hash" text NOT NULL,
	"token_hash" text NOT NULL,
	"summary" text NOT NULL,
	"target" text NOT NULL,
	"status" text NOT NULL,
	"result" text,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"decided_at" text,
	"decided_by" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"agent_id" text,
	"user_id" text,
	"conversation_id" text,
	"source" text NOT NULL,
	"status" text NOT NULL,
	"steps" bigint NOT NULL,
	"input_tokens" bigint NOT NULL,
	"output_tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"model" text NOT NULL,
	"error" text NOT NULL,
	"summary" text NOT NULL,
	"started_at" text NOT NULL,
	"finished_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_memory" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"agent_key" text NOT NULL,
	"text" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agents" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"name" text NOT NULL,
	"emoji" text NOT NULL,
	"color" text NOT NULL,
	"description" text NOT NULL,
	"instructions" text NOT NULL,
	"connection_id" text NOT NULL,
	"model" text NOT NULL,
	"tools" text,
	"mode" text NOT NULL,
	"confirm_sensitive" bigint NOT NULL,
	"knowledge" text NOT NULL,
	"starters" text NOT NULL,
	"visibility" text NOT NULL,
	"web_fetch" bigint NOT NULL,
	"max_steps" bigint NOT NULL,
	"memory" bigint NOT NULL,
	"responder" text NOT NULL,
	"schedules" text NOT NULL,
	"schedule_state" text NOT NULL,
	"template" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_booking_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_conversations" (
	"conversation_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"bot_status" text NOT NULL,
	"handoff_reason" text NOT NULL,
	"handoff_at" text,
	"bot_replies" bigint NOT NULL,
	"summary" text NOT NULL,
	"next_step" text NOT NULL,
	"summary_at" text,
	"opportunity_id" text,
	"task_id" text,
	"answered_until" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_location_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text,
	"provider" text NOT NULL,
	"label" text NOT NULL,
	"base_url" text NOT NULL,
	"api_key" text,
	"auth_style" text NOT NULL,
	"auth_header" text NOT NULL,
	"extra_headers" text,
	"capabilities" text NOT NULL,
	"models" text NOT NULL,
	"enabled" bigint NOT NULL,
	"options" text NOT NULL,
	"status" text NOT NULL,
	"status_message" text NOT NULL,
	"checked_at" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"webhook_secret" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_effort" (
	"scope" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"client_id" text NOT NULL,
	"subject" text NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"plan" text NOT NULL,
	"creds" text,
	"scopes" text NOT NULL,
	"status" text NOT NULL,
	"status_message" text NOT NULL,
	"model" text NOT NULL,
	"werkstatt_model" text NOT NULL,
	"uses" text NOT NULL,
	"access_expires_at" text,
	"refresh_valid_until" text,
	"connected_at" text,
	"last_refreshed_at" text,
	"last_used_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_routing" (
	"scope" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."app_push_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"device_id" text NOT NULL,
	"user_id" text NOT NULL,
	"provider" text NOT NULL,
	"via" text NOT NULL,
	"ref" text NOT NULL,
	"token_hash" text NOT NULL,
	"app_id" text NOT NULL,
	"created_at" text NOT NULL,
	"last_ok_at" text,
	"last_error" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."appointment_guests" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"appointment_id" text NOT NULL,
	"email" text NOT NULL,
	"invited_at" text,
	"created_at" text NOT NULL,
	"state" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_tool_keys" (
	"key_id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"tool" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"api_key" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."app_directory" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"instance_url" text NOT NULL,
	"name" text NOT NULL,
	"source" text NOT NULL,
	"created_at" text NOT NULL,
	"verified_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_provider_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"openai_model" text NOT NULL,
	"openai_key" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."appointment_checkins" (
	"appointment_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"checked_in_at" text NOT NULL,
	"by_user" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."attribution_touches" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"visitor_id" text,
	"contact_id" text,
	"kind" text NOT NULL,
	"channel" text NOT NULL,
	"source" text NOT NULL,
	"medium" text NOT NULL,
	"campaign" text NOT NULL,
	"content" text NOT NULL,
	"term" text NOT NULL,
	"gclid" text NOT NULL,
	"fbclid" text NOT NULL,
	"click_id" text NOT NULL,
	"ref" text NOT NULL,
	"referrer" text NOT NULL,
	"landing_page" text NOT NULL,
	"funnel_id" text,
	"page_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."appointment_invoices" (
	"appointment_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."assignment_submissions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"assignment_id" text NOT NULL,
	"enrollment_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"attempt_no" bigint NOT NULL,
	"text" text NOT NULL,
	"file_name" text NOT NULL,
	"file_mime" text NOT NULL,
	"file_path" text NOT NULL,
	"status" text NOT NULL,
	"feedback" text NOT NULL,
	"reviewer" text NOT NULL,
	"submitted_at" text NOT NULL,
	"reviewed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."assignments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"title" text NOT NULL,
	"instructions" text NOT NULL,
	"kind" text NOT NULL,
	"pass_required" bigint NOT NULL,
	"gate" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."association_labels" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"a_type" text NOT NULL,
	"b_type" text NOT NULL,
	"name" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."associations" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"a_type" text NOT NULL,
	"a_id" text NOT NULL,
	"b_type" text NOT NULL,
	"b_id" text NOT NULL,
	"labels" text NOT NULL,
	"primary_of" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."attribution_checkouts" (
	"session_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"visitor_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."attribution_contacts" (
	"contact_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"first_touch_id" text,
	"first_source" text NOT NULL,
	"first_medium" text NOT NULL,
	"first_campaign" text NOT NULL,
	"first_funnel_id" text,
	"first_at" text,
	"last_touch_id" text,
	"last_source" text NOT NULL,
	"last_medium" text NOT NULL,
	"last_campaign" text NOT NULL,
	"last_funnel_id" text,
	"last_at" text,
	"touches" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."audit_log" (
	"id" text PRIMARY KEY NOT NULL,
	"at" text NOT NULL,
	"user_id" text,
	"actor" text NOT NULL,
	"via" text NOT NULL,
	"ip" text NOT NULL,
	"action" text NOT NULL,
	"route" text NOT NULL,
	"location_id" text,
	"entity_id" text,
	"summary" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."bank_sync_pending" (
	"nonce" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"aspsp_name" text NOT NULL,
	"aspsp_country" text NOT NULL,
	"psu_type" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."auth_tickets" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"user_id" text,
	"cookie_hash" text,
	"data" text NOT NULL,
	"attempts" bigint NOT NULL,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."backup_files" (
	"hash" text PRIMARY KEY NOT NULL,
	"path" text NOT NULL,
	"size" bigint NOT NULL,
	"uploaded_at" text NOT NULL,
	"gone_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."backup_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"started_at" text NOT NULL,
	"finished_at" text,
	"stamp" text NOT NULL,
	"bytes" bigint NOT NULL,
	"files_uploaded" bigint NOT NULL,
	"error" text NOT NULL,
	"detail" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."billing_product_settings" (
	"product_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"allow_pause" bigint NOT NULL,
	"allow_cancel" bigint NOT NULL,
	"cancel_mode" text NOT NULL,
	"switch_to" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."bank_connection_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"connection_id" text NOT NULL,
	"location_id" text NOT NULL,
	"uid" text NOT NULL,
	"iban" text NOT NULL,
	"name" text NOT NULL,
	"currency" text NOT NULL,
	"enabled" bigint NOT NULL,
	"synced_from" text NOT NULL,
	"last_booking_date" text,
	"balance_cents" bigint,
	"balance_currency" text,
	"balance_at" text,
	"last_sync_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."bank_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"session" text NOT NULL,
	"aspsp_name" text NOT NULL,
	"aspsp_country" text NOT NULL,
	"psu_type" text NOT NULL,
	"valid_until" text NOT NULL,
	"status" text NOT NULL,
	"last_error" text,
	"last_sync_at" text,
	"next_sync_at" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."blocked_contacts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"reason" text NOT NULL,
	"note" text NOT NULL,
	"source" text NOT NULL,
	"blocked_by" text,
	"blocked_messages" bigint NOT NULL,
	"blocked_calls" bigint NOT NULL,
	"last_blocked_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."auth_identities" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"provider" text NOT NULL,
	"subject" text NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"created_at" text NOT NULL,
	"last_login_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."board_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"owner_id" text,
	"owner_name" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"icon" text NOT NULL,
	"scope" text NOT NULL,
	"widgets" text NOT NULL,
	"accent" text NOT NULL,
	"integrity" text NOT NULL,
	"version" bigint NOT NULL,
	"installs" bigint NOT NULL,
	"source_board_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"published_at" text,
	"published_by" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."board_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"home_location_id" text,
	"home_board_id" text,
	"auto_apply" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."books_sync_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"enabled" bigint NOT NULL,
	"secret_sealed" text NOT NULL,
	"hint" text NOT NULL,
	"options" text NOT NULL,
	"last_test_at" text,
	"last_test_ok" bigint,
	"last_test_result" text NOT NULL,
	"last_pull_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."board_proposals" (
	"id" text PRIMARY KEY NOT NULL,
	"board_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"prompt" text NOT NULL,
	"message" text NOT NULL,
	"ops" text NOT NULL,
	"base_n" bigint NOT NULL,
	"risk" text NOT NULL,
	"status" text NOT NULL,
	"unsupported" text NOT NULL,
	"via" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"decided_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."board_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"board_id" text NOT NULL,
	"location_id" text NOT NULL,
	"n" bigint NOT NULL,
	"parent_n" bigint,
	"kind" text NOT NULL,
	"summary" text NOT NULL,
	"ops" text NOT NULL,
	"state" text NOT NULL,
	"prompt" text NOT NULL,
	"actor_id" text,
	"actor_name" text NOT NULL,
	"via" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."books_sync_log" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text,
	"provider" text NOT NULL,
	"level" text NOT NULL,
	"action" text NOT NULL,
	"message" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."books_sync_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"provider" text NOT NULL,
	"action" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"next_at" text NOT NULL,
	"locked_until" text,
	"stage" text NOT NULL,
	"remote_id" text NOT NULL,
	"remote_total_cents" bigint NOT NULL,
	"last_error" text NOT NULL,
	"checked_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."boards" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"icon" text NOT NULL,
	"accent" text NOT NULL,
	"scope" text NOT NULL,
	"team_access" text NOT NULL,
	"owner_id" text,
	"owner_name" text NOT NULL,
	"spec" text NOT NULL,
	"head" bigint NOT NULL,
	"seq" bigint NOT NULL,
	"redo" text NOT NULL,
	"template_key" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"updated_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."buy_coupons" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"product_id" text NOT NULL,
	"code" text NOT NULL,
	"kind" text NOT NULL,
	"value" bigint NOT NULL,
	"max_uses" bigint,
	"uses" bigint NOT NULL,
	"expires_at" text,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."calc_scenarios" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"note" text NOT NULL,
	"preset" text,
	"input" text NOT NULL,
	"summary" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_audio" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"mime" text NOT NULL,
	"bytes" bigint NOT NULL,
	"file" text NOT NULL,
	"text" text NOT NULL,
	"duration_s" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_schedules" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_intel_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_scorecards" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"criteria" text NOT NULL,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_intel" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"source" text NOT NULL,
	"call_id" text,
	"contact_id" text,
	"user_id" text,
	"title" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"ai_error" text NOT NULL,
	"language" text NOT NULL,
	"provider" text NOT NULL,
	"audio_file" text NOT NULL,
	"audio_bytes" bigint NOT NULL,
	"duration_s" bigint NOT NULL,
	"separated" bigint NOT NULL,
	"transcript" text NOT NULL,
	"utterances" text NOT NULL,
	"summary" text NOT NULL,
	"next_step" text NOT NULL,
	"action_items" text NOT NULL,
	"topics" text NOT NULL,
	"objections" text NOT NULL,
	"sentiment" text,
	"metrics" text NOT NULL,
	"consent_note" text NOT NULL,
	"created_at" text NOT NULL,
	"analyzed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_recording_purges" (
	"recording_sid" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"attempts" bigint NOT NULL,
	"last_error" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."buy_upsells" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"checkout_id" text NOT NULL,
	"product_id" text NOT NULL,
	"upsell_product_id" text NOT NULL,
	"payment_intent" text,
	"email" text NOT NULL,
	"carry" text NOT NULL,
	"continue_url" text NOT NULL,
	"status" text NOT NULL,
	"upsell_payment_intent" text,
	"fallback_session" text,
	"invoice_id" text,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"done_at" text,
	"checked_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_notes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"call_id" text NOT NULL,
	"contact_id" text,
	"user_id" text,
	"note_id" text,
	"body" text NOT NULL,
	"at_second" bigint,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_transfers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"call_id" text NOT NULL,
	"user_id" text,
	"mode" text NOT NULL,
	"target_type" text NOT NULL,
	"target_id" text NOT NULL,
	"target_label" text NOT NULL,
	"note" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."caller_ids" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"number" text NOT NULL,
	"friendly_name" text NOT NULL,
	"status" text NOT NULL,
	"twilio_sid" text,
	"call_sid" text,
	"validation_code" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"verified_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."canvas_boards" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"team_access" text NOT NULL,
	"owner_id" text,
	"owner_name" text NOT NULL,
	"settings" text NOT NULL,
	"seq" bigint NOT NULL,
	"element_count" bigint NOT NULL,
	"last_snapshot_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"updated_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."caller_id_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"default_number" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_scores" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"intel_id" text NOT NULL,
	"scorecard_id" text NOT NULL,
	"status" text NOT NULL,
	"ai_scores" text NOT NULL,
	"review" text NOT NULL,
	"comment" text NOT NULL,
	"ai_total" double precision,
	"final_total" double precision,
	"reviewer_id" text,
	"reviewed_at" text,
	"ai_error" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."calls" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"message_id" text,
	"sid" text,
	"direction" text NOT NULL,
	"from_number" text NOT NULL,
	"to_number" text NOT NULL,
	"status" text NOT NULL,
	"reason" text NOT NULL,
	"answered" bigint NOT NULL,
	"duration" bigint NOT NULL,
	"recording_sid" text,
	"recording_url" text,
	"recording_duration" bigint,
	"transcription" text NOT NULL,
	"user_id" text,
	"error" text NOT NULL,
	"started_at" text NOT NULL,
	"answered_at" text,
	"ended_at" text,
	"updated_at" text NOT NULL,
	"route_kind" text NOT NULL,
	"route_id" text NOT NULL,
	"route_node" text NOT NULL,
	"route_path" text NOT NULL,
	"voicemail_box" text NOT NULL,
	"tracking_number_id" text,
	"attr_source" text NOT NULL,
	"attr_medium" text NOT NULL,
	"attr_campaign" text NOT NULL,
	"disposition" text NOT NULL,
	"dialer_item_id" text,
	"consent_announced" bigint NOT NULL,
	"recording_channels" bigint NOT NULL,
	"wait_seconds" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."call_scripts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"steps" text NOT NULL,
	"dialer_list_ids" text NOT NULL,
	"pipeline_ids" text NOT NULL,
	"scorecard_id" text,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."canvas_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"board_id" text NOT NULL,
	"location_id" text NOT NULL,
	"element_id" text,
	"x" double precision,
	"y" double precision,
	"parent_id" text,
	"body" text NOT NULL,
	"mentions" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"via" text NOT NULL,
	"resolved_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."canvas_snapshots" (
	"id" text PRIMARY KEY NOT NULL,
	"board_id" text NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"elements" text NOT NULL,
	"element_count" bigint NOT NULL,
	"seq" bigint NOT NULL,
	"auto" bigint NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."certificate_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text,
	"name" text NOT NULL,
	"enabled" bigint NOT NULL,
	"issue_on" text NOT NULL,
	"quiz_id" text,
	"config" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."canvas_shares" (
	"id" text PRIMARY KEY NOT NULL,
	"board_id" text NOT NULL,
	"location_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"token_sealed" text NOT NULL,
	"label" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	"revoked_at" text,
	"last_used_at" text,
	"views" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."certificates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"template_id" text,
	"course_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"enrollment_id" text,
	"number" text NOT NULL,
	"recipient_name" text NOT NULL,
	"course_title" text NOT NULL,
	"score_percent" bigint,
	"issued_at" text NOT NULL,
	"config" text NOT NULL,
	"source" text NOT NULL,
	"revoked_at" text,
	"revoked_reason" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."checkout_acceptances" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"product_id" text,
	"session_id" text,
	"invoice_id" text,
	"contact_id" text,
	"email" text NOT NULL,
	"terms_url" text NOT NULL,
	"terms_text_id" text,
	"terms_version" bigint,
	"waiver_kind" text NOT NULL,
	"waiver_text_id" text,
	"waiver_version" bigint,
	"withdrawal_url" text NOT NULL,
	"button_text" text NOT NULL,
	"ip_net" text NOT NULL,
	"ua_digest" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_abuse_flags" (
	"tenant_id" text PRIMARY KEY NOT NULL,
	"sending_paused_at" text,
	"sending_reason" text NOT NULL,
	"sending_auto" bigint NOT NULL,
	"sites_offline_at" text,
	"sites_reason" text NOT NULL,
	"suspended_at" text,
	"suspend_reason" text NOT NULL,
	"window_from" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_acceptances" (
	"id" text PRIMARY KEY NOT NULL,
	"signup_id" text,
	"tenant_id" text,
	"user_id" text,
	"doc" text NOT NULL,
	"version" bigint NOT NULL,
	"hash" text NOT NULL,
	"at" text NOT NULL,
	"ip" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_events" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text,
	"type" text NOT NULL,
	"detail" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_hq_links" (
	"tenant_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"opportunity_id" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_members" (
	"user_id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"role" text NOT NULL,
	"all_locations" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_invoices" (
	"id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"number" text NOT NULL,
	"status" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"created" text NOT NULL,
	"hosted_url" text NOT NULL,
	"pdf_url" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_signups" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_key" text NOT NULL,
	"interval" text NOT NULL,
	"company" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"password_hash" text NOT NULL,
	"google_sub" text NOT NULL,
	"coupon" text NOT NULL,
	"legal" text NOT NULL,
	"verify_hash" text NOT NULL,
	"verified_at" text,
	"browser_hash" text NOT NULL,
	"google_state" text NOT NULL,
	"google_verifier" text NOT NULL,
	"google_nonce" text NOT NULL,
	"status" text NOT NULL,
	"session_id" text,
	"tenant_id" text,
	"location_id" text,
	"user_id" text,
	"error" text NOT NULL,
	"ip" text NOT NULL,
	"created_at" text NOT NULL,
	"completed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_waitlist" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"plan" text NOT NULL,
	"lang" text NOT NULL,
	"source" text NOT NULL,
	"consent_text" text NOT NULL,
	"consent_at" text NOT NULL,
	"ip_hash" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cognee_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"enabled" bigint NOT NULL,
	"types" text NOT NULL,
	"redact" text NOT NULL,
	"members_ask" bigint NOT NULL,
	"enabled_at" text,
	"updated_by" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cognee_accounts" (
	"location_id" text PRIMARY KEY NOT NULL,
	"auth_mode" text NOT NULL,
	"email" text NOT NULL,
	"secret_sealed" text NOT NULL,
	"hint" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cognee_deletions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"type" text NOT NULL,
	"dataset_id" text NOT NULL,
	"data_id" text NOT NULL,
	"reason" text NOT NULL,
	"after_cognify" bigint NOT NULL,
	"attempts" bigint NOT NULL,
	"next_attempt_at" text,
	"last_error" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cognee_memories" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"text" text NOT NULL,
	"created_by" text,
	"created_by_name" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cognee_items" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"type" text NOT NULL,
	"kind" text NOT NULL,
	"record_id" text NOT NULL,
	"parent_id" text,
	"contact_id" text,
	"data_id" text NOT NULL,
	"content_hash" text NOT NULL,
	"source_rev" text NOT NULL,
	"chars" bigint NOT NULL,
	"synced_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cmp_log" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"cid" text NOT NULL,
	"version" bigint NOT NULL,
	"choice" text NOT NULL,
	"statistics" bigint NOT NULL,
	"marketing" bigint NOT NULL,
	"external_media" bigint NOT NULL,
	"page" text NOT NULL,
	"ip_net" text NOT NULL,
	"ua_digest" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_badges" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"emoji" text NOT NULL,
	"color" text NOT NULL,
	"rule" text NOT NULL,
	"points" bigint NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_challenges" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"emoji" text NOT NULL,
	"starts_on" text NOT NULL,
	"ends_on" text NOT NULL,
	"goal_days" bigint NOT NULL,
	"status" text NOT NULL,
	"points_checkin" bigint,
	"points_complete" bigint,
	"badge_id" text,
	"require_note" bigint NOT NULL,
	"reminder_hour" bigint,
	"last_reminder_day" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_broadcast_queue" (
	"broadcast_id" text PRIMARY KEY NOT NULL,
	"due_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_challenge_checkins" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"challenge_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"day" text NOT NULL,
	"note" text NOT NULL,
	"checked_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_challenge_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"challenge_id" text NOT NULL,
	"day" bigint NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"post_id" text NOT NULL,
	"parent_id" text,
	"contact_id" text,
	"user_id" text,
	"author_name" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"like_count" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_broadcasts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"channels" text NOT NULL,
	"segment" text NOT NULL,
	"recipients" bigint NOT NULL,
	"campaign_id" text,
	"push_devices" bigint NOT NULL,
	"status" text NOT NULL,
	"scheduled_at" text,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	"sent_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_config" (
	"location_id" text PRIMARY KEY NOT NULL,
	"settings" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_channel_rules" (
	"channel_id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"min_level" bigint NOT NULL,
	"tier_ids" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_dm_threads" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_a" text NOT NULL,
	"contact_b" text NOT NULL,
	"created_at" text NOT NULL,
	"last_message_at" text NOT NULL,
	"last_preview" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_dm_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"thread_id" text NOT NULL,
	"message_id" text NOT NULL,
	"reporter_id" text NOT NULL,
	"reason" text NOT NULL,
	"status" text NOT NULL,
	"action" text NOT NULL,
	"created_at" text NOT NULL,
	"resolved_at" text,
	"resolved_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_event_ext" (
	"event_id" text PRIMARY KEY NOT NULL,
	"group_id" text NOT NULL,
	"location_id" text NOT NULL,
	"live" bigint NOT NULL,
	"room" text NOT NULL,
	"recording_post_id" text NOT NULL,
	"reminded_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_dm_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"thread_id" text NOT NULL,
	"location_id" text NOT NULL,
	"sender_id" text NOT NULL,
	"sender_name" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_files" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"group_id" text,
	"kind" text NOT NULL,
	"file" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_coupons" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"code" text NOT NULL,
	"label" text NOT NULL,
	"percent_off" bigint,
	"amount_off_cents" bigint,
	"duration" text NOT NULL,
	"months" bigint,
	"max_uses" bigint,
	"uses" bigint NOT NULL,
	"expires_at" text,
	"tier_id" text,
	"active" bigint NOT NULL,
	"stripe_coupon_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_ext" (
	"group_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"settings" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"starts_at" text NOT NULL,
	"ends_at" text NOT NULL,
	"link" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_points" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"points" bigint NOT NULL,
	"reason" text NOT NULL,
	"target_id" text NOT NULL,
	"actor_id" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_invites" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"code" text NOT NULL,
	"label" text NOT NULL,
	"tier_id" text,
	"skip_approval" bigint NOT NULL,
	"trial_days" bigint,
	"max_uses" bigint,
	"uses" bigint NOT NULL,
	"expires_at" text,
	"active" bigint NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_pages" (
	"group_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"slug" text NOT NULL,
	"enabled" bigint NOT NULL,
	"discoverable" bigint NOT NULL,
	"indexable" bigint NOT NULL,
	"tagline" text NOT NULL,
	"about" text NOT NULL,
	"video_url" text NOT NULL,
	"cover_image" text NOT NULL,
	"seo_title" text NOT NULL,
	"seo_description" text NOT NULL,
	"questions" text NOT NULL,
	"approval" bigint NOT NULL,
	"terms_url" text NOT NULL,
	"privacy_url" text NOT NULL,
	"consent_text" text NOT NULL,
	"success_text" text NOT NULL,
	"show_admins" bigint NOT NULL,
	"show_member_count" bigint NOT NULL,
	"stripe_promo" bigint NOT NULL,
	"category" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_memberships" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"tier_id" text,
	"status" text NOT NULL,
	"source" text NOT NULL,
	"product_id" text,
	"billing" text NOT NULL,
	"subscription" text,
	"answers" text NOT NULL,
	"invite_id" text,
	"coupon_code" text NOT NULL,
	"consent" bigint NOT NULL,
	"note" text NOT NULL,
	"joined_at" text,
	"requested_at" text NOT NULL,
	"approved_at" text,
	"approved_by" text NOT NULL,
	"trial_started_at" text,
	"trial_ends_at" text,
	"converted_at" text,
	"past_due_at" text,
	"cancel_at" text,
	"canceled_at" text,
	"left_reason" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"group_id" text,
	"kind" text NOT NULL,
	"post_id" text,
	"comment_id" text,
	"actor" text NOT NULL,
	"text" text NOT NULL,
	"created_at" text NOT NULL,
	"read_at" text,
	"emailed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_perks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"level" bigint NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"note" text NOT NULL,
	"file" text NOT NULL,
	"filename" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_polls" (
	"id" text PRIMARY KEY NOT NULL,
	"post_id" text NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"question" text NOT NULL,
	"options" text NOT NULL,
	"multi" bigint NOT NULL,
	"closes_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"channel_id" text NOT NULL,
	"contact_id" text,
	"user_id" text,
	"author_name" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"images" text NOT NULL,
	"pinned" bigint NOT NULL,
	"status" text NOT NULL,
	"hidden_reason" text NOT NULL,
	"like_count" bigint NOT NULL,
	"comment_count" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"edited_at" text,
	"last_activity_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_tiers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"position" bigint NOT NULL,
	"product_id" text,
	"annual_product_id" text,
	"trial_days" bigint NOT NULL,
	"features" text NOT NULL,
	"course_ids" text NOT NULL,
	"tags" text NOT NULL,
	"active" bigint NOT NULL,
	"highlight" bigint NOT NULL,
	"grace_days" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_reports" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"kind" text NOT NULL,
	"target_id" text NOT NULL,
	"contact_id" text,
	"reason" text NOT NULL,
	"status" text NOT NULL,
	"action" text NOT NULL,
	"created_at" text NOT NULL,
	"resolved_at" text,
	"resolved_by" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_post_ext" (
	"post_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"video" text NOT NULL,
	"gif_url" text NOT NULL,
	"event_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companies_sync" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_defaults" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"dedupe_key" text NOT NULL,
	"priority" text NOT NULL,
	"route" text NOT NULL,
	"title" text NOT NULL,
	"say" text NOT NULL,
	"data" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"delivered_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_suggestions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"key" text NOT NULL,
	"kind" text NOT NULL,
	"entity_key" text NOT NULL,
	"origin" text NOT NULL,
	"title" text NOT NULL,
	"say" text NOT NULL,
	"data" text NOT NULL,
	"source" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"decided_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_videos" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"contact_id" text,
	"name" text NOT NULL,
	"file" text NOT NULL,
	"size" bigint NOT NULL,
	"received" bigint NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_checkins" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"slot" text NOT NULL,
	"sig" text NOT NULL,
	"say" text NOT NULL,
	"data" text NOT NULL,
	"source" text NOT NULL,
	"seen_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."composio_triggers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"toolkit" text NOT NULL,
	"toolkit_name" text NOT NULL,
	"trigger_slug" text NOT NULL,
	"name" text NOT NULL,
	"config" text NOT NULL,
	"mapping" text NOT NULL,
	"tags" text NOT NULL,
	"composio_id" text,
	"connected_account_id" text NOT NULL,
	"scope" text NOT NULL,
	"status" text NOT NULL,
	"last_error" text NOT NULL,
	"events" bigint NOT NULL,
	"last_event_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."composio_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"tool" text NOT NULL,
	"toolkit" text NOT NULL,
	"source" text NOT NULL,
	"ok" bigint NOT NULL,
	"error" text NOT NULL,
	"log_id" text NOT NULL,
	"ms" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."composio_events" (
	"id" text PRIMARY KEY NOT NULL,
	"msg_id" text NOT NULL,
	"location_id" text,
	"trigger_id" text,
	"type" text NOT NULL,
	"contact_id" text,
	"status" text NOT NULL,
	"detail" text NOT NULL,
	"payload" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."composio_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"toolkit" text NOT NULL,
	"toolkit_name" text NOT NULL,
	"logo" text NOT NULL,
	"connected_account_id" text NOT NULL,
	"auth_config_id" text NOT NULL,
	"scope" text NOT NULL,
	"status" text NOT NULL,
	"status_reason" text NOT NULL,
	"nonce" text,
	"user_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."consent_texts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"version" bigint NOT NULL,
	"text" text NOT NULL,
	"text_digest" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contact_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"note_id" text,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"private" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."consent_doi" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"channel" text NOT NULL,
	"purposes" text NOT NULL,
	"status" text NOT NULL,
	"email" text NOT NULL,
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_label" text NOT NULL,
	"text_id" text,
	"text_version" bigint,
	"proof_url" text NOT NULL,
	"ip_net" text NOT NULL,
	"ua_digest" text NOT NULL,
	"requested_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"mailed_at" text,
	"mail_attempts" bigint NOT NULL,
	"reminded_at" text,
	"confirmed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."consent_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"channel" text NOT NULL,
	"purpose" text NOT NULL,
	"action" text NOT NULL,
	"doi_required" bigint NOT NULL,
	"expires_at" text,
	"source_kind" text NOT NULL,
	"source_id" text NOT NULL,
	"source_label" text NOT NULL,
	"text_id" text,
	"text_version" bigint,
	"text_digest" text NOT NULL,
	"ip_net" text NOT NULL,
	"ua_digest" text NOT NULL,
	"proof_url" text NOT NULL,
	"note" text NOT NULL,
	"actor" text NOT NULL,
	"doi_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contact_document_blobs" (
	"doc_id" text PRIMARY KEY NOT NULL,
	"data" "bytea" NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contract_sign_runs" (
	"contract_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"mode" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contact_push_keys" (
	"id" bigint PRIMARY KEY NOT NULL,
	"public_key" text NOT NULL,
	"private_key" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contact_followups" (
	"contact_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"due_at" text NOT NULL,
	"note" text NOT NULL,
	"set_by" text,
	"set_by_name" text NOT NULL,
	"created_at" text NOT NULL,
	"notified_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"unread" bigint NOT NULL,
	"starred" bigint NOT NULL,
	"last_message" text NOT NULL,
	"last_message_at" text NOT NULL,
	"created_at" text NOT NULL,
	"assignee_id" text,
	"team_id" text,
	"inbox_status" text NOT NULL,
	"snoozed_until" text,
	"snoozed_at" text,
	"priority" text NOT NULL,
	"assigned_at" text,
	"closed_at" text,
	"last_in_at" text,
	"last_out_at" text,
	"last_out_user" text,
	"out_pending" bigint NOT NULL,
	"awaiting_since" text,
	"awaiting_kind" text NOT NULL,
	"response_due_at" text,
	"response_warn_at" text,
	"sla_state" text NOT NULL,
	"first_response_at" text,
	"sla_dirty" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contract_signers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contract_id" text NOT NULL,
	"position" bigint NOT NULL,
	"role" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"token" text NOT NULL,
	"status" text NOT NULL,
	"invited_at" text,
	"viewed_at" text,
	"signed_at" text,
	"signed_name" text,
	"signature" text,
	"ip" text,
	"ua" text,
	"content_hash" text,
	"decline_reason" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."coupon_issues" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"coupon_id" text NOT NULL,
	"contact_id" text,
	"source" text NOT NULL,
	"workflow_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_captions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"video_id" text NOT NULL,
	"lang" text NOT NULL,
	"label" text NOT NULL,
	"vtt" text NOT NULL,
	"source" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contracts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"contact_id" text,
	"title" text NOT NULL,
	"content" text NOT NULL,
	"status" text NOT NULL,
	"public_token" text NOT NULL,
	"sent_at" text,
	"viewed_at" text,
	"signed_at" text,
	"signer_name" text,
	"signer_email" text,
	"signer_ip" text,
	"signer_ua" text,
	"signature" text,
	"content_hash" text,
	"decline_reason" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contact_push_subs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"visitor_id" text NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"user_agent" text NOT NULL,
	"created_at" text NOT NULL,
	"last_ok_at" text,
	"last_error" text NOT NULL,
	"fails" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_modules" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"title" text NOT NULL,
	"position" bigint NOT NULL,
	"drip_days" bigint NOT NULL,
	"published" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_paths" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"status" text NOT NULL,
	"sequential" bigint NOT NULL,
	"unlock_percent" bigint NOT NULL,
	"access" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"parent_id" text,
	"contact_id" text,
	"author_name" text NOT NULL,
	"staff" bigint NOT NULL,
	"user_id" text,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"edited_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_enrollments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"status" text NOT NULL,
	"source" text NOT NULL,
	"source_ref" text NOT NULL,
	"enrolled_at" text NOT NULL,
	"started_at" text,
	"completed_at" text,
	"last_lesson_id" text,
	"last_seen_at" text,
	"revoked_at" text,
	"created_at" text NOT NULL,
	"cohort_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_cohorts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"name" text NOT NULL,
	"starts_at" text NOT NULL,
	"ends_at" text,
	"capacity" bigint NOT NULL,
	"group_id" text,
	"channel_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_portals" (
	"location_id" text PRIMARY KEY NOT NULL,
	"slug" text,
	"settings" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."deal_lines" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"deal_id" text NOT NULL,
	"position" bigint NOT NULL,
	"product_id" text,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"qty" double precision NOT NULL,
	"unit" text NOT NULL,
	"price_cents" bigint NOT NULL,
	"discount_type" text NOT NULL,
	"discount_value" double precision NOT NULL,
	"tax_rate" double precision NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."courses" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"cover_image" text NOT NULL,
	"status" text NOT NULL,
	"position" bigint NOT NULL,
	"access" text NOT NULL,
	"settings" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"author_name" text NOT NULL,
	"rating" bigint NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"reply" text NOT NULL,
	"replied_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."custom_value_form_targets" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"form_id" text NOT NULL,
	"field_id" text NOT NULL,
	"value_key" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."date_trigger_seen" (
	"workflow_id" text PRIMARY KEY NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_videos" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"file" text NOT NULL,
	"size" bigint NOT NULL,
	"received" bigint NOT NULL,
	"status" text NOT NULL,
	"mime" text NOT NULL,
	"duration_sec" double precision NOT NULL,
	"poster" text NOT NULL,
	"hls" text NOT NULL,
	"hls_note" text NOT NULL,
	"ai_status" text NOT NULL,
	"ai_note" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."deal_quotes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"deal_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"number" text NOT NULL,
	"title" text NOT NULL,
	"status" text NOT NULL,
	"currency" text NOT NULL,
	"tax_mode" text NOT NULL,
	"intro" text NOT NULL,
	"terms" text NOT NULL,
	"valid_until" text,
	"doc" text NOT NULL,
	"payment" text NOT NULL,
	"deal_on_accept" text NOT NULL,
	"public_token" text NOT NULL,
	"revision" bigint NOT NULL,
	"parent_id" text,
	"sent_at" text,
	"viewed_at" text,
	"accepted_at" text,
	"declined_at" text,
	"decline_reason" text NOT NULL,
	"selection" text,
	"accepted_total_cents" bigint,
	"signer_name" text NOT NULL,
	"contract_id" text,
	"estimate_id" text,
	"invoice_id" text,
	"invoice_kind" text NOT NULL,
	"final_invoice_id" text,
	"paid_at" text,
	"note" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."custom_values" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"value" text NOT NULL,
	"folder" text NOT NULL,
	"description" text NOT NULL,
	"in_snapshot" bigint NOT NULL,
	"needs_value" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."deal_meeting_notes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"deal_id" text,
	"contact_id" text NOT NULL,
	"title" text NOT NULL,
	"summary" text NOT NULL,
	"action_items" text NOT NULL,
	"source" text NOT NULL,
	"external_id" text,
	"duration_sec" bigint,
	"transcript_url" text NOT NULL,
	"occurred_at" text NOT NULL,
	"note_id" text,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."demo_state" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."desktop_app_releases" (
	"id" text PRIMARY KEY NOT NULL,
	"version" text NOT NULL,
	"target" text NOT NULL,
	"arch" text NOT NULL,
	"file" text NOT NULL,
	"name" text NOT NULL,
	"sha256" text NOT NULL,
	"size" bigint NOT NULL,
	"signature" text NOT NULL,
	"notes" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."deal_smart_tags" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"rule" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dialer_items" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"list_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"last_call_id" text,
	"last_attempt_at" text,
	"next_at" text,
	"disposition" text NOT NULL,
	"note" text NOT NULL,
	"callback_user" text,
	"locked_by" text,
	"locked_until" text,
	"blocked_reason" text NOT NULL,
	"task_id" text,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dialer_lists" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"source" text NOT NULL,
	"smart_list_id" text,
	"tags" text NOT NULL,
	"contact_ids" text NOT NULL,
	"status" text NOT NULL,
	"from_number" text NOT NULL,
	"drop_id" text,
	"notes" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dni_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"pool_id" text NOT NULL,
	"number_id" text NOT NULL,
	"number" text NOT NULL,
	"visitor_id" text NOT NULL,
	"channel" text NOT NULL,
	"source" text NOT NULL,
	"medium" text NOT NULL,
	"campaign" text NOT NULL,
	"content" text NOT NULL,
	"term" text NOT NULL,
	"gclid" text NOT NULL,
	"fbclid" text NOT NULL,
	"landing_page" text NOT NULL,
	"referrer" text NOT NULL,
	"created_at" text NOT NULL,
	"last_seen_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"calls" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dialer_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dni_pools" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"enabled" bigint NOT NULL,
	"default_number" text NOT NULL,
	"fallback_number" text NOT NULL,
	"session_minutes" bigint NOT NULL,
	"attribution_minutes" bigint NOT NULL,
	"sources" text NOT NULL,
	"on_funnels" bigint NOT NULL,
	"exhausted" text NOT NULL,
	"selector" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."domains" (
	"domain" text PRIMARY KEY NOT NULL,
	"status" text NOT NULL,
	"message" text NOT NULL,
	"checked_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dunning_card_updates" (
	"session_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"subscription" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dunning_events" (
	"id" text PRIMARY KEY NOT NULL,
	"case_id" text NOT NULL,
	"location_id" text NOT NULL,
	"at" text NOT NULL,
	"kind" text NOT NULL,
	"detail" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dunning_notices" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"contact_id" text,
	"level" bigint NOT NULL,
	"level_key" text NOT NULL,
	"label" text NOT NULL,
	"status" text NOT NULL,
	"source" text NOT NULL,
	"principal_cents" bigint NOT NULL,
	"fee_cents" bigint NOT NULL,
	"interest_cents" bigint NOT NULL,
	"flat_fee_cents" bigint NOT NULL,
	"total_cents" bigint NOT NULL,
	"interest_rate" double precision NOT NULL,
	"days_overdue" bigint NOT NULL,
	"currency" text NOT NULL,
	"deadline_at" text,
	"token" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"edited" bigint NOT NULL,
	"channels" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"sent_at" text,
	"decided_by" text,
	"prior_fee_cents" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dunning_holds" (
	"invoice_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" text NOT NULL,
	"user_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dunning_cases" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"product_id" text,
	"product_name" text NOT NULL,
	"stripe_subscription" text NOT NULL,
	"stripe_customer" text NOT NULL,
	"stripe_invoice" text NOT NULL,
	"plan_subscription_id" text,
	"status" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"attempts" bigint NOT NULL,
	"next_attempt_at" text,
	"first_failed_at" text NOT NULL,
	"last_failed_at" text NOT NULL,
	"reminders" text NOT NULL,
	"own_retries" text NOT NULL,
	"access_paused" bigint NOT NULL,
	"final_at" text,
	"recovered_at" text,
	"closed_reason" text NOT NULL,
	"cancel_done" bigint NOT NULL,
	"reason" text NOT NULL,
	"tag" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."external_busy" (
	"calendar_id" text NOT NULL,
	"start_at" text NOT NULL,
	"end_at" text NOT NULL,
	"summary" text NOT NULL,
	"source" text NOT NULL,
	"fetched_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feedback_items" (
	"id" text PRIMARY KEY NOT NULL,
	"kind" text NOT NULL,
	"ticket_id" text,
	"support_location_id" text NOT NULL,
	"user_id" text,
	"origin_location_id" text,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"expected" text NOT NULL,
	"steps" text NOT NULL,
	"severity" text NOT NULL,
	"area" text NOT NULL,
	"platform" text NOT NULL,
	"diagnostics" text NOT NULL,
	"fingerprint" text,
	"occurrences" bigint NOT NULL,
	"first_seen_at" text,
	"last_seen_at" text,
	"votes" bigint NOT NULL,
	"version" text NOT NULL,
	"public_note" text NOT NULL,
	"fixed_at" text,
	"duplicate_of" text,
	"hidden" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."email_sections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"section" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feature_flags" (
	"name" text PRIMARY KEY NOT NULL,
	"description" text NOT NULL,
	"stage" text NOT NULL,
	"percent" bigint NOT NULL,
	"users" text NOT NULL,
	"locations" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."dunning_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feedback_files" (
	"id" text PRIMARY KEY NOT NULL,
	"feedback_id" text NOT NULL,
	"user_id" text,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"file" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feedback_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"auto_capture" bigint,
	"email" bigint NOT NULL,
	"changelog_seen_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."field_changes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"opportunity_id" text,
	"field" text NOT NULL,
	"label" text NOT NULL,
	"old" text NOT NULL,
	"new" text NOT NULL,
	"actor_kind" text NOT NULL,
	"actor_id" text,
	"actor_name" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feedback_notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"feedback_id" text,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"url" text NOT NULL,
	"read_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."form_drafts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"form_id" text NOT NULL,
	"email" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."forms" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"fields" text NOT NULL,
	"settings" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."form_events" (
	"id" bigint PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"form_id" text NOT NULL,
	"session" text NOT NULL,
	"kind" text NOT NULL,
	"field" text NOT NULL,
	"ms" bigint NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."form_files" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"form_id" text NOT NULL,
	"submission_id" text NOT NULL,
	"field" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."form_submissions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"form_id" text NOT NULL,
	"contact_id" text,
	"data" text NOT NULL,
	"meta" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."github_codex_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"token" text,
	"default_repo" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."funnel_pages" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"position" bigint NOT NULL,
	"blocks" text NOT NULL,
	"seo" text NOT NULL,
	"views" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"layout" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."genmedia_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"capability" text NOT NULL,
	"config" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."genmedia_files" (
	"file" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"job_id" text,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."gift_cards" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"code" text NOT NULL,
	"initial_cents" bigint NOT NULL,
	"balance_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"expires_at" text,
	"contact_id" text,
	"recipient_name" text NOT NULL,
	"recipient_email" text NOT NULL,
	"message" text NOT NULL,
	"source" text NOT NULL,
	"order_id" text,
	"note" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."google_lead_hooks" (
	"location_id" text PRIMARY KEY NOT NULL,
	"key_hash" text NOT NULL,
	"tags" text NOT NULL,
	"enabled" bigint NOT NULL,
	"created_at" text NOT NULL,
	"last_lead_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."gift_card_holds" (
	"ref" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"card_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."gift_card_ledger" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"card_id" text NOT NULL,
	"kind" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"ref_type" text NOT NULL,
	"ref_id" text NOT NULL,
	"note" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."genmedia_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"connection_id" text NOT NULL,
	"provider" text NOT NULL,
	"model" text NOT NULL,
	"capability" text NOT NULL,
	"input" text NOT NULL,
	"status" text NOT NULL,
	"provider_state" text NOT NULL,
	"progress" bigint,
	"results" text NOT NULL,
	"result_text" text,
	"cost" text,
	"error" text NOT NULL,
	"attempts" bigint NOT NULL,
	"polls" bigint NOT NULL,
	"next_run_at" text,
	"lease_until" text,
	"timeout_at" text NOT NULL,
	"callback_hash" text,
	"webhook_at" text,
	"source" text NOT NULL,
	"target" text,
	"target_result" text NOT NULL,
	"library" bigint NOT NULL,
	"parent_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"finished_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."google_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"place_id" text NOT NULL,
	"review_key" text NOT NULL,
	"author" text NOT NULL,
	"author_url" text NOT NULL,
	"author_photo" text NOT NULL,
	"rating" bigint NOT NULL,
	"text" text NOT NULL,
	"language" text NOT NULL,
	"published_at" text,
	"relative_time" text NOT NULL,
	"link" text NOT NULL,
	"contact_id" text,
	"notified" bigint NOT NULL,
	"first_seen_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"reply_text" text NOT NULL,
	"reply_at" text,
	"reply_draft" text NOT NULL,
	"reply_draft_at" text,
	"reply_draft_source" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."helpdesk_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"state" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."google_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"gbp_name" text NOT NULL,
	"summary" text NOT NULL,
	"image_url" text NOT NULL,
	"cta_type" text NOT NULL,
	"cta_url" text NOT NULL,
	"state" text NOT NULL,
	"search_url" text NOT NULL,
	"source" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_absences" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"employee_id" text NOT NULL,
	"type" text NOT NULL,
	"label" text NOT NULL,
	"start_date" text NOT NULL,
	"end_date" text NOT NULL,
	"half_start" bigint NOT NULL,
	"half_end" bigint NOT NULL,
	"days" double precision NOT NULL,
	"status" text NOT NULL,
	"reason" text NOT NULL,
	"certificate" bigint NOT NULL,
	"requested_by" text,
	"decided_by" text,
	"decided_at" text,
	"decision_note" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."health_sync" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."health_scores" (
	"contact_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"score" bigint NOT NULL,
	"band" text NOT NULL,
	"signals" text NOT NULL,
	"inputs" text NOT NULL,
	"previous_score" bigint,
	"computed_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."helpdesk_teams" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"members" text NOT NULL,
	"round_robin" bigint NOT NULL,
	"last_user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."helpdesk_views" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"filters" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."helpdesk_canned" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"shortcut" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"category" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_checklists" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"employee_id" text NOT NULL,
	"template_id" text,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"items" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"completed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."igc_rules" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"platform" text NOT NULL,
	"scope" text NOT NULL,
	"media_id" text NOT NULL,
	"media_label" text NOT NULL,
	"keywords" text NOT NULL,
	"match_mode" text NOT NULL,
	"public_replies" text NOT NULL,
	"reply_index" bigint NOT NULL,
	"dm_text" text NOT NULL,
	"link_url" text NOT NULL,
	"link_label" text NOT NULL,
	"buttons" text NOT NULL,
	"tags" text NOT NULL,
	"workflow_id" text NOT NULL,
	"max_per_hour" bigint NOT NULL,
	"once_per_person" bigint NOT NULL,
	"enabled" bigint NOT NULL,
	"priority" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"employee_id" text NOT NULL,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"sha256" text NOT NULL,
	"category" text NOT NULL,
	"visibility" text NOT NULL,
	"uploaded_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_checklist_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"items" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_employees" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"contact_id" text,
	"number" text NOT NULL,
	"first_name" text NOT NULL,
	"last_name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"position" text NOT NULL,
	"department" text NOT NULL,
	"manager_user_id" text,
	"employment_type" text NOT NULL,
	"start_date" text,
	"end_date" text,
	"probation_end" text,
	"notice_period" text NOT NULL,
	"weekly_hours" double precision NOT NULL,
	"work_days" text NOT NULL,
	"vacation_days" double precision NOT NULL,
	"state" text NOT NULL,
	"status" text NOT NULL,
	"notes" text NOT NULL,
	"sensitive" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hubspot_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"parts" text NOT NULL,
	"progress" text NOT NULL,
	"result" text,
	"log" text NOT NULL,
	"error" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"finished_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."igc_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"rule_id" text,
	"platform" text NOT NULL,
	"kind" text NOT NULL,
	"comment_id" text NOT NULL,
	"media_id" text NOT NULL,
	"from_id" text NOT NULL,
	"from_name" text NOT NULL,
	"from_username" text NOT NULL,
	"text" text NOT NULL,
	"keyword" text NOT NULL,
	"status" text NOT NULL,
	"public_status" text NOT NULL,
	"dm_status" text NOT NULL,
	"contact_id" text,
	"error" text NOT NULL,
	"attempts" bigint NOT NULL,
	"created_at" text NOT NULL,
	"done_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_articles" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"sku" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"ean" text NOT NULL,
	"unit" text NOT NULL,
	"product_id" text,
	"parent_id" text,
	"variant" text NOT NULL,
	"min_stock" double precision NOT NULL,
	"reorder_qty" double precision NOT NULL,
	"avg_cost_cents" bigint NOT NULL,
	"last_cost_cents" bigint NOT NULL,
	"supplier_contact_id" text,
	"supplier_name" text NOT NULL,
	"supplier_sku" text NOT NULL,
	"track" bigint NOT NULL,
	"auto_issue" bigint NOT NULL,
	"default_place_id" text,
	"low_notified" bigint NOT NULL,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbound_webhook_captures" (
	"id" text PRIMARY KEY NOT NULL,
	"workflow_id" text NOT NULL,
	"payload" text NOT NULL,
	"signed" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbox_response_log" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"contact_id" text,
	"kind" text NOT NULL,
	"inbound_at" text NOT NULL,
	"responded_at" text NOT NULL,
	"responder_id" text,
	"assignee_id" text,
	"due_at" text,
	"breached" bigint NOT NULL,
	"business_min" double precision,
	"outcome" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbound_webhooks" (
	"workflow_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"token" text NOT NULL,
	"secret_sealed" text,
	"secret_hint" text,
	"mapping" text NOT NULL,
	"tags" text NOT NULL,
	"capture" bigint NOT NULL,
	"rate_limit" bigint NOT NULL,
	"hits" bigint NOT NULL,
	"last_at" text,
	"last_status" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbox_timeline" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"contact_id" text,
	"type" text NOT NULL,
	"user_id" text,
	"author_name" text NOT NULL,
	"body" text NOT NULL,
	"mentions" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL,
	"edited_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_counts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"place_id" text,
	"status" text NOT NULL,
	"note" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"closed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_count_lines" (
	"id" text PRIMARY KEY NOT NULL,
	"count_id" text NOT NULL,
	"location_id" text NOT NULL,
	"article_id" text NOT NULL,
	"place_id" text NOT NULL,
	"expected" double precision NOT NULL,
	"counted" double precision
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"number" text NOT NULL,
	"contact_id" text,
	"supplier_name" text NOT NULL,
	"status" text NOT NULL,
	"expected_at" text,
	"notes" text NOT NULL,
	"ordered_at" text,
	"received_at" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_order_lines" (
	"id" text PRIMARY KEY NOT NULL,
	"order_id" text NOT NULL,
	"location_id" text NOT NULL,
	"article_id" text NOT NULL,
	"qty" double precision NOT NULL,
	"received" double precision NOT NULL,
	"unit_cost_cents" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_places" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"code" text NOT NULL,
	"is_default" bigint NOT NULL,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_movements" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"article_id" text NOT NULL,
	"place_id" text NOT NULL,
	"type" text NOT NULL,
	"qty" double precision NOT NULL,
	"unit_cost_cents" bigint NOT NULL,
	"value_cents" bigint NOT NULL,
	"avg_after_cents" bigint NOT NULL,
	"ref_type" text NOT NULL,
	"ref_id" text NOT NULL,
	"transfer_id" text NOT NULL,
	"note" text NOT NULL,
	"balance" double precision NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."invoice_documents" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"kind" text NOT NULL,
	"document_id" text NOT NULL,
	"sha256" text NOT NULL,
	"size" bigint NOT NULL,
	"retention_until" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."invoice_payments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"paid_at" text NOT NULL,
	"method" text NOT NULL,
	"note" text NOT NULL,
	"kind" text NOT NULL,
	"reverses_id" text,
	"source" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."invoice_links" (
	"invoice_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"external_id" text NOT NULL,
	"number" text NOT NULL,
	"status" text NOT NULL,
	"url" text NOT NULL,
	"synced_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."invoice_audit" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text,
	"at" text NOT NULL,
	"actor" text NOT NULL,
	"user_id" text,
	"action" text NOT NULL,
	"detail" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ivr_flows" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"flow" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."lead_score_models" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"active" bigint NOT NULL,
	"is_primary" bigint NOT NULL,
	"rules" text NOT NULL,
	"thresholds" text NOT NULL,
	"decay" text NOT NULL,
	"max_score" bigint,
	"dirty" bigint NOT NULL,
	"calculated_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."kb_feedback" (
	"id" text PRIMARY KEY NOT NULL,
	"article_id" text NOT NULL,
	"helpful" bigint NOT NULL,
	"voter" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."kb_articles" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"category_id" text,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"body" text NOT NULL,
	"excerpt" text NOT NULL,
	"status" text NOT NULL,
	"tags" text NOT NULL,
	"seo" text NOT NULL,
	"position" bigint NOT NULL,
	"views" bigint NOT NULL,
	"helpful_yes" bigint NOT NULL,
	"helpful_no" bigint NOT NULL,
	"author_id" text,
	"published_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."kb_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."lead_score_state" (
	"key" text PRIMARY KEY NOT NULL,
	"value" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."lead_score_history" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"model_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"score" bigint NOT NULL,
	"previous" bigint,
	"label" text NOT NULL,
	"reason" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."invoices" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"number" text NOT NULL,
	"contact_id" text,
	"title" text NOT NULL,
	"items" text NOT NULL,
	"currency" text NOT NULL,
	"subtotal_cents" bigint NOT NULL,
	"tax_cents" bigint NOT NULL,
	"total_cents" bigint NOT NULL,
	"status" text NOT NULL,
	"notes" text NOT NULL,
	"payment_link" text,
	"public_token" text NOT NULL,
	"issued_at" text NOT NULL,
	"due_at" text,
	"sent_at" text,
	"paid_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"recurring" text,
	"parent_id" text,
	"finalised_at" text,
	"finalised_by" text,
	"doc_hash" text,
	"snapshot" text,
	"tax_mode" text NOT NULL,
	"tax_note" text NOT NULL,
	"supply_from" text,
	"supply_to" text,
	"buyer_vat_id" text NOT NULL,
	"leitweg_id" text NOT NULL,
	"buyer_ref" text NOT NULL,
	"skonto_percent" double precision,
	"skonto_days" bigint,
	"inv_type" text NOT NULL,
	"credit_type" text NOT NULL,
	"ref_id" text,
	"deduct_ids" text NOT NULL,
	"deducted_cents" bigint NOT NULL,
	"paid_cents" bigint NOT NULL,
	"credited_cents" bigint NOT NULL,
	"cancelled_at" text,
	"storno_id" text,
	"calc" text NOT NULL,
	"issued_auto" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."login_invites" (
	"email" text PRIMARY KEY NOT NULL,
	"locations" text NOT NULL,
	"permissions" text,
	"invited_by" text,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."loyalty_ledger" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"points" bigint NOT NULL,
	"reason" text NOT NULL,
	"source" text NOT NULL,
	"ref" text,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."magic_links" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"user_id" text,
	"kind" text NOT NULL,
	"origin" text NOT NULL,
	"next" text NOT NULL,
	"ip" text NOT NULL,
	"expires_at" text NOT NULL,
	"used_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mail_accounts" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"host" text NOT NULL,
	"port" bigint NOT NULL,
	"secure" bigint NOT NULL,
	"username" text NOT NULL,
	"password" text NOT NULL,
	"own_address" text NOT NULL,
	"default_location_id" text,
	"rules" text NOT NULL,
	"state" text NOT NULL,
	"enabled" bigint NOT NULL,
	"last_sync_at" text,
	"last_error" text,
	"last_result" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."loyalty_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mailbox_outbox" (
	"id" bigint PRIMARY KEY NOT NULL,
	"mailbox_id" text NOT NULL,
	"op" text NOT NULL,
	"ref" text NOT NULL,
	"args" text NOT NULL,
	"attempts" bigint NOT NULL,
	"next_attempt_at" text,
	"last_error" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mailbox_scheduled" (
	"id" text PRIMARY KEY NOT NULL,
	"mailbox_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"send_at" text NOT NULL,
	"input" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"error" text,
	"message_id" text,
	"created_at" text NOT NULL,
	"sent_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mailbox_pending" (
	"nonce" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"scope" text NOT NULL,
	"location_id" text,
	"access" text NOT NULL,
	"shared_address" text NOT NULL,
	"name" text NOT NULL,
	"mailbox_id" text,
	"scopes" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mail_domains" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"domain" text NOT NULL,
	"provider" text NOT NULL,
	"selector" text NOT NULL,
	"status" text NOT NULL,
	"result" text,
	"checked_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mailboxes" (
	"id" text PRIMARY KEY NOT NULL,
	"connection_id" text NOT NULL,
	"provider" text NOT NULL,
	"scope" text NOT NULL,
	"location_id" text,
	"owner_user_id" text,
	"name" text NOT NULL,
	"address" text NOT NULL,
	"shared_address" text NOT NULL,
	"access" text NOT NULL,
	"enabled" bigint NOT NULL,
	"window_days" bigint NOT NULL,
	"folders" text NOT NULL,
	"rules" text NOT NULL,
	"default_location_id" text,
	"contact_policy" text NOT NULL,
	"skip_promotions" bigint NOT NULL,
	"trigger_workflows" bigint NOT NULL,
	"signature" text NOT NULL,
	"state" text NOT NULL,
	"push" text NOT NULL,
	"status" text NOT NULL,
	"last_sync_at" text,
	"last_error" text,
	"last_result" text,
	"sync_due" bigint NOT NULL,
	"next_sync_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"track_engagement" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_oauth_grants" (
	"id" text PRIMARY KEY NOT NULL,
	"client_id" text NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text,
	"access" text NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text,
	"revoked_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_oauth_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"grant_id" text NOT NULL,
	"kind" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_oauth_codes" (
	"code_hash" text PRIMARY KEY NOT NULL,
	"grant_id" text NOT NULL,
	"client_id" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"redirect_given" bigint NOT NULL,
	"code_challenge" text NOT NULL,
	"resource" text,
	"expires_at" text NOT NULL,
	"used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_uploads" (
	"id" text PRIMARY KEY NOT NULL,
	"principal" text NOT NULL,
	"tool" text NOT NULL,
	"digest" text NOT NULL,
	"used" bigint NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_servers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"preset" text NOT NULL,
	"url" text NOT NULL,
	"url_hint" text NOT NULL,
	"transport" text NOT NULL,
	"auth" text NOT NULL,
	"header_name" text NOT NULL,
	"secret" text,
	"secret_hint" text NOT NULL,
	"oauth" text NOT NULL,
	"allow_private" bigint NOT NULL,
	"share" text NOT NULL,
	"tools" text NOT NULL,
	"tools_at" text,
	"enabled_tools" text NOT NULL,
	"tools_changed" text NOT NULL,
	"expose_mcp" bigint NOT NULL,
	"expose_agent" bigint NOT NULL,
	"status" text NOT NULL,
	"last_error" text NOT NULL,
	"server_info" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_server_tokens" (
	"id" text PRIMARY KEY NOT NULL,
	"server_id" text NOT NULL,
	"location_id" text,
	"user_id" text,
	"access_token" text NOT NULL,
	"refresh_token" text,
	"expires_at" text,
	"scope" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_oauth_pending" (
	"id" text PRIMARY KEY NOT NULL,
	"server_id" text NOT NULL,
	"location_id" text,
	"user_id" text,
	"started_by" text NOT NULL,
	"verifier" text NOT NULL,
	"session_hash" text NOT NULL,
	"return_to" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_upload_files" (
	"token" text PRIMARY KEY NOT NULL,
	"upload_id" text NOT NULL,
	"file_id" text NOT NULL,
	"size" bigint NOT NULL,
	"data" "bytea",
	"received_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"principal" text NOT NULL,
	"tool" text NOT NULL,
	"status" text NOT NULL,
	"status_message" text NOT NULL,
	"result" text,
	"error" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."member_sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"last_seen_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mk_segments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"definition" text NOT NULL,
	"watch" bigint NOT NULL,
	"watched_at" text,
	"count" bigint,
	"counted_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."message_outbound_queue" (
	"message_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"queued_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mk_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."meta_pages" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"page_id" text NOT NULL,
	"page_name" text NOT NULL,
	"page_token" text NOT NULL,
	"ig_account_id" text NOT NULL,
	"ig_username" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."member_login_tokens" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"email" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"used_at" text,
	"ip" text NOT NULL,
	"next" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mk_email_checks" (
	"contact_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"email" text NOT NULL,
	"verdict" text NOT NULL,
	"issues" text NOT NULL,
	"role" bigint NOT NULL,
	"disposable" bigint NOT NULL,
	"mx" bigint,
	"checked_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."meta_accounts" (
	"location_id" text PRIMARY KEY NOT NULL,
	"wa_phone_number_id" text NOT NULL,
	"wa_business_account_id" text NOT NULL,
	"wa_token" text NOT NULL,
	"wa_display_phone" text NOT NULL,
	"wa_verified_name" text NOT NULL,
	"page_id" text NOT NULL,
	"page_token" text NOT NULL,
	"page_name" text NOT NULL,
	"ig_account_id" text NOT NULL,
	"ig_username" text NOT NULL,
	"app_secret" text NOT NULL,
	"verify_token" text NOT NULL,
	"api_version" text NOT NULL,
	"last_webhook_at" text,
	"last_error" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mobile_app_releases" (
	"id" text PRIMARY KEY NOT NULL,
	"version_code" bigint NOT NULL,
	"version_name" text NOT NULL,
	"changelog" text NOT NULL,
	"sha256" text NOT NULL,
	"size" bigint NOT NULL,
	"file" text NOT NULL,
	"min_supported_code" bigint NOT NULL,
	"uploaded_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mobile_feed" (
	"seq" bigint PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"type" text NOT NULL,
	"area" text NOT NULL,
	"user_id" text,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"deep_link" text NOT NULL,
	"ref" text,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nango_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"integration" text NOT NULL,
	"provider" text NOT NULL,
	"connection_id" text NOT NULL,
	"status" text NOT NULL,
	"status_reason" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nango_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"allow" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nango_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"integration" text NOT NULL,
	"mode" text NOT NULL,
	"user_id" text,
	"status" text NOT NULL,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nango_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"integration" text NOT NULL,
	"method" text NOT NULL,
	"path" text NOT NULL,
	"status" bigint NOT NULL,
	"ok" bigint NOT NULL,
	"error" text NOT NULL,
	"source" text NOT NULL,
	"ms" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mk_warmup" (
	"location_id" text PRIMARY KEY NOT NULL,
	"plan" text NOT NULL,
	"domain" text NOT NULL,
	"started_at" text NOT NULL,
	"paused" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nps_campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"question" text NOT NULL,
	"channel" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"tags" text NOT NULL,
	"smart_list_id" text,
	"status" text NOT NULL,
	"sent_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mobile_devices" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"prefix" text NOT NULL,
	"name" text NOT NULL,
	"platform" text NOT NULL,
	"app_version" text NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text,
	"last_ip" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nps_responses" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"campaign_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"score" bigint NOT NULL,
	"comment" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_appt_touch" (
	"appointment_id" text PRIMARY KEY NOT NULL,
	"changed_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_busy" (
	"connection_id" text NOT NULL,
	"start_at" text NOT NULL,
	"end_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_sync_log" (
	"id" bigint PRIMARY KEY NOT NULL,
	"connection_id" text NOT NULL,
	"at" text NOT NULL,
	"level" text NOT NULL,
	"message" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_pending" (
	"nonce" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"purpose" text NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text,
	"verifier" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"return_to" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."object_properties" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"object_key" text NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"options" text NOT NULL,
	"group_key" text NOT NULL,
	"description" text NOT NULL,
	"is_required" bigint NOT NULL,
	"is_unique" bigint NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."object_records" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"type_id" text NOT NULL,
	"properties" text NOT NULL,
	"display" text NOT NULL,
	"owner_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."object_types" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"singular" text NOT NULL,
	"plural" text NOT NULL,
	"icon" text NOT NULL,
	"primary_property" text NOT NULL,
	"description" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."office_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"file_id" text NOT NULL,
	"location_id" text NOT NULL,
	"version" bigint NOT NULL,
	"blob" text NOT NULL,
	"size" bigint NOT NULL,
	"sha256" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"author_kind" text NOT NULL,
	"message" text NOT NULL,
	"restored_from" bigint,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."office_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"file_id" text NOT NULL,
	"location_id" text NOT NULL,
	"version" bigint,
	"parent_id" text,
	"body" text NOT NULL,
	"mentions" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"via" text NOT NULL,
	"resolved_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."office_locks" (
	"file_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"user_name" text NOT NULL,
	"acquired_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."object_views" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"object_key" text NOT NULL,
	"user_id" text,
	"name" text NOT NULL,
	"config" text NOT NULL,
	"shared" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ops_alerts" (
	"id" text PRIMARY KEY NOT NULL,
	"key" text NOT NULL,
	"severity" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"first_at" text NOT NULL,
	"last_sent_at" text,
	"resolved_at" text,
	"sent" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."office_files" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"size" bigint NOT NULL,
	"version" bigint NOT NULL,
	"contact_id" text,
	"deal_id" text,
	"project_id" text,
	"created_by" text,
	"created_by_name" text NOT NULL,
	"updated_by_name" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plan_subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"plan_id" text,
	"product_id" text NOT NULL,
	"contact_id" text,
	"checkout_id" text NOT NULL,
	"stripe_subscription" text NOT NULL,
	"stripe_customer" text NOT NULL,
	"plan_name" text NOT NULL,
	"installments" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"first_amount_cents" bigint,
	"currency" text NOT NULL,
	"interval" text NOT NULL,
	"interval_count" bigint NOT NULL,
	"on_default" text NOT NULL,
	"tag" text NOT NULL,
	"tax_rate" double precision NOT NULL,
	"status" text NOT NULL,
	"access" text NOT NULL,
	"paid_count" bigint NOT NULL,
	"paid_cents" bigint NOT NULL,
	"failed_count" bigint NOT NULL,
	"last_failed_at" text,
	"cancel_at" text,
	"started_at" text NOT NULL,
	"completed_at" text,
	"defaulted_at" text,
	"default_reason" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."phone_numbers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"number" text NOT NULL,
	"sid" text NOT NULL,
	"label" text NOT NULL,
	"kind" text NOT NULL,
	"country" text NOT NULL,
	"number_type" text NOT NULL,
	"route_kind" text NOT NULL,
	"route_id" text NOT NULL,
	"pool_id" text,
	"source" text NOT NULL,
	"medium" text NOT NULL,
	"campaign" text NOT NULL,
	"status" text NOT NULL,
	"address_sid" text NOT NULL,
	"bundle_sid" text NOT NULL,
	"price" text NOT NULL,
	"purchased_at" text,
	"released_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_core" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"status" text NOT NULL,
	"repo" text NOT NULL,
	"agent" text NOT NULL,
	"github_location_id" text NOT NULL,
	"issue_number" bigint,
	"issue_url" text NOT NULL,
	"title" text NOT NULL,
	"spec" text NOT NULL,
	"flag" text NOT NULL,
	"prs" text NOT NULL,
	"target_version" text NOT NULL,
	"shipped_version" text NOT NULL,
	"core_action" text NOT NULL,
	"error" text NOT NULL,
	"last_checked_at" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."phone_calls" (
	"call_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"direction" text NOT NULL,
	"agent_sid" text,
	"remote_sid" text,
	"hold" bigint NOT NULL,
	"hold_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."phone_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"api_secret" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pay_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"purpose" text NOT NULL,
	"ref_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"gift_cents" bigint NOT NULL,
	"gift_card_id" text,
	"currency" text NOT NULL,
	"description" text NOT NULL,
	"status" text NOT NULL,
	"provider_ref" text NOT NULL,
	"capture_ref" text NOT NULL,
	"url" text NOT NULL,
	"method" text NOT NULL,
	"refunded_cents" bigint NOT NULL,
	"received_cents" bigint NOT NULL,
	"meta" text NOT NULL,
	"created_at" text NOT NULL,
	"paid_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plan_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"plan_subscription_id" text NOT NULL,
	"kind" text NOT NULL,
	"attempts" bigint NOT NULL,
	"next_at" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"created_at" text NOT NULL,
	"done_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plan_payments" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_subscription_id" text NOT NULL,
	"location_id" text NOT NULL,
	"number" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"needs_invoice" bigint NOT NULL,
	"invoice_id" text,
	"paid_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."payment_plans" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"product_id" text NOT NULL,
	"name" text NOT NULL,
	"installments" bigint NOT NULL,
	"interval" text NOT NULL,
	"interval_count" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"first_amount_cents" bigint,
	"on_default" text NOT NULL,
	"active" bigint NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_created" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"ref" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_events" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"location_id" text,
	"kind" text NOT NULL,
	"detail" text NOT NULL,
	"ms" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_media" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"data" "bytea" NOT NULL,
	"auto" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"rating" bigint NOT NULL,
	"body" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"entry_id" text NOT NULL,
	"status" text NOT NULL,
	"detail" text NOT NULL,
	"ms" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_security_reviews" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"version_id" text NOT NULL,
	"verdict" text NOT NULL,
	"summary" text NOT NULL,
	"checks" text NOT NULL,
	"model" text NOT NULL,
	"cost_micros" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"kind" text NOT NULL,
	"effort" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_installs" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"version_id" text,
	"enabled" bigint NOT NULL,
	"consent_scopes" text NOT NULL,
	"consent_at" text,
	"consent_by" text,
	"installed_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"plugin_id" text NOT NULL,
	"version" text NOT NULL,
	"manifest" text NOT NULL,
	"ui_html" text NOT NULL,
	"server_js" text NOT NULL,
	"steps" text,
	"changelog" text NOT NULL,
	"source" text NOT NULL,
	"build_id" text,
	"status" text NOT NULL,
	"checks" text NOT NULL,
	"hash" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"meta" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_dependencies" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text,
	"task_id" text NOT NULL,
	"depends_on" text NOT NULL,
	"type" text NOT NULL,
	"lag" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_activity" (
	"id" bigint PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"task_id" text NOT NULL,
	"project_id" text,
	"user_id" text,
	"user_name" text NOT NULL,
	"kind" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_cost_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"default_cost_cents" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_attachments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"task_id" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"url" text,
	"file" text,
	"mime" text,
	"size" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_costs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text NOT NULL,
	"day" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"receipt_id" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_cost_rates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"cost_cents" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_budgets" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text NOT NULL,
	"hours" double precision,
	"amount_cents" bigint,
	"include_costs" bigint NOT NULL,
	"thresholds" text NOT NULL,
	"notify" text NOT NULL,
	"fired" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"task_id" text NOT NULL,
	"user_id" text,
	"author_name" text NOT NULL,
	"body" text NOT NULL,
	"mentions" text NOT NULL,
	"via" text,
	"created_at" text NOT NULL,
	"edited_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_automations" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text,
	"name" text NOT NULL,
	"enabled" bigint NOT NULL,
	"trigger" text NOT NULL,
	"conditions" text NOT NULL,
	"actions" text NOT NULL,
	"runs" bigint NOT NULL,
	"last_run_at" text,
	"last_error" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_retainers" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"contact_id" text,
	"project_id" text,
	"hours_per_month" double precision NOT NULL,
	"price_cents" bigint NOT NULL,
	"overage_rate_cents" bigint NOT NULL,
	"rollover" text NOT NULL,
	"rollover_max_hours" double precision NOT NULL,
	"start_month" text NOT NULL,
	"end_month" text,
	"status" text NOT NULL,
	"auto_close" bigint NOT NULL,
	"tax_rate" double precision,
	"notes" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_retainer_periods" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"retainer_id" text NOT NULL,
	"month" text NOT NULL,
	"included_hours" double precision NOT NULL,
	"carry_in_hours" double precision NOT NULL,
	"available_hours" double precision NOT NULL,
	"used_hours" double precision NOT NULL,
	"overage_hours" double precision NOT NULL,
	"unused_hours" double precision NOT NULL,
	"carry_out_hours" double precision NOT NULL,
	"price_cents" bigint NOT NULL,
	"overage_rate_cents" bigint NOT NULL,
	"invoice_id" text,
	"entries" bigint NOT NULL,
	"closed_by" text,
	"closed_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_projects" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"color" text NOT NULL,
	"status" text NOT NULL,
	"contact_id" text,
	"company_id" text,
	"opportunity_id" text,
	"owner_id" text,
	"start_at" text,
	"due_at" text,
	"is_default" bigint NOT NULL,
	"portal_visible" bigint NOT NULL,
	"billable" bigint NOT NULL,
	"hourly_rate_cents" bigint,
	"skip_weekends" bigint NOT NULL,
	"template_key" text,
	"baseline_at" text,
	"position" double precision NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_seen" (
	"key" text PRIMARY KEY NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"data" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_sections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text NOT NULL,
	"name" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_notifications" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"task_id" text,
	"project_id" text,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"link" text NOT NULL,
	"ref" text,
	"read_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_rates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text,
	"user_id" text,
	"rate_cents" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_time_entries" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"task_id" text,
	"task_title" text NOT NULL,
	"project_id" text,
	"started_at" text NOT NULL,
	"ended_at" text,
	"seconds" bigint NOT NULL,
	"has_clock" bigint NOT NULL,
	"note" text NOT NULL,
	"billable" bigint NOT NULL,
	"rate_cents" bigint,
	"source" text NOT NULL,
	"approval" text NOT NULL,
	"invoice_id" text,
	"billed_rate_cents" bigint,
	"billed_seconds" bigint,
	"billed_at" text,
	"auto_stopped" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_views" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text,
	"user_id" text,
	"name" text NOT NULL,
	"kind" text NOT NULL,
	"config" text NOT NULL,
	"shared" bigint NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."portal_file_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"settings" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."prompt_suites" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"target_id" text NOT NULL,
	"name" text NOT NULL,
	"prompt" text NOT NULL,
	"cases" text NOT NULL,
	"last_run" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."project_profiles" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."project_files" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"path" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"sha256" text NOT NULL,
	"source" text NOT NULL,
	"data" "bytea" NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."project_checks" (
	"location_id" text NOT NULL,
	"at" text NOT NULL,
	"ok" bigint NOT NULL,
	"status" bigint NOT NULL,
	"ms" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."portal_files" (
	"doc_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"source" text NOT NULL,
	"shared" bigint NOT NULL,
	"shared_by" text,
	"created_at" text NOT NULL,
	"shared_at" text,
	"downloads" bigint NOT NULL,
	"last_download_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."presence_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_keys" (
	"id" bigint PRIMARY KEY NOT NULL,
	"public_key" text NOT NULL,
	"private_key" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."queue_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"call_id" text NOT NULL,
	"status" text NOT NULL,
	"outcome" text NOT NULL,
	"tried" text NOT NULL,
	"attempts" bigint NOT NULL,
	"attempt_member" text NOT NULL,
	"chain" bigint NOT NULL,
	"enqueued_at" text NOT NULL,
	"answered_at" text,
	"answered_by" text NOT NULL,
	"ended_at" text,
	"wait_seconds" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_log" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"url" text NOT NULL,
	"tag" text NOT NULL,
	"location_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."quiz_attempts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"quiz_id" text NOT NULL,
	"enrollment_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"attempt_no" bigint NOT NULL,
	"status" text NOT NULL,
	"answers" text NOT NULL,
	"reviews" text NOT NULL,
	"score" bigint NOT NULL,
	"max_score" bigint NOT NULL,
	"percent" bigint NOT NULL,
	"passed" bigint NOT NULL,
	"comment" text NOT NULL,
	"submitted_at" text NOT NULL,
	"reviewed_at" text,
	"reviewer" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"kinds" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."property_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"object_key" text NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_relay_instances" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"url" text NOT NULL,
	"token_hash" text NOT NULL,
	"prefix" text NOT NULL,
	"status" text NOT NULL,
	"revoked_reason" text NOT NULL,
	"rate_per_min" bigint,
	"sent" bigint NOT NULL,
	"rejected" bigint NOT NULL,
	"created_ip" text NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."quote_approval_rules" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."quote_approvals" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"quote_id" text NOT NULL,
	"status" text NOT NULL,
	"fingerprint" text NOT NULL,
	"net_cents" bigint NOT NULL,
	"discount_percent" double precision NOT NULL,
	"reasons" text NOT NULL,
	"requested_by" text,
	"request_comment" text NOT NULL,
	"decided_by" text,
	"decision_comment" text NOT NULL,
	"requested_at" text NOT NULL,
	"decided_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."rental_bookings" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"rental_id" text NOT NULL,
	"appointment_id" text,
	"contact_id" text,
	"token" text NOT NULL,
	"from_date" text NOT NULL,
	"to_date" text NOT NULL,
	"units" bigint NOT NULL,
	"qty" bigint NOT NULL,
	"rent_cents" bigint NOT NULL,
	"deposit_cents" bigint NOT NULL,
	"total_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"contact" text NOT NULL,
	"notes" text NOT NULL,
	"source" text NOT NULL,
	"pay_session_id" text,
	"invoice_id" text,
	"expires_at" text,
	"created_at" text NOT NULL,
	"paid_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."quota_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"leaderboard" text,
	"currency" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."record_activities" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"object_key" text NOT NULL,
	"record_id" text NOT NULL,
	"type" text NOT NULL,
	"summary" text NOT NULL,
	"data" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."quizzes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"title" text NOT NULL,
	"intro" text NOT NULL,
	"pass_percent" bigint NOT NULL,
	"max_attempts" bigint NOT NULL,
	"gate" bigint NOT NULL,
	"shuffle" bigint NOT NULL,
	"show_answers" text NOT NULL,
	"questions" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."referral_clicks" (
	"provider" text PRIMARY KEY NOT NULL,
	"clicks" bigint NOT NULL,
	"partner_clicks" bigint NOT NULL,
	"last_click_on" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."record_access_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"enabled" bigint NOT NULL,
	"unassigned" text NOT NULL,
	"updated_at" text NOT NULL,
	"updated_by" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."report_schedules" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"owner_id" text NOT NULL,
	"dashboard_id" text,
	"report_id" text,
	"frequency" text NOT NULL,
	"weekday" bigint NOT NULL,
	"monthday" bigint NOT NULL,
	"hour" bigint NOT NULL,
	"recipients" text NOT NULL,
	"range" text NOT NULL,
	"subject" text NOT NULL,
	"active" bigint NOT NULL,
	"next_at" text,
	"last_sent_at" text,
	"last_status" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."report_dashboards" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"owner_id" text,
	"name" text NOT NULL,
	"visibility" text NOT NULL,
	"widgets" text NOT NULL,
	"settings" text NOT NULL,
	"template" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."review_reply_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"tone" text NOT NULL,
	"formality" text NOT NULL,
	"instructions" text NOT NULL,
	"signature" text NOT NULL,
	"auto_draft" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."report_user_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"default_dashboard_id" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."rest_hook_deliveries" (
	"id" text PRIMARY KEY NOT NULL,
	"hook_id" text NOT NULL,
	"location_id" text NOT NULL,
	"target_url" text NOT NULL,
	"event_id" text NOT NULL,
	"event" text NOT NULL,
	"type" text NOT NULL,
	"payload" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"next_attempt_at" text,
	"response_status" bigint,
	"response_body" text,
	"error" text,
	"duration_ms" bigint,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."report_definitions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"owner_id" text,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"config" text NOT NULL,
	"visibility" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."review_items" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"connection_id" text NOT NULL,
	"source" text NOT NULL,
	"external_id" text NOT NULL,
	"author" text NOT NULL,
	"author_url" text NOT NULL,
	"rating" bigint,
	"recommend" bigint,
	"title" text NOT NULL,
	"text" text NOT NULL,
	"language" text NOT NULL,
	"published_at" text,
	"link" text NOT NULL,
	"reply_text" text NOT NULL,
	"reply_at" text,
	"reply_draft" text NOT NULL,
	"reply_draft_at" text,
	"reply_draft_source" text NOT NULL,
	"contact_id" text,
	"first_seen_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."rentals" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"calendar_id" text NOT NULL,
	"quantity" bigint NOT NULL,
	"unit" text NOT NULL,
	"price_cents" bigint NOT NULL,
	"deposit_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"min_units" bigint NOT NULL,
	"max_units" bigint NOT NULL,
	"checkin_time" text NOT NULL,
	"checkout_time" text NOT NULL,
	"hold_minutes" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."review_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"source" text NOT NULL,
	"label" text NOT NULL,
	"config" text NOT NULL,
	"secrets" text NOT NULL,
	"hook_key" text NOT NULL,
	"enabled" bigint NOT NULL,
	"rating" double precision,
	"total" bigint,
	"name" text NOT NULL,
	"profile_url" text NOT NULL,
	"connected_at" text NOT NULL,
	"last_sync_at" text,
	"last_error" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."review_request_followups" (
	"request_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"followup_id" text,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_plans" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"currency" text NOT NULL,
	"price_month_cents" bigint NOT NULL,
	"price_year_cents" bigint NOT NULL,
	"trial_days" bigint NOT NULL,
	"features" text NOT NULL,
	"limits" text NOT NULL,
	"overage" text NOT NULL,
	"markup_percent" double precision,
	"snapshot_id" text,
	"public" bigint NOT NULL,
	"active" bigint NOT NULL,
	"sort" bigint NOT NULL,
	"stripe_product_id" text NOT NULL,
	"stripe_price_month" text NOT NULL,
	"stripe_price_year" text NOT NULL,
	"stripe_synced" text NOT NULL,
	"sync_error" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."review_request_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"followup_days" bigint NOT NULL,
	"skip_days" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text,
	"type" text NOT NULL,
	"detail" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."role_templates" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"permissions" text NOT NULL,
	"readonly" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_signups" (
	"id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"interval" text NOT NULL,
	"company" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"phone" text NOT NULL,
	"browser_hash" text NOT NULL,
	"session_id" text,
	"status" text NOT NULL,
	"location_id" text,
	"user_id" text,
	"new_user" bigint NOT NULL,
	"error" text NOT NULL,
	"ip" text NOT NULL,
	"created_at" text NOT NULL,
	"completed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_stripe_events" (
	"id" text PRIMARY KEY NOT NULL,
	"type" text NOT NULL,
	"received_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_invites" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text,
	"expires_at" text NOT NULL,
	"used_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sepa_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"ref_seq" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sequence_enrollments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"sequence_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"user_id" text,
	"deal_id" text,
	"status" text NOT NULL,
	"stop_reason" text NOT NULL,
	"step_index" bigint NOT NULL,
	"next_at" text,
	"task_id" text,
	"variants" text NOT NULL,
	"source" text NOT NULL,
	"note" text NOT NULL,
	"last_message_id" text,
	"failures" bigint NOT NULL,
	"enrolled_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"finished_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sepa_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"exec_date" text NOT NULL,
	"msg_id" text NOT NULL,
	"tx_count" bigint NOT NULL,
	"total_cents" bigint NOT NULL,
	"xml" text,
	"xml_sha256" text NOT NULL,
	"source" text NOT NULL,
	"note" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"submitted_at" text,
	"closed_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sepa_items" (
	"id" text PRIMARY KEY NOT NULL,
	"run_id" text NOT NULL,
	"location_id" text NOT NULL,
	"invoice_id" text,
	"receipt_id" text,
	"mandate_id" text,
	"contact_id" text,
	"name" text NOT NULL,
	"iban" text NOT NULL,
	"bic" text NOT NULL,
	"street" text NOT NULL,
	"postal_code" text NOT NULL,
	"city" text NOT NULL,
	"country" text NOT NULL,
	"end_to_end" text NOT NULL,
	"remittance" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"seq" text NOT NULL,
	"scheme" text NOT NULL,
	"mandate_ref" text NOT NULL,
	"mandate_date" text,
	"status" text NOT NULL,
	"notify_status" text NOT NULL,
	"notified_at" text,
	"notify_error" text NOT NULL,
	"payment_id" text,
	"paid_at" text,
	"returned_at" text,
	"return_code" text NOT NULL,
	"return_note" text NOT NULL,
	"fee_cents" bigint NOT NULL,
	"fee_invoice_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sepa_mandates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"reference" text NOT NULL,
	"scheme" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"holder" text NOT NULL,
	"iban" text NOT NULL,
	"bic" text NOT NULL,
	"street" text NOT NULL,
	"postal_code" text NOT NULL,
	"city" text NOT NULL,
	"country" text NOT NULL,
	"signed_at" text,
	"signed_place" text NOT NULL,
	"source" text NOT NULL,
	"capture_token" text,
	"capture_expires_at" text,
	"text" text NOT NULL,
	"text_hash" text NOT NULL,
	"proof" text NOT NULL,
	"final_next" bigint NOT NULL,
	"first_used_at" text,
	"last_used_at" text,
	"ended_at" text,
	"end_reason" text NOT NULL,
	"note" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sequence_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"sequence_id" text NOT NULL,
	"enrollment_id" text NOT NULL,
	"contact_id" text,
	"user_id" text,
	"step_id" text,
	"variant_id" text,
	"kind" text NOT NULL,
	"message_id" text,
	"detail" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sequence_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"daily_limit" bigint NOT NULL,
	"user_limits" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sales_quotas" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"scope" text NOT NULL,
	"subject_id" text NOT NULL,
	"period" text NOT NULL,
	"period_start" text NOT NULL,
	"metric" text NOT NULL,
	"target" double precision NOT NULL,
	"currency" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sheets_connections" (
	"location_id" text PRIMARY KEY NOT NULL,
	"account_email" text NOT NULL,
	"refresh_token" text NOT NULL,
	"access_token" text,
	"expires_at" text,
	"last_export" text NOT NULL,
	"last_import" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sequences" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"status" text NOT NULL,
	"mode" text NOT NULL,
	"legal_ack_by" text,
	"legal_ack_at" text,
	"owner_user_id" text,
	"steps" text NOT NULL,
	"settings" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sheets_pending" (
	"nonce" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"verifier" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_ai_restore_points" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"page_id" text NOT NULL,
	"run_id" text,
	"label" text NOT NULL,
	"blocks" text NOT NULL,
	"user_name" text NOT NULL,
	"created_at" text NOT NULL,
	"restored_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."service_menus" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"intro" text NOT NULL,
	"categories" text NOT NULL,
	"staff_choice" bigint NOT NULL,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_ai_drafts" (
	"funnel_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"run_id" text,
	"created_at" text NOT NULL,
	"published_at" text,
	"published_by" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_conversions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"page_id" text NOT NULL,
	"kind" text NOT NULL,
	"ref_id" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"day" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_collections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"singular" text NOT NULL,
	"fields" text NOT NULL,
	"settings" text NOT NULL,
	"detail_blocks" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_ai_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"user_name" text NOT NULL,
	"mode" text NOT NULL,
	"funnel_id" text,
	"page_id" text,
	"section_id" text,
	"prompt" text NOT NULL,
	"brief" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"model" text NOT NULL,
	"tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"estimate_micros" bigint NOT NULL,
	"result" text NOT NULL,
	"applied_funnel_id" text,
	"applied_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_components" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"blocks" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_page_offline" (
	"page_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"prev_noindex" bigint NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_font_use" (
	"funnel_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"body" text NOT NULL,
	"heading" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_schema" (
	"page_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"type" text NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_domain_checks" (
	"domain" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"method" text NOT NULL,
	"verified_at" text,
	"checked_at" text,
	"error" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_items" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"collection_id" text NOT NULL,
	"slug" text NOT NULL,
	"data" text NOT NULL,
	"status" text NOT NULL,
	"position" bigint NOT NULL,
	"views" bigint NOT NULL,
	"published_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_locks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"page_id" text,
	"password_hash" text NOT NULL,
	"hint" text NOT NULL,
	"version" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_fonts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"family" text NOT NULL,
	"weight" bigint NOT NULL,
	"style" text NOT NULL,
	"file" text NOT NULL,
	"format" text NOT NULL,
	"size" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_redirects" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"source" text NOT NULL,
	"target" text NOT NULL,
	"code" bigint NOT NULL,
	"wildcard" bigint NOT NULL,
	"keep_query" bigint NOT NULL,
	"note" text NOT NULL,
	"position" bigint NOT NULL,
	"hits" bigint NOT NULL,
	"last_hit_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."snapshots" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"source_location_id" text,
	"data" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_approvals" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"link_id" text NOT NULL,
	"content" text NOT NULL,
	"integration_ids" text NOT NULL,
	"upload_ids" text NOT NULL,
	"publish_at" text,
	"status" text NOT NULL,
	"reviewer" text NOT NULL,
	"note" text NOT NULL,
	"error" text NOT NULL,
	"post_id" text,
	"decided_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_queue_items" (
	"id" text PRIMARY KEY NOT NULL,
	"queue_id" text NOT NULL,
	"location_id" text NOT NULL,
	"content" text NOT NULL,
	"upload_ids" text NOT NULL,
	"used_count" bigint NOT NULL,
	"last_used_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"account_id" text NOT NULL,
	"post_id" text NOT NULL,
	"comment_id" text NOT NULL,
	"thread_id" text NOT NULL,
	"author_id" text NOT NULL,
	"author_name" text NOT NULL,
	"text" text NOT NULL,
	"permalink" text NOT NULL,
	"contact_id" text,
	"message_id" text,
	"hidden" bigint NOT NULL,
	"reply_text" text NOT NULL,
	"reply_id" text NOT NULL,
	"reply_message_id" text,
	"replied_at" text,
	"replied_by" text,
	"suggestion" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_comment_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_approval_links" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"title" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"postiz_ids" text NOT NULL,
	"integration_ids" text NOT NULL,
	"content" text NOT NULL,
	"type" text NOT NULL,
	"publish_at" text NOT NULL,
	"source" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_connects" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"known" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_queue_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"queue_id" text NOT NULL,
	"item_id" text,
	"ok" bigint NOT NULL,
	"message" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sso_flows" (
	"id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"mode" text NOT NULL,
	"user_id" text,
	"cookie_hash" text NOT NULL,
	"verifier" text NOT NULL,
	"nonce" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"origin" text NOT NULL,
	"next" text NOT NULL,
	"app" bigint NOT NULL,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."store_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"slug" text,
	"seq" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."status_samples" (
	"bucket" bigint PRIMARY KEY NOT NULL,
	"app" bigint NOT NULL,
	"jobs" bigint NOT NULL,
	"backup" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."store_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"number" text NOT NULL,
	"token" text NOT NULL,
	"contact_id" text,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"phone" text NOT NULL,
	"address" text NOT NULL,
	"items" text NOT NULL,
	"invoice_items" text NOT NULL,
	"tax_mode" text NOT NULL,
	"shipping" text NOT NULL,
	"goods_cents" bigint NOT NULL,
	"shipping_cents" bigint NOT NULL,
	"tax_cents" bigint NOT NULL,
	"total_cents" bigint NOT NULL,
	"gift_cents" bigint NOT NULL,
	"refunded_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"fulfilment" text NOT NULL,
	"carrier" text NOT NULL,
	"tracking_number" text NOT NULL,
	"tracking_url" text NOT NULL,
	"provider" text NOT NULL,
	"pay_session_id" text,
	"invoice_id" text,
	"cart_id" text,
	"note" text NOT NULL,
	"meta" text NOT NULL,
	"created_at" text NOT NULL,
	"paid_at" text,
	"shipped_at" text,
	"delivered_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."store_products" (
	"product_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"published" bigint NOT NULL,
	"slug" text NOT NULL,
	"kind" text NOT NULL,
	"images" text NOT NULL,
	"weight_g" bigint NOT NULL,
	"collection_ids" text NOT NULL,
	"variant_prices" text NOT NULL,
	"position" bigint NOT NULL,
	"allow_backorder" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_queues" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"integration_ids" text NOT NULL,
	"slots" text NOT NULL,
	"recycle" bigint NOT NULL,
	"active" bigint NOT NULL,
	"next_at" text,
	"last_error" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."store_carts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"items" text NOT NULL,
	"email" text NOT NULL,
	"contact_id" text,
	"country" text NOT NULL,
	"status" text NOT NULL,
	"order_id" text,
	"reminded_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."store_collections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."status_incidents" (
	"id" text PRIMARY KEY NOT NULL,
	"title" text NOT NULL,
	"impact" text NOT NULL,
	"components" text NOT NULL,
	"status" text NOT NULL,
	"started_at" text NOT NULL,
	"resolved_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."stripe_checkouts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"invoice_id" text,
	"product_id" text,
	"contact_id" text,
	"url" text NOT NULL,
	"mode" text NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"status" text NOT NULL,
	"email" text NOT NULL,
	"payment_intent" text,
	"subscription" text,
	"meta" text NOT NULL,
	"created_at" text NOT NULL,
	"paid_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."stripe_product_links" (
	"product_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"slug" text,
	"enabled" bigint NOT NULL,
	"redirect_url" text NOT NULL,
	"tag" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."studio_projects" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"stack" text NOT NULL,
	"connection_id" text NOT NULL,
	"build_status" text NOT NULL,
	"build_log" text NOT NULL,
	"built_at" text,
	"input_tokens" bigint NOT NULL,
	"output_tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."studio_turns" (
	"id" text PRIMARY KEY NOT NULL,
	"project_id" text NOT NULL,
	"location_id" text NOT NULL,
	"created_by" text,
	"prompt" text NOT NULL,
	"reply" text NOT NULL,
	"tools" text NOT NULL,
	"files" text NOT NULL,
	"error" text NOT NULL,
	"model" text NOT NULL,
	"thought_ms" bigint NOT NULL,
	"input_tokens" bigint NOT NULL,
	"output_tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"version" bigint,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."studio_sites" (
	"project_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"slug" text NOT NULL,
	"domain" text NOT NULL,
	"files" bigint NOT NULL,
	"bytes" bigint NOT NULL,
	"published_by" text,
	"published_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."system_mail_texts" (
	"key" text PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."stripe_accounts" (
	"location_id" text PRIMARY KEY NOT NULL,
	"secret_key" text NOT NULL,
	"webhook_secret" text NOT NULL,
	"key_hint" text NOT NULL,
	"account_id" text NOT NULL,
	"account_name" text NOT NULL,
	"livemode" bigint NOT NULL,
	"options" text NOT NULL,
	"checked_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."team_away" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"start_at" text NOT NULL,
	"end_at" text NOT NULL,
	"note" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_channels" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"topic" text NOT NULL,
	"dm_key" text,
	"created_by" text,
	"created_by_name" text NOT NULL,
	"slack_mirror" bigint NOT NULL,
	"archived_at" text,
	"last_message_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamcal_waitlist" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"calendar_id" text NOT NULL,
	"start_at" text NOT NULL,
	"contact" text NOT NULL,
	"notes" text NOT NULL,
	"answers" text NOT NULL,
	"token" text NOT NULL,
	"status" text NOT NULL,
	"appointment_id" text,
	"offered_at" text,
	"offer_expires_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamcal_holds" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"calendar_id" text NOT NULL,
	"token" text NOT NULL,
	"start_at" text NOT NULL,
	"end_at" text NOT NULL,
	"host_ids" text NOT NULL,
	"contact" text NOT NULL,
	"notes" text NOT NULL,
	"answers" text NOT NULL,
	"meta" text NOT NULL,
	"session_id" text,
	"session_url" text,
	"payment_intent" text,
	"amount_cents" bigint NOT NULL,
	"due_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"mode" text NOT NULL,
	"status" text NOT NULL,
	"expires_at" text NOT NULL,
	"appointment_id" text,
	"invoice_id" text,
	"created_at" text NOT NULL,
	"paid_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamcal_routes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"question" text NOT NULL,
	"intro" text NOT NULL,
	"options" text NOT NULL,
	"color" text NOT NULL,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamcal_config" (
	"calendar_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_agent_runs" (
	"message_id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	"location_id" text NOT NULL,
	"asker_id" text NOT NULL,
	"status" text NOT NULL,
	"pending_id" text,
	"token_sealed" text,
	"args_hash" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"due_at" text,
	"done" bigint NOT NULL,
	"assigned_to" text,
	"created_at" text NOT NULL,
	"completed_at" text,
	"project_id" text,
	"section_id" text,
	"parent_id" text,
	"status_id" text,
	"priority" bigint NOT NULL,
	"start_at" text,
	"estimate_minutes" bigint,
	"position" double precision NOT NULL,
	"tags" text NOT NULL,
	"custom" text NOT NULL,
	"checklists" text NOT NULL,
	"recurrence" text,
	"series_id" text,
	"recurred_at" text,
	"internal" bigint NOT NULL,
	"milestone" bigint NOT NULL,
	"baseline_start" text,
	"baseline_end" text,
	"updated_at" text,
	"created_by" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."testimonial_pages" (
	"location_id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"intro" text NOT NULL,
	"thank_you" text NOT NULL,
	"active" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_messages" (
	"id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	"thread_id" text,
	"author_id" text,
	"author_name" text NOT NULL,
	"kind" text NOT NULL,
	"via" text NOT NULL,
	"body" text NOT NULL,
	"mentions" text NOT NULL,
	"meta" text NOT NULL,
	"reply_count" bigint NOT NULL,
	"last_reply_at" text,
	"edited_at" text,
	"deleted_at" text,
	"pinned_at" text,
	"pinned_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_files" (
	"id" text PRIMARY KEY NOT NULL,
	"channel_id" text NOT NULL,
	"message_id" text,
	"uploader_id" text,
	"name" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"file" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_settings" (
	"scope" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ticket_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"ticket_id" text NOT NULL,
	"type" text NOT NULL,
	"body" text NOT NULL,
	"user_id" text,
	"message_id" text,
	"data" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."telephony_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"auth_token" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."template_applications" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"template_id" text NOT NULL,
	"applied_by" text,
	"summary" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tickets" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"number" bigint NOT NULL,
	"subject" text NOT NULL,
	"description" text NOT NULL,
	"pipeline_id" text NOT NULL,
	"stage_id" text NOT NULL,
	"status_kind" text NOT NULL,
	"priority" text NOT NULL,
	"category" text NOT NULL,
	"tags" text NOT NULL,
	"owner_id" text,
	"team_id" text,
	"contact_id" text,
	"company_id" text,
	"conversation_id" text,
	"source" text NOT NULL,
	"channel" text NOT NULL,
	"due_at" text,
	"call_id" text,
	"form_submission_id" text,
	"first_response_due_at" text,
	"first_response_warn_at" text,
	"first_response_at" text,
	"resolution_due_at" text,
	"resolution_warn_at" text,
	"resolved_at" text,
	"closed_at" text,
	"sla_paused_at" text,
	"sla_first_state" text NOT NULL,
	"sla_resolution_state" text NOT NULL,
	"merged_into" text,
	"csat_due_at" text,
	"csat_sent_at" text,
	"csat_score" bigint,
	"csat_comment" text NOT NULL,
	"csat_at" text,
	"created_by" text,
	"last_customer_at" text,
	"last_agent_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"external_source" text,
	"external_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tix_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"venue" text NOT NULL,
	"starts_at" text NOT NULL,
	"ends_at" text,
	"currency" text NOT NULL,
	"tax_rate" double precision,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tix_types" (
	"id" text PRIMARY KEY NOT NULL,
	"event_id" text NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"price_cents" bigint NOT NULL,
	"quota" bigint,
	"sale_start" text,
	"sale_end" text,
	"max_per_order" bigint,
	"position" bigint NOT NULL,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tix_tickets" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"event_id" text NOT NULL,
	"type_id" text NOT NULL,
	"order_id" text NOT NULL,
	"token" text NOT NULL,
	"code" text NOT NULL,
	"price_cents" bigint NOT NULL,
	"status" text NOT NULL,
	"checked_in_at" text,
	"checked_in_by" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tix_orders" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"event_id" text NOT NULL,
	"token" text NOT NULL,
	"contact_id" text,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"status" text NOT NULL,
	"total_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"pay_session_id" text,
	"invoice_id" text,
	"expires_at" text NOT NULL,
	"created_at" text NOT NULL,
	"paid_at" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."todoist_links" (
	"task_id" text PRIMARY KEY NOT NULL,
	"todoist_id" text,
	"location_id" text NOT NULL,
	"project_id" text,
	"status" text NOT NULL,
	"local_hash" text,
	"remote_hash" text,
	"synced_done" bigint NOT NULL,
	"local_changed_at" text,
	"remote_updated_at" text,
	"synced_at" text,
	"pending_uuid" text,
	"pending_temp_id" text,
	"fail_count" bigint NOT NULL,
	"last_error" text,
	"created_at" text NOT NULL,
	"section_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."todoist_log" (
	"id" bigint PRIMARY KEY NOT NULL,
	"at" text NOT NULL,
	"level" text NOT NULL,
	"message" text NOT NULL,
	"task_id" text,
	"todoist_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ticket_pipelines" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"stages" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tracked_links" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"message_id" text NOT NULL,
	"contact_id" text,
	"url" text NOT NULL,
	"clicks" bigint NOT NULL,
	"created_at" text NOT NULL,
	"machine_clicks" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."umzug_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"source" text NOT NULL,
	"label" text NOT NULL,
	"account" text NOT NULL,
	"secret_sealed" text NOT NULL,
	"hint" text NOT NULL,
	"meta" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."trigger_link_clicks" (
	"link_id" text NOT NULL,
	"contact_id" text,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."umzug_files" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"source" text NOT NULL,
	"kind" text NOT NULL,
	"name" text NOT NULL,
	"size" bigint NOT NULL,
	"file" text NOT NULL,
	"meta" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."umzug_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"source" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"origin" text NOT NULL,
	"connection_id" text,
	"file_ids" text NOT NULL,
	"parts" text NOT NULL,
	"options" text NOT NULL,
	"mapping" text NOT NULL,
	"progress" text NOT NULL,
	"result" text,
	"log" text NOT NULL,
	"warnings" text NOT NULL,
	"error" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"finished_at" text,
	"undone_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."undo_entries" (
	"seq" bigint PRIMARY KEY NOT NULL,
	"id" text NOT NULL,
	"location_id" text NOT NULL,
	"at" text NOT NULL,
	"user_id" text,
	"actor" text NOT NULL,
	"actor_kind" text NOT NULL,
	"actor_ref" text NOT NULL,
	"via" text NOT NULL,
	"request_id" text NOT NULL,
	"kind" text NOT NULL,
	"action" text NOT NULL,
	"entity" text NOT NULL,
	"entity_id" text NOT NULL,
	"area" text NOT NULL,
	"label" text NOT NULL,
	"group_label" text NOT NULL,
	"contact_id" text,
	"snap_before" text,
	"snap_after" text,
	"after_fp" text NOT NULL,
	"changes" text NOT NULL,
	"meta" text NOT NULL,
	"deep" bigint NOT NULL,
	"notice" text NOT NULL,
	"restorable" bigint NOT NULL,
	"reason" text NOT NULL,
	"removes" bigint NOT NULL,
	"reverts_id" text,
	"undone_at" text,
	"undone_by" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."user_role_templates" (
	"user_id" text PRIMARY KEY NOT NULL,
	"template_id" text NOT NULL,
	"assigned_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."uploads" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"file" text NOT NULL,
	"mime" text NOT NULL,
	"size" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."undo_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"retention_days" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_jobs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"source_type" text NOT NULL,
	"source_url" text,
	"source_name" text,
	"upload_id" text,
	"options" text NOT NULL,
	"status" text NOT NULL,
	"progress" bigint NOT NULL,
	"stage" text NOT NULL,
	"error" text,
	"os_job_id" text,
	"hook_hash" text,
	"hook_sealed" text,
	"webhook_at" text,
	"contact_id" text,
	"user_id" text,
	"origin" text NOT NULL,
	"attempts" bigint NOT NULL,
	"polled_at" text,
	"completed_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."user_prefs" (
	"user_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_job_plans" (
	"job_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kinds" text NOT NULL,
	"autopilot" bigint NOT NULL,
	"feed_id" text,
	"item_id" text,
	"done" bigint NOT NULL,
	"note" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_autopilot" (
	"location_id" text PRIMARY KEY NOT NULL,
	"settings" text NOT NULL,
	"state" text NOT NULL,
	"user_id" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_clips" (
	"id" text PRIMARY KEY NOT NULL,
	"job_id" text NOT NULL,
	"location_id" text NOT NULL,
	"os_index" bigint NOT NULL,
	"video_path" text NOT NULL,
	"start_s" double precision,
	"end_s" double precision,
	"duration" double precision,
	"score" bigint,
	"reason" text NOT NULL,
	"hook" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"hashtags" text NOT NULL,
	"edited" bigint NOT NULL,
	"status" text NOT NULL,
	"ops" text NOT NULL,
	"op_status" text NOT NULL,
	"op_error" text,
	"planned" bigint NOT NULL,
	"planned_at" text,
	"doc_saved" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_uploads" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"file" text NOT NULL,
	"size" bigint NOT NULL,
	"received" bigint NOT NULL,
	"status" text NOT NULL,
	"job_id" text,
	"user_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_transcripts" (
	"job_id" text PRIMARY KEY NOT NULL,
	"text" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_recycle" (
	"id" text PRIMARY KEY NOT NULL,
	"job_id" text NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"status" text NOT NULL,
	"content" text NOT NULL,
	"error" text,
	"language" text NOT NULL,
	"edited" bigint NOT NULL,
	"applied_ref" text,
	"applied_url" text,
	"applied_label" text,
	"applied_at" text,
	"origin" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_ai_outbound" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"call_id" text,
	"call_sid" text,
	"goal" text NOT NULL,
	"script" text NOT NULL,
	"greeting" text NOT NULL,
	"voicemail_text" text NOT NULL,
	"from_number" text NOT NULL,
	"to_number" text NOT NULL,
	"status" text NOT NULL,
	"result" text NOT NULL,
	"answered_by" text NOT NULL,
	"session_id" text,
	"summary" text NOT NULL,
	"error" text NOT NULL,
	"run_id" text,
	"workflow_id" text,
	"created_at" text NOT NULL,
	"ended_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_tasks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"status" text NOT NULL,
	"busy" text,
	"input" text NOT NULL,
	"result" text NOT NULL,
	"error" text,
	"os_ref" text,
	"user_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_ai_outbound_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_testimonials" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"email" text NOT NULL,
	"text" text NOT NULL,
	"file" text,
	"mime" text,
	"size" bigint NOT NULL,
	"status" text NOT NULL,
	"token_hash" text,
	"consent_at" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."video_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"clip_id" text NOT NULL,
	"location_id" text NOT NULL,
	"social_post_id" text,
	"channels" bigint NOT NULL,
	"type" text NOT NULL,
	"publish_at" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webauthn_credentials" (
	"id" text PRIMARY KEY NOT NULL,
	"credential_id" text NOT NULL,
	"user_id" text NOT NULL,
	"name" text NOT NULL,
	"public_key" text NOT NULL,
	"alg" bigint NOT NULL,
	"sign_count" bigint NOT NULL,
	"transports" text NOT NULL,
	"rp_id" text NOT NULL,
	"backed_up" bigint NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webinar_registrations" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"webinar_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"session_start" text NOT NULL,
	"session_kind" text NOT NULL,
	"tz" text NOT NULL,
	"source" text NOT NULL,
	"status" text NOT NULL,
	"consent_at" text,
	"sms_consent" bigint NOT NULL,
	"attended_at" text,
	"first_off" double precision,
	"last_off" double precision,
	"watched_s" double precision NOT NULL,
	"watch_pct" bigint NOT NULL,
	"last_seen_at" text,
	"left_at" text,
	"finalized_at" text,
	"cta_clicked_at" text,
	"cta_clicks" bigint NOT NULL,
	"purchased_at" text,
	"purchase_cents" bigint NOT NULL,
	"purchase_count" bigint NOT NULL,
	"replay_at" text,
	"replay_pos_s" double precision NOT NULL,
	"replay_watched_s" double precision NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_turns" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"call_sid" text NOT NULL,
	"n" bigint NOT NULL,
	"stt_ms" bigint,
	"llm_ms" bigint,
	"tts_ms" bigint,
	"total_ms" bigint,
	"interrupted" bigint NOT NULL,
	"transport" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webauthn_challenges" (
	"id" text PRIMARY KEY NOT NULL,
	"challenge" text NOT NULL,
	"purpose" text NOT NULL,
	"user_id" text,
	"rp_id" text NOT NULL,
	"origin" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_ai_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webinar_questions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"webinar_id" text NOT NULL,
	"registration_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"session_start" text NOT NULL,
	"offset_s" double precision,
	"body" text NOT NULL,
	"message_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfai_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"user_name" text NOT NULL,
	"workflow_id" text,
	"mode" text NOT NULL,
	"prompt" text NOT NULL,
	"status" text NOT NULL,
	"attempts" bigint NOT NULL,
	"error" text NOT NULL,
	"model" text NOT NULL,
	"tokens" bigint NOT NULL,
	"result" text NOT NULL,
	"applied_workflow_id" text,
	"applied_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webinar_uploads" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"webinar_id" text NOT NULL,
	"name" text NOT NULL,
	"file" text NOT NULL,
	"size" bigint NOT NULL,
	"received" bigint NOT NULL,
	"status" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."werkstatt_notices" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"build_id" text,
	"kind" text NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"url" text NOT NULL,
	"read_at" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webinars" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"slug" text NOT NULL,
	"title" text NOT NULL,
	"description" text NOT NULL,
	"presenter_name" text NOT NULL,
	"presenter_photo" text NOT NULL,
	"video" text NOT NULL,
	"duration_s" bigint NOT NULL,
	"status" text NOT NULL,
	"schedule" text NOT NULL,
	"settings" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_cron" (
	"workflow_id" text PRIMARY KEY NOT NULL,
	"last_wall" bigint NOT NULL,
	"pending" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wiki_spaces" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"icon" text NOT NULL,
	"description" text NOT NULL,
	"team_access" text NOT NULL,
	"owner_id" text,
	"owner_name" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_form_partials" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"form_id" text NOT NULL,
	"key" text NOT NULL,
	"data" text NOT NULL,
	"page" text NOT NULL,
	"status" text NOT NULL,
	"started_at" text NOT NULL,
	"last_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wiki_shares" (
	"id" text PRIMARY KEY NOT NULL,
	"page_id" text NOT NULL,
	"location_id" text NOT NULL,
	"token_hash" text NOT NULL,
	"token_sealed" text NOT NULL,
	"label" text NOT NULL,
	"created_by" text NOT NULL,
	"created_at" text NOT NULL,
	"revoked_at" text,
	"last_used_at" text,
	"views" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wiki_comments" (
	"id" text PRIMARY KEY NOT NULL,
	"page_id" text NOT NULL,
	"location_id" text NOT NULL,
	"parent_id" text,
	"body" text NOT NULL,
	"quote" text NOT NULL,
	"mentions" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"via" text NOT NULL,
	"resolved_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wiki_pages" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"space_id" text NOT NULL,
	"parent_id" text,
	"position" bigint NOT NULL,
	"title" text NOT NULL,
	"icon" text NOT NULL,
	"body" text NOT NULL,
	"text" text NOT NULL,
	"version" bigint NOT NULL,
	"trashed_at" text,
	"kb_article_id" text,
	"kb_version" bigint,
	"created_by" text,
	"created_by_name" text NOT NULL,
	"updated_by" text,
	"updated_by_name" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wiki_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"page_id" text NOT NULL,
	"location_id" text NOT NULL,
	"rev" bigint NOT NULL,
	"title" text NOT NULL,
	"body" text NOT NULL,
	"author_id" text,
	"author_name" text NOT NULL,
	"via" text NOT NULL,
	"note" text NOT NULL,
	"created_at" text NOT NULL,
	"saved_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."workflow_runs" (
	"id" text PRIMARY KEY NOT NULL,
	"workflow_id" text NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"status" text NOT NULL,
	"cursor" text NOT NULL,
	"event" text NOT NULL,
	"next_run_at" text,
	"log" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"vars" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."workflow_versions" (
	"id" text PRIMARY KEY NOT NULL,
	"workflow_id" text NOT NULL,
	"location_id" text NOT NULL,
	"version" bigint NOT NULL,
	"name" text NOT NULL,
	"trigger" text NOT NULL,
	"steps" text NOT NULL,
	"settings" text NOT NULL,
	"note" text NOT NULL,
	"hash" text NOT NULL,
	"user_id" text,
	"user_name" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."workflow_drafts" (
	"workflow_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text,
	"trigger" text NOT NULL,
	"steps" text NOT NULL,
	"settings" text NOT NULL,
	"base_version" bigint,
	"user_id" text,
	"user_name" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."users" (
	"id" text PRIMARY KEY NOT NULL,
	"email" text NOT NULL,
	"name" text NOT NULL,
	"password_hash" text NOT NULL,
	"role" text NOT NULL,
	"locations" text NOT NULL,
	"created_at" text NOT NULL,
	"permissions" text,
	"totp_secret" text,
	"totp_enabled" bigint NOT NULL,
	"totp_last" bigint,
	"totp_backup" text,
	"password_set" bigint NOT NULL,
	"lang" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sessions" (
	"token_hash" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	"ip" text NOT NULL,
	"user_agent" text NOT NULL,
	"auth_method" text NOT NULL,
	"auth_mfa" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."api_keys" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"key_hash" text NOT NULL,
	"prefix" text NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text,
	"user_id" text,
	"scope" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."locations" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"timezone" text NOT NULL,
	"email" text,
	"phone" text,
	"address" text,
	"website" text,
	"logo_url" text,
	"settings" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webhooks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"url" text NOT NULL,
	"events" text NOT NULL,
	"secret" text NOT NULL,
	"active" bigint NOT NULL,
	"last_status" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contacts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"first_name" text DEFAULT '' NOT NULL,
	"last_name" text DEFAULT '' NOT NULL,
	"email" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"company" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"postal_code" text DEFAULT '' NOT NULL,
	"country" text DEFAULT '' NOT NULL,
	"website" text DEFAULT '' NOT NULL,
	"date_of_birth" text,
	"source" text DEFAULT '' NOT NULL,
	"tags" text DEFAULT '[]' NOT NULL,
	"custom" text DEFAULT '{}' NOT NULL,
	"dnd" bigint DEFAULT 0 NOT NULL,
	"assigned_to" text,
	"external_id" text,
	"last_activity_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tag_categories" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"color" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."tags" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" text NOT NULL,
	"color" text NOT NULL,
	"category_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."custom_fields" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"options" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"group_key" text NOT NULL,
	"description" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."notes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"body" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL,
	"title" text NOT NULL,
	"color" text NOT NULL,
	"pinned" bigint NOT NULL,
	"updated_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_statuses" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"color" text NOT NULL,
	"position" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."activities" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"type" text NOT NULL,
	"summary" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."smart_lists" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"filter" text NOT NULL,
	"created_at" text NOT NULL,
	"columns" text NOT NULL,
	"sort" text NOT NULL,
	"sort_dir" text NOT NULL,
	"visibility" text NOT NULL,
	"owner_id" text,
	"updated_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pipelines" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"stages" text NOT NULL,
	"external_id" text,
	"created_at" text NOT NULL,
	"lost_reasons" text,
	"position" bigint
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."opportunities" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"pipeline_id" text NOT NULL,
	"stage_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"name" text NOT NULL,
	"value" bigint NOT NULL,
	"status" text NOT NULL,
	"assigned_to" text,
	"source" text NOT NULL,
	"external_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"stage_changed_at" text,
	"expected_close_date" text,
	"lost_reason" text NOT NULL,
	"currency" text NOT NULL,
	"closed_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."calendars" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"duration" bigint NOT NULL,
	"interval" bigint NOT NULL,
	"buffer" bigint NOT NULL,
	"min_notice" bigint NOT NULL,
	"max_days" bigint NOT NULL,
	"availability" text NOT NULL,
	"timezone" text NOT NULL,
	"color" text NOT NULL,
	"active" bigint NOT NULL,
	"settings" text NOT NULL,
	"external_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."appointment_series" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"calendar_id" text NOT NULL,
	"contact_id" text,
	"title" text NOT NULL,
	"notes" text NOT NULL,
	"rule" text NOT NULL,
	"rrule" text NOT NULL,
	"timezone" text NOT NULL,
	"start_date" text NOT NULL,
	"start_time" text NOT NULL,
	"duration" bigint NOT NULL,
	"assignee_id" text,
	"host_ids" text,
	"blocked" bigint NOT NULL,
	"status" text NOT NULL,
	"generated_until" text,
	"parent_id" text,
	"created_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."appointments" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"calendar_id" text NOT NULL,
	"contact_id" text,
	"title" text NOT NULL,
	"start_at" text NOT NULL,
	"end_at" text NOT NULL,
	"status" text NOT NULL,
	"notes" text NOT NULL,
	"source" text NOT NULL,
	"manage_token" text NOT NULL,
	"reminder_sent" bigint NOT NULL,
	"external_id" text,
	"created_at" text NOT NULL,
	"reminders_sent" text NOT NULL,
	"assignee_id" text,
	"host_ids" text,
	"meeting_url" text,
	"meeting_state" text NOT NULL,
	"video_ref" text,
	"answers" text,
	"payment" text,
	"cancel_reason" text NOT NULL,
	"series_id" text,
	"recurrence" text,
	"occurrence_date" text,
	"series_exception" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."form_captcha" (
	"location_id" text PRIMARY KEY NOT NULL,
	"site_key" text NOT NULL,
	"secret_sealed" text NOT NULL,
	"hint" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."funnels" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"kind" text NOT NULL,
	"domain" text,
	"settings" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."messages" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"channel" text NOT NULL,
	"direction" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"source" text NOT NULL,
	"provider_id" text,
	"user_id" text,
	"created_at" text NOT NULL,
	"opened_at" text,
	"open_count" bigint NOT NULL,
	"clicked_at" text,
	"click_count" bigint NOT NULL,
	"machine_open_count" bigint NOT NULL,
	"machine_click_count" bigint NOT NULL,
	"external_id" text,
	"meta_media" text,
	"channel_media" text,
	"purpose" text NOT NULL,
	"consent_basis" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbox_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."workflow_folders" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"parent_id" text,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."workflows" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"status" text NOT NULL,
	"trigger" text NOT NULL,
	"steps" text NOT NULL,
	"settings" text NOT NULL,
	"webhook_key" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"folder_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."campaigns" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"channel" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"is_html" bigint NOT NULL,
	"filter" text NOT NULL,
	"status" text NOT NULL,
	"scheduled_at" text,
	"started_at" text,
	"sent_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"design" text,
	"body_text" text NOT NULL,
	"speed_per_hour" bigint,
	"throttle_at" text,
	"throttle_sent" bigint NOT NULL,
	"ab" text,
	"resend" text,
	"send_mode" text NOT NULL,
	"sender_name" text NOT NULL,
	"wa_template" text,
	"parent_id" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."templates" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"channel" text NOT NULL,
	"subject" text NOT NULL,
	"body" text NOT NULL,
	"is_html" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"design" text,
	"body_text" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."products" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"price_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"tax_rate" double precision,
	"recurring" text,
	"payment_link" text,
	"active" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."review_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"token" text NOT NULL,
	"channel" text NOT NULL,
	"rating" bigint,
	"comment" text NOT NULL,
	"public" bigint NOT NULL,
	"created_at" text NOT NULL,
	"responded_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."trigger_links" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"url" text NOT NULL,
	"tags" text NOT NULL,
	"clicks" bigint NOT NULL,
	"unique_contacts" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."email_events" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"message_id" text NOT NULL,
	"contact_id" text,
	"link_id" text,
	"kind" text NOT NULL,
	"at" text NOT NULL,
	"method" text NOT NULL,
	"ua_class" text NOT NULL,
	"ua_hash" text NOT NULL,
	"ip_prefix" text NOT NULL,
	"classification" text NOT NULL,
	"reason" text NOT NULL,
	"applied" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."chat_visitors" (
	"token" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"page" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."a2ui_surfaces" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"message_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"kind" text NOT NULL,
	"spec" text NOT NULL,
	"data" text NOT NULL,
	"status" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."docs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text,
	"url" text NOT NULL,
	"title" text NOT NULL,
	"kind" text NOT NULL,
	"source" text NOT NULL,
	"session_url" text,
	"summary" text NOT NULL,
	"pinned" bigint NOT NULL,
	"updated_at" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"purpose" text NOT NULL,
	"model" text NOT NULL,
	"status" text NOT NULL,
	"input_tokens" bigint NOT NULL,
	"output_tokens" bigint NOT NULL,
	"cache_read_tokens" bigint NOT NULL,
	"cache_write_tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"ms" bigint NOT NULL,
	"contact_id" text,
	"conversation_id" text,
	"user_id" text,
	"error" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_subscriptions" (
	"id" text PRIMARY KEY NOT NULL,
	"user_id" text NOT NULL,
	"endpoint" text NOT NULL,
	"p256dh" text NOT NULL,
	"auth" text NOT NULL,
	"user_agent" text NOT NULL,
	"created_at" text NOT NULL,
	"last_ok_at" text,
	"last_error" text NOT NULL,
	"fails" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_ai_sessions" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"call_id" text NOT NULL,
	"call_sid" text NOT NULL,
	"contact_id" text,
	"from_number" text NOT NULL,
	"stage" text NOT NULL,
	"status" text NOT NULL,
	"turns" bigint NOT NULL,
	"silences" bigint NOT NULL,
	"errors" bigint NOT NULL,
	"ai_calls" bigint NOT NULL,
	"transcript" text NOT NULL,
	"actions" text NOT NULL,
	"outcomes" text NOT NULL,
	"outcome" text NOT NULL,
	"end_reason" text NOT NULL,
	"summary" text NOT NULL,
	"next_step" text NOT NULL,
	"message" text NOT NULL,
	"appointment_id" text,
	"task_id" text,
	"opportunity_id" text,
	"transfer_status" text NOT NULL,
	"error" text NOT NULL,
	"started_at" text NOT NULL,
	"last_at" text NOT NULL,
	"ended_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."google_places" (
	"location_id" text PRIMARY KEY NOT NULL,
	"api_key" text,
	"place_id" text NOT NULL,
	"place_name" text NOT NULL,
	"place_address" text NOT NULL,
	"maps_url" text,
	"rating" double precision,
	"total" bigint,
	"connected_at" text,
	"last_sync_at" text,
	"last_error" text,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."blog_posts" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"funnel_id" text NOT NULL,
	"title" text NOT NULL,
	"slug" text NOT NULL,
	"excerpt" text NOT NULL,
	"cover_image" text NOT NULL,
	"content" text NOT NULL,
	"author" text NOT NULL,
	"tags" text NOT NULL,
	"status" text NOT NULL,
	"publish_at" text,
	"published_at" text,
	"seo" text NOT NULL,
	"views" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_lessons" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"course_id" text NOT NULL,
	"module_id" text NOT NULL,
	"title" text NOT NULL,
	"position" bigint NOT NULL,
	"video_url" text NOT NULL,
	"body" text NOT NULL,
	"downloads" text NOT NULL,
	"duration_min" bigint NOT NULL,
	"drip_days" bigint NOT NULL,
	"published" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"video_id" text,
	"chapters" text NOT NULL,
	"complete_percent" bigint NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ab_variants" (
	"id" text PRIMARY KEY NOT NULL,
	"test_id" text NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"name" text NOT NULL,
	"weight" bigint NOT NULL,
	"is_control" bigint NOT NULL,
	"blocks" text NOT NULL,
	"seo" text NOT NULL,
	"archived" bigint NOT NULL,
	"views" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."buy_offers" (
	"product_id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"bump_product_id" text,
	"bump_title" text NOT NULL,
	"bump_text" text NOT NULL,
	"upsell_product_id" text,
	"upsell_title" text NOT NULL,
	"upsell_text" text NOT NULL,
	"stripe_promo" bigint NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_subscriptions" (
	"location_id" text PRIMARY KEY NOT NULL,
	"plan_id" text NOT NULL,
	"interval" text NOT NULL,
	"status" text NOT NULL,
	"billing" text NOT NULL,
	"stripe_customer" text NOT NULL,
	"stripe_subscription" text NOT NULL,
	"stripe_item" text NOT NULL,
	"current_period_end" text,
	"trial_end" text,
	"cancel_at_period_end" bigint NOT NULL,
	"past_due_since" text,
	"grace_until" text,
	"paused_at" text,
	"canceled_at" text,
	"email" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_connections" (
	"id" text PRIMARY KEY NOT NULL,
	"provider" text NOT NULL,
	"purpose" text NOT NULL,
	"user_id" text,
	"location_id" text,
	"account_email" text NOT NULL,
	"account_name" text NOT NULL,
	"scopes" text NOT NULL,
	"access_token" text,
	"refresh_token" text,
	"expires_at" text,
	"status" text NOT NULL,
	"last_error" text,
	"settings" text NOT NULL,
	"state" text NOT NULL,
	"last_sync_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."todoist_projects" (
	"location_id" text PRIMARY KEY NOT NULL,
	"mode" text NOT NULL,
	"project_id" text,
	"project_name" text NOT NULL,
	"updated_at" text NOT NULL,
	"section_mode" text,
	"section_id" text,
	"section_name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_groups" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"cover_image" text NOT NULL,
	"status" text NOT NULL,
	"position" bigint NOT NULL,
	"access" text NOT NULL,
	"settings" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_channels" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"emoji" text NOT NULL,
	"admin_only" bigint NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_programs" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"active" bigint NOT NULL,
	"commission_type" text NOT NULL,
	"commission_value" double precision NOT NULL,
	"attribution" text NOT NULL,
	"cookie_days" bigint NOT NULL,
	"recurring" bigint NOT NULL,
	"payout_threshold_cents" bigint NOT NULL,
	"hold_days" bigint NOT NULL,
	"landing_url" text NOT NULL,
	"public_signup" bigint NOT NULL,
	"auto_approve" bigint NOT NULL,
	"terms" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."record_notes" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"object_key" text NOT NULL,
	"record_id" text NOT NULL,
	"body" text NOT NULL,
	"user_id" text,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companies" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"domain" text DEFAULT '' NOT NULL,
	"industry" text DEFAULT '' NOT NULL,
	"size" text DEFAULT '' NOT NULL,
	"phone" text DEFAULT '' NOT NULL,
	"website" text DEFAULT '' NOT NULL,
	"address" text DEFAULT '' NOT NULL,
	"postal_code" text DEFAULT '' NOT NULL,
	"city" text DEFAULT '' NOT NULL,
	"country" text DEFAULT '' NOT NULL,
	"owner_id" text,
	"lifecycle_stage" text DEFAULT '' NOT NULL,
	"description" text DEFAULT '' NOT NULL,
	"custom" text DEFAULT '{}' NOT NULL,
	"source" text DEFAULT '' NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"external_source" text DEFAULT '' NOT NULL,
	"external_id" text DEFAULT '' NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_relay_devices" (
	"handle" text PRIMARY KEY NOT NULL,
	"instance_id" text NOT NULL,
	"provider" text NOT NULL,
	"token_hash" text NOT NULL,
	"token" text NOT NULL,
	"created_at" text NOT NULL,
	"last_ok_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."rest_hooks" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"event" text NOT NULL,
	"target_url" text NOT NULL,
	"filters" text NOT NULL,
	"secret" text NOT NULL,
	"source" text NOT NULL,
	"label" text NOT NULL,
	"status" text NOT NULL,
	"gone_count" bigint NOT NULL,
	"fail_streak" bigint NOT NULL,
	"disabled_reason" text,
	"created_via" text,
	"last_delivery_at" text,
	"last_status" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hubspot_connections" (
	"location_id" text PRIMARY KEY NOT NULL,
	"token_sealed" text NOT NULL,
	"token_hint" text NOT NULL,
	"portal_id" text,
	"ui_domain" text,
	"time_zone" text,
	"currency" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_oauth_clients" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"redirect_uris" text NOT NULL,
	"grant_types" text NOT NULL,
	"auth_method" text NOT NULL,
	"secret_hash" text,
	"client_uri" text,
	"scope" text,
	"created_ip" text NOT NULL,
	"created_at" text NOT NULL,
	"last_used_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_oauth_requests" (
	"id" text PRIMARY KEY NOT NULL,
	"client_id" text NOT NULL,
	"redirect_uri" text NOT NULL,
	"redirect_given" bigint NOT NULL,
	"state" text,
	"code_challenge" text NOT NULL,
	"access" text NOT NULL,
	"resource" text,
	"issuer" text NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sso_providers" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"preset" text NOT NULL,
	"location_id" text,
	"issuer" text NOT NULL,
	"client_id" text NOT NULL,
	"client_secret" text,
	"scopes" text NOT NULL,
	"config" text NOT NULL,
	"enabled" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."composio_settings" (
	"location_id" text PRIMARY KEY NOT NULL,
	"api_key" text,
	"key_hint" text NOT NULL,
	"webhook" text NOT NULL,
	"allow" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agent_conversations" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"agent_id" text,
	"connection" text NOT NULL,
	"title" text NOT NULL,
	"source" text NOT NULL,
	"messages" text NOT NULL,
	"state" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"ui" text NOT NULL,
	"input_tokens" bigint NOT NULL,
	"output_tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugins" (
	"id" text PRIMARY KEY NOT NULL,
	"slug" text NOT NULL,
	"name" text NOT NULL,
	"icon" text NOT NULL,
	"description" text NOT NULL,
	"category" text NOT NULL,
	"owner_location_id" text,
	"owner_user_id" text,
	"origin" text NOT NULL,
	"scope" text NOT NULL,
	"status" text NOT NULL,
	"active_version_id" text,
	"market_version_id" text,
	"wish_id" text,
	"killed_at" text,
	"killed_reason" text NOT NULL,
	"run_as" text,
	"core_status" text NOT NULL,
	"core_version" text NOT NULL,
	"published_at" text,
	"published_by" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."werkstatt_builds" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text,
	"user_name" text NOT NULL,
	"kind" text NOT NULL,
	"wish_id" text,
	"plugin_id" text,
	"text" text NOT NULL,
	"title" text NOT NULL,
	"stage" bigint NOT NULL,
	"status" text NOT NULL,
	"plan" text NOT NULL,
	"created" text NOT NULL,
	"log" text NOT NULL,
	"est_cost_micros" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	"tokens_in" bigint NOT NULL,
	"tokens_out" bigint NOT NULL,
	"ai_calls" bigint NOT NULL,
	"error" text NOT NULL,
	"consent" text NOT NULL,
	"approval_by" text,
	"approval_at" text,
	"approval_note" text NOT NULL,
	"version_id" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"finished_at" text,
	"progress" text NOT NULL,
	"ai" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mcp_calls" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text,
	"server_id" text NOT NULL,
	"tool" text NOT NULL,
	"source" text NOT NULL,
	"ok" bigint NOT NULL,
	"error" text NOT NULL,
	"ms" bigint NOT NULL,
	"chars" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_split" (
	"id" text PRIMARY KEY NOT NULL,
	"workflow_id" text NOT NULL,
	"step_id" text NOT NULL,
	"run_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"variant" bigint NOT NULL,
	"name" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_custom_fields" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"project_id" text,
	"key" text NOT NULL,
	"label" text NOT NULL,
	"type" text NOT NULL,
	"options" text NOT NULL,
	"position" bigint NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sales_teams" (
	"id" text PRIMARY KEY NOT NULL,
	"location_id" text NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_tenants" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"slug" text NOT NULL,
	"email" text NOT NULL,
	"location_id" text NOT NULL,
	"owner_user_id" text,
	"coupon" text NOT NULL,
	"comped" bigint NOT NULL,
	"comp_until" text,
	"support_until" text,
	"read_only_since" text,
	"schedule_notified_at" text,
	"deletion_at" text,
	"deletion_reason" text NOT NULL,
	"cancel_reason" text NOT NULL,
	"cancel_comment" text NOT NULL,
	"trial_started_at" text,
	"converted_at" text,
	"notes" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"deleted_at" text
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_locations" (
	"location_id" text PRIMARY KEY NOT NULL,
	"tenant_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."status_updates" (
	"id" text PRIMARY KEY NOT NULL,
	"incident_id" text NOT NULL,
	"status" text NOT NULL,
	"body" text NOT NULL,
	"at" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mk_segment_members" (
	"segment_id" text NOT NULL,
	"contact_id" text NOT NULL,
	CONSTRAINT "mk_segment_members_pkey" PRIMARY KEY("segment_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."agency_banner_dismissals" (
	"banner_id" text NOT NULL,
	"user_id" text NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "agency_banner_dismissals_pkey" PRIMARY KEY("banner_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_dm_reads" (
	"thread_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"last_read_at" text NOT NULL,
	CONSTRAINT "community_dm_reads_pkey" PRIMARY KEY("thread_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_reads" (
	"post_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"read_at" text NOT NULL,
	CONSTRAINT "community_reads_pkey" PRIMARY KEY("post_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_presence" (
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"last_seen_at" text NOT NULL,
	CONSTRAINT "community_presence_pkey" PRIMARY KEY("location_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_welcome" (
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"sent_at" text NOT NULL,
	CONSTRAINT "community_welcome_pkey" PRIMARY KEY("group_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_path_items" (
	"path_id" text NOT NULL,
	"course_id" text NOT NULL,
	"position" bigint NOT NULL,
	CONSTRAINT "course_path_items_pkey" PRIMARY KEY("path_id","course_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feedback_votes" (
	"feedback_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "feedback_votes_pkey" PRIMARY KEY("feedback_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbox_rr" (
	"location_id" text NOT NULL,
	"scope" text NOT NULL,
	"last_user_id" text,
	CONSTRAINT "inbox_rr_pkey" PRIMARY KEY("location_id","scope")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inbox_mention_seen" (
	"note_id" text NOT NULL,
	"user_id" text NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "inbox_mention_seen_pkey" PRIMARY KEY("note_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_calendar_links" (
	"connection_id" text NOT NULL,
	"calendar_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "oauth_calendar_links_pkey" PRIMARY KEY("connection_id","calendar_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_assignees" (
	"task_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "pm_assignees_pkey" PRIMARY KEY("task_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_watchers" (
	"task_id" text NOT NULL,
	"user_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "pm_watchers_pkey" PRIMARY KEY("task_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."push_task_seen" (
	"task_id" text NOT NULL,
	"kind" text NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "push_task_seen_pkey" PRIMARY KEY("task_id","kind")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_channels" (
	"integration_id" text NOT NULL,
	"location_id" text NOT NULL,
	"assigned_at" text NOT NULL,
	CONSTRAINT "social_channels_pkey" PRIMARY KEY("integration_id","location_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_dnd" (
	"contact_id" text NOT NULL,
	"channel" text NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "wfx_dnd_pkey" PRIMARY KEY("contact_id","channel")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_fired" (
	"kind" text NOT NULL,
	"key" text NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "wfx_fired_pkey" PRIMARY KEY("kind","key")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_follows" (
	"post_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "community_follows_pkey" PRIMARY KEY("post_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_active_days" (
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"day" text NOT NULL,
	CONSTRAINT "community_active_days_pkey" PRIMARY KEY("group_id","contact_id","day")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."canvas_members" (
	"board_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "canvas_members_pkey" PRIMARY KEY("board_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."channel_seen" (
	"location_id" text NOT NULL,
	"channel" text NOT NULL,
	"event_id" text NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "channel_seen_pkey" PRIMARY KEY("location_id","channel","event_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_mails" (
	"tenant_id" text NOT NULL,
	"kind" text NOT NULL,
	"ref" text NOT NULL,
	"sent_at" text NOT NULL,
	CONSTRAINT "cloud_mails_pkey" PRIMARY KEY("tenant_id","kind","ref")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_blocks" (
	"location_id" text NOT NULL,
	"blocker_id" text NOT NULL,
	"blocked_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "community_blocks_pkey" PRIMARY KEY("location_id","blocker_id","blocked_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_checklist" (
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"item_id" text NOT NULL,
	"done_at" text NOT NULL,
	CONSTRAINT "community_checklist_pkey" PRIMARY KEY("group_id","contact_id","item_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_poll_votes" (
	"poll_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"option_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "community_poll_votes_pkey" PRIMARY KEY("poll_id","contact_id","option_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."contact_dupe_ignores" (
	"location_id" text NOT NULL,
	"pair" text NOT NULL,
	"created_by" text,
	"created_at" text NOT NULL,
	CONSTRAINT "contact_dupe_ignores_pkey" PRIMARY KEY("location_id","pair")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_progress" (
	"enrollment_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"completed_at" text,
	"last_viewed_at" text,
	CONSTRAINT "course_progress_pkey" PRIMARY KEY("enrollment_id","lesson_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."date_trigger_fires" (
	"workflow_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"occurrence" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "date_trigger_fires_pkey" PRIMARY KEY("workflow_id","contact_id","occurrence")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."google_review_stats" (
	"location_id" text NOT NULL,
	"day" text NOT NULL,
	"rating" double precision NOT NULL,
	"total" bigint NOT NULL,
	CONSTRAINT "google_review_stats_pkey" PRIMARY KEY("location_id","day")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."inv_stock" (
	"location_id" text NOT NULL,
	"article_id" text NOT NULL,
	"place_id" text NOT NULL,
	"qty" double precision NOT NULL,
	CONSTRAINT "inv_stock_pkey" PRIMARY KEY("article_id","place_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nav_usage" (
	"user_id" text NOT NULL,
	"route" text NOT NULL,
	"day" text NOT NULL,
	"n" bigint NOT NULL,
	CONSTRAINT "nav_usage_pkey" PRIMARY KEY("user_id","route","day")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."phone_presence" (
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"available" bigint NOT NULL,
	"seen_at" text NOT NULL,
	CONSTRAINT "phone_presence_pkey" PRIMARY KEY("location_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."public_upload_alerts" (
	"location_id" text NOT NULL,
	"scope" text NOT NULL,
	"level" bigint NOT NULL,
	"at" text NOT NULL,
	CONSTRAINT "public_upload_alerts_pkey" PRIMARY KEY("location_id","scope","level")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_usage" (
	"location_id" text NOT NULL,
	"month" text NOT NULL,
	"metric" text NOT NULL,
	"count" bigint NOT NULL,
	CONSTRAINT "saas_usage_pkey" PRIMARY KEY("location_id","month","metric")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."stripe_events" (
	"location_id" text NOT NULL,
	"id" text NOT NULL,
	"type" text NOT NULL,
	"received_at" text NOT NULL,
	CONSTRAINT "stripe_events_pkey" PRIMARY KEY("location_id","id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_reactions" (
	"message_id" text NOT NULL,
	"user_id" text NOT NULL,
	"emoji" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "teamchat_reactions_pkey" PRIMARY KEY("message_id","user_id","emoji")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_user_prefs" (
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "voice_user_prefs_pkey" PRIMARY KEY("user_id","location_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_drip" (
	"workflow_id" text NOT NULL,
	"step_id" text NOT NULL,
	"slot_at" text NOT NULL,
	"used" bigint NOT NULL,
	CONSTRAINT "wfx_drip_pkey" PRIMARY KEY("workflow_id","step_id","slot_at")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wfx_rr" (
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"user_id" text NOT NULL,
	"current" bigint NOT NULL,
	CONSTRAINT "wfx_rr_pkey" PRIMARY KEY("location_id","key","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."wiki_favorites" (
	"user_id" text NOT NULL,
	"page_id" text NOT NULL,
	"location_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "wiki_favorites_pkey" PRIMARY KEY("user_id","page_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."invoice_counters" (
	"location_id" text NOT NULL,
	"range" text NOT NULL,
	"period" text NOT NULL,
	"last" bigint NOT NULL,
	CONSTRAINT "invoice_counters_pkey" PRIMARY KEY("location_id","range","period")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."attribution_visitors" (
	"location_id" text NOT NULL,
	"visitor_id" text NOT NULL,
	"contact_id" text,
	"created_at" text NOT NULL,
	"last_seen_at" text NOT NULL,
	CONSTRAINT "attribution_visitors_pkey" PRIMARY KEY("location_id","visitor_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."books_sync_contacts" (
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"contact_id" text NOT NULL,
	"remote_id" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "books_sync_contacts_pkey" PRIMARY KEY("location_id","provider","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_event_attendance" (
	"event_id" text NOT NULL,
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"joined_at" text NOT NULL,
	CONSTRAINT "community_event_attendance_pkey" PRIMARY KEY("event_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_likes" (
	"target_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"kind" text NOT NULL,
	"group_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "community_likes_pkey" PRIMARY KEY("target_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_leaderboard_archive" (
	"group_id" text NOT NULL,
	"location_id" text NOT NULL,
	"month" text NOT NULL,
	"rows" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "community_leaderboard_archive_pkey" PRIMARY KEY("group_id","month")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."feedback_links" (
	"feedback_id" text NOT NULL,
	"user_id" text NOT NULL,
	"location_id" text,
	"role" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "feedback_links_pkey" PRIMARY KEY("feedback_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."nps_sends" (
	"campaign_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"sent_at" text,
	CONSTRAINT "nps_sends_pkey" PRIMARY KEY("campaign_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pay_refs" (
	"provider" text NOT NULL,
	"ref" text NOT NULL,
	"session_id" text NOT NULL,
	"location_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "pay_refs_pkey" PRIMARY KEY("provider","ref")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pay_events" (
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"id" text NOT NULL,
	"type" text NOT NULL,
	"received_at" text NOT NULL,
	CONSTRAINT "pay_events_pkey" PRIMARY KEY("location_id","provider","id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_job_state" (
	"plugin_id" text NOT NULL,
	"location_id" text NOT NULL,
	"job_id" text NOT NULL,
	"last_run_at" text,
	"next_run_at" text NOT NULL,
	CONSTRAINT "plugin_job_state_pkey" PRIMARY KEY("plugin_id","location_id","job_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."plugin_storage" (
	"plugin_id" text NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"value" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "plugin_storage_pkey" PRIMARY KEY("plugin_id","location_id","key")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."record_props" (
	"location_id" text NOT NULL,
	"object_key" text NOT NULL,
	"record_id" text NOT NULL,
	"props" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "record_props_pkey" PRIMARY KEY("object_key","record_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."rest_hook_samples" (
	"location_id" text NOT NULL,
	"event" text NOT NULL,
	"event_id" text NOT NULL,
	"payload" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "rest_hook_samples_pkey" PRIMARY KEY("location_id","event","event_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."sales_team_members" (
	"team_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "sales_team_members_pkey" PRIMARY KEY("team_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."social_comment_authors" (
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"author_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "social_comment_authors_pkey" PRIMARY KEY("location_id","platform","author_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."slack_threads" (
	"location_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"slack_channel" text NOT NULL,
	"thread_ts" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "slack_threads_pkey" PRIMARY KEY("location_id","conversation_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ab_assignments" (
	"test_id" text NOT NULL,
	"visitor" text NOT NULL,
	"variant_id" text NOT NULL,
	"created_at" text NOT NULL,
	"converted_at" text,
	"contact_id" text,
	CONSTRAINT "ab_assignments_pkey" PRIMARY KEY("test_id","visitor")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."xr_layouts" (
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"subject_id" text NOT NULL,
	"location_id" text,
	"data" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "xr_layouts_pkey" PRIMARY KEY("user_id","kind","subject_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."affiliate_referrals" (
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"affiliate_id" text NOT NULL,
	"program_id" text NOT NULL,
	"touch_at" text,
	"created_at" text NOT NULL,
	CONSTRAINT "affiliate_referrals_pkey" PRIMARY KEY("location_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cloud_legal" (
	"doc" text NOT NULL,
	"version" bigint NOT NULL,
	"body" text NOT NULL,
	"hash" text NOT NULL,
	"created_at" text NOT NULL,
	"created_by" text NOT NULL,
	CONSTRAINT "cloud_legal_pkey" PRIMARY KEY("doc","version")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_roles" (
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"role" text NOT NULL,
	"granted_by" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "community_roles_pkey" PRIMARY KEY("group_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_prefs" (
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"data" text NOT NULL,
	"updated_at" text NOT NULL,
	"last_eval_at" text,
	"last_sig" text NOT NULL,
	CONSTRAINT "companion_prefs_pkey" PRIMARY KEY("user_id","location_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_growth_memory" (
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"sig" text NOT NULL,
	"title" text NOT NULL,
	"said_at" text NOT NULL,
	CONSTRAINT "companion_growth_memory_pkey" PRIMARY KEY("user_id","location_id","key")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hr_leave_years" (
	"employee_id" text NOT NULL,
	"location_id" text NOT NULL,
	"year" bigint NOT NULL,
	"carryover_days" double precision NOT NULL,
	"adjustment_days" double precision NOT NULL,
	"note" text NOT NULL,
	CONSTRAINT "hr_leave_years_pkey" PRIMARY KEY("employee_id","year")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."hubspot_ids" (
	"location_id" text NOT NULL,
	"object" text NOT NULL,
	"hubspot_id" text NOT NULL,
	"local_id" text NOT NULL,
	"extra" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "hubspot_ids_pkey" PRIMARY KEY("location_id","object","hubspot_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."igc_story_pending" (
	"location_id" text NOT NULL,
	"external_id" text NOT NULL,
	"story_id" text NOT NULL,
	"text" text NOT NULL,
	"from_id" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "igc_story_pending_pkey" PRIMARY KEY("location_id","external_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."record_access_rules" (
	"location_id" text NOT NULL,
	"subject_type" text NOT NULL,
	"subject_id" text NOT NULL,
	"levels" text NOT NULL,
	"hidden" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "record_access_rules_pkey" PRIMARY KEY("location_id","subject_type","subject_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_misses" (
	"funnel_id" text NOT NULL,
	"location_id" text NOT NULL,
	"path" text NOT NULL,
	"hits" bigint NOT NULL,
	"first_at" text NOT NULL,
	"last_at" text NOT NULL,
	CONSTRAINT "site_misses_pkey" PRIMARY KEY("funnel_id","path")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."team_availability" (
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"paused" bigint NOT NULL,
	"hours" text,
	"tz" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "team_availability_pkey" PRIMARY KEY("location_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamcal_members" (
	"calendar_id" text NOT NULL,
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"weight" bigint NOT NULL,
	"hours" text,
	"position" bigint NOT NULL,
	CONSTRAINT "teamcal_members_pkey" PRIMARY KEY("calendar_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."teamchat_members" (
	"channel_id" text NOT NULL,
	"user_id" text NOT NULL,
	"role" text NOT NULL,
	"notify" text NOT NULL,
	"last_read_at" text,
	"joined_at" text NOT NULL,
	CONSTRAINT "teamchat_members_pkey" PRIMARY KEY("channel_id","user_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."umzug_items" (
	"job_id" text NOT NULL,
	"kind" text NOT NULL,
	"local_id" text NOT NULL,
	"ext_id" text NOT NULL,
	"created" bigint NOT NULL,
	"before" text,
	CONSTRAINT "umzug_items_pkey" PRIMARY KEY("job_id","kind","local_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."voice_usage" (
	"location_id" text NOT NULL,
	"day" text NOT NULL,
	"kind" text NOT NULL,
	"calls" bigint NOT NULL,
	"units" bigint NOT NULL,
	"ms" bigint NOT NULL,
	CONSTRAINT "voice_usage_pkey" PRIMARY KEY("location_id","day","kind")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webinar_reminders" (
	"registration_id" text NOT NULL,
	"key" text NOT NULL,
	"channel" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"sent_at" text NOT NULL,
	CONSTRAINT "webinar_reminders_pkey" PRIMARY KEY("registration_id","key","channel")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."webinar_votes" (
	"registration_id" text NOT NULL,
	"poll_id" text NOT NULL,
	"webinar_id" text NOT NULL,
	"location_id" text NOT NULL,
	"choice" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "webinar_votes_pkey" PRIMARY KEY("registration_id","poll_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_connection_usage" (
	"connection_id" text NOT NULL,
	"location_id" text NOT NULL,
	"day" text NOT NULL,
	"calls" bigint NOT NULL,
	"input_tokens" bigint NOT NULL,
	"output_tokens" bigint NOT NULL,
	"cost_micros" bigint NOT NULL,
	CONSTRAINT "ai_connection_usage_pkey" PRIMARY KEY("connection_id","location_id","day")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ai_subscription_pending" (
	"user_id" text NOT NULL,
	"kind" text NOT NULL,
	"secret" text NOT NULL,
	"client_id" text NOT NULL,
	"attempts" bigint NOT NULL,
	"created_at" text NOT NULL,
	"expires_at" text NOT NULL,
	CONSTRAINT "ai_subscription_pending_pkey" PRIMARY KEY("user_id","kind")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_badge_awards" (
	"badge_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"group_id" text NOT NULL,
	"awarded_at" text NOT NULL,
	"awarded_by" text NOT NULL,
	"reason" text NOT NULL,
	CONSTRAINT "community_badge_awards_pkey" PRIMARY KEY("badge_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_push_prefs" (
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"dms" bigint NOT NULL,
	"mentions" bigint NOT NULL,
	"replies" bigint NOT NULL,
	"posts" bigint NOT NULL,
	"announcements" bigint NOT NULL,
	CONSTRAINT "community_push_prefs_pkey" PRIMARY KEY("location_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."connector_settings" (
	"location_id" text NOT NULL,
	"key" text NOT NULL,
	"data" text NOT NULL,
	"last_test_at" text,
	"last_result" text NOT NULL,
	"last_ok" bigint,
	"updated_at" text NOT NULL,
	CONSTRAINT "connector_settings_pkey" PRIMARY KEY("location_id","key")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_path_members" (
	"path_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"source" text NOT NULL,
	"source_ref" text NOT NULL,
	"enrolled_at" text NOT NULL,
	"completed_at" text,
	CONSTRAINT "course_path_members_pkey" PRIMARY KEY("path_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."meta_identities" (
	"location_id" text NOT NULL,
	"channel" text NOT NULL,
	"external_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"name" text NOT NULL,
	"created_at" text NOT NULL,
	"account_id" text NOT NULL,
	CONSTRAINT "meta_identities_pkey" PRIMARY KEY("location_id","channel","external_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pay_accounts" (
	"location_id" text NOT NULL,
	"provider" text NOT NULL,
	"secrets" text NOT NULL,
	"options" text NOT NULL,
	"hint" text NOT NULL,
	"checked_at" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "pay_accounts_pkey" PRIMARY KEY("location_id","provider")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."studio_versions" (
	"project_id" text NOT NULL,
	"location_id" text NOT NULL,
	"n" bigint NOT NULL,
	"label" text NOT NULL,
	"files" bigint NOT NULL,
	"bytes" bigint NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "studio_versions_pkey" PRIMARY KEY("project_id","n")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."campaign_recipients" (
	"campaign_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"message_id" text,
	"sent_at" text,
	"variant" text NOT NULL,
	"send_at" text,
	CONSTRAINT "campaign_recipients_pkey" PRIMARY KEY("campaign_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."companion_growth_runs" (
	"user_id" text NOT NULL,
	"location_id" text NOT NULL,
	"kind" text NOT NULL,
	"slot" text NOT NULL,
	"sig" text NOT NULL,
	"say" text NOT NULL,
	"checkin_id" text,
	"created_at" text NOT NULL,
	CONSTRAINT "companion_growth_runs_pkey" PRIMARY KEY("user_id","location_id","kind","slot")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."google_leads" (
	"lead_id" text NOT NULL,
	"location_id" text NOT NULL,
	"contact_id" text,
	"form_id" text NOT NULL,
	"campaign_id" text NOT NULL,
	"gclid" text NOT NULL,
	"is_test" bigint NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "google_leads_pkey" PRIMARY KEY("lead_id","location_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."pm_timesheets" (
	"location_id" text NOT NULL,
	"user_id" text NOT NULL,
	"week" text NOT NULL,
	"status" text NOT NULL,
	"submitted_at" text,
	"decided_by" text,
	"decided_at" text,
	"note" text NOT NULL,
	CONSTRAINT "pm_timesheets_pkey" PRIMARY KEY("location_id","user_id","week")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."umzug_ids" (
	"location_id" text NOT NULL,
	"ns" text NOT NULL,
	"kind" text NOT NULL,
	"ext_id" text NOT NULL,
	"local_id" text NOT NULL,
	"extra" text,
	"job_id" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "umzug_ids_pkey" PRIMARY KEY("location_id","ns","kind","ext_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."course_playback" (
	"enrollment_id" text NOT NULL,
	"lesson_id" text NOT NULL,
	"position_sec" double precision NOT NULL,
	"duration_sec" double precision NOT NULL,
	"furthest_sec" double precision NOT NULL,
	"watched_sec" double precision NOT NULL,
	"speed" double precision NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "course_playback_pkey" PRIMARY KEY("enrollment_id","lesson_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_accounts" (
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"config" text NOT NULL,
	"secrets" text NOT NULL,
	"enabled" bigint NOT NULL,
	"last_sync_at" text,
	"last_error" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "ads_accounts_pkey" PRIMARY KEY("location_id","platform")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."canvas_elements" (
	"board_id" text NOT NULL,
	"id" text NOT NULL,
	"data" text NOT NULL,
	"version" bigint NOT NULL,
	"seq" bigint NOT NULL,
	"z" double precision NOT NULL,
	"deleted" bigint NOT NULL,
	"updated_at" text NOT NULL,
	"updated_by" text NOT NULL,
	CONSTRAINT "canvas_elements_pkey" PRIMARY KEY("board_id","id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_challenge_members" (
	"challenge_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"joined_at" text NOT NULL,
	"completed_at" text,
	"checkins" bigint NOT NULL,
	"streak" bigint NOT NULL,
	"best_streak" bigint NOT NULL,
	"last_day" text NOT NULL,
	CONSTRAINT "community_challenge_members_pkey" PRIMARY KEY("challenge_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_members" (
	"group_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"joined_at" text NOT NULL,
	"last_seen_at" text,
	"level" bigint NOT NULL,
	"banned_at" text,
	"ban_reason" text NOT NULL,
	"banned_by" text NOT NULL,
	CONSTRAINT "community_members_pkey" PRIMARY KEY("group_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_profile_ext" (
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"headline" text NOT NULL,
	"city" text NOT NULL,
	"country" text NOT NULL,
	"links" text NOT NULL,
	"show_on_map" bigint NOT NULL,
	"show_online" bigint NOT NULL,
	"show_activity" bigint NOT NULL,
	CONSTRAINT "community_profile_ext_pkey" PRIMARY KEY("location_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."lead_scores" (
	"model_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"location_id" text NOT NULL,
	"score" bigint NOT NULL,
	"label" text NOT NULL,
	"breakdown" text NOT NULL,
	"last_engagement_at" text,
	"calculated_at" text NOT NULL,
	"changed_at" text,
	CONSTRAINT "lead_scores_pkey" PRIMARY KEY("model_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."saas_usage_reports" (
	"location_id" text NOT NULL,
	"month" text NOT NULL,
	"metric" text NOT NULL,
	"quantity" bigint NOT NULL,
	"amount_cents" bigint NOT NULL,
	"currency" text NOT NULL,
	"stripe_id" text NOT NULL,
	"error" text NOT NULL,
	"reported_at" text NOT NULL,
	CONSTRAINT "saas_usage_reports_pkey" PRIMARY KEY("location_id","month","metric")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."academy_progress" (
	"user_id" text NOT NULL,
	"tour_id" text NOT NULL,
	"step" bigint NOT NULL,
	"max_step" bigint NOT NULL,
	"total" bigint NOT NULL,
	"done" bigint NOT NULL,
	"started_at" text NOT NULL,
	"updated_at" text NOT NULL,
	"completed_at" text,
	CONSTRAINT "academy_progress_pkey" PRIMARY KEY("user_id","tour_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_remote" (
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"campaign_id" text NOT NULL,
	"name" text NOT NULL,
	"status" text NOT NULL,
	"raw_status" text NOT NULL,
	"objective" text NOT NULL,
	"budget_cents" bigint,
	"budget_type" text,
	"updated_at" text NOT NULL,
	CONSTRAINT "ads_remote_pkey" PRIMARY KEY("location_id","platform","campaign_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."channel_identities" (
	"location_id" text NOT NULL,
	"channel" text NOT NULL,
	"external_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"name" text NOT NULL,
	"handle" text NOT NULL,
	"chat_id" text NOT NULL,
	"data" text NOT NULL,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "channel_identities_pkey" PRIMARY KEY("location_id","channel","external_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."community_profiles" (
	"location_id" text NOT NULL,
	"contact_id" text NOT NULL,
	"handle" text NOT NULL,
	"display_name" text NOT NULL,
	"bio" text NOT NULL,
	"avatar_file_id" text,
	"digest" bigint NOT NULL,
	"last_digest_at" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "community_profiles_pkey" PRIMARY KEY("location_id","contact_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_daily" (
	"location_id" text NOT NULL,
	"platform" text NOT NULL,
	"campaign_id" text NOT NULL,
	"campaign_name" text NOT NULL,
	"date" text NOT NULL,
	"spend_cents" bigint NOT NULL,
	"impressions" bigint NOT NULL,
	"clicks" bigint NOT NULL,
	"leads" bigint NOT NULL,
	"currency" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "ads_daily_pkey" PRIMARY KEY("location_id","platform","campaign_id","date")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."channel_accounts" (
	"location_id" text NOT NULL,
	"channel" text NOT NULL,
	"config" text NOT NULL,
	"secrets" text NOT NULL,
	"info" text NOT NULL,
	"hook_key" text NOT NULL,
	"enabled" bigint NOT NULL,
	"last_webhook_at" text,
	"last_error" text,
	"created_at" text NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "channel_accounts_pkey" PRIMARY KEY("location_id","channel")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."ads_leads" (
	"location_id" text NOT NULL,
	"leadgen_id" text NOT NULL,
	"page_id" text NOT NULL,
	"form_id" text NOT NULL,
	"ad_id" text NOT NULL,
	"campaign_id" text NOT NULL,
	"campaign_name" text NOT NULL,
	"contact_id" text,
	"status" text NOT NULL,
	"error" text NOT NULL,
	"source" text NOT NULL,
	"created_at" text NOT NULL,
	CONSTRAINT "ads_leads_pkey" PRIMARY KEY("location_id","leadgen_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."site_hits" (
	"funnel_id" text NOT NULL,
	"location_id" text NOT NULL,
	"page_id" text NOT NULL,
	"visitor" text NOT NULL,
	"day" text NOT NULL,
	"views" bigint NOT NULL,
	"seconds" bigint NOT NULL,
	"scroll" bigint NOT NULL,
	"device" text NOT NULL,
	"source" text NOT NULL,
	"first_at" text NOT NULL,
	"last_at" text NOT NULL,
	CONSTRAINT "site_hits_pkey" PRIMARY KEY("page_id","visitor","day")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."oauth_event_map" (
	"connection_id" text NOT NULL,
	"appointment_id" text NOT NULL,
	"external_calendar_id" text NOT NULL,
	"external_event_id" text NOT NULL,
	"etag" text NOT NULL,
	"synced_hash" text NOT NULL,
	"ext_start" text,
	"ext_end" text,
	"ext_updated" text,
	"deleted" bigint NOT NULL,
	"attempts" bigint NOT NULL,
	"next_attempt_at" text,
	"last_error" text,
	"synced_at" text,
	CONSTRAINT "oauth_event_map_pkey" PRIMARY KEY("connection_id","appointment_id")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."cognee_state" (
	"location_id" text NOT NULL,
	"type" text NOT NULL,
	"dataset_id" text NOT NULL,
	"cursor" text NOT NULL,
	"dirty" bigint NOT NULL,
	"phase" text NOT NULL,
	"cognify_started_at" text,
	"last_sync_at" text,
	"last_full_at" text,
	"last_error" text NOT NULL,
	"last_error_at" text,
	"attempts" bigint NOT NULL,
	"next_attempt_at" text,
	"skipped" bigint NOT NULL,
	"updated_at" text NOT NULL,
	CONSTRAINT "cognee_state_pkey" PRIMARY KEY("location_id","type")
);
--> statement-breakpoint
CREATE TABLE "migration_full_01"."mailbox_messages" (
	"mailbox_id" text NOT NULL,
	"remote_id" text NOT NULL,
	"location_id" text NOT NULL,
	"message_id" text NOT NULL,
	"conversation_id" text NOT NULL,
	"thread_id" text NOT NULL,
	"internet_id" text NOT NULL,
	"refs" text NOT NULL,
	"folder" text NOT NULL,
	"folder_id" text NOT NULL,
	"labels" text NOT NULL,
	"unread" bigint NOT NULL,
	"starred" bigint NOT NULL,
	"draft_id" text NOT NULL,
	"attachments" text NOT NULL,
	"addrs" text NOT NULL,
	"synced_at" text NOT NULL,
	CONSTRAINT "mailbox_messages_pkey" PRIMARY KEY("mailbox_id","remote_id")
);
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_capi_log" ADD CONSTRAINT "fk_48e1e2f32bc54ee7747a655c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ADD CONSTRAINT "fk_8e48e29679bdb18bd1e1ba4b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ADD CONSTRAINT "fk_85073837da1f18e57c6571c2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leadforms" ADD CONSTRAINT "fk_743b466b11857848d2811531" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rule_log" ADD CONSTRAINT "fk_787de98799dfd0aa1a287881" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_settings" ADD CONSTRAINT "fk_7aab6763a0aec0c686eccb5d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_oauth_pending" ADD CONSTRAINT "fk_042e0f3d6080b73a922a30b0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_tests" ADD CONSTRAINT "fk_9ef45ade5ce8736dfa832a5b" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."funnel_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_tests" ADD CONSTRAINT "fk_da87f22e2c0091dc59afa4b8" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_tests" ADD CONSTRAINT "fk_fdc908e4f23e94135fb49949" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_state" ADD CONSTRAINT "fk_79c36ad6c4754c7fa189ecaf" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_accounts" ADD CONSTRAINT "fk_c644bb2a7eb93a2b05af9486" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_audit" ADD CONSTRAINT "fk_4cd2f6943e30b4ff83e7cede" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_imports" ADD CONSTRAINT "fk_6bb9c46e852832695728b57d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ADD CONSTRAINT "fk_b2a8e369c49722d3e06332a6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_lines" ADD CONSTRAINT "fk_8209ace1a28cfe336d89346c" FOREIGN KEY ("entry_id") REFERENCES "migration_full_01"."acc_entries"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_documents" ADD CONSTRAINT "fk_2f643ef50766ea6e4233b5e3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_entries" ADD CONSTRAINT "fk_665701f0758b82d5bf6ef04a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_periods" ADD CONSTRAINT "fk_50d4b87f884e7c68fdfd90df" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_settings" ADD CONSTRAINT "fk_b6a7eec6941b3eaf43bc4f5d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ADD CONSTRAINT "fk_4058896c1159e154dbed42f3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_activity" ADD CONSTRAINT "fk_1029ca263894435eb0f0ab03" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_campaigns" ADD CONSTRAINT "fk_5a219ca9b87e2316ae641c4f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ADD CONSTRAINT "fk_25ee227a37ef59c38ef9ca06" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_audiences" ADD CONSTRAINT "fk_4b08c3708107f1825ac7ec97" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ADD CONSTRAINT "fk_354e9cb8ce48ddddabfaf3dc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_payouts" ADD CONSTRAINT "fk_c734fc32bd0048da60ed46d6" FOREIGN KEY ("affiliate_id") REFERENCES "migration_full_01"."affiliates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_payouts" ADD CONSTRAINT "fk_a4d7bca0e3048dbbde880406" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_sessions" ADD CONSTRAINT "fk_d6a65e2bf6ac77f48d17c1bf" FOREIGN KEY ("affiliate_id") REFERENCES "migration_full_01"."affiliates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_login_tokens" ADD CONSTRAINT "fk_1aec52092a7e09f4978c7555" FOREIGN KEY ("affiliate_id") REFERENCES "migration_full_01"."affiliates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ADD CONSTRAINT "fk_73e3676e6d31bdf20fc4fbee" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ADD CONSTRAINT "fk_7b96b99a63e00bf967193234" FOREIGN KEY ("program_id") REFERENCES "migration_full_01"."affiliate_programs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ADD CONSTRAINT "fk_03d739d7b215c5862f73fe0b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ADD CONSTRAINT "fk_679f39868749a414e61aed36" FOREIGN KEY ("affiliate_id") REFERENCES "migration_full_01"."affiliates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ADD CONSTRAINT "fk_62ced4c948e0b8a69b35a9d0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_settings" ADD CONSTRAINT "fk_04fcd582c1f1022f7f44ff9e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ADD CONSTRAINT "fk_b607bfcf7b296613e997c029" FOREIGN KEY ("affiliate_id") REFERENCES "migration_full_01"."affiliates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ADD CONSTRAINT "fk_42fc4ac9ec48aaecc32fa9be" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_events" ADD CONSTRAINT "fk_7d40f0c8b3dc49988d4de633" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_ai_runs" ADD CONSTRAINT "fk_a50bb08ce8c19e00ae1acbef" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_files" ADD CONSTRAINT "fk_0a4d340e6da52036ebe93ebe" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_gpt_keys" ADD CONSTRAINT "fk_50f38548f5b4bcc4ae00e1e9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ADD CONSTRAINT "fk_dc6ec3ce72183c376cd77622" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ADD CONSTRAINT "fk_c1e273f10ce39413fe48e513" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_pending" ADD CONSTRAINT "fk_ecea44f6ddc4aff774ec7634" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ADD CONSTRAINT "fk_521fe5b74321c8165fc89bfb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_memory" ADD CONSTRAINT "fk_44e803554d66520f08171a6c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ADD CONSTRAINT "fk_5ce7d4f550d977eabdf8fd89" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_booking_settings" ADD CONSTRAINT "fk_81bce5725626a7fc10414a9d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ADD CONSTRAINT "fk_e95f6fe92632300ff1fbf297" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ADD CONSTRAINT "fk_f807535bff861911eb11d857" FOREIGN KEY ("conversation_id") REFERENCES "migration_full_01"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_location_settings" ADD CONSTRAINT "fk_ad24e7c758d8ae08e3a6894d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ADD CONSTRAINT "fk_be24d8db5e06ae442bf152ea" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ADD CONSTRAINT "fk_abac19bdd6a2594b9b7fc631" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."app_push_tokens" ADD CONSTRAINT "fk_3729c2555caf7bdeb8293b55" FOREIGN KEY ("device_id") REFERENCES "migration_full_01"."mobile_devices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_guests" ADD CONSTRAINT "fk_76bf45a673837d4b17ad5242" FOREIGN KEY ("appointment_id") REFERENCES "migration_full_01"."appointments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_guests" ADD CONSTRAINT "fk_cb859c07c6183653421e4cb9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_settings" ADD CONSTRAINT "fk_2281a7518d72548f6c094bd1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_provider_settings" ADD CONSTRAINT "fk_330516c48500a3744ca6e6dd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_checkins" ADD CONSTRAINT "fk_f35b38638ab627db1277526c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_checkins" ADD CONSTRAINT "fk_7eced9cce013453e19f04cf6" FOREIGN KEY ("appointment_id") REFERENCES "migration_full_01"."appointments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ADD CONSTRAINT "fk_7a4ada30308efb327957baab" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ADD CONSTRAINT "fk_0fe678004af07c5f0e4e2277" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_invoices" ADD CONSTRAINT "fk_d9355125d0b605b6cbf98a2c" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_invoices" ADD CONSTRAINT "fk_07d113895ce4e5db7dfb9489" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_invoices" ADD CONSTRAINT "fk_7c2c71761d6c85e24afb6a22" FOREIGN KEY ("appointment_id") REFERENCES "migration_full_01"."appointments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ADD CONSTRAINT "fk_0fb3e9456d095b2c5b8b85e2" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ADD CONSTRAINT "fk_5a759bb8397542289f034eb7" FOREIGN KEY ("enrollment_id") REFERENCES "migration_full_01"."course_enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ADD CONSTRAINT "fk_839590bbd122542c68c1cd45" FOREIGN KEY ("assignment_id") REFERENCES "migration_full_01"."assignments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ADD CONSTRAINT "fk_75273320cf57f1e7a2556de2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ADD CONSTRAINT "fk_cbda8d0d80c1ad1baa9c3e27" FOREIGN KEY ("lesson_id") REFERENCES "migration_full_01"."course_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ADD CONSTRAINT "fk_7c2fb4e9cb63f54e2aa702ba" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ADD CONSTRAINT "fk_8e382615aac2b5bdea3ed471" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."association_labels" ADD CONSTRAINT "fk_f07d1e8ae1f78a7b1cfeaf4d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."associations" ADD CONSTRAINT "fk_c8452b6ba195b8b60f2861b8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_checkouts" ADD CONSTRAINT "fk_ea8eb4aff431fd744df3472a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ADD CONSTRAINT "fk_97a8ca5c02e458bd0fe855ce" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_sync_pending" ADD CONSTRAINT "fk_1b8c5bed815c5b7d64e5c9b6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."billing_product_settings" ADD CONSTRAINT "fk_a0515e4e8af30d72e396a06f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."billing_product_settings" ADD CONSTRAINT "fk_af8a42444506324e458f495d" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connection_accounts" ADD CONSTRAINT "fk_85be8a65a7d8c56b81be65ca" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connection_accounts" ADD CONSTRAINT "fk_670d63ee06a07b23e3a65f65" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."bank_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connections" ADD CONSTRAINT "fk_f484ea90cbfe5719de9cab75" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ADD CONSTRAINT "fk_6110358dd4a3645436615265" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ADD CONSTRAINT "fk_3dcd5ae108cc0bed69c08840" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."auth_identities" ADD CONSTRAINT "fk_82e084bd79a484b987bf4788" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ADD CONSTRAINT "fk_a47e0e1ed74ef2e4d91ca866" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_prefs" ADD CONSTRAINT "fk_b0689d987ef41ef957ec16e2" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ADD CONSTRAINT "fk_c5e5a8cc82c57d67269929bf" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ADD CONSTRAINT "fk_4c3c59a73f024cadd717dbc2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ADD CONSTRAINT "fk_4494e9596260cdc9237fa622" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ADD CONSTRAINT "fk_c1cce0a7166eb6202141a1ba" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ADD CONSTRAINT "fk_41d9e999b4fe6df8710df041" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_log" ADD CONSTRAINT "fk_3cf8359195b3977589ba47c4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ADD CONSTRAINT "fk_2da6d40b49def5f9ac280a92" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ADD CONSTRAINT "fk_5e6280eb72d58e91bc3486ef" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ADD CONSTRAINT "fk_ab2d32d4ad13716097b5eab4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_coupons" ADD CONSTRAINT "fk_246fd4b4c60f8fafc8d5547f" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_coupons" ADD CONSTRAINT "fk_80fb62af5266a599d76d45c1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."calc_scenarios" ADD CONSTRAINT "fk_39961f7a55a8088f12a6e9f5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_audio" ADD CONSTRAINT "fk_aece6b8d125860b965a78c28" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_schedules" ADD CONSTRAINT "fk_672c97cd73a6a895e6215cdb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel_settings" ADD CONSTRAINT "fk_3ebbaf50facb9c3ac2772e4d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scorecards" ADD CONSTRAINT "fk_648a139dc5f86f1f68f8e1c9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ADD CONSTRAINT "fk_265c95db5d64388f7d6508ef" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ADD CONSTRAINT "fk_dc66889b14946538425aa43c" FOREIGN KEY ("call_id") REFERENCES "migration_full_01"."calls"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ADD CONSTRAINT "fk_3af4b754b7a9bd040c95ed6b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_recording_purges" ADD CONSTRAINT "fk_9d47db0dd80d37eac9c6492d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_upsells" ADD CONSTRAINT "fk_0982ed82a334e79730d8ad6e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_groups" ADD CONSTRAINT "fk_d3dcf2fd5e519645adc6a591" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_notes" ADD CONSTRAINT "fk_64eba4be5e7b55a6139e3c24" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_notes" ADD CONSTRAINT "fk_20550b6724be459af3caf589" FOREIGN KEY ("call_id") REFERENCES "migration_full_01"."calls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_notes" ADD CONSTRAINT "fk_5c75b0dae38108b6406edcd8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_transfers" ADD CONSTRAINT "fk_3db2eede6f0e70d65c37fd96" FOREIGN KEY ("call_id") REFERENCES "migration_full_01"."calls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_transfers" ADD CONSTRAINT "fk_40fc41eabee3e7561205c771" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_ids" ADD CONSTRAINT "fk_0085b695959735be19f56b83" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ADD CONSTRAINT "fk_05ebff0a58cde3e32c7078a5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_id_settings" ADD CONSTRAINT "fk_aebca09afd796b043f4724cd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ADD CONSTRAINT "fk_5cb3889edce90b532c31f325" FOREIGN KEY ("scorecard_id") REFERENCES "migration_full_01"."call_scorecards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ADD CONSTRAINT "fk_c332c2d68b3009f176cd935d" FOREIGN KEY ("intel_id") REFERENCES "migration_full_01"."call_intel"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ADD CONSTRAINT "fk_ce465662216fc3980476e67f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ADD CONSTRAINT "fk_e89fe1afe696f9f340499429" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ADD CONSTRAINT "fk_e5e2fbc8bd36be713fcfa7d1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scripts" ADD CONSTRAINT "fk_82e15936b53ae33c408a9a29" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_comments" ADD CONSTRAINT "fk_b286b6e6f4a2e228ac7b2f6d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_comments" ADD CONSTRAINT "fk_261f9bed78da44415ed59c4e" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."canvas_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ADD CONSTRAINT "fk_e52ee48747aca8fabdbfbac6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ADD CONSTRAINT "fk_9f01b70fbcae8bf813d2535e" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."canvas_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ADD CONSTRAINT "fk_0414051c5ccbf0547ad004db" FOREIGN KEY ("quiz_id") REFERENCES "migration_full_01"."quizzes"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ADD CONSTRAINT "fk_cb44c6cf7400146b76ff41f1" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ADD CONSTRAINT "fk_bdbe3b9ca2cb0102ed8c8881" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_shares" ADD CONSTRAINT "fk_99f0bb9e5ff4f4e55588a2f6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_shares" ADD CONSTRAINT "fk_f1cd4c1df048bc8aea7f82d7" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."canvas_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ADD CONSTRAINT "fk_a6f9a4086f5fcb922a9205e1" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ADD CONSTRAINT "fk_44c3fb98f49db78cdde9c5e3" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ADD CONSTRAINT "fk_76db5c6998bd9ee1b6ed4dfd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ADD CONSTRAINT "fk_63446faea0e78489b0dcdb49" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ADD CONSTRAINT "fk_249d2f7097000ac81a857138" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_hq_links" ADD CONSTRAINT "fk_cc4f3be7d6815222e0e06110" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_members" ADD CONSTRAINT "fk_1de887d8c6a424e362a7c946" FOREIGN KEY ("tenant_id") REFERENCES "migration_full_01"."cloud_tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_members" ADD CONSTRAINT "fk_63953c0794df82bda4d9878c" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ADD CONSTRAINT "fk_78a5974aa462b61b0a7e4cec" FOREIGN KEY ("tenant_id") REFERENCES "migration_full_01"."cloud_tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_settings" ADD CONSTRAINT "fk_3c98743223c7d63331c9de3a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_memories" ADD CONSTRAINT "fk_e3afdffe8fea8a431e090353" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_items" ADD CONSTRAINT "fk_8181fcb0841666aafa25fb46" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ADD CONSTRAINT "fk_033875180f09c3a944ff0f05" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ADD CONSTRAINT "fk_385f37668876e519abc5db67" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ADD CONSTRAINT "fk_b40502e55064de4f66494cc4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ADD CONSTRAINT "fk_260a5b5a10e52c57c038dc83" FOREIGN KEY ("badge_id") REFERENCES "migration_full_01"."community_badges"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ADD CONSTRAINT "fk_b8cfe3873a0d5720bd3c4d8d" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ADD CONSTRAINT "fk_8f6546dc0d17815b10a11ada" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcast_queue" ADD CONSTRAINT "fk_878af090c279324a5352cbda" FOREIGN KEY ("broadcast_id") REFERENCES "migration_full_01"."community_broadcasts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_checkins" ADD CONSTRAINT "fk_e126a7f0ae41db4a7da6d1a6" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_checkins" ADD CONSTRAINT "fk_2dc5e227e450cb9197064233" FOREIGN KEY ("challenge_id") REFERENCES "migration_full_01"."community_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_checkins" ADD CONSTRAINT "fk_98278b58652f98e495af3ec4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_tasks" ADD CONSTRAINT "fk_f6c04b4957214867e9344cbb" FOREIGN KEY ("challenge_id") REFERENCES "migration_full_01"."community_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ADD CONSTRAINT "fk_e20a99d048e5b9596b41093a" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ADD CONSTRAINT "fk_2bd5165a2a83c3e743556de2" FOREIGN KEY ("parent_id") REFERENCES "migration_full_01"."community_comments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ADD CONSTRAINT "fk_fb8ece25ddb0610617a2133b" FOREIGN KEY ("post_id") REFERENCES "migration_full_01"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ADD CONSTRAINT "fk_12d84570f1940052e3d3639b" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ADD CONSTRAINT "fk_71aebd61996dd18bc654862e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ADD CONSTRAINT "fk_30ab9391c430d8535da15478" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ADD CONSTRAINT "fk_dd0ccf966009df502ed4c2d9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_config" ADD CONSTRAINT "fk_5b15410be0f0023b822f158c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channel_rules" ADD CONSTRAINT "fk_406b5b41adf235f376589c29" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channel_rules" ADD CONSTRAINT "fk_6e12f457399977f941d09748" FOREIGN KEY ("channel_id") REFERENCES "migration_full_01"."community_channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_threads" ADD CONSTRAINT "fk_8b30162f916403617f151bfe" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ADD CONSTRAINT "fk_96fbe88c684daa1f6b7a5819" FOREIGN KEY ("reporter_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ADD CONSTRAINT "fk_d1e51ca7a6f429635732e704" FOREIGN KEY ("message_id") REFERENCES "migration_full_01"."community_dm_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ADD CONSTRAINT "fk_4dc4c1258a1cff168ef82546" FOREIGN KEY ("thread_id") REFERENCES "migration_full_01"."community_dm_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ADD CONSTRAINT "fk_1ca60056957f422f2dbd45e8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_ext" ADD CONSTRAINT "fk_1ff94758544af5571ae4788c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_ext" ADD CONSTRAINT "fk_d63f16f060767d98d03323ec" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_ext" ADD CONSTRAINT "fk_5ee3f5d7f31d9e76688113ed" FOREIGN KEY ("event_id") REFERENCES "migration_full_01"."community_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_messages" ADD CONSTRAINT "fk_702d50cab9d99d791e7dfd60" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_messages" ADD CONSTRAINT "fk_59e9e8a2d592949059124b12" FOREIGN KEY ("thread_id") REFERENCES "migration_full_01"."community_dm_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_files" ADD CONSTRAINT "fk_3593d027dfb2df0a38359efe" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ADD CONSTRAINT "fk_a5582eb3a4922bb657a31648" FOREIGN KEY ("tier_id") REFERENCES "migration_full_01"."community_tiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ADD CONSTRAINT "fk_97b3a4d889d399674eccf854" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ADD CONSTRAINT "fk_38c88ab8a5d45c2c768bd9a2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_ext" ADD CONSTRAINT "fk_f1ee810dc7189ee2b4641e66" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_ext" ADD CONSTRAINT "fk_e2e2903a149f8aa0fda49eb8" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_events" ADD CONSTRAINT "fk_c8b11aff52bf99d0de9a43d7" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_events" ADD CONSTRAINT "fk_03dcbc9f77edd26155cb1cc8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_points" ADD CONSTRAINT "fk_a3e75a54eefb8f96ef0dfc8b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_points" ADD CONSTRAINT "fk_5649e6e8ddab9ac178bb33ef" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_points" ADD CONSTRAINT "fk_e86c0d4b2bfdef3fafebfc4a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ADD CONSTRAINT "fk_f5fd74b5a902eb80b97fb78a" FOREIGN KEY ("tier_id") REFERENCES "migration_full_01"."community_tiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ADD CONSTRAINT "fk_4e6db48240553cf78d642d26" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ADD CONSTRAINT "fk_ad9ece4cf122370edfba8dc1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ADD CONSTRAINT "fk_1e3df61768f681b7bd67a06f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ADD CONSTRAINT "fk_ff848fb0e3eab98c34e0e49e" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ADD CONSTRAINT "fk_cc23f7853eddee1c1d59a287" FOREIGN KEY ("tier_id") REFERENCES "migration_full_01"."community_tiers"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ADD CONSTRAINT "fk_9ec3a7891965b0a4be5f2e18" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ADD CONSTRAINT "fk_b371210a54d66db2f6adfb00" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ADD CONSTRAINT "fk_b40b93e750f6badad1ce4b94" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_notifications" ADD CONSTRAINT "fk_8fad88d3bb779c82cbbfb79f" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_notifications" ADD CONSTRAINT "fk_b9917d789259c5fc4905baeb" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_notifications" ADD CONSTRAINT "fk_ea2f9844d84f31b9c8ebbf7b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ADD CONSTRAINT "fk_247909ca5077442d10e4a6e3" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ADD CONSTRAINT "fk_352788ecbad8faa8b4735c47" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_polls" ADD CONSTRAINT "fk_45126fa52507b14a29ff6829" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_polls" ADD CONSTRAINT "fk_00d01dc61ede5f1b4d77435f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_polls" ADD CONSTRAINT "fk_64dc3fc3982fca716b9a3501" FOREIGN KEY ("post_id") REFERENCES "migration_full_01"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ADD CONSTRAINT "fk_c89730deeacba82916ac4c56" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ADD CONSTRAINT "fk_d2e4183d3c75a1c327d0b101" FOREIGN KEY ("channel_id") REFERENCES "migration_full_01"."community_channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ADD CONSTRAINT "fk_7fd67eaf9c9ade0a681c24bc" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ADD CONSTRAINT "fk_2325e5ce450146fc7dae2f20" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ADD CONSTRAINT "fk_caa7e18c58093c32f4234f8c" FOREIGN KEY ("annual_product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ADD CONSTRAINT "fk_b992bf9c8ab5a29ec58c1ec2" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ADD CONSTRAINT "fk_0dad54298cf7313775e42026" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ADD CONSTRAINT "fk_22bd130f2a85ea9400d8fb62" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ADD CONSTRAINT "fk_81cc2da7b92495194514e699" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ADD CONSTRAINT "fk_046a2408d70512857508eaae" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ADD CONSTRAINT "fk_e05b2601a1ea5ea11e80862c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_post_ext" ADD CONSTRAINT "fk_de3d9d7807bcc1e856fc7215" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_post_ext" ADD CONSTRAINT "fk_32efe51020146e7dd65260ae" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_post_ext" ADD CONSTRAINT "fk_41671bbd3bb0f5e773a6440a" FOREIGN KEY ("post_id") REFERENCES "migration_full_01"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_defaults" ADD CONSTRAINT "fk_413412d9672435667ddd40d4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_events" ADD CONSTRAINT "fk_d30cc66731d0de3abb2dfac2" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_events" ADD CONSTRAINT "fk_fbb116442a58402ca7d8d1d4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ADD CONSTRAINT "fk_a5181294398e21ed3985f8f1" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ADD CONSTRAINT "fk_a09a877a7b8c53dab43ce760" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_videos" ADD CONSTRAINT "fk_4ba4b5c16647d7df426a68e8" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_videos" ADD CONSTRAINT "fk_faf992123a50ab7dbae10a1e" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_videos" ADD CONSTRAINT "fk_f02fcb251ab5e2a0903da791" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ADD CONSTRAINT "fk_2d1a52501570900b19498742" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ADD CONSTRAINT "fk_54613bfdd65760a089ab4ddc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ADD CONSTRAINT "fk_aaa253abd231ff334a5345f8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_calls" ADD CONSTRAINT "fk_3db34638ba7c3fde4b4cb0c9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_connections" ADD CONSTRAINT "fk_9944f4bcf5416ee50dc82abd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_texts" ADD CONSTRAINT "fk_e55a7a84c20f579522483d26" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_documents" ADD CONSTRAINT "fk_d128c989323f52064602189b" FOREIGN KEY ("note_id") REFERENCES "migration_full_01"."notes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_documents" ADD CONSTRAINT "fk_8d7499f0acb075b36b818c8b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_documents" ADD CONSTRAINT "fk_e0981c5f9f40b236a5d4259d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ADD CONSTRAINT "fk_ae1c564e7a5ae8c38059f18b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ADD CONSTRAINT "fk_eeac5af1a08419495c00234b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ADD CONSTRAINT "fk_058f9ad588db33c439607844" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ADD CONSTRAINT "fk_9274b6dfac0487e306ee572f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_document_blobs" ADD CONSTRAINT "fk_baf190c9cc3a623ae2cddfc9" FOREIGN KEY ("doc_id") REFERENCES "migration_full_01"."contact_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_sign_runs" ADD CONSTRAINT "fk_66f58e5f255851dc7cae44a0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_sign_runs" ADD CONSTRAINT "fk_821d5eb39ae628e2584e0636" FOREIGN KEY ("contract_id") REFERENCES "migration_full_01"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_followups" ADD CONSTRAINT "fk_0ceab5ef8e024cd32efd63db" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_followups" ADD CONSTRAINT "fk_fcb4cf59e75a71f7a8c0935d" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ADD CONSTRAINT "fk_2baa01ad95c00fde14b01620" FOREIGN KEY ("assignee_id") REFERENCES "migration_full_01"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ADD CONSTRAINT "fk_cb18bbc9ecb3c5f5b52ccab1" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ADD CONSTRAINT "fk_0f24899ead098b5ba94b0965" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_signers" ADD CONSTRAINT "fk_bc60451492e5c0c9d63a55aa" FOREIGN KEY ("contract_id") REFERENCES "migration_full_01"."contracts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_signers" ADD CONSTRAINT "fk_adba90546690ec2b4c1db9d8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."coupon_issues" ADD CONSTRAINT "fk_a81e3c4a9c91f556f632b868" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."coupon_issues" ADD CONSTRAINT "fk_e69b144f717034a1d76eadf4" FOREIGN KEY ("coupon_id") REFERENCES "migration_full_01"."buy_coupons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."coupon_issues" ADD CONSTRAINT "fk_f4f5f8f9de4af69bb2e92f87" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_captions" ADD CONSTRAINT "fk_9c62bb6523b62024643ee870" FOREIGN KEY ("video_id") REFERENCES "migration_full_01"."course_videos"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_captions" ADD CONSTRAINT "fk_6e64cbdd45a65a5142b1bdc3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contracts" ADD CONSTRAINT "fk_3820cb43b1309f014fba5056" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contracts" ADD CONSTRAINT "fk_b2708dbd05b24d5dda1c87ec" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_push_subs" ADD CONSTRAINT "fk_9b1962f4831ecf31e50ee7ea" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_push_subs" ADD CONSTRAINT "fk_17a8f1f38a1e3795d7b807f0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_modules" ADD CONSTRAINT "fk_61cbc7baae7a8b5290424b2e" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_modules" ADD CONSTRAINT "fk_3d68a9d90101349b01a53946" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ADD CONSTRAINT "fk_7f9e373366e8cc8446c18786" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_comments" ADD CONSTRAINT "fk_31011516555b95cc0a6e3cd9" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_comments" ADD CONSTRAINT "fk_14a6fdd1a451291df52b65c6" FOREIGN KEY ("lesson_id") REFERENCES "migration_full_01"."course_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_comments" ADD CONSTRAINT "fk_5285a1bb219c67f01e29bd55" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_comments" ADD CONSTRAINT "fk_4e9d899d930f321a37cdea24" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_enrollments" ADD CONSTRAINT "fk_4c86433a01c929d32f94aefd" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_enrollments" ADD CONSTRAINT "fk_4640f25508b11cbd24f8ad17" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_enrollments" ADD CONSTRAINT "fk_7195c1aabc7be078f60dd485" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_cohorts" ADD CONSTRAINT "fk_9794639c80c168aee8607ee5" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_cohorts" ADD CONSTRAINT "fk_0674722a24af1f528b1b4eb2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_portals" ADD CONSTRAINT "fk_abb1ce8aa38a5574c39cdedb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ADD CONSTRAINT "fk_a0e7efc8b44c16eefa6a04ab" FOREIGN KEY ("deal_id") REFERENCES "migration_full_01"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ADD CONSTRAINT "fk_60c4bb7e33d0fdd2b02ed97c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ADD CONSTRAINT "fk_aefb5c1cd6358820f0b4eed7" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ADD CONSTRAINT "fk_4b524df94c64ff8a8b425d43" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ADD CONSTRAINT "fk_92d414b413ce4f75ccb825f7" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ADD CONSTRAINT "fk_3189dbe3d7792e12911be0e4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_value_form_targets" ADD CONSTRAINT "fk_ada4672ea513ad28e46e6a91" FOREIGN KEY ("form_id") REFERENCES "migration_full_01"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_value_form_targets" ADD CONSTRAINT "fk_eee6705c718ca7e317e20de9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."date_trigger_seen" ADD CONSTRAINT "fk_fc04f76e891d2237f504cc1d" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ADD CONSTRAINT "fk_64036d15c0c24aeeb63842ea" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ADD CONSTRAINT "fk_946715e2cdaaf9c4496f3547" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ADD CONSTRAINT "fk_83cf96f6bfeb37ddc56b8d9d" FOREIGN KEY ("deal_id") REFERENCES "migration_full_01"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ADD CONSTRAINT "fk_25bd2cb5e00a16fec6e9f15d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_values" ADD CONSTRAINT "fk_47280829e63cb063cb15199c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ADD CONSTRAINT "fk_b9008002ee57e69711a829d9" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ADD CONSTRAINT "fk_dab12fadb78216ae336e0bc4" FOREIGN KEY ("deal_id") REFERENCES "migration_full_01"."opportunities"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ADD CONSTRAINT "fk_cf9e3c6824d92bc37572d654" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_smart_tags" ADD CONSTRAINT "fk_cc1a1338d0293469f108b32b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ADD CONSTRAINT "fk_d47e4052192d463e4caf47a5" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ADD CONSTRAINT "fk_522f9a221ea3f171ab87ff58" FOREIGN KEY ("list_id") REFERENCES "migration_full_01"."dialer_lists"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ADD CONSTRAINT "fk_e46cb530f6117392bf29176e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ADD CONSTRAINT "fk_a86684081045dea0d8c64a1e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ADD CONSTRAINT "fk_c845f37c26a4b45ae8b3ff61" FOREIGN KEY ("pool_id") REFERENCES "migration_full_01"."dni_pools"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ADD CONSTRAINT "fk_ffece193dec5877a1fa155ec" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_settings" ADD CONSTRAINT "fk_2d799a916d67bfd42a02e7fd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ADD CONSTRAINT "fk_0aef9f41a1b2c28777a3c410" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_events" ADD CONSTRAINT "fk_e48bb23a7b9151dc82af8f6a" FOREIGN KEY ("case_id") REFERENCES "migration_full_01"."dunning_cases"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ADD CONSTRAINT "fk_f899ea4e44af1c4257aa0c8b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ADD CONSTRAINT "fk_60f2cca0b8e42d3c6d695ae5" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ADD CONSTRAINT "fk_636aa9fb215ebb3c3021c4c4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_holds" ADD CONSTRAINT "fk_6ad703f11512d10666052a05" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_holds" ADD CONSTRAINT "fk_da8775dff78ac7ccc68e1c5c" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ADD CONSTRAINT "fk_019424729ad8aeac0c633d34" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ADD CONSTRAINT "fk_c336bf49d37b6594aa40e4a6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."external_busy" ADD CONSTRAINT "fk_9ee13a125b7314137bf87188" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ADD CONSTRAINT "fk_7f4fdd4d51fe79278315e886" FOREIGN KEY ("origin_location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ADD CONSTRAINT "fk_ecf193c73ab304b840b3982f" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ADD CONSTRAINT "fk_723161a422b94cc10cfb0e7a" FOREIGN KEY ("support_location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ADD CONSTRAINT "fk_f3d9535ff6263e80c4282097" FOREIGN KEY ("ticket_id") REFERENCES "migration_full_01"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_sections" ADD CONSTRAINT "fk_3670420007312a754a633e98" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_settings" ADD CONSTRAINT "fk_2607c833f5613fcf9a4d423b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_files" ADD CONSTRAINT "fk_00aaf660527482ed7beb8a28" FOREIGN KEY ("feedback_id") REFERENCES "migration_full_01"."feedback_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_prefs" ADD CONSTRAINT "fk_6d76f694a16ea5d8242babf2" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."field_changes" ADD CONSTRAINT "fk_c6f79603d2b96cf13a8341ff" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."field_changes" ADD CONSTRAINT "fk_7ae5b13735b8314dd1afa914" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_notifications" ADD CONSTRAINT "fk_b5bb260f111100d179675b9a" FOREIGN KEY ("feedback_id") REFERENCES "migration_full_01"."feedback_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_notifications" ADD CONSTRAINT "fk_b40254524403de88e6d86d52" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_drafts" ADD CONSTRAINT "fk_565c0fb5087264c6814ddbc4" FOREIGN KEY ("form_id") REFERENCES "migration_full_01"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_drafts" ADD CONSTRAINT "fk_b2ab2f5500405f3bcfea802f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."forms" ADD CONSTRAINT "fk_0c208865720f5cbd8935d2de" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_events" ADD CONSTRAINT "fk_0599d0f14e7e0a7d70e448b7" FOREIGN KEY ("form_id") REFERENCES "migration_full_01"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_events" ADD CONSTRAINT "fk_72afba33a8f7fd0ea456e79d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_files" ADD CONSTRAINT "fk_b2c99dd90437215057b4a7fb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_submissions" ADD CONSTRAINT "fk_8052914547cf7f92b0402323" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_submissions" ADD CONSTRAINT "fk_ee84c3f3302bc89ef5d2aae6" FOREIGN KEY ("form_id") REFERENCES "migration_full_01"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_submissions" ADD CONSTRAINT "fk_fbff53c52ca6626d2358f539" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."github_codex_settings" ADD CONSTRAINT "fk_12cfbaf3b2415f79636ee7f4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ADD CONSTRAINT "fk_5135801f1addd8d293a590d8" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ADD CONSTRAINT "fk_67f5272d43711de6b76a17f6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_templates" ADD CONSTRAINT "fk_40581d502cdc6fec827e8516" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_files" ADD CONSTRAINT "fk_9cb3a0d3e1e0030d297f08b1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ADD CONSTRAINT "fk_568fff9744261804baf9b417" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ADD CONSTRAINT "fk_42dff61549c67b9fa84134eb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_lead_hooks" ADD CONSTRAINT "fk_808845f9a063851bb5a63908" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_holds" ADD CONSTRAINT "fk_ab02bc1878ccec25fc2f596c" FOREIGN KEY ("card_id") REFERENCES "migration_full_01"."gift_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_holds" ADD CONSTRAINT "fk_5cb8049f72d9f567d21cad81" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_ledger" ADD CONSTRAINT "fk_dec3994c8d1e2dfd8fde8301" FOREIGN KEY ("card_id") REFERENCES "migration_full_01"."gift_cards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_ledger" ADD CONSTRAINT "fk_fd3ecf0529a501e4488ce761" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ADD CONSTRAINT "fk_7a219b3be493ff68859807ff" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ADD CONSTRAINT "fk_1ac53c1a67b74700db4e6b83" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ADD CONSTRAINT "fk_e21b950bbe8a36eeb5de522f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_settings" ADD CONSTRAINT "fk_d39b20a78f9604fcbeaaff6c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ADD CONSTRAINT "fk_3533d7da72eadaa5d9c736a1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ADD CONSTRAINT "fk_941e9935fba5933a8149ca0b" FOREIGN KEY ("employee_id") REFERENCES "migration_full_01"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ADD CONSTRAINT "fk_6644f90e40345c473d886fd6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."health_scores" ADD CONSTRAINT "fk_0071cb8a990ebadcde6ea446" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."health_scores" ADD CONSTRAINT "fk_ab9a52e305061c497dbeaf97" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_teams" ADD CONSTRAINT "fk_61806607a8a887da170dacb3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_views" ADD CONSTRAINT "fk_05ed2bec6dce03e0032888b4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_canned" ADD CONSTRAINT "fk_1d80f0ae0e10ab53a8224650" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_checklists" ADD CONSTRAINT "fk_adb61eae642455db74c5b72b" FOREIGN KEY ("employee_id") REFERENCES "migration_full_01"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_checklists" ADD CONSTRAINT "fk_50072d45895e2ce2f82669f1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ADD CONSTRAINT "fk_4cb0a494789ec2ff611a676e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_documents" ADD CONSTRAINT "fk_fbba672ea8666893f1294fb4" FOREIGN KEY ("employee_id") REFERENCES "migration_full_01"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_documents" ADD CONSTRAINT "fk_102939b1240a05204e4e757b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_checklist_templates" ADD CONSTRAINT "fk_1be493aee427c5f42b417bac" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ADD CONSTRAINT "fk_faf49f2b4db370d4cee96498" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hubspot_jobs" ADD CONSTRAINT "fk_a06ab802be80de73a4a6adf7" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_settings" ADD CONSTRAINT "fk_f3e284988baa762f59eb1d9d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ADD CONSTRAINT "fk_f34ae70d903180d38dc9c5ae" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ADD CONSTRAINT "fk_bf40bf63c4ad33a214e3a0c4" FOREIGN KEY ("rule_id") REFERENCES "migration_full_01"."igc_rules"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ADD CONSTRAINT "fk_2ec2d2fd79e82f2cf1f6bab1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ADD CONSTRAINT "fk_18dc2968d7ac3253f74d8a70" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhook_captures" ADD CONSTRAINT "fk_c4155fd111f0bc91ac9faf6e" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_response_log" ADD CONSTRAINT "fk_756d11fcbbf05a72ff66325e" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_response_log" ADD CONSTRAINT "fk_3334d9a230f2318bdb7099d7" FOREIGN KEY ("conversation_id") REFERENCES "migration_full_01"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_response_log" ADD CONSTRAINT "fk_1bd6f322831087f9e91e4e25" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ADD CONSTRAINT "fk_b331497c520616fc9bcf0306" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ADD CONSTRAINT "fk_7107edb565273f422247b650" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ADD CONSTRAINT "fk_a77cff1002c69eb282dce60b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ADD CONSTRAINT "fk_3510f658d0c241470ef231b5" FOREIGN KEY ("conversation_id") REFERENCES "migration_full_01"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ADD CONSTRAINT "fk_1403b5574ef1bd7efbe64532" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_counts" ADD CONSTRAINT "fk_f9b909573c0b82a0b4881879" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_count_lines" ADD CONSTRAINT "fk_e44330075ff45f50c06e87ad" FOREIGN KEY ("article_id") REFERENCES "migration_full_01"."inv_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_count_lines" ADD CONSTRAINT "fk_ddbfa8a2e4b92a1575460693" FOREIGN KEY ("count_id") REFERENCES "migration_full_01"."inv_counts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_orders" ADD CONSTRAINT "fk_e18caa45a255a8e6f75ab5cb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_order_lines" ADD CONSTRAINT "fk_4ff1d1f5a7eaff7072ebab5f" FOREIGN KEY ("article_id") REFERENCES "migration_full_01"."inv_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_order_lines" ADD CONSTRAINT "fk_ce0a3c64abbbfd187706cede" FOREIGN KEY ("order_id") REFERENCES "migration_full_01"."inv_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_places" ADD CONSTRAINT "fk_079b2398a7c0e2627602df38" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ADD CONSTRAINT "fk_e5de32290cd93850a8aa35a8" FOREIGN KEY ("article_id") REFERENCES "migration_full_01"."inv_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ADD CONSTRAINT "fk_1cbbcfad01bb64c2379a6944" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_documents" ADD CONSTRAINT "fk_9cb91cf157332cfbefcdd67f" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_documents" ADD CONSTRAINT "fk_6c32ada3b02d70eaf85a9ff0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_payments" ADD CONSTRAINT "fk_363f42cbfd735d8dcc54d531" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_payments" ADD CONSTRAINT "fk_9e7c6985ea36c9b075cfb919" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_links" ADD CONSTRAINT "fk_ddb7762ee459ce1e2b9fdfd7" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_settings" ADD CONSTRAINT "fk_ac3271a943be153c3c8d34d1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_audit" ADD CONSTRAINT "fk_c813f15f53f111080c718be1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ivr_flows" ADD CONSTRAINT "fk_2dd85abdad68a478086ad9ca" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ADD CONSTRAINT "fk_5c03d9b48fb6b2c5e6ad8f37" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_feedback" ADD CONSTRAINT "fk_a10664b11ecaea2545ec1f1e" FOREIGN KEY ("article_id") REFERENCES "migration_full_01"."kb_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ADD CONSTRAINT "fk_afaa11177046517098ffdeeb" FOREIGN KEY ("category_id") REFERENCES "migration_full_01"."kb_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ADD CONSTRAINT "fk_f045dc7d767fa1956984c2b9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_categories" ADD CONSTRAINT "fk_6323e07e6fb41d2ef13ccf85" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_history" ADD CONSTRAINT "fk_a149c77bb1a967c0d480a3c0" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_history" ADD CONSTRAINT "fk_237f0e05e73465de5f44d9c4" FOREIGN KEY ("model_id") REFERENCES "migration_full_01"."lead_score_models"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ADD CONSTRAINT "fk_8cac3945f95e7ce6b47b582e" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ADD CONSTRAINT "fk_98c5bd407973c17abbf3010e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."loyalty_ledger" ADD CONSTRAINT "fk_86a40ec67e7eb5533423792b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."loyalty_ledger" ADD CONSTRAINT "fk_fa2e23c39529775121134856" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."loyalty_settings" ADD CONSTRAINT "fk_bf7a9df134d72dc1890ae9f1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_outbox" ADD CONSTRAINT "fk_4adeccc4434d882cfd8dce43" FOREIGN KEY ("mailbox_id") REFERENCES "migration_full_01"."mailboxes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_scheduled" ADD CONSTRAINT "fk_3d0d208c89ab6923815b7683" FOREIGN KEY ("mailbox_id") REFERENCES "migration_full_01"."mailboxes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_domains" ADD CONSTRAINT "fk_993cd687853c033e86b8c6ba" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ADD CONSTRAINT "fk_1a61097e7ce1d4fb9030f603" FOREIGN KEY ("owner_user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ADD CONSTRAINT "fk_c15d4f0f071f916793457215" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ADD CONSTRAINT "fk_2a0763a3e5a12cc438a9f0b4" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."oauth_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_grants" ADD CONSTRAINT "fk_1c1d1a397417fbad4abcae21" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_grants" ADD CONSTRAINT "fk_ad8c7154d73ebfefc71fdadb" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_grants" ADD CONSTRAINT "fk_523b789e5e85f6ca21877d5e" FOREIGN KEY ("client_id") REFERENCES "migration_full_01"."mcp_oauth_clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_tokens" ADD CONSTRAINT "fk_b5a8b7f25567df899aafa980" FOREIGN KEY ("grant_id") REFERENCES "migration_full_01"."mcp_oauth_grants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_codes" ADD CONSTRAINT "fk_6dbc6e750d1fc3d03884759e" FOREIGN KEY ("grant_id") REFERENCES "migration_full_01"."mcp_oauth_grants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ADD CONSTRAINT "fk_24cf3d4bb73a11566039d9a2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_server_tokens" ADD CONSTRAINT "fk_04fbbc255d94cee3fe4e9ee5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_server_tokens" ADD CONSTRAINT "fk_06816588ed1af4fa87ebb40c" FOREIGN KEY ("server_id") REFERENCES "migration_full_01"."mcp_servers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_pending" ADD CONSTRAINT "fk_9e590e8d3762fc8870ffcc12" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_pending" ADD CONSTRAINT "fk_694e6e2f68794db3946f1537" FOREIGN KEY ("server_id") REFERENCES "migration_full_01"."mcp_servers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_upload_files" ADD CONSTRAINT "fk_eb69f0f8c322c3b03ed4f05e" FOREIGN KEY ("upload_id") REFERENCES "migration_full_01"."mcp_uploads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."member_sessions" ADD CONSTRAINT "fk_1ce55e43828344eeba27b3b1" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."member_sessions" ADD CONSTRAINT "fk_98286efdf165290f97f03778" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_segments" ADD CONSTRAINT "fk_80bf2bbe62c4e7a5435bc799" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_settings" ADD CONSTRAINT "fk_1efa52c21b8c073b7acf69d4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_pages" ADD CONSTRAINT "fk_dff786086c046e7a315f9435" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."member_login_tokens" ADD CONSTRAINT "fk_83b0118d206abae07bb6b79c" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."member_login_tokens" ADD CONSTRAINT "fk_c9ee52deecf9a5237f53f6e1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_email_checks" ADD CONSTRAINT "fk_d99439c6f6b527fa117f56d6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_email_checks" ADD CONSTRAINT "fk_29a5671f7156faa6b689be88" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ADD CONSTRAINT "fk_fc53290f4210b8ba5c16c213" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_feed" ADD CONSTRAINT "fk_6b893e793ff47ccc683aa712" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_connections" ADD CONSTRAINT "fk_6b2c29080075222e59e670be" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_settings" ADD CONSTRAINT "fk_e3fdf768d2504dddc8ed050f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_attempts" ADD CONSTRAINT "fk_12ab70771b0a603264c19cb7" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_calls" ADD CONSTRAINT "fk_a856977c709487e0955a2a9d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_warmup" ADD CONSTRAINT "fk_5aacfdbac5e63bc40953f947" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_campaigns" ADD CONSTRAINT "fk_2ac9b9b0aee04fc3be3f26ac" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_devices" ADD CONSTRAINT "fk_1ce71903fe8d671483ce41ec" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_responses" ADD CONSTRAINT "fk_d9af4c73ce4b95fd7ea34e8c" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_responses" ADD CONSTRAINT "fk_51fd5c95e6bc356221e1f90a" FOREIGN KEY ("campaign_id") REFERENCES "migration_full_01"."nps_campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_responses" ADD CONSTRAINT "fk_d81f5e6b1e6f98f8d427656b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_busy" ADD CONSTRAINT "fk_5fbf456c441e1a5017dad804" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."oauth_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_sync_log" ADD CONSTRAINT "fk_f16ea1c8b5b71129c07341e7" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."oauth_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ADD CONSTRAINT "fk_c4615fbd50ddc982bfc909d9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_records" ADD CONSTRAINT "fk_f0e09709c643e6b2a585531d" FOREIGN KEY ("type_id") REFERENCES "migration_full_01"."object_types"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_records" ADD CONSTRAINT "fk_223fe56286ddc30a82f2b63d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_types" ADD CONSTRAINT "fk_4598b4e8492b581d0a8de21e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_versions" ADD CONSTRAINT "fk_b1553e4e761dad7ba9b26d9a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_versions" ADD CONSTRAINT "fk_0df9fb5fe0dbc117041906ed" FOREIGN KEY ("file_id") REFERENCES "migration_full_01"."office_files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_comments" ADD CONSTRAINT "fk_997b86ac88f80ae1131fd1d5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_comments" ADD CONSTRAINT "fk_a940a5385d4b0313d508a4df" FOREIGN KEY ("file_id") REFERENCES "migration_full_01"."office_files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_locks" ADD CONSTRAINT "fk_8737a7b52ffcd73a02349347" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_locks" ADD CONSTRAINT "fk_d6853e4bf2f57ad1a9a2665c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_locks" ADD CONSTRAINT "fk_9edfbdac42ce83d8a0ade4f0" FOREIGN KEY ("file_id") REFERENCES "migration_full_01"."office_files"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_views" ADD CONSTRAINT "fk_4bae6f40dc7f766646fe5306" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ADD CONSTRAINT "fk_a1f9b493206b0dbc0a118545" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ADD CONSTRAINT "fk_548b2abd50babfdac4166c61" FOREIGN KEY ("deal_id") REFERENCES "migration_full_01"."opportunities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ADD CONSTRAINT "fk_8fc1ab8922c386a3932926cd" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ADD CONSTRAINT "fk_73be81d1f0cb091d6b7b1b85" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ADD CONSTRAINT "fk_2127fb7ad5984e646f820644" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ADD CONSTRAINT "fk_31052c308ebb7a5f32d01c30" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ADD CONSTRAINT "fk_89e5a95dd21c9dae44cf078a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ADD CONSTRAINT "fk_1d824a17cd8ca05a1ce407af" FOREIGN KEY ("plugin_id") REFERENCES "migration_full_01"."plugins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_calls" ADD CONSTRAINT "fk_dbd483c754e5a4de8eb1d2f5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_calls" ADD CONSTRAINT "fk_c7fe6d9b65070cb908d7a2d0" FOREIGN KEY ("call_id") REFERENCES "migration_full_01"."calls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_settings" ADD CONSTRAINT "fk_202c5c445d24b145f2298784" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ADD CONSTRAINT "fk_efdb9c40f06106cd948be4b3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_jobs" ADD CONSTRAINT "fk_e539cb91c7393ac12b2a66fa" FOREIGN KEY ("plan_subscription_id") REFERENCES "migration_full_01"."plan_subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_payments" ADD CONSTRAINT "fk_65f065219764903a3487035d" FOREIGN KEY ("plan_subscription_id") REFERENCES "migration_full_01"."plan_subscriptions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ADD CONSTRAINT "fk_eb9b548e4f65d28d69e4b479" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ADD CONSTRAINT "fk_880f92825f9671db2189940c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_installs" ADD CONSTRAINT "fk_b1224646ccfec997f25d0e00" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_installs" ADD CONSTRAINT "fk_360cd610f5d9263aa30aca2d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_installs" ADD CONSTRAINT "fk_cb085ca85d6a8fc0b4587c5d" FOREIGN KEY ("plugin_id") REFERENCES "migration_full_01"."plugins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ADD CONSTRAINT "fk_88ec23fb10c14b93de173437" FOREIGN KEY ("plugin_id") REFERENCES "migration_full_01"."plugins"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_dependencies" ADD CONSTRAINT "fk_49ebe947514a44239cefb8fc" FOREIGN KEY ("depends_on") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_dependencies" ADD CONSTRAINT "fk_91d0783cce0adc7b13b7c2ee" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_dependencies" ADD CONSTRAINT "fk_806bd7afefc66f9e90414ec7" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_dependencies" ADD CONSTRAINT "fk_1d714a053b379f1e87565d44" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_activity" ADD CONSTRAINT "fk_a4ea7fcc89dcc870aafadb38" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_activity" ADD CONSTRAINT "fk_c01adf73b2001ea78c89e142" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_cost_settings" ADD CONSTRAINT "fk_9b635450a106959806e73e10" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_attachments" ADD CONSTRAINT "fk_3a840f06fc50e7081d2809d8" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_attachments" ADD CONSTRAINT "fk_694d8d540284c14d4f5ab1e0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_costs" ADD CONSTRAINT "fk_aeeb630e79d511269137863e" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_costs" ADD CONSTRAINT "fk_0e19a6fbe261418cd4d3166e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_cost_rates" ADD CONSTRAINT "fk_ca5dd2bf2c7371e4165bb8db" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_cost_rates" ADD CONSTRAINT "fk_8e2c0148c5858a8504fdf0dc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_budgets" ADD CONSTRAINT "fk_5221cf2d54162310b5d138eb" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_budgets" ADD CONSTRAINT "fk_11326086c67fefbe096b0625" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_comments" ADD CONSTRAINT "fk_fea0815aa0eacbf4604368ff" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_comments" ADD CONSTRAINT "fk_172ca92b5c3eb189d83e9a16" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_automations" ADD CONSTRAINT "fk_17bd53279f0b07beff6b0e8f" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_automations" ADD CONSTRAINT "fk_cee5e4408c6563fe877e3658" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_settings" ADD CONSTRAINT "fk_658844f6fd9f953112b4ff40" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ADD CONSTRAINT "fk_baace3ce4e234f59d125532b" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ADD CONSTRAINT "fk_e51598029c1d33a2272d0f03" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ADD CONSTRAINT "fk_a80e1bf77b24e64d057b1a19" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainer_periods" ADD CONSTRAINT "fk_5c65af163319191bded3451f" FOREIGN KEY ("retainer_id") REFERENCES "migration_full_01"."pm_retainers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainer_periods" ADD CONSTRAINT "fk_b6986c4f98e7d3f5fe513a31" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ADD CONSTRAINT "fk_f9e5ce71b2049a90187ef29e" FOREIGN KEY ("opportunity_id") REFERENCES "migration_full_01"."opportunities"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ADD CONSTRAINT "fk_5824125897d86a837a80a9ce" FOREIGN KEY ("company_id") REFERENCES "migration_full_01"."companies"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ADD CONSTRAINT "fk_cae0ac6b9444b29f2af4dcbc" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ADD CONSTRAINT "fk_b594d4dfe8923ece5270c912" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_templates" ADD CONSTRAINT "fk_a8aab57e9e0e54525c594493" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_sections" ADD CONSTRAINT "fk_0c244cc4f9989fd54d4ac0a3" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_sections" ADD CONSTRAINT "fk_90b56b29800488113729017e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_notifications" ADD CONSTRAINT "fk_3ea8416cd33cad90c629b0b4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_rates" ADD CONSTRAINT "fk_5eab166c12320381c14bf2f4" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_rates" ADD CONSTRAINT "fk_847bdedba02144232e3755b1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ADD CONSTRAINT "fk_9395d1be5b3eec7850295c79" FOREIGN KEY ("invoice_id") REFERENCES "migration_full_01"."invoices"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ADD CONSTRAINT "fk_a2741576e064d1255abae78e" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ADD CONSTRAINT "fk_5dba0f0de32079706add0ebe" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ADD CONSTRAINT "fk_6a4beb4322d1edf6735edcaf" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_views" ADD CONSTRAINT "fk_371262a9e530b0e298bc7145" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_views" ADD CONSTRAINT "fk_30c53649d9d11650822b4bc2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_file_settings" ADD CONSTRAINT "fk_a6ca71b2930f1e6325f70ac9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."prompt_suites" ADD CONSTRAINT "fk_e35a2b181d2c8b7ce55505f3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."project_profiles" ADD CONSTRAINT "fk_40f27d4ff0979722d6c3a6e0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."project_files" ADD CONSTRAINT "fk_f77230f0e12054688bac8ba0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."project_checks" ADD CONSTRAINT "fk_11620c858473423dcd83ba07" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_files" ADD CONSTRAINT "fk_87be6f4931cd9ce1cff9eb6f" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_files" ADD CONSTRAINT "fk_a7c73261c3ac2ae8f98716be" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_files" ADD CONSTRAINT "fk_da33290f3482862e5061c979" FOREIGN KEY ("doc_id") REFERENCES "migration_full_01"."contact_documents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."presence_prefs" ADD CONSTRAINT "fk_e5b584deba3b70a1a9723310" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ADD CONSTRAINT "fk_918b41597f4c215ed37ef194" FOREIGN KEY ("call_id") REFERENCES "migration_full_01"."calls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ADD CONSTRAINT "fk_75e19696edfb35a072f29bd7" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."call_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ADD CONSTRAINT "fk_fca3432699b1b65d2e999a6a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_log" ADD CONSTRAINT "fk_17bfd53f1497e7a631eeb1e7" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ADD CONSTRAINT "fk_d1b0ae3d7aaaef5683edfe42" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ADD CONSTRAINT "fk_88a4a1880045637898056769" FOREIGN KEY ("enrollment_id") REFERENCES "migration_full_01"."course_enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ADD CONSTRAINT "fk_c6ffee5172ceec4d36d414c7" FOREIGN KEY ("quiz_id") REFERENCES "migration_full_01"."quizzes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ADD CONSTRAINT "fk_c146b67a2c62d702907503b3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_prefs" ADD CONSTRAINT "fk_c8a961cc79bc63bf06015d75" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."property_groups" ADD CONSTRAINT "fk_7c25416958a69813486c92c2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approval_rules" ADD CONSTRAINT "fk_0580b8eca3786ae6c6c0b649" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ADD CONSTRAINT "fk_1c5f044aaff4dc05e1ef50a4" FOREIGN KEY ("quote_id") REFERENCES "migration_full_01"."deal_quotes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ADD CONSTRAINT "fk_8e41011dc3c22b00d1d0882a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ADD CONSTRAINT "fk_14cfa19ec9d2eb699e17f4e8" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ADD CONSTRAINT "fk_732a0a02bb515863c90717a3" FOREIGN KEY ("appointment_id") REFERENCES "migration_full_01"."appointments"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ADD CONSTRAINT "fk_35a1c627ef086fcdcbbf3afd" FOREIGN KEY ("rental_id") REFERENCES "migration_full_01"."rentals"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ADD CONSTRAINT "fk_d62d84615478b1af8a99a4c7" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quota_settings" ADD CONSTRAINT "fk_485830187bc0dfa167b0d347" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_activities" ADD CONSTRAINT "fk_92881f832e95c36ac8ddff70" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ADD CONSTRAINT "fk_d848bc442c7e1b5077e0260a" FOREIGN KEY ("lesson_id") REFERENCES "migration_full_01"."course_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ADD CONSTRAINT "fk_77d71f351cc187eb5d8be9f4" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ADD CONSTRAINT "fk_92ca9181c538a78852b44008" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_settings" ADD CONSTRAINT "fk_93b6323de4c68debfce7d937" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ADD CONSTRAINT "fk_53419b73c9a5fadcd6bbacaa" FOREIGN KEY ("report_id") REFERENCES "migration_full_01"."report_definitions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ADD CONSTRAINT "fk_62c3f27e7977c285713b9b22" FOREIGN KEY ("dashboard_id") REFERENCES "migration_full_01"."report_dashboards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ADD CONSTRAINT "fk_7a5d7b9348139c5683facce2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_dashboards" ADD CONSTRAINT "fk_5a4720b46ba1f575c21f4f5c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_reply_settings" ADD CONSTRAINT "fk_936b215f0d85ac6ee3d9fd34" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_definitions" ADD CONSTRAINT "fk_cf81d04c825f12e0ceb00e6c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ADD CONSTRAINT "fk_c52dbece46e516c46960f4c9" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ADD CONSTRAINT "fk_756233209fa9d37e0b122822" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."review_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ADD CONSTRAINT "fk_af5034a625941131ef9702fe" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ADD CONSTRAINT "fk_cc4c09c91cd8b6f46b4944e4" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ADD CONSTRAINT "fk_9645b3752d0146929f0b5aca" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ADD CONSTRAINT "fk_46856fdb0fd6ac5f8554a50e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_request_followups" ADD CONSTRAINT "fk_36072766cc195ed980e28c0b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_request_settings" ADD CONSTRAINT "fk_29b6e433b4eb2697001bde98" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_invites" ADD CONSTRAINT "fk_37b00719078d9f3d9643a4f1" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_settings" ADD CONSTRAINT "fk_bcf58ee3d8a71e94a81bd43b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ADD CONSTRAINT "fk_4da663ae992577b928c79893" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ADD CONSTRAINT "fk_3e60d4fa70b55f15e4ec3135" FOREIGN KEY ("sequence_id") REFERENCES "migration_full_01"."sequences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ADD CONSTRAINT "fk_42b7badcfb355cf97bb77895" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ADD CONSTRAINT "fk_b49d216ce213b00935b474f4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ADD CONSTRAINT "fk_31f6ef3a9880ac4267f0a6bc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ADD CONSTRAINT "fk_3ea63e1355fd1f2b2782aefa" FOREIGN KEY ("run_id") REFERENCES "migration_full_01"."sepa_runs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ADD CONSTRAINT "fk_258592e0f485ea10e22962c5" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ADD CONSTRAINT "fk_5928eef0008298d2ae14f8cd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_events" ADD CONSTRAINT "fk_0ed4ac419f6f705ead324128" FOREIGN KEY ("enrollment_id") REFERENCES "migration_full_01"."sequence_enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_events" ADD CONSTRAINT "fk_5762986dfd9c5eabe862e726" FOREIGN KEY ("sequence_id") REFERENCES "migration_full_01"."sequences"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_events" ADD CONSTRAINT "fk_03c7792daaa0d095b5b1ca05" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_settings" ADD CONSTRAINT "fk_0ad43b5886c1c0eb2b1859ca" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_quotas" ADD CONSTRAINT "fk_1c5299ddabe7634750dae33b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sheets_connections" ADD CONSTRAINT "fk_5ecf521d2083b99ba84f1285" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequences" ADD CONSTRAINT "fk_5826995291ba3af2768ff00c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_restore_points" ADD CONSTRAINT "fk_3899f0ea8ee736c7ef6a2d52" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."funnel_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_restore_points" ADD CONSTRAINT "fk_0a523e3654414e90bbb1bd5a" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_restore_points" ADD CONSTRAINT "fk_9854e6bcc827c1b4afd37556" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."service_menus" ADD CONSTRAINT "fk_bad17ff2c00c3000b2cedc78" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_drafts" ADD CONSTRAINT "fk_f850f7cd085281a22b849cf2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_drafts" ADD CONSTRAINT "fk_779155c54291457bc91ba0b3" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_conversions" ADD CONSTRAINT "fk_a479f1d3e86e3e05dbdab1c4" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_conversions" ADD CONSTRAINT "fk_51b21f15cea232a5f96497d5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_collections" ADD CONSTRAINT "fk_e88e71d0f6e2ab8db7c161fc" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_collections" ADD CONSTRAINT "fk_f11d4579193cf06a3e3b5f46" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ADD CONSTRAINT "fk_c73394335da3d9aaf24b9b8f" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."funnel_pages"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ADD CONSTRAINT "fk_c9d33b3be5a16f55298ea6e2" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ADD CONSTRAINT "fk_fcce66ba38cf45104b88eeea" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_components" ADD CONSTRAINT "fk_6ca1461bbb51672ebed1827a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_page_offline" ADD CONSTRAINT "fk_b9b8a0ab81140a3d807fdf1f" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_page_offline" ADD CONSTRAINT "fk_fc7f295318e05c3fbb847d1c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_page_offline" ADD CONSTRAINT "fk_63b0d7bb812aacc4ae67e599" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."funnel_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_font_use" ADD CONSTRAINT "fk_60266381ba2968d90b49ae40" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_font_use" ADD CONSTRAINT "fk_d51e0f1a5564e236d84a69ec" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_schema" ADD CONSTRAINT "fk_0b4c3e3775a93b31a628f770" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_schema" ADD CONSTRAINT "fk_84f86847f14fab46bdb4e5e1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_schema" ADD CONSTRAINT "fk_0f7f7ca23ca4a903b142d396" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."funnel_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_domain_checks" ADD CONSTRAINT "fk_9b0ad0e882c95a6957d5b77d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ADD CONSTRAINT "fk_2637ca9c95c233dff740dff8" FOREIGN KEY ("collection_id") REFERENCES "migration_full_01"."site_collections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ADD CONSTRAINT "fk_7aba8d7b65c558994e3a6734" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ADD CONSTRAINT "fk_63fa82070833bc21daaf388b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_locks" ADD CONSTRAINT "fk_550a71ef885470b53f010b77" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."funnel_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_locks" ADD CONSTRAINT "fk_59edf42dd951a3b4587cc724" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_locks" ADD CONSTRAINT "fk_b3e9617094eb1e50b0b86c3f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_fonts" ADD CONSTRAINT "fk_54eff0cf73a1e791a4c529dd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ADD CONSTRAINT "fk_17f49ceafab1d399dfcfc4a4" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ADD CONSTRAINT "fk_8904eaaa252093d25f0fdc15" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ADD CONSTRAINT "fk_a633ca57ef836501e40e60f1" FOREIGN KEY ("link_id") REFERENCES "migration_full_01"."social_approval_links"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ADD CONSTRAINT "fk_c213c928052738f4f7d1bc3f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queue_items" ADD CONSTRAINT "fk_7b7eb63622efee3d55d8ad16" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queue_items" ADD CONSTRAINT "fk_2401eebb6a6fa9d9e4d23fd7" FOREIGN KEY ("queue_id") REFERENCES "migration_full_01"."social_queues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ADD CONSTRAINT "fk_a4660388c84821f1348b253e" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ADD CONSTRAINT "fk_8d30a2c1d37cb4d13ddee90e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comment_settings" ADD CONSTRAINT "fk_5de43c036716f893c42f81c0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approval_links" ADD CONSTRAINT "fk_b65ed9c7924685e54c983cba" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_posts" ADD CONSTRAINT "fk_1bfb6f08fe2bc6889c21187f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_connects" ADD CONSTRAINT "fk_b284f3ad756dec3d33920584" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queue_runs" ADD CONSTRAINT "fk_ac33c8767fae7819b2fa7d42" FOREIGN KEY ("queue_id") REFERENCES "migration_full_01"."social_queues"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_settings" ADD CONSTRAINT "fk_2d27c63cfed7eab48e2f19f2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ADD CONSTRAINT "fk_eb94938b42811fe6c4d682f1" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ADD CONSTRAINT "fk_66313d2259509caca281fb31" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ADD CONSTRAINT "fk_14d151187b7c26f5e9bf0631" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ADD CONSTRAINT "fk_a6f1832b5587192d7624bd94" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queues" ADD CONSTRAINT "fk_8274447a2727babc9d43df12" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_carts" ADD CONSTRAINT "fk_53f5875089c8cd676d3b27e3" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_carts" ADD CONSTRAINT "fk_cccc2006feb0682e3ff14880" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_collections" ADD CONSTRAINT "fk_4b4948f6872c85b705fe43f4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ADD CONSTRAINT "fk_d5ebc4222c95faeeb5e904c0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_product_links" ADD CONSTRAINT "fk_cde7e2af5e5d27556031c008" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ADD CONSTRAINT "fk_fd9b69cc45801c6f8de011e3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ADD CONSTRAINT "fk_cf39c17fa99e09e351761d91" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ADD CONSTRAINT "fk_7272ac38e0a9b09e37da1a53" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."studio_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_sites" ADD CONSTRAINT "fk_aab86fa71a823284f96ea1c6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_sites" ADD CONSTRAINT "fk_81f7db6717409d3a5d6cda91" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."studio_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ADD CONSTRAINT "fk_6afadd241508028689eabadc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."team_away" ADD CONSTRAINT "fk_fd867f09b87017abe84c2114" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."team_away" ADD CONSTRAINT "fk_616140fddd338d7f093e99b6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_channels" ADD CONSTRAINT "fk_436f08b59e55bd74b2842731" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_waitlist" ADD CONSTRAINT "fk_9ab7ea674e4aa4470fcb5ecb" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_waitlist" ADD CONSTRAINT "fk_e6e048dcc886b60b1d3094a5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ADD CONSTRAINT "fk_cc665b78d8c7c75a921c7df4" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ADD CONSTRAINT "fk_edc8d3f27eca3337bfb22ccb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_routes" ADD CONSTRAINT "fk_758ac34c5b26aa3036ea3a32" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_config" ADD CONSTRAINT "fk_aae9db43a6af99f934b2a83c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_config" ADD CONSTRAINT "fk_f4d9add48f0af097b3954609" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_agent_runs" ADD CONSTRAINT "fk_0edd3c7f8f4aed5e48766157" FOREIGN KEY ("channel_id") REFERENCES "migration_full_01"."teamchat_channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_agent_runs" ADD CONSTRAINT "fk_7d4ed12247abb0522090b1e9" FOREIGN KEY ("message_id") REFERENCES "migration_full_01"."teamchat_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ADD CONSTRAINT "fk_22e27fa75aefea6176f3ad87" FOREIGN KEY ("status_id") REFERENCES "migration_full_01"."pm_statuses"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ADD CONSTRAINT "fk_11c47d304ee4738eddf0aca9" FOREIGN KEY ("parent_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ADD CONSTRAINT "fk_ea5d21e96434d1f04d9c0d16" FOREIGN KEY ("section_id") REFERENCES "migration_full_01"."pm_sections"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ADD CONSTRAINT "fk_9836527071617afaeb6f170a" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ADD CONSTRAINT "fk_afd49d812ca37bee74b1155e" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ADD CONSTRAINT "fk_15c6b643571090f8f2a41d23" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."testimonial_pages" ADD CONSTRAINT "fk_874b127d56fb9ed88c01d7aa" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ADD CONSTRAINT "fk_505df5624653d9a093469d66" FOREIGN KEY ("channel_id") REFERENCES "migration_full_01"."teamchat_channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_files" ADD CONSTRAINT "fk_d10edecae7df94bd3a9e45e4" FOREIGN KEY ("message_id") REFERENCES "migration_full_01"."teamchat_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_files" ADD CONSTRAINT "fk_8a880c3336fa4562c26520e7" FOREIGN KEY ("channel_id") REFERENCES "migration_full_01"."teamchat_channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_events" ADD CONSTRAINT "fk_ffce4135680c5c7a6b818bbd" FOREIGN KEY ("ticket_id") REFERENCES "migration_full_01"."tickets"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_events" ADD CONSTRAINT "fk_85895a6f76394be45994c216" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."telephony_settings" ADD CONSTRAINT "fk_4c9ac04f316735b82776401f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."template_applications" ADD CONSTRAINT "fk_dfad42cd81a1c548396c371c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ADD CONSTRAINT "fk_f0b83f68f33a08ddc85a719f" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ADD CONSTRAINT "fk_f56cbf454d104850b65817fc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_events" ADD CONSTRAINT "fk_3ad224927477f6375da6967d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_types" ADD CONSTRAINT "fk_f860eb9ea4502bc0e46d83f9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_types" ADD CONSTRAINT "fk_163df67043998433f2a96178" FOREIGN KEY ("event_id") REFERENCES "migration_full_01"."tix_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_tickets" ADD CONSTRAINT "fk_27960f5a6046365523d1f189" FOREIGN KEY ("order_id") REFERENCES "migration_full_01"."tix_orders"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_tickets" ADD CONSTRAINT "fk_44b12dba702d5e181a25aa7a" FOREIGN KEY ("type_id") REFERENCES "migration_full_01"."tix_types"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_tickets" ADD CONSTRAINT "fk_02736783dfee727703f918e2" FOREIGN KEY ("event_id") REFERENCES "migration_full_01"."tix_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_tickets" ADD CONSTRAINT "fk_7be392badd675ad21b1ed2db" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ADD CONSTRAINT "fk_8e30919738c02833a23d2a02" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ADD CONSTRAINT "fk_fcdf4cc69b5841dafd4c9efd" FOREIGN KEY ("event_id") REFERENCES "migration_full_01"."tix_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ADD CONSTRAINT "fk_c0d269c5d061067649013e74" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_pipelines" ADD CONSTRAINT "fk_674503e6ba6e258c5707b774" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_connections" ADD CONSTRAINT "fk_649ec4334583d171ec84da0b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."trigger_link_clicks" ADD CONSTRAINT "fk_23c5830589f0008baf4ca834" FOREIGN KEY ("link_id") REFERENCES "migration_full_01"."trigger_links"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_files" ADD CONSTRAINT "fk_2921352d718264752ba5203c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ADD CONSTRAINT "fk_efd73903a2549d55d9dd4592" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ADD CONSTRAINT "fk_9d00956145510b69313f0ae9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."user_role_templates" ADD CONSTRAINT "fk_575b76e3a4ef389c4ff61430" FOREIGN KEY ("template_id") REFERENCES "migration_full_01"."role_templates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."user_role_templates" ADD CONSTRAINT "fk_18a7c4580bd82b303dabf8d1" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_settings" ADD CONSTRAINT "fk_e3e2ca86c3df63e1246c55f5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ADD CONSTRAINT "fk_9e1d4a599b4c049a7545dcba" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ADD CONSTRAINT "fk_dea98c06b8475f0cf9ca172e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."user_prefs" ADD CONSTRAINT "fk_29347aefaedb04553566a783" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_job_plans" ADD CONSTRAINT "fk_65557633f890e9dbfd5912b2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_job_plans" ADD CONSTRAINT "fk_018f543e381f443201f550f8" FOREIGN KEY ("job_id") REFERENCES "migration_full_01"."video_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_autopilot" ADD CONSTRAINT "fk_95034135ef9bea2b6d616ad3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ADD CONSTRAINT "fk_d3f5ee6885d7ccac84a4fc8e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ADD CONSTRAINT "fk_f69e8a3e91f25fa1438330c2" FOREIGN KEY ("job_id") REFERENCES "migration_full_01"."video_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_uploads" ADD CONSTRAINT "fk_a91e400c439c8e9fb8080205" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_transcripts" ADD CONSTRAINT "fk_4b8918d26838a4232b2e4812" FOREIGN KEY ("job_id") REFERENCES "migration_full_01"."video_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_recycle" ADD CONSTRAINT "fk_d5f7da896235bbe8d4ebeed9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_recycle" ADD CONSTRAINT "fk_836480d323e927a1e1b3c5dc" FOREIGN KEY ("job_id") REFERENCES "migration_full_01"."video_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ADD CONSTRAINT "fk_342b788859c967224ecd5ca1" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ADD CONSTRAINT "fk_f66d260c127b137257162786" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_tasks" ADD CONSTRAINT "fk_dced6d8ded9b5be64de9a2fd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound_settings" ADD CONSTRAINT "fk_6a6cd5d2f28ba7c54fe176e4" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_testimonials" ADD CONSTRAINT "fk_93bbb9854e2b6a9d80b4f306" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_posts" ADD CONSTRAINT "fk_f17df07bc5171b88d96faa64" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_posts" ADD CONSTRAINT "fk_f8ff54728b079c864860d4e6" FOREIGN KEY ("clip_id") REFERENCES "migration_full_01"."video_clips"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webauthn_credentials" ADD CONSTRAINT "fk_e28842d7e96e55f5cdf4c380" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ADD CONSTRAINT "fk_fbaa74a494bff271f5395063" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ADD CONSTRAINT "fk_e1690a3dfd0db8f372c35e01" FOREIGN KEY ("webinar_id") REFERENCES "migration_full_01"."webinars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ADD CONSTRAINT "fk_e263e0130030244c19f504da" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_turns" ADD CONSTRAINT "fk_9e862095863a756c80d80c3d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_settings" ADD CONSTRAINT "fk_f3c3ab60c65de8c44c49898c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_settings" ADD CONSTRAINT "fk_16195d017673d8d37b1a2c7a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_questions" ADD CONSTRAINT "fk_50ebf2056c5d9268602534b3" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_questions" ADD CONSTRAINT "fk_4e8986ccbe9949cf7112a380" FOREIGN KEY ("registration_id") REFERENCES "migration_full_01"."webinar_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_questions" ADD CONSTRAINT "fk_50ef3f555ca1c29c645f5a3b" FOREIGN KEY ("webinar_id") REFERENCES "migration_full_01"."webinars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_questions" ADD CONSTRAINT "fk_12eff8bac1a54897ab628d32" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ADD CONSTRAINT "fk_4070d4565edf8ada605e0a2e" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ADD CONSTRAINT "fk_515952e77907d1fdee217ee9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_uploads" ADD CONSTRAINT "fk_d4f6c32afb3d314a659e9bc8" FOREIGN KEY ("webinar_id") REFERENCES "migration_full_01"."webinars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_uploads" ADD CONSTRAINT "fk_5c0e80177c66393538625413" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_notices" ADD CONSTRAINT "fk_0c5f8aaad8884c1da1183f32" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ADD CONSTRAINT "fk_b7d9a4fb515d9c4e7d60c44e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_cron" ADD CONSTRAINT "fk_bdde96cb73387c87bf0fa2df" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_spaces" ADD CONSTRAINT "fk_ec613cb46481be9d1a3db1d0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_form_partials" ADD CONSTRAINT "fk_cf2c43194663b088c4165231" FOREIGN KEY ("form_id") REFERENCES "migration_full_01"."forms"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_form_partials" ADD CONSTRAINT "fk_bf8ea9e01eda88c48e7e52d7" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_shares" ADD CONSTRAINT "fk_85c7b1e69fcd88b36f6f124f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_shares" ADD CONSTRAINT "fk_27eae09297a81f740dc4e1e8" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."wiki_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_comments" ADD CONSTRAINT "fk_76fb920b7c0611e10fb0bfd3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_comments" ADD CONSTRAINT "fk_480cad39b46bf6384a16ab87" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."wiki_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ADD CONSTRAINT "fk_4b882b4c323fbeb6f73bfab8" FOREIGN KEY ("space_id") REFERENCES "migration_full_01"."wiki_spaces"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ADD CONSTRAINT "fk_d87a9d3ecb780ddc17d5e717" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_versions" ADD CONSTRAINT "fk_1145ab11eb6be81675c61cfc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_versions" ADD CONSTRAINT "fk_c6c6d38529fa2c330c93c196" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."wiki_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_runs" ADD CONSTRAINT "fk_94086003bba09ecbbe3ac88d" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_runs" ADD CONSTRAINT "fk_76b042277ec6ccc8d958430f" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_versions" ADD CONSTRAINT "fk_b4e28f8cda08533a96d4199e" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_drafts" ADD CONSTRAINT "fk_368d41c64420885c3a77edcb" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sessions" ADD CONSTRAINT "fk_a811a069d8c1ae0023d39939" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."api_keys" ADD CONSTRAINT "fk_3f4fa18affad7ddac1e09d79" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."api_keys" ADD CONSTRAINT "fk_ba06a76ea66afb232db1d273" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webhooks" ADD CONSTRAINT "fk_f1d13cb4dced1f2a89294233" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contacts" ADD CONSTRAINT "fk_3ec90478a23db4e822464ae5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tag_categories" ADD CONSTRAINT "fk_29f3a55c7e2428cfc7000c35" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tags" ADD CONSTRAINT "fk_212d1881b5c4f02ad34bc0a5" FOREIGN KEY ("category_id") REFERENCES "migration_full_01"."tag_categories"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."tags" ADD CONSTRAINT "fk_a55743a5b14a6fe2b0fb9d85" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_fields" ADD CONSTRAINT "fk_86e0faaadb61a7132fff15fc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."notes" ADD CONSTRAINT "fk_cad095a9b3e074a36a3a171c" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."notes" ADD CONSTRAINT "fk_1b0e989d8c1b726c46252a6d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_statuses" ADD CONSTRAINT "fk_333099a58e22bcbb8fbb5d0d" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_statuses" ADD CONSTRAINT "fk_edf44487c644296a7d3fe453" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."activities" ADD CONSTRAINT "fk_a604a130a1611f2c0dc08971" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."smart_lists" ADD CONSTRAINT "fk_b86417047a05bc78ad8725a8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pipelines" ADD CONSTRAINT "fk_fe1964add3d8196c08421453" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ADD CONSTRAINT "fk_2d5ce4c4477952b03ca3a7cd" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ADD CONSTRAINT "fk_73d6ba0ac54f0aca4148a8e4" FOREIGN KEY ("pipeline_id") REFERENCES "migration_full_01"."pipelines"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ADD CONSTRAINT "fk_c29e4c6cb024a946045faf6a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ADD CONSTRAINT "fk_9a06c2ea817797ba1de393cf" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_series" ADD CONSTRAINT "fk_24501ef18c27b797acc854e0" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_series" ADD CONSTRAINT "fk_a599a78653751a264194ecb6" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_series" ADD CONSTRAINT "fk_227761cf0193edb34c84c956" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ADD CONSTRAINT "fk_1caec2fc5fa2a8679a5a6466" FOREIGN KEY ("series_id") REFERENCES "migration_full_01"."appointment_series"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ADD CONSTRAINT "fk_07f8199f0addc66128f46767" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ADD CONSTRAINT "fk_3f83d0d4223b5e834e493eab" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ADD CONSTRAINT "fk_74cb7c050462884a335b0e55" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_captcha" ADD CONSTRAINT "fk_d505249787b3ef1657fb1272" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnels" ADD CONSTRAINT "fk_9df6b9935413091e2730519b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ADD CONSTRAINT "fk_5c68f2f525bc25a2e7617d10" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ADD CONSTRAINT "fk_d55212747ec3ab9e9a058075" FOREIGN KEY ("conversation_id") REFERENCES "migration_full_01"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ADD CONSTRAINT "fk_c73bb6016b72a7ddc5b6650f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_settings" ADD CONSTRAINT "fk_09c64e7907f84ba6b382b879" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_folders" ADD CONSTRAINT "fk_bd0fbe04c38f03a5975797c3" FOREIGN KEY ("parent_id") REFERENCES "migration_full_01"."workflow_folders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_folders" ADD CONSTRAINT "fk_da6d79ff9f316a1329d1b6c2" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflows" ADD CONSTRAINT "fk_f4ae7d00413b7fa14c6dc6fd" FOREIGN KEY ("folder_id") REFERENCES "migration_full_01"."workflow_folders"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflows" ADD CONSTRAINT "fk_8a7ee577d064f83e6716abe0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ADD CONSTRAINT "fk_648467c43670f29f99024119" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."templates" ADD CONSTRAINT "fk_210c4420698c4e9a4a258369" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."products" ADD CONSTRAINT "fk_0f8f352f2dc18d8a6ab681fe" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_requests" ADD CONSTRAINT "fk_2f4b791472724f8ba05549ad" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_requests" ADD CONSTRAINT "fk_a0b80a3f4f9292c8e0448656" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."trigger_links" ADD CONSTRAINT "fk_2c03c329d83b61a7e9c4687e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ADD CONSTRAINT "fk_8d73eb840d0a90c6a47e20d1" FOREIGN KEY ("message_id") REFERENCES "migration_full_01"."messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ADD CONSTRAINT "fk_b927d192479e7945986c9f2b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."chat_visitors" ADD CONSTRAINT "fk_61ca89bd780fb79a357afe33" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."chat_visitors" ADD CONSTRAINT "fk_72b5ccbe0972f479424757a1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."a2ui_surfaces" ADD CONSTRAINT "fk_f817a730dee10d2f7d39884e" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."a2ui_surfaces" ADD CONSTRAINT "fk_84390d8fcc4d98516df45e93" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."docs" ADD CONSTRAINT "fk_35f57c7572516140597afaef" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ADD CONSTRAINT "fk_e13d42f227cc13c96d27fa0d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_subscriptions" ADD CONSTRAINT "fk_71447cb962c9b07ea1b52f59" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ADD CONSTRAINT "fk_ec5ce617c9dfc617e2342cf4" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ADD CONSTRAINT "fk_13c8720cae8c16b781923fa5" FOREIGN KEY ("call_id") REFERENCES "migration_full_01"."calls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ADD CONSTRAINT "fk_e3c45422022a9a9cabd67624" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_places" ADD CONSTRAINT "fk_01d950b7f9c1ee7be1da44b1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ADD CONSTRAINT "fk_1eb2a9ea477a0c77e3620116" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ADD CONSTRAINT "fk_da0b9793293d96b380c40d68" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ADD CONSTRAINT "fk_7dda1f81cf8cbc9b5972ea39" FOREIGN KEY ("module_id") REFERENCES "migration_full_01"."course_modules"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ADD CONSTRAINT "fk_180949679afd3b57e7e2d271" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ADD CONSTRAINT "fk_6eae88e6aef2231deb7ea387" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ADD CONSTRAINT "fk_2c78395b12535260cf06fa4c" FOREIGN KEY ("test_id") REFERENCES "migration_full_01"."ab_tests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ADD CONSTRAINT "fk_275914d7c1d976b16ddd4250" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ADD CONSTRAINT "fk_111e4d40c4d8a91908ed94ea" FOREIGN KEY ("product_id") REFERENCES "migration_full_01"."products"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ADD CONSTRAINT "fk_22c6387aa5ecbc831f571dc2" FOREIGN KEY ("plan_id") REFERENCES "migration_full_01"."saas_plans"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ADD CONSTRAINT "fk_1938b9f34839c1c8b4bd4d43" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ADD CONSTRAINT "fk_07c13c16be03b18adf67e239" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ADD CONSTRAINT "fk_898f54ed245ecdc34ea1755b" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_projects" ADD CONSTRAINT "fk_85baaa625a2146bb3b1cddbb" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ADD CONSTRAINT "fk_e8756bdf8f1c6927e1d15da0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ADD CONSTRAINT "fk_736b73b4ebdf68a3e1d67f34" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ADD CONSTRAINT "fk_87ed2f6acd27645ef5acc1ac" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ADD CONSTRAINT "fk_f241c42bc233d8ac870e20f0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_notes" ADD CONSTRAINT "fk_925d6f6fdf783df82a5631e5" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companies" ADD CONSTRAINT "fk_836f209af9f5975667a858d3" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_devices" ADD CONSTRAINT "fk_3a13994d55ba55aef3d6d93b" FOREIGN KEY ("instance_id") REFERENCES "migration_full_01"."push_relay_instances"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ADD CONSTRAINT "fk_da05237d79f7d2f1b506a43d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hubspot_connections" ADD CONSTRAINT "fk_030b5f62c9a4f9550916cf35" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_requests" ADD CONSTRAINT "fk_b6e18bc14181cb8f0eb4f335" FOREIGN KEY ("client_id") REFERENCES "migration_full_01"."mcp_oauth_clients"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sso_providers" ADD CONSTRAINT "fk_adde4980894ce9eac143adcd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_settings" ADD CONSTRAINT "fk_798800b3e6a4194e4ed9a997" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ADD CONSTRAINT "fk_f5aa64a9422b481dfc66ff5c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ADD CONSTRAINT "fk_4eedb106f879ea6646aa51ef" FOREIGN KEY ("owner_user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ADD CONSTRAINT "fk_0c80eb15142a1678e521c34a" FOREIGN KEY ("owner_location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ADD CONSTRAINT "fk_898ec5307cce5a5a8add5352" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_calls" ADD CONSTRAINT "fk_bf291d9620d90e0289e5b5ea" FOREIGN KEY ("server_id") REFERENCES "migration_full_01"."mcp_servers"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_calls" ADD CONSTRAINT "fk_99f9d3200b664db300c44821" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_split" ADD CONSTRAINT "fk_83748db8bf9cce3f6e31fe59" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_split" ADD CONSTRAINT "fk_06a0f16b97672335035f04c9" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_custom_fields" ADD CONSTRAINT "fk_063fbc350fd9bdcc3bb7b980" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."pm_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_custom_fields" ADD CONSTRAINT "fk_984d3296666855361c28369b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_teams" ADD CONSTRAINT "fk_4dd478fe84ead5c57c6bbb93" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_locations" ADD CONSTRAINT "fk_df47602fdbf18928d1d733a2" FOREIGN KEY ("tenant_id") REFERENCES "migration_full_01"."cloud_tenants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_locations" ADD CONSTRAINT "fk_c65b02fd2ea66bb2c139e274" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."status_updates" ADD CONSTRAINT "fk_d8dc826e3bbe793a031b9b1a" FOREIGN KEY ("incident_id") REFERENCES "migration_full_01"."status_incidents"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_segment_members" ADD CONSTRAINT "fk_be12362d8473ab68300b0ae2" FOREIGN KEY ("segment_id") REFERENCES "migration_full_01"."mk_segments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banner_dismissals" ADD CONSTRAINT "fk_387d7e60e1340b9d9f14dcf5" FOREIGN KEY ("banner_id") REFERENCES "migration_full_01"."agency_banners"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reads" ADD CONSTRAINT "fk_197948cdc883f1ad2fee9a18" FOREIGN KEY ("thread_id") REFERENCES "migration_full_01"."community_dm_threads"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reads" ADD CONSTRAINT "fk_2aa88dea315edbd20e2b35ba" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reads" ADD CONSTRAINT "fk_a080e3f9797b4ac9783638fe" FOREIGN KEY ("post_id") REFERENCES "migration_full_01"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_presence" ADD CONSTRAINT "fk_d712769d36361dc7fa8f889c" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_presence" ADD CONSTRAINT "fk_9ba749bc6a0f0c6233d2ae01" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_welcome" ADD CONSTRAINT "fk_c0077b0f5ab52307a06e7010" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_welcome" ADD CONSTRAINT "fk_fb78c135f7e150e11b5bffd4" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_items" ADD CONSTRAINT "fk_8ee30f54000967b6a3ea3022" FOREIGN KEY ("course_id") REFERENCES "migration_full_01"."courses"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_items" ADD CONSTRAINT "fk_f32120852a0ab1a8882cd32b" FOREIGN KEY ("path_id") REFERENCES "migration_full_01"."course_paths"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_votes" ADD CONSTRAINT "fk_e44db28a499910edd9bd4f3e" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_votes" ADD CONSTRAINT "fk_ef0f5580f3d63aee2c0fa0bb" FOREIGN KEY ("feedback_id") REFERENCES "migration_full_01"."feedback_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_rr" ADD CONSTRAINT "fk_96e71db4682b013555781213" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_mention_seen" ADD CONSTRAINT "fk_43f958c85911bfad7f81d750" FOREIGN KEY ("note_id") REFERENCES "migration_full_01"."inbox_timeline"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_calendar_links" ADD CONSTRAINT "fk_4ca73bb8cff3ef0c5cac450a" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_calendar_links" ADD CONSTRAINT "fk_dbca747453d9c23761df1643" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."oauth_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_assignees" ADD CONSTRAINT "fk_fb9d2656aa3770bfca3baad0" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_watchers" ADD CONSTRAINT "fk_e0f273db4e0fb123c9026804" FOREIGN KEY ("task_id") REFERENCES "migration_full_01"."tasks"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_channels" ADD CONSTRAINT "fk_0eef6b4862b62d8eb40b48dc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_dnd" ADD CONSTRAINT "fk_e9681a35b176d5f7ffdc6dd5" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_follows" ADD CONSTRAINT "fk_4ddccbb5696602ddc6f21f86" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_follows" ADD CONSTRAINT "fk_3b203b7a58a2122d06d318c2" FOREIGN KEY ("post_id") REFERENCES "migration_full_01"."community_posts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_active_days" ADD CONSTRAINT "fk_2b0b5dde4d4d3bbbb088a609" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_active_days" ADD CONSTRAINT "fk_34c41e9e774549610c3ad005" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_members" ADD CONSTRAINT "fk_42ece75a6c9435b37d779587" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_members" ADD CONSTRAINT "fk_0db2ef14978c6379a0dfcb90" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."canvas_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_blocks" ADD CONSTRAINT "fk_54a782e42a6e5b2d40b5aaa6" FOREIGN KEY ("blocked_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_blocks" ADD CONSTRAINT "fk_c497bf773892c84e8a0e757c" FOREIGN KEY ("blocker_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_blocks" ADD CONSTRAINT "fk_048bf0368a131a7fc745c14d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_checklist" ADD CONSTRAINT "fk_1ff0141d3917d865160a9a72" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_checklist" ADD CONSTRAINT "fk_fd7f3fb0bde6bb2b31fccc71" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_poll_votes" ADD CONSTRAINT "fk_b7177b17df3312366131553d" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_poll_votes" ADD CONSTRAINT "fk_3a866df728e4080c10236a3d" FOREIGN KEY ("poll_id") REFERENCES "migration_full_01"."community_polls"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_dupe_ignores" ADD CONSTRAINT "fk_9cc37a7fd0bb643b62f1066c" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_progress" ADD CONSTRAINT "fk_812d1a3ec5f77d9de17aa211" FOREIGN KEY ("lesson_id") REFERENCES "migration_full_01"."course_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_progress" ADD CONSTRAINT "fk_bd4f7f9e57070ee4c699bd3e" FOREIGN KEY ("enrollment_id") REFERENCES "migration_full_01"."course_enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."date_trigger_fires" ADD CONSTRAINT "fk_4e30977f91ad0f6ff7a06045" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."date_trigger_fires" ADD CONSTRAINT "fk_9b276ffaf2e4043ea51fd6c2" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_review_stats" ADD CONSTRAINT "fk_c114ea0e5b09fcd1ca61b427" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_stock" ADD CONSTRAINT "fk_da12c3c6cb74787f87d3ee02" FOREIGN KEY ("place_id") REFERENCES "migration_full_01"."inv_places"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_stock" ADD CONSTRAINT "fk_8f4a9530d3115f61439684dc" FOREIGN KEY ("article_id") REFERENCES "migration_full_01"."inv_articles"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_stock" ADD CONSTRAINT "fk_38b3fe14ff744c0dcdfcac78" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nav_usage" ADD CONSTRAINT "fk_985d0764a740cddc0ed0561a" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_presence" ADD CONSTRAINT "fk_d243ddf315980b5568e8f20d" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_presence" ADD CONSTRAINT "fk_7dd998b78c25b08a9f004595" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."public_upload_alerts" ADD CONSTRAINT "fk_156ce0589e6c0ab6feaaec9e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage" ADD CONSTRAINT "fk_3cfdd6d53228edded0c99db0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_reactions" ADD CONSTRAINT "fk_9d19c99784e4d224ec5f12c6" FOREIGN KEY ("message_id") REFERENCES "migration_full_01"."teamchat_messages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_user_prefs" ADD CONSTRAINT "fk_e799e9b55f0a6091742e676e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_user_prefs" ADD CONSTRAINT "fk_a0ccea2e34e67202197b4e02" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_drip" ADD CONSTRAINT "fk_345206731bde307ee835e353" FOREIGN KEY ("workflow_id") REFERENCES "migration_full_01"."workflows"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_rr" ADD CONSTRAINT "fk_9820548e8509814325fd223d" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_rr" ADD CONSTRAINT "fk_ec5ef3569230dd436c8c972a" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_favorites" ADD CONSTRAINT "fk_1a511bb211fda5921e3bcb35" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_favorites" ADD CONSTRAINT "fk_cf8e9f323f3bcae8e1701fee" FOREIGN KEY ("page_id") REFERENCES "migration_full_01"."wiki_pages"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_favorites" ADD CONSTRAINT "fk_c275ad7781932f11b1f36cd6" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_counters" ADD CONSTRAINT "fk_993d3f66e2646e80f16bdff6" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_visitors" ADD CONSTRAINT "fk_1993db9a478c3bcb4d25257a" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_visitors" ADD CONSTRAINT "fk_cf65b16bfe23a5a4a9eb2f3d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_contacts" ADD CONSTRAINT "fk_c5396fe589a2cec61a27f4c7" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_contacts" ADD CONSTRAINT "fk_ac272a1ffa1517eaad7ac13f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_attendance" ADD CONSTRAINT "fk_5bdf5ae07f8e06b53937df84" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_attendance" ADD CONSTRAINT "fk_ef629dc7a3f17b6ff22f1a8e" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_attendance" ADD CONSTRAINT "fk_a96dc0b84288ad337c63225d" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_attendance" ADD CONSTRAINT "fk_47a36280fd29a881116ded83" FOREIGN KEY ("event_id") REFERENCES "migration_full_01"."community_events"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_likes" ADD CONSTRAINT "fk_1f360b91ea0e4cc627f651ee" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_likes" ADD CONSTRAINT "fk_bf101befe3aca95579963f58" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_leaderboard_archive" ADD CONSTRAINT "fk_0daa5abf9f24c571eef15173" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_leaderboard_archive" ADD CONSTRAINT "fk_3378b58218efbfbc406d514d" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_links" ADD CONSTRAINT "fk_22d4878c6ad1f478934bf2e7" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_links" ADD CONSTRAINT "fk_cdd5a0476189cb16a5ea7c43" FOREIGN KEY ("feedback_id") REFERENCES "migration_full_01"."feedback_items"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_sends" ADD CONSTRAINT "fk_ae171bedf1d81daec58d4e58" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_sends" ADD CONSTRAINT "fk_30a62d4906a4a977ec1eaeb5" FOREIGN KEY ("campaign_id") REFERENCES "migration_full_01"."nps_campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_refs" ADD CONSTRAINT "fk_ac20674ccdb9df5c5629d390" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_refs" ADD CONSTRAINT "fk_052352299897ef0005aaa3f5" FOREIGN KEY ("session_id") REFERENCES "migration_full_01"."pay_sessions"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_events" ADD CONSTRAINT "fk_54aa39cd1968dc15a7f500ff" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_props" ADD CONSTRAINT "fk_c9a39a966c8e01415b5ac221" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_team_members" ADD CONSTRAINT "fk_cca9666d2bf4b4fbd9d789f9" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_team_members" ADD CONSTRAINT "fk_8f1c9ac94e62e0f6a67be4a0" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_team_members" ADD CONSTRAINT "fk_f80d5d567f9aab281fd3bdb8" FOREIGN KEY ("team_id") REFERENCES "migration_full_01"."sales_teams"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comment_authors" ADD CONSTRAINT "fk_c0b180ddbbaf5a6f10af1e09" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comment_authors" ADD CONSTRAINT "fk_30027e33d91a99070a17595f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."slack_threads" ADD CONSTRAINT "fk_75f95e2ceefc4ad3bc867128" FOREIGN KEY ("conversation_id") REFERENCES "migration_full_01"."conversations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."slack_threads" ADD CONSTRAINT "fk_cae7341dd83d21a0d814d155" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_assignments" ADD CONSTRAINT "fk_e05aaad41d7414430104ce0f" FOREIGN KEY ("variant_id") REFERENCES "migration_full_01"."ab_variants"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_assignments" ADD CONSTRAINT "fk_b47247014829df909f7f2576" FOREIGN KEY ("test_id") REFERENCES "migration_full_01"."ab_tests"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."xr_layouts" ADD CONSTRAINT "fk_f16d9eaa9828e37455c64f7b" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."xr_layouts" ADD CONSTRAINT "fk_0bb383c7cb9e6c2c07f4f93b" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_referrals" ADD CONSTRAINT "fk_328828a9718b3133821c1eba" FOREIGN KEY ("affiliate_id") REFERENCES "migration_full_01"."affiliates"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_referrals" ADD CONSTRAINT "fk_05e07a5ca26acd39bdcfe626" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_referrals" ADD CONSTRAINT "fk_e4e87f491977e87393bc018f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_roles" ADD CONSTRAINT "fk_03e434bf3388af6630d578fe" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_roles" ADD CONSTRAINT "fk_873454d19c9b735be7008dac" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_roles" ADD CONSTRAINT "fk_1ea35e6bebf37a326cb0f79a" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_prefs" ADD CONSTRAINT "fk_bf3ba82cc9fb4e840625df68" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_prefs" ADD CONSTRAINT "fk_ccce976d02c279878b42ea41" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_memory" ADD CONSTRAINT "fk_e84ccb67f03a55ca608f9e27" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_memory" ADD CONSTRAINT "fk_354e534507749e1cb677d6f5" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_leave_years" ADD CONSTRAINT "fk_0495394016479ee277939a6d" FOREIGN KEY ("employee_id") REFERENCES "migration_full_01"."hr_employees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_story_pending" ADD CONSTRAINT "fk_166991f12fe6ce9626357581" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_rules" ADD CONSTRAINT "fk_9025b0a8b2bc3e1eb3ec1bcf" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_misses" ADD CONSTRAINT "fk_5f90028a00e70b4bdc6f32c8" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."team_availability" ADD CONSTRAINT "fk_510b1173fee4919d921dbda8" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."team_availability" ADD CONSTRAINT "fk_33caa352ccb0cb9c9ec8696e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_members" ADD CONSTRAINT "fk_7badb8e4d70025ab4041ccc3" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_members" ADD CONSTRAINT "fk_3695429477479618ec15bc35" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_members" ADD CONSTRAINT "fk_a8cf24ca00ad4c919b75d958" FOREIGN KEY ("calendar_id") REFERENCES "migration_full_01"."calendars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_members" ADD CONSTRAINT "fk_603175edf08b7e94d534d4fa" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_members" ADD CONSTRAINT "fk_bbaaee4b0335b7cfb63b5ed2" FOREIGN KEY ("channel_id") REFERENCES "migration_full_01"."teamchat_channels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_items" ADD CONSTRAINT "fk_8f67f17d85d9605d020362cd" FOREIGN KEY ("job_id") REFERENCES "migration_full_01"."umzug_jobs"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_usage" ADD CONSTRAINT "fk_31c2a39bb0dd76d3eecff1c8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_reminders" ADD CONSTRAINT "fk_35223a8752e2a7f2a4c9096c" FOREIGN KEY ("registration_id") REFERENCES "migration_full_01"."webinar_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_votes" ADD CONSTRAINT "fk_3c66ab2fc9c3f7676612a0a1" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_votes" ADD CONSTRAINT "fk_e55d77dc043a04af8089f3b7" FOREIGN KEY ("webinar_id") REFERENCES "migration_full_01"."webinars"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_votes" ADD CONSTRAINT "fk_09c4cb0a21a53cf8347f88f2" FOREIGN KEY ("registration_id") REFERENCES "migration_full_01"."webinar_registrations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscription_pending" ADD CONSTRAINT "fk_0a66a1191d7bdbc2364b5326" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badge_awards" ADD CONSTRAINT "fk_37afb05dc5d24d81099ad6ae" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badge_awards" ADD CONSTRAINT "fk_384a3eb1897b88071079d8bc" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badge_awards" ADD CONSTRAINT "fk_a383ddf133ca70bf0230d62b" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badge_awards" ADD CONSTRAINT "fk_c7cb8f4afde740eec0400d26" FOREIGN KEY ("badge_id") REFERENCES "migration_full_01"."community_badges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ADD CONSTRAINT "fk_7f6cccaa23ec4f9f29a138e7" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ADD CONSTRAINT "fk_a7a033a2ec31ce3e7b676c4e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."connector_settings" ADD CONSTRAINT "fk_29d8304a632a22288b77a837" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_members" ADD CONSTRAINT "fk_be1c8a535367889888f08393" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_members" ADD CONSTRAINT "fk_827efcefc1f6fcdb865e4482" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_members" ADD CONSTRAINT "fk_595543612b18e592b3cb9ddb" FOREIGN KEY ("path_id") REFERENCES "migration_full_01"."course_paths"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_identities" ADD CONSTRAINT "fk_3005836af1008351c4bd7910" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_identities" ADD CONSTRAINT "fk_186a3ff2d5043b9890a4f3cd" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_accounts" ADD CONSTRAINT "fk_fb8e48316a78cde7c73028af" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_versions" ADD CONSTRAINT "fk_d9a20f574d6aeda4ecff17b9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_versions" ADD CONSTRAINT "fk_11741fa5e2b05db13fcd798a" FOREIGN KEY ("project_id") REFERENCES "migration_full_01"."studio_projects"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaign_recipients" ADD CONSTRAINT "fk_99511a6995d9cc886b7d458c" FOREIGN KEY ("campaign_id") REFERENCES "migration_full_01"."campaigns"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_runs" ADD CONSTRAINT "fk_c93e2b3531fe068a3ad3062f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_runs" ADD CONSTRAINT "fk_0cb9db0bd0c4b5686511cb37" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_leads" ADD CONSTRAINT "fk_a54424cdbb42aa627f327c27" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_timesheets" ADD CONSTRAINT "fk_570e623c595dbabef713aeca" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_ids" ADD CONSTRAINT "fk_cafaa957be7b03a35fc64a7d" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ADD CONSTRAINT "fk_c79cf7e3886221e04a424436" FOREIGN KEY ("lesson_id") REFERENCES "migration_full_01"."course_lessons"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ADD CONSTRAINT "fk_19fe87341dca4404d233faf6" FOREIGN KEY ("enrollment_id") REFERENCES "migration_full_01"."course_enrollments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_accounts" ADD CONSTRAINT "fk_08658b56394be6964cf3ee58" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_elements" ADD CONSTRAINT "fk_8ceb2f39f7ef28b619898576" FOREIGN KEY ("board_id") REFERENCES "migration_full_01"."canvas_boards"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ADD CONSTRAINT "fk_5712cf69498b93ab54b27bc8" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ADD CONSTRAINT "fk_e4fa8dd41dcdea4f086c2e21" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ADD CONSTRAINT "fk_176aa32e69599387c1648ad8" FOREIGN KEY ("challenge_id") REFERENCES "migration_full_01"."community_challenges"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_members" ADD CONSTRAINT "fk_dcedf4f9beb2ad9f5761765f" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_members" ADD CONSTRAINT "fk_336a4722848c53876e77f07c" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_members" ADD CONSTRAINT "fk_43d92ce075372cdb1d5142d6" FOREIGN KEY ("group_id") REFERENCES "migration_full_01"."community_groups"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ADD CONSTRAINT "fk_f16bac15e99bb2c8f8bd3aaf" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ADD CONSTRAINT "fk_984b0202c073bc7dfb934e33" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_scores" ADD CONSTRAINT "fk_d44ce624010eec0e9d3448f9" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_scores" ADD CONSTRAINT "fk_124be7be9075370f1857734f" FOREIGN KEY ("model_id") REFERENCES "migration_full_01"."lead_score_models"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_progress" ADD CONSTRAINT "fk_986b22a6bdb2c6c54248d6a2" FOREIGN KEY ("user_id") REFERENCES "migration_full_01"."users"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_remote" ADD CONSTRAINT "fk_dc2ecac82a48e4b1e8e0c007" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_identities" ADD CONSTRAINT "fk_05c4fba4997e5f0989f62925" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_identities" ADD CONSTRAINT "fk_f729744e54806e13057d3357" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profiles" ADD CONSTRAINT "fk_6c20f2c5cd4e7eec6362a20d" FOREIGN KEY ("contact_id") REFERENCES "migration_full_01"."contacts"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profiles" ADD CONSTRAINT "fk_fe753207788d6e3d9b01f55e" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ADD CONSTRAINT "fk_d2a488c1609bb1f7a24e9292" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_accounts" ADD CONSTRAINT "fk_88b9a13ed4718533cb9d9b90" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ADD CONSTRAINT "fk_dacd956bc14b595693eddba9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_hits" ADD CONSTRAINT "fk_d75c1730d6b2efa0fa1bef6d" FOREIGN KEY ("funnel_id") REFERENCES "migration_full_01"."funnels"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ADD CONSTRAINT "fk_457702e5c3ae5dd616aa285a" FOREIGN KEY ("connection_id") REFERENCES "migration_full_01"."oauth_connections"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ADD CONSTRAINT "fk_be1972f34c07a09406f3b7f9" FOREIGN KEY ("location_id") REFERENCES "migration_full_01"."locations"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ADD CONSTRAINT "fk_d80ee5138a8a4c37bdcd68d1" FOREIGN KEY ("mailbox_id") REFERENCES "migration_full_01"."mailboxes"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "i_92724f70d974b7293d0ec87c" ON "migration_full_01"."ads_capi_log" USING btree ("location_id","event_id");--> statement-breakpoint
CREATE INDEX "i_0df29f3b44d167f53a3be039" ON "migration_full_01"."ads_gconv_queue" USING btree ("status","next_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_124fb8fd12d4ed5b2f4ecbe2" ON "migration_full_01"."ads_gconv_queue" USING btree ("location_id","order_id","conversion_action");--> statement-breakpoint
CREATE INDEX "i_534e0b5f9d2ea2150f050a99" ON "migration_full_01"."ads_gconv_queue" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_55920e2ce1b96dcfc750783f" ON "migration_full_01"."ads_leadforms" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_b18aca24496bd9e7c31c5599" ON "migration_full_01"."ads_rule_log" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_bbbe22468e3fc440be921fab" ON "migration_full_01"."ab_tests" USING btree ("page_id","status");--> statement-breakpoint
CREATE INDEX "i_d8ca025c313432406aa62673" ON "migration_full_01"."ab_tests" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_a24a5ac717ee88dc83a42c1d" ON "migration_full_01"."abuse_reports" USING btree ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_32c133b10df780272e84a55e" ON "migration_full_01"."acc_accounts" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_942675598ad30a3cb0f71a1e" ON "migration_full_01"."acc_audit" USING btree ("location_id","at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9d5eb126404baeba60ac51a7" ON "migration_full_01"."acc_bank_txns" USING btree ("location_id","dedupe_key");--> statement-breakpoint
CREATE INDEX "i_c9ae08a819c74a86b7f77d20" ON "migration_full_01"."acc_bank_txns" USING btree ("location_id","status","booking_date");--> statement-breakpoint
CREATE INDEX "i_645be3d229325d0d471006e3" ON "migration_full_01"."acc_lines" USING btree ("location_id","account");--> statement-breakpoint
CREATE INDEX "i_d385781fd5d39ccd910675bd" ON "migration_full_01"."acc_lines" USING btree ("entry_id");--> statement-breakpoint
CREATE INDEX "i_c2e8e312487ae5e54a848906" ON "migration_full_01"."acc_documents" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_46768711226e75299a7e66c7" ON "migration_full_01"."acc_entries" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_7fcaeceaa5a42380382c1a70" ON "migration_full_01"."acc_entries" USING btree ("location_id","period");--> statement-breakpoint
CREATE INDEX "i_a10575e82353841db19168dd" ON "migration_full_01"."acc_entries" USING btree ("location_id","date");--> statement-breakpoint
CREATE INDEX "i_d6b5a312a5d86cb26b017efd" ON "migration_full_01"."acc_entries" USING btree ("location_id","doc_ref");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f7df652b2920340321af04fb" ON "migration_full_01"."acc_entries" USING btree ("location_id","seq");--> statement-breakpoint
CREATE UNIQUE INDEX "i_8e74598c249b1f0853d370a8" ON "migration_full_01"."acc_periods" USING btree ("location_id","period");--> statement-breakpoint
CREATE INDEX "i_317454fd6f1954325a7620e2" ON "migration_full_01"."acc_receipts" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_3690a07c483786e48bc27a21" ON "migration_full_01"."acc_receipts" USING btree ("location_id","supplier_key","status");--> statement-breakpoint
CREATE INDEX "i_ad5bef36af068346d76fa5c7" ON "migration_full_01"."acc_receipts" USING btree ("location_id","status","created_at");--> statement-breakpoint
CREATE INDEX "i_e7a0ff0a399052f8124837f7" ON "migration_full_01"."ads_activity" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_521e218b124371031aff86f0" ON "migration_full_01"."ads_campaigns" USING btree ("location_id","platform","remote_id");--> statement-breakpoint
CREATE INDEX "i_76db61c958f70cad4e73ed03" ON "migration_full_01"."ads_campaigns" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_e1e8f6cd61fb5d8e07f3df8b" ON "migration_full_01"."ads_approvals" USING btree ("location_id","status","created_at");--> statement-breakpoint
CREATE INDEX "i_eb6e1e54b103e839c8381495" ON "migration_full_01"."ads_audiences" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_1781b9e14c45988c11ecbb6f" ON "migration_full_01"."ads_rules" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_499ce4596cbd66ca6d317c36" ON "migration_full_01"."affiliates" USING btree ("program_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a2219230d95958a19f0959c5" ON "migration_full_01"."affiliates" USING btree ("location_id","code");--> statement-breakpoint
CREATE INDEX "i_ac8ae00e43e9915bf1709194" ON "migration_full_01"."affiliate_commissions" USING btree ("affiliate_id","status");--> statement-breakpoint
CREATE INDEX "i_518ee6234668fc66896e6fc1" ON "migration_full_01"."affiliate_clicks" USING btree ("affiliate_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_18f909a03d35d012bef9f3e7" ON "migration_full_01"."agency_api_keys" USING btree ("key_hash");--> statement-breakpoint
CREATE INDEX "i_d2c5de532b719eb9ca959a1a" ON "migration_full_01"."agent_events" USING btree ("location_id","seq");--> statement-breakpoint
CREATE INDEX "i_43eb10ba52994c5d4ab5a44a" ON "migration_full_01"."agent_ai_runs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a60c211f11e21a07c4bd2115" ON "migration_full_01"."agent_gpt_keys" USING btree ("key_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "i_dba3ff1060dd28581ebeae3d" ON "migration_full_01"."agent_bridge_devices" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "i_8ecdbe79140522f3e088a609" ON "migration_full_01"."agent_pending" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_f72a4b7b2b24cfffd0e1bd65" ON "migration_full_01"."agent_runs" USING btree ("location_id","started_at");--> statement-breakpoint
CREATE INDEX "i_c542f849ca7b4ff0bd81a36e" ON "migration_full_01"."agent_memory" USING btree ("location_id","agent_key");--> statement-breakpoint
CREATE INDEX "i_d8ebbe72f7fad3160ea7da2d" ON "migration_full_01"."agents" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_f89544e40c764994ac65cd80" ON "migration_full_01"."ai_connections" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_008a9242b0db039be5d521be" ON "migration_full_01"."ai_subscriptions" USING btree ("user_id","kind");--> statement-breakpoint
CREATE INDEX "i_217369b16fd6ce4e74587fc0" ON "migration_full_01"."app_push_tokens" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_2eafb3111d0078f636d1c9d9" ON "migration_full_01"."app_push_tokens" USING btree ("device_id","provider");--> statement-breakpoint
CREATE UNIQUE INDEX "i_2e3e1828c145a1b97ca57e07" ON "migration_full_01"."appointment_guests" USING btree ("appointment_id","email");--> statement-breakpoint
CREATE INDEX "i_9ce20754acbf94e8cd39161d" ON "migration_full_01"."appointment_guests" USING btree ("state","created_at");--> statement-breakpoint
CREATE INDEX "i_baa8e3d0de96044f7a295020" ON "migration_full_01"."appointment_guests" USING btree ("location_id","email");--> statement-breakpoint
CREATE UNIQUE INDEX "i_b098eb7b0aea5e48011f8c8a" ON "migration_full_01"."app_directory" USING btree ("kind","key");--> statement-breakpoint
CREATE INDEX "i_77ccfb5675109a002128726b" ON "migration_full_01"."appointment_checkins" USING btree ("location_id","checked_in_at");--> statement-breakpoint
CREATE INDEX "i_9e0a40196735be59a23f2cb2" ON "migration_full_01"."attribution_touches" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_a1491469abceb7bee7c4b6f9" ON "migration_full_01"."attribution_touches" USING btree ("location_id","visitor_id","created_at");--> statement-breakpoint
CREATE INDEX "i_d2f39d5a3a06108a484b2b3f" ON "migration_full_01"."appointment_invoices" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_21c5a8331ab3265691bde9d9" ON "migration_full_01"."assignment_submissions" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_4c908a76d29aeb7ee8d1f07b" ON "migration_full_01"."assignment_submissions" USING btree ("assignment_id","contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_821bfce59d8705bfdd2cdc14" ON "migration_full_01"."assignments" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "i_f6db09e67942cb19724b18e4" ON "migration_full_01"."assignments" USING btree ("course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a61745c512476e194f5ef1c0" ON "migration_full_01"."association_labels" USING btree ("location_id","a_type","b_type","name");--> statement-breakpoint
CREATE INDEX "i_3fc6a359d6157be42bb13b1d" ON "migration_full_01"."associations" USING btree ("b_id","a_type");--> statement-breakpoint
CREATE UNIQUE INDEX "i_7bbda66d20cabade2c0d78f2" ON "migration_full_01"."associations" USING btree ("location_id","a_type","a_id","b_type","b_id");--> statement-breakpoint
CREATE INDEX "i_bd9359d1543ccaaff1f41f47" ON "migration_full_01"."associations" USING btree ("a_id","b_type");--> statement-breakpoint
CREATE INDEX "i_858c4efa97f4689783ea24d3" ON "migration_full_01"."attribution_contacts" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_32fe686929b6fdf4591ebfb9" ON "migration_full_01"."audit_log" USING btree ("at");--> statement-breakpoint
CREATE INDEX "i_98049f37a4c6f21933688955" ON "migration_full_01"."audit_log" USING btree ("location_id","at");--> statement-breakpoint
CREATE INDEX "i_98b31ed4847a6c86006182e6" ON "migration_full_01"."auth_tickets" USING btree ("cookie_hash");--> statement-breakpoint
CREATE INDEX "i_e116af0ff03856279827e3d7" ON "migration_full_01"."backup_files" USING btree ("gone_at");--> statement-breakpoint
CREATE INDEX "i_a6994dd03d557b9fff278597" ON "migration_full_01"."backup_runs" USING btree ("kind","started_at");--> statement-breakpoint
CREATE INDEX "i_f029a5dec97ca52caad8fc54" ON "migration_full_01"."bank_connection_accounts" USING btree ("connection_id");--> statement-breakpoint
CREATE INDEX "i_27297c4bff7447e343375e6f" ON "migration_full_01"."bank_connections" USING btree ("status","next_sync_at");--> statement-breakpoint
CREATE INDEX "i_d79ab6cdecea8f1b4a11fad7" ON "migration_full_01"."bank_connections" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0f538470d7a5caec16448f8a" ON "migration_full_01"."blocked_contacts" USING btree ("location_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_55f8dcec363f66d0e7a86ff6" ON "migration_full_01"."blocked_contacts" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_5d404c9778f8fcd573d1c7cc" ON "migration_full_01"."auth_identities" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_93e7d6f21d1037dd372647f2" ON "migration_full_01"."auth_identities" USING btree ("provider","subject");--> statement-breakpoint
CREATE INDEX "i_1bc7f1f25dbf86c9e9dc32a1" ON "migration_full_01"."board_templates" USING btree ("location_id","scope");--> statement-breakpoint
CREATE INDEX "i_a561c5721282d6349d21d401" ON "migration_full_01"."board_proposals" USING btree ("board_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_447cf0a4da1801ca1d190ec7" ON "migration_full_01"."board_versions" USING btree ("board_id","n");--> statement-breakpoint
CREATE INDEX "i_fa25637d2eefb6d43a48a94c" ON "migration_full_01"."books_sync_log" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_65fbd85750268fe0c6c8567c" ON "migration_full_01"."books_sync_jobs" USING btree ("status","next_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_81d8950b2a580ebb32172141" ON "migration_full_01"."books_sync_jobs" USING btree ("location_id","invoice_id","provider","action");--> statement-breakpoint
CREATE INDEX "i_a8368ab2162bf5226301a389" ON "migration_full_01"."books_sync_jobs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_365e2e0a4def8cee55dfa378" ON "migration_full_01"."boards" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d9826d4df09ecf1fcc09ef13" ON "migration_full_01"."buy_coupons" USING btree ("product_id","code");--> statement-breakpoint
CREATE INDEX "i_a530034bdd9cb1ba74459b8a" ON "migration_full_01"."calc_scenarios" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_539ac16cecf7802e1a3f83fa" ON "migration_full_01"."call_audio" USING btree ("file");--> statement-breakpoint
CREATE INDEX "i_779bfba343e478e54baa443b" ON "migration_full_01"."call_audio" USING btree ("location_id","kind","created_at");--> statement-breakpoint
CREATE INDEX "i_b00a38e09b6bf3d0fc655516" ON "migration_full_01"."call_schedules" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_821239685fd28a4b61a584f3" ON "migration_full_01"."call_scorecards" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_03f359840fa161706c8d4d7d" ON "migration_full_01"."call_intel" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_52842d22c89165b771c3f5ad" ON "migration_full_01"."call_intel" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_585c3103d1e9efa72b7b8bf5" ON "migration_full_01"."call_intel" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "i_b7f9c8e59c1312b97a379a90" ON "migration_full_01"."call_recording_purges" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_37e0c24169d2f9f554cc906a" ON "migration_full_01"."buy_upsells" USING btree ("checkout_id");--> statement-breakpoint
CREATE INDEX "i_b50385ae577cf651fd9ff2be" ON "migration_full_01"."buy_upsells" USING btree ("status");--> statement-breakpoint
CREATE INDEX "i_c9ae09cbf871ba98b276eeb2" ON "migration_full_01"."call_groups" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_02d7a51ab5862cbe09f53ef8" ON "migration_full_01"."call_notes" USING btree ("call_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8d24ae116add4169ce238cf3" ON "migration_full_01"."call_transfers" USING btree ("call_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_cc84711079a8a33a909c3844" ON "migration_full_01"."caller_ids" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_b47121d913fce278f01b47b4" ON "migration_full_01"."canvas_boards" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_15c141e8d4d80c521f689871" ON "migration_full_01"."call_scores" USING btree ("scorecard_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_88b4f2ee702f42bda7138e96" ON "migration_full_01"."call_scores" USING btree ("intel_id","scorecard_id");--> statement-breakpoint
CREATE INDEX "i_1ba35e89e5592089f17ce8fc" ON "migration_full_01"."calls" USING btree ("location_id","attr_source","started_at");--> statement-breakpoint
CREATE INDEX "i_3ba07a5dbda849dcc0aaa24f" ON "migration_full_01"."calls" USING btree ("ended_at","started_at");--> statement-breakpoint
CREATE INDEX "i_4fa2ba55f15303a0c1cf688c" ON "migration_full_01"."calls" USING btree ("location_id","started_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_b73bac82c7a546d61c1bced2" ON "migration_full_01"."calls" USING btree ("location_id","sid");--> statement-breakpoint
CREATE INDEX "i_d6aabe06de905ff0a895650a" ON "migration_full_01"."calls" USING btree ("contact_id","started_at");--> statement-breakpoint
CREATE INDEX "i_8b7772e1281de36119cf97a5" ON "migration_full_01"."call_scripts" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_dae064fe5cda4afa8511351c" ON "migration_full_01"."canvas_comments" USING btree ("board_id","created_at");--> statement-breakpoint
CREATE INDEX "i_3505a9064511d852a2b71af7" ON "migration_full_01"."canvas_snapshots" USING btree ("board_id","created_at");--> statement-breakpoint
CREATE INDEX "i_65574251f8489cc03b4ddc38" ON "migration_full_01"."certificate_templates" USING btree ("location_id","course_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_6f9713df6d7cbc74d6a82d44" ON "migration_full_01"."canvas_shares" USING btree ("token_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3eaeb3cbf449e00381a1247f" ON "migration_full_01"."certificates" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_c9a62d26942c3e4cd08baf18" ON "migration_full_01"."certificates" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_cc98b37d4807ca5ce3fb01e5" ON "migration_full_01"."certificates" USING btree ("location_id","issued_at");--> statement-breakpoint
CREATE INDEX "i_7f7e801bd826d54557016eac" ON "migration_full_01"."checkout_acceptances" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "i_e98cadcf8c036382f890072b" ON "migration_full_01"."checkout_acceptances" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_b5a90a05717aecc545b53a96" ON "migration_full_01"."cloud_acceptances" USING btree ("tenant_id","doc");--> statement-breakpoint
CREATE INDEX "i_667ae073e836d924723bdbe2" ON "migration_full_01"."cloud_events" USING btree ("type","at");--> statement-breakpoint
CREATE INDEX "i_cae4aa7623cc9714ea87fbe1" ON "migration_full_01"."cloud_events" USING btree ("tenant_id","at");--> statement-breakpoint
CREATE INDEX "i_6250098c8cefb9d17555a51f" ON "migration_full_01"."cloud_members" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "i_a959de3939801a1e59adfdf0" ON "migration_full_01"."cloud_invoices" USING btree ("tenant_id","created");--> statement-breakpoint
CREATE INDEX "i_118e459a28bfd80657788115" ON "migration_full_01"."cloud_signups" USING btree ("email");--> statement-breakpoint
CREATE INDEX "i_b67827a5cc985718c640c746" ON "migration_full_01"."cloud_signups" USING btree ("verify_hash");--> statement-breakpoint
CREATE INDEX "i_e4a3c3c1294afb791088f580" ON "migration_full_01"."cloud_signups" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "i_68ddb96dc3fd34e04fff06d6" ON "migration_full_01"."cloud_waitlist" USING btree ("created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d7912502c2d21f5def06de0c" ON "migration_full_01"."cloud_waitlist" USING btree ("email");--> statement-breakpoint
CREATE INDEX "i_042d08ccd346927c28eff274" ON "migration_full_01"."cognee_deletions" USING btree ("location_id","next_attempt_at");--> statement-breakpoint
CREATE INDEX "i_a68b7035421da87b166f94a5" ON "migration_full_01"."cognee_memories" USING btree ("location_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "i_0134e52d51da8107fc959ff7" ON "migration_full_01"."cognee_items" USING btree ("location_id","data_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_884e3d1327da76136ae115f7" ON "migration_full_01"."cognee_items" USING btree ("location_id","type","kind","record_id");--> statement-breakpoint
CREATE INDEX "i_f431fe85b6d6732bd657e98c" ON "migration_full_01"."cognee_items" USING btree ("location_id","type");--> statement-breakpoint
CREATE INDEX "i_edb6958f8bd0ade8fa394848" ON "migration_full_01"."cmp_log" USING btree ("location_id","cid");--> statement-breakpoint
CREATE INDEX "i_f519afbe1801807dff927286" ON "migration_full_01"."cmp_log" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_e6ecc173814dee3ab6f4dab9" ON "migration_full_01"."community_badges" USING btree ("group_id","position");--> statement-breakpoint
CREATE INDEX "i_35b9d6c41653fa3dbe6ecf2f" ON "migration_full_01"."community_challenges" USING btree ("group_id","status","starts_on");--> statement-breakpoint
CREATE UNIQUE INDEX "i_2c6b9cf3083f024de5d13130" ON "migration_full_01"."community_challenge_checkins" USING btree ("challenge_id","contact_id","day");--> statement-breakpoint
CREATE INDEX "i_cb0c1b28c0ec90e5ba200fa2" ON "migration_full_01"."community_challenge_checkins" USING btree ("location_id","contact_id","checked_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_278f77ad95bf0cbcccd9f287" ON "migration_full_01"."community_challenge_tasks" USING btree ("challenge_id","day");--> statement-breakpoint
CREATE INDEX "i_6f0b418becfd930d0a28e1a3" ON "migration_full_01"."community_comments" USING btree ("post_id","created_at");--> statement-breakpoint
CREATE INDEX "i_e649099cb5bfe1b480385440" ON "migration_full_01"."community_comments" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_eed9d5cf289a03b3ccfd2a71" ON "migration_full_01"."community_broadcasts" USING btree ("group_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_25642fe3e8c5c3eb000fd07d" ON "migration_full_01"."community_dm_threads" USING btree ("location_id","contact_a","contact_b");--> statement-breakpoint
CREATE INDEX "i_85d25e73ced563705a238c4d" ON "migration_full_01"."community_dm_threads" USING btree ("location_id","contact_b","last_message_at");--> statement-breakpoint
CREATE INDEX "i_fb9d19d8bc5544d9695680ef" ON "migration_full_01"."community_dm_threads" USING btree ("location_id","contact_a","last_message_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_e236c13f5c07ccbd98f274f4" ON "migration_full_01"."community_dm_reports" USING btree ("message_id","reporter_id");--> statement-breakpoint
CREATE INDEX "i_6648e6a16f2005f8c7b68bfd" ON "migration_full_01"."community_dm_messages" USING btree ("thread_id","created_at");--> statement-breakpoint
CREATE INDEX "i_66ccbd9144824a35e293c8fd" ON "migration_full_01"."community_dm_messages" USING btree ("location_id","sender_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d8792f3cfd0afba768604edb" ON "migration_full_01"."community_coupons" USING btree ("group_id","code");--> statement-breakpoint
CREATE INDEX "i_a9dcdb2bd202fbb73be4f3a2" ON "migration_full_01"."community_events" USING btree ("group_id","starts_at");--> statement-breakpoint
CREATE INDEX "i_23e5688e20456a40416a8ae1" ON "migration_full_01"."community_points" USING btree ("group_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_47213a4ae83f37f64f698110" ON "migration_full_01"."community_points" USING btree ("target_id");--> statement-breakpoint
CREATE INDEX "i_ace9abbe240448382485acdc" ON "migration_full_01"."community_points" USING btree ("group_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_784bb2e6cf4ec37a8a52c995" ON "migration_full_01"."community_invites" USING btree ("group_id","code");--> statement-breakpoint
CREATE UNIQUE INDEX "i_8240cd0ececa30f2b80cfec6" ON "migration_full_01"."community_pages" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_ae312c55adee6f73bab37e02" ON "migration_full_01"."community_pages" USING btree ("enabled","discoverable");--> statement-breakpoint
CREATE UNIQUE INDEX "i_1bbc36e54821bef26bdef236" ON "migration_full_01"."community_memberships" USING btree ("group_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_cf5f119e8337deb0beff3848" ON "migration_full_01"."community_memberships" USING btree ("subscription");--> statement-breakpoint
CREATE INDEX "i_de9e4efe27a33c83feebf78f" ON "migration_full_01"."community_memberships" USING btree ("group_id","status");--> statement-breakpoint
CREATE INDEX "i_e4a8668a6cb382a49048bc57" ON "migration_full_01"."community_memberships" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_0543ee10869a3bbb2a6ef8f0" ON "migration_full_01"."community_notifications" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "i_d25b26d58bb66d23b2af2e6e" ON "migration_full_01"."community_notifications" USING btree ("location_id","contact_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "i_857d172bca6f74676af0d9a0" ON "migration_full_01"."community_perks" USING btree ("group_id","level");--> statement-breakpoint
CREATE UNIQUE INDEX "i_587345eb5e261b6e0c8e10c5" ON "migration_full_01"."community_polls" USING btree ("post_id");--> statement-breakpoint
CREATE INDEX "i_b23d9e68fe2d08fdc08ff83f" ON "migration_full_01"."community_posts" USING btree ("group_id","status","pinned","last_activity_at");--> statement-breakpoint
CREATE INDEX "i_deee7d3c8edb1e7a6e136734" ON "migration_full_01"."community_posts" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_ed841ace0e6705a82b850328" ON "migration_full_01"."community_tiers" USING btree ("group_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "i_1e35a04854b0f219f0692b46" ON "migration_full_01"."community_reports" USING btree ("target_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_0c6a233b5e31c152d85cdd0c" ON "migration_full_01"."companion_events" USING btree ("user_id","location_id","status","created_at");--> statement-breakpoint
CREATE INDEX "i_80fc53a55b38576e2bfb6184" ON "migration_full_01"."companion_events" USING btree ("location_id","user_id","dedupe_key","created_at");--> statement-breakpoint
CREATE INDEX "i_690e8890490e4440e2683dbb" ON "migration_full_01"."companion_suggestions" USING btree ("user_id","location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_c1aa2ed50c4e98f07985a4a7" ON "migration_full_01"."companion_checkins" USING btree ("user_id","location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_6c2b6ca5b647cf2b584804a4" ON "migration_full_01"."composio_triggers" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_fa945aec4d32c990d825c94c" ON "migration_full_01"."composio_triggers" USING btree ("composio_id");--> statement-breakpoint
CREATE INDEX "i_696722266bee1e305ef80fba" ON "migration_full_01"."composio_calls" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "i_c93057b058baaf8d770cbfe6" ON "migration_full_01"."composio_calls" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_2f32130bd7869a19d0b07ace" ON "migration_full_01"."composio_events" USING btree ("trigger_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a3c534c1e839b28b1d0a3b9a" ON "migration_full_01"."composio_events" USING btree ("msg_id");--> statement-breakpoint
CREATE INDEX "i_f435d6cca3b0da695a0b3263" ON "migration_full_01"."composio_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "i_0ac910514373fd15168bee7b" ON "migration_full_01"."composio_connections" USING btree ("location_id","toolkit");--> statement-breakpoint
CREATE INDEX "i_7ff5ae17993075f1cdd4ae42" ON "migration_full_01"."composio_connections" USING btree ("connected_account_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0ac03c5d2d7b5e0564906652" ON "migration_full_01"."consent_texts" USING btree ("location_id","key","version");--> statement-breakpoint
CREATE INDEX "i_0059b620009e64edb786f2bb" ON "migration_full_01"."contact_documents" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_7862de2656adb8293fe04728" ON "migration_full_01"."contact_documents" USING btree ("note_id");--> statement-breakpoint
CREATE INDEX "i_d6c1d878dcda781cf0c7f9b9" ON "migration_full_01"."contact_documents" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_0bc78e99e8f169ff77a60e80" ON "migration_full_01"."consent_doi" USING btree ("contact_id","status");--> statement-breakpoint
CREATE INDEX "i_b4f4a1ede12a6f4d2729cb56" ON "migration_full_01"."consent_doi" USING btree ("status","expires_at");--> statement-breakpoint
CREATE INDEX "i_612f651e5faaa73735e53084" ON "migration_full_01"."consent_events" USING btree ("contact_id","channel","created_at");--> statement-breakpoint
CREATE INDEX "i_ed2874969cd37ed3e5483533" ON "migration_full_01"."consent_events" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_bd50a7e4abd8ce0b12ef2421" ON "migration_full_01"."contact_followups" USING btree ("location_id","due_at");--> statement-breakpoint
CREATE INDEX "i_261e72c1e72a50ff2f49a5b8" ON "migration_full_01"."conversations" USING btree ("location_id","last_message_at");--> statement-breakpoint
CREATE INDEX "i_3ac9a41543df94778044b1d9" ON "migration_full_01"."conversations" USING btree ("location_id","last_message_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3d7d20f685f1b7ee7c046b12" ON "migration_full_01"."conversations" USING btree ("location_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_3fca17ee9607bdd2f8d2ade0" ON "migration_full_01"."conversations" USING btree ("location_id","inbox_status","assignee_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_086e5925399c4ec276dbc799" ON "migration_full_01"."contract_signers" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_a99b9c73ff2f0f52a5deb38b" ON "migration_full_01"."contract_signers" USING btree ("contract_id","position");--> statement-breakpoint
CREATE INDEX "i_db9f596eb11de07dec35da21" ON "migration_full_01"."contract_signers" USING btree ("location_id","email");--> statement-breakpoint
CREATE INDEX "i_ae45519d2b7cb9f0f174f592" ON "migration_full_01"."coupon_issues" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_bd0e27bd3f05340cfcd6f24f" ON "migration_full_01"."coupon_issues" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a6d99c3c372758b48bf85ec6" ON "migration_full_01"."course_captions" USING btree ("video_id","lang");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d25ffd2de45e5eaebdcda513" ON "migration_full_01"."contracts" USING btree ("public_token");--> statement-breakpoint
CREATE INDEX "i_e9aaaad7a30c68e719fd7e91" ON "migration_full_01"."contracts" USING btree ("location_id","kind","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3576a67d113e7a6c7ed19051" ON "migration_full_01"."contact_push_subs" USING btree ("location_id","endpoint");--> statement-breakpoint
CREATE INDEX "i_85fdc8338315e23a0589fc07" ON "migration_full_01"."contact_push_subs" USING btree ("location_id","visitor_id");--> statement-breakpoint
CREATE INDEX "i_cd81746897200d607ed64102" ON "migration_full_01"."contact_push_subs" USING btree ("contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d74c949fe03937f5cf1830e9" ON "migration_full_01"."course_paths" USING btree ("location_id","slug");--> statement-breakpoint
CREATE INDEX "i_d45c15584b3d259110d6c6c3" ON "migration_full_01"."course_comments" USING btree ("course_id","created_at");--> statement-breakpoint
CREATE INDEX "i_dbe8c16099be26a6302a87db" ON "migration_full_01"."course_comments" USING btree ("lesson_id","created_at");--> statement-breakpoint
CREATE INDEX "i_539b2f1df02e281fceb174c1" ON "migration_full_01"."course_enrollments" USING btree ("contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_b83b360892dd68c6826ea779" ON "migration_full_01"."course_enrollments" USING btree ("course_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_fb9964947621dc0b0b856020" ON "migration_full_01"."course_cohorts" USING btree ("course_id","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_99ba040eebe78539e87e6283" ON "migration_full_01"."course_portals" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_916b0b4706d9cf6384d907fa" ON "migration_full_01"."deal_lines" USING btree ("location_id","product_id");--> statement-breakpoint
CREATE INDEX "i_d941173c2fec65185a2db728" ON "migration_full_01"."deal_lines" USING btree ("deal_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d834ff570123a03ef4bae404" ON "migration_full_01"."courses" USING btree ("location_id","slug");--> statement-breakpoint
CREATE INDEX "i_0e961cfc2233a22e62c14b35" ON "migration_full_01"."course_reviews" USING btree ("course_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f4bd96fd5658c4433fd7c759" ON "migration_full_01"."course_reviews" USING btree ("course_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_9c7c5aa8d5a9db68dcc61458" ON "migration_full_01"."custom_value_form_targets" USING btree ("form_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_bd931e78ceb53ce643459a96" ON "migration_full_01"."custom_value_form_targets" USING btree ("form_id","field_id","value_key");--> statement-breakpoint
CREATE INDEX "i_0d59cfa3ddd503a5bcedfcca" ON "migration_full_01"."course_videos" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_ca1c82fe6c556284e7d09085" ON "migration_full_01"."deal_quotes" USING btree ("location_id","status","updated_at");--> statement-breakpoint
CREATE INDEX "i_d8815d0f0a615db34e685adb" ON "migration_full_01"."deal_quotes" USING btree ("contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d8bbb99a138cea6a3511aafc" ON "migration_full_01"."deal_quotes" USING btree ("public_token");--> statement-breakpoint
CREATE INDEX "i_def93ef106fc2dbbc3010898" ON "migration_full_01"."deal_quotes" USING btree ("deal_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_eaf3fb279e8b31a15b684bb7" ON "migration_full_01"."custom_values" USING btree ("location_id","key");--> statement-breakpoint
CREATE INDEX "i_577aebe5ecebcac717eabd26" ON "migration_full_01"."deal_meeting_notes" USING btree ("deal_id","occurred_at");--> statement-breakpoint
CREATE INDEX "i_f6025af70bfd0e95bcf13dc0" ON "migration_full_01"."deal_meeting_notes" USING btree ("contact_id","occurred_at");--> statement-breakpoint
CREATE INDEX "i_a805294abc4bf96734e2a654" ON "migration_full_01"."desktop_app_releases" USING btree ("target","arch");--> statement-breakpoint
CREATE INDEX "i_c16825953e394b349a37c96f" ON "migration_full_01"."deal_smart_tags" USING btree ("location_id","position");--> statement-breakpoint
CREATE INDEX "i_0cdbccb3844668266ff5eeef" ON "migration_full_01"."dialer_items" USING btree ("list_id","status","position");--> statement-breakpoint
CREATE INDEX "i_5a8588649e116f880d4a3bcb" ON "migration_full_01"."dialer_items" USING btree ("location_id","status","next_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_62936ff161d79d4fe6255b27" ON "migration_full_01"."dialer_items" USING btree ("list_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_fcf6af527f0d591bb5210ebf" ON "migration_full_01"."dialer_items" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_78ddd8963487d059c902cd63" ON "migration_full_01"."dialer_lists" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_5088553b232073df81c0fa46" ON "migration_full_01"."dni_sessions" USING btree ("pool_id","expires_at");--> statement-breakpoint
CREATE INDEX "i_84271c612eae026947ec7228" ON "migration_full_01"."dni_sessions" USING btree ("last_seen_at");--> statement-breakpoint
CREATE INDEX "i_c68149705e63874ea4e95616" ON "migration_full_01"."dni_sessions" USING btree ("number_id","last_seen_at");--> statement-breakpoint
CREATE INDEX "i_f9226dcb66801461d3f62ede" ON "migration_full_01"."dni_sessions" USING btree ("location_id","pool_id","visitor_id");--> statement-breakpoint
CREATE INDEX "i_bc22dbcfd418221b0de69ebb" ON "migration_full_01"."dni_pools" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_d696f1aad17b784c7a98269b" ON "migration_full_01"."dunning_events" USING btree ("case_id","at");--> statement-breakpoint
CREATE INDEX "i_95b1504f66c5a05fd6b45692" ON "migration_full_01"."dunning_notices" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "i_9c23dfea6dc226211c1fd4d0" ON "migration_full_01"."dunning_notices" USING btree ("location_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9f8e5ca7606bc2100466f9b9" ON "migration_full_01"."dunning_notices" USING btree ("token");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c075d884bbf43844e29d3920" ON "migration_full_01"."dunning_notices" USING btree ("invoice_id","level");--> statement-breakpoint
CREATE INDEX "i_1dcad5b85a46d7d65281be7c" ON "migration_full_01"."dunning_cases" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_8b932a90743df0f1a8eda58c" ON "migration_full_01"."dunning_cases" USING btree ("stripe_subscription","status");--> statement-breakpoint
CREATE INDEX "i_b9cb847b5c4031422e0f9d54" ON "migration_full_01"."external_busy" USING btree ("calendar_id","start_at");--> statement-breakpoint
CREATE INDEX "i_ba52e547fac31f1c3cedf812" ON "migration_full_01"."feedback_items" USING btree ("kind","votes","created_at");--> statement-breakpoint
CREATE INDEX "i_cd5c404cdfadf34476b211be" ON "migration_full_01"."email_sections" USING btree ("location_id","name");--> statement-breakpoint
CREATE INDEX "i_b9311d0ba43e281163bf32e1" ON "migration_full_01"."field_changes" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_c58057fd2c075e82904d46e1" ON "migration_full_01"."feedback_notifications" USING btree ("user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "i_77c76ac2bf4494ef8c46e89d" ON "migration_full_01"."form_drafts" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "i_8f4aa261a427d8d45560c74e" ON "migration_full_01"."form_drafts" USING btree ("location_id","email");--> statement-breakpoint
CREATE INDEX "i_20a9f60cf6099e0c7bbab570" ON "migration_full_01"."form_events" USING btree ("at");--> statement-breakpoint
CREATE INDEX "i_43c853e67dc7e804b94b2eb2" ON "migration_full_01"."form_events" USING btree ("form_id","at");--> statement-breakpoint
CREATE INDEX "i_67341b7f1f3fb9e112d108ea" ON "migration_full_01"."form_events" USING btree ("form_id","session","id");--> statement-breakpoint
CREATE INDEX "i_a0e60be9125a0627cec83e19" ON "migration_full_01"."form_files" USING btree ("location_id","size");--> statement-breakpoint
CREATE INDEX "i_1b3d618568188aed1b0311b0" ON "migration_full_01"."form_submissions" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_cb5a803effb5c376c4aeed82" ON "migration_full_01"."form_submissions" USING btree ("form_id","created_at");--> statement-breakpoint
CREATE INDEX "i_f3d60269bd62edd5ed2fd09a" ON "migration_full_01"."form_submissions" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_957f5cdf276d7a0fc3890a0a" ON "migration_full_01"."funnel_pages" USING btree ("funnel_id","slug");--> statement-breakpoint
CREATE INDEX "i_ec22899f0a1114ae58cf8193" ON "migration_full_01"."funnel_pages" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_ebe06e8f9788d97c23dfc3f3" ON "migration_full_01"."genmedia_files" USING btree ("job_id");--> statement-breakpoint
CREATE INDEX "i_6e8318886f160c4da7aab00d" ON "migration_full_01"."gift_cards" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_88bfcb573b47df54c6b29604" ON "migration_full_01"."gift_cards" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_970cc700a0a9fc6620a91bfc" ON "migration_full_01"."gift_cards" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_bf19903f84c7528abc3abc9e" ON "migration_full_01"."gift_cards" USING btree ("location_id","code");--> statement-breakpoint
CREATE INDEX "i_5f56007eda5b10819376566f" ON "migration_full_01"."gift_card_holds" USING btree ("card_id","expires_at");--> statement-breakpoint
CREATE INDEX "i_83fc716c2b2404cb38149277" ON "migration_full_01"."gift_card_ledger" USING btree ("card_id","created_at");--> statement-breakpoint
CREATE INDEX "i_c7ae2bb0e0470884afae3e40" ON "migration_full_01"."gift_card_ledger" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_738df7f7bbe41d2e19ebc0f7" ON "migration_full_01"."genmedia_jobs" USING btree ("status","next_run_at");--> statement-breakpoint
CREATE INDEX "i_9c22f4c4a701cf2441baa800" ON "migration_full_01"."genmedia_jobs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c2236c06bd45bb538cde0025" ON "migration_full_01"."genmedia_jobs" USING btree ("callback_hash");--> statement-breakpoint
CREATE INDEX "i_4f3aea26b77ffe4eebf9591e" ON "migration_full_01"."google_reviews" USING btree ("location_id","published_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_dbea5aa124abc1dc65027a2b" ON "migration_full_01"."google_reviews" USING btree ("location_id","review_key");--> statement-breakpoint
CREATE INDEX "i_acfbc202b8a724e903e61fc5" ON "migration_full_01"."google_posts" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_644874205a63d7928134d42b" ON "migration_full_01"."hr_absences" USING btree ("location_id","status","start_date");--> statement-breakpoint
CREATE INDEX "i_f33eb91e5d49f6d409af149b" ON "migration_full_01"."hr_absences" USING btree ("employee_id","start_date");--> statement-breakpoint
CREATE INDEX "i_4adcb6d292126354c20a852b" ON "migration_full_01"."health_scores" USING btree ("location_id","band");--> statement-breakpoint
CREATE INDEX "i_ce88362656c429d239d4ed14" ON "migration_full_01"."health_scores" USING btree ("computed_at");--> statement-breakpoint
CREATE INDEX "i_6702317abcf26c13a0adc0d0" ON "migration_full_01"."hr_checklists" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_97e5a8537e4d5c758ef4d791" ON "migration_full_01"."hr_checklists" USING btree ("employee_id","status");--> statement-breakpoint
CREATE INDEX "i_35cd33309f726a9dcb18c504" ON "migration_full_01"."igc_rules" USING btree ("location_id","enabled");--> statement-breakpoint
CREATE INDEX "i_98c699de184f45a9522a4554" ON "migration_full_01"."hr_documents" USING btree ("employee_id");--> statement-breakpoint
CREATE INDEX "i_d69ba3869dfb50a1e199b44b" ON "migration_full_01"."hr_checklist_templates" USING btree ("location_id","kind");--> statement-breakpoint
CREATE INDEX "i_696f940e3e87da260f3715c7" ON "migration_full_01"."hr_employees" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_dffd378744ab429f1272de15" ON "migration_full_01"."hr_employees" USING btree ("location_id","manager_user_id");--> statement-breakpoint
CREATE INDEX "i_e346c33babf9a612d2e2e5a4" ON "migration_full_01"."hr_employees" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_f0eedd3ae25e8d74538b5466" ON "migration_full_01"."hubspot_jobs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_55ea603ceab06af896cf1571" ON "migration_full_01"."igc_events" USING btree ("rule_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8dc38eca9dba92a709decc33" ON "migration_full_01"."igc_events" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9fe3520c4bbe17ec07963ac2" ON "migration_full_01"."igc_events" USING btree ("location_id","comment_id");--> statement-breakpoint
CREATE INDEX "i_c527f7edb4c889d938982660" ON "migration_full_01"."igc_events" USING btree ("status","created_at");--> statement-breakpoint
CREATE INDEX "i_4af1fd2677e25c227e378b1b" ON "migration_full_01"."inv_articles" USING btree ("location_id","product_id");--> statement-breakpoint
CREATE INDEX "i_90ec87251d08052f5fbe4838" ON "migration_full_01"."inv_articles" USING btree ("supplier_contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_97a0bebd79198047dbfd2ee2" ON "migration_full_01"."inv_articles" USING btree ("location_id","sku");--> statement-breakpoint
CREATE INDEX "i_a36fda6fde8104bb944eb6ae" ON "migration_full_01"."inv_articles" USING btree ("location_id","ean");--> statement-breakpoint
CREATE INDEX "i_f5dabcdc779fe19d2f52cda2" ON "migration_full_01"."inv_articles" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "i_4a4eafffb4398b2cf3c1bb52" ON "migration_full_01"."inbound_webhook_captures" USING btree ("workflow_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8f68fc18be864d679d1279a1" ON "migration_full_01"."inbox_response_log" USING btree ("responded_at");--> statement-breakpoint
CREATE INDEX "i_bc92530bd09324fa941eda9a" ON "migration_full_01"."inbox_response_log" USING btree ("location_id","responded_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_e35ef520e5501779aff68a71" ON "migration_full_01"."inbound_webhooks" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_070ac45012b7afa34958481f" ON "migration_full_01"."inbox_timeline" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "i_b9877d633d914f4ba4085b80" ON "migration_full_01"."inv_counts" USING btree ("location_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_be94a58a34b04da8ee0314d7" ON "migration_full_01"."inv_count_lines" USING btree ("count_id","article_id","place_id");--> statement-breakpoint
CREATE INDEX "i_2a708311a8c97f090fbf34d3" ON "migration_full_01"."inv_orders" USING btree ("location_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_42a2848a952b96f02e6c1a14" ON "migration_full_01"."inv_orders" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_b9d9913b04672bb6180b2705" ON "migration_full_01"."inv_orders" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_21ee6b3ddf79e02c250208e2" ON "migration_full_01"."inv_order_lines" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_8c0ecef19e2c5f521def52a5" ON "migration_full_01"."inv_places" USING btree ("location_id","name");--> statement-breakpoint
CREATE INDEX "i_3057b23feb70fc203dd14921" ON "migration_full_01"."inv_movements" USING btree ("location_id","article_id","created_at");--> statement-breakpoint
CREATE INDEX "i_76919efb43bac564e9d762f8" ON "migration_full_01"."inv_movements" USING btree ("location_id","ref_type","ref_id");--> statement-breakpoint
CREATE INDEX "i_eae6aeb95d434b5f1b390530" ON "migration_full_01"."inv_movements" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_acedc3a4c3a38b1917b0896d" ON "migration_full_01"."invoice_documents" USING btree ("invoice_id","created_at");--> statement-breakpoint
CREATE INDEX "i_cb66bf52d5b5b07d8cbcc5a0" ON "migration_full_01"."invoice_payments" USING btree ("invoice_id","created_at");--> statement-breakpoint
CREATE INDEX "i_0f2f6139d118958f52b93543" ON "migration_full_01"."invoice_links" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_4b79d97551e960782cee7693" ON "migration_full_01"."invoice_audit" USING btree ("invoice_id","at");--> statement-breakpoint
CREATE INDEX "i_9fb5ea06cc123936aac5c41a" ON "migration_full_01"."invoice_audit" USING btree ("location_id","at");--> statement-breakpoint
CREATE INDEX "i_18e896f4b175428667cb357a" ON "migration_full_01"."ivr_flows" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_76e703edcd16e18c93967e44" ON "migration_full_01"."kb_feedback" USING btree ("article_id","voter","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_4e1ab9fe3021626938270726" ON "migration_full_01"."kb_articles" USING btree ("location_id","slug");--> statement-breakpoint
CREATE INDEX "i_88daba02e74a9ade26005328" ON "migration_full_01"."kb_articles" USING btree ("location_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "i_c197cc58f620b77f4cb9c74c" ON "migration_full_01"."kb_articles" USING btree ("location_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_df02575934a1ec9146cccc39" ON "migration_full_01"."kb_categories" USING btree ("location_id","slug");--> statement-breakpoint
CREATE INDEX "i_a372295874245208e26ab6d6" ON "migration_full_01"."lead_score_history" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_04fe23da45d3459617f2838b" ON "migration_full_01"."invoices" USING btree ("status","due_at");--> statement-breakpoint
CREATE INDEX "i_06830935a9e67a66fcbffc84" ON "migration_full_01"."invoices" USING btree ("location_id","kind","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_236a1c9039b2bd940fd48804" ON "migration_full_01"."invoices" USING btree ("location_id","number");--> statement-breakpoint
CREATE UNIQUE INDEX "i_30d278573921314f3c72629e" ON "migration_full_01"."invoices" USING btree ("public_token");--> statement-breakpoint
CREATE INDEX "i_7244a0448b4a9796f6ab9255" ON "migration_full_01"."invoices" USING btree ("location_id","status","paid_at");--> statement-breakpoint
CREATE INDEX "i_a758846ceb8d1005999bb1f6" ON "migration_full_01"."invoices" USING btree ("ref_id");--> statement-breakpoint
CREATE INDEX "i_ba05c880d27003e79558e457" ON "migration_full_01"."invoices" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "i_87dc68e7163eee8571cac103" ON "migration_full_01"."loyalty_ledger" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_90d9c47ac1430eb680313daf" ON "migration_full_01"."magic_links" USING btree ("email","created_at");--> statement-breakpoint
CREATE INDEX "i_2e702c2f48ae625f6fc8d094" ON "migration_full_01"."mailbox_outbox" USING btree ("mailbox_id","ref");--> statement-breakpoint
CREATE INDEX "i_2bca680dd1fd8a9443a77a1f" ON "migration_full_01"."mailbox_scheduled" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_6fe4756ead6907c36078594d" ON "migration_full_01"."mailbox_scheduled" USING btree ("status","send_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_487f62d496c37c36e69f1105" ON "migration_full_01"."mail_domains" USING btree ("location_id","domain");--> statement-breakpoint
CREATE INDEX "i_00027c7dd4508365fd94b2e6" ON "migration_full_01"."mailboxes" USING btree ("provider","address");--> statement-breakpoint
CREATE INDEX "i_39258449e586571ca10f22c1" ON "migration_full_01"."mailboxes" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_4d8e0414c77d5da6afeab495" ON "migration_full_01"."mailboxes" USING btree ("owner_user_id");--> statement-breakpoint
CREATE INDEX "i_723c34a28e1f0893a5ac58e0" ON "migration_full_01"."mailboxes" USING btree ("enabled","sync_due","next_sync_at");--> statement-breakpoint
CREATE INDEX "i_aeb7217f3a9627b476bde91d" ON "migration_full_01"."mcp_oauth_grants" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_43dcdabfec7df3602965c808" ON "migration_full_01"."mcp_oauth_tokens" USING btree ("grant_id");--> statement-breakpoint
CREATE INDEX "i_668fe35ba56c0fdda193d27f" ON "migration_full_01"."mcp_uploads" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "i_cc840b264c9c54936676bc55" ON "migration_full_01"."mcp_servers" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_004045cd1e521690db9f3852" ON "migration_full_01"."mcp_tasks" USING btree ("expires_at");--> statement-breakpoint
CREATE INDEX "i_e235f02f5dbebef6996c9c13" ON "migration_full_01"."mk_segments" USING btree ("location_id","name");--> statement-breakpoint
CREATE INDEX "i_2269c2965e439d00beafbe34" ON "migration_full_01"."meta_pages" USING btree ("page_id");--> statement-breakpoint
CREATE INDEX "i_31f3071f6f89360ebfacf2f5" ON "migration_full_01"."meta_pages" USING btree ("ig_account_id");--> statement-breakpoint
CREATE INDEX "i_a2fd2a6f42977da27158f820" ON "migration_full_01"."meta_pages" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_0da30ecbff6c948a9a63e50a" ON "migration_full_01"."member_login_tokens" USING btree ("location_id","email","created_at");--> statement-breakpoint
CREATE INDEX "i_d583a81d1f5433fbd1f00d57" ON "migration_full_01"."mk_email_checks" USING btree ("location_id","verdict");--> statement-breakpoint
CREATE INDEX "i_4fe4aae02afa4ffff8872631" ON "migration_full_01"."meta_accounts" USING btree ("page_id");--> statement-breakpoint
CREATE INDEX "i_6380e5aaf6f43cdcb4292f85" ON "migration_full_01"."meta_accounts" USING btree ("ig_account_id");--> statement-breakpoint
CREATE INDEX "i_a1c7b6efde26c496f24a2dd0" ON "migration_full_01"."meta_accounts" USING btree ("wa_phone_number_id");--> statement-breakpoint
CREATE INDEX "i_ef850e3d25ff17b9289b2d40" ON "migration_full_01"."mobile_app_releases" USING btree ("version_code");--> statement-breakpoint
CREATE UNIQUE INDEX "i_19409e8b457d9020d6a460b3" ON "migration_full_01"."mobile_feed" USING btree ("ref");--> statement-breakpoint
CREATE INDEX "i_1d9a722ae745f2c90ed198ac" ON "migration_full_01"."mobile_feed" USING btree ("at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_98170efe4f7c9a8e31247adc" ON "migration_full_01"."nango_connections" USING btree ("location_id","integration","connection_id");--> statement-breakpoint
CREATE INDEX "i_e6d3e1cb28cf9d524d650810" ON "migration_full_01"."nango_attempts" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_5b55e6712b5d21c11f586a9f" ON "migration_full_01"."nango_calls" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_77cb296e653eced0601691c8" ON "migration_full_01"."mobile_devices" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9e8e505467166a9cd636cdc0" ON "migration_full_01"."mobile_devices" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "i_209ac691ae69e03ab688ef0b" ON "migration_full_01"."nps_responses" USING btree ("contact_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9ee6b8da72f34718205357dd" ON "migration_full_01"."nps_responses" USING btree ("campaign_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_d543987ed9aa6957104c4b50" ON "migration_full_01"."oauth_busy" USING btree ("connection_id","start_at");--> statement-breakpoint
CREATE INDEX "i_6e1acd0d4fd2ae2e6c6a1e07" ON "migration_full_01"."oauth_sync_log" USING btree ("connection_id","id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_7b9b6d4e13bb5681c0555927" ON "migration_full_01"."object_properties" USING btree ("location_id","object_key","key");--> statement-breakpoint
CREATE INDEX "i_c37863a4fac83813980054f0" ON "migration_full_01"."object_records" USING btree ("type_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_7505577281f7eaa3701857af" ON "migration_full_01"."object_types" USING btree ("location_id","key");--> statement-breakpoint
CREATE INDEX "i_ea509432866608d36d757c92" ON "migration_full_01"."office_versions" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f0e5ebceb38911a99693d98c" ON "migration_full_01"."office_versions" USING btree ("file_id","version");--> statement-breakpoint
CREATE INDEX "i_1d9ec47c23288d8628aa3ad8" ON "migration_full_01"."office_comments" USING btree ("file_id","created_at");--> statement-breakpoint
CREATE INDEX "i_77981e06e25dc8e0ca5329e7" ON "migration_full_01"."object_views" USING btree ("location_id","object_key");--> statement-breakpoint
CREATE INDEX "i_ae8c3a2d64cc16fe8c2c3a32" ON "migration_full_01"."ops_alerts" USING btree ("key","status");--> statement-breakpoint
CREATE INDEX "i_d53b3c25ff18892768dd5d4a" ON "migration_full_01"."ops_alerts" USING btree ("first_at");--> statement-breakpoint
CREATE INDEX "i_008bef273c182c87627a256d" ON "migration_full_01"."office_files" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_5a380bc35c6207b8f01bc788" ON "migration_full_01"."office_files" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_6755594257274a57d1c92438" ON "migration_full_01"."office_files" USING btree ("deal_id");--> statement-breakpoint
CREATE INDEX "i_eccd0ee942cb03b620726e8e" ON "migration_full_01"."office_files" USING btree ("project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_477d20e8c1944b5da91cb352" ON "migration_full_01"."plan_subscriptions" USING btree ("stripe_subscription");--> statement-breakpoint
CREATE INDEX "i_5e7daac342e757c9e1d9c3cb" ON "migration_full_01"."plan_subscriptions" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_d45dad5e9100e67b1822d590" ON "migration_full_01"."plan_subscriptions" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_cbe672ae95ecce637f5739e8" ON "migration_full_01"."phone_numbers" USING btree ("pool_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f0420990e48faab713e63918" ON "migration_full_01"."phone_numbers" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_94c918baa93e0d203f53c335" ON "migration_full_01"."plugin_core" USING btree ("plugin_id");--> statement-breakpoint
CREATE INDEX "i_01ffe42ea3a99f2a59b47444" ON "migration_full_01"."pay_sessions" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "i_b5da49bad98ed755df6f914b" ON "migration_full_01"."pay_sessions" USING btree ("location_id","purpose","ref_id");--> statement-breakpoint
CREATE INDEX "i_930e74c6e13a67dfcf836b07" ON "migration_full_01"."plan_jobs" USING btree ("status","next_at");--> statement-breakpoint
CREATE INDEX "i_b3744a12ea980d7e62369929" ON "migration_full_01"."plan_payments" USING btree ("plan_subscription_id");--> statement-breakpoint
CREATE INDEX "i_8e4f540d7dc15a94a65c1f58" ON "migration_full_01"."payment_plans" USING btree ("product_id","active");--> statement-breakpoint
CREATE INDEX "i_a1fe34801ae27f03ce1c01fc" ON "migration_full_01"."payment_plans" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_e50d21fa7f137c8e6fac67fc" ON "migration_full_01"."plugin_created" USING btree ("plugin_id","location_id");--> statement-breakpoint
CREATE INDEX "i_028780f186d80a64a1f60cdf" ON "migration_full_01"."plugin_events" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "i_7e4fbdde7b9d25df5faca530" ON "migration_full_01"."plugin_events" USING btree ("plugin_id","created_at");--> statement-breakpoint
CREATE INDEX "i_eadbcc9bd5e44a2982ec5169" ON "migration_full_01"."plugin_media" USING btree ("plugin_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_86dccabefce03453425c5020" ON "migration_full_01"."plugin_reviews" USING btree ("plugin_id","user_id");--> statement-breakpoint
CREATE INDEX "i_1c3111612eb126ff6063b52d" ON "migration_full_01"."plugin_runs" USING btree ("plugin_id","created_at");--> statement-breakpoint
CREATE INDEX "i_1d71d41d27560ff512a4dbdf" ON "migration_full_01"."plugin_security_reviews" USING btree ("plugin_id","created_at");--> statement-breakpoint
CREATE INDEX "i_aa4cd08728c9808a80ed3551" ON "migration_full_01"."plugin_installs" USING btree ("location_id","enabled");--> statement-breakpoint
CREATE UNIQUE INDEX "i_196d37fd8150df2554a55dee" ON "migration_full_01"."plugin_versions" USING btree ("plugin_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "i_454b8648bd0dfb1def440d0e" ON "migration_full_01"."pm_dependencies" USING btree ("task_id","depends_on");--> statement-breakpoint
CREATE INDEX "i_b0bc7649a6bcaa742eb2e701" ON "migration_full_01"."pm_dependencies" USING btree ("depends_on");--> statement-breakpoint
CREATE INDEX "i_b8a08c11f71f2ba631cfeaea" ON "migration_full_01"."pm_dependencies" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "i_c1f9cf4dfc4bae18716da942" ON "migration_full_01"."pm_activity" USING btree ("task_id","id");--> statement-breakpoint
CREATE INDEX "i_bdb25583936dd2d8c3e42bdb" ON "migration_full_01"."pm_attachments" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "i_b5c6f9cb5677c4ae45f96c80" ON "migration_full_01"."pm_costs" USING btree ("location_id","project_id","day");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d1ac0bce29fdc095d516b831" ON "migration_full_01"."pm_cost_rates" USING btree ("location_id","user_id");--> statement-breakpoint
CREATE INDEX "i_7371d13785b281dc81c94873" ON "migration_full_01"."pm_budgets" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c54df23248a25208c6e6a070" ON "migration_full_01"."pm_budgets" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "i_3aff8f373e108c770382c17b" ON "migration_full_01"."pm_comments" USING btree ("task_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8c400d3cdcc5077d210437c1" ON "migration_full_01"."pm_automations" USING btree ("location_id","trigger","enabled");--> statement-breakpoint
CREATE INDEX "i_01046a12359f9986a8a2e34e" ON "migration_full_01"."pm_retainers" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_b950f6372b22a7a79450d4a1" ON "migration_full_01"."pm_retainers" USING btree ("project_id");--> statement-breakpoint
CREATE INDEX "i_1a3b3b7895e07268e9e6111d" ON "migration_full_01"."pm_retainer_periods" USING btree ("location_id","invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_84678c1ca2735630be1e72e2" ON "migration_full_01"."pm_retainer_periods" USING btree ("retainer_id","month");--> statement-breakpoint
CREATE INDEX "i_1db5586f3b51548b0431b1e8" ON "migration_full_01"."pm_projects" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_7cd6759091f4a10447bf3c96" ON "migration_full_01"."pm_projects" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_fc8bc5092ed7b9ca3d24b2dd" ON "migration_full_01"."pm_projects" USING btree ("company_id");--> statement-breakpoint
CREATE INDEX "i_02200897b721cad328d0652f" ON "migration_full_01"."pm_templates" USING btree ("location_id","kind");--> statement-breakpoint
CREATE INDEX "i_a998410dbf458cca9c5edc84" ON "migration_full_01"."pm_sections" USING btree ("project_id","position");--> statement-breakpoint
CREATE INDEX "i_b62c124d4d9d23b48420e9bf" ON "migration_full_01"."pm_notifications" USING btree ("user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "i_4f8544e1a9067b751c4b3af8" ON "migration_full_01"."pm_time_entries" USING btree ("invoice_id");--> statement-breakpoint
CREATE INDEX "i_63c8ac6bdb876a6583a51651" ON "migration_full_01"."pm_time_entries" USING btree ("user_id","started_at");--> statement-breakpoint
CREATE INDEX "i_b85fe3a9e20620fbe89fc7c6" ON "migration_full_01"."pm_time_entries" USING btree ("location_id","started_at");--> statement-breakpoint
CREATE INDEX "i_cf0c291038a76ad724ad9ad7" ON "migration_full_01"."pm_time_entries" USING btree ("task_id");--> statement-breakpoint
CREATE INDEX "i_dc79ad54315d98c938e5cc03" ON "migration_full_01"."pm_time_entries" USING btree ("project_id","started_at");--> statement-breakpoint
CREATE INDEX "i_64ac05f45151ec6c9370a0a3" ON "migration_full_01"."pm_views" USING btree ("location_id","project_id");--> statement-breakpoint
CREATE INDEX "i_c76bff5c5409ffbbd676b833" ON "migration_full_01"."prompt_suites" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_ad5a5fb28a61b46223caf20f" ON "migration_full_01"."project_files" USING btree ("location_id","size");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c92edadcd993576aa9e28c13" ON "migration_full_01"."project_files" USING btree ("location_id","path");--> statement-breakpoint
CREATE INDEX "i_0d3d5e71dab19161aabe769d" ON "migration_full_01"."project_checks" USING btree ("location_id","at");--> statement-breakpoint
CREATE INDEX "i_6fde68e18397c4b0dc7f1b75" ON "migration_full_01"."portal_files" USING btree ("location_id","contact_id","shared");--> statement-breakpoint
CREATE UNIQUE INDEX "i_61629445467672546a17a4ef" ON "migration_full_01"."queue_calls" USING btree ("call_id","group_id");--> statement-breakpoint
CREATE INDEX "i_a867fc4ec473235d7a91f526" ON "migration_full_01"."queue_calls" USING btree ("group_id","status","enqueued_at");--> statement-breakpoint
CREATE INDEX "i_db09b81eb231e056ab05fe18" ON "migration_full_01"."queue_calls" USING btree ("location_id","enqueued_at");--> statement-breakpoint
CREATE INDEX "i_4d10a65ccea8fedaa9f1e786" ON "migration_full_01"."push_log" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "i_24cef73bb3ef659d70434f5e" ON "migration_full_01"."quiz_attempts" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_42a900afa35b0e55d9839ecc" ON "migration_full_01"."quiz_attempts" USING btree ("quiz_id","contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_30079dc976530f0e680b13ec" ON "migration_full_01"."property_groups" USING btree ("location_id","object_key","key");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a8acdf41ed0a364b7d09b39e" ON "migration_full_01"."push_relay_instances" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "i_ababa040ad8fd0a2274c9c5c" ON "migration_full_01"."quote_approvals" USING btree ("quote_id","requested_at");--> statement-breakpoint
CREATE INDEX "i_e35f607988679fb318fb97bc" ON "migration_full_01"."quote_approvals" USING btree ("location_id","status","requested_at");--> statement-breakpoint
CREATE INDEX "i_188fd585ce95c54eeb66e36b" ON "migration_full_01"."rental_bookings" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_53ce8e199015212fa00d92df" ON "migration_full_01"."rental_bookings" USING btree ("rental_id","from_date","to_date");--> statement-breakpoint
CREATE INDEX "i_69c8051287aebbca97fbdcaa" ON "migration_full_01"."rental_bookings" USING btree ("appointment_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f14d0cfb048c0702bb5e2f8c" ON "migration_full_01"."rental_bookings" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_e8544fb472e3a51e8b013ca0" ON "migration_full_01"."record_activities" USING btree ("record_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_14bf956fbc438f9e002bfbfa" ON "migration_full_01"."quizzes" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "i_237a8ed602940e8493500662" ON "migration_full_01"."quizzes" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_7754a08fa9021d9e64bed2c8" ON "migration_full_01"."quizzes" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "i_198a07fb606fcde9e8f61946" ON "migration_full_01"."report_schedules" USING btree ("active","next_at");--> statement-breakpoint
CREATE INDEX "i_110c630ac1c9c4343d9b88dd" ON "migration_full_01"."rest_hook_deliveries" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_41a0e020d5d8435b2fcb18ad" ON "migration_full_01"."rest_hook_deliveries" USING btree ("status","next_attempt_at");--> statement-breakpoint
CREATE INDEX "i_b37838bee63662ca7b855e68" ON "migration_full_01"."rest_hook_deliveries" USING btree ("hook_id","created_at");--> statement-breakpoint
CREATE INDEX "i_376a3544cc63bfc7e970d5a1" ON "migration_full_01"."review_items" USING btree ("location_id","published_at");--> statement-breakpoint
CREATE INDEX "i_6f9adeeee6b96eababb8bc8f" ON "migration_full_01"."review_items" USING btree ("contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_8ef1fc82e7b8c651692e2048" ON "migration_full_01"."review_items" USING btree ("connection_id","external_id");--> statement-breakpoint
CREATE INDEX "i_4ee033f46e12b7fb39174719" ON "migration_full_01"."rentals" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_b375c04966267e5c07cbf9fc" ON "migration_full_01"."rentals" USING btree ("calendar_id");--> statement-breakpoint
CREATE INDEX "i_ba2d7b105e5488931570fa93" ON "migration_full_01"."review_connections" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_fd8476734d01feecc2f3e8ea" ON "migration_full_01"."saas_events" USING btree ("at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0b4ba21555326c386a1b87c3" ON "migration_full_01"."role_templates" USING btree ("name");--> statement-breakpoint
CREATE INDEX "i_cd24b46b93fd9e4ae7cec48b" ON "migration_full_01"."saas_signups" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "i_5f3773e0e45d4710c5ff0d0e" ON "migration_full_01"."sequence_enrollments" USING btree ("status","next_at");--> statement-breakpoint
CREATE INDEX "i_6bf0085865f58b7b7c4e3275" ON "migration_full_01"."sequence_enrollments" USING btree ("location_id","contact_id","status");--> statement-breakpoint
CREATE INDEX "i_44b5174f6f07973377ccc79c" ON "migration_full_01"."sepa_runs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_367950ec7d0460d954035991" ON "migration_full_01"."sepa_items" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_46a14304014dc27354aaeb69" ON "migration_full_01"."sepa_items" USING btree ("run_id");--> statement-breakpoint
CREATE INDEX "i_8dcd501e63e7384616f1a436" ON "migration_full_01"."sepa_items" USING btree ("invoice_id","status");--> statement-breakpoint
CREATE INDEX "i_8faac0088434a9f0ded0a7a6" ON "migration_full_01"."sepa_items" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_f20de2c41bd3d81b5459d403" ON "migration_full_01"."sepa_items" USING btree ("mandate_id","status");--> statement-breakpoint
CREATE INDEX "i_f56ca839466e3972f1f55d62" ON "migration_full_01"."sepa_items" USING btree ("receipt_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_17ef1882d726ae5d7e6f2ee6" ON "migration_full_01"."sepa_mandates" USING btree ("location_id","reference");--> statement-breakpoint
CREATE INDEX "i_2dda4cc480815a0f9235441b" ON "migration_full_01"."sepa_mandates" USING btree ("status");--> statement-breakpoint
CREATE INDEX "i_b83c2573b1d20093ca6d10f7" ON "migration_full_01"."sepa_mandates" USING btree ("location_id","status","created_at");--> statement-breakpoint
CREATE INDEX "i_e85716938621458bbbe009ab" ON "migration_full_01"."sepa_mandates" USING btree ("contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_ed475b76c1bb0f541885c338" ON "migration_full_01"."sepa_mandates" USING btree ("capture_token");--> statement-breakpoint
CREATE INDEX "i_27afd59ee5e8dfa23c80b087" ON "migration_full_01"."sequence_events" USING btree ("sequence_id","kind","at");--> statement-breakpoint
CREATE INDEX "i_4e41e97973e0a96301d22f38" ON "migration_full_01"."sequence_events" USING btree ("location_id","user_id","kind","at");--> statement-breakpoint
CREATE INDEX "i_a0fca54ea510885be4f6ae05" ON "migration_full_01"."sequence_events" USING btree ("enrollment_id","kind");--> statement-breakpoint
CREATE INDEX "i_9e4103f7ed5cd94142e9cd0a" ON "migration_full_01"."sales_quotas" USING btree ("location_id","period","period_start");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d3c4a069ce890b3355414e98" ON "migration_full_01"."sales_quotas" USING btree ("location_id","scope","subject_id","period","period_start","metric");--> statement-breakpoint
CREATE INDEX "i_e71cf065e393b51523bdd790" ON "migration_full_01"."sequences" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_9e709ec45c100c76c6360924" ON "migration_full_01"."site_ai_restore_points" USING btree ("page_id","created_at");--> statement-breakpoint
CREATE INDEX "i_57fdf33422232a58cd67773c" ON "migration_full_01"."service_menus" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d125833b5ebde3f9934f021e" ON "migration_full_01"."service_menus" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_4bc487a9f2d724adeabdec3f" ON "migration_full_01"."site_ai_drafts" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_c07ae57418b6d1902aef5c3e" ON "migration_full_01"."site_conversions" USING btree ("funnel_id","day");--> statement-breakpoint
CREATE INDEX "i_7b9d891ad2d7c89635cea43d" ON "migration_full_01"."site_collections" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_84649e7233d1a542d7daf1ba" ON "migration_full_01"."site_collections" USING btree ("funnel_id","slug");--> statement-breakpoint
CREATE INDEX "i_976971ce2967b5fa0438c6f9" ON "migration_full_01"."site_ai_runs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_c8c40c4c6875f8e267772e90" ON "migration_full_01"."site_components" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_7d51e4598eb1cbb7088da508" ON "migration_full_01"."site_page_offline" USING btree ("funnel_id");--> statement-breakpoint
CREATE INDEX "i_f6edbae9c51795a9269916c7" ON "migration_full_01"."site_schema" USING btree ("funnel_id");--> statement-breakpoint
CREATE INDEX "i_9b3288d1d068af1ffd0ae1fe" ON "migration_full_01"."site_domain_checks" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_390aa628178520b59a2cadac" ON "migration_full_01"."site_items" USING btree ("collection_id","slug");--> statement-breakpoint
CREATE INDEX "i_c8d49881f408644852ee56c5" ON "migration_full_01"."site_items" USING btree ("collection_id","status","position");--> statement-breakpoint
CREATE INDEX "i_93861277b13937e523ab4f89" ON "migration_full_01"."site_fonts" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d2dec9c5237b7071e2e1eea7" ON "migration_full_01"."site_fonts" USING btree ("file");--> statement-breakpoint
CREATE INDEX "i_1bf96c04cfc81f451e69b68c" ON "migration_full_01"."site_redirects" USING btree ("funnel_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "i_dfe5656da2000cc3e6f93d60" ON "migration_full_01"."site_redirects" USING btree ("funnel_id","source");--> statement-breakpoint
CREATE INDEX "i_7674c3a2fa4ee0dcf7d7c8d6" ON "migration_full_01"."social_approvals" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_f7c44662797a13fdcd1d73b6" ON "migration_full_01"."social_approvals" USING btree ("link_id");--> statement-breakpoint
CREATE INDEX "i_49453f97d02b59cf548e0909" ON "migration_full_01"."social_queue_items" USING btree ("queue_id","used_count","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_127e20594b222099ad8195b7" ON "migration_full_01"."social_comments" USING btree ("location_id","platform","comment_id");--> statement-breakpoint
CREATE INDEX "i_a39f38a9befb173ca1910a56" ON "migration_full_01"."social_comments" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "i_d6e998eae9501fa414990502" ON "migration_full_01"."social_comments" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_e8988ebdada89948869ec766" ON "migration_full_01"."social_comments" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_e54b16a4424d96112ace83ac" ON "migration_full_01"."social_approval_links" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "i_9555d921446934fe9a23e2c6" ON "migration_full_01"."social_queue_runs" USING btree ("queue_id","at");--> statement-breakpoint
CREATE INDEX "i_50d4f0949606251b4b43106b" ON "migration_full_01"."sso_flows" USING btree ("cookie_hash");--> statement-breakpoint
CREATE UNIQUE INDEX "i_cb9f3353bdd95168dc1cfe56" ON "migration_full_01"."store_settings" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "i_45455366415f49f8b2d8f38e" ON "migration_full_01"."store_orders" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_5d83b7ecbbf6f95b7cc389b2" ON "migration_full_01"."store_orders" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_7b1400d4a3621389c543b343" ON "migration_full_01"."store_orders" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_816c95df8d08e42e1762c8c7" ON "migration_full_01"."store_orders" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_9d1afd2d39d4ae16b3b28222" ON "migration_full_01"."store_orders" USING btree ("location_id","status","fulfilment");--> statement-breakpoint
CREATE INDEX "i_eef5d89becfcadc4cc42af1c" ON "migration_full_01"."store_products" USING btree ("location_id","published","position");--> statement-breakpoint
CREATE INDEX "i_4e1f8c75556d3bcd8f5050cf" ON "migration_full_01"."social_queues" USING btree ("active","next_at");--> statement-breakpoint
CREATE INDEX "i_55aa0c9c9f94b0647fd86a15" ON "migration_full_01"."store_carts" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "i_74c237ef7c5b14f3accc7dbf" ON "migration_full_01"."store_carts" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_c854551bc58e194be6e1fc0f" ON "migration_full_01"."store_carts" USING btree ("contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3cff35b13c46e6cb0839cb9a" ON "migration_full_01"."store_collections" USING btree ("location_id","slug");--> statement-breakpoint
CREATE INDEX "i_1315326349b78277d016cef5" ON "migration_full_01"."status_incidents" USING btree ("started_at");--> statement-breakpoint
CREATE INDEX "i_ab3a0f2d16003ef6d10ce326" ON "migration_full_01"."stripe_checkouts" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_b054d4fd62ad20e5dd2bc4b0" ON "migration_full_01"."stripe_checkouts" USING btree ("invoice_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0958017a18589d5f9934c058" ON "migration_full_01"."stripe_product_links" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_39ac2bee643e88b75af7e196" ON "migration_full_01"."studio_projects" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_4f254db5d78d8383a5f8d8f7" ON "migration_full_01"."studio_turns" USING btree ("project_id","created_at");--> statement-breakpoint
CREATE INDEX "i_1810a72900dd72f488ce100e" ON "migration_full_01"."studio_sites" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c8cb40f87a2471a831d988e9" ON "migration_full_01"."studio_sites" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_e8472e1783839c409e3c70bd" ON "migration_full_01"."studio_sites" USING btree ("domain");--> statement-breakpoint
CREATE INDEX "i_7557878a5d69b774a77fef39" ON "migration_full_01"."team_away" USING btree ("location_id","user_id","end_at");--> statement-breakpoint
CREATE INDEX "i_dd135da5d1cef5fa615af2ee" ON "migration_full_01"."teamchat_channels" USING btree ("location_id","kind");--> statement-breakpoint
CREATE INDEX "i_3b466143f04785e4d08db420" ON "migration_full_01"."teamcal_waitlist" USING btree ("calendar_id","start_at","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c0bcadcd1587cbfc87b9198c" ON "migration_full_01"."teamcal_waitlist" USING btree ("token");--> statement-breakpoint
CREATE UNIQUE INDEX "i_4c915ffc4b79a30882fe9451" ON "migration_full_01"."teamcal_holds" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_653bc6bd8f21cddbd01e3239" ON "migration_full_01"."teamcal_holds" USING btree ("calendar_id","status","start_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f7bdc56e6e2b1dc33a97c80c" ON "migration_full_01"."teamcal_routes" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_23d2b79c6233cc8becf9142a" ON "migration_full_01"."tasks" USING btree ("done","location_id","due_at");--> statement-breakpoint
CREATE INDEX "i_293778a2589a6c321c05d0aa" ON "migration_full_01"."tasks" USING btree ("parent_id");--> statement-breakpoint
CREATE INDEX "i_63efecab725a306730886d2f" ON "migration_full_01"."tasks" USING btree ("status_id","position");--> statement-breakpoint
CREATE INDEX "i_69d9f764465f5f4d9e906b55" ON "migration_full_01"."tasks" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_840ea66c1b914577169b9f10" ON "migration_full_01"."tasks" USING btree ("series_id");--> statement-breakpoint
CREATE INDEX "i_9ce6fe4ea3ae126d2d68d005" ON "migration_full_01"."tasks" USING btree ("section_id");--> statement-breakpoint
CREATE INDEX "i_9e9d44023d28a16614426872" ON "migration_full_01"."tasks" USING btree ("done","due_at");--> statement-breakpoint
CREATE INDEX "i_b230a91634573c14d04b78e0" ON "migration_full_01"."tasks" USING btree ("project_id","done","position");--> statement-breakpoint
CREATE INDEX "i_b762c88ae236b48a7860d9b0" ON "migration_full_01"."tasks" USING btree ("location_id","project_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_46c50287d5add6aedc3ae3da" ON "migration_full_01"."testimonial_pages" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_45544eb5bc1c5002d4c4724f" ON "migration_full_01"."teamchat_messages" USING btree ("channel_id","created_at");--> statement-breakpoint
CREATE INDEX "i_dd90a4a87ae86cd95289deee" ON "migration_full_01"."teamchat_messages" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "i_c1643158b76072dd2370f6f6" ON "migration_full_01"."teamchat_files" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "i_a8d6c2a3fb856ecf159506be" ON "migration_full_01"."ticket_events" USING btree ("ticket_id","created_at");--> statement-breakpoint
CREATE INDEX "i_46a085cc6d147e82b07c2482" ON "migration_full_01"."template_applications" USING btree ("location_id","template_id");--> statement-breakpoint
CREATE INDEX "i_60a00359f5ba659ee76d997a" ON "migration_full_01"."tickets" USING btree ("location_id","status_kind","updated_at");--> statement-breakpoint
CREATE INDEX "i_71faaef9967d1f1926038863" ON "migration_full_01"."tickets" USING btree ("contact_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_b062e623faef3f7ad3aaa3c9" ON "migration_full_01"."tickets" USING btree ("location_id","number");--> statement-breakpoint
CREATE INDEX "i_bd6b3b54e69e709fefa8dc97" ON "migration_full_01"."tickets" USING btree ("location_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "i_d13dca38626de295438690f6" ON "migration_full_01"."tickets" USING btree ("owner_id","status_kind");--> statement-breakpoint
CREATE INDEX "i_36a0c4c2c13b772521cbe287" ON "migration_full_01"."tix_events" USING btree ("location_id","starts_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_370a20a15ed4464f62cbd303" ON "migration_full_01"."tix_events" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_159ee324d4f68bb4bdf0fa0e" ON "migration_full_01"."tix_types" USING btree ("event_id","position");--> statement-breakpoint
CREATE INDEX "i_1a4ff1fb7b9a4b4ed1546b43" ON "migration_full_01"."tix_tickets" USING btree ("event_id","type_id","status");--> statement-breakpoint
CREATE INDEX "i_49d2cad1c1e1e31893ed5c11" ON "migration_full_01"."tix_tickets" USING btree ("order_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_e895c11c616dffef4ac9459a" ON "migration_full_01"."tix_tickets" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_fe494270409417cfb6e90c37" ON "migration_full_01"."tix_tickets" USING btree ("location_id","code");--> statement-breakpoint
CREATE INDEX "i_1005581e5ca8ddcc408b700b" ON "migration_full_01"."tix_orders" USING btree ("status","expires_at");--> statement-breakpoint
CREATE INDEX "i_74734a31f6915540c4eb8dd5" ON "migration_full_01"."tix_orders" USING btree ("event_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_d99ac5be8a57256f5d5fc63c" ON "migration_full_01"."tix_orders" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_e43b57b824a96c0e76e2f9d4" ON "migration_full_01"."tix_orders" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_9a46ad5fb5276a1f068d8918" ON "migration_full_01"."todoist_links" USING btree ("location_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c0d6d7b3a90e8cc3d16b3c6b" ON "migration_full_01"."todoist_links" USING btree ("todoist_id");--> statement-breakpoint
CREATE INDEX "i_38c6bd503e00107bece52ed9" ON "migration_full_01"."tracked_links" USING btree ("created_at");--> statement-breakpoint
CREATE INDEX "i_6a30cf9ab64ee62b97c310d8" ON "migration_full_01"."tracked_links" USING btree ("message_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_6ea8756ed721d022f1ae20e1" ON "migration_full_01"."umzug_connections" USING btree ("location_id","source");--> statement-breakpoint
CREATE INDEX "i_221958a12bd4b50e4a4c2569" ON "migration_full_01"."umzug_files" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_2983bf1db21c114cb6cbdc27" ON "migration_full_01"."umzug_jobs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_01826b1eae85bfdaa10087c4" ON "migration_full_01"."undo_entries" USING btree ("request_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3e0c2cd6a2322b8b87b0f496" ON "migration_full_01"."undo_entries" USING btree ("id");--> statement-breakpoint
CREATE INDEX "i_3fd95c1014564ad75c60cbc3" ON "migration_full_01"."undo_entries" USING btree ("location_id","at");--> statement-breakpoint
CREATE INDEX "i_ee8f4e3147529659ca7c7339" ON "migration_full_01"."undo_entries" USING btree ("location_id","actor_ref","seq");--> statement-breakpoint
CREATE INDEX "i_e710ec1dbab298fd4ceacfa0" ON "migration_full_01"."user_role_templates" USING btree ("template_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3cf4f971f6f65db7556714a9" ON "migration_full_01"."video_jobs" USING btree ("hook_hash");--> statement-breakpoint
CREATE INDEX "i_f359190d5c2e36bf5962badb" ON "migration_full_01"."video_jobs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_fb5ca7c46b5b325fa8e6855c" ON "migration_full_01"."video_jobs" USING btree ("status");--> statement-breakpoint
CREATE INDEX "i_93758ea7aaa25a5954327cf0" ON "migration_full_01"."video_clips" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f37bc529d8a8b597f377048c" ON "migration_full_01"."video_clips" USING btree ("job_id","os_index");--> statement-breakpoint
CREATE INDEX "i_1354666bb0054b2d7b432cd5" ON "migration_full_01"."video_recycle" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_3e6c606bacf0a273d23369fb" ON "migration_full_01"."video_recycle" USING btree ("job_id","kind");--> statement-breakpoint
CREATE INDEX "i_5af7b804c63853050d668f1e" ON "migration_full_01"."voice_ai_outbound" USING btree ("call_id");--> statement-breakpoint
CREATE INDEX "i_bfba4ed009b18eaeca22e167" ON "migration_full_01"."voice_ai_outbound" USING btree ("ended_at","created_at");--> statement-breakpoint
CREATE INDEX "i_e8625cbd6b0cefde41b7091b" ON "migration_full_01"."voice_ai_outbound" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_f4665264e13283988b9dac09" ON "migration_full_01"."video_tasks" USING btree ("location_id","kind","created_at");--> statement-breakpoint
CREATE INDEX "i_bfbd96d3afc34ecad079fe3f" ON "migration_full_01"."video_testimonials" USING btree ("location_id","status","created_at");--> statement-breakpoint
CREATE INDEX "i_b63894ba937b4ad252d4ca34" ON "migration_full_01"."video_posts" USING btree ("location_id","publish_at");--> statement-breakpoint
CREATE INDEX "i_58ef7996a18a62a9d42b17a9" ON "migration_full_01"."webauthn_credentials" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_976fba354fd2b67e0a50e5cb" ON "migration_full_01"."webauthn_credentials" USING btree ("credential_id");--> statement-breakpoint
CREATE INDEX "i_39cc20e801b742ae1321d271" ON "migration_full_01"."webinar_registrations" USING btree ("webinar_id","last_seen_at");--> statement-breakpoint
CREATE INDEX "i_5783d4785778f8774d87c4a5" ON "migration_full_01"."webinar_registrations" USING btree ("webinar_id","session_start");--> statement-breakpoint
CREATE INDEX "i_bfbf8f3bc014c35a2ada95f1" ON "migration_full_01"."webinar_registrations" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_de215693f01deaeb35a17895" ON "migration_full_01"."webinar_registrations" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_e482632c46c105c996f7954a" ON "migration_full_01"."webinar_registrations" USING btree ("webinar_id","contact_id","session_start");--> statement-breakpoint
CREATE INDEX "i_f3a320a676da9dc1ee51f579" ON "migration_full_01"."webinar_registrations" USING btree ("finalized_at","session_start");--> statement-breakpoint
CREATE INDEX "i_1b6545fe70d1fe5bf7941194" ON "migration_full_01"."voice_turns" USING btree ("location_id","at");--> statement-breakpoint
CREATE INDEX "i_846d132c46d93f02a5158226" ON "migration_full_01"."voice_turns" USING btree ("call_sid");--> statement-breakpoint
CREATE INDEX "i_a1676a246b931cf66a37363c" ON "migration_full_01"."voice_turns" USING btree ("at");--> statement-breakpoint
CREATE INDEX "i_0f4163ad7f06caa6e9586a72" ON "migration_full_01"."webinar_questions" USING btree ("registration_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8f772ab28f3f2c3444496c3b" ON "migration_full_01"."webinar_questions" USING btree ("webinar_id","created_at");--> statement-breakpoint
CREATE INDEX "i_12e60499a3ed15d85e52a988" ON "migration_full_01"."wfai_runs" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_98f5e43e84c2a7992bf0d849" ON "migration_full_01"."webinar_uploads" USING btree ("webinar_id");--> statement-breakpoint
CREATE INDEX "i_cc8329c5103516007cd4a8e6" ON "migration_full_01"."werkstatt_notices" USING btree ("user_id","read_at","created_at");--> statement-breakpoint
CREATE INDEX "i_3f01285e3454138180ee3d20" ON "migration_full_01"."webinars" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_7b14314da91a9d14de39056f" ON "migration_full_01"."webinars" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_71ce902bc959f240f8b0a391" ON "migration_full_01"."wiki_spaces" USING btree ("location_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0fc557ff20c36948864b71e3" ON "migration_full_01"."wfx_form_partials" USING btree ("form_id","key");--> statement-breakpoint
CREATE INDEX "i_54a8be811720e02753046a51" ON "migration_full_01"."wfx_form_partials" USING btree ("status","last_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_1d8b5eb762e72dc5b5e7514f" ON "migration_full_01"."wiki_shares" USING btree ("token_hash");--> statement-breakpoint
CREATE INDEX "i_2bf13b29a450f494143d1125" ON "migration_full_01"."wiki_shares" USING btree ("page_id");--> statement-breakpoint
CREATE INDEX "i_68f5bab0f1e0968de1271253" ON "migration_full_01"."wiki_comments" USING btree ("page_id","created_at");--> statement-breakpoint
CREATE INDEX "i_45de0c9a9ed3bf1997158652" ON "migration_full_01"."wiki_pages" USING btree ("location_id","title");--> statement-breakpoint
CREATE INDEX "i_b1a797b8b96fbe1e0700ee67" ON "migration_full_01"."wiki_pages" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_f59754f8423b570c1448df6f" ON "migration_full_01"."wiki_pages" USING btree ("space_id","parent_id","position");--> statement-breakpoint
CREATE INDEX "i_ef7e0426177c038339138ea2" ON "migration_full_01"."wiki_versions" USING btree ("page_id","rev");--> statement-breakpoint
CREATE INDEX "i_cfb31d039d133ec04d99f119" ON "migration_full_01"."workflow_runs" USING btree ("workflow_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_ecba91fb27dba48d10b29367" ON "migration_full_01"."workflow_runs" USING btree ("status","next_run_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a9e622d3c34cb688a66079be" ON "migration_full_01"."workflow_versions" USING btree ("workflow_id","version");--> statement-breakpoint
CREATE UNIQUE INDEX "i_6f2f58b9bdd85696906a68d8" ON "migration_full_01"."users" USING btree ("email");--> statement-breakpoint
CREATE UNIQUE INDEX "i_6f3705873a261c186fa793fa" ON "migration_full_01"."api_keys" USING btree ("key_hash");--> statement-breakpoint
CREATE INDEX "i_a8ce93fd7309ecb295fe9b73" ON "migration_full_01"."locations" USING btree ("name");--> statement-breakpoint
CREATE INDEX "i_170f0ad3ec69780d9dfd14e7" ON "migration_full_01"."contacts" USING btree ("updated_at");--> statement-breakpoint
CREATE INDEX "i_17bd950ecc884b546c044fea" ON "migration_full_01"."contacts" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_75352bbe6dc26d749bb47abf" ON "migration_full_01"."contacts" USING btree ("location_id","email");--> statement-breakpoint
CREATE INDEX "i_a79fc7b9e2cdd5f921da9f91" ON "migration_full_01"."contacts" USING btree ("location_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "i_a9d239c321b55d0327753e50" ON "migration_full_01"."contacts" USING btree ("location_id","last_activity_at");--> statement-breakpoint
CREATE INDEX "i_e78731064411402cde357f94" ON "migration_full_01"."contacts" USING btree ("location_id","phone");--> statement-breakpoint
CREATE UNIQUE INDEX "i_6886792c6881aa03a7ab6c56" ON "migration_full_01"."tag_categories" USING btree ("location_id","name");--> statement-breakpoint
CREATE UNIQUE INDEX "i_a7ac305e4aa805f07bbb419d" ON "migration_full_01"."tags" USING btree ("location_id","name");--> statement-breakpoint
CREATE INDEX "i_c2ee96b44c43d30f60db39b2" ON "migration_full_01"."tags" USING btree ("category_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_71d54f7d0234911c4420fa73" ON "migration_full_01"."custom_fields" USING btree ("location_id","key");--> statement-breakpoint
CREATE INDEX "i_333c451ee0ff7778156c9e54" ON "migration_full_01"."notes" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_d474769d854f242bad1ecd60" ON "migration_full_01"."notes" USING btree ("location_id","created_at","id");--> statement-breakpoint
CREATE INDEX "i_f5cb9e30fe84773875e3e102" ON "migration_full_01"."notes" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_d2a375003c3dcffb7a624fa4" ON "migration_full_01"."pm_statuses" USING btree ("project_id","position");--> statement-breakpoint
CREATE INDEX "i_1134e4dcc288ab339aeff582" ON "migration_full_01"."activities" USING btree ("location_id","type","created_at");--> statement-breakpoint
CREATE INDEX "i_28c1b2df380f9d798e613126" ON "migration_full_01"."activities" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_7d0a83bf14906d0cecebec98" ON "migration_full_01"."activities" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_9348b0078f9a53e016c7f240" ON "migration_full_01"."smart_lists" USING btree ("location_id","name");--> statement-breakpoint
CREATE INDEX "i_bd33d7d6d25433d6866508b2" ON "migration_full_01"."pipelines" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_496ce574bed85c821648d2f0" ON "migration_full_01"."opportunities" USING btree ("location_id","status","updated_at","value");--> statement-breakpoint
CREATE INDEX "i_710383c899bf9637158b485c" ON "migration_full_01"."opportunities" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_86950d51e896e25ac7b701e1" ON "migration_full_01"."opportunities" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_a06112b159f21dc696c32051" ON "migration_full_01"."opportunities" USING btree ("location_id","expected_close_date");--> statement-breakpoint
CREATE INDEX "i_a350f45c15d824d2c4acdfe9" ON "migration_full_01"."opportunities" USING btree ("contact_id","status","pipeline_id","stage_id");--> statement-breakpoint
CREATE INDEX "i_be100114db6f1e99b76595e4" ON "migration_full_01"."opportunities" USING btree ("pipeline_id","stage_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_8322f0bb9f7aea824575e487" ON "migration_full_01"."calendars" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_39869936f177205a38bd136f" ON "migration_full_01"."appointment_series" USING btree ("location_id","status");--> statement-breakpoint
CREATE INDEX "i_c4a6bcf4fe8237aeab5ac6af" ON "migration_full_01"."appointment_series" USING btree ("status","generated_until");--> statement-breakpoint
CREATE INDEX "i_438fba45addb143683d4e0e7" ON "migration_full_01"."appointments" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_54209901682f022b5f2b34f6" ON "migration_full_01"."appointments" USING btree ("location_id","assignee_id","start_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c8fa0d20b924216ca4a26521" ON "migration_full_01"."appointments" USING btree ("manage_token");--> statement-breakpoint
CREATE INDEX "i_d14b5c2a2dd7abf6ac48e448" ON "migration_full_01"."appointments" USING btree ("location_id","start_at");--> statement-breakpoint
CREATE INDEX "i_d4695100e36c20bd11bd2f1a" ON "migration_full_01"."appointments" USING btree ("calendar_id","start_at");--> statement-breakpoint
CREATE INDEX "i_dbdce7d5daf97d6f2bbd47c4" ON "migration_full_01"."appointments" USING btree ("status","start_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0cb9a94d7ab28b2379e99aaf" ON "migration_full_01"."funnels" USING btree ("domain");--> statement-breakpoint
CREATE UNIQUE INDEX "i_78b9b75eb09ccded14898f12" ON "migration_full_01"."funnels" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_c99224797843cc705e02173b" ON "migration_full_01"."funnels" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_4136dcac3c0f6f493ba93b47" ON "migration_full_01"."messages" USING btree ("location_id","direction","created_at");--> statement-breakpoint
CREATE INDEX "i_6d58112578d4041f8754eaa4" ON "migration_full_01"."messages" USING btree ("contact_id","direction","created_at");--> statement-breakpoint
CREATE INDEX "i_7cedb60cc3558d0d7c84ca96" ON "migration_full_01"."messages" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_80c527dae02ab4aa66896fa6" ON "migration_full_01"."messages" USING btree ("conversation_id","created_at");--> statement-breakpoint
CREATE INDEX "i_e1c5572491bc0c7087eeb253" ON "migration_full_01"."messages" USING btree ("contact_id","created_at");--> statement-breakpoint
CREATE INDEX "i_5ea6cc7f2dcf3b6bddeb7c77" ON "migration_full_01"."workflow_folders" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_170faa526274240d63ccec7d" ON "migration_full_01"."workflows" USING btree ("folder_id");--> statement-breakpoint
CREATE INDEX "i_01ba2e9a1190c70a9d387266" ON "migration_full_01"."campaigns" USING btree ("location_id","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_4563a74279c83e8f45c49d4b" ON "migration_full_01"."review_requests" USING btree ("token");--> statement-breakpoint
CREATE INDEX "i_fd63ab775f8ac6f7ea6020fc" ON "migration_full_01"."review_requests" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_2d86785468d0700ef58435c5" ON "migration_full_01"."trigger_links" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_6a39c472785227d65529ef9f" ON "migration_full_01"."email_events" USING btree ("at");--> statement-breakpoint
CREATE INDEX "i_6c49c9cee6ef57b9ae7599bd" ON "migration_full_01"."email_events" USING btree ("message_id","at");--> statement-breakpoint
CREATE INDEX "i_f6763c9878eeba0f6e585203" ON "migration_full_01"."email_events" USING btree ("location_id","at");--> statement-breakpoint
CREATE INDEX "i_07cc9285aaf911c03e741439" ON "migration_full_01"."a2ui_surfaces" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "i_b73e43b9e1d8de3be542e425" ON "migration_full_01"."docs" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_e7a5af51e53abeff591a8f5d" ON "migration_full_01"."docs" USING btree ("url");--> statement-breakpoint
CREATE INDEX "i_898fa491709743d468f78398" ON "migration_full_01"."ai_calls" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8c16a0fceaece6254d18017f" ON "migration_full_01"."push_subscriptions" USING btree ("user_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_bb272dc0c247ee6f09aae9b8" ON "migration_full_01"."push_subscriptions" USING btree ("endpoint");--> statement-breakpoint
CREATE INDEX "i_515ed51cbef001234c3f5218" ON "migration_full_01"."voice_ai_sessions" USING btree ("location_id","started_at");--> statement-breakpoint
CREATE INDEX "i_78c73eb9d232beea97898b34" ON "migration_full_01"."voice_ai_sessions" USING btree ("ended_at","last_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f9db60596b755ae4a724bcf7" ON "migration_full_01"."voice_ai_sessions" USING btree ("location_id","call_sid");--> statement-breakpoint
CREATE INDEX "i_aecab26f722e4f619acaf5c8" ON "migration_full_01"."blog_posts" USING btree ("funnel_id","status","published_at");--> statement-breakpoint
CREATE INDEX "i_c5442a4b6fdbd7fee5855744" ON "migration_full_01"."blog_posts" USING btree ("status","publish_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_f389835f8ba79d9dcc2bdc52" ON "migration_full_01"."blog_posts" USING btree ("funnel_id","slug");--> statement-breakpoint
CREATE INDEX "i_0cddc997cf0ae87f9955cfe4" ON "migration_full_01"."course_lessons" USING btree ("location_id","updated_at","id");--> statement-breakpoint
CREATE INDEX "i_13d010b5334f6e74b8346b3e" ON "migration_full_01"."course_lessons" USING btree ("course_id","position");--> statement-breakpoint
CREATE UNIQUE INDEX "i_c48e475db42d564b34364ea2" ON "migration_full_01"."ab_variants" USING btree ("test_id","key");--> statement-breakpoint
CREATE INDEX "i_19084fdfa377d28074d75312" ON "migration_full_01"."saas_subscriptions" USING btree ("stripe_subscription");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9e10055ab1ccb2c10580b423" ON "migration_full_01"."community_groups" USING btree ("location_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "i_86a6f242e103896cf38355eb" ON "migration_full_01"."community_channels" USING btree ("group_id","slug");--> statement-breakpoint
CREATE UNIQUE INDEX "i_9e43645e08f5bd09cc9ff427" ON "migration_full_01"."affiliate_programs" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_8fdfd2fca98b709b008c5765" ON "migration_full_01"."record_notes" USING btree ("record_id","created_at");--> statement-breakpoint
CREATE INDEX "i_01dc08490dfab99379b0560c" ON "migration_full_01"."companies" USING btree ("location_id","updated_at");--> statement-breakpoint
CREATE INDEX "i_6de8a552336b9d64f29cabca" ON "migration_full_01"."companies" USING btree ("location_id","domain");--> statement-breakpoint
CREATE INDEX "i_861041532a48d292a987e118" ON "migration_full_01"."companies" USING btree ("location_id","external_source","external_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_b09cbab9dbe5298d667b1bb3" ON "migration_full_01"."push_relay_devices" USING btree ("instance_id","token_hash");--> statement-breakpoint
CREATE INDEX "i_88d2f586219856801771d037" ON "migration_full_01"."rest_hooks" USING btree ("location_id","event","status");--> statement-breakpoint
CREATE UNIQUE INDEX "i_559482eda70bd8edebc9daed" ON "migration_full_01"."sso_providers" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_3a0c67b4e5159b7560c6a305" ON "migration_full_01"."agent_conversations" USING btree ("user_id","location_id","updated_at");--> statement-breakpoint
CREATE UNIQUE INDEX "i_0f98eff8814ec5774da4d87e" ON "migration_full_01"."plugins" USING btree ("slug");--> statement-breakpoint
CREATE INDEX "i_018e74242690c1a03c64f6aa" ON "migration_full_01"."werkstatt_builds" USING btree ("status","updated_at");--> statement-breakpoint
CREATE INDEX "i_4f1f5617b5ffa8ccaddc7b15" ON "migration_full_01"."werkstatt_builds" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_0653720f636aaf00f0ca2cc5" ON "migration_full_01"."mcp_calls" USING btree ("server_id","created_at");--> statement-breakpoint
CREATE INDEX "i_97857d5dc1723908e78fd1e0" ON "migration_full_01"."mcp_calls" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_8a70a2246ed13d1fa686c249" ON "migration_full_01"."wfx_split" USING btree ("workflow_id","step_id","contact_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_ac7a972d19882d948e1b7671" ON "migration_full_01"."wfx_split" USING btree ("run_id","step_id");--> statement-breakpoint
CREATE INDEX "i_c69b17787ef27e05818d82a3" ON "migration_full_01"."pm_custom_fields" USING btree ("location_id","project_id");--> statement-breakpoint
CREATE INDEX "i_6e4b4019762251cd07187e77" ON "migration_full_01"."sales_teams" USING btree ("location_id");--> statement-breakpoint
CREATE UNIQUE INDEX "i_2659f15b697e9d7ea906d67b" ON "migration_full_01"."cloud_tenants" USING btree ("slug");--> statement-breakpoint
CREATE UNIQUE INDEX "i_44a80902b195577ae5f9896c" ON "migration_full_01"."cloud_tenants" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_adfb37956b49e0e9de800adb" ON "migration_full_01"."cloud_locations" USING btree ("tenant_id");--> statement-breakpoint
CREATE INDEX "i_a247f10b0e4ba1e58db7207d" ON "migration_full_01"."status_updates" USING btree ("incident_id","at");--> statement-breakpoint
CREATE INDEX "i_0bea9bb35f6eabd5aeb6fd9e" ON "migration_full_01"."course_path_items" USING btree ("course_id");--> statement-breakpoint
CREATE INDEX "i_91e4dae758f25390ca2152d6" ON "migration_full_01"."oauth_calendar_links" USING btree ("calendar_id");--> statement-breakpoint
CREATE INDEX "i_0cf3a965d5b71afddcdb25a8" ON "migration_full_01"."pm_assignees" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "i_d45197b3a7a989f84f634ea3" ON "migration_full_01"."pm_watchers" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "i_c28f4c2cacd5dbb8044fe535" ON "migration_full_01"."wfx_fired" USING btree ("at");--> statement-breakpoint
CREATE INDEX "i_1ab2698e0c725e18ceb1de34" ON "migration_full_01"."community_active_days" USING btree ("group_id","day");--> statement-breakpoint
CREATE INDEX "i_dde2ba9021679815757ac5e0" ON "migration_full_01"."channel_seen" USING btree ("at");--> statement-breakpoint
CREATE INDEX "i_7e994049db5b67cda7337079" ON "migration_full_01"."inv_stock" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_eb4b0b18bf8a5a00e5482c87" ON "migration_full_01"."community_event_attendance" USING btree ("group_id","contact_id");--> statement-breakpoint
CREATE INDEX "i_2714e34dc67f11d1b8c30948" ON "migration_full_01"."feedback_links" USING btree ("user_id","created_at");--> statement-breakpoint
CREATE INDEX "i_7fe175d5ba57887fffd534ab" ON "migration_full_01"."pay_refs" USING btree ("location_id");--> statement-breakpoint
CREATE INDEX "i_cb41e6ee7edef419dbe150c2" ON "migration_full_01"."pay_refs" USING btree ("session_id");--> statement-breakpoint
CREATE INDEX "i_94f126caa11b818451747edd" ON "migration_full_01"."sales_team_members" USING btree ("user_id","location_id");--> statement-breakpoint
CREATE INDEX "i_9cfdf2b5f619c1c50963ef42" ON "migration_full_01"."social_comment_authors" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_d53496ea775c16a002c27bd9" ON "migration_full_01"."slack_threads" USING btree ("location_id","slack_channel","thread_ts");--> statement-breakpoint
CREATE INDEX "i_e7e16a5d8628fd1519981e32" ON "migration_full_01"."ab_assignments" USING btree ("visitor");--> statement-breakpoint
CREATE INDEX "i_d868a2e064dfb8e26902ed9b" ON "migration_full_01"."xr_layouts" USING btree ("kind","subject_id");--> statement-breakpoint
CREATE INDEX "i_b6f6df698a30c840c56116ac" ON "migration_full_01"."site_misses" USING btree ("location_id","last_at");--> statement-breakpoint
CREATE INDEX "i_15bba2d4e55dc55b2f40af1b" ON "migration_full_01"."teamchat_members" USING btree ("user_id");--> statement-breakpoint
CREATE INDEX "i_f99edf6a0f3c4a008206769a" ON "migration_full_01"."webinar_votes" USING btree ("webinar_id","poll_id");--> statement-breakpoint
CREATE INDEX "i_55bab8505f08ee8ad731850e" ON "migration_full_01"."community_badge_awards" USING btree ("contact_id","group_id");--> statement-breakpoint
CREATE INDEX "i_4520d120b8766124aeff5338" ON "migration_full_01"."course_path_members" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_767594a379ea2fa798ba8dc3" ON "migration_full_01"."meta_identities" USING btree ("contact_id","channel");--> statement-breakpoint
CREATE INDEX "i_365a8091ab18faf6bc61347f" ON "migration_full_01"."campaign_recipients" USING btree ("campaign_id","status","send_at");--> statement-breakpoint
CREATE INDEX "i_f1ab7ca0992cf74fa7a6f99e" ON "migration_full_01"."google_leads" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_169a02e53c4315ad05c4071c" ON "migration_full_01"."umzug_ids" USING btree ("location_id","local_id");--> statement-breakpoint
CREATE INDEX "i_dfc186a7a841166b67d6afa9" ON "migration_full_01"."course_playback" USING btree ("lesson_id");--> statement-breakpoint
CREATE INDEX "i_068d371402918cd80142a54d" ON "migration_full_01"."canvas_elements" USING btree ("board_id","seq");--> statement-breakpoint
CREATE INDEX "i_ef5f0243859458b5961b0c71" ON "migration_full_01"."community_challenge_members" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_7b0f558e2d92d3e6ae3e308c" ON "migration_full_01"."lead_scores" USING btree ("contact_id");--> statement-breakpoint
CREATE INDEX "i_ae23d29148c3e52f04e1f49b" ON "migration_full_01"."lead_scores" USING btree ("model_id","score");--> statement-breakpoint
CREATE INDEX "i_3b843aed485609f41efe0ae4" ON "migration_full_01"."channel_identities" USING btree ("contact_id","channel");--> statement-breakpoint
CREATE UNIQUE INDEX "i_7e707587b292c7afd142fd9c" ON "migration_full_01"."community_profiles" USING btree ("location_id","handle");--> statement-breakpoint
CREATE INDEX "i_34b5669feaf5e216ba83bb84" ON "migration_full_01"."ads_leads" USING btree ("location_id","created_at");--> statement-breakpoint
CREATE INDEX "i_5529c7b24e39b804f113ed85" ON "migration_full_01"."site_hits" USING btree ("funnel_id","day");--> statement-breakpoint
CREATE INDEX "i_14fbdbb25b9436b322dfed0c" ON "migration_full_01"."oauth_event_map" USING btree ("connection_id","external_event_id");--> statement-breakpoint
CREATE INDEX "i_3546c4c080ae966f3d735dea" ON "migration_full_01"."mailbox_messages" USING btree ("message_id");--> statement-breakpoint
CREATE INDEX "i_c02130077dcdfa9190889313" ON "migration_full_01"."mailbox_messages" USING btree ("mailbox_id","folder");--> statement-breakpoint
CREATE INDEX "i_f0db502ebe0c47e8550e3d08" ON "migration_full_01"."mailbox_messages" USING btree ("conversation_id","location_id");

