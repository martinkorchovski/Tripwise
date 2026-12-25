package mk.tripwise;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;
import mk.tripwise.service.*;
import mk.tripwise.util.DistanceUtil;
import mk.tripwise.model.domain.*;
import mk.tripwise.model.dto.TripRequest;
import java.util.*;
import java.time.LocalDate;
import java.math.BigDecimal;

public class PlannerTest {
    final RouteOptimizer routes=new RouteOptimizer();
    final DemoProvider demo=new DemoProvider();
    final CostService costs=new CostService(new TravelComparison(demo,demo,demo),new mk.tripwise.service.ExchangeService(null));
    final PlannerService planner=new PlannerService(routes,costs);
    final Destination city=new Destination();
    TripRequest request(double budget,String currency) {
        return new TripRequest(1L,"Skopje",LocalDate.now(),2,2,budget,currency,Set.of(Category.ART),
            "Culture","Any","Relaxed","Car","Hotel",false,100,7,2,10,5,0,0,null);
    }
    Attraction sight(long id,double x) {
        var a=new Attraction();
        a.setId(id); a.setLongitude(x); a.setCategory(Category.ART);
        a.setDurationMinutes(110); a.setPrice(BigDecimal.TEN);
        return a;
    }
    @Test void distance() {
        assertEquals(111.195,DistanceUtil.haversine(0,0,0,1),.01);
        assertEquals(0,DistanceUtil.haversine(5,8,5,8));
    }
    @Test void route() {
        var list=List.of(sight(1,0),sight(2,3),sight(3,1),sight(4,2));
        assertEquals(333.585,routes.totalDistance(routes.optimize(list)),.1);
    }
    @Test void costs() {
        city.setNightly(50);
        var s=costs.summary(request(100,"EUR"),city,20);
        assertEquals(28,s.journey().fuel());
        assertEquals(113,s.total());
        assertEquals(-13,s.remaining());
        assertFalse(s.warning().isBlank());
        assertEquals(1232.42,costs.tickets(request(10000,"MKD"),sight(1,0)));
    }
    @Test void balancedAndBounded() {
        var p=request(83,"EUR");
        var days=planner.empty(2);
        planner.fill(p,city,days,List.of(sight(1,.001),sight(2,.002),sight(3,.003)), -1);
        assertEquals(1,days.getFirst().size());
        assertEquals(1,days.getLast().size());
        assertEquals(0,planner.describe(p,city,days).summary().remaining());
        assertTrue(planner.day(p,city,List.of(sight(4,.1))).minutes()>p.limit());
        assertTrue(planner.alternatives(request(1000,"EUR"),city,days,0,List.of(sight(4,.1)),null).isEmpty());
    }
    @Test void centsReconcileAndTransferDaysStayBounded(){
        city.setNightly(55);
        var p=request(1000,"EUR");
        var days=planner.empty(2);
        var plan=planner.describe(p,city,days);
        assertEquals(plan.summary().total(),plan.dailyCosts().stream().mapToDouble(Double::doubleValue).sum(),.001);
        assertEquals(1.01,CostService.round(1.005));
        var far=new TripRequest(1L,"Skopje",LocalDate.now(),1,3,5000,"EUR",Set.of(Category.ART),
            "Any","Any","Balanced","Car","Hotel",false,500,7,2,10,5,0,0,null);
        var s=costs.summary(far,city,0);
        assertEquals(0,s.stay().total());
        assertEquals(155,s.journey().total());
        assertEquals(0,planner.allowance(far,s,0));
        assertEquals(30,costs.tickets(far,sight(1,0)));
        var shared=new TripRequest(1L,"Skopje",LocalDate.now(),3,3,5000,"EUR",Set.of(Category.ART),
            "Any","Any","Balanced","Car","Hotel",false,500,7,2,10,5,15,10,null);
        assertEquals(220,costs.summary(shared,city,0).stay().total());
        assertEquals(429,costs.summary(shared,city,0).total());
    }
    @Test void diversity() {
        var p=request(1000,"EUR");
        var a=sight(1,0);
        assertTrue(planner.score(p,a,List.of())>planner.score(p,a,List.of(sight(2,0))));
    }
}
