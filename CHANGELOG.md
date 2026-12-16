# Changelog

All notable changes to this integration are documented in this file. The format
follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/), and versions
follow [Semantic Versioning](https://semver.org/). This file is generated at
each release from the Conventional Commits: do not edit it by hand.

## [1.3.3] - 2026-12-16

### Fixed

- read the new SNCF API format (train numbers, station search, UIC codes) ([24fbf09](https://github.com/William-De71/gladys-sncf/commit/24fbf09925d9acb43807775b3be4f52377172fa0))

## [1.3.2] - 2026-12-11

### Fixed

- make the manifest inside the image readable by Gladys ([c1b29f0](https://github.com/William-De71/gladys-sncf/commit/c1b29f0cdf6d598ff8c308b1c4b2cafcd983ab1d))

## [1.3.1] - 2026-11-20

### Fixed

- follow the SNCF station renumbering of 24 November 2026 ([7d5aabe](https://github.com/William-De71/gladys-sncf/commit/7d5aabe41ba16672f0a9e43e72aa108adf30e3f8))

## [1.3.0] - 2026-10-25

### Added

- require Gladys 5.3 and declare catalog keywords and countries ([e6b5084](https://github.com/William-De71/gladys-sncf/commit/e6b508406253761c4562781b217ede812d4ab021))

## [1.2.0] - 2026-10-25

### Added

- list the integration under the new Transport shelf of the catalog ([d0938e6](https://github.com/William-De71/gladys-sncf/commit/d0938e69a2aadc15be196541f19700cebd0798fd))

## [1.1.1] - 2026-10-24

### Security

- build the image on Node.js 24.22.1 or later ([1d2314f](https://github.com/William-De71/gladys-sncf/commit/1d2314fbb92091bb09e73182a36fabefbe1a1ea6))

## [1.1.0] - 2026-10-13

### Added

- **i18n:** German and Spanish, and a setting for the language of device names and scene texts ([dcec87a](https://github.com/William-De71/gladys-sncf/commit/dcec87afa31961e8f5305056a4dc69e67e4785c4))
- **transports:** show on each trip whether the SNCF API answers, and when the quota pauses it ([e886e59](https://github.com/William-De71/gladys-sncf/commit/e886e59d03d6e9c96eac8b8603494517bfe6d1fe))

### Fixed

- **widgets:** refresh the SNCF widgets as soon as a trip device is added ([ca27839](https://github.com/William-De71/gladys-sncf/commit/ca27839cde085077b5fade30bef3013559bca313))

## 1.0.0 (2026-10-11)

### Features

* SNCF trains in real time: trip devices, delay and cancellation scenes, dashboard widgets ([40932a1](https://github.com/William-De71/gladys-sncf/commit/40932a1343f12545a4cee809827f0c748c7f81a1))

[1.3.3]: https://github.com/William-De71/gladys-sncf/compare/v1.3.2...v1.3.3
[1.3.2]: https://github.com/William-De71/gladys-sncf/compare/v1.3.1...v1.3.2
[1.3.1]: https://github.com/William-De71/gladys-sncf/compare/v1.3.0...v1.3.1
[1.3.0]: https://github.com/William-De71/gladys-sncf/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/William-De71/gladys-sncf/compare/v1.1.1...v1.2.0
[1.1.1]: https://github.com/William-De71/gladys-sncf/compare/v1.1.0...v1.1.1
[1.1.0]: https://github.com/William-De71/gladys-sncf/compare/v1.0.0...v1.1.0
