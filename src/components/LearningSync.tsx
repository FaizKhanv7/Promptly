import { useEffect } from "react";
import { useAuth } from "../context/AuthContext";
import { supabase } from "../lib/supabase";
import {
  loadLearningEvents,
  mergeLearningEvents,
  type LearningEvent,
} from "../lib/learningEvents";

/** Only this account's events are read or written. Guest history is never uploaded on sign-in. */
export default function LearningSync() {
  const { user } = useAuth();
  const userId = user?.id;
  useEffect(() => {
    if (!userId || !supabase) return;
    let cancelled = false;
    supabase
      .from("learning_events")
      .select("id,concept,activity,correct,source,at")
      .eq("user_id", userId)
      .order("at", { ascending: false })
      .limit(200)
      .then(({ data, error }) => {
        if (cancelled || error || !data) return;
        mergeLearningEvents(data as LearningEvent[]);
        const pending = loadLearningEvents();
        if (pending.length)
          void supabase!
            .from("learning_events")
            .upsert(pending.map((event) => ({ ...event, user_id: userId })))
            .then(() => {});
      });
    const save = (event: Event) => {
      const value = (event as CustomEvent<LearningEvent>).detail;
      void supabase!
        .from("learning_events")
        .upsert({ ...value, user_id: userId })
        .then(({ error }) => {
          if (error)
            console.info(
              "Learning insights are saved on this device; account sync is unavailable.",
            );
        });
    };
    window.addEventListener("promptly:learning-recorded", save);
    return () => {
      cancelled = true;
      window.removeEventListener("promptly:learning-recorded", save);
    };
  }, [userId]);
  return null;
}
