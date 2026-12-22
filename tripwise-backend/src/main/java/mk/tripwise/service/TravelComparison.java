package mk.tripwise.service;

import java.util.*;
import org.springframework.stereotype.Service;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.util.DistanceUtil;
import mk.tripwise.service.Providers.*;

@Service
@lombok.RequiredArgsConstructor
public class TravelComparison implements TravelProvider {
    private final FlightProvider flights;
    private final GroundProvider transport;
    private final AccommodationProvider rooms;
    private static final Map<String,double[]> ORIGINS = Map.of(
        "skopje",new double[]{41.998,21.425}, "london",new double[]{51.51,-.13},
        "paris",new double[]{48.86,2.35}, "berlin",new double[]{52.52,13.4},
        "rome",new double[]{41.9,12.49}, "new york",new double[]{40.71,-74.01},
        "madrid",new double[]{40.42,-3.7}, "vienna",new double[]{48.21,16.37});
    public Offers offers(TripRequest p, Destination d, double rate) {
        var origin = ORIGINS.get(p.departure().split(",",2)[0].strip().toLowerCase(Locale.ROOT));
        var details=p.journey();
        if(details!=null && details.latitude()!=null && details.longitude()!=null)
            origin=new double[]{details.latitude(),details.longitude()};
        double km = origin == null ? 1800 : DistanceUtil.haversine(origin[0],origin[1],d.getLatitude(),d.getLongitude());
        var search=new Search(p.departure(),d.getName(),d.getCountry(),p.startDate(),
            p.startDate().plusDays(p.days()-1),p.travellers(),p.currency(),p.journey(),p.stay(),km,rate);
        var journeys=new ArrayList<>(transport.ground(km,p,rate));
        journeys.addAll(flights.flights(search));
        var stays=new ArrayList<>(rooms.stays(d,search));
        journeys.sort(Comparator.comparingDouble(Option::total));
        stays.sort(Comparator.comparingDouble(Option::unit));
        return new Offers(journeys,stays,"Estimates · connections and central stays unverified · "+
            (origin==null?"unknown origin, assumed 1800 km":Math.round(km)+" km straight line"));
    }
}
