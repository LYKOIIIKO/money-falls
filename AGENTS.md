## Repository layout

- [`.agents/skills/`](.agents/skills/) contains the shared agent skills. Read the relevant `SKILL.md` before applying a skill.
- [`docs/agents/`](docs/agents/) contains project guidance on issue tracking, triage labels, and domain documentation.

## Language

Write agent-facing files in English. Write the project's `GLOSSARY.md` in Russian.

## Implementation

File agreed change requests as GitHub issues. Implement only on a separate, explicit request with the issue number.

Before implementing a GitHub issue, read the [implementation workflow](docs/agents/implementation.md).

Before writing or changing code, read and apply the [code standards](code-standarts.md).

Before creating or reviewing game visuals, open the images and read the requirements in the [approved concept art guide](docs/concept-art/README.md).

When you receive a task from another chat, read the [task handoff guide](docs/agents/handoff.md).

## Pull requests

When the repository owner asks you to implement a GitHub issue or specification, that request also authorizes you to push the implementation branch to `LYKOIIIKO/money-falls` and open or update its pull request after completing the implementation and required checks. Proceed without asking the owner for separate confirmation.

Only the repository owner may merge pull requests. Follow the [pull request rules](docs/agents/pull-requests.md).

## Agent skills

### Issue tracker

Use GitHub Issues for project tasks. See the [issue tracker guide](docs/agents/issue-tracker.md) for commands.

### Triage labels

When triaging issues, use the [triage label mapping](docs/agents/triage-labels.md).

### Domain docs

When exploring the project, use the glossary layout in the [domain documentation guide](docs/agents/domain.md).
