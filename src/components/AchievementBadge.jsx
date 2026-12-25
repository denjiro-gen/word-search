import React from 'react';
import { Award, Brain, Crown, Flame, Search, Sparkles, Trophy, Zap } from 'lucide-react';

const ICONS = {
  Sparkles,
  Search,
  Brain,
  Zap,
  Flame,
  Crown,
  Trophy,
  Award,
};

export default function AchievementBadge({ achievement }) {
  const Icon = ICONS[achievement.icon] || Award;
  return (
    <div
      className={`flex items-start gap-3 rounded-2xl border p-3.5 transition-all ${
        achievement.unlocked
          ? 'border-slate-300/20 bg-[#182338]/90'
          : 'border-slate-500/10 bg-[#0F172A]/50 opacity-60'
      }`}
    >
      <div
        className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl"
        style={{
          backgroundColor: achievement.unlocked ? `${achievement.color}22` : 'rgba(148,163,184,0.1)',
          color: achievement.unlocked ? achievement.color : '#64748B',
        }}
      >
        <Icon className="h-5 w-5" />
      </div>
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <p className="truncate text-sm font-bold text-white">{achievement.title}</p>
          {achievement.unlocked && (
            <span className="rounded-full bg-[#34D399]/15 px-1.5 py-0.5 text-[10px] font-bold text-[#34D399]">
              Unlocked
            </span>
          )}
        </div>
        <p className="mt-0.5 text-xs text-[#94A3B8]">{achievement.description}</p>
      </div>
    </div>
  );
}
