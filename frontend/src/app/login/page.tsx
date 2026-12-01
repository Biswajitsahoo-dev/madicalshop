'use client';

import React, { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useAuth } from '@/context/AuthContext';
import { api } from '@/lib/api';
import {
  Pill, ShieldCheck, Lock, Mail, ArrowRight, AlertCircle,
  Eye, EyeOff, KeyRound, CheckCircle2, ChevronDown, ChevronUp,
} from 'lucide-react';

// Password strength checker
function getPasswordStrength(pwd: string): { label: string; color: string; pct: number } {
  if (!pwd) return { label: '', color: '', pct: 0 };
  let score = 0;
  if (pwd.length >= 8) score++;
  if (pwd.length >= 12) score++;
  if (/[A-Z]/.test(pwd)) score++;
  if (/[0-9]/.test(pwd)) score++;
  if (/[^A-Za-z0-9]/.test(pwd)) score++;
  if (score <= 1) return { label: 'Weak', color: 'bg-red-500', pct: 20 };
  if (score === 2) return { label: 'Fair', color: 'bg-orange-400', pct: 45 };
  if (score === 3) return { label: 'Good', color: 'bg-yellow-400', pct: 65 };
  if (score === 4) return { label: 'Strong', color: 'bg-emerald-400', pct: 85 };
  return { label: 'Very Strong', color: 'bg-emerald-600', pct: 100 };
}

export default function LoginPage() {
  const router = useRouter();
  const { login } = useAuth();

  // --- Sign In state ---
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // --- Change Password state ---
  const [showChangePwd, setShowChangePwd] = useState(false);
  const [cpEmail, setCpEmail] = useState('');
  const [cpCurrent, setCpCurrent] = useState('');
  const [cpNew, setCpNew] = useState('');
  const [cpConfirm, setCpConfirm] = useState('');
  const [showCpCurrent, setShowCpCurrent] = useState(false);
  const [showCpNew, setShowCpNew] = useState(false);
  const [cpLoading, setCpLoading] = useState(false);
  const [cpError, setCpError] = useState<string | null>(null);
  const [cpSuccess, setCpSuccess] = useState<string | null>(null);

  const strength = getPasswordStrength(cpNew);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim() || !password.trim()) {
      setError('Please provide both email address and password.');
      return;
    }

    setLoading(true);
    setError(null);

    try {
      await login(email.trim(), password);
      router.push('/dashboard');
    } catch (err: any) {
      setError(err?.message || 'Login failed. Invalid email or password.');
    } finally {
      setLoading(false);
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setCpError(null);
    setCpSuccess(null);

    if (!cpEmail.trim() || !cpCurrent || !cpNew || !cpConfirm) {
      setCpError('All fields are required.');
      return;
    }
    if (cpNew !== cpConfirm) {
      setCpError('New password and confirmation do not match.');
      return;
    }
    if (cpNew.length < 8) {
      setCpError('New password must be at least 8 characters.');
      return;
    }

    setCpLoading(true);
    try {
      const targetEmail = cpEmail.trim();
      const res = await api.resetPasswordFromLogin({ email: targetEmail, currentPassword: cpCurrent, newPassword: cpNew });
      setCpSuccess(res.message || 'Password updated successfully! Please sign in with your new password.');
      setEmail(targetEmail);
      setPassword(''); // Clear old password so user signs in with the new password
      setCpEmail(''); setCpCurrent(''); setCpNew(''); setCpConfirm('');
    } catch (err: any) {
      setCpError(err?.message || 'Failed to update password.');
    } finally {
      setCpLoading(false);
    }
  };

  const fillCredentials = (roleEmail: string) => {
    setEmail(roleEmail);
    const pwd = api.getStoredPassword(roleEmail);
    setPassword(pwd);
    setError(null);
  };

  return (
    <div className="min-h-screen flex bg-gradient-to-br from-slate-900 via-slate-800 to-emerald-950 text-white">
      {/* Left Marketing / Branding Panel */}
      <div className="hidden lg:flex lg:w-1/2 flex-col justify-between p-12 relative overflow-hidden">
        <div className="flex items-center gap-3 z-10">
          <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-slate-950 font-bold shadow-lg shadow-emerald-500/20">
            <Pill className="w-6 h-6 text-slate-950" />
          </div>
          <div>
            <span className="text-xl font-bold tracking-tight text-white">MediCare ERP</span>
            <span className="block text-[10px] text-emerald-400 font-semibold uppercase tracking-wider">
              India Edition • GST & Schedule H1
            </span>
          </div>
        </div>

        <div className="z-10 max-w-md space-y-4">
          <div className="inline-flex items-center gap-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 px-3 py-1 rounded-full text-xs font-medium">
            <ShieldCheck className="w-4 h-4" /> CDSCO & Indian Drugs Act Compliant
          </div>
          <h1 className="text-4xl font-extrabold tracking-tight leading-tight text-white">
            Next-Generation Pharmacy Retail & Multi-Branch ERP
          </h1>
          <p className="text-slate-300 text-sm leading-relaxed">
            High-speed POS billing, FEFO batch-expiry tracking, real-time inventory synchronization, GSTR-1 outward supplies, and automated Schedule H1 register generation.
          </p>
        </div>

        <div className="z-10 text-xs text-slate-400 border-t border-slate-700/50 pt-4 flex justify-between">
          <span>MediCare ERP v1.0.0 Production</span>
          <span>Drugs License Form 20B / 21B Ready</span>
        </div>

        {/* Decorative background glow */}
        <div className="absolute -top-32 -left-32 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute -bottom-32 -right-32 w-96 h-96 bg-emerald-600/10 rounded-full blur-3xl" />
      </div>

      {/* Right Login Form Panel */}
      <div className="w-full lg:w-1/2 flex items-center justify-center p-6 sm:p-12">
        <div className="w-full max-w-md bg-white text-slate-900 rounded-2xl shadow-2xl p-8 border border-slate-100">
          <div className="mb-8">
            <div className="lg:hidden flex items-center gap-2 mb-4">
              <div className="w-8 h-8 rounded-lg bg-emerald-600 flex items-center justify-center text-white">
                <Pill className="w-5 h-5" />
              </div>
              <span className="font-bold text-lg text-slate-900">MediCare ERP</span>
            </div>
            <h2 className="text-2xl font-bold text-slate-900">Sign in to your account</h2>
            <p className="text-xs text-slate-500 mt-1">
              Authentication required. Enter your credentials or click a pre-configured role below.
            </p>
          </div>

          {error && (
            <div className="mb-6 p-3 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Email Address *</label>
              <div className="relative">
                <Mail className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="name@pharmacy.in"
                  className="w-full pl-9 pr-3 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">Password *</label>
              <div className="relative">
                <Lock className="w-4 h-4 absolute left-3 top-3 text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Enter your password"
                  className="w-full pl-9 pr-10 py-2.5 bg-slate-50 border border-slate-200 rounded-lg text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:border-transparent transition"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="absolute right-3 top-3 text-slate-400 hover:text-slate-600 transition"
                  tabIndex={-1}
                  aria-label="Toggle password visibility"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading || !email || !password}
              className="w-full py-2.5 px-4 bg-emerald-600 hover:bg-emerald-700 active:bg-emerald-800 text-white rounded-lg text-sm font-semibold flex items-center justify-center gap-2 shadow-lg shadow-emerald-600/20 transition disabled:opacity-50"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <span>Sign In</span>
                  <ArrowRight className="w-4 h-4" />
                </>
              )}
            </button>
          </form>

          {/* ── Change Password Accordion ───────────────────────────── */}
          <div className="mt-5">
            <button
              type="button"
              onClick={() => {
                setShowChangePwd(!showChangePwd);
                setCpError(null);
                setCpSuccess(null);
              }}
              className="w-full flex items-center justify-between gap-2 px-4 py-2.5 rounded-lg border border-slate-200 bg-slate-50 hover:bg-slate-100 text-slate-600 text-xs font-semibold transition"
            >
              <span className="flex items-center gap-2">
                <KeyRound className="w-3.5 h-3.5 text-slate-500" />
                Change Password
              </span>
              {showChangePwd ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
            </button>

            {showChangePwd && (
              <div className="mt-3 p-4 rounded-xl border border-blue-100 bg-blue-50/60">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-blue-500 mb-3">
                  Update Account Password
                </p>

                {cpError && (
                  <div className="mb-3 p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-rose-700 text-xs flex items-center gap-2">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{cpError}</span>
                  </div>
                )}

                {cpSuccess && (
                  <div className="mb-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-700 text-xs flex items-center gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{cpSuccess}</span>
                  </div>
                )}

                <form onSubmit={handleChangePassword} className="space-y-3">
                  {/* Email */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Email Address *</label>
                    <div className="relative">
                      <Mail className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="email"
                        required
                        value={cpEmail}
                        onChange={(e) => setCpEmail(e.target.value)}
                        placeholder="name@pharmacy.in"
                        className="w-full pl-8 pr-3 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
                      />
                    </div>
                  </div>

                  {/* Current Password */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Current Password *</label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type={showCpCurrent ? 'text' : 'password'}
                        required
                        value={cpCurrent}
                        onChange={(e) => setCpCurrent(e.target.value)}
                        placeholder="Enter current password"
                        className="w-full pl-8 pr-9 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCpCurrent(!showCpCurrent)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        tabIndex={-1}
                      >
                        {showCpCurrent ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                  </div>

                  {/* New Password */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">New Password *</label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type={showCpNew ? 'text' : 'password'}
                        required
                        value={cpNew}
                        onChange={(e) => setCpNew(e.target.value)}
                        placeholder="Min 8 chars, mixed case + number"
                        className="w-full pl-8 pr-9 py-2 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-blue-400 focus:border-transparent transition"
                      />
                      <button
                        type="button"
                        onClick={() => setShowCpNew(!showCpNew)}
                        className="absolute right-3 top-2.5 text-slate-400 hover:text-slate-600"
                        tabIndex={-1}
                      >
                        {showCpNew ? <EyeOff className="w-3.5 h-3.5" /> : <Eye className="w-3.5 h-3.5" />}
                      </button>
                    </div>
                    {/* Strength bar */}
                    {cpNew && (
                      <div className="mt-1.5 space-y-1">
                        <div className="h-1 bg-slate-200 rounded-full overflow-hidden">
                          <div
                            className={`h-full rounded-full transition-all duration-300 ${strength.color}`}
                            style={{ width: `${strength.pct}%` }}
                          />
                        </div>
                        <p className={`text-[10px] font-medium ${strength.pct <= 20 ? 'text-red-500' : strength.pct <= 45 ? 'text-orange-500' : strength.pct <= 65 ? 'text-yellow-600' : 'text-emerald-600'}`}>
                          Strength: {strength.label}
                        </p>
                      </div>
                    )}
                  </div>

                  {/* Confirm New Password */}
                  <div>
                    <label className="block text-[11px] font-semibold text-slate-600 mb-1">Confirm New Password *</label>
                    <div className="relative">
                      <Lock className="w-3.5 h-3.5 absolute left-3 top-2.5 text-slate-400" />
                      <input
                        type="password"
                        required
                        value={cpConfirm}
                        onChange={(e) => setCpConfirm(e.target.value)}
                        placeholder="Re-enter new password"
                        className={`w-full pl-8 pr-3 py-2 bg-white border rounded-lg text-xs text-slate-900 focus:outline-none focus:ring-2 focus:border-transparent transition ${cpConfirm && cpConfirm !== cpNew ? 'border-rose-300 focus:ring-rose-400' : 'border-slate-200 focus:ring-blue-400'}`}
                      />
                    </div>
                    {cpConfirm && cpConfirm !== cpNew && (
                      <p className="text-[10px] text-rose-500 mt-1">Passwords do not match.</p>
                    )}
                  </div>

                  <div className="flex gap-2 pt-1">
                    <button
                      type="submit"
                      disabled={cpLoading || !cpEmail || !cpCurrent || !cpNew || !cpConfirm || cpNew !== cpConfirm}
                      className="flex-1 py-2 px-3 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center justify-center gap-1.5 transition"
                    >
                      {cpLoading ? (
                        <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      ) : (
                        <>
                          <KeyRound className="w-3.5 h-3.5" />
                          Update Password
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => { setShowChangePwd(false); setCpError(null); setCpSuccess(null); setCpEmail(''); setCpCurrent(''); setCpNew(''); setCpConfirm(''); }}
                      className="px-4 py-2 border border-slate-200 hover:bg-slate-100 text-slate-600 rounded-lg text-xs font-medium transition"
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}
          </div>

          {/* Quick Demo Credentials Panel */}
          <div className="mt-6 pt-5 border-t border-slate-100">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400 mb-3">
              Quick Demo Logins (Click to autofill credentials)
            </p>
            <div className="grid grid-cols-2 gap-2 text-xs">
              <button
                type="button"
                onClick={() => fillCredentials('admin@medicare.in')}
                className="p-2 text-left bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-lg transition"
              >
                <p className="font-semibold text-slate-800">Admin</p>
                <p className="text-[10px] text-slate-500 truncate">admin@medicare.in</p>
              </button>
              <button
                type="button"
                onClick={() => fillCredentials('pharmacist@medicare.in')}
                className="p-2 text-left bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-lg transition"
              >
                <p className="font-semibold text-slate-800">Pharmacist</p>
                <p className="text-[10px] text-slate-500 truncate">pharmacist@medicare.in</p>
              </button>
              <button
                type="button"
                onClick={() => fillCredentials('cashier@medicare.in')}
                className="p-2 text-left bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-lg transition"
              >
                <p className="font-semibold text-slate-800">POS Cashier</p>
                <p className="text-[10px] text-slate-500 truncate">cashier@medicare.in</p>
              </button>
              <button
                type="button"
                onClick={() => fillCredentials('inventory@medicare.in')}
                className="p-2 text-left bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-lg transition"
              >
                <p className="font-semibold text-slate-800">Inventory Mgr</p>
                <p className="text-[10px] text-slate-500 truncate">inventory@medicare.in</p>
              </button>
              <button
                type="button"
                onClick={() => fillCredentials('accountant@medicare.in')}
                className="col-span-2 p-2 text-left bg-slate-50 hover:bg-emerald-50 hover:border-emerald-200 border border-slate-200 rounded-lg transition flex items-center justify-between"
              >
                <div>
                  <p className="font-semibold text-slate-800">Accountant</p>
                  <p className="text-[10px] text-slate-500 truncate">accountant@medicare.in</p>
                </div>
                <span className="text-[9px] font-bold text-rose-700 bg-rose-50 border border-rose-200 px-1.5 py-0.5 rounded">
                  GST & Financial Reports
                </span>
              </button>
            </div>
            <p className="text-[10px] text-slate-400 mt-2 text-center">
              Password for all demo accounts: <code className="font-mono text-emerald-700 bg-emerald-50 px-1 py-0.5 rounded">Admin@123456</code>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
