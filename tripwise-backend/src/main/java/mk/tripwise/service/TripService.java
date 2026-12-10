package mk.tripwise.service;

import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.repository.TripRepository;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import java.util.List;

@Service
public class TripService {
    private final TripRepository tripRepository;
    private final UserService userService;
    private final DestinationService destinationService;

    public TripService(TripRepository tripRepository,
                       UserService userService,
                       DestinationService destinationService) {
        this.tripRepository = tripRepository;
        this.userService = userService;
        this.destinationService = destinationService;
    }

    public Trip create(TripRequest request) {
        Trip trip = new Trip();
        trip.setUser(userService.findById(request.getUserId()));
        trip.setDestination(destinationService.findById(request.getDestinationId()));
        trip.setStartDate(request.getStartDate());
        trip.setNumberOfDays(request.getNumberOfDays());
        trip.setBudget(request.getBudget());
        trip.setInterests(request.getInterests());

        return tripRepository.save(trip);
    }

    public List<Trip> findByUser(Long userId) {
        return tripRepository.findByUserId(userId);
    }

    public Trip findById(Long id) {
        return tripRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Trip not found"));
    }
}