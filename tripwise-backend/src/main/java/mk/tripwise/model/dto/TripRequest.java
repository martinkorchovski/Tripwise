package mk.tripwise.model.dto;

import lombok.*;
import mk.tripwise.model.domain.Category;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Set;

@Getter
@Setter
public class TripRequest {
    private Long userId;
    private Long destinationId;
    private LocalDate startDate;
    private int numberOfDays;
    private BigDecimal budget;
    private Set<Category> interests;
}