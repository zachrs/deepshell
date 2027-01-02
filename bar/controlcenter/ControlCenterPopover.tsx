import { Accessor, createBinding, createComputed, createState, For, jsx } from 'ags';
import Bluetooth from 'gi://AstalBluetooth'
import Network from 'gi://AstalNetwork'
import { Gtk } from 'ags/gtk4';
import { exec, execAsync } from 'ags/process';
import Gio from 'gi://Gio';
import Wp from 'gi://AstalWp';
import Notifd from 'gi://AstalNotifd';
import Pango from 'gi://Pango';
import Notification from '../../notification';
import app from 'ags/gtk4/app';
import Adw from 'gi://Adw';
import NM from 'gi://NM';
import GLib from 'gi://GLib';
import { config } from '../../app';

type TileProps = {
  title: string | Accessor<string>,
  description?: string | Accessor<string>,
  icon: string | Accessor<string>,
  enabled: boolean | Accessor<boolean>,
  expand?: string,
  stack?: Gtk.Stack,

  enable(): void,
  disable(): void,
}

export function ControlCenterPopover() {
  const stack = jsx(Gtk.Stack, { cssClasses: ['control-center-popover'] });
  stack.transitionType = Gtk.StackTransitionType.SLIDE_LEFT_RIGHT;

  stack.add_named(<Home stack={stack} /> as Gtk.Widget, 'home');
  stack.add_named(<BluetoothExpand stack={stack} /> as Gtk.Widget, 'expand-bluetooth');
  stack.visibleChildName = 'home';

  return (
    <Adw.Clamp orientation={Gtk.Orientation.HORIZONTAL} widthRequest={450} maximumSize={450}>
      {stack}
    </Adw.Clamp>
  );
}

function Home({ stack }: { stack: Gtk.Stack }) {
  const name = exec('whoami');
  const motd = config.motdExec ? exec(config.motdExec) : null;

  const grid = jsx(Gtk.Grid, { columnHomogeneous: true, rowHomogeneous: true, columnSpacing: 10, rowSpacing: 10 });
  grid.attach(<NetworkTile /> as Gtk.Widget, 0, 0, 1, 1);
  grid.attach(<BluetoothTile stack={stack!} /> as Gtk.Widget, 1, 0, 1, 1);
  grid.attach(<BlueLightTile /> as Gtk.Widget, 0, 1, 1, 1);
  grid.attach(<DnDTile /> as Gtk.Widget, 1, 1, 1, 1);

  return (
    <box $type='named' name='home' orientation={Gtk.Orientation.VERTICAL} spacing={10} cssClasses={['home']}>
      <box>
        <image iconName='avatar-default-symbolic' cssClasses={['avatar']} />
        <label label={name} halign={Gtk.Align.START} hexpand />
        <PowerMenu />
      </box>
      {grid}
      <VolumeSlider />
      <MicrophoneSlider />
      <label cssClasses={['notification-header']} label='Notifications' />
      <NotificationCenter />
      {motd && <label label={motd} xalign={0} maxWidthChars={1} wrapMode={Pango.WrapMode.WORD_CHAR} wrap cssClasses={['motd']} />}
    </box>
  );
}

function BluetoothExpand({ stack }: { stack: Gtk.Stack }) {
  const bluetooth = Bluetooth.get_default();
  const discovering = nullable(createBinding(bluetooth, 'adapter', 'discovering'), false);
  const devices = createBinding(bluetooth, 'devices');

  return (
    <box orientation={Gtk.Orientation.VERTICAL} spacing={20} cssClasses={['bluetooth']}>
      <box orientation={Gtk.Orientation.HORIZONTAL} spacing={10}>
        <button iconName='go-previous-symbolic' onClicked={() => stack.visibleChildName = 'home'} />
        <label label='Bluetooth' xalign={0} hexpand cssClasses={['title']} />
        <switch active={discovering} onNotifyActive={({ active }) => {
          if (active) bluetooth.adapter?.start_discovery();
          else bluetooth.adapter?.stop_discovery();
        }} />
      </box>
      <scrolledwindow vexpand>
        <box orientation={Gtk.Orientation.VERTICAL} spacing={10}>
          <For each={devices}>
            {device => {
              const connected = createBinding(device, 'connected');
              const connecting = createBinding(device, 'connecting');
              const paired = createBinding(device, 'paired');
              const statusIcon = createComputed(() => {
                if (connected()) return 'bluetooth-active-symbolic';
                if (connecting()) return 'bluetooth-acquiring-symbolic';
                if (paired()) return 'bluetooth-disabled-symbolic';
                return 'bluetooth-disconnected-symbolic';
              });
              const statusTooltip = createComputed(() => {
                if (connected()) return 'connected';
                if (connecting()) return 'connecting';
                if (paired()) return 'paired';
                return 'unknown device';
              });

              return (
                <button onClicked={() => {}}>
                  <box spacing={10}>
                    { device.icon && <image iconName={device.icon} /> }
                    <label label={device.alias} xalign={0} hexpand />
                    <image iconName={statusIcon} tooltipText={statusTooltip} />
                  </box>
                </button>
              );
            }}
          </For>
        </box>
      </scrolledwindow>
    </box>
  );
}

function PowerMenu() {
  const menuModel = new Gio.Menu();

  const powerSection = new Gio.Menu();
  powerSection.append('Suspend', 'powermenu.suspend');
  powerSection.append('Hibernate', 'powermenu.hibernate');
  powerSection.append('Shutdown', 'powermenu.shutdown');
  powerSection.append('Reboot', 'powermenu.reboot');

  const lockSession = new Gio.Menu();
  lockSession.append('Lock', 'powermenu.lock');

  menuModel.append_section(null, powerSection);
  menuModel.append_section(null, lockSession);

  const actionGroup = new Gio.SimpleActionGroup();
  const suspendAction = new Gio.SimpleAction({ name: 'suspend' });
  suspendAction.connect('activate', () => exec('systemctl suspend'));
  const hibernateAction = new Gio.SimpleAction({ name: 'hibernate' });
  hibernateAction.connect('activate', () => exec('systemctl hibernate'));
  const shutdownAction = new Gio.SimpleAction({ name: 'shutdown' });
  shutdownAction.connect('activate', () => exec('systemctl poweroff'));
  const rebootAction = new Gio.SimpleAction({ name: 'reboot' });
  rebootAction.connect('activate', () => exec('systemctl reboot'));
  const lockAction = new Gio.SimpleAction({ name: 'lock' });
  lockAction.connect('activate', () => execAsync(['loginctl', 'lock-session']));
  actionGroup.add_action(suspendAction);
  actionGroup.add_action(hibernateAction);
  actionGroup.add_action(shutdownAction);
  actionGroup.add_action(rebootAction);
  actionGroup.add_action(lockAction);

  return (
    <menubutton cssClasses={['power-button']} $={self => self.insert_action_group('powermenu', actionGroup)}>
      <image iconName='system-shutdown-symbolic' />
      <Gtk.PopoverMenu menuModel={menuModel} hasArrow={false} />
    </menubutton>
  );
}

function BluetoothTile({ stack }: { stack: Gtk.Stack }) {
  const bluetooth = Bluetooth.get_default();
  const adapter = createBinding(bluetooth, 'adapter');
  const powered = createBinding(bluetooth, 'isPowered');
  const connected = createBinding(bluetooth, 'isConnected');
  const devices = createBinding(bluetooth, 'devices');
  const description = createComputed(() => {
    if (adapter()) {
      return devices().find(device => device.connected)?.alias ?? 'None Connected';
    } else {
      return 'No adapter found';
    }
  });
  const icon = createComputed(() => {
    if (powered()) {
      if (connected()) return 'bluetooth-active-symbolic';
      return 'bluetooth-symbolic';
    }
    return 'bluetooth-disabled-symbolic';
  });

  return <Tile
    title='Bluetooth'
    description={description}
    icon={icon}
    enabled={powered}
    expand={'expand-bluetooth'}
    stack={stack}
    enable={() => {
      if (bluetooth.adapter) bluetooth.adapter.powered = true;
    }}
    disable={() => {
      if (bluetooth.adapter) bluetooth.adapter.powered = false;
    }}
  />
}

function NetworkTile() {
  const network = Network.get_default();
  const primary = createBinding(network, 'primary');
  const wifiSsid = createBinding(network, 'wifi', 'ssid');
  const wiredInterface = createBinding(network, 'wired', 'device', 'interface');
  const wifiIcon = createBinding(network, 'wifi', 'iconName');
  const wiredIcon = createBinding(network, 'wired', 'iconName');

  const description = createComputed(() => {
    switch (primary()) {
      case Network.Primary.WIFI: return wifiSsid() ?? 'Wi-Fi';
      case Network.Primary.WIRED: return `Ethernet (${wiredInterface() ?? 'unknown'})`;
      default: return 'Disconnected';
    }
  });
  const icon = createComputed(() => {
    switch (primary()) {
      case Network.Primary.WIFI: return wifiIcon() ?? 'dialog-question-symbolic';
      case Network.Primary.WIRED: return wiredIcon() ?? 'dialog-question-symbolic';
      default: return 'network-no-route-symbolic';
    }
  });
  const enabled = createBinding(network.client, 'networkingEnabled');

  const setEnabled = (enabled: boolean) => {
    network.client.dbus_call(NM.DBUS_PATH, NM.DBUS_INTERFACE, 'Enable', GLib.Variant.new_tuple([new GLib.Variant('b', enabled)]), null, 1000, null, null)
  };

  return <Tile
    title='Internet'
    description={description}
    icon={icon}
    enabled={enabled}
    enable={() => setEnabled(true)}
    disable={() => setEnabled(false)}
  />;
}

function BlueLightTile() {
  const [enabled, setEnabled] = createState(true);
  const [active, setActive] = createState(false);
  const description = active(active => active ? 'Active' : 'Inactive');

  app.connect('request', (_, [cmd, arg, state], response) => {
    if (cmd === 'bluelight') {
      if (arg === 'state') {
        if (!state) return response(`${active()}`);
        if (state === 'active') {
          setActive(true);
          response('set bluelight to active');
        } else if (state === 'inactive') {
          setActive(false);
          response('set bluelight to inactive');
        } else {
          response('unknown bluelight state');
        }
      }
    }
  });

  return <Tile
    title='Blue Light Filter'
    description={description}
    icon='weather-clear-night-symbolic'
    enabled={enabled}
    enable={() => {
      exec(['hyprctl', 'hyprsunset', 'reset']);
      setEnabled(true);
    }}
    disable={() => {
      exec(['hyprctl', 'hyprsunset', 'identity']);
      setEnabled(false);
    }}
  />
}

function DnDTile() {
  const notifd = Notifd.get_default();
  const dontDisturb = createBinding(notifd, 'dontDisturb');

  return <Tile title='Do Not Disturb' icon='notifications-disabled-symbolic' enabled={dontDisturb} enable={() => notifd.dontDisturb = true} disable={() => notifd.dontDisturb = false} />
}

function VolumeSlider() {
  const wp = Wp.get_default();
  return <EndpointSlider endpoint={wp.defaultSpeaker} streams={nullable(createBinding(wp.audio, 'streams'), [])} />;
}

function MicrophoneSlider() {
  const wp = Wp.get_default();
  return <EndpointSlider endpoint={wp.defaultMicrophone} streams={nullable(createBinding(wp.audio, 'recorders'), [])} />;
}

function EndpointSlider({ endpoint, streams }: { endpoint: Wp.Endpoint, streams: Accessor<Wp.Stream[]> }) {
  const icon = createBinding(endpoint, 'volumeIcon');
  const value = createBinding(endpoint, 'volume');

  const [mixerShown, setMixerShown] = createState(false);
  const dropdownClasses = mixerShown(shown => shown ? ['dropdownButton', 'shown'] : ['dropdownButton']);
  return (
    <box orientation={Gtk.Orientation.VERTICAL}>
      <box orientation={Gtk.Orientation.HORIZONTAL}>
        <button iconName={icon} onClicked={() => endpoint.mute = !endpoint.mute} />
        <slider min={0} max={1} value={value} hexpand onChangeValue={(_, __, value) => {
          endpoint.volume = value;
          return true;
        }} />
        <button iconName='go-next-symbolic' cssClasses={dropdownClasses} onClicked={() => setMixerShown(shown => !shown)} />
      </box>
      <StreamMixer streams={streams} visible={mixerShown} />
    </box>
  );
}

function StreamMixer({ streams, visible }: { streams: Accessor<Wp.Stream[]>, visible: Accessor<boolean> }) {
  return (
    <Gtk.Revealer revealChild={visible} transitionType={Gtk.RevealerTransitionType.SLIDE_DOWN} hexpand>
      <box orientation={Gtk.Orientation.VERTICAL} spacing={15} cssClasses={['volumeMixer']}>
        <For each={streams}>
          {stream => <Stream stream={stream} />}
        </For>
      </box>
    </Gtk.Revealer>
  );
}

function Stream({ stream }: { stream: Wp.Stream }) {
  const icon = createBinding(stream, 'icon');
  const description = nullable(createBinding(stream, 'description'), '');
  const name = nullable(createBinding(stream, 'name'), '');
  const volumeIcon = createBinding(stream, 'volumeIcon');
  const volume = createBinding(stream, 'volume');

  return (
    <box orientation={Gtk.Orientation.VERTICAL} spacing={5}>
      <box orientation={Gtk.Orientation.HORIZONTAL} spacing={10}>
        <image iconName={icon} />
        <label label={description} />
        <label label={name} ellipsize={Pango.EllipsizeMode.END} maxWidthChars={1} hexpand xalign={0} tooltipText={name} cssClasses={['nameLabel']} />
      </box>
      <box orientation={Gtk.Orientation.HORIZONTAL}>
        <button iconName={volumeIcon} onClicked={() => stream.mute = !stream.mute} />
        <slider value={volume} hexpand onChangeValue={(_, __, value) => {
          stream.volume = value;
          return true;
        }} />
      </box>
    </box>
  );
}

function NotificationCenter() {
  const notifd = Notifd.get_default();
  const allNotifs = createBinding(notifd, 'notifications');
  const notifications = allNotifs(notifs => {
    return notifs.sort((a, b) => b.time - a.time);
  });
  const noNotifications = notifications(notifications => notifications.length === 0);

  return (
    <Gtk.ScrolledWindow hscrollbarPolicy={Gtk.PolicyType.NEVER} minContentHeight={400}>
      <box cssClasses={['notification-center']} spacing={10} orientation={Gtk.Orientation.VERTICAL}>
        <For each={notifications}>
          {notification => <Notification notification={notification} />}
        </For>
        <label label='No Notifications' valign={Gtk.Align.CENTER} vexpand visible={noNotifications} />
      </box>
    </Gtk.ScrolledWindow>
  );
}

function Tile({ title, description, icon, enabled, expand, stack, enable, disable }: TileProps) {
  const cssClasses = enabled instanceof Accessor ? enabled(enabled => enabled ? ['tile', 'enabled'] : ['tile']) : enabled ? ['tile', 'enabled'] : ['tile'];

  function toggle() {
    if (enabled instanceof Accessor ? enabled() : enabled) {
      disable();
    } else {
      enable();
    }
  }

  return (
    <box cssClasses={cssClasses}>
      <button onClicked={toggle} hexpand cssClasses={['toggle']}>
        <box spacing={10}>
          <image iconName={icon} />
          <box orientation={Gtk.Orientation.VERTICAL}>
            <label cssClasses={['title']} label={title} halign={Gtk.Align.START} valign={Gtk.Align.CENTER} vexpand />
            { description && <label cssClasses={['description']} label={description} halign={Gtk.Align.START} ellipsize={Pango.EllipsizeMode.END} /> }
          </box>
        </box>
      </button>
      { expand && <button iconName='go-next-symbolic' widthRequest={40} cssClasses={['expand']} onClicked={() => expand && stack?.set_visible_child_name(expand)} /> }
    </box>
  )
}

function nullable<T>(acc: Accessor<T | null>, def: T): Accessor<T> {
  return acc(acc => acc ?? def);
}

