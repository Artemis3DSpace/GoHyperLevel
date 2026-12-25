import { customType, pgTable, pgSchema, uniqueIndex, foreignKey, text, index, doublePrecision, bigint, primaryKey } from "drizzle-orm/pg-core"
import { sql } from "drizzle-orm"

const bytea = customType<{ data: Buffer; driverData: Buffer }>({ dataType: () => 'bytea' });

export const migrationFull01 = pgSchema("migration_full_01");


export const adsCapiLogInMigrationFull01 = migrationFull01.table("ads_capi_log", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	eventName: text("event_name").notNull(),
	eventId: text("event_id").notNull(),
	contactId: text("contact_id"),
	status: text().notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_92724f70d974b7293d0ec87c").using("btree", table.locationId.asc().nullsLast(), table.eventId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_48e1e2f32bc54ee7747a655c"
		}).onDelete("cascade"),
]);

export const adsGconvQueueInMigrationFull01 = migrationFull01.table("ads_gconv_queue", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	event: text().notNull(),
	orderId: text("order_id").notNull(),
	contactId: text("contact_id"),
	conversionAction: text("conversion_action").notNull(),
	value: doublePrecision(),
	currency: text().default('').notNull(),
	occurredAt: text("occurred_at").notNull(),
	clickKind: text("click_kind").default('').notNull(),
	status: text().default('pending').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAt: text("next_at").notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	sentAt: text("sent_at"),
}, (table) => [
	index("i_0df29f3b44d167f53a3be039").using("btree", table.status.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	uniqueIndex("i_124fb8fd12d4ed5b2f4ecbe2").using("btree", table.locationId.asc().nullsLast(), table.orderId.asc().nullsLast(), table.conversionAction.asc().nullsLast()),
	index("i_534e0b5f9d2ea2150f050a99").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_8e48e29679bdb18bd1e1ba4b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_85073837da1f18e57c6571c2"
		}).onDelete("cascade"),
]);

export const adsLeadformsInMigrationFull01 = migrationFull01.table("ads_leadforms", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	pageId: text("page_id").notNull(),
	formId: text("form_id").default('').notNull(),
	spec: text().default('{}').notNull(),
	status: text().default('ready').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_55920e2ce1b96dcfc750783f").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_743b466b11857848d2811531"
		}).onDelete("cascade"),
]);

export const adsRuleLogInMigrationFull01 = migrationFull01.table("ads_rule_log", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ruleId: text("rule_id").notNull(),
	ruleName: text("rule_name").notNull(),
	platform: text().notNull(),
	campaignId: text("campaign_id").notNull(),
	campaignName: text("campaign_name").default('').notNull(),
	value: doublePrecision(),
	action: text().notNull(),
	result: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_b18aca24496bd9e7c31c5599").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_787de98799dfd0aa1a287881"
		}).onDelete("cascade"),
]);

export const adsGconvSettingsInMigrationFull01 = migrationFull01.table("ads_gconv_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(0).notNull(),
	config: text().default('{}').notNull(),
	lastRunAt: text("last_run_at"),
	lastError: text("last_error").default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7aab6763a0aec0c686eccb5d"
		}).onDelete("cascade"),
]);

export const adsOauthPendingInMigrationFull01 = migrationFull01.table("ads_oauth_pending", {
	nonce: text().primaryKey().notNull(),
	platform: text().notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	verifier: text().notNull(),
	redirectUri: text("redirect_uri").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	leadAds: bigint("lead_ads", { mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_042e0f3d6080b73a922a30b0"
		}).onDelete("cascade"),
]);

export const migrationsInMigrationFull01 = migrationFull01.table("_migrations", {
	name: text().primaryKey().notNull(),
	appliedAt: text("applied_at").notNull(),
});

export const abTestsInMigrationFull01 = migrationFull01.table("ab_tests", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	pageId: text("page_id").notNull(),
	name: text().notNull(),
	status: text().default('draft').notNull(),
	goal: text().default('{}').notNull(),
	winnerId: text("winner_id"),
	startedAt: text("started_at"),
	endedAt: text("ended_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_bbbe22468e3fc440be921fab").using("btree", table.pageId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_d8ca025c313432406aa62673").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [funnelPagesInMigrationFull01.id],
			name: "fk_9ef45ade5ce8736dfa832a5b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_da87f22e2c0091dc59afa4b8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fdc908e4f23e94135fb49949"
		}).onDelete("cascade"),
]);

export const abuseReportsInMigrationFull01 = migrationFull01.table("abuse_reports", {
	id: text().primaryKey().notNull(),
	category: text().notNull(),
	urls: text().notNull(),
	explanation: text().notNull(),
	reporterName: text("reporter_name").default('').notNull(),
	reporterEmail: text("reporter_email").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	goodFaith: bigint("good_faith", { mode: "number" }).default(0).notNull(),
	tenantId: text("tenant_id"),
	status: text().default('new').notNull(),
	decision: text().default('').notNull(),
	decidedAt: text("decided_at"),
	decidedBy: text("decided_by").default('').notNull(),
	ipHash: text("ip_hash").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a24a5ac717ee88dc83a42c1d").using("btree", table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
]);

export const academyMetaInMigrationFull01 = migrationFull01.table("academy_meta", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
});

export const academyStateInMigrationFull01 = migrationFull01.table("academy_state", {
	userId: text("user_id").primaryKey().notNull(),
	tourId: text("tour_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	step: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_79c36ad6c4754c7fa189ecaf"
		}).onDelete("cascade"),
]);

export const accAccountsInMigrationFull01 = migrationFull01.table("acc_accounts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	number: text().notNull(),
	name: text().notNull(),
	type: text().notNull(),
	kind: text().default('').notNull(),
	autoTax: text("auto_tax").default('').notNull(),
	grp: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	custom: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_32c133b10df780272e84a55e").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c644bb2a7eb93a2b05af9486"
		}).onDelete("cascade"),
]);

export const accAuditInMigrationFull01 = migrationFull01.table("acc_audit", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	at: text().notNull(),
	userId: text("user_id"),
	actor: text().default('').notNull(),
	action: text().notNull(),
	entryId: text("entry_id"),
	detail: text().default('').notNull(),
}, (table) => [
	index("i_942675598ad30a3cb0f71a1e").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4cd2f6943e30b4ff83e7cede"
		}).onDelete("cascade"),
]);

export const accBankImportsInMigrationFull01 = migrationFull01.table("acc_bank_imports", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().default('').notNull(),
	format: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	txns: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	newTxns: bigint("new_txns", { mode: "number" }).default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6bb9c46e852832695728b57d"
		}).onDelete("cascade"),
]);

export const accBankTxnsInMigrationFull01 = migrationFull01.table("acc_bank_txns", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	importId: text("import_id"),
	bookingDate: text("booking_date").notNull(),
	valueDate: text("value_date").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	currency: text().default('EUR').notNull(),
	counterparty: text().default('').notNull(),
	counterpartyIban: text("counterparty_iban").default('').notNull(),
	purpose: text().default('').notNull(),
	endToEndId: text("end_to_end_id").default('').notNull(),
	bankRef: text("bank_ref").default('').notNull(),
	accountIban: text("account_iban").default('').notNull(),
	dedupeKey: text("dedupe_key").notNull(),
	status: text().default('open').notNull(),
	match: text().default('{}').notNull(),
	entryId: text("entry_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_9d5eb126404baeba60ac51a7").using("btree", table.locationId.asc().nullsLast(), table.dedupeKey.asc().nullsLast()),
	index("i_c9ae08a819c74a86b7f77d20").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.bookingDate.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b2a8e369c49722d3e06332a6"
		}).onDelete("cascade"),
]);

export const accLinesInMigrationFull01 = migrationFull01.table("acc_lines", {
	id: text().primaryKey().notNull(),
	entryId: text("entry_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lineNo: bigint("line_no", { mode: "number" }).notNull(),
	account: text().notNull(),
	side: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cents: bigint({ mode: "number" }).notNull(),
	taxCode: text("tax_code").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isTax: bigint("is_tax", { mode: "number" }).default(0).notNull(),
	text: text().default('').notNull(),
}, (table) => [
	index("i_645be3d229325d0d471006e3").using("btree", table.locationId.asc().nullsLast(), table.account.asc().nullsLast()),
	index("i_d385781fd5d39ccd910675bd").using("btree", table.entryId.asc().nullsLast()),
	foreignKey({
			columns: [table.entryId],
			foreignColumns: [accEntriesInMigrationFull01.id],
			name: "fk_8209ace1a28cfe336d89346c"
		}).onDelete("cascade"),
]);

export const accDocumentsInMigrationFull01 = migrationFull01.table("acc_documents", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	sha256: text().notNull(),
	source: text().default('receipt').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c2e8e312487ae5e54a848906").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2f643ef50766ea6e4233b5e3"
		}).onDelete("cascade"),
]);

export const accEntriesInMigrationFull01 = migrationFull01.table("acc_entries", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).notNull(),
	number: text().notNull(),
	date: text().notNull(),
	docDate: text("doc_date").notNull(),
	dueDate: text("due_date"),
	period: text().notNull(),
	text: text().notNull(),
	docRef: text("doc_ref").default('').notNull(),
	source: text().default('manual').notNull(),
	sourceId: text("source_id"),
	sourceKey: text("source_key"),
	postings: text().notNull(),
	currency: text().default('EUR').notNull(),
	partyName: text("party_name").default('').notNull(),
	contactId: text("contact_id"),
	receiptId: text("receipt_id"),
	documentId: text("document_id"),
	reversesId: text("reverses_id"),
	reversedBy: text("reversed_by"),
	prevHash: text("prev_hash").default('').notNull(),
	hash: text().notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("acc_entries_source_key").using("btree", table.locationId.asc().nullsFirst(), table.sourceKey.asc().nullsFirst()).where(sql`(NOT (source_key IS NULL))`),
	index("i_46768711226e75299a7e66c7").using("btree", table.contactId.asc().nullsLast()),
	index("i_7fcaeceaa5a42380382c1a70").using("btree", table.locationId.asc().nullsLast(), table.period.asc().nullsLast()),
	index("i_a10575e82353841db19168dd").using("btree", table.locationId.asc().nullsLast(), table.date.asc().nullsLast()),
	index("i_d6b5a312a5d86cb26b017efd").using("btree", table.locationId.asc().nullsLast(), table.docRef.asc().nullsLast()),
	uniqueIndex("i_f7df652b2920340321af04fb").using("btree", table.locationId.asc().nullsLast(), table.seq.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_665701f0758b82d5bf6ef04a"
		}).onDelete("cascade"),
]);

export const accPeriodsInMigrationFull01 = migrationFull01.table("acc_periods", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	period: text().notNull(),
	lockedAt: text("locked_at"),
	lockedBy: text("locked_by"),
	lockedByName: text("locked_by_name").default('').notNull(),
}, (table) => [
	uniqueIndex("i_8e74598c249b1f0853d370a8").using("btree", table.locationId.asc().nullsLast(), table.period.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_50d4b87f884e7c68fdfd90df"
		}).onDelete("cascade"),
]);

export const accSettingsInMigrationFull01 = migrationFull01.table("acc_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	receiptKey: text("receipt_key"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b6a7eec6941b3eaf43bc4f5d"
		}).onDelete("cascade"),
]);

export const accReceiptsInMigrationFull01 = migrationFull01.table("acc_receipts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	documentId: text("document_id"),
	status: text().default('inbox').notNull(),
	source: text().default('upload').notNull(),
	supplier: text().default('').notNull(),
	supplierKey: text("supplier_key").default('').notNull(),
	supplierVatId: text("supplier_vat_id").default('').notNull(),
	invoiceNo: text("invoice_no").default('').notNull(),
	invoiceDate: text("invoice_date"),
	dueDate: text("due_date"),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	netCents: bigint("net_cents", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	vatCents: bigint("vat_cents", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	grossCents: bigint("gross_cents", { mode: "number" }),
	vatRate: doublePrecision("vat_rate"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	reverseCharge: bigint("reverse_charge", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creditNote: bigint("credit_note", { mode: "number" }).default(0).notNull(),
	lines: text().default('[]').notNull(),
	account: text().default('').notNull(),
	payment: text().default('open').notNull(),
	extraction: text().default('{}').notNull(),
	iban: text().default('').notNull(),
	contactId: text("contact_id"),
	entryId: text("entry_id"),
	paymentEntryId: text("payment_entry_id"),
	bankTxnId: text("bank_txn_id"),
	note: text().default('').notNull(),
	fromEmail: text("from_email").default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_317454fd6f1954325a7620e2").using("btree", table.contactId.asc().nullsLast()),
	index("i_3690a07c483786e48bc27a21").using("btree", table.locationId.asc().nullsLast(), table.supplierKey.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_ad5bef36af068346d76fa5c7").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4058896c1159e154dbed42f3"
		}).onDelete("cascade"),
]);

export const adsActivityInMigrationFull01 = migrationFull01.table("ads_activity", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	campaignId: text("campaign_id"),
	platform: text(),
	remoteId: text("remote_id"),
	kind: text().notNull(),
	summary: text().notNull(),
	actor: text().default('').notNull(),
	via: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_e7a0ff0a399052f8124837f7").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1029ca263894435eb0f0ab03"
		}).onDelete("cascade"),
]);

export const adsCampaignsInMigrationFull01 = migrationFull01.table("ads_campaigns", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	kind: text().notNull(),
	name: text().notNull(),
	goal: text().notNull(),
	status: text().default('draft').notNull(),
	spec: text().default('{}').notNull(),
	remote: text().default('{}').notNull(),
	remoteId: text("remote_id"),
	currency: text().default('EUR').notNull(),
	lastError: text("last_error"),
	createdBy: text("created_by"),
	createdVia: text("created_via"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	publishedAt: text("published_at"),
}, (table) => [
	index("i_521e218b124371031aff86f0").using("btree", table.locationId.asc().nullsLast(), table.platform.asc().nullsLast(), table.remoteId.asc().nullsLast()),
	index("i_76db61c958f70cad4e73ed03").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5a219ca9b87e2316ae641c4f"
		}).onDelete("cascade"),
]);

export const adsApprovalsInMigrationFull01 = migrationFull01.table("ads_approvals", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	campaignId: text("campaign_id"),
	remoteId: text("remote_id").notNull(),
	campaignName: text("campaign_name").default('').notNull(),
	action: text().notNull(),
	payload: text().default('{}').notNull(),
	summary: text().notNull(),
	requestedBy: text("requested_by"),
	requestedByName: text("requested_by_name").default('').notNull(),
	requestedVia: text("requested_via").default('').notNull(),
	status: text().default('pending').notNull(),
	decidedBy: text("decided_by"),
	decidedByName: text("decided_by_name").default('').notNull(),
	decidedAt: text("decided_at"),
	result: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	index("i_e1e8f6cd61fb5d8e07f3df8b").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_25ee227a37ef59c38ef9ca06"
		}).onDelete("cascade"),
]);

export const adsAudiencesInMigrationFull01 = migrationFull01.table("ads_audiences", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	kind: text().notNull(),
	name: text().notNull(),
	smartListId: text("smart_list_id"),
	sourceId: text("source_id"),
	platformId: text("platform_id").default('').notNull(),
	status: text().default('pending').notNull(),
	spec: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sent: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skipped: bigint({ mode: "number" }).default(0).notNull(),
	lastError: text("last_error"),
	lastSyncAt: text("last_sync_at"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_eb6e1e54b103e839c8381495").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4b08c3708107f1825ac7ec97"
		}).onDelete("cascade"),
]);

export const adsRulesInMigrationFull01 = migrationFull01.table("ads_rules", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	platform: text().default('all').notNull(),
	campaignRef: text("campaign_ref").default('').notNull(),
	metric: text().notNull(),
	op: text().notNull(),
	value: doublePrecision().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	windowDays: bigint("window_days", { mode: "number" }).default(3).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minSpendCents: bigint("min_spend_cents", { mode: "number" }).default(0).notNull(),
	action: text().default('pause').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	lastRunAt: text("last_run_at"),
	lastTriggeredAt: text("last_triggered_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	timesTriggered: bigint("times_triggered", { mode: "number" }).default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1781b9e14c45988c11ecbb6f").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_354e9cb8ce48ddddabfaf3dc"
		}).onDelete("cascade"),
]);

export const affiliatePayoutsInMigrationFull01 = migrationFull01.table("affiliate_payouts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	affiliateId: text("affiliate_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	currency: text().default('EUR').notNull(),
	method: text().default('sepa').notNull(),
	reference: text().default('').notNull(),
	status: text().default('open').notNull(),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
}, (table) => [
	foreignKey({
			columns: [table.affiliateId],
			foreignColumns: [affiliatesInMigrationFull01.id],
			name: "fk_c734fc32bd0048da60ed46d6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a4d7bca0e3048dbbde880406"
		}).onDelete("cascade"),
]);

export const affiliateSessionsInMigrationFull01 = migrationFull01.table("affiliate_sessions", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	affiliateId: text("affiliate_id").notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.affiliateId],
			foreignColumns: [affiliatesInMigrationFull01.id],
			name: "fk_d6a65e2bf6ac77f48d17c1bf"
		}).onDelete("cascade"),
]);

export const affiliateLoginTokensInMigrationFull01 = migrationFull01.table("affiliate_login_tokens", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	affiliateId: text("affiliate_id").notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
}, (table) => [
	foreignKey({
			columns: [table.affiliateId],
			foreignColumns: [affiliatesInMigrationFull01.id],
			name: "fk_1aec52092a7e09f4978c7555"
		}).onDelete("cascade"),
]);

export const affiliatesInMigrationFull01 = migrationFull01.table("affiliates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	programId: text("program_id").notNull(),
	contactId: text("contact_id"),
	name: text().default('').notNull(),
	email: text().notNull(),
	code: text().notNull(),
	status: text().default('pending').notNull(),
	payoutMethod: text("payout_method").default('sepa').notNull(),
	iban: text().default('').notNull(),
	bic: text().default('').notNull(),
	paypalEmail: text("paypal_email").default('').notNull(),
	notes: text().default('').notNull(),
	source: text().default('manual').notNull(),
	loginIpHash: text("login_ip_hash").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_499ce4596cbd66ca6d317c36").using("btree", table.programId.asc().nullsLast(), table.email.asc().nullsLast()),
	uniqueIndex("i_a2219230d95958a19f0959c5").using("btree", table.locationId.asc().nullsLast(), table.code.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_73e3676e6d31bdf20fc4fbee"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.programId],
			foreignColumns: [affiliateProgramsInMigrationFull01.id],
			name: "fk_7b96b99a63e00bf967193234"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_03d739d7b215c5862f73fe0b"
		}).onDelete("cascade"),
]);

export const affiliateCommissionsInMigrationFull01 = migrationFull01.table("affiliate_commissions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	programId: text("program_id").notNull(),
	affiliateId: text("affiliate_id").notNull(),
	contactId: text("contact_id"),
	invoiceId: text("invoice_id"),
	kind: text().default('sale').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	baseCents: bigint("base_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	originalCents: bigint("original_cents", { mode: "number" }),
	status: text().default('pending').notNull(),
	note: text().default('').notNull(),
	reversalOf: text("reversal_of"),
	payoutId: text("payout_id"),
	createdAt: text("created_at").notNull(),
	approvedAt: text("approved_at"),
	paidAt: text("paid_at"),
	reversedAt: text("reversed_at"),
}, (table) => [
	uniqueIndex("affiliate_commissions_clawback").using("btree", table.reversalOf.asc().nullsFirst()).where(sql`(NOT (reversal_of IS NULL))`),
	uniqueIndex("affiliate_commissions_sale").using("btree", table.programId.asc().nullsFirst(), table.invoiceId.asc().nullsFirst()).where(sql`(kind <> 'clawback'::text)`),
	index("i_ac8ae00e43e9915bf1709194").using("btree", table.affiliateId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.affiliateId],
			foreignColumns: [affiliatesInMigrationFull01.id],
			name: "fk_679f39868749a414e61aed36"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_62ced4c948e0b8a69b35a9d0"
		}).onDelete("cascade"),
]);

export const adsSettingsInMigrationFull01 = migrationFull01.table("ads_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxDailyBudgetCents: bigint("max_daily_budget_cents", { mode: "number" }).default(50000).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_04fcd582c1f1022f7f44ff9e"
		}).onDelete("cascade"),
]);

export const affiliateClicksInMigrationFull01 = migrationFull01.table("affiliate_clicks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	affiliateId: text("affiliate_id").notNull(),
	visitorId: text("visitor_id").default('').notNull(),
	ipHash: text("ip_hash").default('').notNull(),
	landing: text().default('').notNull(),
	referrer: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	counted: bigint({ mode: "number" }).default(1).notNull(),
	reason: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_518ee6234668fc66896e6fc1").using("btree", table.affiliateId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.affiliateId],
			foreignColumns: [affiliatesInMigrationFull01.id],
			name: "fk_b607bfcf7b296613e997c029"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_42fc4ac9ec48aaecc32fa9be"
		}).onDelete("cascade"),
]);

export const agencyApiKeysInMigrationFull01 = migrationFull01.table("agency_api_keys", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	prefix: text().notNull(),
	keyHash: text("key_hash").notNull(),
	scope: text().default('write').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
}, (table) => [
	uniqueIndex("i_18f909a03d35d012bef9f3e7").using("btree", table.keyHash.asc().nullsLast()),
]);

export const agencySettingsInMigrationFull01 = migrationFull01.table("agency_settings", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
});

export const agentEventsInMigrationFull01 = migrationFull01.table("agent_events", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	type: text().notNull(),
	area: text(),
	userId: text("user_id"),
	data: text().default('{}').notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_d2c5de532b719eb9ca959a1a").using("btree", table.locationId.asc().nullsLast(), table.seq.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7d40f0c8b3dc49988d4de633"
		}).onDelete("cascade"),
]);

export const agentBridgeCodesInMigrationFull01 = migrationFull01.table("agent_bridge_codes", {
	codeHash: text("code_hash").primaryKey().notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
});

export const agentAiRunsInMigrationFull01 = migrationFull01.table("agent_ai_runs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	prompt: text().default('').notNull(),
	result: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	status: text().default('ok').notNull(),
	appliedAgentId: text("applied_agent_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_43eb10ba52994c5d4ab5a44a").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a50bb08ce8c19e00ae1acbef"
		}).onDelete("cascade"),
]);

export const agentBridgeJobsInMigrationFull01 = migrationFull01.table("agent_bridge_jobs", {
	id: text().primaryKey().notNull(),
	deviceId: text("device_id").notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	cli: text().default('').notNull(),
	mcpTokenHash: text("mcp_token_hash").notNull(),
	status: text().default('queued').notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	startedAt: text("started_at"),
	finishedAt: text("finished_at"),
});

export const agentFilesInMigrationFull01 = migrationFull01.table("agent_files", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	name: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	data: bytea("data").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0a4d340e6da52036ebe93ebe"
		}).onDelete("cascade"),
]);

export const agencyBannersInMigrationFull01 = migrationFull01.table("agency_banners", {
	id: text().primaryKey().notNull(),
	title: text().notNull(),
	message: text().default('').notNull(),
	linkUrl: text("link_url").default('').notNull(),
	linkLabel: text("link_label").default('').notNull(),
	tone: text().default('info').notNull(),
	locationIds: text("location_ids"),
	startsAt: text("starts_at"),
	endsAt: text("ends_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dismissible: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const agentGptKeysInMigrationFull01 = migrationFull01.table("agent_gpt_keys", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	name: text().notNull(),
	prefix: text().notNull(),
	keyHash: text("key_hash").notNull(),
	tools: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allowWrite: bigint("allow_write", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allowSensitive: bigint("allow_sensitive", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
}, (table) => [
	uniqueIndex("i_a60c211f11e21a07c4bd2115").using("btree", table.keyHash.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_50f38548f5b4bcc4ae00e1e9"
		}).onDelete("cascade"),
]);

export const agentBridgeDevicesInMigrationFull01 = migrationFull01.table("agent_bridge_devices", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	name: text().default('').notNull(),
	cli: text().default('').notNull(),
	clis: text().default('[]').notNull(),
	version: text().default('').notNull(),
	tokenHash: text("token_hash").notNull(),
	prefix: text().notNull(),
	createdAt: text("created_at").notNull(),
	lastSeenAt: text("last_seen_at"),
	model: text().default('').notNull(),
}, (table) => [
	uniqueIndex("i_dba3ff1060dd28581ebeae3d").using("btree", table.tokenHash.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dc6ec3ce72183c376cd77622"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_c1e273f10ce39413fe48e513"
		}).onDelete("cascade"),
]);

export const agentPendingInMigrationFull01 = migrationFull01.table("agent_pending", {
	id: text().primaryKey().notNull(),
	conversationId: text("conversation_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	agentId: text("agent_id"),
	kind: text().default('loop').notNull(),
	callId: text("call_id").notNull(),
	tool: text().notNull(),
	klass: text().notNull(),
	args: text().notNull(),
	argsHash: text("args_hash").notNull(),
	tokenHash: text("token_hash").notNull(),
	summary: text().default('').notNull(),
	target: text().default('').notNull(),
	status: text().default('pending').notNull(),
	result: text(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	decidedAt: text("decided_at"),
	decidedBy: text("decided_by"),
}, (table) => [
	index("i_8ecdbe79140522f3e088a609").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ecea44f6ddc4aff774ec7634"
		}).onDelete("cascade"),
]);

export const agentRunsInMigrationFull01 = migrationFull01.table("agent_runs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	agentId: text("agent_id"),
	userId: text("user_id"),
	conversationId: text("conversation_id"),
	source: text().notNull(),
	status: text().default('running').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	steps: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inputTokens: bigint("input_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outputTokens: bigint("output_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	model: text().default('').notNull(),
	error: text().default('').notNull(),
	summary: text().default('').notNull(),
	startedAt: text("started_at").notNull(),
	finishedAt: text("finished_at"),
}, (table) => [
	index("i_f72a4b7b2b24cfffd0e1bd65").using("btree", table.locationId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_521fe5b74321c8165fc89bfb"
		}).onDelete("cascade"),
]);

export const agentMemoryInMigrationFull01 = migrationFull01.table("agent_memory", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	agentKey: text("agent_key").notNull(),
	text: text().notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c542f849ca7b4ff0bd81a36e").using("btree", table.locationId.asc().nullsLast(), table.agentKey.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_44e803554d66520f08171a6c"
		}).onDelete("cascade"),
]);

export const agentsInMigrationFull01 = migrationFull01.table("agents", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ownerId: text("owner_id").notNull(),
	name: text().notNull(),
	emoji: text().default('🤖').notNull(),
	color: text().default('').notNull(),
	description: text().default('').notNull(),
	instructions: text().default('').notNull(),
	connectionId: text("connection_id").default('').notNull(),
	model: text().default('').notNull(),
	tools: text(),
	mode: text().default('ask').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	confirmSensitive: bigint("confirm_sensitive", { mode: "number" }).default(1).notNull(),
	knowledge: text().default('{}').notNull(),
	starters: text().default('[]').notNull(),
	visibility: text().default('private').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	webFetch: bigint("web_fetch", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxSteps: bigint("max_steps", { mode: "number" }).default(12).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	memory: bigint({ mode: "number" }).default(1).notNull(),
	responder: text().default('{}').notNull(),
	schedules: text().default('[]').notNull(),
	scheduleState: text("schedule_state").default('{}').notNull(),
	template: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_d8ebbe72f7fad3160ea7da2d").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5ce7d4f550d977eabdf8fd89"
		}).onDelete("cascade"),
]);

export const aiBookingSettingsInMigrationFull01 = migrationFull01.table("ai_booking_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_81bce5725626a7fc10414a9d"
		}).onDelete("cascade"),
]);

export const aiConversationsInMigrationFull01 = migrationFull01.table("ai_conversations", {
	conversationId: text("conversation_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	botStatus: text("bot_status").default('active').notNull(),
	handoffReason: text("handoff_reason").default('').notNull(),
	handoffAt: text("handoff_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	botReplies: bigint("bot_replies", { mode: "number" }).default(0).notNull(),
	summary: text().default('').notNull(),
	nextStep: text("next_step").default('').notNull(),
	summaryAt: text("summary_at"),
	opportunityId: text("opportunity_id"),
	taskId: text("task_id"),
	answeredUntil: text("answered_until"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e95f6fe92632300ff1fbf297"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.conversationId],
			foreignColumns: [conversationsInMigrationFull01.id],
			name: "fk_f807535bff861911eb11d857"
		}).onDelete("cascade"),
]);

export const agentLocationSettingsInMigrationFull01 = migrationFull01.table("agent_location_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ad24e7c758d8ae08e3a6894d"
		}).onDelete("cascade"),
]);

export const aiConnectionsInMigrationFull01 = migrationFull01.table("ai_connections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id"),
	provider: text().notNull(),
	label: text().default('').notNull(),
	baseUrl: text("base_url").default('').notNull(),
	apiKey: text("api_key"),
	authStyle: text("auth_style").default('bearer').notNull(),
	authHeader: text("auth_header").default('').notNull(),
	extraHeaders: text("extra_headers"),
	capabilities: text().default('[]').notNull(),
	models: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	options: text().default('{}').notNull(),
	status: text().default('').notNull(),
	statusMessage: text("status_message").default('').notNull(),
	checkedAt: text("checked_at"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	webhookSecret: text("webhook_secret"),
}, (table) => [
	index("i_f89544e40c764994ac65cd80").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_be24d8db5e06ae442bf152ea"
		}).onDelete("cascade"),
]);

export const aiEffortInMigrationFull01 = migrationFull01.table("ai_effort", {
	scope: text().primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const aiSubscriptionsInMigrationFull01 = migrationFull01.table("ai_subscriptions", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	kind: text().notNull(),
	clientId: text("client_id").default('').notNull(),
	subject: text().default('').notNull(),
	email: text().default('').notNull(),
	name: text().default('').notNull(),
	plan: text().default('').notNull(),
	creds: text(),
	scopes: text().default('[]').notNull(),
	status: text().default('connected').notNull(),
	statusMessage: text("status_message").default('').notNull(),
	model: text().default('').notNull(),
	werkstattModel: text("werkstatt_model").default('').notNull(),
	uses: text().default('{"agent":true,"assistant":true,"werkstatt":true}').notNull(),
	accessExpiresAt: text("access_expires_at"),
	refreshValidUntil: text("refresh_valid_until"),
	connectedAt: text("connected_at"),
	lastRefreshedAt: text("last_refreshed_at"),
	lastUsedAt: text("last_used_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_008a9242b0db039be5d521be").using("btree", table.userId.asc().nullsLast(), table.kind.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_abac19bdd6a2594b9b7fc631"
		}).onDelete("cascade"),
]);

export const aiRoutingInMigrationFull01 = migrationFull01.table("ai_routing", {
	scope: text().primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const appPushTokensInMigrationFull01 = migrationFull01.table("app_push_tokens", {
	id: text().primaryKey().notNull(),
	deviceId: text("device_id").notNull(),
	userId: text("user_id").notNull(),
	provider: text().notNull(),
	via: text().notNull(),
	ref: text().notNull(),
	tokenHash: text("token_hash").notNull(),
	appId: text("app_id").default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastOkAt: text("last_ok_at"),
	lastError: text("last_error").default('').notNull(),
}, (table) => [
	index("i_217369b16fd6ce4e74587fc0").using("btree", table.userId.asc().nullsLast()),
	uniqueIndex("i_2eafb3111d0078f636d1c9d9").using("btree", table.deviceId.asc().nullsLast(), table.provider.asc().nullsLast()),
	foreignKey({
			columns: [table.deviceId],
			foreignColumns: [mobileDevicesInMigrationFull01.id],
			name: "fk_3729c2555caf7bdeb8293b55"
		}).onDelete("cascade"),
]);

export const appointmentGuestsInMigrationFull01 = migrationFull01.table("appointment_guests", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	appointmentId: text("appointment_id").notNull(),
	email: text().notNull(),
	invitedAt: text("invited_at"),
	createdAt: text("created_at").notNull(),
	state: text().default('').notNull(),
}, (table) => [
	uniqueIndex("i_2e3e1828c145a1b97ca57e07").using("btree", table.appointmentId.asc().nullsLast(), table.email.asc().nullsLast()),
	index("i_9ce20754acbf94e8cd39161d").using("btree", table.state.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_baa8e3d0de96044f7a295020").using("btree", table.locationId.asc().nullsLast(), table.email.asc().nullsLast()),
	foreignKey({
			columns: [table.appointmentId],
			foreignColumns: [appointmentsInMigrationFull01.id],
			name: "fk_76bf45a673837d4b17ad5242"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cb859c07c6183653421e4cb9"
		}).onDelete("cascade"),
]);

export const aiToolKeysInMigrationFull01 = migrationFull01.table("ai_tool_keys", {
	keyId: text("key_id").primaryKey().notNull(),
	kind: text().notNull(),
	tool: text().notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
});

export const aiSettingsInMigrationFull01 = migrationFull01.table("ai_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	apiKey: text("api_key"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2281a7518d72548f6c094bd1"
		}).onDelete("cascade"),
]);

export const appDirectoryInMigrationFull01 = migrationFull01.table("app_directory", {
	id: text().primaryKey().notNull(),
	kind: text().notNull(),
	key: text().notNull(),
	instanceUrl: text("instance_url").notNull(),
	name: text().default('').notNull(),
	source: text().default('admin').notNull(),
	createdAt: text("created_at").notNull(),
	verifiedAt: text("verified_at"),
}, (table) => [
	uniqueIndex("i_b098eb7b0aea5e48011f8c8a").using("btree", table.kind.asc().nullsLast(), table.key.asc().nullsLast()),
]);

export const aiProviderSettingsInMigrationFull01 = migrationFull01.table("ai_provider_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	provider: text().default('').notNull(),
	openaiModel: text("openai_model").default('').notNull(),
	openaiKey: text("openai_key"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_330516c48500a3744ca6e6dd"
		}).onDelete("cascade"),
]);

export const appointmentCheckinsInMigrationFull01 = migrationFull01.table("appointment_checkins", {
	appointmentId: text("appointment_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	checkedInAt: text("checked_in_at").notNull(),
	byUser: text("by_user"),
}, (table) => [
	index("i_77ccfb5675109a002128726b").using("btree", table.locationId.asc().nullsLast(), table.checkedInAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f35b38638ab627db1277526c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.appointmentId],
			foreignColumns: [appointmentsInMigrationFull01.id],
			name: "fk_7eced9cce013453e19f04cf6"
		}).onDelete("cascade"),
]);

export const attributionTouchesInMigrationFull01 = migrationFull01.table("attribution_touches", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	visitorId: text("visitor_id"),
	contactId: text("contact_id"),
	kind: text().default('visit').notNull(),
	channel: text().default('direct').notNull(),
	source: text().default('').notNull(),
	medium: text().default('').notNull(),
	campaign: text().default('').notNull(),
	content: text().default('').notNull(),
	term: text().default('').notNull(),
	gclid: text().default('').notNull(),
	fbclid: text().default('').notNull(),
	clickId: text("click_id").default('').notNull(),
	ref: text().default('').notNull(),
	referrer: text().default('').notNull(),
	landingPage: text("landing_page").default('').notNull(),
	funnelId: text("funnel_id"),
	pageId: text("page_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_9e0a40196735be59a23f2cb2").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_a1491469abceb7bee7c4b6f9").using("btree", table.locationId.asc().nullsLast(), table.visitorId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_7a4ada30308efb327957baab"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0fe678004af07c5f0e4e2277"
		}).onDelete("cascade"),
]);

export const appointmentInvoicesInMigrationFull01 = migrationFull01.table("appointment_invoices", {
	appointmentId: text("appointment_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_d2f39d5a3a06108a484b2b3f").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_d9355125d0b605b6cbf98a2c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_07d113895ce4e5db7dfb9489"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.appointmentId],
			foreignColumns: [appointmentsInMigrationFull01.id],
			name: "fk_7c2c71761d6c85e24afb6a22"
		}).onDelete("cascade"),
]);

export const assignmentSubmissionsInMigrationFull01 = migrationFull01.table("assignment_submissions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	assignmentId: text("assignment_id").notNull(),
	enrollmentId: text("enrollment_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attemptNo: bigint("attempt_no", { mode: "number" }).notNull(),
	text: text().default('').notNull(),
	fileName: text("file_name").default('').notNull(),
	fileMime: text("file_mime").default('').notNull(),
	filePath: text("file_path").default('').notNull(),
	status: text().default('submitted').notNull(),
	feedback: text().default('').notNull(),
	reviewer: text().default('').notNull(),
	submittedAt: text("submitted_at").notNull(),
	reviewedAt: text("reviewed_at"),
}, (table) => [
	index("i_21c5a8331ab3265691bde9d9").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_4c908a76d29aeb7ee8d1f07b").using("btree", table.assignmentId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_0fb3e9456d095b2c5b8b85e2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.enrollmentId],
			foreignColumns: [courseEnrollmentsInMigrationFull01.id],
			name: "fk_5a759bb8397542289f034eb7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.assignmentId],
			foreignColumns: [assignmentsInMigrationFull01.id],
			name: "fk_839590bbd122542c68c1cd45"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_75273320cf57f1e7a2556de2"
		}).onDelete("cascade"),
]);

export const assignmentsInMigrationFull01 = migrationFull01.table("assignments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	lessonId: text("lesson_id").notNull(),
	title: text().default('').notNull(),
	instructions: text().default('').notNull(),
	kind: text().default('both').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	passRequired: bigint("pass_required", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	gate: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_821bfce59d8705bfdd2cdc14").using("btree", table.lessonId.asc().nullsLast()),
	index("i_f6db09e67942cb19724b18e4").using("btree", table.courseId.asc().nullsLast()),
	foreignKey({
			columns: [table.lessonId],
			foreignColumns: [courseLessonsInMigrationFull01.id],
			name: "fk_cbda8d0d80c1ad1baa9c3e27"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_7c2fb4e9cb63f54e2aa702ba"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8e382615aac2b5bdea3ed471"
		}).onDelete("cascade"),
]);

export const associationLabelsInMigrationFull01 = migrationFull01.table("association_labels", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	aType: text("a_type").notNull(),
	bType: text("b_type").notNull(),
	name: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_a61745c512476e194f5ef1c0").using("btree", table.locationId.asc().nullsLast(), table.aType.asc().nullsLast(), table.bType.asc().nullsLast(), table.name.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f07d1e8ae1f78a7b1cfeaf4d"
		}).onDelete("cascade"),
]);

export const associationsInMigrationFull01 = migrationFull01.table("associations", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	aType: text("a_type").notNull(),
	aId: text("a_id").notNull(),
	bType: text("b_type").notNull(),
	bId: text("b_id").notNull(),
	labels: text().default('[]').notNull(),
	primaryOf: text("primary_of").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_3fc6a359d6157be42bb13b1d").using("btree", table.bId.asc().nullsLast(), table.aType.asc().nullsLast()),
	uniqueIndex("i_7bbda66d20cabade2c0d78f2").using("btree", table.locationId.asc().nullsLast(), table.aType.asc().nullsLast(), table.aId.asc().nullsLast(), table.bType.asc().nullsLast(), table.bId.asc().nullsLast()),
	index("i_bd9359d1543ccaaff1f41f47").using("btree", table.aId.asc().nullsLast(), table.bType.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c8452b6ba195b8b60f2861b8"
		}).onDelete("cascade"),
]);

export const attributionCheckoutsInMigrationFull01 = migrationFull01.table("attribution_checkouts", {
	sessionId: text("session_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	visitorId: text("visitor_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ea8eb4aff431fd744df3472a"
		}).onDelete("cascade"),
]);

export const attributionContactsInMigrationFull01 = migrationFull01.table("attribution_contacts", {
	contactId: text("contact_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	firstTouchId: text("first_touch_id"),
	firstSource: text("first_source").default('').notNull(),
	firstMedium: text("first_medium").default('').notNull(),
	firstCampaign: text("first_campaign").default('').notNull(),
	firstFunnelId: text("first_funnel_id"),
	firstAt: text("first_at"),
	lastTouchId: text("last_touch_id"),
	lastSource: text("last_source").default('').notNull(),
	lastMedium: text("last_medium").default('').notNull(),
	lastCampaign: text("last_campaign").default('').notNull(),
	lastFunnelId: text("last_funnel_id"),
	lastAt: text("last_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	touches: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_858c4efa97f4689783ea24d3").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_97a8ca5c02e458bd0fe855ce"
		}).onDelete("cascade"),
]);

export const auditLogInMigrationFull01 = migrationFull01.table("audit_log", {
	id: text().primaryKey().notNull(),
	at: text().notNull(),
	userId: text("user_id"),
	actor: text().default('').notNull(),
	via: text().default('').notNull(),
	ip: text().default('').notNull(),
	action: text().notNull(),
	route: text().default('').notNull(),
	locationId: text("location_id"),
	entityId: text("entity_id"),
	summary: text().default('').notNull(),
}, (table) => [
	index("i_32fe686929b6fdf4591ebfb9").using("btree", table.at.asc().nullsLast()),
	index("i_98049f37a4c6f21933688955").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
]);

export const bankSyncPendingInMigrationFull01 = migrationFull01.table("bank_sync_pending", {
	nonce: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	aspspName: text("aspsp_name").notNull(),
	aspspCountry: text("aspsp_country").notNull(),
	psuType: text("psu_type").notNull(),
	redirectUri: text("redirect_uri").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1b8c5bed815c5b7d64e5c9b6"
		}).onDelete("cascade"),
]);

export const authTicketsInMigrationFull01 = migrationFull01.table("auth_tickets", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	kind: text().notNull(),
	userId: text("user_id"),
	cookieHash: text("cookie_hash"),
	data: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_98b31ed4847a6c86006182e6").using("btree", table.cookieHash.asc().nullsLast()),
]);

export const backupFilesInMigrationFull01 = migrationFull01.table("backup_files", {
	hash: text().primaryKey().notNull(),
	path: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	uploadedAt: text("uploaded_at").notNull(),
	goneAt: text("gone_at"),
}, (table) => [
	index("i_e116af0ff03856279827e3d7").using("btree", table.goneAt.asc().nullsLast()),
]);

export const backupRunsInMigrationFull01 = migrationFull01.table("backup_runs", {
	id: text().primaryKey().notNull(),
	kind: text().notNull(),
	status: text().notNull(),
	startedAt: text("started_at").notNull(),
	finishedAt: text("finished_at"),
	stamp: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bytes: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	filesUploaded: bigint("files_uploaded", { mode: "number" }).default(0).notNull(),
	error: text().default('').notNull(),
	detail: text().default('{}').notNull(),
}, (table) => [
	index("i_a6994dd03d557b9fff278597").using("btree", table.kind.asc().nullsLast(), table.startedAt.asc().nullsLast()),
]);

export const billingProductSettingsInMigrationFull01 = migrationFull01.table("billing_product_settings", {
	productId: text("product_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allowPause: bigint("allow_pause", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allowCancel: bigint("allow_cancel", { mode: "number" }).default(1).notNull(),
	cancelMode: text("cancel_mode").default('period_end').notNull(),
	switchTo: text("switch_to").default('[]').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a0515e4e8af30d72e396a06f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_af8a42444506324e458f495d"
		}).onDelete("cascade"),
]);

export const bankConnectionAccountsInMigrationFull01 = migrationFull01.table("bank_connection_accounts", {
	id: text().primaryKey().notNull(),
	connectionId: text("connection_id").notNull(),
	locationId: text("location_id").notNull(),
	uid: text().notNull(),
	iban: text().default('').notNull(),
	name: text().default('').notNull(),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	syncedFrom: text("synced_from").notNull(),
	lastBookingDate: text("last_booking_date"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	balanceCents: bigint("balance_cents", { mode: "number" }),
	balanceCurrency: text("balance_currency"),
	balanceAt: text("balance_at"),
	lastSyncAt: text("last_sync_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_f029a5dec97ca52caad8fc54").using("btree", table.connectionId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_85be8a65a7d8c56b81be65ca"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [bankConnectionsInMigrationFull01.id],
			name: "fk_670d63ee06a07b23e3a65f65"
		}).onDelete("cascade"),
]);

export const bankConnectionsInMigrationFull01 = migrationFull01.table("bank_connections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	provider: text().default('enablebanking').notNull(),
	session: text().notNull(),
	aspspName: text("aspsp_name").notNull(),
	aspspCountry: text("aspsp_country").notNull(),
	psuType: text("psu_type").default('business').notNull(),
	validUntil: text("valid_until").notNull(),
	status: text().default('active').notNull(),
	lastError: text("last_error"),
	lastSyncAt: text("last_sync_at"),
	nextSyncAt: text("next_sync_at"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_27297c4bff7447e343375e6f").using("btree", table.status.asc().nullsLast(), table.nextSyncAt.asc().nullsLast()),
	index("i_d79ab6cdecea8f1b4a11fad7").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f484ea90cbfe5719de9cab75"
		}).onDelete("cascade"),
]);

export const blockedContactsInMigrationFull01 = migrationFull01.table("blocked_contacts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	reason: text().default('spam').notNull(),
	note: text().default('').notNull(),
	source: text().default('inbox').notNull(),
	blockedBy: text("blocked_by"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	blockedMessages: bigint("blocked_messages", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	blockedCalls: bigint("blocked_calls", { mode: "number" }).default(0).notNull(),
	lastBlockedAt: text("last_blocked_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_0f538470d7a5caec16448f8a").using("btree", table.locationId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	index("i_55f8dcec363f66d0e7a86ff6").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_6110358dd4a3645436615265"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3dcd5ae108cc0bed69c08840"
		}).onDelete("cascade"),
]);

export const authIdentitiesInMigrationFull01 = migrationFull01.table("auth_identities", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	provider: text().notNull(),
	subject: text().notNull(),
	email: text().default('').notNull(),
	name: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastLoginAt: text("last_login_at"),
}, (table) => [
	index("i_5d404c9778f8fcd573d1c7cc").using("btree", table.userId.asc().nullsLast()),
	uniqueIndex("i_93e7d6f21d1037dd372647f2").using("btree", table.provider.asc().nullsLast(), table.subject.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_82e084bd79a484b987bf4788"
		}).onDelete("cascade"),
]);

export const boardTemplatesInMigrationFull01 = migrationFull01.table("board_templates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ownerId: text("owner_id"),
	ownerName: text("owner_name").default('').notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	category: text().default('sonstiges').notNull(),
	icon: text().default('boards').notNull(),
	scope: text().default('location').notNull(),
	widgets: text().notNull(),
	accent: text().default('').notNull(),
	integrity: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	installs: bigint({ mode: "number" }).default(0).notNull(),
	sourceBoardId: text("source_board_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	publishedAt: text("published_at"),
	publishedBy: text("published_by"),
}, (table) => [
	index("i_1bc7f1f25dbf86c9e9dc32a1").using("btree", table.locationId.asc().nullsLast(), table.scope.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a47e0e1ed74ef2e4d91ca866"
		}).onDelete("cascade"),
]);

export const boardPrefsInMigrationFull01 = migrationFull01.table("board_prefs", {
	userId: text("user_id").primaryKey().notNull(),
	homeLocationId: text("home_location_id"),
	homeBoardId: text("home_board_id"),
	autoApply: text("auto_apply").default('layout').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_b0689d987ef41ef957ec16e2"
		}).onDelete("cascade"),
]);

export const booksSyncSettingsInMigrationFull01 = migrationFull01.table("books_sync_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	provider: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	secretSealed: text("secret_sealed").default('').notNull(),
	hint: text().default('').notNull(),
	options: text().default('{}').notNull(),
	lastTestAt: text("last_test_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lastTestOk: bigint("last_test_ok", { mode: "number" }),
	lastTestResult: text("last_test_result").default('').notNull(),
	lastPullAt: text("last_pull_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c5e5a8cc82c57d67269929bf"
		}).onDelete("cascade"),
]);

export const boardProposalsInMigrationFull01 = migrationFull01.table("board_proposals", {
	id: text().primaryKey().notNull(),
	boardId: text("board_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	prompt: text().default('').notNull(),
	message: text().default('').notNull(),
	ops: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	baseN: bigint("base_n", { mode: "number" }).notNull(),
	risk: text().default('normal').notNull(),
	status: text().default('pending').notNull(),
	unsupported: text().default('[]').notNull(),
	via: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	decidedAt: text("decided_at"),
}, (table) => [
	index("i_a561c5721282d6349d21d401").using("btree", table.boardId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4c3c59a73f024cadd717dbc2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [boardsInMigrationFull01.id],
			name: "fk_4494e9596260cdc9237fa622"
		}).onDelete("cascade"),
]);

export const boardVersionsInMigrationFull01 = migrationFull01.table("board_versions", {
	id: text().primaryKey().notNull(),
	boardId: text("board_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	n: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	parentN: bigint("parent_n", { mode: "number" }),
	kind: text().notNull(),
	summary: text().default('').notNull(),
	ops: text().default('[]').notNull(),
	state: text().notNull(),
	prompt: text().default('').notNull(),
	actorId: text("actor_id"),
	actorName: text("actor_name").default('').notNull(),
	via: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_447cf0a4da1801ca1d190ec7").using("btree", table.boardId.asc().nullsLast(), table.n.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c1cce0a7166eb6202141a1ba"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [boardsInMigrationFull01.id],
			name: "fk_41d9e999b4fe6df8710df041"
		}).onDelete("cascade"),
]);

export const booksSyncLogInMigrationFull01 = migrationFull01.table("books_sync_log", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id"),
	provider: text().notNull(),
	level: text().notNull(),
	action: text().notNull(),
	message: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_fa25637d2eefb6d43a48a94c").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3cf8359195b3977589ba47c4"
		}).onDelete("cascade"),
]);

export const booksSyncJobsInMigrationFull01 = migrationFull01.table("books_sync_jobs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id").notNull(),
	provider: text().notNull(),
	action: text().default('push').notNull(),
	status: text().default('pending').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAt: text("next_at").notNull(),
	lockedUntil: text("locked_until"),
	stage: text().default('').notNull(),
	remoteId: text("remote_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	remoteTotalCents: bigint("remote_total_cents", { mode: "number" }).default(0).notNull(),
	lastError: text("last_error").default('').notNull(),
	checkedAt: text("checked_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_65fbd85750268fe0c6c8567c").using("btree", table.status.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	uniqueIndex("i_81d8950b2a580ebb32172141").using("btree", table.locationId.asc().nullsLast(), table.invoiceId.asc().nullsLast(), table.provider.asc().nullsLast(), table.action.asc().nullsLast()),
	index("i_a8368ab2162bf5226301a389").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_2da6d40b49def5f9ac280a92"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5e6280eb72d58e91bc3486ef"
		}).onDelete("cascade"),
]);

export const boardsInMigrationFull01 = migrationFull01.table("boards", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	icon: text().default('boards').notNull(),
	accent: text().default('').notNull(),
	scope: text().default('personal').notNull(),
	teamAccess: text("team_access").default('view').notNull(),
	ownerId: text("owner_id"),
	ownerName: text("owner_name").default('').notNull(),
	spec: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	head: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).default(1).notNull(),
	redo: text().default('[]').notNull(),
	templateKey: text("template_key").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	updatedBy: text("updated_by").default('').notNull(),
}, (table) => [
	index("i_365e2e0a4def8cee55dfa378").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ab2d32d4ad13716097b5eab4"
		}).onDelete("cascade"),
]);

export const buyCouponsInMigrationFull01 = migrationFull01.table("buy_coupons", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	productId: text("product_id").notNull(),
	code: text().notNull(),
	kind: text().default('percent').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	value: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxUses: bigint("max_uses", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	uses: bigint({ mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_d9826d4df09ecf1fcc09ef13").using("btree", table.productId.asc().nullsLast(), table.code.asc().nullsLast()),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_246fd4b4c60f8fafc8d5547f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_80fb62af5266a599d76d45c1"
		}).onDelete("cascade"),
]);

export const calcScenariosInMigrationFull01 = migrationFull01.table("calc_scenarios", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	note: text().default('').notNull(),
	preset: text(),
	input: text().notNull(),
	summary: text().default('{}').notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_a530034bdd9cb1ba74459b8a").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_39961f7a55a8088f12a6e9f5"
		}).onDelete("cascade"),
]);

export const callAudioInMigrationFull01 = migrationFull01.table("call_audio", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	kind: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bytes: bigint({ mode: "number" }).default(0).notNull(),
	file: text().notNull(),
	text: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	durationS: bigint("duration_s", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_539ac16cecf7802e1a3f83fa").using("btree", table.file.asc().nullsLast()),
	index("i_779bfba343e478e54baa443b").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_aece6b8d125860b965a78c28"
		}).onDelete("cascade"),
]);

export const callSchedulesInMigrationFull01 = migrationFull01.table("call_schedules", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_b00a38e09b6bf3d0fc655516").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_672c97cd73a6a895e6215cdb"
		}).onDelete("cascade"),
]);

export const callIntelSettingsInMigrationFull01 = migrationFull01.table("call_intel_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3ebbaf50facb9c3ac2772e4d"
		}).onDelete("cascade"),
]);

export const callScorecardsInMigrationFull01 = migrationFull01.table("call_scorecards", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	criteria: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_821239685fd28a4b61a584f3").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_648a139dc5f86f1f68f8e1c9"
		}).onDelete("cascade"),
]);

export const callIntelInMigrationFull01 = migrationFull01.table("call_intel", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	source: text().notNull(),
	callId: text("call_id"),
	contactId: text("contact_id"),
	userId: text("user_id"),
	title: text().default('').notNull(),
	status: text().default('queued').notNull(),
	error: text().default('').notNull(),
	aiError: text("ai_error").default('').notNull(),
	language: text().default('de').notNull(),
	provider: text().default('').notNull(),
	audioFile: text("audio_file").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	audioBytes: bigint("audio_bytes", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	durationS: bigint("duration_s", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	separated: bigint({ mode: "number" }).default(0).notNull(),
	transcript: text().default('').notNull(),
	utterances: text().default('[]').notNull(),
	summary: text().default('').notNull(),
	nextStep: text("next_step").default('').notNull(),
	actionItems: text("action_items").default('[]').notNull(),
	topics: text().default('[]').notNull(),
	objections: text().default('[]').notNull(),
	sentiment: text(),
	metrics: text().default('{}').notNull(),
	consentNote: text("consent_note").default('').notNull(),
	createdAt: text("created_at").notNull(),
	analyzedAt: text("analyzed_at"),
}, (table) => [
	uniqueIndex("call_intel_call").using("btree", table.callId.asc().nullsFirst()).where(sql`(NOT (call_id IS NULL))`),
	index("i_03f359840fa161706c8d4d7d").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_52842d22c89165b771c3f5ad").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_585c3103d1e9efa72b7b8bf5").using("btree", table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_265c95db5d64388f7d6508ef"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.callId],
			foreignColumns: [callsInMigrationFull01.id],
			name: "fk_dc66889b14946538425aa43c"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3af4b754b7a9bd040c95ed6b"
		}).onDelete("cascade"),
]);

export const callRecordingPurgesInMigrationFull01 = migrationFull01.table("call_recording_purges", {
	recordingSid: text("recording_sid").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	lastError: text("last_error").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_b7f9c8e59c1312b97a379a90").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9d47db0dd80d37eac9c6492d"
		}).onDelete("cascade"),
]);

export const buyUpsellsInMigrationFull01 = migrationFull01.table("buy_upsells", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	checkoutId: text("checkout_id").notNull(),
	productId: text("product_id").notNull(),
	upsellProductId: text("upsell_product_id").notNull(),
	paymentIntent: text("payment_intent"),
	email: text().default('').notNull(),
	carry: text().default('{}').notNull(),
	continueUrl: text("continue_url").notNull(),
	status: text().default('open').notNull(),
	upsellPaymentIntent: text("upsell_payment_intent"),
	fallbackSession: text("fallback_session"),
	invoiceId: text("invoice_id"),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	doneAt: text("done_at"),
	checkedAt: text("checked_at"),
}, (table) => [
	uniqueIndex("i_37e0c24169d2f9f554cc906a").using("btree", table.checkoutId.asc().nullsLast()),
	index("i_b50385ae577cf651fd9ff2be").using("btree", table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0982ed82a334e79730d8ad6e"
		}).onDelete("cascade"),
]);

export const callGroupsInMigrationFull01 = migrationFull01.table("call_groups", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	kind: text().default('queue').notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_c9ae09cbf871ba98b276eeb2").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d3dcf2fd5e519645adc6a591"
		}).onDelete("cascade"),
]);

export const callNotesInMigrationFull01 = migrationFull01.table("call_notes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	callId: text("call_id").notNull(),
	contactId: text("contact_id"),
	userId: text("user_id"),
	noteId: text("note_id"),
	body: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	atSecond: bigint("at_second", { mode: "number" }),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_02d7a51ab5862cbe09f53ef8").using("btree", table.callId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_64eba4be5e7b55a6139e3c24"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.callId],
			foreignColumns: [callsInMigrationFull01.id],
			name: "fk_20550b6724be459af3caf589"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5c75b0dae38108b6406edcd8"
		}).onDelete("cascade"),
]);

export const callTransfersInMigrationFull01 = migrationFull01.table("call_transfers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	callId: text("call_id").notNull(),
	userId: text("user_id"),
	mode: text().notNull(),
	targetType: text("target_type").notNull(),
	targetId: text("target_id").notNull(),
	targetLabel: text("target_label").default('').notNull(),
	note: text().default('').notNull(),
	status: text().default('ringing').notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_8d24ae116add4169ce238cf3").using("btree", table.callId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.callId],
			foreignColumns: [callsInMigrationFull01.id],
			name: "fk_3db2eede6f0e70d65c37fd96"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_40fc41eabee3e7561205c771"
		}).onDelete("cascade"),
]);

export const callerIdsInMigrationFull01 = migrationFull01.table("caller_ids", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	number: text().notNull(),
	friendlyName: text("friendly_name").default('').notNull(),
	status: text().default('pending').notNull(),
	twilioSid: text("twilio_sid"),
	callSid: text("call_sid"),
	validationCode: text("validation_code").default('').notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	verifiedAt: text("verified_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_cc84711079a8a33a909c3844").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0085b695959735be19f56b83"
		}).onDelete("cascade"),
]);

export const canvasBoardsInMigrationFull01 = migrationFull01.table("canvas_boards", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	teamAccess: text("team_access").default('edit').notNull(),
	ownerId: text("owner_id"),
	ownerName: text("owner_name").default('').notNull(),
	settings: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	elementCount: bigint("element_count", { mode: "number" }).default(0).notNull(),
	lastSnapshotAt: text("last_snapshot_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	updatedBy: text("updated_by").default('').notNull(),
}, (table) => [
	index("i_b47121d913fce278f01b47b4").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_05ebff0a58cde3e32c7078a5"
		}).onDelete("cascade"),
]);

export const callerIdSettingsInMigrationFull01 = migrationFull01.table("caller_id_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	defaultNumber: text("default_number").default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_aebca09afd796b043f4724cd"
		}).onDelete("cascade"),
]);

export const callScoresInMigrationFull01 = migrationFull01.table("call_scores", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	intelId: text("intel_id").notNull(),
	scorecardId: text("scorecard_id").notNull(),
	status: text().default('ai').notNull(),
	aiScores: text("ai_scores").default('{}').notNull(),
	review: text().default('{}').notNull(),
	comment: text().default('').notNull(),
	aiTotal: doublePrecision("ai_total"),
	finalTotal: doublePrecision("final_total"),
	reviewerId: text("reviewer_id"),
	reviewedAt: text("reviewed_at"),
	aiError: text("ai_error").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_15c141e8d4d80c521f689871").using("btree", table.scorecardId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_88b4f2ee702f42bda7138e96").using("btree", table.intelId.asc().nullsLast(), table.scorecardId.asc().nullsLast()),
	foreignKey({
			columns: [table.scorecardId],
			foreignColumns: [callScorecardsInMigrationFull01.id],
			name: "fk_5cb3889edce90b532c31f325"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.intelId],
			foreignColumns: [callIntelInMigrationFull01.id],
			name: "fk_c332c2d68b3009f176cd935d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ce465662216fc3980476e67f"
		}).onDelete("cascade"),
]);

export const callsInMigrationFull01 = migrationFull01.table("calls", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	messageId: text("message_id"),
	sid: text(),
	direction: text().notNull(),
	fromNumber: text("from_number").default('').notNull(),
	toNumber: text("to_number").default('').notNull(),
	status: text().notNull(),
	reason: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	answered: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	duration: bigint({ mode: "number" }).default(0).notNull(),
	recordingSid: text("recording_sid"),
	recordingUrl: text("recording_url"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recordingDuration: bigint("recording_duration", { mode: "number" }),
	transcription: text().default('').notNull(),
	userId: text("user_id"),
	error: text().default('').notNull(),
	startedAt: text("started_at").notNull(),
	answeredAt: text("answered_at"),
	endedAt: text("ended_at"),
	updatedAt: text("updated_at").notNull(),
	routeKind: text("route_kind").default('').notNull(),
	routeId: text("route_id").default('').notNull(),
	routeNode: text("route_node").default('').notNull(),
	routePath: text("route_path").default('').notNull(),
	voicemailBox: text("voicemail_box").default('').notNull(),
	trackingNumberId: text("tracking_number_id"),
	attrSource: text("attr_source").default('').notNull(),
	attrMedium: text("attr_medium").default('').notNull(),
	attrCampaign: text("attr_campaign").default('').notNull(),
	disposition: text().default('').notNull(),
	dialerItemId: text("dialer_item_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	consentAnnounced: bigint("consent_announced", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recordingChannels: bigint("recording_channels", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	waitSeconds: bigint("wait_seconds", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_1ba35e89e5592089f17ce8fc").using("btree", table.locationId.asc().nullsLast(), table.attrSource.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	index("i_3ba07a5dbda849dcc0aaa24f").using("btree", table.endedAt.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	index("i_4fa2ba55f15303a0c1cf688c").using("btree", table.locationId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	uniqueIndex("i_b73bac82c7a546d61c1bced2").using("btree", table.locationId.asc().nullsLast(), table.sid.asc().nullsLast()),
	index("i_d6aabe06de905ff0a895650a").using("btree", table.contactId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_e89fe1afe696f9f340499429"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e5e2fbc8bd36be713fcfa7d1"
		}).onDelete("cascade"),
]);

export const callScriptsInMigrationFull01 = migrationFull01.table("call_scripts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	steps: text().default('[]').notNull(),
	dialerListIds: text("dialer_list_ids").default('[]').notNull(),
	pipelineIds: text("pipeline_ids").default('[]').notNull(),
	scorecardId: text("scorecard_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_8b7772e1281de36119cf97a5").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_82e15936b53ae33c408a9a29"
		}).onDelete("cascade"),
]);

export const canvasCommentsInMigrationFull01 = migrationFull01.table("canvas_comments", {
	id: text().primaryKey().notNull(),
	boardId: text("board_id").notNull(),
	locationId: text("location_id").notNull(),
	elementId: text("element_id"),
	x: doublePrecision(),
	y: doublePrecision(),
	parentId: text("parent_id"),
	body: text().notNull(),
	mentions: text().default('[]').notNull(),
	authorId: text("author_id"),
	authorName: text("author_name").default('').notNull(),
	via: text().default('').notNull(),
	resolvedAt: text("resolved_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_dae064fe5cda4afa8511351c").using("btree", table.boardId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b286b6e6f4a2e228ac7b2f6d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [canvasBoardsInMigrationFull01.id],
			name: "fk_261f9bed78da44415ed59c4e"
		}).onDelete("cascade"),
]);

export const canvasSnapshotsInMigrationFull01 = migrationFull01.table("canvas_snapshots", {
	id: text().primaryKey().notNull(),
	boardId: text("board_id").notNull(),
	locationId: text("location_id").notNull(),
	name: text().default('').notNull(),
	elements: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	elementCount: bigint("element_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	auto: bigint({ mode: "number" }).default(0).notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_3505a9064511d852a2b71af7").using("btree", table.boardId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e52ee48747aca8fabdbfbac6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [canvasBoardsInMigrationFull01.id],
			name: "fk_9f01b70fbcae8bf813d2535e"
		}).onDelete("cascade"),
]);

export const certificateTemplatesInMigrationFull01 = migrationFull01.table("certificate_templates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id"),
	name: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	issueOn: text("issue_on").default('completion').notNull(),
	quizId: text("quiz_id"),
	config: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_65574251f8489cc03b4ddc38").using("btree", table.locationId.asc().nullsLast(), table.courseId.asc().nullsLast()),
	foreignKey({
			columns: [table.quizId],
			foreignColumns: [quizzesInMigrationFull01.id],
			name: "fk_0414051c5ccbf0547ad004db"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_cb44c6cf7400146b76ff41f1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_bdbe3b9ca2cb0102ed8c8881"
		}).onDelete("cascade"),
]);

export const canvasSharesInMigrationFull01 = migrationFull01.table("canvas_shares", {
	id: text().primaryKey().notNull(),
	boardId: text("board_id").notNull(),
	locationId: text("location_id").notNull(),
	tokenHash: text("token_hash").notNull(),
	tokenSealed: text("token_sealed").notNull(),
	label: text().default('').notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
	revokedAt: text("revoked_at"),
	lastUsedAt: text("last_used_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	uniqueIndex("i_6f9713df6d7cbc74d6a82d44").using("btree", table.tokenHash.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_99f0bb9e5ff4f4e55588a2f6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [canvasBoardsInMigrationFull01.id],
			name: "fk_f1cd4c1df048bc8aea7f82d7"
		}).onDelete("cascade"),
]);

export const certificatesInMigrationFull01 = migrationFull01.table("certificates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	templateId: text("template_id"),
	courseId: text("course_id").notNull(),
	contactId: text("contact_id").notNull(),
	enrollmentId: text("enrollment_id"),
	number: text().notNull(),
	recipientName: text("recipient_name").default('').notNull(),
	courseTitle: text("course_title").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	scorePercent: bigint("score_percent", { mode: "number" }),
	issuedAt: text("issued_at").notNull(),
	config: text().default('{}').notNull(),
	source: text().default('auto').notNull(),
	revokedAt: text("revoked_at"),
	revokedReason: text("revoked_reason").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("certificates_course_contact").using("btree", table.courseId.asc().nullsFirst(), table.contactId.asc().nullsFirst()).where(sql`(revoked_at IS NULL)`),
	uniqueIndex("i_3eaeb3cbf449e00381a1247f").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	index("i_c9a62d26942c3e4cd08baf18").using("btree", table.contactId.asc().nullsLast()),
	index("i_cc98b37d4807ca5ce3fb01e5").using("btree", table.locationId.asc().nullsLast(), table.issuedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a6f9a4086f5fcb922a9205e1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_44c3fb98f49db78cdde9c5e3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_76db5c6998bd9ee1b6ed4dfd"
		}).onDelete("cascade"),
]);

export const checkoutAcceptancesInMigrationFull01 = migrationFull01.table("checkout_acceptances", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	productId: text("product_id"),
	sessionId: text("session_id"),
	invoiceId: text("invoice_id"),
	contactId: text("contact_id"),
	email: text().default('').notNull(),
	termsUrl: text("terms_url").default('').notNull(),
	termsTextId: text("terms_text_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	termsVersion: bigint("terms_version", { mode: "number" }),
	waiverKind: text("waiver_kind").default('').notNull(),
	waiverTextId: text("waiver_text_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	waiverVersion: bigint("waiver_version", { mode: "number" }),
	withdrawalUrl: text("withdrawal_url").default('').notNull(),
	buttonText: text("button_text").default('').notNull(),
	ipNet: text("ip_net").default('').notNull(),
	uaDigest: text("ua_digest").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_7f7e801bd826d54557016eac").using("btree", table.sessionId.asc().nullsLast()),
	index("i_e98cadcf8c036382f890072b").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_63446faea0e78489b0dcdb49"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_249d2f7097000ac81a857138"
		}).onDelete("cascade"),
]);

export const cloudAbuseFlagsInMigrationFull01 = migrationFull01.table("cloud_abuse_flags", {
	tenantId: text("tenant_id").primaryKey().notNull(),
	sendingPausedAt: text("sending_paused_at"),
	sendingReason: text("sending_reason").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sendingAuto: bigint("sending_auto", { mode: "number" }).default(0).notNull(),
	sitesOfflineAt: text("sites_offline_at"),
	sitesReason: text("sites_reason").default('').notNull(),
	suspendedAt: text("suspended_at"),
	suspendReason: text("suspend_reason").default('').notNull(),
	windowFrom: text("window_from"),
	updatedAt: text("updated_at").notNull(),
});

export const cloudAcceptancesInMigrationFull01 = migrationFull01.table("cloud_acceptances", {
	id: text().primaryKey().notNull(),
	signupId: text("signup_id"),
	tenantId: text("tenant_id"),
	userId: text("user_id"),
	doc: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).notNull(),
	hash: text().notNull(),
	at: text().notNull(),
	ip: text().default('').notNull(),
}, (table) => [
	index("i_b5a90a05717aecc545b53a96").using("btree", table.tenantId.asc().nullsLast(), table.doc.asc().nullsLast()),
]);

export const cloudEventsInMigrationFull01 = migrationFull01.table("cloud_events", {
	id: text().primaryKey().notNull(),
	tenantId: text("tenant_id"),
	type: text().notNull(),
	detail: text().default('').notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_667ae073e836d924723bdbe2").using("btree", table.type.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_cae4aa7623cc9714ea87fbe1").using("btree", table.tenantId.asc().nullsLast(), table.at.asc().nullsLast()),
]);

export const cloudHqLinksInMigrationFull01 = migrationFull01.table("cloud_hq_links", {
	tenantId: text("tenant_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	opportunityId: text("opportunity_id"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cc4f3be7d6815222e0e06110"
		}).onDelete("cascade"),
]);

export const cloudMembersInMigrationFull01 = migrationFull01.table("cloud_members", {
	userId: text("user_id").primaryKey().notNull(),
	tenantId: text("tenant_id").notNull(),
	role: text().default('member').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allLocations: bigint("all_locations", { mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_6250098c8cefb9d17555a51f").using("btree", table.tenantId.asc().nullsLast()),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [cloudTenantsInMigrationFull01.id],
			name: "fk_1de887d8c6a424e362a7c946"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_63953c0794df82bda4d9878c"
		}).onDelete("cascade"),
]);

export const cloudInvoicesInMigrationFull01 = migrationFull01.table("cloud_invoices", {
	id: text().primaryKey().notNull(),
	tenantId: text("tenant_id").notNull(),
	number: text().default('').notNull(),
	status: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	created: text().notNull(),
	hostedUrl: text("hosted_url").default('').notNull(),
	pdfUrl: text("pdf_url").default('').notNull(),
}, (table) => [
	index("i_a959de3939801a1e59adfdf0").using("btree", table.tenantId.asc().nullsLast(), table.created.asc().nullsLast()),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [cloudTenantsInMigrationFull01.id],
			name: "fk_78a5974aa462b61b0a7e4cec"
		}).onDelete("cascade"),
]);

export const cloudSignupsInMigrationFull01 = migrationFull01.table("cloud_signups", {
	id: text().primaryKey().notNull(),
	planKey: text("plan_key").notNull(),
	interval: text().default('month').notNull(),
	company: text().notNull(),
	name: text().default('').notNull(),
	email: text().notNull(),
	passwordHash: text("password_hash").default('').notNull(),
	googleSub: text("google_sub").default('').notNull(),
	coupon: text().default('').notNull(),
	legal: text().default('{}').notNull(),
	verifyHash: text("verify_hash").default('').notNull(),
	verifiedAt: text("verified_at"),
	browserHash: text("browser_hash").default('').notNull(),
	googleState: text("google_state").default('').notNull(),
	googleVerifier: text("google_verifier").default('').notNull(),
	googleNonce: text("google_nonce").default('').notNull(),
	status: text().default('pending').notNull(),
	sessionId: text("session_id"),
	tenantId: text("tenant_id"),
	locationId: text("location_id"),
	userId: text("user_id"),
	error: text().default('').notNull(),
	ip: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	completedAt: text("completed_at"),
}, (table) => [
	index("i_118e459a28bfd80657788115").using("btree", table.email.asc().nullsLast()),
	index("i_b67827a5cc985718c640c746").using("btree", table.verifyHash.asc().nullsLast()),
	index("i_e4a3c3c1294afb791088f580").using("btree", table.sessionId.asc().nullsLast()),
]);

export const cloudWaitlistInMigrationFull01 = migrationFull01.table("cloud_waitlist", {
	id: text().primaryKey().notNull(),
	email: text().notNull(),
	name: text().default('').notNull(),
	plan: text().default('').notNull(),
	lang: text().default('de').notNull(),
	source: text().default('').notNull(),
	consentText: text("consent_text").notNull(),
	consentAt: text("consent_at").notNull(),
	ipHash: text("ip_hash").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_68ddb96dc3fd34e04fff06d6").using("btree", table.createdAt.asc().nullsLast()),
	uniqueIndex("i_d7912502c2d21f5def06de0c").using("btree", table.email.asc().nullsLast()),
]);

export const cogneeSettingsInMigrationFull01 = migrationFull01.table("cognee_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(0).notNull(),
	types: text().default('{}').notNull(),
	redact: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	membersAsk: bigint("members_ask", { mode: "number" }).default(1).notNull(),
	enabledAt: text("enabled_at"),
	updatedBy: text("updated_by"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3c98743223c7d63331c9de3a"
		}).onDelete("cascade"),
]);

export const cogneeAccountsInMigrationFull01 = migrationFull01.table("cognee_accounts", {
	locationId: text("location_id").primaryKey().notNull(),
	authMode: text("auth_mode").notNull(),
	email: text().default('').notNull(),
	secretSealed: text("secret_sealed").notNull(),
	hint: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const cogneeDeletionsInMigrationFull01 = migrationFull01.table("cognee_deletions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	type: text().notNull(),
	datasetId: text("dataset_id").notNull(),
	dataId: text("data_id").default('').notNull(),
	reason: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	afterCognify: bigint("after_cognify", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAttemptAt: text("next_attempt_at"),
	lastError: text("last_error").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_042d08ccd346927c28eff274").using("btree", table.locationId.asc().nullsLast(), table.nextAttemptAt.asc().nullsLast()),
]);

export const cogneeMemoriesInMigrationFull01 = migrationFull01.table("cognee_memories", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	text: text().notNull(),
	createdBy: text("created_by"),
	createdByName: text("created_by_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_a68b7035421da87b166f94a5").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast(), table.id.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e3afdffe8fea8a431e090353"
		}).onDelete("cascade"),
]);

export const cogneeItemsInMigrationFull01 = migrationFull01.table("cognee_items", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	type: text().notNull(),
	kind: text().notNull(),
	recordId: text("record_id").notNull(),
	parentId: text("parent_id"),
	contactId: text("contact_id"),
	dataId: text("data_id").notNull(),
	contentHash: text("content_hash").notNull(),
	sourceRev: text("source_rev").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	chars: bigint({ mode: "number" }).default(0).notNull(),
	syncedAt: text("synced_at").notNull(),
}, (table) => [
	index("cognee_items_contact").using("btree", table.contactId.asc().nullsFirst()).where(sql`(NOT (contact_id IS NULL))`),
	index("i_0134e52d51da8107fc959ff7").using("btree", table.locationId.asc().nullsLast(), table.dataId.asc().nullsLast()),
	uniqueIndex("i_884e3d1327da76136ae115f7").using("btree", table.locationId.asc().nullsLast(), table.type.asc().nullsLast(), table.kind.asc().nullsLast(), table.recordId.asc().nullsLast()),
	index("i_f431fe85b6d6732bd657e98c").using("btree", table.locationId.asc().nullsLast(), table.type.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8181fcb0841666aafa25fb46"
		}).onDelete("cascade"),
]);

export const cmpLogInMigrationFull01 = migrationFull01.table("cmp_log", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	cid: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).notNull(),
	choice: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	statistics: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	marketing: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	externalMedia: bigint("external_media", { mode: "number" }).default(0).notNull(),
	page: text().default('').notNull(),
	ipNet: text("ip_net").default('').notNull(),
	uaDigest: text("ua_digest").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_edb6958f8bd0ade8fa394848").using("btree", table.locationId.asc().nullsLast(), table.cid.asc().nullsLast()),
	index("i_f519afbe1801807dff927286").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_033875180f09c3a944ff0f05"
		}).onDelete("cascade"),
]);

export const communityBadgesInMigrationFull01 = migrationFull01.table("community_badges", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	emoji: text().default('').notNull(),
	color: text().default('').notNull(),
	rule: text().default('{"type":"manual","value":0}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	points: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_e6ecc173814dee3ab6f4dab9").using("btree", table.groupId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_385f37668876e519abc5db67"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b40502e55064de4f66494cc4"
		}).onDelete("cascade"),
]);

export const communityChallengesInMigrationFull01 = migrationFull01.table("community_challenges", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	title: text().notNull(),
	description: text().default('').notNull(),
	emoji: text().default('🔥').notNull(),
	startsOn: text("starts_on").notNull(),
	endsOn: text("ends_on").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	goalDays: bigint("goal_days", { mode: "number" }).default(1).notNull(),
	status: text().default('draft').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pointsCheckin: bigint("points_checkin", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pointsComplete: bigint("points_complete", { mode: "number" }),
	badgeId: text("badge_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	requireNote: bigint("require_note", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	reminderHour: bigint("reminder_hour", { mode: "number" }).default(18),
	lastReminderDay: text("last_reminder_day").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_35b9d6c41653fa3dbe6ecf2f").using("btree", table.groupId.asc().nullsLast(), table.status.asc().nullsLast(), table.startsOn.asc().nullsLast()),
	foreignKey({
			columns: [table.badgeId],
			foreignColumns: [communityBadgesInMigrationFull01.id],
			name: "fk_260a5b5a10e52c57c038dc83"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_b8cfe3873a0d5720bd3c4d8d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8f6546dc0d17815b10a11ada"
		}).onDelete("cascade"),
]);

export const communityBroadcastQueueInMigrationFull01 = migrationFull01.table("community_broadcast_queue", {
	broadcastId: text("broadcast_id").primaryKey().notNull(),
	dueAt: text("due_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.broadcastId],
			foreignColumns: [communityBroadcastsInMigrationFull01.id],
			name: "fk_878af090c279324a5352cbda"
		}).onDelete("cascade"),
]);

export const communityChallengeCheckinsInMigrationFull01 = migrationFull01.table("community_challenge_checkins", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	challengeId: text("challenge_id").notNull(),
	contactId: text("contact_id").notNull(),
	day: text().notNull(),
	note: text().default('').notNull(),
	checkedAt: text("checked_at").notNull(),
}, (table) => [
	uniqueIndex("i_2c6b9cf3083f024de5d13130").using("btree", table.challengeId.asc().nullsLast(), table.contactId.asc().nullsLast(), table.day.asc().nullsLast()),
	index("i_cb0c1b28c0ec90e5ba200fa2").using("btree", table.locationId.asc().nullsLast(), table.contactId.asc().nullsLast(), table.checkedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_e126a7f0ae41db4a7da6d1a6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.challengeId],
			foreignColumns: [communityChallengesInMigrationFull01.id],
			name: "fk_2dc5e227e450cb9197064233"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_98278b58652f98e495af3ec4"
		}).onDelete("cascade"),
]);

export const communityChallengeTasksInMigrationFull01 = migrationFull01.table("community_challenge_tasks", {
	id: text().primaryKey().notNull(),
	challengeId: text("challenge_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	day: bigint({ mode: "number" }).notNull(),
	title: text().notNull(),
	body: text().default('').notNull(),
}, (table) => [
	uniqueIndex("i_278f77ad95bf0cbcccd9f287").using("btree", table.challengeId.asc().nullsLast(), table.day.asc().nullsLast()),
	foreignKey({
			columns: [table.challengeId],
			foreignColumns: [communityChallengesInMigrationFull01.id],
			name: "fk_f6c04b4957214867e9344cbb"
		}).onDelete("cascade"),
]);

export const communityCommentsInMigrationFull01 = migrationFull01.table("community_comments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	postId: text("post_id").notNull(),
	parentId: text("parent_id"),
	contactId: text("contact_id"),
	userId: text("user_id"),
	authorName: text("author_name").default('').notNull(),
	body: text().notNull(),
	status: text().default('visible').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	likeCount: bigint("like_count", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_6f0b418becfd930d0a28e1a3").using("btree", table.postId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_e649099cb5bfe1b480385440").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_e20a99d048e5b9596b41093a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.parentId],
			foreignColumns: [table.id],
			name: "fk_2bd5165a2a83c3e743556de2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.postId],
			foreignColumns: [communityPostsInMigrationFull01.id],
			name: "fk_fb8ece25ddb0610617a2133b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_12d84570f1940052e3d3639b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_71aebd61996dd18bc654862e"
		}).onDelete("cascade"),
]);

export const communityBroadcastsInMigrationFull01 = migrationFull01.table("community_broadcasts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	subject: text().notNull(),
	body: text().notNull(),
	channels: text().default('[]').notNull(),
	segment: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recipients: bigint({ mode: "number" }).default(0).notNull(),
	campaignId: text("campaign_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pushDevices: bigint("push_devices", { mode: "number" }).default(0).notNull(),
	status: text().default('sent').notNull(),
	scheduledAt: text("scheduled_at"),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
	sentAt: text("sent_at"),
}, (table) => [
	index("i_eed9d5cf289a03b3ccfd2a71").using("btree", table.groupId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_30ab9391c430d8535da15478"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dd0ccf966009df502ed4c2d9"
		}).onDelete("cascade"),
]);

export const communityConfigInMigrationFull01 = migrationFull01.table("community_config", {
	locationId: text("location_id").primaryKey().notNull(),
	settings: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5b15410be0f0023b822f158c"
		}).onDelete("cascade"),
]);

export const communityChannelRulesInMigrationFull01 = migrationFull01.table("community_channel_rules", {
	channelId: text("channel_id").primaryKey().notNull(),
	groupId: text("group_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minLevel: bigint("min_level", { mode: "number" }).default(1).notNull(),
	tierIds: text("tier_ids").default('[]').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_406b5b41adf235f376589c29"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.channelId],
			foreignColumns: [communityChannelsInMigrationFull01.id],
			name: "fk_6e12f457399977f941d09748"
		}).onDelete("cascade"),
]);

export const communityDmThreadsInMigrationFull01 = migrationFull01.table("community_dm_threads", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactA: text("contact_a").notNull(),
	contactB: text("contact_b").notNull(),
	createdAt: text("created_at").notNull(),
	lastMessageAt: text("last_message_at").notNull(),
	lastPreview: text("last_preview").default('').notNull(),
}, (table) => [
	uniqueIndex("i_25642fe3e8c5c3eb000fd07d").using("btree", table.locationId.asc().nullsLast(), table.contactA.asc().nullsLast(), table.contactB.asc().nullsLast()),
	index("i_85d25e73ced563705a238c4d").using("btree", table.locationId.asc().nullsLast(), table.contactB.asc().nullsLast(), table.lastMessageAt.asc().nullsLast()),
	index("i_fb9d19d8bc5544d9695680ef").using("btree", table.locationId.asc().nullsLast(), table.contactA.asc().nullsLast(), table.lastMessageAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8b30162f916403617f151bfe"
		}).onDelete("cascade"),
]);

export const communityDmReportsInMigrationFull01 = migrationFull01.table("community_dm_reports", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	threadId: text("thread_id").notNull(),
	messageId: text("message_id").notNull(),
	reporterId: text("reporter_id").notNull(),
	reason: text().default('').notNull(),
	status: text().default('open').notNull(),
	action: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	resolvedAt: text("resolved_at"),
	resolvedBy: text("resolved_by").default('').notNull(),
}, (table) => [
	uniqueIndex("i_e236c13f5c07ccbd98f274f4").using("btree", table.messageId.asc().nullsLast(), table.reporterId.asc().nullsLast()),
	foreignKey({
			columns: [table.reporterId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_96fbe88c684daa1f6b7a5819"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.messageId],
			foreignColumns: [communityDmMessagesInMigrationFull01.id],
			name: "fk_d1e51ca7a6f429635732e704"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.threadId],
			foreignColumns: [communityDmThreadsInMigrationFull01.id],
			name: "fk_4dc4c1258a1cff168ef82546"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1ca60056957f422f2dbd45e8"
		}).onDelete("cascade"),
]);

export const communityEventExtInMigrationFull01 = migrationFull01.table("community_event_ext", {
	eventId: text("event_id").primaryKey().notNull(),
	groupId: text("group_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	live: bigint({ mode: "number" }).default(0).notNull(),
	room: text().default('').notNull(),
	recordingPostId: text("recording_post_id").default('').notNull(),
	remindedAt: text("reminded_at"),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1ff94758544af5571ae4788c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_d63f16f060767d98d03323ec"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [communityEventsInMigrationFull01.id],
			name: "fk_5ee3f5d7f31d9e76688113ed"
		}).onDelete("cascade"),
]);

export const communityDmMessagesInMigrationFull01 = migrationFull01.table("community_dm_messages", {
	id: text().primaryKey().notNull(),
	threadId: text("thread_id").notNull(),
	locationId: text("location_id").notNull(),
	senderId: text("sender_id").notNull(),
	senderName: text("sender_name").default('').notNull(),
	body: text().notNull(),
	status: text().default('visible').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_6648e6a16f2005f8c7b68bfd").using("btree", table.threadId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_66ccbd9144824a35e293c8fd").using("btree", table.locationId.asc().nullsLast(), table.senderId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_702d50cab9d99d791e7dfd60"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.threadId],
			foreignColumns: [communityDmThreadsInMigrationFull01.id],
			name: "fk_59e9e8a2d592949059124b12"
		}).onDelete("cascade"),
]);

export const communityFilesInMigrationFull01 = migrationFull01.table("community_files", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	groupId: text("group_id"),
	kind: text().notNull(),
	file: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3593d027dfb2df0a38359efe"
		}).onDelete("cascade"),
]);

export const communityCouponsInMigrationFull01 = migrationFull01.table("community_coupons", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	code: text().notNull(),
	label: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	percentOff: bigint("percent_off", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountOffCents: bigint("amount_off_cents", { mode: "number" }),
	duration: text().default('once').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	months: bigint({ mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxUses: bigint("max_uses", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	uses: bigint({ mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at"),
	tierId: text("tier_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	stripeCouponId: text("stripe_coupon_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_d8792f3cfd0afba768604edb").using("btree", table.groupId.asc().nullsLast(), table.code.asc().nullsLast()),
	foreignKey({
			columns: [table.tierId],
			foreignColumns: [communityTiersInMigrationFull01.id],
			name: "fk_a5582eb3a4922bb657a31648"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_97b3a4d889d399674eccf854"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_38c88ab8a5d45c2c768bd9a2"
		}).onDelete("cascade"),
]);

export const communityExtInMigrationFull01 = migrationFull01.table("community_ext", {
	groupId: text("group_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	settings: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f1ee810dc7189ee2b4641e66"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_e2e2903a149f8aa0fda49eb8"
		}).onDelete("cascade"),
]);

export const communityEventsInMigrationFull01 = migrationFull01.table("community_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	title: text().notNull(),
	description: text().default('').notNull(),
	startsAt: text("starts_at").notNull(),
	endsAt: text("ends_at").notNull(),
	link: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_a9dcdb2bd202fbb73be4f3a2").using("btree", table.groupId.asc().nullsLast(), table.startsAt.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_c8b11aff52bf99d0de9a43d7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_03dcbc9f77edd26155cb1cc8"
		}).onDelete("cascade"),
]);

export const communityPointsInMigrationFull01 = migrationFull01.table("community_points", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	points: bigint({ mode: "number" }).notNull(),
	reason: text().notNull(),
	targetId: text("target_id").default('').notNull(),
	actorId: text("actor_id").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_23e5688e20456a40416a8ae1").using("btree", table.groupId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	index("i_47213a4ae83f37f64f698110").using("btree", table.targetId.asc().nullsLast()),
	index("i_ace9abbe240448382485acdc").using("btree", table.groupId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a3e75a54eefb8f96ef0dfc8b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_5649e6e8ddab9ac178bb33ef"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e86c0d4b2bfdef3fafebfc4a"
		}).onDelete("cascade"),
]);

export const communityInvitesInMigrationFull01 = migrationFull01.table("community_invites", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	code: text().notNull(),
	label: text().default('').notNull(),
	tierId: text("tier_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skipApproval: bigint("skip_approval", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	trialDays: bigint("trial_days", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxUses: bigint("max_uses", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	uses: bigint({ mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_784bb2e6cf4ec37a8a52c995").using("btree", table.groupId.asc().nullsLast(), table.code.asc().nullsLast()),
	foreignKey({
			columns: [table.tierId],
			foreignColumns: [communityTiersInMigrationFull01.id],
			name: "fk_f5fd74b5a902eb80b97fb78a"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_4e6db48240553cf78d642d26"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ad9ece4cf122370edfba8dc1"
		}).onDelete("cascade"),
]);

export const communityPagesInMigrationFull01 = migrationFull01.table("community_pages", {
	groupId: text("group_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	slug: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	discoverable: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	indexable: bigint({ mode: "number" }).default(1).notNull(),
	tagline: text().default('').notNull(),
	about: text().default('').notNull(),
	videoUrl: text("video_url").default('').notNull(),
	coverImage: text("cover_image").default('').notNull(),
	seoTitle: text("seo_title").default('').notNull(),
	seoDescription: text("seo_description").default('').notNull(),
	questions: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	approval: bigint({ mode: "number" }).default(0).notNull(),
	termsUrl: text("terms_url").default('').notNull(),
	privacyUrl: text("privacy_url").default('').notNull(),
	consentText: text("consent_text").default('').notNull(),
	successText: text("success_text").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	showAdmins: bigint("show_admins", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	showMemberCount: bigint("show_member_count", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	stripePromo: bigint("stripe_promo", { mode: "number" }).default(0).notNull(),
	category: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_8240cd0ececa30f2b80cfec6").using("btree", table.slug.asc().nullsLast()),
	index("i_ae312c55adee6f73bab37e02").using("btree", table.enabled.asc().nullsLast(), table.discoverable.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1e3df61768f681b7bd67a06f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_ff848fb0e3eab98c34e0e49e"
		}).onDelete("cascade"),
]);

export const communityMembershipsInMigrationFull01 = migrationFull01.table("community_memberships", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	tierId: text("tier_id"),
	status: text().notNull(),
	source: text().default('join').notNull(),
	productId: text("product_id"),
	billing: text().default('free').notNull(),
	subscription: text(),
	answers: text().default('{}').notNull(),
	inviteId: text("invite_id"),
	couponCode: text("coupon_code").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	consent: bigint({ mode: "number" }).default(0).notNull(),
	note: text().default('').notNull(),
	joinedAt: text("joined_at"),
	requestedAt: text("requested_at").notNull(),
	approvedAt: text("approved_at"),
	approvedBy: text("approved_by").default('').notNull(),
	trialStartedAt: text("trial_started_at"),
	trialEndsAt: text("trial_ends_at"),
	convertedAt: text("converted_at"),
	pastDueAt: text("past_due_at"),
	cancelAt: text("cancel_at"),
	canceledAt: text("canceled_at"),
	leftReason: text("left_reason").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_1bbc36e54821bef26bdef236").using("btree", table.groupId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	index("i_cf5f119e8337deb0beff3848").using("btree", table.subscription.asc().nullsLast()),
	index("i_de9e4efe27a33c83feebf78f").using("btree", table.groupId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_e4a8668a6cb382a49048bc57").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.tierId],
			foreignColumns: [communityTiersInMigrationFull01.id],
			name: "fk_cc23f7853eddee1c1d59a287"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_9ec3a7891965b0a4be5f2e18"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_b371210a54d66db2f6adfb00"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b40b93e750f6badad1ce4b94"
		}).onDelete("cascade"),
]);

export const communityNotificationsInMigrationFull01 = migrationFull01.table("community_notifications", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	groupId: text("group_id"),
	kind: text().notNull(),
	postId: text("post_id"),
	commentId: text("comment_id"),
	actor: text().default('').notNull(),
	text: text().notNull(),
	createdAt: text("created_at").notNull(),
	readAt: text("read_at"),
	emailedAt: text("emailed_at"),
}, (table) => [
	index("i_0543ee10869a3bbb2a6ef8f0").using("btree", table.createdAt.asc().nullsLast()),
	index("i_d25b26d58bb66d23b2af2e6e").using("btree", table.locationId.asc().nullsLast(), table.contactId.asc().nullsLast(), table.readAt.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_8fad88d3bb779c82cbbfb79f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_b9917d789259c5fc4905baeb"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ea2f9844d84f31b9c8ebbf7b"
		}).onDelete("cascade"),
]);

export const communityPerksInMigrationFull01 = migrationFull01.table("community_perks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	level: bigint({ mode: "number" }).default(2).notNull(),
	kind: text().notNull(),
	title: text().notNull(),
	body: text().default('').notNull(),
	note: text().default('').notNull(),
	file: text().default('').notNull(),
	filename: text().default('').notNull(),
	mime: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_857d172bca6f74676af0d9a0").using("btree", table.groupId.asc().nullsLast(), table.level.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_247909ca5077442d10e4a6e3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_352788ecbad8faa8b4735c47"
		}).onDelete("cascade"),
]);

export const communityPollsInMigrationFull01 = migrationFull01.table("community_polls", {
	id: text().primaryKey().notNull(),
	postId: text("post_id").notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	question: text().notNull(),
	options: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	multi: bigint({ mode: "number" }).default(0).notNull(),
	closesAt: text("closes_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_587345eb5e261b6e0c8e10c5").using("btree", table.postId.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_45126fa52507b14a29ff6829"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_00d01dc61ede5f1b4d77435f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.postId],
			foreignColumns: [communityPostsInMigrationFull01.id],
			name: "fk_64dc3fc3982fca716b9a3501"
		}).onDelete("cascade"),
]);

export const communityPostsInMigrationFull01 = migrationFull01.table("community_posts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	channelId: text("channel_id").notNull(),
	contactId: text("contact_id"),
	userId: text("user_id"),
	authorName: text("author_name").default('').notNull(),
	title: text().default('').notNull(),
	body: text().default('').notNull(),
	images: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pinned: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('visible').notNull(),
	hiddenReason: text("hidden_reason").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	likeCount: bigint("like_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	commentCount: bigint("comment_count", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	editedAt: text("edited_at"),
	lastActivityAt: text("last_activity_at").notNull(),
}, (table) => [
	index("i_b23d9e68fe2d08fdc08ff83f").using("btree", table.groupId.asc().nullsLast(), table.status.asc().nullsLast(), table.pinned.asc().nullsLast(), table.lastActivityAt.asc().nullsLast()),
	index("i_deee7d3c8edb1e7a6e136734").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c89730deeacba82916ac4c56"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.channelId],
			foreignColumns: [communityChannelsInMigrationFull01.id],
			name: "fk_d2e4183d3c75a1c327d0b101"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_7fd67eaf9c9ade0a681c24bc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2325e5ce450146fc7dae2f20"
		}).onDelete("cascade"),
]);

export const communityTiersInMigrationFull01 = migrationFull01.table("community_tiers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	productId: text("product_id"),
	annualProductId: text("annual_product_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	trialDays: bigint("trial_days", { mode: "number" }).default(0).notNull(),
	features: text().default('[]').notNull(),
	courseIds: text("course_ids").default('[]').notNull(),
	tags: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	highlight: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	graceDays: bigint("grace_days", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_ed841ace0e6705a82b850328").using("btree", table.groupId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.annualProductId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_caa7e18c58093c32f4234f8c"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_b992bf9c8ab5a29ec58c1ec2"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_0dad54298cf7313775e42026"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_22bd130f2a85ea9400d8fb62"
		}).onDelete("cascade"),
]);

export const communityReportsInMigrationFull01 = migrationFull01.table("community_reports", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	kind: text().notNull(),
	targetId: text("target_id").notNull(),
	contactId: text("contact_id"),
	reason: text().default('').notNull(),
	status: text().default('open').notNull(),
	action: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	resolvedAt: text("resolved_at"),
	resolvedBy: text("resolved_by").default('').notNull(),
}, (table) => [
	uniqueIndex("i_1e35a04854b0f219f0692b46").using("btree", table.targetId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_81cc2da7b92495194514e699"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_046a2408d70512857508eaae"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e05b2601a1ea5ea11e80862c"
		}).onDelete("cascade"),
]);

export const communityPostExtInMigrationFull01 = migrationFull01.table("community_post_ext", {
	postId: text("post_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	video: text().default('').notNull(),
	gifUrl: text("gif_url").default('').notNull(),
	eventId: text("event_id"),
}, (table) => [
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_de3d9d7807bcc1e856fc7215"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_32efe51020146e7dd65260ae"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.postId],
			foreignColumns: [communityPostsInMigrationFull01.id],
			name: "fk_41671bbd3bb0f5e773a6440a"
		}).onDelete("cascade"),
]);

export const companiesSyncInMigrationFull01 = migrationFull01.table("companies_sync", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
});

export const companionDefaultsInMigrationFull01 = migrationFull01.table("companion_defaults", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_413412d9672435667ddd40d4"
		}).onDelete("cascade"),
]);

export const companionEventsInMigrationFull01 = migrationFull01.table("companion_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	kind: text().notNull(),
	dedupeKey: text("dedupe_key").notNull(),
	priority: text().notNull(),
	route: text().notNull(),
	title: text().default('').notNull(),
	say: text().default('').notNull(),
	data: text().default('{}').notNull(),
	status: text().default('new').notNull(),
	createdAt: text("created_at").notNull(),
	deliveredAt: text("delivered_at"),
}, (table) => [
	index("i_0c6a233b5e31c152d85cdd0c").using("btree", table.userId.asc().nullsLast(), table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_80fc53a55b38576e2bfb6184").using("btree", table.locationId.asc().nullsLast(), table.userId.asc().nullsLast(), table.dedupeKey.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_d30cc66731d0de3abb2dfac2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fbb116442a58402ca7d8d1d4"
		}).onDelete("cascade"),
]);

export const companionSuggestionsInMigrationFull01 = migrationFull01.table("companion_suggestions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	key: text().notNull(),
	kind: text().notNull(),
	entityKey: text("entity_key").default('').notNull(),
	origin: text().default('checkin').notNull(),
	title: text().default('').notNull(),
	say: text().default('').notNull(),
	data: text().default('{}').notNull(),
	source: text().default('rules').notNull(),
	status: text().default('offered').notNull(),
	createdAt: text("created_at").notNull(),
	decidedAt: text("decided_at"),
}, (table) => [
	index("i_690e8890490e4440e2683dbb").using("btree", table.userId.asc().nullsLast(), table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_a5181294398e21ed3985f8f1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a09a877a7b8c53dab43ce760"
		}).onDelete("cascade"),
]);

export const communityVideosInMigrationFull01 = migrationFull01.table("community_videos", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	contactId: text("contact_id"),
	name: text().notNull(),
	file: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	received: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('open').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_4ba4b5c16647d7df426a68e8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_faf992123a50ab7dbae10a1e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f02fcb251ab5e2a0903da791"
		}).onDelete("cascade"),
]);

export const companionCheckinsInMigrationFull01 = migrationFull01.table("companion_checkins", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	kind: text().default('scheduled').notNull(),
	slot: text().default('').notNull(),
	sig: text().default('').notNull(),
	say: text().default('').notNull(),
	data: text().default('{}').notNull(),
	source: text().default('rules').notNull(),
	seenAt: text("seen_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c1aa2ed50c4e98f07985a4a7").using("btree", table.userId.asc().nullsLast(), table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_2d1a52501570900b19498742"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_54613bfdd65760a089ab4ddc"
		}).onDelete("cascade"),
]);

export const composioTriggersInMigrationFull01 = migrationFull01.table("composio_triggers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	toolkit: text().notNull(),
	toolkitName: text("toolkit_name").default('').notNull(),
	triggerSlug: text("trigger_slug").notNull(),
	name: text().default('').notNull(),
	config: text().default('{}').notNull(),
	mapping: text().default('[]').notNull(),
	tags: text().default('[]').notNull(),
	composioId: text("composio_id"),
	connectedAccountId: text("connected_account_id").default('').notNull(),
	scope: text().notNull(),
	status: text().default('active').notNull(),
	lastError: text("last_error").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	events: bigint({ mode: "number" }).default(0).notNull(),
	lastEventAt: text("last_event_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_6c2b6ca5b647cf2b584804a4").using("btree", table.locationId.asc().nullsLast()),
	index("i_fa945aec4d32c990d825c94c").using("btree", table.composioId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_aaa253abd231ff334a5345f8"
		}).onDelete("cascade"),
]);

export const composioCallsInMigrationFull01 = migrationFull01.table("composio_calls", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	tool: text().notNull(),
	toolkit: text().default('').notNull(),
	source: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ok: bigint({ mode: "number" }).notNull(),
	error: text().default('').notNull(),
	logId: text("log_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_696722266bee1e305ef80fba").using("btree", table.createdAt.asc().nullsLast()),
	index("i_c93057b058baaf8d770cbfe6").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3db34638ba7c3fde4b4cb0c9"
		}).onDelete("cascade"),
]);

export const composioEventsInMigrationFull01 = migrationFull01.table("composio_events", {
	id: text().primaryKey().notNull(),
	msgId: text("msg_id").notNull(),
	locationId: text("location_id"),
	triggerId: text("trigger_id"),
	type: text().notNull(),
	contactId: text("contact_id"),
	status: text().notNull(),
	detail: text().default('').notNull(),
	payload: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_2f32130bd7869a19d0b07ace").using("btree", table.triggerId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_a3c534c1e839b28b1d0a3b9a").using("btree", table.msgId.asc().nullsLast()),
	index("i_f435d6cca3b0da695a0b3263").using("btree", table.createdAt.asc().nullsLast()),
]);

export const composioConnectionsInMigrationFull01 = migrationFull01.table("composio_connections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	toolkit: text().notNull(),
	toolkitName: text("toolkit_name").default('').notNull(),
	logo: text().default('').notNull(),
	connectedAccountId: text("connected_account_id").notNull(),
	authConfigId: text("auth_config_id").default('').notNull(),
	scope: text().notNull(),
	status: text().default('pending').notNull(),
	statusReason: text("status_reason").default('').notNull(),
	nonce: text(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_0ac910514373fd15168bee7b").using("btree", table.locationId.asc().nullsLast(), table.toolkit.asc().nullsLast()),
	index("i_7ff5ae17993075f1cdd4ae42").using("btree", table.connectedAccountId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9944f4bcf5416ee50dc82abd"
		}).onDelete("cascade"),
]);

export const consentTextsInMigrationFull01 = migrationFull01.table("consent_texts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).notNull(),
	text: text().notNull(),
	textDigest: text("text_digest").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_0ac03c5d2d7b5e0564906652").using("btree", table.locationId.asc().nullsLast(), table.key.asc().nullsLast(), table.version.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e55a7a84c20f579522483d26"
		}).onDelete("cascade"),
]);

export const contactDocumentsInMigrationFull01 = migrationFull01.table("contact_documents", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	noteId: text("note_id"),
	name: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	private: bigint({ mode: "number" }).default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_0059b620009e64edb786f2bb").using("btree", table.locationId.asc().nullsLast()),
	index("i_7862de2656adb8293fe04728").using("btree", table.noteId.asc().nullsLast()),
	index("i_d6c1d878dcda781cf0c7f9b9").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.noteId],
			foreignColumns: [notesInMigrationFull01.id],
			name: "fk_d128c989323f52064602189b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_8d7499f0acb075b36b818c8b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e0981c5f9f40b236a5d4259d"
		}).onDelete("cascade"),
]);

export const consentDoiInMigrationFull01 = migrationFull01.table("consent_doi", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	channel: text().notNull(),
	purposes: text().default('[]').notNull(),
	status: text().default('pending').notNull(),
	email: text().default('').notNull(),
	sourceKind: text("source_kind").default('').notNull(),
	sourceId: text("source_id").default('').notNull(),
	sourceLabel: text("source_label").default('').notNull(),
	textId: text("text_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	textVersion: bigint("text_version", { mode: "number" }),
	proofUrl: text("proof_url").default('').notNull(),
	ipNet: text("ip_net").default('').notNull(),
	uaDigest: text("ua_digest").default('').notNull(),
	requestedAt: text("requested_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	mailedAt: text("mailed_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	mailAttempts: bigint("mail_attempts", { mode: "number" }).default(0).notNull(),
	remindedAt: text("reminded_at"),
	confirmedAt: text("confirmed_at"),
}, (table) => [
	index("i_0bc78e99e8f169ff77a60e80").using("btree", table.contactId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_b4f4a1ede12a6f4d2729cb56").using("btree", table.status.asc().nullsLast(), table.expiresAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_ae1c564e7a5ae8c38059f18b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_eeac5af1a08419495c00234b"
		}).onDelete("cascade"),
]);

export const consentEventsInMigrationFull01 = migrationFull01.table("consent_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	channel: text().notNull(),
	purpose: text().notNull(),
	action: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	doiRequired: bigint("doi_required", { mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at"),
	sourceKind: text("source_kind").default('').notNull(),
	sourceId: text("source_id").default('').notNull(),
	sourceLabel: text("source_label").default('').notNull(),
	textId: text("text_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	textVersion: bigint("text_version", { mode: "number" }),
	textDigest: text("text_digest").default('').notNull(),
	ipNet: text("ip_net").default('').notNull(),
	uaDigest: text("ua_digest").default('').notNull(),
	proofUrl: text("proof_url").default('').notNull(),
	note: text().default('').notNull(),
	actor: text().default('').notNull(),
	doiId: text("doi_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_612f651e5faaa73735e53084").using("btree", table.contactId.asc().nullsLast(), table.channel.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_ed2874969cd37ed3e5483533").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_058f9ad588db33c439607844"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9274b6dfac0487e306ee572f"
		}).onDelete("cascade"),
]);

export const contactDocumentBlobsInMigrationFull01 = migrationFull01.table("contact_document_blobs", {
	docId: text("doc_id").primaryKey().notNull(),
	data: bytea("data").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.docId],
			foreignColumns: [contactDocumentsInMigrationFull01.id],
			name: "fk_baf190c9cc3a623ae2cddfc9"
		}).onDelete("cascade"),
]);

export const contractSignRunsInMigrationFull01 = migrationFull01.table("contract_sign_runs", {
	contractId: text("contract_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	mode: text().default('sequential').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_66f58e5f255851dc7cae44a0"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contractId],
			foreignColumns: [contractsInMigrationFull01.id],
			name: "fk_821d5eb39ae628e2584e0636"
		}).onDelete("cascade"),
]);

export const contactPushKeysInMigrationFull01 = migrationFull01.table("contact_push_keys", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	publicKey: text("public_key").notNull(),
	privateKey: text("private_key").notNull(),
	createdAt: text("created_at").notNull(),
});

export const contactFollowupsInMigrationFull01 = migrationFull01.table("contact_followups", {
	contactId: text("contact_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	dueAt: text("due_at").notNull(),
	note: text().default('').notNull(),
	setBy: text("set_by"),
	setByName: text("set_by_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
	notifiedAt: text("notified_at"),
}, (table) => [
	index("i_bd50a7e4abd8ce0b12ef2421").using("btree", table.locationId.asc().nullsLast(), table.dueAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0ceab5ef8e024cd32efd63db"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_fcb4cf59e75a71f7a8c0935d"
		}).onDelete("cascade"),
]);

export const conversationsInMigrationFull01 = migrationFull01.table("conversations", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	unread: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	starred: bigint({ mode: "number" }).default(0).notNull(),
	lastMessage: text("last_message").default('').notNull(),
	lastMessageAt: text("last_message_at").notNull(),
	createdAt: text("created_at").notNull(),
	assigneeId: text("assignee_id"),
	teamId: text("team_id"),
	inboxStatus: text("inbox_status").default('open').notNull(),
	snoozedUntil: text("snoozed_until"),
	snoozedAt: text("snoozed_at"),
	priority: text().default('normal').notNull(),
	assignedAt: text("assigned_at"),
	closedAt: text("closed_at"),
	lastInAt: text("last_in_at"),
	lastOutAt: text("last_out_at"),
	lastOutUser: text("last_out_user"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outPending: bigint("out_pending", { mode: "number" }).default(0).notNull(),
	awaitingSince: text("awaiting_since"),
	awaitingKind: text("awaiting_kind").default('').notNull(),
	responseDueAt: text("response_due_at"),
	responseWarnAt: text("response_warn_at"),
	slaState: text("sla_state").default('').notNull(),
	firstResponseAt: text("first_response_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	slaDirty: bigint("sla_dirty", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("conv_inbox_dirty").using("btree", table.slaDirty.asc().nullsFirst()).where(sql`(sla_dirty = 1)`),
	index("conv_inbox_outp").using("btree", table.outPending.asc().nullsFirst()).where(sql`(out_pending = 1)`),
	index("conv_inbox_sla").using("btree", table.responseDueAt.asc().nullsFirst()).where(sql`(NOT (awaiting_since IS NULL))`),
	index("conv_inbox_snooze").using("btree", table.snoozedUntil.asc().nullsFirst()).where(sql`(NOT (snoozed_until IS NULL))`),
	index("i_261e72c1e72a50ff2f49a5b8").using("btree", table.locationId.asc().nullsLast(), table.lastMessageAt.asc().nullsLast()),
	index("i_3ac9a41543df94778044b1d9").using("btree", table.locationId.asc().nullsLast(), table.lastMessageAt.asc().nullsLast()),
	uniqueIndex("i_3d7d20f685f1b7ee7c046b12").using("btree", table.locationId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	index("i_3fca17ee9607bdd2f8d2ade0").using("btree", table.locationId.asc().nullsLast(), table.inboxStatus.asc().nullsLast(), table.assigneeId.asc().nullsLast()),
	index("ix_conv_unread").using("btree", table.locationId.asc().nullsFirst()).where(sql`(unread > 0)`),
	foreignKey({
			columns: [table.assigneeId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_2baa01ad95c00fde14b01620"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_cb18bbc9ecb3c5f5b52ccab1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0f24899ead098b5ba94b0965"
		}).onDelete("cascade"),
]);

export const contractSignersInMigrationFull01 = migrationFull01.table("contract_signers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contractId: text("contract_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).notNull(),
	role: text().default('').notNull(),
	name: text().notNull(),
	email: text().notNull(),
	token: text().notNull(),
	status: text().default('waiting').notNull(),
	invitedAt: text("invited_at"),
	viewedAt: text("viewed_at"),
	signedAt: text("signed_at"),
	signedName: text("signed_name"),
	signature: text(),
	ip: text(),
	ua: text(),
	contentHash: text("content_hash"),
	declineReason: text("decline_reason"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_086e5925399c4ec276dbc799").using("btree", table.token.asc().nullsLast()),
	index("i_a99b9c73ff2f0f52a5deb38b").using("btree", table.contractId.asc().nullsLast(), table.position.asc().nullsLast()),
	index("i_db9f596eb11de07dec35da21").using("btree", table.locationId.asc().nullsLast(), table.email.asc().nullsLast()),
	foreignKey({
			columns: [table.contractId],
			foreignColumns: [contractsInMigrationFull01.id],
			name: "fk_bc60451492e5c0c9d63a55aa"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_adba90546690ec2b4c1db9d8"
		}).onDelete("cascade"),
]);

export const couponIssuesInMigrationFull01 = migrationFull01.table("coupon_issues", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	couponId: text("coupon_id").notNull(),
	contactId: text("contact_id"),
	source: text().default('api').notNull(),
	workflowId: text("workflow_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_ae45519d2b7cb9f0f174f592").using("btree", table.contactId.asc().nullsLast()),
	index("i_bd0e27bd3f05340cfcd6f24f").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a81e3c4a9c91f556f632b868"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.couponId],
			foreignColumns: [buyCouponsInMigrationFull01.id],
			name: "fk_e69b144f717034a1d76eadf4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f4f5f8f9de4af69bb2e92f87"
		}).onDelete("cascade"),
]);

export const courseCaptionsInMigrationFull01 = migrationFull01.table("course_captions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	videoId: text("video_id").notNull(),
	lang: text().notNull(),
	label: text().notNull(),
	vtt: text().notNull(),
	source: text().default('upload').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_a6d99c3c372758b48bf85ec6").using("btree", table.videoId.asc().nullsLast(), table.lang.asc().nullsLast()),
	foreignKey({
			columns: [table.videoId],
			foreignColumns: [courseVideosInMigrationFull01.id],
			name: "fk_9c62bb6523b62024643ee870"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6e64cbdd45a65a5142b1bdc3"
		}).onDelete("cascade"),
]);

export const contractsInMigrationFull01 = migrationFull01.table("contracts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().default('contract').notNull(),
	contactId: text("contact_id"),
	title: text().notNull(),
	content: text().default('').notNull(),
	status: text().default('draft').notNull(),
	publicToken: text("public_token").notNull(),
	sentAt: text("sent_at"),
	viewedAt: text("viewed_at"),
	signedAt: text("signed_at"),
	signerName: text("signer_name"),
	signerEmail: text("signer_email"),
	signerIp: text("signer_ip"),
	signerUa: text("signer_ua"),
	signature: text(),
	contentHash: text("content_hash"),
	declineReason: text("decline_reason"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_d25ffd2de45e5eaebdcda513").using("btree", table.publicToken.asc().nullsLast()),
	index("i_e9aaaad7a30c68e719fd7e91").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_3820cb43b1309f014fba5056"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b2708dbd05b24d5dda1c87ec"
		}).onDelete("cascade"),
]);

export const contactPushSubsInMigrationFull01 = migrationFull01.table("contact_push_subs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	visitorId: text("visitor_id").default('').notNull(),
	endpoint: text().notNull(),
	p256Dh: text().notNull(),
	auth: text().notNull(),
	userAgent: text("user_agent").default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastOkAt: text("last_ok_at"),
	lastError: text("last_error").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	fails: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	uniqueIndex("i_3576a67d113e7a6c7ed19051").using("btree", table.locationId.asc().nullsLast(), table.endpoint.asc().nullsLast()),
	index("i_85fdc8338315e23a0589fc07").using("btree", table.locationId.asc().nullsLast(), table.visitorId.asc().nullsLast()),
	index("i_cd81746897200d607ed64102").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_9b1962f4831ecf31e50ee7ea"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_17a8f1f38a1e3795d7b807f0"
		}).onDelete("cascade"),
]);

export const courseModulesInMigrationFull01 = migrationFull01.table("course_modules", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	title: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dripDays: bigint("drip_days", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	published: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_61cbc7baae7a8b5290424b2e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3d68a9d90101349b01a53946"
		}).onDelete("cascade"),
]);

export const coursePathsInMigrationFull01 = migrationFull01.table("course_paths", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	title: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	status: text().default('draft').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sequential: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	unlockPercent: bigint("unlock_percent", { mode: "number" }).default(100).notNull(),
	access: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_d74c949fe03937f5cf1830e9").using("btree", table.locationId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7f9e373366e8cc8446c18786"
		}).onDelete("cascade"),
]);

export const courseCommentsInMigrationFull01 = migrationFull01.table("course_comments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	lessonId: text("lesson_id").notNull(),
	parentId: text("parent_id"),
	contactId: text("contact_id"),
	authorName: text("author_name").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	staff: bigint({ mode: "number" }).default(0).notNull(),
	userId: text("user_id"),
	body: text().notNull(),
	status: text().default('visible').notNull(),
	createdAt: text("created_at").notNull(),
	editedAt: text("edited_at"),
}, (table) => [
	index("i_d45c15584b3d259110d6c6c3").using("btree", table.courseId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_dbe8c16099be26a6302a87db").using("btree", table.lessonId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_31011516555b95cc0a6e3cd9"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.lessonId],
			foreignColumns: [courseLessonsInMigrationFull01.id],
			name: "fk_14a6fdd1a451291df52b65c6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_5285a1bb219c67f01e29bd55"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4e9d899d930f321a37cdea24"
		}).onDelete("cascade"),
]);

export const courseEnrollmentsInMigrationFull01 = migrationFull01.table("course_enrollments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	contactId: text("contact_id").notNull(),
	status: text().default('active').notNull(),
	source: text().default('manual').notNull(),
	sourceRef: text("source_ref").default('').notNull(),
	enrolledAt: text("enrolled_at").notNull(),
	startedAt: text("started_at"),
	completedAt: text("completed_at"),
	lastLessonId: text("last_lesson_id"),
	lastSeenAt: text("last_seen_at"),
	revokedAt: text("revoked_at"),
	createdAt: text("created_at").notNull(),
	cohortId: text("cohort_id"),
}, (table) => [
	index("course_enrollments_cohort").using("btree", table.cohortId.asc().nullsFirst()).where(sql`(NOT (cohort_id IS NULL))`),
	index("i_539b2f1df02e281fceb174c1").using("btree", table.contactId.asc().nullsLast()),
	uniqueIndex("i_b83b360892dd68c6826ea779").using("btree", table.courseId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_4c86433a01c929d32f94aefd"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_4640f25508b11cbd24f8ad17"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7195c1aabc7be078f60dd485"
		}).onDelete("cascade"),
]);

export const courseCohortsInMigrationFull01 = migrationFull01.table("course_cohorts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	name: text().notNull(),
	startsAt: text("starts_at").notNull(),
	endsAt: text("ends_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	capacity: bigint({ mode: "number" }).default(0).notNull(),
	groupId: text("group_id"),
	channelId: text("channel_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_fb9964947621dc0b0b856020").using("btree", table.courseId.asc().nullsLast(), table.startsAt.asc().nullsLast()),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_9794639c80c168aee8607ee5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0674722a24af1f528b1b4eb2"
		}).onDelete("cascade"),
]);

export const coursePortalsInMigrationFull01 = migrationFull01.table("course_portals", {
	locationId: text("location_id").primaryKey().notNull(),
	slug: text(),
	settings: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_99ba040eebe78539e87e6283").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_abb1ce8aa38a5574c39cdedb"
		}).onDelete("cascade"),
]);

export const dealLinesInMigrationFull01 = migrationFull01.table("deal_lines", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	dealId: text("deal_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	productId: text("product_id"),
	name: text().notNull(),
	description: text().default('').notNull(),
	qty: doublePrecision().default(1).notNull(),
	unit: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).default(0).notNull(),
	discountType: text("discount_type").default('none').notNull(),
	discountValue: doublePrecision("discount_value").default(0).notNull(),
	taxRate: doublePrecision("tax_rate").default(19).notNull(),
}, (table) => [
	index("i_916b0b4706d9cf6384d907fa").using("btree", table.locationId.asc().nullsLast(), table.productId.asc().nullsLast()),
	index("i_d941173c2fec65185a2db728").using("btree", table.dealId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.dealId],
			foreignColumns: [opportunitiesInMigrationFull01.id],
			name: "fk_a0e7efc8b44c16eefa6a04ab"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_60c4bb7e33d0fdd2b02ed97c"
		}).onDelete("cascade"),
]);

export const coursesInMigrationFull01 = migrationFull01.table("courses", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	title: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	coverImage: text("cover_image").default('').notNull(),
	status: text().default('draft').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	access: text().default('{}').notNull(),
	settings: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_d834ff570123a03ef4bae404").using("btree", table.locationId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_aefb5c1cd6358820f0b4eed7"
		}).onDelete("cascade"),
]);

export const courseReviewsInMigrationFull01 = migrationFull01.table("course_reviews", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	contactId: text("contact_id").notNull(),
	authorName: text("author_name").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rating: bigint({ mode: "number" }).notNull(),
	title: text().default('').notNull(),
	body: text().default('').notNull(),
	status: text().default('pending').notNull(),
	reply: text().default('').notNull(),
	repliedAt: text("replied_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_0e961cfc2233a22e62c14b35").using("btree", table.courseId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_f4bd96fd5658c4433fd7c759").using("btree", table.courseId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_4b524df94c64ff8a8b425d43"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_92d414b413ce4f75ccb825f7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3189dbe3d7792e12911be0e4"
		}).onDelete("cascade"),
]);

export const customValueFormTargetsInMigrationFull01 = migrationFull01.table("custom_value_form_targets", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	formId: text("form_id").notNull(),
	fieldId: text("field_id").notNull(),
	valueKey: text("value_key").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_9c7c5aa8d5a9db68dcc61458").using("btree", table.formId.asc().nullsLast()),
	uniqueIndex("i_bd931e78ceb53ce643459a96").using("btree", table.formId.asc().nullsLast(), table.fieldId.asc().nullsLast(), table.valueKey.asc().nullsLast()),
	foreignKey({
			columns: [table.formId],
			foreignColumns: [formsInMigrationFull01.id],
			name: "fk_ada4672ea513ad28e46e6a91"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_eee6705c718ca7e317e20de9"
		}).onDelete("cascade"),
]);

export const dateTriggerSeenInMigrationFull01 = migrationFull01.table("date_trigger_seen", {
	workflowId: text("workflow_id").primaryKey().notNull(),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_fc04f76e891d2237f504cc1d"
		}).onDelete("cascade"),
]);

export const courseVideosInMigrationFull01 = migrationFull01.table("course_videos", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	file: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	received: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('open').notNull(),
	mime: text().default('video/mp4').notNull(),
	durationSec: doublePrecision("duration_sec").default(0).notNull(),
	poster: text().default('').notNull(),
	hls: text().default('').notNull(),
	hlsNote: text("hls_note").default('').notNull(),
	aiStatus: text("ai_status").default('').notNull(),
	aiNote: text("ai_note").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_0d59cfa3ddd503a5bcedfcca").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_64036d15c0c24aeeb63842ea"
		}).onDelete("cascade"),
]);

export const dealQuotesInMigrationFull01 = migrationFull01.table("deal_quotes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	dealId: text("deal_id").notNull(),
	contactId: text("contact_id").notNull(),
	number: text().default('').notNull(),
	title: text().default('').notNull(),
	status: text().default('draft').notNull(),
	currency: text().default('EUR').notNull(),
	taxMode: text("tax_mode").default('standard').notNull(),
	intro: text().default('').notNull(),
	terms: text().default('').notNull(),
	validUntil: text("valid_until"),
	doc: text().default('{}').notNull(),
	payment: text().default('{}').notNull(),
	dealOnAccept: text("deal_on_accept").default('none').notNull(),
	publicToken: text("public_token").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	revision: bigint({ mode: "number" }).default(1).notNull(),
	parentId: text("parent_id"),
	sentAt: text("sent_at"),
	viewedAt: text("viewed_at"),
	acceptedAt: text("accepted_at"),
	declinedAt: text("declined_at"),
	declineReason: text("decline_reason").default('').notNull(),
	selection: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	acceptedTotalCents: bigint("accepted_total_cents", { mode: "number" }),
	signerName: text("signer_name").default('').notNull(),
	contractId: text("contract_id"),
	estimateId: text("estimate_id"),
	invoiceId: text("invoice_id"),
	invoiceKind: text("invoice_kind").default('').notNull(),
	finalInvoiceId: text("final_invoice_id"),
	paidAt: text("paid_at"),
	note: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("deal_quotes_valid").using("btree", table.validUntil.asc().nullsFirst()).where(sql`(status = ANY (ARRAY['sent'::text, 'viewed'::text]))`),
	index("i_ca1c82fe6c556284e7d09085").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_d8815d0f0a615db34e685adb").using("btree", table.contactId.asc().nullsLast()),
	uniqueIndex("i_d8bbb99a138cea6a3511aafc").using("btree", table.publicToken.asc().nullsLast()),
	index("i_def93ef106fc2dbbc3010898").using("btree", table.dealId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_946715e2cdaaf9c4496f3547"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.dealId],
			foreignColumns: [opportunitiesInMigrationFull01.id],
			name: "fk_83cf96f6bfeb37ddc56b8d9d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_25bd2cb5e00a16fec6e9f15d"
		}).onDelete("cascade"),
]);

export const customValuesInMigrationFull01 = migrationFull01.table("custom_values", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	name: text().notNull(),
	value: text().default('').notNull(),
	folder: text().default('').notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inSnapshot: bigint("in_snapshot", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	needsValue: bigint("needs_value", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_eaf3fb279e8b31a15b684bb7").using("btree", table.locationId.asc().nullsLast(), table.key.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_47280829e63cb063cb15199c"
		}).onDelete("cascade"),
]);

export const dealMeetingNotesInMigrationFull01 = migrationFull01.table("deal_meeting_notes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	dealId: text("deal_id"),
	contactId: text("contact_id").notNull(),
	title: text().default('').notNull(),
	summary: text().notNull(),
	actionItems: text("action_items").default('[]').notNull(),
	source: text().default('').notNull(),
	externalId: text("external_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	durationSec: bigint("duration_sec", { mode: "number" }),
	transcriptUrl: text("transcript_url").default('').notNull(),
	occurredAt: text("occurred_at").notNull(),
	noteId: text("note_id"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("deal_meeting_notes_external").using("btree", table.locationId.asc().nullsFirst(), table.source.asc().nullsFirst(), table.externalId.asc().nullsFirst()).where(sql`(NOT (external_id IS NULL))`),
	index("i_577aebe5ecebcac717eabd26").using("btree", table.dealId.asc().nullsLast(), table.occurredAt.asc().nullsLast()),
	index("i_f6025af70bfd0e95bcf13dc0").using("btree", table.contactId.asc().nullsLast(), table.occurredAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_b9008002ee57e69711a829d9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.dealId],
			foreignColumns: [opportunitiesInMigrationFull01.id],
			name: "fk_dab12fadb78216ae336e0bc4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cf9e3c6824d92bc37572d654"
		}).onDelete("cascade"),
]);

export const demoStateInMigrationFull01 = migrationFull01.table("demo_state", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
});

export const desktopAppReleasesInMigrationFull01 = migrationFull01.table("desktop_app_releases", {
	id: text().primaryKey().notNull(),
	version: text().notNull(),
	target: text().notNull(),
	arch: text().notNull(),
	file: text().notNull(),
	name: text().notNull(),
	sha256: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	signature: text().notNull(),
	notes: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a805294abc4bf96734e2a654").using("btree", table.target.asc().nullsLast(), table.arch.asc().nullsLast()),
]);

export const dealSmartTagsInMigrationFull01 = migrationFull01.table("deal_smart_tags", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	color: text().default('').notNull(),
	rule: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c16825953e394b349a37c96f").using("btree", table.locationId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cc1a1338d0293469f108b32b"
		}).onDelete("cascade"),
]);

export const dialerItemsInMigrationFull01 = migrationFull01.table("dialer_items", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	listId: text("list_id").notNull(),
	contactId: text("contact_id").notNull(),
	status: text().default('pending').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	lastCallId: text("last_call_id"),
	lastAttemptAt: text("last_attempt_at"),
	nextAt: text("next_at"),
	disposition: text().default('').notNull(),
	note: text().default('').notNull(),
	callbackUser: text("callback_user"),
	lockedBy: text("locked_by"),
	lockedUntil: text("locked_until"),
	blockedReason: text("blocked_reason").default('').notNull(),
	taskId: text("task_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_0cdbccb3844668266ff5eeef").using("btree", table.listId.asc().nullsLast(), table.status.asc().nullsLast(), table.position.asc().nullsLast()),
	index("i_5a8588649e116f880d4a3bcb").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	uniqueIndex("i_62936ff161d79d4fe6255b27").using("btree", table.listId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	index("i_fcf6af527f0d591bb5210ebf").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_d47e4052192d463e4caf47a5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.listId],
			foreignColumns: [dialerListsInMigrationFull01.id],
			name: "fk_522f9a221ea3f171ab87ff58"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e46cb530f6117392bf29176e"
		}).onDelete("cascade"),
]);

export const dialerListsInMigrationFull01 = migrationFull01.table("dialer_lists", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	source: text().default('manual').notNull(),
	smartListId: text("smart_list_id"),
	tags: text().default('[]').notNull(),
	contactIds: text("contact_ids").default('[]').notNull(),
	status: text().default('active').notNull(),
	fromNumber: text("from_number").default('').notNull(),
	dropId: text("drop_id"),
	notes: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_78ddd8963487d059c902cd63").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a86684081045dea0d8c64a1e"
		}).onDelete("cascade"),
]);

export const dniSessionsInMigrationFull01 = migrationFull01.table("dni_sessions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	poolId: text("pool_id").notNull(),
	numberId: text("number_id").notNull(),
	number: text().notNull(),
	visitorId: text("visitor_id").default('').notNull(),
	channel: text().default('').notNull(),
	source: text().default('').notNull(),
	medium: text().default('').notNull(),
	campaign: text().default('').notNull(),
	content: text().default('').notNull(),
	term: text().default('').notNull(),
	gclid: text().default('').notNull(),
	fbclid: text().default('').notNull(),
	landingPage: text("landing_page").default('').notNull(),
	referrer: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastSeenAt: text("last_seen_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	calls: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_5088553b232073df81c0fa46").using("btree", table.poolId.asc().nullsLast(), table.expiresAt.asc().nullsLast()),
	index("i_84271c612eae026947ec7228").using("btree", table.lastSeenAt.asc().nullsLast()),
	index("i_c68149705e63874ea4e95616").using("btree", table.numberId.asc().nullsLast(), table.lastSeenAt.asc().nullsLast()),
	index("i_f9226dcb66801461d3f62ede").using("btree", table.locationId.asc().nullsLast(), table.poolId.asc().nullsLast(), table.visitorId.asc().nullsLast()),
	foreignKey({
			columns: [table.poolId],
			foreignColumns: [dniPoolsInMigrationFull01.id],
			name: "fk_c845f37c26a4b45ae8b3ff61"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ffece193dec5877a1fa155ec"
		}).onDelete("cascade"),
]);

export const dialerSettingsInMigrationFull01 = migrationFull01.table("dialer_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2d799a916d67bfd42a02e7fd"
		}).onDelete("cascade"),
]);

export const dniPoolsInMigrationFull01 = migrationFull01.table("dni_pools", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	defaultNumber: text("default_number").default('').notNull(),
	fallbackNumber: text("fallback_number").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sessionMinutes: bigint("session_minutes", { mode: "number" }).default(30).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attributionMinutes: bigint("attribution_minutes", { mode: "number" }).default(120).notNull(),
	sources: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	onFunnels: bigint("on_funnels", { mode: "number" }).default(1).notNull(),
	exhausted: text().default('fallback').notNull(),
	selector: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_bc22dbcfd418221b0de69ebb").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0aef9f41a1b2c28777a3c410"
		}).onDelete("cascade"),
]);

export const domainsInMigrationFull01 = migrationFull01.table("domains", {
	domain: text().primaryKey().notNull(),
	status: text().default('pending').notNull(),
	message: text().default('').notNull(),
	checkedAt: text("checked_at"),
	updatedAt: text("updated_at").notNull(),
});

export const dunningCardUpdatesInMigrationFull01 = migrationFull01.table("dunning_card_updates", {
	sessionId: text("session_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	subscription: text().default('').notNull(),
	at: text().notNull(),
});

export const dunningEventsInMigrationFull01 = migrationFull01.table("dunning_events", {
	id: text().primaryKey().notNull(),
	caseId: text("case_id").notNull(),
	locationId: text("location_id").notNull(),
	at: text().notNull(),
	kind: text().notNull(),
	detail: text().default('').notNull(),
}, (table) => [
	index("i_d696f1aad17b784c7a98269b").using("btree", table.caseId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.caseId],
			foreignColumns: [dunningCasesInMigrationFull01.id],
			name: "fk_e48bb23a7b9151dc82af8f6a"
		}).onDelete("cascade"),
]);

export const dunningNoticesInMigrationFull01 = migrationFull01.table("dunning_notices", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id").notNull(),
	contactId: text("contact_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	level: bigint({ mode: "number" }).notNull(),
	levelKey: text("level_key").notNull(),
	label: text().notNull(),
	status: text().default('pending').notNull(),
	source: text().default('auto').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	principalCents: bigint("principal_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	feeCents: bigint("fee_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	interestCents: bigint("interest_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	flatFeeCents: bigint("flat_fee_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalCents: bigint("total_cents", { mode: "number" }).notNull(),
	interestRate: doublePrecision("interest_rate").default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	daysOverdue: bigint("days_overdue", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	deadlineAt: text("deadline_at"),
	token: text().notNull(),
	subject: text().default('').notNull(),
	body: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	edited: bigint({ mode: "number" }).default(0).notNull(),
	channels: text().default('[]').notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	sentAt: text("sent_at"),
	decidedBy: text("decided_by"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priorFeeCents: bigint("prior_fee_cents", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_95b1504f66c5a05fd6b45692").using("btree", table.invoiceId.asc().nullsLast()),
	index("i_9c23dfea6dc226211c1fd4d0").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_9f8e5ca7606bc2100466f9b9").using("btree", table.token.asc().nullsLast()),
	uniqueIndex("i_c075d884bbf43844e29d3920").using("btree", table.invoiceId.asc().nullsLast(), table.level.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_f899ea4e44af1c4257aa0c8b"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_60f2cca0b8e42d3c6d695ae5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_636aa9fb215ebb3c3021c4c4"
		}).onDelete("cascade"),
]);

export const dunningHoldsInMigrationFull01 = migrationFull01.table("dunning_holds", {
	invoiceId: text("invoice_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	reason: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	userId: text("user_id"),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6ad703f11512d10666052a05"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_da8775dff78ac7ccc68e1c5c"
		}).onDelete("cascade"),
]);

export const dunningCasesInMigrationFull01 = migrationFull01.table("dunning_cases", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	productId: text("product_id"),
	productName: text("product_name").default('').notNull(),
	stripeSubscription: text("stripe_subscription").notNull(),
	stripeCustomer: text("stripe_customer").default('').notNull(),
	stripeInvoice: text("stripe_invoice").default('').notNull(),
	planSubscriptionId: text("plan_subscription_id"),
	status: text().default('open').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(1).notNull(),
	nextAttemptAt: text("next_attempt_at"),
	firstFailedAt: text("first_failed_at").notNull(),
	lastFailedAt: text("last_failed_at").notNull(),
	reminders: text().default('[]').notNull(),
	ownRetries: text("own_retries").default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	accessPaused: bigint("access_paused", { mode: "number" }).default(0).notNull(),
	finalAt: text("final_at"),
	recoveredAt: text("recovered_at"),
	closedReason: text("closed_reason").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cancelDone: bigint("cancel_done", { mode: "number" }).default(0).notNull(),
	reason: text().default('').notNull(),
	tag: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1dcad5b85a46d7d65281be7c").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_8b932a90743df0f1a8eda58c").using("btree", table.stripeSubscription.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_019424729ad8aeac0c633d34"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c336bf49d37b6594aa40e4a6"
		}).onDelete("cascade"),
]);

export const externalBusyInMigrationFull01 = migrationFull01.table("external_busy", {
	calendarId: text("calendar_id").notNull(),
	startAt: text("start_at").notNull(),
	endAt: text("end_at").notNull(),
	summary: text().default('').notNull(),
	source: text().notNull(),
	fetchedAt: text("fetched_at").notNull(),
}, (table) => [
	index("i_b9cb847b5c4031422e0f9d54").using("btree", table.calendarId.asc().nullsLast(), table.startAt.asc().nullsLast()),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_9ee13a125b7314137bf87188"
		}).onDelete("cascade"),
]);

export const feedbackItemsInMigrationFull01 = migrationFull01.table("feedback_items", {
	id: text().primaryKey().notNull(),
	kind: text().notNull(),
	ticketId: text("ticket_id"),
	supportLocationId: text("support_location_id").notNull(),
	userId: text("user_id"),
	originLocationId: text("origin_location_id"),
	title: text().notNull(),
	body: text().default('').notNull(),
	expected: text().default('').notNull(),
	steps: text().default('').notNull(),
	severity: text().default('').notNull(),
	area: text().default('').notNull(),
	platform: text().default('web').notNull(),
	diagnostics: text().default('{}').notNull(),
	fingerprint: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	occurrences: bigint({ mode: "number" }).default(1).notNull(),
	firstSeenAt: text("first_seen_at"),
	lastSeenAt: text("last_seen_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	votes: bigint({ mode: "number" }).default(0).notNull(),
	version: text().default('').notNull(),
	publicNote: text("public_note").default('').notNull(),
	fixedAt: text("fixed_at"),
	duplicateOf: text("duplicate_of"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hidden: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("feedback_items_fixed").using("btree", table.fixedAt.asc().nullsFirst()).where(sql`(version <> ''::text)`),
	uniqueIndex("feedback_items_fp").using("btree", table.fingerprint.asc().nullsFirst()).where(sql`(NOT (fingerprint IS NULL))`),
	uniqueIndex("feedback_items_ticket").using("btree", table.ticketId.asc().nullsFirst()).where(sql`(NOT (ticket_id IS NULL))`),
	index("i_ba52e547fac31f1c3cedf812").using("btree", table.kind.asc().nullsLast(), table.votes.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.originLocationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7f4fdd4d51fe79278315e886"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_ecf193c73ab304b840b3982f"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.supportLocationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_723161a422b94cc10cfb0e7a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.ticketId],
			foreignColumns: [ticketsInMigrationFull01.id],
			name: "fk_f3d9535ff6263e80c4282097"
		}).onDelete("cascade"),
]);

export const emailSectionsInMigrationFull01 = migrationFull01.table("email_sections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	section: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_cd5c404cdfadf34476b211be").using("btree", table.locationId.asc().nullsLast(), table.name.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3670420007312a754a633e98"
		}).onDelete("cascade"),
]);

export const featureFlagsInMigrationFull01 = migrationFull01.table("feature_flags", {
	name: text().primaryKey().notNull(),
	description: text().default('').notNull(),
	stage: text().default('off').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	percent: bigint({ mode: "number" }).default(0).notNull(),
	users: text().default('[]').notNull(),
	locations: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const dunningSettingsInMigrationFull01 = migrationFull01.table("dunning_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2607c833f5613fcf9a4d423b"
		}).onDelete("cascade"),
]);

export const feedbackFilesInMigrationFull01 = migrationFull01.table("feedback_files", {
	id: text().primaryKey().notNull(),
	feedbackId: text("feedback_id").notNull(),
	userId: text("user_id"),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	file: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.feedbackId],
			foreignColumns: [feedbackItemsInMigrationFull01.id],
			name: "fk_00aaf660527482ed7beb8a28"
		}).onDelete("cascade"),
]);

export const feedbackPrefsInMigrationFull01 = migrationFull01.table("feedback_prefs", {
	userId: text("user_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autoCapture: bigint("auto_capture", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	email: bigint({ mode: "number" }).default(1).notNull(),
	changelogSeenAt: text("changelog_seen_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_6d76f694a16ea5d8242babf2"
		}).onDelete("cascade"),
]);

export const fieldChangesInMigrationFull01 = migrationFull01.table("field_changes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	opportunityId: text("opportunity_id"),
	field: text().notNull(),
	label: text().notNull(),
	old: text().default('').notNull(),
	new: text().default('').notNull(),
	actorKind: text("actor_kind").notNull(),
	actorId: text("actor_id"),
	actorName: text("actor_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_b9311d0ba43e281163bf32e1").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c6f79603d2b96cf13a8341ff"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7ae5b13735b8314dd1afa914"
		}).onDelete("cascade"),
]);

export const feedbackNotificationsInMigrationFull01 = migrationFull01.table("feedback_notifications", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	feedbackId: text("feedback_id"),
	kind: text().notNull(),
	title: text().notNull(),
	body: text().default('').notNull(),
	url: text().default('').notNull(),
	readAt: text("read_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c58057fd2c075e82904d46e1").using("btree", table.userId.asc().nullsLast(), table.readAt.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.feedbackId],
			foreignColumns: [feedbackItemsInMigrationFull01.id],
			name: "fk_b5bb260f111100d179675b9a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_b40254524403de88e6d86d52"
		}).onDelete("cascade"),
]);

export const formDraftsInMigrationFull01 = migrationFull01.table("form_drafts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	formId: text("form_id").notNull(),
	email: text().notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	index("i_77c76ac2bf4494ef8c46e89d").using("btree", table.expiresAt.asc().nullsLast()),
	index("i_8f4aa261a427d8d45560c74e").using("btree", table.locationId.asc().nullsLast(), table.email.asc().nullsLast()),
	foreignKey({
			columns: [table.formId],
			foreignColumns: [formsInMigrationFull01.id],
			name: "fk_565c0fb5087264c6814ddbc4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b2ab2f5500405f3bcfea802f"
		}).onDelete("cascade"),
]);

export const formsInMigrationFull01 = migrationFull01.table("forms", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	kind: text().default('form').notNull(),
	fields: text().default('[]').notNull(),
	settings: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0c208865720f5cbd8935d2de"
		}).onDelete("cascade"),
]);

export const formEventsInMigrationFull01 = migrationFull01.table("form_events", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	formId: text("form_id").notNull(),
	session: text().notNull(),
	kind: text().notNull(),
	field: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_20a9f60cf6099e0c7bbab570").using("btree", table.at.asc().nullsLast()),
	index("i_43c853e67dc7e804b94b2eb2").using("btree", table.formId.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_67341b7f1f3fb9e112d108ea").using("btree", table.formId.asc().nullsLast(), table.session.asc().nullsLast(), table.id.asc().nullsLast()),
	foreignKey({
			columns: [table.formId],
			foreignColumns: [formsInMigrationFull01.id],
			name: "fk_0599d0f14e7e0a7d70e448b7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_72afba33a8f7fd0ea456e79d"
		}).onDelete("cascade"),
]);

export const formFilesInMigrationFull01 = migrationFull01.table("form_files", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	formId: text("form_id").notNull(),
	submissionId: text("submission_id").notNull(),
	field: text().notNull(),
	name: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a0e60be9125a0627cec83e19").using("btree", table.locationId.asc().nullsLast(), table.size.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b2c99dd90437215057b4a7fb"
		}).onDelete("cascade"),
]);

export const formSubmissionsInMigrationFull01 = migrationFull01.table("form_submissions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	formId: text("form_id").notNull(),
	contactId: text("contact_id"),
	data: text().default('{}').notNull(),
	meta: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_1b3d618568188aed1b0311b0").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_cb5a803effb5c376c4aeed82").using("btree", table.formId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_f3d60269bd62edd5ed2fd09a").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_8052914547cf7f92b0402323"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.formId],
			foreignColumns: [formsInMigrationFull01.id],
			name: "fk_ee84c3f3302bc89ef5d2aae6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fbff53c52ca6626d2358f539"
		}).onDelete("cascade"),
]);

export const githubCodexSettingsInMigrationFull01 = migrationFull01.table("github_codex_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	token: text(),
	defaultRepo: text("default_repo").default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_12cfbaf3b2415f79636ee7f4"
		}).onDelete("cascade"),
]);

export const funnelPagesInMigrationFull01 = migrationFull01.table("funnel_pages", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	blocks: text().default('[]').notNull(),
	seo: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	layout: text().default('{}').notNull(),
}, (table) => [
	uniqueIndex("i_957f5cdf276d7a0fc3890a0a").using("btree", table.funnelId.asc().nullsLast(), table.slug.asc().nullsLast()),
	index("i_ec22899f0a1114ae58cf8193").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_5135801f1addd8d293a590d8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_67f5272d43711de6b76a17f6"
		}).onDelete("cascade"),
]);

export const genmediaTemplatesInMigrationFull01 = migrationFull01.table("genmedia_templates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	capability: text().notNull(),
	config: text().notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_40581d502cdc6fec827e8516"
		}).onDelete("cascade"),
]);

export const genmediaFilesInMigrationFull01 = migrationFull01.table("genmedia_files", {
	file: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	jobId: text("job_id"),
	kind: text().notNull(),
	name: text().default('').notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_ebe06e8f9788d97c23dfc3f3").using("btree", table.jobId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9cb3a0d3e1e0030d297f08b1"
		}).onDelete("cascade"),
]);

export const giftCardsInMigrationFull01 = migrationFull01.table("gift_cards", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	code: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	initialCents: bigint("initial_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	balanceCents: bigint("balance_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	status: text().default('active').notNull(),
	expiresAt: text("expires_at"),
	contactId: text("contact_id"),
	recipientName: text("recipient_name").default('').notNull(),
	recipientEmail: text("recipient_email").default('').notNull(),
	message: text().default('').notNull(),
	source: text().default('manual').notNull(),
	orderId: text("order_id"),
	note: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_6e8318886f160c4da7aab00d").using("btree", table.contactId.asc().nullsLast()),
	index("i_88bfcb573b47df54c6b29604").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_970cc700a0a9fc6620a91bfc").using("btree", table.orderId.asc().nullsLast()),
	uniqueIndex("i_bf19903f84c7528abc3abc9e").using("btree", table.locationId.asc().nullsLast(), table.code.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_568fff9744261804baf9b417"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_42dff61549c67b9fa84134eb"
		}).onDelete("cascade"),
]);

export const googleLeadHooksInMigrationFull01 = migrationFull01.table("google_lead_hooks", {
	locationId: text("location_id").primaryKey().notNull(),
	keyHash: text("key_hash").notNull(),
	tags: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	lastLeadAt: text("last_lead_at"),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_808845f9a063851bb5a63908"
		}).onDelete("cascade"),
]);

export const giftCardHoldsInMigrationFull01 = migrationFull01.table("gift_card_holds", {
	ref: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	cardId: text("card_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	expiresAt: text("expires_at").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_5f56007eda5b10819376566f").using("btree", table.cardId.asc().nullsLast(), table.expiresAt.asc().nullsLast()),
	foreignKey({
			columns: [table.cardId],
			foreignColumns: [giftCardsInMigrationFull01.id],
			name: "fk_ab02bc1878ccec25fc2f596c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5cb8049f72d9f567d21cad81"
		}).onDelete("cascade"),
]);

export const giftCardLedgerInMigrationFull01 = migrationFull01.table("gift_card_ledger", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	cardId: text("card_id").notNull(),
	kind: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	refType: text("ref_type").default('').notNull(),
	refId: text("ref_id").default('').notNull(),
	note: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_83fc716c2b2404cb38149277").using("btree", table.cardId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_c7ae2bb0e0470884afae3e40").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.cardId],
			foreignColumns: [giftCardsInMigrationFull01.id],
			name: "fk_dec3994c8d1e2dfd8fde8301"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fd3ecf0529a501e4488ce761"
		}).onDelete("cascade"),
]);

export const genmediaJobsInMigrationFull01 = migrationFull01.table("genmedia_jobs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	connectionId: text("connection_id").default('').notNull(),
	provider: text().notNull(),
	model: text().default('').notNull(),
	capability: text().notNull(),
	input: text().notNull(),
	status: text().notNull(),
	providerState: text("provider_state").default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	progress: bigint({ mode: "number" }),
	results: text().default('[]').notNull(),
	resultText: text("result_text"),
	cost: text(),
	error: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	polls: bigint({ mode: "number" }).default(0).notNull(),
	nextRunAt: text("next_run_at"),
	leaseUntil: text("lease_until"),
	timeoutAt: text("timeout_at").notNull(),
	callbackHash: text("callback_hash"),
	webhookAt: text("webhook_at"),
	source: text().default('studio').notNull(),
	target: text(),
	targetResult: text("target_result").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	library: bigint({ mode: "number" }).default(0).notNull(),
	parentId: text("parent_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	finishedAt: text("finished_at"),
}, (table) => [
	index("i_738df7f7bbe41d2e19ebc0f7").using("btree", table.status.asc().nullsLast(), table.nextRunAt.asc().nullsLast()),
	index("i_9c22f4c4a701cf2441baa800").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_c2236c06bd45bb538cde0025").using("btree", table.callbackHash.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7a219b3be493ff68859807ff"
		}).onDelete("cascade"),
]);

export const googleReviewsInMigrationFull01 = migrationFull01.table("google_reviews", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	placeId: text("place_id").notNull(),
	reviewKey: text("review_key").notNull(),
	author: text().notNull(),
	authorUrl: text("author_url").default('').notNull(),
	authorPhoto: text("author_photo").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rating: bigint({ mode: "number" }).notNull(),
	text: text().default('').notNull(),
	language: text().default('').notNull(),
	publishedAt: text("published_at"),
	relativeTime: text("relative_time").default('').notNull(),
	link: text().default('').notNull(),
	contactId: text("contact_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	notified: bigint({ mode: "number" }).default(0).notNull(),
	firstSeenAt: text("first_seen_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	replyText: text("reply_text").default('').notNull(),
	replyAt: text("reply_at"),
	replyDraft: text("reply_draft").default('').notNull(),
	replyDraftAt: text("reply_draft_at"),
	replyDraftSource: text("reply_draft_source").default('').notNull(),
}, (table) => [
	index("i_4f3aea26b77ffe4eebf9591e").using("btree", table.locationId.asc().nullsLast(), table.publishedAt.asc().nullsLast()),
	uniqueIndex("i_dbea5aa124abc1dc65027a2b").using("btree", table.locationId.asc().nullsLast(), table.reviewKey.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_1ac53c1a67b74700db4e6b83"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e21b950bbe8a36eeb5de522f"
		}).onDelete("cascade"),
]);

export const helpdeskSettingsInMigrationFull01 = migrationFull01.table("helpdesk_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	state: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d39b20a78f9604fcbeaaff6c"
		}).onDelete("cascade"),
]);

export const googlePostsInMigrationFull01 = migrationFull01.table("google_posts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	gbpName: text("gbp_name").default('').notNull(),
	summary: text().notNull(),
	imageUrl: text("image_url").default('').notNull(),
	ctaType: text("cta_type").default('').notNull(),
	ctaUrl: text("cta_url").default('').notNull(),
	state: text().default('').notNull(),
	searchUrl: text("search_url").default('').notNull(),
	source: text().default('').notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_acfbc202b8a724e903e61fc5").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3533d7da72eadaa5d9c736a1"
		}).onDelete("cascade"),
]);

export const hrAbsencesInMigrationFull01 = migrationFull01.table("hr_absences", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	employeeId: text("employee_id").notNull(),
	type: text().notNull(),
	label: text().default('').notNull(),
	startDate: text("start_date").notNull(),
	endDate: text("end_date").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	halfStart: bigint("half_start", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	halfEnd: bigint("half_end", { mode: "number" }).default(0).notNull(),
	days: doublePrecision().default(0).notNull(),
	status: text().default('requested').notNull(),
	reason: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	certificate: bigint({ mode: "number" }).default(0).notNull(),
	requestedBy: text("requested_by"),
	decidedBy: text("decided_by"),
	decidedAt: text("decided_at"),
	decisionNote: text("decision_note").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_644874205a63d7928134d42b").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.startDate.asc().nullsLast()),
	index("i_f33eb91e5d49f6d409af149b").using("btree", table.employeeId.asc().nullsLast(), table.startDate.asc().nullsLast()),
	foreignKey({
			columns: [table.employeeId],
			foreignColumns: [hrEmployeesInMigrationFull01.id],
			name: "fk_941e9935fba5933a8149ca0b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6644f90e40345c473d886fd6"
		}).onDelete("cascade"),
]);

export const healthSyncInMigrationFull01 = migrationFull01.table("health_sync", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
});

export const healthScoresInMigrationFull01 = migrationFull01.table("health_scores", {
	contactId: text("contact_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	score: bigint({ mode: "number" }).notNull(),
	band: text().notNull(),
	signals: text().default('{}').notNull(),
	inputs: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	previousScore: bigint("previous_score", { mode: "number" }),
	computedAt: text("computed_at").notNull(),
}, (table) => [
	index("i_4adcb6d292126354c20a852b").using("btree", table.locationId.asc().nullsLast(), table.band.asc().nullsLast()),
	index("i_ce88362656c429d239d4ed14").using("btree", table.computedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0071cb8a990ebadcde6ea446"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_ab9a52e305061c497dbeaf97"
		}).onDelete("cascade"),
]);

export const helpdeskTeamsInMigrationFull01 = migrationFull01.table("helpdesk_teams", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	members: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	roundRobin: bigint("round_robin", { mode: "number" }).default(1).notNull(),
	lastUserId: text("last_user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_61806607a8a887da170dacb3"
		}).onDelete("cascade"),
]);

export const helpdeskViewsInMigrationFull01 = migrationFull01.table("helpdesk_views", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	name: text().notNull(),
	filters: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_05ed2bec6dce03e0032888b4"
		}).onDelete("cascade"),
]);

export const helpdeskCannedInMigrationFull01 = migrationFull01.table("helpdesk_canned", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	shortcut: text().default('').notNull(),
	subject: text().default('').notNull(),
	body: text().notNull(),
	category: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1d80f0ae0e10ab53a8224650"
		}).onDelete("cascade"),
]);

export const hrChecklistsInMigrationFull01 = migrationFull01.table("hr_checklists", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	employeeId: text("employee_id").notNull(),
	templateId: text("template_id"),
	kind: text().notNull(),
	name: text().notNull(),
	items: text().default('[]').notNull(),
	status: text().default('open').notNull(),
	createdAt: text("created_at").notNull(),
	completedAt: text("completed_at"),
}, (table) => [
	index("i_6702317abcf26c13a0adc0d0").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_97e5a8537e4d5c758ef4d791").using("btree", table.employeeId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.employeeId],
			foreignColumns: [hrEmployeesInMigrationFull01.id],
			name: "fk_adb61eae642455db74c5b72b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_50072d45895e2ce2f82669f1"
		}).onDelete("cascade"),
]);

export const igcRulesInMigrationFull01 = migrationFull01.table("igc_rules", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().default('').notNull(),
	kind: text().default('comment').notNull(),
	platform: text().default('instagram').notNull(),
	scope: text().default('all').notNull(),
	mediaId: text("media_id").default('').notNull(),
	mediaLabel: text("media_label").default('').notNull(),
	keywords: text().default('[]').notNull(),
	matchMode: text("match_mode").default('contains').notNull(),
	publicReplies: text("public_replies").default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	replyIndex: bigint("reply_index", { mode: "number" }).default(0).notNull(),
	dmText: text("dm_text").default('').notNull(),
	linkUrl: text("link_url").default('').notNull(),
	linkLabel: text("link_label").default('').notNull(),
	buttons: text().default('[]').notNull(),
	tags: text().default('[]').notNull(),
	workflowId: text("workflow_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxPerHour: bigint("max_per_hour", { mode: "number" }).default(60).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	oncePerPerson: bigint("once_per_person", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priority: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_35cd33309f726a9dcb18c504").using("btree", table.locationId.asc().nullsLast(), table.enabled.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4cb0a494789ec2ff611a676e"
		}).onDelete("cascade"),
]);

export const hrDocumentsInMigrationFull01 = migrationFull01.table("hr_documents", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	employeeId: text("employee_id").notNull(),
	name: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	sha256: text().notNull(),
	category: text().default('sonstiges').notNull(),
	visibility: text().default('hr').notNull(),
	uploadedBy: text("uploaded_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_98c699de184f45a9522a4554").using("btree", table.employeeId.asc().nullsLast()),
	foreignKey({
			columns: [table.employeeId],
			foreignColumns: [hrEmployeesInMigrationFull01.id],
			name: "fk_fbba672ea8666893f1294fb4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_102939b1240a05204e4e757b"
		}).onDelete("cascade"),
]);

export const hrChecklistTemplatesInMigrationFull01 = migrationFull01.table("hr_checklist_templates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	name: text().notNull(),
	items: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_d69ba3869dfb50a1e199b44b").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1be493aee427c5f42b417bac"
		}).onDelete("cascade"),
]);

export const hrEmployeesInMigrationFull01 = migrationFull01.table("hr_employees", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	contactId: text("contact_id"),
	number: text().default('').notNull(),
	firstName: text("first_name").default('').notNull(),
	lastName: text("last_name").notNull(),
	email: text().default('').notNull(),
	phone: text().default('').notNull(),
	position: text().default('').notNull(),
	department: text().default('').notNull(),
	managerUserId: text("manager_user_id"),
	employmentType: text("employment_type").default('full').notNull(),
	startDate: text("start_date"),
	endDate: text("end_date"),
	probationEnd: text("probation_end"),
	noticePeriod: text("notice_period").default('').notNull(),
	weeklyHours: doublePrecision("weekly_hours").default(40).notNull(),
	workDays: text("work_days").default('[1,2,3,4,5]').notNull(),
	vacationDays: doublePrecision("vacation_days").default(30).notNull(),
	state: text().default('').notNull(),
	status: text().default('active').notNull(),
	notes: text().default('').notNull(),
	sensitive: text(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("hr_employees_user").using("btree", table.locationId.asc().nullsFirst(), table.userId.asc().nullsFirst()).where(sql`(NOT (user_id IS NULL))`),
	index("i_696f940e3e87da260f3715c7").using("btree", table.contactId.asc().nullsLast()),
	index("i_dffd378744ab429f1272de15").using("btree", table.locationId.asc().nullsLast(), table.managerUserId.asc().nullsLast()),
	index("i_e346c33babf9a612d2e2e5a4").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_faf49f2b4db370d4cee96498"
		}).onDelete("cascade"),
]);

export const hubspotJobsInMigrationFull01 = migrationFull01.table("hubspot_jobs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	status: text().notNull(),
	parts: text().default('[]').notNull(),
	progress: text().default('{}').notNull(),
	result: text(),
	log: text().default('[]').notNull(),
	error: text(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	finishedAt: text("finished_at"),
}, (table) => [
	index("i_f0eedd3ae25e8d74538b5466").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a06ab802be80de73a4a6adf7"
		}).onDelete("cascade"),
]);

export const hrSettingsInMigrationFull01 = migrationFull01.table("hr_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f3e284988baa762f59eb1d9d"
		}).onDelete("cascade"),
]);

export const igcEventsInMigrationFull01 = migrationFull01.table("igc_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ruleId: text("rule_id"),
	platform: text().notNull(),
	kind: text().default('comment').notNull(),
	commentId: text("comment_id").notNull(),
	mediaId: text("media_id").default('').notNull(),
	fromId: text("from_id").default('').notNull(),
	fromName: text("from_name").default('').notNull(),
	fromUsername: text("from_username").default('').notNull(),
	text: text().default('').notNull(),
	keyword: text().default('').notNull(),
	status: text().default('queued').notNull(),
	publicStatus: text("public_status").default('').notNull(),
	dmStatus: text("dm_status").default('').notNull(),
	contactId: text("contact_id"),
	error: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	doneAt: text("done_at"),
}, (table) => [
	index("i_55ea603ceab06af896cf1571").using("btree", table.ruleId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_8dc38eca9dba92a709decc33").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_9fe3520c4bbe17ec07963ac2").using("btree", table.locationId.asc().nullsLast(), table.commentId.asc().nullsLast()),
	index("i_c527f7edb4c889d938982660").using("btree", table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_f34ae70d903180d38dc9c5ae"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.ruleId],
			foreignColumns: [igcRulesInMigrationFull01.id],
			name: "fk_bf40bf63c4ad33a214e3a0c4"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2ec2d2fd79e82f2cf1f6bab1"
		}).onDelete("cascade"),
]);

export const invArticlesInMigrationFull01 = migrationFull01.table("inv_articles", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	sku: text().notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	ean: text().default('').notNull(),
	unit: text().default('Stk').notNull(),
	productId: text("product_id"),
	parentId: text("parent_id"),
	variant: text().default('').notNull(),
	minStock: doublePrecision("min_stock").default(0).notNull(),
	reorderQty: doublePrecision("reorder_qty").default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	avgCostCents: bigint("avg_cost_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lastCostCents: bigint("last_cost_cents", { mode: "number" }).default(0).notNull(),
	supplierContactId: text("supplier_contact_id"),
	supplierName: text("supplier_name").default('').notNull(),
	supplierSku: text("supplier_sku").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	track: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autoIssue: bigint("auto_issue", { mode: "number" }).default(1).notNull(),
	defaultPlaceId: text("default_place_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lowNotified: bigint("low_notified", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_4af1fd2677e25c227e378b1b").using("btree", table.locationId.asc().nullsLast(), table.productId.asc().nullsLast()),
	index("i_90ec87251d08052f5fbe4838").using("btree", table.supplierContactId.asc().nullsLast()),
	uniqueIndex("i_97a0bebd79198047dbfd2ee2").using("btree", table.locationId.asc().nullsLast(), table.sku.asc().nullsLast()),
	index("i_a36fda6fde8104bb944eb6ae").using("btree", table.locationId.asc().nullsLast(), table.ean.asc().nullsLast()),
	index("i_f5dabcdc779fe19d2f52cda2").using("btree", table.parentId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_18dc2968d7ac3253f74d8a70"
		}).onDelete("cascade"),
]);

export const inboundWebhookCapturesInMigrationFull01 = migrationFull01.table("inbound_webhook_captures", {
	id: text().primaryKey().notNull(),
	workflowId: text("workflow_id").notNull(),
	payload: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	signed: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_4a4eafffb4398b2cf3c1bb52").using("btree", table.workflowId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_c4155fd111f0bc91ac9faf6e"
		}).onDelete("cascade"),
]);

export const inboxResponseLogInMigrationFull01 = migrationFull01.table("inbox_response_log", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	contactId: text("contact_id"),
	kind: text().notNull(),
	inboundAt: text("inbound_at").notNull(),
	respondedAt: text("responded_at").notNull(),
	responderId: text("responder_id"),
	assigneeId: text("assignee_id"),
	dueAt: text("due_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	breached: bigint({ mode: "number" }).default(0).notNull(),
	businessMin: doublePrecision("business_min"),
	outcome: text().default('replied').notNull(),
}, (table) => [
	index("i_8f68fc18be864d679d1279a1").using("btree", table.respondedAt.asc().nullsLast()),
	index("i_bc92530bd09324fa941eda9a").using("btree", table.locationId.asc().nullsLast(), table.respondedAt.asc().nullsLast()),
	index("inbox_response_open").using("btree", table.businessMin.asc().nullsFirst()).where(sql`(business_min IS NULL)`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_756d11fcbbf05a72ff66325e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.conversationId],
			foreignColumns: [conversationsInMigrationFull01.id],
			name: "fk_3334d9a230f2318bdb7099d7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1bd6f322831087f9e91e4e25"
		}).onDelete("cascade"),
]);

export const inboundWebhooksInMigrationFull01 = migrationFull01.table("inbound_webhooks", {
	workflowId: text("workflow_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	token: text().notNull(),
	secretSealed: text("secret_sealed"),
	secretHint: text("secret_hint"),
	mapping: text().default('[]').notNull(),
	tags: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	capture: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rateLimit: bigint("rate_limit", { mode: "number" }).default(60).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hits: bigint({ mode: "number" }).default(0).notNull(),
	lastAt: text("last_at"),
	lastStatus: text("last_status"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_e35ef520e5501779aff68a71").using("btree", table.token.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b331497c520616fc9bcf0306"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_7107edb565273f422247b650"
		}).onDelete("cascade"),
]);

export const inboxTimelineInMigrationFull01 = migrationFull01.table("inbox_timeline", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	contactId: text("contact_id"),
	type: text().notNull(),
	userId: text("user_id"),
	authorName: text("author_name").default('').notNull(),
	body: text().default('').notNull(),
	mentions: text().default('[]').notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	editedAt: text("edited_at"),
}, (table) => [
	index("i_070ac45012b7afa34958481f").using("btree", table.conversationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a77cff1002c69eb282dce60b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.conversationId],
			foreignColumns: [conversationsInMigrationFull01.id],
			name: "fk_3510f658d0c241470ef231b5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1403b5574ef1bd7efbe64532"
		}).onDelete("cascade"),
]);

export const invCountsInMigrationFull01 = migrationFull01.table("inv_counts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	placeId: text("place_id"),
	status: text().default('open').notNull(),
	note: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	closedAt: text("closed_at"),
}, (table) => [
	index("i_b9877d633d914f4ba4085b80").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f9b909573c0b82a0b4881879"
		}).onDelete("cascade"),
]);

export const invCountLinesInMigrationFull01 = migrationFull01.table("inv_count_lines", {
	id: text().primaryKey().notNull(),
	countId: text("count_id").notNull(),
	locationId: text("location_id").notNull(),
	articleId: text("article_id").notNull(),
	placeId: text("place_id").notNull(),
	expected: doublePrecision().default(0).notNull(),
	counted: doublePrecision(),
}, (table) => [
	uniqueIndex("i_be94a58a34b04da8ee0314d7").using("btree", table.countId.asc().nullsLast(), table.articleId.asc().nullsLast(), table.placeId.asc().nullsLast()),
	foreignKey({
			columns: [table.articleId],
			foreignColumns: [invArticlesInMigrationFull01.id],
			name: "fk_e44330075ff45f50c06e87ad"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.countId],
			foreignColumns: [invCountsInMigrationFull01.id],
			name: "fk_ddbfa8a2e4b92a1575460693"
		}).onDelete("cascade"),
]);

export const invOrdersInMigrationFull01 = migrationFull01.table("inv_orders", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	number: text().notNull(),
	contactId: text("contact_id"),
	supplierName: text("supplier_name").default('').notNull(),
	status: text().default('draft').notNull(),
	expectedAt: text("expected_at"),
	notes: text().default('').notNull(),
	orderedAt: text("ordered_at"),
	receivedAt: text("received_at"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_2a708311a8c97f090fbf34d3").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_42a2848a952b96f02e6c1a14").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	index("i_b9d9913b04672bb6180b2705").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e18caa45a255a8e6f75ab5cb"
		}).onDelete("cascade"),
]);

export const invOrderLinesInMigrationFull01 = migrationFull01.table("inv_order_lines", {
	id: text().primaryKey().notNull(),
	orderId: text("order_id").notNull(),
	locationId: text("location_id").notNull(),
	articleId: text("article_id").notNull(),
	qty: doublePrecision().notNull(),
	received: doublePrecision().default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	unitCostCents: bigint("unit_cost_cents", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_21ee6b3ddf79e02c250208e2").using("btree", table.orderId.asc().nullsLast()),
	foreignKey({
			columns: [table.articleId],
			foreignColumns: [invArticlesInMigrationFull01.id],
			name: "fk_4ff1d1f5a7eaff7072ebab5f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [invOrdersInMigrationFull01.id],
			name: "fk_ce0a3c64abbbfd187706cede"
		}).onDelete("cascade"),
]);

export const invPlacesInMigrationFull01 = migrationFull01.table("inv_places", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	code: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isDefault: bigint("is_default", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_8c0ecef19e2c5f521def52a5").using("btree", table.locationId.asc().nullsLast(), table.name.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_079b2398a7c0e2627602df38"
		}).onDelete("cascade"),
]);

export const invMovementsInMigrationFull01 = migrationFull01.table("inv_movements", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	articleId: text("article_id").notNull(),
	placeId: text("place_id").notNull(),
	type: text().notNull(),
	qty: doublePrecision().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	unitCostCents: bigint("unit_cost_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	valueCents: bigint("value_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	avgAfterCents: bigint("avg_after_cents", { mode: "number" }).default(0).notNull(),
	refType: text("ref_type").default('').notNull(),
	refId: text("ref_id").default('').notNull(),
	transferId: text("transfer_id").default('').notNull(),
	note: text().default('').notNull(),
	balance: doublePrecision().default(0).notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_3057b23feb70fc203dd14921").using("btree", table.locationId.asc().nullsLast(), table.articleId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_76919efb43bac564e9d762f8").using("btree", table.locationId.asc().nullsLast(), table.refType.asc().nullsLast(), table.refId.asc().nullsLast()),
	index("i_eae6aeb95d434b5f1b390530").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.articleId],
			foreignColumns: [invArticlesInMigrationFull01.id],
			name: "fk_e5de32290cd93850a8aa35a8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1cbbcfad01bb64c2379a6944"
		}).onDelete("cascade"),
]);

export const invoiceDocumentsInMigrationFull01 = migrationFull01.table("invoice_documents", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id").notNull(),
	kind: text().notNull(),
	documentId: text("document_id").notNull(),
	sha256: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	retentionUntil: text("retention_until").notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_acedc3a4c3a38b1917b0896d").using("btree", table.invoiceId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_9cb91cf157332cfbefcdd67f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6c32ada3b02d70eaf85a9ff0"
		}).onDelete("cascade"),
]);

export const invoicePaymentsInMigrationFull01 = migrationFull01.table("invoice_payments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	paidAt: text("paid_at").notNull(),
	method: text().default('').notNull(),
	note: text().default('').notNull(),
	kind: text().default('payment').notNull(),
	reversesId: text("reverses_id"),
	source: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_cb66bf52d5b5b07d8cbcc5a0").using("btree", table.invoiceId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_363f42cbfd735d8dcc54d531"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9e7c6985ea36c9b075cfb919"
		}).onDelete("cascade"),
]);

export const invoiceLinksInMigrationFull01 = migrationFull01.table("invoice_links", {
	invoiceId: text("invoice_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	provider: text().notNull(),
	externalId: text("external_id").default('').notNull(),
	number: text().default('').notNull(),
	status: text().default('').notNull(),
	url: text().default('').notNull(),
	syncedAt: text("synced_at").notNull(),
}, (table) => [
	index("i_0f2f6139d118958f52b93543").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_ddb7762ee459ce1e2b9fdfd7"
		}).onDelete("cascade"),
]);

export const invSettingsInMigrationFull01 = migrationFull01.table("inv_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ac3271a943be153c3c8d34d1"
		}).onDelete("cascade"),
]);

export const invoiceAuditInMigrationFull01 = migrationFull01.table("invoice_audit", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id"),
	at: text().notNull(),
	actor: text().default('System').notNull(),
	userId: text("user_id"),
	action: text().notNull(),
	detail: text().default('').notNull(),
}, (table) => [
	index("i_4b79d97551e960782cee7693").using("btree", table.invoiceId.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_9fb5ea06cc123936aac5c41a").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c813f15f53f111080c718be1"
		}).onDelete("cascade"),
]);

export const ivrFlowsInMigrationFull01 = migrationFull01.table("ivr_flows", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	flow: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_18e896f4b175428667cb357a").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2dd85abdad68a478086ad9ca"
		}).onDelete("cascade"),
]);

export const leadScoreModelsInMigrationFull01 = migrationFull01.table("lead_score_models", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isPrimary: bigint("is_primary", { mode: "number" }).default(0).notNull(),
	rules: text().default('[]').notNull(),
	thresholds: text().default('[]').notNull(),
	decay: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxScore: bigint("max_score", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dirty: bigint({ mode: "number" }).default(0).notNull(),
	calculatedAt: text("calculated_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5c03d9b48fb6b2c5e6ad8f37"
		}).onDelete("cascade"),
]);

export const kbFeedbackInMigrationFull01 = migrationFull01.table("kb_feedback", {
	id: text().primaryKey().notNull(),
	articleId: text("article_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	helpful: bigint({ mode: "number" }).notNull(),
	voter: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_76e703edcd16e18c93967e44").using("btree", table.articleId.asc().nullsLast(), table.voter.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.articleId],
			foreignColumns: [kbArticlesInMigrationFull01.id],
			name: "fk_a10664b11ecaea2545ec1f1e"
		}).onDelete("cascade"),
]);

export const kbArticlesInMigrationFull01 = migrationFull01.table("kb_articles", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	categoryId: text("category_id"),
	title: text().notNull(),
	slug: text().notNull(),
	body: text().default('').notNull(),
	excerpt: text().default('').notNull(),
	status: text().default('draft').notNull(),
	tags: text().default('[]').notNull(),
	seo: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	helpfulYes: bigint("helpful_yes", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	helpfulNo: bigint("helpful_no", { mode: "number" }).default(0).notNull(),
	authorId: text("author_id"),
	publishedAt: text("published_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_4e1ab9fe3021626938270726").using("btree", table.locationId.asc().nullsLast(), table.slug.asc().nullsLast()),
	index("i_88daba02e74a9ade26005328").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast(), table.id.asc().nullsLast()),
	index("i_c197cc58f620b77f4cb9c74c").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.categoryId],
			foreignColumns: [kbCategoriesInMigrationFull01.id],
			name: "fk_afaa11177046517098ffdeeb"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f045dc7d767fa1956984c2b9"
		}).onDelete("cascade"),
]);

export const kbCategoriesInMigrationFull01 = migrationFull01.table("kb_categories", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_df02575934a1ec9146cccc39").using("btree", table.locationId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6323e07e6fb41d2ef13ccf85"
		}).onDelete("cascade"),
]);

export const leadScoreStateInMigrationFull01 = migrationFull01.table("lead_score_state", {
	key: text().primaryKey().notNull(),
	value: text().notNull(),
});

export const leadScoreHistoryInMigrationFull01 = migrationFull01.table("lead_score_history", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	modelId: text("model_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	score: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	previous: bigint({ mode: "number" }),
	label: text().default('').notNull(),
	reason: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a372295874245208e26ab6d6").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a149c77bb1a967c0d480a3c0"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.modelId],
			foreignColumns: [leadScoreModelsInMigrationFull01.id],
			name: "fk_237f0e05e73465de5f44d9c4"
		}).onDelete("cascade"),
]);

export const invoicesInMigrationFull01 = migrationFull01.table("invoices", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().default('invoice').notNull(),
	number: text().notNull(),
	contactId: text("contact_id"),
	title: text().default('').notNull(),
	items: text().default('[]').notNull(),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	subtotalCents: bigint("subtotal_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taxCents: bigint("tax_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalCents: bigint("total_cents", { mode: "number" }).default(0).notNull(),
	status: text().default('draft').notNull(),
	notes: text().default('').notNull(),
	paymentLink: text("payment_link"),
	publicToken: text("public_token").notNull(),
	issuedAt: text("issued_at").notNull(),
	dueAt: text("due_at"),
	sentAt: text("sent_at"),
	paidAt: text("paid_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	recurring: text(),
	parentId: text("parent_id"),
	finalisedAt: text("finalised_at"),
	finalisedBy: text("finalised_by"),
	docHash: text("doc_hash"),
	snapshot: text(),
	taxMode: text("tax_mode").default('standard').notNull(),
	taxNote: text("tax_note").default('').notNull(),
	supplyFrom: text("supply_from"),
	supplyTo: text("supply_to"),
	buyerVatId: text("buyer_vat_id").default('').notNull(),
	leitwegId: text("leitweg_id").default('').notNull(),
	buyerRef: text("buyer_ref").default('').notNull(),
	skontoPercent: doublePrecision("skonto_percent"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skontoDays: bigint("skonto_days", { mode: "number" }),
	invType: text("inv_type").default('standard').notNull(),
	creditType: text("credit_type").default('').notNull(),
	refId: text("ref_id"),
	deductIds: text("deduct_ids").default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	deductedCents: bigint("deducted_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	paidCents: bigint("paid_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	creditedCents: bigint("credited_cents", { mode: "number" }).default(0).notNull(),
	cancelledAt: text("cancelled_at"),
	stornoId: text("storno_id"),
	calc: text().default('line').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	issuedAuto: bigint("issued_auto", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_04fe23da45d3459617f2838b").using("btree", table.status.asc().nullsLast(), table.dueAt.asc().nullsLast()),
	index("i_06830935a9e67a66fcbffc84").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_236a1c9039b2bd940fd48804").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	uniqueIndex("i_30d278573921314f3c72629e").using("btree", table.publicToken.asc().nullsLast()),
	index("i_7244a0448b4a9796f6ab9255").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.paidAt.asc().nullsLast()),
	index("i_a758846ceb8d1005999bb1f6").using("btree", table.refId.asc().nullsLast()),
	index("i_ba05c880d27003e79558e457").using("btree", table.parentId.asc().nullsLast()),
	index("invoices_unadopted").using("btree", table.locationId.asc().nullsFirst()).where(sql`((finalised_at IS NULL) AND (status <> 'draft'::text) AND (kind <> 'estimate'::text))`),
	index("invoices_unhashed").using("btree", table.locationId.asc().nullsFirst()).where(sql`((NOT (finalised_at IS NULL)) AND (doc_hash IS NULL))`),
	index("ix_invoices_recurring").using("btree", table.locationId.asc().nullsFirst()).where(sql`(NOT (recurring IS NULL))`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_8cac3945f95e7ce6b47b582e"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_98c5bd407973c17abbf3010e"
		}).onDelete("cascade"),
]);

export const loginInvitesInMigrationFull01 = migrationFull01.table("login_invites", {
	email: text().primaryKey().notNull(),
	locations: text().default('[]').notNull(),
	permissions: text(),
	invitedBy: text("invited_by"),
	expiresAt: text("expires_at").notNull(),
	createdAt: text("created_at").notNull(),
});

export const loyaltyLedgerInMigrationFull01 = migrationFull01.table("loyalty_ledger", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	points: bigint({ mode: "number" }).notNull(),
	reason: text().default('').notNull(),
	source: text().notNull(),
	ref: text(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_87dc68e7163eee8571cac103").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("loyalty_ledger_ref").using("btree", table.locationId.asc().nullsFirst(), table.source.asc().nullsFirst(), table.ref.asc().nullsFirst()).where(sql`(NOT (ref IS NULL))`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_86a40ec67e7eb5533423792b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fa2e23c39529775121134856"
		}).onDelete("cascade"),
]);

export const magicLinksInMigrationFull01 = migrationFull01.table("magic_links", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	email: text().notNull(),
	userId: text("user_id"),
	kind: text().default('login').notNull(),
	origin: text().notNull(),
	next: text().default('/app').notNull(),
	ip: text().default('').notNull(),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_90d9c47ac1430eb680313daf").using("btree", table.email.asc().nullsLast(), table.createdAt.asc().nullsLast()),
]);

export const mailAccountsInMigrationFull01 = migrationFull01.table("mail_accounts", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	host: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	port: bigint({ mode: "number" }).default(993).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	secure: bigint({ mode: "number" }).default(1).notNull(),
	username: text().notNull(),
	password: text().notNull(),
	ownAddress: text("own_address").default('').notNull(),
	defaultLocationId: text("default_location_id"),
	rules: text().default('[]').notNull(),
	state: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	lastSyncAt: text("last_sync_at"),
	lastError: text("last_error"),
	lastResult: text("last_result"),
	createdAt: text("created_at").notNull(),
});

export const loyaltySettingsInMigrationFull01 = migrationFull01.table("loyalty_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_bf7a9df134d72dc1890ae9f1"
		}).onDelete("cascade"),
]);

export const mailboxOutboxInMigrationFull01 = migrationFull01.table("mailbox_outbox", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	mailboxId: text("mailbox_id").notNull(),
	op: text().notNull(),
	ref: text().notNull(),
	args: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAttemptAt: text("next_attempt_at"),
	lastError: text("last_error"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_2e702c2f48ae625f6fc8d094").using("btree", table.mailboxId.asc().nullsLast(), table.ref.asc().nullsLast()),
	foreignKey({
			columns: [table.mailboxId],
			foreignColumns: [mailboxesInMigrationFull01.id],
			name: "fk_4adeccc4434d882cfd8dce43"
		}).onDelete("cascade"),
]);

export const mailboxScheduledInMigrationFull01 = migrationFull01.table("mailbox_scheduled", {
	id: text().primaryKey().notNull(),
	mailboxId: text("mailbox_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	sendAt: text("send_at").notNull(),
	input: text().notNull(),
	status: text().default('pending').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	error: text(),
	messageId: text("message_id"),
	createdAt: text("created_at").notNull(),
	sentAt: text("sent_at"),
}, (table) => [
	index("i_2bca680dd1fd8a9443a77a1f").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_6fe4756ead6907c36078594d").using("btree", table.status.asc().nullsLast(), table.sendAt.asc().nullsLast()),
	foreignKey({
			columns: [table.mailboxId],
			foreignColumns: [mailboxesInMigrationFull01.id],
			name: "fk_3d0d208c89ab6923815b7683"
		}).onDelete("cascade"),
]);

export const mailboxPendingInMigrationFull01 = migrationFull01.table("mailbox_pending", {
	nonce: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	scope: text().notNull(),
	locationId: text("location_id"),
	access: text().notNull(),
	sharedAddress: text("shared_address").default('').notNull(),
	name: text().default('').notNull(),
	mailboxId: text("mailbox_id"),
	scopes: text().notNull(),
	expiresAt: text("expires_at").notNull(),
});

export const mailDomainsInMigrationFull01 = migrationFull01.table("mail_domains", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	domain: text().notNull(),
	provider: text().default('').notNull(),
	selector: text().default('').notNull(),
	status: text().default('new').notNull(),
	result: text(),
	checkedAt: text("checked_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_487f62d496c37c36e69f1105").using("btree", table.locationId.asc().nullsLast(), table.domain.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_993cd687853c033e86b8c6ba"
		}).onDelete("cascade"),
]);

export const mailboxesInMigrationFull01 = migrationFull01.table("mailboxes", {
	id: text().primaryKey().notNull(),
	connectionId: text("connection_id").notNull(),
	provider: text().notNull(),
	scope: text().notNull(),
	locationId: text("location_id"),
	ownerUserId: text("owner_user_id"),
	name: text().notNull(),
	address: text().notNull(),
	sharedAddress: text("shared_address").default('').notNull(),
	access: text().default('full').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	windowDays: bigint("window_days", { mode: "number" }).default(90).notNull(),
	folders: text().default('[]').notNull(),
	rules: text().default('[]').notNull(),
	defaultLocationId: text("default_location_id"),
	contactPolicy: text("contact_policy").default('all').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skipPromotions: bigint("skip_promotions", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	triggerWorkflows: bigint("trigger_workflows", { mode: "number" }).default(1).notNull(),
	signature: text().default('').notNull(),
	state: text().default('{}').notNull(),
	push: text().default('{}').notNull(),
	status: text().default('new').notNull(),
	lastSyncAt: text("last_sync_at"),
	lastError: text("last_error"),
	lastResult: text("last_result"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	syncDue: bigint("sync_due", { mode: "number" }).default(1).notNull(),
	nextSyncAt: text("next_sync_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	trackEngagement: bigint("track_engagement", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_00027c7dd4508365fd94b2e6").using("btree", table.provider.asc().nullsLast(), table.address.asc().nullsLast()),
	index("i_39258449e586571ca10f22c1").using("btree", table.locationId.asc().nullsLast()),
	index("i_4d8e0414c77d5da6afeab495").using("btree", table.ownerUserId.asc().nullsLast()),
	index("i_723c34a28e1f0893a5ac58e0").using("btree", table.enabled.asc().nullsLast(), table.syncDue.asc().nullsLast(), table.nextSyncAt.asc().nullsLast()),
	foreignKey({
			columns: [table.ownerUserId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_1a61097e7ce1d4fb9030f603"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c15d4f0f071f916793457215"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [oauthConnectionsInMigrationFull01.id],
			name: "fk_2a0763a3e5a12cc438a9f0b4"
		}).onDelete("cascade"),
]);

export const mcpOauthGrantsInMigrationFull01 = migrationFull01.table("mcp_oauth_grants", {
	id: text().primaryKey().notNull(),
	clientId: text("client_id").notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id"),
	access: text().default('write').notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
	revokedAt: text("revoked_at"),
}, (table) => [
	index("i_aeb7217f3a9627b476bde91d").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1c1d1a397417fbad4abcae21"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_ad8c7154d73ebfefc71fdadb"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.clientId],
			foreignColumns: [mcpOauthClientsInMigrationFull01.id],
			name: "fk_523b789e5e85f6ca21877d5e"
		}).onDelete("cascade"),
]);

export const mcpOauthTokensInMigrationFull01 = migrationFull01.table("mcp_oauth_tokens", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	grantId: text("grant_id").notNull(),
	kind: text().notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
}, (table) => [
	index("i_43dcdabfec7df3602965c808").using("btree", table.grantId.asc().nullsLast()),
	foreignKey({
			columns: [table.grantId],
			foreignColumns: [mcpOauthGrantsInMigrationFull01.id],
			name: "fk_b5a8b7f25567df899aafa980"
		}).onDelete("cascade"),
]);

export const mcpOauthCodesInMigrationFull01 = migrationFull01.table("mcp_oauth_codes", {
	codeHash: text("code_hash").primaryKey().notNull(),
	grantId: text("grant_id").notNull(),
	clientId: text("client_id").notNull(),
	redirectUri: text("redirect_uri").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	redirectGiven: bigint("redirect_given", { mode: "number" }).default(1).notNull(),
	codeChallenge: text("code_challenge").notNull(),
	resource: text(),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
}, (table) => [
	foreignKey({
			columns: [table.grantId],
			foreignColumns: [mcpOauthGrantsInMigrationFull01.id],
			name: "fk_6dbc6e750d1fc3d03884759e"
		}).onDelete("cascade"),
]);

export const mcpUploadsInMigrationFull01 = migrationFull01.table("mcp_uploads", {
	id: text().primaryKey().notNull(),
	principal: text().notNull(),
	tool: text().notNull(),
	digest: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	used: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	index("i_668fe35ba56c0fdda193d27f").using("btree", table.expiresAt.asc().nullsLast()),
]);

export const mcpServersInMigrationFull01 = migrationFull01.table("mcp_servers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id"),
	name: text().notNull(),
	slug: text().notNull(),
	preset: text().default('').notNull(),
	url: text().notNull(),
	urlHint: text("url_hint").default('').notNull(),
	transport: text().default('auto').notNull(),
	auth: text().default('none').notNull(),
	headerName: text("header_name").default('Authorization').notNull(),
	secret: text(),
	secretHint: text("secret_hint").default('').notNull(),
	oauth: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allowPrivate: bigint("allow_private", { mode: "number" }).default(0).notNull(),
	share: text().default('["*"]').notNull(),
	tools: text().default('[]').notNull(),
	toolsAt: text("tools_at"),
	enabledTools: text("enabled_tools").default('[]').notNull(),
	toolsChanged: text("tools_changed").default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	exposeMcp: bigint("expose_mcp", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	exposeAgent: bigint("expose_agent", { mode: "number" }).default(1).notNull(),
	status: text().default('new').notNull(),
	lastError: text("last_error").default('').notNull(),
	serverInfo: text("server_info").default('{}').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_cc840b264c9c54936676bc55").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_24cf3d4bb73a11566039d9a2"
		}).onDelete("cascade"),
]);

export const mcpServerTokensInMigrationFull01 = migrationFull01.table("mcp_server_tokens", {
	id: text().primaryKey().notNull(),
	serverId: text("server_id").notNull(),
	locationId: text("location_id"),
	userId: text("user_id"),
	accessToken: text("access_token").notNull(),
	refreshToken: text("refresh_token"),
	expiresAt: text("expires_at"),
	scope: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("mcp_tokens_owner").using("btree", sql`server_id`, sql`COALESCE(location_id, ''::text)`, sql`COALESCE(user_id, ''::text)`),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_04fbbc255d94cee3fe4e9ee5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.serverId],
			foreignColumns: [mcpServersInMigrationFull01.id],
			name: "fk_06816588ed1af4fa87ebb40c"
		}).onDelete("cascade"),
]);

export const mcpOauthPendingInMigrationFull01 = migrationFull01.table("mcp_oauth_pending", {
	id: text().primaryKey().notNull(),
	serverId: text("server_id").notNull(),
	locationId: text("location_id"),
	userId: text("user_id"),
	startedBy: text("started_by").notNull(),
	verifier: text().notNull(),
	sessionHash: text("session_hash").notNull(),
	returnTo: text("return_to").notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9e590e8d3762fc8870ffcc12"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.serverId],
			foreignColumns: [mcpServersInMigrationFull01.id],
			name: "fk_694e6e2f68794db3946f1537"
		}).onDelete("cascade"),
]);

export const mcpUploadFilesInMigrationFull01 = migrationFull01.table("mcp_upload_files", {
	token: text().primaryKey().notNull(),
	uploadId: text("upload_id").notNull(),
	fileId: text("file_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	data: bytea("data"),
	receivedAt: text("received_at"),
}, (table) => [
	foreignKey({
			columns: [table.uploadId],
			foreignColumns: [mcpUploadsInMigrationFull01.id],
			name: "fk_eb69f0f8c322c3b03ed4f05e"
		}).onDelete("cascade"),
]);

export const mcpTasksInMigrationFull01 = migrationFull01.table("mcp_tasks", {
	id: text().primaryKey().notNull(),
	principal: text().notNull(),
	tool: text().notNull(),
	status: text().notNull(),
	statusMessage: text("status_message").default('').notNull(),
	result: text(),
	error: text(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	index("i_004045cd1e521690db9f3852").using("btree", table.expiresAt.asc().nullsLast()),
]);

export const memberSessionsInMigrationFull01 = migrationFull01.table("member_sessions", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	lastSeenAt: text("last_seen_at"),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_1ce55e43828344eeba27b3b1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_98286efdf165290f97f03778"
		}).onDelete("cascade"),
]);

export const mkSegmentsInMigrationFull01 = migrationFull01.table("mk_segments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	definition: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	watch: bigint({ mode: "number" }).default(0).notNull(),
	watchedAt: text("watched_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	count: bigint({ mode: "number" }),
	countedAt: text("counted_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_e235f02f5dbebef6996c9c13").using("btree", table.locationId.asc().nullsLast(), table.name.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_80bf2bbe62c4e7a5435bc799"
		}).onDelete("cascade"),
]);

export const messageOutboundQueueInMigrationFull01 = migrationFull01.table("message_outbound_queue", {
	messageId: text("message_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	queuedAt: text("queued_at").notNull(),
});

export const mkSettingsInMigrationFull01 = migrationFull01.table("mk_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1efa52c21b8c073b7acf69d4"
		}).onDelete("cascade"),
]);

export const metaPagesInMigrationFull01 = migrationFull01.table("meta_pages", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	pageId: text("page_id").default('').notNull(),
	pageName: text("page_name").default('').notNull(),
	pageToken: text("page_token").default('').notNull(),
	igAccountId: text("ig_account_id").default('').notNull(),
	igUsername: text("ig_username").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_2269c2965e439d00beafbe34").using("btree", table.pageId.asc().nullsLast()),
	index("i_31f3071f6f89360ebfacf2f5").using("btree", table.igAccountId.asc().nullsLast()),
	index("i_a2fd2a6f42977da27158f820").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dff786086c046e7a315f9435"
		}).onDelete("cascade"),
]);

export const memberLoginTokensInMigrationFull01 = migrationFull01.table("member_login_tokens", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	email: text().notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
	ip: text().default('').notNull(),
	next: text().default('').notNull(),
}, (table) => [
	index("i_0da30ecbff6c948a9a63e50a").using("btree", table.locationId.asc().nullsLast(), table.email.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_83b0118d206abae07bb6b79c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c9ee52deecf9a5237f53f6e1"
		}).onDelete("cascade"),
]);

export const mkEmailChecksInMigrationFull01 = migrationFull01.table("mk_email_checks", {
	contactId: text("contact_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	email: text().notNull(),
	verdict: text().notNull(),
	issues: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	role: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	disposable: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	mx: bigint({ mode: "number" }),
	checkedAt: text("checked_at").notNull(),
}, (table) => [
	index("i_d583a81d1f5433fbd1f00d57").using("btree", table.locationId.asc().nullsLast(), table.verdict.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d99439c6f6b527fa117f56d6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_29a5671f7156faa6b689be88"
		}).onDelete("cascade"),
]);

export const metaAccountsInMigrationFull01 = migrationFull01.table("meta_accounts", {
	locationId: text("location_id").primaryKey().notNull(),
	waPhoneNumberId: text("wa_phone_number_id").default('').notNull(),
	waBusinessAccountId: text("wa_business_account_id").default('').notNull(),
	waToken: text("wa_token").default('').notNull(),
	waDisplayPhone: text("wa_display_phone").default('').notNull(),
	waVerifiedName: text("wa_verified_name").default('').notNull(),
	pageId: text("page_id").default('').notNull(),
	pageToken: text("page_token").default('').notNull(),
	pageName: text("page_name").default('').notNull(),
	igAccountId: text("ig_account_id").default('').notNull(),
	igUsername: text("ig_username").default('').notNull(),
	appSecret: text("app_secret").default('').notNull(),
	verifyToken: text("verify_token").notNull(),
	apiVersion: text("api_version").default('v21.0').notNull(),
	lastWebhookAt: text("last_webhook_at"),
	lastError: text("last_error"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_4fe4aae02afa4ffff8872631").using("btree", table.pageId.asc().nullsLast()),
	index("i_6380e5aaf6f43cdcb4292f85").using("btree", table.igAccountId.asc().nullsLast()),
	index("i_a1c7b6efde26c496f24a2dd0").using("btree", table.waPhoneNumberId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fc53290f4210b8ba5c16c213"
		}).onDelete("cascade"),
]);

export const mobileAppReleasesInMigrationFull01 = migrationFull01.table("mobile_app_releases", {
	id: text().primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	versionCode: bigint("version_code", { mode: "number" }).notNull(),
	versionName: text("version_name").notNull(),
	changelog: text().default('').notNull(),
	sha256: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	file: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minSupportedCode: bigint("min_supported_code", { mode: "number" }).default(0).notNull(),
	uploadedBy: text("uploaded_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_ef850e3d25ff17b9289b2d40").using("btree", table.versionCode.asc().nullsLast()),
]);

export const mobileFeedInMigrationFull01 = migrationFull01.table("mobile_feed", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	type: text().notNull(),
	area: text().default('').notNull(),
	userId: text("user_id"),
	title: text().notNull(),
	body: text().default('').notNull(),
	deepLink: text("deep_link").default('').notNull(),
	ref: text(),
	at: text().notNull(),
}, (table) => [
	uniqueIndex("i_19409e8b457d9020d6a460b3").using("btree", table.ref.asc().nullsLast()),
	index("i_1d9a722ae745f2c90ed198ac").using("btree", table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6b893e793ff47ccc683aa712"
		}).onDelete("cascade"),
]);

export const nangoConnectionsInMigrationFull01 = migrationFull01.table("nango_connections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	integration: text().notNull(),
	provider: text().default('').notNull(),
	connectionId: text("connection_id").notNull(),
	status: text().default('active').notNull(),
	statusReason: text("status_reason").default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_98170efe4f7c9a8e31247adc").using("btree", table.locationId.asc().nullsLast(), table.integration.asc().nullsLast(), table.connectionId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6b2c29080075222e59e670be"
		}).onDelete("cascade"),
]);

export const nangoSettingsInMigrationFull01 = migrationFull01.table("nango_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	allow: text().default('[]').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e3fdf768d2504dddc8ed050f"
		}).onDelete("cascade"),
]);

export const nangoAttemptsInMigrationFull01 = migrationFull01.table("nango_attempts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	integration: text().notNull(),
	mode: text().default('connect_ui').notNull(),
	userId: text("user_id"),
	status: text().default('pending').notNull(),
	expiresAt: text("expires_at").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_e6d3e1cb28cf9d524d650810").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_12ab70771b0a603264c19cb7"
		}).onDelete("cascade"),
]);

export const nangoCallsInMigrationFull01 = migrationFull01.table("nango_calls", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	integration: text().notNull(),
	method: text().notNull(),
	path: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	status: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ok: bigint({ mode: "number" }).notNull(),
	error: text().default('').notNull(),
	source: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_5b55e6712b5d21c11f586a9f").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a856977c709487e0955a2a9d"
		}).onDelete("cascade"),
]);

export const mkWarmupInMigrationFull01 = migrationFull01.table("mk_warmup", {
	locationId: text("location_id").primaryKey().notNull(),
	plan: text().notNull(),
	domain: text().default('').notNull(),
	startedAt: text("started_at").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	paused: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5aacfdbac5e63bc40953f947"
		}).onDelete("cascade"),
]);

export const npsCampaignsInMigrationFull01 = migrationFull01.table("nps_campaigns", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	question: text().notNull(),
	channel: text().default('email').notNull(),
	subject: text().default('').notNull(),
	body: text().default('').notNull(),
	tags: text().default('[]').notNull(),
	smartListId: text("smart_list_id"),
	status: text().default('draft').notNull(),
	sentAt: text("sent_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2ac9b9b0aee04fc3be3f26ac"
		}).onDelete("cascade"),
]);

export const mobileDevicesInMigrationFull01 = migrationFull01.table("mobile_devices", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	tokenHash: text("token_hash").notNull(),
	prefix: text().notNull(),
	name: text().default('').notNull(),
	platform: text().default('').notNull(),
	appVersion: text("app_version").default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
	lastIp: text("last_ip").default('').notNull(),
}, (table) => [
	index("i_77cb296e653eced0601691c8").using("btree", table.userId.asc().nullsLast()),
	uniqueIndex("i_9e8e505467166a9cd636cdc0").using("btree", table.tokenHash.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_1ce71903fe8d671483ce41ec"
		}).onDelete("cascade"),
]);

export const npsResponsesInMigrationFull01 = migrationFull01.table("nps_responses", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	campaignId: text("campaign_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	score: bigint({ mode: "number" }).notNull(),
	comment: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_209ac691ae69e03ab688ef0b").using("btree", table.contactId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	uniqueIndex("i_9ee6b8da72f34718205357dd").using("btree", table.campaignId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_d9af4c73ce4b95fd7ea34e8c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.campaignId],
			foreignColumns: [npsCampaignsInMigrationFull01.id],
			name: "fk_51fd5c95e6bc356221e1f90a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d81f5e6b1e6f98f8d427656b"
		}).onDelete("cascade"),
]);

export const oauthApptTouchInMigrationFull01 = migrationFull01.table("oauth_appt_touch", {
	appointmentId: text("appointment_id").primaryKey().notNull(),
	changedAt: text("changed_at").notNull(),
});

export const oauthBusyInMigrationFull01 = migrationFull01.table("oauth_busy", {
	connectionId: text("connection_id").notNull(),
	startAt: text("start_at").notNull(),
	endAt: text("end_at").notNull(),
}, (table) => [
	index("i_d543987ed9aa6957104c4b50").using("btree", table.connectionId.asc().nullsLast(), table.startAt.asc().nullsLast()),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [oauthConnectionsInMigrationFull01.id],
			name: "fk_5fbf456c441e1a5017dad804"
		}).onDelete("cascade"),
]);

export const oauthSyncLogInMigrationFull01 = migrationFull01.table("oauth_sync_log", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	connectionId: text("connection_id").notNull(),
	at: text().notNull(),
	level: text().notNull(),
	message: text().notNull(),
}, (table) => [
	index("i_6e1acd0d4fd2ae2e6c6a1e07").using("btree", table.connectionId.asc().nullsLast(), table.id.asc().nullsLast()),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [oauthConnectionsInMigrationFull01.id],
			name: "fk_f16ea1c8b5b71129c07341e7"
		}).onDelete("cascade"),
]);

export const oauthPendingInMigrationFull01 = migrationFull01.table("oauth_pending", {
	nonce: text().primaryKey().notNull(),
	provider: text().notNull(),
	purpose: text().notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id"),
	verifier: text().notNull(),
	redirectUri: text("redirect_uri").notNull(),
	returnTo: text("return_to").notNull(),
	expiresAt: text("expires_at").notNull(),
});

export const objectPropertiesInMigrationFull01 = migrationFull01.table("object_properties", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	objectKey: text("object_key").notNull(),
	key: text().notNull(),
	label: text().notNull(),
	type: text().default('text').notNull(),
	options: text().default('[]').notNull(),
	groupKey: text("group_key").default('').notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isRequired: bigint("is_required", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isUnique: bigint("is_unique", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_7b9b6d4e13bb5681c0555927").using("btree", table.locationId.asc().nullsLast(), table.objectKey.asc().nullsLast(), table.key.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c4615fbd50ddc982bfc909d9"
		}).onDelete("cascade"),
]);

export const objectRecordsInMigrationFull01 = migrationFull01.table("object_records", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	typeId: text("type_id").notNull(),
	properties: text().default('{}').notNull(),
	display: text().default('').notNull(),
	ownerId: text("owner_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_c37863a4fac83813980054f0").using("btree", table.typeId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.typeId],
			foreignColumns: [objectTypesInMigrationFull01.id],
			name: "fk_f0e09709c643e6b2a585531d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_223fe56286ddc30a82f2b63d"
		}).onDelete("cascade"),
]);

export const objectTypesInMigrationFull01 = migrationFull01.table("object_types", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	singular: text().notNull(),
	plural: text().notNull(),
	icon: text().default('layers').notNull(),
	primaryProperty: text("primary_property").default('name').notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_7505577281f7eaa3701857af").using("btree", table.locationId.asc().nullsLast(), table.key.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4598b4e8492b581d0a8de21e"
		}).onDelete("cascade"),
]);

export const officeVersionsInMigrationFull01 = migrationFull01.table("office_versions", {
	id: text().primaryKey().notNull(),
	fileId: text("file_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).notNull(),
	blob: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	sha256: text().notNull(),
	authorId: text("author_id"),
	authorName: text("author_name").default('').notNull(),
	authorKind: text("author_kind").default('user').notNull(),
	message: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	restoredFrom: bigint("restored_from", { mode: "number" }),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_ea509432866608d36d757c92").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_f0e5ebceb38911a99693d98c").using("btree", table.fileId.asc().nullsLast(), table.version.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b1553e4e761dad7ba9b26d9a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [officeFilesInMigrationFull01.id],
			name: "fk_0df9fb5fe0dbc117041906ed"
		}).onDelete("cascade"),
]);

export const officeCommentsInMigrationFull01 = migrationFull01.table("office_comments", {
	id: text().primaryKey().notNull(),
	fileId: text("file_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }),
	parentId: text("parent_id"),
	body: text().notNull(),
	mentions: text().default('[]').notNull(),
	authorId: text("author_id"),
	authorName: text("author_name").default('').notNull(),
	via: text().default('').notNull(),
	resolvedAt: text("resolved_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1d9ec47c23288d8628aa3ad8").using("btree", table.fileId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_997b86ac88f80ae1131fd1d5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [officeFilesInMigrationFull01.id],
			name: "fk_a940a5385d4b0313d508a4df"
		}).onDelete("cascade"),
]);

export const officeLocksInMigrationFull01 = migrationFull01.table("office_locks", {
	fileId: text("file_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	acquiredAt: text("acquired_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_8737a7b52ffcd73a02349347"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d6853e4bf2f57ad1a9a2665c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.fileId],
			foreignColumns: [officeFilesInMigrationFull01.id],
			name: "fk_9edfbdac42ce83d8a0ade4f0"
		}).onDelete("cascade"),
]);

export const objectViewsInMigrationFull01 = migrationFull01.table("object_views", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	objectKey: text("object_key").notNull(),
	userId: text("user_id"),
	name: text().notNull(),
	config: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	shared: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_77981e06e25dc8e0ca5329e7").using("btree", table.locationId.asc().nullsLast(), table.objectKey.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4bae6f40dc7f766646fe5306"
		}).onDelete("cascade"),
]);

export const opsAlertsInMigrationFull01 = migrationFull01.table("ops_alerts", {
	id: text().primaryKey().notNull(),
	key: text().notNull(),
	severity: text().notNull(),
	title: text().notNull(),
	body: text().default('').notNull(),
	status: text().notNull(),
	firstAt: text("first_at").notNull(),
	lastSentAt: text("last_sent_at"),
	resolvedAt: text("resolved_at"),
	sent: text().default('').notNull(),
}, (table) => [
	index("i_ae8c3a2d64cc16fe8c2c3a32").using("btree", table.key.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_d53b3c25ff18892768dd5d4a").using("btree", table.firstAt.asc().nullsLast()),
]);

export const officeFilesInMigrationFull01 = migrationFull01.table("office_files", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).default(0).notNull(),
	contactId: text("contact_id"),
	dealId: text("deal_id"),
	projectId: text("project_id"),
	createdBy: text("created_by"),
	createdByName: text("created_by_name").default('').notNull(),
	updatedByName: text("updated_by_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_008bef273c182c87627a256d").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_5a380bc35c6207b8f01bc788").using("btree", table.contactId.asc().nullsLast()),
	index("i_6755594257274a57d1c92438").using("btree", table.dealId.asc().nullsLast()),
	index("i_eccd0ee942cb03b620726e8e").using("btree", table.projectId.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_a1f9b493206b0dbc0a118545"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.dealId],
			foreignColumns: [opportunitiesInMigrationFull01.id],
			name: "fk_548b2abd50babfdac4166c61"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_8fc1ab8922c386a3932926cd"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_73be81d1f0cb091d6b7b1b85"
		}).onDelete("cascade"),
]);

export const planSubscriptionsInMigrationFull01 = migrationFull01.table("plan_subscriptions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	planId: text("plan_id"),
	productId: text("product_id").notNull(),
	contactId: text("contact_id"),
	checkoutId: text("checkout_id").default('').notNull(),
	stripeSubscription: text("stripe_subscription").notNull(),
	stripeCustomer: text("stripe_customer").default('').notNull(),
	planName: text("plan_name").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	installments: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	firstAmountCents: bigint("first_amount_cents", { mode: "number" }),
	currency: text().default('EUR').notNull(),
	interval: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	intervalCount: bigint("interval_count", { mode: "number" }).default(1).notNull(),
	onDefault: text("on_default").default('pause').notNull(),
	tag: text().default('').notNull(),
	taxRate: doublePrecision("tax_rate").default(0).notNull(),
	status: text().default('active').notNull(),
	access: text().default('active').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	paidCount: bigint("paid_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	paidCents: bigint("paid_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	failedCount: bigint("failed_count", { mode: "number" }).default(0).notNull(),
	lastFailedAt: text("last_failed_at"),
	cancelAt: text("cancel_at"),
	startedAt: text("started_at").notNull(),
	completedAt: text("completed_at"),
	defaultedAt: text("defaulted_at"),
	defaultReason: text("default_reason").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_477d20e8c1944b5da91cb352").using("btree", table.stripeSubscription.asc().nullsLast()),
	index("i_5e7daac342e757c9e1d9c3cb").using("btree", table.contactId.asc().nullsLast()),
	index("i_d45dad5e9100e67b1822d590").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_2127fb7ad5984e646f820644"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_31052c308ebb7a5f32d01c30"
		}).onDelete("cascade"),
]);

export const phoneNumbersInMigrationFull01 = migrationFull01.table("phone_numbers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	number: text().notNull(),
	sid: text().default('').notNull(),
	label: text().default('').notNull(),
	kind: text().default('main').notNull(),
	country: text().default('').notNull(),
	numberType: text("number_type").default('').notNull(),
	routeKind: text("route_kind").default('default').notNull(),
	routeId: text("route_id").default('').notNull(),
	poolId: text("pool_id"),
	source: text().default('').notNull(),
	medium: text().default('').notNull(),
	campaign: text().default('').notNull(),
	status: text().default('active').notNull(),
	addressSid: text("address_sid").default('').notNull(),
	bundleSid: text("bundle_sid").default('').notNull(),
	price: text().default('').notNull(),
	purchasedAt: text("purchased_at"),
	releasedAt: text("released_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_cbe672ae95ecce637f5739e8").using("btree", table.poolId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_f0420990e48faab713e63918").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_89e5a95dd21c9dae44cf078a"
		}).onDelete("cascade"),
]);

export const pluginCoreInMigrationFull01 = migrationFull01.table("plugin_core", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	status: text().default('spec').notNull(),
	repo: text().default('').notNull(),
	agent: text().default('codex').notNull(),
	githubLocationId: text("github_location_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	issueNumber: bigint("issue_number", { mode: "number" }),
	issueUrl: text("issue_url").default('').notNull(),
	title: text().default('').notNull(),
	spec: text().default('').notNull(),
	flag: text().default('').notNull(),
	prs: text().default('[]').notNull(),
	targetVersion: text("target_version").default('').notNull(),
	shippedVersion: text("shipped_version").default('').notNull(),
	coreAction: text("core_action").default('migrate').notNull(),
	error: text().default('').notNull(),
	lastCheckedAt: text("last_checked_at"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_94c918baa93e0d203f53c335").using("btree", table.pluginId.asc().nullsLast()),
	foreignKey({
			columns: [table.pluginId],
			foreignColumns: [pluginsInMigrationFull01.id],
			name: "fk_1d824a17cd8ca05a1ce407af"
		}).onDelete("cascade"),
]);

export const phoneCallsInMigrationFull01 = migrationFull01.table("phone_calls", {
	callId: text("call_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	direction: text().notNull(),
	agentSid: text("agent_sid"),
	remoteSid: text("remote_sid"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hold: bigint({ mode: "number" }).default(0).notNull(),
	holdAt: text("hold_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dbd483c754e5a4de8eb1d2f5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.callId],
			foreignColumns: [callsInMigrationFull01.id],
			name: "fk_c7fe6d9b65070cb908d7a2d0"
		}).onDelete("cascade"),
]);

export const phoneSettingsInMigrationFull01 = migrationFull01.table("phone_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	apiSecret: text("api_secret"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_202c5c445d24b145f2298784"
		}).onDelete("cascade"),
]);

export const paySessionsInMigrationFull01 = migrationFull01.table("pay_sessions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	provider: text().default('').notNull(),
	purpose: text().notNull(),
	refId: text("ref_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	giftCents: bigint("gift_cents", { mode: "number" }).default(0).notNull(),
	giftCardId: text("gift_card_id"),
	currency: text().default('EUR').notNull(),
	description: text().default('').notNull(),
	status: text().default('open').notNull(),
	providerRef: text("provider_ref").default('').notNull(),
	captureRef: text("capture_ref").default('').notNull(),
	url: text().default('').notNull(),
	method: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	refundedCents: bigint("refunded_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	receivedCents: bigint("received_cents", { mode: "number" }).default(0).notNull(),
	meta: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_01ffe42ea3a99f2a59b47444").using("btree", table.status.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_b5da49bad98ed755df6f914b").using("btree", table.locationId.asc().nullsLast(), table.purpose.asc().nullsLast(), table.refId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_efdb9c40f06106cd948be4b3"
		}).onDelete("cascade"),
]);

export const planJobsInMigrationFull01 = migrationFull01.table("plan_jobs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	planSubscriptionId: text("plan_subscription_id").notNull(),
	kind: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAt: text("next_at").notNull(),
	status: text().default('open').notNull(),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	doneAt: text("done_at"),
}, (table) => [
	index("i_930e74c6e13a67dfcf836b07").using("btree", table.status.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	foreignKey({
			columns: [table.planSubscriptionId],
			foreignColumns: [planSubscriptionsInMigrationFull01.id],
			name: "fk_e539cb91c7393ac12b2a66fa"
		}).onDelete("cascade"),
]);

export const planPaymentsInMigrationFull01 = migrationFull01.table("plan_payments", {
	id: text().primaryKey().notNull(),
	planSubscriptionId: text("plan_subscription_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	number: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	needsInvoice: bigint("needs_invoice", { mode: "number" }).default(0).notNull(),
	invoiceId: text("invoice_id"),
	paidAt: text("paid_at").notNull(),
}, (table) => [
	index("i_b3744a12ea980d7e62369929").using("btree", table.planSubscriptionId.asc().nullsLast()),
	foreignKey({
			columns: [table.planSubscriptionId],
			foreignColumns: [planSubscriptionsInMigrationFull01.id],
			name: "fk_65f065219764903a3487035d"
		}).onDelete("cascade"),
]);

export const paymentPlansInMigrationFull01 = migrationFull01.table("payment_plans", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	productId: text("product_id").notNull(),
	name: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	installments: bigint({ mode: "number" }).notNull(),
	interval: text().default('month').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	intervalCount: bigint("interval_count", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	firstAmountCents: bigint("first_amount_cents", { mode: "number" }),
	onDefault: text("on_default").default('pause').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_8e4f540d7dc15a94a65c1f58").using("btree", table.productId.asc().nullsLast(), table.active.asc().nullsLast()),
	index("i_a1fe34801ae27f03ce1c01fc").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_eb9b548e4f65d28d69e4b479"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_880f92825f9671db2189940c"
		}).onDelete("cascade"),
]);

export const pluginCreatedInMigrationFull01 = migrationFull01.table("plugin_created", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	ref: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_e50d21fa7f137c8e6fac67fc").using("btree", table.pluginId.asc().nullsLast(), table.locationId.asc().nullsLast()),
]);

export const pluginEventsInMigrationFull01 = migrationFull01.table("plugin_events", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id"),
	kind: text().notNull(),
	detail: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_028780f186d80a64a1f60cdf").using("btree", table.createdAt.asc().nullsLast()),
	index("i_7e4fbdde7b9d25df5faca530").using("btree", table.pluginId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
]);

export const pluginMediaInMigrationFull01 = migrationFull01.table("plugin_media", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	data: bytea("data").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	auto: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_eadbcc9bd5e44a2982ec5169").using("btree", table.pluginId.asc().nullsLast()),
]);

export const pluginReviewsInMigrationFull01 = migrationFull01.table("plugin_reviews", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rating: bigint({ mode: "number" }).notNull(),
	body: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_86dccabefce03453425c5020").using("btree", table.pluginId.asc().nullsLast(), table.userId.asc().nullsLast()),
]);

export const pluginRunsInMigrationFull01 = migrationFull01.table("plugin_runs", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	entryId: text("entry_id").notNull(),
	status: text().notNull(),
	detail: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_1c3111612eb126ff6063b52d").using("btree", table.pluginId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
]);

export const pluginSecurityReviewsInMigrationFull01 = migrationFull01.table("plugin_security_reviews", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	versionId: text("version_id").notNull(),
	verdict: text().notNull(),
	summary: text().default('').notNull(),
	checks: text().default('[]').notNull(),
	model: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	kind: text().default('review').notNull(),
	effort: text().default('').notNull(),
}, (table) => [
	index("i_1d71d41d27560ff512a4dbdf").using("btree", table.pluginId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
]);

export const pluginInstallsInMigrationFull01 = migrationFull01.table("plugin_installs", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	versionId: text("version_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	consentScopes: text("consent_scopes").default('[]').notNull(),
	consentAt: text("consent_at"),
	consentBy: text("consent_by"),
	installedBy: text("installed_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_aa4cd08728c9808a80ed3551").using("btree", table.locationId.asc().nullsLast(), table.enabled.asc().nullsLast()),
	uniqueIndex("plugin_installs_uq").using("btree", sql`plugin_id`, sql`location_id`, sql`COALESCE(user_id, ''::text)`),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_b1224646ccfec997f25d0e00"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_360cd610f5d9263aa30aca2d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pluginId],
			foreignColumns: [pluginsInMigrationFull01.id],
			name: "fk_cb085ca85d6a8fc0b4587c5d"
		}).onDelete("cascade"),
]);

export const pluginVersionsInMigrationFull01 = migrationFull01.table("plugin_versions", {
	id: text().primaryKey().notNull(),
	pluginId: text("plugin_id").notNull(),
	version: text().notNull(),
	manifest: text().notNull(),
	uiHtml: text("ui_html").default('').notNull(),
	serverJs: text("server_js").default('').notNull(),
	steps: text(),
	changelog: text().default('').notNull(),
	source: text().default('ai').notNull(),
	buildId: text("build_id"),
	status: text().default('draft').notNull(),
	checks: text().default('{}').notNull(),
	hash: text().notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	meta: text().default('{}').notNull(),
}, (table) => [
	uniqueIndex("i_196d37fd8150df2554a55dee").using("btree", table.pluginId.asc().nullsLast(), table.version.asc().nullsLast()),
	foreignKey({
			columns: [table.pluginId],
			foreignColumns: [pluginsInMigrationFull01.id],
			name: "fk_88ec23fb10c14b93de173437"
		}).onDelete("cascade"),
]);

export const pmDependenciesInMigrationFull01 = migrationFull01.table("pm_dependencies", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id"),
	taskId: text("task_id").notNull(),
	dependsOn: text("depends_on").notNull(),
	type: text().default('FS').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lag: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_454b8648bd0dfb1def440d0e").using("btree", table.taskId.asc().nullsLast(), table.dependsOn.asc().nullsLast()),
	index("i_b0bc7649a6bcaa742eb2e701").using("btree", table.dependsOn.asc().nullsLast()),
	index("i_b8a08c11f71f2ba631cfeaea").using("btree", table.projectId.asc().nullsLast()),
	foreignKey({
			columns: [table.dependsOn],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_49ebe947514a44239cefb8fc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_91d0783cce0adc7b13b7c2ee"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_806bd7afefc66f9e90414ec7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1d714a053b379f1e87565d44"
		}).onDelete("cascade"),
]);

export const pmActivityInMigrationFull01 = migrationFull01.table("pm_activity", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	taskId: text("task_id").notNull(),
	projectId: text("project_id"),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	kind: text().notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c1f9cf4dfc4bae18716da942").using("btree", table.taskId.asc().nullsLast(), table.id.asc().nullsLast()),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_a4ea7fcc89dcc870aafadb38"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c01adf73b2001ea78c89e142"
		}).onDelete("cascade"),
]);

export const pmCostSettingsInMigrationFull01 = migrationFull01.table("pm_cost_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	defaultCostCents: bigint("default_cost_cents", { mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9b635450a106959806e73e10"
		}).onDelete("cascade"),
]);

export const pmAttachmentsInMigrationFull01 = migrationFull01.table("pm_attachments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	taskId: text("task_id").notNull(),
	kind: text().default('link').notNull(),
	name: text().notNull(),
	url: text(),
	file: text(),
	mime: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_bdb25583936dd2d8c3e42bdb").using("btree", table.taskId.asc().nullsLast()),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_3a840f06fc50e7081d2809d8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_694d8d540284c14d4f5ab1e0"
		}).onDelete("cascade"),
]);

export const pmCostsInMigrationFull01 = migrationFull01.table("pm_costs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id").notNull(),
	day: text().notNull(),
	description: text().notNull(),
	category: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	receiptId: text("receipt_id"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_b5c6f9cb5677c4ae45f96c80").using("btree", table.locationId.asc().nullsLast(), table.projectId.asc().nullsLast(), table.day.asc().nullsLast()),
	uniqueIndex("pm_costs_receipt").using("btree", table.locationId.asc().nullsFirst(), table.receiptId.asc().nullsFirst()).where(sql`(NOT (receipt_id IS NULL))`),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_aeeb630e79d511269137863e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0e19a6fbe261418cd4d3166e"
		}).onDelete("cascade"),
]);

export const pmCostRatesInMigrationFull01 = migrationFull01.table("pm_cost_rates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costCents: bigint("cost_cents", { mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_d1ac0bce29fdc095d516b831").using("btree", table.locationId.asc().nullsLast(), table.userId.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_ca5dd2bf2c7371e4165bb8db"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8e2c0148c5858a8504fdf0dc"
		}).onDelete("cascade"),
]);

export const pmBudgetsInMigrationFull01 = migrationFull01.table("pm_budgets", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id").notNull(),
	hours: doublePrecision(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	includeCosts: bigint("include_costs", { mode: "number" }).default(1).notNull(),
	thresholds: text().default('[80,100]').notNull(),
	notify: text().default('[]').notNull(),
	fired: text().default('{}').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_7371d13785b281dc81c94873").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_c54df23248a25208c6e6a070").using("btree", table.projectId.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_5221cf2d54162310b5d138eb"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_11326086c67fefbe096b0625"
		}).onDelete("cascade"),
]);

export const pmCommentsInMigrationFull01 = migrationFull01.table("pm_comments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	taskId: text("task_id").notNull(),
	userId: text("user_id"),
	authorName: text("author_name").default('').notNull(),
	body: text().notNull(),
	mentions: text().default('[]').notNull(),
	via: text(),
	createdAt: text("created_at").notNull(),
	editedAt: text("edited_at"),
}, (table) => [
	index("i_3aff8f373e108c770382c17b").using("btree", table.taskId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_fea0815aa0eacbf4604368ff"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_172ca92b5c3eb189d83e9a16"
		}).onDelete("cascade"),
]);

export const pmAutomationsInMigrationFull01 = migrationFull01.table("pm_automations", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id"),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	trigger: text().notNull(),
	conditions: text().default('{}').notNull(),
	actions: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	runs: bigint({ mode: "number" }).default(0).notNull(),
	lastRunAt: text("last_run_at"),
	lastError: text("last_error"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_8c400d3cdcc5077d210437c1").using("btree", table.locationId.asc().nullsLast(), table.trigger.asc().nullsLast(), table.enabled.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_17bd53279f0b07beff6b0e8f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cee5e4408c6563fe877e3658"
		}).onDelete("cascade"),
]);

export const pmSettingsInMigrationFull01 = migrationFull01.table("pm_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_658844f6fd9f953112b4ff40"
		}).onDelete("cascade"),
]);

export const pmRetainersInMigrationFull01 = migrationFull01.table("pm_retainers", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	contactId: text("contact_id"),
	projectId: text("project_id"),
	hoursPerMonth: doublePrecision("hours_per_month").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	overageRateCents: bigint("overage_rate_cents", { mode: "number" }).default(0).notNull(),
	rollover: text().default('none').notNull(),
	rolloverMaxHours: doublePrecision("rollover_max_hours").default(0).notNull(),
	startMonth: text("start_month").notNull(),
	endMonth: text("end_month"),
	status: text().default('active').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autoClose: bigint("auto_close", { mode: "number" }).default(0).notNull(),
	taxRate: doublePrecision("tax_rate"),
	notes: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_01046a12359f9986a8a2e34e").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_b950f6372b22a7a79450d4a1").using("btree", table.projectId.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_baace3ce4e234f59d125532b"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_e51598029c1d33a2272d0f03"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a80e1bf77b24e64d057b1a19"
		}).onDelete("cascade"),
]);

export const pmRetainerPeriodsInMigrationFull01 = migrationFull01.table("pm_retainer_periods", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	retainerId: text("retainer_id").notNull(),
	month: text().notNull(),
	includedHours: doublePrecision("included_hours").notNull(),
	carryInHours: doublePrecision("carry_in_hours").notNull(),
	availableHours: doublePrecision("available_hours").notNull(),
	usedHours: doublePrecision("used_hours").notNull(),
	overageHours: doublePrecision("overage_hours").notNull(),
	unusedHours: doublePrecision("unused_hours").notNull(),
	carryOutHours: doublePrecision("carry_out_hours").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	overageRateCents: bigint("overage_rate_cents", { mode: "number" }).notNull(),
	invoiceId: text("invoice_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	entries: bigint({ mode: "number" }).default(0).notNull(),
	closedBy: text("closed_by"),
	closedAt: text("closed_at").notNull(),
}, (table) => [
	index("i_1a3b3b7895e07268e9e6111d").using("btree", table.locationId.asc().nullsLast(), table.invoiceId.asc().nullsLast()),
	uniqueIndex("i_84678c1ca2735630be1e72e2").using("btree", table.retainerId.asc().nullsLast(), table.month.asc().nullsLast()),
	foreignKey({
			columns: [table.retainerId],
			foreignColumns: [pmRetainersInMigrationFull01.id],
			name: "fk_5c65af163319191bded3451f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b6986c4f98e7d3f5fe513a31"
		}).onDelete("cascade"),
]);

export const pmProjectsInMigrationFull01 = migrationFull01.table("pm_projects", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	color: text().default('#2563eb').notNull(),
	status: text().default('active').notNull(),
	contactId: text("contact_id"),
	companyId: text("company_id"),
	opportunityId: text("opportunity_id"),
	ownerId: text("owner_id"),
	startAt: text("start_at"),
	dueAt: text("due_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isDefault: bigint("is_default", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	portalVisible: bigint("portal_visible", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	billable: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hourlyRateCents: bigint("hourly_rate_cents", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skipWeekends: bigint("skip_weekends", { mode: "number" }).default(0).notNull(),
	templateKey: text("template_key"),
	baselineAt: text("baseline_at"),
	position: doublePrecision().default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1db5586f3b51548b0431b1e8").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_7cd6759091f4a10447bf3c96").using("btree", table.contactId.asc().nullsLast()),
	index("i_fc8bc5092ed7b9ca3d24b2dd").using("btree", table.companyId.asc().nullsLast()),
	uniqueIndex("pm_projects_default").using("btree", table.locationId.asc().nullsFirst()).where(sql`(is_default = 1)`),
	foreignKey({
			columns: [table.opportunityId],
			foreignColumns: [opportunitiesInMigrationFull01.id],
			name: "fk_f9e5ce71b2049a90187ef29e"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.companyId],
			foreignColumns: [companiesInMigrationFull01.id],
			name: "fk_5824125897d86a837a80a9ce"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_cae0ac6b9444b29f2af4dcbc"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b594d4dfe8923ece5270c912"
		}).onDelete("cascade"),
]);

export const pmSeenInMigrationFull01 = migrationFull01.table("pm_seen", {
	key: text().primaryKey().notNull(),
	at: text().notNull(),
});

export const pmTemplatesInMigrationFull01 = migrationFull01.table("pm_templates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().default('project').notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	data: text().default('{}').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_02200897b721cad328d0652f").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a8aab57e9e0e54525c594493"
		}).onDelete("cascade"),
]);

export const pmSectionsInMigrationFull01 = migrationFull01.table("pm_sections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id").notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a998410dbf458cca9c5edc84").using("btree", table.projectId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_0c244cc4f9989fd54d4ac0a3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_90b56b29800488113729017e"
		}).onDelete("cascade"),
]);

export const pmNotificationsInMigrationFull01 = migrationFull01.table("pm_notifications", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	kind: text().notNull(),
	taskId: text("task_id"),
	projectId: text("project_id"),
	title: text().notNull(),
	body: text().default('').notNull(),
	link: text().default('').notNull(),
	ref: text(),
	readAt: text("read_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_b62c124d4d9d23b48420e9bf").using("btree", table.userId.asc().nullsLast(), table.readAt.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("pm_notifications_ref").using("btree", table.userId.asc().nullsFirst(), table.ref.asc().nullsFirst()).where(sql`(NOT (ref IS NULL))`),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3ea8416cd33cad90c629b0b4"
		}).onDelete("cascade"),
]);

export const pmRatesInMigrationFull01 = migrationFull01.table("pm_rates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id"),
	userId: text("user_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rateCents: bigint("rate_cents", { mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("pm_rates_scope").using("btree", sql`location_id`, sql`COALESCE(project_id, ''::text)`, sql`COALESCE(user_id, ''::text)`),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_5eab166c12320381c14bf2f4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_847bdedba02144232e3755b1"
		}).onDelete("cascade"),
]);

export const pmTimeEntriesInMigrationFull01 = migrationFull01.table("pm_time_entries", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	taskId: text("task_id"),
	taskTitle: text("task_title").default('').notNull(),
	projectId: text("project_id"),
	startedAt: text("started_at").notNull(),
	endedAt: text("ended_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seconds: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hasClock: bigint("has_clock", { mode: "number" }).default(1).notNull(),
	note: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	billable: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rateCents: bigint("rate_cents", { mode: "number" }),
	source: text().default('timer').notNull(),
	approval: text().default('open').notNull(),
	invoiceId: text("invoice_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	billedRateCents: bigint("billed_rate_cents", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	billedSeconds: bigint("billed_seconds", { mode: "number" }),
	billedAt: text("billed_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autoStopped: bigint("auto_stopped", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_4f8544e1a9067b751c4b3af8").using("btree", table.invoiceId.asc().nullsLast()),
	index("i_63c8ac6bdb876a6583a51651").using("btree", table.userId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	index("i_b85fe3a9e20620fbe89fc7c6").using("btree", table.locationId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	index("i_cf0c291038a76ad724ad9ad7").using("btree", table.taskId.asc().nullsLast()),
	index("i_dc79ad54315d98c938e5cc03").using("btree", table.projectId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	uniqueIndex("pm_time_running").using("btree", table.userId.asc().nullsFirst()).where(sql`(ended_at IS NULL)`),
	foreignKey({
			columns: [table.invoiceId],
			foreignColumns: [invoicesInMigrationFull01.id],
			name: "fk_9395d1be5b3eec7850295c79"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_a2741576e064d1255abae78e"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_5dba0f0de32079706add0ebe"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6a4beb4322d1edf6735edcaf"
		}).onDelete("cascade"),
]);

export const pmViewsInMigrationFull01 = migrationFull01.table("pm_views", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id"),
	userId: text("user_id"),
	name: text().notNull(),
	kind: text().default('list').notNull(),
	config: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	shared: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_64ac05f45151ec6c9370a0a3").using("btree", table.locationId.asc().nullsLast(), table.projectId.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_371262a9e530b0e298bc7145"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_30c53649d9d11650822b4bc2"
		}).onDelete("cascade"),
]);

export const portalFileSettingsInMigrationFull01 = migrationFull01.table("portal_file_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	settings: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a6ca71b2930f1e6325f70ac9"
		}).onDelete("cascade"),
]);

export const promptSuitesInMigrationFull01 = migrationFull01.table("prompt_suites", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	targetId: text("target_id").default('').notNull(),
	name: text().notNull(),
	prompt: text().default('').notNull(),
	cases: text().default('[]').notNull(),
	lastRun: text("last_run"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_c76bff5c5409ffbbd676b833").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e35a2b181d2c8b7ce55505f3"
		}).onDelete("cascade"),
]);

export const projectProfilesInMigrationFull01 = migrationFull01.table("project_profiles", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_40f27d4ff0979722d6c3a6e0"
		}).onDelete("cascade"),
]);

export const projectFilesInMigrationFull01 = migrationFull01.table("project_files", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	path: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	sha256: text().notNull(),
	source: text().default('').notNull(),
	data: bytea("data").notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_ad5a5fb28a61b46223caf20f").using("btree", table.locationId.asc().nullsLast(), table.size.asc().nullsLast()),
	uniqueIndex("i_c92edadcd993576aa9e28c13").using("btree", table.locationId.asc().nullsLast(), table.path.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f77230f0e12054688bac8ba0"
		}).onDelete("cascade"),
]);

export const projectChecksInMigrationFull01 = migrationFull01.table("project_checks", {
	locationId: text("location_id").notNull(),
	at: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ok: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	status: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).notNull(),
}, (table) => [
	index("i_0d3d5e71dab19161aabe769d").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_11620c858473423dcd83ba07"
		}).onDelete("cascade"),
]);

export const portalFilesInMigrationFull01 = migrationFull01.table("portal_files", {
	docId: text("doc_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	source: text().default('team').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	shared: bigint({ mode: "number" }).default(1).notNull(),
	sharedBy: text("shared_by"),
	createdAt: text("created_at").notNull(),
	sharedAt: text("shared_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	downloads: bigint({ mode: "number" }).default(0).notNull(),
	lastDownloadAt: text("last_download_at"),
}, (table) => [
	index("i_6fde68e18397c4b0dc7f1b75").using("btree", table.locationId.asc().nullsLast(), table.contactId.asc().nullsLast(), table.shared.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_87be6f4931cd9ce1cff9eb6f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a7c73261c3ac2ae8f98716be"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.docId],
			foreignColumns: [contactDocumentsInMigrationFull01.id],
			name: "fk_da33290f3482862e5061c979"
		}).onDelete("cascade"),
]);

export const presencePrefsInMigrationFull01 = migrationFull01.table("presence_prefs", {
	userId: text("user_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_e5b584deba3b70a1a9723310"
		}).onDelete("cascade"),
]);

export const pushKeysInMigrationFull01 = migrationFull01.table("push_keys", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	publicKey: text("public_key").notNull(),
	privateKey: text("private_key").notNull(),
	createdAt: text("created_at").notNull(),
});

export const queueCallsInMigrationFull01 = migrationFull01.table("queue_calls", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	callId: text("call_id").notNull(),
	status: text().default('waiting').notNull(),
	outcome: text().default('').notNull(),
	tried: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	attemptMember: text("attempt_member").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	chain: bigint({ mode: "number" }).default(0).notNull(),
	enqueuedAt: text("enqueued_at").notNull(),
	answeredAt: text("answered_at"),
	answeredBy: text("answered_by").default('').notNull(),
	endedAt: text("ended_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	waitSeconds: bigint("wait_seconds", { mode: "number" }).default(0).notNull(),
}, (table) => [
	uniqueIndex("i_61629445467672546a17a4ef").using("btree", table.callId.asc().nullsLast(), table.groupId.asc().nullsLast()),
	index("i_a867fc4ec473235d7a91f526").using("btree", table.groupId.asc().nullsLast(), table.status.asc().nullsLast(), table.enqueuedAt.asc().nullsLast()),
	index("i_db09b81eb231e056ab05fe18").using("btree", table.locationId.asc().nullsLast(), table.enqueuedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.callId],
			foreignColumns: [callsInMigrationFull01.id],
			name: "fk_918b41597f4c215ed37ef194"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [callGroupsInMigrationFull01.id],
			name: "fk_75e19696edfb35a072f29bd7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fca3432699b1b65d2e999a6a"
		}).onDelete("cascade"),
]);

export const pushLogInMigrationFull01 = migrationFull01.table("push_log", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	kind: text().notNull(),
	title: text().notNull(),
	body: text().default('').notNull(),
	url: text().default('').notNull(),
	tag: text().default('').notNull(),
	locationId: text("location_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_4d10a65ccea8fedaa9f1e786").using("btree", table.userId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_17bfd53f1497e7a631eeb1e7"
		}).onDelete("cascade"),
]);

export const quizAttemptsInMigrationFull01 = migrationFull01.table("quiz_attempts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	quizId: text("quiz_id").notNull(),
	enrollmentId: text("enrollment_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attemptNo: bigint("attempt_no", { mode: "number" }).notNull(),
	status: text().default('graded').notNull(),
	answers: text().default('{}').notNull(),
	reviews: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	score: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxScore: bigint("max_score", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	percent: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	passed: bigint({ mode: "number" }).default(0).notNull(),
	comment: text().default('').notNull(),
	submittedAt: text("submitted_at").notNull(),
	reviewedAt: text("reviewed_at"),
	reviewer: text().default('').notNull(),
}, (table) => [
	index("i_24cef73bb3ef659d70434f5e").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_42a900afa35b0e55d9839ecc").using("btree", table.quizId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_d1b0ae3d7aaaef5683edfe42"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.enrollmentId],
			foreignColumns: [courseEnrollmentsInMigrationFull01.id],
			name: "fk_88a4a1880045637898056769"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.quizId],
			foreignColumns: [quizzesInMigrationFull01.id],
			name: "fk_c6ffee5172ceec4d36d414c7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c146b67a2c62d702907503b3"
		}).onDelete("cascade"),
]);

export const pushPrefsInMigrationFull01 = migrationFull01.table("push_prefs", {
	userId: text("user_id").primaryKey().notNull(),
	kinds: text().default('{}').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_c8a961cc79bc63bf06015d75"
		}).onDelete("cascade"),
]);

export const propertyGroupsInMigrationFull01 = migrationFull01.table("property_groups", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	objectKey: text("object_key").notNull(),
	key: text().notNull(),
	label: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_30079dc976530f0e680b13ec").using("btree", table.locationId.asc().nullsLast(), table.objectKey.asc().nullsLast(), table.key.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7c25416958a69813486c92c2"
		}).onDelete("cascade"),
]);

export const pushRelayInstancesInMigrationFull01 = migrationFull01.table("push_relay_instances", {
	id: text().primaryKey().notNull(),
	name: text().default('').notNull(),
	url: text().default('').notNull(),
	tokenHash: text("token_hash").notNull(),
	prefix: text().notNull(),
	status: text().default('active').notNull(),
	revokedReason: text("revoked_reason").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ratePerMin: bigint("rate_per_min", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sent: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rejected: bigint({ mode: "number" }).default(0).notNull(),
	createdIp: text("created_ip").default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
}, (table) => [
	uniqueIndex("i_a8acdf41ed0a364b7d09b39e").using("btree", table.tokenHash.asc().nullsLast()),
]);

export const quoteApprovalRulesInMigrationFull01 = migrationFull01.table("quote_approval_rules", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0580b8eca3786ae6c6c0b649"
		}).onDelete("cascade"),
]);

export const quoteApprovalsInMigrationFull01 = migrationFull01.table("quote_approvals", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	quoteId: text("quote_id").notNull(),
	status: text().default('pending').notNull(),
	fingerprint: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	netCents: bigint("net_cents", { mode: "number" }).default(0).notNull(),
	discountPercent: doublePrecision("discount_percent").default(0).notNull(),
	reasons: text().default('[]').notNull(),
	requestedBy: text("requested_by"),
	requestComment: text("request_comment").default('').notNull(),
	decidedBy: text("decided_by"),
	decisionComment: text("decision_comment").default('').notNull(),
	requestedAt: text("requested_at").notNull(),
	decidedAt: text("decided_at"),
}, (table) => [
	index("i_ababa040ad8fd0a2274c9c5c").using("btree", table.quoteId.asc().nullsLast(), table.requestedAt.asc().nullsLast()),
	index("i_e35f607988679fb318fb97bc").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.requestedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.quoteId],
			foreignColumns: [dealQuotesInMigrationFull01.id],
			name: "fk_1c5f044aaff4dc05e1ef50a4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8e41011dc3c22b00d1d0882a"
		}).onDelete("cascade"),
]);

export const rentalBookingsInMigrationFull01 = migrationFull01.table("rental_bookings", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	rentalId: text("rental_id").notNull(),
	appointmentId: text("appointment_id"),
	contactId: text("contact_id"),
	token: text().notNull(),
	fromDate: text("from_date").notNull(),
	toDate: text("to_date").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	units: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	qty: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rentCents: bigint("rent_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	depositCents: bigint("deposit_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalCents: bigint("total_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	status: text().notNull(),
	contact: text().default('{}').notNull(),
	notes: text().default('').notNull(),
	source: text().default('').notNull(),
	paySessionId: text("pay_session_id"),
	invoiceId: text("invoice_id"),
	expiresAt: text("expires_at"),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
}, (table) => [
	index("i_188fd585ce95c54eeb66e36b").using("btree", table.contactId.asc().nullsLast()),
	index("i_53ce8e199015212fa00d92df").using("btree", table.rentalId.asc().nullsLast(), table.fromDate.asc().nullsLast(), table.toDate.asc().nullsLast()),
	index("i_69c8051287aebbca97fbdcaa").using("btree", table.appointmentId.asc().nullsLast()),
	uniqueIndex("i_f14d0cfb048c0702bb5e2f8c").using("btree", table.token.asc().nullsLast()),
	index("rental_bookings_due").using("btree", table.expiresAt.asc().nullsFirst()).where(sql`(status = 'pending'::text)`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_14cfa19ec9d2eb699e17f4e8"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.appointmentId],
			foreignColumns: [appointmentsInMigrationFull01.id],
			name: "fk_732a0a02bb515863c90717a3"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.rentalId],
			foreignColumns: [rentalsInMigrationFull01.id],
			name: "fk_35a1c627ef086fcdcbbf3afd"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d62d84615478b1af8a99a4c7"
		}).onDelete("cascade"),
]);

export const quotaSettingsInMigrationFull01 = migrationFull01.table("quota_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	leaderboard: text(),
	currency: text().default('EUR').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_485830187bc0dfa167b0d347"
		}).onDelete("cascade"),
]);

export const recordActivitiesInMigrationFull01 = migrationFull01.table("record_activities", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	objectKey: text("object_key").notNull(),
	recordId: text("record_id").notNull(),
	type: text().notNull(),
	summary: text().notNull(),
	data: text().default('{}').notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_e8544fb472e3a51e8b013ca0").using("btree", table.recordId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_92881f832e95c36ac8ddff70"
		}).onDelete("cascade"),
]);

export const quizzesInMigrationFull01 = migrationFull01.table("quizzes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	lessonId: text("lesson_id").notNull(),
	title: text().default('').notNull(),
	intro: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	passPercent: bigint("pass_percent", { mode: "number" }).default(70).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxAttempts: bigint("max_attempts", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	gate: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	shuffle: bigint({ mode: "number" }).default(0).notNull(),
	showAnswers: text("show_answers").default('after_pass').notNull(),
	questions: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_14bf956fbc438f9e002bfbfa").using("btree", table.lessonId.asc().nullsLast()),
	index("i_237a8ed602940e8493500662").using("btree", table.locationId.asc().nullsLast()),
	index("i_7754a08fa9021d9e64bed2c8").using("btree", table.courseId.asc().nullsLast()),
	foreignKey({
			columns: [table.lessonId],
			foreignColumns: [courseLessonsInMigrationFull01.id],
			name: "fk_d848bc442c7e1b5077e0260a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_77d71f351cc187eb5d8be9f4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_92ca9181c538a78852b44008"
		}).onDelete("cascade"),
]);

export const referralClicksInMigrationFull01 = migrationFull01.table("referral_clicks", {
	provider: text().primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	clicks: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	partnerClicks: bigint("partner_clicks", { mode: "number" }).default(0).notNull(),
	lastClickOn: text("last_click_on"),
});

export const recordAccessSettingsInMigrationFull01 = migrationFull01.table("record_access_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(0).notNull(),
	unassigned: text().default('show').notNull(),
	updatedAt: text("updated_at").notNull(),
	updatedBy: text("updated_by"),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_93b6323de4c68debfce7d937"
		}).onDelete("cascade"),
]);

export const reportSchedulesInMigrationFull01 = migrationFull01.table("report_schedules", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ownerId: text("owner_id").notNull(),
	dashboardId: text("dashboard_id"),
	reportId: text("report_id"),
	frequency: text().default('weekly').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	weekday: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	monthday: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hour: bigint({ mode: "number" }).default(8).notNull(),
	recipients: text().default('[]').notNull(),
	range: text().default('').notNull(),
	subject: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	nextAt: text("next_at"),
	lastSentAt: text("last_sent_at"),
	lastStatus: text("last_status").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_198a07fb606fcde9e8f61946").using("btree", table.active.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	foreignKey({
			columns: [table.reportId],
			foreignColumns: [reportDefinitionsInMigrationFull01.id],
			name: "fk_53419b73c9a5fadcd6bbacaa"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.dashboardId],
			foreignColumns: [reportDashboardsInMigrationFull01.id],
			name: "fk_62c3f27e7977c285713b9b22"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7a5d7b9348139c5683facce2"
		}).onDelete("cascade"),
]);

export const reportDashboardsInMigrationFull01 = migrationFull01.table("report_dashboards", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ownerId: text("owner_id"),
	name: text().notNull(),
	visibility: text().default('private').notNull(),
	widgets: text().default('[]').notNull(),
	settings: text().default('{}').notNull(),
	template: text(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5a4720b46ba1f575c21f4f5c"
		}).onDelete("cascade"),
]);

export const reviewReplySettingsInMigrationFull01 = migrationFull01.table("review_reply_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	tone: text().default('freundlich').notNull(),
	formality: text().default('sie').notNull(),
	instructions: text().default('').notNull(),
	signature: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autoDraft: bigint("auto_draft", { mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_936b215f0d85ac6ee3d9fd34"
		}).onDelete("cascade"),
]);

export const reportUserPrefsInMigrationFull01 = migrationFull01.table("report_user_prefs", {
	userId: text("user_id").primaryKey().notNull(),
	defaultDashboardId: text("default_dashboard_id"),
	updatedAt: text("updated_at").notNull(),
});

export const restHookDeliveriesInMigrationFull01 = migrationFull01.table("rest_hook_deliveries", {
	id: text().primaryKey().notNull(),
	hookId: text("hook_id").notNull(),
	locationId: text("location_id").notNull(),
	targetUrl: text("target_url").notNull(),
	eventId: text("event_id").notNull(),
	event: text().notNull(),
	type: text().notNull(),
	payload: text().notNull(),
	status: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAttemptAt: text("next_attempt_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	responseStatus: bigint("response_status", { mode: "number" }),
	responseBody: text("response_body"),
	error: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	durationMs: bigint("duration_ms", { mode: "number" }),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_110c630ac1c9c4343d9b88dd").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_41a0e020d5d8435b2fcb18ad").using("btree", table.status.asc().nullsLast(), table.nextAttemptAt.asc().nullsLast()),
	index("i_b37838bee63662ca7b855e68").using("btree", table.hookId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
]);

export const reportDefinitionsInMigrationFull01 = migrationFull01.table("report_definitions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ownerId: text("owner_id"),
	name: text().notNull(),
	description: text().default('').notNull(),
	config: text().notNull(),
	visibility: text().default('private').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cf81d04c825f12e0ceb00e6c"
		}).onDelete("cascade"),
]);

export const reviewItemsInMigrationFull01 = migrationFull01.table("review_items", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	connectionId: text("connection_id").notNull(),
	source: text().notNull(),
	externalId: text("external_id").notNull(),
	author: text().default('').notNull(),
	authorUrl: text("author_url").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rating: bigint({ mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recommend: bigint({ mode: "number" }),
	title: text().default('').notNull(),
	text: text().default('').notNull(),
	language: text().default('').notNull(),
	publishedAt: text("published_at"),
	link: text().default('').notNull(),
	replyText: text("reply_text").default('').notNull(),
	replyAt: text("reply_at"),
	replyDraft: text("reply_draft").default('').notNull(),
	replyDraftAt: text("reply_draft_at"),
	replyDraftSource: text("reply_draft_source").default('').notNull(),
	contactId: text("contact_id"),
	firstSeenAt: text("first_seen_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_376a3544cc63bfc7e970d5a1").using("btree", table.locationId.asc().nullsLast(), table.publishedAt.asc().nullsLast()),
	index("i_6f9adeeee6b96eababb8bc8f").using("btree", table.contactId.asc().nullsLast()),
	uniqueIndex("i_8ef1fc82e7b8c651692e2048").using("btree", table.connectionId.asc().nullsLast(), table.externalId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c52dbece46e516c46960f4c9"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [reviewConnectionsInMigrationFull01.id],
			name: "fk_756233209fa9d37e0b122822"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_af5034a625941131ef9702fe"
		}).onDelete("cascade"),
]);

export const rentalsInMigrationFull01 = migrationFull01.table("rentals", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	calendarId: text("calendar_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	quantity: bigint({ mode: "number" }).default(1).notNull(),
	unit: text().default('day').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	depositCents: bigint("deposit_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minUnits: bigint("min_units", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxUnits: bigint("max_units", { mode: "number" }).default(0).notNull(),
	checkinTime: text("checkin_time").default('').notNull(),
	checkoutTime: text("checkout_time").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	holdMinutes: bigint("hold_minutes", { mode: "number" }).default(30).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_4ee033f46e12b7fb39174719").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_b375c04966267e5c07cbf9fc").using("btree", table.calendarId.asc().nullsLast()),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_cc4c09c91cd8b6f46b4944e4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9645b3752d0146929f0b5aca"
		}).onDelete("cascade"),
]);

export const reviewConnectionsInMigrationFull01 = migrationFull01.table("review_connections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	source: text().notNull(),
	label: text().default('').notNull(),
	config: text().default('{}').notNull(),
	secrets: text().default('').notNull(),
	hookKey: text("hook_key").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	rating: doublePrecision(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	total: bigint({ mode: "number" }),
	name: text().default('').notNull(),
	profileUrl: text("profile_url").default('').notNull(),
	connectedAt: text("connected_at").notNull(),
	lastSyncAt: text("last_sync_at"),
	lastError: text("last_error"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_ba2d7b105e5488931570fa93").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_46856fdb0fd6ac5f8554a50e"
		}).onDelete("cascade"),
]);

export const reviewRequestFollowupsInMigrationFull01 = migrationFull01.table("review_request_followups", {
	requestId: text("request_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	followupId: text("followup_id"),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_36072766cc195ed980e28c0b"
		}).onDelete("cascade"),
]);

export const saasPlansInMigrationFull01 = migrationFull01.table("saas_plans", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	currency: text().default('EUR').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceMonthCents: bigint("price_month_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceYearCents: bigint("price_year_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	trialDays: bigint("trial_days", { mode: "number" }).default(0).notNull(),
	features: text().default('[]').notNull(),
	limits: text().default('{}').notNull(),
	overage: text().default('{}').notNull(),
	markupPercent: doublePrecision("markup_percent"),
	snapshotId: text("snapshot_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	public: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sort: bigint({ mode: "number" }).default(0).notNull(),
	stripeProductId: text("stripe_product_id").default('').notNull(),
	stripePriceMonth: text("stripe_price_month").default('').notNull(),
	stripePriceYear: text("stripe_price_year").default('').notNull(),
	stripeSynced: text("stripe_synced").default('{}').notNull(),
	syncError: text("sync_error").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const reviewRequestSettingsInMigrationFull01 = migrationFull01.table("review_request_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	followupDays: bigint("followup_days", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skipDays: bigint("skip_days", { mode: "number" }).default(90).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_29b6e433b4eb2697001bde98"
		}).onDelete("cascade"),
]);

export const saasEventsInMigrationFull01 = migrationFull01.table("saas_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id"),
	type: text().notNull(),
	detail: text().default('').notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_fd8476734d01feecc2f3e8ea").using("btree", table.at.asc().nullsLast()),
]);

export const roleTemplatesInMigrationFull01 = migrationFull01.table("role_templates", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	permissions: text().default('[]').notNull(),
	readonly: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_0b4ba21555326c386a1b87c3").using("btree", table.name.asc().nullsLast()),
]);

export const saasSignupsInMigrationFull01 = migrationFull01.table("saas_signups", {
	id: text().primaryKey().notNull(),
	planId: text("plan_id").notNull(),
	interval: text().default('month').notNull(),
	company: text().notNull(),
	name: text().default('').notNull(),
	email: text().notNull(),
	phone: text().default('').notNull(),
	browserHash: text("browser_hash").default('').notNull(),
	sessionId: text("session_id"),
	status: text().default('pending').notNull(),
	locationId: text("location_id"),
	userId: text("user_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	newUser: bigint("new_user", { mode: "number" }).default(1).notNull(),
	error: text().default('').notNull(),
	ip: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	completedAt: text("completed_at"),
}, (table) => [
	index("i_cd24b46b93fd9e4ae7cec48b").using("btree", table.sessionId.asc().nullsLast()),
]);

export const saasStripeEventsInMigrationFull01 = migrationFull01.table("saas_stripe_events", {
	id: text().primaryKey().notNull(),
	type: text().notNull(),
	receivedAt: text("received_at").notNull(),
});

export const saasInvitesInMigrationFull01 = migrationFull01.table("saas_invites", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id"),
	expiresAt: text("expires_at").notNull(),
	usedAt: text("used_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_37b00719078d9f3d9643a4f1"
		}).onDelete("cascade"),
]);

export const sepaSettingsInMigrationFull01 = migrationFull01.table("sepa_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	refSeq: bigint("ref_seq", { mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_bcf58ee3d8a71e94a81bd43b"
		}).onDelete("cascade"),
]);

export const sequenceEnrollmentsInMigrationFull01 = migrationFull01.table("sequence_enrollments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	sequenceId: text("sequence_id").notNull(),
	contactId: text("contact_id").notNull(),
	userId: text("user_id"),
	dealId: text("deal_id"),
	status: text().default('active').notNull(),
	stopReason: text("stop_reason").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	stepIndex: bigint("step_index", { mode: "number" }).default(0).notNull(),
	nextAt: text("next_at"),
	taskId: text("task_id"),
	variants: text().default('{}').notNull(),
	source: text().default('manuell').notNull(),
	note: text().default('').notNull(),
	lastMessageId: text("last_message_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	failures: bigint({ mode: "number" }).default(0).notNull(),
	enrolledAt: text("enrolled_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	finishedAt: text("finished_at"),
}, (table) => [
	index("i_5f3773e0e45d4710c5ff0d0e").using("btree", table.status.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	index("i_6bf0085865f58b7b7c4e3275").using("btree", table.locationId.asc().nullsLast(), table.contactId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("sequence_enroll_open").using("btree", table.sequenceId.asc().nullsFirst(), table.contactId.asc().nullsFirst()).where(sql`(status = ANY (ARRAY['active'::text, 'waiting'::text]))`),
	index("sequence_enroll_task").using("btree", table.taskId.asc().nullsFirst()).where(sql`(NOT (task_id IS NULL))`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_4da663ae992577b928c79893"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.sequenceId],
			foreignColumns: [sequencesInMigrationFull01.id],
			name: "fk_3e60d4fa70b55f15e4ec3135"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_42b7badcfb355cf97bb77895"
		}).onDelete("cascade"),
]);

export const sepaRunsInMigrationFull01 = migrationFull01.table("sepa_runs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().default('debit').notNull(),
	status: text().default('draft').notNull(),
	execDate: text("exec_date").notNull(),
	msgId: text("msg_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	txCount: bigint("tx_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalCents: bigint("total_cents", { mode: "number" }).default(0).notNull(),
	xml: text(),
	xmlSha256: text("xml_sha256").default('').notNull(),
	source: text().default('invoices').notNull(),
	note: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	submittedAt: text("submitted_at"),
	closedAt: text("closed_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_44b5174f6f07973377ccc79c").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b49d216ce213b00935b474f4"
		}).onDelete("cascade"),
]);

export const sepaItemsInMigrationFull01 = migrationFull01.table("sepa_items", {
	id: text().primaryKey().notNull(),
	runId: text("run_id").notNull(),
	locationId: text("location_id").notNull(),
	invoiceId: text("invoice_id"),
	receiptId: text("receipt_id"),
	mandateId: text("mandate_id"),
	contactId: text("contact_id"),
	name: text().default('').notNull(),
	iban: text().default('').notNull(),
	bic: text().default('').notNull(),
	street: text().default('').notNull(),
	postalCode: text("postal_code").default('').notNull(),
	city: text().default('').notNull(),
	country: text().default('').notNull(),
	endToEnd: text("end_to_end").notNull(),
	remittance: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	seq: text().default('').notNull(),
	scheme: text().default('').notNull(),
	mandateRef: text("mandate_ref").default('').notNull(),
	mandateDate: text("mandate_date"),
	status: text().default('draft').notNull(),
	notifyStatus: text("notify_status").default('').notNull(),
	notifiedAt: text("notified_at"),
	notifyError: text("notify_error").default('').notNull(),
	paymentId: text("payment_id"),
	paidAt: text("paid_at"),
	returnedAt: text("returned_at"),
	returnCode: text("return_code").default('').notNull(),
	returnNote: text("return_note").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	feeCents: bigint("fee_cents", { mode: "number" }).default(0).notNull(),
	feeInvoiceId: text("fee_invoice_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_367950ec7d0460d954035991").using("btree", table.contactId.asc().nullsLast()),
	index("i_46a14304014dc27354aaeb69").using("btree", table.runId.asc().nullsLast()),
	index("i_8dcd501e63e7384616f1a436").using("btree", table.invoiceId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_8faac0088434a9f0ded0a7a6").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_f20de2c41bd3d81b5459d403").using("btree", table.mandateId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_f56ca839466e3972f1f55d62").using("btree", table.receiptId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_31f6ef3a9880ac4267f0a6bc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.runId],
			foreignColumns: [sepaRunsInMigrationFull01.id],
			name: "fk_3ea63e1355fd1f2b2782aefa"
		}).onDelete("cascade"),
]);

export const sepaMandatesInMigrationFull01 = migrationFull01.table("sepa_mandates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	reference: text().notNull(),
	scheme: text().default('CORE').notNull(),
	kind: text().default('RCUR').notNull(),
	status: text().default('pending').notNull(),
	holder: text().default('').notNull(),
	iban: text().default('').notNull(),
	bic: text().default('').notNull(),
	street: text().default('').notNull(),
	postalCode: text("postal_code").default('').notNull(),
	city: text().default('').notNull(),
	country: text().default('').notNull(),
	signedAt: text("signed_at"),
	signedPlace: text("signed_place").default('').notNull(),
	source: text().default('paper').notNull(),
	captureToken: text("capture_token"),
	captureExpiresAt: text("capture_expires_at"),
	text: text().default('').notNull(),
	textHash: text("text_hash").default('').notNull(),
	proof: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	finalNext: bigint("final_next", { mode: "number" }).default(0).notNull(),
	firstUsedAt: text("first_used_at"),
	lastUsedAt: text("last_used_at"),
	endedAt: text("ended_at"),
	endReason: text("end_reason").default('').notNull(),
	note: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_17ef1882d726ae5d7e6f2ee6").using("btree", table.locationId.asc().nullsLast(), table.reference.asc().nullsLast()),
	index("i_2dda4cc480815a0f9235441b").using("btree", table.status.asc().nullsLast()),
	index("i_b83c2573b1d20093ca6d10f7").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_e85716938621458bbbe009ab").using("btree", table.contactId.asc().nullsLast()),
	uniqueIndex("i_ed475b76c1bb0f541885c338").using("btree", table.captureToken.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_258592e0f485ea10e22962c5"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5928eef0008298d2ae14f8cd"
		}).onDelete("cascade"),
]);

export const sequenceEventsInMigrationFull01 = migrationFull01.table("sequence_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	sequenceId: text("sequence_id").notNull(),
	enrollmentId: text("enrollment_id").notNull(),
	contactId: text("contact_id"),
	userId: text("user_id"),
	stepId: text("step_id"),
	variantId: text("variant_id"),
	kind: text().notNull(),
	messageId: text("message_id"),
	detail: text().default('').notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_27afd59ee5e8dfa23c80b087").using("btree", table.sequenceId.asc().nullsLast(), table.kind.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_4e41e97973e0a96301d22f38").using("btree", table.locationId.asc().nullsLast(), table.userId.asc().nullsLast(), table.kind.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_a0fca54ea510885be4f6ae05").using("btree", table.enrollmentId.asc().nullsLast(), table.kind.asc().nullsLast()),
	foreignKey({
			columns: [table.enrollmentId],
			foreignColumns: [sequenceEnrollmentsInMigrationFull01.id],
			name: "fk_0ed4ac419f6f705ead324128"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.sequenceId],
			foreignColumns: [sequencesInMigrationFull01.id],
			name: "fk_5762986dfd9c5eabe862e726"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_03c7792daaa0d095b5b1ca05"
		}).onDelete("cascade"),
]);

export const sequenceSettingsInMigrationFull01 = migrationFull01.table("sequence_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dailyLimit: bigint("daily_limit", { mode: "number" }).default(100).notNull(),
	userLimits: text("user_limits").default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0ad43b5886c1c0eb2b1859ca"
		}).onDelete("cascade"),
]);

export const salesQuotasInMigrationFull01 = migrationFull01.table("sales_quotas", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	scope: text().notNull(),
	subjectId: text("subject_id").notNull(),
	period: text().notNull(),
	periodStart: text("period_start").notNull(),
	metric: text().default('won_value').notNull(),
	target: doublePrecision().notNull(),
	currency: text().default('EUR').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_9e4103f7ed5cd94142e9cd0a").using("btree", table.locationId.asc().nullsLast(), table.period.asc().nullsLast(), table.periodStart.asc().nullsLast()),
	uniqueIndex("i_d3c4a069ce890b3355414e98").using("btree", table.locationId.asc().nullsLast(), table.scope.asc().nullsLast(), table.subjectId.asc().nullsLast(), table.period.asc().nullsLast(), table.periodStart.asc().nullsLast(), table.metric.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1c5299ddabe7634750dae33b"
		}).onDelete("cascade"),
]);

export const sheetsConnectionsInMigrationFull01 = migrationFull01.table("sheets_connections", {
	locationId: text("location_id").primaryKey().notNull(),
	accountEmail: text("account_email").default('').notNull(),
	refreshToken: text("refresh_token").notNull(),
	accessToken: text("access_token"),
	expiresAt: text("expires_at"),
	lastExport: text("last_export").default('{}').notNull(),
	lastImport: text("last_import").default('{}').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5ecf521d2083b99ba84f1285"
		}).onDelete("cascade"),
]);

export const sequencesInMigrationFull01 = migrationFull01.table("sequences", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	status: text().default('draft').notNull(),
	mode: text().default('marketing').notNull(),
	legalAckBy: text("legal_ack_by"),
	legalAckAt: text("legal_ack_at"),
	ownerUserId: text("owner_user_id"),
	steps: text().default('[]').notNull(),
	settings: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_e71cf065e393b51523bdd790").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5826995291ba3af2768ff00c"
		}).onDelete("cascade"),
]);

export const sheetsPendingInMigrationFull01 = migrationFull01.table("sheets_pending", {
	nonce: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	verifier: text().notNull(),
	redirectUri: text("redirect_uri").notNull(),
	expiresAt: text("expires_at").notNull(),
});

export const siteAiRestorePointsInMigrationFull01 = migrationFull01.table("site_ai_restore_points", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	pageId: text("page_id").notNull(),
	runId: text("run_id"),
	label: text().default('').notNull(),
	blocks: text().default('[]').notNull(),
	userName: text("user_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
	restoredAt: text("restored_at"),
}, (table) => [
	index("i_9e709ec45c100c76c6360924").using("btree", table.pageId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [funnelPagesInMigrationFull01.id],
			name: "fk_3899f0ea8ee736c7ef6a2d52"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_0a523e3654414e90bbb1bd5a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9854e6bcc827c1b4afd37556"
		}).onDelete("cascade"),
]);

export const serviceMenusInMigrationFull01 = migrationFull01.table("service_menus", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	slug: text().notNull(),
	name: text().notNull(),
	intro: text().default('').notNull(),
	categories: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	staffChoice: bigint("staff_choice", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_57fdf33422232a58cd67773c").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_d125833b5ebde3f9934f021e").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_bad17ff2c00c3000b2cedc78"
		}).onDelete("cascade"),
]);

export const siteAiDraftsInMigrationFull01 = migrationFull01.table("site_ai_drafts", {
	funnelId: text("funnel_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	runId: text("run_id"),
	createdAt: text("created_at").notNull(),
	publishedAt: text("published_at"),
	publishedBy: text("published_by"),
}, (table) => [
	index("i_4bc487a9f2d724adeabdec3f").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f850f7cd085281a22b849cf2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_779155c54291457bc91ba0b3"
		}).onDelete("cascade"),
]);

export const siteConversionsInMigrationFull01 = migrationFull01.table("site_conversions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	pageId: text("page_id").notNull(),
	kind: text().notNull(),
	refId: text("ref_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	day: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c07ae57418b6d1902aef5c3e").using("btree", table.funnelId.asc().nullsLast(), table.day.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_a479f1d3e86e3e05dbdab1c4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_51b21f15cea232a5f96497d5"
		}).onDelete("cascade"),
]);

export const siteCollectionsInMigrationFull01 = migrationFull01.table("site_collections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	singular: text().default('').notNull(),
	fields: text().default('[]').notNull(),
	settings: text().default('{}').notNull(),
	detailBlocks: text("detail_blocks").default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_7b9d891ad2d7c89635cea43d").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_84649e7233d1a542d7daf1ba").using("btree", table.funnelId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_e88e71d0f6e2ab8db7c161fc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f11d4579193cf06a3e3b5f46"
		}).onDelete("cascade"),
]);

export const siteAiRunsInMigrationFull01 = migrationFull01.table("site_ai_runs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	mode: text().notNull(),
	funnelId: text("funnel_id"),
	pageId: text("page_id"),
	sectionId: text("section_id"),
	prompt: text().default('').notNull(),
	brief: text().default('{}').notNull(),
	status: text().default('ok').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(1).notNull(),
	model: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	tokens: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	estimateMicros: bigint("estimate_micros", { mode: "number" }).default(0).notNull(),
	result: text().default('{}').notNull(),
	appliedFunnelId: text("applied_funnel_id"),
	appliedAt: text("applied_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_976971ce2967b5fa0438c6f9").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [funnelPagesInMigrationFull01.id],
			name: "fk_c73394335da3d9aaf24b9b8f"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_c9d33b3be5a16f55298ea6e2"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fcce66ba38cf45104b88eeea"
		}).onDelete("cascade"),
]);

export const siteComponentsInMigrationFull01 = migrationFull01.table("site_components", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	blocks: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_c8c40c4c6875f8e267772e90").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6ca1461bbb51672ebed1827a"
		}).onDelete("cascade"),
]);

export const sitePageOfflineInMigrationFull01 = migrationFull01.table("site_page_offline", {
	pageId: text("page_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	prevNoindex: bigint("prev_noindex", { mode: "number" }).default(0).notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_7d51e4598eb1cbb7088da508").using("btree", table.funnelId.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_b9b8a0ab81140a3d807fdf1f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fc7f295318e05c3fbb847d1c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [funnelPagesInMigrationFull01.id],
			name: "fk_63b0d7bb812aacc4ae67e599"
		}).onDelete("cascade"),
]);

export const siteFontUseInMigrationFull01 = migrationFull01.table("site_font_use", {
	funnelId: text("funnel_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	body: text().default('').notNull(),
	heading: text().default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_60266381ba2968d90b49ae40"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_d51e0f1a5564e236d84a69ec"
		}).onDelete("cascade"),
]);

export const siteSchemaInMigrationFull01 = migrationFull01.table("site_schema", {
	pageId: text("page_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	type: text().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_f6edbae9c51795a9269916c7").using("btree", table.funnelId.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_0b4c3e3775a93b31a628f770"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_84f86847f14fab46bdb4e5e1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [funnelPagesInMigrationFull01.id],
			name: "fk_0f7f7ca23ca4a903b142d396"
		}).onDelete("cascade"),
]);

export const siteDomainChecksInMigrationFull01 = migrationFull01.table("site_domain_checks", {
	domain: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	method: text().default('txt').notNull(),
	verifiedAt: text("verified_at"),
	checkedAt: text("checked_at"),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_9b3288d1d068af1ffd0ae1fe").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9b0ad0e882c95a6957d5b77d"
		}).onDelete("cascade"),
]);

export const siteItemsInMigrationFull01 = migrationFull01.table("site_items", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	collectionId: text("collection_id").notNull(),
	slug: text().notNull(),
	data: text().default('{}').notNull(),
	status: text().default('draft').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
	publishedAt: text("published_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_390aa628178520b59a2cadac").using("btree", table.collectionId.asc().nullsLast(), table.slug.asc().nullsLast()),
	index("i_c8d49881f408644852ee56c5").using("btree", table.collectionId.asc().nullsLast(), table.status.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.collectionId],
			foreignColumns: [siteCollectionsInMigrationFull01.id],
			name: "fk_2637ca9c95c233dff740dff8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_7aba8d7b65c558994e3a6734"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_63fa82070833bc21daaf388b"
		}).onDelete("cascade"),
]);

export const siteLocksInMigrationFull01 = migrationFull01.table("site_locks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	pageId: text("page_id"),
	passwordHash: text("password_hash").notNull(),
	hint: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).default(1).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("site_locks_target").using("btree", sql`funnel_id`, sql`COALESCE(page_id, ''::text)`),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [funnelPagesInMigrationFull01.id],
			name: "fk_550a71ef885470b53f010b77"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_59edf42dd951a3b4587cc724"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b3e9617094eb1e50b0b86c3f"
		}).onDelete("cascade"),
]);

export const siteFontsInMigrationFull01 = migrationFull01.table("site_fonts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	family: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	weight: bigint({ mode: "number" }).default(400).notNull(),
	style: text().default('normal').notNull(),
	file: text().notNull(),
	format: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_93861277b13937e523ab4f89").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_d2dec9c5237b7071e2e1eea7").using("btree", table.file.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_54eff0cf73a1e791a4c529dd"
		}).onDelete("cascade"),
]);

export const siteRedirectsInMigrationFull01 = migrationFull01.table("site_redirects", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	source: text().notNull(),
	target: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	code: bigint({ mode: "number" }).default(301).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	wildcard: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	keepQuery: bigint("keep_query", { mode: "number" }).default(1).notNull(),
	note: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hits: bigint({ mode: "number" }).default(0).notNull(),
	lastHitAt: text("last_hit_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1bf96c04cfc81f451e69b68c").using("btree", table.funnelId.asc().nullsLast(), table.position.asc().nullsLast()),
	uniqueIndex("i_dfe5656da2000cc3e6f93d60").using("btree", table.funnelId.asc().nullsLast(), table.source.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_17f49ceafab1d399dfcfc4a4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8904eaaa252093d25f0fdc15"
		}).onDelete("cascade"),
]);

export const snapshotsInMigrationFull01 = migrationFull01.table("snapshots", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	sourceLocationId: text("source_location_id"),
	data: text().notNull(),
	createdAt: text("created_at").notNull(),
});

export const socialApprovalsInMigrationFull01 = migrationFull01.table("social_approvals", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	linkId: text("link_id").notNull(),
	content: text().notNull(),
	integrationIds: text("integration_ids").default('[]').notNull(),
	uploadIds: text("upload_ids").default('[]').notNull(),
	publishAt: text("publish_at"),
	status: text().default('pending').notNull(),
	reviewer: text().default('').notNull(),
	note: text().default('').notNull(),
	error: text().default('').notNull(),
	postId: text("post_id"),
	decidedAt: text("decided_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_7674c3a2fa4ee0dcf7d7c8d6").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_f7c44662797a13fdcd1d73b6").using("btree", table.linkId.asc().nullsLast()),
	foreignKey({
			columns: [table.linkId],
			foreignColumns: [socialApprovalLinksInMigrationFull01.id],
			name: "fk_a633ca57ef836501e40e60f1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c213c928052738f4f7d1bc3f"
		}).onDelete("cascade"),
]);

export const socialQueueItemsInMigrationFull01 = migrationFull01.table("social_queue_items", {
	id: text().primaryKey().notNull(),
	queueId: text("queue_id").notNull(),
	locationId: text("location_id").notNull(),
	content: text().notNull(),
	uploadIds: text("upload_ids").default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	usedCount: bigint("used_count", { mode: "number" }).default(0).notNull(),
	lastUsedAt: text("last_used_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_49453f97d02b59cf548e0909").using("btree", table.queueId.asc().nullsLast(), table.usedCount.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7b7eb63622efee3d55d8ad16"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.queueId],
			foreignColumns: [socialQueuesInMigrationFull01.id],
			name: "fk_2401eebb6a6fa9d9e4d23fd7"
		}).onDelete("cascade"),
]);

export const socialCommentsInMigrationFull01 = migrationFull01.table("social_comments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	accountId: text("account_id").default('').notNull(),
	postId: text("post_id").default('').notNull(),
	commentId: text("comment_id").notNull(),
	threadId: text("thread_id").default('').notNull(),
	authorId: text("author_id").default('').notNull(),
	authorName: text("author_name").default('').notNull(),
	text: text().default('').notNull(),
	permalink: text().default('').notNull(),
	contactId: text("contact_id"),
	messageId: text("message_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hidden: bigint({ mode: "number" }).default(0).notNull(),
	replyText: text("reply_text").default('').notNull(),
	replyId: text("reply_id").default('').notNull(),
	replyMessageId: text("reply_message_id"),
	repliedAt: text("replied_at"),
	repliedBy: text("replied_by"),
	suggestion: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_127e20594b222099ad8195b7").using("btree", table.locationId.asc().nullsLast(), table.platform.asc().nullsLast(), table.commentId.asc().nullsLast()),
	index("i_a39f38a9befb173ca1910a56").using("btree", table.messageId.asc().nullsLast()),
	index("i_d6e998eae9501fa414990502").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_e8988ebdada89948869ec766").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a4660388c84821f1348b253e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8d30a2c1d37cb4d13ddee90e"
		}).onDelete("cascade"),
]);

export const socialCommentSettingsInMigrationFull01 = migrationFull01.table("social_comment_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5de43c036716f893c42f81c0"
		}).onDelete("cascade"),
]);

export const socialApprovalLinksInMigrationFull01 = migrationFull01.table("social_approval_links", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	tokenHash: text("token_hash").notNull(),
	title: text().default('').notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	uniqueIndex("i_e54b16a4424d96112ace83ac").using("btree", table.tokenHash.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b65ed9c7924685e54c983cba"
		}).onDelete("cascade"),
]);

export const socialPostsInMigrationFull01 = migrationFull01.table("social_posts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	postizIds: text("postiz_ids").notNull(),
	integrationIds: text("integration_ids").notNull(),
	content: text().notNull(),
	type: text().notNull(),
	publishAt: text("publish_at").notNull(),
	source: text().default('').notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1bfb6f08fe2bc6889c21187f"
		}).onDelete("cascade"),
]);

export const socialConnectsInMigrationFull01 = migrationFull01.table("social_connects", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	provider: text().notNull(),
	known: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b284f3ad756dec3d33920584"
		}).onDelete("cascade"),
]);

export const socialQueueRunsInMigrationFull01 = migrationFull01.table("social_queue_runs", {
	id: text().primaryKey().notNull(),
	queueId: text("queue_id").notNull(),
	itemId: text("item_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ok: bigint({ mode: "number" }).notNull(),
	message: text().default('').notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_9555d921446934fe9a23e2c6").using("btree", table.queueId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.queueId],
			foreignColumns: [socialQueuesInMigrationFull01.id],
			name: "fk_ac33c8767fae7819b2fa7d42"
		}).onDelete("cascade"),
]);

export const ssoFlowsInMigrationFull01 = migrationFull01.table("sso_flows", {
	id: text().primaryKey().notNull(),
	provider: text().notNull(),
	mode: text().notNull(),
	userId: text("user_id"),
	cookieHash: text("cookie_hash").notNull(),
	verifier: text().notNull(),
	nonce: text().notNull(),
	redirectUri: text("redirect_uri").notNull(),
	origin: text().notNull(),
	next: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	app: bigint({ mode: "number" }).default(0).notNull(),
	expiresAt: text("expires_at").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_50d4f0949606251b4b43106b").using("btree", table.cookieHash.asc().nullsLast()),
]);

export const storeSettingsInMigrationFull01 = migrationFull01.table("store_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	slug: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).default(1000).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_cb9f3353bdd95168dc1cfe56").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2d27c63cfed7eab48e2f19f2"
		}).onDelete("cascade"),
]);

export const statusSamplesInMigrationFull01 = migrationFull01.table("status_samples", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bucket: bigint({ mode: "number" }).primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	app: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	jobs: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	backup: bigint({ mode: "number" }).notNull(),
});

export const storeOrdersInMigrationFull01 = migrationFull01.table("store_orders", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	number: text().notNull(),
	token: text().notNull(),
	contactId: text("contact_id"),
	email: text().default('').notNull(),
	name: text().default('').notNull(),
	phone: text().default('').notNull(),
	address: text().default('{}').notNull(),
	items: text().default('[]').notNull(),
	invoiceItems: text("invoice_items").default('[]').notNull(),
	taxMode: text("tax_mode").default('standard').notNull(),
	shipping: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	goodsCents: bigint("goods_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	shippingCents: bigint("shipping_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	taxCents: bigint("tax_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalCents: bigint("total_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	giftCents: bigint("gift_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	refundedCents: bigint("refunded_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	status: text().default('pending').notNull(),
	fulfilment: text().default('unfulfilled').notNull(),
	carrier: text().default('').notNull(),
	trackingNumber: text("tracking_number").default('').notNull(),
	trackingUrl: text("tracking_url").default('').notNull(),
	provider: text().default('').notNull(),
	paySessionId: text("pay_session_id"),
	invoiceId: text("invoice_id"),
	cartId: text("cart_id"),
	note: text().default('').notNull(),
	meta: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
	shippedAt: text("shipped_at"),
	deliveredAt: text("delivered_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_45455366415f49f8b2d8f38e").using("btree", table.token.asc().nullsLast()),
	index("i_5d83b7ecbbf6f95b7cc389b2").using("btree", table.contactId.asc().nullsLast()),
	index("i_7b1400d4a3621389c543b343").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_816c95df8d08e42e1762c8c7").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	index("i_9d1afd2d39d4ae16b3b28222").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.fulfilment.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_eb94938b42811fe6c4d682f1"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_66313d2259509caca281fb31"
		}).onDelete("cascade"),
]);

export const storeProductsInMigrationFull01 = migrationFull01.table("store_products", {
	productId: text("product_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	published: bigint({ mode: "number" }).default(0).notNull(),
	slug: text().default('').notNull(),
	kind: text().default('physical').notNull(),
	images: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	weightG: bigint("weight_g", { mode: "number" }).default(0).notNull(),
	collectionIds: text("collection_ids").default('[]').notNull(),
	variantPrices: text("variant_prices").default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	allowBackorder: bigint("allow_backorder", { mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_eef5d89becfcadc4cc42af1c").using("btree", table.locationId.asc().nullsLast(), table.published.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_14d151187b7c26f5e9bf0631"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_a6f1832b5587192d7624bd94"
		}).onDelete("cascade"),
]);

export const socialQueuesInMigrationFull01 = migrationFull01.table("social_queues", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	integrationIds: text("integration_ids").default('[]').notNull(),
	slots: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recycle: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(0).notNull(),
	nextAt: text("next_at"),
	lastError: text("last_error").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_4e1f8c75556d3bcd8f5050cf").using("btree", table.active.asc().nullsLast(), table.nextAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8274447a2727babc9d43df12"
		}).onDelete("cascade"),
]);

export const storeCartsInMigrationFull01 = migrationFull01.table("store_carts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	items: text().default('[]').notNull(),
	email: text().default('').notNull(),
	contactId: text("contact_id"),
	country: text().default('').notNull(),
	status: text().default('open').notNull(),
	orderId: text("order_id"),
	remindedAt: text("reminded_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_55aa0c9c9f94b0647fd86a15").using("btree", table.status.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_74c237ef7c5b14f3accc7dbf").using("btree", table.locationId.asc().nullsLast()),
	index("i_c854551bc58e194be6e1fc0f").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_53f5875089c8cd676d3b27e3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cccc2006feb0682e3ff14880"
		}).onDelete("cascade"),
]);

export const storeCollectionsInMigrationFull01 = migrationFull01.table("store_collections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_3cff35b13c46e6cb0839cb9a").using("btree", table.locationId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4b4948f6872c85b705fe43f4"
		}).onDelete("cascade"),
]);

export const statusIncidentsInMigrationFull01 = migrationFull01.table("status_incidents", {
	id: text().primaryKey().notNull(),
	title: text().notNull(),
	impact: text().notNull(),
	components: text().default('[]').notNull(),
	status: text().notNull(),
	startedAt: text("started_at").notNull(),
	resolvedAt: text("resolved_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1315326349b78277d016cef5").using("btree", table.startedAt.asc().nullsLast()),
]);

export const stripeCheckoutsInMigrationFull01 = migrationFull01.table("stripe_checkouts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	invoiceId: text("invoice_id"),
	productId: text("product_id"),
	contactId: text("contact_id"),
	url: text().default('').notNull(),
	mode: text().default('payment').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	status: text().default('open').notNull(),
	email: text().default('').notNull(),
	paymentIntent: text("payment_intent"),
	subscription: text(),
	meta: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
}, (table) => [
	index("i_ab3a0f2d16003ef6d10ce326").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_b054d4fd62ad20e5dd2bc4b0").using("btree", table.invoiceId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d5ebc4222c95faeeb5e904c0"
		}).onDelete("cascade"),
]);

export const stripeProductLinksInMigrationFull01 = migrationFull01.table("stripe_product_links", {
	productId: text("product_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	slug: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	redirectUrl: text("redirect_url").default('').notNull(),
	tag: text().default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_0958017a18589d5f9934c058").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_cde7e2af5e5d27556031c008"
		}).onDelete("cascade"),
]);

export const studioProjectsInMigrationFull01 = migrationFull01.table("studio_projects", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	stack: text().default('react').notNull(),
	connectionId: text("connection_id").default('').notNull(),
	buildStatus: text("build_status").default('').notNull(),
	buildLog: text("build_log").default('').notNull(),
	builtAt: text("built_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inputTokens: bigint("input_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outputTokens: bigint("output_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_39ac2bee643e88b75af7e196").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fd9b69cc45801c6f8de011e3"
		}).onDelete("cascade"),
]);

export const studioTurnsInMigrationFull01 = migrationFull01.table("studio_turns", {
	id: text().primaryKey().notNull(),
	projectId: text("project_id").notNull(),
	locationId: text("location_id").notNull(),
	createdBy: text("created_by"),
	prompt: text().notNull(),
	reply: text().default('').notNull(),
	tools: text().default('[]').notNull(),
	files: text().default('[]').notNull(),
	error: text().default('').notNull(),
	model: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	thoughtMs: bigint("thought_ms", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inputTokens: bigint("input_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outputTokens: bigint("output_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_4f254db5d78d8383a5f8d8f7").using("btree", table.projectId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cf39c17fa99e09e351761d91"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [studioProjectsInMigrationFull01.id],
			name: "fk_7272ac38e0a9b09e37da1a53"
		}).onDelete("cascade"),
]);

export const studioSitesInMigrationFull01 = migrationFull01.table("studio_sites", {
	projectId: text("project_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	slug: text().notNull(),
	domain: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	files: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bytes: bigint({ mode: "number" }).default(0).notNull(),
	publishedBy: text("published_by"),
	publishedAt: text("published_at").notNull(),
}, (table) => [
	index("i_1810a72900dd72f488ce100e").using("btree", table.locationId.asc().nullsLast()),
	uniqueIndex("i_c8cb40f87a2471a831d988e9").using("btree", table.slug.asc().nullsLast()),
	index("i_e8472e1783839c409e3c70bd").using("btree", table.domain.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_aab86fa71a823284f96ea1c6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [studioProjectsInMigrationFull01.id],
			name: "fk_81f7db6717409d3a5d6cda91"
		}).onDelete("cascade"),
]);

export const systemMailTextsInMigrationFull01 = migrationFull01.table("system_mail_texts", {
	key: text().primaryKey().notNull(),
	subject: text().notNull(),
	body: text().notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const stripeAccountsInMigrationFull01 = migrationFull01.table("stripe_accounts", {
	locationId: text("location_id").primaryKey().notNull(),
	secretKey: text("secret_key").default('').notNull(),
	webhookSecret: text("webhook_secret").default('').notNull(),
	keyHint: text("key_hint").default('').notNull(),
	accountId: text("account_id").default('').notNull(),
	accountName: text("account_name").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	livemode: bigint({ mode: "number" }).default(0).notNull(),
	options: text().default('{}').notNull(),
	checkedAt: text("checked_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6afadd241508028689eabadc"
		}).onDelete("cascade"),
]);

export const teamAwayInMigrationFull01 = migrationFull01.table("team_away", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	startAt: text("start_at").notNull(),
	endAt: text("end_at").notNull(),
	note: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_7557878a5d69b774a77fef39").using("btree", table.locationId.asc().nullsLast(), table.userId.asc().nullsLast(), table.endAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_fd867f09b87017abe84c2114"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_616140fddd338d7f093e99b6"
		}).onDelete("cascade"),
]);

export const teamchatChannelsInMigrationFull01 = migrationFull01.table("teamchat_channels", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id"),
	kind: text().notNull(),
	name: text().default('').notNull(),
	topic: text().default('').notNull(),
	dmKey: text("dm_key"),
	createdBy: text("created_by"),
	createdByName: text("created_by_name").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	slackMirror: bigint("slack_mirror", { mode: "number" }).default(0).notNull(),
	archivedAt: text("archived_at"),
	lastMessageAt: text("last_message_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_dd135da5d1cef5fa615af2ee").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast()),
	uniqueIndex("teamchat_channels_dm").using("btree", table.dmKey.asc().nullsFirst()).where(sql`(NOT (dm_key IS NULL))`),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_436f08b59e55bd74b2842731"
		}).onDelete("cascade"),
]);

export const teamcalWaitlistInMigrationFull01 = migrationFull01.table("teamcal_waitlist", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	calendarId: text("calendar_id").notNull(),
	startAt: text("start_at").notNull(),
	contact: text().notNull(),
	notes: text().default('').notNull(),
	answers: text().default('[]').notNull(),
	token: text().notNull(),
	status: text().default('waiting').notNull(),
	appointmentId: text("appointment_id"),
	offeredAt: text("offered_at"),
	offerExpiresAt: text("offer_expires_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_3b466143f04785e4d08db420").using("btree", table.calendarId.asc().nullsLast(), table.startAt.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_c0bcadcd1587cbfc87b9198c").using("btree", table.token.asc().nullsLast()),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_9ab7ea674e4aa4470fcb5ecb"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e6e048dcc886b60b1d3094a5"
		}).onDelete("cascade"),
]);

export const teamcalHoldsInMigrationFull01 = migrationFull01.table("teamcal_holds", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	calendarId: text("calendar_id").notNull(),
	token: text().notNull(),
	startAt: text("start_at").notNull(),
	endAt: text("end_at").notNull(),
	hostIds: text("host_ids").default('[]').notNull(),
	contact: text().notNull(),
	notes: text().default('').notNull(),
	answers: text().default('[]').notNull(),
	meta: text().default('{}').notNull(),
	sessionId: text("session_id"),
	sessionUrl: text("session_url"),
	paymentIntent: text("payment_intent"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dueCents: bigint("due_cents", { mode: "number" }).notNull(),
	currency: text().default('EUR').notNull(),
	mode: text().default('full').notNull(),
	status: text().default('pending').notNull(),
	expiresAt: text("expires_at").notNull(),
	appointmentId: text("appointment_id"),
	invoiceId: text("invoice_id"),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
}, (table) => [
	uniqueIndex("i_4c915ffc4b79a30882fe9451").using("btree", table.token.asc().nullsLast()),
	index("i_653bc6bd8f21cddbd01e3239").using("btree", table.calendarId.asc().nullsLast(), table.status.asc().nullsLast(), table.startAt.asc().nullsLast()),
	index("teamcal_holds_due").using("btree", table.expiresAt.asc().nullsFirst()).where(sql`(status = 'pending'::text)`),
	uniqueIndex("teamcal_holds_session").using("btree", table.sessionId.asc().nullsFirst()).where(sql`(NOT (session_id IS NULL))`),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_cc665b78d8c7c75a921c7df4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_edc8d3f27eca3337bfb22ccb"
		}).onDelete("cascade"),
]);

export const teamcalRoutesInMigrationFull01 = migrationFull01.table("teamcal_routes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	question: text().notNull(),
	intro: text().default('').notNull(),
	options: text().default('[]').notNull(),
	color: text().default('#2563eb').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_f7bdc56e6e2b1dc33a97c80c").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_758ac34c5b26aa3036ea3a32"
		}).onDelete("cascade"),
]);

export const teamcalConfigInMigrationFull01 = migrationFull01.table("teamcal_config", {
	calendarId: text("calendar_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().default('single').notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_aae9db43a6af99f934b2a83c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_f4d9add48f0af097b3954609"
		}).onDelete("cascade"),
]);

export const teamchatAgentRunsInMigrationFull01 = migrationFull01.table("teamchat_agent_runs", {
	messageId: text("message_id").primaryKey().notNull(),
	channelId: text("channel_id").notNull(),
	locationId: text("location_id").notNull(),
	askerId: text("asker_id").notNull(),
	status: text().default('running').notNull(),
	pendingId: text("pending_id"),
	tokenSealed: text("token_sealed"),
	argsHash: text("args_hash"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.channelId],
			foreignColumns: [teamchatChannelsInMigrationFull01.id],
			name: "fk_0edd3c7f8f4aed5e48766157"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.messageId],
			foreignColumns: [teamchatMessagesInMigrationFull01.id],
			name: "fk_7d4ed12247abb0522090b1e9"
		}).onDelete("cascade"),
]);

export const tasksInMigrationFull01 = migrationFull01.table("tasks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	title: text().notNull(),
	description: text().default('').notNull(),
	dueAt: text("due_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	done: bigint({ mode: "number" }).default(0).notNull(),
	assignedTo: text("assigned_to"),
	createdAt: text("created_at").notNull(),
	completedAt: text("completed_at"),
	projectId: text("project_id"),
	sectionId: text("section_id"),
	parentId: text("parent_id"),
	statusId: text("status_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priority: bigint({ mode: "number" }).default(0).notNull(),
	startAt: text("start_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	estimateMinutes: bigint("estimate_minutes", { mode: "number" }),
	position: doublePrecision().default(0).notNull(),
	tags: text().default('[]').notNull(),
	custom: text().default('{}').notNull(),
	checklists: text().default('[]').notNull(),
	recurrence: text(),
	seriesId: text("series_id"),
	recurredAt: text("recurred_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	internal: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	milestone: bigint({ mode: "number" }).default(0).notNull(),
	baselineStart: text("baseline_start"),
	baselineEnd: text("baseline_end"),
	updatedAt: text("updated_at"),
	createdBy: text("created_by"),
}, (table) => [
	index("i_23d2b79c6233cc8becf9142a").using("btree", table.done.asc().nullsLast(), table.locationId.asc().nullsLast(), table.dueAt.asc().nullsLast()),
	index("i_293778a2589a6c321c05d0aa").using("btree", table.parentId.asc().nullsLast()),
	index("i_63efecab725a306730886d2f").using("btree", table.statusId.asc().nullsLast(), table.position.asc().nullsLast()),
	index("i_69d9f764465f5f4d9e906b55").using("btree", table.contactId.asc().nullsLast()),
	index("i_840ea66c1b914577169b9f10").using("btree", table.seriesId.asc().nullsLast()),
	index("i_9ce6fe4ea3ae126d2d68d005").using("btree", table.sectionId.asc().nullsLast()),
	index("i_9e9d44023d28a16614426872").using("btree", table.done.asc().nullsLast(), table.dueAt.asc().nullsLast()),
	index("i_b230a91634573c14d04b78e0").using("btree", table.projectId.asc().nullsLast(), table.done.asc().nullsLast(), table.position.asc().nullsLast()),
	index("i_b762c88ae236b48a7860d9b0").using("btree", table.locationId.asc().nullsLast(), table.projectId.asc().nullsLast()),
	index("ix_tasks_loc_open").using("btree", sql`location_id`, sql`done`, sql`COALESCE(due_at, '9999'::text)`, sql`created_at`),
	index("ix_tasks_open_due").using("btree", sql`done`, sql`COALESCE(due_at, '9999'::text)`, sql`created_at`),
	foreignKey({
			columns: [table.statusId],
			foreignColumns: [pmStatusesInMigrationFull01.id],
			name: "fk_22e27fa75aefea6176f3ad87"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.parentId],
			foreignColumns: [table.id],
			name: "fk_11c47d304ee4738eddf0aca9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.sectionId],
			foreignColumns: [pmSectionsInMigrationFull01.id],
			name: "fk_ea5d21e96434d1f04d9c0d16"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_9836527071617afaeb6f170a"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_afd49d812ca37bee74b1155e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_15c6b643571090f8f2a41d23"
		}).onDelete("cascade"),
]);

export const testimonialPagesInMigrationFull01 = migrationFull01.table("testimonial_pages", {
	locationId: text("location_id").primaryKey().notNull(),
	slug: text().notNull(),
	title: text().notNull(),
	intro: text().default('').notNull(),
	thankYou: text("thank_you").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_46c50287d5add6aedc3ae3da").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_874b127d56fb9ed88c01d7aa"
		}).onDelete("cascade"),
]);

export const teamchatMessagesInMigrationFull01 = migrationFull01.table("teamchat_messages", {
	id: text().primaryKey().notNull(),
	channelId: text("channel_id").notNull(),
	threadId: text("thread_id"),
	authorId: text("author_id"),
	authorName: text("author_name").default('').notNull(),
	kind: text().default('user').notNull(),
	via: text().default('').notNull(),
	body: text().notNull(),
	mentions: text().default('[]').notNull(),
	meta: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	replyCount: bigint("reply_count", { mode: "number" }).default(0).notNull(),
	lastReplyAt: text("last_reply_at"),
	editedAt: text("edited_at"),
	deletedAt: text("deleted_at"),
	pinnedAt: text("pinned_at"),
	pinnedBy: text("pinned_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_45544eb5bc1c5002d4c4724f").using("btree", table.channelId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_dd90a4a87ae86cd95289deee").using("btree", table.createdAt.asc().nullsLast()),
	index("teamchat_messages_pins").using("btree", table.channelId.asc().nullsFirst()).where(sql`(NOT (pinned_at IS NULL))`),
	index("teamchat_messages_thread").using("btree", table.threadId.asc().nullsFirst(), table.createdAt.asc().nullsFirst()).where(sql`(NOT (thread_id IS NULL))`),
	foreignKey({
			columns: [table.channelId],
			foreignColumns: [teamchatChannelsInMigrationFull01.id],
			name: "fk_505df5624653d9a093469d66"
		}).onDelete("cascade"),
]);

export const teamchatFilesInMigrationFull01 = migrationFull01.table("teamchat_files", {
	id: text().primaryKey().notNull(),
	channelId: text("channel_id").notNull(),
	messageId: text("message_id"),
	uploaderId: text("uploader_id"),
	name: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	file: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c1643158b76072dd2370f6f6").using("btree", table.messageId.asc().nullsLast()),
	foreignKey({
			columns: [table.messageId],
			foreignColumns: [teamchatMessagesInMigrationFull01.id],
			name: "fk_d10edecae7df94bd3a9e45e4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.channelId],
			foreignColumns: [teamchatChannelsInMigrationFull01.id],
			name: "fk_8a880c3336fa4562c26520e7"
		}).onDelete("cascade"),
]);

export const teamchatSettingsInMigrationFull01 = migrationFull01.table("teamchat_settings", {
	scope: text().primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
});

export const ticketEventsInMigrationFull01 = migrationFull01.table("ticket_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	ticketId: text("ticket_id").notNull(),
	type: text().notNull(),
	body: text().default('').notNull(),
	userId: text("user_id"),
	messageId: text("message_id"),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a8d6c2a3fb856ecf159506be").using("btree", table.ticketId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("ticket_events_message").using("btree", table.messageId.asc().nullsFirst()).where(sql`(NOT (message_id IS NULL))`),
	foreignKey({
			columns: [table.ticketId],
			foreignColumns: [ticketsInMigrationFull01.id],
			name: "fk_ffce4135680c5c7a6b818bbd"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_85895a6f76394be45994c216"
		}).onDelete("cascade"),
]);

export const telephonySettingsInMigrationFull01 = migrationFull01.table("telephony_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	authToken: text("auth_token"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4c9ac04f316735b82776401f"
		}).onDelete("cascade"),
]);

export const templateApplicationsInMigrationFull01 = migrationFull01.table("template_applications", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	templateId: text("template_id").notNull(),
	appliedBy: text("applied_by"),
	summary: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_46a085cc6d147e82b07c2482").using("btree", table.locationId.asc().nullsLast(), table.templateId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dfad42cd81a1c548396c371c"
		}).onDelete("cascade"),
]);

export const ticketsInMigrationFull01 = migrationFull01.table("tickets", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	number: bigint({ mode: "number" }).notNull(),
	subject: text().notNull(),
	description: text().default('').notNull(),
	pipelineId: text("pipeline_id").notNull(),
	stageId: text("stage_id").notNull(),
	statusKind: text("status_kind").default('new').notNull(),
	priority: text().default('normal').notNull(),
	category: text().default('').notNull(),
	tags: text().default('[]').notNull(),
	ownerId: text("owner_id"),
	teamId: text("team_id"),
	contactId: text("contact_id"),
	companyId: text("company_id"),
	conversationId: text("conversation_id"),
	source: text().default('manuell').notNull(),
	channel: text().default('').notNull(),
	dueAt: text("due_at"),
	callId: text("call_id"),
	formSubmissionId: text("form_submission_id"),
	firstResponseDueAt: text("first_response_due_at"),
	firstResponseWarnAt: text("first_response_warn_at"),
	firstResponseAt: text("first_response_at"),
	resolutionDueAt: text("resolution_due_at"),
	resolutionWarnAt: text("resolution_warn_at"),
	resolvedAt: text("resolved_at"),
	closedAt: text("closed_at"),
	slaPausedAt: text("sla_paused_at"),
	slaFirstState: text("sla_first_state").default('').notNull(),
	slaResolutionState: text("sla_resolution_state").default('').notNull(),
	mergedInto: text("merged_into"),
	csatDueAt: text("csat_due_at"),
	csatSentAt: text("csat_sent_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	csatScore: bigint("csat_score", { mode: "number" }),
	csatComment: text("csat_comment").default('').notNull(),
	csatAt: text("csat_at"),
	createdBy: text("created_by"),
	lastCustomerAt: text("last_customer_at"),
	lastAgentAt: text("last_agent_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	externalSource: text("external_source"),
	externalId: text("external_id"),
}, (table) => [
	index("i_60a00359f5ba659ee76d997a").using("btree", table.locationId.asc().nullsLast(), table.statusKind.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_71faaef9967d1f1926038863").using("btree", table.contactId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	uniqueIndex("i_b062e623faef3f7ad3aaa3c9").using("btree", table.locationId.asc().nullsLast(), table.number.asc().nullsLast()),
	index("i_bd6b3b54e69e709fefa8dc97").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast(), table.id.asc().nullsLast()),
	index("i_d13dca38626de295438690f6").using("btree", table.ownerId.asc().nullsLast(), table.statusKind.asc().nullsLast()),
	index("ix_tickets_csat_due").using("btree", table.csatDueAt.asc().nullsFirst()).where(sql`(NOT (csat_due_at IS NULL))`),
	index("ix_tickets_running").using("btree", table.locationId.asc().nullsFirst()).where(sql`((merged_into IS NULL) AND (status_kind = ANY (ARRAY['new'::text, 'open'::text, 'waiting'::text])))`),
	uniqueIndex("tickets_external").using("btree", table.locationId.asc().nullsFirst(), table.externalSource.asc().nullsFirst(), table.externalId.asc().nullsFirst()).where(sql`(NOT (external_id IS NULL))`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_f0b83f68f33a08ddc85a719f"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f56cbf454d104850b65817fc"
		}).onDelete("cascade"),
]);

export const tixEventsInMigrationFull01 = migrationFull01.table("tix_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	venue: text().default('').notNull(),
	startsAt: text("starts_at").notNull(),
	endsAt: text("ends_at"),
	currency: text().default('EUR').notNull(),
	taxRate: doublePrecision("tax_rate"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_36a0c4c2c13b772521cbe287").using("btree", table.locationId.asc().nullsLast(), table.startsAt.asc().nullsLast()),
	uniqueIndex("i_370a20a15ed4464f62cbd303").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3ad224927477f6375da6967d"
		}).onDelete("cascade"),
]);

export const tixTypesInMigrationFull01 = migrationFull01.table("tix_types", {
	id: text().primaryKey().notNull(),
	eventId: text("event_id").notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	quota: bigint({ mode: "number" }),
	saleStart: text("sale_start"),
	saleEnd: text("sale_end"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxPerOrder: bigint("max_per_order", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_159ee324d4f68bb4bdf0fa0e").using("btree", table.eventId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f860eb9ea4502bc0e46d83f9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [tixEventsInMigrationFull01.id],
			name: "fk_163df67043998433f2a96178"
		}).onDelete("cascade"),
]);

export const tixTicketsInMigrationFull01 = migrationFull01.table("tix_tickets", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	eventId: text("event_id").notNull(),
	typeId: text("type_id").notNull(),
	orderId: text("order_id").notNull(),
	token: text().notNull(),
	code: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).default(0).notNull(),
	status: text().notNull(),
	checkedInAt: text("checked_in_at"),
	checkedInBy: text("checked_in_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_1a4ff1fb7b9a4b4ed1546b43").using("btree", table.eventId.asc().nullsLast(), table.typeId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_49d2cad1c1e1e31893ed5c11").using("btree", table.orderId.asc().nullsLast()),
	uniqueIndex("i_e895c11c616dffef4ac9459a").using("btree", table.token.asc().nullsLast()),
	index("i_fe494270409417cfb6e90c37").using("btree", table.locationId.asc().nullsLast(), table.code.asc().nullsLast()),
	foreignKey({
			columns: [table.orderId],
			foreignColumns: [tixOrdersInMigrationFull01.id],
			name: "fk_27960f5a6046365523d1f189"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.typeId],
			foreignColumns: [tixTypesInMigrationFull01.id],
			name: "fk_44b12dba702d5e181a25aa7a"
		}),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [tixEventsInMigrationFull01.id],
			name: "fk_02736783dfee727703f918e2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7be392badd675ad21b1ed2db"
		}).onDelete("cascade"),
]);

export const tixOrdersInMigrationFull01 = migrationFull01.table("tix_orders", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	eventId: text("event_id").notNull(),
	token: text().notNull(),
	contactId: text("contact_id"),
	name: text().default('').notNull(),
	email: text().default('').notNull(),
	status: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalCents: bigint("total_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	paySessionId: text("pay_session_id"),
	invoiceId: text("invoice_id"),
	expiresAt: text("expires_at").notNull(),
	createdAt: text("created_at").notNull(),
	paidAt: text("paid_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1005581e5ca8ddcc408b700b").using("btree", table.status.asc().nullsLast(), table.expiresAt.asc().nullsLast()),
	index("i_74734a31f6915540c4eb8dd5").using("btree", table.eventId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_d99ac5be8a57256f5d5fc63c").using("btree", table.token.asc().nullsLast()),
	index("i_e43b57b824a96c0e76e2f9d4").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_8e30919738c02833a23d2a02"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [tixEventsInMigrationFull01.id],
			name: "fk_fcdf4cc69b5841dafd4c9efd"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c0d269c5d061067649013e74"
		}).onDelete("cascade"),
]);

export const todoistLinksInMigrationFull01 = migrationFull01.table("todoist_links", {
	taskId: text("task_id").primaryKey().notNull(),
	todoistId: text("todoist_id"),
	locationId: text("location_id").notNull(),
	projectId: text("project_id"),
	status: text().default('active').notNull(),
	localHash: text("local_hash"),
	remoteHash: text("remote_hash"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	syncedDone: bigint("synced_done", { mode: "number" }).default(0).notNull(),
	localChangedAt: text("local_changed_at"),
	remoteUpdatedAt: text("remote_updated_at"),
	syncedAt: text("synced_at"),
	pendingUuid: text("pending_uuid"),
	pendingTempId: text("pending_temp_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	failCount: bigint("fail_count", { mode: "number" }).default(0).notNull(),
	lastError: text("last_error"),
	createdAt: text("created_at").notNull(),
	sectionId: text("section_id"),
}, (table) => [
	index("i_9a46ad5fb5276a1f068d8918").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	uniqueIndex("i_c0d6d7b3a90e8cc3d16b3c6b").using("btree", table.todoistId.asc().nullsLast()),
]);

export const todoistLogInMigrationFull01 = migrationFull01.table("todoist_log", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	id: bigint({ mode: "number" }).primaryKey().notNull(),
	at: text().notNull(),
	level: text().notNull(),
	message: text().notNull(),
	taskId: text("task_id"),
	todoistId: text("todoist_id"),
});

export const ticketPipelinesInMigrationFull01 = migrationFull01.table("ticket_pipelines", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	stages: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_674503e6ba6e258c5707b774"
		}).onDelete("cascade"),
]);

export const trackedLinksInMigrationFull01 = migrationFull01.table("tracked_links", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	messageId: text("message_id").notNull(),
	contactId: text("contact_id"),
	url: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	clicks: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	machineClicks: bigint("machine_clicks", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_38c6bd503e00107bece52ed9").using("btree", table.createdAt.asc().nullsLast()),
	index("i_6a30cf9ab64ee62b97c310d8").using("btree", table.messageId.asc().nullsLast()),
]);

export const umzugConnectionsInMigrationFull01 = migrationFull01.table("umzug_connections", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	source: text().notNull(),
	label: text().default('').notNull(),
	account: text().notNull(),
	secretSealed: text("secret_sealed").notNull(),
	hint: text().default('').notNull(),
	meta: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_6ea8756ed721d022f1ae20e1").using("btree", table.locationId.asc().nullsLast(), table.source.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_649ec4334583d171ec84da0b"
		}).onDelete("cascade"),
]);

export const triggerLinkClicksInMigrationFull01 = migrationFull01.table("trigger_link_clicks", {
	linkId: text("link_id").notNull(),
	contactId: text("contact_id"),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.linkId],
			foreignColumns: [triggerLinksInMigrationFull01.id],
			name: "fk_23c5830589f0008baf4ca834"
		}).onDelete("cascade"),
]);

export const umzugFilesInMigrationFull01 = migrationFull01.table("umzug_files", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	source: text().notNull(),
	kind: text().notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	file: text().notNull(),
	meta: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_221958a12bd4b50e4a4c2569").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2921352d718264752ba5203c"
		}).onDelete("cascade"),
]);

export const umzugJobsInMigrationFull01 = migrationFull01.table("umzug_jobs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	source: text().notNull(),
	kind: text().notNull(),
	status: text().notNull(),
	origin: text().default('api').notNull(),
	connectionId: text("connection_id"),
	fileIds: text("file_ids").default('[]').notNull(),
	parts: text().default('[]').notNull(),
	options: text().default('{}').notNull(),
	mapping: text().default('{}').notNull(),
	progress: text().default('{}').notNull(),
	result: text(),
	log: text().default('[]').notNull(),
	warnings: text().default('[]').notNull(),
	error: text(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	finishedAt: text("finished_at"),
	undoneAt: text("undone_at"),
}, (table) => [
	index("i_2983bf1db21c114cb6cbdc27").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_efd73903a2549d55d9dd4592"
		}).onDelete("cascade"),
]);

export const undoEntriesInMigrationFull01 = migrationFull01.table("undo_entries", {
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).primaryKey().notNull(),
	id: text().notNull(),
	locationId: text("location_id").notNull(),
	at: text().notNull(),
	userId: text("user_id"),
	actor: text().default('').notNull(),
	actorKind: text("actor_kind").default('user').notNull(),
	actorRef: text("actor_ref").default('').notNull(),
	via: text().default('').notNull(),
	requestId: text("request_id").notNull(),
	kind: text().default('change').notNull(),
	action: text().notNull(),
	entity: text().notNull(),
	entityId: text("entity_id").notNull(),
	area: text().default('').notNull(),
	label: text().default('').notNull(),
	groupLabel: text("group_label").default('').notNull(),
	contactId: text("contact_id"),
	snapBefore: text("snap_before"),
	snapAfter: text("snap_after"),
	afterFp: text("after_fp").default('').notNull(),
	changes: text().default('[]').notNull(),
	meta: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	deep: bigint({ mode: "number" }).default(0).notNull(),
	notice: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	restorable: bigint({ mode: "number" }).default(1).notNull(),
	reason: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	removes: bigint({ mode: "number" }).default(0).notNull(),
	revertsId: text("reverts_id"),
	undoneAt: text("undone_at"),
	undoneBy: text("undone_by"),
}, (table) => [
	index("i_01826b1eae85bfdaa10087c4").using("btree", table.requestId.asc().nullsLast()),
	uniqueIndex("i_3e0c2cd6a2322b8b87b0f496").using("btree", table.id.asc().nullsLast()),
	index("i_3fd95c1014564ad75c60cbc3").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_ee8f4e3147529659ca7c7339").using("btree", table.locationId.asc().nullsLast(), table.actorRef.asc().nullsLast(), table.seq.asc().nullsLast()),
	index("undo_contact").using("btree", table.locationId.asc().nullsFirst(), table.contactId.asc().nullsFirst()).where(sql`(NOT (contact_id IS NULL))`),
	index("undo_trash").using("btree", table.locationId.asc().nullsFirst(), table.seq.asc().nullsFirst()).where(sql`(removes = 1)`),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9d00956145510b69313f0ae9"
		}).onDelete("cascade"),
]);

export const userRoleTemplatesInMigrationFull01 = migrationFull01.table("user_role_templates", {
	userId: text("user_id").primaryKey().notNull(),
	templateId: text("template_id").notNull(),
	assignedAt: text("assigned_at").notNull(),
}, (table) => [
	index("i_e710ec1dbab298fd4ceacfa0").using("btree", table.templateId.asc().nullsLast()),
	foreignKey({
			columns: [table.templateId],
			foreignColumns: [roleTemplatesInMigrationFull01.id],
			name: "fk_575b76e3a4ef389c4ff61430"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_18a7c4580bd82b303dabf8d1"
		}).onDelete("cascade"),
]);

export const uploadsInMigrationFull01 = migrationFull01.table("uploads", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	file: text().notNull(),
	mime: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	createdAt: text("created_at").notNull(),
});

export const undoSettingsInMigrationFull01 = migrationFull01.table("undo_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	retentionDays: bigint("retention_days", { mode: "number" }).default(30).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e3e2ca86c3df63e1246c55f5"
		}).onDelete("cascade"),
]);

export const videoJobsInMigrationFull01 = migrationFull01.table("video_jobs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().default('clips').notNull(),
	title: text().default('').notNull(),
	sourceType: text("source_type").notNull(),
	sourceUrl: text("source_url"),
	sourceName: text("source_name"),
	uploadId: text("upload_id"),
	options: text().default('{}').notNull(),
	status: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	progress: bigint({ mode: "number" }).default(0).notNull(),
	stage: text().default('').notNull(),
	error: text(),
	osJobId: text("os_job_id"),
	hookHash: text("hook_hash"),
	hookSealed: text("hook_sealed"),
	webhookAt: text("webhook_at"),
	contactId: text("contact_id"),
	userId: text("user_id"),
	origin: text().default('manuell').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	polledAt: text("polled_at"),
	completedAt: text("completed_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_3cf4f971f6f65db7556714a9").using("btree", table.hookHash.asc().nullsLast()),
	index("i_f359190d5c2e36bf5962badb").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_fb5ca7c46b5b325fa8e6855c").using("btree", table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_9e1d4a599b4c049a7545dcba"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dea98c06b8475f0cf9ca172e"
		}).onDelete("cascade"),
]);

export const userPrefsInMigrationFull01 = migrationFull01.table("user_prefs", {
	userId: text("user_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_29347aefaedb04553566a783"
		}).onDelete("cascade"),
]);

export const videoJobPlansInMigrationFull01 = migrationFull01.table("video_job_plans", {
	jobId: text("job_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kinds: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autopilot: bigint({ mode: "number" }).default(0).notNull(),
	feedId: text("feed_id"),
	itemId: text("item_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	done: bigint({ mode: "number" }).default(0).notNull(),
	note: text(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_65557633f890e9dbfd5912b2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.jobId],
			foreignColumns: [videoJobsInMigrationFull01.id],
			name: "fk_018f543e381f443201f550f8"
		}).onDelete("cascade"),
]);

export const videoAutopilotInMigrationFull01 = migrationFull01.table("video_autopilot", {
	locationId: text("location_id").primaryKey().notNull(),
	settings: text().default('{}').notNull(),
	state: text().default('{}').notNull(),
	userId: text("user_id"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_95034135ef9bea2b6d616ad3"
		}).onDelete("cascade"),
]);

export const videoClipsInMigrationFull01 = migrationFull01.table("video_clips", {
	id: text().primaryKey().notNull(),
	jobId: text("job_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	osIndex: bigint("os_index", { mode: "number" }).notNull(),
	videoPath: text("video_path").notNull(),
	startS: doublePrecision("start_s"),
	endS: doublePrecision("end_s"),
	duration: doublePrecision(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	score: bigint({ mode: "number" }),
	reason: text().default('').notNull(),
	hook: text().default('').notNull(),
	title: text().default('').notNull(),
	description: text().default('').notNull(),
	hashtags: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	edited: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('ready').notNull(),
	ops: text().default('[]').notNull(),
	opStatus: text("op_status").default('').notNull(),
	opError: text("op_error"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	planned: bigint({ mode: "number" }).default(0).notNull(),
	plannedAt: text("planned_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	docSaved: bigint("doc_saved", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_93758ea7aaa25a5954327cf0").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_f37bc529d8a8b597f377048c").using("btree", table.jobId.asc().nullsLast(), table.osIndex.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d3f5ee6885d7ccac84a4fc8e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.jobId],
			foreignColumns: [videoJobsInMigrationFull01.id],
			name: "fk_f69e8a3e91f25fa1438330c2"
		}).onDelete("cascade"),
]);

export const videoUploadsInMigrationFull01 = migrationFull01.table("video_uploads", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	file: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	received: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('open').notNull(),
	jobId: text("job_id"),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a91e400c439c8e9fb8080205"
		}).onDelete("cascade"),
]);

export const videoTranscriptsInMigrationFull01 = migrationFull01.table("video_transcripts", {
	jobId: text("job_id").primaryKey().notNull(),
	text: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.jobId],
			foreignColumns: [videoJobsInMigrationFull01.id],
			name: "fk_4b8918d26838a4232b2e4812"
		}).onDelete("cascade"),
]);

export const videoRecycleInMigrationFull01 = migrationFull01.table("video_recycle", {
	id: text().primaryKey().notNull(),
	jobId: text("job_id").notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	status: text().notNull(),
	content: text().default('{}').notNull(),
	error: text(),
	language: text().default('auto').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	edited: bigint({ mode: "number" }).default(0).notNull(),
	appliedRef: text("applied_ref"),
	appliedUrl: text("applied_url"),
	appliedLabel: text("applied_label"),
	appliedAt: text("applied_at"),
	origin: text().default('manuell').notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_1354666bb0054b2d7b432cd5").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_3e6c606bacf0a273d23369fb").using("btree", table.jobId.asc().nullsLast(), table.kind.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d5f7da896235bbe8d4ebeed9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.jobId],
			foreignColumns: [videoJobsInMigrationFull01.id],
			name: "fk_836480d323e927a1e1b3c5dc"
		}).onDelete("cascade"),
]);

export const voiceAiOutboundInMigrationFull01 = migrationFull01.table("voice_ai_outbound", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	callId: text("call_id"),
	callSid: text("call_sid"),
	goal: text().default('qualify').notNull(),
	script: text().default('').notNull(),
	greeting: text().default('').notNull(),
	voicemailText: text("voicemail_text").default('').notNull(),
	fromNumber: text("from_number").default('').notNull(),
	toNumber: text("to_number").default('').notNull(),
	status: text().default('queued').notNull(),
	result: text().default('').notNull(),
	answeredBy: text("answered_by").default('').notNull(),
	sessionId: text("session_id"),
	summary: text().default('').notNull(),
	error: text().default('').notNull(),
	runId: text("run_id"),
	workflowId: text("workflow_id"),
	createdAt: text("created_at").notNull(),
	endedAt: text("ended_at"),
}, (table) => [
	index("i_5af7b804c63853050d668f1e").using("btree", table.callId.asc().nullsLast()),
	index("i_bfba4ed009b18eaeca22e167").using("btree", table.endedAt.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_e8625cbd6b0cefde41b7091b").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_342b788859c967224ecd5ca1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f66d260c127b137257162786"
		}).onDelete("cascade"),
]);

export const videoTasksInMigrationFull01 = migrationFull01.table("video_tasks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	title: text().default('').notNull(),
	status: text().notNull(),
	busy: text(),
	input: text().default('{}').notNull(),
	result: text().default('{}').notNull(),
	error: text(),
	osRef: text("os_ref"),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_f4665264e13283988b9dac09").using("btree", table.locationId.asc().nullsLast(), table.kind.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dced6d8ded9b5be64de9a2fd"
		}).onDelete("cascade"),
]);

export const voiceAiOutboundSettingsInMigrationFull01 = migrationFull01.table("voice_ai_outbound_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6a6cd5d2f28ba7c54fe176e4"
		}).onDelete("cascade"),
]);

export const videoTestimonialsInMigrationFull01 = migrationFull01.table("video_testimonials", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	email: text().default('').notNull(),
	text: text().default('').notNull(),
	file: text(),
	mime: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('uploading').notNull(),
	tokenHash: text("token_hash"),
	consentAt: text("consent_at").notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_bfbd96d3afc34ecad079fe3f").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_93bbb9854e2b6a9d80b4f306"
		}).onDelete("cascade"),
]);

export const videoPostsInMigrationFull01 = migrationFull01.table("video_posts", {
	id: text().primaryKey().notNull(),
	clipId: text("clip_id").notNull(),
	locationId: text("location_id").notNull(),
	socialPostId: text("social_post_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	channels: bigint({ mode: "number" }).default(0).notNull(),
	type: text().notNull(),
	publishAt: text("publish_at").notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_b63894ba937b4ad252d4ca34").using("btree", table.locationId.asc().nullsLast(), table.publishAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f17df07bc5171b88d96faa64"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.clipId],
			foreignColumns: [videoClipsInMigrationFull01.id],
			name: "fk_f8ff54728b079c864860d4e6"
		}).onDelete("cascade"),
]);

export const webauthnCredentialsInMigrationFull01 = migrationFull01.table("webauthn_credentials", {
	id: text().primaryKey().notNull(),
	credentialId: text("credential_id").notNull(),
	userId: text("user_id").notNull(),
	name: text().notNull(),
	publicKey: text("public_key").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	alg: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	signCount: bigint("sign_count", { mode: "number" }).default(0).notNull(),
	transports: text().default('[]').notNull(),
	rpId: text("rp_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	backedUp: bigint("backed_up", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
}, (table) => [
	index("i_58ef7996a18a62a9d42b17a9").using("btree", table.userId.asc().nullsLast()),
	uniqueIndex("i_976fba354fd2b67e0a50e5cb").using("btree", table.credentialId.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_e28842d7e96e55f5cdf4c380"
		}).onDelete("cascade"),
]);

export const webinarRegistrationsInMigrationFull01 = migrationFull01.table("webinar_registrations", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	webinarId: text("webinar_id").notNull(),
	contactId: text("contact_id").notNull(),
	sessionStart: text("session_start").notNull(),
	sessionKind: text("session_kind").default('fixed').notNull(),
	tz: text().default('').notNull(),
	source: text().default('page').notNull(),
	status: text().default('registered').notNull(),
	consentAt: text("consent_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	smsConsent: bigint("sms_consent", { mode: "number" }).default(0).notNull(),
	attendedAt: text("attended_at"),
	firstOff: doublePrecision("first_off"),
	lastOff: doublePrecision("last_off"),
	watchedS: doublePrecision("watched_s").default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	watchPct: bigint("watch_pct", { mode: "number" }).default(0).notNull(),
	lastSeenAt: text("last_seen_at"),
	leftAt: text("left_at"),
	finalizedAt: text("finalized_at"),
	ctaClickedAt: text("cta_clicked_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ctaClicks: bigint("cta_clicks", { mode: "number" }).default(0).notNull(),
	purchasedAt: text("purchased_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	purchaseCents: bigint("purchase_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	purchaseCount: bigint("purchase_count", { mode: "number" }).default(0).notNull(),
	replayAt: text("replay_at"),
	replayPosS: doublePrecision("replay_pos_s").default(0).notNull(),
	replayWatchedS: doublePrecision("replay_watched_s").default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_39cc20e801b742ae1321d271").using("btree", table.webinarId.asc().nullsLast(), table.lastSeenAt.asc().nullsLast()),
	index("i_5783d4785778f8774d87c4a5").using("btree", table.webinarId.asc().nullsLast(), table.sessionStart.asc().nullsLast()),
	index("i_bfbf8f3bc014c35a2ada95f1").using("btree", table.contactId.asc().nullsLast()),
	index("i_de215693f01deaeb35a17895").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	uniqueIndex("i_e482632c46c105c996f7954a").using("btree", table.webinarId.asc().nullsLast(), table.contactId.asc().nullsLast(), table.sessionStart.asc().nullsLast()),
	index("i_f3a320a676da9dc1ee51f579").using("btree", table.finalizedAt.asc().nullsLast(), table.sessionStart.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_fbaa74a494bff271f5395063"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.webinarId],
			foreignColumns: [webinarsInMigrationFull01.id],
			name: "fk_e1690a3dfd0db8f372c35e01"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e263e0130030244c19f504da"
		}).onDelete("cascade"),
]);

export const voiceTurnsInMigrationFull01 = migrationFull01.table("voice_turns", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	callSid: text("call_sid").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	n: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	sttMs: bigint("stt_ms", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	llmMs: bigint("llm_ms", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ttsMs: bigint("tts_ms", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totalMs: bigint("total_ms", { mode: "number" }),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	interrupted: bigint({ mode: "number" }).default(0).notNull(),
	transport: text().default('').notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_1b6545fe70d1fe5bf7941194").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_846d132c46d93f02a5158226").using("btree", table.callSid.asc().nullsLast()),
	index("i_a1676a246b931cf66a37363c").using("btree", table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9e862095863a756c80d80c3d"
		}).onDelete("cascade"),
]);

export const webauthnChallengesInMigrationFull01 = migrationFull01.table("webauthn_challenges", {
	id: text().primaryKey().notNull(),
	challenge: text().notNull(),
	purpose: text().notNull(),
	userId: text("user_id"),
	rpId: text("rp_id").notNull(),
	origin: text().notNull(),
	expiresAt: text("expires_at").notNull(),
});

export const voiceSettingsInMigrationFull01 = migrationFull01.table("voice_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f3c3ab60c65de8c44c49898c"
		}).onDelete("cascade"),
]);

export const voiceAiSettingsInMigrationFull01 = migrationFull01.table("voice_ai_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_16195d017673d8d37b1a2c7a"
		}).onDelete("cascade"),
]);

export const webinarQuestionsInMigrationFull01 = migrationFull01.table("webinar_questions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	webinarId: text("webinar_id").notNull(),
	registrationId: text("registration_id").notNull(),
	contactId: text("contact_id").notNull(),
	sessionStart: text("session_start").notNull(),
	offsetS: doublePrecision("offset_s"),
	body: text().notNull(),
	messageId: text("message_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_0f4163ad7f06caa6e9586a72").using("btree", table.registrationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_8f772ab28f3f2c3444496c3b").using("btree", table.webinarId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_50ebf2056c5d9268602534b3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.registrationId],
			foreignColumns: [webinarRegistrationsInMigrationFull01.id],
			name: "fk_4e8986ccbe9949cf7112a380"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.webinarId],
			foreignColumns: [webinarsInMigrationFull01.id],
			name: "fk_50ef3f555ca1c29c645f5a3b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_12eff8bac1a54897ab628d32"
		}).onDelete("cascade"),
]);

export const wfaiRunsInMigrationFull01 = migrationFull01.table("wfai_runs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	workflowId: text("workflow_id"),
	mode: text().default('create').notNull(),
	prompt: text().default('').notNull(),
	status: text().default('ok').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(1).notNull(),
	error: text().default('').notNull(),
	model: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	tokens: bigint({ mode: "number" }).default(0).notNull(),
	result: text().default('{}').notNull(),
	appliedWorkflowId: text("applied_workflow_id"),
	appliedAt: text("applied_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_12e60499a3ed15d85e52a988").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_4070d4565edf8ada605e0a2e"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_515952e77907d1fdee217ee9"
		}).onDelete("cascade"),
]);

export const webinarUploadsInMigrationFull01 = migrationFull01.table("webinar_uploads", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	webinarId: text("webinar_id").notNull(),
	name: text().notNull(),
	file: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	size: bigint({ mode: "number" }).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	received: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('open').notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_98f5e43e84c2a7992bf0d849").using("btree", table.webinarId.asc().nullsLast()),
	foreignKey({
			columns: [table.webinarId],
			foreignColumns: [webinarsInMigrationFull01.id],
			name: "fk_d4f6c32afb3d314a659e9bc8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5c0e80177c66393538625413"
		}).onDelete("cascade"),
]);

export const werkstattNoticesInMigrationFull01 = migrationFull01.table("werkstatt_notices", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	buildId: text("build_id"),
	kind: text().notNull(),
	title: text().notNull(),
	body: text().default('').notNull(),
	url: text().default('').notNull(),
	readAt: text("read_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_cc8329c5103516007cd4a8e6").using("btree", table.userId.asc().nullsLast(), table.readAt.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_0c5f8aaad8884c1da1183f32"
		}).onDelete("cascade"),
]);

export const webinarsInMigrationFull01 = migrationFull01.table("webinars", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	slug: text().notNull(),
	title: text().notNull(),
	description: text().default('').notNull(),
	presenterName: text("presenter_name").default('').notNull(),
	presenterPhoto: text("presenter_photo").default('').notNull(),
	video: text().default('{"type":"none"}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	durationS: bigint("duration_s", { mode: "number" }).default(0).notNull(),
	status: text().default('draft').notNull(),
	schedule: text().default('{}').notNull(),
	settings: text().default('{}').notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_3f01285e3454138180ee3d20").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	uniqueIndex("i_7b14314da91a9d14de39056f").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b7d9a4fb515d9c4e7d60c44e"
		}).onDelete("cascade"),
]);

export const wfxCronInMigrationFull01 = migrationFull01.table("wfx_cron", {
	workflowId: text("workflow_id").primaryKey().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lastWall: bigint("last_wall", { mode: "number" }).notNull(),
	pending: text(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_bdde96cb73387c87bf0fa2df"
		}).onDelete("cascade"),
]);

export const wikiSpacesInMigrationFull01 = migrationFull01.table("wiki_spaces", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	icon: text().default('').notNull(),
	description: text().default('').notNull(),
	teamAccess: text("team_access").default('edit').notNull(),
	ownerId: text("owner_id"),
	ownerName: text("owner_name").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_71ce902bc959f240f8b0a391").using("btree", table.locationId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ec613cb46481be9d1a3db1d0"
		}).onDelete("cascade"),
]);

export const wfxFormPartialsInMigrationFull01 = migrationFull01.table("wfx_form_partials", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	formId: text("form_id").notNull(),
	key: text().notNull(),
	data: text().notNull(),
	page: text().default('').notNull(),
	status: text().default('open').notNull(),
	startedAt: text("started_at").notNull(),
	lastAt: text("last_at").notNull(),
}, (table) => [
	uniqueIndex("i_0fc557ff20c36948864b71e3").using("btree", table.formId.asc().nullsLast(), table.key.asc().nullsLast()),
	index("i_54a8be811720e02753046a51").using("btree", table.status.asc().nullsLast(), table.lastAt.asc().nullsLast()),
	foreignKey({
			columns: [table.formId],
			foreignColumns: [formsInMigrationFull01.id],
			name: "fk_cf2c43194663b088c4165231"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_bf8ea9e01eda88c48e7e52d7"
		}).onDelete("cascade"),
]);

export const wikiSharesInMigrationFull01 = migrationFull01.table("wiki_shares", {
	id: text().primaryKey().notNull(),
	pageId: text("page_id").notNull(),
	locationId: text("location_id").notNull(),
	tokenHash: text("token_hash").notNull(),
	tokenSealed: text("token_sealed").notNull(),
	label: text().default('').notNull(),
	createdBy: text("created_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
	revokedAt: text("revoked_at"),
	lastUsedAt: text("last_used_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	uniqueIndex("i_1d8b5eb762e72dc5b5e7514f").using("btree", table.tokenHash.asc().nullsLast()),
	index("i_2bf13b29a450f494143d1125").using("btree", table.pageId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_85c7b1e69fcd88b36f6f124f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [wikiPagesInMigrationFull01.id],
			name: "fk_27eae09297a81f740dc4e1e8"
		}).onDelete("cascade"),
]);

export const wikiCommentsInMigrationFull01 = migrationFull01.table("wiki_comments", {
	id: text().primaryKey().notNull(),
	pageId: text("page_id").notNull(),
	locationId: text("location_id").notNull(),
	parentId: text("parent_id"),
	body: text().notNull(),
	quote: text().default('').notNull(),
	mentions: text().default('[]').notNull(),
	authorId: text("author_id"),
	authorName: text("author_name").default('').notNull(),
	via: text().default('').notNull(),
	resolvedAt: text("resolved_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_68f5bab0f1e0968de1271253").using("btree", table.pageId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_76fb920b7c0611e10fb0bfd3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [wikiPagesInMigrationFull01.id],
			name: "fk_480cad39b46bf6384a16ab87"
		}).onDelete("cascade"),
]);

export const wikiPagesInMigrationFull01 = migrationFull01.table("wiki_pages", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	spaceId: text("space_id").notNull(),
	parentId: text("parent_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	title: text().notNull(),
	icon: text().default('').notNull(),
	body: text().default('').notNull(),
	text: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).default(1).notNull(),
	trashedAt: text("trashed_at"),
	kbArticleId: text("kb_article_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	kbVersion: bigint("kb_version", { mode: "number" }),
	createdBy: text("created_by"),
	createdByName: text("created_by_name").default('').notNull(),
	updatedBy: text("updated_by"),
	updatedByName: text("updated_by_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_45de0c9a9ed3bf1997158652").using("btree", table.locationId.asc().nullsLast(), table.title.asc().nullsLast()),
	index("i_b1a797b8b96fbe1e0700ee67").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_f59754f8423b570c1448df6f").using("btree", table.spaceId.asc().nullsLast(), table.parentId.asc().nullsLast(), table.position.asc().nullsLast()),
	index("wiki_pages_trash").using("btree", table.trashedAt.asc().nullsFirst()).where(sql`(NOT (trashed_at IS NULL))`),
	foreignKey({
			columns: [table.spaceId],
			foreignColumns: [wikiSpacesInMigrationFull01.id],
			name: "fk_4b882b4c323fbeb6f73bfab8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d87a9d3ecb780ddc17d5e717"
		}).onDelete("cascade"),
]);

export const wikiVersionsInMigrationFull01 = migrationFull01.table("wiki_versions", {
	id: text().primaryKey().notNull(),
	pageId: text("page_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rev: bigint({ mode: "number" }).notNull(),
	title: text().notNull(),
	body: text().notNull(),
	authorId: text("author_id"),
	authorName: text("author_name").default('').notNull(),
	via: text().default('').notNull(),
	note: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	savedAt: text("saved_at").notNull(),
}, (table) => [
	index("i_ef7e0426177c038339138ea2").using("btree", table.pageId.asc().nullsLast(), table.rev.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1145ab11eb6be81675c61cfc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [wikiPagesInMigrationFull01.id],
			name: "fk_c6c6d38529fa2c330c93c196"
		}).onDelete("cascade"),
]);

export const workflowRunsInMigrationFull01 = migrationFull01.table("workflow_runs", {
	id: text().primaryKey().notNull(),
	workflowId: text("workflow_id").notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	status: text().notNull(),
	cursor: text().default('[0]').notNull(),
	event: text().default('{}').notNull(),
	nextRunAt: text("next_run_at"),
	log: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	vars: text().default('{}').notNull(),
}, (table) => [
	index("i_cfb31d039d133ec04d99f119").using("btree", table.workflowId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	index("i_ecba91fb27dba48d10b29367").using("btree", table.status.asc().nullsLast(), table.nextRunAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_94086003bba09ecbbe3ac88d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_76b042277ec6ccc8d958430f"
		}).onDelete("cascade"),
]);

export const workflowVersionsInMigrationFull01 = migrationFull01.table("workflow_versions", {
	id: text().primaryKey().notNull(),
	workflowId: text("workflow_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).notNull(),
	name: text().notNull(),
	trigger: text().notNull(),
	steps: text().notNull(),
	settings: text().notNull(),
	note: text().default('').notNull(),
	hash: text().notNull(),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_a9e622d3c34cb688a66079be").using("btree", table.workflowId.asc().nullsLast(), table.version.asc().nullsLast()),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_b4e28f8cda08533a96d4199e"
		}).onDelete("cascade"),
]);

export const workflowDraftsInMigrationFull01 = migrationFull01.table("workflow_drafts", {
	workflowId: text("workflow_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text(),
	trigger: text().notNull(),
	steps: text().notNull(),
	settings: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	baseVersion: bigint("base_version", { mode: "number" }),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_368d41c64420885c3a77edcb"
		}).onDelete("cascade"),
]);

export const usersInMigrationFull01 = migrationFull01.table("users", {
	id: text().primaryKey().notNull(),
	email: text().notNull(),
	name: text().notNull(),
	passwordHash: text("password_hash").notNull(),
	role: text().default('member').notNull(),
	locations: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
	permissions: text(),
	totpSecret: text("totp_secret"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totpEnabled: bigint("totp_enabled", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	totpLast: bigint("totp_last", { mode: "number" }),
	totpBackup: text("totp_backup"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	passwordSet: bigint("password_set", { mode: "number" }).default(1).notNull(),
	lang: text(),
}, (table) => [
	uniqueIndex("i_6f2f58b9bdd85696906a68d8").using("btree", table.email.asc().nullsLast()),
]);

export const sessionsInMigrationFull01 = migrationFull01.table("sessions", {
	tokenHash: text("token_hash").primaryKey().notNull(),
	userId: text("user_id").notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
	ip: text().default('').notNull(),
	userAgent: text("user_agent").default('').notNull(),
	authMethod: text("auth_method").default('password').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	authMfa: bigint("auth_mfa", { mode: "number" }).default(0).notNull(),
	baSessionId: text("ba_session_id"),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_a811a069d8c1ae0023d39939"
		}).onDelete("cascade"),
]);

export const apiKeysInMigrationFull01 = migrationFull01.table("api_keys", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	keyHash: text("key_hash").notNull(),
	prefix: text().notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
	userId: text("user_id"),
	scope: text().default('write').notNull(),
}, (table) => [
	uniqueIndex("i_6f3705873a261c186fa793fa").using("btree", table.keyHash.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_3f4fa18affad7ddac1e09d79"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ba06a76ea66afb232db1d273"
		}).onDelete("cascade"),
]);

export const locationsInMigrationFull01 = migrationFull01.table("locations", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	timezone: text().default('Europe/Berlin').notNull(),
	email: text(),
	phone: text(),
	address: text(),
	website: text(),
	logoUrl: text("logo_url"),
	settings: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_a8ce93fd7309ecb295fe9b73").using("btree", table.name.asc().nullsLast()),
]);

export const webhooksInMigrationFull01 = migrationFull01.table("webhooks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	url: text().notNull(),
	events: text().default('["*"]').notNull(),
	secret: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	lastStatus: text("last_status"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f1d13cb4dced1f2a89294233"
		}).onDelete("cascade"),
]);

export const contactsInMigrationFull01 = migrationFull01.table("contacts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	firstName: text("first_name").default('').notNull(),
	lastName: text("last_name").default('').notNull(),
	email: text().default('').notNull(),
	phone: text().default('').notNull(),
	company: text().default('').notNull(),
	address: text().default('').notNull(),
	city: text().default('').notNull(),
	postalCode: text("postal_code").default('').notNull(),
	country: text().default('').notNull(),
	website: text().default('').notNull(),
	dateOfBirth: text("date_of_birth"),
	source: text().default('').notNull(),
	tags: text().default('[]').notNull(),
	custom: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dnd: bigint({ mode: "number" }).default(0).notNull(),
	assignedTo: text("assigned_to"),
	externalId: text("external_id"),
	lastActivityAt: text("last_activity_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_170f0ad3ec69780d9dfd14e7").using("btree", table.updatedAt.asc().nullsLast()),
	index("i_17bd950ecc884b546c044fea").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_75352bbe6dc26d749bb47abf").using("btree", table.locationId.asc().nullsLast(), table.email.asc().nullsLast()),
	index("i_a79fc7b9e2cdd5f921da9f91").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast(), table.id.asc().nullsLast()),
	index("i_a9d239c321b55d0327753e50").using("btree", table.locationId.asc().nullsLast(), table.lastActivityAt.asc().nullsLast()),
	index("i_e78731064411402cde357f94").using("btree", table.locationId.asc().nullsLast(), table.phone.asc().nullsLast()),
	index("ix_contacts_recent").using("btree", sql`COALESCE(last_activity_at, created_at)`),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3ec90478a23db4e822464ae5"
		}).onDelete("cascade"),
]);

export const tagCategoriesInMigrationFull01 = migrationFull01.table("tag_categories", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	color: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_6886792c6881aa03a7ab6c56").using("btree", table.locationId.asc().nullsLast(), table.name.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_29f3a55c7e2428cfc7000c35"
		}).onDelete("cascade"),
]);

export const tagsInMigrationFull01 = migrationFull01.table("tags", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	createdAt: text("created_at").notNull(),
	color: text().default('').notNull(),
	categoryId: text("category_id"),
}, (table) => [
	uniqueIndex("i_a7ac305e4aa805f07bbb419d").using("btree", table.locationId.asc().nullsLast(), table.name.asc().nullsLast()),
	index("i_c2ee96b44c43d30f60db39b2").using("btree", table.categoryId.asc().nullsLast()),
	foreignKey({
			columns: [table.categoryId],
			foreignColumns: [tagCategoriesInMigrationFull01.id],
			name: "fk_212d1881b5c4f02ad34bc0a5"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a55743a5b14a6fe2b0fb9d85"
		}).onDelete("cascade"),
]);

export const customFieldsInMigrationFull01 = migrationFull01.table("custom_fields", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	label: text().notNull(),
	type: text().default('text').notNull(),
	options: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	groupKey: text("group_key").default('').notNull(),
	description: text().default('').notNull(),
}, (table) => [
	uniqueIndex("i_71d54f7d0234911c4420fa73").using("btree", table.locationId.asc().nullsLast(), table.key.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_86e0faaadb61a7132fff15fc"
		}).onDelete("cascade"),
]);

export const notesInMigrationFull01 = migrationFull01.table("notes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	body: text().notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
	title: text().default('').notNull(),
	color: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pinned: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at"),
}, (table) => [
	index("i_333c451ee0ff7778156c9e54").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_d474769d854f242bad1ecd60").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast(), table.id.asc().nullsLast()),
	index("i_f5cb9e30fe84773875e3e102").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_cad095a9b3e074a36a3a171c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1b0e989d8c1b726c46252a6d"
		}).onDelete("cascade"),
]);

export const pmStatusesInMigrationFull01 = migrationFull01.table("pm_statuses", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id").notNull(),
	name: text().notNull(),
	category: text().default('todo').notNull(),
	color: text().default('#94a3b8').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_d2a375003c3dcffb7a624fa4").using("btree", table.projectId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_333099a58e22bcbb8fbb5d0d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_edf44487c644296a7d3fe453"
		}).onDelete("cascade"),
]);

export const activitiesInMigrationFull01 = migrationFull01.table("activities", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	type: text().notNull(),
	summary: text().notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_1134e4dcc288ab339aeff582").using("btree", table.locationId.asc().nullsLast(), table.type.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_28c1b2df380f9d798e613126").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_7d0a83bf14906d0cecebec98").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a604a130a1611f2c0dc08971"
		}).onDelete("cascade"),
]);

export const smartListsInMigrationFull01 = migrationFull01.table("smart_lists", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	filter: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	columns: text().default('[]').notNull(),
	sort: text().default('').notNull(),
	sortDir: text("sort_dir").default('').notNull(),
	visibility: text().default('shared').notNull(),
	ownerId: text("owner_id"),
	updatedAt: text("updated_at"),
}, (table) => [
	index("i_9348b0078f9a53e016c7f240").using("btree", table.locationId.asc().nullsLast(), table.name.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b86417047a05bc78ad8725a8"
		}).onDelete("cascade"),
]);

export const pipelinesInMigrationFull01 = migrationFull01.table("pipelines", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	stages: text().default('[]').notNull(),
	externalId: text("external_id"),
	createdAt: text("created_at").notNull(),
	lostReasons: text("lost_reasons"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }),
}, (table) => [
	index("i_bd33d7d6d25433d6866508b2").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fe1964add3d8196c08421453"
		}).onDelete("cascade"),
]);

export const opportunitiesInMigrationFull01 = migrationFull01.table("opportunities", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	pipelineId: text("pipeline_id").notNull(),
	stageId: text("stage_id").notNull(),
	contactId: text("contact_id").notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	value: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('open').notNull(),
	assignedTo: text("assigned_to"),
	source: text().default('').notNull(),
	externalId: text("external_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	stageChangedAt: text("stage_changed_at"),
	expectedCloseDate: text("expected_close_date"),
	lostReason: text("lost_reason").default('').notNull(),
	currency: text().default('EUR').notNull(),
	closedAt: text("closed_at"),
}, (table) => [
	index("i_496ce574bed85c821648d2f0").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast(), table.updatedAt.desc().nullsFirst(), table.value.asc().nullsLast()),
	index("i_710383c899bf9637158b485c").using("btree", table.contactId.asc().nullsLast()),
	index("i_86950d51e896e25ac7b701e1").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.desc().nullsFirst()),
	index("i_a06112b159f21dc696c32051").using("btree", table.locationId.asc().nullsLast(), table.expectedCloseDate.asc().nullsLast()),
	index("i_a350f45c15d824d2c4acdfe9").using("btree", table.contactId.asc().nullsLast(), table.status.asc().nullsLast(), table.pipelineId.asc().nullsLast(), table.stageId.asc().nullsLast()),
	index("i_be100114db6f1e99b76595e4").using("btree", table.pipelineId.asc().nullsLast(), table.stageId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_2d5ce4c4477952b03ca3a7cd"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pipelineId],
			foreignColumns: [pipelinesInMigrationFull01.id],
			name: "fk_73d6ba0ac54f0aca4148a8e4"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c29e4c6cb024a946045faf6a"
		}).onDelete("cascade"),
]);

export const calendarsInMigrationFull01 = migrationFull01.table("calendars", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	duration: bigint({ mode: "number" }).default(30).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	interval: bigint({ mode: "number" }).default(30).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	buffer: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	minNotice: bigint("min_notice", { mode: "number" }).default(4).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxDays: bigint("max_days", { mode: "number" }).default(60).notNull(),
	availability: text().default('{}').notNull(),
	timezone: text().default('Europe/Berlin').notNull(),
	color: text().default('#2563eb').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	settings: text().default('{}').notNull(),
	externalId: text("external_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_8322f0bb9f7aea824575e487").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9a06c2ea817797ba1de393cf"
		}).onDelete("cascade"),
]);

export const appointmentSeriesInMigrationFull01 = migrationFull01.table("appointment_series", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	calendarId: text("calendar_id").notNull(),
	contactId: text("contact_id"),
	title: text().notNull(),
	notes: text().default('').notNull(),
	rule: text().notNull(),
	rrule: text().notNull(),
	timezone: text().notNull(),
	startDate: text("start_date").notNull(),
	startTime: text("start_time").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	duration: bigint({ mode: "number" }).notNull(),
	assigneeId: text("assignee_id"),
	hostIds: text("host_ids"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	blocked: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('active').notNull(),
	generatedUntil: text("generated_until"),
	parentId: text("parent_id"),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_39869936f177205a38bd136f").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	index("i_c4a6bcf4fe8237aeab5ac6af").using("btree", table.status.asc().nullsLast(), table.generatedUntil.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_24501ef18c27b797acc854e0"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_a599a78653751a264194ecb6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_227761cf0193edb34c84c956"
		}).onDelete("cascade"),
]);

export const appointmentsInMigrationFull01 = migrationFull01.table("appointments", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	calendarId: text("calendar_id").notNull(),
	contactId: text("contact_id"),
	title: text().notNull(),
	startAt: text("start_at").notNull(),
	endAt: text("end_at").notNull(),
	status: text().default('confirmed').notNull(),
	notes: text().default('').notNull(),
	source: text().default('').notNull(),
	manageToken: text("manage_token").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	reminderSent: bigint("reminder_sent", { mode: "number" }).default(0).notNull(),
	externalId: text("external_id"),
	createdAt: text("created_at").notNull(),
	remindersSent: text("reminders_sent").default('{}').notNull(),
	assigneeId: text("assignee_id"),
	hostIds: text("host_ids"),
	meetingUrl: text("meeting_url"),
	meetingState: text("meeting_state").default('').notNull(),
	videoRef: text("video_ref"),
	answers: text(),
	payment: text(),
	cancelReason: text("cancel_reason").default('').notNull(),
	seriesId: text("series_id"),
	recurrence: text(),
	occurrenceDate: text("occurrence_date"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seriesException: bigint("series_exception", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("appointments_pending_video").using("btree", table.meetingState.asc().nullsFirst()).where(sql`(meeting_state = 'pending'::text)`),
	uniqueIndex("appointments_series_day").using("btree", table.seriesId.asc().nullsFirst(), table.occurrenceDate.asc().nullsFirst()).where(sql`(NOT (series_id IS NULL))`),
	index("i_438fba45addb143683d4e0e7").using("btree", table.contactId.asc().nullsLast()),
	index("i_54209901682f022b5f2b34f6").using("btree", table.locationId.asc().nullsLast(), table.assigneeId.asc().nullsLast(), table.startAt.asc().nullsLast()),
	uniqueIndex("i_c8fa0d20b924216ca4a26521").using("btree", table.manageToken.asc().nullsLast()),
	index("i_d14b5c2a2dd7abf6ac48e448").using("btree", table.locationId.asc().nullsLast(), table.startAt.asc().nullsLast()),
	index("i_d4695100e36c20bd11bd2f1a").using("btree", table.calendarId.asc().nullsLast(), table.startAt.asc().nullsLast()),
	index("i_dbdce7d5daf97d6f2bbd47c4").using("btree", table.status.asc().nullsLast(), table.startAt.asc().nullsLast()),
	foreignKey({
			columns: [table.seriesId],
			foreignColumns: [appointmentSeriesInMigrationFull01.id],
			name: "fk_1caec2fc5fa2a8679a5a6466"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_07f8199f0addc66128f46767"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_3f83d0d4223b5e834e493eab"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_74cb7c050462884a335b0e55"
		}).onDelete("cascade"),
]);

export const formCaptchaInMigrationFull01 = migrationFull01.table("form_captcha", {
	locationId: text("location_id").primaryKey().notNull(),
	siteKey: text("site_key").notNull(),
	secretSealed: text("secret_sealed").notNull(),
	hint: text().default('').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d505249787b3ef1657fb1272"
		}).onDelete("cascade"),
]);

export const funnelsInMigrationFull01 = migrationFull01.table("funnels", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	kind: text().default('funnel').notNull(),
	domain: text(),
	settings: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_0cb9a94d7ab28b2379e99aaf").using("btree", table.domain.asc().nullsLast()),
	uniqueIndex("i_78b9b75eb09ccded14898f12").using("btree", table.slug.asc().nullsLast()),
	index("i_c99224797843cc705e02173b").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9df6b9935413091e2730519b"
		}).onDelete("cascade"),
]);

export const messagesInMigrationFull01 = migrationFull01.table("messages", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	contactId: text("contact_id").notNull(),
	channel: text().notNull(),
	direction: text().notNull(),
	subject: text().default('').notNull(),
	body: text().notNull(),
	status: text().notNull(),
	error: text().default('').notNull(),
	source: text().default('').notNull(),
	providerId: text("provider_id"),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
	openedAt: text("opened_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	openCount: bigint("open_count", { mode: "number" }).default(0).notNull(),
	clickedAt: text("clicked_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	clickCount: bigint("click_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	machineOpenCount: bigint("machine_open_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	machineClickCount: bigint("machine_click_count", { mode: "number" }).default(0).notNull(),
	externalId: text("external_id"),
	metaMedia: text("meta_media"),
	channelMedia: text("channel_media"),
	purpose: text().default('').notNull(),
	consentBasis: text("consent_basis").default('').notNull(),
}, (table) => [
	index("i_4136dcac3c0f6f493ba93b47").using("btree", table.locationId.asc().nullsLast(), table.direction.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_6d58112578d4041f8754eaa4").using("btree", table.contactId.asc().nullsLast(), table.direction.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_7cedb60cc3558d0d7c84ca96").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_80c527dae02ab4aa66896fa6").using("btree", table.conversationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_e1c5572491bc0c7087eeb253").using("btree", table.contactId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("ix_messages_drafts").using("btree", table.locationId.asc().nullsFirst()).where(sql`(status = 'draft'::text)`),
	uniqueIndex("messages_external").using("btree", table.locationId.asc().nullsFirst(), table.externalId.asc().nullsFirst()).where(sql`(NOT (external_id IS NULL))`),
	index("messages_provider").using("btree", table.locationId.asc().nullsFirst(), table.providerId.asc().nullsFirst()).where(sql`(NOT (provider_id IS NULL))`),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_5c68f2f525bc25a2e7617d10"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.conversationId],
			foreignColumns: [conversationsInMigrationFull01.id],
			name: "fk_d55212747ec3ab9e9a058075"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c73bb6016b72a7ddc5b6650f"
		}).onDelete("cascade"),
]);

export const inboxSettingsInMigrationFull01 = migrationFull01.table("inbox_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_09c64e7907f84ba6b382b879"
		}).onDelete("cascade"),
]);

export const workflowFoldersInMigrationFull01 = migrationFull01.table("workflow_folders", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	parentId: text("parent_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_5ea6cc7f2dcf3b6bddeb7c77").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.parentId],
			foreignColumns: [table.id],
			name: "fk_bd0fbe04c38f03a5975797c3"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_da6d79ff9f316a1329d1b6c2"
		}).onDelete("cascade"),
]);

export const workflowsInMigrationFull01 = migrationFull01.table("workflows", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	status: text().default('draft').notNull(),
	trigger: text().default('{}').notNull(),
	steps: text().default('[]').notNull(),
	settings: text().default('{}').notNull(),
	webhookKey: text("webhook_key"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	folderId: text("folder_id"),
}, (table) => [
	index("i_170faa526274240d63ccec7d").using("btree", table.folderId.asc().nullsLast()),
	foreignKey({
			columns: [table.folderId],
			foreignColumns: [workflowFoldersInMigrationFull01.id],
			name: "fk_f4ae7d00413b7fa14c6dc6fd"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8a7ee577d064f83e6716abe0"
		}).onDelete("cascade"),
]);

export const campaignsInMigrationFull01 = migrationFull01.table("campaigns", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	channel: text().default('email').notNull(),
	subject: text().default('').notNull(),
	body: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isHtml: bigint("is_html", { mode: "number" }).default(0).notNull(),
	filter: text().default('{}').notNull(),
	status: text().default('draft').notNull(),
	scheduledAt: text("scheduled_at"),
	startedAt: text("started_at"),
	sentAt: text("sent_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	design: text(),
	bodyText: text("body_text").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	speedPerHour: bigint("speed_per_hour", { mode: "number" }),
	throttleAt: text("throttle_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	throttleSent: bigint("throttle_sent", { mode: "number" }).default(0).notNull(),
	ab: text(),
	resend: text(),
	sendMode: text("send_mode").default('now').notNull(),
	senderName: text("sender_name").default('').notNull(),
	waTemplate: text("wa_template"),
	parentId: text("parent_id"),
}, (table) => [
	index("i_01ba2e9a1190c70a9d387266").using("btree", table.locationId.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_648467c43670f29f99024119"
		}).onDelete("cascade"),
]);

export const templatesInMigrationFull01 = migrationFull01.table("templates", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	channel: text().default('email').notNull(),
	subject: text().default('').notNull(),
	body: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isHtml: bigint("is_html", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	design: text(),
	bodyText: text("body_text").default('').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_210c4420698c4e9a4a258369"
		}).onDelete("cascade"),
]);

export const productsInMigrationFull01 = migrationFull01.table("products", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	priceCents: bigint("price_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	taxRate: doublePrecision("tax_rate"),
	recurring: text(),
	paymentLink: text("payment_link"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0f8f352f2dc18d8a6ab681fe"
		}).onDelete("cascade"),
]);

export const reviewRequestsInMigrationFull01 = migrationFull01.table("review_requests", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	token: text().notNull(),
	channel: text().default('email').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	rating: bigint({ mode: "number" }),
	comment: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	public: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	respondedAt: text("responded_at"),
}, (table) => [
	uniqueIndex("i_4563a74279c83e8f45c49d4b").using("btree", table.token.asc().nullsLast()),
	index("i_fd63ab775f8ac6f7ea6020fc").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_2f4b791472724f8ba05549ad"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a0b80a3f4f9292c8e0448656"
		}).onDelete("cascade"),
]);

export const triggerLinksInMigrationFull01 = migrationFull01.table("trigger_links", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	url: text().notNull(),
	tags: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	clicks: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	uniqueContacts: bigint("unique_contacts", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	uniqueIndex("i_2d86785468d0700ef58435c5").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_2c03c329d83b61a7e9c4687e"
		}).onDelete("cascade"),
]);

export const emailEventsInMigrationFull01 = migrationFull01.table("email_events", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	messageId: text("message_id").notNull(),
	contactId: text("contact_id"),
	linkId: text("link_id"),
	kind: text().notNull(),
	at: text().notNull(),
	method: text().default('GET').notNull(),
	uaClass: text("ua_class").default('').notNull(),
	uaHash: text("ua_hash").default('').notNull(),
	ipPrefix: text("ip_prefix").default('').notNull(),
	classification: text().notNull(),
	reason: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	applied: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	index("email_events_pending").using("btree", table.applied.asc().nullsFirst(), table.at.asc().nullsFirst()).where(sql`(applied = 0)`),
	index("i_6a39c472785227d65529ef9f").using("btree", table.at.asc().nullsLast()),
	index("i_6c49c9cee6ef57b9ae7599bd").using("btree", table.messageId.asc().nullsLast(), table.at.asc().nullsLast()),
	index("i_f6763c9878eeba0f6e585203").using("btree", table.locationId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.messageId],
			foreignColumns: [messagesInMigrationFull01.id],
			name: "fk_8d73eb840d0a90c6a47e20d1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_b927d192479e7945986c9f2b"
		}).onDelete("cascade"),
]);

export const chatVisitorsInMigrationFull01 = migrationFull01.table("chat_visitors", {
	token: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	page: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_61ca89bd780fb79a357afe33"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_72b5ccbe0972f479424757a1"
		}).onDelete("cascade"),
]);

export const a2UiSurfacesInMigrationFull01 = migrationFull01.table("a2ui_surfaces", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	messageId: text("message_id").notNull(),
	contactId: text("contact_id").notNull(),
	kind: text().notNull(),
	spec: text().notNull(),
	data: text().default('{}').notNull(),
	status: text().default('open').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_07cc9285aaf911c03e741439").using("btree", table.messageId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_f817a730dee10d2f7d39884e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_84390d8fcc4d98516df45e93"
		}).onDelete("cascade"),
]);

export const docsInMigrationFull01 = migrationFull01.table("docs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id"),
	url: text().notNull(),
	title: text().notNull(),
	kind: text().default('artifact').notNull(),
	source: text().default('').notNull(),
	sessionUrl: text("session_url"),
	summary: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	pinned: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_b73e43b9e1d8de3be542e425").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	uniqueIndex("i_e7a5af51e53abeff591a8f5d").using("btree", table.url.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_35f57c7572516140597afaef"
		}).onDelete("set null"),
]);

export const aiCallsInMigrationFull01 = migrationFull01.table("ai_calls", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	purpose: text().notNull(),
	model: text().notNull(),
	status: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inputTokens: bigint("input_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outputTokens: bigint("output_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cacheReadTokens: bigint("cache_read_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cacheWriteTokens: bigint("cache_write_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	contactId: text("contact_id"),
	conversationId: text("conversation_id"),
	userId: text("user_id"),
	error: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_898fa491709743d468f78398").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e13d42f227cc13c96d27fa0d"
		}).onDelete("cascade"),
]);

export const pushSubscriptionsInMigrationFull01 = migrationFull01.table("push_subscriptions", {
	id: text().primaryKey().notNull(),
	userId: text("user_id").notNull(),
	endpoint: text().notNull(),
	p256Dh: text().notNull(),
	auth: text().notNull(),
	userAgent: text("user_agent").default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastOkAt: text("last_ok_at"),
	lastError: text("last_error").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	fails: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_8c16a0fceaece6254d18017f").using("btree", table.userId.asc().nullsLast()),
	uniqueIndex("i_bb272dc0c247ee6f09aae9b8").using("btree", table.endpoint.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_71447cb962c9b07ea1b52f59"
		}).onDelete("cascade"),
]);

export const voiceAiSessionsInMigrationFull01 = migrationFull01.table("voice_ai_sessions", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	callId: text("call_id").notNull(),
	callSid: text("call_sid").notNull(),
	contactId: text("contact_id"),
	fromNumber: text("from_number").default('').notNull(),
	stage: text().default('').notNull(),
	status: text().default('active').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	turns: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	silences: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	errors: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	aiCalls: bigint("ai_calls", { mode: "number" }).default(0).notNull(),
	transcript: text().default('[]').notNull(),
	actions: text().default('[]').notNull(),
	outcomes: text().default('[]').notNull(),
	outcome: text().default('').notNull(),
	endReason: text("end_reason").default('').notNull(),
	summary: text().default('').notNull(),
	nextStep: text("next_step").default('').notNull(),
	message: text().default('').notNull(),
	appointmentId: text("appointment_id"),
	taskId: text("task_id"),
	opportunityId: text("opportunity_id"),
	transferStatus: text("transfer_status").default('').notNull(),
	error: text().default('').notNull(),
	startedAt: text("started_at").notNull(),
	lastAt: text("last_at").notNull(),
	endedAt: text("ended_at"),
}, (table) => [
	index("i_515ed51cbef001234c3f5218").using("btree", table.locationId.asc().nullsLast(), table.startedAt.asc().nullsLast()),
	index("i_78c73eb9d232beea97898b34").using("btree", table.endedAt.asc().nullsLast(), table.lastAt.asc().nullsLast()),
	uniqueIndex("i_f9db60596b755ae4a724bcf7").using("btree", table.locationId.asc().nullsLast(), table.callSid.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_ec5ce617c9dfc617e2342cf4"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.callId],
			foreignColumns: [callsInMigrationFull01.id],
			name: "fk_13c8720cae8c16b781923fa5"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e3c45422022a9a9cabd67624"
		}).onDelete("cascade"),
]);

export const googlePlacesInMigrationFull01 = migrationFull01.table("google_places", {
	locationId: text("location_id").primaryKey().notNull(),
	apiKey: text("api_key"),
	placeId: text("place_id").default('').notNull(),
	placeName: text("place_name").default('').notNull(),
	placeAddress: text("place_address").default('').notNull(),
	mapsUrl: text("maps_url"),
	rating: doublePrecision(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	total: bigint({ mode: "number" }),
	connectedAt: text("connected_at"),
	lastSyncAt: text("last_sync_at"),
	lastError: text("last_error"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_01d950b7f9c1ee7be1da44b1"
		}).onDelete("cascade"),
]);

export const blogPostsInMigrationFull01 = migrationFull01.table("blog_posts", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	funnelId: text("funnel_id").notNull(),
	title: text().notNull(),
	slug: text().notNull(),
	excerpt: text().default('').notNull(),
	coverImage: text("cover_image").default('').notNull(),
	content: text().default('').notNull(),
	author: text().default('').notNull(),
	tags: text().default('[]').notNull(),
	status: text().default('draft').notNull(),
	publishAt: text("publish_at"),
	publishedAt: text("published_at"),
	seo: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_aecab26f722e4f619acaf5c8").using("btree", table.funnelId.asc().nullsLast(), table.status.asc().nullsLast(), table.publishedAt.asc().nullsLast()),
	index("i_c5442a4b6fdbd7fee5855744").using("btree", table.status.asc().nullsLast(), table.publishAt.asc().nullsLast()),
	uniqueIndex("i_f389835f8ba79d9dcc2bdc52").using("btree", table.funnelId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_1eb2a9ea477a0c77e3620116"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_da0b9793293d96b380c40d68"
		}).onDelete("cascade"),
]);

export const courseLessonsInMigrationFull01 = migrationFull01.table("course_lessons", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	courseId: text("course_id").notNull(),
	moduleId: text("module_id").notNull(),
	title: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	videoUrl: text("video_url").default('').notNull(),
	body: text().default('').notNull(),
	downloads: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	durationMin: bigint("duration_min", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dripDays: bigint("drip_days", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	published: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	videoId: text("video_id"),
	chapters: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	completePercent: bigint("complete_percent", { mode: "number" }).default(0).notNull(),
}, (table) => [
	index("course_lessons_video").using("btree", table.videoId.asc().nullsFirst()).where(sql`(NOT (video_id IS NULL))`),
	index("i_0cddc997cf0ae87f9955cfe4").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast(), table.id.asc().nullsLast()),
	index("i_13d010b5334f6e74b8346b3e").using("btree", table.courseId.asc().nullsLast(), table.position.asc().nullsLast()),
	foreignKey({
			columns: [table.moduleId],
			foreignColumns: [courseModulesInMigrationFull01.id],
			name: "fk_7dda1f81cf8cbc9b5972ea39"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_180949679afd3b57e7e2d271"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_6eae88e6aef2231deb7ea387"
		}).onDelete("cascade"),
]);

export const abVariantsInMigrationFull01 = migrationFull01.table("ab_variants", {
	id: text().primaryKey().notNull(),
	testId: text("test_id").notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	name: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	weight: bigint({ mode: "number" }).default(50).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isControl: bigint("is_control", { mode: "number" }).default(0).notNull(),
	blocks: text().default('[]').notNull(),
	seo: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	archived: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_c48e475db42d564b34364ea2").using("btree", table.testId.asc().nullsLast(), table.key.asc().nullsLast()),
	foreignKey({
			columns: [table.testId],
			foreignColumns: [abTestsInMigrationFull01.id],
			name: "fk_2c78395b12535260cf06fa4c"
		}).onDelete("cascade"),
]);

export const buyOffersInMigrationFull01 = migrationFull01.table("buy_offers", {
	productId: text("product_id").primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	bumpProductId: text("bump_product_id"),
	bumpTitle: text("bump_title").default('').notNull(),
	bumpText: text("bump_text").default('').notNull(),
	upsellProductId: text("upsell_product_id"),
	upsellTitle: text("upsell_title").default('').notNull(),
	upsellText: text("upsell_text").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	stripePromo: bigint("stripe_promo", { mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_275914d7c1d976b16ddd4250"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.productId],
			foreignColumns: [productsInMigrationFull01.id],
			name: "fk_111e4d40c4d8a91908ed94ea"
		}).onDelete("cascade"),
]);

export const saasSubscriptionsInMigrationFull01 = migrationFull01.table("saas_subscriptions", {
	locationId: text("location_id").primaryKey().notNull(),
	planId: text("plan_id").notNull(),
	interval: text().default('month').notNull(),
	status: text().default('active').notNull(),
	billing: text().default('manual').notNull(),
	stripeCustomer: text("stripe_customer").default('').notNull(),
	stripeSubscription: text("stripe_subscription").default('').notNull(),
	stripeItem: text("stripe_item").default('').notNull(),
	currentPeriodEnd: text("current_period_end"),
	trialEnd: text("trial_end"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cancelAtPeriodEnd: bigint("cancel_at_period_end", { mode: "number" }).default(0).notNull(),
	pastDueSince: text("past_due_since"),
	graceUntil: text("grace_until"),
	pausedAt: text("paused_at"),
	canceledAt: text("canceled_at"),
	email: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_19084fdfa377d28074d75312").using("btree", table.stripeSubscription.asc().nullsLast()),
	foreignKey({
			columns: [table.planId],
			foreignColumns: [saasPlansInMigrationFull01.id],
			name: "fk_22c6387aa5ecbc831f571dc2"
		}),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1938b9f34839c1c8b4bd4d43"
		}).onDelete("cascade"),
]);

export const oauthConnectionsInMigrationFull01 = migrationFull01.table("oauth_connections", {
	id: text().primaryKey().notNull(),
	provider: text().notNull(),
	purpose: text().notNull(),
	userId: text("user_id"),
	locationId: text("location_id"),
	accountEmail: text("account_email").default('').notNull(),
	accountName: text("account_name").default('').notNull(),
	scopes: text().default('').notNull(),
	accessToken: text("access_token"),
	refreshToken: text("refresh_token"),
	expiresAt: text("expires_at"),
	status: text().default('ok').notNull(),
	lastError: text("last_error"),
	settings: text().default('{}').notNull(),
	state: text().default('{}').notNull(),
	lastSyncAt: text("last_sync_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("oauth_conn_location").using("btree", table.locationId.asc().nullsFirst(), table.provider.asc().nullsFirst()).where(sql`(purpose = 'business'::text)`),
	uniqueIndex("oauth_conn_user").using("btree", table.userId.asc().nullsFirst(), table.provider.asc().nullsFirst()).where(sql`(purpose = 'calendar'::text)`),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_07c13c16be03b18adf67e239"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_898f54ed245ecdc34ea1755b"
		}).onDelete("cascade"),
]);

export const todoistProjectsInMigrationFull01 = migrationFull01.table("todoist_projects", {
	locationId: text("location_id").primaryKey().notNull(),
	mode: text().default('auto').notNull(),
	projectId: text("project_id"),
	projectName: text("project_name").default('').notNull(),
	updatedAt: text("updated_at").notNull(),
	sectionMode: text("section_mode"),
	sectionId: text("section_id"),
	sectionName: text("section_name").default('').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_85baaa625a2146bb3b1cddbb"
		}).onDelete("cascade"),
]);

export const communityGroupsInMigrationFull01 = migrationFull01.table("community_groups", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	coverImage: text("cover_image").default('').notNull(),
	status: text().default('active').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	access: text().default('{}').notNull(),
	settings: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_9e10055ab1ccb2c10580b423").using("btree", table.locationId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e8756bdf8f1c6927e1d15da0"
		}).onDelete("cascade"),
]);

export const communityChannelsInMigrationFull01 = migrationFull01.table("community_channels", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	description: text().default('').notNull(),
	category: text().default('').notNull(),
	emoji: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	adminOnly: bigint("admin_only", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_86a6f242e103896cf38355eb").using("btree", table.groupId.asc().nullsLast(), table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_736b73b4ebdf68a3e1d67f34"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_87ed2f6acd27645ef5acc1ac"
		}).onDelete("cascade"),
]);

export const affiliateProgramsInMigrationFull01 = migrationFull01.table("affiliate_programs", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	active: bigint({ mode: "number" }).default(1).notNull(),
	commissionType: text("commission_type").default('percent').notNull(),
	commissionValue: doublePrecision("commission_value").default(20).notNull(),
	attribution: text().default('last').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	cookieDays: bigint("cookie_days", { mode: "number" }).default(30).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	recurring: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	payoutThresholdCents: bigint("payout_threshold_cents", { mode: "number" }).default(5000).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	holdDays: bigint("hold_days", { mode: "number" }).default(0).notNull(),
	landingUrl: text("landing_url").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	publicSignup: bigint("public_signup", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	autoApprove: bigint("auto_approve", { mode: "number" }).default(0).notNull(),
	terms: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_9e43645e08f5bd09cc9ff427").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f241c42bc233d8ac870e20f0"
		}).onDelete("cascade"),
]);

export const recordNotesInMigrationFull01 = migrationFull01.table("record_notes", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	objectKey: text("object_key").notNull(),
	recordId: text("record_id").notNull(),
	body: text().notNull(),
	userId: text("user_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_8fdfd2fca98b709b008c5765").using("btree", table.recordId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_925d6f6fdf783df82a5631e5"
		}).onDelete("cascade"),
]);

export const companiesInMigrationFull01 = migrationFull01.table("companies", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	domain: text().default('').notNull(),
	industry: text().default('').notNull(),
	size: text().default('').notNull(),
	phone: text().default('').notNull(),
	website: text().default('').notNull(),
	address: text().default('').notNull(),
	postalCode: text("postal_code").default('').notNull(),
	city: text().default('').notNull(),
	country: text().default('').notNull(),
	ownerId: text("owner_id"),
	lifecycleStage: text("lifecycle_stage").default('').notNull(),
	description: text().default('').notNull(),
	custom: text().default('{}').notNull(),
	source: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	externalSource: text("external_source").default('').notNull(),
	externalId: text("external_id").default('').notNull(),
}, (table) => [
	index("i_01dc08490dfab99379b0560c").using("btree", table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_6de8a552336b9d64f29cabca").using("btree", table.locationId.asc().nullsLast(), table.domain.asc().nullsLast()),
	index("i_861041532a48d292a987e118").using("btree", table.locationId.asc().nullsLast(), table.externalSource.asc().nullsLast(), table.externalId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_836f209af9f5975667a858d3"
		}).onDelete("cascade"),
]);

export const pushRelayDevicesInMigrationFull01 = migrationFull01.table("push_relay_devices", {
	handle: text().primaryKey().notNull(),
	instanceId: text("instance_id").notNull(),
	provider: text().notNull(),
	tokenHash: text("token_hash").notNull(),
	token: text().notNull(),
	createdAt: text("created_at").notNull(),
	lastOkAt: text("last_ok_at"),
}, (table) => [
	uniqueIndex("i_b09cbab9dbe5298d667b1bb3").using("btree", table.instanceId.asc().nullsLast(), table.tokenHash.asc().nullsLast()),
	foreignKey({
			columns: [table.instanceId],
			foreignColumns: [pushRelayInstancesInMigrationFull01.id],
			name: "fk_3a13994d55ba55aef3d6d93b"
		}).onDelete("cascade"),
]);

export const restHooksInMigrationFull01 = migrationFull01.table("rest_hooks", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	event: text().notNull(),
	targetUrl: text("target_url").notNull(),
	filters: text().default('{}').notNull(),
	secret: text().notNull(),
	source: text().default('api').notNull(),
	label: text().default('').notNull(),
	status: text().default('active').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	goneCount: bigint("gone_count", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	failStreak: bigint("fail_streak", { mode: "number" }).default(0).notNull(),
	disabledReason: text("disabled_reason"),
	createdVia: text("created_via"),
	lastDeliveryAt: text("last_delivery_at"),
	lastStatus: text("last_status"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_88d2f586219856801771d037").using("btree", table.locationId.asc().nullsLast(), table.event.asc().nullsLast(), table.status.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_da05237d79f7d2f1b506a43d"
		}).onDelete("cascade"),
]);

export const hubspotConnectionsInMigrationFull01 = migrationFull01.table("hubspot_connections", {
	locationId: text("location_id").primaryKey().notNull(),
	tokenSealed: text("token_sealed").notNull(),
	tokenHint: text("token_hint").notNull(),
	portalId: text("portal_id"),
	uiDomain: text("ui_domain"),
	timeZone: text("time_zone"),
	currency: text(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_030b5f62c9a4f9550916cf35"
		}).onDelete("cascade"),
]);

export const mcpOauthClientsInMigrationFull01 = migrationFull01.table("mcp_oauth_clients", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	redirectUris: text("redirect_uris").notNull(),
	grantTypes: text("grant_types").notNull(),
	authMethod: text("auth_method").notNull(),
	secretHash: text("secret_hash"),
	clientUri: text("client_uri"),
	scope: text(),
	createdIp: text("created_ip").default('').notNull(),
	createdAt: text("created_at").notNull(),
	lastUsedAt: text("last_used_at"),
});

export const mcpOauthRequestsInMigrationFull01 = migrationFull01.table("mcp_oauth_requests", {
	id: text().primaryKey().notNull(),
	clientId: text("client_id").notNull(),
	redirectUri: text("redirect_uri").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	redirectGiven: bigint("redirect_given", { mode: "number" }).default(1).notNull(),
	state: text(),
	codeChallenge: text("code_challenge").notNull(),
	access: text().notNull(),
	resource: text(),
	issuer: text().notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.clientId],
			foreignColumns: [mcpOauthClientsInMigrationFull01.id],
			name: "fk_b6e18bc14181cb8f0eb4f335"
		}).onDelete("cascade"),
]);

export const ssoProvidersInMigrationFull01 = migrationFull01.table("sso_providers", {
	id: text().primaryKey().notNull(),
	slug: text().notNull(),
	name: text().notNull(),
	preset: text().default('generic').notNull(),
	locationId: text("location_id"),
	issuer: text().notNull(),
	clientId: text("client_id").notNull(),
	clientSecret: text("client_secret"),
	scopes: text().default('openid email profile').notNull(),
	config: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_559482eda70bd8edebc9daed").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_adde4980894ce9eac143adcd"
		}).onDelete("cascade"),
]);

export const composioSettingsInMigrationFull01 = migrationFull01.table("composio_settings", {
	locationId: text("location_id").primaryKey().notNull(),
	apiKey: text("api_key"),
	keyHint: text("key_hint").default('').notNull(),
	webhook: text().default('{}').notNull(),
	allow: text().default('[]').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_798800b3e6a4194e4ed9a997"
		}).onDelete("cascade"),
]);

export const agentConversationsInMigrationFull01 = migrationFull01.table("agent_conversations", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	agentId: text("agent_id"),
	connection: text().default('').notNull(),
	title: text().default('').notNull(),
	source: text().default('chat').notNull(),
	messages: text().default('[]').notNull(),
	state: text().default('{}').notNull(),
	status: text().default('idle').notNull(),
	error: text().default('').notNull(),
	ui: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inputTokens: bigint("input_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outputTokens: bigint("output_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_3a0c67b4e5159b7560c6a305").using("btree", table.userId.asc().nullsLast(), table.locationId.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f5aa64a9422b481dfc66ff5c"
		}).onDelete("cascade"),
]);

export const pluginsInMigrationFull01 = migrationFull01.table("plugins", {
	id: text().primaryKey().notNull(),
	slug: text().notNull(),
	name: text().notNull(),
	icon: text().default('puzzle').notNull(),
	description: text().default('').notNull(),
	category: text().default('sonstiges').notNull(),
	ownerLocationId: text("owner_location_id"),
	ownerUserId: text("owner_user_id"),
	origin: text().default('werkstatt').notNull(),
	scope: text().default('private').notNull(),
	status: text().default('active').notNull(),
	activeVersionId: text("active_version_id"),
	marketVersionId: text("market_version_id"),
	wishId: text("wish_id"),
	killedAt: text("killed_at"),
	killedReason: text("killed_reason").default('').notNull(),
	runAs: text("run_as"),
	coreStatus: text("core_status").default('').notNull(),
	coreVersion: text("core_version").default('').notNull(),
	publishedAt: text("published_at"),
	publishedBy: text("published_by"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_0f98eff8814ec5774da4d87e").using("btree", table.slug.asc().nullsLast()),
	foreignKey({
			columns: [table.ownerUserId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_4eedb106f879ea6646aa51ef"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.ownerLocationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0c80eb15142a1678e521c34a"
		}).onDelete("set null"),
]);

export const werkstattBuildsInMigrationFull01 = migrationFull01.table("werkstatt_builds", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id"),
	userName: text("user_name").default('').notNull(),
	kind: text().default('new').notNull(),
	wishId: text("wish_id"),
	pluginId: text("plugin_id"),
	text: text().notNull(),
	title: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	stage: bigint({ mode: "number" }).default(0).notNull(),
	status: text().default('planning').notNull(),
	plan: text().default('{}').notNull(),
	created: text().default('[]').notNull(),
	log: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	estCostMicros: bigint("est_cost_micros", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	tokensIn: bigint("tokens_in", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	tokensOut: bigint("tokens_out", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	aiCalls: bigint("ai_calls", { mode: "number" }).default(0).notNull(),
	error: text().default('').notNull(),
	consent: text().default('{}').notNull(),
	approvalBy: text("approval_by"),
	approvalAt: text("approval_at"),
	approvalNote: text("approval_note").default('').notNull(),
	versionId: text("version_id"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	finishedAt: text("finished_at"),
	progress: text().default('{}').notNull(),
	ai: text().default('{}').notNull(),
}, (table) => [
	index("i_018e74242690c1a03c64f6aa").using("btree", table.status.asc().nullsLast(), table.updatedAt.asc().nullsLast()),
	index("i_4f1f5617b5ffa8ccaddc7b15").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_898ec5307cce5a5a8add5352"
		}).onDelete("cascade"),
]);

export const mcpCallsInMigrationFull01 = migrationFull01.table("mcp_calls", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id"),
	serverId: text("server_id").notNull(),
	tool: text().notNull(),
	source: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ok: bigint({ mode: "number" }).notNull(),
	error: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	chars: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_0653720f636aaf00f0ca2cc5").using("btree", table.serverId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	index("i_97857d5dc1723908e78fd1e0").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.serverId],
			foreignColumns: [mcpServersInMigrationFull01.id],
			name: "fk_bf291d9620d90e0289e5b5ea"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_99f9d3200b664db300c44821"
		}).onDelete("cascade"),
]);

export const wfxSplitInMigrationFull01 = migrationFull01.table("wfx_split", {
	id: text().primaryKey().notNull(),
	workflowId: text("workflow_id").notNull(),
	stepId: text("step_id").notNull(),
	runId: text("run_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	variant: bigint({ mode: "number" }).notNull(),
	name: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_8a70a2246ed13d1fa686c249").using("btree", table.workflowId.asc().nullsLast(), table.stepId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	uniqueIndex("i_ac7a972d19882d948e1b7671").using("btree", table.runId.asc().nullsLast(), table.stepId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_83748db8bf9cce3f6e31fe59"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_06a0f16b97672335035f04c9"
		}).onDelete("cascade"),
]);

export const pmCustomFieldsInMigrationFull01 = migrationFull01.table("pm_custom_fields", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	projectId: text("project_id"),
	key: text().notNull(),
	label: text().notNull(),
	type: text().default('text').notNull(),
	options: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_c69b17787ef27e05818d82a3").using("btree", table.locationId.asc().nullsLast(), table.projectId.asc().nullsLast()),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [pmProjectsInMigrationFull01.id],
			name: "fk_063fbc350fd9bdcc3bb7b980"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_984d3296666855361c28369b"
		}).onDelete("cascade"),
]);

export const salesTeamsInMigrationFull01 = migrationFull01.table("sales_teams", {
	id: text().primaryKey().notNull(),
	locationId: text("location_id").notNull(),
	name: text().notNull(),
	description: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_6e4b4019762251cd07187e77").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_4dd478fe84ead5c57c6bbb93"
		}).onDelete("cascade"),
]);

export const cloudTenantsInMigrationFull01 = migrationFull01.table("cloud_tenants", {
	id: text().primaryKey().notNull(),
	name: text().notNull(),
	slug: text().notNull(),
	email: text().default('').notNull(),
	locationId: text("location_id").notNull(),
	ownerUserId: text("owner_user_id"),
	coupon: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	comped: bigint({ mode: "number" }).default(0).notNull(),
	compUntil: text("comp_until"),
	supportUntil: text("support_until"),
	readOnlySince: text("read_only_since"),
	scheduleNotifiedAt: text("schedule_notified_at"),
	deletionAt: text("deletion_at"),
	deletionReason: text("deletion_reason").default('').notNull(),
	cancelReason: text("cancel_reason").default('').notNull(),
	cancelComment: text("cancel_comment").default('').notNull(),
	trialStartedAt: text("trial_started_at"),
	convertedAt: text("converted_at"),
	notes: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	deletedAt: text("deleted_at"),
}, (table) => [
	uniqueIndex("i_2659f15b697e9d7ea906d67b").using("btree", table.slug.asc().nullsLast()),
	uniqueIndex("i_44a80902b195577ae5f9896c").using("btree", table.locationId.asc().nullsLast()),
]);

export const cloudLocationsInMigrationFull01 = migrationFull01.table("cloud_locations", {
	locationId: text("location_id").primaryKey().notNull(),
	tenantId: text("tenant_id").notNull(),
	role: text().default('client').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_adfb37956b49e0e9de800adb").using("btree", table.tenantId.asc().nullsLast()),
	foreignKey({
			columns: [table.tenantId],
			foreignColumns: [cloudTenantsInMigrationFull01.id],
			name: "fk_df47602fdbf18928d1d733a2"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c65b02fd2ea66bb2c139e274"
		}).onDelete("cascade"),
]);

export const statusUpdatesInMigrationFull01 = migrationFull01.table("status_updates", {
	id: text().primaryKey().notNull(),
	incidentId: text("incident_id").notNull(),
	status: text().notNull(),
	body: text().notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_a247f10b0e4ba1e58db7207d").using("btree", table.incidentId.asc().nullsLast(), table.at.asc().nullsLast()),
	foreignKey({
			columns: [table.incidentId],
			foreignColumns: [statusIncidentsInMigrationFull01.id],
			name: "fk_d8dc826e3bbe793a031b9b1a"
		}).onDelete("cascade"),
]);

export const mkSegmentMembersInMigrationFull01 = migrationFull01.table("mk_segment_members", {
	segmentId: text("segment_id").notNull(),
	contactId: text("contact_id").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.segmentId],
			foreignColumns: [mkSegmentsInMigrationFull01.id],
			name: "fk_be12362d8473ab68300b0ae2"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.segmentId, table.contactId], name: "mk_segment_members_pkey"}),
]);

export const agencyBannerDismissalsInMigrationFull01 = migrationFull01.table("agency_banner_dismissals", {
	bannerId: text("banner_id").notNull(),
	userId: text("user_id").notNull(),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.bannerId],
			foreignColumns: [agencyBannersInMigrationFull01.id],
			name: "fk_387d7e60e1340b9d9f14dcf5"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.bannerId, table.userId], name: "agency_banner_dismissals_pkey"}),
]);

export const communityDmReadsInMigrationFull01 = migrationFull01.table("community_dm_reads", {
	threadId: text("thread_id").notNull(),
	contactId: text("contact_id").notNull(),
	lastReadAt: text("last_read_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.threadId],
			foreignColumns: [communityDmThreadsInMigrationFull01.id],
			name: "fk_197948cdc883f1ad2fee9a18"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.threadId, table.contactId], name: "community_dm_reads_pkey"}),
]);

export const communityReadsInMigrationFull01 = migrationFull01.table("community_reads", {
	postId: text("post_id").notNull(),
	contactId: text("contact_id").notNull(),
	readAt: text("read_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_2aa88dea315edbd20e2b35ba"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.postId],
			foreignColumns: [communityPostsInMigrationFull01.id],
			name: "fk_a080e3f9797b4ac9783638fe"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.postId, table.contactId], name: "community_reads_pkey"}),
]);

export const communityPresenceInMigrationFull01 = migrationFull01.table("community_presence", {
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	lastSeenAt: text("last_seen_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_d712769d36361dc7fa8f889c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9ba749bc6a0f0c6233d2ae01"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.contactId], name: "community_presence_pkey"}),
]);

export const communityWelcomeInMigrationFull01 = migrationFull01.table("community_welcome", {
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	sentAt: text("sent_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c0077b0f5ab52307a06e7010"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_fb78c135f7e150e11b5bffd4"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.groupId, table.contactId], name: "community_welcome_pkey"}),
]);

export const coursePathItemsInMigrationFull01 = migrationFull01.table("course_path_items", {
	pathId: text("path_id").notNull(),
	courseId: text("course_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	index("i_0bea9bb35f6eabd5aeb6fd9e").using("btree", table.courseId.asc().nullsLast()),
	foreignKey({
			columns: [table.courseId],
			foreignColumns: [coursesInMigrationFull01.id],
			name: "fk_8ee30f54000967b6a3ea3022"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pathId],
			foreignColumns: [coursePathsInMigrationFull01.id],
			name: "fk_f32120852a0ab1a8882cd32b"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.pathId, table.courseId], name: "course_path_items_pkey"}),
]);

export const feedbackVotesInMigrationFull01 = migrationFull01.table("feedback_votes", {
	feedbackId: text("feedback_id").notNull(),
	userId: text("user_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_e44db28a499910edd9bd4f3e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.feedbackId],
			foreignColumns: [feedbackItemsInMigrationFull01.id],
			name: "fk_ef0f5580f3d63aee2c0fa0bb"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.feedbackId, table.userId], name: "feedback_votes_pkey"}),
]);

export const inboxRrInMigrationFull01 = migrationFull01.table("inbox_rr", {
	locationId: text("location_id").notNull(),
	scope: text().notNull(),
	lastUserId: text("last_user_id"),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_96e71db4682b013555781213"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.scope], name: "inbox_rr_pkey"}),
]);

export const inboxMentionSeenInMigrationFull01 = migrationFull01.table("inbox_mention_seen", {
	noteId: text("note_id").notNull(),
	userId: text("user_id").notNull(),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.noteId],
			foreignColumns: [inboxTimelineInMigrationFull01.id],
			name: "fk_43f958c85911bfad7f81d750"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.noteId, table.userId], name: "inbox_mention_seen_pkey"}),
]);

export const oauthCalendarLinksInMigrationFull01 = migrationFull01.table("oauth_calendar_links", {
	connectionId: text("connection_id").notNull(),
	calendarId: text("calendar_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_91e4dae758f25390ca2152d6").using("btree", table.calendarId.asc().nullsLast()),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_4ca73bb8cff3ef0c5cac450a"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [oauthConnectionsInMigrationFull01.id],
			name: "fk_dbca747453d9c23761df1643"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.connectionId, table.calendarId], name: "oauth_calendar_links_pkey"}),
]);

export const pmAssigneesInMigrationFull01 = migrationFull01.table("pm_assignees", {
	taskId: text("task_id").notNull(),
	userId: text("user_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_0cf3a965d5b71afddcdb25a8").using("btree", table.userId.asc().nullsLast()),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_fb9d2656aa3770bfca3baad0"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.taskId, table.userId], name: "pm_assignees_pkey"}),
]);

export const pmWatchersInMigrationFull01 = migrationFull01.table("pm_watchers", {
	taskId: text("task_id").notNull(),
	userId: text("user_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_d45197b3a7a989f84f634ea3").using("btree", table.userId.asc().nullsLast()),
	foreignKey({
			columns: [table.taskId],
			foreignColumns: [tasksInMigrationFull01.id],
			name: "fk_e0f273db4e0fb123c9026804"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.taskId, table.userId], name: "pm_watchers_pkey"}),
]);

export const pushTaskSeenInMigrationFull01 = migrationFull01.table("push_task_seen", {
	taskId: text("task_id").notNull(),
	kind: text().notNull(),
	at: text().notNull(),
}, (table) => [
	primaryKey({ columns: [table.taskId, table.kind], name: "push_task_seen_pkey"}),
]);

export const socialChannelsInMigrationFull01 = migrationFull01.table("social_channels", {
	integrationId: text("integration_id").notNull(),
	locationId: text("location_id").notNull(),
	assignedAt: text("assigned_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0eef6b4862b62d8eb40b48dc"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.integrationId, table.locationId], name: "social_channels_pkey"}),
]);

export const wfxDndInMigrationFull01 = migrationFull01.table("wfx_dnd", {
	contactId: text("contact_id").notNull(),
	channel: text().notNull(),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_e9681a35b176d5f7ffdc6dd5"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.contactId, table.channel], name: "wfx_dnd_pkey"}),
]);

export const wfxFiredInMigrationFull01 = migrationFull01.table("wfx_fired", {
	kind: text().notNull(),
	key: text().notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_c28f4c2cacd5dbb8044fe535").using("btree", table.at.asc().nullsLast()),
	primaryKey({ columns: [table.kind, table.key], name: "wfx_fired_pkey"}),
]);

export const communityFollowsInMigrationFull01 = migrationFull01.table("community_follows", {
	postId: text("post_id").notNull(),
	contactId: text("contact_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_4ddccbb5696602ddc6f21f86"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.postId],
			foreignColumns: [communityPostsInMigrationFull01.id],
			name: "fk_3b203b7a58a2122d06d318c2"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.postId, table.contactId], name: "community_follows_pkey"}),
]);

export const communityActiveDaysInMigrationFull01 = migrationFull01.table("community_active_days", {
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	day: text().notNull(),
}, (table) => [
	index("i_1ab2698e0c725e18ceb1de34").using("btree", table.groupId.asc().nullsLast(), table.day.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_2b0b5dde4d4d3bbbb088a609"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_34c41e9e774549610c3ad005"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.groupId, table.contactId, table.day], name: "community_active_days_pkey"}),
]);

export const canvasMembersInMigrationFull01 = migrationFull01.table("canvas_members", {
	boardId: text("board_id").notNull(),
	userId: text("user_id").notNull(),
	role: text().default('edit').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_42ece75a6c9435b37d779587"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [canvasBoardsInMigrationFull01.id],
			name: "fk_0db2ef14978c6379a0dfcb90"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.boardId, table.userId], name: "canvas_members_pkey"}),
]);

export const channelSeenInMigrationFull01 = migrationFull01.table("channel_seen", {
	locationId: text("location_id").notNull(),
	channel: text().notNull(),
	eventId: text("event_id").notNull(),
	at: text().notNull(),
}, (table) => [
	index("i_dde2ba9021679815757ac5e0").using("btree", table.at.asc().nullsLast()),
	primaryKey({ columns: [table.locationId, table.channel, table.eventId], name: "channel_seen_pkey"}),
]);

export const cloudMailsInMigrationFull01 = migrationFull01.table("cloud_mails", {
	tenantId: text("tenant_id").notNull(),
	kind: text().notNull(),
	ref: text().default('').notNull(),
	sentAt: text("sent_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.tenantId, table.kind, table.ref], name: "cloud_mails_pkey"}),
]);

export const communityBlocksInMigrationFull01 = migrationFull01.table("community_blocks", {
	locationId: text("location_id").notNull(),
	blockerId: text("blocker_id").notNull(),
	blockedId: text("blocked_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.blockedId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_54a782e42a6e5b2d40b5aaa6"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.blockerId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c497bf773892c84e8a0e757c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_048bf0368a131a7fc745c14d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.blockerId, table.blockedId], name: "community_blocks_pkey"}),
]);

export const communityChecklistInMigrationFull01 = migrationFull01.table("community_checklist", {
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	itemId: text("item_id").notNull(),
	doneAt: text("done_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_1ff0141d3917d865160a9a72"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_fd7f3fb0bde6bb2b31fccc71"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.groupId, table.contactId, table.itemId], name: "community_checklist_pkey"}),
]);

export const communityPollVotesInMigrationFull01 = migrationFull01.table("community_poll_votes", {
	pollId: text("poll_id").notNull(),
	contactId: text("contact_id").notNull(),
	optionId: text("option_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_b7177b17df3312366131553d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pollId],
			foreignColumns: [communityPollsInMigrationFull01.id],
			name: "fk_3a866df728e4080c10236a3d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.pollId, table.contactId, table.optionId], name: "community_poll_votes_pkey"}),
]);

export const contactDupeIgnoresInMigrationFull01 = migrationFull01.table("contact_dupe_ignores", {
	locationId: text("location_id").notNull(),
	pair: text().notNull(),
	createdBy: text("created_by"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9cc37a7fd0bb643b62f1066c"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.pair], name: "contact_dupe_ignores_pkey"}),
]);

export const courseProgressInMigrationFull01 = migrationFull01.table("course_progress", {
	enrollmentId: text("enrollment_id").notNull(),
	lessonId: text("lesson_id").notNull(),
	completedAt: text("completed_at"),
	lastViewedAt: text("last_viewed_at"),
}, (table) => [
	foreignKey({
			columns: [table.lessonId],
			foreignColumns: [courseLessonsInMigrationFull01.id],
			name: "fk_812d1a3ec5f77d9de17aa211"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.enrollmentId],
			foreignColumns: [courseEnrollmentsInMigrationFull01.id],
			name: "fk_bd4f7f9e57070ee4c699bd3e"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.enrollmentId, table.lessonId], name: "course_progress_pkey"}),
]);

export const dateTriggerFiresInMigrationFull01 = migrationFull01.table("date_trigger_fires", {
	workflowId: text("workflow_id").notNull(),
	contactId: text("contact_id").notNull(),
	occurrence: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_4e30977f91ad0f6ff7a06045"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_9b276ffaf2e4043ea51fd6c2"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.workflowId, table.contactId, table.occurrence], name: "date_trigger_fires_pkey"}),
]);

export const googleReviewStatsInMigrationFull01 = migrationFull01.table("google_review_stats", {
	locationId: text("location_id").notNull(),
	day: text().notNull(),
	rating: doublePrecision().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	total: bigint({ mode: "number" }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c114ea0e5b09fcd1ca61b427"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.day], name: "google_review_stats_pkey"}),
]);

export const invStockInMigrationFull01 = migrationFull01.table("inv_stock", {
	locationId: text("location_id").notNull(),
	articleId: text("article_id").notNull(),
	placeId: text("place_id").notNull(),
	qty: doublePrecision().default(0).notNull(),
}, (table) => [
	index("i_7e994049db5b67cda7337079").using("btree", table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.placeId],
			foreignColumns: [invPlacesInMigrationFull01.id],
			name: "fk_da12c3c6cb74787f87d3ee02"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.articleId],
			foreignColumns: [invArticlesInMigrationFull01.id],
			name: "fk_8f4a9530d3115f61439684dc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_38b3fe14ff744c0dcdfcac78"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.articleId, table.placeId], name: "inv_stock_pkey"}),
]);

export const navUsageInMigrationFull01 = migrationFull01.table("nav_usage", {
	userId: text("user_id").notNull(),
	route: text().notNull(),
	day: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	n: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_985d0764a740cddc0ed0561a"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.route, table.day], name: "nav_usage_pkey"}),
]);

export const phonePresenceInMigrationFull01 = migrationFull01.table("phone_presence", {
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	available: bigint({ mode: "number" }).default(1).notNull(),
	seenAt: text("seen_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_d243ddf315980b5568e8f20d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_7dd998b78c25b08a9f004595"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.userId], name: "phone_presence_pkey"}),
]);

export const publicUploadAlertsInMigrationFull01 = migrationFull01.table("public_upload_alerts", {
	locationId: text("location_id").notNull(),
	scope: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	level: bigint({ mode: "number" }).notNull(),
	at: text().notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_156ce0589e6c0ab6feaaec9e"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.scope, table.level], name: "public_upload_alerts_pkey"}),
]);

export const saasUsageInMigrationFull01 = migrationFull01.table("saas_usage", {
	locationId: text("location_id").notNull(),
	month: text().notNull(),
	metric: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	count: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3cfdd6d53228edded0c99db0"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.month, table.metric], name: "saas_usage_pkey"}),
]);

export const stripeEventsInMigrationFull01 = migrationFull01.table("stripe_events", {
	locationId: text("location_id").notNull(),
	id: text().notNull(),
	type: text().notNull(),
	receivedAt: text("received_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.locationId, table.id], name: "stripe_events_pkey"}),
]);

export const teamchatReactionsInMigrationFull01 = migrationFull01.table("teamchat_reactions", {
	messageId: text("message_id").notNull(),
	userId: text("user_id").notNull(),
	emoji: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.messageId],
			foreignColumns: [teamchatMessagesInMigrationFull01.id],
			name: "fk_9d19c99784e4d224ec5f12c6"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.messageId, table.userId, table.emoji], name: "teamchat_reactions_pkey"}),
]);

export const voiceUserPrefsInMigrationFull01 = migrationFull01.table("voice_user_prefs", {
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e799e9b55f0a6091742e676e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_a0ccea2e34e67202197b4e02"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.locationId], name: "voice_user_prefs_pkey"}),
]);

export const wfxDripInMigrationFull01 = migrationFull01.table("wfx_drip", {
	workflowId: text("workflow_id").notNull(),
	stepId: text("step_id").notNull(),
	slotAt: text("slot_at").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	used: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.workflowId],
			foreignColumns: [workflowsInMigrationFull01.id],
			name: "fk_345206731bde307ee835e353"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.workflowId, table.stepId, table.slotAt], name: "wfx_drip_pkey"}),
]);

export const wfxRrInMigrationFull01 = migrationFull01.table("wfx_rr", {
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	userId: text("user_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	current: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_9820548e8509814325fd223d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ec5ef3569230dd436c8c972a"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.key, table.userId], name: "wfx_rr_pkey"}),
]);

export const wikiFavoritesInMigrationFull01 = migrationFull01.table("wiki_favorites", {
	userId: text("user_id").notNull(),
	pageId: text("page_id").notNull(),
	locationId: text("location_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_1a511bb211fda5921e3bcb35"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pageId],
			foreignColumns: [wikiPagesInMigrationFull01.id],
			name: "fk_cf8e9f323f3bcae8e1701fee"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_c275ad7781932f11b1f36cd6"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.pageId], name: "wiki_favorites_pkey"}),
]);

export const invoiceCountersInMigrationFull01 = migrationFull01.table("invoice_counters", {
	locationId: text("location_id").notNull(),
	range: text().notNull(),
	period: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	last: bigint({ mode: "number" }).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_993d3f66e2646e80f16bdff6"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.range, table.period], name: "invoice_counters_pkey"}),
]);

export const attributionVisitorsInMigrationFull01 = migrationFull01.table("attribution_visitors", {
	locationId: text("location_id").notNull(),
	visitorId: text("visitor_id").notNull(),
	contactId: text("contact_id"),
	createdAt: text("created_at").notNull(),
	lastSeenAt: text("last_seen_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_1993db9a478c3bcb4d25257a"
		}).onDelete("set null"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cf65b16bfe23a5a4a9eb2f3d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.visitorId], name: "attribution_visitors_pkey"}),
]);

export const booksSyncContactsInMigrationFull01 = migrationFull01.table("books_sync_contacts", {
	locationId: text("location_id").notNull(),
	provider: text().notNull(),
	contactId: text("contact_id").notNull(),
	remoteId: text("remote_id").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c5396fe589a2cec61a27f4c7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ac272a1ffa1517eaad7ac13f"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.provider, table.contactId], name: "books_sync_contacts_pkey"}),
]);

export const communityEventAttendanceInMigrationFull01 = migrationFull01.table("community_event_attendance", {
	eventId: text("event_id").notNull(),
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	joinedAt: text("joined_at").notNull(),
}, (table) => [
	index("i_eb4b0b18bf8a5a00e5482c87").using("btree", table.groupId.asc().nullsLast(), table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5bdf5ae07f8e06b53937df84"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_ef629dc7a3f17b6ff22f1a8e"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_a96dc0b84288ad337c63225d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.eventId],
			foreignColumns: [communityEventsInMigrationFull01.id],
			name: "fk_47a36280fd29a881116ded83"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.eventId, table.contactId], name: "community_event_attendance_pkey"}),
]);

export const communityLikesInMigrationFull01 = migrationFull01.table("community_likes", {
	targetId: text("target_id").notNull(),
	contactId: text("contact_id").notNull(),
	kind: text().notNull(),
	groupId: text("group_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_1f360b91ea0e4cc627f651ee"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_bf101befe3aca95579963f58"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.targetId, table.contactId], name: "community_likes_pkey"}),
]);

export const communityLeaderboardArchiveInMigrationFull01 = migrationFull01.table("community_leaderboard_archive", {
	groupId: text("group_id").notNull(),
	locationId: text("location_id").notNull(),
	month: text().notNull(),
	rows: text().default('[]').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_0daa5abf9f24c571eef15173"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_3378b58218efbfbc406d514d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.groupId, table.month], name: "community_leaderboard_archive_pkey"}),
]);

export const feedbackLinksInMigrationFull01 = migrationFull01.table("feedback_links", {
	feedbackId: text("feedback_id").notNull(),
	userId: text("user_id").notNull(),
	locationId: text("location_id"),
	role: text().default('reporter').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_2714e34dc67f11d1b8c30948").using("btree", table.userId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_22d4878c6ad1f478934bf2e7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.feedbackId],
			foreignColumns: [feedbackItemsInMigrationFull01.id],
			name: "fk_cdd5a0476189cb16a5ea7c43"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.feedbackId, table.userId], name: "feedback_links_pkey"}),
]);

export const npsSendsInMigrationFull01 = migrationFull01.table("nps_sends", {
	campaignId: text("campaign_id").notNull(),
	contactId: text("contact_id").notNull(),
	status: text().default('pending').notNull(),
	error: text().default('').notNull(),
	sentAt: text("sent_at"),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_ae171bedf1d81daec58d4e58"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.campaignId],
			foreignColumns: [npsCampaignsInMigrationFull01.id],
			name: "fk_30a62d4906a4a977ec1eaeb5"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.campaignId, table.contactId], name: "nps_sends_pkey"}),
]);

export const payRefsInMigrationFull01 = migrationFull01.table("pay_refs", {
	provider: text().notNull(),
	ref: text().notNull(),
	sessionId: text("session_id").notNull(),
	locationId: text("location_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_7fe175d5ba57887fffd534ab").using("btree", table.locationId.asc().nullsLast()),
	index("i_cb41e6ee7edef419dbe150c2").using("btree", table.sessionId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_ac20674ccdb9df5c5629d390"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.sessionId],
			foreignColumns: [paySessionsInMigrationFull01.id],
			name: "fk_052352299897ef0005aaa3f5"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.provider, table.ref], name: "pay_refs_pkey"}),
]);

export const payEventsInMigrationFull01 = migrationFull01.table("pay_events", {
	locationId: text("location_id").notNull(),
	provider: text().notNull(),
	id: text().notNull(),
	type: text().default('').notNull(),
	receivedAt: text("received_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_54aa39cd1968dc15a7f500ff"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.provider, table.id], name: "pay_events_pkey"}),
]);

export const pluginJobStateInMigrationFull01 = migrationFull01.table("plugin_job_state", {
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id").notNull(),
	jobId: text("job_id").notNull(),
	lastRunAt: text("last_run_at"),
	nextRunAt: text("next_run_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.pluginId, table.locationId, table.jobId], name: "plugin_job_state_pkey"}),
]);

export const pluginStorageInMigrationFull01 = migrationFull01.table("plugin_storage", {
	pluginId: text("plugin_id").notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	value: text().notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.pluginId, table.locationId, table.key], name: "plugin_storage_pkey"}),
]);

export const recordPropsInMigrationFull01 = migrationFull01.table("record_props", {
	locationId: text("location_id").notNull(),
	objectKey: text("object_key").notNull(),
	recordId: text("record_id").notNull(),
	props: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c9a39a966c8e01415b5ac221"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.objectKey, table.recordId], name: "record_props_pkey"}),
]);

export const restHookSamplesInMigrationFull01 = migrationFull01.table("rest_hook_samples", {
	locationId: text("location_id").notNull(),
	event: text().notNull(),
	eventId: text("event_id").notNull(),
	payload: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.locationId, table.event, table.eventId], name: "rest_hook_samples_pkey"}),
]);

export const salesTeamMembersInMigrationFull01 = migrationFull01.table("sales_team_members", {
	teamId: text("team_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	role: text().default('member').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_94f126caa11b818451747edd").using("btree", table.userId.asc().nullsLast(), table.locationId.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_cca9666d2bf4b4fbd9d789f9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_8f1c9ac94e62e0f6a67be4a0"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.teamId],
			foreignColumns: [salesTeamsInMigrationFull01.id],
			name: "fk_f80d5d567f9aab281fd3bdb8"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.teamId, table.userId], name: "sales_team_members_pkey"}),
]);

export const socialCommentAuthorsInMigrationFull01 = migrationFull01.table("social_comment_authors", {
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	authorId: text("author_id").notNull(),
	contactId: text("contact_id").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_9cfdf2b5f619c1c50963ef42").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_c0b180ddbbaf5a6f10af1e09"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_30027e33d91a99070a17595f"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.platform, table.authorId], name: "social_comment_authors_pkey"}),
]);

export const slackThreadsInMigrationFull01 = migrationFull01.table("slack_threads", {
	locationId: text("location_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	slackChannel: text("slack_channel").notNull(),
	threadTs: text("thread_ts").notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_d53496ea775c16a002c27bd9").using("btree", table.locationId.asc().nullsLast(), table.slackChannel.asc().nullsLast(), table.threadTs.asc().nullsLast()),
	foreignKey({
			columns: [table.conversationId],
			foreignColumns: [conversationsInMigrationFull01.id],
			name: "fk_75f95e2ceefc4ad3bc867128"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cae7341dd83d21a0d814d155"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.conversationId], name: "slack_threads_pkey"}),
]);

export const abAssignmentsInMigrationFull01 = migrationFull01.table("ab_assignments", {
	testId: text("test_id").notNull(),
	visitor: text().notNull(),
	variantId: text("variant_id").notNull(),
	createdAt: text("created_at").notNull(),
	convertedAt: text("converted_at"),
	contactId: text("contact_id"),
}, (table) => [
	index("i_e7e16a5d8628fd1519981e32").using("btree", table.visitor.asc().nullsLast()),
	foreignKey({
			columns: [table.variantId],
			foreignColumns: [abVariantsInMigrationFull01.id],
			name: "fk_e05aaad41d7414430104ce0f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.testId],
			foreignColumns: [abTestsInMigrationFull01.id],
			name: "fk_b47247014829df909f7f2576"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.testId, table.visitor], name: "ab_assignments_pkey"}),
]);

export const xrLayoutsInMigrationFull01 = migrationFull01.table("xr_layouts", {
	userId: text("user_id").notNull(),
	kind: text().notNull(),
	subjectId: text("subject_id").default('').notNull(),
	locationId: text("location_id"),
	data: text().notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_d868a2e064dfb8e26902ed9b").using("btree", table.kind.asc().nullsLast(), table.subjectId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f16d9eaa9828e37455c64f7b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_0bb383c7cb9e6c2c07f4f93b"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.kind, table.subjectId], name: "xr_layouts_pkey"}),
]);

export const affiliateReferralsInMigrationFull01 = migrationFull01.table("affiliate_referrals", {
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	affiliateId: text("affiliate_id").notNull(),
	programId: text("program_id").notNull(),
	touchAt: text("touch_at"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.affiliateId],
			foreignColumns: [affiliatesInMigrationFull01.id],
			name: "fk_328828a9718b3133821c1eba"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_05e07a5ca26acd39bdcfe626"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e4e87f491977e87393bc018f"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.contactId], name: "affiliate_referrals_pkey"}),
]);

export const cloudLegalInMigrationFull01 = migrationFull01.table("cloud_legal", {
	doc: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).notNull(),
	body: text().notNull(),
	hash: text().notNull(),
	createdAt: text("created_at").notNull(),
	createdBy: text("created_by").default('').notNull(),
}, (table) => [
	primaryKey({ columns: [table.doc, table.version], name: "cloud_legal_pkey"}),
]);

export const communityRolesInMigrationFull01 = migrationFull01.table("community_roles", {
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	role: text().notNull(),
	grantedBy: text("granted_by").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_03e434bf3388af6630d578fe"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_873454d19c9b735be7008dac"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_1ea35e6bebf37a326cb0f79a"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.groupId, table.contactId], name: "community_roles_pkey"}),
]);

export const companionPrefsInMigrationFull01 = migrationFull01.table("companion_prefs", {
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	data: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
	lastEvalAt: text("last_eval_at"),
	lastSig: text("last_sig").default('').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_bf3ba82cc9fb4e840625df68"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_ccce976d02c279878b42ea41"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.locationId], name: "companion_prefs_pkey"}),
]);

export const companionGrowthMemoryInMigrationFull01 = migrationFull01.table("companion_growth_memory", {
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	sig: text().default('').notNull(),
	title: text().default('').notNull(),
	saidAt: text("said_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_e84ccb67f03a55ca608f9e27"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_354e534507749e1cb677d6f5"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.locationId, table.key], name: "companion_growth_memory_pkey"}),
]);

export const hrLeaveYearsInMigrationFull01 = migrationFull01.table("hr_leave_years", {
	employeeId: text("employee_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	year: bigint({ mode: "number" }).notNull(),
	carryoverDays: doublePrecision("carryover_days").default(0).notNull(),
	adjustmentDays: doublePrecision("adjustment_days").default(0).notNull(),
	note: text().default('').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.employeeId],
			foreignColumns: [hrEmployeesInMigrationFull01.id],
			name: "fk_0495394016479ee277939a6d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.employeeId, table.year], name: "hr_leave_years_pkey"}),
]);

export const hubspotIdsInMigrationFull01 = migrationFull01.table("hubspot_ids", {
	locationId: text("location_id").notNull(),
	object: text().notNull(),
	hubspotId: text("hubspot_id").notNull(),
	localId: text("local_id").notNull(),
	extra: text(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.locationId, table.object, table.hubspotId], name: "hubspot_ids_pkey"}),
]);

export const igcStoryPendingInMigrationFull01 = migrationFull01.table("igc_story_pending", {
	locationId: text("location_id").notNull(),
	externalId: text("external_id").notNull(),
	storyId: text("story_id").default('').notNull(),
	text: text().default('').notNull(),
	fromId: text("from_id").default('').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_166991f12fe6ce9626357581"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.externalId], name: "igc_story_pending_pkey"}),
]);

export const recordAccessRulesInMigrationFull01 = migrationFull01.table("record_access_rules", {
	locationId: text("location_id").notNull(),
	subjectType: text("subject_type").notNull(),
	subjectId: text("subject_id").default('').notNull(),
	levels: text().default('{}').notNull(),
	hidden: text().default('{}').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_9025b0a8b2bc3e1eb3ec1bcf"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.subjectType, table.subjectId], name: "record_access_rules_pkey"}),
]);

export const siteMissesInMigrationFull01 = migrationFull01.table("site_misses", {
	funnelId: text("funnel_id").notNull(),
	locationId: text("location_id").notNull(),
	path: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	hits: bigint({ mode: "number" }).default(1).notNull(),
	firstAt: text("first_at").notNull(),
	lastAt: text("last_at").notNull(),
}, (table) => [
	index("i_b6f6df698a30c840c56116ac").using("btree", table.locationId.asc().nullsLast(), table.lastAt.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_5f90028a00e70b4bdc6f32c8"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.funnelId, table.path], name: "site_misses_pkey"}),
]);

export const teamAvailabilityInMigrationFull01 = migrationFull01.table("team_availability", {
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	paused: bigint({ mode: "number" }).default(0).notNull(),
	hours: text(),
	tz: text(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_510b1173fee4919d921dbda8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_33caa352ccb0cb9c9ec8696e"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.userId], name: "team_availability_pkey"}),
]);

export const teamcalMembersInMigrationFull01 = migrationFull01.table("teamcal_members", {
	calendarId: text("calendar_id").notNull(),
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	weight: bigint({ mode: "number" }).default(1).notNull(),
	hours: text(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	position: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_7badb8e4d70025ab4041ccc3"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3695429477479618ec15bc35"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.calendarId],
			foreignColumns: [calendarsInMigrationFull01.id],
			name: "fk_a8cf24ca00ad4c919b75d958"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.calendarId, table.userId], name: "teamcal_members_pkey"}),
]);

export const teamchatMembersInMigrationFull01 = migrationFull01.table("teamchat_members", {
	channelId: text("channel_id").notNull(),
	userId: text("user_id").notNull(),
	role: text().default('member').notNull(),
	notify: text().default('').notNull(),
	lastReadAt: text("last_read_at"),
	joinedAt: text("joined_at").notNull(),
}, (table) => [
	index("i_15bba2d4e55dc55b2f40af1b").using("btree", table.userId.asc().nullsLast()),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_603175edf08b7e94d534d4fa"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.channelId],
			foreignColumns: [teamchatChannelsInMigrationFull01.id],
			name: "fk_bbaaee4b0335b7cfb63b5ed2"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.channelId, table.userId], name: "teamchat_members_pkey"}),
]);

export const umzugItemsInMigrationFull01 = migrationFull01.table("umzug_items", {
	jobId: text("job_id").notNull(),
	kind: text().notNull(),
	localId: text("local_id").notNull(),
	extId: text("ext_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	created: bigint({ mode: "number" }).default(1).notNull(),
	before: text(),
}, (table) => [
	foreignKey({
			columns: [table.jobId],
			foreignColumns: [umzugJobsInMigrationFull01.id],
			name: "fk_8f67f17d85d9605d020362cd"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.jobId, table.kind, table.localId], name: "umzug_items_pkey"}),
]);

export const voiceUsageInMigrationFull01 = migrationFull01.table("voice_usage", {
	locationId: text("location_id").notNull(),
	day: text().notNull(),
	kind: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	calls: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	units: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	ms: bigint({ mode: "number" }).default(0).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_31c2a39bb0dd76d3eecff1c8"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.day, table.kind], name: "voice_usage_pkey"}),
]);

export const webinarRemindersInMigrationFull01 = migrationFull01.table("webinar_reminders", {
	registrationId: text("registration_id").notNull(),
	key: text().notNull(),
	channel: text().notNull(),
	status: text().notNull(),
	error: text().default('').notNull(),
	sentAt: text("sent_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.registrationId],
			foreignColumns: [webinarRegistrationsInMigrationFull01.id],
			name: "fk_35223a8752e2a7f2a4c9096c"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.registrationId, table.key, table.channel], name: "webinar_reminders_pkey"}),
]);

export const webinarVotesInMigrationFull01 = migrationFull01.table("webinar_votes", {
	registrationId: text("registration_id").notNull(),
	pollId: text("poll_id").notNull(),
	webinarId: text("webinar_id").notNull(),
	locationId: text("location_id").notNull(),
	choice: text().notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_f99edf6a0f3c4a008206769a").using("btree", table.webinarId.asc().nullsLast(), table.pollId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_3c66ab2fc9c3f7676612a0a1"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.webinarId],
			foreignColumns: [webinarsInMigrationFull01.id],
			name: "fk_e55d77dc043a04af8089f3b7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.registrationId],
			foreignColumns: [webinarRegistrationsInMigrationFull01.id],
			name: "fk_09c4cb0a21a53cf8347f88f2"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.registrationId, table.pollId], name: "webinar_votes_pkey"}),
]);

export const aiConnectionUsageInMigrationFull01 = migrationFull01.table("ai_connection_usage", {
	connectionId: text("connection_id").notNull(),
	locationId: text("location_id").notNull(),
	day: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	calls: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	inputTokens: bigint("input_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	outputTokens: bigint("output_tokens", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	costMicros: bigint("cost_micros", { mode: "number" }).default(0).notNull(),
}, (table) => [
	primaryKey({ columns: [table.connectionId, table.locationId, table.day], name: "ai_connection_usage_pkey"}),
]);

export const aiSubscriptionPendingInMigrationFull01 = migrationFull01.table("ai_subscription_pending", {
	userId: text("user_id").notNull(),
	kind: text().notNull(),
	secret: text().notNull(),
	clientId: text("client_id").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
	expiresAt: text("expires_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_0a66a1191d7bdbc2364b5326"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.kind], name: "ai_subscription_pending_pkey"}),
]);

export const communityBadgeAwardsInMigrationFull01 = migrationFull01.table("community_badge_awards", {
	badgeId: text("badge_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	groupId: text("group_id").notNull(),
	awardedAt: text("awarded_at").notNull(),
	awardedBy: text("awarded_by").default('').notNull(),
	reason: text().default('').notNull(),
}, (table) => [
	index("i_55bab8505f08ee8ad731850e").using("btree", table.contactId.asc().nullsLast(), table.groupId.asc().nullsLast()),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_37afb05dc5d24d81099ad6ae"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_384a3eb1897b88071079d8bc"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_a383ddf133ca70bf0230d62b"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.badgeId],
			foreignColumns: [communityBadgesInMigrationFull01.id],
			name: "fk_c7cb8f4afde740eec0400d26"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.badgeId, table.contactId], name: "community_badge_awards_pkey"}),
]);

export const communityPushPrefsInMigrationFull01 = migrationFull01.table("community_push_prefs", {
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dms: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	mentions: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	replies: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	posts: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	announcements: bigint({ mode: "number" }).default(1).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_7f6cccaa23ec4f9f29a138e7"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a7a033a2ec31ce3e7b676c4e"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.contactId], name: "community_push_prefs_pkey"}),
]);

export const connectorSettingsInMigrationFull01 = migrationFull01.table("connector_settings", {
	locationId: text("location_id").notNull(),
	key: text().notNull(),
	data: text().default('{}').notNull(),
	lastTestAt: text("last_test_at"),
	lastResult: text("last_result").default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	lastOk: bigint("last_ok", { mode: "number" }),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_29d8304a632a22288b77a837"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.key], name: "connector_settings_pkey"}),
]);

export const coursePathMembersInMigrationFull01 = migrationFull01.table("course_path_members", {
	pathId: text("path_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	source: text().default('manual').notNull(),
	sourceRef: text("source_ref").default('').notNull(),
	enrolledAt: text("enrolled_at").notNull(),
	completedAt: text("completed_at"),
}, (table) => [
	index("i_4520d120b8766124aeff5338").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_be1c8a535367889888f08393"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_827efcefc1f6fcdb865e4482"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.pathId],
			foreignColumns: [coursePathsInMigrationFull01.id],
			name: "fk_595543612b18e592b3cb9ddb"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.pathId, table.contactId], name: "course_path_members_pkey"}),
]);

export const metaIdentitiesInMigrationFull01 = migrationFull01.table("meta_identities", {
	locationId: text("location_id").notNull(),
	channel: text().notNull(),
	externalId: text("external_id").notNull(),
	contactId: text("contact_id").notNull(),
	name: text().default('').notNull(),
	createdAt: text("created_at").notNull(),
	accountId: text("account_id").default('').notNull(),
}, (table) => [
	index("i_767594a379ea2fa798ba8dc3").using("btree", table.contactId.asc().nullsLast(), table.channel.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_3005836af1008351c4bd7910"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_186a3ff2d5043b9890a4f3cd"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.channel, table.externalId], name: "meta_identities_pkey"}),
]);

export const payAccountsInMigrationFull01 = migrationFull01.table("pay_accounts", {
	locationId: text("location_id").notNull(),
	provider: text().notNull(),
	secrets: text().default('').notNull(),
	options: text().default('{}').notNull(),
	hint: text().default('').notNull(),
	checkedAt: text("checked_at"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fb8e48316a78cde7c73028af"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.provider], name: "pay_accounts_pkey"}),
]);

export const studioVersionsInMigrationFull01 = migrationFull01.table("studio_versions", {
	projectId: text("project_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	n: bigint({ mode: "number" }).notNull(),
	label: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	files: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bytes: bigint({ mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d9a20f574d6aeda4ecff17b9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.projectId],
			foreignColumns: [studioProjectsInMigrationFull01.id],
			name: "fk_11741fa5e2b05db13fcd798a"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.projectId, table.n], name: "studio_versions_pkey"}),
]);

export const campaignRecipientsInMigrationFull01 = migrationFull01.table("campaign_recipients", {
	campaignId: text("campaign_id").notNull(),
	contactId: text("contact_id").notNull(),
	status: text().notNull(),
	error: text().default('').notNull(),
	messageId: text("message_id"),
	sentAt: text("sent_at"),
	variant: text().default('').notNull(),
	sendAt: text("send_at"),
}, (table) => [
	index("i_365a8091ab18faf6bc61347f").using("btree", table.campaignId.asc().nullsLast(), table.status.asc().nullsLast(), table.sendAt.asc().nullsLast()),
	foreignKey({
			columns: [table.campaignId],
			foreignColumns: [campaignsInMigrationFull01.id],
			name: "fk_99511a6995d9cc886b7d458c"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.campaignId, table.contactId], name: "campaign_recipients_pkey"}),
]);

export const companionGrowthRunsInMigrationFull01 = migrationFull01.table("companion_growth_runs", {
	userId: text("user_id").notNull(),
	locationId: text("location_id").notNull(),
	kind: text().notNull(),
	slot: text().notNull(),
	sig: text().default('').notNull(),
	say: text().default('').notNull(),
	checkinId: text("checkin_id"),
	createdAt: text("created_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_c93e2b3531fe068a3ad3062f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_0cb9db0bd0c4b5686511cb37"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.locationId, table.kind, table.slot], name: "companion_growth_runs_pkey"}),
]);

export const googleLeadsInMigrationFull01 = migrationFull01.table("google_leads", {
	leadId: text("lead_id").notNull(),
	locationId: text("location_id").notNull(),
	contactId: text("contact_id"),
	formId: text("form_id").default('').notNull(),
	campaignId: text("campaign_id").default('').notNull(),
	gclid: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	isTest: bigint("is_test", { mode: "number" }).default(0).notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_f1ab7ca0992cf74fa7a6f99e").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_a54424cdbb42aa627f327c27"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.leadId, table.locationId], name: "google_leads_pkey"}),
]);

export const pmTimesheetsInMigrationFull01 = migrationFull01.table("pm_timesheets", {
	locationId: text("location_id").notNull(),
	userId: text("user_id").notNull(),
	week: text().notNull(),
	status: text().default('submitted').notNull(),
	submittedAt: text("submitted_at"),
	decidedBy: text("decided_by"),
	decidedAt: text("decided_at"),
	note: text().default('').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_570e623c595dbabef713aeca"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.userId, table.week], name: "pm_timesheets_pkey"}),
]);

export const umzugIdsInMigrationFull01 = migrationFull01.table("umzug_ids", {
	locationId: text("location_id").notNull(),
	ns: text().notNull(),
	kind: text().notNull(),
	extId: text("ext_id").notNull(),
	localId: text("local_id").notNull(),
	extra: text(),
	jobId: text("job_id"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_169a02e53c4315ad05c4071c").using("btree", table.locationId.asc().nullsLast(), table.localId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_cafaa957be7b03a35fc64a7d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.ns, table.kind, table.extId], name: "umzug_ids_pkey"}),
]);

export const coursePlaybackInMigrationFull01 = migrationFull01.table("course_playback", {
	enrollmentId: text("enrollment_id").notNull(),
	lessonId: text("lesson_id").notNull(),
	positionSec: doublePrecision("position_sec").default(0).notNull(),
	durationSec: doublePrecision("duration_sec").default(0).notNull(),
	furthestSec: doublePrecision("furthest_sec").default(0).notNull(),
	watchedSec: doublePrecision("watched_sec").default(0).notNull(),
	speed: doublePrecision().default(1).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_dfc186a7a841166b67d6afa9").using("btree", table.lessonId.asc().nullsLast()),
	foreignKey({
			columns: [table.lessonId],
			foreignColumns: [courseLessonsInMigrationFull01.id],
			name: "fk_c79cf7e3886221e04a424436"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.enrollmentId],
			foreignColumns: [courseEnrollmentsInMigrationFull01.id],
			name: "fk_19fe87341dca4404d233faf6"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.enrollmentId, table.lessonId], name: "course_playback_pkey"}),
]);

export const adsAccountsInMigrationFull01 = migrationFull01.table("ads_accounts", {
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	config: text().default('{}').notNull(),
	secrets: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	lastSyncAt: text("last_sync_at"),
	lastError: text("last_error"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_08658b56394be6964cf3ee58"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.platform], name: "ads_accounts_pkey"}),
]);

export const canvasElementsInMigrationFull01 = migrationFull01.table("canvas_elements", {
	boardId: text("board_id").notNull(),
	id: text().notNull(),
	data: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	version: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seq: bigint({ mode: "number" }).default(0).notNull(),
	z: doublePrecision().default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	deleted: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
	updatedBy: text("updated_by").default('').notNull(),
}, (table) => [
	index("i_068d371402918cd80142a54d").using("btree", table.boardId.asc().nullsLast(), table.seq.asc().nullsLast()),
	foreignKey({
			columns: [table.boardId],
			foreignColumns: [canvasBoardsInMigrationFull01.id],
			name: "fk_8ceb2f39f7ef28b619898576"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.boardId, table.id], name: "canvas_elements_pkey"}),
]);

export const communityChallengeMembersInMigrationFull01 = migrationFull01.table("community_challenge_members", {
	challengeId: text("challenge_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	joinedAt: text("joined_at").notNull(),
	completedAt: text("completed_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	checkins: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	streak: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	bestStreak: bigint("best_streak", { mode: "number" }).default(0).notNull(),
	lastDay: text("last_day").default('').notNull(),
}, (table) => [
	index("i_ef5f0243859458b5961b0c71").using("btree", table.contactId.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_5712cf69498b93ab54b27bc8"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_e4fa8dd41dcdea4f086c2e21"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.challengeId],
			foreignColumns: [communityChallengesInMigrationFull01.id],
			name: "fk_176aa32e69599387c1648ad8"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.challengeId, table.contactId], name: "community_challenge_members_pkey"}),
]);

export const communityMembersInMigrationFull01 = migrationFull01.table("community_members", {
	groupId: text("group_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	joinedAt: text("joined_at").notNull(),
	lastSeenAt: text("last_seen_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	level: bigint({ mode: "number" }).default(1).notNull(),
	bannedAt: text("banned_at"),
	banReason: text("ban_reason").default('').notNull(),
	bannedBy: text("banned_by").default('').notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dcedf4f9beb2ad9f5761765f"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_336a4722848c53876e77f07c"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.groupId],
			foreignColumns: [communityGroupsInMigrationFull01.id],
			name: "fk_43d92ce075372cdb1d5142d6"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.groupId, table.contactId], name: "community_members_pkey"}),
]);

export const communityProfileExtInMigrationFull01 = migrationFull01.table("community_profile_ext", {
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	headline: text().default('').notNull(),
	city: text().default('').notNull(),
	country: text().default('').notNull(),
	links: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	showOnMap: bigint("show_on_map", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	showOnline: bigint("show_online", { mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	showActivity: bigint("show_activity", { mode: "number" }).default(1).notNull(),
}, (table) => [
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_f16bac15e99bb2c8f8bd3aaf"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_984b0202c073bc7dfb934e33"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.contactId], name: "community_profile_ext_pkey"}),
]);

export const leadScoresInMigrationFull01 = migrationFull01.table("lead_scores", {
	modelId: text("model_id").notNull(),
	contactId: text("contact_id").notNull(),
	locationId: text("location_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	score: bigint({ mode: "number" }).default(0).notNull(),
	label: text().default('').notNull(),
	breakdown: text().default('[]').notNull(),
	lastEngagementAt: text("last_engagement_at"),
	calculatedAt: text("calculated_at").notNull(),
	changedAt: text("changed_at"),
}, (table) => [
	index("i_7b0f558e2d92d3e6ae3e308c").using("btree", table.contactId.asc().nullsLast()),
	index("i_ae23d29148c3e52f04e1f49b").using("btree", table.modelId.asc().nullsLast(), table.score.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_d44ce624010eec0e9d3448f9"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.modelId],
			foreignColumns: [leadScoreModelsInMigrationFull01.id],
			name: "fk_124be7be9075370f1857734f"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.modelId, table.contactId], name: "lead_scores_pkey"}),
]);

export const saasUsageReportsInMigrationFull01 = migrationFull01.table("saas_usage_reports", {
	locationId: text("location_id").notNull(),
	month: text().notNull(),
	metric: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	quantity: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	amountCents: bigint("amount_cents", { mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	stripeId: text("stripe_id").default('').notNull(),
	error: text().default('').notNull(),
	reportedAt: text("reported_at").notNull(),
}, (table) => [
	primaryKey({ columns: [table.locationId, table.month, table.metric], name: "saas_usage_reports_pkey"}),
]);

export const academyProgressInMigrationFull01 = migrationFull01.table("academy_progress", {
	userId: text("user_id").notNull(),
	tourId: text("tour_id").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	step: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	maxStep: bigint("max_step", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	total: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	done: bigint({ mode: "number" }).default(0).notNull(),
	startedAt: text("started_at").notNull(),
	updatedAt: text("updated_at").notNull(),
	completedAt: text("completed_at"),
}, (table) => [
	foreignKey({
			columns: [table.userId],
			foreignColumns: [usersInMigrationFull01.id],
			name: "fk_986b22a6bdb2c6c54248d6a2"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.userId, table.tourId], name: "academy_progress_pkey"}),
]);

export const adsRemoteInMigrationFull01 = migrationFull01.table("ads_remote", {
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	campaignId: text("campaign_id").notNull(),
	name: text().default('').notNull(),
	status: text().default('other').notNull(),
	rawStatus: text("raw_status").default('').notNull(),
	objective: text().default('').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	budgetCents: bigint("budget_cents", { mode: "number" }),
	budgetType: text("budget_type"),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dc2ecac82a48e4b1e8e0c007"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.platform, table.campaignId], name: "ads_remote_pkey"}),
]);

export const channelIdentitiesInMigrationFull01 = migrationFull01.table("channel_identities", {
	locationId: text("location_id").notNull(),
	channel: text().notNull(),
	externalId: text("external_id").notNull(),
	contactId: text("contact_id").notNull(),
	name: text().default('').notNull(),
	handle: text().default('').notNull(),
	chatId: text("chat_id").default('').notNull(),
	data: text().default('{}').notNull(),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	index("i_3b843aed485609f41efe0ae4").using("btree", table.contactId.asc().nullsLast(), table.channel.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_05c4fba4997e5f0989f62925"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_f729744e54806e13057d3357"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.channel, table.externalId], name: "channel_identities_pkey"}),
]);

export const communityProfilesInMigrationFull01 = migrationFull01.table("community_profiles", {
	locationId: text("location_id").notNull(),
	contactId: text("contact_id").notNull(),
	handle: text().notNull(),
	displayName: text("display_name").notNull(),
	bio: text().default('').notNull(),
	avatarFileId: text("avatar_file_id"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	digest: bigint({ mode: "number" }).default(1).notNull(),
	lastDigestAt: text("last_digest_at"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	uniqueIndex("i_7e707587b292c7afd142fd9c").using("btree", table.locationId.asc().nullsLast(), table.handle.asc().nullsLast()),
	foreignKey({
			columns: [table.contactId],
			foreignColumns: [contactsInMigrationFull01.id],
			name: "fk_6c20f2c5cd4e7eec6362a20d"
		}).onDelete("cascade"),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_fe753207788d6e3d9b01f55e"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.contactId], name: "community_profiles_pkey"}),
]);

export const adsDailyInMigrationFull01 = migrationFull01.table("ads_daily", {
	locationId: text("location_id").notNull(),
	platform: text().notNull(),
	campaignId: text("campaign_id").notNull(),
	campaignName: text("campaign_name").default('').notNull(),
	date: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	spendCents: bigint("spend_cents", { mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	impressions: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	clicks: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	leads: bigint({ mode: "number" }).default(0).notNull(),
	currency: text().default('EUR').notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_d2a488c1609bb1f7a24e9292"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.platform, table.campaignId, table.date], name: "ads_daily_pkey"}),
]);

export const channelAccountsInMigrationFull01 = migrationFull01.table("channel_accounts", {
	locationId: text("location_id").notNull(),
	channel: text().notNull(),
	config: text().default('{}').notNull(),
	secrets: text().default('').notNull(),
	info: text().default('{}').notNull(),
	hookKey: text("hook_key").notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	enabled: bigint({ mode: "number" }).default(1).notNull(),
	lastWebhookAt: text("last_webhook_at"),
	lastError: text("last_error"),
	createdAt: text("created_at").notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_88b9a13ed4718533cb9d9b90"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.channel], name: "channel_accounts_pkey"}),
]);

export const adsLeadsInMigrationFull01 = migrationFull01.table("ads_leads", {
	locationId: text("location_id").notNull(),
	leadgenId: text("leadgen_id").notNull(),
	pageId: text("page_id").default('').notNull(),
	formId: text("form_id").default('').notNull(),
	adId: text("ad_id").default('').notNull(),
	campaignId: text("campaign_id").default('').notNull(),
	campaignName: text("campaign_name").default('').notNull(),
	contactId: text("contact_id"),
	status: text().notNull(),
	error: text().default('').notNull(),
	source: text().default('webhook').notNull(),
	createdAt: text("created_at").notNull(),
}, (table) => [
	index("i_34b5669feaf5e216ba83bb84").using("btree", table.locationId.asc().nullsLast(), table.createdAt.asc().nullsLast()),
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_dacd956bc14b595693eddba9"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.leadgenId], name: "ads_leads_pkey"}),
]);

export const siteHitsInMigrationFull01 = migrationFull01.table("site_hits", {
	funnelId: text("funnel_id").notNull(),
	locationId: text("location_id").notNull(),
	pageId: text("page_id").notNull(),
	visitor: text().notNull(),
	day: text().notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	views: bigint({ mode: "number" }).default(1).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	seconds: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	scroll: bigint({ mode: "number" }).default(0).notNull(),
	device: text().default('').notNull(),
	source: text().default('').notNull(),
	firstAt: text("first_at").notNull(),
	lastAt: text("last_at").notNull(),
}, (table) => [
	index("i_5529c7b24e39b804f113ed85").using("btree", table.funnelId.asc().nullsLast(), table.day.asc().nullsLast()),
	foreignKey({
			columns: [table.funnelId],
			foreignColumns: [funnelsInMigrationFull01.id],
			name: "fk_d75c1730d6b2efa0fa1bef6d"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.pageId, table.visitor, table.day], name: "site_hits_pkey"}),
]);

export const oauthEventMapInMigrationFull01 = migrationFull01.table("oauth_event_map", {
	connectionId: text("connection_id").notNull(),
	appointmentId: text("appointment_id").notNull(),
	externalCalendarId: text("external_calendar_id").default('').notNull(),
	externalEventId: text("external_event_id").default('').notNull(),
	etag: text().default('').notNull(),
	syncedHash: text("synced_hash").default('').notNull(),
	extStart: text("ext_start"),
	extEnd: text("ext_end"),
	extUpdated: text("ext_updated"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	deleted: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAttemptAt: text("next_attempt_at"),
	lastError: text("last_error"),
	syncedAt: text("synced_at"),
}, (table) => [
	index("i_14fbdbb25b9436b322dfed0c").using("btree", table.connectionId.asc().nullsLast(), table.externalEventId.asc().nullsLast()),
	foreignKey({
			columns: [table.connectionId],
			foreignColumns: [oauthConnectionsInMigrationFull01.id],
			name: "fk_457702e5c3ae5dd616aa285a"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.connectionId, table.appointmentId], name: "oauth_event_map_pkey"}),
]);

export const cogneeStateInMigrationFull01 = migrationFull01.table("cognee_state", {
	locationId: text("location_id").notNull(),
	type: text().notNull(),
	datasetId: text("dataset_id").default('').notNull(),
	cursor: text().default('{}').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	dirty: bigint({ mode: "number" }).default(0).notNull(),
	phase: text().default('idle').notNull(),
	cognifyStartedAt: text("cognify_started_at"),
	lastSyncAt: text("last_sync_at"),
	lastFullAt: text("last_full_at"),
	lastError: text("last_error").default('').notNull(),
	lastErrorAt: text("last_error_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	attempts: bigint({ mode: "number" }).default(0).notNull(),
	nextAttemptAt: text("next_attempt_at"),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	skipped: bigint({ mode: "number" }).default(0).notNull(),
	updatedAt: text("updated_at").notNull(),
}, (table) => [
	foreignKey({
			columns: [table.locationId],
			foreignColumns: [locationsInMigrationFull01.id],
			name: "fk_be1972f34c07a09406f3b7f9"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.locationId, table.type], name: "cognee_state_pkey"}),
]);

export const mailboxMessagesInMigrationFull01 = migrationFull01.table("mailbox_messages", {
	mailboxId: text("mailbox_id").notNull(),
	remoteId: text("remote_id").notNull(),
	locationId: text("location_id").notNull(),
	messageId: text("message_id").notNull(),
	conversationId: text("conversation_id").notNull(),
	threadId: text("thread_id").default('').notNull(),
	internetId: text("internet_id").default('').notNull(),
	refs: text().default('').notNull(),
	folder: text().default('inbox').notNull(),
	folderId: text("folder_id").default('').notNull(),
	labels: text().default('[]').notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	unread: bigint({ mode: "number" }).default(0).notNull(),
	// You can use { mode: "bigint" } if numbers are exceeding js number limitations
	starred: bigint({ mode: "number" }).default(0).notNull(),
	draftId: text("draft_id").default('').notNull(),
	attachments: text().default('[]').notNull(),
	addrs: text().default('{}').notNull(),
	syncedAt: text("synced_at").notNull(),
}, (table) => [
	index("i_3546c4c080ae966f3d735dea").using("btree", table.messageId.asc().nullsLast()),
	index("i_c02130077dcdfa9190889313").using("btree", table.mailboxId.asc().nullsLast(), table.folder.asc().nullsLast()),
	index("i_f0db502ebe0c47e8550e3d08").using("btree", table.conversationId.asc().nullsLast(), table.locationId.asc().nullsLast()),
	index("mailbox_messages_draft").using("btree", table.mailboxId.asc().nullsFirst(), table.draftId.asc().nullsFirst()).where(sql`(draft_id <> ''::text)`),
	index("mailbox_messages_internet").using("btree", table.locationId.asc().nullsFirst(), table.internetId.asc().nullsFirst()).where(sql`(internet_id <> ''::text)`),
	foreignKey({
			columns: [table.mailboxId],
			foreignColumns: [mailboxesInMigrationFull01.id],
			name: "fk_d80ee5138a8a4c37bdcd68d1"
		}).onDelete("cascade"),
	primaryKey({ columns: [table.mailboxId, table.remoteId], name: "mailbox_messages_pkey"}),
]);
