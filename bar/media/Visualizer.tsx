import { Accessor, jsx } from 'ags';
import { Gtk } from 'ags/gtk4';
import giCairo from 'cairo';
import Cava from 'gi://AstalCava'
import { config } from '../../app';

export default function Visualizer() {
  const cava = Cava.get_default()!;
  cava.alwaysMonitor = true;
  if (config.visualizerSource) cava.source = config.visualizerSource;
  cava.noiseReduction = 0.4;
  cava.bars = 40;
  cava.stereo = false;

  const drawingArea = jsx(Gtk.DrawingArea, { vexpand: true, hexpand: true });
  drawingArea.set_draw_func((_, context, width, height) => {
    const barWidth = (width / cava.bars) - 4;
    const barMaxHeight = height - 2;
    const gradientPattern = new giCairo.LinearGradient(0, 0, width, 0);
    gradientPattern.addColorStopRGB(0, 116 / 255, 199 / 255, 236 / 255);
    gradientPattern.addColorStopRGB(1, 203 / 255, 166 / 255, 247 / 255);

    context.setSource(gradientPattern);
    // context.moveTo(0, height);

    for (let i = 0; i < cava.values.length; i++) {
      const value = cava.values[i];
      context.rectangle(i * (width / cava.bars) + barWidth / 2, (barMaxHeight - value * barMaxHeight) - 2, barWidth, (value * barMaxHeight) + 2);
      context.fill();
      // context.lineTo((i + 0.5) * barWidth, height - value * height);
    }
    // context.lineTo(width, height);
    // context.closePath();
    context.fill();
  });

  cava.connect('notify::values', () => {
    drawingArea.queue_draw();
  });

  return (
    <box cssClasses={['visualizer']}>
      { drawingArea }
    </box>
  );
}

