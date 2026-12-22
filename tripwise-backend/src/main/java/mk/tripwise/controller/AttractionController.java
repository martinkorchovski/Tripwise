package mk.tripwise.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.beans.BeanUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.Catalog.Sight;
import mk.tripwise.repository.*;
import mk.tripwise.service.*;

@RestController @RequestMapping("/attractions") @RequiredArgsConstructor
public class AttractionController {
    private final AttractionService sights;
    private final DestinationService cities;
    private final AttractionRepository repository;
    @GetMapping Object all(@RequestParam(required=false) Long destinationId){
        return sights.find(destinationId).stream().map(Sight::of).toList();
    }
    @GetMapping("/{id}") Sight get(@PathVariable long id){return Sight.of(sights.findById(id));}
    @PostMapping Sight create(@Valid @RequestBody Sight body){return save(new Attraction(),body);}
    @PutMapping("/{id}") Sight update(@PathVariable long id,@Valid @RequestBody Sight body){
        return save(sights.findById(id),body);
    }
    private Sight save(Attraction a,Sight body){
        if(a.getId()!=null && !a.getDestination().getId().equals(body.destinationId()))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.CONFLICT,"Cannot reassign an attraction");
        BeanUtils.copyProperties(body,a,"id","destination");
        a.setDestination(cities.findById(body.destinationId()));
        return Sight.of(repository.saveAndFlush(a));
    }
    @DeleteMapping("/{id}") void delete(@PathVariable long id){repository.delete(sights.findById(id));}
}
