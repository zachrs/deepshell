import { Astal, Gdk, Gtk } from "ags/gtk4";
import app from "ags/gtk4/app";
import { execAsync } from "ags/process";
import Adw from "gi://Adw";
import Apps from "gi://AstalApps";
import Pango from "gi://Pango";
import { Accessor, createComputed, createEffect, createState, For } from "gnim";
import { config } from "../app";

type ApplicationProps = {
  app: Apps.Application,
  selected: Accessor<boolean>,
  onSelect?: () => void,
  onLaunch?: () => void,
}

export default function Launcher(gdkmonitor: Gdk.Monitor) {
  const { NONE } = Astal.WindowAnchor;

  const [visible, setVisible] = createState(false);

  app.connect('request', (_, [cmd], response) => {
    if (cmd === 'toggle-launcher') {
      const newVisible = !visible();
      setVisible(newVisible);
      response(`toggled launcher to ${newVisible}`);
    }
  });

  const apps = new Apps.Apps({
    nameMultiplier: 2,
    entryMultiplier: 0,
    executableMultiplier: 2,
    categoriesMultiplier: 1,
    keywordsMultiplier: 1.5,
    descriptionMultiplier: 0,
  });

  const [query, setQuery] = createState(apps.fuzzy_query(null));
  const [selected, setSelected] = createState(0);

  const launch = (app: Apps.Application) => {
    if (config.uwsm) {
      execAsync(['uwsm', 'app', app.entry]);
    } else {
      app.launch();
    }
    setVisible(false);
  };

  let entry: Gtk.Entry | null;
  let scrolledWindow: Gtk.ScrolledWindow | null;
  let viewport: Gtk.Viewport | null;

  return (
    <window
      layer={Astal.Layer.OVERLAY}
      visible={visible}
      name='launcher'
      class='Launcher'
      namespace='launcher'
      gdkmonitor={gdkmonitor}
      exclusivity={Astal.Exclusivity.IGNORE}
      anchor={NONE}
      keymode={Astal.Keymode.EXCLUSIVE}
      application={app}

      onNotifyVisible={() => {
        setSelected(0);
      }}
    >
      <Adw.Clamp orientation={Gtk.Orientation.HORIZONTAL} widthRequest={700} maximumSize={700}>
        <box orientation={Gtk.Orientation.VERTICAL} widthRequest={700}>
          <Gtk.EventControllerKey propagationPhase={Gtk.PropagationPhase.CAPTURE} onKeyPressed={(_, keyval) => {
            if (keyval === Gdk.KEY_Down) {
              setSelected(Math.min(selected() + 1, query().length - 1));
            } else if (keyval === Gdk.KEY_Up) {
              setSelected(Math.max(0, selected() - 1));
            } else if (keyval === Gdk.KEY_Escape) setVisible(false);
          }} />
          <entry
            $={self => entry = self}
            primaryIconName='system-search-symbolic'
            placeholderText='Search'
            text={visible(() => '')}
            onNotifyText={self => {
              setQuery(apps.fuzzy_query(self.text));
              setSelected(0);
              scrolledWindow?.set_vadjustment(Gtk.Adjustment.new(0, 0, 0, 0, 0, 0));
            }}
            onActivate={() => {
              const app = query().at(selected());
              if (app) launch(app);
            }}
            hexpand
          />
          <Gtk.ScrolledWindow
            $={self => scrolledWindow = self}
            focusable={false}
            hscrollbarPolicy={Gtk.PolicyType.NEVER}
            minContentHeight={300}
            vadjustment={visible(() => Gtk.Adjustment.new(0, 0, 0, 0, 0, 0))}
          >
            <Gtk.Viewport $={self => viewport = self}>
              <box orientation={Gtk.Orientation.VERTICAL} spacing={10} cssClasses={['query']}>
                <For each={query}>
                  {(app, i) => {
                    const isSelected = createComputed(() => i() == selected());

                    const application = <Application app={app} selected={isSelected} onSelect={() => setSelected(i())} onLaunch={() => launch(app)} />;
                    createEffect(() => {
                      if (!isSelected()) return;
                      viewport?.scroll_to(application as Gtk.Widget, null);
                    })

                    return application;
                  }}
                </For>
              </box>
            </Gtk.Viewport>
          </Gtk.ScrolledWindow>
        </box>
      </Adw.Clamp>
    </window>
  );
}

function Application({ app, selected, onSelect, onLaunch }: ApplicationProps) {
  return (
    <box spacing={10} cssClasses={selected(selected => selected ? ['application', 'selected'] : ['application'])}>
      <Gtk.GestureClick onPressed={(_, n) => {
        if (n == 1) onSelect?.();
        else if (n == 2) onLaunch?.();
      }} />

      <image iconName={app.iconName || 'application-x-executable-symbolic'} />
      <label label={app.name} ellipsize={Pango.EllipsizeMode.END} />
    </box>
  );
}

