// Open-Meteo: free, no API key. Falls back silently when the network is unavailable.
import { Sun, Moon, CloudSun, CloudMoon, Cloud, CloudFog, CloudDrizzle, CloudRain, CloudSnow, CloudLightning } from 'lucide-react'

const cache = new Map()

export async function getWeather(city, unit = 'fahrenheit') {
  const key = `${city}|${unit}`
  const hit = cache.get(key)
  if (hit && Date.now() - hit.at < 15 * 60 * 1000) return hit.data
  const g = await fetch(`https://geocoding-api.open-meteo.com/v1/search?count=1&name=${encodeURIComponent(city)}`)
  const gj = await g.json()
  const place = gj.results?.[0]
  if (!place) throw new Error('city not found')
  const f = await fetch(
    `https://api.open-meteo.com/v1/forecast?latitude=${place.latitude}&longitude=${place.longitude}&current=temperature_2m,weather_code,is_day&temperature_unit=${unit}`,
  )
  const fj = await f.json()
  const data = {
    temp: Math.round(fj.current.temperature_2m),
    code: fj.current.weather_code,
    isDay: !!fj.current.is_day,
    place: place.name,
  }
  cache.set(key, { at: Date.now(), data })
  return data
}

export const CONDITIONS = {
  clear: 'Clear',
  partly: 'Partly cloudy',
  cloudy: 'Cloudy',
  fog: 'Fog',
  drizzle: 'Drizzle',
  rain: 'Rain',
  snow: 'Snow',
  storm: 'Storm',
}

export function codeToCondition(code) {
  if (code === 0) return 'clear'
  if (code <= 2) return 'partly'
  if (code === 3) return 'cloudy'
  if (code <= 48) return 'fog'
  if (code <= 57) return 'drizzle'
  if (code <= 67 || (code >= 80 && code <= 82)) return 'rain'
  if (code <= 77 || code === 85 || code === 86) return 'snow'
  return 'storm'
}

export function conditionIcon(cond, isDay = true) {
  return (
    {
      clear: isDay ? Sun : Moon,
      partly: isDay ? CloudSun : CloudMoon,
      cloudy: Cloud,
      fog: CloudFog,
      drizzle: CloudDrizzle,
      rain: CloudRain,
      snow: CloudSnow,
      storm: CloudLightning,
    }[cond] || Cloud
  )
}
