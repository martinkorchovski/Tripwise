# Database setup

Local H2 uses a file in tripwise-backend/target-data. Use it for a quick demonstration. Tests use separate in-memory H2 databases. Persistent PostgreSQL is the default outside the local profile.

## Separate development PostgreSQL on Windows

For this verification run, use **only** the following isolated configuration from the development directory. Install Docker Desktop first, start its Linux engine and leave loopback port 55432 available. The command checks dependencies before launching a database.

```powershell
.\start-dev.ps1 -ProfileName postgres -CheckOnly
.\start-dev.ps1 -ProfileName postgres
```

Enter a new dedicated development password of at least 12 characters at the hidden prompt. Store it securely and supply the same value on later runs. The first start creates the Compose project tripwise-isolated-dev with its own pgdata volume. The init script creates a non-superuser role and database both named tripwise_dev. The launcher uses jdbc:postgresql://127.0.0.1:55432/tripwise_dev, the demo migration set and a temporary local JWT key unless JWT_SECRET is supplied. Only the first empty volume runs postgres-dev.sql. Do not run this SQL directly against an existing database. Changing the prompted password will not reset an initialized database. Docker administrators can inspect local container environment variables. Use development-only credentials.

After stopping the app, stop the separate container without deleting its volume.

```powershell
docker.exe stop tripwise-isolated-dev-db-1
```

The new configuration does not reuse the original compose.yaml, its volume, the default port 5432, or any native tripwise database. No database server was available in the verification sandbox. This setup needs a first run on a Docker-enabled host.

## Fresh PostgreSQL

Choose **one** setup. Native example with PostgreSQL command-line tools on PATH, using a new role and database only:

```powershell
createuser -U postgres --pwprompt tripwise
createdb -U postgres -O tripwise tripwise
```

In the same PowerShell session you will use to launch the server, set DB_PASSWORD to the new role password. For Docker choose a new strong password. Generate a signing key without printing it.

```powershell
$env:DB_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'Database password' -AsSecureString)).Password
$bytes = New-Object byte[] 32
$rng = [System.Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
$rng.Dispose()
$env:JWT_SECRET = [Convert]::ToBase64String($bytes)
```

For the Compose alternative only, from the project directory, with Docker Desktop running and port 5432 free:

```powershell
docker compose up -d --wait db
```

Then for either database run `.\start-dev.ps1 -ProfileName demo`. The demo profile includes example data. For a schema without samples use the default profile via `.\mvnw.cmd spring-boot:run` from tripwise-backend. DB_URL defaults to jdbc:postgresql://localhost:5432/tripwise and DB_USER defaults to tripwise. Store JWT_SECRET securely and reuse it to preserve sessions across restarts. Keep the same migration locations after choosing the demo dataset. Compose stores database files in a named volume. Use docker compose stop db to stop it.

## Existing schemas

Never point tests at existing data. Automatic Flyway baselining is off. An existing non-empty Hibernate schema without Flyway history will stop on startup. Work on a separate backup restoration and compare V1 against actual column names, FK names and types, sequences, category check constraints and the day_id mapping. Earlier Hibernate enum checks may need a reviewed additive migration before using the expanded categories. Verify both existing passwords and ownership mappings separately. There is no password conversion or ownership reassignment.

For a compatible copy only, explicitly baseline at version 0 using Flyway after review, then migrate and validate. V1 creates missing tables and adds columns with defaults, without dropping data. It cannot repair every pre-existing constraint. Demo V2 inserts missing cities by name and country and sights by name and city. It leaves pre-existing rows unchanged. Legacy trips without preference snapshots are excluded from the dashboard and require manual backfill. Keep production backups and validate the migration on a copy before any rollout.

## Upgrade migrations

V3 stores hidden attraction categories without changing existing assignments. V4 adds saved_city and saved_sight keyed by owner and place, preparation keyed by trip with unique labels and indices for referenced data. Foreign keys cascade deletion only to the related private bookmarks and checklist entries. The demo-only V5 adds Lisbon, Kyoto, Nice and Cape Town. Demo-only V6 adds Sofia, Ohrid and Athens with five sample sights each. Demo migration V9 adds 15 cities with five public walks or sights each. A freshly seeded database has 31 cities and 155 sights. The inserts check city and country, then destination and attraction name. Existing rows and earlier migrations are unchanged. A production schema without demo data intentionally skips V2, V5, V6, V8 and V9. Do not switch migration locations to retrofit the sample dataset onto a production schema.

Tested migration path for this revision was an isolated empty H2 database in PostgreSQL compatibility mode. Native PostgreSQL and upgrade from existing local file data remain separate verification steps. Back up persistent data before migration. Do not edit historical migration files or reset Flyway history.

### Trip titles and corrected photographs

V7 adds a nullable 80-character title to trip. V8 runs only where demo migrations are enabled and replaces the two known legacy Unsplash image IDs for Lisbon and Ubud. It leaves customised URLs with other image IDs unchanged. Existing migrations keep their original checksums. Back up a persistent database before deploying migrations.
