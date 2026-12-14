# Code standards

## Configuration and constants

- Put tunable values in named configuration variables. Change a setting in its configuration file and read it from the code that uses it.
- Use named constants for numeric values that encode game rules, UI dimensions, or server limits. Include the unit in the name where relevant, such as `jumpHeightPx` or `roundDurationMs`.
- Keep one definition per setting or rule. Derive related values from that definition. For example, derive the launch parameters from the configured jump height.
- Keep each group of settings in a separate file owned by the relevant module. Group movement and jump settings, round timing and waves, banknote properties, and audio defaults by responsibility.

## Architecture

- Use Feature-Sliced Design (FSD) for the browser application. Create the layers the application needs. Import other slices through their public APIs and follow the FSD layer dependency rules. [FSD layers](https://feature-sliced.design/docs/reference/layers) · [FSD public API](https://feature-sliced.design/docs/reference/public-api)
- Split code into small modules and functions with one responsibility each. Keep Phaser scenes focused on coordination. Give input, movement, spawning, scoring, and audio their own modules when implemented.
- On the server, give HTTP handling, guest profile and record logic, and SQLite persistence separate responsibilities and modules.

## File length

- Keep each handwritten source and test file at **250 lines or fewer**. Count blank lines and comments.
- If a file exceeds 250 lines, split it along responsibility boundaries. Check all affected files against the same limit.
