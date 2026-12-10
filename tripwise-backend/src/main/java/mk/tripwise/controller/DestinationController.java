package mk.tripwise.controller;

import mk.tripwise.model.domain.Destination;
import mk.tripwise.repository.DestinationRepository;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/destinations")
public class DestinationController {
    private final DestinationRepository repository;

    public DestinationController(DestinationRepository repository) {
        this.repository = repository;
    }

    @GetMapping
    public List<Destination> findAll() {
        return repository.findAll();
    }
}