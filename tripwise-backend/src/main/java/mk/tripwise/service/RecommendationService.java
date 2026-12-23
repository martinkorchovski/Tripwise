package mk.tripwise.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import java.util.*;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.*;

@Service @RequiredArgsConstructor
public class RecommendationService {
    private final DestinationService cities;
    private final AttractionService sights;
    private final PlannerService planner;

    public record Match(Catalog.City destination,int score,List<String> reasons,double rating,PlannerService.Plan plan) {}
    public List<Match> recommend(TripRequest p) {
        var destinations=p.destinationId()==null?cities.findAll():List.of(cities.findById(p.destinationId()));
        var groups=sights.find(p.destinationId()).stream()
            .collect(java.util.stream.Collectors.groupingBy(a->a.getDestination().getId()));
        return destinations.stream().map(d->match(p,d,groups.getOrDefault(d.getId(),List.of()))).sorted(Comparator.comparingInt(Match::score).reversed()).toList();
    }
    private Match match(TripRequest p,Destination d,List<Attraction> pool) {
        var days=planner.empty(p.days());
        planner.fill(p,d,days,pool,-1);
        var plan=planner.describe(p,d,days);
        var summary=plan.summary();
        List<String> reasons=new ArrayList<>();
        int score=0, possible=70;
        if(summary.remaining()>=0) {score+=35; reasons.add("Within budget");}
        else reasons.add("Over budget");
        if(!p.style().equals("Any")){
            possible+=25;
            if(Arrays.asList(d.getStyles().split(", *")).contains(p.style())){
                score+=25;
                reasons.add("Matches "+p.style().toLowerCase(Locale.ROOT));
            }
        }
        long matches=plan.days().stream().flatMap(day->day.activities().stream()).map(PlannerService.Stop::category)
            .distinct().filter(p.interests()::contains).count();
        if(p.interests().isEmpty())possible-=15;
        else score+=15*matches/p.interests().size();
        if(matches>0) reasons.add(matches+(matches==1?" shared interest":" shared interests"));
        if(Arrays.asList(d.getSeason().split(", *")).contains(""+p.startDate().getMonthValue())) {
            score+=10; reasons.add("Suggested month");
        }
        if(!p.climate().equals("Any")){
            possible+=10;
            if(p.climate().equalsIgnoreCase(d.getClimate())){score+=10; reasons.add(d.getClimate()+" climate");}
        }
        int journey=summary.journey().minutes();
        if(summary.journey().name().equals("Car")&&summary.offers().road()!=null){
            journey=Math.max(journey,summary.offers().road().returnMinutes());
            reasons.add("Driving time from OSRM");
        }
        if(journey<360){score+=5;reasons.add("Under 6 hours each way");}
        long active=days.stream().filter(day->!day.isEmpty()).count();
        score+=(int)(5*active/p.days());
        if(active==p.days()) reasons.add("Activities fit every day at your pace");
        if(p.days()<=3&&journey<=180) reasons.add("Short journey for a weekend");
        if(summary.stay().total()>summary.offers().stays().getFirst().total()) reasons.add("Cheaper stay available");
        score=(int)Math.round(100d*score/possible);
        if(summary.offers().source().contains("unknown origin")){
            score=Math.min(score,55);
            reasons.removeIf(reason->reason.contains("journey")||reason.contains("each way"));
            reasons.add(0,"Choose a known origin to refine travel costs");
        }
        if(journey*2>600*p.days()||active==0){
            score=Math.min(score,25);
            reasons.add(0,active==0?"No sights fit this time and budget":"Long journey for this trip");
        }
        if(!p.transport().equals("Any")&&!summary.journey().name().equals(p.transport())){
            score=Math.min(score,45);
            reasons.add(0,"Travel mode unavailable. Uses "+summary.journey().name().toLowerCase(Locale.ROOT));
        }
        if(summary.remaining()<0)score=Math.min(40,score);
        return new Match(Catalog.City.of(d),score,reasons,pool.stream().mapToDouble(Attraction::getRating).average().orElse(0),plan);
    }
}
