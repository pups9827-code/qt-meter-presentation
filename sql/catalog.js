'use strict';

const sqlCatalog = (() => {
  function table(columns, rows, references = {}) {
    const fields = Object.entries(columns).map(([name, type]) => ({
      name, type,
      key: name === 'id' ? 'PK' : references[name] ? 'FK' : undefined,
      references: references[name],
    }));
    return { fields, rows };
  }
  const I = 'INTEGER', T = 'TEXT';
  const datasets = {
    shop: {
      users: table({id:I,name:T,city:T,age:I}, [
        [1,'Аня','Москва',23],[2,'Марк','Казань',19],[3,'Саша','Москва',28],[4,'Лиза','Сочи',25],
        [5,'Глеб','Сочи',31],[6,'Ира','Казань',24],[7,'Яна','Москва',21],
      ]),
      orders: table({id:I,user_id:I,item:T,total:I,day:I}, [
        [1,1,'Блокнот',420,1],[2,3,'Книга',890,1],[3,1,'Ручка',180,2],[4,4,'Календарь',650,2],
        [5,1,'Книга',890,4],[6,2,'Книга',840,3],[7,3,'Ручка',180,4],[8,4,'Ручка',180,5],
        [9,2,'Блокнот',400,3],[10,6,'Книга',890,6],[11,1,'Ручка',170,7],[12,4,'Книга',850,7],
        [13,3,'Блокнот',420,8],[14,3,'Календарь',650,9],[15,5,'Ручка',170,10],[16,2,'Ручка',180,10],[17,6,'Ручка',175,10],
      ], {user_id:'users(id)'}),
    },
    library: {
      books: table({id:I,title:T,genre:T,pages:I}, [
        [1,'Туман','Роман',240],[2,'Берег','Роман',180],[3,'Мосты','Наука',320],
        [4,'Свет','Наука',160],[5,'Ключ','Детектив',240],[6,'След','Детектив',200],
      ]),
      loans: table({id:I,book_id:I,reader:T,start_day:I,end_day:I}, [
        [1,1,'Ася',1,4],[2,2,'Ася',2,7],[3,3,'Борис',1,3],[4,1,'Вера',4,7],
        [5,4,'Ася',5,8],[6,5,'Ася',6,10],[7,3,'Вера',6,9],[8,5,'Борис',2,5],
        [9,2,'Вера',7,8],[10,1,'Ася',8,null],[11,4,'Борис',9,null],[12,2,'Глеб',10,null],
      ], {book_id:'books(id)'}),
    },
    weather: {
      stations: table({id:I,name:T,region:T}, [[1,'Маяк','Север'],[2,'Порт','Север'],[3,'Степь','Юг'],[4,'Пик','Юг']]),
      samples: table({id:I,station_id:I,day:I,temp:I}, [
        [1,1,1,4],[2,1,2,6],[3,1,3,8],[4,1,4,8],[5,1,6,5],[6,1,7,7],[7,1,8,9],[8,1,9,11],
        [9,2,1,4],[10,2,2,7],[11,2,4,10],[12,2,5,2],[13,2,6,4],[14,2,7,0],
        [15,3,2,10],[16,3,3,12],[17,3,4,9],[18,3,6,14],[19,3,7,13],[20,3,9,8],
      ], {station_id:'stations(id)'}),
    },
    stage: {
      rooms: table({id:I,name:T,capacity:I}, [[1,'Купол',80],[2,'Куб',40],[3,'Сцена',120],[4,'Атриум',65]]),
      slots: table({id:I,room_id:I,start:I,finish:I,points:I}, [
        [1,1,1,6,8],[2,1,2,3,3],[3,1,3,5,5],[4,1,5,7,5],[5,1,8,10,4],[6,1,8,11,7],
        [7,2,1,4,6],[8,2,4,7,8],[9,2,2,5,5],[10,2,8,10,5],
        [11,3,2,8,11],[12,3,3,4,4],[13,3,6,7,5],[14,3,9,11,6],
      ],{room_id:'rooms(id)'}),
    },
    transit: {
      stops: table({id:I,name:T}, [[1,'Порт'],[2,'Парк'],[3,'Рынок'],[4,'Музей'],[5,'Пляж'],[6,'Депо'],[7,'Мыс']]),
      roads: table({id:I,src:I,dst:I,cost:I}, [
        [1,1,2,3],[2,1,3,2],[3,2,4,2],[4,3,4,3],[5,4,5,4],[6,3,5,9],[7,2,3,2],
        [8,4,2,2],[9,5,6,2],[10,3,1,3],[11,1,6,16],[12,2,1,3],
      ], {src:'stops(id)',dst:'stops(id)'}),
    },
    trek: {
      kits: table({id:I,name:T,capacity:I}, [[1,'Перевал',10],[2,'Лес',8],[3,'Остров',7],[4,'Лёд',5]]),
      gear: table({id:I,kit_id:I,name:T,weight:I,score:I,kind:T}, [
        [1,1,'Тент',6,9,'лагерь'],[2,1,'Рация',4,7,'связь'],[3,1,'Горелка',5,9,'кухня'],[4,1,'Котёл',5,8,'кухня'],
        [5,2,'Тент',5,9,'лагерь'],[6,2,'Карта',2,5,'путь'],[7,2,'Компас',3,5,'путь'],[8,2,'Рация',4,6,'связь'],
        [9,3,'Трос',4,8,'лагерь'],[10,3,'Рация',3,6,'связь'],[11,3,'Маяк',3,6,'связь'],
      ], {kit_id:'kits(id)'}),
    },
  };

  const tasks = [];
  function section(level, dataset) {
    return (title, topic, columns, description, hint, answer, ordered = false) => {
      tasks.push({ level, dataset, title, topic, columns: columns.split(' '), description, hint, answer, ordered, initial: 'SELECT ' });
    };
  }
  let add = section('easy', 'shop');
  add('Все пользователи','SELECT','id name city age','Покажи все строки и столбцы users.','Звёздочка выбирает все столбцы.','SELECT * FROM users');
  add('Жители Москвы','WHERE','id name city age','Выведи всех пользователей из Москвы со всеми их полями.','Город хранится в city.', "SELECT * FROM users WHERE city='Москва'");
  add('По возрасту','ORDER BY','name age','Покажи имена и возраст от младшего к старшему. При равном возрасте сначала меньший id.','Можно сортировать по двум полям.','SELECT name,age FROM users ORDER BY age,id',true);
  add('География магазина','DISTINCT','city','Перечисли города пользователей, каждый один раз.','Убери повторы при выборе city.','SELECT DISTINCT city FROM users');
  add = section('easy','library');
  add('Книжная полка','Столбцы','title','Выведи только названия книг из books.','Имя столбца ставится сразу после SELECT.','SELECT title FROM books');
  add('Чтение на вечер','Сравнение','title pages','Покажи название и объём книг до 200 страниц включительно.','Включи в выборку саму границу.','SELECT title,pages FROM books WHERE pages<=200');
  add('Книги на руках','NULL','id reader','Покажи номер выдачи и читателя для книг, которые ещё не вернули. У таких выдач end_day пуст.','Пустое значение проверяют через IS NULL.','SELECT id,reader FROM loans WHERE end_day IS NULL');
  add('Размер каталога','COUNT','books_count','Сколько книг в books? Назови результат books_count.','COUNT(*) считает строки.','SELECT COUNT(*) AS books_count FROM books');
  add = section('easy','weather');
  add('Северные станции','Фильтр','name','Назови станции региона Север.','Текстовое значение заключи в одинарные кавычки.',"SELECT name FROM stations WHERE region='Север'");
  add('Дни наблюдений','Диапазон','id temp','Покажи id и температуру всех замеров за дни с 3-го по 5-й включительно.','BETWEEN включает обе границы.','SELECT id,temp FROM samples WHERE day BETWEEN 3 AND 5');
  add('Рекорд жары','MAX','hottest','Найди максимальную температуру среди всех замеров.','Нужна одна строка с максимумом.','SELECT MAX(temp) AS hottest FROM samples');
  add = section('easy','stage');
  add('Вместимость залов','Переименование','hall seats','Выведи название и вместимость каждого зала под именами hall и seats.','Псевдоним задаётся через AS.','SELECT name AS hall,capacity AS seats FROM rooms');
  add('Длительность заявки','Вычитание','id hours','В slots начало и конец указаны в часах. Для каждой заявки вычисли её длительность.','Вычти начало из конца.','SELECT id,finish-start AS hours FROM slots');
  add('Два самых больших зала','LIMIT','name capacity','Выведи два самых вместительных зала, от большего к меньшему. При равенстве первым идёт меньший id.','Сначала отсортируй, затем ограничь число строк.','SELECT name,capacity FROM rooms ORDER BY capacity DESC,id LIMIT 2',true);
  add = section('easy','transit');
  add('Отправление из порта','WHERE','dst','Покажи номера пунктов назначения дорог, выходящих из остановки 1. Дороги односторонние.','Начало дороги — src, конец — dst.','SELECT dst FROM roads WHERE src=1');
  add('Два тарифа','IN','id','Найди id дорог, стоимость которых равна 2 или 4.','Перечисли допустимые значения через IN.','SELECT id FROM roads WHERE cost IN (2,4)');
  add('Остановки на М','LIKE','name','Перечисли остановки, названия которых начинаются с заглавной М.','Процент в конце шаблона заменяет любой хвост.',"SELECT name FROM stops WHERE name LIKE 'М%'");
  add = section('easy','trek');
  add('Лёгкая и полезная вещь','AND','name','Выведи названия предметов весом до 3 включительно с ценностью score не менее 6. Сохрани повторы.','Оба условия должны выполняться одновременно.','SELECT name FROM gear WHERE weight<=3 AND score>=6');
  add('Вес снаряжения','SUM','total_weight','Сколько весят все предметы gear вместе?','Сложи значения столбца weight.','SELECT SUM(weight) AS total_weight FROM gear');
  add('Разница рюкзаков','MIN и MAX','spread','На сколько вместимость самого большого рюкзака превышает вместимость самого маленького?','Оба агрегата можно использовать в одном выражении.','SELECT MAX(capacity)-MIN(capacity) AS spread FROM kits');
  add = section('medium','shop');
  add('Кто что заказал','JOIN','name item','Для каждого заказа покажи имя покупателя и товар. Повторные покупки сохраняй.','Свяжи orders.user_id с users.id.','SELECT u.name,o.item FROM orders o JOIN users u ON u.id=o.user_id');
  add('Оборот по городам','Группировка','city revenue','Сложи суммы заказов покупателей каждого города. Покажи только города с выручкой.','Присоедини город к каждому заказу до группировки.','SELECT city,SUM(total) AS revenue FROM orders JOIN users ON users.id=user_id GROUP BY city');
  add('Первый заказ','Ничьи','user_id id','Найди по одному первому заказу для каждого покупателя. Внутри одного дня первым считается заказ с меньшим id.','Пронумеруй покупки внутри каждого user_id.','WITH r AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY user_id ORDER BY day,id) n FROM orders) SELECT user_id,id FROM r WHERE n=1');
  add('Без покупок','Отсутствие','id name','Найди всех зарегистрированных пользователей без заказов.','Проверь отсутствие соответствующей строки в orders.','SELECT id,name FROM users u WHERE NOT EXISTS (SELECT 1 FROM orders WHERE user_id=u.id)');
  add('Постоянная аудитория','Уникальные дни','user_id days','Покажи покупателей с заказами хотя бы в три разных дня и число этих дней.','Два заказа в один день считаются одним визитом.','SELECT user_id,COUNT(DISTINCT day) AS days FROM orders GROUP BY user_id HAVING COUNT(DISTINCT day)>=3');
  add = section('medium','library');
  add('Что осталось на полке','LEFT JOIN','title times','Для каждой книги посчитай все её выдачи. Для ни разу не выданных верни 0.','Считай идентификаторы выдач после внешнего соединения.','SELECT title,COUNT(l.id) AS times FROM books b LEFT JOIN loans l ON l.book_id=b.id GROUP BY b.id');
  add('Два жанра','HAVING','reader genres','Найди читателей, взявших книги хотя бы двух разных жанров, и число жанров.','Повторная выдача того же жанра не увеличивает счётчик.','SELECT reader,COUNT(DISTINCT genre) AS genres FROM loans JOIN books ON books.id=book_id GROUP BY reader HAVING COUNT(DISTINCT genre)>=2');
  add('Срок чтения','Среднее','genre avg_days','Для каждого жанра с возвратами вычисли среднюю длительность завершённой выдачи как end_day минус start_day. Округли до сотых.','Отбери завершённые выдачи до вычисления среднего.','SELECT genre,ROUND(AVG(end_day-start_day),2) AS avg_days FROM loans JOIN books ON books.id=book_id WHERE end_day IS NOT NULL GROUP BY genre');
  add('Второе знакомство','Повторы','reader title','Покажи пары читатель–книга, где человек брал одну книгу несколько раз. Каждую пару верни один раз.','Группируй по читателю и id книги.','SELECT reader,title FROM loans JOIN books ON books.id=book_id GROUP BY reader,book_id HAVING COUNT(*)>1');
  add('Книги одного объёма','Пары','first_id second_id','Найди пары разных книг с одинаковым числом страниц. Меньший id ставь первым, пару выводи один раз.','Соедини books с её второй копией.','SELECT a.id AS first_id,b.id AS second_id FROM books a JOIN books b ON a.pages=b.pages AND a.id<b.id');
  add = section('medium','weather');
  add('Станции без связи','Покрытие','name','Какие станции не передали ни одного замера?','Начни со справочника станций.','SELECT name FROM stations WHERE id NOT IN (SELECT station_id FROM samples)');
  add('Теплее обычного','Среднее по группе','id','Найди id замеров, температура которых строго выше среднего по собственной станции за все дни.','Среднее должно меняться вместе со станцией.','WITH s AS (SELECT *,AVG(temp) OVER(PARTITION BY station_id) m FROM samples) SELECT id FROM s WHERE temp>m');
  add('Скачок за сутки','Соседние даты','station_id day delta','Покажи дни с ростом температуры минимум на 2 относительно предыдущего календарного дня той же станции. Верни и величину роста.','Соседние строки могут быть разделены пропущенным днём.','SELECT a.station_id,a.day,a.temp-b.temp AS delta FROM samples a JOIN samples b ON a.station_id=b.station_id AND a.day=b.day+1 WHERE a.temp-b.temp>=2');
  add('Дежурный синоптик','Лидеры','day station_id','В каждый день наблюдений выбери все станции с наивысшей температурой этого дня.','При ничьей оставь всех лидеров.','WITH t AS (SELECT *,MAX(temp) OVER(PARTITION BY day) hottest FROM samples) SELECT day,station_id FROM t WHERE temp=hottest');
  add('Дни без юга','Разность множеств','day','Найди дни, когда замеры были на Севере, но ни одного на Юге. Каждый день выведи один раз.','Вычти из множества северных дней множество южных.',"WITH d AS (SELECT day,region FROM samples JOIN stations ON stations.id=station_id) SELECT day FROM d WHERE region='Север' EXCEPT SELECT day FROM d WHERE region='Юг'");
  add = section('medium','stage');
  add('Наложение заявок','Интервалы','first_id second_id','Найди пары заявок в одном зале, пересекающихся по времени. Интервал включает start и исключает finish. Первым ставь меньший id.','Касание концами не считается пересечением.','SELECT a.id AS first_id,b.id AS second_id FROM slots a JOIN slots b ON a.room_id=b.room_id AND a.id<b.id AND a.start<b.finish AND b.start<a.finish');
  add('Плотность программы','Отношение сумм','room_id rate','Для залов с заявками раздели сумму points на сумму длительностей всех заявок, включая пересечения. Округли до сотых.','Среднее индивидуальных отношений даст другой результат.','SELECT room_id,ROUND(1.0*SUM(points)/SUM(finish-start),2) AS rate FROM slots GROUP BY room_id');
  add('Залы в три часа','Момент времени','name','Назови залы, где в час 3 действует хотя бы одна заявка. В момент finish она уже закончилась.','Несколько заявок одного зала должны дать одно название.','SELECT name FROM rooms WHERE id IN (SELECT room_id FROM slots WHERE start<=3 AND finish>3)');
  add('Второй балл','Плотный ранг','id','В каждом зале найди заявки со второй по величине различной оценкой points. При ничьей верни все id.','Одинаковые оценки занимают одно место.','WITH r AS (SELECT id,DENSE_RANK() OVER(PARTITION BY room_id ORDER BY points DESC) n FROM slots) SELECT id FROM r WHERE n=2');
  add('Передача сцены','Стыковки','first_id next_id','Выведи пары заявок одного зала, у которых завершение первой точно совпадает с началом второй.','Сравни finish одной копии slots со start другой.','SELECT a.id AS first_id,b.id AS next_id FROM slots a JOIN slots b ON a.room_id=b.room_id AND a.finish=b.start');
  add = section('medium','transit');
  add('Цена обратного пути','Два направления','a b round_trip','Для каждой пары остановок с прямыми дорогами в обе стороны выведи меньший id, больший id и суммарную цену поездки туда и обратно.','Обратная дорога — другая строка с переставленными концами.','SELECT x.src AS a,x.dst AS b,x.cost+y.cost AS round_trip FROM roads x JOIN roads y ON x.src=y.dst AND x.dst=y.src WHERE x.src<x.dst');
  add('Одна пересадка','Два шага','dst','Куда из остановки 1 можно добраться ровно по двум дорогам? Исключи возвращение в 1, конечные остановки не повторяй.','Ищи общую остановку прибытия и отправления.','SELECT DISTINCT b.dst FROM roads a JOIN roads b ON a.dst=b.src WHERE a.src=1 AND b.dst<>1');
  add('Тупики сети','Существование','name','Перечисли остановки с входящей дорогой и без исходящих. Полностью изолированные исключи.','Нужно проверить два независимых условия.','SELECT name FROM stops WHERE id IN (SELECT dst FROM roads) AND id NOT IN (SELECT src FROM roads)');
  add('Дешевле без прямого рейса','Сравнение маршрутов','id','Найди прямые дороги, которые строго дороже хотя бы одного пути по двум дорогам с теми же началом и концом.','Сравни стоимость прямого пути с суммой двух плеч.','SELECT r.id FROM roads r WHERE EXISTS (SELECT 1 FROM roads a JOIN roads b ON a.dst=b.src WHERE a.src=r.src AND b.dst=r.dst AND a.cost+b.cost<r.cost)');
  add('Баланс остановок','Агрегаты','id balance','Для каждой остановки посчитай число исходящих дорог минус число входящих. Включи изолированные.','Считай два направления независимо, иначе соединение размножит строки.','SELECT id,(SELECT COUNT(*) FROM roads WHERE src=s.id)-(SELECT COUNT(*) FROM roads WHERE dst=s.id) AS balance FROM stops s');
  add = section('medium','trek');
  add('Перегруженные рюкзаки','Группировка','name excess','Если положить в рюкзак все его вещи, какие рюкзаки превысят capacity и на сколько?','Сложи вес по kit_id и сравни с лимитом.','SELECT k.name,SUM(weight)-capacity AS excess FROM kits k JOIN gear g ON g.kit_id=k.id GROUP BY k.id HAVING SUM(weight)>capacity');
  add('Лучшее на единицу веса','Отношения','kit_id id','В каждом непустом рюкзаке найди все предметы с максимальным отношением score к weight.','Используй дробное деление и учитывай ничьи.','WITH r AS (SELECT *,DENSE_RANK() OVER(PARTITION BY kit_id ORDER BY 1.0*score/weight DESC) n FROM gear) SELECT kit_id,id FROM r WHERE n=1');
  add('Общие названия','Разные владельцы','name kits_count','Выведи названия вещей, встречающиеся хотя бы в двух рюкзаках, и количество разных рюкзаков для каждого.','Считай разные kit_id для одного названия.','SELECT name,COUNT(DISTINCT kit_id) AS kits_count FROM gear GROUP BY name HAVING COUNT(DISTINCT kit_id)>=2');
  add('Смена назначения','Условный итог','kit_id other_weight','Для каждого непустого рюкзака посчитай суммарный вес вещей всех категорий, кроме связи. Если вес таких вещей нулевой, выведи 0.','Условие можно применить внутри SUM.',"SELECT kit_id,SUM(CASE WHEN kind='связь' THEN 0 ELSE weight END) AS other_weight FROM gear GROUP BY kit_id");
  add('Два предмета впритык','Подбор пары','a b','Найди пары вещей одного рюкзака, суммарный вес которых точно равен его вместимости. Меньший id укажи первым.','Сравни сумму двух весов с capacity их общего рюкзака.','SELECT a.id AS a,b.id AS b FROM gear a JOIN gear b ON a.kit_id=b.kit_id AND a.id<b.id JOIN kits k ON k.id=a.kit_id WHERE a.weight+b.weight=k.capacity');
  add = section('hard','shop');
  add('Корзина внутри корзины','Множества','smaller larger','Для каждой пары покупателей выведи их id, если набор разных товаров первого строго вложен в набор второго. Учитывай только людей с покупками.','Проверь отсутствие разности в одну сторону и наличие разности в другую.',`WITH b AS (SELECT DISTINCT user_id,item FROM orders), buyers AS (SELECT DISTINCT user_id AS id FROM b)
SELECT a.id AS smaller,z.id AS larger FROM buyers a CROSS JOIN buyers z
WHERE NOT EXISTS (SELECT item FROM b WHERE user_id=a.id EXCEPT SELECT item FROM b WHERE user_id=z.id)
AND EXISTS (SELECT item FROM b WHERE user_id=z.id EXCEPT SELECT item FROM b WHERE user_id=a.id)`);
  add('Кратчайший рывок','Окно переменной длины','user_id days','Для каждого покупателя найди минимальное число календарных дней подряд, за которые он потратил минимум 1000. Оба края входят в длину. Покупателей без такого периода пропусти.','Оптимальный интервал начинается и заканчивается в дни покупок. В один день может быть несколько заказов.',`WITH d AS (SELECT user_id,day,SUM(total) money FROM orders GROUP BY user_id,day)
SELECT a.user_id,MIN(b.day-a.day+1) AS days FROM d a JOIN d b ON a.user_id=b.user_id AND a.day<=b.day
WHERE (SELECT SUM(money) FROM d WHERE user_id=a.user_id AND day BETWEEN a.day AND b.day)>=1000 GROUP BY a.user_id`);
  add('Половина дневной кассы','Порог с ничьими','day min_buyers','Для каждого дня найди минимальное число разных покупателей, чья общая сумма достигает хотя бы половины выручки дня.','Сначала объедини заказы одного человека за день. Затем набирай покупателей от самого крупного.',`WITH d AS (SELECT day,user_id,SUM(total) s FROM orders GROUP BY day,user_id),
r AS (SELECT day,ROW_NUMBER() OVER w n,SUM(s) OVER w acc,SUM(s) OVER(PARTITION BY day) all_s FROM d WINDOW w AS (PARTITION BY day ORDER BY s DESC,user_id))
SELECT day,MIN(n) AS min_buyers FROM r WHERE 2*acc>=all_s GROUP BY day`);
  add('Товары-спутники','Сходство Жаккара','a b','Найди все пары разных товаров с максимальной долей общих покупателей среди покупателей хотя бы одного из двух. Повторные покупки одного товара человеком считаются один раз. Внутри пары используй порядок SQLite BINARY.','Считай мощность пересечения и объединения. Среди равных максимумов нужны все пары.',`WITH b AS (SELECT DISTINCT user_id,item FROM orders), items AS (SELECT DISTINCT item FROM b),
p AS (SELECT x.item a,y.item b,(SELECT COUNT(*) FROM b l JOIN b r USING(user_id) WHERE l.item=x.item AND r.item=y.item) n,
(SELECT COUNT(DISTINCT user_id) FROM b WHERE item IN (x.item,y.item)) d FROM items x JOIN items y ON x.item<y.item)
SELECT a,b FROM p WHERE NOT EXISTS (SELECT 1 FROM p q WHERE q.n*p.d>p.n*q.d)`);
  add('Смена лидера','Накопительный итог','day user_id','Начиная со второго торгового дня покажи дни, когда лидер по суммарным тратам с начала наблюдений сменился, и id нового лидера. При равных тратах лидирует меньший id.','Создай снимок всех накопленных трат на каждый торговый день, выбери лидера и сравни его со вчерашним.',`WITH days AS (SELECT DISTINCT day FROM orders),
s AS (SELECT d.day,o.user_id,SUM(total) total FROM days d JOIN orders o ON o.day<=d.day GROUP BY d.day,o.user_id),
r AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY day ORDER BY total DESC,user_id) n FROM s),
l AS (SELECT day,user_id,LAG(user_id) OVER(ORDER BY day) prev FROM r WHERE n=1)
SELECT day,user_id FROM l WHERE user_id<>prev`);

  add = section('hard','library');
  add('Периоды чтения','Объединение интервалов','reader first_day until_day','Объедини у каждого читателя все периоды, когда у него на руках была хотя бы одна книга. День возврата исключён, открытая выдача заканчивается условно в день 12. Соприкасающиеся интервалы склей. Верни начало и исключённый конец каждого периода.','Сравни начало с самым дальним концом всех предыдущих интервалов. Одного предыдущего конца недостаточно.',`WITH a AS (SELECT *,COALESCE(end_day,12) e,MAX(COALESCE(end_day,12)) OVER(PARTITION BY reader ORDER BY start_day,id ROWS BETWEEN UNBOUNDED PRECEDING AND 1 PRECEDING) prev FROM loans),
g AS (SELECT *,SUM(CASE WHEN prev IS NULL OR start_day>prev THEN 1 ELSE 0 END) OVER(PARTITION BY reader ORDER BY start_day,id) grp FROM a)
SELECT reader,MIN(start_day) AS first_day,MAX(e) AS until_day FROM g GROUP BY reader,grp`);
  add('Библиотека у одного читателя','Одновременное покрытие','reader day','Для каждого читателя найди первый день с 1-го по 11-й, когда у него одновременно были книги всех жанров каталога. Исключи тех, кто этого не достиг. В день возврата книга уже сдана, NULL означает, что книга ещё на руках.','Проверяй покрытие жанров в один и тот же день. Достаточно рассмотреть дни новых выдач.',`WITH d AS (SELECT DISTINCT reader,start_day day FROM loans WHERE start_day BETWEEN 1 AND 11),
ok AS (SELECT d.reader,d.day FROM d JOIN loans l ON d.reader=l.reader AND d.day>=l.start_day AND d.day<COALESCE(l.end_day,12) JOIN books b ON b.id=l.book_id
GROUP BY d.reader,d.day HAVING COUNT(DISTINCT genre)=(SELECT COUNT(DISTINCT genre) FROM books))
SELECT reader,MIN(day) AS day FROM ok GROUP BY reader`);
  add('Книга из рук в руки','Цепочка','book_id length','Для каждой выдававшейся книги найди максимальное число выдач подряд без простоя. Следующая начинается точно в день возврата предыдущей. Открытая выдача может завершать цепочку.','Начни путь с каждой выдачи и продлевай его по точному совпадению дат.',`WITH RECURSIVE chain(book_id,e,n) AS (SELECT book_id,end_day,1 FROM loans UNION ALL
SELECT c.book_id,l.end_day,c.n+1 FROM chain c JOIN loans l ON l.book_id=c.book_id AND l.start_day=c.e)
SELECT book_id,MAX(n) AS length FROM chain GROUP BY book_id`);
  add('Похожий читатель','Ближайший сосед','reader neighbour','Для каждого читателя найди всех других читателей с наименьшим числом книг, которые брал ровно один из пары. Повторные выдачи не влияют.','Расстояние между множествами равно сумме их размеров минус удвоенное пересечение.',`WITH b AS (SELECT DISTINCT reader,book_id FROM loans), r AS (SELECT reader,COUNT(*) n FROM b GROUP BY reader),
p AS (SELECT x.reader,y.reader neighbour,x.n+y.n-2*(SELECT COUNT(*) FROM b a JOIN b z USING(book_id) WHERE a.reader=x.reader AND z.reader=y.reader) d FROM r x JOIN r y ON x.reader<>y.reader)
SELECT reader,neighbour FROM p WHERE d=(SELECT MIN(d) FROM p q WHERE q.reader=p.reader)`);
  add('Минимальный читательский клуб','Покрытие множества','members','Сколько читателей достаточно выбрать, чтобы вместе они прочли все книги, которые вообще выдавались? Прочитанной здесь считается любая взятая книга. Минимизируй число людей.','Перебирай подмножества читателей в постоянном порядке и проверь, покрывают ли они каждую выдававшуюся книгу.',`WITH RECURSIVE r AS (SELECT DISTINCT reader FROM loans), sets(last,n,people) AS (SELECT '',0,'|' UNION ALL
SELECT r.reader,n+1,people||r.reader||'|' FROM sets JOIN r ON r.reader>last)
SELECT MIN(n) AS members FROM sets WHERE NOT EXISTS (SELECT book_id FROM loans EXCEPT SELECT book_id FROM loans WHERE instr(people,'|'||reader||'|')>0)`);

  add = section('hard','weather');
  add('Непрерывное потепление','Серии','station_id days','Для каждой станции с данными найди длину её самой длинной серии ежедневного строгого роста. Ровная температура или пропущенный день прерывают серию. Одна дата даёт длину 1.','Сначала отметь начало каждой серии. Накопленная сумма отметок даст номер серии.',`WITH p AS (SELECT *,LAG(day) OVER w prev_day,LAG(temp) OVER w prev_temp FROM samples WINDOW w AS (PARTITION BY station_id ORDER BY day)),
g AS (SELECT *,SUM(CASE WHEN day=prev_day+1 AND temp>prev_temp THEN 0 ELSE 1 END) OVER(PARTITION BY station_id ORDER BY day) grp FROM p),
s AS (SELECT station_id,COUNT(*) n FROM g GROUP BY station_id,grp) SELECT station_id,MAX(n) AS days FROM s GROUP BY station_id`);
  add('Заполнить разрыв','Интерполяция','station_id day estimate','Внутри периода наблюдений каждой станции восстанови пропущенные дни прямой между ближайшими известными точками слева и справа. Выведи только пропуски и округли оценку до сотых.','Найди соседние замеры по порядку, сгенерируй целые дни между ними и используй долю пройденного интервала.',`WITH RECURSIVE edges AS (SELECT station_id,day a,temp t,LEAD(day) OVER w b,LEAD(temp) OVER w u FROM samples WINDOW w AS (PARTITION BY station_id ORDER BY day)),
g(station_id,a,b,t,u,day) AS (SELECT station_id,a,b,t,u,a+1 FROM edges WHERE b>a+1 UNION ALL SELECT station_id,a,b,t,u,day+1 FROM g WHERE day+1<b)
SELECT station_id,day,ROUND(t+1.0*(u-t)*(day-a)/(b-a),2) AS estimate FROM g`);
  add('Устойчивый климат','Границы окна','station_id days','Для каждой станции с замерами найди максимальное число последовательных календарных дней, на которых разница между самой высокой и самой низкой температурой не превосходила 3.','Проверяй весь интервал. Небольшие изменения от дня ко дню не гарантируют малый общий разброс.',`WITH spans AS (SELECT a.station_id,a.day lo,b.day hi FROM samples a JOIN samples b ON a.station_id=b.station_id AND a.day<=b.day),
ok AS (SELECT s.station_id,lo,hi FROM spans s JOIN samples t ON s.station_id=t.station_id AND t.day BETWEEN lo AND hi GROUP BY s.station_id,lo,hi HAVING COUNT(*)=hi-lo+1 AND MAX(temp)-MIN(temp)<=3)
SELECT station_id,MAX(hi-lo+1) AS days FROM ok GROUP BY station_id`);
  add('Перестановка станций','Смена порядка','a b day','Для каждой пары станций сравни только дни, когда у обеих есть замер и температуры различаются. Верни дни, когда более тёплая станция сменилась относительно предыдущего такого наблюдения пары. Пусть a < b.','Сначала построй общую шкалу наблюдений каждой пары и удали ничьи, затем сравни знаки разности.',`WITH p AS (SELECT x.station_id a,y.station_id b,x.day,x.temp>y.temp warmer FROM samples x JOIN samples y ON x.day=y.day AND x.station_id<y.station_id WHERE x.temp<>y.temp),
c AS (SELECT *,LAG(warmer) OVER(PARTITION BY a,b ORDER BY day) prev FROM p) SELECT a,b,day FROM c WHERE prev<>warmer`);
  add('Самый необычный замер','Медиана и отклонение','station_id day','На каждой станции сравни каждый замер с медианой остальных замеров этой станции. Верни дни с максимальным абсолютным отклонением на своей станции, включая ничьи. Для чётного количества усредни два средних значения. Одиночные замеры пропусти.','Для каждого исключённого id отдельно пронумеруй оставшиеся температуры и найди середину.',`WITH r AS (SELECT a.id,b.temp,ROW_NUMBER() OVER(PARTITION BY a.id ORDER BY b.temp,b.id) n,COUNT(*) OVER(PARTITION BY a.id) cnt FROM samples a JOIN samples b ON a.station_id=b.station_id AND a.id<>b.id),
m AS (SELECT id,AVG(temp) median FROM r WHERE n IN ((cnt+1)/2,(cnt+2)/2) GROUP BY id),
d AS (SELECT station_id,day,ABS(s.temp-median) dev FROM samples s JOIN m USING(id))
SELECT station_id,day FROM d WHERE dev=(SELECT MAX(dev) FROM d x WHERE x.station_id=d.station_id)`);
  add = section('hard','stage');
  add('Лучшая программа вечера','Планирование','room_id best','В каждом зале с заявками выбери совместимую программу с наибольшей суммой points. Одну заявку можно выбрать только целиком. Если новая начинается в момент завершения предыдущей, они совместимы.','Самая ценная отдельная заявка может перекрывать несколько более выгодных вместе.',`WITH RECURSIVE plans(room_id,until_t,p) AS (SELECT id,0,0 FROM rooms UNION ALL SELECT s.room_id,s.finish,p+s.points FROM plans JOIN slots s USING(room_id) WHERE s.start>=until_t)
SELECT room_id,MAX(p) AS best FROM plans WHERE p>0 GROUP BY room_id`);
  add('Покрыть всю афишу','Минимальное покрытие','room_id needed','Найди минимальное количество заявок, которые вместе покрывают все изначально занятые часы каждого зала. Начало входит, конец исключён. Для пустого зала верни 0.','Занятые целые часы можно представить битами. Объединение покрытий — побитовое ИЛИ.',`WITH RECURSIVE s AS (SELECT *,((1<<(finish-start))-1)<<start mask FROM slots),
p(room_id,last,n,mask) AS (SELECT id,0,0,0 FROM rooms UNION ALL SELECT p.room_id,s.id,n+1,p.mask|s.mask FROM p JOIN s USING(room_id) WHERE s.id>last)
SELECT room_id,MIN(n) AS needed FROM p WHERE NOT EXISTS (SELECT 1 FROM s WHERE s.room_id=p.room_id AND (p.mask&s.mask)<>s.mask) GROUP BY room_id`);
  add('Выбор без возможности дополнения','Максимальные наборы','room_id programs','Для каждого непустого зала посчитай совместимые наборы заявок, к которым нельзя добавить ни одной оставшейся заявки. Считай наборы любого размера. Интервалы [start, finish).','Построй совместимые наборы, затем отдельно проверь, осталась ли заявка, не конфликтующая ни с одной выбранной.',`WITH RECURSIVE p(room_id,last,mask) AS (SELECT id,0,0 FROM rooms UNION ALL
SELECT p.room_id,s.id,mask|(1<<s.id) FROM p JOIN slots s USING(room_id) WHERE s.id>last AND NOT EXISTS (SELECT 1 FROM slots t WHERE (p.mask&(1<<t.id))<>0 AND t.start<s.finish AND s.start<t.finish))
SELECT room_id,COUNT(*) AS programs FROM p WHERE mask<>0 AND NOT EXISTS (SELECT 1 FROM slots s WHERE s.room_id=p.room_id AND NOT EXISTS (SELECT 1 FROM slots t WHERE (p.mask&(1<<t.id))<>0 AND t.start<s.finish AND s.start<t.finish)) GROUP BY room_id`);
  add('Свободный зал на весь блок','Непрерывная доступность','first_hour until_hour','В интервале [0,12) найди все самые длинные целочисленные блоки, на протяжении которых хотя бы два одних и тех же зала свободны целиком. Заявка блокирует [start,finish).','Свободная пара должна сохраняться весь блок. Подсчёта свободных залов по отдельным часам недостаточно.',`WITH RECURSIVE h(n) AS (VALUES(0) UNION ALL SELECT n+1 FROM h WHERE n<12),
ok AS (SELECT a.n a,b.n b FROM h a JOIN h b ON a.n<b.n WHERE (SELECT COUNT(*) FROM rooms r WHERE NOT EXISTS (SELECT 1 FROM slots s WHERE s.room_id=r.id AND s.start<b.n AND s.finish>a.n))>=2)
SELECT a AS first_hour,b AS until_hour FROM ok WHERE b-a=(SELECT MAX(b-a) FROM ok)`);
  add('Сколько сцен потребуется','Пик нагрузки','room_id stages first_hour','Для каждого зала с заявками найди минимальное число параллельных сцен, чтобы выполнить все заявки, и первый час, когда столько сцен действительно требуется. При совпадении начала и конца сцену можно сразу переиспользовать.','Объедини все изменения нагрузки одного момента, а затем найди максимум накопленной суммы.',`WITH e AS (SELECT room_id,start t,1 d FROM slots UNION ALL SELECT room_id,finish,-1 FROM slots),
p AS (SELECT room_id,t,SUM(SUM(d)) OVER(PARTITION BY room_id ORDER BY t) n FROM e GROUP BY room_id,t),
r AS (SELECT *,ROW_NUMBER() OVER(PARTITION BY room_id ORDER BY n DESC,t) k FROM p)
SELECT room_id,n AS stages,t AS first_hour FROM r WHERE k=1`);

  add = section('hard','transit');
  const paths = `WITH RECURSIVE p(node,cost,visited) AS (
    SELECT 1,0,',1,' UNION ALL SELECT r.dst,p.cost+r.cost,visited||r.dst||',' FROM p
    JOIN roads r ON r.src=p.node WHERE instr(visited,','||r.dst||',')=0)`;
  add('Сколько лучших маршрутов','Кратчайшие пути','dst fare ways','Из остановки 1 найди для каждой другой достижимой остановки минимальную стоимость и число разных маршрутов с этой стоимостью. Все тарифы положительны.','Несколько разных путей могут давать одну цену. Запоминай посещённые остановки.',paths+`
SELECT node AS dst,cost AS fare,COUNT(*) AS ways FROM p WHERE node<>1 AND cost=(SELECT MIN(cost) FROM p q WHERE q.node=p.node) GROUP BY node,cost`);
  add('Обязательная дорога','Разрыв связности','road_id lost','Для каждой дороги посчитай, сколько упорядоченных пар разных остановок утратят достижимость после закрытия только этой дороги. Покажи только дороги с ненулевой потерей.','Сравни достижимость до закрытия и в отдельных сценариях закрытия. UNION удаляет повторные состояния даже при циклах.',`WITH RECURSIVE scenarios(ban) AS (SELECT 0 UNION ALL SELECT id FROM roads),
reach(ban,a,b) AS (SELECT ban,id,id FROM scenarios CROSS JOIN stops UNION SELECT ban,a,r.dst FROM reach JOIN roads r ON r.src=b WHERE r.id<>ban)
SELECT s.ban AS road_id,COUNT(*) AS lost FROM scenarios s JOIN reach base ON base.ban=0 AND base.a<>base.b WHERE s.ban<>0 AND NOT EXISTS (SELECT 1 FROM reach t WHERE t.ban=s.ban AND t.a=base.a AND t.b=base.b) GROUP BY s.ban`);
  add('Острова взаимной доступности','Компоненты графа','id representative','Для каждой остановки найди минимальный id среди остановок, до которых из неё можно доехать и вернуться. Сама остановка всегда входит в свою группу.','Достижимость в одну сторону и взаимная достижимость дают разные группы.',`WITH RECURSIVE reach(a,b) AS (SELECT id,id FROM stops UNION SELECT a,dst FROM reach JOIN roads ON roads.src=b)
SELECT x.a AS id,MIN(x.b) AS representative FROM reach x JOIN reach y ON y.a=x.b AND y.b=x.a GROUP BY x.a`);
  add('Маршрут с одним купоном','Состояние пути','fare','Доедь из 1 в 6 как можно дешевле, применив ровно один купон. Он уменьшает стоимость одной дороги на 5, минимум до нуля. Выведи итоговую цену.','Для каждого пути можно одновременно отслеживать обычную цену и лучшую экономию на одном ребре.',`WITH RECURSIVE p(node,fare,saving,seen) AS (SELECT 1,0,0,',1,' UNION ALL SELECT dst,fare+cost,MAX(saving,MIN(5,cost)),seen||dst||',' FROM p JOIN roads ON src=node WHERE instr(seen,','||dst||',')=0)
SELECT MIN(fare-saving) AS fare FROM p WHERE node=6`);
  add('Круг без двойного счёта','Циклы','legs cycles','Посчитай ориентированные простые циклы по числу дорог. У цикла совпадают только начало и конец. Циклические сдвиги одного обхода считай один раз, обратный обход — отдельно, если он отличается. Выведи только встречающиеся длины.','Фиксируй наименьший id цикла как старт и разрешай замыкание на него лишь последним шагом.',`WITH RECURSIVE walk(first,node,seen,n) AS (SELECT id,id,','||id||',',0 FROM stops UNION ALL
SELECT first,dst,seen||dst||',',n+1 FROM walk JOIN roads ON src=node WHERE dst>first AND instr(seen,','||dst||',')=0)
SELECT n+1 AS legs,COUNT(*) AS cycles FROM walk JOIN roads ON src=node AND dst=first GROUP BY n+1`);

  add = section('hard','trek');
  const packs = `WITH RECURSIVE p(kit_id,last,weight,score,mask) AS (
    SELECT id,0,0,0,0 FROM kits UNION ALL
    SELECT p.kit_id,g.id,p.weight+g.weight,p.score+g.score,mask|(1<<g.id)
    FROM p JOIN gear g USING(kit_id) WHERE g.id>last)`;
  add('Рюкзак экспедиции','Дискретная оптимизация','kit_id best','Найди максимальную общую ценность вещей каждого рюкзака при ограничении capacity. Брать можно только целые предметы своего рюкзака и каждый не более одного раза. Пустой набор допустим.','Выбор по отношению ценности к весу может оставить бесполезный остаток вместимости.',packs+`
SELECT kit_id,MAX(score) AS best FROM p JOIN kits k ON k.id=kit_id WHERE weight<=capacity GROUP BY kit_id`);
  add('Незаменимые вещи','Все оптимумы','id','Какие предметы входят в каждый набор максимальной ценности своего рюкзака? Сумма весов набора не должна превышать capacity. Оптимальных наборов может быть несколько.','Пересечение всех оптимальных наборов обычно меньше, чем любой один из них.',packs+`, ranked AS (SELECT p.*,MAX(score) OVER(PARTITION BY kit_id) best FROM p JOIN kits k ON k.id=kit_id WHERE weight<=capacity)
SELECT g.id FROM gear g WHERE NOT EXISTS (SELECT 1 FROM ranked r WHERE r.kit_id=g.kit_id AND r.score=r.best AND (r.mask&(1<<g.id))=0)`);
  add('Два носильщика','Разбиение','kit_id difference','Раздели все вещи каждого рюкзака между двумя людьми так, чтобы разница общего веса была минимальной. Лимит capacity здесь не действует, одному человеку можно ничего не дать. Выведи разницу, включая 0 для пустого рюкзака.','Достаточно выбрать вещи первого человека: второй получает дополнение.',packs+`
SELECT kit_id,MIN(ABS(2*weight-COALESCE((SELECT SUM(g.weight) FROM gear g WHERE g.kit_id=p.kit_id),0))) AS difference FROM p GROUP BY kit_id`);
  add('Цена лишнего килограмма','Предельная выгода','kit_id extra','Для каждого рюкзака найди минимальное положительное увеличение capacity, которое позволит получить ценность строго выше текущего оптимума. Если улучшение невозможно, верни NULL.','Сравни вес каждого набора с лучшей ценностью при старом лимите. Дополнительная вместимость может несколько раз ничего не менять.',packs+`, best AS (SELECT k.id,capacity,MAX(score) optimum FROM kits k JOIN p ON kit_id=k.id AND weight<=capacity GROUP BY k.id)
SELECT b.id AS kit_id,MIN(p.weight-b.capacity) AS extra FROM best b LEFT JOIN p ON p.kit_id=b.id AND p.score>b.optimum GROUP BY b.id`);
  add('Фронт компромиссов','Парето-оптимальность','weight score','Для рюкзака 1 выведи различные достижимые пары общего веса и ценности в пределах capacity, включая пустой набор. Оставь пару, только если никакая другая не даёт хотя бы столько же ценности при не большем весе с улучшением хотя бы одного показателя.','Совпадающие пары равноправны. Удаляй только строго доминируемые варианты.',packs+`, choices AS (SELECT DISTINCT weight,score FROM p JOIN kits k ON k.id=p.kit_id WHERE kit_id=1 AND weight<=capacity)
SELECT weight,score FROM choices a WHERE NOT EXISTS (SELECT 1 FROM choices b WHERE b.weight<=a.weight AND b.score>=a.score AND (b.weight<a.weight OR b.score>a.score))`);

  // Additional records for checking whether a query generalizes beyond the visible example.
  const checkRows = {
    shop: {
      users: [[8,'Соня','Москва',23],[9,'Лев','Омск',26]],
      orders: [[18,8,'Книга',890,1],[19,8,'Книга',890,1],[20,6,'Блокнот',410,10],[21,6,'Блокнот',410,8],[22,8,'Чехол',130,2],[23,8,'Закладка',70,2]],
    },
    library: {
      books: [[7,'Север','Очерк',160],[8,'Эхо','Роман',208]],
      loans: [[13,7,'Борис',2,5],[14,7,'Ася',5,7],[15,6,'Ася',3,6],[16,5,'Борис',10,12],[17,8,'Даша',8,null]],
    },
    weather: {
      stations: [[5,'Лес','Север']],
      samples: [[21,4,3,8],[22,2,8,9],[23,1,12,7],[24,5,4,13],[25,5,6,16],[26,4,7,20]],
    },
    stage: {
      rooms: [[5,'Круг',95]],
      slots: [[15,3,0,2,7],[16,3,2,4,9],[17,1,1,3,9],[18,5,0,12,5]],
    },
    transit: {
      stops: [[8,'Мост']],
      roads: [[13,5,8,1],[14,8,6,1],[15,6,5,3],[16,7,8,2],[17,1,4,1],[18,1,5,15]],
    },
    trek: {
      kits: [[5,'Брод',4]],
      gear: [[12,4,'Трос',5,10,'лагерь'],[13,4,'Флаг',5,10,'путь'],[14,1,'Фонарь',1,4,'связь'],[15,4,'Термос',3,7,'кухня'],[16,4,'Шапка',2,6,'одежда']],
    },
  };
  return { datasets, tasks, checkRows };
})();
