package mk.tripwise.model.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import java.util.Set;
import mk.tripwise.model.domain.Category;

public record TripRequest(
    @Positive Long destinationId, @NotBlank @Size(max=80) String departure,
    @NotNull LocalDate startDate, @Min(1) @Max(14) int days,
    @Min(1) @Max(50) int travellers, @DecimalMin("0.01") @Max(1000000000) double budget,
    @NotNull @Pattern(regexp="EUR|USD|GBP|MKD|CHF|RSD|TRY|JPY|AUD|CAD") String currency,
    @NotEmpty Set<@NotNull Category> interests, @NotBlank @Size(max=60) String style,
    @NotBlank @Size(max=40) String climate,
    @NotNull @Pattern(regexp="Relaxed|Balanced|Intensive") String pace,
    @NotNull @Pattern(regexp="Any|Flight|Bus|Train|Car|Combined") String transport,
    @NotNull @Pattern(regexp="Any|Hotel|Hostel|Apartment|Resort|Guesthouse|Budget|Luxury") String stay,
    boolean driving, @PositiveOrZero @Max(50000) double roadKm,
    @Positive @Max(100) double consumption, @Positive @Max(10000) double fuelPrice,
    @PositiveOrZero @Max(1000000) double tolls, @PositiveOrZero @Max(1000000) double parking,
    @PositiveOrZero @Max(100000000) double extras, @Min(0) @Max(100) int contingency,
    @jakarta.validation.Valid Journey journey
) {
    public record Journey(@Min(-90) @Max(90) Double latitude,@Min(-180) @Max(180) Double longitude,
        @Pattern(regexp="|[A-Z]{3}") String fromAirport,@Pattern(regexp="|[A-Z]{3}") String toAirport,
        @Pattern(regexp="Economy|Premium|Business") String cabin){}
    public int limit() {
        return switch(pace) { case "Relaxed" -> 240; case "Balanced" -> 360; default -> 480; };
    }
}
