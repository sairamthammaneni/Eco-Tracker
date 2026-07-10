import React, { useEffect, useState } from 'react';
import { adminService, type PlatformMetrics, type ApiUsageTelemetry } from '../services/adminService';
import { useAuth } from '../contexts/AuthContext';
import { toast } from 'react-hot-toast';
import api from '../services/api';
import { 
  ShieldAlert, 
  Users, 
  Database, 
  FileDown, 
  Trash2, 
  Cpu, 
  Activity, 
  Globe,
  Settings,
  TrendingDown
} from 'lucide-react';

interface UserRecord {
  uid: string;
  email: string;
  displayName: string;
  role: 'user' | 'admin';
  level: number;
  xp: number;
  createdAt: string;
}

export const AdminDashboard: React.FC = () => {
  const { user: currentUser } = useAuth();
  const [loading, setLoading] = useState(true);
  const [metrics, setMetrics] = useState<PlatformMetrics | null>(null);
  const [apiUsage, setApiUsage] = useState<ApiUsageTelemetry | null>(null);
  const [users, setUsers] = useState<UserRecord[]>([]);

  const fetchAdminDetails = async () => {
    try {
      setLoading(true);
      const [statsRes, usersRes] = await Promise.all([
        adminService.getStats(),
        adminService.getUsers()
      ]);
      setMetrics(statsRes.platformMetrics);
      setApiUsage(statsRes.apiUsage);
      setUsers(usersRes);
    } catch (err) {
      console.error('Error fetching admin data: ', err);
      toast.error('Could not sync administrative telemetry.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminDetails();
  }, []);

  const handleDeleteUser = async (uid: string, name: string) => {
    if (uid === currentUser?.uid) {
      toast.error('Self-deletion is forbidden.');
      return;
    }
    if (!window.confirm(`WARNING: Are you sure you want to permanently delete user "${name}"? This will purge all their carbon history, logs, streaks, and achievements from database. This action is irreversible.`)) return;

    try {
      await adminService.deleteUser(uid);
      toast.success(`User "${name}" purged successfully.`);
      fetchAdminDetails();
    } catch (err: any) {
      toast.error(err || 'Failed to delete user.');
    }
  };

  const downloadAuditReport = async () => {
    const toastId = toast.loading('Compiling global users database...');
    try {
      const res = await api.get('/admin/reports', { responseType: 'blob' });
      const blob = new Blob([res.data], { type: res.headers['content-type'] as string });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', `ecotrack_admin_users_audit_${new Date().toISOString().split('T')[0]}.csv`);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      
      toast.success('Admin audit report downloaded successfully!', { id: toastId });
    } catch (error) {
      console.error(error);
      toast.error('Failed to generate admin report.', { id: toastId });
    }
  };

  if (loading || !metrics || !apiUsage) {
    return (
      <div className="py-12 text-center text-slate-400">
        <ShieldAlert className="animate-pulse text-rose-500 mx-auto mb-4" size={24} />
        <span>Loading administrative gateway...</span>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold tracking-tight text-slate-800 dark:text-slate-100 m-0">
            Platform Admin Center
          </h1>
          <p className="text-sm text-slate-500 dark:text-slate-400 mt-1.5">
            Monitor platform usage, review database logs, and adjust accounts.
          </p>
        </div>
        
        <button
          onClick={downloadAuditReport}
          className="self-start py-3 px-5 rounded-2xl bg-gradient-to-r from-slate-800 to-slate-900 dark:from-slate-200 dark:to-slate-100 text-white dark:text-slate-800 font-bold text-sm tracking-wide shadow-md flex items-center gap-1.5 hover-glow focus:outline-none transition-all"
        >
          <FileDown size={16} />
          <span>Export Global Users list</span>
        </button>
      </div>

      {/* Grid: Platform Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest block">Registered Users</span>
          <span className="block font-display text-2xl font-black text-slate-800 dark:text-slate-100 mt-1 flex items-center gap-2">
            <Users size={20} className="text-emerald-500" />
            <span>{metrics.totalRegisteredUsers}</span>
          </span>
        </div>

        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest block">Logged Footprints</span>
          <span className="block font-display text-2xl font-black text-slate-800 dark:text-slate-100 mt-1 flex items-center gap-2">
            <Database size={20} className="text-blue-500" />
            <span>{metrics.totalLoggedFootprints}</span>
          </span>
        </div>

        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest block">Global Emissions Logged</span>
          <span className="block font-display text-2xl font-black text-rose-500 mt-1 flex items-center gap-2">
            <Globe size={20} className="text-rose-500" />
            <span>{metrics.globalEmissionsLoggedKg.toFixed(0)} kg</span>
          </span>
        </div>

        <div className="p-5 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <span className="text-slate-400 dark:text-slate-500 font-bold text-xs uppercase tracking-widest block">Platform Offset Offsets</span>
          <span className="block font-display text-2xl font-black text-emerald-500 mt-1 flex items-center gap-2">
            <TrendingDown size={20} className="text-emerald-500" />
            <span>{metrics.globalCarbonOffsetsSavedKg.toFixed(0)} kg</span>
          </span>
        </div>
      </div>

      {/* Grid: Telemetry usage & Users table */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        
        {/* Users list table (Col span 2) */}
        <div className="lg:col-span-2 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40">
          <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-4">
            Platform Users Management
          </h3>

          <div className="overflow-x-auto max-h-[350px] overflow-y-auto">
            <table className="w-full text-left text-xs font-semibold">
              <thead className="sticky top-0 bg-slate-50 dark:bg-[#060913] z-10">
                <tr className="border-b border-slate-200/50 dark:border-slate-800/40 text-slate-400 uppercase tracking-wider">
                  <th className="py-3 px-2">Name</th>
                  <th className="py-3 px-2">Email</th>
                  <th className="py-3 px-2">Role</th>
                  <th className="py-3 px-2 text-right">Lvl</th>
                  <th className="py-3 px-2 text-right">XP</th>
                  <th className="py-3 px-2 text-center">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-900/50 text-slate-700 dark:text-slate-350">
                {users.map((usr) => (
                  <tr key={usr.uid} className="hover:bg-slate-100/30 dark:hover:bg-slate-900/10 transition-colors">
                    <td className="py-3 px-2 font-display text-slate-800 dark:text-slate-200">
                      {usr.displayName}
                    </td>
                    <td className="py-3 px-2">{usr.email}</td>
                    <td className="py-3 px-2">
                      <span className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full 
                        ${usr.role === 'admin' 
                          ? 'bg-rose-500/15 text-rose-500 border border-rose-500/10' 
                          : 'bg-slate-200 dark:bg-slate-800 text-slate-500'
                        }`}
                      >
                        {usr.role}
                      </span>
                    </td>
                    <td className="py-3 px-2 text-right">{usr.level}</td>
                    <td className="py-3 px-2 text-right">{usr.xp}</td>
                    <td className="py-3 px-2 text-center">
                      <button
                        onClick={() => handleDeleteUser(usr.uid, usr.displayName)}
                        disabled={usr.uid === currentUser?.uid}
                        className="p-1 text-slate-400 dark:text-slate-500 hover:text-rose-500 transition-colors focus:outline-none disabled:opacity-30"
                        title="Purge User Account"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* API usage telemetry metrics (Col span 1) */}
        <div className="lg:col-span-1 p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 flex flex-col justify-between">
          <div>
            <h3 className="font-display text-sm font-semibold tracking-wider uppercase text-slate-400 dark:text-slate-500 mb-6 flex items-center gap-1.5">
              <Cpu size={16} className="text-amber-500" />
              <span>API Gateway Telemetry</span>
            </h3>

            <div className="space-y-4">
              {/* Groq API */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-600 dark:text-slate-350 flex items-center gap-1.5">
                  <Activity size={12} className="text-emerald-500" />
                  <span>Groq AI Requests</span>
                </span>
                <span className="font-mono text-slate-850 dark:text-slate-200 font-bold">
                  {apiUsage.groq_requests} calls
                </span>
              </div>
              
              {/* Carbon Interface API */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-600 dark:text-slate-350 flex items-center gap-1.5">
                  <Activity size={12} className="text-blue-500" />
                  <span>Carbon Interface requests</span>
                </span>
                <span className="font-mono text-slate-850 dark:text-slate-200 font-bold">
                  {apiUsage.carbon_interface_requests} calls
                </span>
              </div>

              {/* DB Reads */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-600 dark:text-slate-350 flex items-center gap-1.5">
                  <Activity size={12} className="text-amber-500" />
                  <span>Database Reads (Firestore)</span>
                </span>
                <span className="font-mono text-slate-850 dark:text-slate-200 font-bold">
                  {apiUsage.database_reads} ops
                </span>
              </div>

              {/* DB Writes */}
              <div className="flex justify-between items-center text-xs font-semibold">
                <span className="text-slate-600 dark:text-slate-350 flex items-center gap-1.5">
                  <Activity size={12} className="text-slate-400" />
                  <span>Database Writes (Firestore)</span>
                </span>
                <span className="font-mono text-slate-850 dark:text-slate-200 font-bold">
                  {apiUsage.database_writes} ops
                </span>
              </div>

            </div>
          </div>

          <div className="mt-8 pt-4 border-t border-slate-200/50 dark:border-slate-800/40 flex items-center gap-1.5 text-[10px] font-bold text-slate-400 uppercase tracking-wide">
            <Settings size={12} className="text-slate-500" />
            <span>Platform engine: {currentUser?.uid.startsWith('local_') ? 'SQLite Local Sandbox' : 'Firebase Cloud production'}</span>
          </div>
        </div>

      </div>
    </div>
  );
};
