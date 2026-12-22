package mk.tripwise;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import org.springframework.beans.factory.annotation.*;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import mk.tripwise.repository.UserRepository;
import tools.jackson.databind.ObjectMapper;
import java.net.URI;
import java.net.http.*;
import java.util.*;

@SpringBootTest(webEnvironment=SpringBootTest.WebEnvironment.RANDOM_PORT,
    properties={"spring.datasource.url=jdbc:h2:mem:access;MODE=PostgreSQL;DATABASE_TO_LOWER=TRUE"})
class AccessTest {
    static final String password=UUID.randomUUID().toString();
    @DynamicPropertySource static void setup(DynamicPropertyRegistry props) {
        props.add("ADMIN_EMAIL",()->"admin@example.org");
        props.add("ADMIN_PASSWORD",()->password);
    }
    @Value("${local.server.port}") int port;
    @Autowired org.springframework.jdbc.core.JdbcTemplate database;
    @Autowired UserRepository users;

    @Test void flywayCreatedSeededTestSchema(){
        var versions=database.queryForList(
            "select version from flyway_schema_history where success = true and version is not null",String.class);
        assertTrue(versions.containsAll(List.of("1","2","3","4","5","6")));
        assertTrue(database.queryForObject("select count(*) from destination",Integer.class)>=16);
        assertTrue(database.queryForObject("select count(*) from attraction",Integer.class)>=80);
    }
    @Autowired ObjectMapper mapper;
    @Autowired org.springframework.web.context.WebApplicationContext context;
    @Autowired org.springframework.security.web.FilterChainProxy security;
    final HttpClient http=HttpClient.newHttpClient();

    String call(String method,String path,String token,Object body,int expected) throws Exception {
        // Same controller, filters, token handling and assertions in network-restricted environments.
        if(Boolean.getBoolean("tripwise.test.inProcess")){
            var mvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.webAppContextSetup(context)
                .addFilters(security).build();
            var req=org.springframework.test.web.servlet.request.MockMvcRequestBuilders
                .request(org.springframework.http.HttpMethod.valueOf(method),path).contentType("application/json");
            if(token!=null)req.header("Authorization","Bearer "+token);
            if(body!=null)req.content(mapper.writeValueAsBytes(body));
            var result=mvc.perform(req).andReturn().getResponse();
            assertEquals(expected,result.getStatus(),method+" "+path);
            assertFalse(result.getContentAsString().contains("passwordHash"));
            return result.getContentAsString();
        }
        var request=HttpRequest.newBuilder(URI.create("http://localhost:"+port+path))
            .header("Content-Type","application/json");
        if(token!=null) request.header("Authorization","Bearer "+token);
        request.method(method,body==null?HttpRequest.BodyPublishers.noBody():
            HttpRequest.BodyPublishers.ofString(mapper.writeValueAsString(body)));
        var response=http.send(request.build(),HttpResponse.BodyHandlers.ofString());
        assertEquals(expected,response.statusCode(),method+" "+path);
        assertFalse(response.body().contains("passwordHash"));
        return response.body();
    }
    String login(String email) throws Exception {
        return mapper.readTree(call("POST","/auth/login",null,Map.of("email",email,"password",password),200))
            .get("token").asString();
    }
    @Test void securityAndAdmin() throws Exception {
        var email="traveller@example.org";
        var account=Map.of("email",email,"password",password,"firstName","Test","lastName","Member");
        call("GET","/trips",null,null,401);
        call("GET","/saved",null,null,401);
        call("GET","/providers",null,null,200);
        call("GET","/destinations",null,null,200);
        call("POST","/auth/register",null,account,200);
        call("POST","/auth/register",null,account,409);
        var u=users.findByEmail(email).orElseThrow();
        assertEquals("USER",u.getRole());
        assertTrue(u.getPasswordHash().startsWith("$2"));
        call("POST","/auth/login",null,Map.of("email",email,"password",UUID.randomUUID().toString()),401);
        String token=login(email);
        call("GET","/auth/me",token,null,200);
        call("GET","/admin",token,null,403);
        call("PUT","/saved/cities/1?add=true",token,null,200);
        call("PUT","/categories/ART?visible=false",token,null,403);
        call("DELETE","/destinations/1",token,null,403);
        call("POST","/trips",token,Map.of("days",-2),400);
        var admin=login("admin@example.org");
        call("GET","/admin",admin,null,200);
        assertTrue(mapper.readTree(call("GET","/saved",admin,null,200)).path("cities").isEmpty());
        var prefs=new mk.tripwise.model.dto.TripRequest(1L,"Skopje",java.time.LocalDate.of(2027,4,12),
            2,2,2000,"EUR",Set.of(mk.tripwise.model.domain.Category.HISTORY),"History","Any","Relaxed",
            "Flight","Hotel",true,0,7,1.7,0,0,0,5,null);
        var trip=mapper.readTree(call("POST","/trips",token,prefs,200));
        String path="/trips/"+trip.path("id").asLong();
        call("GET",path,admin,null,404);
        call("DELETE",path,admin,null,404);
        call("GET",path+"/summary",token,null,200);
        call("DELETE",path,token,null,200);
        var city=new mk.tripwise.model.dto.Catalog.City(null,"Test city","Country","Region","Europe","Art",
            "Mild","6","A sample",null,21,33,20,5,3);
        long id=mapper.readTree(call("POST","/destinations",admin,city,200)).get("id").asLong();
        call("PUT","/destinations/"+id,admin,city,200);
        var sight=Map.of("destinationId",id,"category","ART","name","Gallery","price",4,
            "durationMinutes",60,"latitude",21,"longitude",33,"rating",4);
        long sid=mapper.readTree(call("POST","/attractions",admin,sight,200)).get("id").asLong();
        call("PUT","/attractions/"+sid,admin,sight,200);
        call("DELETE","/destinations/"+id,admin,null,409);
        call("DELETE","/attractions/"+sid,admin,null,200);
        call("DELETE","/destinations/"+id,admin,null,200);
        call("POST","/providers/flight-search",null,Map.of(),401);
        var prague=new mk.tripwise.model.dto.TripRequest(3L,"Skopje, North Macedonia",java.time.LocalDate.of(2027,5,10),
            5,2,1500,"EUR",Set.of(mk.tripwise.model.domain.Category.ART,mk.tripwise.model.domain.Category.FOOD,
            mk.tripwise.model.domain.Category.LANDMARK),"City breaks","Any","Balanced","Any","Apartment",false,0,7,1.7,0,0,0,5,null);
        var preview=mapper.readTree(call("POST","/recommendations",null,prague,200)).get(0);
        assertEquals("Prague",preview.path("destination").path("name").asString());
        var plan=mapper.readTree(call("POST","/trips",token,prague,200));
        assertEquals(5,plan.path("plan").path("days").size());
        var planned=plan.path("plan").path("summary");
        assertEquals("Apartment",planned.path("stay").path("name").asString());
        assertEquals(5,planned.path("offers").path("journeys").size());
        assertEquals(7,planned.path("offers").path("stays").size());
        assertEquals(preview.path("plan").path("summary").path("total"),planned.path("total"));
        var savedPath="/trips/"+plan.path("id").asLong();
        tools.jackson.databind.JsonNode first=null;
        for(var day:plan.path("plan").path("days"))
            for(var stop:day.path("activities"))if(stop.path("tickets").asDouble()>0)first=stop;
        assertNotNull(first);
        String removal=savedPath+"/activities/"+first.path("id").asLong();
        call("DELETE",removal,admin,null,404);
        var changed=mapper.readTree(call("DELETE",removal,token,null,200));
        var again=mapper.readTree(call("GET",savedPath,token,null,200));
        assertEquals(changed.path("plan"),again.path("plan"));
        assertTrue(again.path("plan").path("summary").path("total").asDouble()<planned.path("total").asDouble());
        System.out.printf("Prague authenticated trip: %.2f EUR before and %.2f after removal%n",planned.path("total").asDouble(),
            again.path("plan").path("summary").path("total").asDouble());
        call("POST","/auth/logout",token,null,200);
        call("GET","/auth/me",token,null,401);
    }
}
