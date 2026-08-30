# AtlasVault Release Guide

## Version Numbering

AtlasVault follows [Semantic Versioning](https://semver.org/):

- **Major** (X.0.0): Breaking changes
- **Minor** (0.X.0): New features, backwards compatible
- **Patch** (0.0.X): Bug fixes, backwards compatible

Current version: `0.1.0` (initial development release)

## Release Process

### Pre-Release Checklist

- [ ] All tests passing (`npm test && cd src-tauri && cargo test`)
- [ ] No compiler warnings
- [ ] Documentation updated
- [ ] CHANGELOG updated
- [ ] Version bumped in:
  - `package.json`
  - `src-tauri/Cargo.toml`
  - `src-tauri/tauri.conf.json`

### Build for Release

#### macOS

```bash
npm run tauri build
# Output: src-tauri/target/release/bundle/macos/AtlasVault.app
# DMG: src-tauri/target/release/bundle/dmg/AtlasVault_0.1.0_aarch64.dmg
```

#### Windows

```bash
npm run tauri build
# Output: src-tauri/target/release/bundle/msi/AtlasVault_0.1.0_x64.msi
# NSIS: src-tauri/target/release/bundle/nsis/AtlasVault_0.1.0_x64.exe
```

#### Linux

```bash
npm run tauri build
# DEB: src-tauri/target/release/bundle/deb/atlasvault_0.1.0_am64.deb
# AppImage: src-tauri/target/release/bundle/appimage/atlasvault_0.1.0_amd64.AppImage
```

### Platform Requirements

| Platform | Requirements |
|----------|-------------|
| macOS | Xcode Command Line Tools, Apple Developer ID (for signing) |
| Windows | Visual Studio Build Tools, WebView2, Code signing certificate |
| Linux | webkit2gtk-4.0, libappindicator3, librsvg2 |

## Git Tags

```bash
# Tag release
git tag -a v0.1.0 -m "Release v0.1.0"
git push origin v0.1.0
```

## Release Notes Template

```markdown
# AtlasVault v0.1.0

## What's New

- Feature 1
- Feature 2

## Security

- Security fix 1 (if applicable)

## Bug Fixes

- Fix 1
- Fix 2

## Known Issues

- Issue 1

## Upgrade Notes

- None (initial release)

## Checksums

```
sha256: ...
```
```

## Code Signing

### macOS

```bash
# Sign the app
codesign --deep --force --verify --verbose --sign "Developer ID Application: ..." AtlasVault.app

# Notarize
xcrun notarytool submit AtlasVault.dmg --apple-id ... --team-id ... --wait
```

### Windows

Use `signtool.exe` with a valid code signing certificate.

## Distribution

### Official Channels

- GitHub Releases
- Website (when available)

### Verification

Users should verify downloads using:
- SHA-256 checksums
- Code signature verification
- GPG signatures (when available)

## Post-Release

- [ ] Monitor GitHub issues
- [ ] Respond to bug reports
- [ ] Plan next release
- [ ] Update roadmap

## Hotfix Process

1. Create hotfix branch: `git checkout -b hotfix/v0.1.1`
2. Fix the issue
3. Bump patch version
4. Test thoroughly
5. Merge to main
6. Tag: `v0.1.1`
7. Build and release
