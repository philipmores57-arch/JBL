import { AlertCircle, Eye, EyeOff, Lock, Phone, ShieldCheck, Tag, Volume2, VolumeX } from 'lucide-react';
import { FormEvent, useState } from 'react';
import { ADMIN_ACCOUNT, DEMO_ACCOUNT, HERO_SPEAKER_IMAGE } from '../data/platformData';
import type { AuthMode, UserAccount } from '../types';
import { playJblPowerChord, playTapSound } from '../utils/sound';
import { CaptchaCanvas, generateCaptchaCode } from './CaptchaCanvas';
import { JblLogo } from './JblLogo';
import { SoundCheckWidget } from './SoundCheckWidget';

interface AuthScreenProps {
  soundEnabled: boolean;
  initialReferralCode?: string;
  onToggleSound: () => void;
  onRegister: (payload: { number: string; password: string; referralCode: string }) => { ok: boolean; error?: string };
  onLogin: (payload: { number: string; password: string }) => { ok: boolean; error?: string; user?: UserAccount };
}

export function AuthScreen({
  soundEnabled,
  initialReferralCode = '',
  onToggleSound,
  onRegister,
  onLogin,
}: AuthScreenProps) {
  const [mode, setMode] = useState<AuthMode>('register');
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  // Register state
  const [regNumber, setRegNumber] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regConfirmPassword, setRegConfirmPassword] = useState('');
  const [regReferral, setRegReferral] = useState(initialReferralCode);
  const [captchaTarget, setCaptchaTarget] = useState(() => generateCaptchaCode(5));
  const [captchaInput, setCaptchaInput] = useState('');
  const [showRegPass, setShowRegPass] = useState(false);
  const [showRegConfirm, setShowRegConfirm] = useState(false);

  // Login state
  const [loginNumber, setLoginNumber] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [showLoginPass, setShowLoginPass] = useState(false);

  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const switchMode = (nextMode: AuthMode) => {
    playTapSound();
    setMode(nextMode);
    setErrorMsg(null);
  };

  const handleRefreshCaptcha = () => {
    setCaptchaTarget(generateCaptchaCode(5));
    setCaptchaInput('');
  };

  const normalizeDigits = (raw: string) => raw.replace(/[^\d+]/g, '');

  const handleRegisterSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedNumber = normalizeDigits(regNumber).trim();
    if (cleanedNumber.length < 10) {
      setErrorMsg('Please enter a valid mobile number (at least 10 digits).');
      return;
    }
    if (regPassword.length < 6) {
      setErrorMsg('Password must be at least 6 characters.');
      return;
    }
    if (regPassword !== regConfirmPassword) {
      setErrorMsg('Passwords do not match. Please verify both fields.');
      return;
    }
    if (captchaInput.trim().toUpperCase() !== captchaTarget.toUpperCase()) {
      setErrorMsg('Captcha code did not match. Please try the new code.');
      handleRefreshCaptcha();
      return;
    }

    const result = onRegister({
      number: cleanedNumber,
      password: regPassword,
      referralCode: regReferral.trim().toUpperCase(),
    });

    if (!result.ok) {
      setErrorMsg(result.error || 'Could not complete registration.');
      handleRefreshCaptcha();
      return;
    }

    playJblPowerChord();
  };

  const handleLoginSubmit = (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    const cleanedNumber = normalizeDigits(loginNumber).trim();
    if (!cleanedNumber || !loginPassword) {
      setErrorMsg('Enter your registered number and password to sign in.');
      return;
    }

    const result = onLogin({
      number: cleanedNumber,
      password: loginPassword,
    });

    if (!result.ok) {
      setErrorMsg(result.error || 'Invalid number or password.');
      return;
    }

    playJblPowerChord();
  };

  const handleDemoFill = () => {
    playTapSound();
    setMode('login');
    setLoginNumber(DEMO_ACCOUNT.number);
    setLoginPassword(DEMO_ACCOUNT.password);
    setErrorMsg(null);
  };

  const handleAdminFill = () => {
    playTapSound();
    setMode('login');
    setLoginNumber(ADMIN_ACCOUNT.number);
    setLoginPassword(ADMIN_ACCOUNT.password);
    setErrorMsg(null);
  };

  return (
    <div className="min-h-screen bg-[#0B0B0D] text-[#F5F5F7] flex flex-col">
      {/* 3-Zone Top Bar Contract */}
      <header className="border-b border-white/10 bg-[#0B0B0D]/90 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
          <a href="#top" className="inline-flex items-center whitespace-nowrap shrink-0">
            <JblLogo size="md" />
          </a>

          <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-[#A1A1AA]">
            <button
              type="button"
              onClick={() => switchMode('register')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'register' ? 'text-white underline decoration-[#FF4D00] decoration-2 underline-offset-8' : ''
              }`}
            >
              Register
            </button>
            <button
              type="button"
              onClick={() => switchMode('login')}
              className={`hover:text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                mode === 'login' ? 'text-white underline decoration-[#FF4D00] decoration-2 underline-offset-8' : ''
              }`}
            >
              Login
            </button>
          </nav>

          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={onToggleSound}
              className="min-h-[40px] px-3.5 py-2 rounded-lg border border-white/10 bg-[#16161A] hover:border-white/20 text-xs font-medium text-[#F5F5F7] inline-flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#FF4D00]"
            >
              {soundEnabled ? <Volume2 className="w-4 h-4 text-[#FF4D00]" /> : <VolumeX className="w-4 h-4 text-[#A1A1AA]" />}
              <span>{soundEnabled ? 'Sound On' : 'Sound Muted'}</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-6 lg:py-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        {/* Left Brand Showcase (Desktop & Tablet visual presence) */}
        <section className="lg:col-span-7 flex flex-col justify-between gap-6">
          <div className="relative rounded-3xl overflow-hidden border border-white/10 bg-[#141418] flex-1 min-h-[260px] lg:min-h-[460px] flex flex-col justify-end">
            {!heroImgFailed ? (
              <img
                src={HERO_SPEAKER_IMAGE}
                alt="JBL matte black portable speaker with vibrant orange bass radiator"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgFailed(true)}
                className="absolute inset-0 w-full h-full object-cover"
              />
            ) : (
              <div className="absolute inset-0 jbl-speaker-mesh bg-gradient-to-br from-[#1C1C22] via-[#121216] to-[#261209]" />
            )}

            <div className="absolute inset-0 bg-gradient-to-t from-[#0B0B0D] via-[#0B0B0D]/55 to-transparent" />

            <div className="relative z-10 p-6 sm:p-8 lg:p-10 max-w-xl">
              <div className="flex items-center gap-2 text-xs text-[#E4E4E7] font-medium">
                <span>JBL Acoustic Platform</span>
                <span aria-hidden="true">·</span>
                <span>Pro Sound Series</span>
              </div>
              <h1 className="mt-2 font-display text-4xl sm:text-5xl lg:text-6xl font-extrabold tracking-tight text-white leading-[0.98] [text-wrap:balance]">
                Pure JBL Sound. Built for Your Crew.
              </h1>
              <p className="mt-3 text-sm sm:text-base text-[#D4D4D8] leading-relaxed">
                Create your member account to unlock your wallet dashboard, track transactions, and explore the signature JBL hardware lineup.
              </p>
            </div>
          </div>

          <SoundCheckWidget />
        </section>

        {/* Right Auth Panel (1st Register / Login) */}
        <section className="lg:col-span-5 flex flex-col justify-center">
          <div className="rounded-3xl border border-white/10 bg-[#141418] p-6 sm:p-8 shadow-2xl shadow-black/40">
            {/* Segmented Mode Tabs */}
            <div className="grid grid-cols-2 gap-1 p-1 rounded-xl bg-[#0B0B0D] border border-white/10">
              <button
                type="button"
                onClick={() => switchMode('register')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'register'
                    ? 'bg-[#FF4D00] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Register
              </button>
              <button
                type="button"
                onClick={() => switchMode('login')}
                className={`min-h-[44px] rounded-lg text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  mode === 'login'
                    ? 'bg-[#FF4D00] text-white'
                    : 'text-[#A1A1AA] hover:text-white'
                }`}
              >
                Login
              </button>
            </div>

            <div className="mt-6">
              <h2 className="font-display text-3xl font-bold tracking-tight text-white">
                {mode === 'register' ? 'Create JBL Account' : 'Member Sign In'}
              </h2>
              <p className="mt-1 text-sm text-[#A1A1AA]">
                {mode === 'register'
                  ? 'Register to claim your ₱50 sign-up bonus, ₱5 daily check-in, and 30%-3%-2% referral cashback.'
                  : 'Enter your registered mobile number and password to access your dashboard.'}
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="mt-5 rounded-xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 flex items-start gap-2.5"
              >
                <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                <span>{errorMsg}</span>
              </div>
            )}

            {mode === 'register' ? (
              <form onSubmit={handleRegisterSubmit} className="mt-6 space-y-4">
                {/* Number */}
                <div>
                  <label htmlFor="reg-number" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-number"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      required
                      value={regNumber}
                      onChange={(e) => setRegNumber(e.target.value)}
                      placeholder="0917 000 0000"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular text-white placeholder:text-[#52525B]"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="reg-password" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-password"
                      type={showRegPass ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regPassword}
                      onChange={(e) => setRegPassword(e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full min-h-[46px] pl-10 pr-11 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white placeholder:text-[#52525B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegPass((v) => !v)}
                      aria-label={showRegPass ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-[#71717A] hover:text-white cursor-pointer"
                    >
                      {showRegPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}
                <div>
                  <label htmlFor="reg-confirm-password" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Confirm Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-confirm-password"
                      type={showRegConfirm ? 'text' : 'password'}
                      autoComplete="new-password"
                      required
                      value={regConfirmPassword}
                      onChange={(e) => setRegConfirmPassword(e.target.value)}
                      placeholder="Re-enter password"
                      className="w-full min-h-[46px] pl-10 pr-11 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white placeholder:text-[#52525B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowRegConfirm((v) => !v)}
                      aria-label={showRegConfirm ? 'Hide confirm password' : 'Show confirm password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-[#71717A] hover:text-white cursor-pointer"
                    >
                      {showRegConfirm ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {/* Referral Code */}
                <div>
                  <label htmlFor="reg-referral" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Referral Code
                  </label>
                  <div className="relative">
                    <Tag className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="reg-referral"
                      type="text"
                      value={regReferral}
                      onChange={(e) => setRegReferral(e.target.value.toUpperCase())}
                      placeholder="Optional (e.g. JBLSOUND88)"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular uppercase text-white placeholder:text-[#52525B] placeholder:normal-case"
                    />
                  </div>
                </div>

                {/* Captcha */}
                <div>
                  <label htmlFor="reg-captcha" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Security Captcha
                  </label>
                  <div className="flex flex-col sm:flex-row sm:items-center gap-2.5">
                    <div className="relative flex-1">
                      <ShieldCheck className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        id="reg-captcha"
                        type="text"
                        required
                        maxLength={6}
                        value={captchaInput}
                        onChange={(e) => setCaptchaInput(e.target.value.toUpperCase())}
                        placeholder="Enter code"
                        className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular uppercase tracking-widest text-white placeholder:text-[#52525B] placeholder:tracking-normal placeholder:normal-case"
                      />
                    </div>
                    <CaptchaCanvas code={captchaTarget} onRefresh={handleRefreshCaptcha} />
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] mt-2 rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] active:scale-[0.99] text-white text-sm font-semibold tracking-wide transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Create Account
                </button>
              </form>
            ) : (
              <form onSubmit={handleLoginSubmit} className="mt-6 space-y-4">
                {/* Number */}
                <div>
                  <label htmlFor="login-number" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Mobile Number
                  </label>
                  <div className="relative">
                    <Phone className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-number"
                      type="tel"
                      inputMode="numeric"
                      autoComplete="tel"
                      required
                      value={loginNumber}
                      onChange={(e) => setLoginNumber(e.target.value)}
                      placeholder="0917 000 0000"
                      className="w-full min-h-[46px] pl-10 pr-4 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm font-mono-tabular text-white placeholder:text-[#52525B]"
                    />
                  </div>
                </div>

                {/* Password */}
                <div>
                  <label htmlFor="login-password" className="block text-xs font-medium text-[#D4D4D8] mb-1.5">
                    Password
                  </label>
                  <div className="relative">
                    <Lock className="w-4 h-4 text-[#71717A] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="login-password"
                      type={showLoginPass ? 'text' : 'password'}
                      autoComplete="current-password"
                      required
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      placeholder="Enter your password"
                      className="w-full min-h-[46px] pl-10 pr-11 rounded-xl bg-[#0B0B0D] border border-white/10 focus:border-[#FF4D00] focus:outline-none text-sm text-white placeholder:text-[#52525B]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowLoginPass((v) => !v)}
                      aria-label={showLoginPass ? 'Hide password' : 'Show password'}
                      className="absolute right-1.5 top-1/2 -translate-y-1/2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-[#71717A] hover:text-white cursor-pointer"
                    >
                      {showLoginPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  className="w-full min-h-[48px] mt-2 rounded-xl bg-[#FF4D00] hover:bg-[#FF6321] active:scale-[0.99] text-white text-sm font-semibold tracking-wide transition-all cursor-pointer focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
                >
                  Sign In
                </button>

                <div className="pt-3 border-t border-white/10 flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs text-[#A1A1AA]">Quick fill:</span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={handleDemoFill}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-white/10 bg-[#1B1B20] hover:border-[#FF4D00]/60 text-xs font-medium text-[#F5F5F7] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Demo User
                    </button>
                    <button
                      type="button"
                      onClick={handleAdminFill}
                      className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#FF4D00]/40 bg-[#FF4D00]/15 hover:bg-[#FF4D00]/25 text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                    >
                      Admin (09559816744)
                    </button>
                  </div>
                </div>
              </form>
            )}
          </div>
        </section>
      </main>
    </div>
  );
}
