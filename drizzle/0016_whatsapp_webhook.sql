CREATE TABLE `whatsapp_events` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`kind` text NOT NULL,
	`status` text NOT NULL,
	`payload` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `whatsapp_events_church_time` ON `whatsapp_events` (`church_id`,`created_at`);--> statement-breakpoint
CREATE TABLE `whatsapp_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`settings` text NOT NULL,
	`last_received_at` text DEFAULT '' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `whatsapp_settings_active` ON `whatsapp_settings` (`church_id`) WHERE deleted_at IS NULL;