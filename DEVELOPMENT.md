# TripWise developer guide

Start with the [Windows quick start](README.md). The React and Vite frontend in `tripwise-frontend` forwards `/api` requests to the Spring Boot backend in `tripwise-backend` on port 8080.

## Running individual services

Choose `.\start-dev.ps1 -FrontendOnly` if Spring Boot is already running, or `.\start-dev.ps1 -BackendOnly` if Vite is running. The launcher checks only the requested ports. If both are already running, restart your own processes after saving work to load Java code and migrations through V8. The backend job preserves Java warnings as text and checks the native exit code. An occupied port is reported without terminating its owner.

Use `.\start-dev.ps1 -CheckOnly` to inspect the selected JDK, Node, occupied ports and frontend packages without downloading anything. A report of `Frontend packages complete: False` requires npm installation. The launcher checks the lockfile manifests and Vite and Oxlint executables. It stops when installation is incomplete. It uses a compatible JAVA_HOME or an installed JDK under ~/.jdks and only sets JAVA_HOME inside the backend job.

The default script selects **local**, H2 file storage under tripwise-backend/target-data, demo migrations and a process-local random signing key. Restarting invalidates tokens but retains accounts and trips. No PostgreSQL installation is needed. Use `.\start-dev.ps1 -ProfileName postgres` for a separate Docker PostgreSQL instance on loopback port 55432. See [database setup](DATABASE.md) for isolation and password handling. The existing `demo` profile is for an explicitly configured native PostgreSQL database.

## Accounts and configuration

See [.env.example](.env.example) for names. Spring reads process environment variables or IntelliJ run configuration. It does not import .env automatically. Compose reads .env. Never commit credentials.

Optional initial admin, in the backend terminal before startup:

```powershell
$env:ADMIN_EMAIL = Read-Host 'New administrator email'
$env:ADMIN_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'New password, at least 12 characters' -AsSecureString)).Password
```

Use a valid unused email and 12 to 72 ASCII characters. Remove both variables from the launch configuration after first startup. Provisioning never promotes an existing account. Public registration always creates USER. ADMIN controls catalogue writes and user statistics. Trip ownership applies equally to admins.

Spring Security validates HS256 bearer JWTs (one hour), issuer and account session version. BCrypt strength 12 protects passwords. Logout increments the stored version, invalidating outstanding sessions. React retains the token in memory only. Refreshing the document requires sign-in. The stateless API accepts Authorization headers, without ambient login cookies or HTTP Basic. CSRF protection is disabled for this bearer-only design. Revisit before adding cookie auth. React escapes text and Leaflet popups use textContent. XSS could still read live state. Serve over HTTPS, use an appropriate CSP, configure APP_ORIGIN and a reverse proxy stripping /api, rate limit public endpoints, and review security before deployment. Never serve the local profile publicly.

## Verification

```powershell
Set-Location tripwise-backend
.\mvnw.cmd test
Set-Location ..\tripwise-frontend
npm.cmd ci
npm.cmd test
npm.cmd run build
npm.cmd run lint
npm.cmd audit
```

Do not supply development database overrides to tests. Test resources select in-memory H2. AccessTest launches an ephemeral server with generated credentials. See [development log](DEVELOPMENT_PLAN.md) for actual results and open work. The full Maven and npm builds, security integration, browser and PostgreSQL checks remain unverified.

If the wrapper reports a Java version below 21 set JAVA_HOME in the same terminal. If dependency resolution fails, check registry access and proxy settings. For a blank catalogue confirm local or demo is active on the first run. If port 8080 is busy use a separate free port and update Vite's proxy accordingly. If map tiles or photos are blocked, continue with text lists and cost estimates.

## Browser tests

For the optional Playwright suite, use a **disposable** H2 instance because the browser test creates an account and a trip. Stop the normal launcher with Ctrl+C first. Use two PowerShell terminals in development. Install the optional browser runner before starting Vite to avoid changing dependencies during a session.

```powershell
# Terminal 1
Push-Location tripwise-frontend
try {
    npm.cmd install --no-save @playwright/test
    if ($LASTEXITCODE) {throw "Playwright install failed"}
    npx.cmd playwright install chromium
    if ($LASTEXITCODE) {throw "Chromium installation failed"}
} finally {Pop-Location}
.\start-dev.ps1 -ProfileName browser

# Terminal 2, after the launcher reports Vite is ready
Set-Location tripwise-frontend
$env:TRIPWISE_TEST_DISPOSABLE='yes'
try {npx.cmd playwright test e2e/tripwise.spec.js --workers=1} finally {Remove-Item Env:TRIPWISE_TEST_DISPOSABLE}
```

For a live API check in tripwise-frontend, run `node .\e2e\check-api.mjs` while Vite and Spring Boot are running. This verifies catalogue responses and a Skopje search for two travellers, five days and EUR 1,500 through the Vite proxy. Journey and accommodation options come from plan.summary.offers in POST /recommendations. To test registration, login, saving, ownership denial, activity removal and logout, run the same command **only on the disposable browser profile** with TRIPWISE_TEST_DISPOSABLE=yes. It creates two temporary members and a trip. The script prints status codes and counts only.
