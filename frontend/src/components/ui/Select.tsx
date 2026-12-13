import React, { useId } from 'react';

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

export const Select: React.FC<SelectProps> = ({
  label,
  error,
  required,
  id,
  children,
  className = '',
  ...props
}) => {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="flex flex-col space-y-1 w-full text-left">
      {label && (
        <label htmlFor={selectId} className="text-[13px] font-semibold text-[#1B2A41]">
          {label}{' '}
          {required && (
            <>
              <span className="text-[#7A2E2E] font-bold" aria-hidden="true">*</span>
              <span className="sr-only">(obrigatório)</span>
            </>
          )}
        </label>
      )}
      <select
        id={selectId}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : props['aria-describedby']}
        className={`min-h-[44px] py-2 px-3 bg-[#F1F5FB] text-[#1B2A41] text-[15px] rounded-lg border transition-all cursor-pointer ${
          error
            ? 'border-[#7A2E2E]'
            : 'border-[#A9BDD8]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && (
        <span id={errorId} role="alert" className="text-xs text-[#7A2E2E] font-medium mt-0.5">
          {error}
        </span>
      )}
    </div>
  );
};
