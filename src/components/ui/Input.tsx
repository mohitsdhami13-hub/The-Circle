import { cn } from "@/lib/utils";
import { type InputHTMLAttributes, forwardRef } from "react";

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}


const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ className, label, error, id, ...props }, ref) => {
    return (
      <div className="space-y-1.5">
        {label && (
          <label
            htmlFor={id}
            className="block font-mono text-sm font-bold uppercase tracking-wider text-[var(--color-navy)]"
          >
            {label}
          </label>
        )}
        <input
          ref={ref}
          id={id}
          className={cn(
            "w-full rounded-none border-[1.5px] px-4 py-2.5 font-mono text-sm",
            "bg-[var(--background-offset)]",
            "text-[var(--color-navy)]",
            "placeholder:text-[var(--color-blue-gray)]",
            "transition-colors duration-200",
            error
              ? "border-[var(--color-danger)] focus:ring-[var(--color-danger)]"
              : "border-[var(--border)] focus:border-[var(--color-navy)] focus:ring-[var(--color-navy)]",
            "focus:outline-none focus:ring-1 focus:ring-offset-0",
            className
          )}
          {...props}
        />
        {error && (
          <p className="text-xs font-mono text-[var(--color-danger)]">{error}</p>
        )}
      </div>
    );
  }
);

Input.displayName = "Input";
export { Input };
