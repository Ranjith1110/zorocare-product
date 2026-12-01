import { useEffect, useId, useRef } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { Activity, Bell, BriefcaseBusiness, CalendarDays, ChevronDown, ClipboardList, Grid2X2, HeartPulse, House, LogOut, ShieldCheck, SunMoon, UserRound, Users, WalletCards, Watch, X } from 'lucide-react';
import { memberCatalogue } from '../../constants/memberCatalogue';
import { canOpen, portalHome, portals } from '../../constants/portals';
import { useAuth } from '../../hooks/useAuth';
import { usePortalMenu } from '../../hooks/usePortalMenu';
import type { AccountRole } from '../../types/auth';
import SurfaceDialog from './SurfaceDialog';
import ThemeToggle from './ThemeToggle';

const icons = {
    dashboard: House, administration: ShieldCheck, 'insurance-hub': ShieldCheck, 'corporate-hub': BriefcaseBusiness,
    'corporate-management': BriefcaseBusiness, 'user-hub': Users, 'user-management': Users, 'medical-centers': HeartPulse,
    'service-hub': Grid2X2, 'sponsored-services': HeartPulse, healthcheckups: ClipboardList, 'other-services': Grid2X2,
    'wellness-services': Activity, 'care-programs': HeartPulse, dental: HeartPulse, history: Activity,
    dependents: Users, 'smart-ring': Watch, subscription: WalletCards, benefits: ShieldCheck, health: HeartPulse, bookings: CalendarDays,
};

const shortcuts: Record<AccountRole, readonly { path: string; label: string }[]> = {
    superadmin: [{ path: 'administration', label: 'Admin' }, { path: 'user-hub', label: 'Users' }],
    admin: [{ path: 'user-hub', label: 'Users' }, { path: 'service-hub', label: 'Services' }],
    insurance: [{ path: 'corporate-management', label: 'Corporates' }, { path: 'history', label: 'History' }],
    corporate: [{ path: 'sponsored-services', label: 'Services' }, { path: 'history', label: 'History' }],
    user: [{ path: 'bookings', label: 'Bookings' }, { path: 'health', label: 'Reports' }],
};

export default function PortalNavigation({ role }: { role: AccountRole }) {
    const { pathname } = useLocation();
    const { session, logout } = useAuth();
    const { isMobileMenuOpen, setIsMobileMenuOpen } = usePortalMenu(pathname);
    const popoverId = useId();
    const moreId = useId();
    const themeId = useId();
    const more = useRef<HTMLDivElement>(null);
    const profile = useRef<HTMLDivElement>(null);
    const appearance = useRef<HTMLDivElement>(null);
    const portal = portals[role];
    const user = session?.user;
    const allowed = portal.links.filter(link => canOpen(link, user?.permissions));
    const desktop = allowed.filter(link => link.navigation !== false);
    const home = portalHome(role, user?.permissions);
    const current = allowed.find(link => pathname.toLowerCase().replace(/\/$/, '') === portal.base + '/' + link.path);

    useEffect(() => {
        more.current?.hidePopover();
        profile.current?.hidePopover();
        appearance.current?.hidePopover();
    }, [pathname]);

    const moduleLink = (item: typeof allowed[number]) => {
        const Icon = icons[item.path as keyof typeof icons] ?? memberCatalogue.find(service => service.slug === item.path)?.icon ?? Grid2X2;
        return <NavLink end key={item.path} to={portal.base + '/' + item.path} onClick={() => {
            setIsMobileMenuOpen(false);
            more.current?.hidePopover();
        }}>
            <Icon size={16} aria-hidden="true" />
            <span>{item.name}{item.available === false && <small>Unavailable</small>}</span>
        </NavLink>;
    };

    return (
        <>
            <a className="workspace-skip" href="#workspace-content">Skip to content</a>
            <header className="workspace-header">
                <div className="workspace-header-row">
                    <Link className="workspace-logo" to={home} aria-label="ZoroCare portal home">
                        <img src="/logo-stright.png" alt="" />
                    </Link>
                    {(role === 'corporate' || role === 'insurance') && user?.logo_url &&
                        <img className="workspace-partner" src={user.logo_url} alt={user.name} />}
                    <span className="workspace-mobile-title">{current?.name ?? portal.label}</span>
                    <nav className="workspace-desktop-nav" aria-label="Portal navigation">
                        {desktop.map((item, index) => (
                            <NavLink className="workspace-nav-link" data-nav-index={index} end key={item.path} to={portal.base + '/' + item.path}>
                                {item.name}
                            </NavLink>
                        ))}
                        {desktop.length > 0 && <div className="workspace-more" data-count={desktop.length}>
                            <button type="button" className="workspace-icon-label" popoverTarget={moreId}
                                data-current={current ? desktop.indexOf(current) : -1}>
                                More <ChevronDown size={14} aria-hidden="true" />
                            </button>
                            <div className="workspace-popover workspace-more-panel" id={moreId} popover="auto" ref={more}>
                                <nav aria-label="More portal modules">{desktop.map((item, index) =>
                                    <div data-nav-index={index} key={item.path}>{moduleLink(item)}</div>,
                                )}</nav>
                            </div>
                        </div>}
                    </nav>
                    <div className="workspace-global">
                        <button type="button" className="workspace-icon" aria-label="Notifications unavailable"
                            title="Notifications are unavailable" disabled><Bell size={17} aria-hidden="true" /></button>
                        <button type="button" className="workspace-icon workspace-theme-button" popoverTarget={themeId}
                            aria-label="Appearance" title="Appearance"><SunMoon size={17} aria-hidden="true" /></button>
                        <div className="workspace-popover workspace-theme-panel" id={themeId} popover="auto" ref={appearance}>
                            <ThemeToggle />
                        </div>
                        <button type="button" className="workspace-profile" popoverTarget={popoverId} aria-label="Profile and appearance">
                            <span className="workspace-avatar" aria-hidden="true">{user?.name?.charAt(0).toUpperCase() || 'Z'}</span>
                            <span className="workspace-profile-name">{user?.name || portal.label}</span>
                            <ChevronDown size={14} aria-hidden="true" />
                        </button>
                        <div className="workspace-popover workspace-profile-panel" id={popoverId} popover="auto" ref={profile}>
                            <div className="workspace-profile-details">
                                <strong>{user?.name || portal.label}</strong>
                                <span>{user?.email}</span>
                                {role === 'user' && user?.organization && <span>{user.organization}</span>}
                            </div>
                            <div className="workspace-appearance workspace-profile-appearance"><span>Appearance</span><ThemeToggle /></div>
                            {role !== 'user' && <button type="button" className="workspace-popover-action" disabled>
                                <WalletCards size={16} aria-hidden="true" /> Subscriptions unavailable
                            </button>}
                            <button type="button" className="workspace-popover-action" onClick={logout}>
                                <LogOut size={16} aria-hidden="true" /> Sign out
                            </button>
                        </div>
                    </div>
                </div>
            </header>
            <nav className="workspace-bottom" aria-label="Mobile portal navigation">
                {home !== portal.base && <NavLink end to={home}><House aria-hidden="true" /><span>Home</span></NavLink>}
                <button type="button" aria-haspopup="dialog" aria-expanded={isMobileMenuOpen} onClick={() => setIsMobileMenuOpen(true)}>
                    <Grid2X2 aria-hidden="true" /><span>Modules</span>
                </button>
                {shortcuts[role].filter(item => allowed.some(link => link.path === item.path && link.available !== false))
                    .filter(item => portal.base + '/' + item.path !== home)
                    .map(item => {
                        const Icon = icons[item.path as keyof typeof icons] ?? memberCatalogue.find(service => service.slug === item.path)?.icon ?? Grid2X2;
                        return <NavLink end key={item.path} to={portal.base + '/' + item.path}>
                            <Icon aria-hidden="true" /><span>{item.label}</span>
                        </NavLink>;
                    })}
                <button type="button" popoverTarget={popoverId}><UserRound aria-hidden="true" /><span>Profile</span></button>
            </nav>
            {isMobileMenuOpen && <SurfaceDialog name="Portal modules" className="workspace-sheet" onDismiss={() => setIsMobileMenuOpen(false)}>
                <section>
                    <div className="workspace-sheet-heading">
                        <h2>Modules</h2>
                        <button type="button" className="workspace-icon" aria-label="Close modules" onClick={() => setIsMobileMenuOpen(false)}>
                            <X size={20} aria-hidden="true" />
                        </button>
                    </div>
                    <nav className="workspace-module-grid" aria-label="All permitted modules">{allowed.filter(item => item.launcher !== false).map(moduleLink)}</nav>
                </section>
            </SurfaceDialog>}
        </>
    );
}
