export const ANALYTICS_EVENTS = [
  "exercise_viewed",
  "exercise_searched",
  "filter_used",
  "workout_created",
  "exercise_added_to_workout",
  "exercise_removed_from_workout",
  "workout_started",
  "set_completed",
  "workout_completed",
  "rest_timer_started",
  "pr_achieved",
  "offline_session_started",
  "sync_completed",
  "sync_failed",
] as const;

export type AnalyticsEvent = (typeof ANALYTICS_EVENTS)[number];
