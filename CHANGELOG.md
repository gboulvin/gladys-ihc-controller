# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and the project
uses [semantic versioning](https://semver.org/).

Describe each change under `## [Unreleased]` as you make it. The Release
workflow moves that section under the version it ships, and the section becomes
the notes of the version's GitHub Release.

## [Unreleased]

## [1.1.1] - 2026-12-24

### Security

- Runtime dependency `ws` updated to 8.23.4 (GHSA-37g9-w4hg-h9qr: memory exhaustion through unbounded automatic pong replies).

## [1.1.0] - 2026-12-02

### Added

- First version of the IHC Controller integration: lights, dimmers, relays, inputs, temperature and humidity sensors of an IHC controller, read and controlled locally over its SOAP web services.
- Scene triggers `input_changed` and `controller_connection`, scene actions `set_output` and `refresh`, and the `ihc_status` dashboard widget.
- Documentation and manifest texts in English, French, German and Spanish.

### Removed

- The template's demonstration devices, weather example, scene entries and widget.

### Changed

- Checked the SDK: `@gladysassistant/integration-sdk` is already at its latest version (0.16.1).

[Unreleased]: https://github.com/gboulvin/gladys-ihc-controller/compare/v1.1.1...HEAD
[1.1.1]: https://github.com/gboulvin/gladys-ihc-controller/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/gboulvin/gladys-ihc-controller/releases/tag/v1.1.0
