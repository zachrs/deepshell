import { Accessor, createBinding, createComputed } from "ags";
import { Gdk, Gtk } from "ags/gtk4";
import Mpris from "gi://AstalMpris";
import GObject from "gnim/gobject";
import MediaPlayer from "./MediaPlayer";

export default function Media() {
  const spotify = Mpris.Player.new('spotify');

  const available = createBinding(spotify, 'available');

  const entry = createBinding(spotify, 'entry');
  const title = createBindingOr(spotify, 'title', available, 'Track');
  const artist = createBindingOr(spotify, 'artist', available, 'Artist');
  const album = createBindingOr(spotify, 'album', available, 'Album');
  const coverArt = createBindingOr(spotify, 'coverArt', available, '');
  const length = createBindingOr(spotify, 'length', available, 0);
  const position = createBindingOr(spotify, 'position', available, -1);

  const playbackStatus = createBindingOr(spotify, 'playbackStatus', available, Mpris.PlaybackStatus.STOPPED);
  const shuffleStatus = createBindingOr(spotify, 'shuffleStatus', available, Mpris.Shuffle.UNSUPPORTED);
  const loopStatus = createBindingOr(spotify, 'loopStatus', available, Mpris.Loop.UNSUPPORTED);

  const icon = createComputed(() => {
    if (playbackStatus() === Mpris.PlaybackStatus.PLAYING) {
      const iconEntry = entry();
      const display = Gdk.Display.get_default();
      if (iconEntry && display && Gtk.IconTheme.get_for_display(display).has_icon(iconEntry)) {
        return iconEntry;
      } else {
        return 'folder-music-symbolic';
      }
    } else {
      return 'media-playback-start-symbolic';
    }
  });
  const label = createComputed(() => `${trimToEllipsis(title(), 15)} – ${artist()}`);
  const tooltipText = createComputed(() => `${title()} – ${artist()}`);
  const progress = createComputed(() => {
    if (position() === -1) return 0;
    return position() / length();
  });

  function seek(position: number): boolean {
    if (!available() || !spotify.canSeek) return false;
    spotify.position = position;
    return true;
  }

  return (
    <menubutton cssClasses={['media']} tooltipText={tooltipText}>
      <box spacing={10}>
        <image iconName={icon} />
        <box orientation={Gtk.Orientation.VERTICAL}>
          <label label={label} />
          <Gtk.ProgressBar fraction={progress} />
        </box>
      </box>

      <popover hasArrow={false}>
        <MediaPlayer
          title={title}
          artists={artist}
          album={album}
          coverArt={coverArt}
          length={length}
          position={position}

          playbackStatus={playbackStatus}
          shuffleStatus={shuffleStatus}
          loopStatus={loopStatus}

          playPause={() => available() && spotify.play_pause()}
          prev={() => available() && spotify.previous()}
          next={() => available() && spotify.next()}
          shuffleToggle={() => available() && spotify.shuffle()}
          loopCycle={() => available() && spotify.loop()}
          seek={seek}
        />
      </popover>
    </menubutton>
  );
}

function createBindingOr<T extends GObject.Object, P extends keyof T>(object: T, property: Exclude<Extract<P, string>, '$signals'>, available: Accessor<boolean>, def: T[P]): Accessor<T[P]> {
  const binding = createBinding(object, property);

  return createComputed(() => available() ? binding() : def);
}

function trimToEllipsis(string: string, length: number): string {
  if (string.length <= length) return string;

  return string.slice(0, length) + '…';
}

