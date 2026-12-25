package mk.tripwise;

import java.time.*;
import java.util.*;
import tools.jackson.databind.ObjectMapper;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import mk.tripwise.service.*;
import mk.tripwise.model.domain.Destination;

public class ProviderTest {
    final ObjectMapper json=new ObjectMapper();
    final ProviderHttp offline=new ProviderHttp(json) {
        public Optional<Result> get(String url,Duration ttl){return Optional.empty();}
    };
    @Test void timetableOnlyIncludesRequestedDateAndValidStations(){
        var date=LocalDate.now().plusDays(1);
        var stub=new ProviderHttp(json){
            public Optional<Result> get(String url,Duration ttl){
                assertTrue(url.contains("from=Zurich+HB&to=Milan&date="));
                var rows=json.readTree("""
                    {"connections":[{},{"from":{"station":{"name":"Zurich HB"},"departure":"%sT08:10:00+0100"},
                    "to":{"station":{"name":"Milano Centrale"},"arrival":"%sT12:25:00+0100"},"transfers":1}]}
                    """.formatted(date,date));
                return Optional.of(new Result(rows,Instant.now()));
            }
        };
        var service=new TravelData(stub,false,"");
        assertEquals(1,service.connections("Zurich HB","Milan",date).connections().size());
        assertTrue(service.connections("Zurich HB","Milan",date.plusDays(1)).connections().isEmpty());
        assertThrows(org.springframework.web.server.ResponseStatusException.class,()->service.connections(" ","Milan",date));
    }
    @Test void failedCallsAreSafe(){
        var service=new TravelData(offline,true,"http://localhost:5000");
        assertTrue(service.search("München").isEmpty());
        assertTrue(service.weather(new Destination()).isEmpty());
        assertTrue(service.publicRoute(List.of(new Providers.Point(4,3),new Providers.Point(5,3)),true).isEmpty());
        assertTrue(service.route(List.of(new Providers.Point(4,3),new Providers.Point(5,3))).isEmpty());
        assertThrows(IllegalArgumentException.class,()->new TravelData(offline,true,"http://untrusted.invalid"));
    }
    @Test void rejectStaleRates(){
        var rates=new ExchangeService(offline);
        var rows=json.readTree("""
            [{"quote":"CHF","base":"EUR","date":"2026-02-01","rate":0.9},
             {"quote":"USD","base":"EUR","date":"2025-02-01","rate":1},
             {"quote":"JPY","base":"EUR","date":"2026-02-01","rate":-1}]
            """);
        assertEquals(Set.of("CHF"),rates.parse(rows,LocalDate.of(2026,2,2)).keySet());
        assertEquals(10,rates.all().size());
        assertEquals("Frankfurter snapshot",rates.quote("RSD").source());
    }
    @Test void roundTripUsesBothLegsAndSharedExpenses(){
        var stub=new ProviderHttp(json){
            public Optional<Result> get(String url,Duration ttl){
                assertTrue(url.contains("/route/v1/driving/21.425,41.998;14.42,50.08;21.425,41.998?"));
                return Optional.of(new Result(json.readTree("""
                    {"code":"Ok","waypoints":[{"distance":5},{"distance":9},{"distance":5}],"routes":[{"distance":2500000,"duration":100000,
                    "legs":[{"distance":1200000,"duration":48000},{"distance":1300000,"duration":52000}],
                    "geometry":{"type":"LineString","coordinates":[[21.425,41.998],[14.42,50.08],[21.425,41.998]]}}]}
                    """),Instant.now()));
            }
        };
        var data=new TravelData(stub,false,"http://localhost:5000");
        var demo=new DemoProvider();
        var comparison=new TravelComparison(demo,demo,demo,data);
        var city=new Destination();
        city.setName("Prague");city.setCountry("Czech Republic");city.setLatitude(50.08);city.setLongitude(14.42);
        var p=new mk.tripwise.model.dto.TripRequest(3L,"Skopje, North Macedonia",LocalDate.now(),5,2,1500,"EUR",
            Set.of(mk.tripwise.model.domain.Category.ART),"Culture","Any","Balanced","Car","Hotel",false,
            0,7,2,10,5,0,0,null);
        var summary=new CostService(comparison,new ExchangeService(null)).summary(p,city,0);
        assertEquals(350,summary.journey().fuel());
        assertEquals(365,summary.total());
        assertEquals(182.5,summary.journey().unit());
        assertEquals(800,summary.journey().minutes());
        assertEquals(867,summary.offers().road().returnMinutes());
        assertEquals(TravelProvider.State.VERIFIED_ROUTING_DATA,summary.offers().road().getStatus());
        assertNull(new TravelComparison(demo,demo,demo).offers(p,city,1).road());
    }
    @Test void testFlightAdapterRejectsLiveTokensAndInvalidOffers(){
        var adapter=new DuffelSearch(json,"unconfigured");
        var now=Instant.parse("2026-01-01T00:00:00Z");
        var q=new DuffelSearch.Query("SKP","PRG",LocalDate.parse("2027-04-01"),LocalDate.parse("2027-04-05"),2,"economy");
        assertFalse(adapter.enabled());
        assertEquals(TravelProvider.State.UNAVAILABLE,adapter.search(q).status());
        assertTrue(adapter.parse(json.createObjectNode(),q,now).fares().isEmpty());
        var fixture=json.readTree("""
            {"data":{"live_mode":false,"offers":[{"live_mode":false,"total_amount":"255.20","total_currency":"EUR",
            "expires_at":"2026-01-02T00:00:00Z","slices":[
            {"segments":[{"origin":{"iata_code":"SKP"},"destination":{"iata_code":"PRG"},
              "departing_at":"2027-04-01T07:00:00","arriving_at":"2027-04-01T09:00:00"}]},
            {"segments":[{"origin":{"iata_code":"PRG"},"destination":{"iata_code":"SKP"},
              "departing_at":"2027-04-05T11:00:00","arriving_at":"2027-04-05T13:00:00"}]}]}]}}
            """);
        assertEquals(1,adapter.parse(fixture,q,now).fares().size());
        assertTrue(adapter.parse(fixture,q,now.plusSeconds(90000)).fares().isEmpty());
    }
    @Test void authenticationWindow(){
        var throttle=new AuthThrottle();
        for(int i=0;i<20;i++)assertTrue(throttle.allowed("address",100));
        assertFalse(throttle.allowed("address",101));
        assertTrue(throttle.allowed("address",61000));
    }
}
