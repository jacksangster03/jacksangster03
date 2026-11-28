#!/usr/bin/env bash
# Local mirror of .github/workflows/profile.yml: pull public data, regenerate charts and the living
# header, splice the now fragment. Public data only; default gh auth. Run: bash scripts/refresh.sh
set -euo pipefail
cd "$(dirname "$0")/.."
OWNER="${GITHUB_REPOSITORY_OWNER:-jacksangster03}"
gh api "users/${OWNER}/repos?per_page=100&type=owner" --jq '[.[] | select(.fork==false and .private==false)] | map({name, language, pushed_at, description, html_url, private})' > data/github/repos.json
node -e '
const fs=require("fs"),{execFileSync}=require("child_process");const owner=process.env.OWNER||"jacksangster03";
const repos=JSON.parse(fs.readFileSync("data/github/repos.json","utf8"));const langs={};
for(const r of repos){const d=JSON.parse(execFileSync("gh",["api",`repos/${owner}/${r.name}/languages`]));for(const [k,v] of Object.entries(d))langs[k]=(langs[k]||0)+v;}
fs.writeFileSync("data/github/languages.json",JSON.stringify(langs));'
gh api "users/${OWNER}/events/public?per_page=100" --jq '[.[] | {type, repo: .repo.name, created_at}] | group_by(.repo) | map({repo: .[0].repo, n: length, last: (map(.created_at) | max)}) | sort_by(.last) | reverse' > data/github/events.json
gh api graphql -f query="{ user(login:\"${OWNER}\"){ contributionsCollection { contributionCalendar { totalContributions weeks { contributionDays { date contributionCount } } } } } }" > data/github/contrib.json
node scripts/gen/charts.mjs
node scripts/gen/header-living.mjs
if [ -f README.md ] && grep -q "now:start" README.md; then node -e '
const fs=require("fs");let md=fs.readFileSync("README.md","utf8");const now=fs.readFileSync("assets/now.md","utf8").trim();
md=md.replace(/<!-- now:start -->[\s\S]*?<!-- now:end -->/, `<!-- now:start -->\n${now}\n<!-- now:end -->`);fs.writeFileSync("README.md",md);'; fi
python3 - <<'PY'
import json
for f in ["repos","languages","events","contrib"]:
    d=json.load(open(f"data/github/{f}.json")); s=json.dumps(d)
    assert '"private": true' not in s, f
print("refresh ok; no private repositories in data/")
PY
