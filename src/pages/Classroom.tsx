import { ArrowRight, GraduationCap } from 'lucide-react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import ClassroomPanel from '../components/ClassroomPanel';
import { useProfile } from '../context/ProfileContext';

/**
 * The signed-in Teachers tab for students: join a class with a code and see
 * its assignments. Verified teachers go straight to their workspace. (The
 * public overview of the feature is /explore/teachers, for signed-out visitors.)
 */
export default function Classroom() {
  const { profile, loading, error, refreshProfile } = useProfile();
  const [params] = useSearchParams();
  const initialCode = (params.get('join') ?? '').toUpperCase();
  const verified = profile?.role === 'teacher' && profile.teacher_verified;
  const pending = !verified && (profile?.teacher_requested || profile?.role === 'teacher');

  if (verified) return <Navigate to="/teacher" replace />;

  return (
    <section className="px-6 pb-24 pt-28 sm:px-8 md:px-12 md:pt-36">
      <div className="mx-auto max-w-5xl">
        <p className="inline-flex items-center gap-2 text-xs uppercase tracking-widest text-[#136E37]">
          <GraduationCap className="h-4 w-4" aria-hidden="true" /> Classroom
        </p>
        <h1 className="mt-3 text-3xl font-light leading-tight tracking-tight text-[#241C18] sm:text-4xl md:text-5xl">Your classroom</h1>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-[#5B4F45]">
          Join a class with the code your teacher gives you to see your assignments and your class leaderboard.
        </p>

        {loading ? (
          <p role="status" className="mt-8 text-sm text-[#5B4F45]">Loading your classroom…</p>
        ) : error ? (
          <div className="mt-8">
            <p role="alert" className="text-sm text-[#A12721]">Your profile information couldn’t load.</p>
            <button type="button" onClick={refreshProfile} className="mt-2 text-sm font-semibold text-[#136E37] underline">Try again</button>
          </div>
        ) : !profile?.username ? (
          <div className="mt-8 rounded-3xl border border-[#E3E8E4] bg-[#F6F8F6] p-6">
            <p className="text-sm text-[#5B4F45]">Choose a username first, so your teacher can see who joined.</p>
            <Link to="/username" state={{ from: `/classroom${initialCode ? `?join=${encodeURIComponent(initialCode)}` : ''}` }} className="keep-white mt-4 inline-flex items-center gap-2 rounded-full bg-[#241814] px-5 py-2.5 text-sm font-semibold text-white hover:bg-[#3D2C24]">
              Finish profile setup <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <>
            {pending && <p className="mt-6 text-sm text-[#5B4F45]">Your teacher workspace access is pending verification. Until then you can join classes as a student.</p>}
            <ClassroomPanel key={initialCode} initialCode={initialCode} />
          </>
        )}

        <div className="mt-12 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[#E7EBE8] bg-white p-6">
          <div>
            <p className="font-semibold text-[#241C18]">Are you a teacher?</p>
            <p className="mt-1 text-sm text-[#5B4F45]">See what the classroom workspace looks like, with classes, assignments and insights.</p>
          </div>
          <Link to="/teacher/preview" className="inline-flex items-center gap-2 rounded-full border border-[#DFE5DF] px-5 py-2.5 text-sm font-semibold text-[#241C18] hover:border-[#136E37]">
            Preview teacher workspace <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        </div>
      </div>
    </section>
  );
}
