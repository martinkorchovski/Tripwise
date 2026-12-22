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
    private final TravelData data;
    private final DuffelSearch flights;
    @PostMapping("/flight-search") Object flightSearch(@Valid @RequestBody DuffelSearch.Query query){
        return flights.search(query);
    }
    private final DestinationService cities;
    private final ExchangeService rates;
    record Route(@NotNull @Size(min=2,max=30) List<@Valid @NotNull Point> points){}
    @GetMapping Object status(){return Map.of("services",data.status(),"rates",rates.all(),"duffelTest",flights.enabled());}
    @GetMapping("/places") Object places(@RequestParam String q){return data.search(q);}
    @GetMapping("/weather/{city}") Object weather(@PathVariable long city){
        return data.weather(cities.findById(city)).<Object>map(r->r).orElse(Map.of("unavailable",true));
    }
    @PostMapping("/route") Object route(@Valid @RequestBody Route request){
        return data.route(request.points()).<Object>map(r->r).orElse(Map.of("unavailable",true));
    }
}
