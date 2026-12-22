package mk.tripwise.controller;

import org.springframework.web.bind.annotation.*;
import org.springframework.beans.BeanUtils;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.Catalog.City;
import mk.tripwise.repository.*;
import mk.tripwise.service.*;

@RestController @RequiredArgsConstructor
public class DestinationController {
    private final DestinationService cities;
    private final DestinationRepository repository;
    private final StyleRepository styles;
    private final CategoryService categories;
    @GetMapping("/destinations") Object all(){return cities.findAll().stream().map(City::of).toList();}
    @GetMapping("/destinations/{id}") City get(@PathVariable long id){return City.of(cities.findById(id));}
    @PostMapping("/destinations") City create(@Valid @RequestBody City body){return save(new Destination(),body);}
    @PutMapping("/destinations/{id}") City update(@PathVariable long id,@Valid @RequestBody City body){
        return save(cities.findById(id),body);
    }
    private City save(Destination d,City body){
        BeanUtils.copyProperties(body,d,"id");
        return City.of(repository.saveAndFlush(d));
    }
    @DeleteMapping("/destinations/{id}") void delete(@PathVariable long id){repository.delete(cities.findById(id));}
    @GetMapping("/categories") Object categories(){return categories.catalogue();}
    @PutMapping("/categories/{category}") void visibility(@PathVariable Category category,@RequestParam boolean visible){
        categories.visible(category,visible);
    }
    @PostMapping("/categories") void add(@Valid @RequestBody NewStyle body){
        var style=new Style();
        style.setName(body.name().strip());
        styles.save(style);
    }
    record NewStyle(@jakarta.validation.constraints.NotBlank @jakarta.validation.constraints.Size(max=60) String name){}
    @DeleteMapping("/categories") void remove(@RequestParam String name){styles.deleteById(name);}
}
