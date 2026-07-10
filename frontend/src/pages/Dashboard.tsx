import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { carbonService } from '../services/carbonService';
import { CircularGauge } from '../components/CircularGauge';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { toast } from 'react-hot-toast';
import { motion } from 'framer-motion';
import api from '../services/api';
import { 
  Car, 
  Utensils, 
  Lightbulb, 
  Award, 
  Compass, 
  ChevronRight,
  TreeDeciduous
} from 'lucide-react';

interface CarbonLog {
  travelEmissions: number;
  foodEmissions: number;
  energyEmissions: number;
  totalEmissions: number;
  budget: number;
  remaining: number;
  date: string;
  streakCount?: number;
}

interface CarbonStats {
  average: number;
  carbonSaved: number;
  budgetUsagePercentage: number;
  treesSaved: number;
}

interface Badge {
  badgeId: string;
  badgeName: string;
  badgeIcon: string;
  description: string;
}

export const Dashboard: React.FC = () => {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  
  const [todayLog, setTodayLog] = useState<CarbonLog | null>(null);
  const [stats, setStats] = useState<CarbonStats | null>(null);
  const [recentLogs, setRecentLogs] = useState<CarbonLog[]>([]);
  const [badges, setBadges] = useState<Badge[]>([]);

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        setLoading(true);
        const [todayRes, statsRes, historyRes, badgesRes] = await Promise.all([
          carbonService.getTodayCarbon(),
          carbonService.getStats(),
          carbonService.getHistory(5),
          api.get('/achievements') // wait, let's hit `/achievements` directly
        ]);

        setTodayLog(todayRes);
        setStats(statsRes);
        setRecentLogs(historyRes);
        setBadges(badgesRes.data.map((b: any) => ({
          badgeId: b.badgeId,
          badgeName: b.badgeName,
          badgeIcon: b.badgeIcon,
          description: b.description
        })));
      } catch (error) {
        console.error('Error fetching dashboard info: ', error);
        toast.error('Could not sync latest emissions dashboard telemetry.');
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading || !todayLog || !stats) {
    return <DashboardSkeleton />;
  }

  // Calculate percentages for category breakdown bars
  const totalEmitted = todayLog.totalEmissions || 0.1; // avoid division by zero
  const travelPct = Math.round((todayLog.travelEmissions / totalEmitted) * 100) || 0;
  const foodPct = Math.round((todayLog.foodEmissions / totalEmitted) * 100) || 0;
  const energyPct = Math.round((todayLog.energyEmissions / totalEmitted) * 100) || 0;

  // Compute equivalents
  const savedVal = stats.carbonSaved;
  const eqTrees = stats.treesSaved;
  const eqMiles = (savedVal / 0.402).toFixed(1);
  const eqKwh = (savedVal / 0.385).toFixed(1);

  // Animations configuration
  const containerVariants = {
    hidden: { opacity: 0 },
    show: {
      opacity: 1,
      transition: {
        staggerChildren: 0.1
      }
    }
  };

  const itemVariants = {
    hidden: { y: 20, opacity: 0 },
    show: { y: 0, opacity: 1, transition: { type: 'spring' as const, stiffness: 100 } }
  };

  return (
    <motion.div 
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className="space-y-8"
    >
      {/* Upper Welcome Banner */}
      <motion.div variants={itemVariants} className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 m-0">
            Welcome back, {user?.displayName}!
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            You are currently on a <span className="font-bold text-emerald-500">{todayLog.streakCount || 0}-day logging streak</span>. Keep it up!
          </p>
        </div>
        
        <Link 
          to="/log" 
          className="self-start py-3 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold text-sm tracking-wide shadow-md shadow-emerald-500/10 hover:shadow-emerald-500/25 flex items-center gap-1.5 hover-glow focus:outline-none transition-all duration-200"
        >
          <Compass size={16} />
          <span>Log Today's Habits</span>
          <ChevronRight size={16} />
        </Link>
      </motion.div>

      {/* Main Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Card 1: Circular Gauge Budget HUD */}
        <motion.div 
          variants={itemVariants} 
          className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col items-center justify-center relative overflow-hidden"
        >
          <h3 className="absolute top-6 left-6 font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500">
            Daily Score
          </h3>
          <CircularGauge value={todayLog.totalEmissions} max={todayLog.budget} />
          
          <div className="w-full flex items-center justify-between px-4 mt-2">
            <div className="text-center">
              <span className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Emitted
              </span>
              <span className="text-sm font-bold text-slate-700 dark:text-slate-200">
                {todayLog.totalEmissions.toFixed(1)} kg
              </span>
            </div>
            <div className="h-6 w-[1px] bg-slate-200 dark:bg-slate-800" />
            <div className="text-center">
              <span className="block text-xs font-semibold text-slate-400 dark:text-slate-500 uppercase tracking-wider">
                Remaining
              </span>
              <span className={`text-sm font-bold ${todayLog.remaining >= 0 ? 'text-emerald-500' : 'text-rose-500'}`}>
                {todayLog.remaining.toFixed(1)} kg
              </span>
            </div>
          </div>
        </motion.div>

        {/* Card 2: Categories Breakdown Progress bars */}
        <motion.div 
          variants={itemVariants} 
          className="lg:col-span-2 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between"
        >
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-6">
              Emissions Breakdown
            </h3>
            
            <div className="space-y-6">
              {/* Category: Travel */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Car size={16} className="text-emerald-500" />
                    <span>Travel & Transit</span>
                  </div>
                  <span className="text-slate-700 dark:text-slate-200">
                    {todayLog.travelEmissions.toFixed(1)} kg ({travelPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                  <div 
                    className="h-full bg-emerald-500 rounded-full transition-all duration-500" 
                    style={{ width: `${travelPct}%` }}
                  />
                </div>
              </div>

              {/* Category: Food */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Utensils size={16} className="text-blue-500" />
                    <span>Diet & Food Waste</span>
                  </div>
                  <span className="text-slate-700 dark:text-slate-200">
                    {todayLog.foodEmissions.toFixed(1)} kg ({foodPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                  <div 
                    className="h-full bg-blue-500 rounded-full transition-all duration-500" 
                    style={{ width: `${foodPct}%` }}
                  />
                </div>
              </div>

              {/* Category: Energy */}
              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs font-semibold">
                  <div className="flex items-center gap-2 text-slate-600 dark:text-slate-300">
                    <Lightbulb size={16} className="text-amber-500" />
                    <span>Energy Utilities</span>
                  </div>
                  <span className="text-slate-700 dark:text-slate-200">
                    {todayLog.energyEmissions.toFixed(1)} kg ({energyPct}%)
                  </span>
                </div>
                <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-900 overflow-hidden">
                  <div 
                    className="h-full bg-amber-500 rounded-full transition-all duration-500" 
                    style={{ width: `${energyPct}%` }}
                  />
                </div>
              </div>

            </div>
          </div>

          <div className="flex gap-4 mt-6 border-t border-slate-200/50 dark:border-slate-800/40 pt-4">
            <Link 
              to="/history" 
              className="text-xs font-bold text-emerald-500 flex items-center gap-1 group"
            >
              <span>View History & Trends</span>
              <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
            </Link>
          </div>
        </motion.div>

      </div>

      {/* Grid: Environmental Impact Summary Equivalents */}
      <motion.div variants={itemVariants} className="space-y-4">
        <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500">
          Environmental Savings Translation (30 Days)
        </h3>
        
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {/* Card: Trees */}
          <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex items-start gap-4 hover-glow transition-all">
            <div className="p-3 rounded-2xl bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              <TreeDeciduous size={24} />
            </div>
            <div>
              <span className="block text-2xl font-display font-black text-emerald-500">
                {eqTrees}
              </span>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mt-0.5">
                Trees Saved
              </h4>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Equivalent to the annual carbon absorption capacity of mature forest trees.
              </p>
            </div>
          </div>

          {/* Card: Car Miles */}
          <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex items-start gap-4 hover-glow transition-all">
            <div className="p-3 rounded-2xl bg-blue-500/10 text-blue-500 border border-blue-500/20">
              <Compass size={24} />
            </div>
            <div>
              <span className="block text-2xl font-display font-black text-blue-500">
                {eqMiles}
              </span>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mt-0.5">
                Car Miles Avoided
              </h4>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Equivalent carbon saved by avoiding passenger petrol sedan travel.
              </p>
            </div>
          </div>

          {/* Card: Electricity */}
          <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex items-start gap-4 hover-glow transition-all">
            <div className="p-3 rounded-2xl bg-amber-500/10 text-amber-500 border border-amber-500/20">
              <Lightbulb size={24} />
            </div>
            <div>
              <span className="block text-2xl font-display font-black text-amber-500">
                {eqKwh}
              </span>
              <h4 className="text-xs font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wider mt-0.5">
                kWh Energy Saved
              </h4>
              <p className="text-[11px] text-slate-400 dark:text-slate-500 mt-1">
                Equivalent utility savings translated directly into standard grid energy.
              </p>
            </div>
          </div>
        </div>
      </motion.div>

      {/* Third row: Recent activities & badges */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Recent logs list (Col span 2) */}
        <motion.div 
          variants={itemVariants} 
          className="lg:col-span-2 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between"
        >
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-4">
              Recent Footprint Entries
            </h3>
            
            {recentLogs.length === 0 ? (
              <div className="py-12 text-center text-sm font-semibold text-slate-400 dark:text-slate-500">
                No logging history found. Get started by entering your daily habits!
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs font-semibold">
                  <thead>
                    <tr className="border-b border-slate-200/50 dark:border-slate-800/40 text-slate-400 uppercase tracking-wider">
                      <th className="py-3 px-2">Date</th>
                      <th className="py-3 px-2 text-right">Travel</th>
                      <th className="py-3 px-2 text-right">Food</th>
                      <th className="py-3 px-2 text-right">Energy</th>
                      <th className="py-3 px-2 text-right">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-900/50 text-slate-700 dark:text-slate-300">
                    {recentLogs.map((log) => {
                      const isOver = log.totalEmissions > log.budget;
                      return (
                        <tr key={log.date} className="hover:bg-slate-100/30 dark:hover:bg-slate-900/10 transition-colors">
                          <td className="py-3 px-2 font-display text-slate-800 dark:text-slate-200">
                            {log.date}
                          </td>
                          <td className="py-3 px-2 text-right">{log.travelEmissions.toFixed(1)} kg</td>
                          <td className="py-3 px-2 text-right">{log.foodEmissions.toFixed(1)} kg</td>
                          <td className="py-3 px-2 text-right">{log.energyEmissions.toFixed(1)} kg</td>
                          <td className={`py-3 px-2 text-right font-bold ${isOver ? 'text-rose-500' : 'text-emerald-500'}`}>
                            {log.totalEmissions.toFixed(1)} kg
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </motion.div>

        {/* Badges preview (Col span 1) */}
        <motion.div 
          variants={itemVariants} 
          className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between"
        >
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-4">
              Achievements Unlocked
            </h3>
            
            {badges.length === 0 ? (
              <div className="py-12 flex flex-col items-center text-center">
                <Award size={48} className="text-slate-300 dark:text-slate-700 mb-2" />
                <span className="text-xs font-bold text-slate-400 dark:text-slate-500">
                  No badges unlocked. Maintain logging streaks and keep low carbon emission days to earn achievements!
                </span>
              </div>
            ) : (
              <div className="grid grid-cols-2 gap-4">
                {badges.slice(0, 4).map((badge) => (
                  <div 
                    key={badge.badgeId} 
                    className="p-3 rounded-2xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/30 dark:border-slate-800/20 text-center hover:scale-[1.03] transition-transform select-none"
                    title={badge.description}
                  >
                    <span className="text-2xl block mb-1">{badge.badgeIcon}</span>
                    <h5 className="text-[10px] font-bold text-slate-800 dark:text-slate-100 truncate">
                      {badge.badgeName}
                    </h5>
                  </div>
                ))}
              </div>
            )}
          </div>
          
          <Link 
            to="/leaderboard" 
            className="text-xs font-bold text-emerald-500 flex items-center gap-1 mt-4 group self-start"
          >
            <span>Explore Badges & Leaderboard</span>
            <ChevronRight size={14} className="group-hover:translate-x-0.5 transition-transform" />
          </Link>
        </motion.div>

      </div>
    </motion.div>
  );
};
