package mk.tripwise.controller;

import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.service.*;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/trips")
public class TripController {
    private final TripService tripService;
    private final PlannerService plannerService;
    private final CostService costService;

    public TripController(TripService tripService, PlannerService plannerService, CostService costService) {
        this.tripService = tripService;
        this.plannerService = plannerService;
        this.costService = costService;
    }

    @PostMapping
    public Trip create(@RequestBody TripRequest request) {
        return tripService.create(request);
    }

    @GetMapping
    public List<Trip> findByUser(@RequestParam Long userId) {
        return tripService.findByUser(userId);
    }

    @PostMapping("/{id}/generate")
    public Trip generate(@PathVariable Long id) {
        return plannerService.generate(id);
    }

    @GetMapping("/{id}/summary")
    public TripSummary summary(@PathVariable Long id) {
        return costService.summarize(id);
    }
}