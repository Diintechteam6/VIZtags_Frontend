import React, { useState } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Radio, Lock, Mail, ArrowRight, Eye, EyeOff } from 'lucide-react';
import { ErrorAlert, LoadingSpinner } from '../components/Common';

const ROLE_META = {
  superadmin: {
    title: 'Super Admin Portal',
    subtitle: 'Platform-wide client, admin & system management',
    demos: [{ label: 'Super Admin', email: 'superadmin@viztags.com' }],
  },
  admin: {
    title: 'Admin Operations Portal',
    subtitle: 'Assigned business client management & monitoring',
    demos: [{ label: 'Operations Admin', email: 'admin@viztags.com' }],
  },
  client: {
    title: 'Client Business Portal',
    subtitle: 'Products, RFID tags, printing, scanning & inventory',
    demos: [
      { label: 'Client (Jewellery)', email: 'aura@viztags.com' },
      { label: 'Client (Apparel)', email: 'urban@viztags.com' },
    ],
  },
};

export default function LoginPage({ expectedRole = null }) {
  const { user, loading: authLoading, login } = useAuth();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  if (authLoading) {
    return <LoadingSpinner text="Checking session..." />;
  }

  // If token/user is already saved, navigate straight to their dashboard
  if (user) {
    const target =
      user.role === 'superadmin' ? '/superadmin' : user.role === 'admin' ? '/admin' : '/client';
    return <Navigate to={target} replace />;
  }

  const meta = ROLE_META[expectedRole] || {
    title: 'VizTags',
    subtitle: 'RFID-Based Inventory Management System',
    demos: [
      { label: 'Super Admin', email: 'superadmin@viztags.com' },
      { label: 'Admin', email: 'admin@viztags.com' },
      { label: 'Client (Jewellery)', email: 'aura@viztags.com' },
      { label: 'Client (Apparel)', email: 'urban@viztags.com' },
    ],
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setLoading(true);
    try {
      const loggedInUser = await login(email, password);
      if (loggedInUser.role === 'superadmin') navigate('/superadmin', { replace: true });
      else if (loggedInUser.role === 'admin') navigate('/admin', { replace: true });
      else navigate('/client', { replace: true });
    } catch (err) {
      setError(err.response?.data?.message || 'Login failed. Please check your credentials.');
    } finally {
      setLoading(false);
    }
  };

  const fillDemo = (demoEmail) => {
    setEmail(demoEmail);
    setPassword('Password123!');
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-900 via-slate-800 to-blue-950 p-4">
      <div className="w-full max-w-md bg-white rounded-2xl shadow-2xl p-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl overflow-hidden bg-[#06112B] shadow-md shrink-0">
            <img src="/viztags-logo.jpg" alt="VizTags" className="h-full w-full object-cover" />
          </div>
          <div>
            <h1 className="text-xl font-bold text-slate-900">{meta.title}</h1>
            <p className="text-xs text-slate-500">{meta.subtitle}</p>
          </div>
        </div>

        <ErrorAlert message={error} onClose={() => setError('')} />

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
            <div className="relative">
              <Mail className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@company.com"
                className="input-field pl-9"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
            <div className="relative">
              <Lock className="h-4 w-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type={showPassword ? 'text' : 'password'}
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="input-field pl-9 pr-10"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700"
                title={showPassword ? 'Hide password' : 'Show password'}
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
          </div>

          <button type="submit" disabled={loading} className="btn-primary w-full py-2.5">
            {loading ? 'Signing in...' : 'Sign In'}
            <ArrowRight className="h-4 w-4" />
          </button>
        </form>

        <div className="mt-6 pt-5 border-t border-slate-200">
          <p className="text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2.5">
            Demo Credentials (Password123!)
          </p>
          <div className={`grid gap-2 ${meta.demos.length > 1 ? 'grid-cols-2' : 'grid-cols-1'}`}>
            {meta.demos.map((d) => (
              <button
                key={d.email}
                type="button"
                onClick={() => fillDemo(d.email)}
                className="text-left rounded-lg border border-slate-200 px-3 py-2 text-xs hover:bg-slate-50"
              >
                <span className="font-semibold text-slate-800 block">{d.label}</span>
                <span className="text-slate-500 truncate block">{d.email}</span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
