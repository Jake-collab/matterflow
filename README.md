# Matter - AI Cloud Workers for Online Workflows

Turn intent into action. Matter opens a secure cloud browser, plans the workflow, executes actions online, and delivers the result.

## Product Overview

Matter is an AI workflow automation platform that lets users describe online tasks in natural language, then runs an AI-controlled cloud browser to complete the workflow using Playwright inside isolated Docker runtimes.

### Two Modes

1. **Cloud Browser Worker** - For websites and web apps
2. **Matter Studio** - For desktop software and teach-by-demonstration workflows

## Tech Stack

- **Frontend**: Next.js 14, TypeScript, Tailwind CSS, shadcn/ui
- **Backend**: Supabase (Auth, Postgres, Storage, Edge Functions)
- **Agent Runtime**: Node.js/TypeScript, Playwright, Chromium
- **LLM**: OpenAI-compatible API (GPT-4 by default)

## Getting Started

### Prerequisites

- Node.js 18+
- Supabase account (cloud or local)
- OpenAI API key (or compatible endpoint)

### 1. Clone and Install

```bash
cd matter
npm install
```

### 2. Configure Environment

Copy the example environment files and fill in your values:

```bash
# Frontend
cp app/.env.example app/.env.local
# Agent
cp agent/.env.example agent/.env.local
```

Required variables:

**app/.env.local:**
- `NEXT_PUBLIC_SUPABASE_URL` - Your Supabase project URL
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` - Your Supabase anon key
- `NEXT_PUBLIC_APP_URL` - Your app URL (default: http://localhost:3000)

**agent/.env.local:**
- `SUPABASE_URL` - Your Supabase project URL
- `SUPABASE_SERVICE_ROLE_KEY` - Your Supabase service role key
- `OPENAI_API_KEY` - Your OpenAI API key
- `LLM_MODEL` - Model to use (default: gpt-4)

### 3. Set Up Database

Run the SQL migration in your Supabase project:

1. Open [Supabase SQL Editor](https://supabase.com/dashboard)
2. Copy the contents of `supabase/migrations/001_initial_schema.sql`
3. Run the migration

### 4. Run the Frontend

```bash
cd matter
npm run dev
```

Open http://localhost:3000

### 5. Run the Agent (Optional)

```bash
cd matter/agent
npm install
npm run playwright:install
npm run dev
```

The agent polls for queued workflows and executes them.

## Project Structure

```
matter/
├── app/                    # Next.js frontend
│   ├── app/              # App router pages
│   │   ├── page.tsx      # Landing page
│   │   ├── login/        # Login page
│   │   ├── signup/      # Signup page
│   │   ├── dashboard/   # User dashboard
│   │   ├── workflows/   # Workflow pages
│   │   ├── studio/     # Matter Studio
│   │   └── admin/     # Admin panel
│   ├── components/       # React components
│   └── lib/            # Utilities
├── agent/                 # AI agent service
│   └── src/
│       ├── index.ts     # Main entry
│       ├── planner.ts  # Workflow planner
│       ├── executor.ts # Execution engine
│       ├── browser.ts # Browser automation
│       ├── llm.ts     # LLM wrapper
│       ├── safety.ts   # Safety checks
│       └── files.ts    # Output generation
└── supabase/
    └── migrations/       # Database migrations
```

## Features

### Landing Page
- Hero section with animated browser frame
- How it works section
- Use cases for both Cloud Browser and Studio modes
- Pricing placeholder
- Trust/safety section

### Authentication
- Sign up / Sign in with Supabase Auth
- Protected routes with RLS

### Dashboard
- View all workflows
- Create new workflow
- Status indicators

### New Workflow
- Title (optional)
- Goal/prompt
- Target URL (optional)
- Requires approval checkbox

### Workflow Detail
- Live status updates
- Action log
- Screenshot panel
- Approval checkpoints
- Final summary

### Matter Studio (Beta)
- Connect desktop helper
- Record workflows
- Trace viewer
- Convert to instructions

### Admin Panel
- View all workflows
- Usage statistics

## Safety Features

- Approval gates for sensitive actions
- Audit logs
- Isolated browser sessions
- Sensitive data masking
- RLS for data access

## Known Limitations

### MVP
- Agent may produce simple plans for complex requests
- Browser limited to Chromium/Playwright
- No perfect replay for desktop mode
- Requires manual approval for forms/messages
- No live Stripe/Postmark integration

### Desktop Mode
- Helper app requires local installation
- Replay not fully implemented
- OS-level automation needs more work

## Deployment

### Frontend: Vercel

```bash
cd matter
vercel deploy
```

### Database: Supabase
Run migrations in Supabase dashboard.

### Agent: Docker

```bash
cd matter/agent
docker build -t matter-agent .
docker run -d matter-agent
```

Or deploy to Railway, Render, Fly.io.

## Next Steps

1. **Improve Planning** - Better LLM prompts for complex workflows
2. **Demo Workflow** - Seed a running example
3. **Desktop Helper** - Electron app for Matter Studio
4. **WebSocket** - Live updates in UI
5. **Pricing** - Stripe integration
6. **Email** - Postmark integration
7. **Admin** - Full admin panel

## License

MIT

---

Built with ❤️ by the Matter team