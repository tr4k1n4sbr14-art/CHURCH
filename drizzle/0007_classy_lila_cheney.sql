CREATE TABLE `admin_accounts` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`type` text DEFAULT '' NOT NULL,
	`opening_cents` integer DEFAULT 0 NOT NULL,
	`opening_date` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_accounts_church` ON `admin_accounts` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_approval_rules` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`max_cents` integer DEFAULT 0 NOT NULL,
	`approver_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`approver_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_approval_rules_church` ON `admin_approval_rules` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_assets` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`tag` text DEFAULT '' NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`brand` text DEFAULT '' NOT NULL,
	`model` text DEFAULT '' NOT NULL,
	`serial` text DEFAULT '' NOT NULL,
	`acquired_date` text DEFAULT '' NOT NULL,
	`value_cents` integer DEFAULT 0 NOT NULL,
	`warranty_until` text DEFAULT '' NOT NULL,
	`location` text DEFAULT '' NOT NULL,
	`ministry_id` text DEFAULT '' NOT NULL,
	`responsible_id` text DEFAULT '' NOT NULL,
	`condition` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`purchase_id` text DEFAULT '' NOT NULL,
	`retired_date` text DEFAULT '' NOT NULL,
	`retired_reason` text DEFAULT '' NOT NULL,
	`retired_by` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_assets_church` ON `admin_assets` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_assets_tag_unique` ON `admin_assets` (`church_id`,`tag`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `admin_budgets` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`month` text DEFAULT '' NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`ministry_id` text DEFAULT '' NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_budgets_church` ON `admin_budgets` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`target_cents` integer DEFAULT 0 NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`end_date` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_campaigns_church` ON `admin_campaigns` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_closings` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`month` text DEFAULT '' NOT NULL,
	`status` text DEFAULT '' NOT NULL,
	`closed_at` text DEFAULT '' NOT NULL,
	`closed_by` text DEFAULT '' NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`snapshot` text DEFAULT '' NOT NULL,
	`reopened_reason` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_closings_church` ON `admin_closings` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_closings_month_unique` ON `admin_closings` (`church_id`,`month`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `admin_documents` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`name` text DEFAULT '' NOT NULL,
	`month` text DEFAULT '' NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`target_type` text DEFAULT '' NOT NULL,
	`target_id` text DEFAULT '' NOT NULL,
	`file_key` text DEFAULT '' NOT NULL,
	`mime` text DEFAULT '' NOT NULL,
	`size` integer DEFAULT 0 NOT NULL,
	`checksum` text DEFAULT '' NOT NULL,
	`expires_date` text DEFAULT '' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_documents_church` ON `admin_documents` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_fiscal_drafts` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`model` text DEFAULT '' NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`issued_date` text DEFAULT '' NOT NULL,
	`recipient_name` text DEFAULT '' NOT NULL,
	`recipient_document` text DEFAULT '' NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`status` text DEFAULT '' NOT NULL,
	`environment` text DEFAULT '' NOT NULL,
	`protocol` text DEFAULT '' NOT NULL,
	`access_key` text DEFAULT '' NOT NULL,
	`response_message` text DEFAULT '' NOT NULL,
	`xml_key` text DEFAULT '' NOT NULL,
	`response_key` text DEFAULT '' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_fiscal_drafts_church` ON `admin_fiscal_drafts` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_fiscal_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`settings` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_fiscal_settings_church` ON `admin_fiscal_settings` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_fiscal_settings_church_id_unique` ON `admin_fiscal_settings` (`church_id`,`church_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `admin_loans` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`asset_id` text NOT NULL,
	`borrower_id` text NOT NULL,
	`purpose` text DEFAULT '' NOT NULL,
	`expected_date` text DEFAULT '' NOT NULL,
	`returned_date` text DEFAULT '' NOT NULL,
	`returned_by` text DEFAULT '' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`asset_id`) REFERENCES `admin_assets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`borrower_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_loans_church` ON `admin_loans` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_loans_asset_id_unique` ON `admin_loans` (`church_id`,`asset_id`) WHERE returned_date='' AND deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `admin_maintenance` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`location` text DEFAULT '' NOT NULL,
	`asset_id` text DEFAULT '' NOT NULL,
	`priority` text DEFAULT '' NOT NULL,
	`responsible_id` text DEFAULT '' NOT NULL,
	`due_date` text DEFAULT '' NOT NULL,
	`repeat_months` integer DEFAULT 0 NOT NULL,
	`created_by` text NOT NULL,
	`status` text DEFAULT '' NOT NULL,
	`resolution` text DEFAULT '' NOT NULL,
	`cost_cents` integer DEFAULT 0 NOT NULL,
	`completed_date` text DEFAULT '' NOT NULL,
	`completed_by` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_maintenance_church` ON `admin_maintenance` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_movements` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`asset_id` text NOT NULL,
	`kind` text DEFAULT '' NOT NULL,
	`details` text DEFAULT '' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`asset_id`) REFERENCES `admin_assets`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_movements_church` ON `admin_movements` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_payables` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`supplier` text DEFAULT '' NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`due_date` text DEFAULT '' NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`ministry_id` text DEFAULT '' NOT NULL,
	`campaign_id` text DEFAULT '' NOT NULL,
	`purchase_id` text DEFAULT '' NOT NULL,
	`maintenance_id` text DEFAULT '' NOT NULL,
	`recurrence_id` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_payables_church` ON `admin_payables` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_purchases` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`title` text DEFAULT '' NOT NULL,
	`quantity` integer DEFAULT 0 NOT NULL,
	`justification` text DEFAULT '' NOT NULL,
	`estimated_cents` integer DEFAULT 0 NOT NULL,
	`ministry_id` text NOT NULL,
	`needed_date` text DEFAULT '' NOT NULL,
	`maintenance_id` text DEFAULT '' NOT NULL,
	`created_by` text NOT NULL,
	`status` text DEFAULT '' NOT NULL,
	`approved_cents` integer DEFAULT 0 NOT NULL,
	`decision_reason` text DEFAULT '' NOT NULL,
	`selected_quote_id` text DEFAULT '' NOT NULL,
	`received_by` text DEFAULT '' NOT NULL,
	`received_date` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ministry_id`) REFERENCES `ministries`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_purchases_church` ON `admin_purchases` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_quotes` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`purchase_id` text NOT NULL,
	`supplier` text DEFAULT '' NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`notes` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`purchase_id`) REFERENCES `admin_purchases`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_quotes_church` ON `admin_quotes` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_statements` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`account_id` text NOT NULL,
	`posted_date` text DEFAULT '' NOT NULL,
	`direction` text DEFAULT '' NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`external_id` text DEFAULT '' NOT NULL,
	`transaction_id` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `admin_accounts`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_statements_church` ON `admin_statements` (`church_id`);--> statement-breakpoint
CREATE TABLE `admin_transactions` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`kind` text DEFAULT '' NOT NULL,
	`posted_date` text DEFAULT '' NOT NULL,
	`amount_cents` integer DEFAULT 0 NOT NULL,
	`account_id` text NOT NULL,
	`to_account_id` text DEFAULT '' NOT NULL,
	`category` text DEFAULT '' NOT NULL,
	`ministry_id` text DEFAULT '' NOT NULL,
	`campaign_id` text DEFAULT '' NOT NULL,
	`party` text DEFAULT '' NOT NULL,
	`method` text DEFAULT '' NOT NULL,
	`description` text DEFAULT '' NOT NULL,
	`payable_id` text DEFAULT '' NOT NULL,
	`reverses_id` text DEFAULT '' NOT NULL,
	`request_id` text DEFAULT '' NOT NULL,
	`checked` integer DEFAULT 0 NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`account_id`) REFERENCES `admin_accounts`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `admin_transactions_church` ON `admin_transactions` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `admin_transactions_request_id_unique` ON `admin_transactions` (`church_id`,`request_id`) WHERE request_id!='' AND deleted_at IS NULL;--> statement-breakpoint
CREATE UNIQUE INDEX `admin_transactions_reverses_id_unique` ON `admin_transactions` (`church_id`,`reverses_id`) WHERE reverses_id!='' AND deleted_at IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX admin_payable_purchase_once ON admin_payables(church_id,purchase_id) WHERE purchase_id!='' AND deleted_at IS NULL;
--> statement-breakpoint
CREATE UNIQUE INDEX admin_payable_repair_once ON admin_payables(church_id,maintenance_id) WHERE maintenance_id!='' AND purchase_id='' AND deleted_at IS NULL;
--> statement-breakpoint
CREATE TRIGGER admin_post_closed BEFORE INSERT ON admin_transactions WHEN EXISTS(SELECT 1 FROM admin_closings c WHERE c.church_id=NEW.church_id AND c.month>=substr(NEW.posted_date,1,7) AND c.status='Fechado' AND c.deleted_at IS NULL) BEGIN SELECT RAISE(ABORT,'ADMIN_CLOSED_PERIOD'); END;
--> statement-breakpoint
CREATE TRIGGER admin_account_closed BEFORE INSERT ON admin_accounts WHEN EXISTS(SELECT 1 FROM admin_closings c WHERE c.church_id=NEW.church_id AND c.month>=substr(NEW.opening_date,1,7) AND c.status='Fechado' AND c.deleted_at IS NULL) BEGIN SELECT RAISE(ABORT,'ADMIN_CLOSED_PERIOD'); END;
--> statement-breakpoint
CREATE TRIGGER admin_payable_overpay BEFORE INSERT ON admin_transactions WHEN NEW.payable_id!='' AND NEW.reverses_id='' AND NEW.kind='Saída' AND NEW.amount_cents > (SELECT b.amount_cents-COALESCE((SELECT SUM(CASE WHEN t.reverses_id='' THEN t.amount_cents ELSE -t.amount_cents END) FROM admin_transactions t WHERE t.church_id=NEW.church_id AND t.payable_id=NEW.payable_id AND t.kind='Saída' AND t.deleted_at IS NULL),0) FROM admin_payables b WHERE b.id=NEW.payable_id AND b.church_id=NEW.church_id AND b.deleted_at IS NULL) BEGIN SELECT RAISE(ABORT,'ADMIN_OVERPAYMENT'); END;
--> statement-breakpoint
CREATE TRIGGER admin_maintenance_completed BEFORE UPDATE OF status ON admin_maintenance WHEN OLD.status='Concluído' AND NEW.status='Concluído' BEGIN SELECT RAISE(ABORT,'ADMIN_ALREADY_COMPLETED'); END;
--> statement-breakpoint
CREATE TRIGGER admin_loan_returned BEFORE UPDATE OF returned_date ON admin_loans WHEN OLD.returned_date!='' AND NEW.returned_date!='' BEGIN SELECT RAISE(ABORT,'ADMIN_ALREADY_COMPLETED'); END;

--> statement-breakpoint
CREATE TRIGGER admin_account_update_closed BEFORE UPDATE OF opening_date,opening_cents ON admin_accounts WHEN (NEW.opening_date!=OLD.opening_date OR NEW.opening_cents!=OLD.opening_cents) AND EXISTS(SELECT 1 FROM admin_closings c WHERE c.church_id=NEW.church_id AND c.month>=substr(NEW.opening_date,1,7) AND c.status='Fechado' AND c.deleted_at IS NULL) BEGIN SELECT RAISE(ABORT,'ADMIN_CLOSED_PERIOD'); END;

--> statement-breakpoint
CREATE TRIGGER admin_purchase_decision_once BEFORE UPDATE OF status ON admin_purchases WHEN OLD.status NOT IN ('Em análise','Ajustes solicitados') AND NEW.status IN ('Aprovada','Recusada','Ajustes solicitados') BEGIN SELECT RAISE(ABORT,'ADMIN_ALREADY_COMPLETED'); END;

--> statement-breakpoint
CREATE TRIGGER admin_close_current_insert BEFORE INSERT ON admin_closings WHEN NEW.status='Fechado' AND (json_extract(NEW.snapshot,'$.transaction_count')!=(SELECT COUNT(*) FROM admin_transactions t WHERE t.church_id=NEW.church_id AND t.deleted_at IS NULL) OR json_extract(NEW.snapshot,'$.account_version')!=COALESCE((SELECT group_concat(piece,'|') FROM (SELECT a.id||':'||a.opening_date||':'||a.opening_cents AS piece FROM admin_accounts a WHERE a.church_id=NEW.church_id AND a.deleted_at IS NULL ORDER BY a.id)),'')) BEGIN SELECT RAISE(ABORT,'ADMIN_STALE_CLOSING'); END;

--> statement-breakpoint
CREATE TRIGGER admin_close_current_update BEFORE UPDATE OF snapshot,status ON admin_closings WHEN NEW.status='Fechado' AND (json_extract(NEW.snapshot,'$.transaction_count')!=(SELECT COUNT(*) FROM admin_transactions t WHERE t.church_id=NEW.church_id AND t.deleted_at IS NULL) OR json_extract(NEW.snapshot,'$.account_version')!=COALESCE((SELECT group_concat(piece,'|') FROM (SELECT a.id||':'||a.opening_date||':'||a.opening_cents AS piece FROM admin_accounts a WHERE a.church_id=NEW.church_id AND a.deleted_at IS NULL ORDER BY a.id)),'')) BEGIN SELECT RAISE(ABORT,'ADMIN_STALE_CLOSING'); END;
