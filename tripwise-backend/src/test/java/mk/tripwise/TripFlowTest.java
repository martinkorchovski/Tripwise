package mk.tripwise;

import org.junit.jupiter.api.Test;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.web.server.ResponseStatusException;
import mk.tripwise.service.*;
import mk.tripwise.repository.*;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.*;
import java.util.*;
import java.time.LocalDate;

@SpringBootTest
public class TripFlowTest {
    @Autowired TripService service;
    @Autowired UserRepository users;
    @Autowired RecommendationService discover;
    @Autowired jakarta.validation.Validator validator;
    @Autowired DestinationRepository destinations;
    @Autowired tools.jackson.databind.ObjectMapper json;
    @Autowired mk.tripwise.controller.DiscoveryController publicDiscovery;
    @Autowired mk.tripwise.controller.ProviderController providers;
    @Autowired mk.tripwise.controller.GlobalExceptionHandler errors;

    @Autowired mk.tripwise.controller.DestinationController catalogue;

    @Test void skopjeFlexibleSearch() throws Exception {
        var mvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(catalogue,publicDiscovery,trips)
            .setControllerAdvice(errors).build();
        var cities=json.readTree(mvc.perform(get("/destinations")).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsByteArray());
        var categories=json.readTree(mvc.perform(get("/categories")).andExpect(status().isOk())
            .andReturn().getResponse().getContentAsByteArray());
        assertTrue(cities.size()>=13);
        assertTrue(categories.path("styles").toString().contains("City breaks"));
        for(String code:List.of("FOOD","NATURE","ART"))
            assertTrue(categories.path("interests").toString().contains(code));
        var search=json.createObjectNode();
        search.put("departure","Skopje").put("startDate","2027-05-10").put("days",5)
            .put("travellers",2).put("budget",1500).put("currency","EUR").put("style","City breaks")
            .put("climate","Any").put("pace","Balanced").put("transport","Any").put("stay","Any")
            .putNull("destinationId").put("driving",false).put("roadKm",0).put("extras",0).put("tolls",0).put("parking",0)
            .put("consumption",7).put("fuelPrice",1.7).put("contingency",5);
        search.putArray("interests").add("FOOD").add("NATURE").add("ART");
        var result=mvc.perform(post("/recommendations").contentType("application/json")
            .content(json.writeValueAsBytes(search))).andReturn().getResponse();
        assertEquals(200,result.getStatus(),result.getContentAsString());
        var matches=json.readTree(result.getContentAsByteArray());
        assertEquals(cities.size(),matches.size());
        for(var match:matches){
            var plan=match.path("plan");
            var summary=plan.path("summary");
            var options=summary.path("offers");
            var journeys=options.path("journeys");
            var stays=options.path("stays");
            if(summary.path("remaining").asDouble()<0||journeys.size()<2||stays.size()<2)continue;
            assertEquals(5,plan.path("days").size());
            search.put("destinationId",match.path("destination").path("id").asLong())
                .put("transport",journeys.get(0).path("name").asString())
                .put("stay",stays.get(0).path("name").asString());
            var traveller=account("flexible-search");
            var saved=json.readTree(mvc.perform(post("/trips").principal(traveller::getEmail)
                .contentType("application/json").content(json.writeValueAsBytes(search)))
                .andExpect(status().isOk()).andReturn().getResponse().getContentAsByteArray());
            var costs=saved.path("plan").path("summary");
            assertEquals(search.path("transport"),costs.path("journey").path("name"));
            assertEquals(search.path("stay"),costs.path("stay").path("name"));
            assertEquals(1500,costs.path("total").asDouble()+costs.path("remaining").asDouble(),.01);
            assertTrue(saved.path("plan").path("days").toString().contains("latitude"));
            System.out.printf("Skopje scenario: %d cities, %s, %d modes, %d stays, %.2f EUR%n",
                cities.size(),match.path("destination").path("name").asString(),journeys.size(),stays.size(),costs.path("total").asDouble());
            return;
        }
        fail("No affordable multi-mode itinerary returned");
    }

    @Test void publicHttpContract() throws Exception {
        var mvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(publicDiscovery,providers)
            .setControllerAdvice(errors).build();
        var response=mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .post("/recommendations").contentType("application/json")
            .content(json.writeValueAsBytes(request(2)))).andReturn().getResponse();
        assertEquals(200,response.getStatus());
        var match=json.readTree(response.getContentAsByteArray()).get(0);
        assertEquals("Rome",match.path("destination").path("name").asString());
        assertEquals("Base EUR",match.path("plan").path("summary").path("exchange").path("source").asString());
        var invalid=mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .post("/recommendations").contentType("application/json")
            .content(json.writeValueAsBytes(request(-5)))).andReturn().getResponse();
        assertEquals(400,invalid.getStatus());
        assertTrue(json.readTree(invalid.getContentAsByteArray()).path("details").has("days"));
        var status=mvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders
            .get("/providers")).andReturn().getResponse();
        assertEquals(10,json.readTree(status.getContentAsByteArray()).path("rates").size());
    }

    @Autowired mk.tripwise.controller.TripController trips;

    @Test void plannerHttpRoundTrip() throws Exception {
        var mvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(trips,publicDiscovery)
            .setControllerAdvice(errors).build();
        var traveller=account("planner-http");
        var stranger=account("second-http");
        java.security.Principal owner=traveller::getEmail;
        // Mirror the JSON the quick form sends without optional airport fields.
        String payload="""
            {"departure":"Skopje","destinationId":1,"startDate":"2027-05-10","days":2,
            "travellers":2,"budget":2000,"currency":"EUR","style":"Any","interests":["HISTORY","NATURE"],
            "climate":"Any","pace":"Relaxed","transport":"Flight","stay":"Hotel","driving":true,
            "roadKm":0,"consumption":7,"fuelPrice":1.7,"tolls":0,"parking":0,"extras":0,"contingency":5}
            """;
        var matches=mvc.perform(post("/recommendations").contentType("application/json").content(payload))
            .andExpect(status().isOk()).andReturn().getResponse();
        var preview=json.readTree(matches.getContentAsByteArray()).get(0).path("plan");
        var created=mvc.perform(post("/trips").principal(owner).contentType("application/json").content(payload))
            .andExpect(status().isOk()).andReturn().getResponse();
        var trip=json.readTree(created.getContentAsByteArray());
        var summary=trip.path("plan").path("summary");
        assertEquals(preview.path("summary").path("total"),summary.path("total"));
        assertEquals("Flight",summary.path("journey").path("name").asString());
        assertEquals("Hotel",summary.path("stay").path("name").asString());
        var url="/trips/"+trip.path("id").asLong();
        var first=trip.path("plan").path("days").get(0).path("activities").get(0);
        assertTrue(first.path("latitude").isNumber()&&first.path("longitude").isNumber());
        var activity=url+"/activities/"+first.path("id").asLong();
        mvc.perform(delete(activity).principal(stranger::getEmail)).andExpect(status().isNotFound());
        mvc.perform(post(activity+"/replace").principal(owner)).andExpect(status().isOk());
        var current=mvc.perform(get(url).principal(owner)).andExpect(status().isOk()).andReturn().getResponse();
        var stops=json.readTree(current.getContentAsByteArray()).path("plan").path("days").get(0).path("activities");
        var last=stops.get(stops.size()-1).path("id").asLong();
        assertNotEquals(first.path("id").asLong(),last);
        mvc.perform(delete(url+"/activities/"+last).principal(owner)).andExpect(status().isOk());
        mvc.perform(post(url+"/add").principal(owner).contentType("application/json")
            .content(json.writeValueAsBytes(Map.of("day",1,"attractionId",last)))).andExpect(status().isOk());
        mvc.perform(delete(url).principal(owner)).andExpect(status().isOk());
        mvc.perform(get(url).principal(owner)).andExpect(status().isNotFound());
    }

    @Autowired LibraryService library;
    @Autowired CategoryService categories;

    @Test void libraryIsolation(){
        var u=account("checklist");
        var other=account("separate");
        var trip=service.save(u,null,request(2),null);
        assertEquals(1,library.save(u.getEmail(),true,1,true).cities().size());
        assertEquals(1,library.save(u.getEmail(),false,1,true).sights().size());
        assertTrue(library.read(other.getEmail()).cities().isEmpty());
        assertTrue(library.save(u.getEmail(),true,1,false).cities().isEmpty());
        var item=library.add(u.getEmail(),trip.id(),List.of("Pack","Pack")).getFirst();
        assertThrows(ResponseStatusException.class,()->library.update(other.getEmail(),trip.id(),item.id(),true));
        assertTrue(library.update(u.getEmail(),trip.id(),item.id(),true).getFirst().done());
        assertTrue(library.update(u.getEmail(),trip.id(),item.id(),null).isEmpty());
        service.delete(u,trip.id());
    }

    @Test void hideAndRestoreInterest() {
        categories.visible(Category.ART,false);
        assertTrue(((List<?>)categories.catalogue().get("hidden")).contains("ART"));
        categories.visible(Category.ART,true);
        assertTrue(((List<?>)categories.catalogue().get("interests")).contains(Category.ART));
    }

    @Test void partialEditPayloads() {
        var add=json.readValue("{\"day\":2,\"attractionId\":3}",TripService.Edit.class);
        assertEquals(0,add.position());
        assertEquals(2,add.day());
        var replace=json.readValue("{\"attractionId\":4}",TripService.Edit.class);
        assertEquals(4L,replace.attractionId());
    }

    @Test void catalogMapping() {
        var source=Catalog.City.of(destinations.findById(1L).orElseThrow());
        var d=new Destination();
        org.springframework.beans.BeanUtils.copyProperties(source,d,"id");
        assertEquals(source.name(),d.getName());
        assertEquals(source.localCost(),d.getLocalCost());
        assertNull(d.getId());
    }
    @Test void normalizedScoreWithFlexiblePreferences(){
        var p=new TripRequest(1L,"Rome",LocalDate.of(2027,4,1),1,1,200,"EUR",Set.of(Category.HISTORY),
            "Any","Any","Intensive","Any","Hotel",true,0,7,1.7,0,0,0,0,null);
        assertEquals(100,discover.recommend(p).getFirst().score());
    }

    @Test void flexibleDiscovery() {
        var p=request(5);
        var anywhere=new TripRequest(null,p.departure(),p.startDate(),p.days(),2,1500,"EUR",p.interests(),
            "Beach","Warm","Balanced","Any","Hotel",false,0,7,1.7,0,0,0,5,null);
        var matches=discover.recommend(anywhere);
        assertTrue(matches.size()>=9);
        assertEquals(6,matches.stream().map(m->m.destination().continent()).distinct().count());
        assertTrue(matches.getFirst().plan().summary().remaining()>=0);
        for(var match:matches) {
            assertTrue(match.score()>=0&&match.score()<=100);
            assertTrue(match.plan().days().stream().allMatch(day->day.minutes()<=360));
            var ids=match.plan().days().stream().flatMap(day->day.activities().stream()).map(PlannerService.Stop::id).toList();
            assertEquals(ids.size(),new HashSet<>(ids).size());
        }
    }

    User account(String name){
        var u=new User();
        u.setEmail(name+"@example.org");
        u.setRole("USER");
        u.setSessionVersion(0L);
        return users.save(u);
    }
    TripRequest request(int days){
        return new TripRequest(1L,"Skopje",LocalDate.now(),days,2,3500,"EUR",Set.of(Category.HISTORY),
            "History","Any","Relaxed","Flight","Hotel",true,0,7,1.7,0,0,0,5,null);
    }
    @Test void journey(){
        var owner=account("owner");
        var stranger=account("other");
        assertFalse(validator.validate(request(-1)).isEmpty());
        var p=request(2);
        var match=discover.recommend(p).getFirst();
        assertTrue(match.score()>50);
        var trip=service.save(owner,null,p,null);
        long id=trip.id();
        assertEquals(match.plan().summary().total(),trip.plan().summary().total());
        assertEquals(trip.plan().summary().total(),trip.plan().dailyCosts().stream().mapToDouble(Double::doubleValue).sum(),.001);
        assertThrows(ResponseStatusException.class,()->service.get(stranger,id));
        assertThrows(ResponseStatusException.class,()->service.delete(stranger,id));
        var first=trip.plan().days().getFirst().activities().getFirst();
        service.edit(owner,id,"replace",first.id(),new TripService.Edit(0,null,0));
        var changed=service.get(owner,id);
        var last=changed.plan().days().getFirst().activities().getLast();
        assertNotEquals(first.id(),last.id());
        service.edit(owner,id,"remove",last.id(),new TripService.Edit(0,null,0));
        var afterRemoval=service.get(owner,id);
        assertEquals(changed.plan().days().getFirst().tickets()-last.tickets(),
            afterRemoval.plan().days().getFirst().tickets(),.01);
        service.edit(owner,id,"add",null,new TripService.Edit(1,last.id(),0));
        assertEquals(changed.plan(),service.get(owner,id).plan());
        var copy=service.duplicate(owner,id);
        assertEquals(service.get(owner,id).plan(),copy.plan());
        service.save(owner,id,request(10),null);
        var activity=service.get(owner,id).plan().days().getFirst().activities().getFirst();
        service.edit(owner,id,"move",activity.id(),new TripService.Edit(10,null,0));
        assertEquals(activity.id(),service.get(owner,id).plan().days().getLast().activities().getFirst().id());
        service.delete(owner,id);
        assertEquals(1,service.all(owner).size());
    }
}
