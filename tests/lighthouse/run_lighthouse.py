"""Run Lighthouse audits against a running Gathr frontend and summarise the results.

Usage (from the repo root, with the production build running: `cd frontend && npm run build && npx next start -p 3000`):

    python tests/lighthouse/run_lighthouse.py                 # default base URL http://localhost:3000
    python tests/lighthouse/run_lighthouse.py --base https://staging.example.com

Audits the public pages on mobile (Lighthouse default: Moto G Power, slow 4G throttling) and desktop.
Pages behind Clerk sign-in are not audited, since headless Lighthouse has no session.
Writes full JSON reports to tests/lighthouse/reports/ (git-ignored) and a summary to tests/lighthouse/results.json.
"""

import argparse
import json
import shutil
import subprocess
import sys
from datetime import datetime, timezone
from pathlib import Path

HERE = Path(__file__).resolve().parent
REPORTS = HERE / "reports"
PAGES = {
    "home": "/",
    "about": "/about",
    "sign-in": "/sign-in",
    "sign-up": "/sign-up",
    "admin-login": "/admin/login",
}
CATEGORIES = ["performance", "accessibility", "best-practices", "seo"]
METRICS = {
    "first-contentful-paint": "FCP",
    "largest-contentful-paint": "LCP",
    "total-blocking-time": "TBT",
    "cumulative-layout-shift": "CLS",
    "speed-index": "SI",
}


def run_one(base: str, name: str, path: str, form: str) -> dict:
    out = REPORTS / f"{name}-{form}.json"
    npx = shutil.which("npx") or "npx"
    cmd = [
        npx, "--yes", "lighthouse@13", base.rstrip("/") + path,
        "--output=json", f"--output-path={out}",
        f"--only-categories={','.join(CATEGORIES)}",
        "--chrome-flags=--headless=new --no-sandbox",
        "--quiet",
    ]
    if form == "desktop":
        cmd.append("--preset=desktop")
    # Lighthouse can exit non-zero on Windows when it fails to delete its temp profile; the report is still written.
    subprocess.run(cmd, check=False, capture_output=True, text=True)
    if not out.exists():
        raise RuntimeError(f"Lighthouse produced no report for {path} ({form})")
    lhr = json.loads(out.read_text(encoding="utf-8"))
    return {
        "page": name,
        "path": path,
        "form_factor": form,
        "scores": {c: round((lhr["categories"][c]["score"] or 0) * 100) for c in CATEGORIES},
        "metrics": {label: lhr["audits"][key]["displayValue"] for key, label in METRICS.items()},
    }


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__.splitlines()[0])
    ap.add_argument("--base", default="http://localhost:3000")
    args = ap.parse_args()
    REPORTS.mkdir(parents=True, exist_ok=True)

    results = []
    for form in ("mobile", "desktop"):
        for name, path in PAGES.items():
            r = run_one(args.base, name, path, form)
            results.append(r)
            s = r["scores"]
            print(f"{form:7} {path:13} perf {s['performance']:3}  a11y {s['accessibility']:3}  "
                  f"bp {s['best-practices']:3}  seo {s['seo']:3}  LCP {r['metrics']['LCP']}  CLS {r['metrics']['CLS']}")

    summary = {
        "generated_at": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "base_url": args.base,
        "lighthouse": "13.x",
        "results": results,
    }
    (HERE / "results.json").write_text(json.dumps(summary, indent=2), encoding="utf-8")
    print(f"\nSummary written to {HERE / 'results.json'}")
    return 0


if __name__ == "__main__":
    sys.exit(main())
