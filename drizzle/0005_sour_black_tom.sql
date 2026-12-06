CREATE TABLE `faith_devotionals` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`reading_date` text NOT NULL,
	`reference` text NOT NULL,
	`reflection` text NOT NULL,
	`application` text NOT NULL,
	`prayer` text NOT NULL,
	`notes` text NOT NULL,
	`status` text DEFAULT 'Rascunho' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `faith_devotional_unique` ON `faith_devotionals` (`church_id`,`profile_id`,`reading_date`) WHERE deleted_at IS NULL;