ALTER TABLE `church_link_requests` ADD `member_id` text DEFAULT '' NOT NULL;
--> statement-breakpoint
CREATE TRIGGER church_link_conflict_guard BEFORE UPDATE OF status ON church_link_requests
WHEN NEW.status='Aprovado' AND OLD.status='Pendente'
BEGIN
 SELECT RAISE(ABORT,'CHURCH_LINK_CONFLICT') WHERE NEW.member_id='' OR EXISTS (
  SELECT 1 FROM profiles WHERE church_id=NEW.church_id AND member_id=NEW.member_id AND id!=NEW.profile_id AND deleted_at IS NULL
 );
END;
