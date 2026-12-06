CREATE TABLE `security_tasks` (
	`name` text PRIMARY KEY NOT NULL,
	`cursor` text DEFAULT '{}' NOT NULL,
	`status` text DEFAULT 'pending' NOT NULL,
	`updated_at` text NOT NULL
);
