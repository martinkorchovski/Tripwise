package mk.tripwise.service;

import java.time.*;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.scheduling.annotation.*;
import org.springframework.stereotype.Service;
import org.springframework.web.context.request.*;
import tools.jackson.databind.JsonNode;
import mk.tripwise.service.Providers.Rate;

@Service @EnableScheduling
public class ExchangeService implements Providers.CurrencyProvider {
    private final ProviderHttp http;
    private final Map<String,Double> fallback;
    private volatile Map<String,Rate> published=Map.of();
    @Value("${TRIPWISE_RATES:false}") private boolean enabled;

    private final String snapshotDate;
    public ExchangeService(ProviderHttp http){
        this.http=http;
        try(var stream=new org.springframework.core.io.ClassPathResource("reference-rates.json").getInputStream()){
            var mapper=new tools.jackson.databind.ObjectMapper();
            var snapshot=mapper.readTree(stream);
            snapshotDate=LocalDate.parse(snapshot.path("date").asString()).toString();
            fallback=Map.copyOf(mapper.convertValue(snapshot.path("rates"),
                new tools.jackson.core.type.TypeReference<Map<String,Double>>(){}));
        } catch(java.io.IOException e){throw new IllegalStateException("Missing currency snapshot",e);}
    }
    @Scheduled(fixedDelay=3600000)
    public void refresh(){
        if(!enabled)return;
        var updated=http.get("https://api.frankfurter.dev/v2/rates?base=EUR&quotes=USD,GBP,MKD,CHF,RSD,TRY,JPY,AUD,CAD",
            Duration.ofMinutes(55)).map(r->parse(r.data(),LocalDate.now(ZoneOffset.UTC))).orElse(Map.of());
        var next=new HashMap<>(published);
        next.putAll(updated);
        published=Map.copyOf(next);
    }
    public Map<String,Rate> parse(JsonNode rows,LocalDate today){
        Map<String,Rate> accepted=new HashMap<>();
        if(!rows.isArray()) return accepted;
        for(var row:rows){
            try {
                String code=row.path("quote").asString("");
                var date=LocalDate.parse(row.path("date").asString(""));
                double rate=row.path("rate").asDouble(-1);
                if("EUR".equals(row.path("base").asString("")) && !"EUR".equals(code) && fallback.containsKey(code)
                    && date.isAfter(today.minusDays(8))&&!date.isAfter(today)&&rate>0&&rate<100000)
                    accepted.put(code,new Rate(rate,"Frankfurter",date.toString()));
            } catch(java.time.format.DateTimeParseException ignored){}
        }
        return Map.copyOf(accepted);
    }
    public Rate quote(String code){
        var request=RequestContextHolder.getRequestAttributes();
        String key="tripwise.rate."+code;
        if(request!=null && request.getAttribute(key,0) instanceof Rate cached)return cached;
        Rate value=published.get(code);
        if(value==null||LocalDate.parse(value.date()).isBefore(LocalDate.now(ZoneOffset.UTC).minusDays(7)))
            value=new Rate(fallback.get(code),code.equals("EUR")?"Base EUR":"Frankfurter snapshot",code.equals("EUR")?"":snapshotDate);
        if(request!=null)request.setAttribute(key,value,0);
        return value;
    }
    public boolean enabled(){return enabled;}
    public Map<String,Rate> all(){
        var result=new TreeMap<String,Rate>();
        fallback.keySet().forEach(code->result.put(code,quote(code)));
        return result;
    }
}
