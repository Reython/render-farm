import json
import os
import re
import sys
import time
import urllib.request
import urllib.error

BASE = "https://api.niceai.rest/v1"
KEY = os.environ.get("NICEAI_KEY", "")
HERE = os.path.dirname(os.path.abspath(__file__))
OUT = os.path.join(HERE, "out")
os.makedirs(OUT, exist_ok=True)


def req(method, path, body=None, timeout=120):
    r = urllib.request.Request(BASE + path, method=method)
    r.add_header("Authorization", "Bearer " + KEY)
    r.add_header("Content-Type", "application/json")
    # Cloudflare rejects the default Python-urllib UA (403 error 1010 class);
    # present as the standard OpenAI Python client instead.
    r.add_header("User-Agent", "OpenAI/Python 1.55.0")
    data = json.dumps(body).encode() if body is not None else None
    with urllib.request.urlopen(r, data=data, timeout=timeout) as resp:
        return json.loads(resp.read().decode())


def glm_score(mid):
    m = mid.lower()
    if "glm" not in m:
        return None
    nums = [float(x) for x in re.findall(r"\d+(?:\.\d+)?", m)]
    ver = nums[0] if nums else 0.0
    sub = nums[1] if len(nums) > 1 else 0.0
    penalty = 0
    for bad in ("flash", "air", "lite", "nano", "mini"):
        if bad in m:
            penalty += 1
    return (ver, sub, -penalty)


def main():
    if not KEY:
        print("NICEAI_KEY env missing", flush=True)
        sys.exit(2)

    models = req("GET", "/models", timeout=60)
    with open(os.path.join(OUT, "models.json"), "w") as f:
        json.dump(models, f, indent=1)
    ids = [d.get("id", "") for d in models.get("data", [])]
    glms = [(glm_score(i), i) for i in ids if glm_score(i) is not None]
    glms.sort(reverse=True)
    print("ALL MODELS:", len(ids), flush=True)
    print("GLM CANDIDATES:", [g[1] for g in glms], flush=True)
    # Rey pinned the exact model on 2026-12-03: glm-5.4.
    forced = os.environ.get("GLM_MODEL", "glm-5.4")
    if forced in ids:
        model = forced
    elif glms:
        model = glms[0][1]
    else:
        print("No GLM model found", flush=True)
        sys.exit(3)
    print("CHOSEN MODEL:", model, flush=True)

    with open(os.path.join(HERE, "prompt.md")) as f:
        prompt = f.read()
    print("PROMPT CHARS:", len(prompt), flush=True)

    base_body = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 60000,
        "stream": False,
    }
    attempts = [
        dict(base_body, thinking={"type": "enabled"}),
        dict(base_body),
    ]
    resp = None
    last_err = None
    for i, body in enumerate(attempts):
        try:
            print(f"CHAT ATTEMPT {i + 1} ...", flush=True)
            t0 = time.time()
            resp = req("POST", "/chat/completions", body=body, timeout=1500)
            print(f"CHAT OK in {time.time() - t0:.0f}s", flush=True)
            break
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}: " + e.read().decode()[:2000]
            print("ATTEMPT FAILED:", last_err, flush=True)
        except Exception as e:  # noqa: BLE001
            last_err = repr(e)
            print("ATTEMPT FAILED:", last_err, flush=True)
    if resp is None:
        print("ALL ATTEMPTS FAILED:", last_err, flush=True)
        sys.exit(4)

    with open(os.path.join(OUT, "raw_response.json"), "w") as f:
        json.dump(resp, f, indent=1)
    msg = resp["choices"][0]["message"]
    content = msg.get("content") or ""
    reasoning = msg.get("reasoning_content") or msg.get("reasoning") or ""
    with open(os.path.join(OUT, "glm_reply.md"), "w") as f:
        f.write(content)
    if reasoning:
        with open(os.path.join(OUT, "reasoning.md"), "w") as f:
            f.write(reasoning)
    print("USAGE:", resp.get("usage"), flush=True)
    print("CONTENT CHARS:", len(content), "REASONING CHARS:", len(reasoning), flush=True)
    print("DONE", flush=True)


if __name__ == "__main__":
    main()
