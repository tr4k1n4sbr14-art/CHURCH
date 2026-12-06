ALTER TABLE `notifications` ADD `schedule_id` text REFERENCES schedules(id);--> statement-breakpoint
ALTER TABLE `notifications` ADD `event_id` text REFERENCES events(id);