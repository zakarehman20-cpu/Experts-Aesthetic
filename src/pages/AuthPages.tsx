import React, { useState } from 'react';
import { useMarketplace } from '../context/MarketplaceContext';

export function AuthPage({ initialMode }: { initialMode: 'login' | 'register' }) {
  const { loginWithGoogle, loginWithEmail, registerWithEmail, requestPasswordReset, navigate, showToast } =
    useMarketplace();

  const [mode, setMode] = useState<'login' | 'register' | 'reset'>(initialMode);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [setupHint, setSetupHint] = useState('');

  const handleGoogle = async () => {
    setLoading(true);
    setSetupHint('');
    try {
      await loginWithGoogle();
      navigate('/account');
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Google sign-in failed.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setSetupHint('');
    try {
      if (mode === 'login') {
        await loginWithEmail(email, password);
        navigate('/account');
      } else if (mode === 'register') {
        await registerWithEmail(name, email, password);
        navigate('/account');
      } else {
        await requestPasswordReset(email);
        setMode('login');
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Authentication error';
      if (msg.includes('operation-not-allowed')) {
        setSetupHint(
          'Email/Password sign-in is not yet enabled in your Firebase Console. Please enable it under Authentication -> Sign-in method -> Email/Password, or sign in instantly with Google above.'
        );
      } else {
        showToast(msg, 'error');
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-md mx-auto px-4 sm:px-6 py-16">
      <div className="border border-slate-200 rounded-2xl p-8 bg-white space-y-6">
        <div>
          <h1 className="font-display text-3xl font-semibold text-[#0F2342]">
            {mode === 'login' ? 'Customer & Admin Sign In' : mode === 'register' ? 'Create Account' : 'Reset Password'}
          </h1>
          <p className="text-sm text-slate-600 mt-1">
            Access saved Pakistan addresses, order history, invoices, and wishlists.
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handleGoogle}
          className="w-full py-3 px-4 border border-slate-300 bg-white text-slate-900 text-sm font-semibold rounded-lg hover:bg-slate-50 transition-colors"
        >
          Continue with Google
        </button>

        <div className="relative text-center text-xs text-slate-400">
          <span className="bg-white px-3 relative z-10">or with email</span>
          <div className="absolute inset-x-0 top-1/2 border-t border-slate-200" />
        </div>

        {setupHint && (
          <div className="p-3.5 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 leading-relaxed">
            {setupHint}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {mode === 'register' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">Email Address</label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
            />
          </div>

          {mode !== 'reset' && (
            <div>
              <label className="block text-xs font-medium text-slate-600 mb-1">Password</label>
              <input
                type="password"
                required
                minLength={6}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full border border-slate-300 rounded-lg px-3 py-2 text-sm"
              />
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3 bg-[#0F2342] text-white text-sm font-semibold rounded-lg hover:bg-[#193561]"
          >
            {mode === 'login' ? 'Sign In' : mode === 'register' ? 'Register Account' : 'Send Reset Link'}
          </button>
        </form>

        <div className="flex items-center justify-between text-xs text-slate-600 pt-2 border-t border-slate-100">
          {mode === 'login' ? (
            <>
              <button type="button" onClick={() => setMode('register')} className="hover:text-[#0F2342] font-medium">
                Create new account
              </button>
              <button type="button" onClick={() => setMode('reset')} className="hover:text-[#0F2342]">
                Forgot password?
              </button>
            </>
          ) : (
            <button type="button" onClick={() => setMode('login')} className="hover:text-[#0F2342] font-medium">
              Back to Sign In
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
