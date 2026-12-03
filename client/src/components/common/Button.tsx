import type { FC, ButtonHTMLAttributes, ReactNode } from 'react';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
    children: ReactNode;
    variant?: 'primary' | 'secondary' | 'danger' | 'neutral';
    icon?: ReactNode;
}

const Button: FC<ButtonProps> = ({
    children,
    variant = 'primary',
    icon,
    className = '',
    onClick,
    type = 'button',
    disabled = false,
    ...props
}) => {
    const baseStyles = "inline-flex min-h-10 items-center justify-center gap-2 py-2 px-4 rounded-lg text-[14px] font-semibold transition-colors shadow-xs disabled:opacity-50 disabled:cursor-not-allowed";

    const variants = {
        primary: "bg-primary hover:bg-primary-hover text-white border border-transparent",
        secondary: "bg-surface border border-line text-brand hover:bg-surface-2",
        danger: "bg-red-50 border border-red-200 text-red-700 hover:bg-red-100",
        neutral: "bg-surface border border-line text-fg hover:bg-surface-2"
    };

    return (
        <button
            type={type}
            onClick={onClick}
            disabled={disabled}
            className={`${baseStyles} ${variants[variant]} ${className}`}
            {...props}
        >
            {icon && <span className="shrink-0">{icon}</span>}
            {children}
        </button>
    );
};

export default Button;