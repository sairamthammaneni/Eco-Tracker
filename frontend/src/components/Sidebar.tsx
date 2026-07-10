import React, { useState } from 'react';
import { NavLink } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { useTheme } from '../contexts/ThemeContext';
import { 
  LayoutDashboard, 
  CalendarPlus, 
  History, 
  Trophy, 
  FileDown, 
  ShieldAlert, 
  Sun, 
  Moon, 
  LogOut, 
  Menu, 
  X,
  Zap
} from 'lucide-react';

export const Sidebar: React.FC = () => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [isOpen, setIsOpen] = useState(false);

  if (!user) return null;

  // Navigation schema
  const navItems = [
    { name: 'Dashboard', path: '/', icon: LayoutDashboard },
    { name: 'Log Habits', path: '/log', icon: CalendarPlus },
    { name: 'History & Charts', path: '/history', icon: History },
    { name: 'Gamification', path: '/leaderboard', icon: Trophy },
    { name: 'Reports', path: '/reports', icon: FileDown },
  ];

  // Add Admin Panel item if admin
  if (user.role === 'admin') {
    navItems.push({ name: 'Admin Portal', path: '/admin', icon: ShieldAlert });
  }

  const toggleMobileMenu = () => setIsOpen(!isOpen);

  // Compute XP progress percentage (assuming 500 XP per level)
  const xpInCurrentLevel = user.xp % 500;
  const xpPercentage = (xpInCurrentLevel / 500) * 100;

  return (
    <>
      {/* Mobile Header bar */}
      <div className="lg:hidden w-full h-16 glass-light dark:glass-dark fixed top-0 left-0 z-40 px-4 flex items-center justify-between">
        <span className="font-display text-xl font-bold tracking-tight text-gradient-emerald">
          EcoTrack
        </span>
        <button 
          onClick={toggleMobileMenu}
          className="p-2 text-slate-600 dark:text-slate-300 focus:outline-none"
        >
          {isOpen ? <X size={24} /> : <Menu size={24} />}
        </button>
      </div>

      {/* Sidebar Wrapper */}
      <aside 
        className={`fixed lg:sticky top-0 left-0 z-30 h-full w-64 glass-light dark:glass-dark border-r border-slate-200/50 dark:border-slate-800/40 p-5 flex flex-col justify-between transition-transform duration-300 transform 
        ${isOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'} 
        lg:h-screen`}
      >
        {/* Upper Brand Section */}
        <div>
          <div className="hidden lg:flex items-center gap-2 mb-8 mt-2">
            <span className="font-display text-2xl font-black tracking-tight text-gradient-emerald">
              EcoTrack
            </span>
            <span className="text-[10px] uppercase font-bold tracking-widest px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-500 border border-emerald-500/20">
              AI
            </span>
          </div>
          
          {/* User Hub HUD card */}
          <div className="p-4 rounded-2xl bg-slate-100/50 dark:bg-slate-900/40 border border-slate-200/30 dark:border-slate-800/20 mb-8 mt-12 lg:mt-0">
            <div className="flex items-center gap-3">
              {user.photoURL ? (
                <img 
                  src={user.photoURL} 
                  alt={user.displayName}
                  className="w-10 h-10 rounded-full object-cover ring-2 ring-emerald-500/30"
                />
              ) : (
                <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-emerald-400 to-blue-500 flex items-center justify-center font-display text-white font-bold uppercase select-none">
                  {user.displayName.charAt(0)}
                </div>
              )}
              
              <div className="overflow-hidden">
                <h4 className="font-semibold text-sm truncate text-slate-800 dark:text-slate-100 leading-snug">
                  {user.displayName}
                </h4>
                <div className="flex items-center gap-1.5 mt-0.5">
                  <span className="text-[10px] font-bold text-slate-400 dark:text-slate-500">
                    LVL {user.level}
                  </span>
                  <span className="w-1 h-1 rounded-full bg-slate-300 dark:bg-slate-600" />
                  <span className="text-[10px] font-bold text-emerald-500 flex items-center gap-0.5">
                    <Zap size={10} className="fill-emerald-500" /> {user.xp} XP
                  </span>
                </div>
              </div>
            </div>

            {/* Level Progress Bar */}
            <div className="mt-3.5">
              <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                <div 
                  className="h-full bg-gradient-to-r from-emerald-400 to-blue-500 rounded-full transition-all duration-500"
                  style={{ width: `${xpPercentage}%` }}
                />
              </div>
              <div className="flex justify-between text-[9px] font-bold text-slate-400 mt-1 uppercase">
                <span>{xpInCurrentLevel} / 500 XP</span>
                <span>Next Lvl</span>
              </div>
            </div>
          </div>

          {/* Navigation Links */}
          <nav className="space-y-1">
            {navItems.map((item) => (
              <NavLink
                key={item.name}
                to={item.path}
                onClick={() => setIsOpen(false)}
                className={({ isActive }) => `
                  flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all duration-200 group
                  ${isActive 
                    ? 'bg-emerald-500 text-white shadow-lg shadow-emerald-500/25 border-r-4 border-emerald-600' 
                    : 'text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50 hover:text-slate-800 dark:hover:text-slate-100'
                  }
                `}
              >
                {({ isActive }) => (
                  <>
                    <item.icon 
                      size={18} 
                      className={`
                        transition-transform group-hover:scale-105
                        ${isActive ? 'text-white' : 'text-slate-400 dark:text-slate-500 group-hover:text-emerald-500'}
                      `}
                    />
                    <span>{item.name}</span>
                  </>
                )}
              </NavLink>
            ))}
          </nav>
        </div>

        {/* Lower Configurations section */}
        <div className="space-y-2.5">
          {/* Theme Switch Toggle */}
          <button
            onClick={toggleTheme}
            className="w-full flex items-center justify-between px-4 py-2.5 rounded-xl text-sm font-semibold text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-900/50 hover:text-slate-800 dark:hover:text-slate-100 transition-colors"
          >
            <div className="flex items-center gap-3">
              {theme === 'dark' ? (
                <>
                  <Sun size={18} className="text-slate-400 group-hover:text-emerald-500" />
                  <span>Light Mode</span>
                </>
              ) : (
                <>
                  <Moon size={18} className="text-slate-400 group-hover:text-emerald-500" />
                  <span>Dark Mode</span>
                </>
              )}
            </div>
            <div className="w-8 h-4 rounded-full bg-slate-300 dark:bg-slate-700 relative p-0.5 transition-colors">
              <div 
                className={`w-3 h-3 rounded-full bg-white dark:bg-slate-200 transition-transform duration-300 
                ${theme === 'dark' ? 'translate-x-4' : 'translate-x-0'}`} 
              />
            </div>
          </button>

          {/* Sign Out Button */}
          <button
            onClick={() => {
              setIsOpen(false);
              logout();
            }}
            className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl text-sm font-semibold text-rose-500 hover:bg-rose-500/10 transition-colors"
          >
            <LogOut size={18} />
            <span>Sign Out</span>
          </button>
        </div>
      </aside>
      
      {/* Mobile Backdrop overlay */}
      {isOpen && (
        <div 
          onClick={toggleMobileMenu}
          className="fixed inset-0 bg-black/40 z-20 lg:hidden backdrop-blur-sm"
        />
      )}
    </>
  );
};
