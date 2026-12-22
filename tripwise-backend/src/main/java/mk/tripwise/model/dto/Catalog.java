package mk.tripwise.model.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import mk.tripwise.model.domain.*;

public class Catalog {
    public record City(Long id,@NotBlank @Size(max=100) String name,@NotBlank String country,
        @NotBlank String region,@NotBlank String continent,@NotBlank String styles,@NotBlank String climate,
        @NotBlank String season,@NotBlank @Size(max=255) String description,
        @Pattern(regexp="(https://[^ ]+|)") String image,
        @Min(-90) @Max(90) double latitude,@Min(-180) @Max(180) double longitude,
        @PositiveOrZero @Max(100000) double nightly,@PositiveOrZero @Max(100000) double food,
        @PositiveOrZero @Max(100000) double localCost) {
        public static City of(Destination d) {
            return new City(d.getId(),d.getName(),d.getCountry(),d.getRegion(),d.getContinent(),d.getStyles(),
                d.getClimate(),d.getSeason(),d.getDescription(),d.getImage(),d.getLatitude(),d.getLongitude(),
                d.getNightly(),d.getFood(),d.getLocalCost());
        }
    }
    public record Sight(Long id,@NotBlank @Size(max=150) String name,@NotNull Category category,
        @Min(-90) @Max(90) double latitude,@Min(-180) @Max(180) double longitude,
        @NotNull @PositiveOrZero @Digits(integer=7,fraction=2) BigDecimal price,
        @Min(1) @Max(480) int durationMinutes,@Min(0) @Max(5) double rating,@NotNull @Positive Long destinationId) {
        public static Sight of(Attraction a) {
            return new Sight(a.getId(),a.getName(),a.getCategory(),a.getLatitude(),a.getLongitude(),
                a.getPrice(),a.getDurationMinutes(),a.getRating(),a.getDestination().getId());
        }
    }
}
