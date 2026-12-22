package mk.tripwise.repository;
import org.springframework.data.jpa.repository.JpaRepository;
import mk.tripwise.model.domain.Style;
public interface StyleRepository extends JpaRepository<Style,String> {}
