import { LucideIcon } from 'lucide-react';
import { cn } from '@/utils/cn';

interface KpiCardProps {
  title: string;
  value: string | number;
  subtitle?: string;
  icon: LucideIcon;
  tone?: 'default' | 'emerald' | 'amber' | 'red' | 'sky';
}

const toneClasses: Record<NonNullable<KpiCardProps['tone']>, string> = {
  default: 'bg-[#F3F6FB] text-[#51617A]',
  emerald: 'bg-[#E8F7F0] text-[#117158]',
  amber: 'bg-[#FFF1DF] text-[#994D14]',
  red: 'bg-[#FBEAF0] text-[#A12D42]',
  sky: 'bg-[#EAF0FF] text-[#254FBB]',
};

export function KpiCard({ title, value, subtitle, icon: Icon, tone = 'sky' }: KpiCardProps) {
  return (
    <div className="rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4">
      <div className="flex items-center justify-between gap-2">
        <p className="truncate text-[12.5px] font-medium text-[#51617A]">{title}</p>
        <span
          className={cn(
            'flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px]',
            toneClasses[tone]
          )}
        >
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="mt-2.5 truncate text-[22px] font-bold tracking-tight text-[#172641]">
        {value}
      </p>
      {subtitle && <p className="mt-1 text-[11.5px] text-[#64738B]">{subtitle}</p>}
    </div>
  );
}
