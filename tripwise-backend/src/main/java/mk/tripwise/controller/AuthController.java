package mk.tripwise.controller;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import java.security.Principal;
import lombok.RequiredArgsConstructor;
import org.springframework.boot.*;
import org.springframework.core.env.Environment;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.jose.jws.MacAlgorithm;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import static org.springframework.http.HttpStatus.*;
import mk.tripwise.model.domain.User;
import mk.tripwise.repository.*;

@RestController @RequiredArgsConstructor
public class AuthController implements ApplicationRunner {
    private final UserRepository users;
    private final BCryptPasswordEncoder passwords;
    private final JwtEncoder tokens;
    private final TripRepository trips;
    private final Environment env;
    record Credentials(@Email @NotBlank @Size(max=200) String email,@NotNull @Size(min=8,max=72) String password) {}
    record Registration(@NotBlank @Size(max=60) String firstName,@NotBlank @Size(max=60) String lastName,
                        @Email @NotBlank @Size(max=200) String email,@NotNull @Size(min=15,max=72) String password) {}
    record Profile(String name,String email,String role) {
        static Profile of(User u){return new Profile(u.getName(),u.getEmail(),u.getRole());}
    }
    private final String dummyHash=new BCryptPasswordEncoder(12).encode(UUID.randomUUID().toString());
    private String normalize(String email){return email.strip().toLowerCase(Locale.ROOT);}
    private void check(String password){
        if(password.isBlank()||password.getBytes(java.nio.charset.StandardCharsets.UTF_8).length>72)
            throw new ResponseStatusException(BAD_REQUEST,"Password must be nonblank and at most 72 UTF-8 bytes");
    }
    private User create(String email,String name,String password,String role) {
        check(password);
        if(users.findByEmail(normalize(email)).isPresent()) throw new ResponseStatusException(CONFLICT,"Email already registered");
        User u=new User();
        u.setEmail(normalize(email));
        u.setPasswordHash(passwords.encode(password));
        u.setRole(role);
        u.setSessionVersion(0L);
        u.setName(name);
        return users.saveAndFlush(u);
    }
    public void run(ApplicationArguments args) {
        String email=env.getProperty("ADMIN_EMAIL",""), password=env.getProperty("ADMIN_PASSWORD","");
        if(!email.isBlank() && password.length()>=12 && users.findByEmail(normalize(email)).isEmpty())
            create(email,"Administrator",password,"ADMIN");
    }
    @PostMapping("/auth/register")
    Profile register(@Valid @RequestBody Registration r) {
        return Profile.of(create(r.email(),r.firstName().strip()+" "+r.lastName().strip(),r.password(),"USER"));
    }
    @PostMapping("/auth/login")
    Map<String,Object> login(@Valid @RequestBody Credentials r) {
        check(r.password());
        var u=users.findByEmail(normalize(r.email())).orElse(null);
        if(!passwords.matches(r.password(),u==null?dummyHash:u.getPasswordHash())||u==null||u.getRole()==null)
            throw new ResponseStatusException(UNAUTHORIZED,"Invalid email or password");
        var now=Instant.now();
        var claims=JwtClaimsSet.builder().issuer("tripwise").subject(u.getEmail()).issuedAt(now)
            .expiresAt(now.plusSeconds(3600)).claim("uid",u.getId()).claim("role",u.getRole()).claim("ver",u.getSessionVersion()).build();
        var header=JwsHeader.with(MacAlgorithm.HS256).build();
        return Map.of("token",tokens.encode(JwtEncoderParameters.from(header,claims)).getTokenValue(),"user",Profile.of(u));
    }
    @GetMapping("/auth/me") Profile me(Principal p){return Profile.of(users.findByEmail(p.getName()).orElseThrow());}
    @PostMapping("/auth/logout") void logout(Principal p) {
        var u=users.findByEmail(p.getName()).orElseThrow();
        u.setSessionVersion(u.getSessionVersion()+1);
        users.save(u);
    }
    record Confirmation(@NotBlank @Size(max=72) String password) {}

    @DeleteMapping("/auth/me")
    @org.springframework.transaction.annotation.Transactional
    void deleteAccount(Principal principal,@Valid @RequestBody Confirmation confirmation){
        var user=users.findByEmail(principal.getName()).orElseThrow();
        check(confirmation.password());
        if(!"USER".equals(user.getRole())||!passwords.matches(confirmation.password(),user.getPasswordHash()))
            throw new ResponseStatusException(FORBIDDEN,"Check your password. Only traveller accounts can be removed here.");
        trips.deleteAll(trips.findByUserId(user.getId()));
        trips.flush();
        users.delete(user);
    }

    @GetMapping("/admin") Map<String,Object> stats() {
        return Map.of("users",users.findAll().stream().map(Profile::of).toList(),"trips",trips.count());
    }
}
