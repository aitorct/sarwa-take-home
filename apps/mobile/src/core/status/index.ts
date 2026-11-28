// The connection's health and the status capsule's state, as plan 005, Decision 4, describes.
export {
  useAnnouncement,
  useCapsule,
  useCapsuleInset,
  useCapsuleLog,
  useCapsuleProblem,
  useCapsuleProblemReader,
  useFullScreenState,
  useHealth,
  useNetworkConnected,
  usePostNotice,
  useSetCapsuleInset,
  useStale,
} from './hooks';
export type {
  Announcement,
  CapsuleLogEntry,
  CapsuleMessage,
  CapsuleTimings,
  CapsuleView,
  ConnectionMessage,
} from './capsule';
export { showsProblem } from './capsule';
export { GRACE_MS, UNREACHABLE_AFTER_MS, type Health, type Problem } from './health';
