# TripWise HTTP API

Use http://127.0.0.1:8080 directly or /api through Vite. JSON request bodies use Content-Type application/json. Authenticated requests include Authorization with Bearer followed by the access token. See [requests](tripwise.http).

| Method and path | Access | Behaviour |
|---|---|---|
| POST /auth/register | Public | firstName, lastName, email and password. Returns public profile |
| POST /auth/login | Public | email and password. Returns token and user |
| GET /auth/me | Member | Current profile |
| DELETE /auth/me | Traveller | JSON body containing current password. Permanently deletes the authenticated profile, saved trips, checklists and favourites in one transaction. |
| POST /auth/logout | Member | Invalidate all current sessions |
| GET /destinations, /destinations/{id} | Public | City list or details |
| GET /attractions, /attractions/{id} | Public | Optional destinationId query on list |
| GET /categories | Public | Interest enum and travel style names |
| POST /recommendations | Public | Preferences with nullable destinationId. Returns ranked matches with reasons and plans |
| POST /trips | Member | Preferences with required destinationId. Generates and saves |
| PUT /trips/{id}/title | Owner | JSON object with a nonblank title up to 80 characters. Returns the updated trip without regenerating it |
| GET /trips | Member | Own saved trip views |
| GET, PUT, DELETE /trips/{id} | Owner | Read, regenerate with new preferences, or delete |
| POST /trips/{id}/duplicate | Owner | Copy preferences and manual ordering |
| POST /trips/{id}/generate | Owner | Rebuild all days |
| GET /trips/{id}/summary | Owner | Group costs, comparison offers and warnings |
| POST /trips/{id}/regenerate | Owner | Body with one-based day |
| GET /trips/{id}/alternatives?day=1 | Owner | Optional activity query excludes the stop being replaced |
| POST /trips/{id}/add | Owner | day and attractionId |
| DELETE /trips/{id}/activities/{activity} | Owner | Remove and recalculate |
| POST /trips/{id}/activities/{activity}/replace | Owner | Optional attractionId or best feasible replacement |
| POST /trips/{id}/activities/{activity}/move | Owner | day and zero-based position after removal |
| GET /admin | Admin | Public account fields and total trips |
| POST /destinations, /attractions | Admin | Create using fields from GET excluding id |
| PUT, DELETE /destinations/{id}, /attractions/{id} | Admin | Full update or guarded deletion |
| POST /categories, DELETE /categories?name=Beach | Admin | Create with name or remove a travel style |
| PUT /categories/ART?visible=false | Admin | Hide or restore a category in the planner without modifying existing trips |

Within a trip an attraction appears at most once. The activity URL key is the attraction ID shown in day.activities[].id. Regeneration is deterministic. A view contains id, optional title, destination, preferences and plan. The plan contains days, dailyCosts and summary. Prices in the catalogue are EUR per person or room. Plan amounts use preferences.currency. journey.unit is return cost per person, stay.unit is nightly group cost. Travel minutes for journeys are one-way.

Preferences example:

```json
{
  "departure": "Skopje",
  "destinationId": 1,
  "startDate": "2027-06-10",
  "days": 5,
  "travellers": 2,
  "budget": 1500,
  "currency": "EUR",
  "style": "Culture",
  "climate": "Any",
  "pace": "Balanced",
  "interests": [
    "HISTORY",
    "ART"
  ],
  "transport": "Any",
  "stay": "Hotel",
  "driving": false,
  "roadKm": 0,
  "consumption": 7,
  "fuelPrice": 1.7,
  "tolls": 0,
  "parking": 0,
  "extras": 0,
  "journey": {"latitude":41.998,"longitude":21.425,"fromAirport":"SKP","toAirport":"FCO","cabin":"Economy"},
  "contingency": 5
}
```

The last travel date is startDate plus days minus one. Days must be 1–14, travellers 1–50, and at least one interest is required. Catalogue styles are labels. The API accepts Any for flexible travel preferences. Nonexistent or foreign trips return 404. Invalid input returns 400. Missing login returns 401, admin violations 403 and conflicting edits or referenced records 409. MVC errors contain timestamp, status, code, path, message and details. Security filter errors can contain just status and message.

## Additional endpoints

| Method and path | Access | Behaviour |
|---|---|---|
| GET /providers | Public | Feature configuration and currency source, rate and publication date where available |
| GET /providers/places?q=Lisbon | Public | Explicit departure lookup, empty on failure or disabled |
| GET /providers/connections?from=Zurich&to=Milan&date=YYYY-MM-DD | Public | Timetable rows and fetch timestamp, no fares |
| GET /providers/weather/{city} | Public | Current city forecast data and fetch timestamp or unavailable flag |
| POST /providers/route | Public | Body with points array of 2–30 latitude and longitude objects. Optional OSRM driving route. Set publicRoute to true for enabled FOSSGIS and walking to true for foot routing |
| GET /saved | Member | Private cities and sights |
| PUT /saved/cities/{id}?add=true | Member | Save a city. Use false to remove |
| PUT /saved/sights/{id}?add=true | Member | Save a sight. Use false to remove |
| GET /trips/{id}/tasks | Owner | Checklist |
| POST /trips/{id}/tasks | Owner | Object with labels array of 1–20 nonblank strings, up to 120 characters each. Maximum 100 items per trip |
| PUT /trips/{id}/tasks/{task}?done=true | Owner | Set completion |
| DELETE /trips/{id}/tasks/{task} | Owner | Remove an item |

Supported currencies are EUR, USD, GBP, MKD, CHF, RSD, TRY, JPY, AUD and CAD. The optional journey object contains origin coordinates, airport notes and Economy, Premium or Business cabin. Cabin factors on demonstration fares are 1, 1.45 and 2.5 respectively. Only a separate explicit test flight search sends airport codes to Duffel. Plan dailyCosts contains one group amount per day. Summary exchange identifies the rate used. Print and calendar generation use the already authorized trip view on the client. No public export links are created.

New registrations require 15 characters with a 72-byte UTF-8 maximum. Existing login minimums are unchanged. Tokens include the database account ID and session version. Provider requests under /providers/ share 20 calls per minute per address. Public recommendations and trip previews share 90. The login, registration and account deletion endpoints share an in-memory per-address limit of 20 calls per minute and return 429 when exceeded. Behind Vite or another proxy many users may appear as one address. Review trusted proxy configuration and add an external shared limiter before public deployment.

## Travel comparison responses

POST /recommendations and the authenticated trip views expose plan.summary.offers.journeys and stays. Options carry source, status, total, unit, minutes and fuel. DEMONSTRATION identifies sample transport and accommodation. ESTIMATE identifies calculated car costs. A non-null offers.road with VERIFIED_ROUTING_DATA includes outboundKm, returnKm, outboundMinutes, returnMinutes, destination, fetched and GeoJSON LineString geometry from OSRM. This status describes routing only. Manual km and unverified estimates have no road geometry. A provider failure falls back to estimates. Daily route previews remain independent.

GET /providers reports duffelTest as a boolean. POST /providers/flight-search requires a bearer token and developer test mode. Example body

```json
{"origin":"SKP","destination":"PRG","outbound":"2027-05-10","inbound":"2027-05-14","adults":2,"cabin":"economy"}
```

Use future dates. Accepted cabins are economy, premium_economy and business. Request 1–9 adults. A result includes status, fetched, fares and message. Each fare contains group, currency, expires and two legs with flight segments. Results are DEMONSTRATION or UNAVAILABLE. No returned offer is a bookable ticket. LIVE is reserved. EXTERNAL_SEARCH describes links outside the API. The browser does not send booking or purchase requests.

### Planning constraints

New recommendation and save requests require a start date of today or later, 1–14 inclusive days, 1–50 travellers and a positive budget with up to two decimals. Supply both origin coordinates or omit both. Stored trips remain readable after their start date.

Flexible travel picks a low-cost estimate with a journey time suitable for the trip length, falling back to the fastest modelled option. Origins within 5 km can use a Local option under Any. Local travel remains a separate expense. Unknown origins use a clearly labelled 1,800 km scenario. Arrival and departure days reserve time for intercity travel inside a 12-hour planning window. Pace caps still apply. These are planning constraints, not transport schedules.

## Editable itinerary previews

POST /trips/preview validates a schedule without storing it. Supply preferences (TripRequest) and days (one ordered array of attraction IDs per day). Omit action to recalculate the plan. For an edit supply action (alternatives, add, remove, move, replace or regenerate), activity (existing attraction ID if applicable) and edit (day, position, attractionId). Days start at one and positions at zero. Alternatives returns eligible attractions. Other operations return a calculated plan.

Authenticated POST /trips/schedule and PUT /trips/{id}/schedule save preferences and days in their supplied order. The server checks destination membership, duplicates and daily time limits. Updates require ownership. Costs are recalculated by the server.

## Preferences and user prices

Interests may be empty or omitted. The stay field accepts Any, Hostel, Hotel, Apartment, Guesthouse and Resort. The optional stayLevel selects Budget, Standard or Premium for estimates. Older Budget and Luxury stays remain readable as hotel price levels.

An optional prices object stores destinationId, transport, travelTotal, stay and stayTotal. The two nullable totals cover the entire group in the trip currency. They override matching estimates for that destination, including fuel and fees. Clearing an amount restores the estimate. The reserve applies to the revised subtotal. The offers list keeps the original estimates. Selected options use the source label User entered for manual totals.

Use action reprice on a preview to recalculate a journey with a different travel duration. The returned plan trims stops from the end of overfilled days. Review those differences before accepting or saving the returned order.
