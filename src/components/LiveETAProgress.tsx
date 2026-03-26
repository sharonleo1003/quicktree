import React, { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { Clock, Truck, Package, CheckCircle2, AlertCircle, Loader2 } from 'lucide-react';
import axios from 'axios';

interface ETAData {
  totalETA: number;
  breakdown: {
    prepTime: number;
    travelTime: number;
    buffer: number;
    distanceKm: number;
  };
}

interface LiveETAProgressProps {
  origin: { lat: number; lng: number };
  destination: { lat: number; lng: number };
  category: string;
  orderId: string;
}

/**
 * Senior Full-Stack Engineer - Logistics Module
 * Live Progress Component with Real-Time ETA Fetching
 */
export default function LiveETAProgress({ origin, destination, category, orderId }: LiveETAProgressProps) {
  const [etaData, setEtaData] = useState<ETAData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [progress, setProgress] = useState(0);

  useEffect(() => {
    const fetchETA = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const response = await axios.post('/api/get-delivery-eta', {
          origin,
          destination,
          category
        });

        setEtaData(response.data);
        
        // Simulate progress based on ETA (for demo purposes)
        // In a real app, this would be driven by real-time driver coordinates
        const totalMinutes = response.data.totalETA;
        let currentMinute = 0;
        
        const interval = setInterval(() => {
          currentMinute += 0.1; // Increment every 6 seconds for demo speed
          const newProgress = Math.min((currentMinute / totalMinutes) * 100, 100);
          setProgress(newProgress);
          
          if (newProgress >= 100) clearInterval(interval);
        }, 1000);

        return () => clearInterval(interval);

      } catch (err: any) {
        console.error('Failed to fetch ETA:', err);
        setError(err.response?.data?.error || 'Failed to connect to logistics server.');
      } finally {
        setLoading(false);
      }
    };

    fetchETA();
  }, [origin, destination, category, orderId]);

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8 bg-slate-50 rounded-2xl border border-slate-100">
        <Loader2 className="animate-spin text-brand-primary mr-2" size={20} />
        <span className="text-sm font-medium text-slate-600">Calculating optimal route...</span>
      </div>
    );
  }

  if (error) {
    return (
      <div className="p-4 bg-red-50 border border-red-100 rounded-2xl flex items-start gap-3">
        <AlertCircle className="text-red-500 shrink-0" size={20} />
        <div>
          <p className="text-sm font-bold text-red-900">Logistics Error</p>
          <p className="text-xs text-red-700">{error}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white p-6 rounded-3xl border border-slate-100 shadow-sm space-y-6">
      <div className="flex justify-between items-end">
        <div>
          <h4 className="text-sm font-bold text-slate-400 uppercase tracking-wider mb-1">Live Delivery Progress</h4>
          <div className="flex items-baseline gap-2">
            <span className="text-4xl font-black text-slate-900">{etaData?.totalETA}</span>
            <span className="text-lg font-bold text-slate-500">mins</span>
          </div>
        </div>
        <div className="text-right">
          <div className="inline-flex items-center px-3 py-1 bg-brand-primary/10 text-brand-primary rounded-full text-xs font-bold mb-2">
            <Truck size={14} className="mr-1" /> TWO_WHEELER Optimized
          </div>
          <p className="text-xs text-slate-400 font-medium">{etaData?.breakdown.distanceKm} km distance</p>
        </div>
      </div>

      {/* Progress Bar Container */}
      <div className="relative h-4 bg-slate-100 rounded-full overflow-hidden">
        {/* Background segments */}
        <div className="absolute inset-0 flex">
          <div className="h-full border-r border-white/20" style={{ width: `${(etaData!.breakdown.prepTime / etaData!.totalETA) * 100}%` }} />
          <div className="h-full border-r border-white/20" style={{ width: `${(etaData!.breakdown.travelTime / etaData!.totalETA) * 100}%` }} />
        </div>

        {/* Animated Progress Fill */}
        <motion.div 
          initial={{ width: 0 }}
          animate={{ width: `${progress}%` }}
          transition={{ type: 'spring', damping: 20, stiffness: 50 }}
          className="absolute inset-y-0 left-0 bg-gradient-to-r from-brand-primary to-green-400 shadow-[0_0_15px_rgba(34,197,94,0.4)]"
        />
      </div>

      {/* Milestones */}
      <div className="flex justify-between px-1">
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 transition-colors ${progress >= 0 ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
            <Package size={16} />
          </div>
          <span className="text-[10px] font-bold text-slate-500">PREP</span>
        </div>
        
        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 transition-colors ${progress >= (etaData!.breakdown.prepTime / etaData!.totalETA) * 100 ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
            <Truck size={16} />
          </div>
          <span className="text-[10px] font-bold text-slate-500">TRANSIT</span>
        </div>

        <div className="flex flex-col items-center">
          <div className={`w-8 h-8 rounded-full flex items-center justify-center mb-2 transition-colors ${progress >= 100 ? 'bg-brand-primary text-white' : 'bg-slate-100 text-slate-400'}`}>
            <CheckCircle2 size={16} />
          </div>
          <span className="text-[10px] font-bold text-slate-500">ARRIVED</span>
        </div>
      </div>

      {/* Logistics Insight */}
      <div className="p-3 bg-slate-50 rounded-xl border border-slate-100">
        <p className="text-[10px] text-slate-500 leading-relaxed italic">
          <strong>Logistics Insight:</strong> Using <code>TWO_WHEELER</code> mode for urban delivery bypasses 4-wheeler congestion, 
          reducing travel time by up to 35% in high-density zones.
        </p>
      </div>
    </div>
  );
}
