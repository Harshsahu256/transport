import React from 'react';

interface SummaryCardProps {
  label: string;
  value: string | number;
  icon: React.ReactNode;
  colorTheme?: 'indigo' | 'emerald' | 'blue' | 'amber' | 'rose' | 'purple' | 'slate';
  isSelected?: boolean;
  onClick?: () => void;
  subText?: string;
}

export const SummaryCard: React.FC<SummaryCardProps> = ({
  label,
  value,
  icon,
  colorTheme = 'indigo',
  isSelected = false,
  onClick,
  subText,
}) => {
  const getThemeStyles = () => {
    if (isSelected) {
      return 'bg-indigo-600 text-white border-indigo-600 shadow-md ring-2 ring-indigo-300';
    }
    return 'bg-white text-slate-900 border-slate-200/80 hover:border-indigo-300 hover:shadow-xs';
  };

  const getIconContainer = () => {
    if (isSelected) return 'bg-white/20 text-white';
    switch (colorTheme) {
      case 'emerald': return 'bg-emerald-50 text-emerald-600';
      case 'blue': return 'bg-blue-50 text-blue-600';
      case 'amber': return 'bg-amber-50 text-amber-600';
      case 'rose': return 'bg-rose-50 text-rose-600';
      case 'purple': return 'bg-purple-50 text-purple-600';
      case 'slate': return 'bg-slate-100 text-slate-600';
      default: return 'bg-indigo-50 text-indigo-600';
    }
  };

  return (
    <div
      onClick={onClick}
      className={`p-5 rounded-3xl border transition-all ${onClick ? 'cursor-pointer' : ''} ${getThemeStyles()}`}
    >
      <div className="flex items-center justify-between mb-3">
        <span className={`text-[11px] font-bold uppercase tracking-wider ${isSelected ? 'text-indigo-100' : 'text-slate-500'}`}>
          {label}
        </span>
        <div className={`w-9 h-9 rounded-2xl flex items-center justify-center ${getIconContainer()}`}>
          {icon}
        </div>
      </div>
      <div className="flex items-baseline gap-2">
        <span className="text-2xl sm:text-3xl font-black tabular-nums">{value}</span>
      </div>
      {subText && (
        <p className={`text-[11px] mt-1 ${isSelected ? 'text-indigo-200' : 'text-slate-400'}`}>
          {subText}
        </p>
      )}
    </div>
  );
};
