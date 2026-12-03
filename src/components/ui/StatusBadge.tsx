import React from 'react';

interface StatusBadgeProps {
  status: string;
  size?: 'sm' | 'md';
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, size = 'md' }) => {
  const getBadgeStyle = (st: string) => {
    const lower = st.toLowerCase();
    if (lower.includes('deliver') || lower.includes('active') || lower.includes('verified') || lower.includes('approved') || lower.includes('available')) {
      return 'bg-emerald-50 text-emerald-700 border-emerald-200/60 dot-emerald';
    }
    if (lower.includes('transit') || lower.includes('on trip') || lower.includes('in investigation')) {
      return 'bg-blue-50 text-blue-700 border-blue-200/60 dot-blue';
    }
    if (lower.includes('delivery') || lower.includes('out for delivery') || lower.includes('escalated')) {
      return 'bg-purple-50 text-purple-700 border-purple-200/60 dot-purple';
    }
    if (lower.includes('allocated') || lower.includes('picked up') || lower.includes('maintenance') || lower.includes('off duty') || lower.includes('pending') || lower.includes('expiring')) {
      return 'bg-amber-50 text-amber-800 border-amber-200/60 dot-amber';
    }
    if (lower.includes('suspend') || lower.includes('expire') || lower.includes('reject') || lower.includes('cancel') || lower.includes('critical') || lower.includes('locked') || lower.includes('deactivated')) {
      return 'bg-rose-50 text-rose-700 border-rose-200/60 dot-rose';
    }
    return 'bg-slate-100 text-slate-700 border-slate-200 dot-slate';
  };

  const getDotColor = (st: string) => {
    const lower = st.toLowerCase();
    if (lower.includes('deliver') || lower.includes('active') || lower.includes('verified') || lower.includes('approved') || lower.includes('available')) return 'bg-emerald-500';
    if (lower.includes('transit') || lower.includes('on trip') || lower.includes('in investigation')) return 'bg-blue-500';
    if (lower.includes('delivery') || lower.includes('out for delivery') || lower.includes('escalated')) return 'bg-purple-500';
    if (lower.includes('allocated') || lower.includes('picked up') || lower.includes('maintenance') || lower.includes('off duty') || lower.includes('pending') || lower.includes('expiring')) return 'bg-amber-500';
    if (lower.includes('suspend') || lower.includes('expire') || lower.includes('reject') || lower.includes('cancel') || lower.includes('critical') || lower.includes('locked') || lower.includes('deactivated')) return 'bg-rose-500';
    return 'bg-slate-400';
  };

  const styleClass = getBadgeStyle(status);
  const dotClass = getDotColor(status);

  return (
    <span className={`inline-flex items-center gap-1.5 font-semibold rounded-full border ${
      size === 'sm' ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-1 text-[11px]'
    } ${styleClass}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${dotClass}`}></span>
      <span className="truncate">{status}</span>
    </span>
  );
};
