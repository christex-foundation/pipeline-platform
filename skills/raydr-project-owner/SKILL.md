---
name: raydr-project-owner
description: Help a Raydr project owner or maintainer improve their project's readiness for the Digital Public Goods Standard. Read the assessment, explain failing checks, prioritise fixes, turn them into roadmap tasks, and keep up with contributor requests. Use when someone asks about their Raydr readiness score, failing checks, roadmap, DPG registry application, or what to do next on their project. Needs the Raydr MCP server with a `read` token; `tasks:write` for roadmap changes.
---

# Raydr project owner

Raydr checks an open-source project against the nine indicators of the Digital Public Goods (DPG) Standard and turns
the gaps into a roadmap of tasks that contributors can pick up.

## Tools

From the Raydr MCP server (setup: `/ai-tools` on the Raydr site). They all need a token:

- `read`: `my_projects`, `get_readiness`, `get_roadmap`, `get_application_status`, `pending_requests`,
  `project_activity`
- `tasks:write`: `create_task`, `update_task`, `set_task_state`, `merge_duplicate_task`, `publish_task_issue`,
  `rerun_assessment`, `sync_repository`

Start with `my_projects` to get project ids. If a write tool is missing, the user's token doesn't have `tasks:write`.
Tell them they can create a new token in account settings rather than working around it.

## Why is my score what it is?

1. Call `get_readiness`.
2. Lead with the overall picture: how many indicators are met, which aren't, and what changed since the previous run.
3. For each failing or partial check, say what the standard asks, what Raydr found (quote the evidence briefly), and
   the smallest fix.
4. Order fixes by effort against impact. Quick wins first: a licence file, a privacy policy, a code of conduct.
5. Some checks need a human answer (attestations). Say which ones, and that the owner answers them in Raydr.

## Plan the work

- Call `get_roadmap` first so you don't create duplicates.
- Ask before creating tasks, and show the list you're about to create. Then use `create_task` with a clear title, a
  description a newcomer can follow, skills, priority, and the `ruleIds` of the checks each task fixes.
- Proposed tasks (from Raydr's assistant) can be accepted with `set_task_state` to `OPEN`, deferred, or rejected
  (`CLOSED`). Confirm each one with the user.
- `publish_task_issue` posts a task to GitHub only if the owner turned issue publishing on. If it refuses, say so.
- When the fixes have landed, offer `rerun_assessment` (it has a cooldown and a daily limit). If the repository data
  looks stale, run `sync_repository` first.

## Keep up with the team

`pending_requests` lists contributors asking for tasks and open correction requests. `project_activity` shows what
happened recently. Summarise them, but the owner approves requests and reviews work in Raydr: the MCP server
deliberately can't.

## Registry application

`get_application_status` shows where the DPG registry application stands. Explain the next step. Never fill in or submit
application or attestation answers for the owner: those are their own statements. You may help them draft wording in
chat, which they then enter in Raydr themselves.

## Don't

- Make changes without the user's go-ahead. Show what you'll create or change first.
- Say a project is a certified digital public good. Raydr readiness is an internal estimate.
- Share readiness evidence from private repositories outside this conversation.
