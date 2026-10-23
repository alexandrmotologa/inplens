import { InteractionBuffer } from './core/buffer';
import { EventTimingObserver } from './core/observer';
import { LoafObserver } from './loaf/loaf_observer';
import { ReflowDetector } from './dom/reflow_detector';
import { InpFloatingHud } from './overlay/hud';
import { audioFeedback } from './audio/sonification';
import {
  INPLensOptions,
  INPStats,
  InteractionRecord,
  ReflowIncident,
} from './core/types';

export * from './core/types';
export * from './core/breakdown';
export * from './core/interaction';
export * from './core/buffer';
export * from './core/rules';
export * from './core/react_fiber';
export * from './dom/element_highlighter';
export * from './audio/sonification';
export * from './ci/budget';
export * from './export/comparator';
export * from './loaf/source_mapper';
export * from './loaf/types';
export * from './loaf/script_parser';
export * from './loaf/frame_correlator';
export * from './dom/layout_rules';
export * from './dom/reflow_detector';
export * from './fuzzer/workloads';
export * from './fuzzer/interaction_fuzzer';
export * from './export/session_exporter';
export * from './overlay/hud';

/**
 * Main INPLens Diagnostic Controller.
 * Coordinates Event Timing observation, LoAF attribution, layout thrashing detection,
 * and the floating HUD overlay.
 */
export class INPLens {
  public readonly buffer: InteractionBuffer;
  public readonly eventObserver: EventTimingObserver;
  public readonly loafObserver: LoafObserver;
  public readonly reflowDetector: ReflowDetector;
  public readonly hud: InpFloatingHud;
  private options: Required<INPLensOptions>;
  private isRunning = false;

  constructor(options: INPLensOptions = {}) {
    this.options = {
      enableLoaf: options.enableLoaf ?? true,
      enableReflowDetector: options.enableReflowDetector ?? true,
      enableReactInspection: options.enableReactInspection ?? true,
      enableAudioFeedback: options.enableAudioFeedback ?? false,
      budgets: options.budgets ?? {},
      bufferSize: options.bufferSize ?? 200,
      autoInjectHud: options.autoInjectHud ?? true,
      durationThreshold: options.durationThreshold ?? 16,
      onInteraction: options.onInteraction ?? (() => {}),
      onStatsUpdate: options.onStatsUpdate ?? (() => {}),
      onReflowDetected: options.onReflowDetected ?? (() => {}),
    };

    this.buffer = new InteractionBuffer(this.options.bufferSize);
    this.eventObserver = new EventTimingObserver(this.buffer, {
      durationThreshold: this.options.durationThreshold,
    });
    this.loafObserver = new LoafObserver(this.buffer);
    this.reflowDetector = new ReflowDetector(this.buffer);
    this.hud = new InpFloatingHud(this.buffer);

    this.setupListeners();
  }

  /**
   * Starts all diagnostic observers and mounts the HUD overlay.
   */
  public start(): boolean {
    if (this.isRunning) return true;

    this.eventObserver.start();

    if (this.options.enableLoaf) {
      this.loafObserver.start();
    }

    if (this.options.enableReflowDetector) {
      this.reflowDetector.start();
    }

    if (this.options.autoInjectHud) {
      this.hud.mount();
    }

    this.isRunning = true;
    return true;
  }

  /**
   * Stops all observers and removes the HUD overlay.
   */
  public stop(): void {
    if (!this.isRunning) return;

    this.eventObserver.stop();
    this.loafObserver.stop();
    this.reflowDetector.stop();
    this.hud.unmount();

    this.isRunning = false;
  }

  public getStats(): INPStats {
    return this.buffer.getStats();
  }

  public getInteractions(): InteractionRecord[] {
    return this.buffer.getInteractions();
  }

  public getReflows(): ReflowIncident[] {
    return this.buffer.getReflows();
  }

  public clear(): void {
    this.buffer.clear();
  }

  private setupListeners(): void {
    this.buffer.subscribe((event) => {
      if (event.type === 'interaction' && event.interaction) {
        if (this.options.enableAudioFeedback) {
          audioFeedback.play(event.interaction.category, event.interaction.layoutThrashingCount > 0);
        }
        this.options.onInteraction(event.interaction);
      }
      if (event.stats) {
        this.options.onStatsUpdate(event.stats);
      }
      if (event.type === 'reflow' && event.reflow) {
        if (this.options.enableAudioFeedback) {
          audioFeedback.play('poor', true);
        }
        this.options.onReflowDetected(event.reflow);
      }
    });
  }
}

// Global window registration and automatic init helper
declare global {
  interface Window {
    __INPLENS__?: INPLens;
    __INPLENS_AUTO_INIT__?: boolean;
  }
}

if (typeof window !== 'undefined') {
  if (!window.__INPLENS__) {
    const instance = new INPLens({
      autoInjectHud: window.__INPLENS_AUTO_INIT__ === true,
    });
    window.__INPLENS__ = instance;
    if (window.__INPLENS_AUTO_INIT__ === true) {
      instance.start();
    }
  }
}

export default INPLens;
