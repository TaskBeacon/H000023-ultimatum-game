import { PythonRandom } from "psyflow-web";

export interface OfferProfile {
  label: string;
  proposer_share: number;
  responder_share: number;
}

export interface PlannedUltimatumCondition {
  condition: string;
  condition_label: string;
  proposer_share: number;
  responder_share: number;
  condition_id: string;
  trial_index: number;
}

export interface DecisionRecord {
  condition: string;
  block_idx: number;
  trial_index: number;
  choice: "accept" | "reject" | "timeout";
  accepted: boolean;
  earned: number;
  proposer_share: number;
  responder_share: number;
  total_earned: number;
}

const OFFERS: Record<string, [number, number]> = { fair:[5,5], unfair:[7,3], very_unfair:[9,1] };

export function validateOffer(name: string, proposer: unknown, responder: unknown): void {
  const pair = OFFERS[name];
  if (!Array.isArray(pair) || pair[0] !== proposer || pair[1] !== responder) {
    throw new Error("Invalid baseline offer for " + name);
  }
}

function normalizeProfiles(raw: Record<string, Partial<OfferProfile>>): Record<string, OfferProfile> {
  if (Object.keys(raw).length !== 3) throw new Error("Expected three offer profiles");
  const profiles: Record<string, OfferProfile> = {};
  for (const [name, spec] of Object.entries(raw)) {
    validateOffer(name, spec.proposer_share, spec.responder_share);
    profiles[name] = {
      proposer_share: Number(spec.proposer_share),
      responder_share: Number(spec.responder_share),
      label: String(spec.label ?? name)
    };
  }
  return profiles;
}

export class Controller {
  private readonly rng: PythonRandom;
  private readonly profiles: Record<string, OfferProfile>;
  readonly seed: number;
  readonly enable_logging: boolean;
  private history: DecisionRecord[] = [];
  total_earned = 0;

  constructor(args: {
    offer_profiles: Record<string, Partial<OfferProfile>>;
    seed?: number;
    enable_logging?: boolean;
  }) {
    this.seed = Number(args.seed ?? 2023);
    this.enable_logging = args.enable_logging !== false;
    this.rng = new PythonRandom(this.seed);
    this.profiles = normalizeProfiles(args.offer_profiles);
  }

  static from_dict(config: Record<string, unknown>): Controller {
    const rawProfiles = config.offer_profiles;
    if (!rawProfiles || typeof rawProfiles !== "object" || Array.isArray(rawProfiles)) {
      throw new Error("controller.offer_profiles must be a non-empty mapping");
    }
    return new Controller({
      offer_profiles: rawProfiles as Record<string, Partial<OfferProfile>>,
      seed: Number(config.seed ?? 2023),
      enable_logging: Boolean(config.enable_logging ?? true)
    });
  }

  get_profile(condition: string): OfferProfile {
    const key = String(condition);
    const profile = this.profiles[key];
    if (!profile) {
      throw new Error(`Unknown condition: ${key}`);
    }
    return profile;
  }

  prepare_block(args: { block_idx: number; n_trials: number; conditions: string[] }): string[] {
    const nTrials = args.n_trials;
    const validConditions = args.conditions;
    if (!Number.isInteger(nTrials) || nTrials < 1 || nTrials % 3 ||
        validConditions.length !== 3 || new Set(validConditions).size !== 3 ||
        validConditions.some(name => !Object.prototype.hasOwnProperty.call(this.profiles, name))) {
      throw new Error("Expected balanced fair, unfair and very_unfair offers");
    }

    const scheduled: string[] = [];
    for (let index = 0; index < nTrials; index += 1) {
      scheduled.push(validConditions[index % validConditions.length]);
    }
    this.rng.shuffle(scheduled);

    const planned: PlannedUltimatumCondition[] = [];
    scheduled.forEach((condition, index) => {
      const trialIndex = index + 1;
      const profile = this.get_profile(condition);
      const conditionId = `${condition}_P${profile.proposer_share}_R${profile.responder_share}_t${String(
        trialIndex
      ).padStart(3, "0")}`;
      planned.push({
        condition,
        condition_label: profile.label,
        proposer_share: profile.proposer_share,
        responder_share: profile.responder_share,
        condition_id: conditionId,
        trial_index: trialIndex
      });
    });
    return planned.map((item) => JSON.stringify(item));
  }

  register_decision(args: {
    condition: string;
    block_idx: number;
    trial_index: number;
    choice: "accept" | "reject" | "timeout";
    accepted: boolean;
    earned: number;
    proposer_share: number;
    responder_share: number;
  }): number {
    this.total_earned += Number(args.earned);
    const item: DecisionRecord = {
      condition: String(args.condition),
      block_idx: Number(args.block_idx),
      trial_index: Number(args.trial_index),
      choice: args.choice,
      accepted: Boolean(args.accepted),
      earned: Number(args.earned),
      proposer_share: Number(args.proposer_share),
      responder_share: Number(args.responder_share),
      total_earned: Number(this.total_earned)
    };
    this.history.push(item);
    return this.total_earned;
  }

  get histories(): Record<string, DecisionRecord[]> {
    const grouped: Record<string, DecisionRecord[]> = {};
    for (const item of this.history) {
      if (!grouped[item.condition]) {
        grouped[item.condition] = [];
      }
      grouped[item.condition].push(item);
    }
    return grouped;
  }
}
