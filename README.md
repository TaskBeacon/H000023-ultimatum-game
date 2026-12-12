# H000023 Ultimatum Game

HTML/browser preview of the responder-side Ultimatum Game built with `psyflow-web`.
Offer scheduling (`fair/unfair/very_unfair`), accept/reject/timeout decision logic, and cumulative earnings are aligned to local `T000023-ultimatum-game`, including three 24-trial blocks and a shared seed of 23023.

Participants see preset offers with point values. No live proposer is connected. Acceptances are divided by valid decisions. Timeouts pay both parties zero, have no choice_rt and count separately from rejections. An em dash marks a block without valid decisions. Filter run_mode before analysis and use trial_id as the within-session identifier.

## Layout

- `main.ts`: task orchestration
- `config/config.yaml`: declarative config
- `src/controller.ts`: offer scheduler and cumulative earning tracker
- `src/run_trial.ts`: trial logic
- `src/utils.ts`: condition parsing and summary helpers

## Run

Run these commands in the adjacent `psyflow-web` checkout. The local audit used `psyflow-web-ui-release`.

```powershell
npm install
npm run dev
```

Open the task in a browser.

```text
http://127.0.0.1:4173/?task=H000023-ultimatum-game
```
