# Deepshell

A Hyprland shell.

<img width="1920" height="1080" alt="launcher" src="https://github.com/user-attachments/assets/a900a90a-ed1f-47a6-b0b4-4935de370107" />

## Installation

### Arch

This package is not currently on the AUR. However, the PKGBUILD is provided in this repository.

Using `paru`:
```
$ mkdir /tmp/deepshell && cd /tmp/deepshell
$ curl https://raw.githubusercontent.com/zachrs/deepshell/refs/heads/main/PKGBUILD -o PKGBUILD
$ paru -Bi .
```

`yay` users can replace `paru` with `yay`.

If you prefer to not use an AUR helper, install the following AUR packages before running `makepkg -i`:

- `libcava`
- `aylurs-gtk-shell-git`
- `libastal-meta`

## Usage

`uwsm` users can use the systemd service `deepshell.service` to autostart:

```
$ systemctl enable --now --user deepshell.service
```

If not using `uwsm`, autostart the executable when Hyprland starts:

```lua
hl.on('hyprland.start', function ()
    hl.exec_cmd('deepshell')
    -- ...
)
```

To make the app launcher appear when pressing the Super (Win) key, use this keybind:

```lua
-- in hyprland.lua
hl.bind('SUPER + SUPER_L', hl.dsp.exec_cmd('ags request toggle-launcher'), { release = true })
```

The app launcher can also be toggled via ags: `ags request toggle-launcher`.

If you want to make use of the blue light filter, configure [hyprshade](https://wiki.hypr.land/hypr-ecosystem/user/hyprsunset/).

You may also want to disable animations on the notification window:

```lua
-- in hyprland.lua
hl.layer_rule({ match = { namespace = 'notif-float' }, no_anim = true })
```

Please note that although this is a relatively complete shell, it is still missing a few features. Most notably:

- Battery (e.g. battery percentage and power profile)
- Full Bluetooth connection and pairing support
- Wi-Fi picker
- Wallpaper picker

Given with how difficult GTK theming is, your shell may look different than in the screenshots.
If that's the case, try using [this theme](https://www.gnome-look.org/p/1715554/).

## Configuring

Configuration is done in `$XDG_CONFIG_HOME/deepshell/config.json`. If the file is does not exist or contains invalid JSON, a default will be used instead.

```ts
export type Config = {
    // the number of workspaces to show (default 5)
    workspaces: number,
    // a motd executable to run whenever the shell starts, shown in the control center
    // the stdout will be captured and displayed
    motdExec?: string,
    // whether to launch applications using uwsm or not
    // note that uwsm is required for this to function properly
    uwsm?: boolean,
    // the audio source to use for the visualizer. leave blank to use 'auto'.
    // refer to the Cava docs for examples on how to use this.
    visualizerSource?: string,
    weather: {
        // the latitude to use when querying weather information (default 0)
        latitude: number,
        // the longitude to use when querying weather information (default 0)
        longitude: number,
    },
}
```

Note that a restart is required for configuration options to be updated.
