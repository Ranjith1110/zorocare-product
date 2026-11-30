import type { ReactNode } from 'react';
import { Link, Navigate, useLocation } from 'react-router-dom';
import { canOpen, portalHome, portals } from '../constants/portals';
import { useAuth } from '../hooks/useAuth';
import PortalLayout from '../layouts/PortalLayout';
import type { AccountRole } from '../types/auth';

function AccessMessage({ children }: { children: ReactNode }) {
    return <main className="app-scope gate-surface">
        <div role="status">{children}</div>
    </main>;
}

export function DashboardRedirect() {
    const { session, checking, sessionError, refresh, logout } = useAuth();
    if (checking) return <AccessMessage>Verifying session…</AccessMessage>;
    if (sessionError) return <AccessMessage>{sessionError} <button onClick={refresh}>Retry</button>{' '}
        <button onClick={logout}>Sign out</button></AccessMessage>;
    if (!session) return <Navigate to="/login" replace />;
    return <Navigate to={portalHome(session.accountRole, session.user.permissions)} replace />;
}

export function ProtectedRoute({ role, children }: { role: AccountRole; children: ReactNode }) {
    const { session, checking, sessionError, refresh, logout } = useAuth();
    const { pathname } = useLocation();
    const portal = portals[role];

    if (checking) return <AccessMessage>Verifying session…</AccessMessage>;
    if (sessionError) return <AccessMessage>{sessionError} <button onClick={refresh}>Retry</button>{' '}
        <button onClick={logout}>Sign out</button></AccessMessage>;
    if (!session) return <Navigate to={portal.login} replace />;
    if (session.accountRole !== role) return <Navigate to="/dashboard" replace />;

    const childPath = pathname.slice(portal.base.length).replace(/^\/|\/$/g, '').toLowerCase();
    const link = portal.links.find(route => route.path === childPath);
    if (!childPath || !link || !canOpen(link, session.user.permissions)) {
        const home = portalHome(role, session.user.permissions);
        if (home !== portal.base && home !== pathname) return <Navigate to={home} replace />;
        return <AccessMessage>No portal modules are available for your account.{' '}
            <button className="font-semibold text-app-link" onClick={logout}>Sign out</button>
        </AccessMessage>;
    }
    if (link.available === false) {
        return <PortalLayout role={role}><div className="unavailable-module" role="status">This module is currently unavailable.{' '}
            <Link className="font-semibold text-app-link" to={portalHome(role, session.user.permissions)}>Return to your portal</Link>
        </div></PortalLayout>;
    }
    return children;
}
