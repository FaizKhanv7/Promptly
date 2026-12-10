import { Navigate } from 'react-router-dom';
import { PRO_TRACKS } from '../../data/proTracks';
import { loadProProgress } from '../../lib/proProgress';

// Modules opens straight into the docs view, on the lesson you're up to.
// The sidebar there lists every track and lesson, so there's no separate
// card picker.
export default function ProModules() {
  const progress = loadProProgress();
  for (const track of PRO_TRACKS) {
    const next = track.lessons.find((l) => !progress[l.id]?.completed);
    if (next) return <Navigate to={`/pro/track/${track.id}/${next.id}`} replace />;
  }
  const first = PRO_TRACKS[0];
  return <Navigate to={`/pro/track/${first.id}/${first.lessons[0].id}`} replace />;
}
