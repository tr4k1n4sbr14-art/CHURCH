CREATE TABLE `giving_settings` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`pix_key` text NOT NULL,
	`key_type` text NOT NULL,
	`receiver_name` text NOT NULL,
	`city` text NOT NULL,
	`message` text NOT NULL,
	`enabled` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `giving_church_unique` ON `giving_settings` (`church_id`);--> statement-breakpoint
CREATE TABLE `solidarity_campaigns` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`title` text NOT NULL,
	`description` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `solidarity_items` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`campaign_id` text NOT NULL,
	`name` text NOT NULL,
	`unit` text NOT NULL,
	`target` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`campaign_id`) REFERENCES `solidarity_campaigns`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `solidarity_pledges` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`item_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`quantity` integer NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`item_id`) REFERENCES `solidarity_items`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `solidarity_item_status` ON `solidarity_pledges` (`church_id`,`item_id`,`status`);--> statement-breakpoint
CREATE TABLE `worship_broadcasts` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`event_id` text NOT NULL,
	`url` text NOT NULL,
	`recording_url` text NOT NULL,
	`cover_url` text NOT NULL,
	`message_title` text NOT NULL,
	`preacher` text NOT NULL,
	`state` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `worship_event_unique` ON `worship_broadcasts` (`church_id`,`event_id`);--> statement-breakpoint
CREATE TABLE `worship_saved` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`event_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `worship_saved_unique` ON `worship_saved` (`church_id`,`event_id`,`profile_id`);