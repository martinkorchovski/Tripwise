package mk.tripwise.model.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import lombok.*;

@Entity
@Getter
@Setter
@NoArgsConstructor
public class TripActivity {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    private int position;

    @JsonIgnore
    @ManyToOne(optional = false)
    @JoinColumn(name="day_id") private TripDay day;

    @ManyToOne(optional = false)
    private Attraction attraction;
}
