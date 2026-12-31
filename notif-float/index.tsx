import { Astal, Gdk, Gtk } from "ags/gtk4";
import { idle } from "ags/time";
import Notifd from "gi://AstalNotifd";
import { createState, For } from "gnim";
import Notification from "../notification";
import Adw from "gi://Adw";

export default function NotificationFloat(gdkmonitor: Gdk.Monitor) {
  const { TOP, RIGHT } = Astal.WindowAnchor;

  const notifd = Notifd.get_default();
  const [activeNotifs, setActiveNotifs] = createState<Notifd.Notification[]>([]);
  const revealers = new Map<number, Gtk.Revealer>();

  const remove = (id: number) => {
    revealers.delete(id);
    setActiveNotifs(prev => prev.filter(notification => notification.id !== id));
  };
  const hide = (id: number) => {
    const revealer = revealers.get(id);
    if (revealer) revealer.revealChild = false;
    else remove(id);
  };

  notifd.connect('notified', (_, id) => {
    if (notifd.dontDisturb) return;
    revealers.delete(id);
    setActiveNotifs(prev => [
      ...prev.filter(notification => notification.id !== id),
      notifd.get_notification(id)!,
    ]);

    setTimeout(() => hide(id), 5000);
  });
  notifd.connect('resolved', (_, id) => hide(id));

  return (
    <window
      layer={Astal.Layer.OVERLAY}
      visible={activeNotifs(notifs => notifs.length > 0)}
      name='notif-float'
      class='NotificationFloat'
      namespace='notif-float'
      gdkmonitor={gdkmonitor}
      exclusivity={Astal.Exclusivity.NORMAL}
      anchor={TOP | RIGHT}
      keymode={Astal.Keymode.NONE}

      defaultHeight={1}
    >
      <box orientation={Gtk.Orientation.VERTICAL} vexpand widthRequest={350}>
        <For each={activeNotifs}>
        {notification => (
          <revealer
            halign={Gtk.Align.END}
            transitionType={Gtk.RevealerTransitionType.SLIDE_LEFT}
            transitionDuration={350}
            onMap={self => {
              if (revealers.has(notification.id)) return;
              revealers.set(notification.id, self);
              self.revealChild = true;
            }}
            onNotifyChildRevealed={self => {
              if (self.revealChild || self.childRevealed) return;
              idle(() => {
                if (revealers.get(notification.id) === self) remove(notification.id);
              });
            }}
          >
            <Adw.Clamp orientation={Gtk.Orientation.HORIZONTAL} widthRequest={350} maximumSize={350} marginStart={10} marginEnd={10} marginTop={10} marginBottom={10}>
              <Notification notification={notification} />
            </Adw.Clamp>
          </revealer>
        )}
        </For>
      </box>
    </window>
  );
}

