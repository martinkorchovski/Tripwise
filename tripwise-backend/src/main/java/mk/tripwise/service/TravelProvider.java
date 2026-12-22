package mk.tripwise.service;

import java.util.List;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.model.dto.TripRequest;

public interface TravelProvider {
    record FlightDetails(String carrier,int stops,java.time.OffsetDateTime departure,
                         java.time.OffsetDateTime arrival){}
    record StayDetails(String property,String location,Double centreKm,Double rating,boolean verifiedAvailable){}
    record Option(String name,double total,double unit,int minutes,double fuel,String source,
                  java.time.Instant fetched,FlightDetails flight,StayDetails accommodation) {
        Option(String name,double total,double unit,int minutes,double fuel){
            this(name,total,unit,minutes,fuel,"Demo",null,null,null);
        }
        public Option {
            if(!Double.isFinite(total)||!Double.isFinite(unit)||!Double.isFinite(fuel)||
                total<0||unit<0||fuel<0||fuel>total||minutes<0)
                throw new IllegalArgumentException("Invalid estimated price or duration");
        }
    }
    record Offers(List<Option> journeys, List<Option> stays, String source) {}
    Offers offers(TripRequest request, Destination destination, double rate);
}
