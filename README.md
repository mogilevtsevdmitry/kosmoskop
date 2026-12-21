# Космоскоп · Kosmoskop

[космоскоп.рф](https://xn--j1aafhbbhlc.xn--p1ai/) · [English](#english)

Космоскоп — интерактивная 3D-модель Солнечной системы с русским интерфейсом. Выберите планету, чтобы подлететь к ней, посмотреть параметры орбиты и открыть её спутники. В поясе астероидов можно выбрать объект прямо на карте. Поиск работает по названиям и обозначениям JPL, например `Titan`, `99942` и `1P/Halley`.

Перетаскивайте звёздное небо для поворота камеры. Колесо мыши или жест двумя пальцами меняют масштаб. Нажмите дату, чтобы перейти к другому году. Кнопки внизу меняют скорость и направление времени. В разделе «Сравнить орбиты» доступен реальный масштаб и режим с увеличенной разницей радиусов.

### Что показывает модель

- Каталог содержит более 1,6 млн малых тел и 461 спутник. На общем плане главного пояса показана выборка из 11 118 орбит.
- Для планет использованы средние элементы JPL примерно от 3000 года до н. э. до 3000 года н. э. За этими границами показано условное движение. Планеты, спутники и кометы в основном режиме следуют аналитическим орбитам.
- «Тейя» и «Фаэтон» — отдельные численные эксперименты с попарным ньютоновским притяжением участников каждой сцены. Начальные условия заданы. Разрушение Фаэтона упрощено, а расчёт для Тейи заканчивается первым касанием.
- Доступны карты, фотографии и модели формы. При отсутствии данных приложение сообщает об этом. Цвета, ориентация осей и заполненные пробелы в мозаиках могут отличаться от наблюдений.

### Запуск

Для локального просмотра нужны Python 3 и браузер с WebGL 2. Выполните `python3 server.py` из корня проекта. На macOS можно открыть `Запустить.command`. Для сервера используйте команды Docker ниже.

## English

Kosmoskop is an interactive 3D Solar System explorer with a Russian-language interface. Fly to planets and moons, select an asteroid from the main belt, search the JPL catalog, reverse time and compare orbital changes over centuries.

Drag to orbit the camera, scroll or pinch to zoom, and select the date to jump to a year. Search examples include `Titan`, `99942` and `1P/Halley`. The catalog contains over 1.6 million small bodies and 461 satellites. The main belt view samples 11,118 orbits.

Planetary positions use JPL's approximate elements from about 3000 BCE to 3000 CE. Dates outside that range are illustrative. The separate Theia and Phaethon experiments integrate mutual Newtonian gravity within each scene using assumed initial conditions. Theia stops at first contact. The Phaethon breakup is an idealized energy model. Neither experiment reconstructs a historical event.

### Run locally

Use Python 3 and a WebGL 2 browser. Run `python3 server.py` to open a local session, or use the container for deployment.

### Docker

```sh
docker build -t kosmoskop .
docker run --rm -p 127.0.0.1:8080:8080 kosmoskop
```

Open [localhost:8080](http://127.0.0.1:8080/). The container listens on port 8080 and exposes `GET /healthz` and `GET /search?Apophis`. No credentials or external database are required. For Dokploy, use the root Dockerfile and route the public HTTPS domain to port 8080.

### Источники и права · Data and credits

- [JPL planetary elements](https://ssd.jpl.nasa.gov/planets/approx_pos.html), [satellites](https://ssd.jpl.nasa.gov/sats/elem/), [small-body elements](https://ssd.jpl.nasa.gov/sb/elem_tables.html) and [SBDB](https://ssd-api.jpl.nasa.gov/doc/sbdb_query.html).
- [Celestia Content](https://github.com/CelestiaProject/CelestiaContent), [Solar System Scope](https://www.solarsystemscope.com/textures/), NASA mission imagery and Wikimedia Commons. See the [asset credits](https://xn--j1aafhbbhlc.xn--p1ai/observations/sources.html) and [source notes](public/observations/README.txt). Some assets have attribution, share-alike or noncommercial terms. Review individual notices before reuse.
- [Three.js license](THREE-LICENSE.txt). Third-party licenses apply to their respective files.
