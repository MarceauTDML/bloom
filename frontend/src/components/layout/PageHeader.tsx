import { LucideIcon } from 'lucide-react';
import { ReactNode } from 'react';
import { cn } from '@/utils/cn';

export interface PageHeaderMetric {
  label: string;
  value: string | number;
  tone?: 'default' | 'info' | 'success' | 'warning' | 'danger';
}

interface PageHeaderProps {
  title: string;
  objectLabel?: string;
  description?: string;
  icon?: LucideIcon;
  iconBg?: string;
  actions?: ReactNode;
  metrics?: readonly PageHeaderMetric[];
}

const metricToneClass: Record<NonNullable<PageHeaderMetric['tone']>, string> = {
  default: 'text-[#181818]',
  info: 'text-[#0176D3]',
  success: 'text-[#1E6B38]',
  warning: 'text-[#8C4A00]',
  danger: 'text-[#BA0517]',
};

export function PageHeader({
  title,
  objectLabel,
  description,
  icon: Icon,
  iconBg = 'bg-[#0176D3]',
  actions,
  metrics,
}: PageHeaderProps) {
  return (
    <div className="overflow-hidden rounded-lg border border-[#E5E5E5] bg-white shadow-xs">
      <div className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex min-w-0 items-center gap-3.5">
          {Icon && (
            <div
              className={cn(
                'flex h-10 w-10 shrink-0 items-center justify-center rounded-lg text-white shadow-xs',
                iconBg
              )}
            >
              <Icon className="h-5 w-5" />
            </div>
          )}
          <div className="min-w-0">
            {objectLabel && (
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#5C5C5C]">
                {objectLabel}
              </p>
            )}
            <h1 className="truncate text-lg font-bold tracking-tight text-[#181818] sm:text-xl">
              {title}
            </h1>
            {description && (
              <p className="mt-0.5 text-xs text-[#5C5C5C]">{description}</p>
            )}
          </div>
        </div>
        {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
      </div>

      {metrics && metrics.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-8 gap-y-2 border-t border-[#E5E5E5] bg-[#FAFAFB] px-5 py-2.5">
          {metrics.map((metric) => (
            <div key={metric.label} className="flex flex-col">
              <span className="text-[10px] font-semibold uppercase tracking-wider text-[#5C5C5C]">
                {metric.label}
              </span>
              <span
                className={cn(
                  'text-sm font-bold',
                  metricToneClass[metric.tone ?? 'default']
                )}
              >
                {metric.value}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
