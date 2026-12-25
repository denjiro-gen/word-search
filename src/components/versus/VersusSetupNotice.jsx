import React from 'react';
import { Database, KeyRound, Terminal } from 'lucide-react';

export default function VersusSetupNotice() {
  return (
    <div className="card-surface rounded-3xl border border-[#FFD166]/30 p-6 sm:p-8">
      <div className="flex items-start gap-4">
        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[#FFD166]/15 text-[#FFD166]">
          <Database className="h-6 w-6" />
        </div>
        <div className="min-w-0">
          <h2 className="font-display text-lg font-bold text-white sm:text-xl">
            Connect Supabase to Enable Live 1v1 Battles
          </h2>
          <p className="mt-1 text-sm text-[#94A3B8]">
            1v1 Competitive Mode uses <strong className="text-white">Supabase Realtime</strong> and
            atomic PostgreSQL RPC functions for cheat-proof scoring, duplicate-claim locking,
            leaderboards, and instant sync.
          </p>
        </div>
      </div>

      <ol className="mt-5 space-y-3 text-xs text-slate-300 sm:text-sm">
        <li className="flex items-start gap-2.5">
          <Terminal className="mt-0.5 h-4 w-4 shrink-0 text-[#39D5C8]" />
          <span>
            Open your Supabase project → <strong>SQL Editor</strong> and run{' '}
            <code className="rounded bg-[#0B1020] px-1.5 py-0.5 font-mono text-[#39D5C8]">
              supabase/schema.sql
            </code>
            .
          </span>
        </li>
        <li className="flex items-start gap-2.5">
          <KeyRound className="mt-0.5 h-4 w-4 shrink-0 text-[#7C5CFC]" />
          <span>
            Add these two environment variables locally (in <code className="rounded bg-[#0B1020] px-1.5 py-0.5 font-mono text-[#A78BFA]">.env</code>) and on Vercel:
          </span>
        </li>
      </ol>

      <pre className="mt-3 overflow-x-auto rounded-2xl border border-slate-400/15 bg-[#0B1020]/90 p-4 font-mono text-xs text-[#E2E8F0]">
{`VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_SUPABASE_ANON_KEY`}
      </pre>
      <p className="mt-3 text-xs text-[#94A3B8]">
        Redeploy Vercel (or restart <code className="font-mono text-slate-300">npm run dev</code>) after adding the keys.
      </p>
    </div>
  );
}
