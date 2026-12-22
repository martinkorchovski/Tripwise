package mk.tripwise.controller;

import java.security.Principal;
import java.util.List;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import org.springframework.web.bind.annotation.*;
import lombok.RequiredArgsConstructor;
import mk.tripwise.service.LibraryService;

@RestController @RequiredArgsConstructor
public class LibraryController {
    private final LibraryService service;
    record Items(@NotEmpty @Size(max=20) List<@NotBlank @Size(max=120) String> labels){}
    @GetMapping("/saved") Object read(Principal p){return service.read(p.getName());}
    @PutMapping("/saved/{kind:cities|sights}/{id}") Object save(Principal p,@PathVariable String kind,@PathVariable long id,@RequestParam boolean add){
        return service.save(p.getName(),kind.equals("cities"),id,add);
    }
    @GetMapping("/trips/{trip}/tasks") Object tasks(Principal p,@PathVariable long trip){
        return service.tasks(p.getName(),trip);
    }
    @PostMapping("/trips/{trip}/tasks") Object add(Principal p,@PathVariable long trip,@Valid @RequestBody Items body){
        return service.add(p.getName(),trip,body.labels());
    }
    @PutMapping("/trips/{trip}/tasks/{task}") Object mark(Principal p,@PathVariable long trip,@PathVariable long task,@RequestParam boolean done){
        return service.update(p.getName(),trip,task,done);
    }
    @DeleteMapping("/trips/{trip}/tasks/{task}") Object remove(Principal p,@PathVariable long trip,@PathVariable long task){
        return service.update(p.getName(),trip,task,null);
    }
}
