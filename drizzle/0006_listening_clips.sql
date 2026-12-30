CREATE TABLE "listening_clips" (
	"hash" text PRIMARY KEY NOT NULL,
	"mp3" text,
	"lease" text NOT NULL,
	"started" timestamp DEFAULT now() NOT NULL
);
