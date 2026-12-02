import { Response } from 'express';
import { AuthenticatedRequest } from '../../middleware/authMiddleware.js';
import {
    SubscriptionPlanId,
    syncUserSubscriptionStatusesDb,
    getActiveSubscriptionByUserIdDb,
    getScheduledSubscriptionByUserIdDb,
    getSubscriptionHistoryByUserIdDb,
    createImmediateSubscriptionDb,
    createScheduledSubscriptionDb,
    cancelScheduledSubscriptionDb,
} from '../../models/user/userSubscriptionModel.js';

const PLAN_CATALOG: Record<
    SubscriptionPlanId,
    { name: string; familyAccess: string; annualPrice: number }
> = {
    base: { name: 'Base Plan', familyAccess: 'Individual', annualPrice: 1999 },
    standard: { name: 'Standard Plan', familyAccess: '1 Member', annualPrice: 2999 },
    premium: { name: 'Premium Plan', familyAccess: 'Up to 4 Members', annualPrice: 4999 },
    ring_care: { name: 'Ring Care Plan', familyAccess: 'Up to 5 Members', annualPrice: 12999 },
};

const calculateProratedCredit = (activeAmount: number, endDateIso: string): number => {
    const now = Date.now();
    const endTime = new Date(endDateIso).getTime();
    const remainingMs = Math.max(0, endTime - now);
    const remainingDays = Math.min(365, Math.ceil(remainingMs / (1000 * 60 * 60 * 24)));
    if (remainingDays <= 0 || activeAmount <= 0) return 0;
    return Math.min(activeAmount, Math.round((remainingDays / 365) * activeAmount));
};

export const getUserSubscription = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        await syncUserSubscriptionStatusesDb(userId);

        const [activeSubscription, scheduledSubscription, history] = await Promise.all([
            getActiveSubscriptionByUserIdDb(userId),
            getScheduledSubscriptionByUserIdDb(userId),
            getSubscriptionHistoryByUserIdDb(userId),
        ]);

        res.status(200).json({
            success: true,
            data: {
                activeSubscription,
                scheduledSubscription,
                history,
            },
        });
    } catch (error) {
        console.error('Get User Subscription Error:', error);
        res.status(500).json({ success: false, message: 'Failed to fetch subscription details.' });
    }
};

export const activateUserSubscription = async (req: AuthenticatedRequest, res: Response): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        const { planId, switchMode } = req.body as {
            planId?: SubscriptionPlanId;
            switchMode?: 'immediate_upgrade' | 'schedule_after_current';
        };

        if (!planId || !PLAN_CATALOG[planId]) {
            res.status(400).json({ success: false, message: 'Invalid subscription plan selected.' });
            return;
        }

        await syncUserSubscriptionStatusesDb(userId);
        const activeSub = await getActiveSubscriptionByUserIdDb(userId);
        const targetPlan = PLAN_CATALOG[planId];
        const now = new Date();
        const invoiceId = `INV-${now.getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

        // Prevent re-subscribing to the exact same active plan
        if (activeSub && activeSub.plan_id === planId) {
            res.status(400).json({
                success: false,
                message: `You are already on the ${targetPlan.name}.`,
            });
            return;
        }

        // Case 1: No active subscription -> Activate immediately at full price
        if (!activeSub) {
            const endDate = new Date(now);
            endDate.setFullYear(endDate.getFullYear() + 1);

            const subscription = await createImmediateSubscriptionDb(userId, {
                invoice_id: invoiceId,
                plan_id: planId,
                plan_name: targetPlan.name,
                family_access: targetPlan.familyAccess,
                original_amount: targetPlan.annualPrice,
                credit_applied: 0,
                amount: targetPlan.annualPrice,
                billing_cycle: 'Annual',
                start_date: now,
                end_date: endDate,
            });

            res.status(201).json({
                success: true,
                mode: 'activated',
                message: `${targetPlan.name} activated successfully.`,
                data: subscription,
            });
            return;
        }

        const activePlanPrice =
            PLAN_CATALOG[activeSub.plan_id]?.annualPrice ?? Number(activeSub.original_amount || activeSub.amount);
        const isUpgrade = targetPlan.annualPrice > activePlanPrice;

        // Case 2: Immediate Prorated Upgrade (only allowed for higher-tier plans)
        if (isUpgrade && switchMode !== 'schedule_after_current') {
            const creditApplied = calculateProratedCredit(activePlanPrice, activeSub.end_date);
            const netPayable = Math.max(0, targetPlan.annualPrice - creditApplied);
            const endDate = new Date(now);
            endDate.setFullYear(endDate.getFullYear() + 1);

            const subscription = await createImmediateSubscriptionDb(userId, {
                invoice_id: invoiceId,
                plan_id: planId,
                plan_name: targetPlan.name,
                family_access: targetPlan.familyAccess,
                original_amount: targetPlan.annualPrice,
                credit_applied: creditApplied,
                amount: netPayable,
                billing_cycle: 'Annual',
                start_date: now,
                end_date: endDate,
            });

            res.status(201).json({
                success: true,
                mode: 'upgraded',
                message: `Upgraded to ${targetPlan.name} with ₹${creditApplied.toLocaleString('en-IN')} prorated credit applied!`,
                data: subscription,
            });
            return;
        }

        // Case 3: Downgrade OR user chose to switch after current plan completes -> Schedule
        const scheduledStart = new Date(activeSub.end_date);
        const scheduledEnd = new Date(scheduledStart);
        scheduledEnd.setFullYear(scheduledEnd.getFullYear() + 1);

        const scheduledSub = await createScheduledSubscriptionDb(userId, {
            invoice_id: invoiceId,
            plan_id: planId,
            plan_name: targetPlan.name,
            family_access: targetPlan.familyAccess,
            original_amount: targetPlan.annualPrice,
            amount: targetPlan.annualPrice,
            billing_cycle: 'Annual',
            start_date: scheduledStart,
            end_date: scheduledEnd,
        });

        res.status(201).json({
            success: true,
            mode: 'scheduled',
            message: `${targetPlan.name} scheduled to start after your current plan ends.`,
            data: scheduledSub,
        });
    } catch (error) {
        console.error('Activate User Subscription Error:', error);
        res.status(500).json({ success: false, message: 'Failed to process subscription change.' });
    }
};

export const cancelScheduledSubscription = async (
    req: AuthenticatedRequest,
    res: Response
): Promise<void> => {
    try {
        const userId = req.user?.id;
        if (!userId) {
            res.status(401).json({ success: false, message: 'Unauthorized user.' });
            return;
        }

        const cancelled = await cancelScheduledSubscriptionDb(userId);
        if (!cancelled) {
            res.status(404).json({ success: false, message: 'No scheduled plan switch found.' });
            return;
        }

        res.status(200).json({
            success: true,
            message: 'Scheduled plan switch has been cancelled.',
        });
    } catch (error) {
        console.error('Cancel Scheduled Subscription Error:', error);
        res.status(500).json({ success: false, message: 'Failed to cancel scheduled plan.' });
    }
};