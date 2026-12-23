package mk.tripwise.model.domain;

import jakarta.persistence.*;
import lombok.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
public class Trip {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(optional = false)
    private User user;

    @ManyToOne(optional = false)
    private Destination destination;

    @Column(length=80) private String title;
    private LocalDate startDate;
    private int numberOfDays;
    private BigDecimal budget;

    @ElementCollection @CollectionTable(name="trip_interests",joinColumns=@JoinColumn(name="trip_id"))
    @Enumerated(EnumType.STRING)
    private Set<Category> interests = new HashSet<>();

    @OneToMany(mappedBy = "trip", cascade = CascadeType.ALL, orphanRemoval = true)
    @OrderBy("dayNumber")
    private List<TripDay> days = new ArrayList<>();
    @Column(length=4000)
    private String preferences;
    @Version private Long revision;
}
