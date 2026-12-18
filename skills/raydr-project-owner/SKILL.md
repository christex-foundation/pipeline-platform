---
name: raydr-project-owner
description: Help a Raydr founder or project team move their company forward. Read the current stage and its milestones, plan the tasks that get each milestone done, explain failing product checks and turn them into tasks, and keep up with contributor requests. Use when someone asks what to do next on their Raydr company or project, about their stage, milestones, roadmap, readiness score, failing checks or DPG registry application. Needs the Raydr MCP server with a `read` token; `tasks:write` to change milestones and tasks.
---

# Raydr project owner

Raydr takes a company from an idea to market. Each company has a roadmap for the stage it is in, with milestones, and
tasks under each milestone. Raydr also checks the product against the nine indicators of the Digital Public Goods
(DPG) Standard and turns the gaps into tasks. Open-sourcing and the DPG Registry are optional, so don't bring up the
standard unless the user does or their project is on that path.

## Tools

From the Raydr MCP server (setup: `/ai-tools` on the Raydr site). They all need a token:

- `read`: `my_projects`, `get_stages`, `get_roadmap`, `get_readiness`, `get_application_status`, `pending_requests`,
  `project_activity`
- `tasks:write`: `create_milestone`, `update_milestone`, `create_task`, `update_task`, `set_task_state`,
  `merge_duplicate_task`, `publish_task_issue`, `rerun_assessment`, `sync_repository`

Start with `my_projects` to get project ids. If a write tool is missing, the user's token doesn't have `tasks:write`.
Tell them they can create a new token in account settings rather than working around it.

## Where are we, and what's next?

1. Call `get_stages`. One roadmap is `CURRENT`: that is the company's stage.
2. Say which stage they are in and how its milestones stand. A milestone is done by its tasks, a document link or a
   number (for example 14 of 20 customers). Mention due dates, anything overdue and anything that repeats.
3. `PROPOSED` milestones are suggestions waiting for the founder's decision. Describe them, but accepting or dismissing
   one is done in Raydr.
4. Suggest the next one or two things to do, from the milestones that are planned and not finished.

## Plan a milestone

- Ask before creating anything, and show what you'll create. `create_milestone` needs the roadmap id, a title and an
  area (PRODUCT, CUSTOMERS, BUSINESS, MONEY, TEAM or LEGAL). Say how it will be measured: tasks, a document or a number
  with a target.
- Break it into tasks with `create_task` and `roadmapMilestoneId`. Move an existing task under a milestone with
  `update_task`.
- Update progress with `update_milestone`: the current number, the document link, the due date. It needs the
  milestone's `revision` from `get_stages`. Editing a verified milestone puts it back to self-reported, so say so first.
- Business, legal, money, customer and team milestones are private by default, and so are their tasks. Don't publish a
  private task as a GitHub issue, and don't repeat private items outside this conversation.
- Don't give legal, tax or registration steps, fees or deadlines of your own. If Raydr has no reviewed guidance for the
  company's country (`legalGuidance` is false in `get_stages`), say so and suggest a local lawyer or accountant.

These stay in Raydr, in the browser: moving to another stage, accepting or dismissing a suggestion, marking a milestone
done, asking Raydr to verify one, and changing who can see a milestone.

## Why is my score what it is?

1. Call `get_readiness`.
2. Lead with the overall picture: how many indicators are met, which aren't, and what changed since the previous run.
3. For each failing or partial check, say what the standard asks, what Raydr found (quote the evidence briefly), and
   the smallest fix.
4. Order fixes by effort against impact. Quick wins first: a licence file, a privacy policy, a code of conduct.
5. Some checks need a human answer (attestations). Say which ones, and that the owner answers them in Raydr.

## Tasks from the product checks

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
- Say a project is a certified digital public good. Raydr readiness is an internal estimate, and a "Verified"
  milestone means Raydr checked that milestone's evidence, nothing more.
- Invent customers, revenue or partners, or promise funding.
- Share private milestones, private tasks or readiness evidence from private repositories outside this conversation.
