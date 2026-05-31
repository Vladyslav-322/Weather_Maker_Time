const API_KEY = '9890ace429344c1eab3171358263105';
const input = document.getElementById('city-input');
const suggestions = document.getElementById('suggestions');
const bg = document.getElementById('weather-background');
const hourlyScroll = document.getElementById('hourly-today'); // Элемент для скролла
let forecastData = null;

// Инициализация иконок Lucide
lucide.createIcons();

// --- 1. СКРОЛЛ КОЛЕСИКОМ (Исправлено) ---
// Привязываем один раз при загрузке. Работает даже если контент внутри изменится.
if (hourlyScroll) {
    hourlyScroll.addEventListener('wheel', (evt) => {
        if (evt.deltaY !== 0) {
            evt.preventDefault();
            // scrollLeft += deltaY позволяет крутить вертикальное колесо для горизонтального скролла
            hourlyScroll.scrollLeft += evt.deltaY * 2;
        }
    }, { passive: false });
}

// 2. Поиск с умными флагами
input.addEventListener('input', async () => {
    const val = input.value;
    if (val.length < 3) { suggestions.innerHTML = ''; return; }
    
    try {
        const res = await axios.get(`https://api.weatherapi.com/v1/search.json?key=${API_KEY}&q=${val}`);
        suggestions.innerHTML = res.data.map(city => {
            const countryClean = city.country.trim();
            const flagUrl = `https://countryflagsapi.netlify.app/flag/${encodeURIComponent(countryClean)}.svg`;
            return `
                <div class="sugg-item" onclick="getWeather('${city.name}')">
                    <img src="${flagUrl}" onerror="this.src='https://flagcdn.com/w20/un.png'" style="width:22px; margin-right:10px; border-radius: 2px;">
                    <strong>${city.name}</strong>, <span style="opacity: 0.7;">${city.country}</span>
                </div>`;
        }).join('');
    } catch (e) { console.error("Ошибка поиска:", e); }
});

// 3. Главная функция получения погоды
window.getWeather = async (cityName) => {
    suggestions.innerHTML = '';
    input.value = cityName;

    try {
        const res = await axios.get(`https://api.weatherapi.com/v1/forecast.json?key=${API_KEY}&q=${cityName}&days=3&lang=ru`);
        forecastData = res.data;

        document.getElementById('weather-data').classList.remove('hidden');

        document.getElementById('city-name').innerText = forecastData.location.name;
        document.getElementById('temp').innerText = Math.round(forecastData.current.temp_c);
        document.getElementById('condition').innerText = forecastData.current.condition.text;

        document.getElementById('feels-like').innerText = Math.round(forecastData.current.feelslike_c) + '°C';
        document.getElementById('humidity').innerText = forecastData.current.humidity + '%';
        document.getElementById('wind').innerText = Math.round(forecastData.current.wind_kph) + ' км/ч';
        document.getElementById('cloud').innerText = forecastData.current.cloud + '%';

        document.getElementById('sunrise-time').innerText = forecastData.forecast.forecastday[0].astro.sunrise;
        document.getElementById('sunset-time').innerText = forecastData.forecast.forecastday[0].astro.sunset;

        renderInfiniteHourly();

        const forecastList = document.getElementById('forecast-list');
        forecastList.innerHTML = forecastData.forecast.forecastday.map(day => `
            <div class="forecast-day">
                <div style="font-size: 11px; opacity: 0.8;">${new Date(day.date).toLocaleDateString('ru-RU', {weekday: 'short', day: 'numeric'})}</div>
                <img src="${day.day.condition.icon}" width="35">
                <div style="font-weight: bold;">${Math.round(day.day.maxtemp_c)}°</div>
                <div style="font-size: 10px; opacity: 0.5;">${Math.round(day.day.mintemp_c)}°</div>
            </div>
        `).join('');

        updateVisuals(forecastData.current.condition.text.toLowerCase(), forecastData.current.is_day);
        lucide.createIcons();

    } catch (e) { 
        console.error(e);
        alert('Не удалось загрузить данные о погоде'); 
    }
};

// 4. Логика почасовой ленты
function renderInfiniteHourly() {
    const todayHours = forecastData.forecast.forecastday[0].hour;
    const tomorrowHours = forecastData.forecast.forecastday[1].hour;
    const allHours = [...todayHours, ...tomorrowHours];

    const currentHour = new Date().getHours();

    hourlyScroll.innerHTML = allHours.map((h, index) => {
        const hTime = h.time.split(' ')[1];
        const isNow = index === currentHour; 
        const isTomorrow = index >= 24;

        return `
            <div class="hourly-card ${isNow ? 'now' : ''}">
                <div style="font-size: 9px; color: #38bdf8; text-transform: uppercase;">${isTomorrow ? 'Завтра' : 'Сегодня'}</div>
                <div style="font-size: 12px; opacity: 0.8;">${hTime}</div>
                <img src="${h.condition.icon}" width="30">
                <div style="font-weight: bold;">${Math.round(h.temp_c)}°</div>
            </div>
        `;
    }).join('');

    // Авто-скролл к текущему часу
    setTimeout(() => {
        if (currentHour > 2) {
            const cardWidth = 77; // Ширина карты (65px) + gap (12px)
            hourlyScroll.scrollTo({
                left: (currentHour - 1) * cardWidth,
                behavior: 'smooth'
            });
        }
    }, 100);
}

// 5. Динамические фоны
function updateVisuals(cond, isDay) {
    bg.innerHTML = '';
    document.body.className = isDay ? '' : 'night';

    if (cond.includes('солне') || cond.includes('ясно')) {
        document.body.classList.add('sunny');
    } else if (cond.includes('дожд') || cond.includes('ливе')) {
        document.body.classList.add('rainy');
        createParticles('drop');
    } else if (cond.includes('снег') || cond.includes('метель')) {
        document.body.classList.add('snowy'); 
        createParticles('snow');
    } else {
        document.body.classList.add('cloudy');
    }
}

// 6. Частицы
function createParticles(type) {
    const count = type === 'drop' ? 70 : 45;
    for (let i = 0; i < count; i++) {
        const p = document.createElement('div');
        p.className = type;
        p.style.left = Math.random() * 100 + 'vw';
        const duration = type === 'drop' ? (Math.random() * 0.5 + 0.5) : (Math.random() * 3 + 2);
        p.style.animationDuration = duration + 's';
        p.style.animationDelay = Math.random() * 2 + 's';
        
        if (type === 'snow') {
            p.style.width = p.style.height = Math.random() * 5 + 2 + 'px';
            p.style.background = 'white';
            p.style.borderRadius = '50%';
            p.style.position = 'absolute';
            p.style.top = '-10px';
            p.style.animationName = 'fall';
            p.style.animationIterationCount = 'infinite';
            p.style.animationTimingFunction = 'linear';
        }
        bg.appendChild(p);
    }
}