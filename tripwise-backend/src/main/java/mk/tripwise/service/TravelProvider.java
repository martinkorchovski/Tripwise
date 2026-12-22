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
        public State getStatus(){return name.equals("Car")?State.ESTIMATE:State.DEMONSTRATION;}
        public Option {
            if(!Double.isFinite(total)||!Double.isFinite(unit)||!Double.isFinite(fuel)||
                total<0||unit<0||fuel<0||fuel>total||minutes<0)
                throw new IllegalArgumentException("Invalid estimated price or duration");
        }
    }
    enum State { LIVE, VERIFIED_ROUTING_DATA, ESTIMATE, DEMONSTRATION, EXTERNAL_SEARCH, UNAVAILABLE }
    record Road(double outboundKm,double returnKm,int outboundMinutes,int returnMinutes,
                tools.jackson.databind.JsonNode geometry,Providers.Point destination,java.time.Instant fetched){
        public State getStatus(){return State.VERIFIED_ROUTING_DATA;}
    }
    record Offers(List<Option> journeys, List<Option> stays, String source,Road road) {}
    Offers offers(TripRequest request, Destination destination, double rate);
}
