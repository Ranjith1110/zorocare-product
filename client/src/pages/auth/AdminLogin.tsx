import ThemeToggle from '../../components/common/ThemeToggle';
import React, { useState } from 'react';
import type { FC } from 'react';
import { useNavigate } from 'react-router-dom';
import { FiMail, FiLock, FiLogIn, FiShield, FiLoader, FiAlertTriangle, FiLogOut } from 'react-icons/fi';
import Input from '../../components/common/Input';
import Button from '../../components/common/Button';
import { portalHome, portals } from '../../constants/portals';
import { useAuth } from '../../hooks/useAuth';

const AdminLogin: FC = () => {
    const navigate = useNavigate();
    const [email, setEmail] = useState<string>('');
    const [password, setPassword] = useState<string>('');
    const [error, setError] = useState<string>('');
    const [loading, setLoading] = useState<boolean>(false);
    
    const { login, logout, session, checking } = useAuth();
    const existingSession = session ? portals[session.accountRole].label : null;
    const handleForceLogout = logout;

    const handleLogin = async (event: React.FormEvent<HTMLFormElement>) => {
        event.preventDefault();
        if (checking || loading) return;
        setError('');
        setLoading(true);
        try {
            const verified = await login('admin', email, password);
            navigate(portalHome(verified.accountRole, verified.user.permissions), { replace: true });
        } catch (failure) {
            setError(failure instanceof Error ? failure.message : 'Login failed. Please check server connection.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="app-scope auth-surface min-h-screen w-full flex items-center justify-center bg-app-canvas p-4 sm:p-6 relative overflow-hidden">
            {/* Background Decorative Elements */}
            <div className="absolute top-0 left-0 w-full h-96 bg-gradient-to-br from-[#5301ab]/10 via-[#9333ea]/5 to-transparent -translate-y-20 transform skew-y-3 -z-10"></div>
            <div className="absolute bottom-0 right-0 w-[500px] h-[500px] bg-[#fd5800]/5 rounded-full blur-3xl -z-10 translate-x-1/3 translate-y-1/3"></div>

            <div className="w-full max-w-[420px] animate-in fade-in slide-in-from-bottom-8 duration-700">
                <div className="auth-appearance"><ThemeToggle /></div>
                {/* Logo / Branding Area */}
                <div className="flex flex-col items-center mb-8">
                    <div className="w-16 h-16 bg-gradient-to-br from-[#7315e0] to-[#5301ab] rounded-2xl flex items-center justify-center shadow-lg shadow-[#5301ab]/20 mb-4">
                        <FiShield className="w-8 h-8 text-white" />
                    </div>
                    <h1 className="font-heading text-2xl sm:text-3xl font-bold text-app-text tracking-tight">
                        Zorocare <span className="text-app-link">Portal</span>
                    </h1>
                    <p className="text-[13px] font-medium text-app-muted mt-1.5 uppercase tracking-widest">
                        Admin Access
                    </p>
                </div>

                {/* Login Card */}
                <div className="bg-app-surface rounded-[2.5rem] shadow-[0_8px_30px_-10px_rgba(0,0,0,0.08)] border border-app-divider p-8 sm:p-10 relative overflow-hidden">
                    {/* Top border highlight */}
                    <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-[#5301ab] to-[#fd5800]"></div>

                    {existingSession ? (
                        /* CONFLICT STATE UI: Show if another portal is already logged in */
                        <div className="text-center space-y-5 animate-in fade-in zoom-in-95 duration-300">
                            <div className="w-16 h-16 bg-orange-50 rounded-full flex items-center justify-center mx-auto mb-2 border border-orange-100">
                                <FiAlertTriangle className="w-8 h-8 text-orange-500" />
                            </div>
                            <div>
                                <h2 className="text-[18px] font-bold text-app-text leading-tight">Session Conflict</h2>
                                <p className="text-[13px] text-app-muted font-medium mt-2 leading-relaxed">
                                    You are currently logged in to a <strong className="text-app-text">{existingSession}</strong> account. For security purposes, you can only have one portal session active at a time.
                                </p>
                            </div>
                            <div className="pt-2">
                                <Button
                                    onClick={handleForceLogout}
                                    variant="primary"
                                    className="w-full !py-3.5 !text-[14px] !bg-orange-500 hover:!bg-orange-600 shadow-md shadow-orange-500/20 flex items-center justify-center gap-2"
                                    icon={<FiLogOut className="w-4 h-4" />}
                                >
                                    Log out of current session
                                </Button>
                            </div>
                            <div className="pt-2">
                                <button
                                    onClick={() => navigate(-1)}
                                    className="text-[12px] font-bold text-app-muted hover:text-app-secondary transition-colors"
                                >
                                    Go Back
                                </button>
                            </div>
                        </div>
                    ) : (
                        /* NORMAL STATE UI: Standard Login Form */
                        <>
                            <div className="mb-8 text-center">
                                <h2 className="text-[20px] font-bold text-app-text leading-tight">Welcome Back</h2>
                                <p className="text-[13px] text-app-muted font-medium mt-1.5">Enter your credentials to access the admin dashboard</p>
                            </div>

                            <form onSubmit={handleLogin} className="space-y-5 animate-in fade-in duration-300">
                                <Input
                                    label="Email Address"
                                    type="email"
                                    required
                                    placeholder="admin@zorocare.com"
                                    value={email}
                                    onChange={(e) => setEmail(e.target.value)}
                                    iconLeft={<FiMail className="w-4 h-4 text-app-muted" />}
                                    theme="purple"
                                />

                                <div className="space-y-1">
                                    <Input
                                        label="Password"
                                        type="password"
                                        required
                                        placeholder="••••••••"
                                        value={password}
                                        onChange={(e) => setPassword(e.target.value)}
                                        iconLeft={<FiLock className="w-4 h-4 text-app-muted" />}
                                        theme="purple"
                                    />
                                    <div className="flex justify-end pt-1">
                                        <a href="#" className="text-[11px] font-bold text-app-link hover:text-app-link transition-colors">
                                            Forgot Password?
                                        </a>
                                    </div>
                                </div>

                                {error && (
                                    <div className="bg-red-50 text-red-500 p-3 rounded-lg text-[12px] font-semibold text-center animate-in fade-in">
                                        {error}
                                    </div>
                                )}

                                <div className="pt-4">
                                    <Button
                                        type="submit"
                                        variant="primary"
                                        disabled={loading || checking}
                                        className="w-full !py-3.5 !text-[14px] !bg-[#5301ab] hover:!bg-[#43008a] shadow-md shadow-[#5301ab]/20 flex items-center justify-center gap-2"
                                        icon={loading ? <FiLoader className="w-4 h-4 animate-spin" /> : <FiLogIn className="w-4 h-4" />}
                                    >
                                        {loading ? 'Signing In...' : 'Sign In'}
                                    </Button>
                                </div>
                            </form>
                        </>
                    )}
                </div>

                <div className="flex flex-col items-center gap-2 mt-8">
                    <p className="text-center text-[11px] font-medium text-app-muted">
                        Secure Portal • © {new Date().getFullYear()} Zorocare Platform
                    </p>
                    <button
                        onClick={() => navigate('/login')}
                        className="text-[10px] font-bold text-app-muted hover:text-app-link transition-colors"
                    >
                        Back to User/Partner Login
                    </button>
                </div>
            </div>
        </div>
    );
};

export default AdminLogin;