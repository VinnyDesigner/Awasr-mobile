import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  HelpCircle,
  KeyRound,
  Loader2,
  Lock,
  ShieldCheck,
  WifiOff,
} from 'lucide-react';
import { AwasrLogo } from '../components/AwasrLogo';
import { MobileStatusBar } from '../components/MobileStatusBar';
import { useFieldApp } from '../context/FieldAppContext';

export const LoginScreen: React.FC = () => {
  const navigate = useNavigate();
  const { isOnline, session, loginWithSso, pushToast } = useFieldApp();

  const [email, setEmail] = useState(session?.email || 'engineer01@awasr.om');
  const [ssoSecret, setSsoSecret] = useState('AwasrField#2026');
  const [showSecret, setShowSecret] = useState(false);
  const [acceptedPolicy, setAcceptedPolicy] = useState(true);
  const [authTab, setAuthTab] = useState<'sso' | 'offline'>('sso');
  const [step, setStep] = useState<'sso' | 'mfa' | 'loading' | 'support'>('sso');
  const [mfaCode, setMfaCode] = useState('482910');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const isExpiredSession = Boolean(session && !session.authenticated);
  const hasOfflineSession = Boolean(session?.offlineAuthorized && session?.authenticated);

  const handleStartSso = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    if (!acceptedPolicy) {
      setErrorMsg('Please accept the AWASR GIS Security Policy & Offline Terms to continue.');
      return;
    }
    if (!isOnline && !session?.offlineAuthorized) {
      setErrorMsg(
        'First-time authentication requires active connectivity to AWASR Identity Provider (Azure AD / OIDC).'
      );
      return;
    }
    if (!email.toLowerCase().endsWith('@awasr.om')) {
      setErrorMsg('Enter an authorized @awasr.om corporate email address.');
      return;
    }
    if (ssoSecret.trim().length < 6) {
      setErrorMsg('Enter your AWASR SSO credential or token.');
      return;
    }
    setStep('mfa');
  };

  const handleVerifyMfa = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setStep('loading');
    await new Promise((r) => setTimeout(r, 650));
    const res = await loginWithSso({ email, mfaCode });
    if (!res.ok) {
      setStep('mfa');
      setErrorMsg(res.error || 'Authentication failed.');
      return;
    }
    pushToast({
      title: 'Signed in via AWASR Enterprise SSO',
      description: 'Authorized offline policy active for Muscat – Seeb.',
      tone: 'success',
    });
    navigate('/home');
  };

  return (
    <div className="min-h-screen w-full bg-[#161C30] sm:flex sm:items-center sm:justify-center sm:p-4">
      <div
        className="relative flex h-screen w-full flex-col overflow-hidden sm:h-[844px] sm:w-[390px] sm:rounded-[36px] sm:border-[6px] sm:border-[#262E4A] sm:shadow-[0_24px_75px_rgba(0,0,0,0.6)]"
        style={{
          background: 'linear-gradient(180deg, #FFFFFF 0%, #FAFBFD 55%, #F5F7FB 100%)',
        }}
      >
        {/* Bottom Layered Silk Ribbon Shape (strictly clipped to 844px frame) */}
        <div className="pointer-events-none absolute inset-0 z-0 overflow-hidden">
          <div className="absolute inset-x-0 -bottom-8">
            <div
              className="h-24 w-full"
              style={{
                background: 'linear-gradient(180deg, #FFFFFF 0%, rgba(255,255,255,0) 100%)',
                marginBottom: '-6rem',
                position: 'relative',
                zIndex: 2,
              }}
            />
            <img
              src="/login-wave.png"
              alt=""
              aria-hidden="true"
              className="w-full h-[405px] object-cover object-center mix-blend-multiply opacity-95"
            />
            <div
              className="pointer-events-none absolute inset-0 opacity-20 mix-blend-color"
              style={{
                background: 'linear-gradient(115deg, #74158C 0%, #AD008B 45%, #009CA6 100%)',
              }}
            />
          </div>
        </div>

        {/* Mobile Status Bar */}
        <MobileStatusBar tone="glass" />

        {/* Foreground Scrollable Layer (locked inside 844px frame) */}
        <div className="relative z-10 flex flex-1 flex-col justify-between overflow-y-auto no-scrollbar">

        {/* Top Brand Row */}
        <div className="relative z-10 px-5 pt-3">
          <AwasrLogo variant="compact" />
        </div>

        {/* Editorial Hero + Floating Micro-Bubbles (Navos-inspired layout in AWASR palette) */}
        <div className="relative z-10 px-5 pt-4 pb-2">
          <div className="flex items-end justify-between gap-2">
            <div>
              <p className="text-[9.5px] font-bold uppercase tracking-[0.26em] text-[#64748B]">
                AWASR OMAN
              </p>
              <h1
                className="bg-clip-text text-[32px] font-extrabold leading-none tracking-tight text-transparent"
                style={{
                  backgroundImage: 'linear-gradient(125deg, #161C30 0%, #74158C 58%, #009CA6 100%)',
                }}
              >
                Field GIS
              </h1>
              <p className="mt-1 text-[9.5px] font-bold uppercase tracking-[0.2em] text-[#009CA6]">
                CONNECTED OPERATIONS
              </p>
            </div>

            {/* Cascading Frosted Micro-Bubbles */}
            <div className="flex flex-col items-end gap-1.5 text-right">
              <span className="rounded-xl bg-white/45 px-2.5 py-1 text-[9.5px] font-medium text-[#64748B]/75 backdrop-blur-xs">
                Oman Fiber Network Ready
              </span>
              <span className="rounded-xl bg-white/70 px-2.5 py-1 text-[10px] font-semibold text-[#64748B] shadow-2xs backdrop-blur-sm">
                Muscat – Seeb GIS Synced
              </span>
              <span className="rounded-xl border border-white/90 bg-white/90 px-2.5 py-1 text-[10.5px] font-bold text-[#172033] shadow-xs backdrop-blur-md">
                Verify identity to enter field workspace.
              </span>
            </div>
          </div>
        </div>

        {/* Elevated Frosted White Login Card */}
        <div className="relative z-10 flex-1 px-5 py-3 flex flex-col justify-center space-y-3">
          {!isOnline && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-amber-300/80 bg-amber-50/90 p-3 text-[11.5px] text-amber-900 backdrop-blur-md">
              <WifiOff className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <div>
                <p className="font-bold">Device Offline</p>
                <p className="mt-0.5">
                  {hasOfflineSession
                    ? 'Authorized offline session detected. You may continue offline work.'
                    : 'First-time SSO login requires internet connectivity.'}
                </p>
              </div>
            </div>
          )}

          {isExpiredSession && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-red-200 bg-red-50/90 p-3 text-[11.5px] text-[#991B1B] backdrop-blur-md">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <div>
                <p className="font-bold">Enterprise Session Expired</p>
                <p className="mt-0.5">Re-authenticate via Enterprise SSO & MFA to resume syncing.</p>
              </div>
            </div>
          )}

          {errorMsg && (
            <div className="flex items-start gap-2 rounded-2xl border border-red-200 bg-red-50/95 p-3 text-[12px] font-medium text-[#991B1B] backdrop-blur-md">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <span>{errorMsg}</span>
            </div>
          )}

          {step === 'sso' && (
            <form
              onSubmit={handleStartSso}
              className="crystal-card-strong rounded-[24px] p-5 space-y-4"
            >
              <div>
                <h2 className="text-[18px] font-extrabold text-[#172033]">Sign in to AWASR Field</h2>

                {/* Clean Underline Tabs */}
                <div className="mt-3 flex items-center gap-5 border-b border-slate-200/70">
                  <button
                    type="button"
                    onClick={() => setAuthTab('sso')}
                    className={`pb-2 text-[13px] font-bold transition relative ${
                      authTab === 'sso' ? 'text-[#74158C]' : 'text-[#64748B]'
                    }`}
                  >
                    Enterprise SSO
                    {authTab === 'sso' && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#74158C]" />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => setAuthTab('offline')}
                    className={`pb-2 text-[13px] font-bold transition relative ${
                      authTab === 'offline' ? 'text-[#009CA6]' : 'text-[#64748B]'
                    }`}
                  >
                    Offline Access
                    {authTab === 'offline' && (
                      <span className="absolute bottom-0 left-0 right-0 h-[2.5px] rounded-full bg-[#009CA6]" />
                    )}
                  </button>
                </div>
              </div>

              {authTab === 'sso' ? (
                <>
                  <div className="space-y-3">
                    <input
                      type="email"
                      aria-label="AWASR Corporate Email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="engineer01@awasr.om"
                      className="min-h-[46px] w-full rounded-xl bg-[#F2F4F9] px-3.5 text-[14px] font-medium text-[#172033] outline-none ring-1 ring-transparent focus:bg-white focus:ring-[#74158C]/40 transition"
                    />

                    <div className="relative">
                      <input
                        type={showSecret ? 'text' : 'password'}
                        aria-label="SSO Access Credential"
                        value={ssoSecret}
                        onChange={(e) => setSsoSecret(e.target.value)}
                        placeholder="Enterprise SSO Token"
                        className="min-h-[46px] w-full rounded-xl bg-[#F2F4F9] pl-3.5 pr-11 text-[14px] font-medium text-[#172033] outline-none ring-1 ring-transparent focus:bg-white focus:ring-[#74158C]/40 transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowSecret((v) => !v)}
                        className="absolute right-2 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#64748B] hover:text-[#172033]"
                        aria-label={showSecret ? 'Hide credential' : 'Show credential'}
                      >
                        {showSecret ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <label className="flex items-start gap-2 text-[11.5px] text-[#64748B] cursor-pointer">
                    <input
                      type="checkbox"
                      checked={acceptedPolicy}
                      onChange={(e) => setAcceptedPolicy(e.target.checked)}
                      className="mt-0.5 h-4 w-4 rounded accent-[#74158C]"
                    />
                    <span>
                      I acknowledge <strong className="text-[#74158C]">AWASR GIS Security Policy</strong> &{' '}
                      <strong className="text-[#009CA6]">Offline Terms</strong>
                    </span>
                  </label>

                  <button
                    type="submit"
                    className="touch-target flex w-full items-center justify-center gap-2 rounded-xl px-4 py-3 text-[15px] font-bold text-white shadow-[0_8px_22px_rgba(116,21,140,0.35)] active:scale-[0.98] transition"
                    style={{
                      background: 'linear-gradient(90deg, #74158C 0%, #AD008B 58%, #009CA6 100%)',
                    }}
                  >
                    <ShieldCheck className="h-4.5 w-4.5" />
                    Sign In with SSO
                  </button>

                  {hasOfflineSession && (
                    <button
                      type="button"
                      onClick={() => navigate('/home')}
                      className="touch-target flex w-full items-center justify-center rounded-xl border border-[#009CA6]/40 bg-[#009CA6]/10 px-4 py-2 text-[13px] font-bold text-[#007B83]"
                    >
                      Continue Authorized Offline Session
                    </button>
                  )}
                </>
              ) : (
                <div className="space-y-3 py-1">
                  <div className="flex items-start gap-2.5 rounded-xl bg-[#F2F4F9] p-3 text-[12px] text-[#172033]">
                    <Lock className="mt-0.5 h-4 w-4 shrink-0 text-[#009CA6]" />
                    <p>
                      Offline continuation is permitted only when a valid 12-hour AWASR enterprise session token exists on this device.
                    </p>
                  </div>
                  {hasOfflineSession ? (
                    <button
                      type="button"
                      onClick={() => navigate('/home')}
                      className="touch-target w-full rounded-xl bg-[#009CA6] py-3 text-[14px] font-bold text-white shadow-sm"
                    >
                      Resume Offline Field Session
                    </button>
                  ) : (
                    <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-[12px] text-amber-900">
                      No cached offline session found. Switch to <strong>Enterprise SSO</strong> to authenticate online first.
                    </div>
                  )}
                </div>
              )}

              <div className="pt-1 text-center">
                <button
                  type="button"
                  onClick={() => setStep('support')}
                  className="inline-flex items-center gap-1 text-[12px] font-semibold text-[#64748B] hover:text-[#74158C]"
                >
                  <HelpCircle className="h-3.5 w-3.5" />
                  Need access? <span className="text-[#74158C] font-bold">Contact GIS Support</span>
                </button>
              </div>
            </form>
          )}

          {step === 'mfa' && (
            <form onSubmit={handleVerifyMfa} className="crystal-card-strong space-y-4 rounded-[24px] p-5">
              <div className="flex items-center gap-2.5">
                <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#009CA6]/15 text-[#009CA6]">
                  <KeyRound className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-[16px] font-bold text-[#172033]">MFA Verification</h2>
                  <p className="text-[12px] text-[#64748B]">Code sent for {email}</p>
                </div>
              </div>

              <label className="block text-[12.5px] font-semibold text-[#172033]">
                6-Digit Authenticator Code (Demo: 482910)
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={6}
                  value={mfaCode}
                  onChange={(e) => setMfaCode(e.target.value)}
                  className="mt-1.5 min-h-[48px] w-full rounded-xl bg-[#F2F4F9] px-4 text-center font-mono text-[20px] font-bold tracking-[0.35em] text-[#172033] outline-none focus:bg-white focus:ring-2 focus:ring-[#74158C]/35"
                />
              </label>

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setStep('sso')}
                  className="crystal-pill touch-target rounded-xl text-[14px] font-bold text-[#172033]"
                >
                  Back
                </button>
                <button
                  type="submit"
                  className="touch-target flex items-center justify-center gap-1.5 rounded-xl text-[14px] font-bold text-white shadow-md"
                  style={{
                    background: 'linear-gradient(90deg, #74158C 0%, #AD008B 58%, #009CA6 100%)',
                  }}
                >
                  <CheckCircle2 className="h-4 w-4" />
                  Verify & Enter
                </button>
              </div>
            </form>
          )}

          {step === 'loading' && (
            <div className="crystal-card-strong flex flex-col items-center justify-center rounded-[24px] px-6 py-12 text-center">
              <Loader2 className="h-9 w-9 animate-spin text-[#74158C]" />
              <p className="mt-3 text-[15px] font-bold text-[#172033]">Validating Enterprise Token...</p>
              <p className="mt-1 text-[12.5px] text-[#64748B]">
                Checking RBAC permissions & syncing Muscat – Seeb assignments
              </p>
            </div>
          )}

          {step === 'support' && (
            <div className="crystal-card-strong space-y-3 rounded-[24px] p-5">
              <h2 className="text-[16px] font-bold text-[#172033]">AWASR Field IT & GIS Helpdesk</h2>
              <p className="text-[12.5px] text-[#64748B]">
                For SSO account lockouts, MFA resets, or GIS role provisioning in Oman:
              </p>
              <div className="rounded-xl bg-[#F2F4F9] p-3 text-[12.5px] space-y-1">
                <p><strong>Service Desk:</strong> +968 2400 0000 (Ext. 4100)</p>
                <p><strong>GIS Operations:</strong> gis-support@awasr.om</p>
                <p><strong>Demo Credentials:</strong> engineer01@awasr.om • MFA 482910</p>
              </div>
              <button
                type="button"
                onClick={() => setStep('sso')}
                className="touch-target w-full rounded-xl bg-[#161C30] py-2.5 text-[14px] font-bold text-white"
              >
                Return to Sign-In
              </button>
            </div>
          )}
        </div>

        {/* Footer */}
        <footer className="relative z-10 px-5 pb-5 pt-1 text-center">
          <span className="inline-block rounded-full bg-white/75 px-3 py-1 text-[10.5px] font-semibold text-[#172033] backdrop-blur-md shadow-2xs">
            AWASR Oman • Simulated Enterprise OIDC SSO & MFA
          </span>
        </footer>
        </div>
      </div>
    </div>
  );
};
