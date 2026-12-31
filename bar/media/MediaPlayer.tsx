import { Accessor } from "ags";
import { Gtk } from "ags/gtk4";
import Mpris from 'gi://AstalMpris';
import Visualizer from "./Visualizer";
import Adw from "gi://Adw";

type PopoverProps = {
  title: string | Accessor<string>,
  artists: string | Accessor<string>,
  album: string | Accessor<string>,
  coverArt: string | Accessor<string>,
  length: Accessor<number>,
  position: Accessor<number>,

  playbackStatus: Accessor<Mpris.PlaybackStatus>,
  shuffleStatus: Accessor<Mpris.Shuffle>,
  loopStatus: Accessor<Mpris.Loop>,

  playPause: () => void,
  prev: () => void,
  next: () => void,
  shuffleToggle: () => void,
  loopCycle: () => void,
  seek: (position: number) => boolean,
}

export default function MediaPlayer({
  title,
  artists,
  album,
  coverArt,
  length,
  position,

  playbackStatus,
  shuffleStatus,
  loopStatus,

  playPause,
  prev,
  next,
  shuffleToggle,
  loopCycle,
  seek,
}: PopoverProps) {
  const playPauseIcon = playbackStatus(status => {
    if (status === Mpris.PlaybackStatus.PLAYING) return 'media-playback-pause-symbolic';
    else return 'media-playback-start-symbolic';
  });
  const shuffleIcon = shuffleStatus(status => {
    if (status === Mpris.Shuffle.ON) return 'media-playlist-shuffle-symbolic';
    else if (status === Mpris.Shuffle.OFF) return 'media-playlist-consecutive-symbolic';
    else return '';
  });
  const shuffleTooltipText = shuffleStatus(status => {
    if (status === Mpris.Shuffle.ON) return 'Shuffle On';
    else if (status === Mpris.Shuffle.OFF) return 'Shuffle Off';
    else return '';
  });
  const loopIcon = loopStatus(status => {
    if (status === Mpris.Loop.PLAYLIST) return 'media-playlist-repeat-symbolic';
    else if (status === Mpris.Loop.TRACK) return 'media-playlist-repeat-song-symbolic';
    else if (status === Mpris.Loop.NONE) return 'media-playlist-repeat-symbolic';
    else return '';
  });
  const loopTooltipText = loopStatus(status => {
    if (status === Mpris.Loop.PLAYLIST) return 'Looping Playlist';
    else if (status === Mpris.Loop.TRACK) return 'Looping Track';
    else if (status === Mpris.Loop.NONE) return 'Loop Off';
    else return '';
  });
  const loopClasses = loopStatus(status => {
    if (status === Mpris.Loop.NONE) return ['disabled'];
    return [];
  });

  return (
    <box cssClasses={['media-player']} orientation={Gtk.Orientation.VERTICAL} spacing={15}>
      <box cssClasses={['cover-art']} halign={Gtk.Align.CENTER}>
        <image file={coverArt} overflow={Gtk.Overflow.HIDDEN} />
      </box>
      <Adw.Clamp orientation={Gtk.Orientation.HORIZONTAL} maximumSize={350}>
        <box orientation={Gtk.Orientation.VERTICAL} spacing={5}>
          <label label={title} cssClasses={['title']} wrap justify={Gtk.Justification.CENTER} />
          <label label={artists} cssClasses={['artists']} />
          <label label={album} cssClasses={['album']} wrap justify={Gtk.Justification.CENTER} />
        </box>
      </Adw.Clamp>
      <box cssClasses={['duration']} orientation={Gtk.Orientation.VERTICAL} spacing={5} hexpand>
        <slider min={0} max={length} value={position} onChangeValue={(_, __, position) => seek(position)} />
        <box hexpand>
          <label label={position(formatDuration)} halign={Gtk.Align.START} hexpand />
          <label label={length(formatDuration)} halign={Gtk.Align.END} hexpand />
        </box>
      </box>
      <box cssClasses={['controls']} spacing={5} hexpand halign={Gtk.Align.CENTER}>
        <button iconName={shuffleIcon} tooltipText={shuffleTooltipText} onClicked={shuffleToggle} visible={shuffleStatus(status => status !== Mpris.Shuffle.UNSUPPORTED)} />
        <button iconName='media-skip-backward-symbolic' tooltipText='Previous' onClicked={prev} />
        <button iconName={playPauseIcon} tooltipText={playbackStatus(status => status === Mpris.PlaybackStatus.PLAYING ? 'Pause' : 'Play')} onClicked={playPause} />
        <button iconName='media-skip-forward-symbolic' tooltipText='Skip' onClicked={next} />
        <button cssClasses={loopClasses} iconName={loopIcon} tooltipText={loopTooltipText} onClicked={loopCycle} visible={loopStatus(status => status !== Mpris.Loop.UNSUPPORTED)} />
      </box>
      <Visualizer />
    </box>
  );
}

function formatDuration(dur: number): string {
  dur = Math.round(dur);
  const mins = Math.floor(dur / 60);
  const secs = dur % 60;

  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

