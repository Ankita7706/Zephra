import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Eye,
  EyeOff,
  Lock,
  Mail,
  ShieldAlert,
  User,
  Wrench,
  Zap,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import ZephraLogo from '../components/ui/ZephraLogo';

export default function AuthPortal({ initialMode = 'login' }) {
  const { login, register, loginAsDemo, plants, addToast } = useApp();
  const navigate = useNavigate();

  const [mode, setMode] = useState(initialMode); // 'login' | 'register'
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'Plant Operator',
    plantSite: plants[0]?.shortName || 'Demo Plant (Bay B)',
  });

  const update = (field, value) => {
    setError('');
    setForm((prev) => ({ ...prev, [field]: value }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.email.includes('@')) {
      setError('Please enter a valid work email address.');
      return;
    }
    if (!form.password || form.password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    try {
      if (mode === 'register') {
        if (!form.name.trim()) {
          setError('Please enter your full name.');
          return;
        }
        if (form.password !== form.confirmPassword) {
          setError('Passwords do not match.');
          return;
        }
        const created = register(form);
        addToast({
          title: 'Operator account registered',
          description: `Signed in as ${created.name} (Local Demo Auth).`,
          variant: 'success',
        });
      } else {
        const signedIn = login({ email: form.email, password: form.password });
        addToast({
          title: 'Signed in',
          description: `Welcome back, ${signedIn.name}.`,
          variant: 'success',
        });
      }
      navigate('/', { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    }
  };

  const handleDemoAccess = () => {
    const demoUser = loginAsDemo();
    addToast({
      title: 'Demo Operator session started',
      description: `Signed in as ${demoUser.name}.`,
      variant: 'info',
    });
    navigate('/', { replace: true });
  };

  return (
    <div className="min-h-screen w-full bg-[#fef7e5] text-[#00311e]">
      {/* Fixed Neo-Brutalist Top Navigation */}
      <header className="sticky top-0 z-30 flex h-20 items-center justify-between border-b-2 border-[#335441] bg-[#00311e] px-5 sm:px-8">
        <ZephraLogo size={40} showText theme="dark" />

        <div className="hidden items-center gap-6 text-sm font-bold text-[#fef7e5]/90 md:flex">
          <span>Acoustic Array</span>
          <span>GCC-PHAT</span>
          <span>Pressure Hold</span>
          <span>Energy Advisory</span>
        </div>

        <button
          type="button"
          onClick={handleDemoAccess}
          className="nb-btn bg-[#fef7e5] px-4 py-2 text-xs font-bold text-[#00311e]"
        >
          Demo Operator
        </button>
      </header>

      {/* Hero + Auth Grid */}
      <div className="nb-dots border-b-2 border-[#335441] px-5 py-10 sm:px-8 lg:py-12">
        <div className="mx-auto grid max-w-7xl grid-cols-1 items-start gap-8 lg:grid-cols-12">
          {/* Left Column: Neo-Brutalist Headline + Browser Mockup Preview */}
          <div className="space-y-6 lg:col-span-7">
            <span className="inline-flex items-center gap-2 rounded-full border-2 border-[#335441] bg-white px-3.5 py-1 text-xs font-bold text-[#335441] nb-shadow">
              <Zap className="h-3.5 w-3.5" aria-hidden="true" />
              ZEPHRA 2.0 • AUDIBLE-BAND LEAK &amp; ENERGY MONITOR
            </span>

            <h1 className="font-display text-5xl font-extrabold leading-[0.95] tracking-tighter text-[#335441] sm:text-6xl xl:text-7xl">
              Detect the <span className="nb-stroke-text">invisible.</span> Reduce the waste.
            </h1>

            <p className="max-w-xl text-base font-medium leading-relaxed text-[#335441]/80">
              Low-cost compressed-air leak detection, 4× INMP441 GCC-PHAT directional localization, closed-valve
              pressure decay analysis, and compressor energy-recovery advisory.
            </p>

            {/* Browser Mockup Dashboard Preview */}
            <div className="overflow-hidden rounded-2xl border-2 border-[#335441] bg-white nb-shadow-xl">
              <div className="flex items-center justify-between border-b-2 border-[#335441] bg-[#335441] px-4 py-2.5">
                <div className="flex items-center gap-2">
                  <span className="h-3 w-3 rounded-full bg-[#ff5f57]" />
                  <span className="h-3 w-3 rounded-full bg-[#febc2e]" />
                  <span className="h-3 w-3 rounded-full bg-[#28c840]" />
                </div>
                <span className="font-mono text-[11px] font-bold text-[#00311e]">zephra.plant.local/overview</span>
              </div>

              <div className="grid grid-cols-1 gap-3 p-4 sm:grid-cols-3">
                <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] p-3">
                  <span className="text-[10px] font-bold uppercase text-[#335441]/75">Line Pressure</span>
                  <p className="font-display mt-1 text-xl font-extrabold text-[#335441]">284.5 kPa</p>
                  <span className="mt-1 inline-block rounded-full border border-[#335441] bg-white px-2 py-0.5 text-[10px] font-bold">
                    Demo Data
                  </span>
                </div>
                <div className="rounded-xl border-2 border-[#335441] bg-[#335441] p-3 text-white">
                  <span className="text-[10px] font-bold uppercase text-[#00311e]">GCC-PHAT Cue</span>
                  <p className="font-display mt-1 text-xl font-extrabold text-[#00311e]">38° Quadrant</p>
                  <span className="mt-1 inline-block text-[10px] font-medium text-[#00311e]">
                    60 Hz – 15 kHz I2S
                  </span>
                </div>
                <div className="rounded-xl border-2 border-[#335441] bg-[#00311e] p-3">
                  <span className="text-[10px] font-bold uppercase text-[#335441]/75">Est. Opportunity</span>
                  <p className="font-display mt-1 text-xl font-extrabold text-[#335441]">₹57,600/yr</p>
                  <span className="mt-1 inline-block text-[10px] font-bold text-[#335441]/75">
                    Illustrative Estimate
                  </span>
                </div>
              </div>
            </div>

            <div className="flex items-start gap-2.5 rounded-xl border-2 border-[#335441] bg-white p-3.5 text-xs font-medium text-[#335441] nb-shadow">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-[#335441]" aria-hidden="true" />
              <p>
                <strong>Research Prototype:</strong> Advisory monitoring only. Not a certified industrial safety
                instrument; autonomous compressor shutdown is disabled.
              </p>
            </div>
          </div>

          {/* Right Column: Login & Registration Card */}
          <div className="lg:col-span-5">
            <div className="rounded-2xl border-2 border-[#335441] bg-white p-6 nb-shadow-lg sm:p-7">
              {/* Mode Tabs */}
              <div className="grid grid-cols-2 gap-2 rounded-xl border-2 border-[#335441] bg-[#F7E5C1] p-1.5 text-xs font-bold">
                <button
                  type="button"
                  onClick={() => {
                    setMode('login');
                    setError('');
                  }}
                  className={`rounded-lg border-2 py-2 transition-colors ${mode === 'login'
                    ? 'border-[#335441] bg-[#00311e] text-[#fef7e5] nb-shadow'
                    : 'border-transparent text-[#335441]/65 hover:text-[#335441]'
                    }`}
                >
                  Operator Sign In
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode('register');
                    setError('');
                  }}
                  className={`rounded-lg border-2 py-2 transition-colors ${mode === 'register'
                    ? 'border-[#335441] bg-[#00311e] text-[#fef7e5] nb-shadow'
                    : 'border-transparent text-[#335441]/65 hover:text-[#335441]'
                    }`}
                >
                  Register Account
                </button>
              </div>

              <div className="mt-5">
                <h2 className="font-display text-2xl font-extrabold text-[#335441]">
                  {mode === 'login' ? 'Sign in to Zephra' : 'Create Operator Account'}
                </h2>
                <p className="mt-0.5 text-xs font-medium text-[#335441]/70">
                  {mode === 'login'
                    ? 'Access plant telemetry, leak localization, and maintenance logs.'
                    : 'Register a local demo operator profile for this workstation.'}
                </p>
              </div>

              {error && (
                <div
                  className="mt-4 rounded-xl border-2 border-[#335441] bg-[#335441] px-3.5 py-2.5 text-xs font-bold text-[#00311e]"
                  role="alert"
                >
                  {error}
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-5 space-y-3.5 text-xs">
                {mode === 'register' && (
                  <>
                    <label className="block">
                      <span className="font-bold text-[#335441]">Full Name</span>
                      <div className="relative mt-1">
                        <User className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#335441]" />
                        <input
                          type="text"
                          value={form.name}
                          onChange={(e) => update('name', e.target.value)}
                          placeholder="e.g. R. Deshmukh"
                          className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-3 py-2 font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                        />
                      </div>
                    </label>

                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <label className="block">
                        <span className="font-bold text-[#335441]">Role</span>
                        <div className="relative mt-1">
                          <Wrench className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#335441]" />
                          <select
                            value={form.role}
                            onChange={(e) => update('role', e.target.value)}
                            className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-2 py-2 font-medium text-[#335441] focus:outline-none"
                          >
                            <option value="Plant Operator">Plant Operator</option>
                            <option value="Maintenance Engineer">Maintenance Engineer</option>
                            <option value="Energy Auditor">Energy Auditor</option>
                          </select>
                        </div>
                      </label>

                      <label className="block">
                        <span className="font-bold text-[#335441]">Assigned Site</span>
                        <select
                          value={form.plantSite}
                          onChange={(e) => update('plantSite', e.target.value)}
                          className="mt-1 w-full rounded-xl border-2 border-[#335441] bg-white px-2.5 py-2 font-medium text-[#335441] focus:outline-none"
                        >
                          {plants.map((p) => (
                            <option key={p.id} value={p.shortName}>
                              {p.shortName}
                            </option>
                          ))}
                        </select>
                      </label>
                    </div>
                  </>
                )}

                <label className="block">
                  <span className="font-bold text-[#335441]">Work Email</span>
                  <div className="relative mt-1">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#335441]" />
                    <input
                      type="email"
                      value={form.email}
                      onChange={(e) => update('email', e.target.value)}
                      placeholder="operator@plant.local"
                      className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-3 py-2 font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                    />
                  </div>
                </label>

                <label className="block">
                  <span className="font-bold text-[#335441]">Password</span>
                  <div className="relative mt-1">
                    <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#335441]" />
                    <input
                      type={showPassword ? 'text' : 'password'}
                      value={form.password}
                      onChange={(e) => update('password', e.target.value)}
                      placeholder="Minimum 6 characters"
                      className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-9 py-2 font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#335441]/70 hover:text-[#335441]"
                      aria-label={showPassword ? 'Hide password' : 'Show password'}
                    >
                      {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </button>
                  </div>
                </label>

                {mode === 'register' && (
                  <label className="block">
                    <span className="font-bold text-[#335441]">Confirm Password</span>
                    <div className="relative mt-1">
                      <Lock className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-[#335441]" />
                      <input
                        type={showPassword ? 'text' : 'password'}
                        value={form.confirmPassword}
                        onChange={(e) => update('confirmPassword', e.target.value)}
                        placeholder="Re-enter password"
                        className="w-full rounded-xl border-2 border-[#335441] bg-white pl-8 pr-3 py-2 font-medium text-[#335441] focus:bg-[#fef7e5] focus:outline-none"
                      />
                    </div>
                  </label>
                )}

                <button
                  type="submit"
                  className="nb-btn-lg flex w-full items-center justify-center gap-2 bg-[#335441] px-5 py-3 text-xs font-bold text-white"
                >
                  <span>{mode === 'login' ? 'Sign In to Dashboard' : 'Create Account & Continue'}</span>
                  <ArrowRight className="h-4 w-4" />
                </button>
              </form>

              <div className="my-5 flex items-center gap-3">
                <div className="h-0.5 flex-1 bg-[#335441]/20" />
                <span className="text-[11px] font-extrabold text-[#335441]/60">OR</span>
                <div className="h-0.5 flex-1 bg-[#335441]/20" />
              </div>

              <button
                type="button"
                onClick={handleDemoAccess}
                className="nb-btn flex w-full items-center justify-center gap-2 bg-[#00311e] px-4 py-2.5 text-xs font-bold text-[#335441]"
              >
                Continue as Demo Operator
              </button>

              <p className="mt-4 text-center text-[11px] font-medium text-[#335441]/65">
                Local demo authentication stores session profiles in browser storage. Connect a backend auth API for
                production use.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Dark Charcoal Social Proof / Capabilities Bar */}
      <div className="border-b-2 border-[#335441] bg-[#335441] px-6 py-4">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 font-display text-lg font-extrabold tracking-tight text-[#00311e]/60 sm:text-xl">
          <span>ESP32 DEVKIT</span>
          <span>4× INMP441 I2S</span>
          <span>GCC-PHAT TDOA</span>
          <span>RATED TRANSDUCER</span>
          <span>ENERGY ADVISORY</span>
        </div>
      </div>
    </div>
  );
}
