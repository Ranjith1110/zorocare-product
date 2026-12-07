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
    permissionKeys?: string[]; // Array to allow matching if ANY of the sub-permissions are true
}

const InsuranceNavbar: FC = () => {
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);
    
    const [insuranceName, setInsuranceName] = useState('Insurance Admin');
    const [insuranceEmail, setInsuranceEmail] = useState('admin@zorocare.com');
    const [insuranceLogo, setInsuranceLogo] = useState<string | null>(null);
    const [visibleLinks, setVisibleLinks] = useState<NavLink[]>([]);
    useRegisterTourNav(visibleLinks.map((link) => link.path));

    const location = useLocation();
    const navigate = useNavigate();

    // The Master list of all possible Insurance routes mapping directly to SuperAdmin permission keys
    const allNavLinks: NavLink[] = [
        { name: 'Dashboard', path: '/insurance/dashboard', permissionKeys: ['viewDashboard'] },
        { name: 'Corporate Management', path: '/insurance/corporate-management', permissionKeys: ['createCorporate', 'listCorporates'] },
        { name: 'User Management', path: '/insurance/user-management', permissionKeys: ['uploadUser', 'allUsers'] },
        { name: 'Sponsored Services', path: '/insurance/sponsored-services', permissionKeys: ['sponsoredServices'] },
        { name: 'Healthcheckups', path: '/insurance/healthcheckups', permissionKeys: ['healthcheckups'] },
        // Combining Wellness and Care Programs into one overarching tab for cleaner UI as requested
        { name: 'Other Services', path: '/insurance/other-services', permissionKeys: ['wellnessServices', 'carePrograms'] },
        { name: 'History', path: '/insurance/history' }, // History is always visible
    ];

    useEffect(() => {
        const isAuth = localStorage.getItem('insurance_auth') === 'true';

        if (isAuth) {
            // 1. Resolve Profile Data
            const storedUser = localStorage.getItem('insurance_user');
            if (storedUser) {
                try {
                    const parsedUser = JSON.parse(storedUser);
                    setInsuranceName(parsedUser.name || 'Insurance Admin');
                    setInsuranceEmail(parsedUser.email || 'admin@zorocare.com');
                    if (parsedUser.logo_url && parsedUser.logo_url.trim() !== '') {
                        setInsuranceLogo(parsedUser.logo_url);
                    }
                } catch (e) {
                    console.error('Error parsing insurance user data', e);
                }
            }

            // 2. Resolve Dynamic Permissions
            let permissions: Record<string, boolean> = {};
            const storedPerms = localStorage.getItem('insurance_permissions');
            if (storedPerms) {
                try {
                    permissions = JSON.parse(storedPerms);
                } catch (e) {
                    console.error('Error parsing insurance permissions', e);
                }
            }

            // 3. Filter Navigation Links
            const filteredLinks = allNavLinks.filter(link => {
                if (!link.permissionKeys || link.permissionKeys.length === 0) return true; // Show if no restrictions
                
                // If the link has multiple required keys (like User Management needing either Upload or List), 
                // show the tab if ANY of the sub-permissions are true. The actual page will handle inner restrictions.
                return link.permissionKeys.some(key => permissions[key] === true);
            });

            setVisibleLinks(filteredLinks);
        } else {
            setVisibleLinks([]);
        }
    }, [location.pathname]);

    const handleLogout = () => {
        // Clear all session tokens
        localStorage.removeItem('insurance_auth');
        localStorage.removeItem('insurance_token');
        localStorage.removeItem('insurance_user');
        localStorage.removeItem('insurance_permissions');
        navigate('/login');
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

                {/* Co-Branded Logo Section */}
                <div className="flex items-center shrink-0 gap-3 md:gap-4">
                    {/* Primary Zoro Care Logo */}
                    <img
                        src="/logo-stright.png"
                        alt="Zoro Care Logo"
                        className="h-8 md:h-12 w-auto object-contain dark:rounded-md"
                    />
                    
                    {/* Vertical Divider */}
                    <div className="h-6 md:h-8 w-[1px] bg-gray-300 rounded-full"></div>
                    
                    {/* Dynamic Insurance Logo fetched from DB */}
                    {insuranceLogo ? (
                        <img
                            src={insuranceLogo}
                            alt="Insurance Partner Logo"
                            className="h-8 md:h-12 w-auto object-contain rounded-md"
                        />
                    ) : (
                        <div className="h-8 md:h-10 w-8 md:w-10 rounded-full bg-purple-100 flex items-center justify-center text-brand font-black text-xl">
                            {insuranceName.charAt(0).toUpperCase()}
                        </div>
                    )}
                </div>

                <div className="flex items-center justify-end gap-3 lg:gap-6 flex-1 min-w-0">
                    <div className="hidden xl:flex items-center flex-1 justify-end overflow-hidden">
                        <nav data-tour="nav-desktop" className="flex items-center gap-1 bg-surface/90 p-1.5 rounded-full border border-gray-100 shadow-[0_2px_10px_-4px_rgba(0,0,0,0.05)] overflow-x-auto scroll-smooth [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none] max-w-full">
                            {visibleLinks.map((link) => {
                                const isActive = location.pathname.startsWith(link.path);
                                return (
                                    <Link
                                        key={link.name}
                                        to={link.path}
                                        className={`rounded-full px-4 py-2 text-[13px] font-semibold whitespace-nowrap transition-all duration-300 shrink-0 ${isActive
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
                                {insuranceName.charAt(0).toUpperCase()}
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
                                            <p className="text-[14px] font-bold text-gray-900 truncate">{insuranceName}</p>
                                            <p className="text-[12px] font-medium text-gray-500 truncate">{insuranceEmail}</p>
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

                            {insuranceName.charAt(0).toUpperCase()}

                        </button>
                    </div>
                </div>
            </header>

            <MobileAppNav
                links={visibleLinks}
                primaryPaths={['/insurance/dashboard', '/insurance/corporate-management', '/insurance/user-management', '/insurance/sponsored-services']}
                open={isMobileMenuOpen}
                onOpenChange={setIsMobileMenuOpen}
                accountName={insuranceName}
                accountDetail={insuranceEmail}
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

export default InsuranceNavbar;