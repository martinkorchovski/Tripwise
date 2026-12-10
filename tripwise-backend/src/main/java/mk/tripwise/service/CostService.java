package mk.tripwise.service;

import mk.tripwise.model.domain.*;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.util.*;

@Service
public class CostService {
    private static final BigDecimal FOOD_PER_DAY = new BigDecimal("25");
    private static final BigDecimal ACCOMMODATION_PER_NIGHT = new BigDecimal("40");
    private static final BigDecimal TRANSPORT_PER_KM = new BigDecimal("0.50");

    private final TripService tripService;
    private final RouteOptimizer routeOptimizer;

    public CostService(TripService tripService, RouteOptimizer routeOptimizer) {
        this.tripService = tripService;
        this.routeOptimizer = routeOptimizer;
    }

    public TripSummary summarize(Long tripId) {
        Trip trip = tripService.findById(tripId);

        BigDecimal tickets = BigDecimal.ZERO;
        double totalKm = 0;
        List<TripSummary.DaySummary> daySummaries = new ArrayList<>();

        for (TripDay day : trip.getDays()) {
            List<Attraction> route = new ArrayList<>();
            int minutes = 0;
            for (TripActivity activity : day.getActivities()) {
                Attraction a = activity.getAttraction();
                route.add(a);
                minutes += a.getDurationMinutes();
                tickets = tickets.add(a.getPrice());
            }
            double km = routeOptimizer.totalDistance(route);
            totalKm += km;
            daySummaries.add(new TripSummary.DaySummary(day.getDayNumber(), minutes, round(km)));
        }

        int days = trip.getNumberOfDays();
        BigDecimal food = FOOD_PER_DAY.multiply(BigDecimal.valueOf(days));
        BigDecimal accommodation = ACCOMMODATION_PER_NIGHT.multiply(BigDecimal.valueOf(Math.max(days - 1, 0)));
        BigDecimal transport = TRANSPORT_PER_KM.multiply(BigDecimal.valueOf(totalKm))
                .setScale(2, java.math.RoundingMode.HALF_UP);
        BigDecimal total = tickets.add(food).add(accommodation).add(transport);

        return new TripSummary(trip.getId(), trip.getBudget(), tickets, food, accommodation,
                transport, total, trip.getBudget().subtract(total), daySummaries);
    }

    private double round(double v) {
        return Math.round(v * 100.0) / 100.0;
    }
}