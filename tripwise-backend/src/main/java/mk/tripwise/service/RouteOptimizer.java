package mk.tripwise.service;

import mk.tripwise.model.domain.Attraction;
import mk.tripwise.util.DistanceUtil;
import org.springframework.stereotype.Service;
import java.util.*;

@Service
public class RouteOptimizer {

    public List<Attraction> optimize(List<Attraction> stops) {
        if (stops.size() < 3) return new ArrayList<>(stops);
        return twoOpt(nearestNeighbor(stops));
    }

    public double totalDistance(List<Attraction> route) {
        double sum = 0;
        for (int i = 0; i < route.size() - 1; i++) {
            sum += DistanceUtil.distance(route.get(i), route.get(i + 1));
        }
        return sum;
    }

    private List<Attraction> nearestNeighbor(List<Attraction> stops) {
        List<Attraction> remaining = new ArrayList<>(stops);
        List<Attraction> route = new ArrayList<>();
        Attraction current = remaining.remove(0);
        route.add(current);
        while (!remaining.isEmpty()) {
            Attraction best = remaining.get(0);
            for (Attraction a : remaining) {
                if (DistanceUtil.distance(current, a) < DistanceUtil.distance(current, best)) {
                    best = a;
                }
            }
            remaining.remove(best);
            route.add(best);
            current = best;
        }
        return route;
    }

    private List<Attraction> twoOpt(List<Attraction> route) {
        List<Attraction> best = new ArrayList<>(route);
        boolean improved = true;
        while (improved) {
            improved = false;
            for (int i = 0; i < best.size() - 1; i++) {
                for (int j = i + 1; j < best.size(); j++) {
                    List<Attraction> candidate = new ArrayList<>(best);
                    Collections.reverse(candidate.subList(i, j + 1));
                    if (totalDistance(candidate) < totalDistance(best) - 1e-9) {
                        best = candidate;
                        improved = true;
                    }
                }
            }
        }

        return best;
    }
}