CREATE TABLE "events" (
	"key" text PRIMARY KEY NOT NULL,
	"student_id" integer,
	"kind" text NOT NULL,
	"data" text DEFAULT '' NOT NULL,
	"used" boolean DEFAULT false NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "exam_results" ALTER COLUMN "ielts_estimate" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "exam_results" ALTER COLUMN "pte_estimate" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "exam_results" ALTER COLUMN "det_estimate" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "exam_results" ALTER COLUMN "cefr_level" DROP NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "verified" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "version" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD CONSTRAINT "events_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "events_recent" ON "events" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE INDEX "student_recent" ON "question_history" USING btree ("student_id","created_at");
--> statement-breakpoint
-- Earlier clients stored the highest completed chapter. Preserve that progress as a contiguous prefix.
INSERT INTO events ("key",student_id,kind,used)
SELECT 'chapter:' || student_id || ':' || book_slug || ':' || n,student_id,'chapter',true
FROM book_progress CROSS JOIN LATERAL generate_series(1,least(chapters_completed,100)) n
ON CONFLICT DO NOTHING;
