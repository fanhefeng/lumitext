# Product — Lumitext
Lumitext is a macOS Tahoe custom-text screensaver; users compose a short message and see it rendered on the same surface used by the saver. The editor is a single-task configuration window, not a second text document app.

- Compose the text, adjust type/size/spacing/color/position, check the live preview, then explicitly activate the saver.
- Preserve existing user text and settings through upgrades. Applying a color preset changes colors only.
- Keep activation separate from editing; clearly report attempted vs confirmed activation, idle time and persistence failure.
- Preview matches the editor window's display aspect; a second display may wrap differently. Do not claim custom lock-screen rendering.
- Shipping gates: core unit and rendering tests, app-model tests, a real native editor build and a safe sample preview; package version and assets checked before advertising the download.

Existing architecture and detailed requirements: [PLAN](../PLAN.md), [project overview](project-overview.md), [developer notes](../CLAUDE.md).
