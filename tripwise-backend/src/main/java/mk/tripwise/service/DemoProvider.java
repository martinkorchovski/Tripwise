package mk.tripwise.service;

import java.util.*;
import org.springframework.stereotype.Service;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.service.TravelProvider.Option;
import mk.tripwise.service.Providers.Search;
import static mk.tripwise.service.CostService.round;

@Service
public class DemoProvider implements Providers.BusProvider, Providers.TrainProvider, Providers.FlightProvider, Providers.GroundProvider, Providers.AccommodationProvider {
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
        Map.of("Hotel",1.0,"Hostel",.42,"Apartment",.85,"Resort",1.6,"Guesthouse",.67).forEach((name,factor)->{
                double night=round(rate*d.getNightly()*band*factor*(name.equals("Hostel")?n:(n+1)/2));
                stays.add(new Option(name,round(night*(java.time.temporal.ChronoUnit.DAYS.between(p.departureDate(),p.returnDate()))),night,0,0));
            });
        return stays;
    }
    private Option ticket(String name,double fare,double time,int n,double rate) {
        double unit=round(fare*2*rate);
        return new Option(name,round(unit*n),unit,(int)Math.ceil(time),0);
    }
}

