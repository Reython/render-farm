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


def headers():
    return {
        "Authorization": "Bearer " + KEY,
        "Content-Type": "application/json",
        # Cloudflare rejects the default Python-urllib UA (403 error 1010 class);
        # present as the standard OpenAI Python client instead.
        "User-Agent": "OpenAI/Python 1.55.0",
    }


def get_models():
    r = urllib.request.Request(BASE + "/models", method="GET")
    for k, v in headers().items():
        r.add_header(k, v)
    with urllib.request.urlopen(r, timeout=60) as resp:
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


def chat_stream(model, prompt, extra, out_name):
    """Streamed chat completion. Returns (content, reasoning, usage).
    Writes partial output to out/ as it arrives so a mid-stream failure
    still leaves usable material for the artifact upload."""
    body = {
        "model": model,
        "messages": [{"role": "user", "content": prompt}],
        "max_tokens": 60000,
        "stream": True,
    }
    body.update(extra)
    r = urllib.request.Request(BASE + "/chat/completions", method="POST")
    for k, v in headers().items():
        r.add_header(k, v)
    data = json.dumps(body).encode()
    content_parts = []
    reasoning_parts = []
    usage = None
    partial_path = os.path.join(OUT, out_name + ".partial.md")
    with urllib.request.urlopen(r, data=data, timeout=1800) as resp:
        for raw in resp:
            line = raw.decode("utf-8", "replace").strip()
            if not line.startswith("data:"):
                continue
            payload = line[5:].strip()
            if payload == "[DONE]":
                break
            try:
                obj = json.loads(payload)
            except json.JSONDecodeError:
                continue
            if obj.get("usage"):
                usage = obj["usage"]
            choices = obj.get("choices") or []
            if not choices:
                continue
            delta = choices[0].get("delta") or {}
            c = delta.get("content")
            if c:
                content_parts.append(c)
            rc = delta.get("reasoning_content") or delta.get("reasoning")
            if rc:
                reasoning_parts.append(rc)
            if len(content_parts) % 50 == 0 and content_parts:
                with open(partial_path, "w") as f:
                    f.write("".join(content_parts))
    return "".join(content_parts), "".join(reasoning_parts), usage


def main():
    if not KEY:
        print("NICEAI_KEY env missing", flush=True)
        sys.exit(2)

    # Per-run job config (pushed via the connector): which prompt file to
    # send and what to name the reply. Defaults = the original combined job.
    job = {}
    job_path = os.path.join(HERE, "job.json")
    if os.path.exists(job_path):
        with open(job_path) as f:
            job = json.load(f)
    prompt_file = job.get("prompt_file", "prompt.md")
    out_name = job.get("out_name", "glm_reply")
    print("JOB:", job, flush=True)

    models = get_models()
    with open(os.path.join(OUT, "models.json"), "w") as f:
        json.dump(models, f, indent=1)
    ids = [d.get("id", "") for d in models.get("data", [])]
    glms = [(glm_score(i), i) for i in ids if glm_score(i) is not None]
    glms.sort(reverse=True)
    print("ALL MODELS:", len(ids), flush=True)
    print("GLM CANDIDATES:", [g[1] for g in glms], flush=True)
    # Rey pinned the exact model on 2026-12-03: glm-5.4 (job.json may override).
    forced = job.get("model") or os.environ.get("GLM_MODEL", "glm-5.4")
    if forced in ids:
        model = forced
    elif glms:
        model = glms[0][1]
    else:
        print("No GLM model found", flush=True)
        sys.exit(3)
    print("CHOSEN MODEL:", model, flush=True)

    with open(os.path.join(HERE, prompt_file)) as f:
        prompt = f.read()
    print("PROMPT CHARS:", len(prompt), flush=True)

    # Non-streamed calls died with HTTP 524 (Cloudflare proxy timeout while
    # the model thinks silently). Streaming keeps bytes flowing.
    attempts = [
        {"thinking": {"type": "enabled"}},
        {},
    ]
    content = reasoning = None
    usage = None
    last_err = None
    for i, extra in enumerate(attempts):
        try:
            print(f"CHAT ATTEMPT {i + 1} (stream) ...", flush=True)
            t0 = time.time()
            content, reasoning, usage = chat_stream(model, prompt, extra, out_name)
            print(f"CHAT OK in {time.time() - t0:.0f}s", flush=True)
            break
        except urllib.error.HTTPError as e:
            last_err = f"HTTP {e.code}: " + e.read().decode()[:2000]
            print("ATTEMPT FAILED:", last_err, flush=True)
        except Exception as e:  # noqa: BLE001
            last_err = repr(e)
            print("ATTEMPT FAILED:", last_err, flush=True)
    if content is None:
        print("ALL ATTEMPTS FAILED:", last_err, flush=True)
        sys.exit(4)

    with open(os.path.join(OUT, out_name + ".md"), "w") as f:
        f.write(content)
    if reasoning:
        with open(os.path.join(OUT, "reasoning.md"), "w") as f:
            f.write(reasoning)
    print("USAGE:", usage, flush=True)
    print("CONTENT CHARS:", len(content), "REASONING CHARS:", len(reasoning or ""), flush=True)
    print("DONE", flush=True)


if __name__ == "__main__":
    main()
