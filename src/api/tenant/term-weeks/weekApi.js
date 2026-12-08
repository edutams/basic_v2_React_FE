import api from '@/api/tenant/tenant_api';

// Fetch weeks for a session term
export const fetchWeeks = async (sessionTermId) => {
  const response = await api.get(`/weeks/${sessionTermId}`);
  return response.data;
};

// Auto-generate weeks
export const autoGenerateWeeks = async (sessionTermId, data) => {
  const response = await api.post(`/weeks/auto-generate/${sessionTermId}`, data);
  return response.data;
};

// Add a single week
export const addWeek = async (sessionTermId) => {
  const response = await api.post(`/weeks/add/${sessionTermId}`);
  return response.data;
};

// Delete a week
export const deleteWeek = async (sessionTermId, weekId) => {
  const response = await api.delete(`/weeks/delete/${sessionTermId}/${weekId}`);
  return response.data;
};

// Toggle week status
export const toggleWeekStatus = async (id) => {
  const response = await api.patch(`/weeks/toggle-status/${id}`);
  return response.data;
};

// Save manually edited weeks
export const saveWeeks = async (sessionTermId, weeks) => {
  const response = await api.post(`/weeks/save/${sessionTermId}`, { weeks });
  return response.data;
};

// Full term plan — every week for the term, merged with its latest posted
// plan (title/key activities/coordinator/roster), for the Weekly Activity &
// Roster tab. `search`/`page`/`per_page` are handled entirely server-side —
// the frontend never filters or paginates a fully-fetched list itself.
export const fetchTermPlan = async (sessionTermId, { search = '', page = 1, perPage = 5 } = {}) => {
  const response = await api.get(`/weeks/term-plan/${sessionTermId}`, {
    params: { search: search || undefined, page, per_page: perPage },
  });
  return response.data;
};

// Read-only: which weeks (by name) will actually be filled, which already
// have both a coordinator and roster, and which have no title yet and will
// be skipped — shown in the Auto-Fill Roster confirmation modal so the user
// knows ahead of time instead of guessing.
export const fetchAutoFillPreview = async (sessionTermId) => {
  const response = await api.get(`/weeks/term-plan/${sessionTermId}/auto-fill-preview`);
  return response.data;
};

// Fairly computes a proposed coordinator + duty roster for every planned
// week (one with a title already set) that's still missing one or the
// other. Does NOT persist anything — the caller merges the returned
// proposals into each affected week's local draft (unsaved, same as a
// manual edit) and the shared Save button is what actually commits them.
export const autoFillRoster = async (sessionTermId) => {
  const response = await api.post(`/weeks/term-plan/${sessionTermId}/auto-fill-roster`);
  return response.data;
};

// Wipes every posted plan for the term so it can be planned from scratch.
export const resetTermPlan = async (sessionTermId) => {
  const response = await api.post(`/weeks/term-plan/${sessionTermId}/reset`);
  return response.data;
};

// Server-rendered PDF of the full term plan — used for Preview, Print and
// Download PDF alike, so all three always reflect the exact same data.
export const downloadTermPlanPdf = async (sessionTermId) => {
  const response = await api.get(`/weeks/term-plan/${sessionTermId}/pdf`, { responseType: 'blob' });
  return response.data;
};

// Create or update a week's plan (title, key activities, coordinator, duty roster)
export const postWeekPlan = async (weekTermId, data) => {
  const response = await api.post(`/weeks/${weekTermId}/activities`, data);
  return response.data;
};

export const updateWeekPlan = async (id, data) => {
  const response = await api.patch(`/weeks/activities/${id}`, data);
  return response.data;
};

// Clears a week's posted plan entirely, reverting it back to unplanned.
export const deleteWeekPlan = async (id) => {
  const response = await api.delete(`/weeks/activities/${id}`);
  return response.data;
};

// Real Top 5 Staff / Key Insights / Suggestions for the "Intelligent
// Insight" panel — this term vs the previous term in the same session.
export const fetchTermPlanInsights = async (sessionTermId) => {
  const response = await api.get(`/weeks/term-plan/${sessionTermId}/insights`);
  return response.data;
};

// Email the coordinator + roster staff their schedule for the week
export const sendWeekSchedule = async (id) => {
  const response = await api.post(`/weeks/activities/${id}/send-schedule`);
  return response.data;
};

// Email every assigned week's coordinator + roster staff their schedule for
// the whole term plan (server-side — not limited to the table's current page).
export const sendAllSchedules = async (sessionTermId) => {
  const response = await api.post(`/weeks/term-plan/${sessionTermId}/send-all-schedules`);
  return response.data;
};

// Renders the exact CAL-01 email a week's coordinator/roster staff would
// receive — without sending anything — as raw HTML, for a "Preview" action.
export const previewSchedule = async (id) => {
  const response = await api.get(`/weeks/activities/${id}/preview-schedule`, { responseType: 'text' });
  return response.data;
};

// Whether the logged-in staff member is this week's coordinator and/or on
// the duty roster — for the "you're on duty" card on their own dashboard.
export const fetchMyRosterStatus = async () => {
  const response = await api.get('/weeks/my-roster-status');
  return response.data;
};

/**
 * Derive the calendar date range for a session term from its generated weeks.
 * Returns { start_date, end_date } as 'YYYY-MM-DD' strings, or null if no weeks exist.
 */
export const fetchTermDateRange = async (sessionTermId) => {
  const response = await api.get(`/weeks/${sessionTermId}`);
  const weeks = response.data?.data ?? [];
  if (!weeks.length) return null;

  const start = weeks
    .map((w) => w.start_date)
    .filter(Boolean)
    .sort()[0];

  const end = weeks
    .map((w) => w.end_date)
    .filter(Boolean)
    .sort()
    .at(-1);

  return start && end ? { start_date: start, end_date: end } : null;
};
