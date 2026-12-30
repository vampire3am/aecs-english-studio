CREATE TABLE "academic_papers" (
	"id" serial PRIMARY KEY NOT NULL,
	"blocks" jsonb NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "assessments" ADD COLUMN "paper_id" integer;--> statement-breakpoint
CREATE UNIQUE INDEX "student_paper" ON "assessments" USING btree ("student_id","paper_id");