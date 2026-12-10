package mk.tripwise.service;

import mk.tripwise.model.domain.*;
import mk.tripwise.repository.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.math.BigDecimal;
import java.util.*;

@Service
public class PlannerService {
    private static final int MAX_MINUTES_PER_DAY = 8 * 60;

    private final AttractionService attractionService;
    private final TripService tripService;
    private final TripRepository tripRepository;
    private final RouteOptimizer routeOptimizer;

    public PlannerService(AttractionService attractionService, TripService tripService, TripRepository tripRepository, RouteOptimizer routeOptimizer) {
        this.attractionService = attractionService;
        this.tripService = tripService;
        this.tripRepository = tripRepository;
        this.routeOptimizer = routeOptimizer;
    }

    @Transactional
    public Trip generate(Long tripId) {
        Trip trip = tripService.findById(tripId);
        trip.getDays().clear();

        List<Attraction> candidates = new ArrayList<>(attractionService.find(trip.getDestination().getId()));
        candidates.sort(Comparator.comparingDouble((Attraction a) -> score(a, trip)).reversed());

        BigDecimal fixed = BigDecimal.valueOf(25L * trip.getNumberOfDays()).add(BigDecimal.valueOf(40L * Math.max(trip.getNumberOfDays() - 1, 0)));
        BigDecimal remaining = trip.getBudget().subtract(fixed);

        int[] minutesUsed = new int[trip.getNumberOfDays()];
        Map<Integer, List<Attraction>> perDay = new HashMap<>();

        for (Attraction a : candidates) {
            if (a.getPrice().compareTo(remaining) > 0) continue;
            for (int d = 0; d < trip.getNumberOfDays(); d++) {
                if (minutesUsed[d] + a.getDurationMinutes() <= MAX_MINUTES_PER_DAY) {
                    minutesUsed[d] += a.getDurationMinutes();
                    perDay.computeIfAbsent(d, k -> new ArrayList<>()).add(a);
                    remaining = remaining.subtract(a.getPrice());
                    break;
                }
            }
        }

        for (int d = 0; d < trip.getNumberOfDays(); d++) {
            TripDay day = new TripDay();
            day.setDayNumber(d + 1);
            day.setTrip(trip);
            int pos = 0;
            for (Attraction a : routeOptimizer.optimize(perDay.getOrDefault(d, List.of()))) {
                TripActivity activity = new TripActivity();
                activity.setDay(day);
                activity.setAttraction(a);
                activity.setPosition(pos++);
                day.getActivities().add(activity);
            }
            trip.getDays().add(day);
        }

        return tripRepository.save(trip);
    }

    private double score(Attraction a, Trip trip) {
        double interest = trip.getInterests().contains(a.getCategory()) ? 10 : 0;
        double rating = a.getRating() * 2;
        double pricePenalty = a.getPrice().doubleValue() / 10;

        return interest + rating - pricePenalty;
    }
}