# TripWise

TripWise helps you choose a destination, plan each day and see how much the trip could cost for your whole group. You can try it without an account.

## Plan your first trip

1. Enter your departure city, dates, travellers and **total group budget**.
2. Pick a destination and click **Generate trip**. If you’re undecided, leave **Anywhere** selected and click **Find my trip** to compare destinations.
3. Work through the four sections below. You can switch between them at any time.
4. Click **Save trip** and sign in or register. Reopen saved plans in **My trips**.

| Section | What you can do |
| --- | --- |
| Transport | Compare return journeys and open provider searches. |
| Stay | Compare nightly prices and the total for your stay. |
| Itinerary | Explore each day on the map. Add, replace, move or remove activities. |
| Budget | See the group total, cost per person and remaining budget. Adjust extras and reserve. |

**Prices are estimates.** Use **Update with actual price** in Transport or Stay to enter a quote you found. TripWise updates the budget. Check availability and book directly with the provider.

## Run locally on Windows

Install Git, JDK 21 or newer and Node.js 24 LTS with npm. Open PowerShell and run these commands the first time.

```powershell
git clone https://github.com/martinkorchovski/Tripwise.git
Set-Location .\Tripwise
.\start-dev.ps1
```

The launcher installs missing dependencies and starts both servers. The first run needs internet access. Once Vite is ready, open **[localhost:5173](http://localhost:5173)** and keep PowerShell open.

**Already have the project?** From the project folder, run `.\start-dev.ps1`. Press **Ctrl+C** to stop it. If a port is occupied, check whether TripWise is already running before starting another copy.

The default setup uses a local H2 database. Saved trips stay on this computer after a restart. You don’t need Docker, PostgreSQL or API keys to try the planner.

## For contributors

- [Developer guide](DEVELOPMENT.md) — setup checks, accounts and tests
- [API](API.md) · [Database](DATABASE.md) · [External services and image credits](EXTERNAL_APIS.md)
- [Demo walkthrough](DEMO_GUIDE.md)
