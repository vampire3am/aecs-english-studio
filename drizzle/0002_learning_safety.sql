CREATE TABLE "audit" (
	"id" serial PRIMARY KEY NOT NULL,
	"subject" text NOT NULL,
	"action" text NOT NULL,
	"status" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "classes" (
	"id" serial PRIMARY KEY NOT NULL,
	"org_id" integer NOT NULL,
	"teacher" integer,
	"name" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "enrolments" (
	"id" serial PRIMARY KEY NOT NULL,
	"class_id" integer NOT NULL,
	"student_id" integer NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer DEFAULT 1 NOT NULL,
	"expires" timestamp NOT NULL
);
--> statement-breakpoint
CREATE TABLE "members" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"org_id" integer NOT NULL,
	"role" text NOT NULL
);
--> statement-breakpoint
CREATE TABLE "organisations" (
	"id" serial PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	CONSTRAINT "organisations_name_unique" UNIQUE("name")
);
--> statement-breakpoint
CREATE TABLE "reviews" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"topic" text NOT NULL,
	"skill" text NOT NULL,
	"prompt" text NOT NULL,
	"solution" text NOT NULL,
	"difficulty" text NOT NULL,
	"attempts" integer NOT NULL,
	"correct" integer NOT NULL,
	"run" integer NOT NULL,
	"duration" integer NOT NULL,
	"due" timestamp NOT NULL,
	"last" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "assessments" (
	"key" text PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"kind" text NOT NULL,
	"spec" jsonb NOT NULL,
	"result" jsonb,
	"submitted" timestamp,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tasks" (
	"id" serial PRIMARY KEY NOT NULL,
	"class_id" integer NOT NULL,
	"kind" text NOT NULL,
	"instructions" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "ai_usage" (
	"id" serial PRIMARY KEY NOT NULL,
	"student_id" integer NOT NULL,
	"feature" text NOT NULL,
	"model" text NOT NULL,
	"version" text NOT NULL,
	"tokens" integer DEFAULT 0 NOT NULL,
	"cost" real,
	"state" text NOT NULL,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE TABLE "class_work" (
	"id" serial PRIMARY KEY NOT NULL,
	"task" integer NOT NULL,
	"student_id" integer NOT NULL,
	"submission" text NOT NULL,
	"feedback" text,
	"created_at" timestamp DEFAULT now() NOT NULL
);
--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "points" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "events" ADD COLUMN "claimed_at" timestamp;--> statement-breakpoint
ALTER TABLE "exam_results" ADD COLUMN "details" jsonb;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "blocked" boolean DEFAULT false NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "guardian" text;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "consent" text;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "consented_at" timestamp;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "withdrawn_at" timestamp;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "goal" integer DEFAULT 5 NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "track" text DEFAULT 'General' NOT NULL;--> statement-breakpoint
ALTER TABLE "students" ADD COLUMN "band" text;--> statement-breakpoint
ALTER TABLE "writing_submissions" ADD COLUMN "analysis" jsonb;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_org_id_organisations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "classes" ADD CONSTRAINT "classes_teacher_students_id_fk" FOREIGN KEY ("teacher") REFERENCES "public"."students"("id") ON DELETE set null ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "enrolments" ADD CONSTRAINT "enrolments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "members" ADD CONSTRAINT "members_org_id_organisations_id_fk" FOREIGN KEY ("org_id") REFERENCES "public"."organisations"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "reviews" ADD CONSTRAINT "reviews_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "assessments" ADD CONSTRAINT "assessments_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tasks" ADD CONSTRAINT "tasks_class_id_classes_id_fk" FOREIGN KEY ("class_id") REFERENCES "public"."classes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "ai_usage" ADD CONSTRAINT "ai_usage_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_work" ADD CONSTRAINT "class_work_task_tasks_id_fk" FOREIGN KEY ("task") REFERENCES "public"."tasks"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "class_work" ADD CONSTRAINT "class_work_student_id_students_id_fk" FOREIGN KEY ("student_id") REFERENCES "public"."students"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE UNIQUE INDEX "roster" ON "enrolments" USING btree ("class_id","student_id");--> statement-breakpoint
CREATE INDEX "limit_expiry" ON "limits" USING btree ("expires");--> statement-breakpoint
CREATE UNIQUE INDEX "member_per_org" ON "members" USING btree ("org_id","student_id");--> statement-breakpoint
CREATE UNIQUE INDEX "review_item" ON "reviews" USING btree ("student_id","topic","prompt");--> statement-breakpoint
CREATE INDEX "due_queue" ON "reviews" USING btree ("student_id","due");--> statement-breakpoint
CREATE INDEX "recent_tasks" ON "assessments" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE INDEX "usage_by_student" ON "ai_usage" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "one_response" ON "class_work" USING btree ("task","student_id");--> statement-breakpoint
CREATE INDEX "exam_history" ON "exam_results" USING btree ("student_id","created_at");--> statement-breakpoint
CREATE INDEX "writing_history" ON "writing_submissions" USING btree ("student_id","created_at");