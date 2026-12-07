CREATE TYPE "quiz_content_status" AS ENUM('draft', 'published', 'unpublished');--> statement-breakpoint
CREATE TABLE "quiz_content_batches" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"workbook_name" text NOT NULL,
	"created_by_email" text NOT NULL,
	"status" "quiz_content_status" DEFAULT 'draft'::"quiz_content_status" NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"published_at" timestamp with time zone
);
--> statement-breakpoint
CREATE TABLE "quiz_listening_questions" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid(),
	"batch_id" uuid NOT NULL,
	"scenario_slug" text NOT NULL,
	"question_key" text NOT NULL,
	"prompt" text NOT NULL,
	"correct_answer" text NOT NULL,
	"accepted_answers" text[] NOT NULL,
	"audio_filename" text NOT NULL,
	"audio_asset_id" uuid,
	"sort_order" integer DEFAULT 0 NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL
);
--> statement-breakpoint
CREATE INDEX "quiz_content_batches_status_created_idx" ON "quiz_content_batches" ("status","created_at");--> statement-breakpoint
CREATE UNIQUE INDEX "quiz_listening_scenario_key_unique" ON "quiz_listening_questions" ("scenario_slug","question_key");--> statement-breakpoint
CREATE INDEX "quiz_listening_batch_sort_idx" ON "quiz_listening_questions" ("batch_id","sort_order");--> statement-breakpoint
CREATE INDEX "quiz_listening_audio_idx" ON "quiz_listening_questions" ("audio_asset_id");--> statement-breakpoint
ALTER TABLE "quiz_listening_questions" ADD CONSTRAINT "quiz_listening_questions_batch_id_quiz_content_batches_id_fkey" FOREIGN KEY ("batch_id") REFERENCES "quiz_content_batches"("id") ON DELETE CASCADE;--> statement-breakpoint
ALTER TABLE "quiz_listening_questions" ADD CONSTRAINT "quiz_listening_questions_audio_asset_id_audio_assets_id_fkey" FOREIGN KEY ("audio_asset_id") REFERENCES "audio_assets"("id") ON DELETE SET NULL;