# Grand Varna Bus

Отворете мобилната карта на [https://gvb.prdbox.me/](https://gvb.prdbox.me/).

Grand Varna Bus показва градския транспорт във Варна. Сървърът пази любимите спирки и линии на всеки потребител. През същия адрес приложението получава данни за транспорта от Varna Traffic.

[Архитектура и технологии](docs/architecture.md) · [HTTP API и примери](docs/api.md)

## Стартиране за журито

Необходим е работещ Docker с Compose v2 и достъп до интернет за първото изтегляне на образите. Командите започват от папката, която съдържа `server`. Ако сте отворили самата папка `server`, започнете от втория ред. Копирайте примерната конфигурация само при първо стартиране.

**Windows — PowerShell**

```powershell
cd server
if (!(Test-Path .env)) { Copy-Item .env.example .env }
docker compose -f docker-compose.dev.yml up -d --build --wait
docker compose -f docker-compose.dev.yml exec backend python -m app.entrypoint.seed_demo
$gatewayPort = ((docker compose -f docker-compose.dev.yml port nginx 80) -split ":")[-1]
Start-Process "http://localhost:$gatewayPort/docs"
```

**Linux**

```bash
cd server
test -f .env || cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build --wait
docker compose -f docker-compose.dev.yml exec backend python -m app.entrypoint.seed_demo
gateway_port=$(docker compose -f docker-compose.dev.yml port nginx 80 | sed 's/.*://')
xdg-open "http://localhost:$gateway_port/docs"
```

**macOS**

```bash
cd server
test -f .env || cp .env.example .env
docker compose -f docker-compose.dev.yml up -d --build --wait
docker compose -f docker-compose.dev.yml exec backend python -m app.entrypoint.seed_demo
gateway_port=$(docker compose -f docker-compose.dev.yml port nginx 80 | sed 's/.*://')
open "http://localhost:$gateway_port/docs"
```

При заети портове задайте свободни стойности за `API_PORT` (8000), `GATEWAY_PORT` (8080), `LOCAL_DB_PORT` (5433) или `LOCAL_REDIS_PORT` (6380) в `.env`. Отворете Swagger на избрания порт на шлюза. Миграциите се изпълняват автоматично. Демопрофилите се създават по изрична команда и се запазват при повторното ѝ изпълнение.

## Проверка за две минути

1. В Swagger отворете `POST /auth/email/login`, изберете **Try it out** и изпратете `{"email":"jury1@grandvarna.example","password":"VarnaDemo1!"}`. Браузърът запазва сесията. За втори профил ползвайте `jury2@grandvarna.example` с парола `VarnaDemo2!` в отделен браузърен профил.
2. В `POST /bookmarks` изпратете `{"type":"BUS_STOP","target_id":"262"}`, после `{"type":"ROUTE","target_id":"409"}`. При повторно добавяне ID и часът се запазват.
3. Изпълнете `GET /bookmarks`. Копирайте ID на един от двата записа и го премахнете с `DELETE /bookmarks/{bookmark_id}`. При следващо извикване на списъка остава другият.
4. В същия браузър заменете пътя `/docs` с `/transport/Ajax/FindStation?query=Катедрала` за търсене на спирката. Тази заявка изисква достъп до Varna Traffic. Демонстрацията на любими работи и когато транспортният източник е недостъпен.

## Как работи сървърът

Когато пътник избере спирка на картата, приложението може да зареди пристигащите автобуси през транспортното прокси. Когато същият пътник запази спирката, сървърът свързва нейния външен идентификатор с неговия профил. След следващ вход той може отново да отвори списъка си с любими.

![Връзки между приложението, Nginx, FastAPI, Redis, PostgreSQL и Varna Traffic](docs/images/components.svg)

Сървърът използва Python и FastAPI за HTTP заявките, PostgreSQL за трайните записи и Redis за сесиите. Слоевете на Clean Architecture отделят правилата за любимите от HTTP и базата. DDD дава на всяко понятие от приложението собствено представяне в кода — например типът `ROUTE` обозначава автобусна линия, а `BookmarkId` идентифицира конкретното запазване.

![Кръгове на Clean Architecture и съответните компоненти на проекта](docs/images/layers.svg)

[Технологии, модел на данните и път на една заявка](docs/architecture.md) · [Маршрути, параметри, отговори и грешки](docs/api.md)

## Поддръжка

От папката `server`:

```bash
docker compose -f docker-compose.dev.yml logs --tail=100 backend nginx
docker compose -f docker-compose.dev.yml down
```

Данните остават в томовете на PostgreSQL и Redis. За **пълно изтриване на локалните данни** използвайте `docker compose -f docker-compose.dev.yml down -v`.

## Автоматични тестове

| Какво се проверява | Пример за очакван резултат |
|---|---|
| Домейн на любимите — 5 параметризирани случая | И двата типа получават UUID и час в UTC. `" 00409 "` става `"00409"`. Празен низ, само интервали и 129 знака се отхвърлят. |
| HTTP API — 1 цялостен сценарий с двама потребители | Осем едновременни заявки за една линия връщат един отговор 201 и седем отговора 200 с еднакво съдържание. Вторият потребител вижда и изтрива само собствените си записи. |
| Транспортно прокси — 1 интеграционен сценарий | Тестовият източник получава оригиналните параметри без сесията на потребителя. Проверяват се също CORS, код 503 от източника и код 504 при забавяне. |
| Сесии — 3 съществуващи теста | Проверяват Bearer сесия, предимството на cookie и отхвърлянето на липсващи или неправилно подадени данни за вход. |

[Тестове за любими и прокси](tests/test_bookmarks.py) · [Тестове за сесията](tests/adapters/test_session_idp.py)

Автоматичните проверки използват отделен Compose проект, база и локален транспортен източник:

```bash
docker compose -f docker-compose.test.yml up --build --abort-on-container-exit --exit-code-from unit unit
docker compose -f docker-compose.test.yml down -v
```
