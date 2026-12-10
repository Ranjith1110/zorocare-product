import { initSuperAdminDb } from '../models/superadmin/saAuthModel.js';
import { initInsuranceBrokersDb } from '../models/superadmin/saInsuranceBrokerModel.js';
import { initCorporateDb } from '../models/superadmin/saCorporateModel.js';
import { initUsersDb } from '../models/superadmin/saUserModel.js';
import { initActivityTable } from '../models/superadmin/saAdminModel.js';
import { initUserDependentsDb } from '../models/user/userDependentModel.js';
import { initUserBookingsDb } from '../models/user/userBookingModel.js';
import { initUserSubscriptionsDb } from '../models/user/userSubscriptionModel.js';

/**
 * Tables that predate the SQL migrations. Each initializer is idempotent (CREATE TABLE IF NOT EXISTS and
 * ADD COLUMN IF NOT EXISTS) and is what brings older databases up to the current legacy shape, so they run on
 * every start, in dependency order, while the migration lock is held. This list is FROZEN: new tables and
 * columns belong in a numbered SQL migration, never here.
 */
export const legacyInitializers: [name: string, init: () => Promise<void>][] = [
    ['super_admins and admins', initSuperAdminDb],
    ['insurance_brokers', initInsuranceBrokersDb],
    ['corporates', initCorporateDb],
    ['platform_users', initUsersDb],
    ['admin_activities', initActivityTable],
    ['user_dependents', initUserDependentsDb],
    ['user_service_bookings', initUserBookingsDb],
    ['user_subscriptions', initUserSubscriptionsDb],
];
