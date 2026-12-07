import type { FC, ReactNode } from 'react';
import { FiCheck, FiCheckCircle, FiMinus, FiRefreshCw, FiX } from 'react-icons/fi';
import Button from '../Button';
import type { ResolvedTour, TourStatus } from './tourTypes';

/**
 * Welcome, tour picker and completion dialogs. They use the app's existing modal overlay classes,
 * so focus handling, Tab trapping, Escape (via `data-zc-close`) and scroll lock come from ModalA11y.
 */
const Dialog: FC<{ labelId: string; onClose: () => void; children: ReactNode; wide?: boolean }> = ({ labelId, onClose, children, wide }) => (
    <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={labelId}
        className="zc-modal-overlay z-[60] animate-in fade-in duration-200"
        onClick={(e) => {
            if (e.target === e.currentTarget) onClose();
        }}
    >
        <div className={`relative w-full ${wide ? 'max-w-lg' : 'max-w-md'} overflow-y-auto rounded-2xl border border-line bg-surface p-5 text-fg shadow-xl sm:p-6`}>
            <button
                type="button"
                data-zc-close
                aria-label="Close"
                onClick={onClose}
                className="absolute right-3 top-3 flex h-10 w-10 items-center justify-center rounded-full text-fg-muted hover:bg-surface-2 hover:text-fg"
            >
                <FiX className="h-5 w-5" aria-hidden="true" />
            </button>
            {children}
        </div>
    </div>
);

interface WelcomeProps {
    name: string;
    roleLabel: string;
    onStart: () => void;
    onSkip: () => void;
}

export const WelcomeDialog: FC<WelcomeProps> = ({ name, roleLabel, onStart, onSkip }) => (
    <Dialog labelId="zc-tour-welcome" onClose={onSkip}>
        <img src="/logo-stright.png" alt="ZoroCare" className="h-10 w-auto object-contain dark:rounded-md" />
        <p className="mt-4 text-[11px] font-semibold uppercase tracking-wide text-brand">{roleLabel} workspace</p>
        <h2 id="zc-tour-welcome" className="mt-1 pr-8 font-heading text-[22px] font-bold leading-tight">
            Welcome to ZoroCare, {name}!
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">
            Let's take a quick tour of your workspace to help you understand your dashboard, navigate important modules, and get started with
            ZoroCare.
        </p>
        <p className="mt-2 text-[12px] leading-relaxed text-fg-subtle">
            The tour only explains what you see; it never changes any data. You can reopen it any time from your account menu.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="neutral" onClick={onSkip} className="max-sm:!min-h-11">
                Skip for Now
            </Button>
            <Button variant="primary" onClick={onStart} className="max-sm:!min-h-11">
                Start Guided Tour
            </Button>
        </div>
    </Dialog>
);

const StatusMark: FC<{ status: TourStatus }> = ({ status }) =>
    status === 'completed' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-brand-soft px-2 py-0.5 text-[11px] font-semibold text-brand">
            <FiCheck className="h-3 w-3" aria-hidden="true" /> Completed
        </span>
    ) : status === 'skipped' ? (
        <span className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-semibold text-fg-muted">
            <FiMinus className="h-3 w-3" aria-hidden="true" /> Skipped
        </span>
    ) : null;

interface LauncherProps {
    tours: ResolvedTour[];
    currentPath: string;
    statusOf: (tourId: string, version: number) => TourStatus;
    onPick: (tourId: string) => void;
    onClose: () => void;
}

export const LauncherDialog: FC<LauncherProps> = ({ tours, currentPath, statusOf, onPick, onClose }) => {
    const overview = tours.filter((t) => t.config.level === 'overview');
    const services = tours.filter((t) => t.config.group === 'service');
    const modules = tours.filter((t) => t.config.level === 'module' && t.config.group !== 'service');
    const here = modules.filter((t) => t.config.route && currentPath.startsWith(t.config.route));
    const rest = modules.filter((t) => !here.includes(t));

    const row = (t: ResolvedTour, tag?: string) => {
        const status = statusOf(t.config.id, t.config.version);
        return (
            <li key={t.config.id}>
                <button
                    type="button"
                    onClick={() => onPick(t.config.id)}
                    className="zc-press flex w-full items-center gap-3 rounded-xl border border-line bg-surface px-3.5 py-3 text-left hover:bg-surface-2 max-sm:min-h-14"
                >
                    <span className="min-w-0 flex-1">
                        <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                            <span className="text-[14px] font-semibold text-fg">{t.config.title}</span>
                            {tag && <span className="rounded-full bg-accent-soft px-2 py-0.5 text-[11px] font-semibold text-accent">{tag}</span>}
                            <StatusMark status={status} />
                        </span>
                        <span className="mt-0.5 block text-[12px] leading-snug text-fg-muted">{t.config.summary}</span>
                        <span className="mt-0.5 block text-[11px] text-fg-subtle">{t.steps.length} steps</span>
                    </span>
                    {status === 'completed' && (
                        <span className="flex shrink-0 items-center gap-1 text-[12px] font-semibold text-brand">
                            <FiRefreshCw className="h-3.5 w-3.5" aria-hidden="true" /> Restart
                        </span>
                    )}
                </button>
            </li>
        );
    };

    const group = (label: string, items: ReactNode[]) =>
        items.length > 0 && (
            <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-fg-subtle">{label}</p>
                <ul className="m-0 list-none space-y-2 p-0">{items}</ul>
            </div>
        );

    return (
        <Dialog labelId="zc-tour-launcher" onClose={onClose} wide>
            <h2 id="zc-tour-launcher" className="pr-8 font-heading text-[18px] font-bold">
                Guided Tours
            </h2>
            <p className="mt-1 text-[13px] text-fg-muted">Pick a tour. Only the modules you can open are listed.</p>
            <div className="mt-4 space-y-4">
                {group('Overview', overview.map((t) => row(t)))}
                {group('On this page', here.map((t) => row(t, 'This page')))}
                {group('Module tours', rest.map((t) => row(t)))}
                {group('Service tours', services.map((t) => row(t)))}
            </div>
        </Dialog>
    );
};

interface CompleteProps {
    title: string;
    canExplore: boolean;
    onDone: () => void;
    onExplore: () => void;
}

export const CompleteDialog: FC<CompleteProps> = ({ title, canExplore, onDone, onExplore }) => (
    <Dialog labelId="zc-tour-complete" onClose={onDone}>
        <div className="flex h-12 w-12 items-center justify-center rounded-full bg-brand-soft text-brand">
            <FiCheckCircle className="h-6 w-6" aria-hidden="true" />
        </div>
        <h2 id="zc-tour-complete" className="mt-3 pr-8 font-heading text-[20px] font-bold leading-tight">
            You're Ready to Get Started!
        </h2>
        <p className="mt-2 text-[14px] leading-relaxed text-fg-muted">
            You've completed the ZoroCare {title}. You can revisit this tour or explore individual module tours anytime from your account menu.
        </p>
        <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            {canExplore && (
                <Button variant="neutral" onClick={onExplore} className="max-sm:!min-h-11">
                    Explore Other Tours
                </Button>
            )}
            <Button variant="primary" onClick={onDone} className="max-sm:!min-h-11">
                Done
            </Button>
        </div>
    </Dialog>
);
