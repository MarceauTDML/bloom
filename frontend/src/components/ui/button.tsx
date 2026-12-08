import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-[9px] text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#254FBB] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-[#254FBB] text-white shadow-xs hover:bg-[#1E40A0]',
        destructive: 'bg-[#A12D42] text-white shadow-xs hover:bg-[#862336]',
        outline:
          'border border-[#DFE6F0] bg-white text-[#172641] shadow-2xs hover:bg-[#F3F6FB] hover:text-[#254FBB]',
        secondary: 'bg-[#F3F6FB] text-[#172641] hover:bg-[#EAF0FF] hover:text-[#254FBB]',
        ghost: 'text-[#51617A] hover:bg-[#EAF0FF] hover:text-[#254FBB]',
        link: 'text-[#254FBB] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-4 py-2 text-[13px]',
        sm: 'h-8 rounded-[8px] px-3 text-xs',
        lg: 'h-10 rounded-[9px] px-5 text-[13.5px]',
        icon: 'h-9 w-9',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  }
);

export interface ButtonProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement>,
    VariantProps<typeof buttonVariants> {
  asChild?: boolean;
}

export const Button = React.forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant, size, asChild = false, ...props }, ref) => {
    const Comp = asChild ? Slot : 'button';
    return (
      <Comp
        className={cn(buttonVariants({ variant, size, className }))}
        ref={ref}
        {...props}
      />
    );
  }
);
Button.displayName = 'Button';
