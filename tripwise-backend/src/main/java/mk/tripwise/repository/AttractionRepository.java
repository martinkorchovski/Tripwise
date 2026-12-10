package mk.tripwise.repository;

import mk.tripwise.model.domain.Attraction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttractionRepository extends JpaRepository<Attraction, Long> {
    List<Attraction> findByDestinationId(Long destinationId);
}