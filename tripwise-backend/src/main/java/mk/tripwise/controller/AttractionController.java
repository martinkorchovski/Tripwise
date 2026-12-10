package mk.tripwise.controller;

import mk.tripwise.model.domain.Attraction;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.repository.AttractionRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/attractions")
public class AttractionController {
    private final AttractionRepository repository;

    public AttractionController(AttractionRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Attraction> find(@RequestParam(required = false) Long destinationId) {
        if (destinationId == null) {
            return repository.findAll();
        }
        return repository.findByDestinationId(destinationId);
    }

}
