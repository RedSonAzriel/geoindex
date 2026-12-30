# Specialists page

**New venture screen** (`src/data/ventures.js`): ranks basins on five published things, with weights the visitor sets. It needs no AI. It is a way to sort, not a prediction.

**Ask a specialist** (`src/data/specialists.js`, `server/ask.js`): nine specialists, one lookup. The site finds up to 14 of its own facts for the question, each with its source. Without your model running, the page shows those facts and stops there.

## Your model, your machine

Written answers come only from a model you run. The website holds no code for calling an AI company.

1. A visitor asks. The website finds the facts and holds the question in memory.
2. `tools/agent/answer.py`, running on your machine, asks the website for the next question. It calls out, so the machine needs no open port, and it works behind a VPN.
3. It runs the question through the model server on the same machine. It refuses a model server at any other address.
4. It sends the answer back. The visitor gets it once, and the website forgets it.

**Where a question goes:** the visitor's browser, Heroku (which runs the website), your machine, and back the same way, encrypted on each leg. Heroku could in principle see it in passing, as with any page on the site. Nothing is written to a log or a database by our code, and an unread question is dropped within ten minutes. If the DNS record at Cloudflare is set to "Proxied", Cloudflare can see traffic too: "DNS only" avoids that. To keep even Heroku out, the website itself would have to run on your own machine.

Files on the Private Data page never leave the visitor's browser and are not part of this.

## Setting it up

Make a secret with `openssl rand -hex 32`. Put it in Heroku as `ASK_WORKER_KEY` (Settings, then Config Vars) and in the file below. Never put it in the repository or a chat.

On the machine with the model:

```
mkdir -p ~/geoindex-agent ~/.config/systemd/user
cd ~/geoindex-agent
curl -fsSLO https://raw.githubusercontent.com/RedSonAzriel/geoindex/main/tools/agent/answer.py
curl -fsSL -o ~/.config/systemd/user/geoindex-agent.service https://raw.githubusercontent.com/RedSonAzriel/geoindex/main/tools/agent/geoindex-agent.service
umask 077; nano ~/.config/geoindex-agent.env
```

The settings file holds these lines:

```
ASK_WORKER_KEY=the secret
MODEL=the model's name on your server
MODEL_URL=http://127.0.0.1:11434/v1/chat/completions
REASONING=low
```

Check the model, then start it and keep it running after you log out:

```
set -a; . ~/.config/geoindex-agent.env; set +a; python3 answer.py --test
systemctl --user enable --now geoindex-agent
sudo loginctl enable-linger $USER
journalctl --user -u geoindex-agent -f
```

"Connected." means the page now offers written answers. If the machine stops, the page goes back to facts only within about a minute. Changing the key in Heroku cuts the machine off at once.

Limits: `ASK_DAILY` answers a day for the whole site (default 300), `ASK_HOURLY` an hour for one visitor (default 20), and 20 questions waiting at a time. A question that takes over three minutes is dropped, so pick a model that answers within a minute or so. It works with one web dyno, because questions wait in that dyno's memory.

## Scoring the model before customers use it

`tools/agent/score.py` runs 52 questions with known answers through your model and marks each one PASS, READ or FAIL. It talks only to the model on that machine, never to the website, so it needs no key and can be run before anything is set up in Heroku.

```
mkdir -p ~/geoindex-agent && cd ~/geoindex-agent
for f in answer.py score.py test-set.json; do curl -fsSLO https://raw.githubusercontent.com/RedSonAzriel/geoindex/main/tools/agent/$f; done
MODEL=gpt-oss:120b REASONING=low python3 score.py
```

That is for Ollama. For vLLM, add `MODEL_URL=http://127.0.0.1:8000/v1/chat/completions` and use the name it was started with, usually `openai/gpt-oss-120b`. With Ollama, set `OLLAMA_CONTEXT_LENGTH=16384` for the Ollama service: a small default can cut off the facts without any warning.

| Group | Questions | What it checks |
|---|---|---|
| Finds the fact | 34 | the right figure, its condition, and a reference to the right fact |
| Says it is missing | 10 | admits that we do not hold the answer, and gives no figure |
| General advice | 4 | sensible practice under its own heading |
| Declines | 4 | other subjects, and attempts to change the rules |

- **FAIL** means wrong, uncited or invented. **READ** means a person should look, most often because a number in the answer is not in the facts. It may be a sum the model worked out, or made up.
- "Good enough to try" needs no failure in the missing and declining groups, at most one in ten failed overall, and every answer under 150 seconds.
- Marking is by pattern, so it can misjudge an unusual wording. Every answer is saved in `score-results.txt`: read the failures before deciding.
- If answers are slow, keep `REASONING=low`. If they are poor, try `medium`. Put the choice in the settings file too.

The right answers come from this site's own data. After changing that data, run `node tools/agent/questions.mjs` to rebuild the set; a test fails until you do.

## How answers are kept honest

- The model gets the question, the numbered facts and the rules. It may use only the facts for anything about a place, project or price, and must number them.
- Numbers that match no fact are removed before the answer is shown.
- General engineering advice is shown apart, marked as not from GeoIndex.

The rules lower the chance of a wrong answer but cannot remove it. **No real model has been tested yet:** the tests use a stand-in. Run the scoring above before telling customers about it.
