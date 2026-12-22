insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Sofia','Bulgaria','Sofia City','Europe','City breaks, Culture, History, Budget, Food','Mild','4,5,6,9','Walk from a gold-domed cathedral to theatre gardens and Roman ruins.',42.6977,23.3219,55,20,4,'https://images.unsplash.com/photo-1547629872-05cec7e4ff6c?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Sofia' and country='Bulgaria');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Alexander Nevsky Cathedral','LANDMARK',42.6959,23.3329,0,45,4 from destination d where d.name='Sofia' and d.country='Bulgaria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Alexander Nevsky Cathedral');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ivan Vazov National Theatre','ART',42.6943,23.326,12,110,4 from destination d where d.name='Sofia' and d.country='Bulgaria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ivan Vazov National Theatre');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ancient Serdica','HISTORY',42.6978,23.3226,0,50,4 from destination d where d.name='Sofia' and d.country='Bulgaria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ancient Serdica');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Borisova Gradina','NATURE',42.6848,23.3439,0,75,4 from destination d where d.name='Sofia' and d.country='Bulgaria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Borisova Gradina');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Central Market Hall','FOOD',42.6998,23.322,6,45,4 from destination d where d.name='Sofia' and d.country='Bulgaria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Central Market Hall');

insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Ohrid','North Macedonia','Southwestern','Europe','Nature, Culture, Budget, Beach, Romantic, Family','Mild','5,6,7,8,9','Follow lakeside paths from the old port to the cliffs at Kaneo.',41.112,20.799,48,17,3,'https://images.unsplash.com/photo-1611845697829-77c54b55801b?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Ohrid' and country='North Macedonia');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Saint John at Kaneo','LANDMARK',41.1111,20.7889,3,40,4 from destination d where d.name='Ohrid' and d.country='North Macedonia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Saint John at Kaneo');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Plaosnik','HISTORY',41.1127,20.7909,3,55,4 from destination d where d.name='Ohrid' and d.country='North Macedonia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Plaosnik');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Samuel Fortress','HISTORY',41.115,20.7906,3,60,4 from destination d where d.name='Ohrid' and d.country='North Macedonia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Samuel Fortress');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ancient Theatre of Ohrid','ART',41.1145,20.7932,0,35,4 from destination d where d.name='Ohrid' and d.country='North Macedonia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ancient Theatre of Ohrid');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Potpesh Beach','BEACH',41.1108,20.792,0,90,4 from destination d where d.name='Ohrid' and d.country='North Macedonia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Potpesh Beach');

insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Athens','Greece','Attica','Europe','City breaks, History, Culture, Food, Nightlife','Warm','3,4,5,9,10','Explore the Acropolis, then head into the market streets around Monastiraki.',37.9838,23.7275,81,27,6,'https://images.unsplash.com/photo-1571759796533-4aa0e23f040c?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Athens' and country='Greece');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Acropolis of Athens','HISTORY',37.9715,23.7257,30,120,4 from destination d where d.name='Athens' and d.country='Greece'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Acropolis of Athens');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Acropolis Museum','MUSEUM',37.9684,23.7285,20,100,4 from destination d where d.name='Athens' and d.country='Greece'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Acropolis Museum');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'National Garden','NATURE',37.9726,23.738,0,55,4 from destination d where d.name='Athens' and d.country='Greece'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='National Garden');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Varvakios Central Market','FOOD',37.981,23.7267,7,55,4 from destination d where d.name='Athens' and d.country='Greece'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Varvakios Central Market');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Monastiraki Square','LANDMARK',37.9761,23.7258,0,40,4 from destination d where d.name='Athens' and d.country='Greece'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Monastiraki Square');
