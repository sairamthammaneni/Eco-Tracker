import React, { useEffect, useState } from 'react';
import { aiService, type AISuggestion } from '../services/aiService';
import { carbonService } from '../services/carbonService';
import { toast } from 'react-hot-toast';
import { motion, AnimatePresence } from 'framer-motion';
import api from '../services/api';
import { 
  FileText, 
  Table, 
  Code, 
  Sparkles, 
  CheckCircle,
  ChevronDown,
  ChevronUp
} from 'lucide-react';

export const Reports: React.FC = () => {
  const [loading, setLoading] = useState(true);
  const [suggestions, setSuggestions] = useState<AISuggestion[]>([]);
  const [stats, setStats] = useState<{ carbonSaved: number; treesSaved: number } | null>(null);
  const [expandedIndex, setExpandedIndex] = useState<number | null>(null);

  const fetchReportsAndAI = async () => {
    try {
      setLoading(true);
      const [sugRes, statsRes] = await Promise.all([
        aiService.getSuggestions(),
        carbonService.getStats()
      ]);
      setSuggestions(sugRes);
      setStats(statsRes);
    } catch (err) {
      console.error('Error loading reports details: ', err);
      toast.error('Could not sync AI suggestions or platform telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchReportsAndAI();
  }, []);

  const downloadReport = async (format: 'pdf' | 'csv' | 'json') => {
    const toastId = toast.loading(`Compiling and exporting your ${format.toUpperCase()} report...`);
    try {
      const res = await api.get(`/reports/${format}`, { responseType: 'blob' });
      
      const blob = new Blob([res.data], { type: res.headers['content-type'] as string });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ecotrack_footprint_export_${new Date().toISOString().split('T')[0]}.${format}`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success(`${format.toUpperCase()} report downloaded successfully!`, { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error(`Failed to compile ${format.toUpperCase()} report.`, { id: toastId });
    }
  };

  const toggleExpand = (index: number) => {
    setExpandedIndex(expandedIndex === index ? null : index);
  };

  if (loading || !stats) {
    return (
      <div className="py-12 text-center text-slate-400">
        <Sparkles className="animate-spin text-emerald-500 mx-auto mb-4" size={24} />
        <span>Loading AI reports hub...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div>
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 m-0">
          AI Suggestion Hub & Reports
        </h1>
        <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
          Generate downloadable statements and explore tailored sustainability guidelines.
        </p>
      </div>

      {/* Downloader Grid */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        {/* PDF Exporter */}
        <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between hover-glow transition-all">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center border border-emerald-500/20">
              <FileText size={20} />
            </div>
            <h3 className="font-display font-bold text-slate-800 dark:text-slate-100 text-sm uppercase tracking-wider">
              Executive PDF Report
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-normal">
              Download a complete visual PDF compiling footprint summaries, achievement badges, and AI suggestions.
            </p>
          </div>
          <button
            onClick={() => downloadReport('pdf')}
            className="w-full mt-6 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800 hover:opacity-90 font-bold text-xs focus:outline-none transition-colors"
          >
            Download PDF Statement
          </button>
        </div>

        {/* CSV Exporter */}
        <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between hover-glow transition-all">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-blue-500/10 text-blue-500 flex items-center justify-center border border-blue-500/20">
              <Table size={20} />
            </div>
            <h3 className="font-display font-bold text-slate-800 dark:text-slate-100 text-sm uppercase tracking-wider">
              Historical CSV Sheets
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-normal">
              Download spreadsheet records containing detailed daily footprint parameters (travel, food, energy).
            </p>
          </div>
          <button
            onClick={() => downloadReport('csv')}
            className="w-full mt-6 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800 hover:opacity-90 font-bold text-xs focus:outline-none transition-colors"
          >
            Download CSV Sheet
          </button>
        </div>

        {/* JSON Exporter */}
        <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between hover-glow transition-all">
          <div className="space-y-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 text-amber-500 flex items-center justify-center border border-emerald-500/20">
              <Code size={20} />
            </div>
            <h3 className="font-display font-bold text-slate-800 dark:text-slate-100 text-sm uppercase tracking-wider">
              Raw JSON Data Export
            </h3>
            <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-normal">
              Download your full profile data and emissions metrics structure in JSON format for external analysis.
            </p>
          </div>
          <button
            onClick={() => downloadReport('json')}
            className="w-full mt-6 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800 hover:opacity-90 font-bold text-xs focus:outline-none transition-colors"
          >
            Download JSON Data
          </button>
        </div>
      </div>

      {/* Dynamic AI Suggestions Card Deck */}
      <div className="space-y-4">
        <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 flex items-center gap-1.5">
          <Sparkles size={16} className="text-emerald-500 animate-float" />
          <span>EcoTrack AI Suggestions</span>
        </h3>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {suggestions.map((s, index) => {
            const isExpanded = expandedIndex === index;
            
            // Map pill attributes
            const diffColor = s.difficulty === 'Easy' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-amber-500/10 text-amber-500';
            const costColor = s.cost === 'Free' ? 'bg-emerald-500/10 text-emerald-500' : 'bg-blue-500/10 text-blue-500';
            const impactColor = s.impact === 'High' ? 'bg-rose-500/10 text-rose-500 shadow-sm shadow-rose-500/5' : 'bg-emerald-500/10 text-emerald-500';

            return (
              <motion.div
                key={s.title}
                layout
                className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 space-y-4 hover-glow transition-all flex flex-col justify-between"
              >
                <div className="space-y-3">
                  <div className="flex justify-between items-start gap-3">
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100 uppercase tracking-wide">
                      {s.title}
                    </h4>
                  </div>

                  <span className="text-[10px] font-bold text-emerald-500 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded-full inline-block">
                    Est Savings: {s.estimated_savings}
                  </span>

                  <p className="text-[11px] text-slate-400 dark:text-slate-500 leading-relaxed">
                    {s.description}
                  </p>

                  {/* Attribute Badges */}
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${diffColor}`}>
                      Diff: {s.difficulty}
                    </span>
                    <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${costColor}`}>
                      Cost: {s.cost}
                    </span>
                    <span className={`text-[8px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full ${impactColor}`}>
                      Impact: {s.impact}
                    </span>
                  </div>
                </div>

                {/* Expanded Action Steps Details */}
                <div className="border-t border-slate-200/50 dark:border-slate-800/40 pt-3 mt-4">
                  <button
                    onClick={() => toggleExpand(index)}
                    className="w-full flex justify-between items-center text-[10px] font-bold text-slate-400 uppercase hover:text-emerald-500 transition-colors focus:outline-none"
                  >
                    <span>Action Plan Checklist</span>
                    {isExpanded ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
                  </button>

                  <AnimatePresence>
                    {isExpanded && (
                      <motion.div
                        initial={{ height: 0, opacity: 0 }}
                        animate={{ height: 'auto', opacity: 1 }}
                        exit={{ height: 0, opacity: 0 }}
                        className="overflow-hidden mt-3 space-y-2"
                      >
                        {s.action_steps.map((step, idx) => (
                          <div key={idx} className="flex gap-2 text-[10px] text-slate-650 dark:text-slate-400 items-start">
                            <span className="p-0.5 rounded-full bg-emerald-500/15 text-emerald-500 mt-0.5">
                              <CheckCircle size={10} />
                            </span>
                            <span className="leading-snug">{step}</span>
                          </div>
                        ))}
                      </motion.div>
                    )}
                  </AnimatePresence>
                </div>

              </motion.div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
