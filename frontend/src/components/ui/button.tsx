import * as React from 'react';
import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { cn } from '@/utils/cn';

const buttonVariants = cva(
  'inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md text-xs font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0176D3] focus-visible:ring-offset-1 disabled:pointer-events-none disabled:opacity-50',
  {
    variants: {
      variant: {
        default: 'bg-[#0176D3] text-white shadow-xs hover:bg-[#014486]',
        destructive: 'bg-[#BA0517] text-white shadow-xs hover:bg-[#8E030F]',
        outline:
          'border border-[#D8D8D8] bg-white text-[#0176D3] shadow-xs hover:bg-[#F3F8FE] hover:text-[#014486]',
        secondary: 'bg-[#F3F3F3] text-[#181818] hover:bg-[#E5E5E5]',
        ghost: 'text-[#444444] hover:bg-[#EEF4FF] hover:text-[#014486]',
        link: 'text-[#0176D3] underline-offset-4 hover:underline',
      },
      size: {
        default: 'h-9 px-3.5 py-2 text-[13px]',
        sm: 'h-8 rounded-md px-3 text-xs',
        lg: 'h-10 rounded-md px-5 text-sm',
        icon: 'h-8 w-8',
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
