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
    @Test void failedCallsAreSafe(){
        var service=new TravelData(offline,true,"http://localhost:5000");
        assertTrue(service.search("München").isEmpty());
        assertTrue(service.weather(new Destination()).isEmpty());
        assertTrue(service.route(List.of(new Providers.Point(4,3),new Providers.Point(5,3))).isEmpty());
        assertThrows(IllegalArgumentException.class,()->new TravelData(offline,true,"http://untrusted.invalid"));
    }
    @Test void rejectStaleRates(){
        var rates=new ExchangeService(offline,1.08,.85,61.5);
        var rows=json.readTree("""
            [{"quote":"CHF","base":"EUR","date":"2026-02-01","rate":0.9},
             {"quote":"USD","base":"EUR","date":"2025-02-01","rate":1},
             {"quote":"JPY","base":"EUR","date":"2026-02-01","rate":-1}]
            """);
        assertEquals(Set.of("CHF"),rates.parse(rows,LocalDate.of(2026,2,2)).keySet());
        assertEquals(10,rates.all().size());
        assertEquals("Demo rate",rates.quote("RSD").source());
    }
    @Test void authenticationWindow(){
        var throttle=new AuthThrottle();
        for(int i=0;i<20;i++)assertTrue(throttle.allowed("address",100));
        assertFalse(throttle.allowed("address",101));
        assertTrue(throttle.allowed("address",61000));
    }
}
