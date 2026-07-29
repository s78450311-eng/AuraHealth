// app/components/HealthCard.tsx
import { LucideIcon } from 'lucide-react';

interface HealthCardProps {
  title: string;
  value: string | number;
  subtext: string;
  color: string;
  bgColor: string;
  Icon: LucideIcon;
}

export default function HealthCard({ title, value, subtext, color, bgColor, Icon }: HealthCardProps) {
  const colorClasses: Record<string, { bg: string; text: string; border: string }> = {
    '#3b82f6': { bg: 'bg-blue-50', text: 'text-blue-600', border: 'border-blue-500' },
    '#ef4444': { bg: 'bg-red-50', text: 'text-red-600', border: 'border-red-500' },
    '#10b981': { bg: 'bg-emerald-50', text: 'text-emerald-600', border: 'border-emerald-500' },
    '#ec4899': { bg: 'bg-pink-50', text: 'text-pink-600', border: 'border-pink-500' },
    '#8b5cf6': { bg: 'bg-purple-50', text: 'text-purple-600', border: 'border-purple-500' },
    '#f59e0b': { bg: 'bg-amber-50', text: 'text-amber-600', border: 'border-amber-500' },
  };

  const classes = colorClasses[color] || colorClasses['#8b5cf6'];

  return (
    <div className={`p-4 rounded-xl border-t-4 ${classes.border} ${classes.bg} shadow-sm`}>
      <div className={`flex items-center gap-2 ${classes.text} font-semibold text-xs`}>
        <Icon size={18} />
        <span className="text-black">{title}</span>
      </div>
      <p className="text-2xl font-bold mt-2 text-black">{value}</p>
      <span className="text-xs text-gray-700">{subtext}</span>
    </div>
  );
}