import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { habitService } from '../services/habitService';
import { carbonService } from '../services/carbonService';
import { motion, AnimatePresence } from 'framer-motion';
import { toast } from 'react-hot-toast';
import { 
  Car, 
  Utensils, 
  Lightbulb, 
  CheckCircle2, 
  ArrowLeft, 
  ArrowRight, 
  Award
} from 'lucide-react';

export const HabitLogger: React.FC = () => {
  const navigate = useNavigate();
  const { updateUserProfile } = useAuth();
  const [step, setStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(() => new Date().toISOString().split('T')[0]);

  // Form State
  const [travelType, setTravelType] = useState('walking');
  const [travelDistance, setTravelDistance] = useState(0);
  const [travelPassengers, setTravelPassengers] = useState(1);
  
  const [diet, setDiet] = useState('omnivore');
  const [foodWaste, setFoodWaste] = useState(false);
  
  const [electricity, setElectricity] = useState(0);
  const [gas, setGas] = useState(0);
  const [solar, setSolar] = useState(0);
  const [waterUsage, setWaterUsage] = useState(0);
  const [renewablePercentage, setRenewablePercentage] = useState(0);

  // Live Calculation telemetries
  const [liveTravel, setLiveTravel] = useState(0);
  const [liveFood, setLiveFood] = useState(0);
  const [liveEnergy, setLiveEnergy] = useState(0);

  // Success Modal
  const [showCelebration, setShowCelebration] = useState(false);
  const [rewards, setRewards] = useState<{ xpGained: number; streak: number; badgesEarned: any[] } | null>(null);

  // Recalculate estimates when states modify
  useEffect(() => {
    const calculateLiveEmissions = async () => {
      try {
        const res = await carbonService.calculateOnTheFly({
          travel: { transportType: travelType, distance: travelDistance, passengers: travelPassengers },
          food: { diet, foodWaste },
          energy: { electricity, gas, solar, waterUsage, renewablePercentage }
        });
        setLiveTravel(res.travelEmissions);
        setLiveFood(res.foodEmissions);
        setLiveEnergy(res.energyEmissions);
      } catch (err) {
        console.warn("Live emissions evaluation failed: ", err);
      }
    };
    calculateLiveEmissions();
  }, [
    travelType, travelDistance, travelPassengers, 
    diet, foodWaste, 
    electricity, gas, solar, waterUsage, renewablePercentage
  ]);

  const handleNext = () => setStep((prev) => Math.min(4, prev + 1));
  const handlePrev = () => setStep((prev) => Math.max(1, prev - 1));

  const handleSubmitLog = async () => {
    setLoading(true);
    try {
      const payload = {
        date,
        travel: { transportType: travelType, distance: travelDistance, passengers: travelPassengers },
        food: { diet, foodWaste },
        energy: { electricity, gas, solar, waterUsage, renewablePercentage }
      };

      const res = await habitService.addLog(payload);
      
      // Update profile XP & level locally in context
      updateUserProfile({
        xp: (res.xpGained || 0) + (res.badgesEarned?.length * 100 || 0), // seed XP
        // level handles updates via next auth fetch
      });

      setRewards({
        xpGained: res.xpGained,
        streak: res.streak,
        badgesEarned: res.badgesEarned || []
      });
      setShowCelebration(true);
      toast.success('Successfully logged your ecological habits!');
    } catch (error: any) {
      toast.error(error || 'Failed to submit daily carbon log.');
    } finally {
      setLoading(false);
    }
  };

  const stepsIndicators = [
    { num: 1, label: 'Transit', icon: Car },
    { num: 2, label: 'Diet', icon: Utensils },
    { num: 3, label: 'Utilities', icon: Lightbulb },
    { num: 4, label: 'Review', icon: CheckCircle2 },
  ];

  return (
    <div className="max-w-3xl mx-auto py-4 relative">
      {/* Dynamic Celebration Overlay */}
      <AnimatePresence>
        {showCelebration && rewards && (
          <motion.div 
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-md px-4"
          >
            <motion.div 
              initial={{ scale: 0.9, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.9, y: 30 }}
              className="w-full max-w-md p-8 rounded-3xl glass-dark border border-slate-800 text-center relative overflow-hidden"
            >
              <div className="absolute top-0 left-0 w-full h-2 bg-gradient-to-r from-emerald-400 to-blue-500" />
              <span className="text-5xl block mb-4 animate-bounce">🎉</span>
              
              <h2 className="font-display text-2xl font-bold text-white mb-2">
                Daily Log Recorded!
              </h2>
              <p className="text-sm text-slate-400 mb-6">
                You logged your habits for {date}. Your actions directly impact the planet.
              </p>

              {/* XP and Streak reward panel */}
              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-2xl font-black text-emerald-400">+{rewards.xpGained}</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 block">XP Gained</span>
                </div>
                <div className="p-4 rounded-2xl bg-slate-900 border border-slate-800">
                  <span className="block text-2xl font-black text-blue-400">{rewards.streak} Days</span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-1 block">Active Streak</span>
                </div>
              </div>

              {/* Badges Earned section */}
              {rewards.badgesEarned.length > 0 && (
                <div className="mb-6">
                  <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500 mb-3 flex items-center justify-center gap-1.5">
                    <Award size={14} className="text-emerald-500" />
                    <span>Achievements Unlocked</span>
                  </h4>
                  <div className="space-y-2.5">
                    {rewards.badgesEarned.map((badge: any) => (
                      <div key={badge.badgeId} className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20 text-left">
                        <span className="text-2xl">{badge.badgeIcon}</span>
                        <div>
                          <h5 className="text-xs font-bold text-emerald-400">{badge.badgeName}</h5>
                          <p className="text-[10px] text-slate-400 mt-0.5">{badge.description}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  setShowCelebration(false);
                  navigate('/');
                }}
                className="w-full py-3.5 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white font-bold text-sm tracking-wide shadow-md shadow-emerald-500/10 focus:outline-none hover:shadow-emerald-500/20 transition-all"
              >
                Go to Dashboard
              </button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Stepper indicators header */}
      <div className="mb-10 px-4">
        <div className="flex items-center justify-between relative max-w-md mx-auto">
          {/* Connector Line */}
          <div className="absolute top-1/2 left-0 right-0 h-[2px] bg-slate-200 dark:bg-slate-800 -translate-y-1/2 z-0" />
          <div 
            className="absolute top-1/2 left-0 h-[2px] bg-emerald-500 -translate-y-1/2 z-0 transition-all duration-300"
            style={{ width: `${((step - 1) / 3) * 100}%` }}
          />

          {stepsIndicators.map((s) => {
            const isCompleted = step > s.num;
            const isActive = step === s.num;
            return (
              <button
                key={s.num}
                onClick={() => {
                  if (s.num < step || (s.num <= 4 && step === 4)) {
                    setStep(s.num);
                  }
                }}
                disabled={s.num > step}
                className="relative z-10 flex flex-col items-center focus:outline-none disabled:opacity-50"
              >
                <div 
                  className={`w-10 h-10 rounded-full flex items-center justify-center border transition-all duration-300 
                  ${isCompleted || isActive 
                    ? 'bg-emerald-500 border-emerald-500 text-white shadow-md shadow-emerald-500/20' 
                    : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-800 text-slate-400 dark:text-slate-500'
                  }`}
                >
                  <s.icon size={16} />
                </div>
                <span className={`text-[10px] font-bold uppercase tracking-wider mt-2 transition-colors 
                  ${isActive ? 'text-emerald-500' : 'text-slate-400 dark:text-slate-500'}`}
                >
                  {s.label}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Wizard card */}
      <div className="p-6 rounded-3xl glass-light dark:glass-dark border border-slate-200/50 dark:border-slate-800/40 relative overflow-hidden">
        
        {/* Date Selector input at the top corner */}
        <div className="flex justify-between items-center mb-8 border-b border-slate-200/50 dark:border-slate-800/40 pb-4">
          <h2 className="font-display text-xl font-bold text-slate-800 dark:text-slate-100 flex items-center gap-2">
            <span>Daily Eco Logger</span>
          </h2>
          <input 
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            max={new Date().toISOString().split('T')[0]}
            className="px-3.5 py-1.5 rounded-xl border border-slate-200/50 dark:border-slate-800/40 bg-white/40 dark:bg-slate-900/30 text-xs font-bold text-slate-700 dark:text-slate-350 focus:outline-none"
          />
        </div>

        {/* Dynamic Wizard Steps Form */}
        <AnimatePresence mode="wait">
          {step === 1 && (
            <motion.div
              key="step1"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              {/* Left Form Inputs (Col Span 2) */}
              <div className="md:col-span-2 space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                    Transport Type
                  </label>
                  <select
                    value={travelType}
                    onChange={(e) => setTravelType(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200/50 dark:border-slate-800/40 bg-white/45 dark:bg-slate-900/30 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
                  >
                    <option value="walking">Walking / Cycling (0 kg CO2/km)</option>
                    <option value="car_petrol">Petrol Engine Car (0.18 kg CO2/km)</option>
                    <option value="car_diesel">Diesel Engine Car (0.17 kg CO2/km)</option>
                    <option value="electric_car">Electric Vehicle (0.05 kg CO2/km)</option>
                    <option value="bus">Public Bus Transit (0.08 kg CO2/km)</option>
                    <option value="metro">Subway / Metro (0.03 kg CO2/km)</option>
                    <option value="train">Commuter Train (0.04 kg CO2/km)</option>
                    <option value="flight">Aviation / Commercial Flight (0.25 kg CO2/km)</option>
                  </select>
                </div>

                {travelType !== 'walking' && (
                  <>
                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Distance Traveled (KM)
                        </label>
                        <span className="text-xs font-bold text-emerald-500">
                          {travelDistance} km
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="500"
                        step={travelType === 'flight' ? '50' : '5'}
                        value={travelDistance}
                        onChange={(e) => setTravelDistance(Number(e.target.value))}
                        className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                      />
                    </div>

                    <div>
                      <div className="flex justify-between items-center mb-2">
                        <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                          Passenger Load
                        </label>
                        <span className="text-xs font-bold text-emerald-500">
                          {travelPassengers} {travelPassengers === 1 ? 'Person' : 'People'}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="1"
                        max="8"
                        value={travelPassengers}
                        onChange={(e) => setTravelPassengers(Number(e.target.value))}
                        className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                      />
                      <p className="text-[10px] text-slate-400 dark:text-slate-550 mt-1">
                        Carpooling divides vehicle emissions across passengers.
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Right HUD live indicator */}
              <div className="md:col-span-1 p-5 rounded-2xl bg-emerald-500/5 border border-emerald-500/10 flex flex-col justify-between min-h-[160px] text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Step Estimate</span>
                <div>
                  <span className="text-4xl font-display font-black text-emerald-500 block">
                    {liveTravel.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">KG CO₂E</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Transport footprints calculated relative to passenger and distance grids.
                </p>
              </div>
            </motion.div>
          )}

          {step === 2 && (
            <motion.div
              key="step2"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              {/* Left Form Inputs */}
              <div className="md:col-span-2 space-y-6">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500 mb-2">
                    Dietary Adherence
                  </label>
                  <select
                    value={diet}
                    onChange={(e) => setDiet(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-200/50 dark:border-slate-800/40 bg-white/45 dark:bg-slate-900/30 text-sm font-semibold text-slate-800 dark:text-slate-100 focus:outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500/20"
                  >
                    <option value="meat_heavy">Meat Heavy (High Beef/Lamb)</option>
                    <option value="omnivore">Average Omnivore (Mixed Diet)</option>
                    <option value="vegetarian">Vegetarian (No meat, has dairy/eggs)</option>
                    <option value="vegan">Vegan (Strictly plant-based)</option>
                  </select>
                </div>

                {/* Food waste toggle */}
                <div className="flex items-center justify-between p-4 rounded-2xl bg-slate-150/40 dark:bg-slate-900/30 border border-slate-200/30 dark:border-slate-800/25">
                  <div>
                    <h4 className="text-sm font-bold text-slate-800 dark:text-slate-100">
                      Did you waste food today?
                    </h4>
                    <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-0.5">
                      Discarding organic foods in landfills applies a 10% penalty.
                    </p>
                  </div>
                  
                  <button
                    onClick={() => setFoodWaste(!foodWaste)}
                    className={`w-12 h-6 rounded-full relative p-0.5 transition-colors ${foodWaste ? 'bg-rose-500' : 'bg-slate-350 dark:bg-slate-700'}`}
                  >
                    <div 
                      className={`w-5 h-5 rounded-full bg-white transition-transform duration-300 
                      ${foodWaste ? 'translate-x-6' : 'translate-x-0'}`} 
                    />
                  </button>
                </div>
              </div>

              {/* Right HUD live indicator */}
              <div className="md:col-span-1 p-5 rounded-2xl bg-blue-500/5 border border-blue-500/10 flex flex-col justify-between min-h-[160px] text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Step Estimate</span>
                <div>
                  <span className="text-4xl font-display font-black text-blue-500 block">
                    {liveFood.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">KG CO₂E</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Dietary factors represent average daily food processing lifecycle footprints.
                </p>
              </div>
            </motion.div>
          )}

          {step === 3 && (
            <motion.div
              key="step3"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="grid grid-cols-1 md:grid-cols-3 gap-6"
            >
              {/* Left Form Inputs */}
              <div className="md:col-span-2 space-y-5">
                {/* Electricity */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Electricity Consumed (kWh)
                    </label>
                    <span className="text-xs font-bold text-emerald-500">{electricity} kWh</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="50"
                    value={electricity}
                    onChange={(e) => setElectricity(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                  />
                </div>

                {/* Gas */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Natural Gas Consumed (m³)
                    </label>
                    <span className="text-xs font-bold text-emerald-500">{gas} m³</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="10"
                    value={gas}
                    onChange={(e) => setGas(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                  />
                </div>

                {/* Solar Offset */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Solar Energy Generated (kWh)
                    </label>
                    <span className="text-xs font-bold text-emerald-500">{solar} kWh</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="30"
                    value={solar}
                    onChange={(e) => setSolar(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                  />
                </div>

                {/* Water Usage */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Water Used (Liters)
                    </label>
                    <span className="text-xs font-bold text-emerald-500">{waterUsage} L</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="300"
                    step="10"
                    value={waterUsage}
                    onChange={(e) => setWaterUsage(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                  />
                </div>

                {/* Renewable Percentage */}
                <div>
                  <div className="flex justify-between items-center mb-2">
                    <label className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                      Renewable Energy Share (%)
                    </label>
                    <span className="text-xs font-bold text-emerald-500">{renewablePercentage}%</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max="100"
                    step="5"
                    value={renewablePercentage}
                    onChange={(e) => setRenewablePercentage(Number(e.target.value))}
                    className="w-full h-1.5 rounded-full accent-emerald-500 bg-slate-200 dark:bg-slate-800 cursor-pointer"
                  />
                  <p className="text-[10px] text-slate-400 dark:text-slate-500 mt-1">
                    Indicates percentage of electricity obtained from green/renewable contracts.
                  </p>
                </div>
              </div>

              {/* Right HUD live indicator */}
              <div className="md:col-span-1 p-5 rounded-2xl bg-amber-500/5 border border-amber-500/10 flex flex-col justify-between min-h-[160px] text-center">
                <span className="text-xs font-bold uppercase tracking-widest text-slate-400">Step Estimate</span>
                <div>
                  <span className="text-4xl font-display font-black text-amber-500 block">
                    {liveEnergy.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest">KG CO₂E</span>
                </div>
                <p className="text-[10px] text-slate-400 leading-normal">
                  Grid energy indices calculate raw electrical and gas combustion carbon contents.
                </p>
              </div>
            </motion.div>
          )}

          {step === 4 && (
            <motion.div
              key="step4"
              initial={{ x: 20, opacity: 0 }}
              animate={{ x: 0, opacity: 1 }}
              exit={{ x: -20, opacity: 0 }}
              transition={{ duration: 0.3 }}
              className="space-y-6"
            >
              {/* Stepper Summary tables */}
              <div className="space-y-4">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">
                  Review Log Summary
                </h4>

                <div className="divide-y divide-slate-100 dark:divide-slate-900 border border-slate-250/20 dark:border-slate-800/30 rounded-2xl overflow-hidden">
                  {/* Row: Transit */}
                  <div className="flex items-center justify-between p-4 bg-white/30 dark:bg-slate-950/10">
                    <div>
                      <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100">Travel & Commute</h5>
                      <span className="text-xs text-slate-450 dark:text-slate-500 uppercase font-semibold">
                        Type: {travelType.replace('_', ' ')} • Distance: {travelDistance}km
                      </span>
                    </div>
                    <span className="font-display font-black text-emerald-500 text-lg">
                      {liveTravel.toFixed(1)} kg
                    </span>
                  </div>

                  {/* Row: Diet */}
                  <div className="flex items-center justify-between p-4 bg-white/30 dark:bg-slate-950/10">
                    <div>
                      <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100">Diet & Food Waste</h5>
                      <span className="text-xs text-slate-450 dark:text-slate-500 uppercase font-semibold">
                        Type: {diet} • Food waste penalty: {foodWaste ? 'Yes' : 'No'}
                      </span>
                    </div>
                    <span className="font-display font-black text-blue-500 text-lg">
                      {liveFood.toFixed(1)} kg
                    </span>
                  </div>

                  {/* Row: Energy */}
                  <div className="flex items-center justify-between p-4 bg-white/30 dark:bg-slate-950/10">
                    <div>
                      <h5 className="text-sm font-bold text-slate-800 dark:text-slate-100">Household Energy</h5>
                      <span className="text-xs text-slate-455 dark:text-slate-500 uppercase font-semibold">
                        Elec: {electricity}kWh • Gas: {gas}m³ • Solar: {solar}kWh • Green share: {renewablePercentage}%
                      </span>
                    </div>
                    <span className="font-display font-black text-amber-500 text-lg">
                      {liveEnergy.toFixed(1)} kg
                    </span>
                  </div>
                  
                  {/* Row: Total */}
                  <div className="flex items-center justify-between p-4 bg-slate-100/50 dark:bg-slate-900/50 font-bold">
                    <h5 className="text-sm text-slate-800 dark:text-slate-100">Calculated Footprint</h5>
                    <span className="font-display font-black text-slate-800 dark:text-slate-100 text-xl">
                      {(liveTravel + liveFood + liveEnergy).toFixed(1)} kg CO₂e
                    </span>
                  </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>

        {/* Navigation bottom bars */}
        <div className="flex justify-between items-center mt-10 pt-6 border-t border-slate-200/50 dark:border-slate-800/40">
          <button
            onClick={handlePrev}
            disabled={step === 1}
            className="flex items-center gap-1.5 px-4.5 py-2.5 rounded-xl border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-900 text-slate-600 dark:text-slate-350 text-xs font-bold tracking-wide transition-colors focus:outline-none disabled:opacity-30 disabled:pointer-events-none"
          >
            <ArrowLeft size={14} />
            <span>Previous Step</span>
          </button>

          {step < 4 ? (
            <button
              onClick={handleNext}
              className="flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-slate-800 dark:bg-slate-200 text-white dark:text-slate-800 hover:bg-slate-700 dark:hover:bg-slate-100 text-xs font-bold tracking-wide transition-colors focus:outline-none"
            >
              <span>Continue Step</span>
              <ArrowRight size={14} />
            </button>
          ) : (
            <button
              onClick={handleSubmitLog}
              disabled={loading}
              className="flex items-center gap-1.5 px-6 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-emerald-600 text-white hover:opacity-90 text-xs font-bold tracking-wide shadow-md shadow-emerald-500/10 focus:outline-none transition-all duration-200"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
              ) : (
                <>
                  <CheckCircle2 size={14} />
                  <span>Submit Footprint Log</span>
                </>
              )}
            </button>
          )}
        </div>

      </div>
    </div>
  );
};
