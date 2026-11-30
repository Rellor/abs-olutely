import type { Config, Plan } from "./types";

const SAVED = "absolutely.saved.v1";
const CONFIG = "absolutely.config.v1";

function read<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}
function write(key: string, value: unknown) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage full or blocked */
  }
}

export const loadSaved = () => read<Plan[]>(SAVED, []);
export const storeSaved = (plans: Plan[]) => write(SAVED, plans);
export const loadConfig = (fallback: Config) => ({ ...fallback, ...read<Partial<Config>>(CONFIG, {}) });
export const storeConfig = (cfg: Config) => write(CONFIG, cfg);
