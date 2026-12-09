import express from 'express';
import cors from 'cors';
import care from './care/routes.js';
import { authenticateJWT, requireRole } from './middleware/authMiddleware.js';
import { manage } from './care/access.js';

// SuperAdmin & Admin Routes
import saAuthRoutes from './routes/superadmin/saAuthRoutes.js';
import saAdminRoutes from './routes/superadmin/saAdminRoutes.js';
import saInsuranceBrokerRoutes from './routes/superadmin/saInsuranceBrokerRoutes.js';
import saCorporateRoutes from './routes/superadmin/saCorporateRoutes.js';
import saUserRoutes from './routes/superadmin/saUserRoutes.js';
import adminAuthRoutes from './routes/admin/adminAuthRoutes.js';

// Entity Auth Routes
import insuranceAuthRoutes from './routes/insurance/insuranceAuthRoutes.js';
import corporateAuthRoutes from './routes/corporate/corporateAuthRoutes.js';
import userAuthRoutes from './routes/user/userAuthRoutes.js';

// User Module Routes
import userDependentRoutes from './routes/user/userDependentRoutes.js';
import userBookingRoutes from './routes/user/userBookingRoutes.js';
import userSubscriptionRoutes from './routes/user/userSubscriptionRoutes.js';



export const app = express();
const FRONTEND_URL = process.env.FRONTEND_URL || 'http://localhost:5173';

app.use(cors({
    origin: [FRONTEND_URL, 'http://localhost:5173', 'http://localhost:5174'],
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'X-Care-Room']
}));

app.use('/api/care', care);

app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

// System Routes
app.use('/api/auth', saAuthRoutes);
app.use('/api/superadmin/admins', authenticateJWT, requireRole('superadmin'), manage('administration'), saAdminRoutes);
app.use('/api/superadmin/insurance-brokers', authenticateJWT, manage('manageInsurance'), saInsuranceBrokerRoutes);
app.use('/api/superadmin/corporates', authenticateJWT, manage('manageCorporate'), saCorporateRoutes);
app.use('/api/superadmin/users', authenticateJWT, manage('manageUsers'), saUserRoutes);

app.use('/api/admin/auth', adminAuthRoutes);

// Portal Auth Routes
app.use('/api/insurance/auth', insuranceAuthRoutes);
app.use('/api/corporate/auth', corporateAuthRoutes);
app.use('/api/user/auth', userAuthRoutes);

// User Module Routes
app.use('/api/user/dependents', userDependentRoutes);
app.use('/api/user/bookings', userBookingRoutes);
app.use('/api/user/subscriptions', userSubscriptionRoutes);

app.get('/health', (_req, res) => {
    res.json({ status: 'healthy', timestamp: new Date().toISOString() });
});

