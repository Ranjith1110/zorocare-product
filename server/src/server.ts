import { app } from './app.js';
import { initializeDatabase } from './db/initialize.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        // The schema must be ready before any request is accepted.
        await initializeDatabase();
        app.listen(PORT, () => {
            console.log(`[Server] ZoroCare server started successfully on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('[Server] Startup aborted:', err instanceof Error ? err.message : 'database initialization failed.');
        process.exit(1);
    }
};

startServer();
