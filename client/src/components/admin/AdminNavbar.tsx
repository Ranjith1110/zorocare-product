import { useState, useEffect } from 'react';
import type { FC } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FiBell, FiLogOut } from 'react-icons/fi';
import ThemeSelector from '../common/ThemeSelector';
import MobileAppNav from '../common/MobileAppNav';
import { MdSubscriptions } from "react-icons/md";
import GuidedTourLauncher from '../common/guided-tour/GuidedTourLauncher';
import { useRegisterTourNav } from '../common/guided-tour/useRegisterTourNav';

interface NavLink {
    name: string;
    path: string;
    permissionKey?: string;
}

const AdminNavbar: FC = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    
    const [adminName, setAdminName] = useState('Admin');
    const [adminEmail, setAdminEmail] = useState('admin@zorocare.com');
    const [visibleLinks, setVisibleLinks] = useState<NavLink[]>([]);
    useRegisterTourNav(visibleLinks.map((link) => link.path));

    const location = useLocation();
    const navigate = useNavigate();

    // Re-calculate permissions, profile info, and links on every route change
    useEffect(() => {
        const isSuperAdmin = localStorage.getItem('superadmin_auth') === 'true';
        const isAdmin = localStorage.getItem('admin_auth') === 'true';

        // 1. Resolve Profile Data
        const storedUser = localStorage.getItem('admin_user');
        if (storedUser) {
            try {
                const parsedUser = JSON.parse(storedUser);
                setAdminName(parsedUser.name || 'Admin');
                setAdminEmail(parsedUser.email || 'admin@zorocare.com');
            } catch (e) {
                console.error('Error parsing admin user data', e);
            }
        } else if (isSuperAdmin) {
            setAdminName('Super Admin');
            setAdminEmail('superadmin@zorocare.com');
        }

        // 2. Resolve Navigation Links based on Roles & Permissions
        if (isSuperAdmin) {
            // Super Admins automatically see all core modules under the /super-admin/ prefix
            setVisibleLinks([
                { name: 'Dashboard', path: '/super-admin/dashboard' },
                { name: 'Administration', path: '/super-admin/administration' },
                { name: 'Insurance Hub', path: '/super-admin/insurance-hub' },
                { name: 'Corporate Hub', path: '/super-admin/corporate-hub' },
                { name: 'User Hub', path: '/super-admin/user-hub' },
                { name: 'Medical Centers', path: '/super-admin/medical-centers' },
                { name: 'Service Hub', path: '/super-admin/service-hub' },
            ]);
        } else if (isAdmin) {
            // Standard Admins have routes dynamically filtered by their JSON permissions
            let permissions: Record<string, boolean> = {};
            const storedPerms = localStorage.getItem('admin_permissions');
            if (storedPerms) {
                try {
                    permissions = JSON.parse(storedPerms);
                } catch (e) {
                    console.error('Error parsing admin permissions', e);
                }
            }

            const standardAdminLinks = [
                { name: 'Dashboard', path: '/admin/dashboard', permissionKey: 'viewDashboard' },
                { name: 'Insurance Hub', path: '/admin/insurance-hub', permissionKey: 'manageInsurance' },
                { name: 'Corporate Hub', path: '/admin/corporate-hub', permissionKey: 'manageCorporate' },
                { name: 'User Hub', path: '/admin/user-hub', permissionKey: 'manageUsers' },
                { name: 'Medical Centers', path: '/admin/medical-centers', permissionKey: 'clinicDashboard' },
                { name: 'Service Hub', path: '/admin/service-hub', permissionKey: 'manageServices' },
            ].filter(link => !link.permissionKey || permissions[link.permissionKey] === true);

            setVisibleLinks(standardAdminLinks);
        } else {
            setVisibleLinks([]);
        }
    }, [location.pathname]); // The dependency guarantees UI refreshes when switching tabs

    const handleLogout = () => {
        localStorage.removeItem('admin_auth');
        localStorage.removeItem('superadmin_auth');
        localStorage.removeItem('admin_token');
        localStorage.removeItem('admin_user');
        localStorage.removeItem('admin_permissions');
        navigate('/admin-login');
    };

    useEffect(() => {
        if (isMobileMenuOpen) {
            document.body.style.overflow = 'hidden';
        } else {
            document.body.style.overflow = 'unset';
        }
        return () => { document.body.style.overflow = 'unset'; }
    }, [isMobileMenuOpen]);

    useEffect(() => {
        setIsMobileMenuOpen(false);
        setIsProfileMenuOpen(false);
        window.scrollTo(0, 0);
    }, [location.pathname]);

    return (
        <>
            <header className="zc-appbar sticky top-0 z-30 flex w-full items-center justify-between px-4 py-3 lg:px-6 bg-surface/80 border-b border-gray-200/80 shrink-0 transition-all shadow-sm gap-4">

                <div className="flex items-center shrink-0">
                    <img
                        src="/logo-stright.png"
                        alt="Zoro Care Logo"
                        className="h-8 md:h-12 w-auto object-contain dark:rounded-md"
                    />
                </div>

                <div className="flex items-center justify-end gap-3 lg:gap-6 flex-1 min-w-0">
                    <div className="hidden lg:flex items-center flex-1 justify-end overflow-hidden">
                        <nav data-tour="nav-desktop" className="flex items-center gap-1 bg-surface/90 p-1.5 rounded-full border border-gray-100 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] max-w-full">
                            {visibleLinks.map((link) => {
                                // StartsWith guarantees nested routes keep the parent button active
                                const isActive = location.pathname.startsWith(link.path);
                                return (
                                    <Link
                                        key={link.name}
                                        to={link.path}
                                        className={`rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap transition-all duration-300 shrink-0 ${
                                            isActive
                                                ? 'bg-primary text-white shadow-md'
                                                : 'text-gray-500 hover:bg-gray-50 hover:text-brand'
                                        }`}
                                    >
                                        {link.name}
                                    </Link>
                                );
                            })}
                        </nav>
                    </div>

                    <div className="flex items-center gap-3 shrink-0">
                        <div className="hidden xl:flex items-center space-x-3">
                            <button className="flex items-center gap-2 rounded-full px-4 py-2 text-[13px] font-semibold text-gray-600 bg-surface shadow-sm border border-gray-100 transition-all hover:border-primary/30 hover:text-brand">
                                <MdSubscriptions className="w-4 h-4" />
                                Subscriptions
                            </button>
                        </div>

                        <button data-tour="notifications" type="button" aria-label="Notifications" className="relative flex h-10 w-10 items-center justify-center rounded-full bg-surface text-gray-500 shadow-sm border border-gray-100 transition-all hover:border-accent/30 hover:text-accent">
                            <span className="absolute top-2.5 right-2.5 h-1.5 w-1.5 rounded-full bg-accent ring-2 ring-surface"></span>
                            <FiBell className="w-5 h-5" />
                        </button>

                        <div className="relative hidden lg:block">
                            <button data-tour="account-menu"
                                type="button"
                                aria-label="Account menu"
                                aria-haspopup="menu"
                                aria-expanded={isProfileMenuOpen}
                                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                                className="flex h-10 w-10 items-center justify-center rounded-full bg-gradient-to-tr from-primary to-primary text-white shadow-sm transition-opacity hover:opacity-90 shrink-0 font-bold"
                            >
                                {adminName.charAt(0).toUpperCase()}
                            </button>

                            {/* Profile Dropdown */}
                            {isProfileMenuOpen && (
                                <>
                                    <div
                                        className="fixed inset-0 z-40"
                                        onClick={() => setIsProfileMenuOpen(false)}
                                    ></div>
                                    <div className="absolute right-0 mt-2 w-56 bg-surface rounded-2xl shadow-lg shadow-primary/10 border border-gray-100 py-2 z-50 animate-in fade-in slide-in-from-top-2 duration-200">
                                        <div className="px-4 py-3 border-b border-gray-50 mb-1">
                                            <p className="text-[14px] font-bold text-gray-900 truncate">{adminName}</p>
                                            <p className="text-[12px] font-medium text-gray-500 truncate">{adminEmail}</p>
                                        </div>
                                        <ThemeSelector variant="menu" className="border-b border-gray-100 mb-1" />
                                        <GuidedTourLauncher variant="menu" onActivate={() => setIsProfileMenuOpen(false)} />
                                        <button
                                            onClick={handleLogout}
                                            className="w-full text-left px-4 py-2.5 text-[13px] font-bold text-red-600 hover:bg-red-50 flex items-center gap-2 transition-colors"
                                        >
                                            <FiLogOut className="w-4 h-4" />
                                            Sign Out
                                        </button>
                                    </div>
                                </>
                            )}
                        </div>

                        {/* Explicit Desktop Logout Button */}
                        <button
                            onClick={handleLogout}
                            title="Logout"
                            aria-label="Logout"
                            className="hidden lg:flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500 shadow-sm border border-red-100 transition-all hover:bg-red-100 hover:text-red-600 shrink-0"
                        >
                            <FiLogOut className="w-5 h-5" />
                        </button>

                        <button data-tour="account-mobile" type="button" aria-label="Open account and menu" aria-haspopup="dialog" aria-expanded={isMobileMenuOpen}

                            className="lg:hidden zc-press flex h-10 w-10 items-center justify-center rounded-full bg-primary text-white font-bold shrink-0"

                            onClick={() => setIsMobileMenuOpen(true)}

                        >

                            {adminName.charAt(0).toUpperCase()}

                        </button>
                    </div>
                </div>
            </header>

            <MobileAppNav
                links={visibleLinks}
                primaryPaths={['/admin/dashboard', '/admin/user-hub', '/admin/insurance-hub', '/admin/service-hub', '/super-admin/dashboard', '/super-admin/user-hub', '/super-admin/corporate-hub', '/super-admin/service-hub']}
                open={isMobileMenuOpen}
                onOpenChange={setIsMobileMenuOpen}
                accountName={adminName}
                accountDetail={adminEmail}
                onLogout={handleLogout}
                extraActions={
                    <button type="button" className="flex min-h-12 w-full items-center gap-3 rounded-xl border border-line bg-surface px-4 text-[14px] font-semibold text-fg hover:bg-surface-2 transition-colors">
                        <MdSubscriptions className="w-5 h-5 text-fg-muted" />
                        Subscriptions
                    </button>
                }
            />
        </>
    );
};

export default AdminNavbar;