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

The settings file holds three lines:

```
ASK_WORKER_KEY=the secret
MODEL=the model's name on your server
MODEL_URL=http://127.0.0.1:11434/v1/chat/completions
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

## How answers are kept honest

- The model gets the question, the numbered facts and the rules. It may use only the facts for anything about a place, project or price, and must number them.
- Numbers that match no fact are removed before the answer is shown.
- General engineering advice is shown apart, marked as not from GeoIndex.

The rules lower the chance of a wrong answer but cannot remove it. **No real model has been tested yet:** the tests use a stand-in. Try 20 or so questions yourself before telling customers about it.
