import React from 'react';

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
  const selectId = id || (label ? label.toLowerCase().replace(/\s+/g, '-') : undefined);

  return (
    <div className="flex flex-col space-y-1 w-full text-left">
      {label && (
        <label htmlFor={selectId} className="text-[13px] font-semibold text-[#1B2A41]">
          {label} {required && <span className="text-[#7A2E2E] font-bold">*</span>}
        </label>
      )}
      <select
        id={selectId}
        className={`h-[44px] px-3 bg-[#F1F5FB] text-[#1B2A41] text-[15px] rounded-lg border transition-all focus:outline-none cursor-pointer ${
          error
            ? 'border-[#7A2E2E] focus:border-[#7A2E2E] focus:ring-1 focus:ring-[#7A2E2E]'
            : 'border-[#A9BDD8] focus:border-[#2B5FAE] focus:ring-2 focus:ring-[#2B5FAE]'
        } ${className}`}
        {...props}
      >
        {children}
      </select>
      {error && <span className="text-xs text-[#7A2E2E] mt-0.5">{error}</span>}
    </div>
  );
};
