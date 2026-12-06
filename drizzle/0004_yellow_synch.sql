CREATE TABLE `faith_courses` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`title` text NOT NULL,
	`kind` text NOT NULL,
	`description` text NOT NULL,
	`instructor` text NOT NULL,
	`start_at` text NOT NULL,
	`location` text NOT NULL,
	`status` text DEFAULT 'Rascunho' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `faith_courses_church` ON `faith_courses` (`church_id`);--> statement-breakpoint
CREATE TABLE `faith_enrollments` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`course_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`status` text DEFAULT 'Inscrito' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`course_id`) REFERENCES `faith_courses`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `faith_enrollment_unique` ON `faith_enrollments` (`church_id`,`course_id`,`profile_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `faith_lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`course_id` text NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`bible_reference` text NOT NULL,
	`resource_url` text NOT NULL,
	`sort_order` integer NOT NULL,
	`status` text DEFAULT 'Rascunho' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`course_id`) REFERENCES `faith_courses`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `faith_lessons_church` ON `faith_lessons` (`church_id`);--> statement-breakpoint
CREATE TABLE `faith_progress` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`lesson_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`done` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`lesson_id`) REFERENCES `faith_lessons`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `faith_progress_unique` ON `faith_progress` (`church_id`,`lesson_id`,`profile_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `faith_readings` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`reading_date` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `faith_reading_unique` ON `faith_readings` (`church_id`,`profile_id`,`reading_date`) WHERE deleted_at IS NULL;--> statement-breakpoint
ALTER TABLE `meetings` ADD `community_visible` integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE `meeting_minutes` ADD `community_visible` integer DEFAULT 0 NOT NULL;