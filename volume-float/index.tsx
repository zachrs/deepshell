import { Astal, Gdk, Gtk } from "ags/gtk4";
import app from "ags/gtk4/app";
import { timeout, Timer } from "ags/time";
import Wp from "gi://AstalWp";
import { createBinding, createState } from "gnim";

export default function VolumeFloat(gdkmonitor: Gdk.Monitor) {
  const { BOTTOM } = Astal.WindowAnchor;

  const [visible, setVisible] = createState(false);

  const wp = Wp.get_default();
  const volume = createBinding(wp.defaultSpeaker, 'volume');
  const icon = createBinding(wp.defaultSpeaker, 'volumeIcon');
  const volumeLabel = volume(volume => `${Math.round(volume * 100)}%`);

  // two connections cause 2 immediate shows
  let firstNotify = 2;
  let disappearTimer: Timer | null = null;

  const show = () => {
    if (firstNotify > 0) {
      firstNotify--;
      return;
    }
    setVisible(true);
    if (disappearTimer) disappearTimer.cancel();
    disappearTimer = timeout(2000, () => {
      setVisible(false);
      disappearTimer = null;
    });
  };

  wp.defaultSpeaker.connect('notify::volume', show);
  wp.defaultSpeaker.connect('notify::mute', show);

  return (
    <window
      layer={Astal.Layer.OVERLAY}
      visible={visible}
      name='volume-float'
      class='VolumeFloat'
      namespace='volume-float'
      gdkmonitor={gdkmonitor}
      exclusivity={Astal.Exclusivity.IGNORE}
      anchor={BOTTOM}
      keymode={Astal.Keymode.NONE}
      application={app}

      marginBottom={30}
    >
      <box $type='center' cssClasses={['pill']}>
        <image iconName={icon} />
        <centerbox orientation={Gtk.Orientation.VERTICAL} hexpand>
          <Gtk.ProgressBar $type='center' hexpand fraction={volume} />
        </centerbox>
        <label justify={Gtk.Justification.RIGHT} label={volumeLabel} />
      </box>
    </window>
  )
}
