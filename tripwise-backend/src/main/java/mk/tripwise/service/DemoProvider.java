package mk.tripwise.service;

import java.util.*;
import tools.jackson.databind.JsonNode;
import org.springframework.stereotype.Service;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.service.TravelProvider.Option;
import mk.tripwise.service.Providers.Search;
import static mk.tripwise.service.CostService.round;

@Service
public class DemoProvider implements Providers.BusProvider, Providers.TrainProvider, Providers.FlightProvider, Providers.GroundProvider, Providers.AccommodationProvider {
    private final Providers.CurrencyProvider rates;
    private static final JsonNode beds=read("dorm-rates.json");
    static final JsonNode GUIDES=read("price-guides.json");

    public DemoProvider(){this(new ExchangeService(null,1.08,.85,61.5));}

    @org.springframework.beans.factory.annotation.Autowired
    public DemoProvider(Providers.CurrencyProvider rates){
        this.rates=rates;
    }

    private static JsonNode read(String file){
        try(var input=new org.springframework.core.io.ClassPathResource(file).getInputStream()){
            return new tools.jackson.databind.ObjectMapper().readTree(input);
        }catch(java.io.IOException e){throw new IllegalStateException("Cannot read "+file,e);}
    }

    private double convert(JsonNode reference,Search search){
        return reference.get("amount").asDouble()*search.rate()/rates.quote(reference.get("currency").asString()).value();
    }

    Option routeEstimate(Search search,Option model){
        if(!"Demo".equals(model.source()))return model;
        String origin=search.departure().split(",",2)[0].strip().toLowerCase(Locale.ROOT);
        String key=origin+"|"+search.destination()+", "+search.country();
        var fare=GUIDES.path("routes").path(key).get(model.name());
        if(fare==null)return model;
        boolean flight=model.name().equals("Flight");
        var details=search.journey();
        if(flight&&details!=null&&((details.cabin()!=null&&!"Economy".equals(details.cabin()))
            ||!Objects.toString(details.fromAirport(),"").isBlank()||!Objects.toString(details.toAirport(),"").isBlank()))return model;
        double unit=round(convert(fare,search)*(flight?1:2));
        int minutes=fare.has("minutes")?fare.get("minutes").asInt():model.minutes();
        return new Option(model.name(),round(unit*search.travellers()),unit,minutes,0,
            flight?"Published return example":"Published one-way example × 2",null,null,null);
    }

    public List<Option> flights(Search search){
        var details=search.journey();
        double km=search.km();
        double cabin=details==null?1:"Business".equals(details.cabin())?2.5:"Premium".equals(details.cabin())?1.45:1;
        return List.of(ticket("Flight",45+km*.052,120+km/12,search.travellers(),search.rate()*cabin));
    }
    public Option train(double road,int n,double rate){return ticket("Train",18+road*.065,30+road*.65,n,rate);}
    public Option bus(double road,int n,double rate){return ticket("Bus",12+road*.038,25+road*.95,n,rate);}
    public List<Option> ground(double km,TripRequest p,double rate){
        var journeys=new ArrayList<Option>();
        double road=p.roadKm()>0?p.roadKm():km*1.3;
        int n=p.travellers();
        if (km*1.3<=2800) {
            journeys.add(train(km*1.3,n,rate));
            journeys.add(bus(km*1.3,n,rate));
            if("Combined".equals(p.transport()))journeys.add(ticket("Combined",28+km*.06,95+km*.4,n,rate));
        }
        if(road<=2800||p.roadKm()>0){
            double fuel = round(2*road*p.consumption()*p.fuelPrice()/100);
            double total = round(fuel+p.tolls()+p.parking());
            if(n<=5) journeys.add(new Option("Car",total,round(total/n),(int)Math.ceil(road*.8),fuel));
        }
        return journeys;
    }
    public List<Option> stays(Destination d,Search p){
        double rate=p.rate();
        int n=p.travellers();
        var stays = new ArrayList<Option>();
        double band=switch(p.stayLevel()){case "Budget" -> .55; case "Premium" -> 2.4; default -> 1;};
        long nights=java.time.temporal.ChronoUnit.DAYS.between(p.departureDate(),p.returnDate());
        // Dorm beds are priced individually. Room tiers do not change a published bed benchmark.
        String key=d.getName()+", "+d.getCountry();
        var guides=GUIDES.path("stays").path(key);
        var bed=p.lowDorm()?guides.get("low"):beds.get(key);
        if(bed!=null){
            double perBed=round(convert(bed,p));
            double groupNight=round(perBed*n);
            stays.add(new Option("Hostel",round(groupNight*nights),groupNight,0,0,
                p.lowDorm()?"Hostelz starting rate":"Hostelz dorm benchmark",null,null,null));
        }
        Map.of("Hotel",1.0,"Apartment",.85,"Resort",1.6,"Guesthouse",.67).forEach((name,factor)->{
                boolean premium=name.equals("Hotel")&&p.stayLevel().equals("Premium")&&guides.has("Premium");
                var guide=guides.get(premium?"Premium":name);
                double adjustment=premium?1:band;
                double base=guide!=null?convert(guide,p):d.getNightly()*rate*factor;
                double night=round(round(base*adjustment)*((n+1)/2));
                String source=guide==null?"Model estimate":adjustment==1?"Booking.com reference":"Adjusted reference";
                stays.add(new Option(name,round(night*nights),night,0,0,source,null,null,null));
            });
        return stays;
    }
    private Option ticket(String name,double fare,double time,int n,double rate) {
        double unit=round(fare*2*rate);
        return new Option(name,round(unit*n),unit,(int)Math.ceil(time),0);
    }
}

