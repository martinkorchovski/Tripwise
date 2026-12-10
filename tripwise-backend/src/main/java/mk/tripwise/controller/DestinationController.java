package mk.tripwise.controller;

import mk.tripwise.model.domain.Destination;
import mk.tripwise.service.DestinationService;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/destinations")
public class DestinationController {
    private final DestinationService service;

    public DestinationController(DestinationService service) {
        this.service = service;
    }

    @GetMapping
    public List<Destination> findAll() {
        return service.findAll();
    }
}