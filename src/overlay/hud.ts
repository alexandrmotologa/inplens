import { InteractionBuffer } from '../core/buffer';
import { exportSessionData, triggerFileDownload } from '../export/session_exporter';
import { runCpuBurn, runLayoutThrash } from '../fuzzer/workloads';

// Inline CSS for the Shadow DOM to guarantee zero runtime network requests
const HUD_STYLES = `
:host {
  all: initial;
  font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif;
  font-size: 13px;
  line-height: 1.4;
  color: #f1f5f9;
  box-sizing: border-box;
  z-index: 2147483647;
  position: fixed;
  bottom: 20px;
  right: 20px;
  user-select: none;
}
*, *::before, *::after { box-sizing: border-box; }
.hud-container { display: flex; flex-direction: column; align-items: flex-end; gap: 8px; }
.hud-pill {
  display: flex; align-items: center; gap: 8px; background: #090d16;
  border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 9999px;
  padding: 6px 14px 6px 10px; cursor: pointer;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.5), 0 2px 6px rgba(0, 0, 0, 0.3);
  transition: all 0.2s cubic-bezier(0.16, 1, 0.3, 1); color: #f8fafc;
}
.hud-pill:hover { background: #111827; border-color: rgba(255, 255, 255, 0.3); transform: translateY(-2px); }
.hud-indicator { width: 10px; height: 10px; border-radius: 50%; flex-shrink: 0; }
.hud-indicator.good { background-color: #10b981; box-shadow: 0 0 8px #10b981; }
.hud-indicator.needs-improvement { background-color: #f59e0b; box-shadow: 0 0 8px #f59e0b; }
.hud-indicator.poor { background-color: #ef4444; box-shadow: 0 0 8px #ef4444; }
.hud-title { font-weight: 600; font-size: 11px; color: #94a3b8; }
.hud-value { font-family: ui-monospace, SFMono-Regular, monospace; font-weight: 700; font-size: 13px; color: #ffffff; }
.hud-reflow-badge { background: rgba(239, 68, 68, 0.2); color: #fca5a5; border: 1px solid rgba(239, 68, 68, 0.4); border-radius: 4px; padding: 1px 5px; font-size: 10px; font-weight: 700; }
.hud-drawer {
  width: 340px; max-height: 480px; background: #090d16;
  border: 1px solid rgba(255, 255, 255, 0.15); border-radius: 12px;
  box-shadow: 0 20px 40px rgba(0, 0, 0, 0.7); display: flex; flex-direction: column;
  overflow: hidden; backdrop-filter: blur(12px); animation: hudSlideUp 0.2s ease-out;
}
@keyframes hudSlideUp { from { opacity: 0; transform: translateY(10px); } to { opacity: 1; transform: translateY(0); } }
.drawer-header { padding: 10px 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.08); display: flex; align-items: center; justify-content: space-between; background: rgba(255, 255, 255, 0.02); }
.drawer-header-left { display: flex; align-items: center; gap: 8px; }
.drawer-title { font-weight: 700; font-size: 12px; color: #f8fafc; }
.drawer-badge { font-size: 10px; text-transform: uppercase; font-weight: 700; padding: 2px 6px; border-radius: 4px; }
.drawer-badge.good { background: rgba(16, 185, 129, 0.15); color: #34d399; }
.drawer-badge.needs-improvement { background: rgba(245, 158, 11, 0.15); color: #fbbf24; }
.drawer-badge.poor { background: rgba(239, 68, 68, 0.15); color: #f87171; }
.drawer-close { background: transparent; border: none; color: #64748b; cursor: pointer; padding: 2px 6px; font-size: 14px; border-radius: 4px; }
.drawer-close:hover { color: #ffffff; background: rgba(255, 255, 255, 0.1); }
.drawer-body { padding: 10px 14px; overflow-y: auto; display: flex; flex-direction: column; gap: 10px; }
.phase-breakdown { display: flex; flex-direction: column; gap: 6px; background: rgba(255, 255, 255, 0.03); padding: 8px 10px; border-radius: 6px; border: 1px solid rgba(255, 255, 255, 0.06); }
.phase-header { display: flex; justify-content: space-between; font-size: 11px; color: #94a3b8; }
.phase-bar-track { display: flex; height: 6px; border-radius: 9999px; overflow: hidden; background: rgba(255, 255, 255, 0.08); }
.phase-bar-input { background: #0284c7; }
.phase-bar-proc { background: #8b5cf6; }
.phase-bar-pres { background: #f97316; }
.phase-legend { display: flex; justify-content: space-between; font-size: 10px; margin-top: 2px; color: #94a3b8; }
.interaction-list { display: flex; flex-direction: column; gap: 4px; }
.list-heading { font-size: 10px; text-transform: uppercase; letter-spacing: 0.05em; color: #64748b; font-weight: 600; }
.interaction-item { display: flex; align-items: center; justify-content: space-between; padding: 5px 8px; background: rgba(255, 255, 255, 0.02); border-radius: 4px; border: 1px solid rgba(255, 255, 255, 0.04); font-family: ui-monospace, SFMono-Regular, monospace; font-size: 11px; }
.item-target { color: #cbd5e1; max-width: 190px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.item-latency { font-weight: 700; }
.item-latency.good { color: #34d399; }
.item-latency.needs-improvement { color: #fbbf24; }
.item-latency.poor { color: #f87171; }
.drawer-footer { padding: 8px 14px; border-top: 1px solid rgba(255, 255, 255, 0.08); display: flex; gap: 6px; background: rgba(255, 255, 255, 0.02); }
.hud-btn { flex: 1; background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.1); color: #cbd5e1; padding: 5px; border-radius: 4px; font-size: 11px; font-weight: 500; cursor: pointer; text-align: center; }
.hud-btn:hover { background: rgba(255, 255, 255, 0.12); color: #ffffff; }
`;

export class InpFloatingHud {
  private buffer: InteractionBuffer;
  private hostEl: HTMLElement | null = null;
  private shadowRoot: ShadowRoot | null = null;
  private isDrawerOpen = false;
  private unsubscribe: (() => void) | null = null;

  constructor(buffer: InteractionBuffer) {
    this.buffer = buffer;
  }

  public mount(): void {
    if (typeof document === 'undefined' || this.hostEl) return;

    this.hostEl = document.createElement('div');
    this.hostEl.id = 'inplens-hud-host';
    this.shadowRoot = this.hostEl.attachShadow({ mode: 'open' });

    const styleEl = document.createElement('style');
    styleEl.textContent = HUD_STYLES;
    this.shadowRoot.appendChild(styleEl);

    const container = document.createElement('div');
    container.className = 'hud-container';
    container.id = 'hud-container';
    this.shadowRoot.appendChild(container);

    document.body.appendChild(this.hostEl);

    // Initial render
    this.render();

    // Subscribe to buffer events
    this.unsubscribe = this.buffer.subscribe(() => {
      this.render();
    });
  }

  public unmount(): void {
    if (this.unsubscribe) {
      this.unsubscribe();
      this.unsubscribe = null;
    }
    if (this.hostEl && this.hostEl.parentNode) {
      this.hostEl.parentNode.removeChild(this.hostEl);
      this.hostEl = null;
      this.shadowRoot = null;
    }
  }

  public toggleDrawer(force?: boolean): void {
    this.isDrawerOpen = typeof force === 'boolean' ? force : !this.isDrawerOpen;
    this.render();
  }

  private render(): void {
    if (!this.shadowRoot) return;

    const container = this.shadowRoot.getElementById('hud-container');
    if (!container) return;

    const stats = this.buffer.getStats();
    const interactions = this.buffer.getInteractions();
    const reflows = this.buffer.getReflows();
    const worst = stats.worstInteraction;

    let drawerHtml = '';
    if (this.isDrawerOpen) {
      const breakdown = worst ? worst.breakdown : {
        inputDelay: 0,
        processingDuration: 0,
        presentationDelay: 0,
        duration: 0,
        inputDelayPercent: 33,
        processingPercent: 34,
        presentationPercent: 33,
      };

      const recentItems = [...interactions]
        .slice(-5)
        .reverse()
        .map(
          (item) => `
          <div class="interaction-item">
            <span class="item-target" title="${item.target}">${item.type} on ${item.target}</span>
            <span class="item-latency ${item.category}">${Math.round(item.breakdown.duration)}ms</span>
          </div>`
        )
        .join('');

      drawerHtml = `
        <div class="hud-drawer">
          <div class="drawer-header">
            <div class="drawer-header-left">
              <span class="drawer-title">INPLens Diagnostics</span>
              <span class="drawer-badge ${stats.currentCategory}">${stats.currentCategory}</span>
            </div>
            <button class="drawer-close" id="hud-close-btn" title="Close">✕</button>
          </div>

          <div class="drawer-body">
            <div class="phase-breakdown">
              <div class="phase-header">
                <span>Phase Breakdown (${worst ? 'Worst Event' : 'Idle'})</span>
                <span>${breakdown.duration}ms</span>
              </div>
              <div class="phase-bar-track">
                <div class="phase-bar-input" style="width: ${breakdown.inputDelayPercent}%" title="Input Delay: ${breakdown.inputDelay}ms"></div>
                <div class="phase-bar-proc" style="width: ${breakdown.processingPercent}%" title="Processing Time: ${breakdown.processingDuration}ms"></div>
                <div class="phase-bar-pres" style="width: ${breakdown.presentationPercent}%" title="Presentation Delay: ${breakdown.presentationDelay}ms"></div>
              </div>
              <div class="phase-legend">
                <span>Input: ${breakdown.inputDelay}ms</span>
                <span>Proc: ${breakdown.processingDuration}ms</span>
                <span>Pres: ${breakdown.presentationDelay}ms</span>
              </div>
            </div>

            <div class="interaction-list">
              <div class="list-heading">Recent Interactions (${interactions.length})</div>
              ${recentItems || '<div style="color: #64748b; font-size: 11px; padding: 4px;">No interactions recorded yet. Click or type anywhere.</div>'}
            </div>
          </div>

          <div class="drawer-footer">
            <button class="hud-btn" id="hud-stress-cpu" title="Burn CPU for 180ms">Stress CPU</button>
            <button class="hud-btn" id="hud-stress-thrash" title="Run layout thrashing loop">Thrash</button>
            <button class="hud-btn" id="hud-export-json" title="Download Session JSON">Export</button>
            <button class="hud-btn" id="hud-clear-btn" title="Clear recorded history">Clear</button>
          </div>
        </div>
      `;
    }

    const pillHtml = `
      <div class="hud-pill" id="hud-toggle-pill" title="Click to inspect INP diagnostics">
        <div class="hud-indicator ${stats.currentCategory}"></div>
        <span class="hud-title">INP</span>
        <span class="hud-value">${Math.round(stats.currentINP)}ms</span>
        ${reflows.length > 0 ? `<span class="hud-reflow-badge">${reflows.length} Reflows</span>` : ''}
      </div>
    `;

    container.innerHTML = drawerHtml + pillHtml;

    // Attach listeners inside shadow DOM
    const pill = this.shadowRoot.getElementById('hud-toggle-pill');
    if (pill) {
      pill.onclick = () => this.toggleDrawer();
    }

    const closeBtn = this.shadowRoot.getElementById('hud-close-btn');
    if (closeBtn) {
      closeBtn.onclick = () => this.toggleDrawer(false);
    }

    const stressCpuBtn = this.shadowRoot.getElementById('hud-stress-cpu');
    if (stressCpuBtn) {
      stressCpuBtn.onclick = () => runCpuBurn(180);
    }

    const stressThrashBtn = this.shadowRoot.getElementById('hud-stress-thrash');
    if (stressThrashBtn) {
      stressThrashBtn.onclick = () => runLayoutThrash(20);
    }

    const exportBtn = this.shadowRoot.getElementById('hud-export-json');
    if (exportBtn) {
      exportBtn.onclick = () => {
        const data = exportSessionData(this.buffer);
        triggerFileDownload(JSON.stringify(data, null, 2), `inplens-session-${Date.now()}.json`, 'application/json');
      };
    }

    const clearBtn = this.shadowRoot.getElementById('hud-clear-btn');
    if (clearBtn) {
      clearBtn.onclick = () => this.buffer.clear();
    }
  }
}
