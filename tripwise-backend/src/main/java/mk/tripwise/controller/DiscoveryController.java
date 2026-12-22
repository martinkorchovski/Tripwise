package mk.tripwise.controller;

import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.service.RecommendationService;
import org.springframework.web.bind.annotation.*;

@RestController @RequiredArgsConstructor
public class DiscoveryController {
    private final RecommendationService service;
    @PostMapping("/recommendations") Object recommend(@Valid @RequestBody TripRequest request){
        return service.recommend(request);
    }
}
