import { readFile } from "ags/file"
import GLib from "gi://GLib";

export type Config = {
  workspaces: number,
  motdExec?: string,
  uwsm?: boolean,
  visualizerSource?: string,
  weather: {
    latitude: number,
    longitude: number,
  },
}

export function loadConfig(path?: string): Config {
  const config_home = GLib.get_user_config_dir();
  try {
    const config = readFile(path ?? `${config_home}/deepshell/config.json`);
    return JSON.parse(config);
  } catch (message) {
    printerr(message);
    return {
      workspaces: 5,
      weather: {
        latitude: 0,
        longitude: 0,
      }
    };
  }
}

