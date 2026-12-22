package mk.tripwise.service;

import java.util.*;
import lombok.RequiredArgsConstructor;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.HttpStatus;
import mk.tripwise.model.domain.Category;
import mk.tripwise.repository.StyleRepository;

@Service @RequiredArgsConstructor
public class CategoryService {
    private final JdbcTemplate jdbc;
    private final StyleRepository styles;

    public Map<String,Object> catalogue() {
        var hidden=jdbc.queryForList("select code from hidden_category",String.class);
        return Map.of("interests",Arrays.stream(Category.values()).filter(c->!hidden.contains(c.name())).toList(),
                "hidden",hidden,"styles",styles.findAll().stream().map(s->s.getName()).sorted().toList());
    }
    @org.springframework.transaction.annotation.Transactional(isolation=org.springframework.transaction.annotation.Isolation.SERIALIZABLE)
    public void visible(Category category,boolean enabled) {
        if(enabled) {
            jdbc.update("delete from hidden_category where code=?",category.name());
        } else {
            if(jdbc.queryForObject("select count(*) from hidden_category",Integer.class)>=Category.values().length-1)
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Keep at least one interest visible");
            jdbc.update("insert into hidden_category(code) values(?)",category.name());
        }
    }
}
