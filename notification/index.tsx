import { Gtk } from 'ags/gtk4';
import Notifd from 'gi://AstalNotifd';
import GLib from 'gi://GLib?version=2.0';
import Pango from 'gi://Pango';

type NotificationProps = {
  notification: Notifd.Notification,
}

export default function Notification({ notification }: NotificationProps) {
  let urgency = '';
  if (notification.urgency === Notifd.Urgency.LOW) {
    urgency = 'low';
  } else if (notification.urgency === Notifd.Urgency.NORMAL) {
    urgency = 'normal';
  } else if (notification.urgency === Notifd.Urgency.CRITICAL) {
    urgency = 'critical';
  }
  const actions = notification.actions;

  const time = GLib.DateTime.new_from_unix_local(notification.time).format('%-I:%M %p')!;

  return (
    <box cssClasses={['notification', urgency]} orientation={Gtk.Orientation.VERTICAL} spacing={10}>
      <box cssClasses={['content']} orientation={Gtk.Orientation.VERTICAL} spacing={3}>
        <box cssClasses={['top-bar']} spacing={2}>
          <image iconName='info-outline-symbolic' cssClasses={['icon']} />
          <label label={notification.appName} halign={Gtk.Align.START} valign={Gtk.Align.END} hexpand ellipsize={Pango.EllipsizeMode.END} />
          <label label={time} valign={Gtk.Align.END} />
          <button iconName='window-close-symbolic' cssClasses={['dismiss']} onClicked={() => notification.dismiss()} />
        </box>
        <box orientation={Gtk.Orientation.VERTICAL} hexpand>
          <label cssClasses={['summary']} label={notification.summary} halign={Gtk.Align.START} wrap />
          { notification.body && <label useMarkup label={notification.body} halign={Gtk.Align.START} wrap /> }
        </box>
      </box>
      <box orientation={Gtk.Orientation.HORIZONTAL} spacing={2}>
        { actions.map(action => {
          if (notification.actionIcons) return <button iconName={action.label} hexpand onClicked={() => notification.invoke(action.id)} cssClasses={['action']} />
          else return <button label={action.label} hexpand onClicked={() => notification.invoke(action.id)} cssClasses={['action']} />
        }) }
      </box>
    </box>
  );
}

