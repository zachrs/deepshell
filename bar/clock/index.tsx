import { Gtk } from 'ags/gtk4';
import { createPoll } from 'ags/time';
import GLib from 'gi://GLib';
import WeatherInfo from './WeatherInfo';

export default function Clock() {
  const dateTime = createPoll(GLib.DateTime.new_now_local(), 10000, () => GLib.DateTime.new_now_local());

  return (
    <menubutton>
      <label label={dateTime(dateTime => dateTime.format('%a %b %-d, %-I:%M %p')!)} />
      <popover hasArrow={false}>
        <box spacing={5}>
          <Gtk.Calendar />
          <WeatherInfo />
        </box>
      </popover>
    </menubutton>
  );
}

