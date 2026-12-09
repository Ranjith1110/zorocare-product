import type { FC, ReactNode } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { IconType } from 'react-icons';
import {
    FiActivity,
    FiClipboard,
    FiBriefcase,
    FiClock,
    FiCreditCard,
    FiGift,
    FiGrid,
    FiHeart,
    FiHome,
    FiLayers,
    FiLogOut,
    FiMoreHorizontal,
    FiShield,
    FiSmile,
    FiSun,
    FiUserPlus,
    FiUsers,
    FiX,
} from 'react-icons/fi';
import { HiOutlineBuildingOffice2 } from 'react-icons/hi2';
import { MdOutlineLocalHospital, MdOutlineWatch } from 'react-icons/md';
import ThemeSelector from './ThemeSelector';
import GuidedTourLauncher from './guided-tour/GuidedTourLauncher';

/**
 * Phone / tablet application shell for the authenticated portals (below the `lg` breakpoint):
 * a bottom navigation bar with up to four destinations plus "More", and a "More" bottom sheet
 * holding the remaining destinations, account details, theme selection and sign out.
 *
 * It receives the navbar's already permission-filtered links, so routes and permission
 * logic stay in the existing navbar components. Presentation only.
 */

export interface AppNavLink {
    name: string;
    path: string;
}

interface Meta {
    icon: IconType;
    short: string;
}

// Keyed by the last route segment, so the same destination looks the same in every portal.
const META: Record<string, Meta> = {
    consultations: { icon: FiActivity, short: 'Visits' },
    prescriptions: { icon: FiClipboard, short: 'Rx' },
    profile: { icon: FiUserPlus, short: 'Profile' },
    dashboard: { icon: FiHome, short: 'Home' },
    administration: { icon: FiShield, short: 'Admins' },
    'insurance-hub': { icon: FiBriefcase, short: 'Insurance' },
    'corporate-hub': { icon: HiOutlineBuildingOffice2, short: 'Corporate' },
    'corporate-management': { icon: HiOutlineBuildingOffice2, short: 'Corporates' },
    'user-hub': { icon: FiUsers, short: 'Users' },
    'user-management': { icon: FiUsers, short: 'Users' },
    'medical-centers': { icon: MdOutlineLocalHospital, short: 'Clinics' },
    'service-hub': { icon: FiLayers, short: 'Services' },
    'sponsored-services': { icon: FiGift, short: 'Services' },
    healthcheckups: { icon: FiActivity, short: 'Checkups' },
    'other-services': { icon: FiGrid, short: 'Other' },
    'wellness-services': { icon: FiSun, short: 'Wellness' },
    'care-programs': { icon: FiHeart, short: 'Care' },
    dental: { icon: FiSmile, short: 'Dental' },
    history: { icon: FiClock, short: 'History' },
    dependents: { icon: FiUserPlus, short: 'Family' },
    'smart-ring': { icon: MdOutlineWatch, short: 'Ring' },
    services: { icon: FiGift, short: 'Benefits' },
    subscription: { icon: FiCreditCard, short: 'Plan' },
};

const metaFor = (link: AppNavLink): Meta => {
    const key = link.path.split('/').filter(Boolean).pop() || '';
    return META[key] || { icon: FiGrid, short: link.name };
};

interface MobileAppNavProps {
    /** Permission-filtered links from the navbar (same list the desktop navbar renders). */
    links: AppNavLink[];
    /** Preferred bottom-bar destinations, in order. Missing ones are filled from `links`. */
    primaryPaths: string[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    accountName: string;
    accountDetail?: string;
    avatar?: ReactNode;
    onLogout: () => void;
    /** Existing extra account actions (e.g. the Subscriptions button) shown in the sheet. */
    extraActions?: ReactNode;
}

const MobileAppNav: FC<MobileAppNavProps> = ({
    links,
    primaryPaths,
    open,
    onOpenChange,
    accountName,
    accountDetail,
    avatar,
    onLogout,
    extraActions,
}) => {
    const { pathname } = useLocation();
    // Same rule the navbars use for their active link.
    const isActive = (path: string) => pathname.startsWith(path);

    const preferred = primaryPaths
        .map((p) => links.find((l) => l.path === p))
        .filter((l): l is AppNavLink => Boolean(l));
    const primary = [...preferred, ...links.filter((l) => !preferred.includes(l))].slice(0, 4);
    const rest = links.filter((l) => !primary.includes(l));
    const moreActive = rest.some((l) => isActive(l.path));

    if (!links.length) return null;

    const close = () => onOpenChange(false);

    return (
        <>
            <nav data-tour="nav-bottom"
                aria-label="Primary"
                className="zc-bottom-nav fixed inset-x-0 bottom-0 z-30 border-t border-line bg-surface lg:hidden"
            >
                <ul className="mx-auto grid max-w-2xl" style={{ gridTemplateColumns: `repeat(${primary.length + 1}, minmax(0, 1fr))` }}>
                    {primary.map((link) => {
                        const { icon: Icon, short } = metaFor(link);
                        const active = isActive(link.path);
                        return (
                            <li key={link.path} className="min-w-0">
                                <Link
                                    to={link.path}
                                    aria-current={active ? 'page' : undefined}
                                    aria-label={link.name}
                                    className={`zc-press group flex min-h-14 flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[11px] font-semibold sm:flex-row sm:gap-2 sm:text-[12px] ${
                                        active ? 'text-brand' : 'text-fg-subtle hover:text-fg'
                                    }`}
                                >
                                    <span
                                        className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors sm:w-9 ${
                                            active ? 'bg-brand-soft' : ''
                                        }`}
                                    >
                                        <Icon className="h-5 w-5" aria-hidden="true" />
                                    </span>
                                    <span className="max-w-full truncate">{short}</span>
                                </Link>
                            </li>
                        );
                    })}
                    <li className="min-w-0">
                        <button data-tour="nav-more"
                            type="button"
                            aria-haspopup="dialog"
                            aria-expanded={open}
                            onClick={() => onOpenChange(true)}
                            className={`zc-press flex min-h-14 w-full flex-col items-center justify-center gap-0.5 px-1 pt-1.5 pb-1 text-[11px] font-semibold sm:flex-row sm:gap-2 sm:text-[12px] ${
                                moreActive || open ? 'text-brand' : 'text-fg-subtle hover:text-fg'
                            }`}
                        >
                            <span
                                className={`flex h-7 w-12 items-center justify-center rounded-full transition-colors sm:w-9 ${
                                    moreActive ? 'bg-brand-soft' : ''
                                }`}
                            >
                                <FiMoreHorizontal className="h-5 w-5" aria-hidden="true" />
                            </span>
                            <span>More</span>
                        </button>
                    </li>
                </ul>
            </nav>

            {open && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-labelledby="zc-more-title"
                    className="zc-modal-overlay zc-sheet-overlay z-50 lg:hidden"
                    onClick={(e) => {
                        if (e.target === e.currentTarget) close();
                    }}
                >
                    <div className="zc-sheet flex w-full max-w-lg flex-col bg-surface text-fg">
                        <div className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-line-strong" aria-hidden="true" />
                        <div className="flex items-center justify-between px-4 pt-2 pb-1">
                            <h2 id="zc-more-title" className="text-[16px] font-bold">
                                Menu
                            </h2>
                            <button data-tour="more-close"
                                type="button"
                                data-zc-close
                                aria-label="Close menu"
                                onClick={close}
                                className="zc-press flex h-11 w-11 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2"
                            >
                                <FiX className="h-5 w-5" />
                            </button>
                        </div>

                        <div className="space-y-4 px-4 pb-2">
                            <div className="flex items-center gap-3 rounded-xl border border-line bg-surface-2 p-3">
                                <div className="flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-full bg-primary text-[16px] font-bold text-white">
                                    {avatar ?? (accountName ? accountName.charAt(0).toUpperCase() : 'U')}
                                </div>
                                <div className="min-w-0">
                                    <p className="truncate text-[14px] font-bold text-fg">{accountName}</p>
                                    {accountDetail && <p className="truncate text-[12px] text-fg-muted">{accountDetail}</p>}
                                </div>
                            </div>

                            {rest.length > 0 && (
                                <div>
                                    <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">More destinations</p>
                                    <ul className="grid grid-cols-3 gap-2 sm:grid-cols-4">
                                        {rest.map((link) => {
                                            const { icon: Icon } = metaFor(link);
                                            const active = isActive(link.path);
                                            return (
                                                <li key={link.path}>
                                                    <Link
                                                        to={link.path}
                                                        onClick={close}
                                                        aria-current={active ? 'page' : undefined}
                                                        className={`zc-press flex min-h-[76px] flex-col items-center justify-center gap-1.5 rounded-xl border px-2 py-2.5 text-center text-[12px] font-semibold leading-tight ${
                                                            active
                                                                ? 'border-brand/40 bg-brand-soft text-brand'
                                                                : 'border-line bg-surface text-fg hover:bg-surface-2'
                                                        }`}
                                                    >
                                                        <Icon className={`h-5 w-5 ${active ? '' : 'text-fg-muted'}`} aria-hidden="true" />
                                                        <span>{link.name}</span>
                                                    </Link>
                                                </li>
                                            );
                                        })}
                                    </ul>
                                </div>
                            )}

                            {extraActions}

                            <GuidedTourLauncher variant="sheet" onActivate={close} />

                            <ThemeSelector variant="panel" />

                            <button
                                type="button"
                                onClick={() => {
                                    close();
                                    onLogout();
                                }}
                                className="zc-press flex min-h-12 w-full items-center justify-center gap-2 rounded-xl border border-line text-[14px] font-bold text-danger hover:bg-surface-2"
                            >
                                <FiLogOut className="h-5 w-5" aria-hidden="true" />
                                Sign out
                            </button>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};

export default MobileAppNav;
