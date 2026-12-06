CREATE TABLE `faith_daily_selections` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`reading_date` text NOT NULL,
	`book_id` text NOT NULL,
	`chapter` integer NOT NULL,
	`verse` integer NOT NULL,
	`updated_by` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`updated_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `faith_daily_selection_unique` ON `faith_daily_selections` (`church_id`,`reading_date`) WHERE deleted_at IS NULL;--> statement-breakpoint
ALTER TABLE `faith_readings` ADD `reference` text DEFAULT '' NOT NULL;