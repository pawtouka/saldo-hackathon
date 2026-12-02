# Saldo

Saldo is a Russian-language hackathon prototype of a banking assistant for small businesses. Use it to explore demo account balances and outgoing transactions, ask financial questions in chat, and see how a simulated payment moves from draft to explicit confirmation.

## What’s in the demo

- Two fictional companies, with balances, counterparties and transaction histories.
- Local chat for account and transaction questions, plus cash-flow scenarios and payment-risk estimates based on the demo data.
- Payment drafts and confirmation in a simulated bank. No money moves.
- Workspace views and activity records for demo operations.

## Run locally

Requires **Node.js 22.13+** and npm. The app uses Node’s built-in SQLite support and has no npm dependencies to install.

```bash
git clone https://github.com/pawtouka/saldo-hackathon.git
cd saldo-hackathon
npm start
```

Open [http://127.0.0.1:4317](http://127.0.0.1:4317) and try `Покажи остатки на счетах`. No environment variables or API keys are required. For custom local settings, copy `.env.example` to `.env` and run `node --env-file=.env scripts/start.mjs`. The launcher starts both services and generates their internal token.

## Architecture

The browser UI is plain JavaScript, HTML and CSS (`public/`). The Node.js web host (`server.mjs`) serves it and proxies API requests to the local agent service (`agent-service.mjs`). The agent handles conversations, uses analytics modules under `src/`, and saves workspace state in local SQLite (`.runtime/saldo.sqlite` by default). `bank.mjs` provides in-process mock bank endpoints; `data/demo-fixtures.mjs` supplies examples invented for this public release. The original bank datasets and specification files are not included or needed.

Run `npm test` for a loopback smoke test covering service readiness, the UI, workspace, transaction API and local chat, plus a check that a draft cannot be signed without confirmation.

## Limitations

This is a local demo, not a production or multi-tenant banking service. Do not expose it directly to the internet or enter real banking or personal data. Payments, balances and confirmations are simulated. The sample timeline is fixed to December 2026; analytics depend on the available fixture history and are not financial advice. Optional external models, live connectors and server speech recognition are not configured or verified in this release. The sample OpenAPI file illustrates the import format; its endpoint does not exist.

See [`RELEASE_SOURCE`](RELEASE_SOURCE) for the exact upstream revision and [the release workflow](release/README.md) for maintainers.
