-- SQLGlot-translated indexes; unsupported entries remain in the migration status.
CREATE INDEX "ix_contacts_recent" ON "migration_full_01"."contacts"(COALESCE("last_activity_at", "created_at") DESC NULLS LAST);
--> statement-breakpoint
CREATE INDEX "ix_tasks_open_due" ON "migration_full_01"."tasks"("done" NULLS FIRST, COALESCE("due_at", '9999') NULLS FIRST, "created_at" NULLS FIRST);
--> statement-breakpoint
CREATE INDEX "ix_tasks_loc_open" ON "migration_full_01"."tasks"("location_id" NULLS FIRST, "done" NULLS FIRST, COALESCE("due_at", '9999') NULLS FIRST, "created_at" NULLS FIRST);
--> statement-breakpoint
CREATE UNIQUE INDEX "appointments_series_day" ON "migration_full_01"."appointments"("series_id" NULLS FIRST, "occurrence_date" NULLS FIRST) WHERE NOT "series_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "appointments_pending_video" ON "migration_full_01"."appointments"("meeting_state" NULLS FIRST) WHERE "meeting_state" = 'pending';
--> statement-breakpoint
CREATE INDEX "ix_conv_unread" ON "migration_full_01"."conversations"("location_id" NULLS FIRST) WHERE "unread" > 0;
--> statement-breakpoint
CREATE INDEX "conv_inbox_outp" ON "migration_full_01"."conversations"("out_pending" NULLS FIRST) WHERE "out_pending" = 1;
--> statement-breakpoint
CREATE INDEX "conv_inbox_dirty" ON "migration_full_01"."conversations"("sla_dirty" NULLS FIRST) WHERE "sla_dirty" = 1;
--> statement-breakpoint
CREATE INDEX "conv_inbox_snooze" ON "migration_full_01"."conversations"("snoozed_until" NULLS FIRST) WHERE NOT "snoozed_until" IS NULL;
--> statement-breakpoint
CREATE INDEX "conv_inbox_sla" ON "migration_full_01"."conversations"("response_due_at" NULLS FIRST) WHERE NOT "awaiting_since" IS NULL;
--> statement-breakpoint
CREATE INDEX "ix_messages_drafts" ON "migration_full_01"."messages"("location_id" NULLS FIRST) WHERE "status" = 'draft';
--> statement-breakpoint
CREATE INDEX "messages_provider" ON "migration_full_01"."messages"("location_id" NULLS FIRST, "provider_id" NULLS FIRST) WHERE NOT "provider_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "messages_external" ON "migration_full_01"."messages"("location_id" NULLS FIRST, "external_id" NULLS FIRST) WHERE NOT "external_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "inbox_response_open" ON "migration_full_01"."inbox_response_log"("business_min" NULLS FIRST) WHERE "business_min" IS NULL;
--> statement-breakpoint
CREATE INDEX "ix_invoices_recurring" ON "migration_full_01"."invoices"("location_id" NULLS FIRST) WHERE NOT "recurring" IS NULL;
--> statement-breakpoint
CREATE INDEX "invoices_unadopted" ON "migration_full_01"."invoices"("location_id" NULLS FIRST) WHERE "finalised_at" IS NULL AND "status" <> 'draft' AND "kind" <> 'estimate';
--> statement-breakpoint
CREATE INDEX "invoices_unhashed" ON "migration_full_01"."invoices"("location_id" NULLS FIRST) WHERE NOT "finalised_at" IS NULL AND "doc_hash" IS NULL;
--> statement-breakpoint
CREATE INDEX "email_events_pending" ON "migration_full_01"."email_events"("applied" NULLS FIRST, "at" NULLS FIRST) WHERE "applied" = 0;
--> statement-breakpoint
CREATE UNIQUE INDEX "call_intel_call" ON "migration_full_01"."call_intel"("call_id" NULLS FIRST) WHERE NOT "call_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "course_lessons_video" ON "migration_full_01"."course_lessons"("video_id" NULLS FIRST) WHERE NOT "video_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "course_enrollments_cohort" ON "migration_full_01"."course_enrollments"("cohort_id" NULLS FIRST) WHERE NOT "cohort_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_conn_location" ON "migration_full_01"."oauth_connections"("location_id" NULLS FIRST, "provider" NULLS FIRST) WHERE "purpose" = 'business';
--> statement-breakpoint
CREATE UNIQUE INDEX "oauth_conn_user" ON "migration_full_01"."oauth_connections"("user_id" NULLS FIRST, "provider" NULLS FIRST) WHERE "purpose" = 'calendar';
--> statement-breakpoint
CREATE UNIQUE INDEX "affiliate_commissions_clawback" ON "migration_full_01"."affiliate_commissions"("reversal_of" NULLS FIRST) WHERE NOT "reversal_of" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "affiliate_commissions_sale" ON "migration_full_01"."affiliate_commissions"("program_id" NULLS FIRST, "invoice_id" NULLS FIRST) WHERE "kind" <> 'clawback';
--> statement-breakpoint
CREATE INDEX "ix_tickets_csat_due" ON "migration_full_01"."tickets"("csat_due_at" NULLS FIRST) WHERE NOT "csat_due_at" IS NULL;
--> statement-breakpoint
CREATE INDEX "ix_tickets_running" ON "migration_full_01"."tickets"("location_id" NULLS FIRST) WHERE "merged_into" IS NULL AND "status_kind" IN ('new', 'open', 'waiting');
--> statement-breakpoint
CREATE UNIQUE INDEX "tickets_external" ON "migration_full_01"."tickets"("location_id" NULLS FIRST, "external_source" NULLS FIRST, "external_id" NULLS FIRST) WHERE NOT "external_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "ticket_events_message" ON "migration_full_01"."ticket_events"("message_id" NULLS FIRST) WHERE NOT "message_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "feedback_items_fixed" ON "migration_full_01"."feedback_items"("fixed_at" NULLS FIRST) WHERE "version" <> '';
--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_items_fp" ON "migration_full_01"."feedback_items"("fingerprint" NULLS FIRST) WHERE NOT "fingerprint" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "feedback_items_ticket" ON "migration_full_01"."feedback_items"("ticket_id" NULLS FIRST) WHERE NOT "ticket_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "plugin_installs_uq" ON "migration_full_01"."plugin_installs"("plugin_id" NULLS FIRST, "location_id" NULLS FIRST, COALESCE("user_id", '') NULLS FIRST);
--> statement-breakpoint
CREATE UNIQUE INDEX "mcp_tokens_owner" ON "migration_full_01"."mcp_server_tokens"("server_id" NULLS FIRST, COALESCE("location_id", '') NULLS FIRST, COALESCE("user_id", '') NULLS FIRST);
--> statement-breakpoint
CREATE UNIQUE INDEX "acc_entries_source_key" ON "migration_full_01"."acc_entries"("location_id" NULLS FIRST, "source_key" NULLS FIRST) WHERE NOT "source_key" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "hr_employees_user" ON "migration_full_01"."hr_employees"("location_id" NULLS FIRST, "user_id" NULLS FIRST) WHERE NOT "user_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "pm_projects_default" ON "migration_full_01"."pm_projects"("location_id" NULLS FIRST) WHERE "is_default" = 1;
--> statement-breakpoint
CREATE UNIQUE INDEX "pm_notifications_ref" ON "migration_full_01"."pm_notifications"("user_id" NULLS FIRST, "ref" NULLS FIRST) WHERE NOT "ref" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "pm_time_running" ON "migration_full_01"."pm_time_entries"("user_id" NULLS FIRST) WHERE "ended_at" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "pm_rates_scope" ON "migration_full_01"."pm_rates"("location_id" NULLS FIRST, COALESCE("project_id", '') NULLS FIRST, COALESCE("user_id", '') NULLS FIRST);
--> statement-breakpoint
CREATE INDEX "wiki_pages_trash" ON "migration_full_01"."wiki_pages"("trashed_at" NULLS FIRST) WHERE NOT "trashed_at" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "teamchat_channels_dm" ON "migration_full_01"."teamchat_channels"("dm_key" NULLS FIRST) WHERE NOT "dm_key" IS NULL;
--> statement-breakpoint
CREATE INDEX "teamchat_messages_pins" ON "migration_full_01"."teamchat_messages"("channel_id" NULLS FIRST) WHERE NOT "pinned_at" IS NULL;
--> statement-breakpoint
CREATE INDEX "teamchat_messages_thread" ON "migration_full_01"."teamchat_messages"("thread_id" NULLS FIRST, "created_at" NULLS FIRST) WHERE NOT "thread_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "mailbox_messages_draft" ON "migration_full_01"."mailbox_messages"("mailbox_id" NULLS FIRST, "draft_id" NULLS FIRST) WHERE "draft_id" <> '';
--> statement-breakpoint
CREATE INDEX "mailbox_messages_internet" ON "migration_full_01"."mailbox_messages"("location_id" NULLS FIRST, "internet_id" NULLS FIRST) WHERE "internet_id" <> '';
--> statement-breakpoint
CREATE UNIQUE INDEX "certificates_course_contact" ON "migration_full_01"."certificates"("course_id" NULLS FIRST, "contact_id" NULLS FIRST) WHERE "revoked_at" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "teamcal_holds_session" ON "migration_full_01"."teamcal_holds"("session_id" NULLS FIRST) WHERE NOT "session_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "teamcal_holds_due" ON "migration_full_01"."teamcal_holds"("expires_at" NULLS FIRST) WHERE "status" = 'pending';
--> statement-breakpoint
CREATE INDEX "undo_contact" ON "migration_full_01"."undo_entries"("location_id" NULLS FIRST, "contact_id" NULLS FIRST) WHERE NOT "contact_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "undo_trash" ON "migration_full_01"."undo_entries"("location_id" NULLS FIRST, "seq" NULLS FIRST) WHERE "removes" = 1;
--> statement-breakpoint
CREATE INDEX "cognee_items_contact" ON "migration_full_01"."cognee_items"("contact_id" NULLS FIRST) WHERE NOT "contact_id" IS NULL;
--> statement-breakpoint
CREATE INDEX "deal_quotes_valid" ON "migration_full_01"."deal_quotes"("valid_until" NULLS FIRST) WHERE "status" IN ('sent', 'viewed');
--> statement-breakpoint
CREATE INDEX "sequence_enroll_task" ON "migration_full_01"."sequence_enrollments"("task_id" NULLS FIRST) WHERE NOT "task_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "sequence_enroll_open" ON "migration_full_01"."sequence_enrollments"("sequence_id" NULLS FIRST, "contact_id" NULLS FIRST) WHERE "status" IN ('active', 'waiting');
--> statement-breakpoint
CREATE UNIQUE INDEX "deal_meeting_notes_external" ON "migration_full_01"."deal_meeting_notes"("location_id" NULLS FIRST, "source" NULLS FIRST, "external_id" NULLS FIRST) WHERE NOT "external_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "pm_costs_receipt" ON "migration_full_01"."pm_costs"("location_id" NULLS FIRST, "receipt_id" NULLS FIRST) WHERE NOT "receipt_id" IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX "site_locks_target" ON "migration_full_01"."site_locks"("funnel_id" NULLS FIRST, COALESCE("page_id", '') NULLS FIRST);
--> statement-breakpoint
CREATE UNIQUE INDEX "loyalty_ledger_ref" ON "migration_full_01"."loyalty_ledger"("location_id" NULLS FIRST, "source" NULLS FIRST, "ref" NULLS FIRST) WHERE NOT "ref" IS NULL;
--> statement-breakpoint
CREATE INDEX "rental_bookings_due" ON "migration_full_01"."rental_bookings"("expires_at" NULLS FIRST) WHERE "status" = 'pending';
