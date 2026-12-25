package mk.tripwise.service;

import java.net.*;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.*;
import java.util.stream.Collectors;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import mk.tripwise.model.domain.Destination;
import mk.tripwise.service.Providers.*;

@Service
public class TravelData implements GeographyProvider,WeatherProvider,RoutingProvider,DrivingRouteProvider {
    private final ProviderHttp http;
    private final boolean meteo;
    private final String osrm;
    @Value("${TRIPWISE_PUBLIC_ROUTES:false}") private boolean publicRoutes;
    public boolean publicRoutes(){return publicRoutes;}
    public TravelData(ProviderHttp http,@Value("${TRIPWISE_METEO:false}") boolean meteo,
                      @Value("${TRIPWISE_OSRM:}") String osrm){
        this.http=http;
        this.meteo=meteo;
        this.osrm=osrm.replaceAll("/+$","");
        if(!this.osrm.isEmpty()&&!this.osrm.matches("https://[a-zA-Z0-9.:-]+|http://(localhost|127\\.0\\.0\\.1)(:[0-9]+)?"))
            throw new IllegalArgumentException("Expected an HTTPS OSRM origin or localhost");
    }
    public Map<String,String> status(){
        return Map.of("geography",meteo?"Open-Meteo / GeoNames enabled":"Local collection",
            "weather",meteo?"Open-Meteo enabled":"Disabled","routing",!osrm.isEmpty()?"OSRM driving enabled":publicRoutes?"FOSSGIS on request":"Straight lines",
            "flights","External search","accommodation","External search","ground","Estimated fares");
    }
    public record Connection(String from,String to,String departure,String arrival,int transfers){}
    public record Timetable(List<Connection> connections,java.time.Instant fetched){}
    public Timetable connections(String from,String to,java.time.LocalDate date){
        var today=java.time.LocalDate.now();
        if(java.util.stream.Stream.of(from,to).anyMatch(s->s.isBlank()||s.length()>80||s.chars().anyMatch(Character::isISOControl))
            ||date.isBefore(today)||date.isAfter(today.plusYears(1)))
            throw new org.springframework.web.server.ResponseStatusException(org.springframework.http.HttpStatus.BAD_REQUEST,
                "Choose two cities and a travel date within the next year.");
        var result=http.get("https://transport.opendata.ch/v1/connections?from="+URLEncoder.encode(from,StandardCharsets.UTF_8)
            +"&to="+URLEncoder.encode(to,StandardCharsets.UTF_8)+"&date="+date+"&time=08%3A00&limit=3",Duration.ofMinutes(15));
        if(result.isEmpty())return new Timetable(List.of(),null);
        var rows=new ArrayList<Connection>();
        var format=java.time.format.DateTimeFormatter.ofPattern("uuuu-MM-dd'T'HH:mm:ssXX");
        for(var row:result.get().data().path("connections")){
            try{
                var start=row.path("from");
                var end=row.path("to");
                var a=start.path("station").path("name").asString("");
                var b=end.path("station").path("name").asString("");
                var out=java.time.OffsetDateTime.parse(start.path("departure").asString(""),format);
                var in=java.time.OffsetDateTime.parse(end.path("arrival").asString(""),format);
                int changes=row.path("transfers").asInt(-1);
                if(!a.isBlank()&&!b.isBlank()&&out.toLocalDate().equals(date)&&in.isAfter(out)&&changes>=0)
                    rows.add(new Connection(a,b,out.toString(),in.toString(),changes));
                if(rows.size()==3)break;
            }catch(java.time.format.DateTimeParseException ignored){}
        }
        return new Timetable(rows,result.get().fetched());
    }
    public List<Place> search(String q){
        if(!meteo||q.strip().length()<3||q.length()>80) return List.of();
        var response=http.get("https://geocoding-api.open-meteo.com/v1/search?count=8&language=en&name="+
            URLEncoder.encode(q.strip(),StandardCharsets.UTF_8),Duration.ofHours(24));
        var result=new ArrayList<Place>();
        response.ifPresent(r->{
            for(var row:r.data().path("results")){
                double lat=row.path("latitude").asDouble(999),lon=row.path("longitude").asDouble(999);
                String name=row.path("name").asString(""),country=row.path("country").asString("");
                if(!name.isBlank()&&Math.abs(lat)<=90&&Math.abs(lon)<=180&&result.size()<8)
                    result.add(new Place(name,country,lat,lon,"Open-Meteo / GeoNames"));
            }
        });
        return result;
    }
    public Optional<ProviderHttp.Result> weather(Destination d){
        if(!meteo)return Optional.empty();
        return http.get("https://api.open-meteo.com/v1/forecast?latitude="+d.getLatitude()+"&longitude="+d.getLongitude()+
            "&current=temperature_2m,precipitation,weather_code&daily=temperature_2m_max,temperature_2m_min,precipitation_sum,weather_code&timezone=auto&forecast_days=7",
            Duration.ofMinutes(30)).filter(r->r.data().path("current").path("temperature_2m").isNumber()
                &&r.data().path("daily").path("time").isArray());
    }
    public Optional<TravelProvider.Road> roundTrip(Point origin,Point destination){
        return route(List.of(origin,destination,origin)).flatMap(result->{
            var path=result.data().path("routes").path(0);
            var legs=path.path("legs");
            if(!legs.isArray()||legs.size()!=2)return Optional.empty();
            for(var leg:legs){
                for(String key:List.of("distance","duration")){
                    var value=leg.path(key);
                    if(!value.isNumber()||!(value.asDouble()>0&&value.asDouble()<50000000))return Optional.empty();
                }
            }
            var waypoints=result.data().path("waypoints");
            if(!waypoints.isArray()||waypoints.size()!=3)return Optional.empty();
            for(var waypoint:waypoints){
                double snap=waypoint.path("distance").asDouble(-1);
                if(!(snap>=0&&snap<=5000))return Optional.empty();
            }
            var a=legs.path(0);
            var b=legs.path(1);
            return Optional.of(new TravelProvider.Road(a.path("distance").asDouble()/1000,
                b.path("distance").asDouble()/1000,(int)Math.ceil(a.path("duration").asDouble()/60),
                (int)Math.ceil(b.path("duration").asDouble()/60),path.path("geometry"),destination,result.fetched()));
        });
    }
    public Optional<ProviderHttp.Result> route(List<Point> points){
        return geometry(points,osrm);
    }
    // Public routing is only for individual map requests, never bulk recommendations.
    public Optional<ProviderHttp.Result> publicRoute(List<Point> points,boolean walking){
        if(!publicRoutes)return Optional.empty();
        return geometry(points,"https://routing.openstreetmap.de/routed-"+(walking?"foot":"car"));
    }
    private Optional<ProviderHttp.Result> geometry(List<Point> points,String origin){
        if(origin.isEmpty())return Optional.empty();
        String coords=points.stream().map(p->p.longitude()+","+p.latitude()).collect(Collectors.joining(";"));
        return http.get(origin+"/route/v1/driving/"+coords+"?overview=full&geometries=geojson&steps=false",
            Duration.ofHours(6)).filter(r->"Ok".equals(r.data().path("code").asString("")))
            .filter(r->{
                var route=r.data().path("routes").path(0);
                var coordsList=route.path("geometry").path("coordinates");
                if(!"LineString".equals(route.path("geometry").path("type").asString(""))||!coordsList.isArray()||coordsList.size()<2||!route.path("duration").isNumber()||!route.path("distance").isNumber())return false;
                if(route.path("distance").asDouble()<=0||route.path("duration").asDouble()<=0)return false;
                for(var pair:coordsList) if(!pair.isArray()||!pair.path(0).isNumber()||!pair.path(1).isNumber()||Math.abs(pair.path(0).asDouble(999))>180||Math.abs(pair.path(1).asDouble(999))>90)return false;
                return true;
            });
    }
}
