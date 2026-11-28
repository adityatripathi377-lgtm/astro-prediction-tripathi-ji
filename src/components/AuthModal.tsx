import React, { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Crown,
  KeyRound,
  Laptop,
  Lock,
  LogOut,
  Mail,
  Save,
  Shield,
  ShieldAlert,
  Trash2,
  User,
  X,
} from 'lucide-react';
import type { AuthenticatedUserSummary } from './AuthScreen';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';

interface AuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentUser: AuthenticatedUserSummary | null;
  onLoginSuccess: (user: AuthenticatedUserSummary) => void;
  onProfileUpdated?: (patch: { name: string; mobile: string }) => void;
  onLogout: () => void;
  onOpenAdminPanel?: () => void;
  language: 'hi-IN' | 'en-IN';
}

interface UserSessionRow {
  id: string;
  deviceInfo: string;
  ip: string;
  lastSeen: string;
  isCurrent: boolean;
}

export const AuthModal: React.FC<AuthModalProps> = ({
  isOpen,
  onClose,
  currentUser,
  onLoginSuccess,
  onProfileUpdated,
  onLogout,
  onOpenAdminPanel,
  language,
}) => {
  const isEn = language.startsWith('en');
  const [userEmail, setUserEmail] = useState('');
  const [userPassword, setUserPassword] = useState('');

  // Account self-service fields
  const [editName, setEditName] = useState(currentUser?.name || '');
  const [editMobile, setEditMobile] = useState(currentUser?.mobile || '');
  const [currentPwd, setCurrentPwd] = useState('');
  const [nextPwd, setNextPwd] = useState('');
  const [sessions, setSessions] = useState<UserSessionRow[]>([]);

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen || !currentUser) return;
    setEditName(currentUser.name || '');
    setEditMobile(currentUser.mobile || '');
    setError(null);
    setSuccessMsg(null);
    fetch('/api/user/sessions', { credentials: 'include', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return;
        const data = await res.json();
        setSessions(Array.isArray(data.sessions) ? data.sessions : []);
      })
      .catch(() => {});
  }, [isOpen, currentUser]);

  if (!isOpen) return null;

  const headers = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    setLoading(true);
    try {
      const res = await fetch('/api/user/profile', {
        method: 'PUT',
        credentials: 'include',
        headers,
        body: JSON.stringify({ name: editName.trim(), mobile: editMobile.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Could not update profile.');
        return;
      }
      onProfileUpdated?.(data.profile);
      setSuccessMsg(isEn ? 'Profile details updated.' : 'प्रोफ़ाइल विवरण सुरक्षित हो गए।');
    } catch {
      setError(isEn ? 'Server error.' : 'सर्वर त्रुटि।');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    if (!currentPwd.trim() || nextPwd.trim().length < 6) {
      setError(
        isEn
          ? 'Enter current password and new password (min 6 chars).'
          : 'वर्तमान पासवर्ड और नया पासवर्ड (न्यूनतम 6 अक्षर) दर्ज करें।'
      );
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/user/change-password', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ currentPassword: currentPwd.trim(), newPassword: nextPwd.trim() }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || 'Password update failed.');
        return;
      }
      setCurrentPwd('');
      setNextPwd('');
      setSuccessMsg(isEn ? 'Password updated.' : 'पासवर्ड सफलतापूर्वक बदल दिया गया।');
    } catch {
      setError(isEn ? 'Server error.' : 'सर्वर त्रुटि।');
    } finally {
      setLoading(false);
    }
  };

  const handleRevokeSession = async (sessionId: string) => {
    setError(null);
    try {
      const res = await fetch('/api/user/sessions/revoke', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ sessionId }),
      });
      if (res.ok) {
        setSessions((prev) => prev.filter((s) => s.id !== sessionId));
        setSuccessMsg(isEn ? 'Session revoked.' : 'सत्र समाप्त कर दिया गया।');
      }
    } catch {
      setError('Failed to revoke session.');
    }
  };

  const handleSignIn = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSuccessMsg(null);
    const email = userEmail.trim().toLowerCase();
    const pass = userPassword.trim();
    if (!email || !pass) {
      setError(isEn ? 'Please enter email and password.' : 'कृपया ईमेल व पासवर्ड दर्ज करें।');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers,
        body: JSON.stringify({ email, password: pass }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setError(data.error || 'Authentication failed.');
        return;
      }
      onLoginSuccess(data.user);
      onClose();
    } catch {
      setError('Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-black/75 backdrop-blur-sm animate-fade-in">
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="auth-modal-title"
        className="relative w-full max-w-md rounded-2xl obsidian-card border border-[var(--ak-gold)]/40 p-5 sm:p-6 shadow-2xl space-y-4 max-h-[92vh] overflow-y-auto"
      >
        <div className="flex items-center justify-between pb-3 border-b border-[var(--ak-border)]">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-[var(--ak-gold)]/15 border border-[var(--ak-gold)]/40 flex items-center justify-center text-[var(--ak-gold)]">
              <Shield className="w-4 h-4" />
            </div>
            <div>
              <h2 id="auth-modal-title" className="text-base font-bold text-[var(--ak-text)]">
                {currentUser
                  ? isEn
                    ? 'My Account & Security'
                    : 'मेरा खाता एवं सुरक्षा'
                  : isEn
                  ? 'Sign In'
                  : 'खाता लॉगिन'}
              </h2>
              <p className="text-[11px] text-[var(--ak-muted)]">
                {isEn ? 'Session & Personal Profile Controls' : 'सुरक्षित सत्र एवं व्यक्तिगत विवरण'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg obsidian-btn-outline flex items-center justify-center cursor-pointer text-[var(--ak-muted)] hover:text-white"
            aria-label="Close modal"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-start gap-2">
            <ShieldAlert className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {currentUser ? (
          <div className="space-y-4">
            <div className="obsidian-surface-sub rounded-xl p-4 border border-white/10 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs text-[var(--ak-muted)]">
                  {isEn ? 'Signed In As' : 'सक्रिय खाता'}
                </span>
                <span
                  className={`text-[11px] px-2.5 py-0.5 rounded-full font-bold flex items-center gap-1 ${
                    currentUser.role === 'SUPER_ADMIN'
                      ? 'bg-amber-500/20 text-amber-300 border border-amber-500/40'
                      : 'bg-blue-500/20 text-blue-300 border border-blue-500/40'
                  }`}
                >
                  {currentUser.role === 'SUPER_ADMIN' ? (
                    <>
                      <Crown className="w-3 h-3 text-amber-400" />
                      SUPER_ADMIN
                    </>
                  ) : (
                    <>
                      <User className="w-3 h-3 text-blue-400" />
                      NORMAL_USER
                    </>
                  )}
                </span>
              </div>
              <div className="text-sm font-semibold text-[var(--ak-text)] flex items-center gap-2">
                <Mail className="w-4 h-4 text-[var(--ak-gold)] shrink-0" />
                <span className="truncate">{currentUser.email}</span>
              </div>
            </div>

            {/* Edit Personal Profile */}
            <form onSubmit={handleSaveProfile} className="space-y-2.5 obsidian-surface-sub rounded-xl p-3.5 border border-white/10">
              <div className="text-xs font-bold text-[var(--ak-gold-champagne)]">
                {isEn ? 'Personal Details' : 'व्यक्तिगत विवरण'}
              </div>
              <input
                type="text"
                value={editName}
                onChange={(e) => setEditName(e.target.value)}
                placeholder={isEn ? 'Full Name' : 'पूरा नाम'}
                className="w-full rounded-lg border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
              <input
                type="tel"
                value={editMobile}
                onChange={(e) => setEditMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                placeholder={isEn ? '10-digit Mobile' : '10-अंकों का मोबाइल'}
                className="w-full rounded-lg border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
              />
              <button
                type="submit"
                disabled={loading}
                className="w-full py-2 rounded-lg obsidian-btn-outline text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5 text-[var(--ak-gold)]" />
                <span>{isEn ? 'Save Profile' : 'प्रोफ़ाइल सहेजें'}</span>
              </button>
            </form>

            {/* Password update for normal users */}
            {currentUser.role !== 'SUPER_ADMIN' && (
              <form onSubmit={handleChangePassword} className="space-y-2.5 obsidian-surface-sub rounded-xl p-3.5 border border-white/10">
                <div className="text-xs font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>{isEn ? 'Change Password' : 'पासवर्ड बदलें'}</span>
                </div>
                <input
                  type="password"
                  value={currentPwd}
                  onChange={(e) => setCurrentPwd(e.target.value)}
                  placeholder={isEn ? 'Current password' : 'वर्तमान पासवर्ड'}
                  className="w-full rounded-lg border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
                />
                <input
                  type="password"
                  value={nextPwd}
                  onChange={(e) => setNextPwd(e.target.value)}
                  placeholder={isEn ? 'New password (min 6 chars)' : 'नया पासवर्ड (न्यूनतम 6 अक्षर)'}
                  className="w-full rounded-lg border border-white/15 bg-[#0D1017] px-3 py-2 text-xs text-[var(--ak-text)]"
                />
                <button
                  type="submit"
                  disabled={loading}
                  className="w-full py-2 rounded-lg obsidian-btn-outline text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 text-[var(--ak-gold)]" />
                  <span>{isEn ? 'Update Password' : 'पासवर्ड अपडेट करें'}</span>
                </button>
              </form>
            )}

            {/* User's own active sessions */}
            {sessions.length > 0 && (
              <div className="obsidian-surface-sub rounded-xl p-3.5 border border-white/10 space-y-2">
                <div className="text-xs font-bold text-[var(--ak-gold-champagne)] flex items-center gap-1.5">
                  <Laptop className="w-3.5 h-3.5" />
                  <span>{isEn ? `Active Sessions (${sessions.length})` : `सक्रिय सत्र (${sessions.length})`}</span>
                </div>
                <div className="space-y-1.5 max-h-32 overflow-y-auto">
                  {sessions.map((s) => (
                    <div
                      key={s.id}
                      className="flex items-center justify-between gap-2 text-[11px] bg-[#0D1017] rounded-lg px-2.5 py-1.5 border border-white/5"
                    >
                      <div className="min-w-0">
                        <div className="truncate text-[var(--ak-text)] font-medium">
                          {s.isCurrent ? (isEn ? 'This Device' : 'यह डिवाइस') : s.deviceInfo.slice(0, 32)}
                        </div>
                        <div className="text-[10px] text-[var(--ak-muted)]">{s.ip}</div>
                      </div>
                      {!s.isCurrent && (
                        <button
                          type="button"
                          onClick={() => void handleRevokeSession(s.id)}
                          className="text-rose-400 hover:text-rose-300 p-1 cursor-pointer"
                          title={isEn ? 'Revoke' : 'हटाएँ'}
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {currentUser.role === 'SUPER_ADMIN' && onOpenAdminPanel && (
              <button
                type="button"
                onClick={() => {
                  onClose();
                  onOpenAdminPanel();
                }}
                className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg"
              >
                <Crown className="w-4 h-4" />
                <span>{isEn ? 'Open Owner Security Center' : 'ओनर सिक्योरिटी सेंटर खोलें'}</span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onLogout();
                onClose();
              }}
              className="w-full min-h-[42px] rounded-xl border border-rose-500/30 bg-rose-950/20 text-rose-300 hover:bg-rose-900/40 text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer transition"
            >
              <LogOut className="w-4 h-4" />
              <span>{isEn ? 'Sign Out / Logout' : 'लॉगआउट करें'}</span>
            </button>
          </div>
        ) : (
          <form onSubmit={handleSignIn} className="space-y-3.5">
            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Email Address' : 'ईमेल पता'}
              </label>
              <input
                type="email"
                value={userEmail}
                onChange={(e) => setUserEmail(e.target.value)}
                placeholder="user@example.com"
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-3 py-2.5 text-sm text-[var(--ak-text)]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Password' : 'पासवर्ड'}
              </label>
              <input
                type="password"
                value={userPassword}
                onChange={(e) => setUserPassword(e.target.value)}
                placeholder="••••••••••••"
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-3 py-2.5 text-sm text-[var(--ak-text)]"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-xs sm:text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>{loading ? (isEn ? 'Signing in...' : 'लॉगिन...') : isEn ? 'Sign In' : 'लॉगिन करें'}</span>
            </button>
          </form>
        )}

        <AstrologerConsultStrip variant="compact" language={language} />
      </div>
    </div>
  );
};
