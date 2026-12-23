package mk.tripwise.service;

import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import mk.tripwise.repository.*;
import mk.tripwise.model.dto.Catalog;
import java.util.*;

@Service @RequiredArgsConstructor @Transactional
public class LibraryService {
    private final JdbcTemplate db;
    private final DestinationRepository cities;
    private final AttractionRepository attractions;
    private final UserRepository users;
    public record Library(List<Catalog.City> cities,List<Catalog.Sight> sights){}
    public record Task(long id,String label,boolean done){}

    private long owner(String email){
        return users.findByEmail(email).orElseThrow(()->new ResponseStatusException(UNAUTHORIZED)).getId();
    }
    public Library read(String email){
        long id=owner(email);
        var saved=db.queryForList("select city_id from saved_city where owner_id=?",Long.class,id);
        var sights=db.queryForList("select sight_id from saved_sight where owner_id=?",Long.class,id);
        return new Library(cities.findAllById(saved).stream().map(Catalog.City::of).toList(),
            attractions.findAllById(sights).stream().map(Catalog.Sight::of).toList());
    }
    public Library save(String email,boolean city,long id,boolean add){
        long user=owner(email);
        if(city?!cities.existsById(id):!attractions.existsById(id))
            throw new ResponseStatusException(NOT_FOUND,"Place not found");
        // Serialize competing saves for one owner before checking membership.
        db.queryForObject("select id from users where id=? for update",Long.class,user);
        if(add) {
            db.update(city?
                "insert into saved_city select ?,? where not exists (select 1 from saved_city where owner_id=? and city_id=?)":
                "insert into saved_sight select ?,? where not exists (select 1 from saved_sight where owner_id=? and sight_id=?)",
                user,id,user,id);
        } else {
            db.update(city?"delete from saved_city where owner_id=? and city_id=?":
                "delete from saved_sight where owner_id=? and sight_id=?",user,id);
        }
        return read(email);
    }
    private void check(String email,long trip){
        if(db.queryForList("select id from trip where id=? and user_id=? for update",Long.class,trip,owner(email)).isEmpty())
            throw new ResponseStatusException(NOT_FOUND,"Trip not found");
    }
    private List<Task> list(long trip){
        return db.query("select id,label,done from preparation where trip_id=? order by id",
            (r,i)->new Task(r.getLong(1),r.getString(2),r.getBoolean(3)),trip);
    }
    public List<Task> tasks(String email,long trip){
        check(email,trip);
        return list(trip);
    }
    public List<Task> add(String email,long trip,List<String> labels){
        check(email,trip);
        var existing=new HashSet<>(list(trip).stream().map(Task::label).toList());
        for(var raw:labels){
            String label=raw.strip();
            if(!existing.add(label)) continue;
            if(existing.size()>100) throw new ResponseStatusException(CONFLICT,"Checklist limit reached");
            db.update("insert into preparation(trip_id,label) values (?,?)",trip,label);
        }
        return list(trip);
    }
    public List<Task> update(String email,long trip,long task,Boolean done){
        check(email,trip);
        int count=done==null?db.update("delete from preparation where trip_id=? and id=?",trip,task):
            db.update("update preparation set done=? where trip_id=? and id=?",done,trip,task);
        if(count!=1) throw new ResponseStatusException(NOT_FOUND,"Item not found");
        return list(trip);
    }
}
