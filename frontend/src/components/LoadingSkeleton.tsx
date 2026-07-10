import React from 'react';
import { useTheme } from '../contexts/ThemeContext';

interface SkeletonProps {
  className?: string;
}

export const LoadingSkeleton: React.FC<SkeletonProps> = ({ className = '' }) => {
  const { theme } = useTheme();
  const shimmerClass = theme === 'dark' ? 'skeleton-shimmer' : 'skeleton-shimmer-light';
  
  return (
    <div 
      className={`rounded-2xl bg-slate-200 dark:bg-slate-800/40 ${shimmerClass} ${className}`}
    />
  );
};

export const DashboardSkeleton: React.FC = () => {
  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 animate-pulse">
      {/* HUD budget circle card */}
      <div className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark flex flex-col items-center justify-center min-h-[300px]">
        <LoadingSkeleton className="w-40 h-40 rounded-full" />
        <LoadingSkeleton className="w-24 h-6 mt-4" />
        <LoadingSkeleton className="w-36 h-4 mt-2" />
      </div>
      
      {/* Category breakdown card */}
      <div className="lg:col-span-2 p-6 rounded-3xl glass-light dark:glass-dark flex flex-col justify-between">
        <div>
          <LoadingSkeleton className="w-48 h-6 mb-6" />
          <div className="space-y-4">
            <div className="flex justify-between items-center">
              <LoadingSkeleton className="w-20 h-4" />
              <LoadingSkeleton className="w-12 h-4" />
            </div>
            <LoadingSkeleton className="w-full h-3" />
            <div className="flex justify-between items-center">
              <LoadingSkeleton className="w-20 h-4" />
              <LoadingSkeleton className="w-12 h-4" />
            </div>
            <LoadingSkeleton className="w-full h-3" />
            <div className="flex justify-between items-center">
              <LoadingSkeleton className="w-20 h-4" />
              <LoadingSkeleton className="w-12 h-4" />
            </div>
            <LoadingSkeleton className="w-full h-3" />
          </div>
        </div>
        <div className="flex gap-4 mt-6">
          <LoadingSkeleton className="w-28 h-10 rounded-xl" />
          <LoadingSkeleton className="w-28 h-10 rounded-xl" />
        </div>
      </div>
      
      {/* Charts and details */}
      <div className="lg:col-span-3 p-6 rounded-3xl glass-light dark:glass-dark min-h-[350px]">
        <LoadingSkeleton className="w-56 h-6 mb-6" />
        <div className="h-64 flex items-end justify-between gap-2 px-4">
          <LoadingSkeleton className="w-full h-[60%] rounded-t-lg" />
          <LoadingSkeleton className="w-full h-[40%] rounded-t-lg" />
          <LoadingSkeleton className="w-full h-[80%] rounded-t-lg" />
          <LoadingSkeleton className="w-full h-[50%] rounded-t-lg" />
          <LoadingSkeleton className="w-full h-[90%] rounded-t-lg" />
          <LoadingSkeleton className="w-full h-[30%] rounded-t-lg" />
          <LoadingSkeleton className="w-full h-[70%] rounded-t-lg" />
        </div>
      </div>
    </div>
  );
};
