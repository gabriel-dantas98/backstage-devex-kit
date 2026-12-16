---
'@devex-kit/backstage-plugin-theme-customizer': minor
'@devex-kit/backstage-plugin-ui-kit': minor
'@devex-kit/backstage-plugin-ui-kit-common': minor
'@devex-kit/backstage-plugin-ui-kit-backend': minor
'@devex-kit/backstage-plugin-ui-kit-react': patch
'@devex-kit/backstage-plugin-platform-bots-backend': patch
---

Add opt-in, read-only service panels for Kubernetes, Argo CD, GitHub, Prometheus, Loki and OpenTelemetry traces in Tempo. The new backend uses Backstage user authentication and per-service access lists.

Replace the dev app's default navigation, home, catalog and entity overview using opt-in Backstage extensions. Theme Customizer no longer redirects the host root. Add a local component scaffold at /create.
