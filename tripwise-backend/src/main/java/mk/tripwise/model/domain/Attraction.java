package mk.tripwise.model.domain;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;

@Entity
@Getter @Setter @NoArgsConstructor
public class Attraction {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private String name;

    @Enumerated(EnumType.STRING)
    private Category category;

    private double latitude;
    private double longitude;
    private BigDecimal price;
    private int durationMinutes;
    private double rating;

    @ManyToOne(optional = false)
    private Destination destination;
}