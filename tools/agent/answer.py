#!/usr/bin/env python3
"""Answers GeoIndex questions with a model on THIS machine. Standard library only, Python 3.9 or newer.

It asks the website for the next question, runs it through your model server here, and sends the answer back.
It only makes outgoing calls to the website, so this machine needs no open port. The model server must be on this
machine: any other address is refused, so a question cannot be passed on to an outside company by mistake.
Questions and answers are never written to disk or to the log.

Settings (environment):
  ASK_WORKER_KEY  the same secret that is set on the website
  MODEL           the model's name on your server, for example gpt-oss:120b
  MODEL_URL       default http://127.0.0.1:11434/v1/chat/completions (Ollama). vLLM is usually port 8000, llama.cpp 8080.
  REASONING       optional: low, medium or high, for models that think first, such as gpt-oss. Low is faster.
  SITE            default https://ulwazidata.com
Try it:  python3 answer.py --test
"""
import ipaddress, json, os, re, sys, time, urllib.error, urllib.parse, urllib.request

SITE = os.environ.get("SITE", "https://ulwazidata.com").rstrip("/")
MODEL_URL = os.environ.get("MODEL_URL", "http://127.0.0.1:11434/v1/chat/completions")
MODEL, KEY = os.environ.get("MODEL", ""), os.environ.get("ASK_WORKER_KEY", "")
REASONING = os.environ.get("REASONING", "")
TIMEOUT = 150  # the website gives up on a question after three minutes


class NoRedirect(urllib.request.HTTPRedirectHandler):
    def redirect_request(self, *a, **k):  # never carry the key or a question to another address
        return None


LOCAL = urllib.request.build_opener(urllib.request.ProxyHandler({}), NoRedirect)
WEB = urllib.request.build_opener(NoRedirect)


def is_here(url):
    host = (urllib.parse.urlsplit(url).hostname or "").lower()
    if host == "localhost":
        return True
    try:
        return ipaddress.ip_address(host).is_loopback
    except ValueError:
        return False


def post(opener, url, body, headers=None, timeout=60):
    r = urllib.request.Request(url, json.dumps(body).encode(), {"Content-Type": "application/json", "User-Agent": "geoindex-agent", **(headers or {})})
    with opener.open(r, timeout=timeout) as a:
        raw = a.read()
        return a.status, json.loads(raw) if raw else None


def think(system, user):
    body = {"model": MODEL, "stream": False, "temperature": 0.2, "max_tokens": 3000, "messages": [{"role": "system", "content": system}, {"role": "user", "content": user}]}
    if REASONING:
        body["reasoning_effort"] = REASONING
    _, j = post(LOCAL, MODEL_URL, body, timeout=TIMEOUT)
    text = j["choices"][0]["message"].get("content") or ""
    return re.sub(r"<think>.*?</think>", "", text, flags=re.S).strip()  # some models show their working first


def say(*a):
    print(time.strftime("%Y-%m-%d %H:%M:%S"), *a, flush=True)


def main():
    bad = [] if is_here(MODEL_URL) else ["MODEL_URL must be on this machine (127.0.0.1 or localhost)."]
    if not MODEL:
        bad.append("Set MODEL to the model's name on your server.")
    if "--test" in sys.argv and not bad:
        say("Asking", MODEL, "a test question.")
        t = time.time()
        print(think("Answer in one short sentence.", "What does a separator do on an oil field?"))
        return say("The model works. It took", round(time.time() - t, 1), "seconds.")
    if len(KEY) < 32:
        bad.append("Set ASK_WORKER_KEY to the same secret as the website, 32 characters or more.")
    if not (SITE.startswith("https://") or is_here(SITE)):
        bad.append("SITE must start with https://.")
    if bad:
        sys.exit("\n".join(bad))
    head, wait, up = {"Authorization": "Bearer " + KEY}, 2, False
    say("Waiting for questions from", SITE)
    while True:
        try:
            code, job = post(WEB, SITE + "/api/ask/work", {}, head, 45)
            if not up:
                say("Connected.")
            up, wait = True, 2
            if code == 204 or not job:
                continue
            t = time.time()
            try:
                text = think(job["system"], job["user"])
            except Exception as e:  # say what kind of failure, never the question
                text = ""
                say("The model failed:", type(e).__name__)
            try:
                post(WEB, SITE + "/api/ask/work/" + job["id"], {"text": text}, head, 45)
                if text:
                    say("Answered one question in", round(time.time() - t, 1), "seconds.")
            except urllib.error.HTTPError as e:
                if e.code != 410:
                    raise
                say("Too slow: the website had stopped waiting.")
        except KeyboardInterrupt:
            return
        except urllib.error.HTTPError as e:
            up = False
            say({401: "The key does not match the website's.", 404: "The website has no ASK_WORKER_KEY set yet."}.get(e.code, "The website answered %d." % e.code), "Trying again in", wait, "seconds.")
            time.sleep(wait); wait = min(wait * 2, 60)
        except Exception as e:
            up = False
            say("No connection:", type(e).__name__ + ".", "Trying again in", wait, "seconds.")
            time.sleep(wait); wait = min(wait * 2, 60)


if __name__ == "__main__":
    main()
