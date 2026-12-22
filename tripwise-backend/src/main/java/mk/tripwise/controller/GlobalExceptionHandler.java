package mk.tripwise.controller;

import java.time.Instant;
import java.util.*;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.*;
import org.springframework.dao.*;
import org.springframework.web.ErrorResponse;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.beans.TypeMismatchException;

@RestControllerAdvice
public class GlobalExceptionHandler {
    @ExceptionHandler(Exception.class)
    ResponseEntity<?> error(Exception ex,HttpServletRequest request) {
        int status=500;
        String message="Unable to process request";
        var details=new TreeMap<String,String>();
        if(ex instanceof MethodArgumentNotValidException bad) {
            status=400;
            message="Check the highlighted fields";
            bad.getBindingResult().getFieldErrors().forEach(e->details.put(e.getField(),e.getDefaultMessage()));
        } else if(ex instanceof ResponseStatusException e) {
            status=e.getStatusCode().value();
            message=Objects.requireNonNullElse(e.getReason(),"Request failed");
        } else if(ex instanceof DataIntegrityViolationException || ex instanceof OptimisticLockingFailureException) {
            status=409;
            message="Record is referenced, duplicated or changed. Refresh and try again.";
        } else if(ex instanceof HttpMessageNotReadableException || ex instanceof TypeMismatchException) {
            status=400;
            message="Invalid request format";
        } else if(ex instanceof ErrorResponse e) {
            status=e.getStatusCode().value();
            message="Invalid request";
        }
        return ResponseEntity.status(status).body(Map.of("timestamp",Instant.now(),"status",status,
            "code",HttpStatus.valueOf(status).name(),"message",message,"path",request.getRequestURI(),"details",details));
    }
}
