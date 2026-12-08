import { LucideIcon } from 'lucide-react';
import { Card, CardContent } from '@/components/ui/card';
import { cn } from '@/utils/cn';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'emerald' | 'amber' | 'red' | 'sky';
}

const toneClasses: Record<NonNullable<KpiCardProps['tone']>, string> = {
  default: 'bg-[#F3F3F3] text-[#444444]',
  emerald: 'bg-[#EBF7EE] text-[#1E6B38]',
  amber: 'bg-[#FEF6E7] text-[#8C4A00]',
  red: 'bg-[#FDECEC] text-[#BA0517]',
  sky: 'bg-[#EEF4FF] text-[#0176D3]',
};

export function KpiCard({ title, value, subtitle, icon: Icon, tone = 'sky' }: KpiCardProps) {
  return (
    <Card>
      <CardContent className="flex items-start justify-between p-4">
        <div className="min-w-0 space-y-1">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5C5C]">
            {title}
          </p>
          <p className="truncate text-2xl font-bold tracking-tight text-[#181818]">{value}</p>
          {subtitle && <p className="text-xs text-[#5C5C5C]">{subtitle}</p>}
        </div>
        <div className={cn('shrink-0 rounded-lg p-2', toneClasses[tone])}>
          <Icon className="h-4 w-4" />
        </div>
      </CardContent>
    </Card>
  );
}
