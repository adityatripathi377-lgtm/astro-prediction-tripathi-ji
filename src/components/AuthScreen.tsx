import React, { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  Globe,
  KeyRound,
  Lock,
  Mail,
  Phone,
  Shield,
  ShieldCheck,
  Sparkles,
  User,
} from 'lucide-react';
import { useSiteConfig } from '../context/SiteConfigContext';
import { AstrologerConsultStrip } from './AstrologerConsultStrip';

export interface AuthenticatedUserSummary {
  email: string;
  role: 'SUPER_ADMIN' | 'NORMAL_USER';
  name?: string;
  mobile?: string;
}

interface AuthScreenProps {
  onLoginSuccess: (user: AuthenticatedUserSummary) => void;
  language: 'hi-IN' | 'en-IN';
}

type AuthMode =
  | 'login'
  | 'signup'
  | 'otp_login'
  | 'forgot_password'
  | 'verify_otp'
  | 'reset_password'
  | 'owner_setup';

declare global {
  interface Window {
    google?: {
      accounts?: {
        id?: {
          initialize: (cfg: {
            client_id: string;
            callback: (resp: { credential?: string }) => void;
          }) => void;
          renderButton: (el: HTMLElement, opts: Record<string, unknown>) => void;
        };
      };
    };
  }
}

export const AuthScreen: React.FC<AuthScreenProps> = ({ onLoginSuccess, language }) => {
  const { siteConfig } = useSiteConfig();
  const isEn = language.startsWith('en');

  const [mode, setMode] = useState<AuthMode>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [totpCode, setTotpCode] = useState('');
  const [mfaRequired, setMfaRequired] = useState(false);

  const [fullName, setFullName] = useState('');
  const [mobile, setMobile] = useState('');
  const [otpCode, setOtpCode] = useState('');
  const [resetCode, setResetCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [setupPasscode, setSetupPasscode] = useState('');
  const [setupConfirmPasscode, setSetupConfirmPasscode] = useState('');

  const [ownerSetupRequired, setOwnerSetupRequired] = useState(false);
  const [googleEnabled, setGoogleEnabled] = useState(false);

  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  const googleBtnRef = useRef<HTMLDivElement | null>(null);
  const googleClientId = (import.meta.env.VITE_GOOGLE_CLIENT_ID as string | undefined)?.trim() || '';

  useEffect(() => {
    let cancelled = false;
    fetch('/api/auth/setup-status', { credentials: 'include', cache: 'no-store' })
      .then(async (res) => {
        if (!res.ok) return;
        const data = (await res.json()) as {
          ownerSetupRequired?: boolean;
          googleEnabled?: boolean;
        };
        if (!cancelled) {
          setOwnerSetupRequired(Boolean(data.ownerSetupRequired));
          setGoogleEnabled(Boolean(data.googleEnabled && googleClientId));
        }
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [googleClientId]);

  useEffect(() => {
    if (!googleEnabled || !googleClientId || mode !== 'login' || !googleBtnRef.current) {
      return;
    }

    const renderGoogleButton = () => {
      if (!window.google?.accounts?.id || !googleBtnRef.current) return;
      googleBtnRef.current.innerHTML = '';
      window.google.accounts.id.initialize({
        client_id: googleClientId,
        callback: async (response: { credential?: string }) => {
          if (!response.credential) return;
          setLoading(true);
          setErrorMsg(null);
          try {
            const res = await fetch('/api/auth/google', {
              method: 'POST',
              credentials: 'include',
              headers: {
                'Content-Type': 'application/json',
                'X-Requested-With': 'XMLHttpRequest',
              },
              body: JSON.stringify({ credential: response.credential }),
            });
            const data = await res.json();
            if (res.status === 202 && data.pendingApproval) {
              setSuccessMsg(
                data.message ||
                  (isEn
                    ? 'Account created and awaiting administrator approval.'
                    : 'खाता बन गया है और एडमिन अनुमोदन की प्रतीक्षा में है।')
              );
              return;
            }
            if (!res.ok || !data.user) {
              setErrorMsg(data.error || 'Google Sign-In failed.');
              return;
            }
            onLoginSuccess(data.user);
          } catch {
            setErrorMsg('Google OAuth connection error.');
          } finally {
            setLoading(false);
          }
        },
      });
      window.google.accounts.id.renderButton(googleBtnRef.current, {
        theme: 'filled_black',
        size: 'large',
        width: '100%',
        shape: 'pill',
      });
    };

    if (window.google?.accounts?.id) {
      renderGoogleButton();
      return;
    }

    const scriptId = 'google-gsi-client';
    if (!document.getElementById(scriptId)) {
      const script = document.createElement('script');
      script.id = scriptId;
      script.src = 'https://accounts.google.com/gsi/client';
      script.async = true;
      script.defer = true;
      script.onload = renderGoogleButton;
      document.head.appendChild(script);
    }
  }, [googleEnabled, googleClientId, mode, isEn, onLoginSuccess]);

  const authHeaders = {
    'Content-Type': 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanPass = password.trim();

    if (!cleanEmail || !cleanPass) {
      setErrorMsg(isEn ? 'Please enter email and password.' : 'कृपया ईमेल और पासवर्ड दर्ज करें।');
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({
          email: cleanEmail,
          password: cleanPass,
          totpCode: mfaRequired ? totpCode.trim() : undefined,
        }),
      });
      const data = await res.json();
      if (data?.code === 'OWNER_SETUP_REQUIRED') {
        setOwnerSetupRequired(true);
        setMode('owner_setup');
        setErrorMsg(data.error);
        return;
      }
      if (data?.mfaRequired) {
        setMfaRequired(true);
        setErrorMsg(
          data.error ||
            (isEn
              ? 'Enter the 6-digit code from your authenticator app.'
              : 'अपने ऑथेंटिकेटर ऐप से 6-अंकों का 2FA कोड दर्ज करें।')
        );
        return;
      }
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || (isEn ? 'Invalid email or password.' : 'अमान्य ईमेल या पासवर्ड।'));
        return;
      }
      onLoginSuccess(data.user);
    } catch {
      setErrorMsg(isEn ? 'Server connection failed.' : 'सर्वर से संपर्क नहीं हो सका।');
    } finally {
      setLoading(false);
    }
  };

  const handleOwnerSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    const pass = setupPasscode.trim();
    if (!cleanEmail || pass.length < 8) {
      setErrorMsg(
        isEn
          ? 'Enter owner email and a strong password (min 8 characters).'
          : 'ओनर ईमेल और कम से कम 8 अक्षरों का सुरक्षित पासवर्ड दर्ज करें।'
      );
      return;
    }
    if (pass !== setupConfirmPasscode.trim()) {
      setErrorMsg(isEn ? 'Passwords do not match.' : 'दोनों पासवर्ड मेल नहीं खा रहे हैं।');
      return;
    }
    setLoading(true);
    try {
      const res = await fetch('/api/auth/owner-setup', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ email: cleanEmail, passcode: pass }),
      });
      const data = await res.json();
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || 'Owner setup failed.');
        return;
      }
      setOwnerSetupRequired(false);
      onLoginSuccess(data.user);
    } catch {
      setErrorMsg(isEn ? 'Connection failed.' : 'सर्वर से संपर्क विफल रहा।');
    } finally {
      setLoading(false);
    }
  };

  const handleSignup = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const name = fullName.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanMobile = mobile.trim();
    const cleanPass = password.trim();

    if (!name || !cleanEmail || !cleanPass) {
      setErrorMsg(
        isEn ? 'Please fill in Name, Email, and Password.' : 'कृपया नाम, ईमेल और पासवर्ड भरें।'
      );
      return;
    }
    if (cleanPass.length < 6) {
      setErrorMsg(
        isEn ? 'Password must be at least 6 characters.' : 'पासवर्ड कम से कम 6 अक्षरों का होना चाहिए।'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/register', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({
          name,
          email: cleanEmail,
          mobile: cleanMobile,
          password: cleanPass,
        }),
      });
      const data = await res.json();
      if (res.status === 202 && data.pendingApproval) {
        setSuccessMsg(
          data.message ||
            (isEn
              ? 'Registration submitted! Awaiting administrator approval.'
              : 'पंजीकरण पूर्ण! एडमिन अनुमोदन के बाद लॉगिन करें।')
        );
        return;
      }
      if (!res.ok || !data.user) {
        setErrorMsg(data.error || (isEn ? 'Registration failed.' : 'पंजीकरण विफल रहा।'));
        return;
      }
      setSuccessMsg(
        isEn ? 'Registration successful! Welcome.' : 'सफल पंजीकरण! पोर्टल में आपका स्वागत है।'
      );
      setTimeout(() => {
        onLoginSuccess(data.user);
      }, 450);
    } catch {
      setErrorMsg(isEn ? 'Server error during registration.' : 'पंजीकरण के दौरान सर्वर त्रुटि।');
    } finally {
      setLoading(false);
    }
  };

  const handleSendOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanMobile = mobile.trim();
    if (!cleanMobile || cleanMobile.length < 10) {
      setErrorMsg(
        isEn
          ? 'Please enter a valid 10-digit mobile number.'
          : 'कृपया वैध 10-अंकों का मोबाइल नंबर दर्ज करें।'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/send-otp', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ identifier: cleanMobile }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || (isEn ? 'Could not send OTP.' : 'OTP भेजने में विफल।'));
        return;
      }
      setSuccessMsg(
        isEn ? 'OTP sent to mobile successfully.' : 'मोबाइल पर OTP सफलतापूर्वक भेज दिया गया है।'
      );
      setMode('verify_otp');
    } catch {
      setErrorMsg(isEn ? 'Failed to send OTP.' : 'OTP भेजने में त्रुटि।');
    } finally {
      setLoading(false);
    }
  };

  const handleVerifyOtpLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanMobile = mobile.trim();
    const cleanCode = otpCode.trim();

    if (!cleanCode) {
      setErrorMsg(isEn ? 'Please enter the OTP code.' : 'कृपया OTP कोड दर्ज करें।');
      return;
    }

    setLoading(true);
    try {
      const loginRes = await fetch('/api/auth/login', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ mobile: cleanMobile, otp: cleanCode }),
      });
      const loginData = await loginRes.json();
      if (!loginRes.ok || !loginData.user) {
        setErrorMsg(loginData.error || (isEn ? 'OTP verification failed.' : 'OTP सत्यापन विफल।'));
        return;
      }
      onLoginSuccess(loginData.user);
    } catch {
      setErrorMsg(isEn ? 'OTP verification error.' : 'OTP सत्यापन त्रुटि।');
    } finally {
      setLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setErrorMsg(
        isEn ? 'Please enter your registered email.' : 'कृपया अपना पंजीकृत ईमेल दर्ज करें।'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/forgot-password', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ email: cleanEmail }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Failed to send reset instructions.');
        return;
      }
      setSuccessMsg(
        isEn
          ? 'Password reset code sent to your email.'
          : 'ईमेल पर पासवर्ड रीसेट कोड भेज दिया गया है।'
      );
      setMode('reset_password');
    } catch {
      setErrorMsg('Server error during password recovery.');
    } finally {
      setLoading(false);
    }
  };

  const handleResetPasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const cleanEmail = email.trim().toLowerCase();
    const cleanCode = resetCode.trim();
    const cleanNewPass = newPassword.trim();

    if (!cleanCode || !cleanNewPass || cleanNewPass.length < 6) {
      setErrorMsg(
        isEn
          ? 'Enter valid OTP code and new password (min 6 chars).'
          : 'वैध कोड व कम से कम 6 अक्षरों का नया पासवर्ड दर्ज करें।'
      );
      return;
    }

    setLoading(true);
    try {
      const res = await fetch('/api/auth/reset-password', {
        method: 'POST',
        credentials: 'include',
        headers: authHeaders,
        body: JSON.stringify({ email: cleanEmail, code: cleanCode, newPassword: cleanNewPass }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErrorMsg(data.error || 'Reset password failed.');
        return;
      }
      setSuccessMsg(
        isEn
          ? 'Password reset successfully! Please login.'
          : 'पासवर्ड सफलतापूर्वक बदल गया है! अब लॉगिन करें।'
      );
      setTimeout(() => {
        setMode('login');
        setPassword('');
        setNewPassword('');
      }, 900);
    } catch {
      setErrorMsg('Server connection error.');
    } finally {
      setLoading(false);
    }
  };

  const registrationDisabled = siteConfig.allowRegistration === false;

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 bg-gradient-to-br from-[#070B1E] via-[#170C34] to-[#081533] text-[var(--ak-text)] relative overflow-hidden">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-20"
        style={{
          background:
            'radial-gradient(circle at 50% 30%, rgba(212, 175, 55, 0.25), transparent 70%), radial-gradient(circle at 10% 80%, rgba(124, 58, 237, 0.2), transparent 60%)',
        }}
      />

      <div className="relative z-10 w-full max-w-md rounded-2xl obsidian-card border border-[var(--ak-gold)]/40 p-6 sm:p-8 shadow-2xl space-y-5">
        {/* Header Branding */}
        <div className="text-center space-y-2">
          <div className="inline-flex w-14 h-14 rounded-2xl border border-[var(--ak-gold)]/50 bg-gradient-to-br from-[#2A1E0E] to-[#121622] items-center justify-center shadow-[0_0_24px_rgba(198,161,91,0.3)] mx-auto">
            <span className="text-2xl text-[var(--ak-gold-champagne)]">ॐ</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-display font-bold text-[var(--ak-gold-champagne)]">
            {siteConfig.siteTitle}
          </h1>
          <p className="text-xs text-[var(--ak-muted)]">
            {isEn
              ? 'Vedic Astrology & Swiss Ephemeris Portal'
              : 'वैदिक ज्योतिष एवं Swiss Ephemeris पोर्टल'}
          </p>
        </div>

        {/* Mode Selector Tabs */}
        {(mode === 'login' || mode === 'signup' || mode === 'otp_login') && (
          <div className="grid grid-cols-3 gap-1 p-1 rounded-xl bg-[var(--ak-card-elevated)] border border-white/10 text-xs">
            <button
              type="button"
              onClick={() => {
                setMode('login');
                setErrorMsg(null);
                setSuccessMsg(null);
                setMfaRequired(false);
              }}
              className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                mode === 'login'
                  ? 'bg-[var(--ak-gold)] text-black shadow'
                  : 'text-[var(--ak-muted)] hover:text-white'
              }`}
            >
              {isEn ? 'Login' : 'लॉगिन'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('signup');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                mode === 'signup'
                  ? 'bg-[var(--ak-gold)] text-black shadow'
                  : 'text-[var(--ak-muted)] hover:text-white'
              }`}
            >
              {isEn ? 'Register' : 'रजिस्टर'}
            </button>
            <button
              type="button"
              onClick={() => {
                setMode('otp_login');
                setErrorMsg(null);
                setSuccessMsg(null);
              }}
              className={`py-2 rounded-lg font-bold transition cursor-pointer ${
                mode === 'otp_login'
                  ? 'bg-[var(--ak-gold)] text-black shadow'
                  : 'text-[var(--ak-muted)] hover:text-white'
              }`}
            >
              {isEn ? 'Mobile OTP' : 'मोबाइल OTP'}
            </button>
          </div>
        )}

        {errorMsg && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-rose-300 flex items-start gap-2 animate-fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-400 mt-0.5" />
            <span>{errorMsg}</span>
          </div>
        )}

        {successMsg && (
          <div className="rounded-xl border border-emerald-500/40 bg-emerald-500/10 p-3 text-xs text-emerald-300 flex items-center gap-2 animate-fade-in">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
            <span>{successMsg}</span>
          </div>
        )}

        {/* 1. EMAIL + PASSWORD LOGIN */}
        {mode === 'login' && (
          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Email Address' : 'ईमेल पता'}
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-3 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <Mail className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <div>
              <div className="flex items-center justify-between mb-1">
                <label className="text-xs font-semibold text-[var(--ak-muted)]">
                  {isEn ? 'Password' : 'पासवर्ड'}
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setMode('forgot_password');
                    setErrorMsg(null);
                  }}
                  className="text-[11px] text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
                >
                  {isEn ? 'Forgot Password?' : 'पासवर्ड भूल गए?'}
                </button>
              </div>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-10 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <Lock className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3.5 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[var(--ak-muted)] hover:text-white cursor-pointer"
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            {mfaRequired && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 space-y-2">
                <label className="block text-xs font-semibold text-amber-300 flex items-center gap-1.5">
                  <ShieldCheck className="w-4 h-4" />
                  <span>
                    {isEn ? 'Two-Factor Authentication Code' : '2FA ऑथेंटिकेटर कोड (6 अंक)'}
                  </span>
                </label>
                <input
                  type="text"
                  value={totpCode}
                  onChange={(e) => setTotpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  required
                  className="w-full rounded-xl border border-amber-500/40 bg-[#0D1017] px-3 py-2 text-center font-mono text-lg tracking-widest text-amber-200 focus:border-[var(--ak-gold)] focus:outline-none"
                />
              </div>
            )}

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {loading
                  ? isEn
                    ? 'Verifying...'
                    : 'सत्यापन हो रहा है...'
                  : isEn
                  ? 'Login to Portal'
                  : 'पोर्टल में लॉगिन करें'}
              </span>
            </button>

            {ownerSetupRequired && (
              <button
                type="button"
                onClick={() => {
                  setMode('owner_setup');
                  setErrorMsg(null);
                  setSuccessMsg(null);
                }}
                className="w-full text-center text-[11px] text-amber-300 hover:underline cursor-pointer pt-1"
              >
                {isEn
                  ? 'First-Time Owner Setup (Initialize Security Passcode)'
                  : 'प्रथम-बार ओनर सेटअप (सुरक्षा पासकोड निर्धारित करें)'}
              </button>
            )}

            {googleEnabled ? (
              <div className="space-y-2 pt-1">
                <div className="relative flex py-1 items-center">
                  <div className="flex-grow border-t border-white/10" />
                  <span className="flex-shrink mx-4 text-[11px] text-[var(--ak-muted)] uppercase">
                    {isEn ? 'Or continue with' : 'या इसके साथ जारी रखें'}
                  </span>
                  <div className="flex-grow border-t border-white/10" />
                </div>
                <div ref={googleBtnRef} className="flex justify-center" />
              </div>
            ) : (
              <div className="pt-1 text-center text-[11px] text-[var(--ak-muted)] flex items-center justify-center gap-1.5">
                <Globe className="w-3.5 h-3.5 text-amber-400/70" />
                <span>
                  {isEn
                    ? 'One-time login — stays securely signed in until you log out'
                    : 'एक बार लॉगिन करें — लॉगआउट करने तक स्वतः लॉगिन रहेगा'}
                </span>
              </div>
            )}
          </form>
        )}

        {/* FIRST-RUN OWNER SETUP */}
        {mode === 'owner_setup' && ownerSetupRequired && (
          <form onSubmit={handleOwnerSetup} className="space-y-3.5">
            <div className="rounded-xl border border-amber-500/35 bg-amber-500/10 p-3 text-xs text-amber-200 space-y-1">
              <div className="font-bold flex items-center gap-1.5">
                <Shield className="w-4 h-4 text-amber-400" />
                <span>{isEn ? 'First-Run Owner Initialization' : 'प्रथम ओनर पासवर्ड सेटअप'}</span>
              </div>
              <p className="text-[11px] text-amber-100/80">
                {isEn
                  ? 'Enter your verified owner email and choose a strong master password (min 8 characters). This one-time setup locks immediately after completion.'
                  : 'अपना सत्यापित ओनर ईमेल और कम से कम 8 अक्षरों का मज़बूत पासवर्ड सेट करें।'}
              </p>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Verified Owner Email' : 'सत्यापित ओनर ईमेल'}
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-3 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'New Owner Password (min 8 chars)' : 'नया ओनर पासवर्ड (न्यूनतम 8 अक्षर)'}
              </label>
              <input
                type="password"
                value={setupPasscode}
                onChange={(e) => setSetupPasscode(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-3 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Confirm Owner Password' : 'पासवर्ड की पुष्टि करें'}
              </label>
              <input
                type="password"
                value={setupConfirmPasscode}
                onChange={(e) => setSetupConfirmPasscode(e.target.value)}
                required
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-3 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>{isEn ? 'Initialize Owner Account' : 'ओनर खाता सक्रिय करें'}</span>
            </button>

            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
            >
              {isEn ? 'Back to Login' : 'वापस लॉगिन पर जाएँ'}
            </button>
          </form>
        )}

        {/* 2. SIGN UP FORM */}
        {mode === 'signup' && (
          <form onSubmit={handleSignup} className="space-y-3.5">
            {registrationDisabled && (
              <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3 text-xs text-amber-200">
                {isEn
                  ? 'New user registrations are temporarily paused by the administrator.'
                  : 'नए उपयोगकर्ता पंजीकरण अभी एडमिन द्वारा अस्थायी रूप से रोके गए हैं।'}
              </div>
            )}

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Full Name' : 'पूरा नाम'}
              </label>
              <div className="relative">
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="आपका पूरा नाम"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-3 py-2 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <User className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Email Address' : 'ईमेल पता'}
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-3 py-2 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <Mail className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3 pointer-events-none" />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Mobile Number (+91)' : 'मोबाइल नंबर (+91)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-[var(--ak-gold-champagne)] font-mono font-bold">
                  +91
                </span>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-12 pr-3 py-2 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Create Password (min 6 chars)' : 'पासवर्ड बनाएँ (न्यूनतम 6 अक्षर)'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-10 py-2 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <Lock className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-2.5 text-[var(--ak-muted)] hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div className="text-[11px] text-[var(--ak-muted)] leading-relaxed">
              {isEn
                ? 'Registered accounts receive personal NORMAL_USER access to Vedic Kundli, charts, and Panchang tools.'
                : 'पंजीकृत सदस्यों को अपनी व्यक्तिगत कुंडली, D1–D81 चार्ट एवं पंचांग सेवाओं का सुरक्षित उपयोग प्राप्त होता है।'}
            </div>

            <button
              type="submit"
              disabled={loading || registrationDisabled}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <Sparkles className="w-4 h-4" />
              <span>
                {loading
                  ? isEn
                    ? 'Creating Account...'
                    : 'खाता बन रहा है...'
                  : isEn
                  ? 'Register & Enter App'
                  : 'रजिस्टर करें व ऐप में प्रवेश करें'}
              </span>
            </button>
          </form>
        )}

        {/* 3. MOBILE OTP LOGIN */}
        {mode === 'otp_login' && (
          <form onSubmit={handleSendOtp} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Enter Registered Mobile Number (+91)' : 'पंजीकृत मोबाइल नंबर दर्ज करें (+91)'}
              </label>
              <div className="relative flex items-center">
                <span className="absolute left-3 text-xs text-[var(--ak-gold-champagne)] font-mono font-bold">
                  +91
                </span>
                <input
                  type="tel"
                  value={mobile}
                  onChange={(e) => setMobile(e.target.value.replace(/\D/g, '').slice(0, 10))}
                  placeholder="9876543210"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-12 pr-3 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <Phone className="w-4 h-4" />
              <span>
                {loading
                  ? isEn
                    ? 'Sending OTP...'
                    : 'OTP भेजा जा रहा है...'
                  : isEn
                  ? 'Send OTP Code'
                  : 'OTP कोड भेजें'}
              </span>
            </button>
          </form>
        )}

        {/* 4. VERIFY OTP STEP */}
        {mode === 'verify_otp' && (
          <form onSubmit={handleVerifyOtpLogin} className="space-y-4">
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn
                ? `Enter 6-digit OTP sent to +91 ${mobile}`
                : `+91 ${mobile} पर भेजा गया 6-अंकों का OTP दर्ज करें`}
            </div>

            <div>
              <input
                type="text"
                value={otpCode}
                onChange={(e) => setOtpCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                required
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-4 py-3 text-center font-mono text-xl tracking-widest text-[var(--ak-gold-champagne)] focus:border-[var(--ak-gold)] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <CheckCircle2 className="w-4 h-4" />
              <span>
                {loading
                  ? isEn
                    ? 'Verifying OTP...'
                    : 'सत्यापन हो रहा है...'
                  : isEn
                  ? 'Verify & Login'
                  : 'सत्यापित कर लॉगिन करें'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('otp_login')}
              className="w-full text-center text-xs text-[var(--ak-muted)] hover:text-white cursor-pointer"
            >
              {isEn ? 'Change Mobile Number' : 'मोबाइल नंबर बदलें'}
            </button>
          </form>
        )}

        {/* 5. FORGOT PASSWORD STEP */}
        {mode === 'forgot_password' && (
          <form onSubmit={handleForgotPassword} className="space-y-4">
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn
                ? 'Enter your registered email address to receive password reset instructions.'
                : 'पासवर्ड रीसेट निर्देश प्राप्त करने के लिए अपना पंजीकृत ईमेल दर्ज करें।'}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Registered Email' : 'पंजीकृत ईमेल'}
              </label>
              <div className="relative">
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="your.email@example.com"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-3 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <Mail className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3.5 pointer-events-none" />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <KeyRound className="w-4 h-4" />
              <span>
                {loading
                  ? isEn
                    ? 'Sending...'
                    : 'भेजा जा रहा है...'
                  : isEn
                  ? 'Send Reset Code'
                  : 'रीसेट कोड भेजें'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => setMode('login')}
              className="w-full text-center text-xs text-[var(--ak-gold-champagne)] hover:underline cursor-pointer"
            >
              {isEn ? 'Back to Login' : 'वापस लॉगिन पर जाएँ'}
            </button>
          </form>
        )}

        {/* 6. RESET PASSWORD SUBMIT STEP */}
        {mode === 'reset_password' && (
          <form onSubmit={handleResetPasswordSubmit} className="space-y-4">
            <div className="text-xs text-[var(--ak-muted)]">
              {isEn
                ? 'Enter the reset code sent to your email and your new password.'
                : 'ईमेल पर प्राप्त रीसेट कोड व नया पासवर्ड दर्ज करें।'}
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'Reset Code' : 'रीसेट कोड'}
              </label>
              <input
                type="text"
                value={resetCode}
                onChange={(e) => setResetCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="123456"
                required
                className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] px-3 py-2 text-center font-mono text-lg tracking-widest text-[var(--ak-gold-champagne)] focus:border-[var(--ak-gold)] focus:outline-none"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[var(--ak-muted)] mb-1">
                {isEn ? 'New Password (min 6 chars)' : 'नया पासवर्ड (न्यूनतम 6 अक्षर)'}
              </label>
              <div className="relative">
                <input
                  type={showPassword ? 'text' : 'password'}
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  placeholder="••••••••••••"
                  required
                  className="w-full rounded-xl border border-white/15 bg-[var(--ak-card-elevated)] pl-10 pr-10 py-2.5 text-sm text-[var(--ak-text)] focus:border-[var(--ak-gold)] focus:outline-none"
                />
                <Lock className="w-4 h-4 text-[var(--ak-muted)] absolute left-3 top-3.5 pointer-events-none" />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-[var(--ak-muted)] hover:text-white cursor-pointer"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full min-h-[44px] rounded-xl obsidian-btn-gold text-sm font-bold flex items-center justify-center gap-2 cursor-pointer shadow-lg disabled:opacity-50"
            >
              <Lock className="w-4 h-4" />
              <span>
                {loading
                  ? isEn
                    ? 'Updating...'
                    : 'अपडेट हो रहा है...'
                  : isEn
                  ? 'Update Password & Login'
                  : 'पासवर्ड अपडेट करें'}
              </span>
            </button>
          </form>
        )}

        <div className="pt-2 border-t border-white/10">
          <AstrologerConsultStrip variant="compact" language={language} />
        </div>
      </div>
    </div>
  );
};
