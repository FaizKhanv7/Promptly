import { useEffect, useState } from 'react';
import { LogIn, LogOut } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { clearArenaSession, loadArenaSession, type ArenaSession } from '../lib/arenaSession';

interface AuthWidgetProps {
  variant?: 'desktop' | 'mobile';
  onNavigate?: () => void;
}

export default function AuthWidget({ variant = 'desktop', onNavigate }: AuthWidgetProps) {
  const { user, signOut } = useAuth();
  const [arenaSession, setArenaSession] = useState<ArenaSession | null>(loadArenaSession);
  const location = useLocation();

  useEffect(() => {
    setArenaSession(loadArenaSession());
  }, [location.pathname]);

  const handleSignOut = async () => {
    if (user) {
      await signOut();
    }
    if (arenaSession) {
      clearArenaSession();
      setArenaSession(null);
    }
  };

  const displayName = user?.email || arenaSession?.username;

  if (displayName) {
    if (variant === 'desktop') {
      return (
        <div className="flex items-center gap-2 pl-1">
          <span className="text-[#615448] text-xs font-medium max-w-[130px] truncate" title={displayName}>
            {displayName}
          </span>
          <button
            type="button"
            onClick={handleSignOut}
            className="flex items-center gap-1 text-[#8C7C6D] hover:text-[#241C18] text-xs transition-colors px-2.5 py-1 rounded-full hover:bg-[#F3F4F6]"
            title="Sign out"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Sign out</span>
          </button>
        </div>
      );
    }

    return (
      <div className="flex flex-col items-center gap-2">
        <span className="text-[#615448] text-base font-medium">{displayName}</span>
        <button
          type="button"
          onClick={() => {
            handleSignOut();
            onNavigate?.();
          }}
          className="flex items-center gap-1.5 text-[#8C7C6D] hover:text-[#241C18] text-sm transition-colors px-3 py-1.5 rounded-full hover:bg-[#F3F4F6]"
        >
          <LogOut className="w-4 h-4" />
          <span>Sign out</span>
        </button>
      </div>
    );
  }

  const isLoginPage = location.pathname === '/login';

  if (variant === 'desktop') {
    return (
      <Link
        to="/login"
        className={`text-sm px-3.5 py-1.5 rounded-full transition-all duration-200 inline-flex items-center gap-1.5 ${
          isLoginPage
            ? 'bg-[#E5E7EB] text-[#241C18] font-medium shadow-xs'
            : 'text-[#615448] hover:text-[#241C18] hover:bg-[#F3F4F6]'
        }`}
      >
        <LogIn className="w-3.5 h-3.5" />
        <span>Sign in</span>
      </Link>
    );
  }

  return (
    <Link
      to="/login"
      onClick={onNavigate}
      className={`text-2xl font-light hover:text-[#317F4F] transition-colors inline-flex items-center gap-2 ${
        isLoginPage ? 'text-[#317F4F] font-normal' : 'text-[#241C18]'
      }`}
    >
      <LogIn className="w-5 h-5" />
      <span>Sign in</span>
    </Link>
  );
}
