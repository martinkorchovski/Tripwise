-- New demo locations only. Public walks exclude paid entry, transport and purchases.
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Paris','France','Île-de-France','Europe','Culture, Romantic, City breaks, Food','Mild','4,5,6,9,10','Walk the Seine between Notre-Dame and the gardens of the Louvre.',48.8566,2.3522,172,45,9,'https://images.unsplash.com/photo-1502602898657-3e91760cbb34?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Paris' and country='France');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Notre-Dame riverside walk','HISTORY',48.853,2.3499,0,45,4 from destination d where name='Paris' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Notre-Dame riverside walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Place des Vosges','LANDMARK',48.8555,2.3655,0,40,4 from destination d where name='Paris' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Place des Vosges');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Louvre pyramid courtyard','ART',48.8606,2.3376,0,35,4 from destination d where name='Paris' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Louvre pyramid courtyard');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Tuileries Garden','NATURE',48.8635,2.3275,0,60,4 from destination d where name='Paris' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Tuileries Garden');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Eiffel Tower views from Trocadéro','LANDMARK',48.8629,2.2881,0,45,4 from destination d where name='Paris' and country='France'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Eiffel Tower views from Trocadéro');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'London','United Kingdom','Greater London','Europe','History, Family, Culture, Shopping','Cool','5,6,7,8,9','Follow the Thames past Westminster and discover the West End on foot.',51.5074,-0.1278,167,48,12,'https://images.unsplash.com/photo-1486299267070-83823f5448dd?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='London' and country='United Kingdom');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Westminster Bridge views','LANDMARK',51.5009,-0.1219,0,30,4 from destination d where name='London' and country='United Kingdom'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Westminster Bridge views');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'St James''s Park','NATURE',51.5025,-0.1348,0,60,4 from destination d where name='London' and country='United Kingdom'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='St James''s Park');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Trafalgar Square','HISTORY',51.508,-0.1281,0,35,4 from destination d where name='London' and country='United Kingdom'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Trafalgar Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Covent Garden piazza','SHOPPING',51.5117,-0.1228,0,45,4 from destination d where name='London' and country='United Kingdom'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Covent Garden piazza');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'South Bank riverside walk','ART',51.5068,-0.1165,0,70,4 from destination d where name='London' and country='United Kingdom'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='South Bank riverside walk');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Berlin','Germany','Berlin','Europe','History, Culture, Nightlife','Cool','5,6,7,8,9','Trace Berlin''s history between the Brandenburg Gate and Museum Island.',52.52,13.405,112,32,10,'https://images.unsplash.com/photo-1587330979470-3595ac045ab0?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Berlin' and country='Germany');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Brandenburg Gate','LANDMARK',52.5163,13.3777,0,30,4 from destination d where name='Berlin' and country='Germany'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Brandenburg Gate');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Reichstag exterior','HISTORY',52.5186,13.3762,0,25,4 from destination d where name='Berlin' and country='Germany'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Reichstag exterior');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Tiergarten walk','NATURE',52.5145,13.35,0,65,4 from destination d where name='Berlin' and country='Germany'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Tiergarten walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Museum Island riverside','ART',52.521,13.395,0,55,4 from destination d where name='Berlin' and country='Germany'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Museum Island riverside');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Gendarmenmarkt','HISTORY',52.5138,13.3924,0,35,4 from destination d where name='Berlin' and country='Germany'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Gendarmenmarkt');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Vienna','Austria','Vienna','Europe','Culture, History, Romantic, Food','Cool','5,6,7,8,9','Discover Viennese architecture on a walk through the historic centre.',48.2082,16.3738,123,36,9,'https://images.unsplash.com/photo-1774213020447-28a07e1c39ee?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Vienna' and country='Austria');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Stephansplatz','LANDMARK',48.2083,16.3731,0,35,4 from destination d where name='Vienna' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Stephansplatz');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Hofburg exterior at Michaelerplatz','HISTORY',48.2082,16.3661,0,40,4 from destination d where name='Vienna' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Hofburg exterior at Michaelerplatz');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Volksgarten','NATURE',48.208,16.361,0,50,4 from destination d where name='Vienna' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Volksgarten');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'MuseumsQuartier courtyard','ART',48.2034,16.3595,0,45,4 from destination d where name='Vienna' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='MuseumsQuartier courtyard');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Naschmarkt street walk','FOOD',48.1985,16.363,0,50,4 from destination d where name='Vienna' and country='Austria'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Naschmarkt street walk');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Madrid','Spain','Community of Madrid','Europe','Food, Culture, History, Nightlife','Mild','4,5,6,9,10','Discover old Madrid and pause in the shaded paths of El Retiro.',40.4168,-3.7038,166,32,7,'https://images.unsplash.com/photo-1539037116277-4db20889f2d4?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Madrid' and country='Spain');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Plaza Mayor','HISTORY',40.4154,-3.7074,0,35,4 from destination d where name='Madrid' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Plaza Mayor');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Puerta del Sol','LANDMARK',40.4168,-3.7038,0,30,4 from destination d where name='Madrid' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Puerta del Sol');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Retiro Park lake walk','NATURE',40.417,-3.684,0,70,4 from destination d where name='Madrid' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Retiro Park lake walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Palace views from Plaza de Oriente','LANDMARK',40.4181,-3.712,0,40,4 from destination d where name='Madrid' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Palace views from Plaza de Oriente');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Barrio de las Letras walk','ART',40.414,-3.698,0,55,4 from destination d where name='Madrid' and country='Spain'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Barrio de las Letras walk');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Amsterdam','Netherlands','North Holland','Europe','City breaks, Romantic, Culture','Cool','5,6,7,8,9','Explore canal bridges, the Jordaan and the green paths of Vondelpark.',52.373,4.893,200,42,10,'https://images.unsplash.com/photo-1780303062467-3530a9a52249?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Amsterdam' and country='Netherlands');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Dam Square','HISTORY',52.3731,4.8926,0,30,4 from destination d where name='Amsterdam' and country='Netherlands'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Dam Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Jordaan canal walk','LANDMARK',52.375,4.882,0,65,4 from destination d where name='Amsterdam' and country='Netherlands'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Jordaan canal walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Nine Streets window shopping','SHOPPING',52.37,4.883,0,50,4 from destination d where name='Amsterdam' and country='Netherlands'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Nine Streets window shopping');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Vondelpark','NATURE',52.358,4.868,0,60,4 from destination d where name='Amsterdam' and country='Netherlands'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Vondelpark');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Museumplein','ART',52.3578,4.881,0,35,4 from destination d where name='Amsterdam' and country='Netherlands'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Museumplein');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Budapest','Hungary','Central Hungary','Europe','Budget, History, Culture, Nightlife','Cool','5,6,7,8,9','Cross the Danube between castle views and the grand streets of Pest.',47.4979,19.0402,100,23,5,'https://images.unsplash.com/photo-1761157845286-7663794fd91d?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Budapest' and country='Hungary');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Chain Bridge walk','LANDMARK',47.4989,19.0437,0,35,4 from destination d where name='Budapest' and country='Hungary'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Chain Bridge walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Castle District streets','HISTORY',47.5019,19.0339,0,70,4 from destination d where name='Budapest' and country='Hungary'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Castle District streets');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Parliament views from Batthyány Square','LANDMARK',47.5067,19.0393,0,30,4 from destination d where name='Budapest' and country='Hungary'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Parliament views from Batthyány Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Margaret Island gardens','NATURE',47.525,19.047,0,80,4 from destination d where name='Budapest' and country='Hungary'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Margaret Island gardens');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Andrássy Avenue walk','SHOPPING',47.503,19.058,0,45,4 from destination d where name='Budapest' and country='Hungary'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Andrássy Avenue walk');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Istanbul','Türkiye','Marmara','Europe','History, Culture, Food, Shopping','Mild','4,5,6,9,10','Walk through Sultanahmet to the waterfront and cross Galata Bridge.',41.0082,28.9784,67,25,6,'https://images.unsplash.com/photo-1527838832700-5059252407fa?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Istanbul' and country='Türkiye');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Hippodrome of Constantinople','HISTORY',41.0056,28.9754,0,45,4 from destination d where name='Istanbul' and country='Türkiye'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Hippodrome of Constantinople');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Hagia Sophia exterior','LANDMARK',41.0086,28.9799,0,35,4 from destination d where name='Istanbul' and country='Türkiye'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Hagia Sophia exterior');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Gülhane Park','NATURE',41.0134,28.98,0,55,4 from destination d where name='Istanbul' and country='Türkiye'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Gülhane Park');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Galata Bridge walk','LANDMARK',41.02,28.973,0,40,4 from destination d where name='Istanbul' and country='Türkiye'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Galata Bridge walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Spice Bazaar lanes','FOOD',41.0165,28.9706,0,55,4 from destination d where name='Istanbul' and country='Türkiye'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Spice Bazaar lanes');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Porto','Portugal','Norte','Europe','Food, Romantic, History, City breaks','Mild','4,5,6,9,10','Follow the tiled streets downhill to the Douro and cross the iron bridge.',41.1496,-8.611,105,26,6,'https://images.unsplash.com/photo-1555881400-74d7acaacd8b?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Porto' and country='Portugal');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ribeira waterfront','LANDMARK',41.1405,-8.611,0,55,4 from destination d where name='Porto' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ribeira waterfront');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Dom Luís I Bridge walk','HISTORY',41.139,-8.609,0,40,4 from destination d where name='Porto' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Dom Luís I Bridge walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Carmo church tiled facade','ART',41.1472,-8.616,0,25,4 from destination d where name='Porto' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Carmo church tiled facade');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Crystal Palace gardens','NATURE',41.147,-8.626,0,65,4 from destination d where name='Porto' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Crystal Palace gardens');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Bolhão market district','FOOD',41.149,-8.607,0,45,4 from destination d where name='Porto' and country='Portugal'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Bolhão market district');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Milan','Italy','Lombardy','Europe','Shopping, Culture, City breaks','Mild','4,5,6,9,10','Walk from the Duomo through Brera to the gardens behind Sforza Castle.',45.4642,9.19,164,36,8,'https://images.unsplash.com/photo-1610016302534-6f67f1c968d8?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Milan' and country='Italy');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Piazza del Duomo','LANDMARK',45.4642,9.19,0,40,4 from destination d where name='Milan' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Piazza del Duomo');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Galleria Vittorio Emanuele II','SHOPPING',45.4658,9.19,0,35,4 from destination d where name='Milan' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Galleria Vittorio Emanuele II');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Brera district walk','ART',45.472,9.188,0,60,4 from destination d where name='Milan' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Brera district walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Sforza Castle exterior','HISTORY',45.47,9.18,0,35,4 from destination d where name='Milan' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Sforza Castle exterior');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Parco Sempione','NATURE',45.473,9.176,0,60,4 from destination d where name='Milan' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Parco Sempione');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Venice','Italy','Veneto','Europe','Romantic, Culture, History','Mild','4,5,6,9,10','Explore canals and quiet squares from Rialto to Cannaregio.',45.437,12.335,156,40,12,'https://images.unsplash.com/photo-1514890547357-a9ee288728e0?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Venice' and country='Italy');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Rialto Bridge','LANDMARK',45.438,12.3359,0,35,4 from destination d where name='Venice' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Rialto Bridge');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'St Mark''s Square','HISTORY',45.434,12.338,0,55,4 from destination d where name='Venice' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='St Mark''s Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Fondamenta delle Zattere','NATURE',45.4297,12.325,0,60,4 from destination d where name='Venice' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Fondamenta delle Zattere');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Cannaregio canal walk','HISTORY',45.446,12.327,0,70,4 from destination d where name='Venice' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Cannaregio canal walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Campo Santa Margherita','FOOD',45.434,12.323,0,35,4 from destination d where name='Venice' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Campo Santa Margherita');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Florence','Italy','Tuscany','Europe','Culture, Romantic, Food, History','Mild','4,5,6,9,10','Discover Renaissance squares and cross the Arno for skyline views.',43.7696,11.2558,172,32,6,'https://images.unsplash.com/photo-1476362174823-3a23f4aa6d76?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Florence' and country='Italy');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Piazza del Duomo','LANDMARK',43.773,11.256,0,45,4 from destination d where name='Florence' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Piazza del Duomo');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Piazza della Signoria sculptures','ART',43.7696,11.2558,0,45,4 from destination d where name='Florence' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Piazza della Signoria sculptures');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Ponte Vecchio','HISTORY',43.768,11.253,0,30,4 from destination d where name='Florence' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Ponte Vecchio');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Piazzale Michelangelo viewpoint','LANDMARK',43.7629,11.265,0,55,4 from destination d where name='Florence' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Piazzale Michelangelo viewpoint');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Oltrarno artisan streets','SHOPPING',43.767,11.248,0,60,4 from destination d where name='Florence' and country='Italy'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Oltrarno artisan streets');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Dubrovnik','Croatia','Dalmatia','Europe','Beach, History, Romantic','Mild','4,5,6,9,10','Explore limestone lanes between the old harbour and the Adriatic.',42.641,18.109,101,36,7,'https://images.unsplash.com/photo-1759068318353-03e6dbfa6597?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Dubrovnik' and country='Croatia');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Pile Gate','HISTORY',42.6418,18.107,0,25,4 from destination d where name='Dubrovnik' and country='Croatia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Pile Gate');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Stradun walk','LANDMARK',42.6414,18.109,0,45,4 from destination d where name='Dubrovnik' and country='Croatia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Stradun walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Old Harbour promenade','NATURE',42.6408,18.112,0,45,4 from destination d where name='Dubrovnik' and country='Croatia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Old Harbour promenade');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Banje public beach','BEACH',42.6417,18.116,0,75,4 from destination d where name='Dubrovnik' and country='Croatia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Banje public beach');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Jesuit Stairs','LANDMARK',42.639,18.11,0,30,4 from destination d where name='Dubrovnik' and country='Croatia'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Jesuit Stairs');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Krakow','Poland','Lesser Poland','Europe','Budget, History, Culture, Food','Cool','5,6,7,8,9','Circle the old town through Planty Park and explore Kazimierz.',50.0614,19.9366,108,23,5,'https://images.unsplash.com/photo-1636903364559-0dfc358abd94?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Krakow' and country='Poland');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Main Market Square','HISTORY',50.0617,19.937,0,50,4 from destination d where name='Krakow' and country='Poland'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Main Market Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Planty Park walk','NATURE',50.059,19.942,0,55,4 from destination d where name='Krakow' and country='Poland'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Planty Park walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Wawel riverside walk','LANDMARK',50.053,19.933,0,50,4 from destination d where name='Krakow' and country='Poland'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Wawel riverside walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Kazimierz street art walk','ART',50.051,19.945,0,60,4 from destination d where name='Krakow' and country='Poland'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Kazimierz street art walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Plac Nowy food stalls','FOOD',50.051,19.944,0,35,4 from destination d where name='Krakow' and country='Poland'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Plac Nowy food stalls');
insert into destination(name,country,region,continent,styles,climate,season,description,latitude,longitude,nightly,food,local_cost,image)
select 'Copenhagen','Denmark','Capital Region','Europe','City breaks, Culture, Family, Food','Cool','5,6,7,8,9','Explore the colourful harbour and the gardens of the Danish capital.',55.6761,12.5683,177,48,11,'https://images.unsplash.com/photo-1513622470522-26c3c8a854bc?auto=format&fit=crop&w=1100&q=82' where not exists(select 1 from destination where name='Copenhagen' and country='Denmark');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Nyhavn waterfront','LANDMARK',55.6798,12.59,0,45,4 from destination d where name='Copenhagen' and country='Denmark'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Nyhavn waterfront');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'King''s Garden','NATURE',55.686,12.579,0,60,4 from destination d where name='Copenhagen' and country='Denmark'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='King''s Garden');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Amalienborg Palace Square','HISTORY',55.684,12.593,0,40,4 from destination d where name='Copenhagen' and country='Denmark'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Amalienborg Palace Square');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Strøget pedestrian walk','SHOPPING',55.679,12.576,0,50,4 from destination d where name='Copenhagen' and country='Denmark'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Strøget pedestrian walk');
insert into attraction(destination_id,name,category,latitude,longitude,price,duration_minutes,rating)
select d.id,'Little Mermaid promenade','ART',55.6929,12.599,0,40,4 from destination d where name='Copenhagen' and country='Denmark'
and not exists(select 1 from attraction a where a.destination_id=d.id and a.name='Little Mermaid promenade');
