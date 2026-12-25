package mk.tripwise.service;

import java.util.*;
import org.springframework.stereotype.Service;
import java.math.BigDecimal;
import java.math.RoundingMode;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.service.TravelProvider.*;

@Service
public class CostService {
    private final TravelProvider provider;
    private final Providers.CurrencyProvider rates;

    @org.springframework.beans.factory.annotation.Autowired
    public CostService(TravelProvider provider,Providers.CurrencyProvider rates){
        this.provider=provider;
        this.rates=rates;
    }
    private String saving(List<Option> options,Option current,TripRequest p){
        return options.stream().filter(o->!o.name().equals("Combined")&&!o.name().equals(current.name())&&o.total()<current.total())
            .min(Comparator.comparingDouble(Option::total))
            .map(o->o.name()+" could save "+round(current.total()-o.total())+" "+p.currency()+" before reserve. ")
            .orElse("");
    }
    public static double round(double amount) {return BigDecimal.valueOf(amount).setScale(2,RoundingMode.HALF_UP).doubleValue();}
    public record Summary(Map<String,Double> costs, double total, double remaining, double percent,
                          double daily, double perPerson, Option journey, Option stay, Offers offers, String warning,Providers.Rate exchange) {}
    public double tickets(TripRequest p, Attraction a) {
        return round(a.getPrice().doubleValue()*rates.quote(p.currency()).value()*p.travellers());
    }
    private Option choose(List<Option> options,String name) {
        return options.stream().filter(o->o.name().equals(name)).findFirst().orElse(options.getFirst());
    }
    public List<Double> daily(Summary s,List<PlannerService.Day> days) {
        var totals=new ArrayList<Double>();
        // Distribute whole cents. Reconcile each category independently, including day trips.
        long travel=Math.round(s.journey().total()*100);
        long stay=Math.round(s.stay().total()*100);
        long recurring=Math.round(s.total()*100)-travel-Math.round(s.stay().total()*100)
            -Math.round(s.costs().get("Tickets")*100);
        for(int i=0;i<days.size();i++){
            long cents=recurring/days.size()+(i<recurring%days.size()?1:0);
            if(i==0)cents+=travel/2;
            if(i==days.size()-1)cents+=travel-travel/2;
            else cents+=stay/(days.size()-1)+(i<stay%(days.size()-1)?1:0);
            totals.add(round(cents/100d+days.get(i).tickets()));
        }
        return totals;
    }
    public boolean fits(TripRequest p,Summary current,double addedTickets) {
        double subtotal=round(current.total()-current.costs().get("Reserve")+addedTickets);
        return addedTickets==0||round(subtotal+round(subtotal*p.contingency()/100))<=p.budget();
    }
    private Option entered(Option option,double total,int units){
        return new Option(option.name(),total,round(total/units),option.minutes(),0,
            "User entered",null,null,null);
    }
    public Summary summary(TripRequest p,Destination d,double tickets) {
        double rate=rates.quote(p.currency()).value();
        var offers=provider.offers(p,d,rate);
        var journey=choose(offers.journeys(),p.transport());
        if(p.transport().equals("Any")){
            int maxMinutes=Math.min(720,240*p.days());
            journey=offers.journeys().stream().filter(o->o.minutes()<=maxMinutes && (!o.name().equals("Car")||offers.road()==null||offers.road().returnMinutes()<=maxMinutes))
                .findFirst().orElseGet(()->offers.journeys().stream()
                    .min(Comparator.comparingInt(Option::minutes)).orElseThrow());
        }
        var stay=choose(offers.stays(),p.stay());
        var custom=p.prices();
        if(custom!=null&&Objects.equals(custom.destinationId(),d.getId())){
            if(custom.travelTotal()!=null&&journey.name().equals(custom.transport()))
                journey=entered(journey,custom.travelTotal(),p.travellers());
            if(p.days()>1&&custom.stayTotal()!=null&&stay.name().equals(custom.stay()))
                stay=entered(stay,custom.stayTotal(),p.days()-1);
        }
        var costs=new LinkedHashMap<String,Double>();
        costs.put("Return travel excluding fuel",round(journey.total()-journey.fuel()));
        costs.put("Fuel",journey.fuel());
        costs.put("Accommodation",stay.total());
        costs.put("Food",round(d.getFood()*rate*p.travellers()*p.days()));
        costs.put("Local travel",round(d.getLocalCost()*rate*p.travellers()*p.days()));
        costs.put("Tickets",round(tickets));
        costs.put("Extras",round(p.extras()));
        double subtotal=round(costs.values().stream().mapToDouble(Double::doubleValue).sum());
        costs.put("Reserve",round(subtotal*p.contingency()/100));
        double total=round(subtotal+costs.get("Reserve"));
        String warning=!p.transport().equals("Any")&&!p.transport().equals(journey.name())?
            "Requested transport unavailable. Estimated "+journey.name()+" instead. ":"";
        if(offers.source().contains("unknown origin"))warning+="Origin distance unknown. Travel uses a sample 1,800 km each way. Select a recognised city for a better estimate. ";
        if(journey.minutes()*2>p.days()*600)warning+="Travel may take most of this trip. Consider a longer stay or another route. ";
        if(total>p.budget()){
            var grouped=new LinkedHashMap<>(costs);
            grouped.remove("Return travel excluding fuel");
            grouped.remove("Fuel");
            grouped.put("Transport",journey.total());
            warning+=Collections.max(grouped.entrySet(),Map.Entry.comparingByValue()).getKey()+
                " is the largest expense. "+saving(offers.journeys(),journey,p)+saving(offers.stays(),stay,p);
        }
        return new Summary(costs,total,round(p.budget()-total),round(total*100/p.budget()),
            round(total/p.days()),round(total/p.travellers()),journey,stay,offers,warning,rates.quote(p.currency()));
    }
}
