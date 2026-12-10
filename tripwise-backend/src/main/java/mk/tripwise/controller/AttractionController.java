package mk.tripwise.controller;

import mk.tripwise.model.domain.Attraction;
import mk.tripwise.service.AttractionService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/attractions")
public class AttractionController {
    private final AttractionService service;

    public AttractionController(AttractionService service) {
        this.service = service;
    }

    @GetMapping
    public List<Attraction> find(@RequestParam(required = false) Long destinationId) {
        return service.find(destinationId);
    }
}