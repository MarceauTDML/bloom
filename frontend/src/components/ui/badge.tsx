import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center rounded-full border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight transition-colors',
  {
    variants: {
      variant: {
        default: 'border-[#C9DDFB] bg-[#EEF4FF] text-[#014486]',
        secondary: 'border-[#E5E5E5] bg-[#F3F3F3] text-[#444444]',
        destructive: 'border-[#F7C4C6] bg-[#FDECEC] text-[#BA0517]',
        success: 'border-[#BBE5C8] bg-[#EBF7EE] text-[#1E6B38]',
        warning: 'border-[#F6D7A3] bg-[#FEF6E7] text-[#8C4A00]',
        info: 'border-[#C9DDFB] bg-[#EEF4FF] text-[#014486]',
        outline: 'border-[#D8D8D8] bg-white text-[#444444]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
);

export interface BadgeProps
  extends React.HTMLAttributes<HTMLDivElement>,
    VariantProps<typeof badgeVariants> {}

export function Badge({ className, variant, ...props }: BadgeProps) {
  return <div className={cn(badgeVariants({ variant }), className)} {...props} />;
}
