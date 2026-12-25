package mk.tripwise.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.*;
import mk.tripwise.service.*;
import mk.tripwise.service.Providers.Point;

@RestController @RequestMapping("/providers") @RequiredArgsConstructor
public class ProviderController {
    private final ProviderHttp http;
    private final TravelData data;
    private final DuffelSearch flights;
    @PostMapping("/flight-search") Object flightSearch(@Valid @RequestBody DuffelSearch.Query query){
        return flights.search(query);
    }
    private final DestinationService cities;
    private final ExchangeService rates;
    record Route(Boolean publicRoute,Boolean walking,@NotNull @Size(min=2,max=30) List<@Valid @NotNull Point> points){}
    @GetMapping Object status(){return Map.of("publicRoutes",data.publicRoutes(),"ratesEnabled",rates.enabled(),"checks",http.checks(),"services",data.status(),"rates",rates.all(),"duffelTest",flights.enabled());}
    @GetMapping("/connections")
    Object connections(@RequestParam String from,@RequestParam String to,@RequestParam java.time.LocalDate date){
        return data.connections(from,to,date);
    }
    @GetMapping("/places") Object places(@RequestParam String q){return data.search(q);}
    @GetMapping("/weather/{city}") Object weather(@PathVariable long city){
        return data.weather(cities.findById(city)).<Object>map(r->r).orElse(Map.of("unavailable",true));
    }
    @PostMapping("/route") Object route(@Valid @RequestBody Route request){
        var response=Boolean.TRUE.equals(request.publicRoute())?
            data.publicRoute(request.points(),Boolean.TRUE.equals(request.walking())):data.route(request.points());
        return response.<Object>map(r->r).orElse(Map.of("unavailable",true));
    }
}
