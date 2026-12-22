package mk.tripwise.service;

import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.beans.factory.annotation.Value;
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
    public CostService(TravelProvider provider,double usd,double gbp,double mkd){
        this(provider,new ExchangeService(null,usd,gbp,mkd));
    }
    public static double round(double amount) {return Math.round(amount*100)/100d;}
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
        double recurring=s.total()-s.journey().total()-s.stay().total()-s.costs().get("Tickets");
        double outstanding=s.total();
        for(int i=0;i<days.size();i++) {
            // Allocate half the return journey on departure and the rest on the last day.
            double amount=round(recurring/days.size()+days.get(i).tickets()+s.stay().unit()
                +(i==0?s.journey().total()/2:0));
            if(i==days.size()-1) amount=round(outstanding);
            totals.add(amount);
            outstanding-=amount;
        }
        return totals;
    }
    public boolean fits(TripRequest p,Summary current,double addedTickets) {
        double subtotal=round(current.total()-current.costs().get("Reserve")+addedTickets);
        return round(subtotal+round(subtotal*p.contingency()/100))<=p.budget();
    }
    public Summary summary(TripRequest p,Destination d,double tickets) {
        double rate=rates.quote(p.currency()).value();
        var offers=provider.offers(p,d,rate);
        var journey=choose(offers.journeys(),p.transport());
        var stay=choose(offers.stays(),p.stay());
        var costs=new LinkedHashMap<String,Double>();
        costs.put("Return travel excluding fuel",round(journey.total()-journey.fuel()));
        costs.put("Fuel",journey.fuel());
        costs.put("Accommodation",stay.total());
        costs.put("Food",round(d.getFood()*rate*p.travellers()*p.days()));
        costs.put("Local travel",round(d.getLocalCost()*rate*p.travellers()*p.days()));
        costs.put("Tickets",round(tickets));
        costs.put("Extras",p.extras());
        double subtotal=costs.values().stream().mapToDouble(Double::doubleValue).sum();
        costs.put("Reserve",round(subtotal*p.contingency()/100));
        double total=round(subtotal+costs.get("Reserve"));
        String warning=!p.transport().equals("Any")&&!p.transport().equals(journey.name())?
            "Requested transport unavailable. Estimated "+journey.name()+" instead. ":"";
        if(total>p.budget()) warning+=Collections.max(costs.entrySet(),Map.Entry.comparingByValue()).getKey()+
            " is the largest expense. Try "+offers.journeys().getFirst().name()+", a "+
            offers.stays().getFirst().name()+" stay, free sights or fewer days.";
        return new Summary(costs,total,round(p.budget()-total),round(total*100/p.budget()),
            round(total/p.days()),round(total/p.travellers()),journey,stay,offers,warning,rates.quote(p.currency()));
    }
}
