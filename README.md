# TripWise

TripWise helps a group choose a destination, compare estimated costs, and save an editable day-by-day itinerary. The local catalogue contains 16 destinations and 80 sample attractions across six continents. This is a development application. Its prices, ratings, seasons, routes and travel connections are illustrative.

## Obtain the project

Once the feature branch has been published, use a fresh folder and run the following in PowerShell.

```powershell
git clone --branch feature/tripwise-development https://github.com/martinkorchovski/Tripwise.git TripWise-dev
Set-Location .\TripWise-dev
Push-Location tripwise-frontend
try { npm.cmd ci } finally { Pop-Location }
.\start-dev.ps1
```

After the change has merged, use master in the clone command. If using a local development clone from the original workspace, the GitHub remote is named github. A fresh GitHub clone normally names it origin.

## Start another development instance

From the repository root run `.\start-dev.ps1 -ProfileName browser -BackendPort 18080 -FrontendPort 15173` and open http://localhost:15173. The browser profile uses disposable in-memory H2. The alternate port also selects a separate Vite cache. Use different free ports if needed. The normal local profile retains saved data. Avoid running two local profiles against the same H2 file.

For the optional test runners set `$env:TW_WEB_PORT='15173'` in the test terminal when using those alternate ports. Set `$env:TW_CHROME='1'` to run Playwright with installed Chrome. Only enable `TRIPWISE_TEST_DISPOSABLE=yes` when the server is using a disposable database.

## Run on Windows

Open **this directory**, containing both modules and start-dev.ps1, in IntelliJ. The protected original Git metadata required a separate local clone in development. Check `git branch --show-current` here for feature/tripwise-development. No push is required.

Install JDK 21, Node 24 LTS with npm, and allow access to Maven Central and the npm registry. For a new machine, install a 64-bit JDK 21 distribution, select it as the IntelliJ project SDK and set JAVA_HOME to its installation directory. Install the Node 24 LTS Windows distribution including npm. Use the installed JDK 26 path below only when it exists. PowerShell example for the installed JDK on the development machine:

```powershell
$env:JAVA_HOME = "$HOME\.jdks\openjdk-26.0.1"
& "$env:JAVA_HOME\bin\javac.exe" -version
node --version
npm.cmd --version
.\start-dev.ps1
```

If Vite is already running at http://localhost:5173, leave it running and use this in a separate PowerShell terminal from the development folder. It checks the backend build before starting Spring Boot on loopback. Maven needs network access for missing packages.

```powershell
$env:JAVA_HOME = "$HOME\.jdks\openjdk-26.0.1"
Push-Location .\tripwise-backend
try {
    .\mvnw.cmd -U verify
    if ($LASTEXITCODE) {throw 'Backend verification failed'}
} finally {Pop-Location}
.\start-dev.ps1 -BackendOnly
```

Open http://127.0.0.1:8080/destinations and http://127.0.0.1:8080/categories to verify the local seed. Use **Retry connection** on the website. When disconnected, the local collection supports editorial browsing and provisional trip estimates without attraction tickets. It has separate negative place IDs. Saving, authentication and generated itineraries require the server. Travel styles and interest aliases are defined in tripwise-frontend/src/catalog.js. Trip details collects cities, dates, group costs and preferences. A specific destination opens Transport directly. Anywhere opens a shortlist before generation. Your trip opens Transport, Stay, Itinerary and Budget. Guests can edit activities before signing in. The server validates the order again when saving. Several interests can share one scoring category.

Choose `.\start-dev.ps1 -FrontendOnly` if Spring Boot is already running, or `.\start-dev.ps1 -BackendOnly` if Vite is running. The launcher checks only the requested ports. If both are already running, restart your own processes after saving work to load Java code and migrations through V8. The backend job preserves Java warnings as text and checks the native exit code. An occupied port is reported without terminating its owner.

Use `.\start-dev.ps1 -CheckOnly` to inspect the selected JDK, Node, occupied ports and frontend packages without downloading anything. A report of `Frontend packages complete: False` requires npm installation. The launcher checks the lockfile manifests and Vite and Oxlint executables. It stops when installation is incomplete. It uses a compatible JAVA_HOME or an installed JDK under ~/.jdks and only sets JAVA_HOME inside the backend job.

The default script selects **local**, H2 file storage under tripwise-backend/target-data, demo migrations and a process-local random signing key. Restarting invalidates tokens but retains accounts and trips. No PostgreSQL installation is needed. Use `.\start-dev.ps1 -ProfileName postgres` for a separate Docker PostgreSQL instance on loopback port 55432. See [database setup](DATABASE.md) for isolation and password handling. The existing `demo` profile is for an explicitly configured native PostgreSQL database. If script execution is restricted, use the following two terminals without changing system policies.

Backend, from this directory:

```powershell
$env:JAVA_HOME = "$HOME\.jdks\openjdk-26.0.1"
Set-Location tripwise-backend
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

Frontend, from this directory:

```powershell
Set-Location tripwise-frontend
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:5173 and check http://127.0.0.1:8080/destinations. Vite forwards /api to Spring on port 8080. For IntelliJ import the backend pom, choose JDK 21 and Maven Wrapper, enable Lombok annotation processing and run TripwiseBackendApplication with active profile local and working directory tripwise-backend. Run the npm dev script separately. Use one backend at a time.

## Optional integrations and demo

See [provider setup](EXTERNAL_APIS.md), [presentation walkthrough](DEMO_GUIDE.md) and [actual test results](DEVELOPMENT_PLAN.md). Optional adapters are disabled by default. In the server PowerShell terminal, before starting, set only those permitted for your use.

```powershell
$env:TRIPWISE_METEO='true'
$env:TRIPWISE_RATES='true'
```

The planner now supports ten currencies, a three-step workflow, and tab-scoped drafts. Rates are in units per EUR and labelled by source. Changing the planning currency converts the group budget, fuel price, parking, tolls and extras at the available rates. Saved trips retain their own currency. Offline rates are illustrative. Click a destination heart to save it. A personal trip includes a checklist, calendar download and a printable all-days summary. Browser print can create a PDF. Calendar times are floating local time. Empty days have no calendar events. The browser does not retain JWTs between reloads. Signing in returns you to a requested saved trip. Leaflet loads from a local code chunk only on map views. OpenStreetMap tiles and Unsplash photographs still need connectivity.

## Demonstrate the application

1. Select Plan a trip. Keep Skopje, choose Anywhere, 7 days, 2 travellers and 1500 EUR. Choose Beach, Warm, Beach and History interests, Hotel and Any transport.
2. Compare two cards. Open a destination, review how the budget changes with the transport and stay choices, and select Generate and save trip.
3. Create an account. After automatic sign-in, confirm the selected trip again to save it. Explore another day, replace or remove a stop, check the new budget and reopen the saved plan from My trips. Sparse destinations have free days.
4. Duplicate before editing preferences if you want to keep your hand-edited itinerary. Updating preferences regenerates all days. Log out to revoke account sessions.
5. For an admin demonstration, provision a separate new account as described below. Use Admin to add a city, a sight and a travel style. Delete the sight before deleting an unused city.

## Accounts and configuration

See [.env.example](.env.example) for names. Spring reads process environment variables or IntelliJ run configuration. It does not import .env automatically. Compose reads .env. Never commit credentials.

Optional initial admin, in the backend terminal before startup:

```powershell
$env:ADMIN_EMAIL = Read-Host 'New administrator email'
$env:ADMIN_PASSWORD = [Net.NetworkCredential]::new('',(Read-Host 'New password, at least 12 characters' -AsSecureString)).Password
```

Use a valid unused email and 12 to 72 ASCII characters. Remove both variables from the launch configuration after first startup. Provisioning never promotes an existing account. Public registration always creates USER. ADMIN controls catalogue writes and user statistics. Trip ownership applies equally to admins.

Spring Security validates HS256 bearer JWTs (one hour), issuer and account session version. BCrypt strength 12 protects passwords. Logout increments the stored version, invalidating outstanding sessions. React retains the token in memory only. Refreshing the document requires sign-in. The stateless API accepts Authorization headers, without ambient login cookies or HTTP Basic. CSRF protection is disabled for this bearer-only design. Revisit before adding cookie auth. React escapes text and Leaflet popups use textContent. XSS could still read live state. Serve over HTTPS, use an appropriate CSP, configure APP_ORIGIN and a reverse proxy stripping /api, rate limit public endpoints, and review security before deployment. Never serve the local profile publicly.

## Database and architecture

See [database setup](DATABASE.md), [API reference](API.md) and [IntelliJ requests](tripwise.http).

React 19 and Vite 8 use hash navigation, a single API client, and forms backed by Spring MVC. Java 21 source, Spring Boot 4.2, Bean Validation, Spring Security, Spring Data JPA, Flyway and PostgreSQL form the application server. H2 provides isolated local and test modes. Controllers map DTOs, services apply ownership and planning rules, repositories load and persist entities. A user owns trips. Each trip references a destination, stores its validated preference snapshot, and owns ordered days with ordered activity references. Attractions belong to a destination. Category is an enum. Travel styles are editable records. Foreign keys protect referenced data. The active summary is derived on read so catalogue price changes affect saved estimates.

## How the algorithms work

- Destination scores award 35 points for budget fit, 15 proportional to distinct scheduled interests matched, 10 for a suggested month, 5 for journeys under six hours and up to 5 for the fraction of days with activities. A specific style adds 25 possible points and a specific climate adds 10. Divide earned points by available points (70–105) and round to a percentage. Any preferences are omitted from the denominator. This is a preference ranking, not a probability.
- The greedy planner cycles through days adding one unused feasible sight per turn. Score = 10 for matching interest + twice rating − EUR price / 10 − visit minutes / 90 − distance from the last stop times 1 walking or 0.3 driving − 8 for repeating a category. Free time is preferable to a duplicate or an impossible visit. Replacing a stop removes it from consideration and scores the remaining unused options.
- Haversine estimates great-circle distances. Nearest neighbor repeatedly visits the closest unused stop. 2-opt reverses segments while distance falls. The planner keeps the optimized order only if its day including the return to the assumed city-centre stay takes no longer. Walking uses 4.5 km/h and driving 28 km/h. Relaxed, balanced and intensive limits are 240, 360 and 480 minutes. Manual moves preserve the chosen order. The optional OSRM driving preview is independent of schedule generation. Opening hours, flight schedules and traffic are unavailable.
- CostService is shared by discovery, generation and edits. Round-trip fares are per traveller. A car shares fuel (outbound plus return road km, × litres per 100 km × fuel price / 100), tolls and parking. Hostel beds scale per traveller and other rooms per pair for days minus one nights. Food and local transit scale by days and people. Group tickets, extras and percentage reserve complete the estimate. The daily ledger spreads recurring costs and reserve, puts half the journey on departure, and assigns the balance including rounding to the final day. Amounts are rounded to cents for estimates, unsuitable for payments.
- Catalogue prices use EUR. RATES_USD, RATES_GBP and RATES_MKD are configurable demonstration units per euro. Enter fuel price, tolls, parking and extras in the chosen currency. Changing currency rounds each converted input to two decimals.

## Data and external access

- Real local persistence covers accounts, saved preferences and itinerary changes. City and sight coordinates are approximate curated examples. Review them before real navigation. Seasons use month numbers. Ratings and prices are samples. Data is limited to Rome, Barcelona, Prague, Innsbruck, Ubud, Hurghada, New York, Rio de Janeiro, Sydney, Lisbon, Kyoto, Cape Town, Nice, Sofia, Ohrid and Athens.
- DemoProvider implements TravelProvider. It estimates origin distance for Skopje, London, Paris, Berlin, Rome, New York, Madrid and Vienna, using 1800 km otherwise unless coordinates were selected through the origin picker. Road distance defaults to 1.3 times straight-line distance. Ground options are hypothetical, may cross water and have no verified schedules. Stays describe types at an assumed centre. No real room inventory, bookings or payments. Live access would need [Skyscanner credentials](https://developers.skyscanner.net/docs/getting-started/authentication) or [Booking.com partner access](https://developers.booking.com/demand/docs/getting-started/prerequisites). Neither is configured.
- [Leaflet](https://leafletjs.com/) uses pinned CDN assets with integrity hashes. [OSM](https://operations.osmfoundation.org/policies/tiles/) provides attributed tiles for interactive viewing only. Use a suitable tile service before scaling. Remote illustrative photography uses images.unsplash.com under the [Unsplash license](https://unsplash.com/license). An original SVG covers missing photos. Remote assets require network access.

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

## Windows recovery and browser suite

If registry access failed, reopen PowerShell in the development directory on a machine with normal Maven Central and npm registry access. Set JAVA_HOME to your installed JDK. Use the project wrapper and the checked-in npm lockfile. Do not disable TLS or sandbox controls.

```powershell
$env:JAVA_HOME = "$HOME\.jdks\openjdk-26.0.1"
Push-Location tripwise-backend
try {
    .\mvnw.cmd -U verify
    if ($LASTEXITCODE) {throw "Backend verification failed"}
} finally {Pop-Location}
Push-Location tripwise-frontend
try {
    npm.cmd ci
    if ($LASTEXITCODE) {throw "Frontend install failed"}
    npm.cmd test
    if ($LASTEXITCODE) {throw "Node tests failed"}
    npm.cmd run build
    if ($LASTEXITCODE) {throw "Production build failed"}
    npm.cmd run lint
    if ($LASTEXITCODE) {throw "Lint failed"}
} finally {Pop-Location}
.\start-dev.ps1
```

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

Screenshots in tripwise-frontend/screenshots are for review. Check the actual mobile navigation, keyboard focus, map attribution, form layout, print preview and admin actions manually as well. The browser suite was authored but could not run in the restricted workspace.

## Driving and provider searches

See [external providers](EXTERNAL_APIS.md). Intercity routing is opt-in. For a selected destination, known origin, at most five travellers and zero manual road kilometres, OSRM can supply a car route with distinct outbound and return legs. The planner uses both distances for fuel. A positive manual distance overrides routing. Flexible discovery uses estimates to avoid requesting routes for every destination. Recheck the budget upon selecting a city. Saved trips store preferences and activities. Estimates can change when a route or rate expires or becomes unavailable.

External links open independent searches. Google Maps receives the selected origin and destination only when opened. Stay estimates assume a central location and two travellers per room, except hostel beds. No properties, schedules or tickets are reserved. The optional signed-in Duffel test search is isolated from saved budgets.

For a restricted test machine with the Maven dependencies installed but no loopback client access, run `.\mvnw.cmd "-Dtripwise.test.inProcess=true" test` in tripwise-backend. This uses the same AccessTest assertions through MockMvc with the Spring Security filter chain. Default tests retain random-port HTTP verification.

Interests are optional under Advanced preferences. In Transport and Stay, use Enter actual cost to replace a group estimate. Restore original estimate reverses the change. External links open separately and do not book anything. Restart Spring Boot after backend changes. An older process may reject public previews even while Vite shows the updated interface.
