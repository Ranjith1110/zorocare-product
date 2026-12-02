import { useState, useEffect, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import {
  FiCheck, FiCheckCircle, FiShield, FiVideo, FiTruck,
  FiActivity, FiAward, FiCalendar, FiCreditCard, FiArrowRight,
  FiX, FiDownload, FiStar, FiHeart, FiUsers, FiCpu, FiBell,
  FiFileText, FiHome, FiTrendingUp, FiMoon, FiAlertCircle,
  FiUserCheck, FiGift, FiCompass, FiLoader, FiClock, FiTrash2
} from 'react-icons/fi';
import { TbPill, TbStethoscope, TbBrain, TbApple, TbHeartbeat } from 'react-icons/tb';

const API_URL = import.meta.env.VITE_API_URL || 'http://localhost:5000';

type PlanId = 'base' | 'standard' | 'premium' | 'ring_care';
type SwitchMode = 'immediate_upgrade' | 'schedule_after_current';

interface SubscriptionPlan {
  id: PlanId;
  name: string;
  tagline: string;
  annualPrice: number;
  familyAccess: string;
  headerBg: string;
  colBg: string;
  badge?: string;
}

interface BenefitRow {
  label: string;
  icon: ReactNode;
  values: Record<PlanId, string | boolean>;
}

interface SubscriptionRecord {
  id: number;
  invoice_id: string;
  plan_id: PlanId;
  plan_name: string;
  family_access: string;
  original_amount?: number;
  credit_applied?: number;
  amount: number;
  billing_cycle: string;
  payment_status: 'Paid' | 'Pending';
  status: 'Active' | 'Scheduled' | 'Upgraded' | 'Expired' | 'Cancelled';
  start_date: string;
  end_date: string;
  created_at: string;
}

const plans: SubscriptionPlan[] = [
  {
    id: 'base',
    name: 'Base',
    tagline: 'Essentials for a healthier you',
    annualPrice: 1999,
    familyAccess: 'Individual',
    headerBg: 'bg-gradient-to-br from-[#5301ab] to-[#6d28d9]',
    colBg: 'bg-[#faf8ff]/60'
  },
  {
    id: 'standard',
    name: 'Standard',
    tagline: 'More care. More confidence.',
    annualPrice: 2999,
    familyAccess: '1 Member',
    headerBg: 'bg-gradient-to-br from-[#fd5800] to-[#ea580c]',
    colBg: 'bg-[#fff7f2]/60',
    badge: 'Popular'
  },
  {
    id: 'premium',
    name: 'Premium',
    tagline: 'Comprehensive care for your family',
    annualPrice: 4999,
    familyAccess: 'Up to 4 Members',
    headerBg: 'bg-gradient-to-br from-[#5301ab] to-[#6d28d9]',
    colBg: 'bg-[#faf8ff]/60',
    badge: 'Family Best'
  },
  {
    id: 'ring_care',
    name: 'Ring Care',
    tagline: 'Next-gen care with the power of AI',
    annualPrice: 12999,
    familyAccess: 'Up to 5 Members',
    headerBg: 'bg-gradient-to-br from-[#fd5800] to-[#ea580c]',
    colBg: 'bg-[#fff7f2]/60',
    badge: 'All-In AI'
  }
];

const benefitRows: BenefitRow[] = [
  {
    label: 'Family Member Access',
    icon: <FiUsers className="w-4 h-4" />,
    values: { base: '—', standard: '1 Member', premium: 'Up to 4 Members', ring_care: 'Up to 5 Members' }
  },
  {
    label: 'Annual Price',
    icon: <FiCreditCard className="w-4 h-4" />,
    values: { base: '₹1,999', standard: '₹2,999', premium: '₹4,999', ring_care: '₹12,999' }
  },
  {
    label: 'Online General Doctor Consultation',
    icon: <FiVideo className="w-4 h-4" />,
    values: { base: '2 / Year', standard: '6 / Year', premium: '12 / Year', ring_care: '24 / Year' }
  },
  {
    label: 'Ambulance Support',
    icon: <FiTruck className="w-4 h-4" />,
    values: { base: '—', standard: 'Emergency Assistance', premium: 'Priority Assistance', ring_care: '24/7 Ambulance Assistance' }
  },
  {
    label: 'Online Specialist Consultation',
    icon: <TbStethoscope className="w-4 h-4" />,
    values: { base: '—', standard: '2 / Year', premium: '6 / Year', ring_care: '12 / Year' }
  },
  {
    label: 'Online Nutritionist Consultation',
    icon: <TbApple className="w-4 h-4" />,
    values: { base: '1 / Year', standard: '2 / Year', premium: '6 / Year', ring_care: '12 / Year' }
  },
  {
    label: 'Online Mental Wellness Consultation',
    icon: <TbBrain className="w-4 h-4" />,
    values: { base: '—', standard: '1 / Year', premium: '3 / Year', ring_care: '6 / Year' }
  },
  {
    label: 'Preventive Health Checkup',
    icon: <FiCheckCircle className="w-4 h-4" />,
    values: { base: '—', standard: '1 / Year', premium: '2 / Year', ring_care: '3 / Year' }
  },
  {
    label: 'Diagnostic Discounts',
    icon: <FiActivity className="w-4 h-4" />,
    values: { base: 'Up to 5%', standard: 'Up to 10%', premium: 'Up to 15%', ring_care: 'Up to 20%' }
  },
  {
    label: 'Pharmacy / Medicine Discounts',
    icon: <TbPill className="w-4 h-4" />,
    values: { base: 'Up to 5%', standard: 'Up to 10%', premium: 'Up to 15%', ring_care: 'Up to 20%' }
  },
  {
    label: 'Digital Health Record',
    icon: <FiFileText className="w-4 h-4" />,
    values: { base: true, standard: true, premium: true, ring_care: 'check:Advanced' }
  },
  {
    label: 'Health Risk Assessment',
    icon: <TbHeartbeat className="w-4 h-4" />,
    values: { base: 'Basic', standard: 'Advanced', premium: 'Comprehensive', ring_care: 'AI-Powered Comprehensive' }
  },
  {
    label: 'Personal Health Report',
    icon: <FiFileText className="w-4 h-4" />,
    values: { base: 'Annual', standard: 'Quarterly', premium: 'Monthly', ring_care: 'Monthly + Real-Time Insights' }
  },
  {
    label: 'AI Health Assistant',
    icon: <FiCpu className="w-4 h-4" />,
    values: { base: 'Basic', standard: 'Advanced', premium: 'Premium', ring_care: 'Advanced AI Health Intelligence' }
  },
  {
    label: 'Medication Reminders',
    icon: <FiBell className="w-4 h-4" />,
    values: { base: true, standard: true, premium: true, ring_care: 'check:Smart Reminders' }
  },
  {
    label: 'Health & Wellness Programs',
    icon: <FiHeart className="w-4 h-4" />,
    values: { base: 'Basic', standard: 'Advanced', premium: 'All Programs', ring_care: 'All + Exclusive Programs' }
  },
  {
    label: 'Fitness / Lifestyle Guidance',
    icon: <FiCompass className="w-4 h-4" />,
    values: { base: '—', standard: true, premium: 'Personalized', ring_care: 'AI-Personalized' }
  },
  {
    label: 'Health Concierge',
    icon: <FiShield className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: 'Priority', ring_care: '24/7 Priority Concierge' }
  },
  {
    label: 'Priority Doctor Access',
    icon: <FiUserCheck className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: true, ring_care: 'Priority + Specialist Access' }
  },
  {
    label: 'Home Sample Collection',
    icon: <FiHome className="w-4 h-4" />,
    values: { base: 'Paid', standard: 'Discounted', premium: 'Preferential', ring_care: 'Free' }
  },
  {
    label: 'Hospital / Clinic Benefits',
    icon: <FiShield className="w-4 h-4" />,
    values: { base: '5% Member Offers', standard: '5% Member Offers', premium: '10% Member Offers', ring_care: '20% Exclusive Offers' }
  },
  {
    label: 'Emergency Support',
    icon: <FiAlertCircle className="w-4 h-4" />,
    values: { base: '—', standard: 'Basic', premium: 'Priority', ring_care: 'Priority Assistance' }
  },
  {
    label: 'ZoroCare Rewards',
    icon: <FiGift className="w-4 h-4" />,
    values: { base: 'Basic', standard: 'Enhanced', premium: 'Premium', ring_care: 'Exclusive Ring Rewards' }
  },
  {
    label: 'ZoroCare Ring Integration',
    icon: <FiAward className="w-4 h-4" />,
    values: { base: 'Optional', standard: 'Optional', premium: 'Optional', ring_care: 'check:Full Integration' }
  },
  {
    label: 'Ring Health Dashboard',
    icon: <FiActivity className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: '—', ring_care: true }
  },
  {
    label: 'Continuous Health Monitoring',
    icon: <FiStar className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: '—', ring_care: true }
  },
  {
    label: 'Sleep & Recovery Insights',
    icon: <FiMoon className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: '—', ring_care: 'Advanced' }
  },
  {
    label: 'Health Trend Analysis',
    icon: <FiTrendingUp className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: '—', ring_care: 'Advanced' }
  },
  {
    label: 'Personalized Health Recommendations',
    icon: <FiHeart className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: '—', ring_care: true }
  },
  {
    label: 'Ring-Based Health Alerts',
    icon: <FiBell className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: '—', ring_care: true }
  },
  {
    label: 'Annual Comprehensive Health Review',
    icon: <FiFileText className="w-4 h-4" />,
    values: { base: '—', standard: '—', premium: true, ring_care: 'check:Doctor-Assisted' }
  }
];

const formatDate = (isoDate?: string) => {
  if (!isoDate) return '—';
  return new Date(isoDate).toLocaleDateString('en-US', {
    month: 'short',
    day: '2-digit',
    year: 'numeric'
  });
};

const getRemainingDays = (endDateIso?: string): number => {
  if (!endDateIso) return 0;
  const diff = new Date(endDateIso).getTime() - Date.now();
  return Math.max(0, Math.min(365, Math.ceil(diff / (1000 * 60 * 60 * 24))));
};

const UserSubscriptionCom: FC = () => {
  const [activeSub, setActiveSub] = useState<SubscriptionRecord | null>(null);
  const [scheduledSub, setScheduledSub] = useState<SubscriptionRecord | null>(null);
  const [history, setHistory] = useState<SubscriptionRecord[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [submitting, setSubmitting] = useState<boolean>(false);
  const [cancellingScheduled, setCancellingScheduled] = useState<boolean>(false);
  const [apiError, setApiError] = useState<string>('');
  const [selectedPlanForModal, setSelectedPlanForModal] = useState<SubscriptionPlan | null>(null);
  const [switchMode, setSwitchMode] = useState<SwitchMode>('immediate_upgrade');
  const [toastMsg, setToastMsg] = useState<string>('');

  const getToken = () =>
    sessionStorage.getItem('user_token') || localStorage.getItem('user_token') || '';

  const showToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(''), 4500);
  };

  const fetchSubscriptionData = useCallback(async () => {
    setLoading(true);
    setApiError('');
    try {
      const response = await fetch(`${API_URL}/api/user/subscriptions`, {
        headers: { Authorization: `Bearer ${getToken()}` }
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to load subscription details.');
      }

      setActiveSub(result.data?.activeSubscription || null);
      setScheduledSub(result.data?.scheduledSubscription || null);
      setHistory(result.data?.history || []);
    } catch (err: any) {
      setApiError(err.message || 'Unable to load subscription details.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSubscriptionData();
  }, [fetchSubscriptionData]);

  // Open switch modal with smart default mode (Upgrade -> Prorated Immediate, Downgrade -> Scheduled)
  const openSwitchModal = (plan: SubscriptionPlan) => {
    if (activeSub) {
      const currentPlanPrice =
        plans.find((p) => p.id === activeSub.plan_id)?.annualPrice ?? Number(activeSub.amount);
      const isUpgrade = plan.annualPrice > currentPlanPrice;
      setSwitchMode(isUpgrade ? 'immediate_upgrade' : 'schedule_after_current');
    } else {
      setSwitchMode('immediate_upgrade');
    }
    setSelectedPlanForModal(plan);
  };

  const handleConfirmPlanChange = async () => {
    if (!selectedPlanForModal) return;

    setSubmitting(true);
    setApiError('');
    try {
      const response = await fetch(`${API_URL}/api/user/subscriptions`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${getToken()}`
        },
        body: JSON.stringify({
          planId: selectedPlanForModal.id,
          switchMode
        })
      });

      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to process subscription change.');
      }

      await fetchSubscriptionData();
      showToast(result.message || `Subscription updated to ${selectedPlanForModal.name} Plan!`);
      setSelectedPlanForModal(null);
    } catch (err: any) {
      setApiError(err.message || 'Unable to update subscription.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleCancelScheduled = async () => {
    if (!window.confirm('Cancel your scheduled plan switch? Your current plan will continue as normal.')) return;
    setCancellingScheduled(true);
    setApiError('');
    try {
      const response = await fetch(`${API_URL}/api/user/subscriptions/scheduled`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${getToken()}` }
      });
      const result = await response.json();
      if (!response.ok || !result.success) {
        throw new Error(result.message || 'Failed to cancel scheduled switch.');
      }
      await fetchSubscriptionData();
      showToast('Scheduled plan switch cancelled.');
    } catch (err: any) {
      setApiError(err.message || 'Unable to cancel scheduled switch.');
    } finally {
      setCancellingScheduled(false);
    }
  };

  // Working PDF Receipt Generator (uses hidden iframe print-to-PDF -> works on all browsers without popup blockers)
  const handleDownloadInvoicePdf = (inv: SubscriptionRecord) => {
    let customerName = 'Zoro Care Member';
    let customerEmail = '';
    const storedUser = sessionStorage.getItem('user_data') || localStorage.getItem('user_data');
    if (storedUser) {
      try {
        const parsed = JSON.parse(storedUser);
        if (parsed.name) customerName = parsed.name;
        if (parsed.email) customerEmail = parsed.email;
      } catch {
        // ignore
      }
    }

    const originalPrice = Number(inv.original_amount || inv.amount);
    const creditApplied = Number(inv.credit_applied || 0);
    const netAmount = Number(inv.amount);

    const receiptHtml = `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8" />
          <title>Invoice ${inv.invoice_id} - Zoro Care</title>
          <style>
            * { box-sizing: border-box; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; }
            body { margin: 0; padding: 36px; color: #111827; background: #ffffff; }
            .card { max-width: 720px; margin: 0 auto; border: 1px solid #e5e7eb; border-radius: 16px; overflow: hidden; }
            .header { background: linear-gradient(135deg, #5301ab, #3c007d); color: #ffffff; padding: 28px 32px; display: flex; justify-content: space-between; align-items: center; }
            .brand h1 { margin: 0; font-size: 24px; letter-spacing: 0.5px; }
            .brand p { margin: 4px 0 0; font-size: 12px; color: #e9d5ff; }
            .inv-meta { text-align: right; }
            .inv-meta .badge { display: inline-block; padding: 4px 12px; border-radius: 999px; font-size: 11px; font-weight: 700; background: rgba(255,255,255,0.2); margin-bottom: 6px; }
            .inv-meta p { margin: 2px 0; font-size: 12px; color: #f3e8ff; }
            .body { padding: 32px; }
            .grid { display: flex; justify-content: space-between; gap: 24px; margin-bottom: 28px; padding-bottom: 20px; border-bottom: 1px solid #f3f4f6; }
            .label { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 0.8px; color: #6b7280; margin-bottom: 4px; }
            .val { font-size: 14px; font-weight: 700; color: #111827; margin: 0; }
            .sub { font-size: 12px; color: #6b7280; margin: 3px 0 0; }
            table { width: 100%; border-collapse: collapse; margin-bottom: 24px; }
            th { text-align: left; font-size: 11px; text-transform: uppercase; letter-spacing: 0.6px; color: #6b7280; padding: 12px; background: #f9fafb; border-bottom: 1px solid #e5e7eb; }
            td { padding: 14px 12px; font-size: 13px; border-bottom: 1px solid #f3f4f6; }
            .right { text-align: right; }
            .totals { width: 280px; margin-left: auto; }
            .totals-row { display: flex; justify-content: space-between; padding: 6px 0; font-size: 13px; color: #4b5563; }
            .totals-row.credit { color: #059669; font-weight: 600; }
            .totals-row.grand { border-top: 2px solid #e5e7eb; margin-top: 8px; padding-top: 12px; font-size: 16px; font-weight: 800; color: #5301ab; }
            .footer { background: #faf8ff; padding: 18px 32px; font-size: 11px; color: #6b7280; display: flex; justify-content: space-between; border-top: 1px solid #ede9fe; }
            @media print {
              body { padding: 0; }
              .card { border: none; }
            }
          </style>
        </head>
        <body>
          <div class="card">
            <div class="header">
              <div class="brand">
                <h1>ZORO CARE</h1>
                <p>Your Health Partner for Life • Subscription Receipt</p>
              </div>
              <div class="inv-meta">
                <div class="badge">${inv.payment_status.toUpperCase()} • ${inv.status.toUpperCase()}</div>
                <p><strong>Invoice:</strong> ${inv.invoice_id}</p>
                <p><strong>Issued:</strong> ${formatDate(inv.created_at || inv.start_date)}</p>
              </div>
            </div>
            <div class="body">
              <div class="grid">
                <div>
                  <div class="label">Billed To</div>
                  <p class="val">${customerName}</p>
                  ${customerEmail ? `<p class="sub">${customerEmail}</p>` : ''}
                </div>
                <div style="text-align:right;">
                  <div class="label">Coverage Period</div>
                  <p class="val">${formatDate(inv.start_date)} – ${formatDate(inv.end_date)}</p>
                  <p class="sub">Billing Cycle: ${inv.billing_cycle} • ${inv.family_access}</p>
                </div>
              </div>

              <table>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>Coverage</th>
                    <th class="right">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td>
                      <strong>${inv.plan_name}</strong><br />
                      <span style="font-size:11px;color:#6b7280;">Zoro Care India Annual Healthcare Membership</span>
                    </td>
                    <td>${inv.family_access}</td>
                    <td class="right"><strong>₹${originalPrice.toLocaleString('en-IN')}</strong></td>
                  </tr>
                </tbody>
              </table>

              <div class="totals">
                <div class="totals-row">
                  <span>Plan Subtotal</span>
                  <span>₹${originalPrice.toLocaleString('en-IN')}</span>
                </div>
                ${
                  creditApplied > 0
                    ? `<div class="totals-row credit">
                         <span>Prorated Credit Applied</span>
                         <span>-₹${creditApplied.toLocaleString('en-IN')}</span>
                       </div>`
                    : ''
                }
                <div class="totals-row grand">
                  <span>Total ${inv.payment_status === 'Paid' ? 'Paid' : 'Due'}</span>
                  <span>₹${netAmount.toLocaleString('en-IN')}</span>
                </div>
              </div>
            </div>
            <div class="footer">
              <span>This is a computer-generated receipt and requires no signature.</span>
              <span>support@zorocare.in</span>
            </div>
          </div>
        </body>
      </html>
    `;

    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    document.body.appendChild(iframe);

    const doc = iframe.contentWindow?.document;
    if (!doc) {
      document.body.removeChild(iframe);
      showToast('Unable to generate receipt. Please try again.');
      return;
    }

    doc.open();
    doc.write(receiptHtml);
    doc.close();

    setTimeout(() => {
      iframe.contentWindow?.focus();
      iframe.contentWindow?.print();
      setTimeout(() => {
        if (document.body.contains(iframe)) {
          document.body.removeChild(iframe);
        }
      }, 1500);
    }, 250);
  };

  // Compute live proration preview for the confirmation modal
  const getModalPricingPreview = () => {
    if (!selectedPlanForModal) {
      return { isUpgrade: true, remainingDays: 0, credit: 0, netPayable: 0 };
    }
    if (!activeSub) {
      return {
        isUpgrade: true,
        remainingDays: 0,
        credit: 0,
        netPayable: selectedPlanForModal.annualPrice
      };
    }

    const activePlanPrice =
      plans.find((p) => p.id === activeSub.plan_id)?.annualPrice ?? Number(activeSub.amount);
    const isUpgrade = selectedPlanForModal.annualPrice > activePlanPrice;
    const remainingDays = getRemainingDays(activeSub.end_date);
    const credit = Math.min(activePlanPrice, Math.round((remainingDays / 365) * activePlanPrice));
    const netPayable =
      isUpgrade && switchMode === 'immediate_upgrade'
        ? Math.max(0, selectedPlanForModal.annualPrice - credit)
        : selectedPlanForModal.annualPrice;

    return { isUpgrade, remainingDays, credit, netPayable };
  };

  const modalPricing = getModalPricingPreview();

  const renderCellValue = (val: string | boolean, isPriceRow: boolean, planId: PlanId) => {
    if (val === true) {
      return (
        <span className="inline-flex items-center justify-center w-5 h-5 rounded-md bg-emerald-500 text-white shadow-xs">
          <FiCheck className="w-3.5 h-3.5 stroke-[3]" />
        </span>
      );
    }

    if (typeof val === 'string' && val.startsWith('check:')) {
      const text = val.replace('check:', '');
      return (
        <span className="inline-flex items-center justify-center gap-1.5 font-bold text-gray-800">
          <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-emerald-500 text-white shrink-0">
            <FiCheck className="w-3 h-3 stroke-[3]" />
          </span>
          <span>{text}</span>
        </span>
      );
    }

    if (val === '—') {
      return <span className="text-gray-300 font-bold">—</span>;
    }

    if (isPriceRow) {
      const isPurple = planId === 'base' || planId === 'premium';
      return (
        <span className={`font-heading text-lg font-black ${isPurple ? 'text-[#5301ab]' : 'text-[#ea580c]'}`}>
          {val}
        </span>
      );
    }

    return <span className="font-semibold text-gray-800">{val}</span>;
  };

  const getStatusBadgeStyle = (status: SubscriptionRecord['status']) => {
    switch (status) {
      case 'Active':
        return 'bg-emerald-50 text-emerald-700 border-emerald-100';
      case 'Scheduled':
        return 'bg-purple-50 text-[#5301ab] border-purple-200';
      case 'Upgraded':
        return 'bg-blue-50 text-blue-700 border-blue-100';
      case 'Cancelled':
        return 'bg-red-50 text-red-600 border-red-100';
      default:
        return 'bg-gray-100 text-gray-500 border-gray-200';
    }
  };

  return (
    <div className="w-full space-y-7 pb-10 animate-in fade-in duration-500">
      {/* Toast Notification */}
      {toastMsg && (
        <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 px-5 py-3.5 rounded-2xl flex items-center justify-between shadow-sm animate-in slide-in-from-top-4 duration-300">
          <div className="flex items-center gap-3">
            <FiCheckCircle className="w-5 h-5 text-emerald-600 shrink-0" />
            <span className="text-[13px] font-bold">{toastMsg}</span>
          </div>
          <button onClick={() => setToastMsg('')} className="text-emerald-600 hover:text-emerald-800">
            <FiX className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Plan Switch / Upgrade Confirmation Modal */}
      {selectedPlanForModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-gray-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-3xl p-6 sm:p-7 max-w-md w-full shadow-2xl border border-gray-100 relative space-y-5 animate-in zoom-in-95 duration-200">
            <button
              onClick={() => setSelectedPlanForModal(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-gray-400 hover:text-gray-600 hover:bg-gray-100 transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3.5">
              <div className="w-11 h-11 rounded-2xl bg-purple-100 text-[#5301ab] flex items-center justify-center shrink-0">
                <FiAward className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-heading text-[18px] font-bold text-gray-900">
                  {!activeSub
                    ? `Activate ${selectedPlanForModal.name} Plan`
                    : modalPricing.isUpgrade
                    ? `Upgrade to ${selectedPlanForModal.name} Plan`
                    : `Schedule Switch to ${selectedPlanForModal.name} Plan`}
                </h3>
                <p className="text-[12px] text-gray-500 font-medium">
                  {selectedPlanForModal.tagline}
                </p>
              </div>
            </div>

            {/* Active Plan Notice + Switch Mode Selector */}
            {activeSub && (
              <div className="space-y-2.5">
                {modalPricing.isUpgrade ? (
                  <div className="grid grid-cols-1 gap-2">
                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        switchMode === 'immediate_upgrade'
                          ? 'bg-[#f5f3ff] border-[#5301ab]'
                          : 'bg-gray-50/70 border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="switchMode"
                        checked={switchMode === 'immediate_upgrade'}
                        onChange={() => setSwitchMode('immediate_upgrade')}
                        className="mt-1 accent-[#5301ab]"
                      />
                      <div className="text-[12px]">
                        <p className="font-bold text-gray-900">Upgrade Immediately (Prorated Credit)</p>
                        <p className="text-gray-500 font-medium mt-0.5">
                          Get ₹{modalPricing.credit.toLocaleString('en-IN')} credit for your {modalPricing.remainingDays} unused days and unlock {selectedPlanForModal.name} right now.
                        </p>
                      </div>
                    </label>

                    <label
                      className={`flex items-start gap-3 p-3.5 rounded-2xl border cursor-pointer transition-all ${
                        switchMode === 'schedule_after_current'
                          ? 'bg-[#f5f3ff] border-[#5301ab]'
                          : 'bg-gray-50/70 border-gray-200'
                      }`}
                    >
                      <input
                        type="radio"
                        name="switchMode"
                        checked={switchMode === 'schedule_after_current'}
                        onChange={() => setSwitchMode('schedule_after_current')}
                        className="mt-1 accent-[#5301ab]"
                      />
                      <div className="text-[12px]">
                        <p className="font-bold text-gray-900">Switch After Current Plan Ends</p>
                        <p className="text-gray-500 font-medium mt-0.5">
                          Keep {activeSub.plan_name} until {formatDate(activeSub.end_date)}, then start {selectedPlanForModal.name}.
                        </p>
                      </div>
                    </label>
                  </div>
                ) : (
                  <div className="rounded-2xl bg-amber-50 border border-amber-200/80 p-3.5 text-[12px] text-amber-900 flex items-start gap-2.5">
                    <FiClock className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                    <p className="font-medium leading-relaxed">
                      Your <strong>{activeSub.plan_name}</strong> is active until{' '}
                      <strong>{formatDate(activeSub.end_date)}</strong> ({modalPricing.remainingDays} days left).
                      To protect your remaining benefits, the switch to <strong>{selectedPlanForModal.name}</strong> will be scheduled to start automatically after your current plan ends.
                    </p>
                  </div>
                )}
              </div>
            )}

            {/* Pricing Breakdown */}
            <div className="bg-gray-50 rounded-2xl p-4 border border-gray-100 space-y-2.5 text-[13px]">
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium">Selected Plan</span>
                <span className="font-bold text-gray-900">{selectedPlanForModal.name} Plan</span>
              </div>
              <div className="flex items-center justify-between">
                <span className="text-gray-500 font-medium">Annual Price</span>
                <span className="font-bold text-gray-900">
                  ₹{selectedPlanForModal.annualPrice.toLocaleString('en-IN')}
                </span>
              </div>
              {activeSub && modalPricing.isUpgrade && switchMode === 'immediate_upgrade' && modalPricing.credit > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span className="font-semibold">Unused Plan Credit ({modalPricing.remainingDays}d)</span>
                  <span className="font-bold">-₹{modalPricing.credit.toLocaleString('en-IN')}</span>
                </div>
              )}
              <div className="flex items-center justify-between pt-2.5 border-t border-gray-200/70">
                <span className="text-gray-700 font-bold">
                  {activeSub && (!modalPricing.isUpgrade || switchMode === 'schedule_after_current')
                    ? `Due on ${formatDate(activeSub.end_date)}`
                    : 'Total Payable Now'}
                </span>
                <span className="font-heading text-xl font-black text-[#5301ab]">
                  ₹{modalPricing.netPayable.toLocaleString('en-IN')}
                </span>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-1">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setSelectedPlanForModal(null)}
                className="px-4 py-2.5 rounded-xl text-[13px] font-bold text-gray-600 hover:bg-gray-100"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmPlanChange}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#5301ab] hover:bg-[#43008a] disabled:opacity-60 text-white text-[13px] font-bold shadow-md shadow-[#5301ab]/20 transition-all"
              >
                {submitting ? (
                  <>
                    <FiLoader className="w-4 h-4 animate-spin" /> Processing...
                  </>
                ) : activeSub && (!modalPricing.isUpgrade || switchMode === 'schedule_after_current') ? (
                  <>
                    <FiCalendar className="w-4 h-4" /> Schedule Switch
                  </>
                ) : (
                  <>
                    <FiCreditCard className="w-4 h-4" /> Confirm & Activate
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* =========================================================
          1. PREMIUM HERO BANNER (ACTIVE MEMBERSHIP)
         ========================================================= */}
      <div className="relative overflow-hidden rounded-[2rem] bg-gradient-to-br from-[#5301ab] via-[#6610c7] to-[#3c007d] text-white p-6 sm:p-8 lg:p-9 shadow-[0_14px_38px_-12px_rgba(83,1,171,0.45)]">
        <div className="pointer-events-none absolute -top-24 -right-20 w-80 h-80 rounded-full bg-[#fd5800]/25 blur-3xl" />
        <div className="pointer-events-none absolute -bottom-24 left-1/4 w-72 h-72 rounded-full bg-purple-400/20 blur-3xl" />

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          <div className="space-y-3 max-w-xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md border border-white/15 text-[11px] font-bold tracking-wide">
              <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
              <span>Your Health Partner for Life • Zoro Care India</span>
            </div>

            <h1 className="font-heading text-2xl sm:text-3xl lg:text-[34px] font-extrabold tracking-tight leading-tight">
              Care for Today. <span className="text-orange-300">Confidence for Tomorrow.</span>
            </h1>
            <p className="text-[14px] text-purple-100/90 font-medium leading-relaxed">
              Comprehensive healthcare. Personalized support. A healthier, happier you and your family.
            </p>
          </div>

          {/* Right Glassmorphic Active Plan Card */}
          <div className="bg-white/10 backdrop-blur-xl rounded-2xl p-5 border border-white/15 w-full xl:w-auto xl:min-w-[390px] space-y-4">
            {loading ? (
              <div className="flex items-center justify-center py-6 gap-2 text-purple-100 text-[13px] font-semibold">
                <FiLoader className="w-4 h-4 animate-spin" /> Loading membership...
              </div>
            ) : activeSub ? (
              <>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center">
                      <FiShield className="w-5 h-5 text-orange-300" />
                    </div>
                    <div>
                      <p className="text-[11px] font-medium text-purple-200">Current Active Plan</p>
                      <p className="text-[15px] font-extrabold text-white">{activeSub.plan_name}</p>
                    </div>
                  </div>
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-emerald-400/20 text-emerald-300 text-[11px] font-bold">
                    <FiCheckCircle className="w-3 h-3" /> Active ({getRemainingDays(activeSub.end_date)}d left)
                  </span>
                </div>

                <div className="grid grid-cols-2 divide-x divide-white/15 pt-3 border-t border-white/15">
                  <div className="pr-4">
                    <p className="text-[11px] font-medium text-purple-200">Valid Until</p>
                    <p className="text-[14px] font-extrabold text-white mt-1 inline-flex items-center gap-1.5">
                      <FiCalendar className="w-3.5 h-3.5 text-orange-300" /> {formatDate(activeSub.end_date)}
                    </p>
                  </div>
                  <div className="pl-4">
                    <p className="text-[11px] font-medium text-purple-200">Annual Rate</p>
                    <p className="font-heading text-xl font-black text-white mt-0.5 leading-none">
                      ₹{Number(activeSub.original_amount || activeSub.amount).toLocaleString('en-IN')}
                      <span className="text-[11px] font-semibold text-purple-200"> / year</span>
                    </p>
                  </div>
                </div>
              </>
            ) : (
              <div className="space-y-2 py-2">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-orange-400/20 text-orange-300 flex items-center justify-center">
                    <FiAlertCircle className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-[14px] font-extrabold text-white">No Active Subscription</p>
                    <p className="text-[11px] text-purple-200 font-medium">
                      Select any plan below to activate your annual membership.
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Scheduled Switch Banner (if user has a queued plan) */}
      {scheduledSub && (
        <div className="bg-purple-50 border border-purple-200 rounded-2xl px-5 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start sm:items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-white text-[#5301ab] shadow-xs flex items-center justify-center shrink-0">
              <FiClock className="w-4 h-4" />
            </div>
            <div className="text-[13px]">
              <p className="font-extrabold text-gray-900">
                Upcoming Plan Switch Scheduled: {scheduledSub.plan_name}
              </p>
              <p className="text-[12px] text-gray-600 font-medium">
                Starts automatically on <strong>{formatDate(scheduledSub.start_date)}</strong> (₹{Number(scheduledSub.amount).toLocaleString('en-IN')}/year) after your current plan finishes.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={cancellingScheduled}
            onClick={handleCancelScheduled}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-white hover:bg-red-50 border border-red-200 text-red-600 text-[12px] font-bold transition-colors shrink-0 self-start sm:self-auto"
          >
            <FiTrash2 className="w-3.5 h-3.5" />
            {cancellingScheduled ? 'Cancelling...' : 'Cancel Switch'}
          </button>
        </div>
      )}

      {/* API Error Banner */}
      {apiError && (
        <div className="bg-red-50 border border-red-200 text-red-700 px-5 py-3.5 rounded-2xl text-[13px] font-semibold flex items-center justify-between">
          <span>{apiError}</span>
          <button onClick={fetchSubscriptionData} className="underline font-bold">Retry</button>
        </div>
      )}

      {/* =========================================================
          2. COMPLETE 4-PLAN COMPARISON MATRIX
         ========================================================= */}
      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_8px_30px_-12px_rgba(83,1,171,0.1)] overflow-hidden">
        <div className="w-full overflow-x-auto">
          <table className="w-full border-collapse min-w-[920px]">
            <thead>
              <tr>
                <th className="w-[28%] bg-[#3c007d] text-white text-left p-5 align-middle border-r border-white/10">
                  <p className="font-heading text-lg font-extrabold tracking-tight">Benefits</p>
                  <p className="text-[11px] text-purple-200 font-medium mt-0.5">
                    Compare all 31 healthcare & AI features
                  </p>
                </th>

                {plans.map((plan) => {
                  const isCurrent = activeSub?.plan_id === plan.id;
                  const isScheduled = scheduledSub?.plan_id === plan.id;
                  return (
                    <th
                      key={plan.id}
                      className={`w-[18%] ${plan.headerBg} text-white p-5 text-center align-top border-r border-white/15 last:border-r-0 relative`}
                    >
                      {isCurrent ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#5301ab] text-[10px] font-extrabold mb-2 shadow-sm">
                          <FiCheckCircle className="w-3 h-3 text-emerald-600" /> Active Plan
                        </span>
                      ) : isScheduled ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-[#5301ab] text-[10px] font-extrabold mb-2 shadow-sm">
                          <FiClock className="w-3 h-3" /> Scheduled
                        </span>
                      ) : plan.badge ? (
                        <span className="inline-block px-2.5 py-0.5 rounded-full bg-white/20 backdrop-blur-sm text-white text-[10px] font-extrabold mb-2">
                          {plan.badge}
                        </span>
                      ) : (
                        <div className="h-[22px] mb-2" />
                      )}

                      <p className="font-heading text-xl font-extrabold leading-tight">{plan.name}</p>
                      <p className="text-[11px] text-white/90 font-medium mt-1 leading-snug">
                        {plan.tagline}
                      </p>
                    </th>
                  );
                })}
              </tr>
            </thead>

            <tbody className="divide-y divide-gray-100 text-[12px]">
              {benefitRows.map((row, idx) => {
                const isPriceRow = row.label === 'Annual Price';
                return (
                  <tr
                    key={row.label}
                    className={`transition-colors hover:bg-purple-50/30 ${
                      isPriceRow ? 'bg-gray-50/80' : idx % 2 === 0 ? 'bg-white' : 'bg-gray-50/30'
                    }`}
                  >
                    <td className="px-5 py-3 border-r border-gray-100">
                      <div className="flex items-center gap-2.5">
                        <span className="w-7 h-7 rounded-lg bg-purple-50 text-[#5301ab] flex items-center justify-center shrink-0">
                          {row.icon}
                        </span>
                        <span className="font-bold text-gray-900 leading-snug">{row.label}</span>
                      </div>
                    </td>

                    {plans.map((plan) => (
                      <td
                        key={`${row.label}-${plan.id}`}
                        className={`px-4 py-3 text-center border-r border-gray-100 last:border-r-0 ${plan.colBg}`}
                      >
                        {renderCellValue(row.values[plan.id], isPriceRow, plan.id)}
                      </td>
                    ))}
                  </tr>
                );
              })}

              {/* Action Row */}
              <tr className="bg-white border-t-2 border-gray-100">
                <td className="px-5 py-5 border-r border-gray-100">
                  <p className="text-[12px] font-extrabold text-gray-900">Choose Your Plan</p>
                  <p className="text-[11px] text-gray-500 font-medium mt-0.5">
                    Prorated upgrades • Safe scheduled switches
                  </p>
                </td>
                {plans.map((plan) => {
                  const isCurrent = activeSub?.plan_id === plan.id;
                  const isScheduled = scheduledSub?.plan_id === plan.id;
                  const activePlanPrice = activeSub
                    ? plans.find((p) => p.id === activeSub.plan_id)?.annualPrice ?? Number(activeSub.amount)
                    : 0;
                  const isUpgrade = activeSub ? plan.annualPrice > activePlanPrice : false;
                  const isOrange = plan.id === 'standard' || plan.id === 'ring_care';

                  return (
                    <td key={`cta-${plan.id}`} className={`px-4 py-5 text-center border-r border-gray-100 last:border-r-0 ${plan.colBg}`}>
                      {isCurrent ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-full bg-gray-100 text-gray-500 text-[12px] font-bold cursor-default"
                        >
                          Current Plan
                        </button>
                      ) : isScheduled ? (
                        <button
                          type="button"
                          disabled
                          className="w-full py-2.5 px-4 rounded-full bg-purple-100 text-[#5301ab] text-[12px] font-bold cursor-default"
                        >
                          Scheduled Next
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openSwitchModal(plan)}
                          className={`w-full py-2.5 px-4 rounded-full text-white text-[12px] font-bold inline-flex items-center justify-center gap-1.5 shadow-md transition-all ${
                            isOrange
                              ? 'bg-[#fd5800] hover:bg-[#e55000] shadow-[#fd5800]/25'
                              : 'bg-[#5301ab] hover:bg-[#43008a] shadow-[#5301ab]/20'
                          }`}
                        >
                          {!activeSub
                            ? `Select ${plan.name}`
                            : isUpgrade
                            ? `Upgrade to ${plan.name}`
                            : `Switch to ${plan.name}`}
                          <FiArrowRight className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </td>
                  );
                })}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* =========================================================
          3. 4 VALUE PILLARS
         ========================================================= */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            title: 'For Individuals & Families',
            desc: 'Care that grows with you.',
            icon: <FiUsers className="w-5 h-5" />,
            bg: 'bg-[#5301ab] text-white'
          },
          {
            title: 'Holistic Care',
            desc: 'Physical. Mental. Nutritional.',
            icon: <FiHeart className="w-5 h-5" />,
            bg: 'bg-[#fd5800] text-white'
          },
          {
            title: 'AI-Powered Personalization',
            desc: 'Smarter insights. Better decisions.',
            icon: <FiCpu className="w-5 h-5" />,
            bg: 'bg-[#5301ab] text-white'
          },
          {
            title: 'Trusted & Convenient',
            desc: 'Quality care, anytime, anywhere.',
            icon: <FiShield className="w-5 h-5" />,
            bg: 'bg-[#fd5800] text-white'
          }
        ].map((pillar) => (
          <div
            key={pillar.title}
            className="bg-white rounded-3xl border border-gray-100 p-5 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] flex items-center gap-3.5"
          >
            <div className={`w-11 h-11 rounded-full flex items-center justify-center shrink-0 shadow-sm ${pillar.bg}`}>
              {pillar.icon}
            </div>
            <div>
              <h3 className="font-heading text-[13px] font-extrabold text-gray-900 leading-tight">
                {pillar.title}
              </h3>
              <p className="text-[11px] text-gray-500 font-medium mt-0.5">{pillar.desc}</p>
            </div>
          </div>
        ))}
      </div>

      {/* =========================================================
          4. BILLING & INVOICE HISTORY (LIVE FROM DB + WORKING PDF)
         ========================================================= */}
      <div className="bg-white rounded-[2rem] border border-gray-100 shadow-[0_6px_24px_-12px_rgba(0,0,0,0.05)] p-6 sm:p-7">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-purple-50 text-[#5301ab] flex items-center justify-center">
              <FiCreditCard className="w-5 h-5" />
            </div>
            <div>
              <h3 className="font-heading text-[17px] font-extrabold text-gray-900">Billing History</h3>
              <p className="text-[12px] text-gray-500 font-medium">Download or print official receipts for your subscription payments.</p>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="py-10 flex items-center justify-center gap-2 text-gray-500 text-[13px] font-semibold">
            <FiLoader className="w-4 h-4 animate-spin text-[#5301ab]" /> Loading billing history...
          </div>
        ) : history.length === 0 ? (
          <div className="py-10 text-center bg-gray-50/70 rounded-2xl border border-dashed border-gray-200">
            <p className="text-[13px] font-semibold text-gray-500">
              No subscription invoices yet. Select a plan above to get started.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[640px]">
              <thead>
                <tr className="border-b border-gray-100 text-[11px] font-bold uppercase tracking-wider text-gray-400">
                  <th className="py-3 px-3">Invoice ID</th>
                  <th className="py-3 px-3">Plan</th>
                  <th className="py-3 px-3">Start Date</th>
                  <th className="py-3 px-3">Valid Until</th>
                  <th className="py-3 px-3">Amount</th>
                  <th className="py-3 px-3">Status</th>
                  <th className="py-3 px-3 text-right">Receipt</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-50 text-[13px]">
                {history.map((inv) => (
                  <tr key={inv.id} className="hover:bg-gray-50/70 transition-colors">
                    <td className="py-3.5 px-3 font-mono text-[12px] font-bold text-gray-900">{inv.invoice_id}</td>
                    <td className="py-3.5 px-3">
                      <p className="font-semibold text-gray-800">{inv.plan_name}</p>
                      {Number(inv.credit_applied || 0) > 0 && (
                        <p className="text-[10px] font-bold text-emerald-600 mt-0.5">
                          Prorated credit: -₹{Number(inv.credit_applied).toLocaleString('en-IN')}
                        </p>
                      )}
                    </td>
                    <td className="py-3.5 px-3 text-gray-500 font-medium">{formatDate(inv.start_date)}</td>
                    <td className="py-3.5 px-3 text-gray-500 font-medium">{formatDate(inv.end_date)}</td>
                    <td className="py-3.5 px-3 font-bold text-gray-900">
                      ₹{Number(inv.amount).toLocaleString('en-IN')}
                    </td>
                    <td className="py-3.5 px-3">
                      <span
                        className={`px-2.5 py-1 rounded-full border text-[11px] font-bold ${getStatusBadgeStyle(inv.status)}`}
                      >
                        {inv.status}
                      </span>
                    </td>
                    <td className="py-3.5 px-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDownloadInvoicePdf(inv)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-purple-50 hover:bg-[#5301ab] text-[#5301ab] hover:text-white text-[11px] font-bold transition-all"
                      >
                        <FiDownload className="w-3.5 h-3.5" /> PDF
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
};

export default UserSubscriptionCom;