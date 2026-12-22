package mk.tripwise.service;

import mk.tripwise.model.domain.Attraction;
import mk.tripwise.repository.AttractionRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class AttractionService implements Providers.AttractionProvider {
    private final AttractionRepository repository;

    public AttractionService(AttractionRepository repository) {
        this.repository = repository;
    }

    public List<Attraction> find(Long destinationId) {
        if (destinationId == null) {
            return repository.findAll();
        }
        return repository.findByDestinationId(destinationId);
    }

    public Attraction findById(Long id) {
        return repository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Attraction not found"));
    }
}
