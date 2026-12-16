-- SQLGlot-converted immutability and record-retention guards.
CREATE FUNCTION "migration_full_01"."guard_acc_audit_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1001', MESSAGE = 'Das Änderungsprotokoll der Buchhaltung ist unveränderbar'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_audit_no_delete" BEFORE DELETE ON "migration_full_01"."acc_audit" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_audit_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_audit_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1002', MESSAGE = 'Das Änderungsprotokoll der Buchhaltung ist unveränderbar'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_audit_no_update" BEFORE UPDATE ON "migration_full_01"."acc_audit" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_audit_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_documents_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1003', MESSAGE = 'Archivierte Belege lassen sich nicht löschen (GoBD)'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_documents_no_delete" BEFORE DELETE ON "migration_full_01"."acc_documents" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_documents_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_documents_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1004', MESSAGE = 'Archivierte Belege sind unveränderbar (GoBD)'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_documents_no_update" BEFORE UPDATE OF location_id, name, mime, size, sha256, source, created_at ON "migration_full_01"."acc_documents" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_documents_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_entries_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1005', MESSAGE = 'Gebuchte Buchungen lassen sich nicht löschen (GoBD) – bitte stornieren'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_entries_no_delete" BEFORE DELETE ON "migration_full_01"."acc_entries" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_entries_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_entries_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1006', MESSAGE = 'Gebuchte Buchungen sind unveränderbar (GoBD) – bitte stornieren'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_entries_no_update" BEFORE UPDATE OF location_id, seq, number, date, doc_date, due_date, period, text, doc_ref, source, source_id, source_key, postings, currency, party_name, reverses_id, prev_hash, hash, created_by, created_at ON "migration_full_01"."acc_entries" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_entries_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_entries_reversed_once"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."reversed_by" IS NULL THEN RAISE EXCEPTION USING ERRCODE = 'P1007', MESSAGE = 'Diese Buchung wurde schon storniert'; END IF; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_entries_reversed_once" BEFORE UPDATE OF reversed_by ON "migration_full_01"."acc_entries" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_entries_reversed_once"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_lines_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."acc_entries" WHERE "id" = OLD."entry_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1008', MESSAGE = 'Gebuchte Buchungen lassen sich nicht löschen (GoBD) – bitte stornieren'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_lines_no_delete" BEFORE DELETE ON "migration_full_01"."acc_lines" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_lines_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_lines_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1009', MESSAGE = 'Gebuchte Buchungen sind unveränderbar (GoBD) – bitte stornieren'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_lines_no_update" BEFORE UPDATE ON "migration_full_01"."acc_lines" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_lines_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_periods_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."locked_at" IS NULL AND EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1010', MESSAGE = 'Festgeschriebene Zeiträume lassen sich nicht wieder öffnen'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_periods_no_delete" BEFORE DELETE ON "migration_full_01"."acc_periods" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_periods_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_acc_periods_stay_locked"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."locked_at" IS NULL THEN RAISE EXCEPTION USING ERRCODE = 'P1011', MESSAGE = 'Festgeschriebene Zeiträume lassen sich nicht wieder öffnen'; END IF; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "acc_periods_stay_locked" BEFORE UPDATE OF locked_at, period ON "migration_full_01"."acc_periods" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_acc_periods_stay_locked"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_gift_card_ledger_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1012', MESSAGE = 'Das Gutschein-Journal ist unveränderbar – bitte eine Korrekturbuchung'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "gift_card_ledger_no_delete" BEFORE DELETE ON "migration_full_01"."gift_card_ledger" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_gift_card_ledger_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_gift_card_ledger_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1013', MESSAGE = 'Das Gutschein-Journal ist unveränderbar – bitte eine Korrekturbuchung'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "gift_card_ledger_no_update" BEFORE UPDATE ON "migration_full_01"."gift_card_ledger" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_gift_card_ledger_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoice_audit_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1014', MESSAGE = 'Das Rechnungsprotokoll ist unveränderlich'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoice_audit_no_delete" BEFORE DELETE ON "migration_full_01"."invoice_audit" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoice_audit_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoice_audit_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1015', MESSAGE = 'Das Rechnungsprotokoll ist unveränderlich'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoice_audit_no_update" BEFORE UPDATE ON "migration_full_01"."invoice_audit" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoice_audit_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoice_documents_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") AND EXISTS(SELECT 1 FROM "migration_full_01"."invoices" WHERE "id" = OLD."invoice_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1016', MESSAGE = 'Archivierte Dokumente sind unveränderlich'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoice_documents_no_delete" BEFORE DELETE ON "migration_full_01"."invoice_documents" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoice_documents_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoice_documents_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1017', MESSAGE = 'Archivierte Dokumente sind unveränderlich'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoice_documents_no_update" BEFORE UPDATE ON "migration_full_01"."invoice_documents" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoice_documents_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoice_payments_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") AND EXISTS(SELECT 1 FROM "migration_full_01"."invoices" WHERE "id" = OLD."invoice_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1018', MESSAGE = 'Zahlungen sind unveränderlich'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoice_payments_no_delete" BEFORE DELETE ON "migration_full_01"."invoice_payments" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoice_payments_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoice_payments_no_update"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1019', MESSAGE = 'Zahlungen sind unveränderlich – eine falsche Zahlung wird zurückgenommen'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoice_payments_no_update" BEFORE UPDATE ON "migration_full_01"."invoice_payments" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoice_payments_no_update"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoices_frozen"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."finalised_at" IS NULL AND (NEW."location_id" IS DISTINCT FROM OLD."location_id" OR NEW."kind" IS DISTINCT FROM OLD."kind" OR NEW."number" IS DISTINCT FROM OLD."number" OR NEW."title" IS DISTINCT FROM OLD."title" OR NEW."items" IS DISTINCT FROM OLD."items" OR NEW."currency" IS DISTINCT FROM OLD."currency" OR NEW."subtotal_cents" IS DISTINCT FROM OLD."subtotal_cents" OR NEW."tax_cents" IS DISTINCT FROM OLD."tax_cents" OR NEW."total_cents" IS DISTINCT FROM OLD."total_cents" OR NEW."issued_at" IS DISTINCT FROM OLD."issued_at" OR NEW."tax_mode" IS DISTINCT FROM OLD."tax_mode" OR NEW."tax_note" IS DISTINCT FROM OLD."tax_note" OR NEW."supply_from" IS DISTINCT FROM OLD."supply_from" OR NEW."supply_to" IS DISTINCT FROM OLD."supply_to" OR NEW."buyer_vat_id" IS DISTINCT FROM OLD."buyer_vat_id" OR NEW."leitweg_id" IS DISTINCT FROM OLD."leitweg_id" OR NEW."buyer_ref" IS DISTINCT FROM OLD."buyer_ref" OR NEW."skonto_percent" IS DISTINCT FROM OLD."skonto_percent" OR NEW."skonto_days" IS DISTINCT FROM OLD."skonto_days" OR NEW."inv_type" IS DISTINCT FROM OLD."inv_type" OR NEW."credit_type" IS DISTINCT FROM OLD."credit_type" OR NEW."ref_id" IS DISTINCT FROM OLD."ref_id" OR NEW."deduct_ids" IS DISTINCT FROM OLD."deduct_ids" OR NEW."deducted_cents" IS DISTINCT FROM OLD."deducted_cents" OR NEW."calc" IS DISTINCT FROM OLD."calc" OR NEW."finalised_at" IS DISTINCT FROM OLD."finalised_at") THEN RAISE EXCEPTION USING ERRCODE = 'P1020', MESSAGE = 'Festgeschriebene Rechnung: der Inhalt kann nicht mehr geändert werden'; END IF; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoices_frozen" BEFORE UPDATE OF location_id, kind, number, title, items, currency, subtotal_cents, tax_cents, total_cents, issued_at, tax_mode, tax_note, supply_from, supply_to, buyer_vat_id, leitweg_id, buyer_ref, skonto_percent, skonto_days, inv_type, credit_type, ref_id, deduct_ids, deducted_cents, calc, finalised_at ON "migration_full_01"."invoices" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoices_frozen"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoices_frozen_contact"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."finalised_at" IS NULL AND NOT NEW."contact_id" IS NULL AND NEW."contact_id" IS DISTINCT FROM OLD."contact_id" THEN RAISE EXCEPTION USING ERRCODE = 'P1021', MESSAGE = 'Festgeschriebene Rechnung: der Kunde kann nicht mehr gewechselt werden'; END IF; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoices_frozen_contact" BEFORE UPDATE OF contact_id ON "migration_full_01"."invoices" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoices_frozen_contact"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoices_frozen_snapshot"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."finalised_at" IS NULL AND NOT OLD."doc_hash" IS NULL AND (NEW."snapshot" IS DISTINCT FROM OLD."snapshot" OR NEW."doc_hash" IS DISTINCT FROM OLD."doc_hash") THEN RAISE EXCEPTION USING ERRCODE = 'P1022', MESSAGE = 'Festgeschriebene Rechnung: Momentaufnahme und Prüfsumme sind unveränderlich'; END IF; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoices_frozen_snapshot" BEFORE UPDATE OF snapshot, doc_hash ON "migration_full_01"."invoices" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoices_frozen_snapshot"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoices_no_delete"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."finalised_at" IS NULL AND EXISTS(SELECT 1 FROM "migration_full_01"."locations" WHERE "id" = OLD."location_id") THEN RAISE EXCEPTION USING ERRCODE = 'P1023', MESSAGE = 'Festgeschriebene Rechnungen werden nicht gelöscht (Aufbewahrungspflicht) – stornieren statt löschen'; END IF; RETURN OLD; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoices_no_delete" BEFORE DELETE ON "migration_full_01"."invoices" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoices_no_delete"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_invoices_no_reopen"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN IF NOT OLD."finalised_at" IS NULL AND (NEW."status" = 'draft' OR (OLD."status" = 'void' AND NEW."status" <> 'void')) THEN RAISE EXCEPTION USING ERRCODE = 'P1024', MESSAGE = 'Festgeschriebene Rechnung: nicht zurück in den Entwurf, eine stornierte bleibt storniert'; END IF; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "invoices_no_reopen" BEFORE UPDATE OF status ON "migration_full_01"."invoices" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_invoices_no_reopen"();
--> statement-breakpoint
CREATE FUNCTION "migration_full_01"."guard_office_versions_immutable"() RETURNS trigger LANGUAGE plpgsql AS $$ BEGIN RAISE EXCEPTION USING ERRCODE = 'P1025', MESSAGE = 'Versionen sind unveränderlich – jede Änderung ist eine neue Version'; RETURN NEW; END $$;
--> statement-breakpoint
CREATE TRIGGER "office_versions_immutable" BEFORE UPDATE ON "migration_full_01"."office_versions" FOR EACH ROW EXECUTE FUNCTION "migration_full_01"."guard_office_versions_immutable"();
