package mk.tripwise.service;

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
    public record View(Long id,Catalog.City destination,TripRequest preferences,PlannerService.Plan plan) {}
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
        return new View(t.getId(),Catalog.City.of(t.getDestination()),p,planner.describe(p,t.getDestination(),lists(t)));
    }
    public List<View> all(User u) {
        return trips.findByUserId(u.getId()).stream().filter(t->t.getPreferences()!=null).map(this::view).toList();
    }
    public View get(User u,long id) {return view(owned(u,id));}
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
        var days=copy==null?planner.empty(p.days()):lists(owned(u,copy));
        if(copy==null) planner.fill(p,t.getDestination(),days,sights.find(p.destinationId()),-1);
        return persist(t,days);
    }
    public View duplicate(User u,long id) {return save(u,null,preferences(owned(u,id)),id);}
    public Object edit(User u,long id,String action,Long activity,Edit edit) {
        var t=owned(u,id);
        var p=preferences(t);
        var d=t.getDestination();
        var days=lists(t);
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
            return persist(t,days);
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
        if(planner.day(p,d,days.get(index)).minutes()>p.limit()) throw new ResponseStatusException(CONFLICT,"Daily time limit exceeded");
        return persist(t,days);
    }
}
