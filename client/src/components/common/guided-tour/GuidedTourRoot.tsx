import { useMemo } from 'react';
import type { FC } from 'react';
import { createPortal } from 'react-dom';
import { useLocation } from 'react-router-dom';
import { CompleteDialog, LauncherDialog, WelcomeDialog } from './GuidedTourDialogs';
import GuidedTourOverlay from './GuidedTourOverlay';
import type { TourExit } from './GuidedTourOverlay';
import type { TourUi } from './tourContext';
import { availableTours, overviewId } from './tourConfig';
import { getIdentity, getPermissions, ROLE_META } from './tourStorage';
import type { PortalRole, TourStatus } from './tourTypes';

interface Props {
    ui: TourUi;
    role: PortalRole;
    navPaths: string[];
    statusOf: (tourId: string, version: number) => TourStatus;
    onStart: (tourId: string) => void;
    onOpenLauncher: () => void;
    onClose: () => void;
    onFinishTour: (tourId: string, version: number, status: 'completed' | 'skipped') => void;
}

/** Lazily loaded: picks which tour surface to show and wires it to the provider's callbacks. */
const GuidedTourRoot: FC<Props> = ({ ui, role, navPaths, statusOf, onStart, onOpenLauncher, onClose, onFinishTour }) => {
    const { pathname } = useLocation();
    const tours = useMemo(() => availableTours(role, navPaths, getPermissions(role)), [role, navPaths]);

    if (ui.kind === 'welcome') {
        return createPortal(
            <WelcomeDialog
                name={getIdentity(role).name}
                roleLabel={ROLE_META[role].label}
                onStart={() => onStart(overviewId(role))}
                onSkip={onClose}
            />,
            document.body
        );
    }

    if (ui.kind === 'launcher') {
        return createPortal(<LauncherDialog tours={tours} currentPath={pathname} statusOf={statusOf} onPick={onStart} onClose={onClose} />, document.body);
    }

    const picked = ui.kind === 'tour' || ui.kind === 'complete' ? tours.find((t) => t.config.id === ui.tourId) : undefined;

    if (ui.kind === 'tour') {
        if (!picked) return null;
        const handleExit = (status: TourExit) => {
            if (status === 'cancelled') onClose();
            else onFinishTour(picked.config.id, picked.config.version, status);
        };
        return <GuidedTourOverlay key={picked.config.id} tour={picked} onExit={handleExit} />;
    }

    if (ui.kind === 'complete') {
        return createPortal(
            <CompleteDialog
                title={picked?.config.title ?? 'Guided Tour'}
                canExplore={tours.length > 1}
                onDone={onClose}
                onExplore={onOpenLauncher}
            />,
            document.body
        );
    }

    return null;
};

export default GuidedTourRoot;
