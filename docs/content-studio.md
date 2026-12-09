# Content Studio

The Content Studio is a private, self-service tool for listening quiz content.
The editor signs in with an emailed code, uploads Excel and audio, reviews
drafts, fixes question mistakes, and publishes updates. Published content
appears in the matching scenario quiz without a code redeploy.

## One-time owner setup

1. The root `neon.ts` declares Managed Auth. From the repository root, run
   `neon deploy` against the intended branch to provision Neon Auth. This
   changes the branch configuration and creates the managed auth schema.
2. Add the production app origin to that branch's trusted domains (for
   example, `https://darija-genie.vercel.app`).
3. In Neon Auth settings, enable email sign-in and configure a dedicated SMTP
   provider for production OTP delivery. Neon’s shared SMTP sender is for
   development only.
4. Set these Vercel environment variables for the web app:
   - `NEON_AUTH_BASE_URL`: the Auth URL for the same Neon branch as
     `DATABASE_URL`.
   - `NEON_AUTH_COOKIE_SECRET`: a private random value of at least 32
     characters. Generate one with `openssl rand -base64 32`.
   - `CONTENT_EDITOR_EMAILS`: the approved editor email address (or
     comma-separated addresses).
   - `AZURE_STORAGE_CONNECTION_STRING`: server-only Azure Blob credentials.
   - `AZURE_STORAGE_CONTAINER`: usually `audio`.
5. Apply the quiz-content schema migration from `apps/web` using the direct
   (unpooled) database URL:

   ```bash
   pnpm db:migrate
   ```

   `drizzle.config.ts` prefers `DATABASE_URL_UNPOOLED` and falls back to
   `DATABASE_URL`.

6. Redeploy the web app after the environment and schema are ready.

The editor allowlist is checked in every Content Studio page and API route;
having a Neon Auth account alone does not grant content access.

## Editor workflow

1. Open `/content` and sign in with the approved email address.
2. Download the Excel template. Use the `Questions` sheet and keep its headers
   unchanged. Each row is a listening question.
3. Upload the workbook and its matching audio files. The `Audio filename`
   value must match the recording filename (case-insensitive).
4. Review the draft, attach missing recordings, and play them back. Use **Edit
   question** to fix its prompt, correct answer, accepted alternatives, or
   recording. A replacement recording must keep the same filename.
5. Delete questions from a draft or unpublished batch, or **Discard draft** to
   delete the whole batch. Deletion requires confirmation. Audio is deleted
   only when no other content references it.
6. For a published batch, choose **Create draft to edit**. This makes a draft
   copy while learners continue seeing the current published version. Edit or
   delete questions in that copy, attach any missing audio, then publish it to
   replace the previous version atomically.
7. Use **Unpublish batch** to remove a published batch from learner access. To
   permanently delete it, unpublish it first and then delete it.

The first version supports one listening-question format, up to 100 questions
per workbook, and MP3, WAV, M4A, WebM, or OGG recordings up to 4 MB each.
Question IDs are unique per scenario among active batches. For small
corrections to published content, use the draft-copy editing flow instead of
reimporting the workbook. Replaced versions remain in batch history until an
editor deletes them.

Audio files stay in Azure Blob Storage. The app serves them through an
application route: editor previews are protected, and learners can fetch audio
only when a question is published.

## Handoff check

Before handing this to the editor, test with their email in a fresh browser:

- sign in with the emailed code;
- download the template and import a small sample batch;
- play the uploaded audio in the preview;
- publish, complete the listening questions as a learner, then unpublish.

For continued ownership, the editor or their organization must control the
Vercel, Neon, Azure, and SMTP accounts. Routine content uploads need only the
Content Studio.
