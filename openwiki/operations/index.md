# Files

- [CI / Quality Pipeline](ci.md) - Forgejo Actions quality workflow for nian.id — path-filtered change detection, lint/typecheck/test/build gates, DIND ephemeral-stack E2E, a production observability smoke, and a final quality gate.
- [Deployment](deployment.md) - Docker Compose-based deployment for dev and production — Caddy, RustFS, migrations, and ops profiles; Umami analytics is hosted externally and only its tracker scripts are injected by the app.
- [Scripts](scripts.md) - Maintenance scripts for ephemeris sync and database backup — key operational automation.
