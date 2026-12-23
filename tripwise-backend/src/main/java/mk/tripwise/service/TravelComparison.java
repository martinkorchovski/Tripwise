package mk.tripwise.service;

import java.util.*;
import org.springframework.stereotype.Service;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.util.DistanceUtil;
import mk.tripwise.service.Providers.*;

@Service

public class TravelComparison implements TravelProvider {
    private final FlightProvider flights;
    private final GroundProvider transport;
    private final AccommodationProvider rooms;
    private final DrivingRouteProvider routing;
    @org.springframework.beans.factory.annotation.Autowired
    public TravelComparison(FlightProvider flights,GroundProvider transport,AccommodationProvider rooms,DrivingRouteProvider routing){
        this.flights=flights;
        this.transport=transport;
        this.rooms=rooms;
        this.routing=routing;
    }
    public TravelComparison(FlightProvider flights,GroundProvider transport,AccommodationProvider rooms){
        this(flights,transport,rooms,(a,b)->Optional.empty());
    }
    private static final Map<String,double[]> ORIGINS = Map.of(
        "skopje",new double[]{41.998,21.425}, "london",new double[]{51.51,-.13},
        "paris",new double[]{48.86,2.35}, "berlin",new double[]{52.52,13.4},
        "rome",new double[]{41.9,12.49}, "new york",new double[]{40.71,-74.01},
        "madrid",new double[]{40.42,-3.7}, "vienna",new double[]{48.21,16.37});
    public Offers offers(TripRequest p, Destination d, double rate) {
        String city=p.departure().split(",",2)[0].strip().toLowerCase(Locale.ROOT);
        var origin = ORIGINS.get(city);
        var coords=DemoProvider.GUIDES.path("coords").get(city);
        if(coords!=null)origin=new double[]{coords.get(0).asDouble(),coords.get(1).asDouble()};
        var details=p.journey();
        if(details!=null && details.latitude()!=null && details.longitude()!=null)
            origin=new double[]{details.latitude(),details.longitude()};
        double km = origin == null ? 1800 : DistanceUtil.haversine(origin[0],origin[1],d.getLatitude(),d.getLongitude());
        var search=new Search(p.departure(),d.getName(),d.getCountry(),p.startDate(),
            p.startDate().plusDays(p.days()-1),p.travellers(),p.currency(),p.journey(),p.stay(),p.stayLevel(),km,rate,
            p.prices()!=null&&Objects.equals(p.prices().destinationId(),d.getId())&&Boolean.TRUE.equals(p.prices().lowDorm()));
        var journeys=new ArrayList<>(transport.ground(km,p,rate));
        // Only send a chosen city pair to a configured router. A manual road distance takes priority.
        Road road=null;
        if(origin!=null&&p.destinationId()!=null&&p.roadKm()==0&&p.travellers()<=5){
            var from=new Point(origin[0],origin[1]);
            var to=new Point(d.getLatitude(),d.getLongitude());
            var request=org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
            String key="tripwise.road."+from+"."+to;
            if(request!=null&&request.getAttribute(key,0) instanceof Optional<?> cached){
                road=(Road)cached.orElse(null);
            } else {
                var result=routing.roundTrip(from,to);
                if(request!=null)request.setAttribute(key,result,0);
                road=result.orElse(null);
            }
            if(road!=null){
                journeys.removeIf(o->o.name().equals("Car"));
                double fuel=CostService.round((road.outboundKm()+road.returnKm())*p.consumption()*p.fuelPrice()/100);
                double total=CostService.round(fuel+p.tolls()+p.parking());
                journeys.add(new Option("Car",total,CostService.round(total/p.travellers()),road.outboundMinutes(),
                    fuel,"OSRM road network · estimated costs",road.fetched(),null,null));
            }
        }
        journeys.addAll(flights.flights(search));
        if(transport instanceof DemoProvider demo)
            journeys.replaceAll(option->demo.routeEstimate(search,option));
        if(km<5&&p.roadKm()==0){
            journeys.clear();
            journeys.add(new Option("Local",0,0,0,0));
        }
        var stays=new ArrayList<>(rooms.stays(d,search));
        journeys.sort(Comparator.comparingDouble(Option::total));
        stays.sort(Comparator.comparingDouble(Option::unit));
        return new Offers(journeys,stays,"Estimates · connections and central stays unverified · "+
            (origin==null?"unknown origin, assumed 1800 km":Math.round(km)+" km straight line"),road);
    }
}
