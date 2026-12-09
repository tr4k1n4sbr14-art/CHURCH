CREATE TABLE `worship_schedule_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`channel_url` text NOT NULL,
	`location` text DEFAULT '' NOT NULL,
	`enabled` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `worship_schedule_church_unique` ON `worship_schedule_settings` (`church_id`);