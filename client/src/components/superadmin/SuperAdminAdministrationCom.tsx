import SurfaceDialog from '../common/SurfaceDialog';
import { useState, useEffect, useCallback } from 'react';
import type { FC, ReactNode } from 'react';
import {
  FiUsers, FiShield, FiAward, FiUser,
  FiPlus, FiUserPlus, FiClock,
  FiSearch, FiFilter, FiDownload, FiEdit2, FiTrash2,
  FiCheckCircle, FiActivity, FiBriefcase, FiGrid, FiFileText,
  FiArrowLeft, FiShare2, FiCopy, FiCheck, FiKey, FiExternalLink, FiX
} from 'react-icons/fi';

import Button from '../common/Button';
import Input from '../common/Input';
import ToggleSwitch from '../common/ToggleSwitch';

import type { AdminUser, ActivityItem } from '../../types/accounts';
import { administrators as accountService, listActivities } from '../../services/accountService';
import { errorMessage, knownPermissions, setPermissionsTo } from '../../utils/accountForm';

interface KPI {
  title: string;
  value: string;
  subtitle: string;
  icon: ReactNode;
  color: string;
  bg: string;
}

interface CredentialShareModalData {
  name: string;
  email: string;
  password?: string;
  role: string;
  loginUrl: string;
}

const defaultPermissions = {
  viewDashboard: true,
  manageUsers: true,
  onboardUsers: true,
  manageInsurance: true,
  manageCorporate: true,
  manageServices: true,
  createClinic: true,
  clinicDashboard: true,
  clinicBookings: true,
  clinicCheckups: true,
  clinicReports: true,
  clinicSettings: true
};

const SuperAdminAdministrationCom: FC = () => {
  const [viewMode, setViewMode] = useState<'list' | 'create' | 'edit'>('list');
  const [adminUsers, setAdminUsers] = useState<AdminUser[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [activitiesLoading, setActivitiesLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [searchQuery, setSearchQuery] = useState('');

  // Share Credentials Modal state
  const [shareData, setShareData] = useState<CredentialShareModalData | null>(null);
  const [copied, setCopied] = useState(false);

  // Form State
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    password: '',
    confirmPassword: '',
    role: 'Admin',
    status: 'Active'
  });
  const [permissions, setPermissions] = useState(defaultPermissions);
  const [editId, setEditId] = useState<number | null>(null);


  const fetchAdmins = useCallback(async (signal?: AbortSignal) => {
    setLoading(true);
    try {

      const data = await accountService.list(signal);
      if (!signal?.aborted && data.success) {
        setAdminUsers(data.data);
      }
    } catch (err) {
      if (!signal?.aborted) setError(errorMessage(err, 'Failed to fetch admins:'));
    } finally {
      if (!signal?.aborted) setLoading(false);
    }
  }, []);

  const fetchActivities = useCallback(async (signal?: AbortSignal) => {
    setActivitiesLoading(true);
    try {
      const data = await listActivities(signal);
      if (!signal?.aborted && data.success) {
        setActivities(data.data);
      }
    } catch (err) {
      if (!signal?.aborted) setError(errorMessage(err, 'Failed to fetch security activities:'));
    } finally {
      if (!signal?.aborted) setActivitiesLoading(false);
    }
  }, []);

  useEffect(() => {
    if (viewMode !== 'list') return;
    const controller = new AbortController();
    queueMicrotask(() => {
      if (controller.signal.aborted) return;
      void fetchAdmins(controller.signal);
      void fetchActivities(controller.signal);
    });
    return () => controller.abort();
  }, [viewMode, fetchAdmins, fetchActivities]);

  const handleCreateClick = () => {
    setEditId(null);
    setFormData({
      name: '',
      email: '',
      phone: '',
      password: '',
      confirmPassword: '',
      role: 'Admin',
      status: 'Active'
    });
    setPermissions(defaultPermissions);
    setError('');
    setViewMode('create');
  };

  const handleEditClick = (user: AdminUser) => {
    setEditId(user.id);
    setFormData({
      name: user.name,
      email: user.email,
      phone: user.phone || '',
      password: '',
      confirmPassword: '',
      role: user.role,
      status: user.status
    });
    setPermissions(knownPermissions(defaultPermissions, user.permissions));
    setError('');
    setViewMode('edit');
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm('Are you sure you want to delete this admin user?')) return;
    try {
      const data = await accountService.remove(id);
      if (data.success) {
        fetchAdmins();
        fetchActivities();
      }
    } catch (err) {
      setError(errorMessage(err, 'Failed to delete admin:'));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (viewMode === 'create') {
      if (!formData.password) {
        setError('Password is required');
        return;
      }
      if (formData.password !== formData.confirmPassword) {
        setError('Passwords do not match');
        return;
      }
    }

    if (viewMode === 'edit' && formData.password && formData.password !== formData.confirmPassword) {
      setError('New passwords do not match');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone,
        password: formData.password || undefined,
        role: formData.role,
        status: formData.status,
        permissions
      };

      const data = await accountService.save(payload, viewMode === 'edit' ? editId : null);

      if (data.success) {
        const adminLoginUrl = `${window.location.origin}/admin-login`;

        // If newly created, prompt Super Admin with Credentials modal to easily copy and send
        if (viewMode === 'create') {
          setShareData({
            name: formData.name,
            email: formData.email,
            password: formData.password,
            role: formData.role,
            loginUrl: adminLoginUrl
          });
        }

        setViewMode('list');
      } else {
        setError(data.message || 'Operation failed');
      }
    } catch (err) {
      setError(errorMessage(err, 'Server connection failed'));
    } finally {
      setSaving(false);
    }
  };

  const handleShareExisting = (user: AdminUser) => {
    setShareData({
      name: user.name,
      email: user.email,
      role: user.role,
      loginUrl: `${window.location.origin}/admin-login`
    });
  };

  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggle = (key: keyof typeof defaultPermissions, value: boolean) => {
    setPermissions((prev) => ({ ...prev, [key]: value }));
  };

  const setAllPermissions = (value: boolean) => {
    setPermissions(setPermissionsTo(defaultPermissions, value));
  };

  const formatRelativeTime = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'Just now';
    if (diffInSeconds < 3600) return `${Math.floor(diffInSeconds / 60)} mins ago`;
    if (diffInSeconds < 86400) return `${Math.floor(diffInSeconds / 3600)} hours ago`;
    if (diffInSeconds < 172800) return 'Yesterday';
    return date.toLocaleDateString();
  };

  const filteredAdmins = adminUsers.filter((a) =>
    a.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
    a.role.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const kpiData: KPI[] = [
    { title: 'Total Admins', value: adminUsers.length.toString(), subtitle: 'All admin accounts', icon: <FiUsers className="w-6 h-6" />, color: 'text-purple-600', bg: 'bg-purple-100' },
    { title: 'Active Admins', value: adminUsers.filter(a => a.status === 'Active').length.toString(), subtitle: 'Active platform access', icon: <FiShield className="w-6 h-6" />, color: 'text-emerald-500', bg: 'bg-emerald-50' },
    { title: 'Super Admins', value: '2', subtitle: 'Full root access', icon: <FiAward className="w-6 h-6" />, color: 'text-orange-500', bg: 'bg-orange-50' },
    { title: 'Staff Admins', value: adminUsers.filter(a => a.role === 'Staff').length.toString(), subtitle: 'Restricted access', icon: <FiUser className="w-6 h-6" />, color: 'text-blue-500', bg: 'bg-blue-50' }
  ];

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'Super Admin': return 'bg-purple-100 text-app-link';
      case 'Admin': return 'bg-orange-100 text-orange-700';
      case 'Staff': return 'bg-blue-100 text-blue-600';
      case 'Viewer': return 'bg-emerald-100 text-emerald-600';
      default: return 'bg-app-subtle text-app-secondary';
    }
  };

  return (
    <div className="w-full space-y-4 animate-in fade-in duration-150 pb-10">
      {/* Share Credentials Modal */}
      {shareData && (
        <SurfaceDialog name="Share login details" onDismiss={() => setShareData(null)}>
          <div className="bg-app-surface rounded-lg p-4 sm:p-4 max-w-lg w-full shadow-sm border border-app-divider space-y-4 animate-in zoom-in-95 duration-200 relative">
            <button
              type="button"
              aria-label="Close login details"
              onClick={() => setShareData(null)}
              className="absolute top-5 right-5 p-2 rounded-full text-app-muted hover:text-app-secondary hover:bg-app-subtle transition-colors"
            >
              <FiX className="w-5 h-5" />
            </button>

            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-purple-100 text-app-link flex items-center justify-center shrink-0">
                <FiKey className="w-6 h-6" />
              </div>
              <div>
                <h3 className="text-[18px] font-bold text-app-text leading-tight">Admin Login Credentials</h3>
                <p className="text-[12px] text-app-muted mt-0.5">Share these details with {shareData.name}</p>
              </div>
            </div>

            <div className="bg-app-subtle p-4 rounded-lg border border-app-border space-y-3 font-mono text-[13px]">
              <div>
                <span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Login Portal URL</span>
                <span className="font-bold text-app-link break-all">{shareData.loginUrl}</span>
              </div>
              <div>
                <span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Admin Email</span>
                <span className="font-bold text-app-text">{shareData.email}</span>
              </div>
              {shareData.password ? (
                <div>
                  <span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Temporary Password</span>
                  <span className="font-bold text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">{shareData.password}</span>
                </div>
              ) : (
                <div className="text-[11px] text-app-muted font-sans italic">
                  Password encrypted. If forgotten, update the password via Edit Admin.
                </div>
              )}
              <div>
                <span className="text-[10px] uppercase font-bold text-app-muted block tracking-wider font-sans">Assigned Role</span>
                <span className="font-bold text-app-text font-sans">{shareData.role}</span>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-3 pt-2">
              <Button
                variant="primary"
                onClick={() => {
                  const message = `*Zorocare Platform Admin Access*\n\nLogin URL: ${shareData.loginUrl}\nEmail: ${shareData.email}${shareData.password ? `\nPassword: ${shareData.password}` : ''}\nRole: ${shareData.role}\n\nPlease change your password upon initial sign in.`;
                  copyToClipboard(message);
                }}
                className="w-full flex items-center justify-center gap-2 !py-3"
              >
                {copied ? <FiCheck className="w-4 h-4 text-emerald-300" /> : <FiCopy className="w-4 h-4" />}
                {copied ? 'Copied to Clipboard!' : 'Copy Credentials Message'}
              </Button>
              <Button
                variant="neutral"
                onClick={() => window.open(shareData.loginUrl, '_blank')}
                className="flex items-center justify-center gap-1.5"
              >
                <FiExternalLink className="w-4 h-4" /> Open Portal
              </Button>
            </div>
          </div>
        </SurfaceDialog>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="font-heading text-2xl font-bold text-app-text leading-tight">Admin Management</h2>
          <p className="text-[13px] text-app-muted font-medium mt-1">Create and manage admin users, credentials, roles and module permissions</p>
        </div>
        {viewMode === 'list' ? (
          <Button variant="primary" onClick={handleCreateClick} icon={<FiPlus className="w-4 h-4" />}>
            Create Admin
          </Button>
        ) : (
          <Button variant="neutral" onClick={() => setViewMode('list')} icon={<FiArrowLeft className="w-4 h-4" />}>
            Back to List
          </Button>
        )}
      </div>

      {/* KPIs */}
      <div className="metric-grid grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiData.map((kpi, idx) => (
          <div key={idx} className="bg-app-surface p-4 rounded-lg border border-app-divider shadow-none flex items-center gap-4 hover:shadow-sm transition-shadow">
            <div className={`w-12 h-12 rounded-lg flex items-center justify-center shrink-0 ${kpi.bg} ${kpi.color}`}>
              {kpi.icon}
            </div>
            <div>
              <p className="text-[11px] font-bold text-app-muted uppercase tracking-wider mb-0.5">{kpi.title}</p>
              <h3 className="font-heading text-[22px] font-bold text-app-text leading-none">{kpi.value}</h3>
              <p className="text-[11px] font-medium text-app-muted mt-1.5">{kpi.subtitle}</p>
            </div>
          </div>
        ))}
      </div>

      {/* List Mode View */}
      {viewMode === 'list' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start animate-in fade-in slide-in-from-bottom-4 duration-500">
          <div className="xl:col-span-9 bg-app-surface rounded-lg border border-app-divider shadow-none overflow-hidden">
            <div className="p-4 lg:p-4 border-b border-app-divider flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <h3 className="font-bold text-app-text text-lg">Platform Admins</h3>
                <p className="text-[13px] text-app-muted font-medium">Manage credentials, share portal access and configure permissions</p>
              </div>
              <div className="flex items-center gap-3">
                <div className="w-full sm:w-[260px]">
                  <Input
                    iconLeft={<FiSearch className="w-4 h-4 text-app-muted" />}
                    placeholder="Search by name, email or role..."
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    theme="purple"
                  />
                </div>
                <Button variant="neutral" className="!py-2.5 shrink-0" icon={<FiFilter className="w-4 h-4" />}>Filter</Button>
                <Button variant="neutral" className="!p-0 w-10 h-10 shrink-0" icon={<FiDownload className="w-4 h-4" />}>{null}</Button>
              </div>
            </div>

            <div className="w-full overflow-x-auto   [scrollbar-width:thin]">
              <table role="table" className="record-table w-full text-left border-collapse min-w-[850px]">
                <thead role="rowgroup">
                  <tr role="row" className="bg-app-subtle/50">
                    <th role="columnheader" scope="col" className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Name</th>
                    <th role="columnheader" scope="col" className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Email</th>
                    <th role="columnheader" scope="col" className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Role</th>
                    <th role="columnheader" scope="col" className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Status</th>
                    <th role="columnheader" scope="col" className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider">Last Login</th>
                    <th role="columnheader" scope="col" className="px-4 py-4 text-[11px] font-bold text-app-muted uppercase tracking-wider border-b border-app-divider text-center">Actions</th>
                  </tr>
                </thead>
                <tbody role="rowgroup" className="divide-y divide-app-divider">
                  {loading ? (
                    <tr role="row">
                      <td role="cell" colSpan={6} className="text-center py-4 text-app-muted text-[13px]">
                        Loading registered administrators...
                      </td>
                    </tr>
                  ) : filteredAdmins.length === 0 ? (
                    <tr role="row">
                      <td role="cell" colSpan={6} className="text-center py-4 text-app-muted text-[13px]">
                        No administrators found matching your search.
                      </td>
                    </tr>
                  ) : (
                    filteredAdmins.map((user) => (
                      <tr role="row" key={user.id} className="hover:bg-app-subtle/50 transition-colors group">
                        <td role="cell" data-label="Name" className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-3">
                            <div className="w-8 h-8 rounded-full bg-purple-100 text-app-link font-bold flex items-center justify-center text-[12px]">
                              {user.name.charAt(0).toUpperCase()}
                            </div>
                            <span className="text-[13px] font-bold text-app-text">{user.name}</span>
                          </div>
                        </td>
                        <td role="cell" data-label="Email" className="px-4 py-4 whitespace-nowrap text-[12px] font-medium text-app-muted">{user.email}</td>
                        <td role="cell" data-label="Role" className="px-4 py-4 whitespace-nowrap">
                          <span className={`px-3 py-1 rounded-full text-[11px] font-bold ${getRoleBadge(user.role)}`}>{user.role}</span>
                        </td>
                        <td role="cell" data-label="Status" className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center gap-1.5">
                            <span className={`w-2 h-2 rounded-full ${user.status === 'Active' ? 'bg-emerald-500' : 'bg-red-500'}`}></span>
                            <span className={`text-[12px] font-bold ${user.status === 'Active' ? 'text-emerald-600' : 'text-red-600'}`}>{user.status}</span>
                          </div>
                        </td>
                        <td role="cell" data-label="Last Login" className="px-4 py-4 whitespace-nowrap text-[12px] font-medium text-app-muted">
                          {user.last_login ? new Date(user.last_login).toLocaleDateString() : 'Never'}
                        </td>
                        <td role="cell" data-label="Actions" className="px-4 py-4 whitespace-nowrap">
                          <div className="flex items-center justify-center gap-2">
                            <Button
                              variant="neutral"
                              onClick={() => handleShareExisting(user)}
                              className="!p-0 w-7 h-7 text-app-muted hover:text-emerald-600"
                              title="Share Credentials & URL"
                              icon={<FiShare2 className="w-3.5 h-3.5" />}
                            >
                              {null}
                            </Button>
                            <Button
                              variant="neutral"
                              onClick={() => handleEditClick(user)}
                              className="!p-0 w-7 h-7 text-app-muted hover:text-app-link"
                              title="Edit Admin"
                              icon={<FiEdit2 className="w-3.5 h-3.5" />}
                            >
                              {null}
                            </Button>
                            <Button
                              variant="neutral"
                              onClick={() => handleDelete(user.id)}
                              className="!p-0 w-7 h-7 text-app-muted hover:text-red-500"
                              title="Delete Admin"
                              icon={<FiTrash2 className="w-3.5 h-3.5" />}
                            >
                              {null}
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-app-divider flex items-center justify-between text-[13px]">
              <span className="text-app-muted font-medium">Showing {filteredAdmins.length} of {adminUsers.length} administrators</span>
            </div>
          </div>

          {/* Live Recent Security Activity Panel */}
          <div className="xl:col-span-3 bg-app-surface p-4 rounded-lg border border-app-divider shadow-none h-full flex flex-col">
            <div className="flex items-center justify-between border-b border-app-divider pb-4 mb-4">
              <div className="flex items-center gap-2">
                <FiClock className="w-5 h-5 text-app-link" />
                <h3 className="font-bold text-app-text">Recent Security Activity</h3>
              </div>
              <button
                onClick={() => void fetchActivities()}
                className="text-[11px] font-bold text-app-link hover:underline"
              >
                Refresh
              </button>
            </div>

            <div className="flex-1 space-y-4">
              {activitiesLoading ? (
                <p className="text-[12px] text-app-muted text-center py-4">Fetching audit logs...</p>
              ) : activities.length === 0 ? (
                <p className="text-[12px] text-app-muted text-center py-4">No recent security activities recorded yet.</p>
              ) : (
                activities.map((act) => (
                  <div key={act.id} className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-full bg-purple-100 text-app-link font-bold text-[11px] flex items-center justify-center shrink-0">
                      {act.role === 'Super Admin' ? 'SA' : 'AD'}
                    </div>
                    <div>
                      <p className="text-[12px] text-app-secondary leading-tight">
                        <strong className="text-app-text">{act.admin_name}</strong>: {act.action}
                      </p>
                      <p className="text-[10px] text-app-muted font-medium mt-0.5">
                        {formatRelativeTime(act.created_at)}
                      </p>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Form */}
      {(viewMode === 'create' || viewMode === 'edit') && (
        <form onSubmit={handleSubmit} className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-start animate-in fade-in slide-in-from-right-8 duration-500">
          <div className="xl:col-span-4 bg-app-surface p-4 rounded-lg border border-app-divider shadow-none space-y-4">
            <div className="flex items-center gap-2 border-b border-app-divider pb-4">
              {viewMode === 'edit' ? <FiEdit2 className="w-5 h-5 text-app-link" /> : <FiUserPlus className="w-5 h-5 text-app-link" />}
              <h3 className="font-bold text-app-text text-[16px]">
                {viewMode === 'edit' ? 'Edit Admin Details' : 'Create New Admin'}
              </h3>
            </div>

            {error && (
              <div className="p-3 bg-red-50 text-red-600 text-[12px] font-bold rounded-xl text-center">
                {error}
              </div>
            )}

            <div className="space-y-4">
              <Input
                label="Full Name"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                required
                placeholder="Enter full name"
                theme="purple"
              />
              <Input
                label="Email Address"
                type="email"
                value={formData.email}
                onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                required
                placeholder="admin@zorocare.com"
                theme="purple"
              />
              <Input
                label="Mobile Number"
                type="tel"
                value={formData.phone}
                onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                prefix={<><span className="text-[13px]">🇮🇳</span><span className="text-[12px] font-semibold text-app-secondary">+91</span></>}
                placeholder="Enter contact number"
                theme="purple"
              />

              <Input
                label={viewMode === 'edit' ? 'New Password (leave blank to keep current)' : 'Password'}
                type="password"
                required={viewMode === 'create'}
                value={formData.password}
                onChange={(e) => setFormData({ ...formData, password: e.target.value })}
                placeholder="••••••••"
                theme="purple"
              />

              <Input
                label="Confirm Password"
                type="password"
                required={viewMode === 'create' || !!formData.password}
                value={formData.confirmPassword}
                onChange={(e) => setFormData({ ...formData, confirmPassword: e.target.value })}
                placeholder="••••••••"
                theme="purple"
              />

              <div className="space-y-2 pt-2">
                <Input
                  label="Role Selection"
                  value={formData.role}
                  onChange={(e) => setFormData({ ...formData, role: e.target.value })}
                  required
                  placeholder="Enter role (e.g., Admin, Staff, Editor)"
                  theme="purple"
                />
              </div>

              <div className="space-y-2 pt-2 mb-2">
                <label className="text-[12px] font-semibold text-app-secondary">Account Status</label>
                <div className="flex gap-4">
                  {['Active', 'Inactive'].map((status) => (
                    <label key={status} className="flex items-center gap-2 cursor-pointer">
                      <input
                        type="radio"
                        name="status"
                        checked={formData.status === status}
                        onChange={() => setFormData({ ...formData, status })}
                        className="w-4 h-4 text-app-link focus:ring-[#5301ab] border-app-border"
                      />
                      <span className="text-[13px] font-medium text-app-secondary">{status}</span>
                    </label>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="xl:col-span-8 bg-app-surface p-4 rounded-lg border border-app-divider shadow-none h-full flex flex-col">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 border-b border-app-divider pb-4">
              <div>
                <h3 className="font-bold text-app-text text-[16px]">Assign Module Permissions</h3>
                <p className="text-[12px] text-app-muted font-medium mt-0.5">Control which platform services and tabs this administrator can access</p>
              </div>
              <div className="flex items-center gap-3 text-[12px] font-semibold">
                <span className="text-app-muted">Quick Select:</span>
                <Button type="button" variant="secondary" onClick={() => setAllPermissions(true)} className="!px-3 !py-1.5 !text-[12px] !border-none !shadow-none !bg-app-selected hover:!bg-app-selected">All</Button>
                <Button type="button" variant="neutral" onClick={() => setAllPermissions(false)} className="!px-0 !py-0 !border-none !shadow-none !bg-transparent text-app-secondary hover:text-app-text">None</Button>
                <Button type="button" variant="neutral" onClick={() => setPermissions(defaultPermissions)} className="!px-0 !py-0 !border-none !shadow-none !bg-transparent text-app-secondary hover:text-app-text">Default</Button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 lg:gap-4 flex-1">
              {/* Column 1 */}
              <div className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px]"><FiGrid className="w-4 h-4 text-app-link" /> Dashboard</div>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">View Dashboard</span>
                      <ToggleSwitch aria-label="View Dashboard" checked={permissions.viewDashboard} onChange={(c) => handleToggle('viewDashboard', c)} theme="purple" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px]"><FiUsers className="w-4 h-4 text-app-link" /> User Management</div>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Manage Platform Users</span>
                      <ToggleSwitch aria-label="Manage Platform Users" checked={permissions.manageUsers} onChange={(c) => handleToggle('manageUsers', c)} theme="purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">User Onboard & Permissions</span>
                      <ToggleSwitch aria-label="User Onboard & Permissions" checked={permissions.onboardUsers} onChange={(c) => handleToggle('onboardUsers', c)} theme="purple" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px]"><FiShield className="w-4 h-4 text-app-link" /> Insurance Management</div>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Manage Insurance Brokers</span>
                      <ToggleSwitch aria-label="Manage Insurance Brokers" checked={permissions.manageInsurance} onChange={(c) => handleToggle('manageInsurance', c)} theme="purple" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 2 */}
              <div className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px]"><FiBriefcase className="w-4 h-4 text-orange-700" /> Corporate Management</div>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Manage Corporate Entities</span>
                      <ToggleSwitch aria-label="Manage Corporate Entities" checked={permissions.manageCorporate} onChange={(c) => handleToggle('manageCorporate', c)} theme="purple" />
                    </div>
                  </div>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px]"><FiFileText className="w-4 h-4 text-app-link" /> Service Hub</div>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Manage Services Catalog</span>
                      <ToggleSwitch aria-label="Manage Services Catalog" checked={permissions.manageServices} onChange={(c) => handleToggle('manageServices', c)} theme="purple" />
                    </div>
                  </div>
                </div>
              </div>

              {/* Column 3 */}
              <div className="space-y-4">
                <div className="space-y-4">
                  <div className="flex items-center gap-2 font-bold text-app-text text-[13px]"><FiActivity className="w-4 h-4 text-app-link" /> Medical Center</div>
                  <div className="space-y-3 pl-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Create a Clinic</span>
                      <ToggleSwitch aria-label="Create a Clinic" checked={permissions.createClinic} onChange={(c) => handleToggle('createClinic', c)} theme="purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Clinic Dashboard</span>
                      <ToggleSwitch aria-label="Clinic Dashboard" checked={permissions.clinicDashboard} onChange={(c) => handleToggle('clinicDashboard', c)} theme="purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Bookings Management</span>
                      <ToggleSwitch aria-label="Bookings Management" checked={permissions.clinicBookings} onChange={(c) => handleToggle('clinicBookings', c)} theme="purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Checkups Record</span>
                      <ToggleSwitch aria-label="Checkups Record" checked={permissions.clinicCheckups} onChange={(c) => handleToggle('clinicCheckups', c)} theme="purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Reports Access</span>
                      <ToggleSwitch aria-label="Reports Access" checked={permissions.clinicReports} onChange={(c) => handleToggle('clinicReports', c)} theme="purple" />
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-[12px] text-app-secondary font-medium">Clinic Settings</span>
                      <ToggleSwitch aria-label="Clinic Settings" checked={permissions.clinicSettings} onChange={(c) => handleToggle('clinicSettings', c)} theme="purple" />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-3 pt-6 mt-5 border-t border-app-divider">
              <Button type="button" variant="neutral" onClick={() => setViewMode('list')} className="px-4">Cancel</Button>
              <Button type="submit" variant="primary" disabled={saving} icon={saving ? undefined : <FiCheckCircle className="w-4 h-4" />}>
                {saving ? 'Saving...' : viewMode === 'edit' ? 'Save Changes' : 'Create & Share Credentials'}
              </Button>
            </div>
          </div>
        </form>
      )}
    </div>
  );
};

export default SuperAdminAdministrationCom;