CREATE TABLE "dialogue" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"key" text NOT NULL,
	"question" text NOT NULL,
	"answer" jsonb,
	"created_at" timestamp DEFAULT now() NOT NULL,
	CONSTRAINT "dialogue_key_unique" UNIQUE("key")
);
--> statement-breakpoint
CREATE TABLE "dictionary" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"word" text NOT NULL,
	"card" jsonb NOT NULL,
	"due" timestamp DEFAULT now() NOT NULL,
	"run" integer DEFAULT 0 NOT NULL
);
--> statement-breakpoint
CREATE TABLE "learning_goals" (
	"student_id" integer PRIMARY KEY NOT NULL,
	"preferences" jsonb NOT NULL,
	"plan" jsonb NOT NULL,
	"updated" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "notebook" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"ref" text NOT NULL,
	"entry" jsonb NOT NULL,
	"misses" integer DEFAULT 1 NOT NULL,
	"resolved" boolean DEFAULT false NOT NULL,
	"updated" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "recalls" (
	"id" serial PRIMARY KEY NOT NULL,
	"card" integer NOT NULL,
	"correct" boolean NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "dialogue" ADD CONSTRAINT "dialogue_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "dictionary" ADD CONSTRAINT "dictionary_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "learning_goals" ADD CONSTRAINT "learning_goals_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "notebook" ADD CONSTRAINT "notebook_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "recalls" ADD CONSTRAINT "recalls_card_dictionary_id_fk" FOREIGN KEY ("card") REFERENCES "public"."dictionary"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "by_learner" ON "dialogue" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "one_word" ON "dictionary" USING btree ("student_id","word");--> statement-breakpoint
CREATE INDEX "word_due" ON "dictionary" USING btree ("student_id","due");--> statement-breakpoint
CREATE UNIQUE INDEX "one_note" ON "notebook" USING btree ("student_id","ref");--> statement-breakpoint
CREATE INDEX "open_notes" ON "notebook" USING btree ("student_id","resolved","updated");--> statement-breakpoint
CREATE INDEX "card_history" ON "recalls" USING btree ("card","created_at");