CREATE TABLE "rehearsals" (
	"key" text PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"path" text NOT NULL,
	"sequence" jsonb NOT NULL,
	"position" integer DEFAULT 0 NOT NULL,
	"active" text,
	"created_at" timestamp DEFAULT now() NOT NULL,
	"finished" timestamp
);
--> statement-breakpoint
ALTER TABLE "rehearsals" ADD CONSTRAINT "rehearsals_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "rehearsal_history" ON "rehearsals" USING btree ("student_id","created_at");