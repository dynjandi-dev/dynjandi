/**
 * Puts `process.env` back to `saved`, a copy taken earlier, by changing it in place. Never assign a new object to
 * `process.env` instead: since Node 24.23.0 a child process started after that no longer sees later changes to it, so
 * a fake `docker` put on PATH is skipped and the real one runs.
 */
export function restoreEnv(saved: NodeJS.ProcessEnv): void {
  for (const name of Object.keys(process.env)) {
    if (!(name in saved)) delete process.env[name];
  }
  Object.assign(process.env, saved);
}
