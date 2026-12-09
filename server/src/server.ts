import { app } from './app.js';

// DB Initialization
import { initSuperAdminDb } from './models/superadmin/saAuthModel.js';
import { initInsuranceBrokersDb } from './models/superadmin/saInsuranceBrokerModel.js';
import { initCorporateDb } from './models/superadmin/saCorporateModel.js';
import { initUsersDb } from './models/superadmin/saUserModel.js';
import { initUserDependentsDb } from './models/user/userDependentModel.js';
import { initUserBookingsDb } from './models/user/userBookingModel.js';
import { initUserSubscriptionsDb } from './models/user/userSubscriptionModel.js';

const PORT = process.env.PORT || 5000;

const startServer = async () => {
    try {
        await initSuperAdminDb();
        await initInsuranceBrokersDb();
        await initCorporateDb();
        await initUsersDb();
        await initUserDependentsDb();
        await initUserBookingsDb();
        await initUserSubscriptionsDb();
        app.listen(PORT, () => {
            console.log(`Server listening on http://localhost:${PORT}`);
        });
    } catch (err) {
        console.error('Failed to initialize database tables:', err);
        process.exit(1);
    }
};

startServer();