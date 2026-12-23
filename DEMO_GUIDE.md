# TripWise presentation

## Before presenting

Use the local profile on a connected development machine with dependencies installed. Complete the checks in README first. Have a regular test account and a separate administrator account. Keep real credentials, environment variables and network logs off the projector. Optional provider flags can remain off. Map tiles, CDN resources and photography still use the internet.

## A seven-minute walkthrough

1. **Discovery.** Open the homepage. Browse editorial picks, open Inspiration, and explain that the catalogue contains 16 example destinations across six continents. Prices, ratings and recommended months are teaching examples.
2. **Preferences.** Choose Plan a trip. Enter Skopje, leave Destination blank for Anywhere and select dates six days apart next April, two travellers and EUR 1,500. Choose Beach holiday, Beaches and History interests, Warm climate, Balanced pace, walking, Any transport and Hotel. Leave the wizard briefly and resume its draft from the homepage. Drafts belong to this browser tab.
3. **Recommendations.** Read the match reasons. Compare Hurghada with Barcelona or another visible match, inspect costs and sort by journey time. Explain why a high match is not a booking guarantee. Clear filters before comparing if necessary.
4. **Transport and stay.** Select Choose destination. Compare journey times and fares under Transport, then open Stay. Choose a different transport mode and a guesthouse. Observe the new group estimate, nightly price, reserve and remaining balance. Open Budget to review category shares and adjust extras or reserve. If enabled, show the source date of the currency rate or explicitly identify the demo rate.
5. **Personal itinerary.** Save the destination with the heart. Sign in or register when prompted. Open Itinerary, adjust a day and select Save trip. The daily timeline shows suggested visit times, activity cost and travel time, including the return to an assumed central stay. The dashed map uses straight lines. Optional OSRM previews apply only to driving with a configured server.
6. **Editing.** For a reliable dense editing example, create a second trip to Rome for two days, two travellers, EUR 2,000, Relaxed pace, History and Culture interests, driving locally. Check alternatives before replacing a stop. If all nearby candidates are assigned, remove one first. Add an unused attraction, move a stop to another day, then use Earlier to change order. Compare costs before and after changing a paid stop. A move beyond the daily limit is rejected.
7. **Preparation and export.** Add the starter checklist, mark an item done and add a custom reminder. Open print preview and use the browser PDF destination if available. Download the calendar. Times are floating local times around a 09:00 start. Confirm opening hours independently.
8. **Persistence.** Open My trips, filter by destination, duplicate the Rome itinerary, edit the copy, and revisit the original. Show favourites, then log out. Log in as an administrator and demonstrate city and sight creation, search, page controls, category visibility and deletion protection. Use disposable records.

## Architecture and explanation

React components share an in-memory authentication session and use a Vite reverse proxy. Spring MVC validates DTOs. Security verifies JWTs and roles. The service layer enforces ownership and computes recommendations. JPA stores itineraries, parameterized JDBC stores checklist and favourite relationships, and Flyway versions the schema.

The planner ranks feasible attractions by interests, rating, price, duration, distance and category variety. It assigns stops round-robin, checks cost and time, then applies nearest neighbor and 2-opt when the resulting loop fits. Show a four-stop example on a map and explain how reversing a segment can shorten the route. The cost ledger shares room and car expenses, scales individual expenses by group size and places the final rounding balance on the last day.

## Limits to disclose

The itinerary engine is deterministic. Sparse places can yield empty days. Prices do not establish availability. Forecast data has a limited horizon. Map previews are not turn-by-turn guidance. No paid subscriptions are needed for the demo. Full build, secured HTTP flows, PostgreSQL and browser layout require confirmation in an unrestricted development environment. See DEVELOPMENT_PLAN.md for executed checks.

## Five-day Skopje to Prague demonstration

1. Sign in on a disposable browser profile. Choose Skopje, North Macedonia and Prague, Czechia. Enter dates four days apart, two adults, EUR 1,500, City break, Culture, Food and Architecture (LANDMARK). Select Any transportation and Apartment.
2. Compare the five illustrative modes. Open outbound and return Google Maps directions. A solid OSRM route requires a configured server with data covering both cities. Without coverage explain the visible distance fallback. Change fuel, tolls and parking through Adjust preferences.
3. Inspect external flight, bus and railway search links. Enter SKP and PRG for optional Duffel developer tests. Do not describe test fares as inventory.
4. Compare Hotel and Apartment, then generate and save. Remove a paid museum or castle visit and check remaining funds before reopening the saved trip. The central stay marker is an assumption.
5. Fixture-based route tests exercise unequal outbound and return legs. The end-to-end in-process security test exercises a separate demo fare scenario. No live Prague route was verified here.
