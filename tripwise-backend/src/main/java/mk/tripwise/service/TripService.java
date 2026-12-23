package mk.tripwise.service;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import lombok.RequiredArgsConstructor;
import java.util.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import tools.jackson.databind.ObjectMapper;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.*;
import mk.tripwise.repository.*;

@Service @Transactional @RequiredArgsConstructor
public class TripService {
    private final TripRepository trips;
    private final DestinationService cities;
    private final AttractionService sights;
    private final ObjectMapper json;
    private final PlannerService planner;
    public record View(Long id,String title,Catalog.City destination,TripRequest preferences,PlannerService.Plan plan) {}
    public record Edit(Integer day,Long attractionId,Integer position) {
        public Edit {
            if(day==null) day=0;
            if(position==null) position=0;
        }
    }

    private Trip owned(User user,long id) {
        return trips.findById(id).filter(t->t.getUser().getId().equals(user.getId()))
            .orElseThrow(()->new ResponseStatusException(NOT_FOUND,"Trip not found"));
    }
    private TripRequest preferences(Trip t) {
        if(t.getPreferences()==null) throw new ResponseStatusException(CONFLICT,"Legacy trip needs updated preferences");
        return json.readValue(t.getPreferences(),TripRequest.class);
    }
    private List<List<Attraction>> lists(Trip t) {
        var result=planner.empty(t.getDays().size());
        for(var day:t.getDays()) for(var item:day.getActivities())
            result.get(day.getDayNumber()-1).add(item.getAttraction());
        return result;
    }
    private View view(Trip t) {
        var p=preferences(t);
        return new View(t.getId(),t.getTitle(),Catalog.City.of(t.getDestination()),p,planner.describe(p,t.getDestination(),lists(t)));
    }
    public List<View> all(User u) {
        return trips.findByUserId(u.getId()).stream().filter(t->t.getPreferences()!=null).map(this::view).toList();
    }
    public View get(User u,long id) {return view(owned(u,id));}
    public View rename(User user,long id,String title){
        var trip=owned(user,id);
        trip.setTitle(title.strip());
        return view(trips.saveAndFlush(trip));
    }
    public void delete(User u,long id) {trips.delete(owned(u,id));}

    private View persist(Trip t,List<List<Attraction>> lists) {
        t.getDays().clear();
        for(var list:lists) {
            var day=new TripDay();
            day.setTrip(t);
            day.setDayNumber(t.getDays().size()+1);
            t.getDays().add(day);
            for(var a:list) {
                var item=new TripActivity();
                item.setDay(day);
                item.setAttraction(a);
                item.setPosition(day.getActivities().size());
                day.getActivities().add(item);
            }
        }
        return view(trips.saveAndFlush(t));
    }
    public View save(User u,Long id,TripRequest p,Long copy) {
        return save(u,id,p,copy,null);
    }
    private View save(User u,Long id,TripRequest p,Long copy,List<List<Attraction>> schedule) {
        if(p.destinationId()==null) throw new ResponseStatusException(BAD_REQUEST,"Select a destination");
        var t=id==null?new Trip():owned(u,id);
        t.setUser(u);
        t.setDestination(cities.findById(p.destinationId()));
        t.setStartDate(p.startDate());
        t.setBudget(java.math.BigDecimal.valueOf(p.budget()));
        t.setNumberOfDays(p.days());
        t.getInterests().clear();
        t.getInterests().addAll(p.interests());
        t.setPreferences(json.writeValueAsString(p));
        if(schedule!=null)return persist(t,schedule);
        var days=copy==null?planner.empty(p.days()):lists(owned(u,copy));
        if(copy==null) planner.fill(p,t.getDestination(),days,sights.find(p.destinationId()),-1);
        return persist(t,days);
    }
    public View duplicate(User u,long id) {return save(u,null,preferences(owned(u,id)),id);}
    public record Schedule(@NotNull @Valid TripRequest preferences,
        @NotNull @Size(min=1,max=14) List<@NotNull @Size(max=50) List<@NotNull @Positive Long>> days,
        String action,Long activity,Edit edit) {}

    private List<List<Attraction>> resolve(Schedule request, Destination d) {
        var p=request.preferences();
        if(request.days().size()!=p.days())throw new ResponseStatusException(BAD_REQUEST,"Check your travel dates");
        var available=new HashMap<Long,Attraction>();
        for(var a:sights.find(d.getId()))available.put(a.getId(),a);
        var result=planner.empty(p.days());
        for(int i=0;i<p.days();i++) for(Long id:request.days().get(i)){
            var a=available.remove(id);
            if(a==null)throw new ResponseStatusException(BAD_REQUEST,"Invalid or repeated activity");
            result.get(i).add(a);
        }
        return result;
    }
    private void validateDays(TripRequest p,Destination d,List<List<Attraction>> days){
        var plan=planner.describe(p,d,days);
        for(int i=0;i<days.size();i++)if(plan.days().get(i).minutes()>planner.allowance(p,plan.summary(),i))
            throw new ResponseStatusException(CONFLICT,"Day "+(i+1)+" is too full. Move or remove an activity first.");
    }
    private Destination destination(TripRequest p){
        if(p.destinationId()==null)throw new ResponseStatusException(BAD_REQUEST,"Select a destination");
        return cities.findById(p.destinationId());
    }
    public View store(User u,Long id,Schedule request){
        if(id!=null)owned(u,id);
        var p=request.preferences();
        var d=destination(p);
        var days=resolve(request,d);
        validateDays(p,d,days);
        return save(u,id,p,null,days);
    }
    public Object preview(Schedule request){
        var p=request.preferences();
        var d=destination(p);
        var days=resolve(request,d);
        if("reprice".equals(request.action())){
            // A slower journey may reduce the available sightseeing window.
            // Preview only the affected stops. No saved itinerary is mutated here.
            var summary=planner.describe(p,d,days).summary();
            for(int i=0;i<days.size();i++){
                var list=days.get(i);
                int limit=planner.allowance(p,summary,i);
                while(!list.isEmpty()&&planner.day(p,d,list).minutes()>limit)list.removeLast();
            }
            return planner.describe(p,d,days);
        }
        validateDays(p,d,days);
        if(request.action()==null)return planner.describe(p,d,days);
        if(Set.of("move","replace","remove").contains(request.action())&&request.activity()==null)
            throw new ResponseStatusException(BAD_REQUEST,"Select an activity");
        return adjust(null,p,d,days,request.action(),request.activity(),
            request.edit()==null?new Edit(0,null,0):request.edit());
    }
    public Object edit(User u,long id,String action,Long activity,Edit edit) {
        var t=owned(u,id);
        var p=preferences(t);
        var d=t.getDestination();
        var days=lists(t);
        return adjust(t,p,d,days,action,activity,edit);
    }
    private Object adjust(Trip t,TripRequest p,Destination d,List<List<Attraction>> days,String action,Long activity,Edit edit){
        var pool=sights.find(d.getId());
        int index=edit.day()-1;
        Attraction removed=null;
        if(activity!=null) {
            for(int i=0;i<days.size();i++) {
                var list=days.get(i);
                for(int j=0;j<list.size();j++) if(list.get(j).getId().equals(activity)) {
                    removed=list.remove(j);
                    if(!action.equals("move")) index=i;
                    break;
                }
            }
            if(removed==null) throw new ResponseStatusException(NOT_FOUND,"Activity not in this trip");
        }
        if(action.equals("generate")) {
            days=planner.empty(p.days());
            planner.fill(p,d,days,pool,-1);
            return t==null?planner.describe(p,d,days):persist(t,days);
        }
        if(index<0||index>=days.size()) throw new ResponseStatusException(BAD_REQUEST,"Invalid day");
        var list=days.get(index);
        switch(action) {
            case "remove" -> {}
            case "move" -> {
                if(edit.position()<0||edit.position()>list.size()) throw new ResponseStatusException(BAD_REQUEST,"Invalid position");
                list.add(edit.position(),Objects.requireNonNull(removed));
            }
            case "regenerate" -> {
                list.clear();
                planner.fill(p,d,days,pool,index);
            }
            case "alternatives","replace","add" -> {
                var choices=planner.alternatives(p,d,days,index,pool,activity);
                if(action.equals("alternatives")) return choices.stream().map(Catalog.Sight::of).toList();
                list.add(choices.stream().filter(a->edit.attractionId()==null||edit.attractionId().equals(a.getId()))
                    .findFirst().orElseThrow(()->new ResponseStatusException(CONFLICT,"No matching activity fits this day and budget")));
            }
            default -> throw new ResponseStatusException(BAD_REQUEST,"Invalid action");
        }
        if(action.equals("move")&&planner.day(p,d,list).minutes()>
            planner.allowance(p,planner.describe(p,d,days).summary(),index)) throw new ResponseStatusException(CONFLICT,"Daily time limit exceeded");
        if(t==null){
            validateDays(p,d,days);
            return planner.describe(p,d,days);
        }
        return persist(t,days);
    }
}
