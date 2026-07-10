import React, { useEffect, useState } from 'react';
import { carbonService } from '../services/carbonService';
import { habitService } from '../services/habitService';
import { DashboardSkeleton } from '../components/LoadingSkeleton';
import { toast } from 'react-hot-toast';

import { Line, Bar } from 'react-chartjs-2';
import { 
  Chart as ChartJS, 
  CategoryScale, 
  LinearScale, 
  PointElement, 
  LineElement, 
  BarElement, 
  Title, 
  Tooltip, 
  Legend, 
  Filler 
} from 'chart.js';
import { Calendar, Trash2, RefreshCw } from 'lucide-react';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  BarElement,
  Title,
  Tooltip,
  Legend,
  Filler
);

interface CarbonLog {
  id: string;
  travelEmissions: number;
  foodEmissions: number;
  energyEmissions: number;
  totalEmissions: number;
  budget: number;
  remaining: number;
  date: string;
}

interface StatsType {
  average: number;
  bestDay: { date: string; totalEmissions: number };
  worstDay: { date: string; totalEmissions: number };
  monthlyTotal: number;
  carbonSaved: number;
  budgetUsagePercentage: number;
}

export const History: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [history, setHistory] = useState<CarbonLog[]>([]);
  const [stats, setStats] = useState<StatsType | null>(null);

  const fetchHistoryAndStats = async () => {
    try {
      setLoading(true);
      const [historyRes, statsRes] = await Promise.all([
        carbonService.getHistory(30),
        carbonService.getStats()
      ]);
      // Sort history chronologically for the charts
      const sortedHistory = [...historyRes].sort((a, b) => a.date.localeCompare(b.date));
      setHistory(sortedHistory);
      setStats(statsRes);
    } catch (error) {
      console.error('Error fetching historical logs: ', error);
      toast.error('Could not sync footprint analytics.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchHistoryAndStats();
  }, []);

  const handleDeleteLog = async (date: string) => {
    if (!window.confirm(`Are you sure you want to delete emissions log for ${date}?`)) return;
    try {
      await habitService.deleteLog(date);
      toast.success('Emissions record deleted successfully.');
      fetchHistoryAndStats();
    } catch (err: any) {
      toast.error(err || 'Failed to delete record.');
    }
  };

  if (loading || !stats) {
    return <DashboardSkeleton />;
  }

  // --- Chart 1: 30-Day Line Chart (Trend) ---
  const lineChartData = {
    labels: history.map((log) => log.date.substring(5)), // display MM-DD
    datasets: [
      {
        label: 'Daily Footprint (kg CO2e)',
        data: history.map((log) => log.totalEmissions),
        borderColor: '#10b981',
        backgroundColor: 'rgba(16, 185, 129, 0.1)',
        tension: 0.35,
        fill: true,
        pointBackgroundColor: '#10b981',
        pointHoverRadius: 6,
      },
      {
        label: 'Budget Threshold',
        data: history.map((log) => log.budget),
        borderColor: '#ef4444',
        borderDash: [5, 5],
        fill: false,
        pointRadius: 0,
      }
    ],
  };

  const lineChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#64748b',
          font: { weight: 'bold' as const, size: 10 }
        }
      },
      tooltip: {
        padding: 12,
        borderRadius: 12
      }
    },
    scales: {
      x: {
        grid: { display: false },
        ticks: { color: '#64748b', font: { weight: 'bold' as const, size: 9 } }
      },
      y: {
        grid: { color: 'rgba(100, 116, 139, 0.08)' },
        ticks: { color: '#64748b', font: { weight: 'bold' as const, size: 9 } }
      }
    }
  };

  // --- Chart 2: 14-Day Stacked Bar Chart (Breakdown) ---
  const last14Logs = history.slice(-14);
  const barChartData = {
    labels: last14Logs.map((log) => log.date.substring(5)),
    datasets: [
      {
        label: 'Travel',
        data: last14Logs.map((log) => log.travelEmissions),
        backgroundColor: '#10b981',
        borderRadius: 4,
      },
      {
        label: 'Food',
        data: last14Logs.map((log) => log.foodEmissions),
        backgroundColor: '#3b82f6',
        borderRadius: 4,
      },
      {
        label: 'Energy',
        data: last14Logs.map((log) => log.energyEmissions),
        backgroundColor: '#f59e0b',
        borderRadius: 4,
      }
    ]
  };

  const barChartOptions = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: {
        position: 'top' as const,
        labels: {
          color: '#64748b',
          font: { weight: 'bold' as const, size: 10 }
        }
      }
    },
    scales: {
      x: {
        stacked: true,
        grid: { display: false },
        ticks: { color: '#64748b', font: { weight: 'bold' as const, size: 9 } }
      },
      y: {
        stacked: true,
        grid: { color: 'rgba(100, 116, 139, 0.08)' },
        ticks: { color: '#64748b', font: { weight: 'bold' as const, size: 9 } }
      }
    }
  };

  // --- Dynamic Heatmap Calendar Calculations ---
  // Create a list of the last 28 days
  const heatmapDays: { dateStr: string; log: CarbonLog | null }[] = [];
  const today = new Date();
  for (let i = 27; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    const log = history.find((h) => h.date === dateStr) || null;
    heatmapDays.push({ dateStr, log });
  }

  return (
    <div className="space-y-8">
      {/* Header Panel */}
      <div className="flex justify-between items-center">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 m-0">
            Footprint Analytics & Logs
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Audit your carbon budgets, visual tendencies, and components history.
          </p>
        </div>
        
        <button
          onClick={fetchHistoryAndStats}
          className="p-3 rounded-2xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 text-slate-600 dark:text-slate-350 hover:bg-slate-100 dark:hover:bg-slate-900 transition-colors focus:outline-none"
          title="Refresh Telemetries"
        >
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Grid: Statistics Summary Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        {/* Metric 1: Average Emissions */}
        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            30-Day Avg
          </span>
          <span className="block font-display text-2xl font-black text-slate-800 dark:text-slate-100 mt-1">
            {stats.average.toFixed(1)} kg
          </span>
          <span className="text-[10px] text-slate-450 block mt-1">Daily emissions score</span>
        </div>

        {/* Metric 2: Carbon Offsets */}
        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Total Saved
          </span>
          <span className="block font-display text-2xl font-black text-emerald-500 mt-1">
            {stats.carbonSaved.toFixed(1)} kg
          </span>
          <span className="text-[10px] text-slate-450 block mt-1">Cumulative offsets saved</span>
        </div>

        {/* Metric 3: Best Day */}
        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Best Day
          </span>
          <span className="block font-display text-2xl font-black text-emerald-500 mt-1">
            {stats.bestDay.totalEmissions.toFixed(1)} kg
          </span>
          <span className="text-[10px] text-slate-450 block mt-1 truncate">Recorded: {stats.bestDay.date}</span>
        </div>

        {/* Metric 4: Worst Day */}
        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="block text-xs font-bold text-slate-400 dark:text-slate-500 uppercase tracking-widest">
            Worst Day
          </span>
          <span className="block font-display text-2xl font-black text-rose-500 mt-1">
            {stats.worstDay.totalEmissions.toFixed(1)} kg
          </span>
          <span className="text-[10px] text-slate-450 block mt-1 truncate">Recorded: {stats.worstDay.date}</span>
        </div>
      </div>

      {/* Grid: Charts & Density heatmap */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Line Chart (Trend) (Col span 2) */}
        <div className="lg:col-span-2 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between">
          <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-4">
            30-Day Emissions Trend
          </h3>
          <div className="h-64 relative">
            {history.length > 0 ? (
              <Line data={lineChartData} options={lineChartOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                No logs recorded yet. Line chart will populate as you add daily logs.
              </div>
            )}
          </div>
        </div>

        {/* Calendar Heatmap Density grid (Col span 1) */}
        <div className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-6 flex items-center gap-1.5">
              <Calendar size={15} className="text-emerald-500" />
              <span>Carbon Density Grid</span>
            </h3>
            
            <div className="grid grid-cols-7 gap-2.5 max-w-[280px] mx-auto">
              {heatmapDays.map((day) => {
                let color = 'bg-slate-200 dark:bg-slate-800'; // No data
                let titleStr = `${day.dateStr}: No log`;
                
                if (day.log) {
                  const emitted = day.log.totalEmissions;
                  const budget = day.log.budget;
                  titleStr = `${day.dateStr}: ${emitted.toFixed(1)} kg (Budget: ${budget} kg)`;
                  
                  if (emitted <= budget * 0.5) {
                    color = 'bg-emerald-500/90 shadow-md shadow-emerald-500/20'; // Super Eco (Green)
                  } else if (emitted <= budget) {
                    color = 'bg-emerald-300 dark:bg-emerald-600/80'; // Eco
                  } else if (emitted <= budget * 1.3) {
                    color = 'bg-amber-400 dark:bg-amber-600/80'; // Warning (Orange)
                  } else {
                    color = 'bg-rose-500 shadow-md shadow-rose-500/20'; // High (Red)
                  }
                }
                
                return (
                  <div
                    key={day.dateStr}
                    className={`w-8 h-8 rounded-lg ${color} transition-all duration-300 hover:scale-105 cursor-help`}
                    title={titleStr}
                  />
                );
              })}
            </div>
          </div>
          
          {/* Heatmap Legend */}
          <div className="flex justify-between items-center text-[9px] font-bold text-slate-400 mt-6 border-t border-slate-200/50 dark:border-slate-800/40 pt-4 uppercase">
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-500" /> &lt;50% Budget</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-emerald-300" /> &lt;Budget</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-amber-400" /> Over</span>
            <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 rounded-sm bg-rose-500" /> &gt;130%</span>
          </div>
        </div>
      </div>

      {/* Stacked Bar Chart & Historical logs table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Stacked Bar Chart (Breakdown) (Col span 1) */}
        <div className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between">
          <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-4">
            14-Day Category Share
          </h3>
          <div className="h-64 relative">
            {last14Logs.length > 0 ? (
              <Bar data={barChartData} options={barChartOptions} />
            ) : (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs font-semibold">
                No logs recorded yet. Bar chart will populate as you add daily logs.
              </div>
            )}
          </div>
        </div>

        {/* History records and deletes (Col span 2) */}
        <div className="lg:col-span-2 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-4">
            Emissions Log Archives
          </h3>
          
          {history.length === 0 ? (
            <div className="py-12 text-center text-sm font-semibold text-slate-400 dark:text-slate-550">
              Your logs are currently empty. Save footprints to populates archives.
            </div>
          ) : (
            <div className="overflow-x-auto max-h-[300px] overflow-y-auto">
              <table className="w-full text-left text-xs font-semibold">
                <thead className="sticky top-0 bg-slate-50 dark:bg-[#060913] z-10">
                  <tr className="border-b border-slate-200/50 dark:border-slate-800/40 text-slate-450 dark:text-slate-500 uppercase tracking-wider">
                    <th className="py-3 px-2">Date</th>
                    <th className="py-3 px-2 text-right">Travel</th>
                    <th className="py-3 px-2 text-right">Food</th>
                    <th className="py-3 px-2 text-right">Energy</th>
                    <th className="py-3 px-2 text-right">Total</th>
                    <th className="py-3 px-2 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-900/50 text-slate-700 dark:text-slate-350">
                  {[...history].reverse().map((log) => {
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
                        <td className="py-3 px-2 text-center">
                          <button
                            onClick={() => handleDeleteLog(log.date)}
                            className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-500 transition-colors focus:outline-none"
                            title="Delete Log"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
