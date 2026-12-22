package mk.tripwise.repository;

import mk.tripwise.model.domain.Attraction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface AttractionRepository extends JpaRepository<Attraction, Long> {
    @Override
    @org.springframework.data.jpa.repository.EntityGraph(attributePaths="destination")
    List<Attraction> findAll();

    @org.springframework.data.jpa.repository.EntityGraph(attributePaths="destination")
    List<Attraction> findByDestinationId(Long destinationId);
}
