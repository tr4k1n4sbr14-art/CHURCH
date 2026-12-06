CREATE TABLE `operational_checklists` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`title` text NOT NULL,
	`phase` text DEFAULT 'Preparação' NOT NULL,
	`responsible_id` text,
	`sort_order` integer DEFAULT 1 NOT NULL,
	`done` integer DEFAULT 0 NOT NULL,
	`done_at` text,
	`completed_by` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`responsible_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`completed_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `choreographies` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`ministry_id` text NOT NULL,
	`title` text NOT NULL,
	`music` text,
	`artist` text,
	`reference_url` text,
	`description` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ministry_id`) REFERENCES `ministries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `children_class_team` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`class_id` text NOT NULL,
	`member_id` text NOT NULL,
	`position` text DEFAULT 'Professor' NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`class_id`) REFERENCES `children_classes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `class_team_unique` ON `children_class_team` (`church_id`,`class_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `dance_presentations` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`choreography_id` text,
	`title` text NOT NULL,
	`music` text,
	`artist` text,
	`music_url` text,
	`choreography_url` text,
	`reference_url` text,
	`costume` text,
	`instructions` text,
	`sequence` text,
	`rehearsal_at` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`choreography_id`) REFERENCES `choreographies`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `children_guardians` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`enrollment_id` text NOT NULL,
	`member_id` text NOT NULL,
	`relationship` text NOT NULL,
	`authorized` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`enrollment_id`) REFERENCES `children_enrollments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `guardian_unique` ON `children_guardians` (`church_id`,`enrollment_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `children_lessons` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`class_id` text NOT NULL,
	`schedule_id` text,
	`title` text NOT NULL,
	`theme` text,
	`bible_passage` text,
	`objective` text,
	`teacher_id` text NOT NULL,
	`start_at` text NOT NULL,
	`materials` text,
	`activity` text,
	`reference_url` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`class_id`) REFERENCES `children_classes`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`teacher_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `library_materials` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`ministry_id` text NOT NULL,
	`schedule_id` text,
	`title` text NOT NULL,
	`category` text DEFAULT 'Referência' NOT NULL,
	`url` text,
	`description` text,
	`status` text DEFAULT 'Rascunho' NOT NULL,
	`file_key` text,
	`file_name` text,
	`file_type` text,
	`file_size` integer,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ministry_id`) REFERENCES `ministries`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `schedule_songs` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`song_id` text NOT NULL,
	`vocal_id` text,
	`musical_key` text,
	`sort_order` integer DEFAULT 1 NOT NULL,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`song_id`) REFERENCES `music_songs`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`vocal_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `service_assignments` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`sector_id` text NOT NULL,
	`member_id` text NOT NULL,
	`instructions` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`sector_id`) REFERENCES `service_sectors`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `service_assignment_unique` ON `service_assignments` (`church_id`,`schedule_id`,`sector_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `service_sectors` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`ministry_id` text NOT NULL,
	`name` text NOT NULL,
	`description` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ministry_id`) REFERENCES `ministries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `music_songs` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`ministry_id` text NOT NULL,
	`title` text NOT NULL,
	`artist` text,
	`youtube_url` text,
	`spotify_url` text,
	`chord_url` text,
	`lyrics_url` text,
	`musical_key` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ministry_id`) REFERENCES `ministries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE TABLE `children_visits` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`enrollment_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`checked_in_at` text NOT NULL,
	`checked_in_by` text NOT NULL,
	`checked_out_at` text,
	`checked_out_by` text,
	`pickup_guardian_id` text,
	`notes` text,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`enrollment_id`) REFERENCES `children_enrollments`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`checked_in_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`checked_out_by`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`pickup_guardian_id`) REFERENCES `children_guardians`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE UNIQUE INDEX `child_active_visit` ON `children_visits` (`church_id`,`enrollment_id`) WHERE deleted_at IS NULL AND checked_out_at IS NULL;--> statement-breakpoint
ALTER TABLE `ministries` ADD `mission` text;--> statement-breakpoint
ALTER TABLE `ministries` ADD `objectives` text;--> statement-breakpoint
ALTER TABLE `ministries` ADD `responsibilities` text;--> statement-breakpoint
ALTER TABLE `schedules` ADD `arrival_at` text;