// What outside contributors hold, checked rather than remembered (#1078).
//
//   node scripts/claims.mjs 751 881 916
//       before an issue is taken (assigned to boostctrl, put in a milestone,
//       handed to an agent): which of these issues someone outside the
//       project holds, by being assigned to it or by an open pull request
//       of theirs that closes it. GitHub assigns only someone who opened the
//       issue or has commented on it, so a pull request alone often holds
//       one with nobody assigned. Exits 1 when any is held.
//   node scripts/claims.mjs --pulls [<ref>] [<base>]
//       before a push: the open outside pull requests that <ref> (HEAD by
//       default) would make conflict, where <base> (develop as it is on
//       GitHub, by default) doesn't. Exits 1 when any would.
//
// CLAUDE.md (Outside contributors) says what follows from each: a held
// issue is theirs, and a pull request a push makes conflict is brought up
// to date, or its author asked to.
import { execFileSync } from "node:child_process";

const REPO = "repos/boostctrl/ctrlcenter";
const OURS = new Set(["OWNER", "MEMBER", "COLLABORATOR"]);
const KEYWORD = /\b(?:close[sd]?|fix(?:e[sd])?|resolve[sd]?):?\s+#(\d+)/gi;

// The issues a pull request's title and description close, as GitHub
// reads its keywords: each names one.
export function closingRefs(text) {
  return [...new Set([...(text ?? "").matchAll(KEYWORD)].map((m) => Number(m[1])))];
}

// Who holds `issue`: its assignees other than us, and the authors of the
// open outside pull requests that close it.
export function holders(issue, pulls) {
  const out = (issue.assignees ?? []).filter((a) => a !== "boostctrl").map((a) => ({ who: a, by: "assigned" }));
  for (const p of pulls) if (p.closes.includes(issue.number)) out.push({ who: p.author, by: `#${p.number}` });
  return out;
}

const gh = (path) => JSON.parse(execFileSync("gh", ["api", path], { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 }));
const git = (...args) => execFileSync("git", args, { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });

// The open pull requests from outside the project, page by page.
function outsidePulls() {
  const out = [];
  for (let page = 1; ; page++) {
    const batch = gh(`${REPO}/pulls?state=open&per_page=100&page=${page}`);
    for (const p of batch)
      if (p.user?.type !== "Bot" && !OURS.has(p.author_association))
        out.push({ number: p.number, author: p.user.login, head: p.head.sha, closes: closingRefs(`${p.title}\n${p.body ?? ""}`) });
    if (batch.length < 100) return out;
  }
}

// The files `a` and `b` conflict in when merged, or [] when they merge.
// Every file is merged as GitHub merges it, three ways: a union driver a
// clone may set for CHANGELOG.md, to land its own work, would hide the
// conflicts GitHub reports.
function conflicts(a, b) {
  try {
    git("-c", "merge.union.driver=git merge-file %A %O %B", "merge-tree", "--write-tree", "--name-only", a, b);
    return [];
  } catch (e) {
    const lines = String(e.stdout ?? "").split("\n");
    const end = lines.indexOf("", 1);
    return lines.slice(1, end < 0 ? undefined : end).filter(Boolean);
  }
}

function issuesHeld(numbers) {
  const pulls = outsidePulls();
  let held = 0;
  for (const n of numbers) {
    const issue = gh(`${REPO}/issues/${n}`);
    const who = holders({ number: n, assignees: issue.assignees.map((a) => a.login) }, pulls);
    if (who.length === 0) console.log(`free  #${n} ${issue.title}`);
    else {
      held = 1;
      console.log(`HELD  #${n} ${issue.title}: ${who.map((h) => `${h.who} (${h.by})`).join(", ")}`);
    }
  }
  return held;
}

function pullsConflicting(ref, base) {
  git("fetch", "-q", "origin", "develop");
  let bad = 0;
  for (const p of outsidePulls()) {
    git("fetch", "-q", "origin", `pull/${p.number}/head`);
    const before = new Set(conflicts(base, p.head));
    const now = conflicts(ref, p.head);
    const added = now.filter((f) => !before.has(f));
    if (added.length === 0) continue;
    bad = 1;
    const only = added.every((f) => f === "CHANGELOG.md") ? " (the changelog alone)" : "";
    console.log(`CONFLICT  #${p.number} (${p.author}) would conflict in ${added.join(", ")}${only}`);
  }
  if (!bad) console.log(`ok    no open outside pull request conflicts with ${ref} that doesn't with ${base}`);
  return bad;
}

function main(args) {
  if (args[0] === "--pulls") return pullsConflicting(args[1] ?? "HEAD", args[2] ?? "origin/develop");
  const numbers = args.map((a) => Number(String(a).replace(/^#/, ""))).filter((n) => Number.isInteger(n) && n > 0);
  if (numbers.length === 0) {
    console.error("Usage: claims.mjs <issue>… | --pulls [<ref>]");
    return 2;
  }
  return issuesHeld(numbers);
}

if (import.meta.filename === process.argv[1]) process.exit(main(process.argv.slice(2)));
