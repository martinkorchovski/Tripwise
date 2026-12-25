package mk.tripwise;

import jakarta.servlet.*;
import jakarta.servlet.http.*;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import java.io.IOException;
import java.util.*;

@Component
public class AuthThrottle extends OncePerRequestFilter {
    private final Map<String,Integer> counters=new HashMap<>();
    private long minute;
    synchronized boolean allowed(String address,long now){
        if(now/60000!=minute){counters.clear();minute=now/60000;}
        if(counters.size()>=4096&&!counters.containsKey(address)) return false;
        return counters.merge(address,1,Integer::sum)<=(address.startsWith("planner:")?90:20);
    }
    protected void doFilterInternal(HttpServletRequest req,HttpServletResponse res,FilterChain chain)
            throws IOException,ServletException {
        String path=req.getServletPath();
        boolean sensitive=("POST".equals(req.getMethod())&&Set.of("/auth/login","/auth/register").contains(path))
            ||("DELETE".equals(req.getMethod())&&"/auth/me".equals(path));
        boolean provider=path.startsWith("/providers/")&&!"OPTIONS".equals(req.getMethod());
        boolean planning="POST".equals(req.getMethod())&&Set.of("/recommendations","/trips/preview").contains(path);
        String bucket=sensitive?"auth:":provider?"providers:":"planner:";
        if((sensitive||provider||planning)&&!allowed(bucket+req.getRemoteAddr(),System.currentTimeMillis())){
            res.setStatus(429);
            res.setHeader("Retry-After","60");
            res.setContentType("application/json");
            res.getWriter().write("{\"status\":429,\"message\":\"Too many attempts. Try again in a minute.\"}");
            return;
        }
        chain.doFilter(req,res);
    }
}
