# TripWise provider guide

TripWise calculates local estimates and works without partner credentials. The Windows local profile enables currency refresh, non-commercial weather and on-demand routing. Other profiles default to disabled for these services. Open Sources & estimates to refresh the status display. A successful response timestamp describes the last upstream HTTP/JSON fetch. It does not certify a specific quote or current availability.

**No external API key is needed for the current local application.** The server's JWT_SECRET and PostgreSQL password are application credentials, not provider keys. Live airline and lodging searches are not connected. Reserved partner credentials alone will not change that.

## Enabling optional data

In the backend PowerShell session, before starting the application, choose only the services whose terms apply to your use.

```powershell
$env:TRIPWISE_METEO='true'
$env:TRIPWISE_RATES='true'
# Only if you already operate an OSRM driving server on this port
$env:TRIPWISE_OSRM='http://localhost:5000'
.\start-dev.ps1
```

Omit the OSRM variable without an authorized server. Set TRIPWISE_METEO, TRIPWISE_RATES and TRIPWISE_PUBLIC_ROUTES to false to disable those adapters. Inspect GET /providers or open the footer for configuration and exchange sources. Enabled means an adapter is configured. The response for an individual search, rate, map or weather card is authoritative about successful retrieval.

## Implemented adapters

| Service | Behaviour and setup | Access and usage |
|---|---|---|
| [Open-Meteo forecast](https://open-meteo.com/en/docs) | TRIPWISE_METEO enables current model temperature, precipitation, WMO condition and seven local calendar days on destination pages. Half-hour cache. No extrapolation to future travel dates. | Public non-commercial endpoint without a key. [Pricing and limits](https://open-meteo.com/en/pricing) list 600 calls/min, 5,000/hour and 10,000/day. Commercial deployment needs appropriate licensed access and a different endpoint. |
| [Open-Meteo geocoding](https://open-meteo.com/en/docs/geocoding-api) | Same flag. Press Search worldwide to send a departure query of 3–80 characters. Up to eight results with coordinates from GeoNames via Open-Meteo. One-day cache. Local suggestions never send keystrokes. External departures do not add cities to the itinerary catalogue. | Same non-commercial service restrictions. Attribute Open-Meteo and GeoNames. No separate GeoNames key for this integration. |
| [Frankfurter v2](https://frankfurter.dev/) | TRIPWISE_RATES enables hourly reference-rate retrieval for USD, GBP, MKD, CHF, RSD, TRY, JPY, AUD and CAD per EUR. Invalid, future, unavailable or more than seven-day-old rates use the last accepted rate up to seven days old, then the dated Frankfurter snapshot in tripwise-backend/src/main/resources/reference-rates.json. The offline planner reads the same snapshot. Update the date and all values together from the published EUR feed. EUR is the base. Source and publication date are shown in the budget. | Public no-key reference data. No approval required for the documented API. No guaranteed quota assumed. Respect fair use and underlying data licences. Rates are not executable payment quotes. |
| [OSRM Route service](https://project-osrm.org/docs/v5.24.0/api/) | TRIPWISE_OSRM is an origin with no path or credentials. Use HTTPS or local HTTP loopback. A driving itinerary sends 2–30 public stop coordinates including the central return. Line geometry, time and length are shown as a separate preview with a six-hour cache. Daily time limits use local estimates. A chosen city can also trigger one OSRM request for origin, destination and origin. Each returned leg feeds the car budget. Responses lacking both legs, valid GeoJSON or three waypoint snaps within 5 km fall back to the estimate. | Use a self-hosted driving instance or a compatible authorized host without client-side secrets. Self-hosting has no vendor API key or free hosted quota. Host limits apply. Automatic driving requires your own server. |
| [Leaflet](https://leafletjs.com/) and [OpenStreetMap](https://operations.osmfoundation.org/policies/tiles/) | Leaflet 1.9.4 is bundled locally. Interactive maps request visible tiles only with attribution. No client key or environment setting. | Standard tile service is shared and best effort with no SLA. Keep attribution, browser caching and referrer, avoid prefetch and offline downloads. Arrange dedicated hosting for production traffic. |
| [Unsplash](https://unsplash.com/license) | Static images.unsplash.com URLs for editorial imagery. No search API or API key. The local SVG is a fallback. | Review individual image subjects and applicable rights before publication. No API quota assumed for an image search service. |

## Partner options evaluated

These are **not live connectors**. No live credentials were found or requested. The environment names below are reserved placeholders. Setting them alone cannot activate these services. A future authorized backend adapter must implement quote retrieval, data validation, expiry, attribution, link handling and contract tests against the granted product. Never send keys through Vite.

| Provider | How to obtain access | Limits and current state |
|---|---|---|
| [Skyscanner](https://developers.skyscanner.net/docs/getting-started/authentication) | Use the [official partner application](https://www.partners.skyscanner.net/contact/general), apply to Partnerships, await approval and store the issued key as SKYSCANNER_API_KEY. Use the documented server-side x-api-key header for [create and poll](https://developers.skyscanner.net/docs/flights-live-prices/overview). | [Standard limits](https://developers.skyscanner.net/docs/getting-started/rate-limits) list 100 flight-create and 500 flight-poll requests per minute. Contract-specific limits prevail. No unconditional free tier assumed. |
| [Booking.com Demand](https://developers.booking.com/demand/docs/getting-started/prerequisites) | Become a managed affiliate, obtain Partner Centre access and generate an API token and affiliate ID. Reserve BOOKING_API_TOKEN and BOOKING_AFFILIATE_ID on the server. | Approval required. Verify free allowance, contract-specific quotas, caching and display restrictions in the partner portal. |
| [Expedia Rapid](https://developers.expediagroup.com/rapid/setup) | Apply for partner onboarding and complete launch requirements. Reserve EXPEDIA_API_KEY and EXPEDIA_SECRET for the approved product. | No unauthenticated inventory assumed. Confirm credential type, pricing and limits with the partner team. |
| [Amadeus Flight Offers](https://developers.amadeus.com/self-service/category/flights/api-doc/flight-offers-search) | Check current service availability and onboarding directly with Amadeus before choosing it. AMADEUS_CLIENT_ID and AMADEUS_CLIENT_SECRET are reserved only. | The documentation page did not expose enough information here to confirm active onboarding, free quotas or approval terms. |
| [OpenRouteService](https://openrouteservice.org/dev/) | Alternative to OSRM. Check current API key eligibility in the developer portal. ORS_API_KEY reserved. | Review [hosted restrictions](https://openrouteservice.org/restrictions/) and plan limits before use. No free allowance or partner access assumed. |
| [Public Nominatim](https://operations.osmfoundation.org/policies/nominatim/) | No integration or variable. No public autocomplete calls. | The public service prohibits client autocomplete and limits requests to one per second. Local suggestions and explicit Open-Meteo searches serve this application. |

## Explicit public searches

- [FOSSGIS OSRM](https://routing.openstreetmap.de/about.html) handles individual daily routes on button press with TRIPWISE_PUBLIC_ROUTES. The local server sends stop coordinates to routed-foot or routed-car. The provider logs requests. Maps include attribution and a correction link. The client uses a six-hour server cache, one upstream request per second per host at most and no bulk routing. Disable public routing in shared deployments. Use an authorized server for sustained use.
- [Swiss transport API](https://transport.opendata.ch/docs.html) receives the chosen cities and outbound or return date on demand. Up to three connections from 08:00 local time are shown with station names and changes. Dates must be within one year. Results are cached for 15 minutes. The provider may resolve ambiguous cities to different stations. This endpoint supplies no group price or inventory.
- The browser can open a Skyscanner search with supported airport codes, dates, adult count and currency. Booking.com links carry city, nights, currency, occupancy and accommodation filters. Check filters after redirect. TripWise receives no booking result. [Booking.com Demand](https://developers.booking.com/demand/docs/getting-started/prerequisites) requires approved affiliate access. [Duffel test offers](https://help.duffel.com/hc/en-gb/articles/4410085835282-Are-the-flight-prices-in-test-mode-sandbox-real) cannot confirm real fares.

## Reliability and privacy

ProviderHttp uses fixed service URLs, two-second connection and four-second request timeouts, no redirects, a bounded 200-entry cache, a one-second per-host gap and backoff on failure or HTTP 429. Concurrent misses may fall back during cooldown. This per-process cache does not guarantee daily provider quotas. Add shared quota enforcement before public deployment. No account identity, account password, JWT, budget or checklist is sent to providers. The dedicated Duffel test adapter uses its own server-side access token. Explicit geocoding sends search text, forecast sends city coordinates and routing sends the stop sequence. Browser asset hosts can see network and request metadata. Never type personal addresses in the departure search.

Service interfaces live in Providers.java. DemoProvider implements flight, ground and accommodation estimates. Cabin factors are illustrative and airport codes are notes only. Stays assume the centre with no real room inventory. Bus and train options are arithmetic estimates without timetable or seat claims. The separate timetable panel never changes estimated fares. Airline and hotel inventory and payments remain external.

## Editorial photography

TripWise uses the existing Unsplash image URLs in the local catalogue (see tripwise-frontend/src/editorial.json and the demo migrations). The lake hero uses [this image](https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1). The following photographs replace generic landscape fallbacks for cities with no stored photo.

- [Innsbruck by Sinthujan Thangavelu](https://unsplash.com/photos/colorful-buildings-line-a-river-with-mountains-behind-fmdjpdYbXZE)
- [Hurghada by Jean Carlo Emer](https://unsplash.com/photos/beach-scene-with-umbrellas-and-lounge-chairs-THql0b6KGuA)
- [Nice by Johan Mouchet](https://unsplash.com/photos/promenade-des-anglais-in-nice-IJG2n_Nb020)

Each listed source page identifies the photograph as free under the [Unsplash License](https://unsplash.com/license). Attribution is appreciated and provided on the Data sources page. The original catalogue does not record photographer pages for every legacy CDN URL. Verify remaining provenance and delivery before public release. The browser requests responsive crops and falls back to a local illustration on failure. The 16 current thumbnails were inspected in Chrome. Some original photo credits remain unverified.

## Provider activation and verification for this revision

Local checks retrieved Frankfurter rates, weather and Swiss timetable data. A configured flag reports capability, never a guarantee of a successful request. No paid subscriptions or partner accounts were activated.

### Driving

- OSRM needs road data covering the entire journey, including border regions, prepared with the driving profile. Use the [official server setup](https://github.com/Project-OSRM/osrm-backend) on your own infrastructure. Set TRIPWISE_OSRM to its authorized origin before backend startup. The FOSSGIS button is independent of automatic driving calculations. Fixture tests verify asymmetric distance, travel times and shared costs. A server response may contain ferries and does not establish legal travel, road closures, tolls or live traffic.
- [Google Maps URLs](https://developers.google.com/maps/documentation/urls/get-started) use api=1 with encoded origin, destination and travelmode for external driving and transit. The links are tested for direction and Unicode encoding. No account, key or Maps Platform billing is needed for these URLs. [Google Routes API](https://developers.google.com/maps/documentation/routes/usage-and-billing) is separate and unimplemented. It requires billing and authenticated access.
- [OpenRouteService](https://openrouteservice.org/dev/) offers developer access under [published plans](https://openrouteservice.org/plans/). ORS_API_KEY remains reserved. No ORS connector is enabled.

### Flight search

[Duffel](https://duffel.com/) offers [flight onboarding](https://duffel.com/docs/guides/getting-started-with-flights), [offer requests](https://duffel.com/docs/api/offer-requests) and [offer fields](https://duffel.com/docs/api/offers). Use the official site to sign up, select Developer test mode and create a test token under Access tokens. Check [pricing](https://duffel.com/pricing) including search fees before any production work. The dashboard registration URL could not be independently loaded here. This project accepts only developer test tokens. No billing or live search is activated.

In the backend PowerShell window before startup

```powershell
$env:DUFFEL_TEST_TOKEN = [Net.NetworkCredential]::new('',(Read-Host 'Duffel test token' -AsSecureString)).Password
.\start-dev.ps1 -BackendOnly
```

Sign in and open Transport. Expand Duffel test flight search. Only explicit searches send IATA codes, adult count, dates and cabin to the Duffel v2 API. A 3-second connection timeout, 12-second overall timeout, 7-second supplier window, 5-second request gap, two-minute bounded cache and ten-minute HTTP 429 cooldown apply. Returned test offers are filtered by route, dates, expiration and price. Fixture tests cover parsing and rejection of unsupported responses. No actual test credential or live response was available. Test offers are never used as authoritative budget figures. Live use would require separately reviewed supplier terms, access and fare revalidation.

### External searches and transport partnerships

Links below open searches outside TripWise. Some links prefill search criteria. They require no key for ordinary navigation. No official authorization for automated inventory access was supplied. No partner-only parameters or unverified booking links are generated. Pricing, free tiers and quotas for partner services must be confirmed during onboarding. No environment variable activates the following link-only providers.

| Search page | Integration or application information |
|---|---|
| [FlixBus](https://www.flixbus.com/) | [Affiliate partners](https://global.flixbus.com/company/partners/affiliate-partners). Affiliate access alone does not establish API entitlement. |
| [Busbud](https://www.busbud.com/) | [Distribution partnership](https://www.busbud.com/en/distribution). Request access directly. |
| [Omio](https://www.omio.com/) | [Affiliate programme](https://www.omio.com/affiliate). Confirm distribution rights separately. |
| [Skopje bus station](https://skopjebus.mk/en/app/lines/) | Local timetable lookup. No public inventory API confirmed. |
| [Deutsche Bahn](https://int.bahn.de/en) and [Trainline](https://www.thetrainline.com/) | Search links. [Trainline partnerships](https://www.thetrainline.com/about-us/partnerships) and [Rail Europe](https://agent.raileurope.com/) require onboarding for distribution. No direct international route assumed. |
| [GTFS](https://gtfs.org/documentation/schedule/reference/) | Public specification. No licensed, current cross-border feed selected. No feed imports or fare inference. |
| [Google Flights](https://www.google.com/travel/flights), [Skyscanner](https://www.skyscanner.com/) and [Wizz Air](https://www.wizzair.com/en-gb) | Manual search links only. See Skyscanner partner requirements above. |
| [Booking.com](https://www.booking.com/) and [Expedia](https://www.expedia.com/) | Booking.com receives city, dates, adults, room count and currency. Expedia opens a manual hotel search. Confirm the property type on the provider site. See Demand and Rapid requirements above. |
| [Airbnb](https://www.airbnb.com/) and [Hostelworld](https://www.hostelworld.com/) | Apartment searches pass the city, country, check-in, check-out and adult count to Airbnb. Hostelworld opens a manual search. Property types and final prices must be confirmed on the provider site. |

### Geography and media

[GeoNames](https://www.geonames.org/login) is used through Open-Meteo. [Wikidata](https://www.wikidata.org/wiki/Wikidata:Data_access) and [OpenTripMap](https://dev.opentripmap.org/) were considered for points of interest. Neither has a connector or configured key. Consult current dataset licensing and provider plans before automated use. City autocomplete and attraction suggestions use the limited local dataset. V6 adds Sofia, Ohrid and Athens with approximate planning coordinates, sample prices and sample ratings. See [Sofia tourism](https://www.visitsofia.bg/), [North Macedonia tourism](https://northmacedonia-timeless.com/eng/things_to_do/senses/touch/archaeology/plaosnik/) and [Visit Greece](https://www.visitgreece.gr/en/experiences/culture/archaeological-sites-monuments/acropolis-of-athens). Additional Unsplash source pages are [Sofia](https://unsplash.com/photos/3QDDixL_FRo), [Ohrid](https://unsplash.com/photos/M0XZ5ZX9h1I) and [Athens](https://unsplash.com/photos/kLT5Lne_ESk). Their thumbnails loaded in Chrome.

### Photo corrections

The demo and offline catalogues use [Aayush Gupta’s Lisbon tram](https://unsplash.com/photos/ljhCEaHYWJ8) and [Konrad Ziemlewski’s rice terraces near Ubud](https://unsplash.com/photos/bWtN6lHJ5H4). Both source pages identify the Unsplash License. The older images showed the Porto waterfront and a Balinese lake temple.

## Accommodation photography

The destination preview gallery uses local destination photographs from the [free Unsplash collection](https://unsplash.com/license). [Photo sources by city](tripwise-frontend/src/stayViews.json) link each file to the photographer’s page. Views are location examples and do not represent inventory, a specific room or a guaranteed view.

[Landmark credits](tripwise-frontend/src/landmarks.json) record the Wikimedia Commons file, author, licence and image URL for each selected landmark. The browser requests thumbnails and crops them visually to fit the card. Follow each image credit for attribution and the [applicable reuse terms](https://commons.wikimedia.org/wiki/Commons:Reusing_content_outside_Wikimedia). No external image search is performed while planning.

[Stay photo credits](tripwise-frontend/src/stayPhotos.json) map each city and accommodation type to a separate local image. The 155 examples come from the [free Unsplash collection](https://unsplash.com/license) and Wikimedia Commons. Commons images link to their original file, author and individual Creative Commons licence. Cards crop the display with CSS and the gallery shows the full frame. Only identified locations have a place caption. Other interiors illustrate a style. The city views are separate from the accommodation and do not confirm any view, inventory or price.

Fallback illustrations for additional destinations are distributed under the [Pexels licence](https://www.pexels.com/license/). These are generic examples, independent of destination or provider listings. Sources include [hotel](https://www.pexels.com/photo/164595/), [apartment](https://www.pexels.com/photo/1571460/), [hostel](https://www.pexels.com/photo/5137980/), [guesthouse](https://www.pexels.com/photo/106399/) and [resort](https://www.pexels.com/photo/261102/).

## Dorm rates

Hostel estimates use a static snapshot of published Hostelz dorm price guides. These are reference amounts per bed per night, independent of room tiers. They do not reflect specific dates or availability. Update the currency, amount and source URL together in `tripwise-backend/src/main/resources/dorm-rates.json`. Both Spring and the offline frontend read this file. A user-entered total takes priority.

- [Rome, Italy](https://www.hostelz.com/hostels/Italy/Rome)
- [Barcelona, Spain](https://www.hostelz.com/hostels/Spain/Barcelona)
- [Prague, Czechia](https://www.hostelz.com/hostels/Czech-Republic/Prague)
- [Innsbruck, Austria](https://www.hostelz.com/hostels/Austria/Innsbruck)
- [Ubud, Indonesia](https://www.hostelz.com/hostels/Indonesia/Ubud)
- [Hurghada, Egypt](https://www.hostelz.com/hostels-in-hurghada-with-private-rooms)
- [New York, United States](https://www.hostelz.com/hostels/USA/New-York/New-York-City)
- [Rio de Janeiro, Brazil](https://www.hostelz.com/hostels-in-rio-de-janeiro-with-private-rooms)
- [Sydney, Australia](https://www.hostelz.com/cheapest-hostels-in-sydney)
- [Kyoto, Japan](https://www.hostelz.com/cheapest-hostels-in-kyoto)
- [Lisbon, Portugal](https://www.hostelz.com/hostels/Portugal/Lisbon)
- [Cape Town, South Africa](https://www.hostelz.com/hostels/South-Africa/Cape-Town)
- [Nice, France](https://www.hostelz.com/best-hostels-nice)
- [Sofia, Bulgaria](https://www.hostelz.com/best-hostels-sofia)
- [Ohrid, North Macedonia](https://www.hostelz.com/hostels-in-ohrid-with-private-rooms)
- [Athens, Greece](https://www.hostelz.com/hostels/Greece/Athens)

## Price guides and expanded catalogue

The shared `price-guides.json` resource records the collection date, currency and public source URL for each published reference. These are snapshots, independent of the chosen dates. No booking or inventory is implied.

- Hostelz dorm starting rates are optional. Typical rates remain the default. User-entered totals take precedence.
- Booking.com city guides supply three-star hotel references and selected four-star, guesthouse, apartment and resort references. Serviced apartments and weekend samples are identified in the interface. Other estimates use the existing model. Room estimates assume two guests per unit, rounded up.
- Skyscanner examples cover selected economy returns. Trainline and FlixBus one-way fares are doubled as a round-trip estimate, with route-specific travel times. Unmatched routes use the distance model. Prices exclude unlisted fees and equipment.
- V9 introduces public outdoor stops and exterior views. Free walks exclude admission, purchases and transfers. Map points, visit lengths, food allowances, local transport and ranking weights are illustrative.

Destination photography comes from the free [Unsplash](https://unsplash.com/license) collection. Image IDs are embedded in the corresponding V9 migration and offline catalogue.
