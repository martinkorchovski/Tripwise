package mk.tripwise.service;

import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.util.*;
import org.springframework.stereotype.Component;
import tools.jackson.databind.*;

@Component
public class ProviderHttp {
    public record Result(JsonNode data,Instant fetched) {}
    private record Entry(Result result,Instant expires){}
    private final Map<String,Entry> entries=new LinkedHashMap<>();
    private final Map<String,Instant> retry=new HashMap<>();
    public record Check(Instant checked,Instant fetched,boolean available){}
    private final Map<String,Check> checks=new java.util.concurrent.ConcurrentHashMap<>();
    public Map<String,Check> checks(){return Map.copyOf(checks);}
    private String service(URI uri){
        return switch(uri.getHost()){
            case "transport.opendata.ch" -> "timetable";
            case "api.frankfurter.dev" -> "currency";
            case "api.open-meteo.com" -> "weather";
            case "geocoding-api.open-meteo.com" -> "geography";
            default -> "routing";
        };
    }
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(2)).build();
    private final ObjectMapper mapper;

    public ProviderHttp(ObjectMapper mapper){this.mapper=mapper;}

    // Only server-owned adapters construct URLs. Never follow redirects or log queries.
    public Optional<Result> get(String url,Duration ttl){
        URI uri=URI.create(url);
        Instant now=Instant.now();
        synchronized(entries){
            var item=entries.get(url);
            if(item!=null && item.expires.isAfter(now)) return Optional.of(item.result);
            if(retry.getOrDefault(uri.getHost(),Instant.EPOCH).isAfter(now)) return Optional.empty();
            retry.put(uri.getHost(),now.plusSeconds(1));
        }
        try {
            var req=HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(4))
                .header("Accept","application/json").header("User-Agent","TripWise/1.0 (local travel planner)").GET().build();
            var response=client.send(req,HttpResponse.BodyHandlers.ofByteArray());
            if(response.statusCode()==200 && response.body().length<1000000){
                var data=mapper.readTree(response.body());
                if(data.isArray()||data.isObject()){
                    var value=new Result(data,Instant.now());
                    synchronized(entries){
                        if(entries.size()>=200) entries.remove(entries.keySet().iterator().next());
                        entries.put(url,new Entry(value,now.plus(ttl)));
                    }
                    checks.put(service(uri),new Check(value.fetched(),value.fetched(),true));
                    return Optional.of(value);
                }
            }
            if(response.statusCode()==429){
                long delay=600;
                try{delay=response.headers().firstValueAsLong("Retry-After").orElse(600);}
                catch(NumberFormatException ignored){ /* HTTP-date or unknown format, retain cooldown */ }
                pause(uri,Math.max(60,Math.min(delay,86400)));
                return Optional.empty();
            }
        } catch(InterruptedException ex){Thread.currentThread().interrupt();}
          catch(java.io.IOException|RuntimeException ex){ /* Provider failure is surfaced as unavailable. */ }
        pause(uri,30);
        return Optional.empty();
    }
    private void pause(URI uri,long seconds){
        checks.compute(service(uri),(key,old)->new Check(Instant.now(),old==null?null:old.fetched(),false));
        synchronized(entries){retry.put(uri.getHost(),Instant.now().plusSeconds(seconds));}
    }
}
