import React, { useEffect, useRef } from 'react';
import { motion, useAnimation } from 'framer-motion';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  subtext?: string;
  trend?: {
    value: string;
    direction: 'up' | 'down' | 'neutral';
  };
  glowColor?: 'blue' | 'emerald' | 'rose' | 'yellow';
}

export default function MetricCard({ 
  title, 
  value, 
  icon: Icon, 
  subtext, 
  trend,
  glowColor 
}: MetricCardProps) {
  const controls = useAnimation();
  const prevValueRef = useRef<string | number>(value);

  useEffect(() => {
    if (value !== prevValueRef.current) {
      controls.start({
        scale: [1, 1.08, 1],
        transition: { duration: 0.3, ease: 'easeOut' }
      });
      prevValueRef.current = value;
    }
  }, [value, controls]);

  const glowClass = () => {
    if (!glowColor) return '';
    if (glowColor === 'blue') return 'glow-blue border-blue-900/40';
    if (glowColor === 'emerald') return 'glow-emerald border-emerald-900/40';
    if (glowColor === 'rose') return 'glow-rose border-rose-900/40';
    if (glowColor === 'yellow') return 'glow-yellow border-yellow-900/40';
    return '';
  };

  const trendColor = () => {
    if (!trend) return 'text-zinc-500';
    if (trend.direction === 'up') return 'text-emerald-400';
    if (trend.direction === 'down') return 'text-rose-400';
    return 'text-zinc-500';
  };

  return (
    <div className={`p-6 bg-zinc-900/90 border border-zinc-800 rounded-xl flex flex-col justify-between min-h-[120px] transition-all duration-300 ${glowClass()}`}>
      <div className="flex items-center justify-between">
        <span className="text-[11px] font-bold text-zinc-500 uppercase tracking-widest">{title}</span>
        <div className="p-1.5 rounded-lg bg-zinc-800/80 text-zinc-400 border border-zinc-700/30">
          <Icon className="h-4 w-4" />
        </div>
      </div>

      <div className="mt-4 flex items-baseline justify-between">
        <motion.div animate={controls} className="text-2xl font-extrabold text-zinc-100 tracking-tight">
          {value}
        </motion.div>
        
        {trend && (
          <span className={`text-[10px] font-bold ${trendColor()}`}>
            {trend.value}
          </span>
        )}
      </div>

      {subtext && (
        <span className="text-[10px] text-zinc-500 mt-2 font-medium">
          {subtext}
        </span>
      )}
    </div>
  );
}
