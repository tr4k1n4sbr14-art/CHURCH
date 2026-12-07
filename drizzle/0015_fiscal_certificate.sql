CREATE TABLE `admin_fiscal_certificates` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`file_key` text NOT NULL,
	`file_name` text NOT NULL,
	`status` text NOT NULL,
	`metadata` text DEFAULT '{}' NOT NULL,
	`validated_at` text DEFAULT '' NOT NULL,
	`tested_at` text DEFAULT '' NOT NULL,
	`last_status` text DEFAULT '' NOT NULL,
	`created_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`created_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `fiscal_certificate_active` ON `admin_fiscal_certificates` (`church_id`) WHERE deleted_at IS NULL;