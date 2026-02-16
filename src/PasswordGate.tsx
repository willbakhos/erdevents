import { useState, useEffect } from 'react';
import { Lock } from 'lucide-react';

const STORAGE_KEY = 'erd_viz_access';

// Set via Vercel env: VITE_APP_PASSWORD. For local dev, default is "segment"
const getExpectedPassword = () =>
  import.meta.env.VITE_APP_PASSWORD || 'segment';

const isUnlocked = () => {
  try {
    return sessionStorage.getItem(STORAGE_KEY) === '1';
  } catch {
    return false;
  }
};

const setUnlocked = () => {
  try {
    sessionStorage.setItem(STORAGE_KEY, '1');
  } catch {}
};

interface PasswordGateProps {
  children: React.ReactNode;
}

export default function PasswordGate({ children }: PasswordGateProps) {
  const [unlocked, setUnlockedState] = useState(false);
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);

  useEffect(() => {
    setUnlockedState(isUnlocked());
  }, []);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setChecking(true);
    const expected = getExpectedPassword();
    if (password === expected) {
      setUnlocked();
      setUnlockedState(true);
    } else {
      setError('Incorrect password');
    }
    setChecking(false);
  };

  if (unlocked) {
    return <>{children}</>;
  }

  return (
    <div className="min-h-screen bg-slate-950 flex items-center justify-center p-4">
      <div className="w-full max-w-sm rounded-2xl bg-slate-800/80 border border-slate-700/80 shadow-xl p-8">
        <div className="flex justify-center mb-6">
          <div className="rounded-full bg-slate-700/80 p-4">
            <Lock className="w-8 h-8 text-slate-300" />
          </div>
        </div>
        <h1 className="text-xl font-semibold text-slate-100 text-center mb-1">
          Segment ERD Visualizer
        </h1>
        <p className="text-slate-400 text-sm text-center mb-6">
          Enter the password to continue
        </p>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            autoFocus
            className="w-full px-4 py-3 rounded-lg bg-slate-900/80 border border-slate-600 text-slate-100 placeholder-slate-500 focus:outline-none focus:ring-2 focus:ring-emerald-500/50 focus:border-emerald-500"
          />
          {error && (
            <p className="text-sm text-red-400 text-center">{error}</p>
          )}
          <button
            type="submit"
            disabled={checking}
            className="w-full py-3 rounded-lg bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition-colors disabled:opacity-50"
          >
            {checking ? 'Checking…' : 'Unlock'}
          </button>
        </form>
      </div>
    </div>
  );
}
