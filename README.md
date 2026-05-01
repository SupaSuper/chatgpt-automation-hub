# ChatGPT Automation Hub

A cloud-only, Manus-style automation starter built for Next.js, Supabase, OpenAI, and Vercel Cron.

## What it does

- Lets signed-in users create scheduled automation tasks.
- Stores tasks, runs, approvals, and delivery events in Supabase.
- Runs due tasks from `/api/cron/run-due-tasks`.
- Uses OpenAI to execute the task prompt.
- Optionally allows OpenAI hosted web search when `web_search` is enabled for a task.
- Supports approval-required mode before delivery.
- Delivers output to dashboard, webhook, or Resend email.

## Setup

1. Create a Supabase project.
2. Run `supabase/schema.sql` in the Supabase SQL Editor.
3. Copy `.env.example` to `.env.local` or add the same variables in Vercel.
4. In Codespaces, run:

```bash
npm install
npm run dev
```

## Environment variables

```bash
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY=
SUPABASE_SERVICE_ROLE_KEY=
OPENAI_API_KEY=
OPENAI_MODEL=
CRON_SECRET=
RESEND_API_KEY=
DEFAULT_EMAIL_FROM=
```

`SUPABASE_SERVICE_ROLE_KEY`, `OPENAI_API_KEY`, `CRON_SECRET`, and `RESEND_API_KEY` must remain server-only.

## Deploy to Vercel

1. Push this repo to GitHub.
2. Import it into Vercel.
3. Add the environment variables in Vercel Project Settings.
4. Deploy production.

Vercel reads `vercel.json` and calls `/api/cron/run-due-tasks` daily at 13:00 UTC by default. Increase the frequency only if your Vercel plan supports it. The endpoint requires:

```bash
Authorization: Bearer YOUR_CRON_SECRET
```

Manual test:

```bash
curl -H "Authorization: Bearer YOUR_CRON_SECRET" \
  https://YOUR_DOMAIN.vercel.app/api/cron/run-due-tasks
```

## Schedule examples

```text
0 13 * * 1-5     # weekdays at 13:00
0 14 * * *       # daily at 14:00
0 15 * * 1       # Mondays at 15:00
```

The app stores a timezone field for cron-parser calculations. Vercel's production cron trigger itself is configured in UTC.

## Suggested first automation

```text
Name: Daily AI digest
Schedule: 0 13 * * 1-5
Tools: web_search
Approval required: yes
Prompt:
Search for important new developments about AI automation platforms and summarize the top 5 items. Include source names, dates, and why each matters. Keep it under 500 words.
```

## Safety model

Use approval required for anything that sends email externally, spends money, posts publicly, submits forms, changes accounts, or deletes/overwrites data.

The first version intentionally does not include uncontrolled browser automation. Add Browserbase or Playwright later behind the same approval layer.

## Important files

```text
app/api/cron/run-due-tasks/route.ts     Cron entrypoint
lib/automation/runner.ts                Finds and runs due tasks
lib/automation/openai.ts                OpenAI execution
lib/automation/delivery.ts              Webhook/email/dashboard delivery
lib/supabase/server.ts                  Supabase SSR client
lib/supabase/admin.ts                   Supabase service-role client
supabase/schema.sql                     Tables + RLS
app/tasks/*                             Task UI
app/runs/*                              Run logs
app/approvals/*                         Human approval queue
```
