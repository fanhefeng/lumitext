# Security and release boundaries
The host is the only settings writer. The sandboxed ExtensionKit saver reads the scoped shared config directory. See [ADR-0001](adr/0001-appex-with-app-group-config.md) for the trust checks and production/dev paths. The app must not overwrite unreadable/newer or untrusted configuration; surface persistence failures honestly.

Activation is explicit, from /Applications. Never start/kill the actual ScreenSaverEngine or change the active saver in automated preview validation. Debug snapshot mode runs with a fixed sample and no persistent store, skips registration and launch housekeeping, and is absent from release builds. Test with isolated temporary config, not the user's settings or real saved text.

Release builds use the established ad-hoc workflow with truthful notarization status and asset digest. No Developer ID, Homebrew DMG/cask or Sparkle update claims without implementation and verification. Use system guidance for an unidentified developer and never encourage bypassing tampering/malware warnings. See [RELEASE](../RELEASE.md) for the future Developer ID path.
