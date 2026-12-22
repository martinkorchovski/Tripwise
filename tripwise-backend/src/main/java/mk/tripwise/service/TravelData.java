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
public class TravelData implements GeographyProvider,WeatherProvider,RoutingProvider {
    private final ProviderHttp http;
    private final boolean meteo;
    private final String osrm;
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
            "weather",meteo?"Open-Meteo enabled":"Disabled","routing",osrm.isEmpty()?"Straight lines":"OSRM driving enabled",
            "flights","Demo fares","accommodation","Demo stays","ground","Demo estimates");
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
    public Optional<ProviderHttp.Result> route(List<Point> points){
        if(osrm.isEmpty())return Optional.empty();
        String coords=points.stream().map(p->p.longitude()+","+p.latitude()).collect(Collectors.joining(";"));
        return http.get(osrm+"/route/v1/driving/"+coords+"?overview=full&geometries=geojson&steps=false",
            Duration.ofHours(6)).filter(r->"Ok".equals(r.data().path("code").asString("")))
            .filter(r->{
                var route=r.data().path("routes").path(0);
                var coordsList=route.path("geometry").path("coordinates");
                if(!coordsList.isArray()||coordsList.size()<2||!route.path("duration").isNumber()||!route.path("distance").isNumber())return false;
                for(var pair:coordsList) if(!pair.isArray()||Math.abs(pair.path(0).asDouble(999))>180||Math.abs(pair.path(1).asDouble(999))>90)return false;
                return true;
            });
    }
}
