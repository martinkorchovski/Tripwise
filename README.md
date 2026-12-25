# TripWise

TripWise helps you choose a destination, plan each day and see how much the trip could cost for your whole group. Explore 31 destinations and 155 activities without an account.

[Travel planner and city guide research](COMPETITOR_RESEARCH.md)

## Plan your first trip

Choose **Explore all destinations** on Home or Inspiration to see the whole catalogue without applying a previous search. Back and Forward restore filters for that visit.

Use **Preview** on a destination card to see suggested days and the group estimate. In **Itinerary**, switch to **Whole trip** for all stops on one map, then open a day to edit it.

1. Enter your departure city, dates, travellers and **total group budget**.
2. Pick a destination and click **Generate trip**. If you’re undecided, leave **Anywhere** selected and click **Find my trip** to compare destinations.
   Select **Compare** on two or more cards to see full costs and journey times side by side.
3. Work through the four sections below. You can switch between them at any time. In **Itinerary**, guests can download a calendar, print a PDF or open the day’s stops in Google Maps.
   Use **Replace** to compare visits by interest, cost or duration. **Swap with another day** keeps both stops and checks that both days still fit. The links for hours and nearby food open Google Maps. Confirm current access and prices before travelling.
4. Click **Save trip** and sign in or register. Reopen saved plans in **My trips**.

| Section | What you can do |
| --- | --- |
| Transport | Compare return journeys and open provider searches. |
| Stay | Compare nightly prices and the total for your stay. |
| Itinerary | Find a stop, see what to do there and check nearby food options. Add, replace, swap, move or remove visits. |
| Budget | See the group total, cost per person and remaining budget. Adjust extras and reserve. |

**Prices are estimates.** Hostel cards show a typical rate and an optional advertised starting rate. The lower price may be unavailable for your dates or group. Use **Update with actual price** in Transport or Stay to enter a quote you found. TripWise updates the budget. Check availability and book directly with the provider.

## Data and privacy

The Windows local profile refreshes [Frankfurter](https://frankfurter.dev/) exchange rates hourly and shows [Open-Meteo](https://open-meteo.com/en/pricing) forecasts for non-commercial use. Sources & estimates shows provider status and the date of each reference rate. If a current quote is unavailable, check the labelled snapshot date before relying on a conversion.

- Select a day in Preview to see its numbered stops. Use the route button for an on-demand walking or driving path. Map lines drawn with dashes are approximate. A route preview does not change the schedule.
- Open Transport for Swiss and cross-border timetable searches. Confirm stations, prices and availability with the operator. Stay pictures illustrate accommodation categories. Use the linked property search to check exact addresses, rooms, amenities and available dates.
- To disable automatic external weather and currency requests in PowerShell, set `$env:TRIPWISE_METEO='false'` and `$env:TRIPWISE_RATES='false'` before starting. Set `$env:TRIPWISE_PUBLIC_ROUTES='false'` to hide public routing. Browser images, maps and explicit external searches can still use the network.
- New traveller passwords require 15 characters and at most 72 UTF-8 bytes. Existing passwords still work. Sign in again after upgrading. In Privacy, travellers can permanently delete their account and linked data after confirming their password.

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
