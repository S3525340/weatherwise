const searchForm = document.getElementById("searchForm");
const cityInput = document.getElementById("cityInput");
const statusMessage = document.getElementById("statusMessage");
const weatherSection = document.getElementById("weatherSection");
const forecastGrid = document.getElementById("forecastGrid");
const recentSearches = document.getElementById("recentSearches");
const unitButton = document.getElementById("unitButton");

let currentUnit = "fahrenheit";
let lastLocation = null;

const weatherCodes = {
  0: ["Clear sky", "☀️"],
  1: ["Mostly clear", "🌤️"],
  2: ["Partly cloudy", "⛅"],
  3: ["Overcast", "☁️"],
  45: ["Foggy", "🌫️"],
  48: ["Foggy", "🌫️"],
  51: ["Light drizzle", "🌦️"],
  53: ["Drizzle", "🌦️"],
  55: ["Heavy drizzle", "🌧️"],
  61: ["Light rain", "🌧️"],
  63: ["Rain", "🌧️"],
  65: ["Heavy rain", "🌧️"],
  71: ["Light snow", "🌨️"],
  73: ["Snow", "🌨️"],
  75: ["Heavy snow", "❄️"],
  80: ["Rain showers", "🌦️"],
  81: ["Rain showers", "🌧️"],
  82: ["Heavy showers", "⛈️"],
  95: ["Thunderstorm", "⛈️"],
  96: ["Thunderstorm", "⛈️"],
  99: ["Thunderstorm", "⛈️"]
};

searchForm.addEventListener("submit", function (event) {
  event.preventDefault();
  const city = cityInput.value.trim();

  if (city) {
    searchCity(city);
  }
});

unitButton.addEventListener("click", function () {
  currentUnit = currentUnit === "fahrenheit" ? "celsius" : "fahrenheit";
  unitButton.textContent = currentUnit === "fahrenheit" ? "Show °C" : "Show °F";

  if (lastLocation) {
    loadWeather(lastLocation.latitude, lastLocation.longitude, lastLocation.name);
  }
});

async function searchCity(city) {
  showStatus("Searching for " + city + "...");

  try {
    const geocodeUrl = "https://geocoding-api.open-meteo.com/v1/search?name=" +
      encodeURIComponent(city) + "&count=1&language=en&format=json";

    const response = await fetch(geocodeUrl);

    if (!response.ok) {
      throw new Error("Location request failed.");
    }

    const data = await response.json();

    if (!data.results || data.results.length === 0) {
      weatherSection.classList.add("hidden");
      showStatus("City not found. Try another city name.");
      return;
    }

    const place = data.results[0];
    const locationName = place.admin1
      ? place.name + ", " + place.admin1
      : place.name + ", " + place.country;

    lastLocation = {
      latitude: place.latitude,
      longitude: place.longitude,
      name: locationName
    };

    saveRecentSearch(place.name);
    await loadWeather(place.latitude, place.longitude, locationName);
  } catch (error) {
    weatherSection.classList.add("hidden");
    showStatus("Unable to load the weather right now. Please try again.");
    console.error(error);
  }
}

async function loadWeather(latitude, longitude, locationName) {
  showStatus("Loading weather data...");

  const tempUnit = currentUnit === "fahrenheit" ? "fahrenheit" : "celsius";
  const windUnit = currentUnit === "fahrenheit" ? "mph" : "kmh";

  const forecastUrl = "https://api.open-meteo.com/v1/forecast?latitude=" + latitude +
    "&longitude=" + longitude +
    "&current=temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min" +
    "&temperature_unit=" + tempUnit +
    "&wind_speed_unit=" + windUnit +
    "&timezone=auto&forecast_days=5";

  try {
    const response = await fetch(forecastUrl);

    if (!response.ok) {
      throw new Error("Weather request failed.");
    }

    const data = await response.json();
    displayCurrentWeather(data.current, locationName, windUnit);
    displayForecast(data.daily);
    weatherSection.classList.remove("hidden");
    showStatus("Weather updated successfully.");
  } catch (error) {
    weatherSection.classList.add("hidden");
    showStatus("Weather data could not be loaded. Please try again.");
    console.error(error);
  }
}

function displayCurrentWeather(current, locationName, windUnit) {
  const info = getWeatherInfo(current.weather_code);
  const degree = currentUnit === "fahrenheit" ? "°F" : "°C";

  document.getElementById("locationName").textContent = locationName;
  document.getElementById("currentDescription").textContent = info[0];
  document.getElementById("currentIcon").textContent = info[1];
  document.getElementById("currentTemp").textContent = Math.round(current.temperature_2m) + degree;
  document.getElementById("feelsLike").textContent = "Feels like " + Math.round(current.apparent_temperature) + degree;
  document.getElementById("humidity").textContent = current.relative_humidity_2m + "%";
  document.getElementById("wind").textContent = Math.round(current.wind_speed_10m) + " " + windUnit;
  document.getElementById("weatherTip").textContent = makeWeatherTip(current.temperature_2m, current.weather_code);
}

function displayForecast(daily) {
  forecastGrid.innerHTML = "";
  const degree = currentUnit === "fahrenheit" ? "°F" : "°C";

  for (let i = 0; i < daily.time.length; i++) {
    const date = new Date(daily.time[i] + "T12:00:00");
    const dayName = date.toLocaleDateString("en-US", { weekday: "short" });
    const info = getWeatherInfo(daily.weather_code[i]);

    const card = document.createElement("article");
    card.className = "forecast-day";
    card.innerHTML = `
      <strong>${dayName}</strong>
      <div class="icon" aria-hidden="true">${info[1]}</div>
      <p>${info[0]}</p>
      <p><strong>${Math.round(daily.temperature_2m_max[i])}${degree}</strong> / ${Math.round(daily.temperature_2m_min[i])}${degree}</p>
    `;

    forecastGrid.appendChild(card);
  }
}

function getWeatherInfo(code) {
  return weatherCodes[code] || ["Weather conditions", "🌤️"];
}

function makeWeatherTip(temperature, code) {
  if ([61, 63, 65, 80, 81, 82, 95, 96, 99].includes(code)) {
    return "Rain or storms are possible. Bring an umbrella and check conditions before spending a long time outside.";
  }

  if ([71, 73, 75].includes(code)) {
    return "Snow is in the forecast. Dress warmly and allow extra travel time.";
  }

  if (currentUnit === "fahrenheit") {
    if (temperature >= 90) return "It is very warm. Stay hydrated and take breaks from direct sun.";
    if (temperature <= 45) return "It is chilly. A jacket or warm layers would be a good idea.";
  } else {
    if (temperature >= 32) return "It is very warm. Stay hydrated and take breaks from direct sun.";
    if (temperature <= 7) return "It is chilly. A jacket or warm layers would be a good idea.";
  }

  return "Conditions look fairly comfortable. Check the 5-day forecast before making outdoor plans.";
}

function saveRecentSearch(city) {
  let searches = JSON.parse(localStorage.getItem("weatherwiseRecent")) || [];
  searches = searches.filter(function (item) {
    return item.toLowerCase() !== city.toLowerCase();
  });
  searches.unshift(city);
  searches = searches.slice(0, 4);
  localStorage.setItem("weatherwiseRecent", JSON.stringify(searches));
  displayRecentSearches();
}

function displayRecentSearches() {
  const searches = JSON.parse(localStorage.getItem("weatherwiseRecent")) || [];
  recentSearches.innerHTML = "";

  if (searches.length === 0) {
    return;
  }

  const label = document.createElement("span");
  label.textContent = "Recent:";
  label.className = "muted";
  recentSearches.appendChild(label);

  searches.forEach(function (city) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "recent-button";
    button.textContent = city;
    button.addEventListener("click", function () {
      cityInput.value = city;
      searchCity(city);
    });
    recentSearches.appendChild(button);
  });
}

function showStatus(message) {
  statusMessage.textContent = message;
}

displayRecentSearches();
