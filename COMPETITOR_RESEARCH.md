# How TripWise compares with six travel planners

**Product decision** — Make it easy for a group to choose a trip it can afford, understand the travel time and take its plan along. A cheap flight can lead to an expensive week once the group adds rooms, meals and local travel.

This review uses public product guides and a Chrome walkthrough of TripWise. It assesses documented capabilities. We did not run timed competitor usability studies, compare live inventories or measure conversion.

## What travellers need at each decision

| Decision | Competitor evidence | TripWise gap and response |
| --- | --- | --- |
| Where can we afford to go? | [KAYAK Explore](https://www.kayak.com/c/help/search/) lets people explore by budget and theme using recently observed return airfares. | A single total hid how the trip would work. Destination cards now identify the mode, outbound time when available and stay type. A shortlist compares group totals, differences from the lowest total, spending categories and budget headroom. |
| Is a slower route worth taking? | [Rome2Rio](https://help.rome2rio.com/en/support/solutions/articles/22000281002-how-to-search-for-a-journey-on-rome2rio) presents duration and price across modes. | Travellers had to subtract fares and durations themselves. TripWise shows both differences against the current choice. The shortlist includes both legs, including asymmetric road journeys. |
| Which option should we look at first? | [Google Flights](https://support.google.com/travel/answer/7664728?hl=EN) distinguishes cheaper flights from options balancing price and convenience. | The generated trip now offers explicit price and outbound time sorting. The user's own quote takes precedence for the selected option. No opaque value score. |
| What can we change if we are over budget? | [Wanderlog](https://wanderlog.com/plan-a-trip) brings planning, maps and group expenses together. | The budget now points back to lower-cost transport and accommodation alternatives. Differences apply to that category before reserve. A change can affect activities, so the final total is recalculated after selection. |
| How do we follow a day on the road? | [TripIt](https://help.tripit.com/en/support/solutions/articles/103000063410-create-maps-directions) connects itinerary entries with directions. | Directions were available one stop at a time. Ordered day links now preserve intermediate stops. Calendar events include sight names and coordinates when available. |
| Can we see the effect of changing stops? | [Roadtrippers](https://support.roadtrippers.com/hc/en-us/articles/202594209-Planning-a-Trip-in-Our-Mobile-App) links the itinerary and map during planning. | Day selectors now show stop counts. Reordering updates the timeline, numbered markers and the route shared with Maps. Guests can take away a calendar or printable plan. |

## Trust and limits

- These are planning estimates. Modelled journey times and published fare samples cannot establish route availability. Confirm services and prices before committing. [Data sources and limitations](EXTERNAL_APIS.md)
- [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) support up to three intermediate waypoints on mobile browsers. Longer days use overlapping legs so the last stop of one leg starts the next. The route covers the planned stops only. Opening a link sends those coordinates to Google.
- Live price tracking such as [Google Flights alerts](https://support.google.com/travel/answer/6235879?co=GENIE.Platform%3DDesktop&hl=en), collaborative expense settlement and reservation imports would require additional data or account workflows. They remain outside this release.

## How to evaluate the changes

Ask travellers to compare two trips, explain which is cheaper and by how much, find a faster outbound option, recover from an over-budget trip and take a day plan offline. Record completion, incorrect price assumptions and time to complete each task. Compare against the previous version before drawing conclusions about usability gains.

## Choosing what to do in a city

A second review focused on the moment after a traveller chooses a destination. These public examples informed the guide.

| Product pattern | What matters during a trip | Applied in TripWise |
| --- | --- | --- |
| [Apple Maps Guides](https://support.apple.com/en-gb/guide/iphone/iph4c213d62d/ios) organise places around experiences like food and shopping. | A place name alone gives little reason to go. | Each stop includes a concrete idea. Nearby dining searches use the stop and city. |
| [Visit A City](https://www.visitacity.com/en/nuremberg/itineraries/nuremberg-top-attractions-in-one-day-day-1?parentId=2873688) places attraction descriptions alongside visit duration and day controls. | People need to change their minds without rebuilding a route. | Travellers can swap two scheduled stops while retaining the rest of the plan. The server checks the resulting days before saving. |
| [GetYourGuide activity example](https://www.getyourguide.com/dunedin-l2026/dunedin-small-group-city-highlights-tour-t704388/) separates highlights, duration and availability. | A sightseeing suggestion can easily be mistaken for a ticket. | Suggestions show visit length, group admission estimates and a link to check access. Exterior walks identify optional interiors separately. |

### Editorial checks

The guide uses original activity suggestions. Spot checks included [Kyoto Travel on Nishiki Market](https://kyoto.travel/en/destinations/kyoto-nishiki-food-market/), [Prague City Tourism on Bruncvík](https://prague.eu/en/about-bruncvik/), [Turismo Roma on Piazza Navona](https://www.turismoroma.it/en/node/1516) and [Visit Copenhagen on Nyhavn](https://www.visitcopenhagen.com/copenhagen/planning/nyhavn-gdk474735). Catalogue coverage is tested automatically. Opening hours, access conditions, restaurant availability and individual admission charges require confirmation. [Maps search links](https://developers.google.com/maps/documentation/urls/get-started) send the public place name and location when opened.

### What to check next with travellers

Give a traveller a long trip where every attraction is already scheduled. Ask them to move a preferred stop to tomorrow, explain the cost impact and locate a place to eat afterwards. Then give them a short trip with several unused sights and ask them to choose a cheaper visit. Observe whether they understand the difference between a replacement and a swap, and whether the guide helps them distinguish a public viewpoint from paid admission.

## Frontend walkthrough

I inspected the three public desktop homepages in Chrome. The screenshots show acquisition pages and product previews. This review did not cover paid interfaces or measure task completion against competitors.

- [Wanderlog](https://wanderlog.com/) pairs a focused start action with a preview of the itinerary and map. TripWise lets a visitor try the real agenda from a destination card, using the group and dates already on the page.
- [TripIt](https://www.tripit.com/web) places one action at the centre of a simple itinerary message. TripWise keeps the hero dedicated to search. The trip preview collects costs, dates and stops together before the traveller commits to a destination.
- [Roadtrippers](https://roadtrippers.com/) offers a choice of guided and manual planning beside the starting point. TripWise offers two levels of detail inside the itinerary. Whole trip shows how stops are distributed across the city. Day plan handles edits and directions.

The whole-trip map shows numbered locations without drawing a route between different days. The map and list share stop identifiers. Neither the preview nor the map requires a second recommendation request.
