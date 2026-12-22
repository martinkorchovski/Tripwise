package mk.tripwise.service;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import tools.jackson.databind.*;

@Service
public class DuffelSearch implements Providers.ScheduledFlightProvider {
    public record Query(@NotNull @Pattern(regexp="[A-Z]{3}") String origin,
        @NotNull @Pattern(regexp="[A-Z]{3}") String destination,
        @NotNull @FutureOrPresent LocalDate outbound,@NotNull LocalDate inbound,
        @Min(1) @Max(9) int adults,@NotNull @Pattern(regexp="economy|premium_economy|business") String cabin){}
    public record Segment(String carrier,String number,String from,String to,String departure,String arrival){}
    public record Leg(List<Segment> flights,String duration){}
    public record Fare(List<Leg> legs,BigDecimal group,String currency,Instant expires){}
    public record Results(TravelProvider.State status,Instant fetched,List<Fare> fares,String message){}

    private final String token;
    private final ObjectMapper mapper;
    private final HttpClient http=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(3)).build();
    private final Map<Query,Results> cache=new LinkedHashMap<>();
    private Instant retry=Instant.EPOCH;
    public DuffelSearch(ObjectMapper mapper,@Value("${DUFFEL_TEST_TOKEN:}") String token){
        this.mapper=mapper;
        this.token=token;
    }
    public boolean enabled(){return token.startsWith("duffel_test_");}
    private Results unavailable(String reason){
        return new Results(TravelProvider.State.UNAVAILABLE,null,List.of(),reason);
    }
    public Results search(Query q){
        if(!enabled())return unavailable("Duffel test search is not configured.");
        if(q.origin().equals(q.destination())||!q.inbound().isAfter(q.outbound()))
            return unavailable("Choose distinct airports and a later return date.");
        var now=Instant.now();
        synchronized(cache){
            var saved=cache.get(q);
            if(saved!=null&&saved.fetched().plusSeconds(120).isAfter(now)
                &&saved.fares().stream().allMatch(f->f.expires().isAfter(now)))return saved;
            if(retry.isAfter(now))return unavailable("Please wait before searching again.");
            retry=now.plusSeconds(5);
        }
        try{
            var slices=List.of(Map.of("origin",q.origin(),"destination",q.destination(),"departure_date",q.outbound().toString()),
                Map.of("origin",q.destination(),"destination",q.origin(),"departure_date",q.inbound().toString()));
            var data=Map.of("slices",slices,"passengers",Collections.nCopies(q.adults(),Map.of("type","adult")),
                "cabin_class",q.cabin());
            var request=HttpRequest.newBuilder(URI.create("https://api.duffel.com/air/offer_requests?return_offers=true&supplier_timeout=7000"))
                .timeout(Duration.ofSeconds(12)).header("Authorization","Bearer "+token).header("Duffel-Version","v2")
                .header("Accept","application/json").header("Content-Type","application/json")
                .POST(HttpRequest.BodyPublishers.ofByteArray(mapper.writeValueAsBytes(Map.of("data",data)))).build();
            var response=http.send(request,HttpResponse.BodyHandlers.ofByteArray());
            if(response.statusCode()==429){
                synchronized(cache){retry=Instant.now().plusSeconds(600);}
                return unavailable("Duffel rate limit reached. Try later.");
            }
            if(response.statusCode()/100==2&&response.body().length<=16000000){
                var result=parse(mapper.readTree(response.body()),q,Instant.now());
                if(result.status()==TravelProvider.State.DEMONSTRATION)synchronized(cache){
                    if(cache.size()>=24)cache.remove(cache.keySet().iterator().next());
                    cache.put(q,result);
                }
                return result;
            }
        }catch(InterruptedException ex){Thread.currentThread().interrupt();}
        catch(java.io.IOException|RuntimeException ignored){ /* no credentials or provider payload in logs */ }
        return unavailable("Flight search unavailable. Try the external searches.");
    }
    public Results parse(JsonNode root,Query q,Instant now){
        var data=root.path("data");
        if(!data.path("offers").isArray()||!data.path("live_mode").isBoolean()||data.path("live_mode").asBoolean())
            return unavailable("Unsupported response from flight provider.");
        var fares=new ArrayList<Fare>();
        for(var offer:data.path("offers")){
            try{
                if(offer.path("live_mode").asBoolean(true)||offer.path("slices").size()!=2)continue;
                var expires=Instant.parse(offer.path("expires_at").asString(""));
                var price=new BigDecimal(offer.path("total_amount").asString(""));
                var currency=offer.path("total_currency").asString("");
                if(!expires.isAfter(now)||price.signum()<=0||price.scale()>4||price.precision()>14||!currency.matches("[A-Z]{3}"))continue;
                var legs=new ArrayList<Leg>();
                for(var slice:offer.path("slices")){
                    var flights=new ArrayList<Segment>();
                    for(var seg:slice.path("segments")){
                        String from=seg.path("origin").path("iata_code").asString("");
                        String to=seg.path("destination").path("iata_code").asString("");
                        String departure=seg.path("departing_at").asString("");
                        String arrival=seg.path("arriving_at").asString("");
                        LocalDateTime.parse(departure);
                        LocalDateTime.parse(arrival);
                        if(!from.matches("[A-Z]{3}")||!to.matches("[A-Z]{3}"))throw new IllegalArgumentException();
                        var carrier=seg.path("marketing_carrier");
                        flights.add(new Segment(carrier.path("name").asString(""),carrier.path("iata_code").asString("")+
                            seg.path("marketing_carrier_flight_number").asString(""),from,to,departure,arrival));
                    }
                    boolean back=!legs.isEmpty();
                    if(flights.isEmpty()||!flights.getFirst().from().equals(back?q.destination():q.origin())
                       ||!flights.getLast().to().equals(back?q.origin():q.destination())
                       ||!flights.getFirst().departure().startsWith((back?q.inbound():q.outbound()).toString()))
                        throw new IllegalArgumentException();
                    legs.add(new Leg(List.copyOf(flights),slice.path("duration").asString("")));
                }
                fares.add(new Fare(List.copyOf(legs),price,currency,expires));
            }catch(RuntimeException ignored){ /* skip malformed or unrelated offers */ }
            if(fares.size()==15)break;
        }
        return new Results(TravelProvider.State.DEMONSTRATION,now,List.copyOf(fares),
            fares.isEmpty()?"No matching test results.":"Duffel test data only. No real schedules or availability.");
    }
}
