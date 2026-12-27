/**
 * Cross-tab edit-conflict detection for the journal.
 *
 * The journal is stored under a deterministic per-day key, so two windows
 * (popup + full tab) can write the same record. When the DB text changes under
 * us while we hold unsaved local edits, we must warn rather than clobber.
 */
export function detectExternalEdit(
  prevDbText: string,
  focused: boolean,
  localText: string,
  dbText: string
): boolean {
  if (!focused) return false
  // No change in the DB since we last synced.
  if (dbText === prevDbText) return false
  // We had no local edits worth protecting — safe to silently adopt.
  if (localText === prevDbText) return false
  // The DB diverged from our in-progress edits → a real conflict.
  return dbText !== localText
}
