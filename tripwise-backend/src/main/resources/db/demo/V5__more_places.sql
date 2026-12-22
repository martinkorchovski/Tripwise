insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Kyoto','Japan','Kansai','Asia','Culture, History, Food, Romantic','Mild','3,4,10,11','Walk along the Kamo River between market stalls and the lanes of Gion.',35.005,135.768,92,28,7,'https://images.unsplash.com/photo-1493976040374-85c8e12f0c0e?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Kyoto' and country='Japan');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Nishiki Market','FOOD',35.005,135.7647,0,75,4 from destination d where name='Kyoto' and country='Japan'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Nishiki Market');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Yasaka Shrine','HISTORY',35.0036,135.7785,0,75,4 from destination d where name='Kyoto' and country='Japan'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Yasaka Shrine');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Maruyama Park','NATURE',35.0035,135.7815,0,75,4 from destination d where name='Kyoto' and country='Japan'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Maruyama Park');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Kiyomizu-dera','HISTORY',34.9949,135.785,4,75,4 from destination d where name='Kyoto' and country='Japan'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Kiyomizu-dera');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Kyoto National Museum','MUSEUM',34.99,135.773,7,75,4 from destination d where name='Kyoto' and country='Japan'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Kyoto National Museum');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Lisbon','Portugal','Lisboa','Europe','City breaks, Culture, Food, Budget','Warm','4,5,9,10','Follow the tiled streets of Alfama downhill to the Tagus waterfront.',38.713,-9.139,78,23,6,'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Lisbon' and country='Portugal');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Commerce Square','LANDMARK',38.7076,-9.1366,0,75,4 from destination d where name='Lisbon' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Commerce Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Santa Justa Lift','LANDMARK',38.7121,-9.1394,6,75,4 from destination d where name='Lisbon' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Santa Justa Lift');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Lisbon Cathedral','HISTORY',38.7098,-9.1334,0,75,4 from destination d where name='Lisbon' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Lisbon Cathedral');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Time Out Market','FOOD',38.7071,-9.1457,0,75,4 from destination d where name='Lisbon' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Time Out Market');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Sao Jorge Castle','HISTORY',38.7139,-9.1335,15,75,4 from destination d where name='Lisbon' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Sao Jorge Castle');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Cape Town','South Africa','Western Cape','Africa','Hiking, Nature, Beach, Adventure, Road trips','Warm','1,2,3,11,12','Combine central gardens and museums with walks at the foot of Table Mountain.',-33.925,18.424,75,20,9,'https://images.unsplash.com/photo-1580060839134-75a5edca2e99?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Cape Town' and country='South Africa');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Company Gardens','NATURE',-33.928,18.417,0,75,4 from destination d where name='Cape Town' and country='South Africa'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Company Gardens');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'District Six Museum','MUSEUM',-33.9277,18.4237,4,75,4 from destination d where name='Cape Town' and country='South Africa'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='District Six Museum');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Greenmarket Square','SHOPPING',-33.922,18.42,0,75,4 from destination d where name='Cape Town' and country='South Africa'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Greenmarket Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Castle of Good Hope','HISTORY',-33.926,18.428,4,75,4 from destination d where name='Cape Town' and country='South Africa'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Castle of Good Hope');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Table Mountain lower cable station','SPORT',-33.948,18.403,23,75,4 from destination d where name='Cape Town' and country='South Africa'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Table Mountain lower cable station');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Nice','France','French Riviera','Europe','Beach, Luxury, Romantic, Relaxation, Food','Warm','5,6,9','Browse the market in the old town before a walk along the Mediterranean.',43.697,7.27,118,35,7,'' where not exists(select 1 from destination where name='Nice' and country='France');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Castle Hill','NATURE',43.695,7.28,0,75,4 from destination d where name='Nice' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Castle Hill');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Cours Saleya','FOOD',43.6956,7.2754,0,75,4 from destination d where name='Nice' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Cours Saleya');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Plage Beau Rivage','BEACH',43.695,7.269,0,75,4 from destination d where name='Nice' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Plage Beau Rivage');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Place Massena','LANDMARK',43.6973,7.27,0,75,4 from destination d where name='Nice' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Place Massena');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Matisse Museum','ART',43.719,7.276,12,75,4 from destination d where name='Nice' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Matisse Museum');

