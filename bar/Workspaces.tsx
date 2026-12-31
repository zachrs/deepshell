import { Accessor, createBinding, createComputed, createState } from 'ags';
import { Gdk, Gtk } from 'ags/gtk4';
import { execAsync } from 'ags/process';
import Hyprland from 'gi://AstalHyprland';
import { config } from '../app';

type WorkspaceButtonProps = {
  workspace: Hyprland.Workspace,
}

export default function Workspaces() {
  const workspaces = Array.from({ length: config.workspaces }, (_, i) => Hyprland.Workspace.dummy(i + 1, null));

  return (
    <box cssClasses={['workspaces']}>
      <Gtk.EventControllerScroll flags={Gtk.EventControllerScrollFlags.VERTICAL} onScroll={(_, __, dy) => {
        if (dy > 0) {
          execAsync(['hyprctl', 'dispatch', 'hl.dsp.focus({ workspace = "e+1" })']);
          // hyprland.dispatch('workspace', 'e+1');
        } else {
          execAsync(['hyprctl', 'dispatch', 'hl.dsp.focus({ workspace = "e-1" })']);
          // hyprland.dispatch('workspace', 'e-1');
        }
        return true;
      }} />
      {workspaces.map(workspace => (
        <WorkspaceButton workspace={workspace} />
      ))}
    </box>
  );
}

function WorkspaceButton({ workspace }: WorkspaceButtonProps) {
  const hyprland = Hyprland.get_default();
  const focusedWorkspace = createBinding(hyprland, 'focusedWorkspace');
  const clients = createBinding(workspace, 'clients');
  const [urgent, setUrgent] = createState(false);

  hyprland.connect('urgent', (_, client) => {
    if (client?.workspace.id === workspace.id) {
      setUrgent(true);
    }
  });

  const classes = createComputed(() => {
    clients();
    const classes = [];
    if (workspace.id === focusedWorkspace()?.id) {
      classes.push('active');
      setUrgent(false);
    }
    if (hyprland.get_workspace(workspace.id)?.clients.length > 0) classes.push('occupied');
    if (urgent()) classes.push('urgent');
    return classes;
  });

  return (
    <box cssClasses={classes}>
      <Gtk.GestureClick
        button={Gdk.BUTTON_PRIMARY}
        onPressed={() => execAsync(['hyprctl', 'dispatch', `hl.dsp.focus({ workspace = ${workspace.id} })`])}
      />
    </box>
  );
}

