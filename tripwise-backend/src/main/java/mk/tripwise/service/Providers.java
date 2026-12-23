package mk.tripwise.service;

import java.util.*;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.service.TravelProvider.Option;

public final class Providers {
    private Providers(){}
    public interface GeographyProvider {List<Place> search(String q);}
    public interface DestinationProvider {List<Destination> findAll();}
    public interface AttractionProvider {List<Attraction> find(Long destinationId);}
    public interface CurrencyProvider {Rate quote(String currency);}
    public interface WeatherProvider {Optional<ProviderHttp.Result> weather(Destination city);}
    public interface DrivingRouteProvider {Optional<TravelProvider.Road> roundTrip(Point origin, Point destination);}
    public interface RoutingProvider {Optional<ProviderHttp.Result> route(List<Point> points);}
    public record Search(String departure,String destination,String country,java.time.LocalDate departureDate,
        java.time.LocalDate returnDate,int travellers,String currency,TripRequest.Journey journey,
        String accommodation,String stayLevel,double km,double rate,boolean lowDorm){}
    public interface ScheduledFlightProvider {DuffelSearch.Results search(DuffelSearch.Query query);}
    public interface FlightProvider {List<Option> flights(Search search);}
    public interface BusProvider {Option bus(double roadKm,int passengers,double rate);}
    public interface TrainProvider {Option train(double roadKm,int passengers,double rate);}
    public interface GroundProvider {List<Option> ground(double km,TripRequest p,double rate);}
    public interface AccommodationProvider {List<Option> stays(Destination d,Search search);}
    public record Point(@jakarta.validation.constraints.Min(-90) @jakarta.validation.constraints.Max(90) double latitude,
                        @jakarta.validation.constraints.Min(-180) @jakarta.validation.constraints.Max(180) double longitude){}
    public record Place(String name,String country,double latitude,double longitude,String source){}
    public record Rate(double value,String source,String date){}
}
