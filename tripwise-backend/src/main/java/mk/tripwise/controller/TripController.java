package mk.tripwise.controller;

import java.security.Principal;
import jakarta.validation.Valid;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import mk.tripwise.repository.UserRepository;
import mk.tripwise.service.TripService;
import mk.tripwise.service.TripService.Edit;
import mk.tripwise.model.domain.User;
import mk.tripwise.model.dto.TripRequest;

@RestController @RequestMapping("/trips") @RequiredArgsConstructor
public class TripController {
    private final TripService service;
    private final UserRepository users;
    private User user(Principal p){return users.findByEmail(p.getName()).orElseThrow();}
    @GetMapping Object list(Principal p){return service.all(user(p));}
    @GetMapping("/{id}") Object get(Principal p,@PathVariable long id){return service.get(user(p),id);}
    @GetMapping("/{id}/summary") Object summary(Principal p,@PathVariable long id){return service.get(user(p),id).plan().summary();}
    record Title(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=80) String title){}
    @PutMapping("/{id}/title") Object rename(Principal p,@PathVariable long id,@Valid @RequestBody Title title){
        return service.rename(user(p),id,title.title());
    }
    @DeleteMapping("/{id}") void delete(Principal p,@PathVariable long id){service.delete(user(p),id);}
    @PostMapping("/preview") Object preview(@Valid @RequestBody TripService.Schedule body){
        return service.preview(body);
    }
    @PostMapping("/schedule") Object saveSchedule(Principal p,@Valid @RequestBody TripService.Schedule body){
        return service.store(user(p),null,body);
    }
    @PutMapping("/{id}/schedule") Object updateSchedule(Principal p,@PathVariable long id,@Valid @RequestBody TripService.Schedule body){
        return service.store(user(p),id,body);
    }
    @PostMapping Object create(Principal p,@Valid @RequestBody TripRequest body){return service.save(user(p),null,body,null);}
    @PutMapping("/{id}") Object update(Principal p,@PathVariable long id,@Valid @RequestBody TripRequest body){return service.save(user(p),id,body,null);}
    @PostMapping("/{id}/duplicate") Object copy(Principal p,@PathVariable long id){return service.duplicate(user(p),id);}
    @PostMapping("/{id}/generate") Object generate(Principal p,@PathVariable long id){
        return service.edit(user(p),id,"generate",null,new Edit(0,null,0));
    }
    @DeleteMapping("/{id}/activities/{activity}") Object remove(Principal p,@PathVariable long id,@PathVariable long activity){
        return service.edit(user(p),id,"remove",activity,new Edit(0,null,0));
    }
    @PostMapping("/{id}/activities/{activity}/{action:replace|move}")
    Object change(Principal p,@PathVariable long id,@PathVariable long activity,@PathVariable String action,@RequestBody(required=false) Edit body){
        return service.edit(user(p),id,action,activity,body==null?new Edit(0,null,0):body);
    }
    @PostMapping("/{id}/{action:add|regenerate}") Object day(Principal p,@PathVariable long id,@PathVariable String action,@RequestBody Edit body){
        return service.edit(user(p),id,action,null,body);
    }
    @GetMapping("/{id}/alternatives") Object options(Principal p,@PathVariable long id,@RequestParam int day,@RequestParam(required=false) Long activity){
        return service.edit(user(p),id,"alternatives",activity,new Edit(day,null,0));
    }
}
