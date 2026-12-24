import { DEFAULT_MATCH_MODE, MATCH_MODES, type MatchMode } from '../constants';

/** Parses the Match `?mode=` query parameter; missing or unknown values fall back to Scan pot. */
export function parseMatchMode(value: string | null | undefined): MatchMode {
  return typeof value === 'string' && (MATCH_MODES as readonly string[]).includes(value)
    ? (value as MatchMode)
    : DEFAULT_MATCH_MODE;
}
