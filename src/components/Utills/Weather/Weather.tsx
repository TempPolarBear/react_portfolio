
import { useState, type FormEvent } from "react"
import { http } from "@/services/http"

type Location = {
  name: string
  country: string
  latitude: number
  longitude: number
}

type CurrentWeather = {
  temperature_2m: number
  apparent_temperature: number
  relative_humidity_2m: number
  wind_speed_10m: number
  weather_code: number
  is_day: number
}

type WeatherData = {
  location: string
  current: CurrentWeather
}

type WeatherInfo = { description: string; icon: string }

function getWeather(code: number, isDay: boolean): WeatherInfo {
  if (code === 0) return { description: "Clear sky", icon: isDay ? "fa-sun" : "fa-moon" }
  if (code <= 3) return { description: "Partly cloudy", icon: isDay ? "fa-cloud-sun" : "fa-cloud-moon" }
  if ([45, 48].includes(code)) return { description: "Fog", icon: "fa-smog" }
  if (code >= 51 && code <= 57) return { description: "Drizzle", icon: "fa-cloud-rain" }
  if (code >= 61 && code <= 67) return { description: "Rain", icon: "fa-cloud-showers-heavy" }
  if (code >= 71 && code <= 77) return { description: "Snow", icon: "fa-snowflake" }
  if (code >= 80 && code <= 82) return { description: "Rain showers", icon: "fa-cloud-showers-heavy" }
  if (code >= 85 && code <= 86) return { description: "Snow showers", icon: "fa-snowflake" }
  if (code >= 95) return { description: "Thunderstorm", icon: "fa-cloud-bolt" }
  return { description: "Weather unavailable", icon: "fa-cloud" }
}

function Weather() {
  const CITY_API = "https://geocoding-api.open-meteo.com"
  const WEATHER_API = "https://api.open-meteo.com"
  const [city, setCity] = useState("")
  const [, setLocation] = useState<Location | null>(null)
  const [weather, setWeather] = useState<WeatherData | null>(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(false)

  const current = weather?.current
  const info = current ? getWeather(current.weather_code, current.is_day === 1) : null

    const handleWeather = async (location: Location) => {
      await http.get(`${WEATHER_API}/v1/forecast`, {
        searchParams: {
          latitude: location.latitude,
          longitude: location.longitude,
          current: "temperature_2m,apparent_temperature,relative_humidity_2m,wind_speed_10m,weather_code,is_day"
        }
      })
      .then(async response => {
        const data = (await response.json<{ current: CurrentWeather }>()).current
        const weather: WeatherData = {
          location: `${location.name}, ${location.country}`,
          current: data
        }
        setWeather(weather)
      }).catch(() => {
        setError(true)
        throw new Error("Request failed")
      })
    }

    const handleLocation = async () => {
      setLoading(true)
      setError(false)
      setLocation(null)
      setWeather(null)

      try {
        await http.get(`${CITY_API}/v1/search`, { searchParams: { name: city } })
      .then(async response => {
        const data = (await response.json<{ results: Location[] }>()).results
        const location: Location = {
          name: data[0].name,
          country: data[0].country,
          latitude: data[0].latitude,
          longitude: data[0].longitude
        }
        setLocation(location)
        await handleWeather(location)
      }).catch(() => {
        setError(true)
        throw new Error("Request failed")
      }).finally(() => {
        setLoading(false)
      })
    } catch {
      setError(true)
      setLoading(false)
      setLocation(null)
      setWeather(null)
    }
  }

  const searchWeather = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()
    if (!city.trim()) return
    handleLocation()
  }

  return (
    <article className="card utility-card">
      <div className="card-header">
        <h5 className="fw-bold m-0 p-0">
          <i className="fa-solid fa-cloud-sun me-2"></i>Weather
        </h5>
      </div>

      <div className="card-body">
        {/* City search */}
        <form onSubmit={searchWeather} noValidate>
          <label className="form-label fw-semibold" htmlFor="weather-city">City</label>
          <div className="weather-controls d-flex gap-2 mb-3">
            <input id="weather-city" className="form-control" type="search" placeholder="Enter a city..." value={city} onChange={event => setCity(event.target.value)} />
            <button className="btn btn-primary shadow-sm" type="submit" disabled={loading}>
              <i className="fa-solid fa-magnifying-glass me-1"></i>
              {loading ? "Loading..." : "Search"}
            </button>
          </div>
        </form>

        {/* Loading and errors */}
        {loading && <p className="text-center text-body-secondary small" role="status">Loading weather...</p>}
        {error && <p className="text-danger text-center small" role="alert">Could not load weather. Check the city name and try again.</p>}

        {/* Weather result */}
        {weather && current && info && (
          <div className="weather-result text-center">
            <h6 className="fw-bold text-primary mb-3">
              <i className="fa-solid fa-location-dot me-2"></i>{weather.location}
            </h6>

            <i className={`fa-solid ${info.icon} fa-3x text-primary my-2 weather-icon`}></i>
            <div className="display-5 fw-bold my-2">{current.temperature_2m}°C</div>
            <p className="fw-semibold mb-3">{info.description}</p>

            <dl className="utility-details mb-0">
              <div><dt><i className="fa-solid fa-temperature-half me-2"></i>Feels like</dt><dd>{current.apparent_temperature}°C</dd></div>
              <div><dt><i className="fa-solid fa-droplet me-2"></i>Humidity</dt><dd>{current.relative_humidity_2m}%</dd></div>
              <div><dt><i className="fa-solid fa-wind me-2"></i>Wind</dt><dd>{current.wind_speed_10m} km/h</dd></div>
            </dl>
          </div>
        )}

        {!weather && !loading && !error && (
          <p className="text-center text-body-secondary small mb-0">
            <i className="fa-solid fa-earth-europe me-2"></i>Search for weather anywhere in the world.
          </p>
        )}
      </div>
    </article>
  )
}

export default Weather
