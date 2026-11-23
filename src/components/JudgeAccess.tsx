import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Gavel } from 'lucide-react';
import { isJudgeMode, setJudgeMode } from '../lib/judgeMode';

export default function JudgeAccess({ className = '' }: { className?: string }) {
  const navigate = useNavigate();
  const [on, setOn] = useState(isJudgeMode);

  if (on) {
    return (
      <p className={`text-xs text-[#5B4F45] ${className}`}>
        Judge view is on: every page is open without an account.{' '}
        <button
          type="button"
          onClick={() => {
            setJudgeMode(false);
            setOn(false);
            navigate('/');
          }}
          className="font-semibold text-[#136E37] underline hover:text-[#0F5230]"
        >
          Leave judge view
        </button>
      </p>
    );
  }

  return (
    <button
      type="button"
      onClick={() => {
        setJudgeMode(true);
        setOn(true);
        navigate('/modules');
      }}
      className={`inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] px-4 py-2 text-xs font-semibold text-[#241C18] hover:border-[#136E37] ${className}`}
    >
      <Gavel className="h-3.5 w-3.5 text-[#136E37]" aria-hidden="true" />
      TSA judges: open the full site, no sign-in needed
    </button>
  );
}
