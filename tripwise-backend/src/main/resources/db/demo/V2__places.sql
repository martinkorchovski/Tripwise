insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Rome','Italy','Lazio','Europe','History, Culture, Romantic, Food','Mild','4,5,9,10','Wander from ancient amphitheatres to fountains and espresso bars.',41.895,12.482,94,30,7,'https://images.unsplash.com/photo-1552832230-c0197dd311b5?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Rome' and country='Italy');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Colosseum','HISTORY',41.8902,12.4922,18,90,4.8 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Colosseum');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Pantheon','HISTORY',41.8986,12.4769,5,75,4.7 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Pantheon');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Trevi Fountain','LANDMARK',41.9009,12.4833,0,60,4.6 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Trevi Fountain');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Villa Borghese','NATURE',41.9142,12.4852,0,105,4.5 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Villa Borghese');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Capitoline Museums','MUSEUM',41.893,12.483,16,90,4.3999999999999995 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Capitoline Museums');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Campo de Fiori','FOOD',41.8955,12.4722,0,75,4.3 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Campo de Fiori');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Spanish Steps','ART',41.9059,12.4823,0,60,4.199999999999999 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Spanish Steps');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Piazza Navona','ART',41.8992,12.4731,0,105,4.1 from destination d where name='Rome' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Piazza Navona');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Barcelona','Spain','Catalonia','Europe','Beach, Nightlife, Culture, Family','Warm','5,6,9','Pair modernist architecture with a swim on the Mediterranean coast.',41.387,2.17,105,29,8,'https://images.unsplash.com/photo-1583422409516-2895a77efded?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Barcelona' and country='Spain');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Sagrada Familia','LANDMARK',41.4036,2.1744,26,90,4.8 from destination d where name='Barcelona' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Sagrada Familia');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'La Boqueria','FOOD',41.3817,2.1716,0,75,4.7 from destination d where name='Barcelona' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='La Boqueria');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Barceloneta Beach','BEACH',41.3784,2.1925,0,60,4.6 from destination d where name='Barcelona' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Barceloneta Beach');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Park Guell','NATURE',41.4145,2.1527,10,105,4.5 from destination d where name='Barcelona' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Park Guell');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Casa Batllo','ART',41.3917,2.165,25,90,4.3999999999999995 from destination d where name='Barcelona' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Casa Batllo');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Picasso Museum','MUSEUM',41.3852,2.1809,14,75,4.3 from destination d where name='Barcelona' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Picasso Museum');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Prague','Czechia','Bohemia','Europe','Budget, City breaks, Romantic, History','Mild','4,5,9,12','Explore cobbled lanes and Gothic spires along the Vltava.',50.087,14.421,68,21,5,'https://images.unsplash.com/photo-1541849546-216549ae216d?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Prague' and country='Czechia');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Charles Bridge','HISTORY',50.0865,14.4114,0,90,4.8 from destination d where name='Prague' and country='Czechia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Charles Bridge');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Old Town Square','LANDMARK',50.0875,14.4213,0,75,4.7 from destination d where name='Prague' and country='Czechia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Old Town Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Prague Castle','HISTORY',50.0911,14.4016,16,60,4.6 from destination d where name='Prague' and country='Czechia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Prague Castle');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Letna Park','NATURE',50.096,14.417,0,105,4.5 from destination d where name='Prague' and country='Czechia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Letna Park');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'National Museum','MUSEUM',50.079,14.43,12,90,4.3999999999999995 from destination d where name='Prague' and country='Czechia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='National Museum');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Innsbruck','Austria','Tyrol','Europe','Mountain, Skiing, Winter, Hiking, Adventure','Cool','1,2,3,12','Base yourself below the Nordkette for Alpine days and old town evenings.',47.268,11.394,114,32,9,'' where not exists(select 1 from destination where name='Innsbruck' and country='Austria');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Golden Roof','HISTORY',47.2686,11.3933,0,90,4.8 from destination d where name='Innsbruck' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Golden Roof');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Bergisel Ski Jump','SPORT',47.249,11.399,12,75,4.7 from destination d where name='Innsbruck' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Bergisel Ski Jump');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Hofgarten','NATURE',47.272,11.398,0,60,4.6 from destination d where name='Innsbruck' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Hofgarten');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Hofburg','MUSEUM',47.269,11.395,10,105,4.5 from destination d where name='Innsbruck' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Hofburg');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Ubud','Indonesia','Bali','Asia','Tropical islands, Exotic, Wellness, Nature, Relaxation','Tropical','5,6,7,8,9','Walk forest trails, visit temple courtyards and browse Balinese crafts.',-8.507,115.263,44,13,5,'https://images.unsplash.com/photo-1537996194471-e657df975ab4?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Ubud' and country='Indonesia');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Monkey Forest','NATURE',-8.519,115.259,6,90,4.8 from destination d where name='Ubud' and country='Indonesia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Monkey Forest');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ubud Palace','HISTORY',-8.5067,115.2625,0,75,4.7 from destination d where name='Ubud' and country='Indonesia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ubud Palace');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Campuhan Ridge','NATURE',-8.502,115.254,0,60,4.6 from destination d where name='Ubud' and country='Indonesia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Campuhan Ridge');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ubud Art Market','SHOPPING',-8.5073,115.2631,0,105,4.5 from destination d where name='Ubud' and country='Indonesia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ubud Art Market');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Blanco Museum','ART',-8.506,115.253,6,90,4.3999999999999995 from destination d where name='Ubud' and country='Indonesia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Blanco Museum');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Hurghada','Egypt','Red Sea','Africa','Beach, Exotic, Family, Relaxation, Budget','Warm','3,4,5,10,11','Spend slow days by the Red Sea and evenings on the marina.',27.222,33.839,40,14,4,'' where not exists(select 1 from destination where name='Hurghada' and country='Egypt');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Hurghada Marina','LANDMARK',27.226,33.842,0,90,4.8 from destination d where name='Hurghada' and country='Egypt'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Hurghada Marina');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Al Mina Mosque','HISTORY',27.23,33.843,0,75,4.7 from destination d where name='Hurghada' and country='Egypt'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Al Mina Mosque');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Old Vic Beach','BEACH',27.189,33.838,6,60,4.6 from destination d where name='Hurghada' and country='Egypt'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Old Vic Beach');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'El Sakala Square','SHOPPING',27.224,33.837,0,105,4.5 from destination d where name='Hurghada' and country='Egypt'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='El Sakala Square');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'New York','United States','New York','North America','City breaks, Nightlife, Luxury, Food','Mild','4,5,9,10','Cross Manhattan on foot from Midtown galleries to green spaces.',40.758,-73.985,210,54,12,'https://images.unsplash.com/photo-1485871981521-5b1fd3805eee?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='New York' and country='United States');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Central Park','NATURE',40.7829,-73.9654,0,90,4.8 from destination d where name='New York' and country='United States'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Central Park');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'MoMA','ART',40.7614,-73.9776,28,75,4.7 from destination d where name='New York' and country='United States'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='MoMA');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Times Square','NIGHTLIFE',40.758,-73.9855,0,60,4.6 from destination d where name='New York' and country='United States'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Times Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Bryant Park','FAMILY',40.7536,-73.9836,0,105,4.5 from destination d where name='New York' and country='United States'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Bryant Park');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Empire State Building','LANDMARK',40.7484,-73.9857,40,90,4.3999999999999995 from destination d where name='New York' and country='United States'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Empire State Building');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Rio de Janeiro','Brazil','Southeast','South America','Beach, Tropical islands, Nature, Nightlife, Adventure','Tropical','2,3,9,10','Follow the beachfront from Copacabana to sunset at Arpoador.',-22.977,-43.19,74,21,6,'https://images.unsplash.com/photo-1483729558449-99ef09a8c325?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Rio de Janeiro' and country='Brazil');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Copacabana Beach','BEACH',-22.971,-43.182,0,90,4.8 from destination d where name='Rio de Janeiro' and country='Brazil'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Copacabana Beach');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Copacabana Fort','HISTORY',-22.986,-43.186,3,75,4.7 from destination d where name='Rio de Janeiro' and country='Brazil'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Copacabana Fort');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Arpoador','NATURE',-22.99,-43.191,0,60,4.6 from destination d where name='Rio de Janeiro' and country='Brazil'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Arpoador');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ipanema Beach','BEACH',-22.984,-43.205,0,105,4.5 from destination d where name='Rio de Janeiro' and country='Brazil'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ipanema Beach');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Sydney','Australia','New South Wales','Oceania','Beach, Road trips, Family, Culture','Warm','3,4,10,11','Trace harbour paths from the opera house to waterfront markets.',-33.862,151.21,140,42,11,'https://images.unsplash.com/photo-1506973035872-a4ec16b8e8d9?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Sydney' and country='Australia');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Opera House','ART',-33.8568,151.2153,26,90,4.8 from destination d where name='Sydney' and country='Australia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Opera House');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Royal Botanic Garden','NATURE',-33.864,151.216,0,75,4.7 from destination d where name='Sydney' and country='Australia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Royal Botanic Garden');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'The Rocks','HISTORY',-33.859,151.208,0,60,4.6 from destination d where name='Sydney' and country='Australia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='The Rocks');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Museum of Contemporary Art','MUSEUM',-33.86,151.209,12,105,4.5 from destination d where name='Sydney' and country='Australia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Museum of Contemporary Art');

