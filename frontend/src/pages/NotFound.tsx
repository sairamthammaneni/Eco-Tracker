import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Compass } from 'lucide-react';

export const NotFound: React.FC = () => {
  return (
    <div className="min-h-[70vh] flex flex-col items-center justify-center text-center p-6 select-none">
      <motion.div
        initial={{ opacity: 0, y: 15 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="space-y-6"
      >
        <span className="text-8xl block animate-float">🧭</span>
        
        <div>
          <h1 className="font-display text-4xl font-black text-slate-800 dark:text-slate-100 tracking-tight m-0">
            Path Uncharted (404)
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-2 max-w-sm mx-auto leading-relaxed">
            The page you are looking for has been offset, renamed, or does not exist in our carbon tracker.
          </p>
        </div>

        <Link
          to="/"
          className="inline-flex items-center gap-1.5 py-3 px-5 rounded-2xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold text-xs tracking-wide shadow-md shadow-emerald-500/10 hover-glow focus:outline-none transition-all"
        >
          <Compass size={14} />
          <span>Back to Dashboard</span>
        </Link>
      </motion.div>
    </div>
  );
};
