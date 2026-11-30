import type { ReactNode } from 'react';
import { ArrowUpRight, CircleAlert } from 'lucide-react';
import { Link } from 'react-router-dom';
import { canOpen, portals } from '../../../constants/portals';
import { useAuth } from '../../../hooks/useAuth';
import Button from '../Button';

export function DashboardHeader({ label, title, description }: { label: string; title: string; description: string }) {
    return <header className="dash-heading">
        <p className="dash-kicker">{label}</p>
        <h1>{title}</h1>
        <p className="dash-description">{description}</p>
    </header>;
}

export function DashboardPanel({ title, description, children }: { title: string; description?: string; children: ReactNode }) {
    return <section className="dash-panel">
        <h2>{title}</h2>
        {description && <p className="dash-description">{description}</p>}
        {children}
    </section>;
}

export function DashboardState({ error, retry }: { error?: string; retry: () => void }) {
    if (error) return <div className="dash-panel dash-state">
        <div role="alert"><CircleAlert size={19} aria-hidden="true" /><strong>Dashboard data could not be loaded</strong><p>{error}</p></div>
        <Button variant="neutral" onClick={retry}>Retry</Button>
    </div>;
    return <div className="dash-panel dash-state" role="status">
        <span>Loading dashboard data…</span>
        <div className="dash-skeleton" aria-hidden="true"><span /><span /><span /></div>
    </div>;
}

export function DashboardLinks({ title = 'Quick access', targets, samplePaths = [] }: {
    title?: string; targets: readonly string[]; samplePaths?: readonly string[];
}) {
    const { session } = useAuth();
    if (!session) return null;
    const portal = portals[session.accountRole];
    const links = targets.flatMap(path => {
        const link = portal.links.find(item => item.path === path);
        return link && canOpen(link, session.user.permissions) ? [link] : [];
    });
    if (!links.length) return null;
    return <DashboardPanel title={title}>
        <ul className="dash-links">
            {links.map(link => <li key={link.path}>
                <Link to={portal.base + '/' + link.path}>
                    <span>{link.name}{link.available === false ? <small>Unavailable</small> : samplePaths.includes(link.path) && <small>Sample data</small>}</span>
                    <ArrowUpRight className="dash-link-arrow" size={15} aria-hidden="true" />
                </Link>
            </li>)}
        </ul>
    </DashboardPanel>;
}

export function UnavailableMetrics({ title, items, reason }: { title: string; items: readonly string[]; reason: string }) {
    return <DashboardPanel title={title} description={reason}>
        <ul className="dash-unavailable">
            {items.map(item => <li key={item}><span>{item}</span><span className="dash-tag">Unavailable</span></li>)}
        </ul>
    </DashboardPanel>;
}
