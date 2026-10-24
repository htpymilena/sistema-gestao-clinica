import React from 'react';
import { Loader2 } from 'lucide-react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'outline' | 'danger';
  size?: 'default' | 'sm';
  isLoading?: boolean;
  loadingText?: string;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  size = 'default',
  isLoading = false,
  loadingText,
  disabled,
  className = '',
  ...props
}) => {
  const baseStyles = 'inline-flex items-center justify-center font-medium transition-colors focus:outline-none focus:ring-2 focus:ring-[#2B5FAE] focus:ring-offset-1 disabled:opacity-60 disabled:cursor-not-allowed';
  
  const sizeStyles = {
    default: 'h-[44px] px-4 text-[15px] rounded-lg',
    sm: 'h-[40px] px-3 text-[13px] rounded-md',
  };

  const variantStyles = {
    primary: 'bg-[#2B5FAE] hover:bg-[#1F4687] text-[#F7F9FC] font-semibold border border-transparent shadow-sm',
    secondary: 'bg-[#D6E4F7] hover:bg-[#c5daf3] text-[#1F4687] border border-[#A9BDD8]',
    outline: 'bg-[#F7F9FC] hover:bg-[#EEF3FA] text-[#1B2A41] border border-[#C5D3E6]',
    danger: 'bg-[#EBDCDC] hover:bg-[#dfc4c4] text-[#7A2E2E] border border-[#CDA5A5]',
  };

  return (
    <button
      disabled={disabled || isLoading}
      className={`${baseStyles} ${sizeStyles[size]} ${variantStyles[variant]} ${className}`}
      {...props}
    >
      {isLoading ? (
        <>
          <Loader2 className="w-4 h-4 mr-2 animate-spin text-current" />
          {loadingText || 'Salvando…'}
        </>
      ) : (
        children
      )}
    </button>
  );
};

export const ButtonGroup: React.FC<{ children: React.ReactNode; className?: string }> = ({
  children,
  className = '',
}) => {
  return (
    <div className={`inline-flex rounded-lg shadow-sm border border-[#C5D3E6] overflow-hidden ${className}`}>
      {React.Children.map(children, (child) => {
        if (!React.isValidElement<ButtonProps>(child)) return child;
        return React.cloneElement(child, {
          className: `${child.props.className || ''} rounded-none border-0 border-r border-[#C5D3E6] last:border-r-0`,
        });
      })}
    </div>
  );
};
