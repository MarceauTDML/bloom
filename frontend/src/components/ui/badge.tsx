import * as React from 'react';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const badgeVariants = cva(
  'inline-flex items-center rounded-[6px] border border-transparent px-2.5 py-0.5 text-[11.5px] font-semibold tracking-tight transition-colors',
  {
    variants: {
      variant: {
        default: 'bg-[#EAF0FF] text-[#254FBB]',
        secondary: 'bg-[#F3F6FB] text-[#51617A]',
        destructive: 'bg-[#FBEAF0] text-[#A12D42]',
        success: 'bg-[#E8F7F0] text-[#117158]',
        warning: 'bg-[#FFF1DF] text-[#994D14]',
        info: 'bg-[#EAF0FF] text-[#254FBB]',
        outline: 'border-[#DFE6F0] bg-white text-[#51617A]',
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
