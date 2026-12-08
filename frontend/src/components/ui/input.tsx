import * as React from 'react';
import { cn } from '@/utils/cn';

export const Input = React.forwardRef<HTMLInputElement, React.InputHTMLAttributes<HTMLInputElement>>(
  ({ className, type, ...props }, ref) => (
    <input
      type={type}
      className={cn(
        'flex h-9 w-full rounded-[9px] border border-[#DFE6F0] bg-white px-3 py-1 text-[13px] text-[#172641] transition-colors placeholder:text-[#64738B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#254FBB]/30 focus-visible:border-[#254FBB] disabled:cursor-not-allowed disabled:opacity-50',
        className
      )}
      ref={ref}
      {...props}
    />
  )
);
Input.displayName = 'Input';
