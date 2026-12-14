// Frame time step: the wall-clock interval in seconds, capped so a stalled tab
// does not teleport units when it resumes.
const MAX_STEP_SECONDS = 0.08

export const frameStep = intervalMs => Math.min(MAX_STEP_SECONDS, Math.max(0, intervalMs) / 1000)
