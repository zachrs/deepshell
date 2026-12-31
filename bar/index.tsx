import app from 'ags/gtk4/app'
import { Astal, Gdk, Gtk } from 'ags/gtk4'
import Workspaces from './Workspaces';
import Clock from './clock';
import ControlCenter from './controlcenter';
import Tray from './Tray';
import Media from './media';

export default function Bar(gdkmonitor: Gdk.Monitor) {
  const { TOP, LEFT, RIGHT } = Astal.WindowAnchor;

  return (
    <window
      visible
      name='bar'
      class='Bar'
      namespace='statusbar'
      gdkmonitor={gdkmonitor}
      exclusivity={Astal.Exclusivity.EXCLUSIVE}
      anchor={TOP | LEFT | RIGHT}
      application={app}
    >
      <centerbox cssName='centerbox'>
        <box $type='start' spacing={10}>
          <Workspaces />
        </box>
        <box $type='center' spacing={10}>
          <Clock />
          <Gtk.Separator orientation={Gtk.Orientation.VERTICAL} />
          <Media />
        </box>
        <box $type='end' spacing={10}>
          <Tray />
          <Gtk.Separator orientation={Gtk.Orientation.VERTICAL} />
          <ControlCenter />
        </box>
      </centerbox>
    </window>
  )
}

