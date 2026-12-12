import { it, expect } from "vitest";
import { parsePsyflowConfig } from "psyflow-web";
import { Controller } from "../src/controller";
import { parse_ultimatum_condition, summarizeBlock } from "../src/utils";
import config from "../config/config.yaml?raw";

it("balances offers, preserves order under seed 23023 and rejects invalid offers", () => {
  const parsed = parsePsyflowConfig(config, import.meta.url);
  const c = Controller.from_dict({...parsed.controller_config, seed:parsed.task_config.overall_seed});
  const conditions = ["fair","unfair","very_unfair"];
  for (let b=0; b<3; b++) {
    const offers = c.prepare_block({block_idx:b,n_trials:24,conditions}).map(parse_ultimatum_condition);
    for (const name of conditions) expect(offers.filter(item => item.condition === name)).toHaveLength(8);
    expect(offers.map(o => o.responder_share).join("")).toEqual(SEQUENCES[b]);
  }
  expect(() => parse_ultimatum_condition("{}")).toThrow();
  expect(() => c.prepare_block({block_idx:0,n_trials:9,conditions:["fair","fair","unfair"]})).toThrow();
});

it("computes responder acceptance only on decisions", () => {
  const rows = [true,false,null].map(accepted => ({block_id:"b", accepted:!!accepted, timed_out:accepted===null}));
  expect(summarizeBlock(rows,"b")).toMatchObject({accept_rate:.5,timeouts:1});
  expect(summarizeBlock(rows.slice(2),"b")).toMatchObject({accept_rate:null,timeouts:1});
});

const SEQUENCES = ["115535135131535133533151", "115135331315515133535315", "335115115153553155131333"];
