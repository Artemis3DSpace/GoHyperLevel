-- Literal defaults from the read-only SQLite migration inventory.
-- Review unsupported defaults separately.
ALTER TABLE "migration_full_01"."a2ui_surfaces" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."a2ui_surfaces" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_tests" ALTER COLUMN "goal" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_tests" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ALTER COLUMN "archived" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ALTER COLUMN "blocks" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ALTER COLUMN "is_control" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ALTER COLUMN "seo" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ab_variants" ALTER COLUMN "weight" SET DEFAULT 50;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "decided_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "decision" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "good_faith" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "ip_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "reporter_email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "reporter_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."abuse_reports" ALTER COLUMN "status" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_progress" ALTER COLUMN "done" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_progress" ALTER COLUMN "max_step" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_progress" ALTER COLUMN "step" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_progress" ALTER COLUMN "total" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."academy_state" ALTER COLUMN "step" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_accounts" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_accounts" ALTER COLUMN "auto_tax" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_accounts" ALTER COLUMN "custom" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_accounts" ALTER COLUMN "grp" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_accounts" ALTER COLUMN "kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_audit" ALTER COLUMN "actor" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_audit" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_imports" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_imports" ALTER COLUMN "new_txns" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_imports" ALTER COLUMN "txns" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "account_iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "bank_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "counterparty" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "counterparty_iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "end_to_end_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "match" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "purpose" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_bank_txns" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_documents" ALTER COLUMN "source" SET DEFAULT 'receipt';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_entries" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_entries" ALTER COLUMN "doc_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_entries" ALTER COLUMN "party_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_entries" ALTER COLUMN "prev_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_entries" ALTER COLUMN "source" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_lines" ALTER COLUMN "is_tax" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_lines" ALTER COLUMN "tax_code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_lines" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_periods" ALTER COLUMN "locked_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "account" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "credit_note" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "extraction" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "from_email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "invoice_no" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "lines" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "payment" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "reverse_charge" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "source" SET DEFAULT 'upload';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "status" SET DEFAULT 'inbox';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "supplier" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "supplier_key" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_receipts" ALTER COLUMN "supplier_vat_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."acc_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."activities" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_accounts" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_accounts" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_accounts" ALTER COLUMN "secrets" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_activity" ALTER COLUMN "actor" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_activity" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "campaign_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "decided_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "payload" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "requested_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "requested_via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "result" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_approvals" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_audiences" ALTER COLUMN "platform_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_audiences" ALTER COLUMN "sent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_audiences" ALTER COLUMN "skipped" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_audiences" ALTER COLUMN "spec" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_audiences" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_campaigns" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_campaigns" ALTER COLUMN "remote" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_campaigns" ALTER COLUMN "spec" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_campaigns" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_capi_log" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ALTER COLUMN "campaign_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ALTER COLUMN "clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ALTER COLUMN "impressions" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ALTER COLUMN "leads" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_daily" ALTER COLUMN "spend_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ALTER COLUMN "click_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ALTER COLUMN "currency" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_queue" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_settings" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_settings" ALTER COLUMN "enabled" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_gconv_settings" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leadforms" ALTER COLUMN "form_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leadforms" ALTER COLUMN "spec" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leadforms" ALTER COLUMN "status" SET DEFAULT 'ready';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "ad_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "campaign_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "campaign_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "form_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "page_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_leads" ALTER COLUMN "source" SET DEFAULT 'webhook';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_oauth_pending" ALTER COLUMN "lead_ads" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_remote" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_remote" ALTER COLUMN "objective" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_remote" ALTER COLUMN "raw_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_remote" ALTER COLUMN "status" SET DEFAULT 'other';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rule_log" ALTER COLUMN "campaign_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rule_log" ALTER COLUMN "result" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "action" SET DEFAULT 'pause';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "campaign_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "min_spend_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "platform" SET DEFAULT 'all';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "times_triggered" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_rules" ALTER COLUMN "window_days" SET DEFAULT 3;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ads_settings" ALTER COLUMN "max_daily_budget_cents" SET DEFAULT 50000;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ALTER COLUMN "counted" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ALTER COLUMN "ip_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ALTER COLUMN "landing" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ALTER COLUMN "referrer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_clicks" ALTER COLUMN "visitor_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ALTER COLUMN "base_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ALTER COLUMN "kind" SET DEFAULT 'sale';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_commissions" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_payouts" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_payouts" ALTER COLUMN "method" SET DEFAULT 'sepa';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_payouts" ALTER COLUMN "reference" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_payouts" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "attribution" SET DEFAULT 'last';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "auto_approve" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "commission_type" SET DEFAULT 'percent';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "commission_value" SET DEFAULT 20;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "cookie_days" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "hold_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "landing_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "payout_threshold_cents" SET DEFAULT 5000;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "public_signup" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "recurring" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliate_programs" ALTER COLUMN "terms" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "bic" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "login_ip_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "payout_method" SET DEFAULT 'sepa';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "paypal_email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "source" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."affiliates" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_api_keys" ALTER COLUMN "scope" SET DEFAULT 'write';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banners" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banners" ALTER COLUMN "dismissible" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banners" ALTER COLUMN "link_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banners" ALTER COLUMN "link_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banners" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agency_banners" ALTER COLUMN "tone" SET DEFAULT 'info';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_ai_runs" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_ai_runs" ALTER COLUMN "prompt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_ai_runs" ALTER COLUMN "result" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_ai_runs" ALTER COLUMN "status" SET DEFAULT 'ok';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ALTER COLUMN "cli" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ALTER COLUMN "clis" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_devices" ALTER COLUMN "version" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_jobs" ALTER COLUMN "cli" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_jobs" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_bridge_jobs" ALTER COLUMN "status" SET DEFAULT 'queued';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "connection" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "input_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "messages" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "output_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "source" SET DEFAULT 'chat';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "status" SET DEFAULT 'idle';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_conversations" ALTER COLUMN "ui" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_events" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_gpt_keys" ALTER COLUMN "allow_sensitive" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_gpt_keys" ALTER COLUMN "allow_write" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_gpt_keys" ALTER COLUMN "tools" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_location_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_pending" ALTER COLUMN "kind" SET DEFAULT 'loop';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_pending" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_pending" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_pending" ALTER COLUMN "target" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "input_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "output_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "status" SET DEFAULT 'running';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "steps" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agent_runs" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "color" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "confirm_sensitive" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "connection_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "emoji" SET DEFAULT '🤖';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "instructions" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "knowledge" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "max_steps" SET DEFAULT 12;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "memory" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "mode" SET DEFAULT 'ask';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "responder" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "schedule_state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "schedules" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "starters" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "template" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "visibility" SET DEFAULT 'private';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."agents" ALTER COLUMN "web_fetch" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_booking_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "cache_read_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "cache_write_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "input_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_calls" ALTER COLUMN "output_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connection_usage" ALTER COLUMN "calls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connection_usage" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connection_usage" ALTER COLUMN "input_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connection_usage" ALTER COLUMN "output_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "auth_header" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "auth_style" SET DEFAULT 'bearer';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "base_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "capabilities" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "models" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "options" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_connections" ALTER COLUMN "status_message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ALTER COLUMN "bot_replies" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ALTER COLUMN "bot_status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ALTER COLUMN "handoff_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ALTER COLUMN "next_step" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_conversations" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_effort" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_provider_settings" ALTER COLUMN "openai_model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_provider_settings" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_routing" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscription_pending" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscription_pending" ALTER COLUMN "client_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "client_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "plan" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "scopes" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "status" SET DEFAULT 'connected';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "status_message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "uses" SET DEFAULT '{"agent":true,"assistant":true,"werkstatt":true}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ai_subscriptions" ALTER COLUMN "werkstatt_model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."api_keys" ALTER COLUMN "scope" SET DEFAULT 'write';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."app_directory" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."app_directory" ALTER COLUMN "source" SET DEFAULT 'admin';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."app_push_tokens" ALTER COLUMN "app_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."app_push_tokens" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_guests" ALTER COLUMN "state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_series" ALTER COLUMN "blocked" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_series" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointment_series" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "cancel_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "meeting_state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "reminder_sent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "reminders_sent" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "series_exception" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."appointments" ALTER COLUMN "status" SET DEFAULT 'confirmed';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "feedback" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "file_mime" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "file_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "file_path" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "reviewer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "status" SET DEFAULT 'submitted';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignment_submissions" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ALTER COLUMN "gate" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ALTER COLUMN "instructions" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ALTER COLUMN "kind" SET DEFAULT 'both';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ALTER COLUMN "pass_required" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."assignments" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."associations" ALTER COLUMN "labels" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."associations" ALTER COLUMN "primary_of" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "first_campaign" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "first_medium" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "first_source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "last_campaign" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "last_medium" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "last_source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_contacts" ALTER COLUMN "touches" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "campaign" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "channel" SET DEFAULT 'direct';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "click_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "content" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "fbclid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "gclid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "kind" SET DEFAULT 'visit';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "landing_page" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "medium" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "referrer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."attribution_touches" ALTER COLUMN "term" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."audit_log" ALTER COLUMN "actor" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."audit_log" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."audit_log" ALTER COLUMN "route" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."audit_log" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."audit_log" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."auth_identities" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."auth_identities" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."auth_tickets" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."auth_tickets" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."backup_runs" ALTER COLUMN "bytes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."backup_runs" ALTER COLUMN "detail" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."backup_runs" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."backup_runs" ALTER COLUMN "files_uploaded" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."backup_runs" ALTER COLUMN "stamp" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connection_accounts" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connection_accounts" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connection_accounts" ALTER COLUMN "iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connection_accounts" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connections" ALTER COLUMN "provider" SET DEFAULT 'enablebanking';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connections" ALTER COLUMN "psu_type" SET DEFAULT 'business';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."bank_connections" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."billing_product_settings" ALTER COLUMN "allow_cancel" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."billing_product_settings" ALTER COLUMN "allow_pause" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."billing_product_settings" ALTER COLUMN "cancel_mode" SET DEFAULT 'period_end';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."billing_product_settings" ALTER COLUMN "switch_to" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ALTER COLUMN "blocked_calls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ALTER COLUMN "blocked_messages" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ALTER COLUMN "reason" SET DEFAULT 'spam';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blocked_contacts" ALTER COLUMN "source" SET DEFAULT 'inbox';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "author" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "content" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "cover_image" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "excerpt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "seo" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."blog_posts" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_prefs" ALTER COLUMN "auto_apply" SET DEFAULT 'layout';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ALTER COLUMN "prompt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ALTER COLUMN "risk" SET DEFAULT 'normal';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ALTER COLUMN "unsupported" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_proposals" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "accent" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "category" SET DEFAULT 'sonstiges';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "icon" SET DEFAULT 'boards';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "installs" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "owner_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "scope" SET DEFAULT 'location';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_templates" ALTER COLUMN "version" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ALTER COLUMN "actor_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ALTER COLUMN "ops" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ALTER COLUMN "prompt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."board_versions" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "accent" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "head" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "icon" SET DEFAULT 'boards';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "owner_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "redo" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "scope" SET DEFAULT 'personal';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "seq" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "team_access" SET DEFAULT 'view';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "template_key" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."boards" ALTER COLUMN "updated_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "action" SET DEFAULT 'push';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "remote_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "remote_total_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "stage" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_jobs" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ALTER COLUMN "hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ALTER COLUMN "last_test_result" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ALTER COLUMN "options" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."books_sync_settings" ALTER COLUMN "secret_sealed" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_coupons" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_coupons" ALTER COLUMN "kind" SET DEFAULT 'percent';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_coupons" ALTER COLUMN "uses" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ALTER COLUMN "bump_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ALTER COLUMN "bump_title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ALTER COLUMN "stripe_promo" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ALTER COLUMN "upsell_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_offers" ALTER COLUMN "upsell_title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_upsells" ALTER COLUMN "carry" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_upsells" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_upsells" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."buy_upsells" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calc_scenarios" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calc_scenarios" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calc_scenarios" ALTER COLUMN "summary" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "availability" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "buffer" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "color" SET DEFAULT '#2563eb';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "duration" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "interval" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "max_days" SET DEFAULT 60;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "min_notice" SET DEFAULT 4;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calendars" ALTER COLUMN "timezone" SET DEFAULT 'Europe/Berlin';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_audio" ALTER COLUMN "bytes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_audio" ALTER COLUMN "duration_s" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_audio" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_groups" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_groups" ALTER COLUMN "kind" SET DEFAULT 'queue';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "action_items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "ai_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "audio_bytes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "audio_file" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "consent_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "duration_s" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "language" SET DEFAULT 'de';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "metrics" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "next_step" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "objections" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "separated" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "status" SET DEFAULT 'queued';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "topics" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "transcript" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel" ALTER COLUMN "utterances" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_intel_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_recording_purges" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_recording_purges" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_schedules" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scorecards" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scorecards" ALTER COLUMN "criteria" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scorecards" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ALTER COLUMN "ai_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ALTER COLUMN "ai_scores" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ALTER COLUMN "comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ALTER COLUMN "review" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scores" ALTER COLUMN "status" SET DEFAULT 'ai';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scripts" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scripts" ALTER COLUMN "dialer_list_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scripts" ALTER COLUMN "pipeline_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_scripts" ALTER COLUMN "steps" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_transfers" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_transfers" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_transfers" ALTER COLUMN "status" SET DEFAULT 'ringing';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."call_transfers" ALTER COLUMN "target_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_id_settings" ALTER COLUMN "default_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_ids" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_ids" ALTER COLUMN "friendly_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_ids" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."caller_ids" ALTER COLUMN "validation_code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "answered" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "attr_campaign" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "attr_medium" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "attr_source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "consent_announced" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "disposition" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "duration" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "from_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "recording_channels" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "route_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "route_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "route_node" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "route_path" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "to_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "transcription" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "voicemail_box" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."calls" ALTER COLUMN "wait_seconds" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaign_recipients" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaign_recipients" ALTER COLUMN "variant" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "body_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "channel" SET DEFAULT 'email';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "filter" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "is_html" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "send_mode" SET DEFAULT 'now';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "sender_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."campaigns" ALTER COLUMN "throttle_sent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "element_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "owner_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "seq" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "team_access" SET DEFAULT 'edit';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_boards" ALTER COLUMN "updated_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_comments" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_comments" ALTER COLUMN "mentions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_comments" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_elements" ALTER COLUMN "deleted" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_elements" ALTER COLUMN "seq" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_elements" ALTER COLUMN "updated_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_elements" ALTER COLUMN "version" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_elements" ALTER COLUMN "z" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_members" ALTER COLUMN "role" SET DEFAULT 'edit';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_shares" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_shares" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_shares" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ALTER COLUMN "auto" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ALTER COLUMN "element_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."canvas_snapshots" ALTER COLUMN "seq" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ALTER COLUMN "issue_on" SET DEFAULT 'completion';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificate_templates" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ALTER COLUMN "course_title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ALTER COLUMN "recipient_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ALTER COLUMN "revoked_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."certificates" ALTER COLUMN "source" SET DEFAULT 'auto';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_accounts" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_accounts" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_accounts" ALTER COLUMN "info" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_accounts" ALTER COLUMN "secrets" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_identities" ALTER COLUMN "chat_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_identities" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_identities" ALTER COLUMN "handle" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."channel_identities" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."chat_visitors" ALTER COLUMN "page" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "button_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "ip_net" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "terms_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "ua_digest" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "waiver_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."checkout_acceptances" ALTER COLUMN "withdrawal_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_abuse_flags" ALTER COLUMN "sending_auto" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_abuse_flags" ALTER COLUMN "sending_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_abuse_flags" ALTER COLUMN "sites_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_abuse_flags" ALTER COLUMN "suspend_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_acceptances" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_events" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ALTER COLUMN "amount_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ALTER COLUMN "hosted_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ALTER COLUMN "number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ALTER COLUMN "pdf_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_invoices" ALTER COLUMN "status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_legal" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_locations" ALTER COLUMN "role" SET DEFAULT 'client';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_mails" ALTER COLUMN "ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_members" ALTER COLUMN "all_locations" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_members" ALTER COLUMN "role" SET DEFAULT 'member';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "browser_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "coupon" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "google_nonce" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "google_state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "google_sub" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "google_verifier" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "interval" SET DEFAULT 'month';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "legal" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "password_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_signups" ALTER COLUMN "verify_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "cancel_comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "cancel_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "comped" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "coupon" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "deletion_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_tenants" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_waitlist" ALTER COLUMN "ip_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_waitlist" ALTER COLUMN "lang" SET DEFAULT 'de';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_waitlist" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_waitlist" ALTER COLUMN "plan" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cloud_waitlist" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ALTER COLUMN "external_media" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ALTER COLUMN "ip_net" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ALTER COLUMN "marketing" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ALTER COLUMN "page" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ALTER COLUMN "statistics" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cmp_log" ALTER COLUMN "ua_digest" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_accounts" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_accounts" ALTER COLUMN "hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_deletions" ALTER COLUMN "after_cognify" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_deletions" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_deletions" ALTER COLUMN "data_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_deletions" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_items" ALTER COLUMN "chars" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_items" ALTER COLUMN "source_rev" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_memories" ALTER COLUMN "created_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_settings" ALTER COLUMN "enabled" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_settings" ALTER COLUMN "members_ask" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_settings" ALTER COLUMN "redact" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_settings" ALTER COLUMN "types" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "cursor" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "dataset_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "dirty" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "phase" SET DEFAULT 'idle';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."cognee_state" ALTER COLUMN "skipped" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badge_awards" ALTER COLUMN "awarded_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badge_awards" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ALTER COLUMN "color" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ALTER COLUMN "emoji" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ALTER COLUMN "points" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_badges" ALTER COLUMN "rule" SET DEFAULT '{"type":"manual","value":0}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ALTER COLUMN "channels" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ALTER COLUMN "push_devices" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ALTER COLUMN "recipients" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ALTER COLUMN "segment" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_broadcasts" ALTER COLUMN "status" SET DEFAULT 'sent';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_checkins" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ALTER COLUMN "best_streak" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ALTER COLUMN "checkins" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ALTER COLUMN "last_day" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_members" ALTER COLUMN "streak" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenge_tasks" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "emoji" SET DEFAULT '🔥';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "goal_days" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "last_reminder_day" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "reminder_hour" SET DEFAULT 18;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "require_note" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_challenges" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channel_rules" ALTER COLUMN "min_level" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channel_rules" ALTER COLUMN "tier_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ALTER COLUMN "admin_only" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ALTER COLUMN "category" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ALTER COLUMN "emoji" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_channels" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ALTER COLUMN "like_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_comments" ALTER COLUMN "status" SET DEFAULT 'visible';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_config" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ALTER COLUMN "duration" SET DEFAULT 'once';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_coupons" ALTER COLUMN "uses" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_messages" ALTER COLUMN "sender_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_messages" ALTER COLUMN "status" SET DEFAULT 'visible';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ALTER COLUMN "action" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ALTER COLUMN "resolved_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_reports" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_dm_threads" ALTER COLUMN "last_preview" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_ext" ALTER COLUMN "live" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_ext" ALTER COLUMN "recording_post_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_event_ext" ALTER COLUMN "room" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_events" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_events" ALTER COLUMN "link" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_ext" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ALTER COLUMN "access" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ALTER COLUMN "cover_image" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_groups" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ALTER COLUMN "skip_approval" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_invites" ALTER COLUMN "uses" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_leaderboard_archive" ALTER COLUMN "rows" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_members" ALTER COLUMN "ban_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_members" ALTER COLUMN "banned_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_members" ALTER COLUMN "level" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "answers" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "approved_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "billing" SET DEFAULT 'free';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "consent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "coupon_code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "left_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_memberships" ALTER COLUMN "source" SET DEFAULT 'join';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_notifications" ALTER COLUMN "actor" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "about" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "approval" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "category" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "consent_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "cover_image" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "discoverable" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "enabled" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "indexable" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "privacy_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "questions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "seo_description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "seo_title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "show_admins" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "show_member_count" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "stripe_promo" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "success_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "tagline" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "terms_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_pages" ALTER COLUMN "video_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "file" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "filename" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "level" SET DEFAULT 2;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "mime" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_perks" ALTER COLUMN "size" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_points" ALTER COLUMN "actor_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_points" ALTER COLUMN "target_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_polls" ALTER COLUMN "multi" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_post_ext" ALTER COLUMN "gif_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_post_ext" ALTER COLUMN "video" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "comment_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "hidden_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "images" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "like_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "pinned" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "status" SET DEFAULT 'visible';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_posts" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "city" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "country" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "headline" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "links" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "show_activity" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "show_on_map" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profile_ext" ALTER COLUMN "show_online" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profiles" ALTER COLUMN "bio" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_profiles" ALTER COLUMN "digest" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ALTER COLUMN "announcements" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ALTER COLUMN "dms" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ALTER COLUMN "mentions" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ALTER COLUMN "posts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_push_prefs" ALTER COLUMN "replies" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ALTER COLUMN "action" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ALTER COLUMN "resolved_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_reports" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_roles" ALTER COLUMN "granted_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "course_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "features" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "grace_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "highlight" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_tiers" ALTER COLUMN "trial_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_videos" ALTER COLUMN "received" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."community_videos" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ALTER COLUMN "kind" SET DEFAULT 'scheduled';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ALTER COLUMN "say" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ALTER COLUMN "sig" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ALTER COLUMN "slot" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_checkins" ALTER COLUMN "source" SET DEFAULT 'rules';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_defaults" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_events" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_events" ALTER COLUMN "say" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_events" ALTER COLUMN "status" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_events" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_memory" ALTER COLUMN "sig" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_memory" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_runs" ALTER COLUMN "say" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_growth_runs" ALTER COLUMN "sig" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_prefs" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_prefs" ALTER COLUMN "last_sig" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "entity_key" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "origin" SET DEFAULT 'checkin';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "say" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "source" SET DEFAULT 'rules';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "status" SET DEFAULT 'offered';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."companion_suggestions" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_calls" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_calls" ALTER COLUMN "log_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_calls" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_calls" ALTER COLUMN "toolkit" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_connections" ALTER COLUMN "auth_config_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_connections" ALTER COLUMN "logo" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_connections" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_connections" ALTER COLUMN "status_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_connections" ALTER COLUMN "toolkit_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_events" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_events" ALTER COLUMN "payload" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_settings" ALTER COLUMN "allow" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_settings" ALTER COLUMN "key_hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_settings" ALTER COLUMN "webhook" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "connected_account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "events" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "mapping" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."composio_triggers" ALTER COLUMN "toolkit_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."connector_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."connector_settings" ALTER COLUMN "last_result" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "ip_net" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "mail_attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "proof_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "purposes" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "source_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "source_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "source_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_doi" ALTER COLUMN "ua_digest" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "actor" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "doi_required" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "ip_net" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "proof_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "source_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "source_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "source_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "text_digest" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."consent_events" ALTER COLUMN "ua_digest" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_documents" ALTER COLUMN "private" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_followups" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_followups" ALTER COLUMN "set_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_push_subs" ALTER COLUMN "fails" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_push_subs" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_push_subs" ALTER COLUMN "user_agent" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contact_push_subs" ALTER COLUMN "visitor_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_sign_runs" ALTER COLUMN "mode" SET DEFAULT 'sequential';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_signers" ALTER COLUMN "role" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contract_signers" ALTER COLUMN "status" SET DEFAULT 'waiting';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contracts" ALTER COLUMN "content" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contracts" ALTER COLUMN "kind" SET DEFAULT 'contract';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."contracts" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "awaiting_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "inbox_status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "last_message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "out_pending" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "priority" SET DEFAULT 'normal';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "sla_dirty" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "sla_state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "starred" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."conversations" ALTER COLUMN "unread" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."coupon_issues" ALTER COLUMN "source" SET DEFAULT 'api';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_captions" ALTER COLUMN "source" SET DEFAULT 'upload';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_cohorts" ALTER COLUMN "capacity" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_comments" ALTER COLUMN "staff" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_comments" ALTER COLUMN "status" SET DEFAULT 'visible';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_enrollments" ALTER COLUMN "source" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_enrollments" ALTER COLUMN "source_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_enrollments" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "chapters" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "complete_percent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "downloads" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "drip_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "duration_min" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "published" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_lessons" ALTER COLUMN "video_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_modules" ALTER COLUMN "drip_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_modules" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_modules" ALTER COLUMN "published" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_items" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_members" ALTER COLUMN "source" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_path_members" ALTER COLUMN "source_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ALTER COLUMN "access" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ALTER COLUMN "sequential" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_paths" ALTER COLUMN "unlock_percent" SET DEFAULT 100;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ALTER COLUMN "duration_sec" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ALTER COLUMN "furthest_sec" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ALTER COLUMN "position_sec" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ALTER COLUMN "speed" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_playback" ALTER COLUMN "watched_sec" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_portals" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ALTER COLUMN "reply" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_reviews" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "ai_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "ai_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "duration_sec" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "hls" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "hls_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "mime" SET DEFAULT 'video/mp4';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "poster" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "received" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."course_videos" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ALTER COLUMN "access" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ALTER COLUMN "cover_image" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."courses" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_fields" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_fields" ALTER COLUMN "group_key" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_fields" ALTER COLUMN "options" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_fields" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_fields" ALTER COLUMN "type" SET DEFAULT 'text';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_values" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_values" ALTER COLUMN "folder" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_values" ALTER COLUMN "in_snapshot" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_values" ALTER COLUMN "needs_value" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."custom_values" ALTER COLUMN "value" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "discount_type" SET DEFAULT 'none';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "discount_value" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "price_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "qty" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "tax_rate" SET DEFAULT 19;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_lines" ALTER COLUMN "unit" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ALTER COLUMN "action_items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_meeting_notes" ALTER COLUMN "transcript_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "deal_on_accept" SET DEFAULT 'none';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "decline_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "doc" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "intro" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "invoice_kind" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "payment" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "revision" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "signer_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "tax_mode" SET DEFAULT 'standard';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "terms" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_quotes" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_smart_tags" ALTER COLUMN "color" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."deal_smart_tags" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."desktop_app_releases" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ALTER COLUMN "blocked_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ALTER COLUMN "disposition" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_items" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ALTER COLUMN "contact_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ALTER COLUMN "from_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ALTER COLUMN "source" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_lists" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dialer_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "attribution_minutes" SET DEFAULT 120;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "default_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "exhausted" SET DEFAULT 'fallback';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "fallback_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "on_funnels" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "selector" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "session_minutes" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_pools" ALTER COLUMN "sources" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "calls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "campaign" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "channel" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "content" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "fbclid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "gclid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "landing_page" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "medium" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "referrer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "term" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dni_sessions" ALTER COLUMN "visitor_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."docs" ALTER COLUMN "kind" SET DEFAULT 'artifact';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."docs" ALTER COLUMN "pinned" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."docs" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."docs" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."domains" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."domains" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_card_updates" ALTER COLUMN "subscription" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "access_paused" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "amount_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "attempts" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "cancel_done" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "closed_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "own_retries" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "product_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "reminders" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "stripe_customer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "stripe_invoice" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_cases" ALTER COLUMN "tag" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_events" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_holds" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "channels" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "days_overdue" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "edited" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "fee_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "flat_fee_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "interest_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "interest_rate" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "prior_fee_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "source" SET DEFAULT 'auto';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_notices" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."dunning_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ALTER COLUMN "applied" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ALTER COLUMN "ip_prefix" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ALTER COLUMN "method" SET DEFAULT 'GET';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ALTER COLUMN "ua_class" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."email_events" ALTER COLUMN "ua_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."external_busy" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feature_flags" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feature_flags" ALTER COLUMN "locations" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feature_flags" ALTER COLUMN "percent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feature_flags" ALTER COLUMN "stage" SET DEFAULT 'off';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feature_flags" ALTER COLUMN "users" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "area" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "diagnostics" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "expected" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "hidden" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "occurrences" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "platform" SET DEFAULT 'web';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "public_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "severity" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "steps" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "version" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_items" ALTER COLUMN "votes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_links" ALTER COLUMN "role" SET DEFAULT 'reporter';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_notifications" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_notifications" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."feedback_prefs" ALTER COLUMN "email" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."field_changes" ALTER COLUMN "actor_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."field_changes" ALTER COLUMN "new" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."field_changes" ALTER COLUMN "old" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_captcha" ALTER COLUMN "hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_drafts" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_events" ALTER COLUMN "field" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_events" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_submissions" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."form_submissions" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."forms" ALTER COLUMN "fields" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."forms" ALTER COLUMN "kind" SET DEFAULT 'form';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."forms" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ALTER COLUMN "blocks" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ALTER COLUMN "layout" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ALTER COLUMN "seo" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnel_pages" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnels" ALTER COLUMN "kind" SET DEFAULT 'funnel';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."funnels" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_files" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "connection_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "library" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "polls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "provider_state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "results" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "source" SET DEFAULT 'studio';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."genmedia_jobs" ALTER COLUMN "target_result" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_ledger" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_ledger" ALTER COLUMN "ref_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_card_ledger" ALTER COLUMN "ref_type" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "balance_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "initial_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "recipient_email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "recipient_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "source" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."gift_cards" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."github_codex_settings" ALTER COLUMN "default_repo" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_lead_hooks" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_lead_hooks" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_leads" ALTER COLUMN "campaign_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_leads" ALTER COLUMN "form_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_leads" ALTER COLUMN "gclid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_leads" ALTER COLUMN "is_test" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_places" ALTER COLUMN "place_address" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_places" ALTER COLUMN "place_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_places" ALTER COLUMN "place_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "cta_type" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "cta_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "gbp_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "image_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "search_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_posts" ALTER COLUMN "state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "author_photo" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "author_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "language" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "link" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "notified" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "relative_time" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "reply_draft" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "reply_draft_source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "reply_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."google_reviews" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."health_scores" ALTER COLUMN "inputs" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."health_scores" ALTER COLUMN "signals" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_canned" ALTER COLUMN "category" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_canned" ALTER COLUMN "shortcut" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_canned" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_settings" ALTER COLUMN "state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_teams" ALTER COLUMN "members" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_teams" ALTER COLUMN "round_robin" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."helpdesk_views" ALTER COLUMN "filters" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "certificate" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "decision_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "half_end" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "half_start" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_absences" ALTER COLUMN "status" SET DEFAULT 'requested';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_checklist_templates" ALTER COLUMN "items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_checklists" ALTER COLUMN "items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_checklists" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_documents" ALTER COLUMN "category" SET DEFAULT 'sonstiges';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_documents" ALTER COLUMN "visibility" SET DEFAULT 'hr';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "department" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "employment_type" SET DEFAULT 'full';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "first_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "notice_period" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "phone" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "position" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "vacation_days" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "weekly_hours" SET DEFAULT 40;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_employees" ALTER COLUMN "work_days" SET DEFAULT '[1,2,3,4,5]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_leave_years" ALTER COLUMN "adjustment_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_leave_years" ALTER COLUMN "carryover_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_leave_years" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hr_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hubspot_jobs" ALTER COLUMN "log" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hubspot_jobs" ALTER COLUMN "parts" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."hubspot_jobs" ALTER COLUMN "progress" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "dm_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "from_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "from_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "from_username" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "keyword" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "kind" SET DEFAULT 'comment';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "media_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "public_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "status" SET DEFAULT 'queued';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_events" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "buttons" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "dm_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "keywords" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "kind" SET DEFAULT 'comment';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "link_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "link_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "match_mode" SET DEFAULT 'contains';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "max_per_hour" SET DEFAULT 60;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "media_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "media_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "once_per_person" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "platform" SET DEFAULT 'instagram';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "priority" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "public_replies" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "reply_index" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "scope" SET DEFAULT 'all';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_rules" ALTER COLUMN "workflow_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_story_pending" ALTER COLUMN "from_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_story_pending" ALTER COLUMN "story_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."igc_story_pending" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhook_captures" ALTER COLUMN "signed" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ALTER COLUMN "capture" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ALTER COLUMN "hits" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ALTER COLUMN "mapping" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ALTER COLUMN "rate_limit" SET DEFAULT 60;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbound_webhooks" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_response_log" ALTER COLUMN "breached" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_response_log" ALTER COLUMN "outcome" SET DEFAULT 'replied';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inbox_timeline" ALTER COLUMN "mentions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "auto_issue" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "avg_cost_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "ean" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "last_cost_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "low_notified" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "min_stock" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "reorder_qty" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "supplier_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "supplier_sku" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "track" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "unit" SET DEFAULT 'Stk';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_articles" ALTER COLUMN "variant" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_count_lines" ALTER COLUMN "expected" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_counts" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_counts" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "avg_after_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "balance" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "ref_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "ref_type" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "transfer_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "unit_cost_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_movements" ALTER COLUMN "value_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_order_lines" ALTER COLUMN "received" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_order_lines" ALTER COLUMN "unit_cost_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_orders" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_orders" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_orders" ALTER COLUMN "supplier_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_places" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_places" ALTER COLUMN "code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_places" ALTER COLUMN "is_default" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."inv_stock" ALTER COLUMN "qty" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_audit" ALTER COLUMN "actor" SET DEFAULT 'System';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_audit" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_counters" ALTER COLUMN "period" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_links" ALTER COLUMN "external_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_links" ALTER COLUMN "number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_links" ALTER COLUMN "status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_links" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_payments" ALTER COLUMN "kind" SET DEFAULT 'payment';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_payments" ALTER COLUMN "method" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_payments" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoice_payments" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "buyer_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "buyer_vat_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "calc" SET DEFAULT 'line';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "credit_type" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "credited_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "deduct_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "deducted_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "inv_type" SET DEFAULT 'standard';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "issued_auto" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "kind" SET DEFAULT 'invoice';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "leitweg_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "paid_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "subtotal_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "tax_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "tax_mode" SET DEFAULT 'standard';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "tax_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."invoices" ALTER COLUMN "total_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ivr_flows" ALTER COLUMN "flow" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "excerpt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "helpful_no" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "helpful_yes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "seo" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_articles" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_categories" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."kb_categories" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_history" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_history" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ALTER COLUMN "decay" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ALTER COLUMN "dirty" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ALTER COLUMN "is_primary" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ALTER COLUMN "rules" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_score_models" ALTER COLUMN "thresholds" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_scores" ALTER COLUMN "breakdown" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_scores" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."lead_scores" ALTER COLUMN "score" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."locations" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."locations" ALTER COLUMN "timezone" SET DEFAULT 'Europe/Berlin';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."login_invites" ALTER COLUMN "locations" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."loyalty_ledger" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."loyalty_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."magic_links" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."magic_links" ALTER COLUMN "kind" SET DEFAULT 'login';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."magic_links" ALTER COLUMN "next" SET DEFAULT '/app';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_accounts" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_accounts" ALTER COLUMN "own_address" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_accounts" ALTER COLUMN "port" SET DEFAULT 993;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_accounts" ALTER COLUMN "rules" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_accounts" ALTER COLUMN "secure" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_accounts" ALTER COLUMN "state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_domains" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_domains" ALTER COLUMN "selector" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mail_domains" ALTER COLUMN "status" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "addrs" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "attachments" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "draft_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "folder" SET DEFAULT 'inbox';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "folder_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "internet_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "labels" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "refs" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "starred" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "thread_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_messages" ALTER COLUMN "unread" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_outbox" ALTER COLUMN "args" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_outbox" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_pending" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_pending" ALTER COLUMN "shared_address" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_scheduled" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailbox_scheduled" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "access" SET DEFAULT 'full';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "contact_policy" SET DEFAULT 'all';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "folders" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "push" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "rules" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "shared_address" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "signature" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "skip_promotions" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "status" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "sync_due" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "track_engagement" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "trigger_workflows" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mailboxes" ALTER COLUMN "window_days" SET DEFAULT 90;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_calls" ALTER COLUMN "chars" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_calls" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_calls" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_clients" ALTER COLUMN "created_ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_codes" ALTER COLUMN "redirect_given" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_grants" ALTER COLUMN "access" SET DEFAULT 'write';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_oauth_requests" ALTER COLUMN "redirect_given" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_server_tokens" ALTER COLUMN "scope" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "allow_private" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "auth" SET DEFAULT 'none';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "enabled_tools" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "expose_agent" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "expose_mcp" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "header_name" SET DEFAULT 'Authorization';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "oauth" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "preset" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "secret_hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "server_info" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "share" SET DEFAULT '["*"]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "status" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "tools" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "tools_changed" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "transport" SET DEFAULT 'auto';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_servers" ALTER COLUMN "url_hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_tasks" ALTER COLUMN "status_message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mcp_uploads" ALTER COLUMN "used" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."member_login_tokens" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."member_login_tokens" ALTER COLUMN "next" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "click_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "consent_basis" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "machine_click_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "machine_open_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "open_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "purpose" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."messages" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "api_version" SET DEFAULT 'v21.0';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "app_secret" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "ig_account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "ig_username" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "page_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "page_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "page_token" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "wa_business_account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "wa_display_phone" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "wa_phone_number_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "wa_token" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_accounts" ALTER COLUMN "wa_verified_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_identities" ALTER COLUMN "account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_identities" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_pages" ALTER COLUMN "ig_account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_pages" ALTER COLUMN "ig_username" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_pages" ALTER COLUMN "page_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_pages" ALTER COLUMN "page_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."meta_pages" ALTER COLUMN "page_token" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_email_checks" ALTER COLUMN "disposable" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_email_checks" ALTER COLUMN "issues" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_email_checks" ALTER COLUMN "role" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_segments" ALTER COLUMN "definition" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_segments" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_segments" ALTER COLUMN "watch" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_warmup" ALTER COLUMN "domain" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mk_warmup" ALTER COLUMN "paused" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_app_releases" ALTER COLUMN "changelog" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_app_releases" ALTER COLUMN "min_supported_code" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_devices" ALTER COLUMN "app_version" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_devices" ALTER COLUMN "last_ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_devices" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_devices" ALTER COLUMN "platform" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_feed" ALTER COLUMN "area" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_feed" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."mobile_feed" ALTER COLUMN "deep_link" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_attempts" ALTER COLUMN "mode" SET DEFAULT 'connect_ui';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_attempts" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_calls" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_calls" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_calls" ALTER COLUMN "status" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_connections" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_connections" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_connections" ALTER COLUMN "status_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nango_settings" ALTER COLUMN "allow" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nav_usage" ALTER COLUMN "n" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."notes" ALTER COLUMN "color" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."notes" ALTER COLUMN "pinned" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."notes" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_campaigns" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_campaigns" ALTER COLUMN "channel" SET DEFAULT 'email';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_campaigns" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_campaigns" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_campaigns" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_responses" ALTER COLUMN "comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_sends" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."nps_sends" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ALTER COLUMN "account_email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ALTER COLUMN "account_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ALTER COLUMN "scopes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ALTER COLUMN "state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_connections" ALTER COLUMN "status" SET DEFAULT 'ok';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ALTER COLUMN "deleted" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ALTER COLUMN "etag" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ALTER COLUMN "external_calendar_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ALTER COLUMN "external_event_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."oauth_event_map" ALTER COLUMN "synced_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "group_key" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "is_required" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "is_unique" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "options" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_properties" ALTER COLUMN "type" SET DEFAULT 'text';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_records" ALTER COLUMN "display" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_records" ALTER COLUMN "properties" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_types" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_types" ALTER COLUMN "icon" SET DEFAULT 'layers';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_types" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_types" ALTER COLUMN "primary_property" SET DEFAULT 'name';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_views" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."object_views" ALTER COLUMN "shared" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_comments" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_comments" ALTER COLUMN "mentions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_comments" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ALTER COLUMN "created_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ALTER COLUMN "size" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ALTER COLUMN "updated_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_files" ALTER COLUMN "version" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_locks" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_versions" ALTER COLUMN "author_kind" SET DEFAULT 'user';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_versions" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."office_versions" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ALTER COLUMN "lost_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."opportunities" ALTER COLUMN "value" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ops_alerts" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ops_alerts" ALTER COLUMN "sent" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_accounts" ALTER COLUMN "hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_accounts" ALTER COLUMN "options" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_accounts" ALTER COLUMN "secrets" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_events" ALTER COLUMN "type" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "capture_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "gift_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "method" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "provider_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "received_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "refunded_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pay_sessions" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ALTER COLUMN "interval" SET DEFAULT 'month';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ALTER COLUMN "interval_count" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ALTER COLUMN "on_default" SET DEFAULT 'pause';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."payment_plans" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_calls" ALTER COLUMN "hold" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "address_sid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "bundle_sid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "campaign" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "country" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "kind" SET DEFAULT 'main';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "medium" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "number_type" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "price" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "route_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "route_kind" SET DEFAULT 'default';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "sid" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_numbers" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_presence" ALTER COLUMN "available" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."phone_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pipelines" ALTER COLUMN "stages" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_jobs" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_jobs" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_jobs" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_payments" ALTER COLUMN "needs_invoice" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "access" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "checkout_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "default_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "failed_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "interval_count" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "on_default" SET DEFAULT 'pause';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "paid_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "paid_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "plan_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "stripe_customer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "tag" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plan_subscriptions" ALTER COLUMN "tax_rate" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "agent" SET DEFAULT 'codex';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "core_action" SET DEFAULT 'migrate';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "flag" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "github_location_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "issue_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "prs" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "repo" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "shipped_version" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "spec" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "status" SET DEFAULT 'spec';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "target_version" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_core" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_events" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_events" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_installs" ALTER COLUMN "consent_scopes" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_installs" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_media" ALTER COLUMN "auto" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_reviews" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_runs" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_runs" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_security_reviews" ALTER COLUMN "checks" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_security_reviews" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_security_reviews" ALTER COLUMN "effort" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_security_reviews" ALTER COLUMN "kind" SET DEFAULT 'review';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_security_reviews" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_security_reviews" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "changelog" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "checks" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "server_js" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "source" SET DEFAULT 'ai';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugin_versions" ALTER COLUMN "ui_html" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "category" SET DEFAULT 'sonstiges';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "core_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "core_version" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "icon" SET DEFAULT 'puzzle';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "killed_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "origin" SET DEFAULT 'werkstatt';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "scope" SET DEFAULT 'private';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."plugins" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_activity" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_activity" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_attachments" ALTER COLUMN "kind" SET DEFAULT 'link';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_attachments" ALTER COLUMN "size" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_automations" ALTER COLUMN "actions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_automations" ALTER COLUMN "conditions" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_automations" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_automations" ALTER COLUMN "runs" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_budgets" ALTER COLUMN "fired" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_budgets" ALTER COLUMN "include_costs" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_budgets" ALTER COLUMN "notify" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_budgets" ALTER COLUMN "thresholds" SET DEFAULT '[80,100]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_comments" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_comments" ALTER COLUMN "mentions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_cost_settings" ALTER COLUMN "default_cost_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_costs" ALTER COLUMN "category" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_custom_fields" ALTER COLUMN "options" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_custom_fields" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_custom_fields" ALTER COLUMN "type" SET DEFAULT 'text';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_dependencies" ALTER COLUMN "lag" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_dependencies" ALTER COLUMN "type" SET DEFAULT 'FS';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_notifications" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_notifications" ALTER COLUMN "link" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "billable" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "color" SET DEFAULT '#2563eb';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "is_default" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "portal_visible" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "skip_weekends" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_projects" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainer_periods" ALTER COLUMN "entries" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ALTER COLUMN "auto_close" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ALTER COLUMN "overage_rate_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ALTER COLUMN "rollover" SET DEFAULT 'none';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ALTER COLUMN "rollover_max_hours" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_retainers" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_sections" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_statuses" ALTER COLUMN "category" SET DEFAULT 'todo';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_statuses" ALTER COLUMN "color" SET DEFAULT '#94a3b8';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_statuses" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_templates" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_templates" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_templates" ALTER COLUMN "kind" SET DEFAULT 'project';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "approval" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "auto_stopped" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "billable" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "has_clock" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "seconds" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "source" SET DEFAULT 'timer';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_time_entries" ALTER COLUMN "task_title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_timesheets" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_timesheets" ALTER COLUMN "status" SET DEFAULT 'submitted';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_views" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_views" ALTER COLUMN "kind" SET DEFAULT 'list';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_views" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."pm_views" ALTER COLUMN "shared" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_file_settings" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_files" ALTER COLUMN "downloads" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_files" ALTER COLUMN "shared" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."portal_files" ALTER COLUMN "source" SET DEFAULT 'team';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."presence_prefs" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."products" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."products" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."products" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."products" ALTER COLUMN "price_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."project_files" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."project_profiles" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."prompt_suites" ALTER COLUMN "cases" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."prompt_suites" ALTER COLUMN "prompt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."prompt_suites" ALTER COLUMN "target_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."property_groups" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_log" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_log" ALTER COLUMN "tag" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_log" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_prefs" ALTER COLUMN "kinds" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "created_ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "rejected" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "revoked_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "sent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_relay_instances" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_subscriptions" ALTER COLUMN "fails" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_subscriptions" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."push_subscriptions" ALTER COLUMN "user_agent" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "answered_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "attempt_member" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "chain" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "outcome" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "status" SET DEFAULT 'waiting';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "tried" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."queue_calls" ALTER COLUMN "wait_seconds" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "answers" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "max_score" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "passed" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "percent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "reviewer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "reviews" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "score" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quiz_attempts" ALTER COLUMN "status" SET DEFAULT 'graded';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "gate" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "intro" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "max_attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "pass_percent" SET DEFAULT 70;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "questions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "show_answers" SET DEFAULT 'after_pass';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "shuffle" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quizzes" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quota_settings" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approval_rules" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ALTER COLUMN "decision_comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ALTER COLUMN "discount_percent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ALTER COLUMN "net_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ALTER COLUMN "reasons" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ALTER COLUMN "request_comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."quote_approvals" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_rules" ALTER COLUMN "hidden" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_rules" ALTER COLUMN "levels" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_rules" ALTER COLUMN "subject_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_settings" ALTER COLUMN "enabled" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_access_settings" ALTER COLUMN "unassigned" SET DEFAULT 'show';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_activities" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."record_props" ALTER COLUMN "props" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."referral_clicks" ALTER COLUMN "clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."referral_clicks" ALTER COLUMN "partner_clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "contact" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "deposit_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "rent_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rental_bookings" ALTER COLUMN "total_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "checkin_time" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "checkout_time" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "deposit_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "hold_minutes" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "max_units" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "min_units" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "price_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "quantity" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rentals" ALTER COLUMN "unit" SET DEFAULT 'day';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_dashboards" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_dashboards" ALTER COLUMN "visibility" SET DEFAULT 'private';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_dashboards" ALTER COLUMN "widgets" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_definitions" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_definitions" ALTER COLUMN "visibility" SET DEFAULT 'private';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "frequency" SET DEFAULT 'weekly';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "hour" SET DEFAULT 8;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "last_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "monthday" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "range" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "recipients" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."report_schedules" ALTER COLUMN "weekday" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hook_deliveries" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ALTER COLUMN "fail_streak" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ALTER COLUMN "filters" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ALTER COLUMN "gone_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ALTER COLUMN "source" SET DEFAULT 'api';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."rest_hooks" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ALTER COLUMN "profile_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_connections" ALTER COLUMN "secrets" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "author" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "author_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "language" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "link" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "reply_draft" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "reply_draft_source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "reply_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_items" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_reply_settings" ALTER COLUMN "auto_draft" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_reply_settings" ALTER COLUMN "formality" SET DEFAULT 'sie';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_reply_settings" ALTER COLUMN "instructions" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_reply_settings" ALTER COLUMN "signature" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_reply_settings" ALTER COLUMN "tone" SET DEFAULT 'freundlich';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_request_settings" ALTER COLUMN "followup_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_request_settings" ALTER COLUMN "skip_days" SET DEFAULT 90;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_requests" ALTER COLUMN "channel" SET DEFAULT 'email';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_requests" ALTER COLUMN "comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."review_requests" ALTER COLUMN "public" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."role_templates" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."role_templates" ALTER COLUMN "permissions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."role_templates" ALTER COLUMN "readonly" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_events" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "features" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "limits" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "overage" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "price_month_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "price_year_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "public" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "sort" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "stripe_price_month" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "stripe_price_year" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "stripe_product_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "stripe_synced" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "sync_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_plans" ALTER COLUMN "trial_days" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "browser_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "interval" SET DEFAULT 'month';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "new_user" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "phone" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_signups" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "billing" SET DEFAULT 'manual';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "cancel_at_period_end" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "interval" SET DEFAULT 'month';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "stripe_customer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "stripe_item" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_subscriptions" ALTER COLUMN "stripe_subscription" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage" ALTER COLUMN "count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage_reports" ALTER COLUMN "amount_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage_reports" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage_reports" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage_reports" ALTER COLUMN "quantity" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."saas_usage_reports" ALTER COLUMN "stripe_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_quotas" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_quotas" ALTER COLUMN "metric" SET DEFAULT 'won_value';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_team_members" ALTER COLUMN "role" SET DEFAULT 'member';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sales_teams" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "bic" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "city" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "country" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "fee_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "mandate_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "notify_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "notify_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "postal_code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "remittance" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "return_code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "return_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "scheme" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "seq" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_items" ALTER COLUMN "street" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "bic" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "city" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "country" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "end_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "final_next" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "holder" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "iban" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "kind" SET DEFAULT 'RCUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "postal_code" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "proof" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "scheme" SET DEFAULT 'CORE';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "signed_place" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "source" SET DEFAULT 'paper';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "street" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_mandates" ALTER COLUMN "text_hash" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "kind" SET DEFAULT 'debit';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "source" SET DEFAULT 'invoices';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "total_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "tx_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_runs" ALTER COLUMN "xml_sha256" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sepa_settings" ALTER COLUMN "ref_seq" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "failures" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "source" SET DEFAULT 'manuell';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "step_index" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "stop_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_enrollments" ALTER COLUMN "variants" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_events" ALTER COLUMN "detail" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_settings" ALTER COLUMN "daily_limit" SET DEFAULT 100;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequence_settings" ALTER COLUMN "user_limits" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequences" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequences" ALTER COLUMN "mode" SET DEFAULT 'marketing';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequences" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequences" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sequences" ALTER COLUMN "steps" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."service_menus" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."service_menus" ALTER COLUMN "categories" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."service_menus" ALTER COLUMN "intro" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."service_menus" ALTER COLUMN "staff_choice" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sessions" ALTER COLUMN "auth_method" SET DEFAULT 'password';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sessions" ALTER COLUMN "auth_mfa" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sessions" ALTER COLUMN "ip" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sessions" ALTER COLUMN "user_agent" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sheets_connections" ALTER COLUMN "account_email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sheets_connections" ALTER COLUMN "last_export" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sheets_connections" ALTER COLUMN "last_import" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_restore_points" ALTER COLUMN "blocks" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_restore_points" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_restore_points" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "attempts" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "brief" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "estimate_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "prompt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "result" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "status" SET DEFAULT 'ok';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_ai_runs" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_collections" ALTER COLUMN "detail_blocks" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_collections" ALTER COLUMN "fields" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_collections" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_collections" ALTER COLUMN "singular" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_components" ALTER COLUMN "blocks" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_conversions" ALTER COLUMN "amount_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_conversions" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_conversions" ALTER COLUMN "ref_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_domain_checks" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_domain_checks" ALTER COLUMN "method" SET DEFAULT 'txt';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_font_use" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_font_use" ALTER COLUMN "heading" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_fonts" ALTER COLUMN "style" SET DEFAULT 'normal';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_fonts" ALTER COLUMN "weight" SET DEFAULT 400;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_hits" ALTER COLUMN "device" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_hits" ALTER COLUMN "scroll" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_hits" ALTER COLUMN "seconds" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_hits" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_hits" ALTER COLUMN "views" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_items" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_locks" ALTER COLUMN "hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_locks" ALTER COLUMN "version" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_misses" ALTER COLUMN "hits" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_page_offline" ALTER COLUMN "prev_noindex" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ALTER COLUMN "code" SET DEFAULT 301;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ALTER COLUMN "hits" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ALTER COLUMN "keep_query" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_redirects" ALTER COLUMN "wildcard" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."site_schema" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."smart_lists" ALTER COLUMN "columns" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."smart_lists" ALTER COLUMN "filter" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."smart_lists" ALTER COLUMN "sort" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."smart_lists" ALTER COLUMN "sort_dir" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."smart_lists" ALTER COLUMN "visibility" SET DEFAULT 'shared';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."snapshots" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approval_links" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ALTER COLUMN "integration_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ALTER COLUMN "reviewer" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_approvals" ALTER COLUMN "upload_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comment_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "author_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "hidden" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "permalink" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "post_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "reply_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "reply_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "suggestion" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_comments" ALTER COLUMN "thread_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_posts" ALTER COLUMN "source" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queue_items" ALTER COLUMN "upload_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queue_items" ALTER COLUMN "used_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queue_runs" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queues" ALTER COLUMN "active" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queues" ALTER COLUMN "integration_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queues" ALTER COLUMN "last_error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queues" ALTER COLUMN "recycle" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."social_queues" ALTER COLUMN "slots" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sso_flows" ALTER COLUMN "app" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sso_providers" ALTER COLUMN "config" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sso_providers" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sso_providers" ALTER COLUMN "preset" SET DEFAULT 'generic';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."sso_providers" ALTER COLUMN "scopes" SET DEFAULT 'openid email profile';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."status_incidents" ALTER COLUMN "components" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_carts" ALTER COLUMN "country" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_carts" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_carts" ALTER COLUMN "items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_carts" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_collections" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_collections" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "address" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "carrier" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "fulfilment" SET DEFAULT 'unfulfilled';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "gift_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "goods_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "invoice_items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "items" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "phone" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "provider" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "refunded_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "shipping" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "shipping_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "tax_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "tax_mode" SET DEFAULT 'standard';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "total_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "tracking_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_orders" ALTER COLUMN "tracking_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "allow_backorder" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "collection_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "images" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "kind" SET DEFAULT 'physical';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "published" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "slug" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "variant_prices" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_products" ALTER COLUMN "weight_g" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."store_settings" ALTER COLUMN "seq" SET DEFAULT 1000;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "account_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "account_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "key_hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "livemode" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "options" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "secret_key" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_accounts" ALTER COLUMN "webhook_secret" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "amount_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "mode" SET DEFAULT 'payment';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_checkouts" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_product_links" ALTER COLUMN "enabled" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_product_links" ALTER COLUMN "redirect_url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."stripe_product_links" ALTER COLUMN "tag" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "build_log" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "build_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "connection_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "input_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "output_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_projects" ALTER COLUMN "stack" SET DEFAULT 'react';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_sites" ALTER COLUMN "bytes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_sites" ALTER COLUMN "domain" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_sites" ALTER COLUMN "files" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "files" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "input_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "output_tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "reply" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "thought_ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_turns" ALTER COLUMN "tools" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_versions" ALTER COLUMN "bytes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_versions" ALTER COLUMN "files" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."studio_versions" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tag_categories" ALTER COLUMN "color" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tag_categories" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tags" ALTER COLUMN "color" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "checklists" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "custom" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "done" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "internal" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "milestone" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "priority" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tasks" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."team_availability" ALTER COLUMN "paused" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."team_away" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_config" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_config" ALTER COLUMN "kind" SET DEFAULT 'single';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "answers" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "host_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "mode" SET DEFAULT 'full';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_holds" ALTER COLUMN "status" SET DEFAULT 'pending';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_members" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_members" ALTER COLUMN "weight" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_routes" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_routes" ALTER COLUMN "color" SET DEFAULT '#2563eb';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_routes" ALTER COLUMN "intro" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_routes" ALTER COLUMN "options" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_waitlist" ALTER COLUMN "answers" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_waitlist" ALTER COLUMN "notes" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamcal_waitlist" ALTER COLUMN "status" SET DEFAULT 'waiting';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_agent_runs" ALTER COLUMN "status" SET DEFAULT 'running';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_channels" ALTER COLUMN "created_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_channels" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_channels" ALTER COLUMN "slack_mirror" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_channels" ALTER COLUMN "topic" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_members" ALTER COLUMN "notify" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_members" ALTER COLUMN "role" SET DEFAULT 'member';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ALTER COLUMN "kind" SET DEFAULT 'user';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ALTER COLUMN "mentions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ALTER COLUMN "reply_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_messages" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."teamchat_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."telephony_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."template_applications" ALTER COLUMN "summary" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."templates" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."templates" ALTER COLUMN "body_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."templates" ALTER COLUMN "channel" SET DEFAULT 'email';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."templates" ALTER COLUMN "is_html" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."templates" ALTER COLUMN "subject" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."testimonial_pages" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."testimonial_pages" ALTER COLUMN "intro" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."testimonial_pages" ALTER COLUMN "thank_you" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_events" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_events" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_pipelines" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."ticket_pipelines" ALTER COLUMN "stages" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "category" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "channel" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "csat_comment" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "priority" SET DEFAULT 'normal';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "sla_first_state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "sla_resolution_state" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "source" SET DEFAULT 'manuell';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "status_kind" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tickets" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_events" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_events" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_events" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_events" ALTER COLUMN "venue" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ALTER COLUMN "currency" SET DEFAULT 'EUR';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ALTER COLUMN "name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_orders" ALTER COLUMN "total_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_tickets" ALTER COLUMN "price_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_types" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_types" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_types" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tix_types" ALTER COLUMN "price_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_links" ALTER COLUMN "fail_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_links" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_links" ALTER COLUMN "synced_done" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_projects" ALTER COLUMN "mode" SET DEFAULT 'auto';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_projects" ALTER COLUMN "project_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."todoist_projects" ALTER COLUMN "section_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tracked_links" ALTER COLUMN "clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."tracked_links" ALTER COLUMN "machine_clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."trigger_links" ALTER COLUMN "clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."trigger_links" ALTER COLUMN "tags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."trigger_links" ALTER COLUMN "unique_contacts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_connections" ALTER COLUMN "hint" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_connections" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_connections" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_files" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_items" ALTER COLUMN "created" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_items" ALTER COLUMN "ext_id" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "file_ids" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "log" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "mapping" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "options" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "origin" SET DEFAULT 'api';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "parts" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "progress" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."umzug_jobs" ALTER COLUMN "warnings" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "actor" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "actor_kind" SET DEFAULT 'user';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "actor_ref" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "after_fp" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "area" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "changes" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "deep" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "group_label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "kind" SET DEFAULT 'change';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "meta" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "notice" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "removes" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "restorable" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_entries" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."undo_settings" ALTER COLUMN "retention_days" SET DEFAULT 30;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."user_prefs" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."users" ALTER COLUMN "locations" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."users" ALTER COLUMN "password_set" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."users" ALTER COLUMN "role" SET DEFAULT 'member';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."users" ALTER COLUMN "totp_enabled" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_autopilot" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_autopilot" ALTER COLUMN "state" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "doc_saved" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "edited" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "hashtags" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "hook" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "op_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "ops" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "planned" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "status" SET DEFAULT 'ready';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_clips" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_job_plans" ALTER COLUMN "autopilot" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_job_plans" ALTER COLUMN "done" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_job_plans" ALTER COLUMN "kinds" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "attempts" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "kind" SET DEFAULT 'clips';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "options" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "origin" SET DEFAULT 'manuell';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "progress" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "stage" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_jobs" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_posts" ALTER COLUMN "channels" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_recycle" ALTER COLUMN "content" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_recycle" ALTER COLUMN "edited" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_recycle" ALTER COLUMN "language" SET DEFAULT 'auto';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_recycle" ALTER COLUMN "origin" SET DEFAULT 'manuell';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_tasks" ALTER COLUMN "input" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_tasks" ALTER COLUMN "result" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_tasks" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_testimonials" ALTER COLUMN "email" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_testimonials" ALTER COLUMN "size" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_testimonials" ALTER COLUMN "status" SET DEFAULT 'uploading';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_testimonials" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_uploads" ALTER COLUMN "received" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."video_uploads" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "answered_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "from_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "goal" SET DEFAULT 'qualify';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "greeting" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "result" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "script" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "status" SET DEFAULT 'queued';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "to_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound" ALTER COLUMN "voicemail_text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_outbound_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "actions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "ai_calls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "end_reason" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "errors" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "from_number" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "message" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "next_step" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "outcome" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "outcomes" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "silences" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "stage" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "status" SET DEFAULT 'active';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "summary" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "transcript" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "transfer_status" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_sessions" ALTER COLUMN "turns" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_ai_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_settings" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_turns" ALTER COLUMN "interrupted" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_turns" ALTER COLUMN "transport" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_usage" ALTER COLUMN "calls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_usage" ALTER COLUMN "ms" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_usage" ALTER COLUMN "units" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."voice_user_prefs" ALTER COLUMN "data" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webauthn_credentials" ALTER COLUMN "backed_up" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webauthn_credentials" ALTER COLUMN "sign_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webauthn_credentials" ALTER COLUMN "transports" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webhooks" ALTER COLUMN "active" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webhooks" ALTER COLUMN "events" SET DEFAULT '["*"]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "cta_clicks" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "purchase_cents" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "purchase_count" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "replay_pos_s" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "replay_watched_s" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "session_kind" SET DEFAULT 'fixed';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "sms_consent" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "source" SET DEFAULT 'page';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "status" SET DEFAULT 'registered';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "tz" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "watch_pct" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_registrations" ALTER COLUMN "watched_s" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_reminders" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_uploads" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_uploads" ALTER COLUMN "received" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinar_uploads" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "duration_s" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "presenter_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "presenter_photo" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "schedule" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."webinars" ALTER COLUMN "video" SET DEFAULT '{"type":"none"}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "ai" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "ai_calls" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "approval_note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "consent" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "created" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "est_cost_micros" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "kind" SET DEFAULT 'new';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "log" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "plan" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "progress" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "stage" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "status" SET DEFAULT 'planning';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "title" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "tokens_in" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "tokens_out" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_builds" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_notices" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."werkstatt_notices" ALTER COLUMN "url" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "attempts" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "error" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "mode" SET DEFAULT 'create';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "model" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "prompt" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "result" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "status" SET DEFAULT 'ok';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "tokens" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfai_runs" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_drip" ALTER COLUMN "used" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_form_partials" ALTER COLUMN "page" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_form_partials" ALTER COLUMN "status" SET DEFAULT 'open';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wfx_rr" ALTER COLUMN "current" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_comments" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_comments" ALTER COLUMN "mentions" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_comments" ALTER COLUMN "quote" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_comments" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "body" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "created_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "icon" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "text" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "updated_by_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_pages" ALTER COLUMN "version" SET DEFAULT 1;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_shares" ALTER COLUMN "created_by" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_shares" ALTER COLUMN "label" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_shares" ALTER COLUMN "views" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_spaces" ALTER COLUMN "description" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_spaces" ALTER COLUMN "icon" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_spaces" ALTER COLUMN "owner_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_spaces" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_spaces" ALTER COLUMN "team_access" SET DEFAULT 'edit';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_versions" ALTER COLUMN "author_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_versions" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."wiki_versions" ALTER COLUMN "via" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_drafts" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_folders" ALTER COLUMN "position" SET DEFAULT 0;
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_runs" ALTER COLUMN "cursor" SET DEFAULT '[0]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_runs" ALTER COLUMN "event" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_runs" ALTER COLUMN "log" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_runs" ALTER COLUMN "vars" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_versions" ALTER COLUMN "note" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflow_versions" ALTER COLUMN "user_name" SET DEFAULT '';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflows" ALTER COLUMN "settings" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflows" ALTER COLUMN "status" SET DEFAULT 'draft';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflows" ALTER COLUMN "steps" SET DEFAULT '[]';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."workflows" ALTER COLUMN "trigger" SET DEFAULT '{}';
--> statement-breakpoint
ALTER TABLE "migration_full_01"."xr_layouts" ALTER COLUMN "subject_id" SET DEFAULT '';
