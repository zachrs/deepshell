import { Accessor, createBinding, For } from 'ags';
import { Gtk } from 'ags/gtk4';
import Tray from 'gi://AstalTray';

type TrayItemProps = {
  item: Tray.TrayItem,
}

export default function TrayWidget() {
  const tray = Tray.get_default();
  const items = createBinding(tray, 'items');

  return (
    <box cssClasses={['tray']}>
      <For each={items}>
        {(item, _) => <TrayItem item={item} />}
      </For>
    </box>
  );
}

function TrayItem({ item }: TrayItemProps) {
  const icon = createBinding(item, 'gicon');

  return (
    <menubutton tooltipText={item.tooltipText || item.title} $={self => self.insert_action_group('dbusmenu', item.actionGroup)}>
      <image gicon={icon} />
      <Gtk.PopoverMenu menuModel={item.menuModel} />
    </menubutton>
  );
}

