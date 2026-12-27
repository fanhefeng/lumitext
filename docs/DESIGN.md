# Design — Native editor
- Use the system NavigationSplitView sidebar/window chrome (native Tahoe Liquid Glass), not a custom material recreation. Editing controls use grouped native Form rows.
- A quiet, solid editing/preview layout. System semantic text/accent, neutral matte preview surround; no gradient frame, hue glow, decorative cards or custom glass warnings. Preserve the user's actual saver colors.
- Typography/spacing and alignment tokens live in Theme.swift; native control styles, no global style changes. Keep the text, typography, colors and position groups in task order.
- Six named preset tiles, arranged in two rows with matching labels, selection check and accent outline. Selection must not change content or typography.
- Keep preview rendering at the exact editor-window display aspect. The main preview is the shared Core text renderer, not a screenshot or a mockup.
- Separate activation and idle configuration with a clear status, and reflow controls at narrow detail widths without abandoning native keyboard and VoiceOver support.
- State warnings are readable neutral surfaces with a semantic icon. Respect reduced motion and system appearance; use clear text for status rather than color alone.
- Verify with real native English/Chinese, narrow/wide and light/dark windows as available. Screen Saver registration, active system setting and live preview are distinct acceptance checks.
