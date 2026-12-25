package mk.tripwise;

import java.time.Duration;
import java.util.*;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.oauth2.core.*;
import org.springframework.security.oauth2.jwt.*;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.server.resource.authentication.JwtGrantedAuthoritiesConverter;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.web.cors.*;
import mk.tripwise.repository.UserRepository;

@Configuration
public class SecurityConfig {
    @Bean BCryptPasswordEncoder encoder(){return new BCryptPasswordEncoder(12);}
    @Bean SecretKeySpec key(@Value("${JWT_SECRET:}") String secret,
                           @Value("${tripwise.local:false}") boolean local) {
        byte[] bytes=Base64.getDecoder().decode(secret);
        if(bytes.length==0 && local) {
            bytes=new byte[32];
            new java.security.SecureRandom().nextBytes(bytes);
        }
        if(bytes.length!=32) throw new IllegalStateException("Configure JWT_SECRET as 32 random bytes in Base64");
        return new SecretKeySpec(bytes,"HmacSHA256");
    }
    @Bean JwtEncoder tokens(SecretKeySpec key) {
        return NimbusJwtEncoder.withSecretKey(key).build();
    }
    @Bean JwtDecoder decoder(SecretKeySpec key,UserRepository users) {
        var decoder=NimbusJwtDecoder.withSecretKey(key).build();
        OAuth2TokenValidator<Jwt> session=jwt->Optional.ofNullable(jwt.getSubject()).flatMap(users::findByEmail)
            .filter(u->jwt.getExpiresAt()!=null && jwt.getClaim("uid") instanceof Number id && Objects.equals(u.getId(),id.longValue())
                && jwt.getClaim("ver") instanceof Number version && Objects.equals(u.getSessionVersion(),version.longValue())
                && Objects.equals(u.getRole(),jwt.getClaimAsString("role")))
            .map(u->OAuth2TokenValidatorResult.success()).orElseGet(()->OAuth2TokenValidatorResult.failure(
                new OAuth2Error("invalid_token")));
        decoder.setJwtValidator(new DelegatingOAuth2TokenValidator<>(JwtValidators.createDefaultWithIssuer("tripwise"),
            new JwtTimestampValidator(Duration.ZERO),session));
        return decoder;
    }
    @Bean SecurityFilterChain security(HttpSecurity http,@Value("${APP_ORIGIN:http://localhost:5173}") String origin) throws Exception {
        var cors=new CorsConfiguration();
        cors.setAllowedOrigins(List.of(origin));
        cors.setAllowedMethods(List.of("GET","POST","PUT","DELETE","OPTIONS"));
        cors.setAllowedHeaders(List.of("Authorization","Content-Type"));
        var source=new UrlBasedCorsConfigurationSource();
        source.registerCorsConfiguration("/**",cors);
        var roles=new JwtGrantedAuthoritiesConverter();
        roles.setAuthoritiesClaimName("role");
        roles.setAuthorityPrefix("ROLE_");
        var converter=new JwtAuthenticationConverter();
        converter.setJwtGrantedAuthoritiesConverter(roles);
        return http.cors(c->c.configurationSource(source))
            .csrf(c->c.disable()).logout(l->l.disable())
            .sessionManagement(s->s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
            .authorizeHttpRequests(a->a
                .requestMatchers(HttpMethod.POST,"/providers/route","/auth/login","/auth/register","/recommendations","/trips/preview").permitAll()
                .requestMatchers(HttpMethod.GET,"/providers","/providers/**","/destinations","/destinations/**","/attractions","/attractions/**","/categories").permitAll()
                .requestMatchers("/admin","/admin/**","/destinations/**","/attractions/**","/categories/**","/destinations","/attractions","/categories").hasRole("ADMIN")
                .anyRequest().authenticated())
            .oauth2ResourceServer(o->o.jwt(j->j.jwtAuthenticationConverter(converter))
                .authenticationEntryPoint((req,res,e)->{
                    res.setStatus(401);
                    res.setContentType("application/json");
                    res.getWriter().write("{\"status\":401,\"message\":\"Please sign in again\"}");
                }))
            .exceptionHandling(e->e.accessDeniedHandler((req,res,x)->{
                res.setStatus(403);
                res.setContentType("application/json");
                res.getWriter().write("{\"status\":403,\"message\":\"Administrator access required\"}");
            })).build();
    }
}
