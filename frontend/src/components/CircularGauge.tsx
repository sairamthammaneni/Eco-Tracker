import React from 'react';
import { motion } from 'framer-motion';

interface CircularGaugeProps {
  value: number;
  max: number;
}

export const CircularGauge: React.FC<CircularGaugeProps> = ({ value, max }) => {
  const percentage = Math.min(100, Math.max(0, (value / (max || 1)) * 100));
  
  // SVG Ring Math
  const radius = 80;
  const strokeWidth = 14;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  // Determine dynamic colors based on budget thresholds
  let color = 'stroke-emerald-500'; // safe
  let textColor = 'text-emerald-500';
  let glowColor = 'rgba(16, 185, 129, 0.2)';
  
  if (value > max) {
    color = 'stroke-rose-500'; // exceeded
    textColor = 'text-rose-500';
    glowColor = 'rgba(244, 63, 94, 0.2)';
  } else if (percentage > 70) {
    color = 'stroke-amber-500'; // warning
    textColor = 'text-amber-500';
    glowColor = 'rgba(245, 158, 11, 0.2)';
  }

  return (
    <div className="relative flex flex-col items-center justify-center p-6 select-none">
      <svg className="w-56 h-56 transform rotate-0" viewBox="0 0 200 200">
        {/* Background Arc Track */}
        <circle
          className="stroke-slate-200 dark:stroke-slate-800"
          fill="transparent"
          strokeWidth={strokeWidth}
          r={radius}
          cx="100"
          cy="100"
        />
        
        {/* Animated Progress Arc */}
        <motion.circle
          className={`${color} progress-ring__circle`}
          fill="transparent"
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          initial={{ strokeDashoffset: circumference }}
          animate={{ strokeDashoffset }}
          transition={{ duration: 1.2, ease: 'easeOut' }}
          strokeLinecap="round"
          r={radius}
          cx="100"
          cy="100"
          style={{
            filter: `drop-shadow(0px 0px 6px ${glowColor})`,
          }}
        />
      </svg>
      
      {/* Central Budget Content HUD */}
      <div className="absolute flex flex-col items-center text-center">
        <motion.span 
          initial={{ scale: 0.8, opacity: 0 }}
          animate={{ scale: 1, opacity: 1 }}
          transition={{ delay: 0.3 }}
          className={`font-display text-4xl font-bold tracking-tight ${textColor}`}
        >
          {value.toFixed(1)}
        </motion.span>
        <span className="text-xs font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mt-1">
          KG CO₂E
        </span>
        <span className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
          Budget: {max.toFixed(0)} kg
        </span>
      </div>
    </div>
  );
};
