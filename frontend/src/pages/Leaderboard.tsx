import React, { useEffect, useState } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { 
  Trophy, 
  Award, 
  Target, 
  Zap, 
  CheckCircle2, 
  Circle, 
  Sparkles
} from 'lucide-react';

interface Badge {
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  description: string;
  unlocked: boolean;
}

interface LeaderboardUser {
  rank: number;
  displayName: string;
  xp: number;
  level: number;
  isCurrentUser?: boolean;
}

export const Leaderboard: React.FC = () => {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [unlockedBadgeIds, setUnlockedBadgeIds] = useState<string[]>([]);
  const [streakDays, setStreakDays] = useState(0);

  // List of all achievements
  const allBadges: Omit<Badge, 'unlocked'>[] = [
    {
      badgeId: 'first_log',
      badgeName: 'Eco Pioneer',
      badgeIcon: '🌱',
      description: 'Logged your carbon footprint for the first time.'
    },
    {
      badgeId: 'zero_waste',
      badgeName: 'Zero Waste Knight',
      badgeIcon: '🍎',
      description: 'Logged a day without any domestic food waste.'
    },
    {
      badgeId: 'eco_warrior',
      badgeName: 'Carbon Crusader',
      badgeIcon: '⚔️',
      description: 'Maintained a 7-day carbon logging streak.'
    },
    {
      badgeId: 'solar_pioneer',
      badgeName: 'Solar Visionary',
      badgeIcon: '☀️',
      description: 'Logged utility emissions featuring >= 50% renewable energy.'
    },
    {
      badgeId: 'green_commute',
      badgeName: 'Green Commuter',
      badgeIcon: '🚴',
      description: 'Completed a travel log utilizing cycling or walking.'
    }
  ];

  useEffect(() => {
    const fetchGamificationData = async () => {
      try {
        setLoading(true);
        const [achieveRes, profileRes] = await Promise.all([
          api.get('/achievements'),
          api.get('/users/profile')
        ]);
        
        setUnlockedBadgeIds(achieveRes.data.map((b: any) => b.badgeId));
        setStreakDays(profileRes.data.streak?.currentStreak || 0);
      } catch (err) {
        console.error('Error fetching achievements: ', err);
        toast.error('Could not sync gamification variables.');
      } finally {
        setLoading(false);
      }
    };
    fetchGamificationData();
  }, []);

  if (loading || !user) {
    return (
      <div className="py-12 text-center text-slate-400">
        <Zap className="animate-spin text-emerald-500 mx-auto mb-4" size={24} />
        <span>Loading gamification engine...</span>
      </div>
    );
  }

  // Compile full badge database with unlocked flag
  const badges: Badge[] = allBadges.map(b => ({
    ...b,
    unlocked: unlockedBadgeIds.includes(b.badgeId)
  }));

  // Mock competitive leaderboard users, injecting current logged user in rank position
  const rawMockUsers = [
    { displayName: 'Alex Rivera (Eco Champion)', xp: 2150, level: 5, isCurrentUser: false },
    { displayName: 'Sarah Jenkins', xp: 1820, level: 4, isCurrentUser: false },
    { displayName: 'David Kim', xp: 1350, level: 3, isCurrentUser: false },
    { displayName: 'Elena Rostova', xp: 980, level: 2, isCurrentUser: false },
    { displayName: 'Marcus Vance', xp: 480, level: 1, isCurrentUser: false },
    { displayName: 'Clara Oswald', xp: 240, level: 1, isCurrentUser: false }
  ];

  // Insert current user and sort
  const leaderboardUsers: LeaderboardUser[] = [
    ...rawMockUsers,
    { displayName: user.displayName + ' (You)', xp: user.xp, level: user.level, isCurrentUser: true }
  ]
    .sort((a, b) => b.xp - a.xp)
    .map((usr, index) => ({
      rank: index + 1,
      displayName: usr.displayName,
      xp: usr.xp,
      level: usr.level,
      isCurrentUser: usr.isCurrentUser
    }));

  // Weekly Challenges
  const challenges = [
    {
      title: 'Maintain a 5-Day Logging Streak',
      description: 'Log daily habits consistently to foster carbon consciousness.',
      progress: Math.min(5, streakDays),
      target: 5,
      type: 'streak'
    },
    {
      title: 'Eat Green Challenge',
      description: 'Log a Vegan or Vegetarian diet on 3 separate days this week.',
      progress: unlockedBadgeIds.includes('zero_waste') ? 2 : 0,
      target: 3,
      type: 'diet'
    },
    {
      title: 'Phantom Slayer',
      description: 'Ensure household energy is minimized below 10 kg CO2e for 4 days.',
      progress: 3,
      target: 4,
      type: 'energy'
    }
  ];

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 m-0">
          Eco Leaderboard & Badges
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Compete locally, earn achievements, and review your weekly goals.
        </p>
      </div>

      {/* Grid: Badges Grid & Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Left Column: Achievements & Challenges (Col span 2) */}
        <div className="lg:col-span-2 space-y-6">
          
          {/* Badge Achievements container */}
          <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-6 flex items-center gap-1.5">
              <Award size={16} className="text-emerald-500" />
              <span>Milestone Badges</span>
            </h3>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {badges.map((badge) => (
                <div 
                  key={badge.badgeId}
                  className={`p-4 rounded-2xl border flex items-start gap-4 transition-all duration-300
                    ${badge.unlocked 
                      ? 'bg-emerald-500/5 border-emerald-500/20 text-slate-800 dark:text-slate-100 hover:scale-[1.01]' 
                      : 'bg-slate-100/30 dark:bg-slate-900/10 border-slate-200/50 dark:border-slate-800/40 opacity-50'
                    }`}
                >
                  <span className={`text-4xl select-none ${badge.unlocked ? 'filter-none' : 'grayscale filter'}`}>
                    {badge.badgeIcon}
                  </span>
                  <div>
                    <div className="flex items-center gap-1.5">
                      <h4 className="text-xs font-bold uppercase tracking-wider">{badge.badgeName}</h4>
                      {badge.unlocked && (
                        <span className="text-[8px] bg-emerald-500/10 text-emerald-500 px-1.5 py-0.5 rounded-full font-bold uppercase">
                          unlocked
                        </span>
                      )}
                    </div>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1 leading-normal">
                      {badge.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Weekly Goals Container */}
          <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-6 flex items-center gap-1.5">
              <Target size={16} className="text-blue-500" />
              <span>Weekly Ecological Challenges</span>
            </h3>

            <div className="space-y-5">
              {challenges.map((c) => {
                const pct = Math.min(100, Math.round((c.progress / c.target) * 100));
                return (
                  <div key={c.title} className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/30 dark:border-slate-800/20 space-y-3">
                    <div className="flex justify-between items-start gap-4">
                      <div>
                        <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                          {c.title}
                        </h4>
                        <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5 leading-normal">
                          {c.description}
                        </p>
                      </div>
                      
                      {pct === 100 ? (
                        <span className="p-1 rounded-full bg-emerald-500/15 text-emerald-500">
                          <CheckCircle2 size={16} />
                        </span>
                      ) : (
                        <span className="p-1 rounded-full bg-slate-200 dark:bg-slate-800 text-slate-400 dark:text-slate-600">
                          <Circle size={16} />
                        </span>
                      )}
                    </div>

                    <div className="space-y-1">
                      <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                        <div 
                          className="h-full bg-gradient-to-r from-emerald-500 to-blue-500 rounded-full transition-all duration-500" 
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                      <div className="flex justify-between text-[9px] font-bold text-slate-400 uppercase">
                        <span>Progress: {c.progress} / {c.target}</span>
                        <span>{pct}% Done</span>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

        </div>

        {/* Right Column: Leaderboard (Col span 1) */}
        <div className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-6 flex items-center gap-1.5">
              <Trophy size={16} className="text-amber-500" />
              <span>Local Leaderboard</span>
            </h3>

            <div className="space-y-3.5">
              {leaderboardUsers.map((item) => {
                // Formatting specific items
                let rankIcon = item.rank.toString();
                let rankBg = 'text-slate-450';
                
                if (item.rank === 1) {
                  rankIcon = '🥇';
                  rankBg = 'text-2xl';
                } else if (item.rank === 2) {
                  rankIcon = '🥈';
                  rankBg = 'text-xl';
                } else if (item.rank === 3) {
                  rankIcon = '🥉';
                  rankBg = 'text-lg';
                }

                return (
                  <div 
                    key={item.displayName}
                    className={`flex items-center justify-between p-3 rounded-2xl border transition-all duration-300
                      ${item.isCurrentUser 
                        ? 'bg-emerald-500/10 border-emerald-500/35 ring-1 ring-emerald-500/10 hover:scale-[1.01]' 
                        : 'bg-slate-100/50 dark:bg-slate-900/40 border-slate-200/30 dark:border-slate-800/20'
                      }`}
                  >
                    <div className="flex items-center gap-3">
                      {/* Rank Indicator */}
                      <span className={`w-8 text-center font-display font-black text-xs ${rankBg}`}>
                        {rankIcon}
                      </span>
                      
                      <div>
                        <h4 className={`text-xs font-bold leading-none ${item.isCurrentUser ? 'text-emerald-500' : 'text-slate-800 dark:text-slate-100'}`}>
                          {item.displayName}
                        </h4>
                        <span className="text-[9px] font-semibold text-slate-400 uppercase tracking-widest mt-1 block">
                          Level {item.level}
                        </span>
                      </div>
                    </div>
                    
                    <span className="text-xs font-bold text-slate-800 dark:text-slate-200 flex items-center gap-0.5">
                      <Zap size={12} className="fill-emerald-500 stroke-none" />
                      <span>{item.xp} XP</span>
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
          
          <div className="mt-6 border-t border-slate-200/50 dark:border-slate-800/40 pt-4 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wide">
            <Sparkles size={12} className="text-emerald-500" />
            <span>Leaderboard updates daily at 00:00 UTC</span>
          </div>
        </div>

      </div>
    </div>
  );
};
