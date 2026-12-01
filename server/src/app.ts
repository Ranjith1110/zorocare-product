import express, { Router } from 'express';
import type { ErrorRequestHandler } from 'express';
import cors from 'cors';
import { allowedOrigins, trustProxy } from './config/env.js';
import { accountRoutes } from './routes/accountRoutes.js';
import { dashboardRoutes } from './routes/dashboardRoutes.js';
import { memberPortalRoutes } from './routes/memberPortalRoutes.js';
import { authRoutes } from './routes/authRoutes.js';
import { HttpError } from './utils/httpError.js';

const handleError: ErrorRequestHandler = (error: unknown, _req, res, _next) => {
    if (error instanceof HttpError) {
        res.status(error.status).json({ success: false, message: error.message });
        return;
    }
    const details = typeof error === 'object' && error !== null
        ? error as { type?: string; code?: string }
        : {};
    if (details.code === '23505') {
        res.status(409).json({ success: false, message: 'A conflicting record already exists.' });
    } else if (details.code === '23503') {
        res.status(409).json({ success: false, message: 'This operation conflicts with an existing linked record.' });
    } else if (details.type === 'entity.too.large') {
        res.status(413).json({ success: false, message: 'Request body is too large.' });
    } else if (details.type === 'encoding.unsupported' || details.type === 'charset.unsupported') {
        res.status(415).json({ success: false, message: 'Unsupported request encoding.' });
    } else if (details.type === 'entity.parse.failed' || details.type === 'request.size.invalid') {
        res.status(400).json({ success: false, message: 'Invalid JSON request body.' });
    } else {
        console.error('An API request failed unexpectedly.');
        res.status(500).json({ success: false, message: 'Internal server error.' });
    }
};

export function createApp() {
    const app = express();
    const origins = allowedOrigins();
    app.disable('x-powered-by');
    app.set('query parser', 'simple');
    if (trustProxy.length) app.set('trust proxy', trustProxy);
    app.use((_req, res, next) => {
        res.set({
            'Cache-Control': 'no-store',
            'X-Content-Type-Options': 'nosniff',
            'X-Frame-Options': 'DENY',
            'Referrer-Policy': 'no-referrer',
        });
        next();
    });
    app.use(cors({
        origin: origins,
        methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
        allowedHeaders: ['Content-Type', 'Authorization'],
        exposedHeaders: ['Retry-After'],
    }));
    app.get('/health', (_req, res) => res.json({ status: 'healthy', timestamp: new Date().toISOString() }));

    const api = Router();
    api.use(dashboardRoutes);
    api.use('/member', memberPortalRoutes);
    api.use('/superadmin', accountRoutes());
    api.use(express.json({ limit: '8kb', inflate: false }), authRoutes());
    app.use('/api', api);
    app.use((_req, _res, next) => next(new HttpError(404, 'Endpoint not found.')));
    app.use(handleError);
    return app;
}
