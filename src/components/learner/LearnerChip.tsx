import { Link } from 'react-router-dom';
import { Sparkles } from 'lucide-react';
import { useLearner } from '../../lib/useLearner';
import { Avatar } from './LearnerFields';

/** Where the Sign in button used to be: your avatar, or an invitation to personalize. */
export default function LearnerChip({ variant = 'desktop', tone = 'standard', onNavigate }: { variant?: 'desktop' | 'mobile'; tone?: 'standard' | 'pro'; onNavigate?: () => void }) {
  const learner = useLearner();
  const big = variant === 'mobile';
  const pro = tone === 'pro';

  if (!learner) {
    return (
      <Link
        to="/welcome"
        onClick={onNavigate}
        className={big
          ? `inline-flex items-center gap-2 text-2xl font-light ${pro ? 'text-[var(--pro-text)] hover:text-[var(--pro-accent)]' : 'text-[#241C18] hover:text-[#136E37]'}`
          : pro
            ? 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[var(--pro-border)] px-3.5 py-1.5 text-sm font-medium text-[var(--pro-accent)] hover:bg-[var(--pro-accent-bg)]'
            : 'inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border border-[#BBF7D2] bg-[#F0FDF5] px-3.5 py-1.5 text-sm font-medium text-[#0F5230] hover:border-[#1FB85A]'}
      >
        <Sparkles className={big ? 'h-5 w-5' : 'h-3.5 w-3.5'} aria-hidden="true" /> Make it yours
      </Link>
    );
  }

  return (
    <Link
      to="/profile"
      onClick={onNavigate}
      title="Your profile"
      className={big
        ? `inline-flex items-center gap-3 text-xl font-light ${pro ? 'text-[var(--pro-text)] hover:text-[var(--pro-accent)]' : 'text-[#241C18] hover:text-[#136E37]'}`
        : `inline-flex max-w-[150px] items-center gap-2 rounded-full py-1 pl-1 pr-3 text-xs font-medium ${pro ? 'text-[var(--pro-text-muted)] hover:bg-[var(--pro-accent-bg)] hover:text-[var(--pro-text)]' : 'text-[#615448] hover:bg-[#F3F4F6] hover:text-[#241C18]'}`}
    >
      <Avatar learner={learner} size={big ? 'md' : 'sm'} />
      <span translate="no" className="truncate">{learner.name}</span>
    </Link>
  );
}
