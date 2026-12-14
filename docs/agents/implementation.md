# Implementation workflow

Follow this workflow for both `implement` and `implement-spec`. It takes precedence where a skill gives different instructions about when to start, commit, review, open a pull request, or close issues.

## Agree and file the task

1. File each agreed change in [GitHub Issues](issue-tracker.md). Approval of the change authorizes filing it.
2. For changes that need a specification, use [to-spec](../../.agents/skills/to-spec/SKILL.md) to publish the specification in Russian, including its headings. Use [to-tickets](../../.agents/skills/to-tickets/SKILL.md) to publish agreed implementation tickets with dependency links.
3. Once the issue exists, send its number to the owner. Wait for a separate request to implement that issue before starting any implementation.

## Start

1. Start implementation only when the repository owner explicitly asks you to implement a GitHub issue and supplies its number.
2. Read the issue and its linked requirements.
3. Create a separate branch from the repository's default branch. Use `main` as the project default until the repository has a configured default branch. For `implement-spec`, use the new branch as the integration branch for the specification.
4. Include the relevant GitHub issue number in every commit.
5. Ask the owner if the work requires a material decision outside the agreed scope.

## Review and open a pull request

1. Commit the implementation before reviewing it. Use [code-review](../../.agents/skills/code-review/SKILL.md) to review the committed changes against the default branch.
2. Fix and commit confirmed findings. Repeat the review for the affected areas.
3. Use the local [`pr` skill](../../.agents/skills/pr/SKILL.md) to describe the changes, verification evidence, merge risk, and review findings. See the [upstream `pr` skill](https://github.com/mattpocock/skills/blob/5beb35b040e3de97e54fa9e386d7e42d15c295c2/skills/engineering/pr/SKILL.md) for the original.
   Write every pull request title, description, and template heading in Russian. Check the language before opening a pull request, including a draft.
4. Open one pull request per ticket for `implement`. For `implement-spec`, reuse its draft if one exists and use one pull request for the entire specification. Leave the issues open until the owner merges the pull request.
5. Hand the pull request off to the owner for merging. Follow the [pull request rules](pull-requests.md).

## After the owner merges

1. Confirm in GitHub that the pull request was merged.
2. Close the completed tickets in the tracker. Follow the [issue tracker instructions](issue-tracker.md).
3. Remove the branches and worktrees created for this implementation. Preserve any unrelated changes before cleanup.
