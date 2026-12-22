package mk.tripwise.model.domain;
import jakarta.persistence.*;
import lombok.*;
@Entity @Getter @Setter
public class Style {
    @Id private String name;
}
