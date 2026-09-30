"use client";
import { cva, type VariantProps } from "class-variance-authority";
import { cn } from "@/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center px-3 py-1.5 bg-transparent border border-border justify-center rounded-md text-sm font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 focus:border-foreground/40 outline-none",
  {
    variants: {
      variant: {
        default: "cursor-pointer bg-primary text-primary-foreground hover:bg-primary/90",
        outline: "border border-border hover:bg-muted bg-transparent",
        ghost: "hover:bg-muted",
      },
      size: {
        default: "h-9 px-4 py-1.5",
        sm: "h-8 px-2.5 text-xs",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

type ButtonProps = React.ButtonHTMLAttributes<HTMLButtonElement> &
  VariantProps<typeof buttonVariants> & {
    loading?: boolean;
  };
export function Button({
  className,
  variant,
  loading,
  size,
  children,
  disabled,
  ...props
}: ButtonProps) {
  return (
    <button
      className={cn(buttonVariants({ variant, size }), className)}
      disabled={disabled}
      {...props}
    >
      {loading ? "…" : children}
    </button>
  );
}
