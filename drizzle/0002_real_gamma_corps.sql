CREATE TABLE `experience_availability` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`member_id` text NOT NULL,
	`kind` text NOT NULL,
	`start_at` text NOT NULL,
	`end_at` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_availability_church` ON `experience_availability` (`church_id`);--> statement-breakpoint
CREATE TABLE `experience_feedback` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`member_id` text NOT NULL,
	`rating` integer NOT NULL,
	`message` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_feedback_church` ON `experience_feedback` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `experience_feedback_unique` ON `experience_feedback` (`church_id`,`schedule_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `experience_group_members` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`group_id` text NOT NULL,
	`member_id` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`group_id`) REFERENCES `experience_groups`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_group_members_church` ON `experience_group_members` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `experience_group_members_unique` ON `experience_group_members` (`church_id`,`group_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `experience_groups` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`ministry_id` text,
	`name` text NOT NULL,
	`type` text NOT NULL,
	`description` text NOT NULL,
	`meeting` text NOT NULL,
	`location` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`ministry_id`) REFERENCES `ministries`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_groups_church` ON `experience_groups` (`church_id`);--> statement-breakpoint
CREATE TABLE `experience_prayers` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`author_id` text NOT NULL,
	`title` text NOT NULL,
	`content` text NOT NULL,
	`visibility` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`author_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_prayers_church` ON `experience_prayers` (`church_id`);--> statement-breakpoint
CREATE TABLE `experience_preferences` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`member_id` text NOT NULL,
	`max_month` integer NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_preferences_church` ON `experience_preferences` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `experience_preferences_unique` ON `experience_preferences` (`church_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `experience_registrations` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`event_id` text NOT NULL,
	`member_id` text NOT NULL,
	`status` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`event_id`) REFERENCES `events`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`member_id`) REFERENCES `members`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_registrations_church` ON `experience_registrations` (`church_id`);--> statement-breakpoint
CREATE UNIQUE INDEX `experience_registrations_unique` ON `experience_registrations` (`church_id`,`event_id`,`member_id`) WHERE deleted_at IS NULL;--> statement-breakpoint
CREATE TABLE `experience_run_items` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`schedule_id` text NOT NULL,
	`title` text NOT NULL,
	`duration` integer NOT NULL,
	`sort_order` integer NOT NULL,
	`notes` text NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	`deleted_at` text,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`schedule_id`) REFERENCES `schedules`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `experience_run_items_church` ON `experience_run_items` (`church_id`);
--> statement-breakpoint
CREATE TRIGGER volunteer_conflict_insert BEFORE INSERT ON schedule_assignments WHEN NEW.deleted_at IS NULL AND NEW.status!='Não poderá comparecer' AND (EXISTS(SELECT 1 FROM schedules target JOIN schedule_assignments a ON a.church_id=target.church_id JOIN schedules other ON other.id=a.schedule_id AND other.church_id=a.church_id WHERE target.id=NEW.schedule_id AND target.church_id=NEW.church_id AND target.deleted_at IS NULL AND target.status!='Concluída' AND a.member_id=NEW.member_id AND a.schedule_id!=NEW.schedule_id AND a.deleted_at IS NULL AND a.status!='Não poderá comparecer' AND other.deleted_at IS NULL AND other.status!='Concluída' AND julianday(target.start_at)<COALESCE(julianday(other.end_at),julianday(other.start_at)+2.0/24) AND COALESCE(julianday(target.end_at),julianday(target.start_at)+2.0/24)>julianday(other.start_at)) OR EXISTS(SELECT 1 FROM schedules target JOIN experience_availability w ON w.church_id=target.church_id WHERE target.id=NEW.schedule_id AND target.church_id=NEW.church_id AND target.status!='Concluída' AND w.member_id=NEW.member_id AND w.kind='Indisponível' AND w.deleted_at IS NULL AND julianday(target.start_at)<COALESCE(julianday(w.end_at),julianday(w.start_at)+2.0/24) AND COALESCE(julianday(target.end_at),julianday(target.start_at)+2.0/24)>julianday(w.start_at))) BEGIN SELECT RAISE(ABORT,'VOLUNTEER_CONFLICT'); END;
--> statement-breakpoint
CREATE TRIGGER volunteer_conflict_update BEFORE UPDATE OF schedule_id,member_id,status,deleted_at ON schedule_assignments WHEN NEW.deleted_at IS NULL AND NEW.status!='Não poderá comparecer' AND (EXISTS(SELECT 1 FROM schedules target JOIN schedule_assignments a ON a.church_id=target.church_id JOIN schedules other ON other.id=a.schedule_id AND other.church_id=a.church_id WHERE target.id=NEW.schedule_id AND target.church_id=NEW.church_id AND target.deleted_at IS NULL AND target.status!='Concluída' AND a.member_id=NEW.member_id AND a.schedule_id!=NEW.schedule_id AND a.deleted_at IS NULL AND a.status!='Não poderá comparecer' AND other.deleted_at IS NULL AND other.status!='Concluída' AND julianday(target.start_at)<COALESCE(julianday(other.end_at),julianday(other.start_at)+2.0/24) AND COALESCE(julianday(target.end_at),julianday(target.start_at)+2.0/24)>julianday(other.start_at)) OR EXISTS(SELECT 1 FROM schedules target JOIN experience_availability w ON w.church_id=target.church_id WHERE target.id=NEW.schedule_id AND target.church_id=NEW.church_id AND target.status!='Concluída' AND w.member_id=NEW.member_id AND w.kind='Indisponível' AND w.deleted_at IS NULL AND julianday(target.start_at)<COALESCE(julianday(w.end_at),julianday(w.start_at)+2.0/24) AND COALESCE(julianday(target.end_at),julianday(target.start_at)+2.0/24)>julianday(w.start_at))) BEGIN SELECT RAISE(ABORT,'VOLUNTEER_CONFLICT'); END;
--> statement-breakpoint
CREATE TRIGGER volunteer_conflict_schedule BEFORE UPDATE OF start_at,end_at,status,deleted_at ON schedules WHEN NEW.deleted_at IS NULL AND NEW.status!='Concluída' AND (EXISTS(SELECT 1 FROM schedule_assignments a JOIN schedule_assignments b ON a.member_id=b.member_id AND a.church_id=b.church_id AND a.schedule_id!=b.schedule_id JOIN schedules other ON other.id=b.schedule_id AND other.church_id=b.church_id WHERE a.schedule_id=NEW.id AND a.church_id=NEW.church_id AND a.deleted_at IS NULL AND b.deleted_at IS NULL AND a.status!='Não poderá comparecer' AND b.status!='Não poderá comparecer' AND other.deleted_at IS NULL AND other.status!='Concluída' AND julianday(NEW.start_at)<COALESCE(julianday(other.end_at),julianday(other.start_at)+2.0/24) AND COALESCE(julianday(NEW.end_at),julianday(NEW.start_at)+2.0/24)>julianday(other.start_at)) OR EXISTS(SELECT 1 FROM schedule_assignments a JOIN experience_availability w ON w.member_id=a.member_id AND w.church_id=a.church_id WHERE a.schedule_id=NEW.id AND a.church_id=NEW.church_id AND a.deleted_at IS NULL AND a.status!='Não poderá comparecer' AND w.deleted_at IS NULL AND w.kind='Indisponível' AND julianday(NEW.start_at)<COALESCE(julianday(w.end_at),julianday(w.start_at)+2.0/24) AND COALESCE(julianday(NEW.end_at),julianday(NEW.start_at)+2.0/24)>julianday(w.start_at))) BEGIN SELECT RAISE(ABORT,'VOLUNTEER_CONFLICT'); END;
