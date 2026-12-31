import app from 'ags/gtk4/app'
import style from './style.scss'
import Bar from './bar'
import NotificationFloat from './notif-float'
import VolumeFloat from './volume-float'
import Launcher from './launcher'
import { loadConfig } from './config'

export const config = loadConfig();

app.start({
  css: style,
  main() {
    app.get_monitors().map(monitor => {
      Bar(monitor);
      NotificationFloat(monitor);
      VolumeFloat(monitor);
      Launcher(monitor);
    })
  },
})

