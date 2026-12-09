# 06 — PostgreSQL database analysis

Nine table definitions in source, all with serial primary keys. Unique keys cover account emails, booking codes and invoice IDs. The DDL contains no foreign keys, checks, explicit secondary indexes, row-level policies or cascades. Running database constraints, version, statistics, plans and data were outside runtime verification. Seven initializers run before listen, and activity history initializes its table lazily during activity operations. Three ALTER TABLE statements are embedded in source. There are zero versioned migrations. [Startup](../../server/src/server.ts#L71) · [Activities](../../server/src/models/superadmin/saAdminModel.ts#L14)

```mermaid
erDiagram
  SUPER_ADMINS { int id PK }
  ADMINS { int id PK }
  ADMIN_ACTIVITIES { int id PK }
  INSURANCE_BROKERS { int id PK }
  CORPORATES { int id PK }
  PLATFORM_USERS { int id PK }
  USER_DEPENDENTS { int id PK }
  USER_SERVICE_BOOKINGS { int id PK }
  USER_SUBSCRIPTIONS { int id PK }
  PLATFORM_USERS ||..o{ USER_DEPENDENTS : "logical user_id, no FK"
  PLATFORM_USERS ||..o{ USER_SERVICE_BOOKINGS : "logical user_id, no FK"
  PLATFORM_USERS ||..o{ USER_SUBSCRIPTIONS : "logical user_id, no FK"
```

The edges depict ownership implied by queries. The schema defines no enforced corporation–broker–member or service–doctor–clinical-record edge. Booking service identifier and patient name are strings by design in the current table. Activity actor is text. Doctor, prescription, consultation-record, tenant membership and canonical service catalog tables are absent. [Booking DDL](../../server/src/models/user/userBookingModel.ts#L22) · [User DDL](../../server/src/models/superadmin/saUserModel.ts#L16)

## Column dictionary

| Table | Column, type and DDL constraints/default | Source |
|---|---|---|
| admin_activities | id SERIAL PRIMARY KEY | [17](../../server/src/models/superadmin/saAdminModel.ts#L17) |
| admin_activities | admin_name VARCHAR(100) NOT NULL | [18](../../server/src/models/superadmin/saAdminModel.ts#L18) |
| admin_activities | action VARCHAR(255) NOT NULL | [19](../../server/src/models/superadmin/saAdminModel.ts#L19) |
| admin_activities | role VARCHAR(50) DEFAULT 'Super Admin' | [20](../../server/src/models/superadmin/saAdminModel.ts#L20) |
| admin_activities | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [21](../../server/src/models/superadmin/saAdminModel.ts#L21) |
| super_admins | id SERIAL PRIMARY KEY | [6](../../server/src/models/superadmin/saAuthModel.ts#L6) |
| super_admins | email VARCHAR(255) UNIQUE NOT NULL | [7](../../server/src/models/superadmin/saAuthModel.ts#L7) |
| super_admins | password VARCHAR(255) NOT NULL | [8](../../server/src/models/superadmin/saAuthModel.ts#L8) |
| super_admins | name VARCHAR(100) DEFAULT 'Super Admin' | [9](../../server/src/models/superadmin/saAuthModel.ts#L9) |
| super_admins | role VARCHAR(50) DEFAULT 'superadmin' | [10](../../server/src/models/superadmin/saAuthModel.ts#L10) |
| super_admins | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [11](../../server/src/models/superadmin/saAuthModel.ts#L11) |
| admins | id SERIAL PRIMARY KEY | [17](../../server/src/models/superadmin/saAuthModel.ts#L17) |
| admins | name VARCHAR(100) NOT NULL | [18](../../server/src/models/superadmin/saAuthModel.ts#L18) |
| admins | email VARCHAR(255) UNIQUE NOT NULL | [19](../../server/src/models/superadmin/saAuthModel.ts#L19) |
| admins | phone VARCHAR(20) | [20](../../server/src/models/superadmin/saAuthModel.ts#L20) |
| admins | password VARCHAR(255) NOT NULL | [21](../../server/src/models/superadmin/saAuthModel.ts#L21) |
| admins | role VARCHAR(50) DEFAULT 'Admin' | [22](../../server/src/models/superadmin/saAuthModel.ts#L22) |
| admins | status VARCHAR(20) DEFAULT 'Active' | [23](../../server/src/models/superadmin/saAuthModel.ts#L23) |
| admins | permissions JSONB DEFAULT '{}'::jsonb | [24](../../server/src/models/superadmin/saAuthModel.ts#L24) |
| admins | last_login TIMESTAMP | [25](../../server/src/models/superadmin/saAuthModel.ts#L25) |
| admins | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [26](../../server/src/models/superadmin/saAuthModel.ts#L26) |
| corporates | id SERIAL PRIMARY KEY | [19](../../server/src/models/superadmin/saCorporateModel.ts#L19) |
| corporates | name VARCHAR(255) NOT NULL | [20](../../server/src/models/superadmin/saCorporateModel.ts#L20) |
| corporates | spoc_name VARCHAR(255) NOT NULL | [21](../../server/src/models/superadmin/saCorporateModel.ts#L21) |
| corporates | email VARCHAR(255) UNIQUE NOT NULL | [22](../../server/src/models/superadmin/saCorporateModel.ts#L22) |
| corporates | contact VARCHAR(50) NOT NULL | [23](../../server/src/models/superadmin/saCorporateModel.ts#L23) |
| corporates | location VARCHAR(255) NOT NULL | [24](../../server/src/models/superadmin/saCorporateModel.ts#L24) |
| corporates | employee_count VARCHAR(50) NOT NULL | [25](../../server/src/models/superadmin/saCorporateModel.ts#L25) |
| corporates | logo_url TEXT | [26](../../server/src/models/superadmin/saCorporateModel.ts#L26) |
| corporates | password VARCHAR(255) NOT NULL | [27](../../server/src/models/superadmin/saCorporateModel.ts#L27) |
| corporates | status VARCHAR(50) DEFAULT 'Active' | [28](../../server/src/models/superadmin/saCorporateModel.ts#L28) |
| corporates | broker_assigned VARCHAR(255) DEFAULT 'Not Assigned' | [29](../../server/src/models/superadmin/saCorporateModel.ts#L29) |
| corporates | premium VARCHAR(50) DEFAULT '₹0' | [30](../../server/src/models/superadmin/saCorporateModel.ts#L30) |
| corporates | permissions JSONB DEFAULT '{}'::jsonb | [31](../../server/src/models/superadmin/saCorporateModel.ts#L31) |
| corporates | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [32](../../server/src/models/superadmin/saCorporateModel.ts#L32) |
| insurance_brokers | id SERIAL PRIMARY KEY | [20](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L20) |
| insurance_brokers | name VARCHAR(255) NOT NULL | [21](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L21) |
| insurance_brokers | spoc_name VARCHAR(255) | [22](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L22) |
| insurance_brokers | email VARCHAR(255) UNIQUE NOT NULL | [23](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L23) |
| insurance_brokers | contact VARCHAR(50) | [24](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L24) |
| insurance_brokers | location VARCHAR(255) | [25](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L25) |
| insurance_brokers | pincode VARCHAR(20) | [26](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L26) |
| insurance_brokers | irdia_number VARCHAR(100) | [27](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L27) |
| insurance_brokers | logo_url TEXT | [28](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L28) |
| insurance_brokers | password VARCHAR(255) NOT NULL | [29](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L29) |
| insurance_brokers | status VARCHAR(50) DEFAULT 'Active' | [30](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L30) |
| insurance_brokers | policies_sold INTEGER DEFAULT 0 | [31](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L31) |
| insurance_brokers | corporates_count INTEGER DEFAULT 0 | [32](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L32) |
| insurance_brokers | total_users INTEGER DEFAULT 0 | [33](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L33) |
| insurance_brokers | total_premium VARCHAR(50) DEFAULT '₹0' | [34](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L34) |
| insurance_brokers | permissions JSONB DEFAULT '{}'::jsonb | [35](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L35) |
| insurance_brokers | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [36](../../server/src/models/superadmin/saInsuranceBrokerModel.ts#L36) |
| platform_users | id SERIAL PRIMARY KEY | [20](../../server/src/models/superadmin/saUserModel.ts#L20) |
| platform_users | name VARCHAR(255) NOT NULL | [21](../../server/src/models/superadmin/saUserModel.ts#L21) |
| platform_users | employee_id VARCHAR(100) | [22](../../server/src/models/superadmin/saUserModel.ts#L22) |
| platform_users | phone VARCHAR(50) NOT NULL | [23](../../server/src/models/superadmin/saUserModel.ts#L23) |
| platform_users | email VARCHAR(255) UNIQUE NOT NULL | [24](../../server/src/models/superadmin/saUserModel.ts#L24) |
| platform_users | dependent_type VARCHAR(100) DEFAULT 'Self' | [25](../../server/src/models/superadmin/saUserModel.ts#L25) |
| platform_users | location VARCHAR(255) DEFAULT '' | [26](../../server/src/models/superadmin/saUserModel.ts#L26) |
| platform_users | pincode VARCHAR(20) DEFAULT '' | [27](../../server/src/models/superadmin/saUserModel.ts#L27) |
| platform_users | password VARCHAR(255) NOT NULL | [28](../../server/src/models/superadmin/saUserModel.ts#L28) |
| platform_users | status VARCHAR(50) DEFAULT 'Active' | [29](../../server/src/models/superadmin/saUserModel.ts#L29) |
| platform_users | type VARCHAR(50) DEFAULT 'Direct' | [30](../../server/src/models/superadmin/saUserModel.ts#L30) |
| platform_users | organization VARCHAR(255) DEFAULT 'Individual' | [31](../../server/src/models/superadmin/saUserModel.ts#L31) |
| platform_users | dependents INTEGER DEFAULT 0 | [32](../../server/src/models/superadmin/saUserModel.ts#L32) |
| platform_users | permissions JSONB DEFAULT '{}'::jsonb | [33](../../server/src/models/superadmin/saUserModel.ts#L33) |
| platform_users | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [34](../../server/src/models/superadmin/saUserModel.ts#L34) |
| user_service_bookings | id SERIAL PRIMARY KEY | [25](../../server/src/models/user/userBookingModel.ts#L25) |
| user_service_bookings | booking_code VARCHAR(30) UNIQUE NOT NULL | [26](../../server/src/models/user/userBookingModel.ts#L26) |
| user_service_bookings | user_id INTEGER NOT NULL | [27](../../server/src/models/user/userBookingModel.ts#L27) |
| user_service_bookings | service_id VARCHAR(60) NOT NULL | [28](../../server/src/models/user/userBookingModel.ts#L28) |
| user_service_bookings | service_title VARCHAR(150) NOT NULL | [29](../../server/src/models/user/userBookingModel.ts#L29) |
| user_service_bookings | consultation_type VARCHAR(80) NOT NULL | [30](../../server/src/models/user/userBookingModel.ts#L30) |
| user_service_bookings | speciality VARCHAR(100) | [31](../../server/src/models/user/userBookingModel.ts#L31) |
| user_service_bookings | patient_name VARCHAR(120) NOT NULL | [32](../../server/src/models/user/userBookingModel.ts#L32) |
| user_service_bookings | booking_date VARCHAR(40) NOT NULL | [33](../../server/src/models/user/userBookingModel.ts#L33) |
| user_service_bookings | booking_time VARCHAR(30) NOT NULL | [34](../../server/src/models/user/userBookingModel.ts#L34) |
| user_service_bookings | mode VARCHAR(60) DEFAULT 'Online (Video Call)' | [35](../../server/src/models/user/userBookingModel.ts#L35) |
| user_service_bookings | payment_type VARCHAR(20) NOT NULL | [36](../../server/src/models/user/userBookingModel.ts#L36) |
| user_service_bookings | payment_method VARCHAR(50) NOT NULL | [37](../../server/src/models/user/userBookingModel.ts#L37) |
| user_service_bookings | amount INTEGER DEFAULT 0 | [38](../../server/src/models/user/userBookingModel.ts#L38) |
| user_service_bookings | status VARCHAR(30) DEFAULT 'Confirmed' | [39](../../server/src/models/user/userBookingModel.ts#L39) |
| user_service_bookings | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [40](../../server/src/models/user/userBookingModel.ts#L40) |
| user_dependents | id SERIAL PRIMARY KEY | [21](../../server/src/models/user/userDependentModel.ts#L21) |
| user_dependents | user_id INTEGER NOT NULL | [22](../../server/src/models/user/userDependentModel.ts#L22) |
| user_dependents | name VARCHAR(120) NOT NULL | [23](../../server/src/models/user/userDependentModel.ts#L23) |
| user_dependents | relation VARCHAR(50) NOT NULL | [24](../../server/src/models/user/userDependentModel.ts#L24) |
| user_dependents | age INTEGER NOT NULL | [25](../../server/src/models/user/userDependentModel.ts#L25) |
| user_dependents | gender VARCHAR(20) NOT NULL | [26](../../server/src/models/user/userDependentModel.ts#L26) |
| user_dependents | phone VARCHAR(30) NOT NULL | [27](../../server/src/models/user/userDependentModel.ts#L27) |
| user_dependents | email VARCHAR(255) | [28](../../server/src/models/user/userDependentModel.ts#L28) |
| user_dependents | blood_group VARCHAR(10) | [29](../../server/src/models/user/userDependentModel.ts#L29) |
| user_dependents | location VARCHAR(255) | [30](../../server/src/models/user/userDependentModel.ts#L30) |
| user_dependents | avatar TEXT | [31](../../server/src/models/user/userDependentModel.ts#L31) |
| user_dependents | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [32](../../server/src/models/user/userDependentModel.ts#L32) |
| user_subscriptions | id SERIAL PRIMARY KEY | [27](../../server/src/models/user/userSubscriptionModel.ts#L27) |
| user_subscriptions | invoice_id VARCHAR(40) UNIQUE NOT NULL | [28](../../server/src/models/user/userSubscriptionModel.ts#L28) |
| user_subscriptions | user_id INTEGER NOT NULL | [29](../../server/src/models/user/userSubscriptionModel.ts#L29) |
| user_subscriptions | plan_id VARCHAR(30) NOT NULL | [30](../../server/src/models/user/userSubscriptionModel.ts#L30) |
| user_subscriptions | plan_name VARCHAR(80) NOT NULL | [31](../../server/src/models/user/userSubscriptionModel.ts#L31) |
| user_subscriptions | family_access VARCHAR(60) NOT NULL | [32](../../server/src/models/user/userSubscriptionModel.ts#L32) |
| user_subscriptions | original_amount INTEGER | [33](../../server/src/models/user/userSubscriptionModel.ts#L33) |
| user_subscriptions | credit_applied INTEGER DEFAULT 0 | [34](../../server/src/models/user/userSubscriptionModel.ts#L34) |
| user_subscriptions | amount INTEGER NOT NULL | [35](../../server/src/models/user/userSubscriptionModel.ts#L35) |
| user_subscriptions | billing_cycle VARCHAR(30) DEFAULT 'Annual' | [36](../../server/src/models/user/userSubscriptionModel.ts#L36) |
| user_subscriptions | payment_status VARCHAR(20) DEFAULT 'Paid' | [37](../../server/src/models/user/userSubscriptionModel.ts#L37) |
| user_subscriptions | status VARCHAR(20) DEFAULT 'Active' | [38](../../server/src/models/user/userSubscriptionModel.ts#L38) |
| user_subscriptions | start_date TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [39](../../server/src/models/user/userSubscriptionModel.ts#L39) |
| user_subscriptions | end_date TIMESTAMP WITH TIME ZONE NOT NULL | [40](../../server/src/models/user/userSubscriptionModel.ts#L40) |
| user_subscriptions | created_at TIMESTAMP WITH TIME ZONE DEFAULT CURRENT_TIMESTAMP | [41](../../server/src/models/user/userSubscriptionModel.ts#L41) |

## Schema changes, transactions and query characteristics

- Platform user and subscription compatibility additions run as startup ALTERs. Activity table creation is on-demand through query methods. IF NOT EXISTS cannot repair mismatched legacy types, uniqueness or nullability. Concurrent replica startup can compete for locks, which requires target verification. [Platform users](../../server/src/models/superadmin/saUserModel.ts#L41) · [Subscriptions](../../server/src/models/user/userSubscriptionModel.ts#L48)
- User deletion operates on the account table only. Moving to enforced ownership requires inspecting orphans in an approved isolated dataset and explicitly deciding archive, restriction and deletion semantics. [User delete](../../server/src/models/superadmin/saUserModel.ts#L134)
- Bookings and dependents filter by owner and sort on creation. Subscriptions search by owner, state and calendar dates. No explicit indexes cover these query patterns in repository DDL. A partial unique invariant for active/scheduled rows and measured owner/sort indexes are candidates after data policy and query-plan validation. [Booking list](../../server/src/models/user/userBookingModel.ts#L88) · [Dependent list](../../server/src/models/user/userDependentModel.ts#L38) · [Subscription reads](../../server/src/models/user/userSubscriptionModel.ts#L60)
- Subscription writes use BEGIN/COMMIT/ROLLBACK and a finally release. Status synchronization and controller decisions span statements outside those transactions. Dependent caps use count-before-insert, and preflight email duplicate checks can race the unique constraint. [Subscription writes](../../server/src/models/user/userSubscriptionModel.ts#L126) · [Dependent count](../../server/src/controllers/user/userDependentController.ts#L35) · [Admin email check](../../server/src/controllers/superadmin/saAdminController.ts#L33)
- No N+1 loop was established in the reviewed SQL models. Round trips accumulate through prechecks, subscription status synchronization, parallel reads and activity table creation. Statement plans, lock waits, pool saturation and redundancy with deployed indexes require runtime evidence.

The platform-user ALTER repeats the compatibility definitions for dependent type, employee ID, location, pincode, user type, organization and dependent count. Subscription ALTERs backfill the column structure for original amount and applied credit on older tables. Older-table defaults and existing rows require migration verification. [Platform-user ALTER](../../server/src/models/superadmin/saUserModel.ts#L41) · [Subscription ALTERs](../../server/src/models/user/userSubscriptionModel.ts#L48)
