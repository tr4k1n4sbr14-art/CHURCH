CREATE TABLE `push_outbox` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`subscription_id` text NOT NULL,
	`notification_id` text NOT NULL,
	`status` text NOT NULL,
	`attempts` integer DEFAULT 0 NOT NULL,
	`next_attempt_at` text NOT NULL,
	`locked_until` text DEFAULT '' NOT NULL,
	`last_status` integer DEFAULT 0 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`subscription_id`) REFERENCES `push_subscriptions`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`notification_id`) REFERENCES `notifications`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `push_outbox_due` ON `push_outbox` (`status`,`next_attempt_at`);--> statement-breakpoint
CREATE TABLE `push_subscriptions` (
	`id` text PRIMARY KEY NOT NULL,
	`church_id` text NOT NULL,
	`profile_id` text NOT NULL,
	`subscription` text NOT NULL,
	`origin` text NOT NULL,
	`label` text NOT NULL,
	`active` integer DEFAULT 1 NOT NULL,
	`created_at` text NOT NULL,
	`updated_at` text NOT NULL,
	FOREIGN KEY (`church_id`) REFERENCES `churches`(`id`) ON UPDATE no action ON DELETE no action,
	FOREIGN KEY (`profile_id`) REFERENCES `profiles`(`id`) ON UPDATE no action ON DELETE no action
);
--> statement-breakpoint
CREATE INDEX `push_subscriptions_profile` ON `push_subscriptions` (`church_id`,`profile_id`);--> statement-breakpoint
ALTER TABLE `notifications` ADD `important` integer DEFAULT 0 NOT NULL;
--> statement-breakpoint
CREATE TRIGGER push_queue_important AFTER INSERT ON notifications
WHEN NEW.church_id='church' AND (NEW.important=1 OR NEW.schedule_id IS NOT NULL)
BEGIN
 INSERT OR IGNORE INTO push_outbox (id,church_id,profile_id,subscription_id,notification_id,status,attempts,next_attempt_at,locked_until,last_status,created_at,updated_at)
 SELECT NEW.id || ':' || s.id,NEW.church_id,NEW.profile_id,s.id,NEW.id,'pending',0,NEW.created_at,'',0,NEW.created_at,NEW.created_at
 FROM push_subscriptions s JOIN profiles p ON p.id=s.profile_id AND p.church_id=s.church_id
 WHERE s.church_id=NEW.church_id AND s.profile_id=NEW.profile_id AND s.active=1 AND p.status='Ativo' AND p.deleted_at IS NULL;
END;
