import { For } from "ags";
import fetch from "ags/fetch";
import { Gtk } from "ags/gtk4";
import { createPoll } from "ags/time";
import GLib from "gi://GLib";
import { config } from "../../app";

type WeatherData = {
  latitude: number,
  longitude: number,
  generationtime_ms: number,
  utc_offset_seconds: number,
  timezone: string,
  timezone_abbreviation: string,
  elevation: number,
  current_units: {
    time: string,
    interval: string,
    temperature_2m: string,
    is_day: string,
    weather_code: string,
  },
  current: {
    time: number,
    interval: number,
    temperature_2m: number,
    is_day: number,
    weather_code: number,
  },
  daily_units: {
    time: string,
    temperature_2m_max: string,
    temperature_2m_min: string,
    weather_code: string,
  },
  daily: {
    time: number[],
    temperature_2m_max: number[],
    temperature_2m_min: number[],
    weather_code: number[],
  }
}

export default function WeatherInfo() {
  const weather = createPoll(null, 60000, fetchData);
  const currentIcon = weather(weather => weather ? weatherCodeToIcon(weather.current.weather_code, weather.current.is_day === 1) : 'dialog-warning-symbolic');
  const currentWeather = weather(weather => weather ? weatherCodeToDesc(weather.current.weather_code) : 'Error');
  const currentTemp = weather(weather => weather ? `${weather.current.temperature_2m}${weather.current_units.temperature_2m}` : 'Error');

  const forecast = weather(weather => {
    const forecast: Array<{ tempMin: string, tempMax: string, tooltipText: string, icon: string, time: string }> = [];
    if (!weather) return forecast;

    for (let i = 0; i < 7; i++) {
      const daily = weather.daily;
      forecast[i] = {
        tempMin: `${daily.temperature_2m_min[i]}${weather.daily_units.temperature_2m_min}`,
        tempMax: `${daily.temperature_2m_max[i]}${weather.daily_units.temperature_2m_max}`,
        tooltipText: weatherCodeToDesc(daily.weather_code[i]),
        icon: weatherCodeToIcon(daily.weather_code[i], true),
        time: i === 0 ? 'Today' : GLib.DateTime.new_from_unix_local(daily.time[i]).format('%a')!,
      };
    }
    return forecast;
  });

  return (
    <box cssClasses={['weather']} visible={weather(weather => weather != null)} orientation={Gtk.Orientation.VERTICAL} spacing={10}>
      <box cssClasses={['today']} vexpand>
        <box orientation={Gtk.Orientation.VERTICAL} valign={Gtk.Align.CENTER} spacing={5} hexpand>
          <image iconName={currentIcon} />
          <label label={currentWeather} />
        </box>
        <label label={currentTemp} cssClasses={['temp']} hexpand />
      </box>
      <Gtk.Separator orientation={Gtk.Orientation.HORIZONTAL} />
      <box cssClasses={['forecast']} spacing={15}>
        <For each={forecast}>
          {({ tempMin, tempMax, tooltipText, icon, time }, _) => (
            <box orientation={Gtk.Orientation.VERTICAL} spacing={8}>
              <label label={time} cssClasses={['day']} />
              <image iconName={icon} tooltipText={tooltipText} />
              <box cssClasses={['temps']} orientation={Gtk.Orientation.VERTICAL}>
                <label label={tempMin} />
                <label label={tempMax} />
              </box>
            </box>
          )}
        </For>
      </box>
    </box>
  );
}

async function fetchData(): Promise<WeatherData | null> {
  const url = `https://api.open-meteo.com/v1/forecast?latitude=${config.weather.latitude}&longitude=${config.weather.longitude}&daily=temperature_2m_max,temperature_2m_min,cloud_cover_mean,weather_code&current=temperature_2m,is_day,weather_code&timezone=auto&wind_speed_unit=mph&temperature_unit=fahrenheit&precipitation_unit=inch&timeformat=unixtime`;

  try {
    const res = await fetch(url);
    return await res.json();
  } catch (err) {
    printerr(err);
    return null;
  }
}

function weatherCodeToIcon(code: number, isDay: boolean): string {
  switch (code) {
    case 0: return isDay ? 'weather-clear-symbolic' : 'weather-clear-night-symbolic';
    case 1:
    case 2: return isDay ? 'weather-few-clouds-symbolic' : 'weather-few-clouds-night-symbolic';
    case 3: return 'weather-overcast-symbolic';
    case 45:
    case 48: return 'weather-fog-symbolic';
    case 51:
    case 53:
    case 55:
    case 56:
    case 57:
    case 61:
    case 63:
    case 65:
    case 66:
    case 67:
    case 80:
    case 81:
    case 82: return 'weather-showers-symbolic';
    case 71:
    case 73:
    case 75:
    case 77:
    case 85:
    case 86: return 'weather-snow-symbolic';
    case 95:
    case 96:
    case 99: return 'weather-storm-symbolic';
    default: return 'dialog-question-symbolic';
  }
}

function weatherCodeToDesc(code: number): string {
  switch (code) {
    case 0: return 'Clear';
    case 1: return 'Mainly Clear';
    case 2: return 'Partly Cloudy';
    case 3: return 'Overcast';
    case 45: return 'Fog';
    case 48: return 'Depositing Rime Fog';
    case 51: return 'Light Drizzle';
    case 53: return 'Moderate Drizzle';
    case 55: return 'Dense Drizzle';
    case 56: return 'Light Freezing Drizzle';
    case 57: return 'Dense Freezing Drizzle';
    case 61: return 'Slight Rain';
    case 63: return 'Moderate Rain';
    case 65: return 'Heavy Rain';
    case 66: return 'Light Freezing Rain';
    case 67: return 'Heavy Freezing Rain';
    case 71: return 'Slight Snow Fall';
    case 73: return 'Moderate Snow Fall';
    case 75: return 'Heavy Snow Fall';
    case 77: return 'Snow Grains';
    case 80: return 'Slight Rain Showers';
    case 81: return 'Moderate Rain Showers';
    case 82: return 'Violent Rain Showers';
    case 85: return 'Slight Snow Showers';
    case 86: return 'Heavy Snow Showers';
    case 95:
    case 96:
    case 99: return 'Thunderstorm';
    default: return `Unkown (${code})`;
  }
}

