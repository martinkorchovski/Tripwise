package mk.tripwise.model.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.Set;
import mk.tripwise.model.domain.Category;

public record TripRequest(
    @Positive Long destinationId, @NotBlank @Size(max=80) String departure,
    @NotNull @FutureOrPresent LocalDate startDate, @Min(1) @Max(14) int days,
    @Min(1) @Max(50) int travellers, @Digits(integer=10,fraction=2) @DecimalMin("0.01") @Max(1000000000) double budget,
    @NotNull @Pattern(regexp="EUR|USD|GBP|MKD|CHF|RSD|TRY|JPY|AUD|CAD") String currency,
    @NotNull Set<@NotNull Category> interests, @NotBlank @Size(max=60) String style,
    @NotBlank @Size(max=40) String climate,
    @NotNull @Pattern(regexp="Relaxed|Balanced|Intensive") String pace,
    @NotNull @Pattern(regexp="Any|Flight|Bus|Train|Car|Combined") String transport,
    @NotNull @Pattern(regexp="Any|Hotel|Hostel|Apartment|Resort|Guesthouse|Budget|Luxury") String stay,
    boolean driving, @PositiveOrZero @Max(50000) double roadKm,
    @Positive @Max(100) double consumption, @Positive @Max(10000) double fuelPrice,
    @PositiveOrZero @Max(1000000) double tolls, @PositiveOrZero @Max(1000000) double parking,
    @PositiveOrZero @Max(100000000) double extras, @Min(0) @Max(100) int contingency,
    @jakarta.validation.Valid Journey journey,
    @Pattern(regexp="Budget|Standard|Premium") String stayLevel,
    @jakarta.validation.Valid Prices prices
) {
    public record Prices(@NotNull @Positive Long destinationId,
        @Size(max=40) String transport, @PositiveOrZero @Max(1000000000) @Digits(integer=10,fraction=2) Double travelTotal,
        @Size(max=40) String stay, @PositiveOrZero @Max(1000000000) @Digits(integer=10,fraction=2) Double stayTotal, Boolean lowDorm) {}

    public TripRequest {
        if(interests==null)interests=Set.of();
        // Older saved plans represented the hotel price band as a stay type.
        if("Budget".equals(stay)||"Luxury".equals(stay)){
            stayLevel="Luxury".equals(stay)?"Premium":"Budget";
            stay="Hotel";
        }
        if(stayLevel==null)stayLevel="Standard";
    }
    public TripRequest(Long destinationId,String departure,LocalDate startDate,int days,int travellers,double budget,
        String currency,Set<Category> interests,String style,String climate,String pace,String transport,String stay,
        boolean driving,double roadKm,double consumption,double fuelPrice,double tolls,double parking,double extras,
        int contingency,Journey journey){
        this(destinationId,departure,startDate,days,travellers,budget,currency,interests,style,climate,pace,
            transport,stay,driving,roadKm,consumption,fuelPrice,tolls,parking,extras,contingency,journey,"Standard",null);
    }
    public record Journey(@Min(-90) @Max(90) Double latitude,@Min(-180) @Max(180) Double longitude,
        @Pattern(regexp="|[A-Z]{3}") String fromAirport,@Pattern(regexp="|[A-Z]{3}") String toAirport,
        @Pattern(regexp="Economy|Premium|Business") String cabin){}
    @com.fasterxml.jackson.annotation.JsonIgnore
    @AssertTrue(message="Provide both origin coordinates or neither")
    public boolean isOriginComplete(){
        return journey==null||(journey.latitude()==null)==(journey.longitude()==null);
    }
    public int limit() {
        return switch(pace) { case "Relaxed" -> 240; case "Balanced" -> 360; default -> 480; };
    }
}
