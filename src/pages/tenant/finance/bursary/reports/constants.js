export function formatNaira(amount) {
  return `₦${Number(amount ?? 0).toLocaleString('en-NG')}`;
}

export { formatCompact } from '@/utils/formatCompactCurrency';

// `fetchBursarySessionTerms()` returns every session_terms row (oldest
// first), each with its session/term eager-loaded — this derives every
// dropdown the Bursary Reports page needs from that single list:
//   - termSelectOptions: one entry per session_term_id, for the page-level
//     Previous/Current Term comparison selects.
//   - sessionOptions / termNameOptions: deduped by session_id / term_id,
//     for the Fees Collections and Class Collection Performance cards'
//     own compact Session + Term filters.
export function deriveSessionTermOptions(sessionTerms) {
  // session_id isn't chronological (older sessions get backfilled with
  // higher ids than ones already in use), so sort by the actual session
  // label — "YYYY/YYYY" compares correctly as a plain string — then by
  // term_id (1/2/3 = First/Second/Third, a fixed system order).
  const sorted = [...sessionTerms].sort((a, b) => {
    const sessionCompare = (a.session?.session_name ?? '').localeCompare(b.session?.session_name ?? '');
    return sessionCompare !== 0 ? sessionCompare : (a.term_id ?? 0) - (b.term_id ?? 0);
  });

  const termSelectOptions = sorted.map((st) => ({
    id: st.id,
    label: `${st.session?.session_name ?? ''} — ${st.term?.term_name ?? ''}`,
  }));

  const sessionOptions = Array.from(
    new Map(sorted.map((st) => [st.session_id, { id: st.session_id, label: st.session?.session_name ?? '' }])).values()
  ).sort((a, b) => a.label.localeCompare(b.label));

  const termNameOptions = Array.from(
    new Map(sorted.map((st) => [st.term_id, { id: st.term_id, label: st.term?.term_name ?? '' }])).values()
  ).sort((a, b) => (a.id ?? 0) - (b.id ?? 0));

  return { termSelectOptions, sessionOptions, termNameOptions };
}

// Resolve a (sessionId, termId) pair — as picked in a card's own
// SessionTermFilter — back to the session_term_id the backend actually
// filters on.
export function resolveSessionTermId(sessionTerms, sessionId, termId) {
  return sessionTerms.find((st) => st.session_id === sessionId && st.term_id === termId)?.id ?? null;
}
