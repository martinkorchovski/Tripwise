package mk.tripwise.service;

import java.util.*;
import java.util.stream.*;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.TripRequest;
import mk.tripwise.util.DistanceUtil;
import static mk.tripwise.service.CostService.round;

@Service @RequiredArgsConstructor
public class PlannerService {
    private final RouteOptimizer routes;
    private final CostService costs;

    public record Stop(Long id,String name,Category category,double latitude,double longitude,
                       int durationMinutes,double rating,double tickets,int travelMinutes) {}
    public record Day(List<Stop> activities,double distanceKm,int travelMinutes,int minutes,double tickets) {}
    public record Plan(List<Day> days,CostService.Summary summary,List<Double> dailyCosts) {}

    public Day day(TripRequest p,Destination d,List<Attraction> list) {
        var stops=new ArrayList<Stop>();
        double lat=d.getLatitude(),lon=d.getLongitude(),km=0,total=0;
        int travel=0,visits=0;
        double factor=60/(p.driving()?28d:4.5);
        for(var a:list) {
            double leg=DistanceUtil.haversine(lat,lon,a.getLatitude(),a.getLongitude());
            int minutes=(int)Math.ceil(leg*factor);
            travel+=minutes;
            visits+=a.getDurationMinutes();
            km+=leg;
            lat=a.getLatitude();
            lon=a.getLongitude();
            double tickets=costs.tickets(p,a);
            total+=tickets;
            stops.add(new Stop(a.getId(),a.getName(),a.getCategory(),lat,lon,a.getDurationMinutes(),a.getRating(),tickets,minutes));
        }
        double back=DistanceUtil.haversine(lat,lon,d.getLatitude(),d.getLongitude());
        travel+=(int)Math.ceil(back*factor);
        return new Day(stops,round(km+back),travel,travel+visits,round(total));
    }

    public Plan describe(TripRequest p,Destination d,List<List<Attraction>> days) {
        var views=days.stream().map(list->day(p,d,list)).toList();
        var summary=costs.summary(p,d,views.stream().mapToDouble(Day::tickets).sum());
        return new Plan(views,summary,costs.daily(summary,views));
    }

    public double score(TripRequest p,Attraction a,List<Attraction> list) {
        double km=list.isEmpty()?0:DistanceUtil.distance(list.getLast(),a);
        return (p.interests().contains(a.getCategory())?10:0)+2*a.getRating()-a.getPrice().doubleValue()/10
            -a.getDurationMinutes()/90d-km*(p.driving()?.3:1)
            -(list.stream().anyMatch(b->b.getCategory()==a.getCategory())?8:0);
    }

    // Leave a twelve-hour waking window for travel and sightseeing on transfer days.
    public int allowance(TripRequest p,CostService.Summary summary,int index){
        var journey=summary.journey();
        var road=summary.offers().road();
        int inbound=journey.name().equals("Car")&&road!=null?road.returnMinutes():journey.minutes();
        // Carry journeys longer than one waking day into the next day's allowance.
        int outward=Math.max(0,journey.minutes()-720*index);
        int homeward=Math.max(0,inbound-720*(p.days()-1-index));
        int settle=outward>=360?60:0;
        return Math.max(0,Math.min(p.limit(),720-outward-homeward-settle));
    }

    public List<Attraction> alternatives(TripRequest p,Destination d,List<List<Attraction>> days,
                                         int index,List<Attraction> pool,Long exclude) {
        var summary=describe(p,d,days).summary();
        return candidates(p,d,days,index,pool,exclude,summary,0);
    }

    private List<Attraction> candidates(TripRequest p,Destination d,List<List<Attraction>> days,
            int index,List<Attraction> pool,Long exclude,CostService.Summary base,double added){
        var list=days.get(index);
        int available=allowance(p,base,index);
        if(available<=day(p,d,list).minutes)return List.of();
        var used=days.stream().flatMap(Collection::stream).map(Attraction::getId).collect(Collectors.toSet());

        return pool.stream().filter(a->!used.contains(a.getId())&&!a.getId().equals(exclude)
            && a.getPrice()!=null && a.getPrice().signum()>=0 && a.getDurationMinutes()>0 && a.getDurationMinutes()<=480)
            .filter(a->costs.fits(p,base,added+costs.tickets(p,a)))
            .filter(a->{
                var candidate=new ArrayList<>(list);
                candidate.add(a);
                return day(p,d,candidate).minutes<=available;
            }).sorted(Comparator.comparingDouble((Attraction a)->score(p,a,list)).reversed()).toList();
    }

    public void fill(TripRequest p,Destination d,List<List<Attraction>> days,List<Attraction> pool,int only) {
        if(pool.isEmpty())return;
        // Reuse the same offer and rate snapshot throughout a single fill operation.
        var base=describe(p,d,days).summary();
        double added=0;
        int remaining=pool.size()-days.stream().mapToInt(List::size).sum();
        var order=new ArrayList<Integer>();
        for(int i=0;i<days.size();i++)if(only<0||i==only)order.add(i);
        order.sort(Comparator.comparingInt((Integer i)->i==0||i==days.size()-1?1:0)
            .thenComparingInt(i->-allowance(p,base,i)));
        boolean changed;
        do {
            changed=false;
            for(int i:order) {
                if(remaining<=0)return;
                var options=candidates(p,d,days,i,pool,null,base,added);
                if(options.isEmpty()) continue;
                var list=days.get(i);
                list.add(options.getFirst());
                remaining--;
                added=round(added+costs.tickets(p,options.getFirst()));
                var better=routes.optimize(list);
                if(day(p,d,better).minutes<=day(p,d,list).minutes) days.set(i,better);
                changed=true;
            }
        } while(changed);
    }
    public List<List<Attraction>> empty(int count) {
        List<List<Attraction>> days=new ArrayList<>();
        for(int i=0;i<count;i++) days.add(new ArrayList<>());
        return days;
    }
}
