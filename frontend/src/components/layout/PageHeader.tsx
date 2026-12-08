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

const metricToneValueClass: Record<NonNullable<PageHeaderMetric['tone']>, string> = {
  default: 'text-[#172641]',
  info: 'text-[#254FBB]',
  success: 'text-[#117158]',
  warning: 'text-[#994D14]',
  danger: 'text-[#A12D42]',
};

const metricToneDotClass: Record<NonNullable<PageHeaderMetric['tone']>, string> = {
  default: 'bg-[#F3F6FB]',
  info: 'bg-[#EAF0FF]',
  success: 'bg-[#E8F7F0]',
  warning: 'bg-[#FFF1DF]',
  danger: 'bg-[#FBEAF0]',
};

export function PageHeader({
  title,
  objectLabel,
  description,
  actions,
  metrics,
}: PageHeaderProps) {
  return (
    <div className="space-y-5">
      {/* En-tête épuré façon Marie */}
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          {objectLabel && (
            <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-[#254FBB]">
              {objectLabel}
            </p>
          )}
          <h1 className="mt-1 text-[26px] font-bold leading-tight tracking-tight text-[#172641]">
            {title}
          </h1>
          {description && (
            <p className="mt-1 text-[13px] text-[#51617A]">{description}</p>
          )}
        </div>
        {actions && (
          <div className="flex shrink-0 flex-wrap items-center gap-2.5">{actions}</div>
        )}
      </div>

      {/* Cartes KPI épurées (style Marie) */}
      {metrics && metrics.length > 0 && (
        <div
          className={cn(
            'grid gap-3.5 sm:grid-cols-2',
            metrics.length <= 2
              ? 'lg:grid-cols-2'
              : metrics.length === 3
                ? 'lg:grid-cols-3'
                : metrics.length === 4
                  ? 'lg:grid-cols-4'
                  : 'lg:grid-cols-5'
          )}
        >
          {metrics.map((metric) => {
            const tone = metric.tone ?? 'default';
            return (
              <div
                key={metric.label}
                className="flex items-center justify-between gap-3 rounded-[13px] border border-[#DFE6F0] bg-white px-5 py-4"
              >
                <div className="min-w-0">
                  <p className="truncate text-[12px] font-medium text-[#51617A]">
                    {metric.label}
                  </p>
                  <p
                    className={cn(
                      'mt-1 truncate text-[20px] font-bold leading-tight tracking-tight',
                      metricToneValueClass[tone]
                    )}
                  >
                    {metric.value}
                  </p>
                </div>
                <span
                  className={cn(
                    'h-2.5 w-2.5 shrink-0 rounded-full',
                    metricToneDotClass[tone]
                  )}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
