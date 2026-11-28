import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Ban,
  Bell,
  Calendar,
  CheckCircle2,
  Clock,
  Cpu,
  Crown,
  Database,
  Download,
  FileText,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Palette,
  Plus,
  RefreshCw,
  Save,
  Search,
  Shield,
  ShieldAlert,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import type { AstroGyaanItem, SiteConfig } from '../types/kundli';
import type { AuthenticatedUserSummary } from './AuthScreen';

interface AdminControlPanelProps {
  currentUser: AuthenticatedUserSummary | null;
  onLogout?: () => void;
}

type AdminTab =
  | 'dashboard'
  | 'users'
  | 'security_center'
  | 'ai_control'
  | 'panchang_mgmt'
  | 'muhurat_mgmt'
  | 'pdf_mgmt'
  | 'notifications'
  | 'audit_logs'
  | 'branding_faqs';

interface UserRecord {
  email: string;
  name: string;
  mobile: string;
  emailVerified: boolean;
  mobileVerified: boolean;
  loginMethod: string;
  loginHistory: string[];
  lastActive: string;
  accountStatus: 'pending' | 'active' | 'suspended' | 'blocked';
  role: 'SUPER_ADMIN' | 'NORMAL_USER';
  isOwner: boolean;
  createdAt: string;
}

interface AuditRecord {
  id: number;
  timestamp: string;
  action: string;
  email: string;
  ip: string;
  success: boolean;
  details?: string;
}

interface SessionRecord {
  id: string;
  userEmail: string;
  role: 'SUPER_ADMIN' | 'NORMAL_USER';
  deviceInfo: string;
  ip: string;
  createdAt: string;
  lastSeen: string;
  expiresAt: number;
  isCurrent: boolean;
}

interface SecurityAlertRecord {
  id: number;
  timestamp: string;
  severity: 'info' | 'warning' | 'high';
  eventType: string;
  message: string;
  ip: string;
  acknowledged: boolean;
}

interface SecurityMetrics {
  totalUsers: number;
  verifiedUsers: number;
  pendingApprovals: number;
  activeUsers: number;
  restrictedUsers: number;
  activeSessions: number;
  unacknowledgedAlerts: number;
  savedProfilesCount: number;
  savedReportsCount: number;
  dbSizeBytes: number;
  lastBackupAt: string;
}

interface GlobalAccessState {
  maintenanceMode: boolean;
  allowRegistration: boolean;
  requireManualApproval: boolean;
  lastBackupAt: string;
}

const ACCENT_SWATCHES = ['#C6A15B', '#D97706', '#EA580C', '#059669', '#2563EB', '#9333EA'];

const JSON_HEADERS = {
  'Content-Type': 'application/json',
  'X-Requested-With': 'XMLHttpRequest',
};

export const AdminControlPanel: React.FC<AdminControlPanelProps> = ({
  currentUser,
  onLogout,
}) => {
  const { siteConfig, applyLocalSiteConfig } = useSiteConfig();

  const [activeTab, setActiveTab] = useState<AdminTab>('dashboard');
  const [draft, setDraft] = useState<SiteConfig>(siteConfig);
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [saveError, setSaveError] = useState('');

  // Overview metrics & global access
  const [metrics, setMetrics] = useState<SecurityMetrics | null>(null);
  const [globalAccess, setGlobalAccess] = useState<GlobalAccessState>({
    maintenanceMode: false,
    allowRegistration: true,
    requireManualApproval: false,
    lastBackupAt: '',
  });
  const [totpRequired, setTotpRequired] = useState(false);

  // User Management state
  const [usersList, setUsersList] = useState<UserRecord[]>([]);
  const [usersLoading, setUsersLoading] = useState(false);
  const [userSearch, setUserSearch] = useState('');
  const [userMsg, setUserMsg] = useState('');

  // Security Center state (Sessions, Alerts, Re-auth, 2FA, Passcode)
  const [sessionsList, setSessionsList] = useState<SessionRecord[]>([]);
  const [alertsList, setAlertsList] = useState<SecurityAlertRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditRecord[]>([]);
  const [auditLoading, setAuditLoading] = useState(false);

  const [reauthPassword, setReauthPassword] = useState('');
  const [newPasscode, setNewPasscode] = useState('');
  const [confirmNewPasscode, setConfirmNewPasscode] = useState('');
  const [securityMsg, setSecurityMsg] = useState('');
  const [securityErr, setSecurityErr] = useState('');

  // Owner 2FA setup
  const [pendingTotpSecret, setPendingTotpSecret] = useState('');
  const [pendingTotpUri, setPendingTotpUri] = useState('');
  const [totpVerifyCode, setTotpVerifyCode] = useState('');

  // Astro-Gyaan FAQ Builder state
  const [newFaqQHi, setNewFaqQHi] = useState('');
  const [newFaqAHi, setNewFaqAHi] = useState('');
  const [newFaqRefHi, setNewFaqRefHi] = useState('बृहत् पाराशर होरा शास्त्र (BPHS)');
  const [newFaqCat, setNewFaqCat] = useState<AstroGyaanItem['category']>('yogas_doshas');

  const [muhuratCategories, setMuhuratCategories] = useState([
    { id: 'vivah', nameHi: 'विवाह मुहूर्त', nameEn: 'Marriage / Vivah', enabled: true },
    { id: 'griha_pravesh', nameHi: 'गृह प्रवेश', nameEn: 'House Warming', enabled: true },
    { id: 'property_purchase', nameHi: 'भूमि / संपत्ति क्रय', nameEn: 'Property Purchase', enabled: true },
    { id: 'vehicle_purchase', nameHi: 'वाहन क्रय', nameEn: 'Vehicle Purchase', enabled: true },
    { id: 'namkaran', nameHi: 'नामकरण संस्कार', nameEn: 'Naming Ceremony', enabled: true },
    { id: 'mundan', nameHi: 'मुंडन संस्कार', nameEn: 'Tonsure / Mundan', enabled: true },
    { id: 'business_start', nameHi: 'व्यापार / दुकान आरंभ', nameEn: 'Business Launch', enabled: true },
    { id: 'vidyarambha', nameHi: 'विद्यारंभ संस्कार', nameEn: 'Education Start', enabled: true },
    { id: 'annaprashan', nameHi: 'अन्नप्राशन संस्कार', nameEn: 'First Rice Feeding', enabled: true },
    { id: 'karnavedha', nameHi: 'कर्णवेध संस्कार', nameEn: 'Ear Piercing', enabled: true },
    { id: 'upanyana', nameHi: 'उपनयन / जनेऊ', nameEn: 'Sacred Thread', enabled: true },
    { id: 'swarna_purchase', nameHi: 'स्वर्ण / आभूषण क्रय', nameEn: 'Gold / Jewelry', enabled: true },
  ]);

  useEffect(() => {
    setDraft(siteConfig);
  }, [siteConfig]);

  const fetchOverview = useCallback(async () => {
    try {
      const res = await fetch('/api/admin/status', {
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        if (data.metrics) setMetrics(data.metrics);
        if (data.globalSettings) setGlobalAccess(data.globalSettings);
        setTotpRequired(Boolean(data.totpRequired));
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchUsers = useCallback(async () => {
    setUsersLoading(true);
    try {
      const res = await fetch('/api/admin/users-detailed', {
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setUsersList(data.users || []);
      }
    } catch {
      // ignore
    } finally {
      setUsersLoading(false);
    }
  }, []);

  const fetchSecurityData = useCallback(async () => {
    try {
      const [sessRes, alertRes] = await Promise.all([
        fetch('/api/admin/sessions', {
          credentials: 'include',
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
          cache: 'no-store',
        }),
        fetch('/api/admin/security-alerts', {
          credentials: 'include',
          headers: { 'X-Requested-With': 'XMLHttpRequest' },
          cache: 'no-store',
        }),
      ]);
      if (sessRes.ok) {
        const sData = await sessRes.json();
        setSessionsList(sData.sessions || []);
      }
      if (alertRes.ok) {
        const aData = await alertRes.json();
        setAlertsList(aData.alerts || []);
      }
    } catch {
      // ignore
    }
  }, []);

  const fetchAuditLogs = useCallback(async () => {
    setAuditLoading(true);
    try {
      const res = await fetch('/api/admin/audit-logs', {
        credentials: 'include',
        headers: { 'X-Requested-With': 'XMLHttpRequest' },
        cache: 'no-store',
      });
      if (res.ok) {
        const data = await res.json();
        setAuditLogs(data.auditLogs || []);
      }
    } catch {
      // ignore
    } finally {
      setAuditLoading(false);
    }
  }, []);

  useEffect(() => {
    void fetchOverview();
  }, [fetchOverview]);

  useEffect(() => {
    if (activeTab === 'dashboard') {
      void fetchOverview();
    } else if (activeTab === 'users') {
      void fetchUsers();
    } else if (activeTab === 'security_center') {
      void fetchOverview();
      void fetchSecurityData();
    } else if (activeTab === 'audit_logs') {
      void fetchAuditLogs();
    }
  }, [activeTab, fetchOverview, fetchUsers, fetchSecurityData, fetchAuditLogs]);

  const handleUpdateUserStatus = async (
    email: string,
    status: 'active' | 'suspended' | 'blocked'
  ) => {
    setUserMsg('');
    try {
      const res = await fetch('/api/admin/users/status', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ email, status }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUserMsg(`त्रुटि: ${data.error || 'स्थिति बदली नहीं जा सकी।'}`);
        return;
      }
      setUserMsg(`सफलता: ${email} की खाता स्थिति '${status}' कर दी गई।`);
      setUsersList(data.users || []);
      void fetchOverview();
    } catch {
      setUserMsg('सर्वर से संपर्क करने में समस्या आई।');
    }
  };

  const handleDeleteNormalUser = async (email: string) => {
    setUserMsg('');
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(email)}`, {
        method: 'DELETE',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ currentPassword: reauthPassword.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setUserMsg(
          data.code === 'REAUTH_REQUIRED'
            ? 'इस कार्य के लिए Security Center में वर्तमान ओनर पासवर्ड से पुनः सत्यापन करें।'
            : `त्रुटि: ${data.error || 'यूजर हटाया नहीं जा सका।'}`
        );
        return;
      }
      setUserMsg(`खाता ${email} व उसका डेटा सुरक्षित रूप से हटा दिया गया।`);
      setUsersList(data.users || []);
      void fetchOverview();
    } catch {
      setUserMsg('सर्वर त्रुटि।');
    }
  };

  const handlePublishLiveUpdate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSaveError('');
    setSaveMessage('');

    try {
      const res = await fetch('/api/admin/site-config', {
        method: 'PUT',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          siteTitle: draft.siteTitle,
          taglineHi: draft.taglineHi,
          taglineEn: draft.taglineEn,
          logoUrl: draft.logoUrl,
          accentColor: draft.accentColor,
          announcementHi: draft.announcementHi,
          announcementEn: draft.announcementEn,
          featureToggles: draft.featureToggles,
          customFaqs: draft.customFaqs,
        }),
      });
      const data = (await res.json()) as { siteConfig?: SiteConfig; error?: string };
      if (!res.ok || !data.siteConfig) {
        setSaveError(data.error || 'अपडेट प्रकाशित करने में त्रुटि हुई।');
        return;
      }
      applyLocalSiteConfig(data.siteConfig);
      setSaveMessage(
        `Version v${data.siteConfig.configVersion} लाइव हो गया है! सभी उपयोगकर्ताओं को तुरंत प्रभाव से अपडेट दिखेगा।`
      );
    } catch {
      setSaveError('नेटवर्क त्रुटि: सर्वर से अपडेट सहेजा नहीं जा सका।');
    } finally {
      setSaving(false);
    }
  };

  const handleDownloadBackup = async () => {
    setSecurityErr('');
    setSecurityMsg('');
    try {
      const res = await fetch('/api/admin/backup', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ currentPassword: reauthPassword.trim() || undefined }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        setSecurityErr(
          errData.code === 'REAUTH_REQUIRED'
            ? 'बैकअप के लिए Security Center में वर्तमान पासवर्ड दर्ज कर पुनः सत्यापन करें।'
            : errData.error || 'बैकअप डाउनलोड करने में त्रुटि हुई।'
        );
        return;
      }
      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `apni-kundli-backup-${new Date().toISOString().slice(0, 10)}.db`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setSecurityMsg('डेटाबेस बैकअप सफलतापूर्वक डाउनलोड हो गया।');
      void fetchOverview();
    } catch {
      setSecurityErr('सर्वर से बैकअप प्राप्त नहीं हो सका।');
    }
  };

  const handleReauth = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityErr('');
    setSecurityMsg('');
    if (!reauthPassword.trim()) {
      setSecurityErr('कृपया वर्तमान ओनर पासवर्ड दर्ज करें।');
      return;
    }
    try {
      const res = await fetch('/api/admin/reauth', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ password: reauthPassword.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || 'पुनः सत्यापन विफल रहा।');
        return;
      }
      setSecurityMsg('ओनर सत्र 15 मिनट के लिए संवेदनशील कार्यों हेतु पुनः सत्यापित हो गया।');
    } catch {
      setSecurityErr('सर्वर त्रुटि।');
    }
  };

  const handleUpdatePasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityErr('');
    setSecurityMsg('');
    const p = newPasscode.trim();
    if (p.length < 8) {
      setSecurityErr('नया ओनर पासकोड कम से कम 8 अक्षरों का होना चाहिए।');
      return;
    }
    if (p !== confirmNewPasscode.trim()) {
      setSecurityErr('दोनों पासकोड मेल नहीं खा रहे हैं।');
      return;
    }

    try {
      const res = await fetch('/api/admin/passcode', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          passcode: p,
          currentPassword: reauthPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || 'पासकोड बदलने में विफलता।');
        return;
      }
      setSecurityMsg('ओनर पासकोड सफलतापूर्वक बदल गया व अन्य सभी सत्र समाप्त कर दिए गए!');
      setNewPasscode('');
      setConfirmNewPasscode('');
      void fetchSecurityData();
    } catch {
      setSecurityErr('सर्वर त्रुटि: पासकोड नहीं बदला जा सका।');
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setSecurityErr('');
    try {
      const res = await fetch('/api/admin/sessions/revoke', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ sessionId }),
      });
      const data = await res.json();
      if (res.ok) {
        setSessionsList(data.sessions || []);
        setSecurityMsg('चयनित सत्र समाप्त कर दिया गया।');
        void fetchOverview();
      }
    } catch {
      setSecurityErr('सत्र समाप्त नहीं हो सका।');
    }
  };

  const handleRevokeAllSessions = async () => {
    setSecurityErr('');
    setSecurityMsg('');
    try {
      const res = await fetch('/api/admin/sessions/revoke-all', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ currentPassword: reauthPassword.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || 'सभी सत्र समाप्त नहीं किए जा सके।');
        return;
      }
      setSessionsList(data.sessions || []);
      setSecurityMsg(`अन्य सभी सक्रिय सत्र (${data.revokedCount || 0}) समाप्त कर दिए गए।`);
      void fetchOverview();
    } catch {
      setSecurityErr('सर्वर त्रुटि।');
    }
  };

  const handleUpdateGlobalAccess = async (patch: Partial<GlobalAccessState>) => {
    setSecurityErr('');
    setSecurityMsg('');
    try {
      const res = await fetch('/api/admin/global-access', {
        method: 'PUT',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({
          ...patch,
          currentPassword: reauthPassword.trim() || undefined,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || 'ग्लोबल एक्सेस सेटिंग अपडेट नहीं हो सकी।');
        return;
      }
      setGlobalAccess(data.globalSettings);
      setSecurityMsg('ग्लोबल एक्सेस नियंत्रण सफलतापूर्वक अपडेट हो गया।');
    } catch {
      setSecurityErr('सर्वर त्रुटि।');
    }
  };

  const handleAckAlerts = async (id?: number) => {
    try {
      const res = await fetch('/api/admin/security-alerts/ack', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify(id ? { id } : {}),
      });
      if (res.ok) {
        const data = await res.json();
        setAlertsList(data.alerts || []);
        void fetchOverview();
      }
    } catch {
      // ignore
    }
  };

  const handleSetupTotp = async () => {
    setSecurityErr('');
    try {
      const res = await fetch('/api/admin/totp/setup', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ currentPassword: reauthPassword.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || '2FA सेटअप शुरू नहीं हो सका।');
        return;
      }
      setPendingTotpSecret(data.secret);
      setPendingTotpUri(data.otpauthUrl);
    } catch {
      setSecurityErr('सर्वर त्रुटि।');
    }
  };

  const handleEnableTotp = async (e: React.FormEvent) => {
    e.preventDefault();
    setSecurityErr('');
    try {
      const res = await fetch('/api/admin/totp/enable', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ secret: pendingTotpSecret, code: totpVerifyCode.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || '2FA कोड अमान्य है।');
        return;
      }
      setPendingTotpSecret('');
      setPendingTotpUri('');
      setTotpVerifyCode('');
      setTotpRequired(true);
      setSecurityMsg('ओनर 2FA सुरक्षा सफलतापूर्वक सक्रिय हो गई!');
    } catch {
      setSecurityErr('सर्वर त्रुटि।');
    }
  };

  const handleDisableTotp = async () => {
    setSecurityErr('');
    try {
      const res = await fetch('/api/admin/totp/disable', {
        method: 'POST',
        credentials: 'include',
        headers: JSON_HEADERS,
        body: JSON.stringify({ currentPassword: reauthPassword.trim() || undefined }),
      });
      const data = await res.json();
      if (!res.ok) {
        setSecurityErr(data.error || '2FA बंद नहीं हो सका।');
        return;
      }
      setTotpRequired(false);
      setSecurityMsg('ओनर 2FA बंद कर दिया गया।');
    } catch {
      setSecurityErr('सर्वर त्रुटि।');
    }
  };

  const handleAddCustomFaq = () => {
    if (!newFaqQHi.trim() || !newFaqAHi.trim()) return;
    const newItem: AstroGyaanItem = {
      id: `admin-faq-${Date.now()}`,
      category: newFaqCat,
      questionHi: newFaqQHi.trim(),
      questionEn: newFaqQHi.trim(),
      answerHi: newFaqAHi.trim(),
      answerEn: newFaqAHi.trim(),
      scripturalRefHi: newFaqRefHi.trim() || 'बृहत् पाराशर होरा शास्त्र',
      scripturalRefEn: newFaqRefHi.trim() || 'Brihat Parashara Hora Shastra',
      tags: ['admin', 'live'],
      isCustomAdmin: true,
    };
    setDraft((prev) => ({
      ...prev,
      customFaqs: [newItem, ...prev.customFaqs],
    }));
    setNewFaqQHi('');
    setNewFaqAHi('');
  };

  const handleRemoveCustomFaq = (id: string) => {
    setDraft((prev) => ({
      ...prev,
      customFaqs: prev.customFaqs.filter((f) => f.id !== id),
    }));
  };

  const filteredUsers = usersList.filter(
    (u) =>
      u.email.toLowerCase().includes(userSearch.toLowerCase()) ||
      u.name.toLowerCase().includes(userSearch.toLowerCase())
  );

  const tabs: { id: AdminTab; labelHi: string; icon: React.ReactNode }[] = [
    { id: 'dashboard', labelHi: 'डैशबोर्ड', icon: <Crown className="w-4 h-4" /> },
    { id: 'users', labelHi: 'यूजर नियंत्रण', icon: <Users className="w-4 h-4" /> },
    { id: 'security_center', labelHi: 'सुरक्षा केंद्र (2FA / सत्र)', icon: <Shield className="w-4 h-4" /> },
    { id: 'ai_control', labelHi: 'AI नियंत्रण', icon: <Cpu className="w-4 h-4" /> },
    { id: 'panchang_mgmt', labelHi: 'पंचांग प्रबंधन', icon: <Calendar className="w-4 h-4" /> },
    { id: 'muhurat_mgmt', labelHi: 'मुहूर्त प्रबंधन', icon: <Clock className="w-4 h-4" /> },
    { id: 'pdf_mgmt', labelHi: 'PDF एवं बैकअप', icon: <FileText className="w-4 h-4" /> },
    { id: 'notifications', labelHi: 'सूचना व अलर्ट', icon: <Bell className="w-4 h-4" /> },
    { id: 'branding_faqs', labelHi: 'ब्रांडिंग व ज्ञान', icon: <Palette className="w-4 h-4" /> },
    { id: 'audit_logs', labelHi: 'ऑडिट लॉग्स', icon: <ShieldCheck className="w-4 h-4" /> },
  ];

  return (
    <section className="mx-auto max-w-6xl px-3 sm:px-6 py-6 pb-24 lg:pb-12 space-y-5 animate-fade-in">
      {/* Top Banner */}
      <div className="rounded-2xl border border-[var(--ak-gold)]/35 bg-[#0D1017] p-4 sm:p-6 shadow-2xl relative overflow-hidden">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-[#2A1E0E] to-[#121622] border border-[var(--ak-gold)]/50 flex items-center justify-center shrink-0 shadow-[0_0_20px_rgba(198,161,91,0.25)]">
              <Crown className="w-6 h-6 text-[var(--ak-gold-champagne)]" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[10px] tracking-wider uppercase px-2 py-0.5 rounded bg-amber-500/20 text-amber-300 font-bold border border-amber-500/40">
                  EXCLUSIVE OWNER SUPER_ADMIN
                </span>
                <span className="text-[11px] text-[var(--ak-muted)] font-mono">
                  v{siteConfig.configVersion} Live
                </span>
              </div>
              <h1 className="text-lg sm:text-2xl font-bold font-display text-[var(--ak-text)] mt-1">
                {siteConfig.siteTitle} · Private Security & Control Center
              </h1>
              <p className="text-xs text-[var(--ak-muted)] mt-0.5">
                सत्यापित ओनर सत्र:{' '}
                <strong className="text-[var(--ak-gold-champagne)]">
                  {currentUser?.email || 'Verified Owner'}
                </strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-center shrink-0">
            <button
              type="button"
              onClick={() => void handlePublishLiveUpdate()}
              disabled={saving}
              className="min-h-[40px] px-3.5 py-2 rounded-xl obsidian-btn-gold text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-md disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              <span>{saving ? 'सेव हो रहा है...' : 'लाइव सेव करें'}</span>
            </button>
            {onLogout && (
              <button
                type="button"
                onClick={onLogout}
                className="min-h-[40px] px-3 py-2 rounded-xl border border-white/15 bg-white/5 hover:bg-white/10 text-xs text-[var(--ak-muted)] hover:text-white flex items-center gap-1.5 cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">लॉगआउट</span>
              </button>
            )}
          </div>
        </div>

        {saveMessage && (
          <div className="mt-3 rounded-xl border border-emerald-500/40 bg-emerald-500/10 px-3.5 py-2 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{saveMessage}</span>
          </div>
        )}
        {saveError && (
          <div className="mt-3 rounded-xl border border-rose-500/40 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-300 flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400" />
            <span>{saveError}</span>
          </div>
        )}
      </div>

      {/* Horizontal Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none no-scrollbar">
        {tabs.map((t) => {
          const isActive = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id)}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs font-bold whitespace-nowrap flex items-center gap-2 cursor-pointer transition-all shrink-0 ${
                isActive
                  ? 'bg-[var(--ak-gold)] text-black shadow-[0_4px_16px_rgba(198,161,91,0.35)]'
                  : 'obsidian-btn-outline text-[var(--ak-muted)] hover:text-white'
              }`}
            >
              {t.icon}
              <span>{t.labelHi}</span>
            </button>
          );
        })}
      </div>

      {/* TAB 1: DASHBOARD OVERVIEW */}
      {activeTab === 'dashboard' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="rounded-xl border border-white/10 bg-[#121622] p-4 space-y-1">
              <span className="text-[11px] text-[var(--ak-muted)] font-medium">कुल पंजीकृत यूजर्स</span>
              <div className="text-2xl font-bold font-mono text-[var(--ak-gold-champagne)]">
                {metrics?.totalUsers ?? '—'}
              </div>
              <p className="text-[10px] text-emerald-400">
                सक्रिय: {metrics?.activeUsers ?? 0} · प्रतीक्षारत: {metrics?.pendingApprovals ?? 0} · प्रतिबंधित: {metrics?.restrictedUsers ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121622] p-4 space-y-1">
              <span className="text-[11px] text-[var(--ak-muted)] font-medium">सक्रिय डिवाइस व सत्र</span>
              <div className="text-2xl font-bold font-mono text-cyan-300">
                {metrics?.activeSessions ?? '—'}
              </div>
              <p className="text-[10px] text-[var(--ak-muted)]">
                सुरक्षा अलर्ट (Unread): {metrics?.unacknowledgedAlerts ?? 0}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121622] p-4 space-y-1">
              <span className="text-[11px] text-[var(--ak-muted)] font-medium">ओनर सुरक्षा स्तर</span>
              <div className="text-base font-bold text-amber-300 flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-amber-400" />
                {totpRequired ? 'Password + 2FA Active' : 'scrypt + Session Lock'}
              </div>
              <p className="text-[10px] text-[var(--ak-muted)]">
                मेंटेनेंस मोड: {globalAccess.maintenanceMode ? 'ON' : 'OFF'}
              </p>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121622] p-4 space-y-1">
              <span className="text-[11px] text-[var(--ak-muted)] font-medium">डेटाबेस बैकअप स्थिति</span>
              <div className="text-base font-bold text-[var(--ak-text)] flex items-center gap-1.5">
                <Database className="w-4 h-4 text-cyan-400" />
                {metrics ? `${Math.round(metrics.dbSizeBytes / 1024)} KB SQLite` : 'SQLite DB'}
              </div>
              <p className="text-[10px] text-[var(--ak-muted)] truncate">
                अंतिम बैकअप:{' '}
                {metrics?.lastBackupAt
                  ? new Date(metrics.lastBackupAt).toLocaleString()
                  : 'अभी तक नहीं'}
              </p>
            </div>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[var(--ak-gold)]" />
              त्वरित प्रशासनिक व सुरक्षा नियंत्रण
            </h2>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className="p-3 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] transition text-left cursor-pointer space-y-1"
              >
                <Users className="w-4 h-4 text-blue-400" />
                <div className="text-xs font-bold text-[var(--ak-text)]">यूजर अनुमोदन व ब्लॉक</div>
                <div className="text-[10px] text-[var(--ak-muted)]">Approve / Suspend / Block</div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('security_center')}
                className="p-3 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] transition text-left cursor-pointer space-y-1"
              >
                <Shield className="w-4 h-4 text-amber-400" />
                <div className="text-xs font-bold text-[var(--ak-text)]">सुरक्षा व 2FA केंद्र</div>
                <div className="text-[10px] text-[var(--ak-muted)]">सत्र प्रबंधन, अलर्ट व एक्सेस</div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('notifications')}
                className="p-3 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] transition text-left cursor-pointer space-y-1"
              >
                <Bell className="w-4 h-4 text-emerald-400" />
                <div className="text-xs font-bold text-[var(--ak-text)]">लाइव घोषणा</div>
                <div className="text-[10px] text-[var(--ak-muted)]">बैनर व पोर्टल सूचना</div>
              </button>

              <button
                type="button"
                onClick={() => setActiveTab('audit_logs')}
                className="p-3 rounded-xl obsidian-surface-sub hover:border-[var(--ak-gold)] transition text-left cursor-pointer space-y-1"
              >
                <ShieldCheck className="w-4 h-4 text-purple-400" />
                <div className="text-xs font-bold text-[var(--ak-text)]">ऑडिट लॉग्स</div>
                <div className="text-[10px] text-[var(--ak-muted)]">प्रशासनिक गतिविधि रिकॉर्ड</div>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: USER MANAGEMENT */}
      {activeTab === 'users' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <Users className="w-4 h-4 text-[var(--ak-gold)]" />
                उपयोगकर्ता प्रबंधन (Approve / Suspend / Block)
              </h2>
              <p className="text-xs text-[var(--ak-muted)]">
                सुपर एडमिन भूमिका केवल ओनर के लिए सुरक्षित है। सामान्य यूजर्स को अनुमोदित, निलंबित या ब्लॉक करें।
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchUsers()}
              className="min-h-[36px] px-3 rounded-lg obsidian-btn-outline text-xs flex items-center gap-1.5 self-start sm:self-auto cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${usersLoading ? 'animate-spin' : ''}`} />
              <span>रिफ्रेश</span>
            </button>
          </div>

          {userMsg && (
            <div className="rounded-xl border border-blue-500/30 bg-blue-500/10 p-3 text-xs text-blue-300">
              {userMsg}
            </div>
          )}

          <div className="relative">
            <input
              type="text"
              value={userSearch}
              onChange={(e) => setUserSearch(e.target.value)}
              placeholder="नाम या ईमेल से खोजें..."
              className="w-full rounded-xl border border-white/15 bg-[#0D1017] pl-9 pr-3 py-2 text-xs text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
            />
            <Search className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-2.5 pointer-events-none" />
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[var(--ak-muted)]">
                  <th className="py-2.5 px-3">यूजर नाम व ईमेल</th>
                  <th className="py-2.5 px-3">मोबाइल</th>
                  <th className="py-2.5 px-3">सत्यापन</th>
                  <th className="py-2.5 px-3">स्थिति (Status)</th>
                  <th className="py-2.5 px-3">भूमिका</th>
                  <th className="py-2.5 px-3 text-right">कार्रवाई</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5">
                {filteredUsers.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-6 text-center text-[var(--ak-muted)]">
                      {usersLoading ? 'यूजर सूची लोड हो रही है...' : 'कोई यूजर नहीं मिला।'}
                    </td>
                  </tr>
                ) : (
                  filteredUsers.map((u) => (
                    <tr key={u.email} className="hover:bg-white/5">
                      <td className="py-3 px-3">
                        <div className="font-bold text-[var(--ak-text)] flex items-center gap-1.5 truncate">
                          {u.isOwner && <Crown className="w-3.5 h-3.5 text-amber-400 shrink-0" />}
                          <span className="truncate">{u.name}</span>
                        </div>
                        <div className="text-[11px] text-[var(--ak-muted)] truncate">{u.email}</div>
                      </td>
                      <td className="py-3 px-3 font-mono text-[var(--ak-muted)]">{u.mobile || '—'}</td>
                      <td className="py-3 px-3 space-y-0.5 text-[11px]">
                        <div>Email: {u.emailVerified ? 'Verified' : 'Pending'}</div>
                        <div className="text-[var(--ak-muted)]">
                          Mobile: {u.mobileVerified ? 'Verified' : 'Unverified'}
                        </div>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                            u.accountStatus === 'active'
                              ? 'bg-emerald-500/20 text-emerald-300'
                              : u.accountStatus === 'pending'
                              ? 'bg-amber-500/20 text-amber-300'
                              : 'bg-rose-500/20 text-rose-300'
                          }`}
                        >
                          {u.accountStatus}
                        </span>
                      </td>
                      <td className="py-3 px-3">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            u.role === 'SUPER_ADMIN'
                              ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                              : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                          }`}
                        >
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-3 text-right">
                        {u.isOwner ? (
                          <span className="text-[10px] text-amber-400 font-bold px-2 py-1 rounded bg-amber-500/10 border border-amber-500/25">
                            Owner (Immutable)
                          </span>
                        ) : (
                          <div className="inline-flex items-center gap-1.5 flex-wrap justify-end">
                            {u.accountStatus !== 'active' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateUserStatus(u.email, 'active')}
                                className="px-2 py-1 rounded bg-emerald-600/25 text-emerald-300 border border-emerald-500/40 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <UserCheck className="w-3 h-3" />
                                Approve
                              </button>
                            )}
                            {u.accountStatus === 'active' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateUserStatus(u.email, 'suspended')}
                                className="px-2 py-1 rounded bg-amber-600/20 text-amber-300 border border-amber-500/35 text-[10px] font-bold cursor-pointer"
                              >
                                Suspend
                              </button>
                            )}
                            {u.accountStatus !== 'blocked' && (
                              <button
                                type="button"
                                onClick={() => void handleUpdateUserStatus(u.email, 'blocked')}
                                className="px-2 py-1 rounded bg-rose-600/20 text-rose-300 border border-rose-500/35 text-[10px] font-bold cursor-pointer inline-flex items-center gap-1"
                              >
                                <Ban className="w-3 h-3" />
                                Block
                              </button>
                            )}
                            <button
                              type="button"
                              onClick={() => void handleDeleteNormalUser(u.email)}
                              className="p-1 rounded text-rose-400 hover:bg-rose-500/20 cursor-pointer"
                              title="Delete User"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: OWNER SECURITY CENTER */}
      {activeTab === 'security_center' && (
        <div className="space-y-4">
          {securityErr && (
            <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 text-rose-400 shrink-0" />
              <span>{securityErr}</span>
            </div>
          )}
          {securityMsg && (
            <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{securityMsg}</span>
            </div>
          )}

          {/* Re-authentication & Global Access Controls */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-[var(--ak-gold)]" />
                संवेदनशील कार्य पुनः सत्यापन (Re-Authentication)
              </h2>
              <p className="text-xs text-[var(--ak-muted)]">
                पासवर्ड बदलने, सभी सत्र समाप्त करने, 2FA बदलने व डेटाबेस बैकअप के लिए वर्तमान पासवर्ड सत्यापित करें।
              </p>
              <form onSubmit={handleReauth} className="flex gap-2">
                <input
                  type="password"
                  value={reauthPassword}
                  onChange={(e) => setReauthPassword(e.target.value)}
                  placeholder="वर्तमान ओनर पासवर्ड..."
                  className="flex-1 rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl obsidian-btn-gold text-xs font-bold cursor-pointer"
                >
                  सत्यापित करें
                </button>
              </form>
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <Shield className="w-4 h-4 text-[var(--ak-gold)]" />
                ग्लोबल एक्सेस नियंत्रण (Global Access Control)
              </h2>
              <div className="space-y-2 text-xs">
                <label className="flex items-center justify-between p-2.5 rounded-lg obsidian-surface-sub cursor-pointer">
                  <span>मेंटेनेंस मोड (केवल ओनर को प्रवेश)</span>
                  <input
                    type="checkbox"
                    checked={globalAccess.maintenanceMode}
                    onChange={(e) =>
                      void handleUpdateGlobalAccess({ maintenanceMode: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#C6A15B]"
                  />
                </label>
                <label className="flex items-center justify-between p-2.5 rounded-lg obsidian-surface-sub cursor-pointer">
                  <span>नए उपयोगकर्ता पंजीकरण की अनुमति दें</span>
                  <input
                    type="checkbox"
                    checked={globalAccess.allowRegistration}
                    onChange={(e) =>
                      void handleUpdateGlobalAccess({ allowRegistration: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#C6A15B]"
                  />
                </label>
                <label className="flex items-center justify-between p-2.5 rounded-lg obsidian-surface-sub cursor-pointer">
                  <span>नए खातों के लिए एडमिन अनुमोदन (Manual Approval) अनिवार्य</span>
                  <input
                    type="checkbox"
                    checked={globalAccess.requireManualApproval}
                    onChange={(e) =>
                      void handleUpdateGlobalAccess({ requireManualApproval: e.target.checked })
                    }
                    className="w-4 h-4 accent-[#C6A15B]"
                  />
                </label>
              </div>
            </div>
          </div>

          {/* Owner 2FA MFA & Passcode Change */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--ak-gold)]" />
                ओनर 2FA (Authenticator App MFA)
              </h2>
              <p className="text-xs text-[var(--ak-muted)]">
                स्थिति:{' '}
                <strong className={totpRequired ? 'text-emerald-400' : 'text-amber-300'}>
                  {totpRequired ? 'सक्रिय (2FA Enabled)' : 'निष्क्रिय (Optional)'}
                </strong>
              </p>

              {!totpRequired && !pendingTotpSecret && (
                <button
                  type="button"
                  onClick={() => void handleSetupTotp()}
                  className="px-4 py-2 rounded-xl obsidian-btn-gold text-xs font-bold cursor-pointer"
                >
                  2FA ऑथेंटिकेटर सेटअप शुरू करें
                </button>
              )}

              {pendingTotpSecret && (
                <form onSubmit={handleEnableTotp} className="space-y-2.5 text-xs">
                  <div className="p-3 rounded-xl bg-[#0D1017] border border-amber-500/35 space-y-1">
                    <div className="text-[var(--ak-muted)]">Secret Key (Authenticator में जोड़ें):</div>
                    <div className="font-mono font-bold text-amber-300 break-all">
                      {pendingTotpSecret}
                    </div>
                    <div className="text-[10px] text-[var(--ak-muted)] break-all">
                      {pendingTotpUri}
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={totpVerifyCode}
                      onChange={(e) => setTotpVerifyCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="6-अंकों का कोड"
                      className="flex-1 rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 font-mono text-xs text-[var(--ak-text)]"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 rounded-xl obsidian-btn-gold text-xs font-bold cursor-pointer"
                    >
                      सक्रिय करें
                    </button>
                  </div>
                </form>
              )}

              {totpRequired && (
                <button
                  type="button"
                  onClick={() => void handleDisableTotp()}
                  className="px-3.5 py-2 rounded-xl border border-rose-500/40 bg-rose-950/30 text-rose-300 text-xs font-semibold cursor-pointer"
                >
                  2FA सुरक्षा बंद करें
                </button>
              )}
            </div>

            <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <Lock className="w-4 h-4 text-[var(--ak-gold)]" />
                ओनर मास्टर पासकोड बदलें
              </h2>
              <form onSubmit={handleUpdatePasscode} className="space-y-2.5">
                <input
                  type="password"
                  value={newPasscode}
                  onChange={(e) => setNewPasscode(e.target.value)}
                  placeholder="नया पासकोड (न्यूनतम 8 अक्षर)..."
                  className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
                />
                <input
                  type="password"
                  value={confirmNewPasscode}
                  onChange={(e) => setConfirmNewPasscode(e.target.value)}
                  placeholder="नए पासकोड की पुष्टि..."
                  className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
                />
                <button
                  type="submit"
                  className="px-4 py-2 rounded-xl obsidian-btn-gold text-xs font-bold flex items-center gap-1.5 cursor-pointer"
                >
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>पासकोड अपडेट करें</span>
                </button>
              </form>
            </div>
          </div>

          {/* Active Sessions & Devices */}
          <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-white/10">
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <Laptop className="w-4 h-4 text-[var(--ak-gold)]" />
                सक्रिय डिवाइस व सत्र प्रबंधन ({sessionsList.length})
              </h2>
              <button
                type="button"
                onClick={() => void handleRevokeAllSessions()}
                className="px-3 py-1.5 rounded-lg border border-rose-500/40 bg-rose-950/30 text-rose-300 text-xs font-semibold cursor-pointer"
              >
                अन्य सभी सत्र लॉगआउट करें
              </button>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/10 text-[var(--ak-muted)]">
                    <th className="py-2 px-3">खाता</th>
                    <th className="py-2 px-3">डिवाइस / ब्राउज़र</th>
                    <th className="py-2 px-3">IP पता</th>
                    <th className="py-2 px-3">अंतिम सक्रियता</th>
                    <th className="py-2 px-3 text-right">कार्रवाई</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {sessionsList.map((s) => (
                    <tr key={s.id} className="hover:bg-white/5">
                      <td className="py-2.5 px-3 font-medium text-[var(--ak-text)]">
                        {s.userEmail}{' '}
                        {s.isCurrent && (
                          <span className="ml-1 text-[10px] px-1.5 py-0.5 rounded bg-emerald-500/20 text-emerald-300">
                            Current
                          </span>
                        )}
                      </td>
                      <td className="py-2.5 px-3 text-[var(--ak-muted)] truncate max-w-[200px]">
                        {s.deviceInfo}
                      </td>
                      <td className="py-2.5 px-3 font-mono text-[var(--ak-muted)]">{s.ip}</td>
                      <td className="py-2.5 px-3 text-[var(--ak-muted)]">
                        {new Date(s.lastSeen).toLocaleString()}
                      </td>
                      <td className="py-2.5 px-3 text-right">
                        {!s.isCurrent && (
                          <button
                            type="button"
                            onClick={() => void handleRevokeSession(s.id)}
                            className="px-2.5 py-1 rounded bg-rose-500/15 text-rose-300 text-[11px] font-semibold cursor-pointer"
                          >
                            Revoke
                          </button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Security Alerts */}
          <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-3">
            <div className="flex items-center justify-between pb-2 border-b border-white/10">
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <AlertTriangle className="w-4 h-4 text-amber-400" />
                सुरक्षा अलर्ट एवं लॉगिन चेतावनी ({alertsList.length})
              </h2>
              <button
                type="button"
                onClick={() => void handleAckAlerts()}
                className="px-3 py-1 rounded-lg obsidian-btn-outline text-xs cursor-pointer"
              >
                सभी पठित चिह्नित करें
              </button>
            </div>
            <div className="space-y-2 max-h-64 overflow-y-auto">
              {alertsList.length === 0 ? (
                <div className="text-xs text-[var(--ak-muted)] py-4 text-center">
                  कोई सुरक्षा चेतावनी नहीं।
                </div>
              ) : (
                alertsList.map((a) => (
                  <div
                    key={a.id}
                    className={`rounded-xl p-3 border text-xs flex items-start justify-between gap-3 ${
                      a.severity === 'high'
                        ? 'border-rose-500/40 bg-rose-950/25'
                        : a.severity === 'warning'
                        ? 'border-amber-500/35 bg-amber-950/20'
                        : 'border-white/10 bg-[#0D1017]'
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="font-bold text-[var(--ak-text)]">
                        [{a.eventType}] · <span className="font-mono text-[10px]">{a.ip}</span>
                      </div>
                      <div className="text-[var(--ak-muted)]">{a.message}</div>
                      <div className="text-[10px] text-[var(--ak-muted)]">
                        {new Date(a.timestamp).toLocaleString()}
                      </div>
                    </div>
                    {!a.acknowledged && (
                      <button
                        type="button"
                        onClick={() => void handleAckAlerts(a.id)}
                        className="px-2 py-1 rounded obsidian-btn-outline text-[10px] cursor-pointer shrink-0"
                      >
                        Acknowledge
                      </button>
                    )}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>
      )}

      {/* TAB 4: AI CONTROL */}
      {activeTab === 'ai_control' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[var(--ak-gold)]" />
              Astro Vaani AI एवं ज्ञान नियंत्रण कक्ष
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl obsidian-surface-sub p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--ak-text)]">Astro Vaani AI सेवा</span>
                <input
                  type="checkbox"
                  checked={draft.featureToggles.aiVaani}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      featureToggles: { ...p.featureToggles, aiVaani: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#C6A15B]"
                />
              </div>
              <p className="text-[11px] text-[var(--ak-muted)]">
                उपयोगकर्ताओं के लिए वैदिक चैट व कुंडली विश्लेषण AI सक्षम/अक्षम करें।
              </p>
            </div>

            <div className="rounded-xl obsidian-surface-sub p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--ak-text)]">Astro-Gyaan शास्त्रीय FAQ</span>
                <input
                  type="checkbox"
                  checked={draft.featureToggles.astroGyaan}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      featureToggles: { ...p.featureToggles, astroGyaan: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#C6A15B]"
                />
              </div>
              <p className="text-[11px] text-[var(--ak-muted)]">
                BPHS व जातक पारिजात आधारित शास्त्रीय संदर्भ ज्ञानकोश दिखाएँ।
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 5: PANCHANG MANAGEMENT */}
      {activeTab === 'panchang_mgmt' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <Calendar className="w-4 h-4 text-[var(--ak-gold)]" />
              पंचांग प्रबंधन एवं खगोलीय सेटिंग्स
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl obsidian-surface-sub p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--ak-text)]">पंचांग कैलेंडर मॉड्यूल</span>
                <input
                  type="checkbox"
                  checked={draft.featureToggles.panchangCalendar}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      featureToggles: { ...p.featureToggles, panchangCalendar: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#C6A15B]"
                />
              </div>
              <p className="text-[11px] text-[var(--ak-muted)]">
                दैनिक तिथि, नक्षत्र, योग, करण, राहुकाल व चौघड़िया मॉड्यूल।
              </p>
            </div>

            <div className="rounded-xl obsidian-surface-sub p-4 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[var(--ak-text)]">गोचर एवं वर्षफल</span>
                <input
                  type="checkbox"
                  checked={draft.featureToggles.liveTransits}
                  onChange={(e) =>
                    setDraft((p) => ({
                      ...p,
                      featureToggles: { ...p.featureToggles, liveTransits: e.target.checked },
                    }))
                  }
                  className="w-4 h-4 accent-[#C6A15B]"
                />
              </div>
              <p className="text-[11px] text-[var(--ak-muted)]">
                Swiss Ephemeris से रियल-टाइम ग्रह गोचर एवं ताजिक वर्षफल गणना।
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 6: MUHURAT MANAGEMENT */}
      {activeTab === 'muhurat_mgmt' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <Clock className="w-4 h-4 text-[var(--ak-gold)]" />
              शुभ मुहूर्त श्रेणियाँ नियंत्रण
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {muhuratCategories.map((m) => (
              <label
                key={m.id}
                className="flex items-center justify-between p-3 rounded-xl obsidian-surface-sub cursor-pointer border border-white/5 hover:border-[var(--ak-gold)]/40 transition"
              >
                <div>
                  <div className="text-xs font-bold text-[var(--ak-text)]">{m.nameHi}</div>
                  <div className="text-[10px] text-[var(--ak-muted)]">{m.nameEn}</div>
                </div>
                <input
                  type="checkbox"
                  checked={m.enabled}
                  onChange={(e) =>
                    setMuhuratCategories((prev) =>
                      prev.map((item) =>
                        item.id === m.id ? { ...item, enabled: e.target.checked } : item
                      )
                    )
                  }
                  className="w-4 h-4 accent-[#C6A15B]"
                />
              </label>
            ))}
          </div>
        </div>
      )}

      {/* TAB 7: PDF LIBRARY & BACKUP */}
      {activeTab === 'pdf_mgmt' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <FileText className="w-4 h-4 text-[var(--ak-gold)]" />
              PDF रिपोर्ट लाइब्रेरी एवं डेटाबेस बैकअप
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-xl obsidian-surface-sub p-4 space-y-3">
              <div className="text-xs font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                <Database className="w-4 h-4 text-cyan-400" />
                डेटाबेस स्नैपशॉट बैकअप
              </div>
              <p className="text-[11px] text-[var(--ak-muted)] leading-relaxed">
                सर्वर डेटाबेस (.db) डाउनलोड करें। अंतिम बैकअप:{' '}
                {metrics?.lastBackupAt ? new Date(metrics.lastBackupAt).toLocaleString() : 'N/A'}
              </p>
              <button
                type="button"
                onClick={() => void handleDownloadBackup()}
                className="w-full min-h-[38px] px-3 rounded-xl obsidian-btn-gold text-xs font-bold flex items-center justify-center gap-2 cursor-pointer shadow-md"
              >
                <Download className="w-4 h-4" />
                <span>बैकअप फ़ाइल डाउनलोड करें</span>
              </button>
            </div>

            <div className="rounded-xl obsidian-surface-sub p-4 space-y-3">
              <div className="text-xs font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                <FileText className="w-4 h-4 text-emerald-400" />
                PDF एक्सपोर्ट इंजन
              </div>
              <p className="text-[11px] text-[var(--ak-muted)] leading-relaxed">
                वेक्टर आधारित चार्ट्स, अष्टकवर्ग, विम्शोत्तरी 5-स्तरीय दशा व उपाय पृष्ठ सक्रिय हैं।
              </p>
              <div className="text-[11px] text-emerald-300 font-semibold flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                वेक्टर प्रिंट इंजन सक्रिय
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="pb-3 border-b border-white/10">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <Bell className="w-4 h-4 text-[var(--ak-gold)]" />
              लाइव घोषणा एवं अलर्ट प्रबंधन
            </h2>
          </div>

          <div className="space-y-3">
            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                हिंदी घोषणा बैनर
              </label>
              <input
                type="text"
                value={draft.announcementHi}
                onChange={(e) => setDraft((p) => ({ ...p, announcementHi: e.target.value }))}
                placeholder="जैसे: आज एकादशी व विशेष शुभ मुहूर्त..."
                className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                English Announcement Banner
              </label>
              <input
                type="text"
                value={draft.announcementEn}
                onChange={(e) => setDraft((p) => ({ ...p, announcementEn: e.target.value }))}
                placeholder="Live Portal announcement..."
                className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>
          </div>
        </div>
      )}

      {/* TAB 9: BRANDING & CUSTOM FAQS */}
      {activeTab === 'branding_faqs' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-5">
          <div className="pb-3 border-b border-white/10">
            <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
              <Palette className="w-4 h-4 text-[var(--ak-gold)]" />
              ब्रांडिंग, थीम रंग व Astro-Gyaan प्रबंधन
            </h2>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                वेबसाइट शीर्षक (Site Title)
              </label>
              <input
                type="text"
                value={draft.siteTitle}
                onChange={(e) => setDraft((p) => ({ ...p, siteTitle: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                लोगो URL
              </label>
              <input
                type="text"
                value={draft.logoUrl}
                onChange={(e) => setDraft((p) => ({ ...p, logoUrl: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                हिंदी टैगलाइन
              </label>
              <input
                type="text"
                value={draft.taglineHi}
                onChange={(e) => setDraft((p) => ({ ...p, taglineHi: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                English Tagline
              </label>
              <input
                type="text"
                value={draft.taglineEn}
                onChange={(e) => setDraft((p) => ({ ...p, taglineEn: e.target.value }))}
                className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-2">
              एक्सेंट रंग (Accent Color)
            </label>
            <div className="flex flex-wrap items-center gap-2.5">
              {ACCENT_SWATCHES.map((hex) => (
                <button
                  key={hex}
                  type="button"
                  onClick={() => setDraft((p) => ({ ...p, accentColor: hex }))}
                  className={`w-7 h-7 rounded-lg border-2 cursor-pointer transition ${
                    draft.accentColor.toLowerCase() === hex.toLowerCase()
                      ? 'border-white scale-110'
                      : 'border-white/20'
                  }`}
                  style={{ backgroundColor: hex }}
                  aria-label={hex}
                />
              ))}
              <input
                type="text"
                value={draft.accentColor}
                onChange={(e) => setDraft((p) => ({ ...p, accentColor: e.target.value }))}
                className="w-28 rounded-lg border border-white/15 bg-[#0D1017] px-2.5 py-1 text-xs font-mono text-[var(--ak-text)]"
              />
            </div>
          </div>

          <div className="space-y-3 pt-3 border-t border-white/10">
            <h3 className="text-xs font-bold text-[var(--ak-gold-champagne)]">
              लाइव Astro-Gyaan प्रश्न जोड़ें
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <select
                value={newFaqCat}
                onChange={(e) => setNewFaqCat(e.target.value as AstroGyaanItem['category'])}
                className="rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              >
                <option value="planets">ग्रह व अयनांश</option>
                <option value="houses">भाव व लग्न</option>
                <option value="yogas_doshas">योग व दोष</option>
                <option value="dasha_gochar">दशा व गोचर</option>
                <option value="vargas">वर्ग व षड्बल</option>
                <option value="remedies">रत्न व उपाय</option>
              </select>
              <input
                type="text"
                value={newFaqRefHi}
                onChange={(e) => setNewFaqRefHi(e.target.value)}
                placeholder="शास्त्रीय संदर्भ (उदा. BPHS)"
                className="sm:col-span-2 rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
            </div>
            <input
              type="text"
              value={newFaqQHi}
              onChange={(e) => setNewFaqQHi(e.target.value)}
              placeholder="नया प्रश्न..."
              className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
            />
            <textarea
              rows={2}
              value={newFaqAHi}
              onChange={(e) => setNewFaqAHi(e.target.value)}
              placeholder="शास्त्रीय उत्तर..."
              className="w-full rounded-xl border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
            />
            <button
              type="button"
              onClick={handleAddCustomFaq}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg obsidian-btn-gold text-xs font-bold cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" />
              सूची में जोड़ें
            </button>

            {draft.customFaqs.length > 0 && (
              <div className="space-y-2 pt-2">
                {draft.customFaqs.map((faq) => (
                  <div
                    key={faq.id}
                    className="flex items-start justify-between gap-3 rounded-xl bg-[#0D1017] border border-white/10 p-3"
                  >
                    <div>
                      <p className="text-xs font-semibold text-[var(--ak-text)]">{faq.questionHi}</p>
                      <p className="text-[11px] text-[var(--ak-muted)] mt-0.5">{faq.answerHi}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleRemoveCustomFaq(faq.id)}
                      className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer shrink-0"
                      aria-label="Remove FAQ"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* TAB 10: PERSISTENT AUDIT LOGS */}
      {activeTab === 'audit_logs' && (
        <div className="rounded-xl border border-white/10 bg-[#121622] p-5 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div>
              <h2 className="text-sm font-bold text-[var(--ak-gold-champagne)] flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-[var(--ak-gold)]" />
                प्रशासनिक ऑडिट लॉग्स (Persistent Security Logs)
              </h2>
              <p className="text-xs text-[var(--ak-muted)]">
                केवल ओनर को दृश्यमान। लॉगिन, पासकोड, यूजर स्थिति व डेटाबेस क्रियाओं का स्थायी रिकॉर्ड।
              </p>
            </div>
            <button
              type="button"
              onClick={() => void fetchAuditLogs()}
              className="min-h-[36px] px-3 rounded-lg obsidian-btn-outline text-xs flex items-center gap-1.5 cursor-pointer"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${auditLoading ? 'animate-spin' : ''}`} />
              <span>रिफ्रेश</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-white/10 text-[var(--ak-muted)]">
                  <th className="py-2.5 px-3">समय (Timestamp)</th>
                  <th className="py-2.5 px-3">क्रिया (Action)</th>
                  <th className="py-2.5 px-3">विवरण / आईपी</th>
                  <th className="py-2.5 px-3">स्थिति</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 font-mono text-[11px]">
                {auditLogs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="py-6 text-center text-[var(--ak-muted)] font-sans">
                      {auditLoading ? 'लॉग्स लोड हो रहे हैं...' : 'कोई हालिया ऑडिट रिकॉर्ड नहीं।'}
                    </td>
                  </tr>
                ) : (
                  auditLogs.map((log) => (
                    <tr key={log.id} className="hover:bg-white/5">
                      <td className="py-2 px-3 text-[var(--ak-muted)] truncate">
                        {new Date(log.timestamp).toLocaleString()}
                      </td>
                      <td className="py-2 px-3 text-[var(--ak-text)] font-semibold">{log.action}</td>
                      <td className="py-2 px-3 text-[var(--ak-muted)]">
                        {log.details ? `${log.details} · ` : ''}
                        {log.ip}
                      </td>
                      <td className="py-2 px-3">
                        <span
                          className={`px-2 py-0.5 rounded text-[10px] font-bold ${
                            log.success
                              ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40'
                              : 'bg-rose-500/20 text-rose-300 border border-rose-500/40'
                          }`}
                        >
                          {log.success ? 'SUCCESS' : 'DENIED'}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </section>
  );
};
