import { Accessor, createBinding, createComputed } from 'ags';
import Wp from 'gi://AstalWp';
import Network from 'gi://AstalNetwork';
import Bluetooth from 'gi://AstalBluetooth';
import Notifd from 'gi://AstalNotifd';
import { Gtk } from 'ags/gtk4';
import { ControlCenterPopover } from './ControlCenterPopover';

type ModuleProps = {
  label?: string | Accessor<string>,
  tooltipText?: string | Accessor<string>,
  icon?: string | Accessor<string>,
  children?: JSX.Element | Array<JSX.Element>,
}

export default function ControlCenter() {
  return (
    <menubutton cssClasses={['control-center']}>
      <box spacing={10}>
        <Volume />
        <Microphone />
        <BluetoothModule />
        <NetworkModule />
        <Notifications />
      </box>
      <popover hasArrow={false}>
        <ControlCenterPopover />
      </popover>
    </menubutton>
  );
}

function Volume() {
  const wp = Wp.get_default();
  const volume = createBinding(wp.defaultSpeaker, 'volume');
  const device = createBinding(wp.defaultSpeaker, 'device');
  const label = volume(level => `${Math.round(level * 100)}%`);
  const tooltipText = device(device => device?.description ?? '');
  const icon = createBinding(wp.defaultSpeaker, 'volumeIcon');

  return (
    <Module label={label} tooltipText={tooltipText} icon={icon}>
      <Gtk.EventControllerScroll flags={Gtk.EventControllerScrollFlags.VERTICAL} onScroll={(_, __, dy) => {
        wp.defaultSpeaker.volume -= dy / 100;
        return true;
      }} />
    </Module>
  );
}

function Microphone() {
  const wp = Wp.get_default();
  const volume = createBinding(wp.defaultMicrophone, 'volume');
  const device = createBinding(wp.defaultMicrophone, 'device');
  const label = volume(level => `${Math.round(level * 100)}%`);
  const tooltipText = device(device => device?.description ?? '');
  const icon = createBinding(wp.defaultMicrophone, 'volumeIcon');

  return (
    <Module label={label} tooltipText={tooltipText} icon={icon}>
      <Gtk.EventControllerScroll flags={Gtk.EventControllerScrollFlags.VERTICAL} onScroll={(_, __, dy) => {
        wp.defaultMicrophone.volume -= dy / 100;
        return true;
      }} />
    </Module>
  );
}

function BluetoothModule() {
  const bluetooth = Bluetooth.get_default();
  const powered = createBinding(bluetooth, 'isPowered');
  const connected = createBinding(bluetooth, 'isConnected');
  const devices = createBinding(bluetooth, 'devices');
  const tooltipText = devices(devices => `${devices.filter(device => device.connected).length} connected`);
  const icon = createComputed(() => {
    if (powered()) {
      if (connected()) return 'bluetooth-active-symbolic';
      return 'bluetooth-symbolic';
    }
    return 'bluetooth-disabled-symbolic';
  });

  return <Module tooltipText={tooltipText} icon={icon} />
}

function NetworkModule() {
  const network = Network.get_default();
  const primary = createBinding(network, 'primary');
  const wifiSsid = createBinding(network, 'wifi', 'ssid');
  const wiredInterface = createBinding(network, 'wired', 'device', 'interface');
  const wifiIcon = createBinding(network, 'wifi', 'iconName');
  const wiredIcon = createBinding(network, 'wired', 'iconName');

  const tooltipText = createComputed(() => {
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

  return <Module tooltipText={tooltipText} icon={icon} />
}

function Notifications() {
  const notifd = Notifd.get_default();
  const notifications = createBinding(notifd, 'notifications');
  const dnd = createBinding(notifd, 'dontDisturb');
  const icon = dnd(dnd => dnd ? 'notifications-disabled-symbolic' : 'preferences-system-notifications-symbolic')
  const tooltipText = notifications(notifs => `${notifs.length} notification${notifs.length === 1 ? '' : 's'}`);

  return <Module tooltipText={tooltipText} icon={icon} />
}

function Module({ label, tooltipText, icon, children }: ModuleProps) {
  return (
    <box spacing={5} cssClasses={['module']} tooltipText={tooltipText}>
      { children }
      { icon && <image iconName={icon} /> }
      { label && <label label={label} /> }
    </box>
  );
}

