import type { ReducedTrialRow } from "psyflow-web";

import { validateOffer, type PlannedUltimatumCondition } from "./controller";

export function parse_ultimatum_condition(condition: string): PlannedUltimatumCondition {
  const parsed = JSON.parse(condition) as PlannedUltimatumCondition;
  const {condition:name, proposer_share:p, responder_share:r, trial_index:index} = parsed;
  validateOffer(name, p, r);
  const expected = name + "_P" + p + "_R" + r + "_t" + String(index).padStart(3, "0");
  if (typeof name !== "string" || !Number.isInteger(index) || index < 1 ||
      typeof parsed.condition_label !== "string" || !parsed.condition_label.trim() ||
      parsed.condition_id !== expected) {
    throw new Error("Invalid scheduled offer");
  }
  return parsed;
}

export function summarizeBlock(rows: ReducedTrialRow[], blockId: string): {
  accept_rate: number | null;
  timeouts: number;
  block_earned: number;
  total_earned: number;
} {
  const blockRows = rows.filter((row) => String(row.block_id ?? "") === blockId);
  const n = blockRows.filter(row => row.timed_out === false).length;
  const acceptedN = blockRows.filter((row) => row.accepted === true).length;
  const blockEarned = blockRows.reduce((sum, row) => sum + Number(row.earned ?? 0), 0);
  const totalEarned = rows.length > 0 ? Number(rows[rows.length - 1].total_earned ?? 0) : 0;
  return {
    accept_rate: n ? acceptedN / n : null,
    timeouts: blockRows.length - n,
    block_earned: blockEarned,
    total_earned: totalEarned
  };
}

export function summarizeOverall(rows: ReducedTrialRow[]): {
  total_earned: number;
} {
  return {
    total_earned: rows.length > 0 ? Number(rows[rows.length - 1].total_earned ?? 0) : 0
  };
}
