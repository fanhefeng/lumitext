//
//  PreviewPane.swift
//  Lumitext
//
//  Live WYSIWYG preview on a quiet, matte surface. Embeds the SAME
//  LumitextTextView the screensaver uses and preserves its exact aspect ratio.
//  The content is the user's text; decorative glow and gradient bezels would
//  take visual attention away from it.
//

import SwiftUI
import LumitextCore

struct PreviewPane: View {
    let config: LumitextConfig

    /// Mirror the aspect ratio of the display the saver will actually run on.
    /// The renderer scales typography by height, so the vertical look is always
    /// faithful — but TEXT WRAPS AT THE CONTAINER'S RIGHT EDGE, so only a
    /// matching aspect ratio makes horizontal fit/wrapping WYSIWYG too (a fixed
    /// 16:10 frame mispredicts wrapping on 16:9 and ultrawide screens).
    @State private var screenAspect: CGFloat = PreviewPane.mainScreenAspect()
    /// The saver runs per-screen at EACH display's own aspect; the preview can
    /// only mirror one. When attached displays disagree, say so instead of
    /// letting the wrap prediction silently over-promise.
    @State private var hasMixedAspects: Bool = PreviewPane.screensDisagreeOnAspect()

    var body: some View {
        VStack(alignment: .leading, spacing: Theme.s2) {
            VStack(alignment: .leading, spacing: Theme.s1) {
                Text("Live preview")
                    .font(.title2.weight(.semibold))
                Text("Changes appear here as you edit.")
                    .font(.callout)
                    .foregroundStyle(.secondary)
            }
            .accessibilityElement(children: .combine)

            // Screen. No .animation(value:) here — preset/position mutations are
            // already wrapped in withAnimation at the source, and diffing the
            // whole config would re-evaluate on every keystroke.
            //
            // The aspect ratio is applied to the RENDER REGION itself, with the
            // bezel as a non-consuming background around it. Insetting a
            // fixed-aspect frame instead would skew the region's aspect —
            // (W-14)/(H-14) ≠ W/H — and text wraps at the region's right edge, so
            // even a ~1.5% skew makes the preview mispredict the saver's wrap points.
            LumitextTextView(config: config)
                .clipShape(RoundedRectangle(cornerRadius: Theme.rScreen, style: .continuous))
                .overlay {
                    // A blank screen explains itself; tint adapts to the backdrop.
                    if config.text.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
                        Label("Your text will appear here", systemImage: "text.cursor")
                            .font(.callout)
                            .foregroundStyle(
                                (config.backgroundColor.isLight ? Color.black : Color.white).opacity(0.75)
                            )
                            .allowsHitTesting(false)
                    }
                }
                .aspectRatio(screenAspect, contentMode: .fit)
                .padding(2)
                .background {
                    RoundedRectangle(cornerRadius: Theme.rScreen + 2, style: .continuous)
                        .fill(Color(nsColor: .controlBackgroundColor))
                        .overlay {
                            RoundedRectangle(cornerRadius: Theme.rScreen + 2, style: .continuous)
                                .strokeBorder(Theme.hairline, lineWidth: 1)
                        }
                }
            // Fill whatever height the right column offers; the aspect-fit screen
            // centers inside, so a taller window means a bigger preview instead
            // of dead space.
            .frame(maxWidth: .infinity, maxHeight: .infinity)
            // Track the actual editor window, not every visible window: the
            // floating system color picker may be on another display.
            .background {
                PreviewWindowReader { screen in
                    if let a = Self.aspect(of: screen) { screenAspect = a }
                    hasMixedAspects = Self.screensDisagreeOnAspect()
                }
            }
            // The preview repeats the editor's text — exposing the whole SwiftUI
            // subtree to VoiceOver duplicates every word in the swipe order.
            .accessibilityElement(children: .ignore)
            .accessibilityLabel(Text("Preview"))

            if hasMixedAspects {
                Label("Preview follows this window’s display; text may wrap differently on other displays",
                      systemImage: "display.2")
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .fixedSize(horizontal: false, vertical: true)
            }
        }
    }

    /// A screen's width:height ratio, or nil for a degenerate (zero-height) frame.
    /// One definition so the params-changed, window-moved, and mixed-aspect paths
    /// can't drift apart (e.g. if this ever has to account for notch insets).
    private static func aspect(of screen: NSScreen) -> CGFloat? {
        screen.frame.height > 0 ? screen.frame.width / screen.frame.height : nil
    }

    /// Aspect of the screen the saver is most likely to run on (the main screen);
    /// falls back to 16:10 (the built-in display ratio) when unavailable.
    private static func mainScreenAspect() -> CGFloat {
        guard let screen = NSScreen.main, let a = aspect(of: screen) else { return 16.0 / 10.0 }
        return a
    }

    /// True when attached displays have meaningfully different aspect ratios
    /// (beyond ~1%), i.e. the single-aspect preview can't be faithful to all.
    private static func screensDisagreeOnAspect() -> Bool {
        let aspects = NSScreen.screens.compactMap(aspect(of:))
        guard let first = aspects.first else { return false }
        return aspects.contains { abs($0 - first) > 0.01 }
    }
}


/// A zero-content AppKit view observes only its own editor window. App state
/// updates happen after SwiftUI's layout pass; a moved/detached window cannot
/// publish a stale screen callback.
private struct PreviewWindowReader: NSViewRepresentable {
    var onScreen: (NSScreen) -> Void

    func makeNSView(context: Context) -> ReaderView {
        let view = ReaderView()
        view.onScreen = onScreen
        return view
    }

    func updateNSView(_ view: ReaderView, context: Context) { view.onScreen = onScreen }

    final class ReaderView: NSView {
        var onScreen: ((NSScreen) -> Void)?

        override func viewDidMoveToWindow() {
            super.viewDidMoveToWindow()
            NotificationCenter.default.removeObserver(self)
            guard let window else { return }
            NotificationCenter.default.addObserver(
                self, selector: #selector(screenChanged(_:)),
                name: NSWindow.didChangeScreenNotification, object: window)
            NotificationCenter.default.addObserver(
                self, selector: #selector(screenChanged(_:)),
                name: NSApplication.didChangeScreenParametersNotification, object: nil)
            reportScreen()
        }

        @objc private func screenChanged(_ notification: Notification) { reportScreen() }

        private func reportScreen() {
            DispatchQueue.main.async { [weak self] in
                guard let self, let screen = self.window?.screen else { return }
                self.onScreen?(screen)
            }
        }

        deinit { NotificationCenter.default.removeObserver(self) }
    }
}
