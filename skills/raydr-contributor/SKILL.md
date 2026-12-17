---
name: raydr-contributor
description: Help a contributor find, pick up and finish a task on Raydr, the accelerator for open-source projects working toward the Digital Public Goods Standard. Use when someone wants to contribute to a Raydr project, find an open task that fits their skills, understand a task, or get their work credited. Needs the Raydr MCP server; a token with the `read` scope unlocks the personal tools.
---

# Raydr contributor

Raydr tasks are small, specific jobs on open-source projects. Each task closes a real gap against the Digital Public
Goods (DPG) Standard, and merged work is credited to the contributor as a verified contribution.

## Tools

From the Raydr MCP server (setup: `/ai-tools` on the Raydr site):

- `search_open_tasks`, `get_task`, `get_project`: public, no token needed.
- `my_recommended_tasks`, `my_assignments`: need a token with `read`.

If those two aren't available, the user hasn't connected a token. You can still search, but say that a token gives
better matches and lets you track their work.

## 1. Find a task that fits

1. Ask what they're good at and how much time they have, unless you already know.
2. Call `my_recommended_tasks`. Without a token, call `search_open_tasks` filtered by `skill` (a slug such as
   `typescript` or `docs`), `sdg` (1-17) or `project`.
3. Offer two or three tasks at most. For each, give the project, what the task asks, its priority and size, and why it
   fits. Don't paste the raw JSON.

## 2. Explain the task

Call `get_task` and `get_project`. Say in plain words:

- what the project does and who it serves
- what the task asks for, and what "done" looks like
- which DPG indicator it helps with (the task's linked checks), and why that matters to the project

## 3. Ask for it, in Raydr

Contributors don't take tasks directly: they ask, and a maintainer approves. The MCP server can't send that request.
Give the user the task's page, `https://<raydr site>/tasks/<task id>`, and tell them to press the request button
there, with a short note on how they'd approach it. Then use `my_assignments` to see whether they've been approved.

Never start the work as if it were assigned before a maintainer approves it.

## 4. Do the work

Once approved, help in the project's repository as you normally would: read the code, make a branch, keep the change
to what the task asks, and follow the repo's contributing guide.

**For the PR to be credited**, its description must contain one of these:

- `pipeline-task:<task id>`, for example `pipeline-task:01a28463-f5ab-772c-bd29-f719c8a33767`
- `Closes #<issue>`, if the task was published as a GitHub issue (`get_task` shows the issue number)

Add the line yourself when you draft the PR description, and tell the user why it's there.

## 5. Hand it in

When the PR is merged, Raydr links it to the task automatically. The user then submits the task in Raydr from the task
page. For non-code work (docs hosted elsewhere, designs, translations) they submit a link instead. A maintainer reviews
the work, and when they accept it the contribution shows up as verified on the user's profile.

## Don't

- Claim a task is assigned, accepted or verified unless `my_assignments` says so.
- Promise money or rewards. Some tasks have them, set by the project. Point to the task page.
- Describe a project as a certified digital public good. Raydr readiness is an estimate, not certification.
