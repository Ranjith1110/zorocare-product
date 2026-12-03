import { useState } from 'react';
import type { FC, InputHTMLAttributes, ReactNode } from 'react';
import { FiEye, FiEyeOff } from 'react-icons/fi';

interface InputProps extends Omit<InputHTMLAttributes<HTMLInputElement>, 'prefix'> {
    label?: string;
    iconLeft?: ReactNode;
    iconRight?: ReactNode;
    prefix?: ReactNode;
    theme?: 'purple' | 'pink' | 'emerald' | 'blue' | 'red' | 'teal' | 'orange';
}

const Input: FC<InputProps> = ({
    label,
    type = 'text',
    name,
    placeholder,
    value,
    defaultValue,
    onChange,
    required = false,
    iconLeft,
    iconRight,
    prefix,
    theme = 'purple',
    className = '',
    ...props
}) => {
    const [showPassword, setShowPassword] = useState(false);
    const isPassword = type === 'password';
    const inputType = isPassword ? (showPassword ? 'text' : 'password') : type;

    const themeRings: Record<string, string> = {
        purple: 'focus:ring-primary/20 focus:border-primary',
        pink: 'focus:ring-pink-500/20 focus:border-pink-500',
        emerald: 'focus:ring-emerald-500/20 focus:border-emerald-500',
        blue: 'focus:ring-blue-600/20 focus:border-blue-600',
        red: 'focus:ring-red-500/20 focus:border-red-500',
        teal: 'focus:ring-teal-500/20 focus:border-teal-500',
        orange: 'focus:ring-orange-500/20 focus:border-orange-500',
    };

    const baseInputStyles = `w-full bg-transparent text-gray-900 text-[14px] outline-none transition-all placeholder-gray-400 ${prefix ? 'px-3 py-2.5' : 'px-4 py-2.5'}`;
    const focusStyles = themeRings[theme] || themeRings.purple;

    return (
        <div className={`space-y-1.5 w-full ${className}`}>
            {label && (
                <label className="text-[13px] font-semibold text-fg-muted block">
                    {label} {required && <span className="text-red-500">*</span>}
                </label>
            )}

            <div className={`relative flex rounded-lg overflow-hidden border border-line bg-surface  focus-within:ring-2 ${focusStyles} transition-all`}>
                
                {prefix && (
                    <div className="flex items-center gap-1.5 px-3 bg-gray-100 border-r border-gray-200 shrink-0">
                        {prefix}
                    </div>
                )}

                {iconLeft && (
                    <div className="absolute left-3.5 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
                        {iconLeft}
                    </div>
                )}

                <input
                    type={inputType}
                    name={name}
                    placeholder={placeholder}
                    value={value}
                    defaultValue={defaultValue}
                    onChange={onChange}
                    required={required}
                    className={`${baseInputStyles} ${iconLeft ? 'pl-10' : ''} ${iconRight || isPassword ? 'pr-10' : ''}`}
                    {...props}
                />

                {isPassword ? (
                    <button
                        type="button"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        aria-pressed={showPassword}
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-md text-fg-subtle hover:text-fg"
                    >
                        {showPassword ? <FiEyeOff className="w-4 h-4" /> : <FiEye className="w-4 h-4" />}
                    </button>
                ) : iconRight ? (
                    <div className="absolute right-3.5 top-1/2 -translate-y-1/2 text-fg-subtle pointer-events-none">
                        {iconRight}
                    </div>
                ) : null}
            </div>
        </div>
    );
};

export default Input;