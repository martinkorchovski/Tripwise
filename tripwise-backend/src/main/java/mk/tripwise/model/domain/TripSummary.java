package mk.tripwise.model.domain;

import lombok.*;
import java.math.BigDecimal;
import java.util.List;

@Getter
@AllArgsConstructor
public class TripSummary {
    private Long tripId;
    private BigDecimal budget;
    private BigDecimal tickets;
    private BigDecimal food;
    private BigDecimal accommodation;
    private BigDecimal transport;
    private BigDecimal total;
    private BigDecimal remaining;
    private List<DaySummary> days;

    @Getter
    @AllArgsConstructor
    public static class DaySummary {
        private int dayNumber;
        private int totalMinutes;
        private double distanceKm;
    }
}