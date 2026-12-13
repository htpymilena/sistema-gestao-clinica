import React, { useId } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  required?: boolean;
}

export const Input: React.FC<InputProps> = ({
  label,
  error,
  required,
  id,
  className = '',
  ...props
}) => {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;

  return (
    <div className="flex flex-col space-y-1 w-full text-left">
      {label && (
        <label htmlFor={inputId} className="text-[13px] font-semibold text-[#1B2A41]">
          {label}{' '}
          {required && (
            <>
              <span className="text-[#7A2E2E] font-bold" aria-hidden="true">*</span>
              <span className="sr-only">(obrigatório)</span>
            </>
          )}
        </label>
      )}
      <input
        id={inputId}
        required={required}
        aria-required={required || undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? errorId : props['aria-describedby']}
        className={`min-h-[44px] py-2 px-3.5 bg-[#F1F5FB] text-[#1B2A41] text-[15px] rounded-lg border transition-all ${
          error
            ? 'border-[#7A2E2E]'
            : 'border-[#A9BDD8]'
        } ${className}`}
        {...props}
      />
      {error && (
        <span id={errorId} role="alert" className="text-xs text-[#7A2E2E] font-medium mt-0.5">
          {error}
        </span>
      )}
    </div>
  );
};
