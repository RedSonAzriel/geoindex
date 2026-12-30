# Specialists page

**New venture screen** (`src/data/ventures.js`): ranks basins on five published things, with weights the visitor sets. It needs no AI. It is a way to sort, not a prediction.

**Ask a specialist** (`src/data/specialists.js`, `server/ask.js`): nine specialists, one lookup. The site finds up to 14 of its own facts for the question, each with its source. With no AI provider set, the page shows those facts and stops there.

## Switching on written answers

Each question costs money, so this is off until you set one of these in Heroku, under Settings, then Config Vars:

| Provider | Set |
|---|---|
| Anthropic | `ANTHROPIC_API_KEY`. `ASK_MODEL` is optional (default `claude-sonnet-5-6`) |
| Your own or any server with the OpenAI chat format | `ASK_URL` (the full address of its chat completions endpoint), `ASK_MODEL`, and `ASK_KEY` if it needs one |

Limits: `ASK_DAILY`, answers a day for the whole site (default 100), and `ASK_HOURLY`, an hour for one visitor (default 10). The daily count starts again if the app restarts, so also set a spending limit with the provider.

## How answers are kept honest

- The model gets the question, the numbered facts and the rules. It may use only the facts for anything about a place, project or price, and must number them.
- Numbers that match no fact are removed before the answer is shown.
- General engineering advice is shown apart, marked as not from GeoIndex.
- Files on the Private Data page are never sent. Questions are not stored by this site. The provider has its own rules.

The rules lower the chance of a wrong answer but cannot remove it. **No real model has been tested yet:** the tests use a stand-in. Try 20 or so questions yourself before telling customers about it.
