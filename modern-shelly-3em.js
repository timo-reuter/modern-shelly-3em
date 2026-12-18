/**
 * Modern Shelly 3EM Card for Home Assistant (v1.0)
 * Design-System passend zu modern-temp-card, modern-mehrfach-dimm-schalter,
 * modern-mehrfach-schalter, modern-rollo-schalter und modern-zeitplan:
 * - Zentrales Shelly 3EM SVG in der Mitte mit dynamischem LED-Ring
 * - 6 radial angeordnete Messwert-Knoten (Phase A/B/C, Kosten/PF, Einspeisung, Netzbezug)
 * - Animierte Energiefluss-Linien (Rot = Netzbezug, Grün = PV-Überschuss)
 * - Hauptfokus Leistung ohne Minuszeichen ("Aus dem Netz" / "Überschuss aus PV")
 * - Klickbarer Energie-Zähler für Tag / Monat / Jahr (Aus Netz <-> Überschuss)
 * - Kopfzeile mit Überlast-Status, Neustart-Button & Geräte-Switch
 * - Dark- & Light-Mode über HA-Theme-Variablen, ohne externe Abhängigkeiten
 * - Visueller UI-Editor (getConfigElement) & getStubConfig
 */

class ModernShelly3emCard extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
    this._counterMode = 'export'; // 'import' | 'export'
    this._structKey = '';
    this._uid = 'ms3em-' + Math.random().toString(36).slice(2, 9);
  }

  static getStubConfig() {
    return {
      title: 'Shelly 3EM · Panau 19',
      subtitle: '3-Phasen-Zähler',
      default_counter: 'export',
      power_entities: [
        'sensor.shellyem3_c8c9a33e244e_phase_a_leistung',
        'sensor.shellyem3_c8c9a33e244e_phase_b_leistung',
        'sensor.shellyem3_c8c9a33e244e_phase_c_leistung'
      ],
      voltage_entities: [
        'sensor.shellyem3_c8c9a33e244e_phase_a_spannung',
        'sensor.shellyem3_c8c9a33e244e_phase_b_spannung',
        'sensor.shellyem3_c8c9a33e244e_phase_c_spannung'
      ],
      current_entities: [
        'sensor.shellyem3_c8c9a33e244e_phase_a_stromstarke',
        'sensor.shellyem3_c8c9a33e244e_phase_b_stromstarke',
        'sensor.shellyem3_c8c9a33e244e_phase_c_stromstarke'
      ],
      pf_entities: [
        'sensor.shellyem3_c8c9a33e244e_phase_a_leistungsfaktor',
        'sensor.shellyem3_c8c9a33e244e_phase_b_leistungsfaktor',
        'sensor.shellyem3_c8c9a33e244e_phase_c_leistungsfaktor'
      ],
      energy_import_entities: [
        'sensor.shellyem3_c8c9a33e244e_phase_a_energie',
        'sensor.shellyem3_c8c9a33e244e_phase_b_energie',
        'sensor.shellyem3_c8c9a33e244e_phase_c_energie'
      ],
      energy_export_entities: [
        'sensor.shellyem3_c8c9a33e244e_phase_a_energieeinspeisung',
        'sensor.shellyem3_c8c9a33e244e_phase_b_energieeinspeisung',
        'sensor.shellyem3_c8c9a33e244e_phase_c_energieeinspeisung'
      ],
      cost_entities: [],
      counters: {
        import: {
          day: 'sensor.netzbezug_tagesverbrauch',
          month: 'sensor.netzbezug_monatsverbrauch',
          year: 'sensor.netzbezug_jahresverbrauch'
        },
        export: {
          day: 'sensor.netzeinspeisung_tagesverbrauch',
          month: 'sensor.netzeinspeisung_monatsverbrauch',
          year: 'sensor.netzeinspeisung_jahresverbrauch'
        }
      },
      overload_entity: 'binary_sensor.shelly_panau_19_shellyem3_c8c9a33e244e_uberlast',
      restart_entity: 'button.shelly_panau_19_shellyem3_c8c9a33e244e_neu_starten',
      switch_entity: 'switch.shelly_panau_19_shellyem3_c8c9a33e244e'
    };
  }

  static getConfigElement() {
    return document.createElement('modern-shelly-3em-editor');
  }

  setConfig(config) {
    if (!config) {
      throw new Error('Ungültige Kartenkonfiguration.');
    }

    const toArr = (v) => (Array.isArray(v) ? v.filter(Boolean).map(String) : v ? [String(v)] : []);
    const def = ModernShelly3emCard.getStubConfig();
    const pick = (v, d) => { const a = toArr(v); return a.length ? a : d; };

    this._config = {
      title: config.title || 'Shelly 3EM · Panau 19',
      subtitle: config.subtitle !== undefined ? String(config.subtitle) : '3-Phasen-Zähler',
      default_counter: config.default_counter === 'import' ? 'import' : 'export',
      power_entities: pick(config.power_entities, def.power_entities),
      voltage_entities: pick(config.voltage_entities, def.voltage_entities),
      current_entities: pick(config.current_entities, def.current_entities),
      pf_entities: pick(config.pf_entities, def.pf_entities),
      energy_import_entities: pick(config.energy_import_entities, def.energy_import_entities),
      energy_export_entities: pick(config.energy_export_entities, def.energy_export_entities),
      cost_entities: pick(config.cost_entities, def.cost_entities),
      counters: {
        import: {
          day: config.counters?.import?.day || def.counters.import.day,
          month: config.counters?.import?.month || def.counters.import.month,
          year: config.counters?.import?.year || def.counters.import.year
        },
        export: {
          day: config.counters?.export?.day || def.counters.export.day,
          month: config.counters?.export?.month || def.counters.export.month,
          year: config.counters?.export?.year || def.counters.export.year
        }
      },
      overload_entity: config.overload_entity ? String(config.overload_entity).trim() : def.overload_entity,
      restart_entity: config.restart_entity ? String(config.restart_entity).trim() : def.restart_entity,
      switch_entity: config.switch_entity ? String(config.switch_entity).trim() : def.switch_entity
    };

    this._counterMode = this._config.default_counter;

    const nextKey = JSON.stringify({
      restart: Boolean(this._config.restart_entity),
      sw: Boolean(this._config.switch_entity),
      hasCounters: Boolean(
        this._config.counters.import.day ||
        this._config.counters.import.month ||
        this._config.counters.import.year ||
        this._config.counters.export.day ||
        this._config.counters.export.month ||
        this._config.counters.export.year
      )
    });

    if (nextKey !== this._structKey) {
      this._structKey = nextKey;
      this._renderSkeleton();
    }

    if (this._hass) {
      this._updateState();
    }
  }

  set hass(hass) {
    this._hass = hass;
    if (!this._structKey) return;
    this._updateState();
  }

  getCardSize() {
    return 8;
  }

  getGridOptions() {
    return {
      columns: 'full',
      min_columns: 6
    };
  }

  _esc(str) {
    return String(str ?? '')
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  _num(entityId) {
    if (!entityId || !this._hass?.states?.[entityId]) return null;
    const raw = this._hass.states[entityId].state;
    if (raw === 'unavailable' || raw === 'unknown' || raw === '' || raw === null) return null;
    const parsed = parseFloat(String(raw).replace(',', '.'));
    return Number.isFinite(parsed) ? parsed : null;
  }

  _sumEntities(list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    let found = false;
    let total = 0;
    for (const eid of list) {
      const val = this._num(eid);
      if (val !== null) {
        total += val;
        found = true;
      }
    }
    return found ? total : null;
  }

  _avgEntities(list) {
    if (!Array.isArray(list) || list.length === 0) return null;
    let count = 0;
    let total = 0;
    for (const eid of list) {
      const val = this._num(eid);
      if (val !== null) {
        total += val;
        count += 1;
      }
    }
    return count > 0 ? total / count : null;
  }

  _fmtNum(val, decimals = 1) {
    if (val === null || !Number.isFinite(val)) return '–';
    return val.toLocaleString('de-DE', {
      minimumFractionDigits: decimals,
      maximumFractionDigits: decimals
    });
  }

  _fmtAbsW(val) {
    if (val === null || !Number.isFinite(val)) return '–';
    return Math.abs(Math.round(val)).toLocaleString('de-DE');
  }

  _fmtKwh(val) {
    if (val === null || !Number.isFinite(val)) return '–';
    const abs = Math.abs(val);
    if (abs >= 1000) {
      return `${Math.round(abs).toLocaleString('de-DE')} kWh`;
    }
    return `${this._fmtNum(abs, 1)} kWh`;
  }

  _renderSkeleton() {
    const u = this._uid;
    const monthNames = [
      'Januar', 'Februar', 'März', 'April', 'Mai', 'Juni',
      'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'
    ];
    const now = new Date();
    const curMonth = monthNames[now.getMonth()];
    const curYear = now.getFullYear();

    this.shadowRoot.innerHTML = `
      <style>
        :host {
          display: block;
          --ms-card-bg: var(--ha-card-background, var(--card-background-color, #18191c));
          --ms-elevated-bg: var(--secondary-background-color, #202126);
          --ms-surface: rgba(127, 127, 127, 0.08);
          --ms-border: var(--divider-color, rgba(255, 255, 255, 0.08));
          --ms-text: var(--primary-text-color, #f3f4f6);
          --ms-muted: var(--secondary-text-color, #9ca3af);
          --ms-radius: var(--ha-card-border-radius, 22px);
          --ms-segment-bg: rgba(0, 0, 0, 0.25);
          --ms-segment-active: rgba(255, 255, 255, 0.14);
          --ms-ring-stroke: rgba(127, 127, 127, 0.22);
          --ms-shelly-body: #252830;
          --ms-shelly-stroke: rgba(255, 255, 255, 0.14);
          --ms-shelly-screen: #121418;
          --ms-import: #ef4444;
          --ms-export: #10b981;
        }

        ha-card {
          position: relative;
          background: var(--ms-card-bg);
          color: var(--ms-text);
          border-radius: var(--ms-radius);
          border: 1px solid var(--ms-border);
          padding: 20px 22px 22px 22px;
          box-sizing: border-box;
          font-family: var(--paper-font-body1_-_font-family, system-ui, -apple-system, sans-serif);
          overflow: hidden;
        }

        .ambient-glow {
          position: absolute;
          top: -90px;
          left: 50%;
          transform: translateX(-50%);
          width: 420px;
          height: 210px;
          border-radius: 9999px;
          background: var(--ms-export);
          filter: blur(68px);
          opacity: 0.17;
          pointer-events: none;
          transition: background-color 0.35s ease;
        }

        .inner {
          position: relative;
          z-index: 2;
        }

        /* Header */
        .header {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 12px;
          margin-bottom: 16px;
        }

        .identity {
          display: flex;
          align-items: center;
          gap: 12px;
          min-width: 0;
        }

        .icon-box {
          width: 40px;
          height: 40px;
          border-radius: 12px;
          border: 1px solid var(--ms-border);
          background: var(--ms-surface);
          display: flex;
          align-items: center;
          justify-content: center;
          flex-shrink: 0;
          color: var(--ms-export);
          transition: color 0.25s ease, border-color 0.25s ease;
        }

        .title {
          font-size: 1.05rem;
          font-weight: 700;
          letter-spacing: -0.01em;
          line-height: 1.25;
        }

        .subtitle {
          display: flex;
          align-items: center;
          gap: 6px;
          font-size: 0.76rem;
          color: var(--ms-muted);
          margin-top: 2px;
        }

        .dot {
          width: 8px;
          height: 8px;
          border-radius: 50%;
          display: inline-block;
          flex-shrink: 0;
        }

        .header-actions {
          display: flex;
          align-items: center;
          gap: 8px;
        }

        .hdr-btn {
          appearance: none;
          border: 1px solid var(--ms-border);
          background: var(--ms-surface);
          color: var(--ms-muted);
          border-radius: 12px;
          padding: 6px 12px;
          font-size: 0.75rem;
          font-weight: 600;
          cursor: pointer;
          display: inline-flex;
          align-items: center;
          gap: 6px;
          transition: opacity 0.15s ease, border-color 0.2s ease, color 0.2s ease, background 0.2s ease;
        }

        .hdr-btn:hover {
          opacity: 0.88;
        }

        .hdr-btn.sw-on {
          background: rgba(16, 185, 129, 0.13);
          border-color: rgba(16, 185, 129, 0.42);
          color: var(--ms-export);
        }

        /* Hero Power */
        .hero {
          display: flex;
          flex-direction: column;
          align-items: center;
          text-align: center;
          margin-bottom: 10px;
        }

        .hero-power {
          font-size: clamp(2.6rem, 6vw, 3.5rem);
          font-weight: 800;
          line-height: 1;
          letter-spacing: -0.03em;
          font-variant-numeric: tabular-nums;
          transition: color 0.25s ease;
        }

        .hero-unit {
          font-size: clamp(1.3rem, 3vw, 1.8rem);
          font-weight: 600;
          margin-left: 5px;
          opacity: 0.8;
        }

        .hero-label {
          margin-top: 8px;
          font-size: 0.92rem;
          font-weight: 600;
          color: var(--ms-text);
        }

        .hero-sub {
          margin-top: 2px;
          font-size: 0.74rem;
          color: var(--ms-muted);
        }

        /* Radial Orbit Stage */
        .orbit-stage {
          position: relative;
          width: 100%;
          max-width: 620px;
          margin: 0 auto;
          aspect-ratio: 1 / 0.88;
        }

        @media (max-width: 600px) {
          .orbit-stage {
            aspect-ratio: 1 / 1.06;
          }
          ha-card {
            padding: 16px 14px 18px 14px;
          }
        }

        .orbit-svg {
          position: absolute;
          inset: 0;
          width: 100%;
          height: 100%;
          pointer-events: none;
        }

        .flow-line {
          stroke-dasharray: 5 7;
          stroke-linecap: round;
        }

        @keyframes dashFlowOut {
          from { stroke-dashoffset: 24; }
          to { stroke-dashoffset: 0; }
        }

        @keyframes dashFlowIn {
          from { stroke-dashoffset: 0; }
          to { stroke-dashoffset: 24; }
        }

        .flow-import {
          animation: dashFlowIn 1.3s linear infinite;
        }

        .flow-export {
          animation: dashFlowOut 1.3s linear infinite;
        }

        @keyframes softPulse {
          0%, 100% { opacity: 1; transform: scale(1); }
          50% { opacity: 0.45; transform: scale(0.92); }
        }

        .pulse-dot {
          animation: softPulse 2.2s ease-in-out infinite;
          transform-origin: 66px 96px;
        }

        .orbit-center {
          position: absolute;
          left: 50%;
          top: 50%;
          transform: translate(-50%, -50%);
          z-index: 4;
          display: flex;
          flex-direction: column;
          align-items: center;
          pointer-events: none;
        }

        .orbit-node {
          position: absolute;
          transform: translate(-50%, -50%);
          min-width: 108px;
          padding: 8px 11px;
          border-radius: 14px;
          border: 1px solid var(--ms-border);
          background: var(--ms-elevated-bg);
          box-shadow: 0 6px 18px rgba(0, 0, 0, 0.22);
          text-align: center;
          z-index: 3;
          transition: transform 0.18s ease, border-color 0.25s ease;
        }

        .orbit-node:hover {
          transform: translate(-50%, -50%) scale(1.04);
        }

        @media (max-width: 600px) {
          .orbit-node {
            min-width: 84px;
            padding: 6px 7px;
            border-radius: 11px;
          }
        }

        .node-lbl {
          font-size: 0.62rem;
          font-weight: 700;
          letter-spacing: 0.06em;
          text-transform: uppercase;
          color: var(--ms-muted);
        }

        .node-val {
          font-size: 0.92rem;
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          margin-top: 2px;
        }

        .node-sub {
          font-size: 0.63rem;
          color: var(--ms-muted);
          font-variant-numeric: tabular-nums;
          margin-top: 1px;
        }

        /* Counter Box */
        .counter-card {
          margin-top: 18px;
          border-radius: 16px;
          border: 1px solid var(--ms-border);
          background: var(--ms-surface);
          padding: 14px 16px;
          cursor: pointer;
          transition: border-color 0.2s ease, transform 0.14s ease;
        }

        .counter-card:active {
          transform: scale(0.992);
        }

        .counter-head {
          display: flex;
          flex-wrap: wrap;
          align-items: center;
          justify-content: space-between;
          gap: 8px;
          margin-bottom: 12px;
        }

        .counter-title {
          display: flex;
          align-items: center;
          gap: 8px;
          font-size: 0.84rem;
          font-weight: 600;
        }

        .counter-hint {
          font-size: 0.7rem;
          font-weight: 400;
          color: var(--ms-muted);
        }

        .segment {
          display: inline-flex;
          align-items: center;
          padding: 2px;
          border-radius: 11px;
          border: 1px solid var(--ms-border);
          background: var(--ms-segment-bg);
          gap: 2px;
        }

        .mode-pill {
          appearance: none;
          border: none;
          background: transparent;
          color: var(--ms-muted);
          font-size: 0.74rem;
          font-weight: 600;
          padding: 5px 12px;
          border-radius: 8px;
          cursor: pointer;
          transition: all 0.18s ease;
        }

        .mode-pill.active {
          background: var(--ms-segment-active);
          color: var(--ms-text);
          box-shadow: 0 2px 6px rgba(0, 0, 0, 0.2);
        }

        .counter-grid {
          display: grid;
          grid-template-columns: repeat(3, minmax(0, 1fr));
          gap: 10px;
        }

        .cnt-box {
          border-radius: 12px;
          border: 1px solid var(--ms-border);
          background: var(--ms-card-bg);
          padding: 11px 8px;
          text-align: center;
        }

        .cnt-lbl {
          font-size: 0.68rem;
          font-weight: 500;
          color: var(--ms-muted);
        }

        .cnt-val {
          font-size: clamp(0.95rem, 2.5vw, 1.25rem);
          font-weight: 700;
          font-variant-numeric: tabular-nums;
          margin-top: 2px;
        }

        .cnt-sub {
          font-size: 0.64rem;
          color: var(--ms-muted);
          margin-top: 2px;
        }
      </style>

      <ha-card>
        <div class="ambient-glow" id="${u}-glow"></div>
        <div class="inner">
          <div class="header">
            <div class="identity">
              <div class="icon-box" id="${u}-icon-box">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                  <polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon>
                </svg>
              </div>
              <div>
                <div class="title" id="${u}-title">${this._esc(this._config.title)}</div>
                <div class="subtitle">
                  <span class="dot" id="${u}-overload-dot" style="background: var(--ms-export);"></span>
                  <span id="${u}-overload-text">Keine Überlast</span>
                  <span>·</span>
                  <span id="${u}-subtitle">${this._esc(this._config.subtitle)}</span>
                </div>
              </div>
            </div>

            <div class="header-actions">
              ${this._config.restart_entity ? `<button type="button" class="hdr-btn" id="${u}-btn-reboot">Neustart</button>` : ''}
              ${this._config.switch_entity ? `
                <button type="button" class="hdr-btn" id="${u}-btn-switch">
                  <span class="dot" id="${u}-sw-dot"></span>
                  <span id="${u}-sw-lbl">Gerät</span>
                </button>
              ` : ''}
            </div>
          </div>

          <div class="hero">
            <div class="hero-power" id="${u}-hero-power">–<span class="hero-unit">W</span></div>
            <div class="hero-label" id="${u}-hero-label">Warte auf Daten</div>
            <div class="hero-sub">Saldiert über Phase A · B · C</div>
          </div>

          <div class="orbit-stage">
            <svg viewBox="0 0 600 540" class="orbit-svg" aria-hidden="true">
              <circle cx="300" cy="270" r="185" fill="none" style="stroke: var(--ms-ring-stroke);" stroke-width="1.5" stroke-dasharray="4 6" />
              <circle cx="300" cy="270" r="118" fill="none" style="stroke: var(--ms-ring-stroke);" stroke-width="1" />
              <line id="${u}-line-pa" class="flow-line" x1="300" y1="270" x2="300" y2="76" stroke-width="2" opacity="0.65" />
              <line id="${u}-line-pb" class="flow-line" x1="300" y1="270" x2="486" y2="178" stroke-width="2" opacity="0.65" />
              <line id="${u}-line-pc" class="flow-line" x1="300" y1="270" x2="486" y2="362" stroke-width="2" opacity="0.65" />
              <line id="${u}-line-cost" class="flow-line" x1="300" y1="270" x2="300" y2="464" stroke-width="1.8" opacity="0.45" />
              <line id="${u}-line-exp" class="flow-line" x1="300" y1="270" x2="114" y2="362" stroke-width="1.8" opacity="0.45" />
              <line id="${u}-line-imp" class="flow-line" x1="300" y1="270" x2="114" y2="178" stroke-width="1.8" opacity="0.45" />
            </svg>

            <div class="orbit-center">
              <svg width="132" height="154" viewBox="0 0 132 154" aria-label="Shelly 3EM">
                <defs>
                  <linearGradient id="${u}-gloss" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stop-color="rgba(255,255,255,0.12)" />
                    <stop offset="100%" stop-color="rgba(255,255,255,0)" />
                  </linearGradient>
                </defs>
                <rect x="14" y="14" width="104" height="126" rx="14" style="fill: var(--ms-shelly-body); stroke: var(--ms-shelly-stroke);" stroke-width="2" />
                <rect x="14" y="14" width="104" height="126" rx="14" fill="url(#${u}-gloss)" />
                <rect x="26" y="4" width="14" height="14" rx="3" fill="#4b5563" />
                <rect x="47" y="4" width="14" height="14" rx="3" fill="#4b5563" />
                <rect x="68" y="4" width="14" height="14" rx="3" fill="#4b5563" />
                <rect x="89" y="4" width="14" height="14" rx="3" fill="#2563eb" />
                <circle cx="33" cy="11" r="2.6" fill="#9ca3af" />
                <circle cx="54" cy="11" r="2.6" fill="#9ca3af" />
                <circle cx="75" cy="11" r="2.6" fill="#9ca3af" />
                <circle cx="96" cy="11" r="2.6" fill="#93c5fd" />
                <rect x="30" y="136" width="16" height="14" rx="3" fill="#4b5563" />
                <rect x="58" y="136" width="16" height="14" rx="3" fill="#4b5563" />
                <rect x="86" y="136" width="16" height="14" rx="3" fill="#4b5563" />
                <circle cx="38" cy="143" r="2.8" fill="#9ca3af" />
                <circle cx="66" cy="143" r="2.8" fill="#9ca3af" />
                <circle cx="94" cy="143" r="2.8" fill="#9ca3af" />
                <rect x="26" y="34" width="80" height="86" rx="9" style="fill: var(--ms-shelly-screen);" />
                <text x="66" y="55" text-anchor="middle" fill="#e5e7eb" font-size="11" font-weight="700" letter-spacing="0.06em">SHELLY</text>
                <text x="66" y="70" text-anchor="middle" fill="#9ca3af" font-size="9.5" font-weight="600" letter-spacing="0.14em">3EM</text>
                <circle id="${u}-led-halo" cx="66" cy="96" r="14" fill="#10b981" opacity="0.22" />
                <circle id="${u}-led" cx="66" cy="96" r="6" fill="#10b981" class="pulse-dot" />
                <text x="33" y="29" text-anchor="middle" fill="#9ca3af" font-size="6.5" font-weight="600">VA</text>
                <text x="54" y="29" text-anchor="middle" fill="#9ca3af" font-size="6.5" font-weight="600">VB</text>
                <text x="75" y="29" text-anchor="middle" fill="#9ca3af" font-size="6.5" font-weight="600">VC</text>
                <text x="96" y="29" text-anchor="middle" fill="#60a5fa" font-size="6.5" font-weight="600">N</text>
              </svg>
            </div>

            <div class="orbit-node" style="left: 50%; top: 14%;">
              <div class="node-lbl">Phase A</div>
              <div class="node-val" id="${u}-val-pa">–</div>
              <div class="node-sub" id="${u}-sub-pa">– V · – A</div>
            </div>

            <div class="orbit-node" style="left: 81%; top: 33%;">
              <div class="node-lbl">Phase B</div>
              <div class="node-val" id="${u}-val-pb">–</div>
              <div class="node-sub" id="${u}-sub-pb">– V · – A</div>
            </div>

            <div class="orbit-node" style="left: 81%; top: 67%;">
              <div class="node-lbl">Phase C</div>
              <div class="node-val" id="${u}-val-pc">–</div>
              <div class="node-sub" id="${u}-sub-pc">– V · – A</div>
            </div>

            <div class="orbit-node" style="left: 50%; top: 86%;">
              <div class="node-lbl">Kosten / PF</div>
              <div class="node-val" id="${u}-val-cost">–</div>
              <div class="node-sub" id="${u}-sub-pf">cos φ –</div>
            </div>

            <div class="orbit-node" style="left: 19%; top: 67%;">
              <div class="node-lbl">Einspeisung</div>
              <div class="node-val" id="${u}-val-exp" style="color: var(--ms-export);">–</div>
              <div class="node-sub">Zähler gesamt</div>
            </div>

            <div class="orbit-node" style="left: 19%; top: 33%;">
              <div class="node-lbl">Netzbezug</div>
              <div class="node-val" id="${u}-val-imp" style="color: var(--ms-import);">–</div>
              <div class="node-sub">Zähler gesamt</div>
            </div>
          </div>

          <div class="counter-card" id="${u}-counter-card" title="Klicken zum Umschalten zwischen Aus Netz und Überschuss">
            <div class="counter-head">
              <div class="counter-title">
                <span class="dot" id="${u}-cnt-dot" style="background: var(--ms-export);"></span>
                <span>Energie-Zähler</span>
                <span class="counter-hint">· Klick zum Umschalten</span>
              </div>
              <div class="segment">
                <button type="button" class="mode-pill" id="${u}-tab-import">Aus Netz</button>
                <button type="button" class="mode-pill" id="${u}-tab-export">Überschuss</button>
              </div>
            </div>

            <div class="counter-grid">
              <div class="cnt-box">
                <div class="cnt-lbl">Tag</div>
                <div class="cnt-val" id="${u}-cnt-day">–</div>
                <div class="cnt-sub">Heute</div>
              </div>
              <div class="cnt-box">
                <div class="cnt-lbl">Monat</div>
                <div class="cnt-val" id="${u}-cnt-month">–</div>
                <div class="cnt-sub">${curMonth}</div>
              </div>
              <div class="cnt-box">
                <div class="cnt-lbl">Jahr</div>
                <div class="cnt-val" id="${u}-cnt-year">–</div>
                <div class="cnt-sub">${curYear}</div>
              </div>
            </div>
          </div>
        </div>
      </ha-card>
    `;

    this._bindEvents();
  }

  _bindEvents() {
    const u = this._uid;
    this.shadowRoot.getElementById(`${u}-counter-card`)?.addEventListener('click', (e) => {
      if (e.target.id === `${u}-tab-import`) {
        this._counterMode = 'import';
      } else if (e.target.id === `${u}-tab-export`) {
        this._counterMode = 'export';
      } else {
        this._counterMode = this._counterMode === 'export' ? 'import' : 'export';
      }
      this._updateCounters();
    });

    this.shadowRoot.getElementById(`${u}-btn-reboot`)?.addEventListener('click', () => {
      if (!this._hass || !this._config.restart_entity) return;
      this._hass.callService('button', 'press', { entity_id: this._config.restart_entity });
    });

    this.shadowRoot.getElementById(`${u}-btn-switch`)?.addEventListener('click', () => {
      if (!this._hass || !this._config.switch_entity) return;
      this._hass.callService('switch', 'toggle', { entity_id: this._config.switch_entity });
    });
  }

  _updateCounters() {
    const u = this._uid;
    const isExport = this._counterMode === 'export';
    const color = isExport ? 'var(--ms-export)' : 'var(--ms-import)';
    const cfg = this._config.counters[this._counterMode] || {};

    this.shadowRoot.getElementById(`${u}-tab-export`)?.classList.toggle('active', isExport);
    this.shadowRoot.getElementById(`${u}-tab-import`)?.classList.toggle('active', !isExport);

    const cntDot = this.shadowRoot.getElementById(`${u}-cnt-dot`);
    if (cntDot) cntDot.style.background = color;

    ['day', 'month', 'year'].forEach((k) => {
      const el = this.shadowRoot.getElementById(`${u}-cnt-${k}`);
      if (!el) return;
      el.textContent = this._fmtKwh(this._num(cfg[k]));
      el.style.color = color;
    });
  }

  _updateState() {
    if (!this._hass) return;
    const u = this._uid;

    const titleEl = this.shadowRoot.getElementById(`${u}-title`);
    const subEl = this.shadowRoot.getElementById(`${u}-subtitle`);
    if (titleEl) titleEl.textContent = this._config.title;
    if (subEl) subEl.textContent = this._config.subtitle;

    // Phasen A/B/C
    const pVals = [0, 1, 2].map((i) => this._num(this._config.power_entities[i]));
    const vVals = [0, 1, 2].map((i) => this._num(this._config.voltage_entities[i]));
    const cVals = [0, 1, 2].map((i) => this._num(this._config.current_entities[i]));

    const validP = pVals.filter((v) => v !== null);
    const totalPower = validP.length > 0 ? validP.reduce((a, b) => a + b, 0) : null;

    const isExport = totalPower !== null && totalPower < 0;
    const isZero = totalPower === 0;
    const accentHex = totalPower === null
      ? '#9ca3af'
      : isExport ? '#10b981' : isZero ? '#9ca3af' : '#ef4444';
    const accentVar = totalPower === null
      ? 'var(--ms-muted)'
      : isExport ? 'var(--ms-export)' : isZero ? 'var(--ms-muted)' : 'var(--ms-import)';

    // Glow & Header Icon
    const glow = this.shadowRoot.getElementById(`${u}-glow`);
    if (glow) glow.style.background = accentHex;

    const iconBox = this.shadowRoot.getElementById(`${u}-icon-box`);
    if (iconBox) {
      iconBox.style.color = accentHex;
      iconBox.style.borderColor = isExport
        ? 'rgba(16,185,129,0.42)'
        : isZero || totalPower === null
          ? 'var(--ms-border)'
          : 'rgba(239,68,68,0.42)';
    }

    // Hero Power (ohne Minuszeichen)
    const heroPower = this.shadowRoot.getElementById(`${u}-hero-power`);
    const heroLabel = this.shadowRoot.getElementById(`${u}-hero-label`);
    if (heroPower) {
      heroPower.innerHTML = `${this._fmtAbsW(totalPower)}<span class="hero-unit">W</span>`;
      heroPower.style.color = accentVar;
    }
    if (heroLabel) {
      heroLabel.textContent = totalPower === null
        ? 'Keine Leistungsdaten'
        : isExport
          ? 'Überschuss aus PV'
          : isZero
            ? 'Ausgeglichen'
            : 'Aus dem Netz';
    }

    // Device Switch
    let deviceOn = true;
    const swBtn = this.shadowRoot.getElementById(`${u}-btn-switch`);
    if (swBtn && this._config.switch_entity) {
      const swState = this._hass.states?.[this._config.switch_entity]?.state;
      deviceOn = swState === 'on';
      swBtn.classList.toggle('sw-on', deviceOn);
      const swDot = this.shadowRoot.getElementById(`${u}-sw-dot`);
      const swLbl = this.shadowRoot.getElementById(`${u}-sw-lbl`);
      if (swDot) swDot.style.background = deviceOn ? '#10b981' : '#6b7280';
      if (swLbl) swLbl.textContent = swState === 'unavailable' ? 'Gerät: –' : deviceOn ? 'Gerät: Ein' : 'Gerät: Aus';
    }

    // LED am Shelly
    const led = this.shadowRoot.getElementById(`${u}-led`);
    const ledHalo = this.shadowRoot.getElementById(`${u}-led-halo`);
    if (led) led.setAttribute('fill', deviceOn ? accentHex : '#6b7280');
    if (ledHalo) ledHalo.setAttribute('fill', deviceOn ? accentHex : '#6b7280');

    // Überlast
    const ovState = this._config.overload_entity
      ? this._hass.states?.[this._config.overload_entity]?.state
      : 'off';
    const isOverload = ovState === 'on';
    const ovDot = this.shadowRoot.getElementById(`${u}-overload-dot`);
    const ovTxt = this.shadowRoot.getElementById(`${u}-overload-text`);
    if (ovDot) ovDot.style.background = isOverload ? '#ef4444' : '#10b981';
    if (ovTxt) ovTxt.textContent = isOverload ? 'Überlast!' : 'Keine Überlast';

    // Phasen-Knoten & Flusslinien
    ['pa', 'pb', 'pc'].forEach((id, i) => {
      const pVal = pVals[i];
      const vVal = vVals[i];
      const cVal = cVals[i];
      const elVal = this.shadowRoot.getElementById(`${u}-val-${id}`);
      const elSub = this.shadowRoot.getElementById(`${u}-sub-${id}`);
      const line = this.shadowRoot.getElementById(`${u}-line-${id}`);

      const pExport = pVal !== null && pVal < 0;
      const pZero = pVal === 0 || pVal === null;
      const pColor = pVal === null ? 'var(--ms-muted)' : pExport ? 'var(--ms-export)' : pZero ? 'var(--ms-muted)' : 'var(--ms-import)';
      const pStroke = pVal === null ? '#6b7280' : pExport ? '#10b981' : pZero ? '#6b7280' : '#ef4444';

      if (elVal) {
        elVal.textContent = pVal === null ? '–' : `${this._fmtAbsW(pVal)} W`;
        elVal.style.color = pColor;
      }
      if (elSub) {
        const vStr = vVal === null ? '– V' : `${this._fmtNum(vVal, 1)} V`;
        const cStr = cVal === null ? '– A' : `${this._fmtNum(cVal, 2)} A`;
        elSub.textContent = `${vStr} · ${cStr}`;
      }
      if (line) {
        line.setAttribute('stroke', pStroke);
        line.classList.toggle('flow-export', pExport);
        line.classList.toggle('flow-import', !pExport && !pZero);
      }
    });

    this.shadowRoot.getElementById(`${u}-line-cost`)?.setAttribute('stroke', accentHex);
    this.shadowRoot.getElementById(`${u}-line-exp`)?.setAttribute('stroke', '#10b981');
    this.shadowRoot.getElementById(`${u}-line-imp`)?.setAttribute('stroke', '#ef4444');

    // Kosten & Leistungsfaktor
    const costTotal = this._sumEntities(this._config.cost_entities);
    const pfAvg = this._avgEntities(this._config.pf_entities);
    const costEl = this.shadowRoot.getElementById(`${u}-val-cost`);
    const pfEl = this.shadowRoot.getElementById(`${u}-sub-pf`);
    if (costEl) costEl.textContent = costTotal === null ? '–' : `${this._fmtNum(costTotal, 2)} €`;
    if (pfEl) pfEl.textContent = pfAvg === null ? 'cos φ –' : `cos φ ${this._fmtNum(pfAvg, 2)}`;

    // Gesamtzähler Bezug / Einspeisung
    const impTotal = this._sumEntities(this._config.energy_import_entities);
    const expTotal = this._sumEntities(this._config.energy_export_entities);
    const impEl = this.shadowRoot.getElementById(`${u}-val-imp`);
    const expEl = this.shadowRoot.getElementById(`${u}-val-exp`);
    if (impEl) impEl.textContent = this._fmtKwh(impTotal);
    if (expEl) expEl.textContent = this._fmtKwh(expTotal);

    this._updateCounters();
  }
}

class ModernShelly3emEditor extends HTMLElement {
  constructor() {
    super();
    this.attachShadow({ mode: 'open' });
    this._config = {};
    this._hass = null;
  }

  setConfig(config) {
    this._config = {
      title: 'Shelly 3EM · Panau 19',
      subtitle: '3-Phasen-Zähler',
      default_counter: 'export',
      overload_entity: '',
      restart_entity: '',
      switch_entity: '',
      ...config
    };
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
  }

  _emitChange() {
    this.dispatchEvent(
      new CustomEvent('config-changed', {
        detail: { config: this._config },
        bubbles: true,
        composed: true
      })
    );
  }

  _esc(s) {
    return String(s ?? '').replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
  }

  _render() {
    this.shadowRoot.innerHTML = `
      <style>
        .editor { display: flex; flex-direction: column; gap: 11px; padding: 8px 0; font-family: inherit; }
        .row { display: flex; flex-direction: column; gap: 4px; }
        .row-2 { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
        label { font-size: 0.82rem; font-weight: 600; color: var(--primary-text-color); }
        input[type="text"], select {
          padding: 7px 9px; border-radius: 8px; border: 1px solid var(--divider-color, #444);
          background: var(--card-background-color, #1c1c1e); color: var(--primary-text-color, #fff);
          font-size: 0.86rem; width: 100%; box-sizing: border-box;
        }
        .hint { font-size: 0.74rem; color: var(--secondary-text-color); }
      </style>

      <div class="editor">
        <div class="row-2">
          <div class="row">
            <label>Titel</label>
            <input type="text" id="ed-title" value="${this._esc(this._config.title)}" />
          </div>
          <div class="row">
            <label>Untertitel</label>
            <input type="text" id="ed-sub" value="${this._esc(this._config.subtitle)}" />
          </div>
        </div>

        <div class="row-2">
          <div class="row">
            <label>Standard-Zähleransicht</label>
            <select id="ed-default-cnt">
              <option value="export" ${this._config.default_counter !== 'import' ? 'selected' : ''}>Überschuss (Grün)</option>
              <option value="import" ${this._config.default_counter === 'import' ? 'selected' : ''}>Aus Netz (Rot)</option>
            </select>
          </div>
          <div class="row">
            <label>Überlast-Sensor</label>
            <input type="text" id="ed-overload" value="${this._esc(this._config.overload_entity)}" placeholder="binary_sensor..." />
          </div>
        </div>

        <div class="row-2">
          <div class="row">
            <label>Geräte-Schalter (switch.*)</label>
            <input type="text" id="ed-switch" value="${this._esc(this._config.switch_entity)}" placeholder="switch..." />
          </div>
          <div class="row">
            <label>Neustart-Button (button.*)</label>
            <input type="text" id="ed-restart" value="${this._esc(this._config.restart_entity)}" placeholder="button..." />
          </div>
        </div>

        <div class="hint">
          Hinweis: Die Listen für <code>power_entities</code>, <code>voltage_entities</code>, <code>current_entities</code>, <code>energy_import_entities</code>, <code>energy_export_entities</code>, <code>cost_entities</code> und <code>counters</code> lassen sich direkt im YAML-Editor der Karte eintragen.
        </div>
      </div>
    `;

    this.shadowRoot.getElementById('ed-title').addEventListener('input', (e) => {
      this._config = { ...this._config, title: e.target.value };
      this._emitChange();
    });
    this.shadowRoot.getElementById('ed-sub').addEventListener('input', (e) => {
      this._config = { ...this._config, subtitle: e.target.value };
      this._emitChange();
    });
    this.shadowRoot.getElementById('ed-default-cnt').addEventListener('change', (e) => {
      this._config = { ...this._config, default_counter: e.target.value };
      this._emitChange();
    });
    this.shadowRoot.getElementById('ed-overload').addEventListener('change', (e) => {
      this._config = { ...this._config, overload_entity: e.target.value.trim() };
      this._emitChange();
    });
    this.shadowRoot.getElementById('ed-switch').addEventListener('change', (e) => {
      this._config = { ...this._config, switch_entity: e.target.value.trim() };
      this._emitChange();
    });
    this.shadowRoot.getElementById('ed-restart').addEventListener('change', (e) => {
      this._config = { ...this._config, restart_entity: e.target.value.trim() };
      this._emitChange();
    });
  }
}

if (!customElements.get('modern-shelly-3em')) {
  customElements.define('modern-shelly-3em', ModernShelly3emCard);
}
if (!customElements.get('modern-shelly-3em-editor')) {
  customElements.define('modern-shelly-3em-editor', ModernShelly3emEditor);
}

window.customCards = window.customCards || [];
if (!window.customCards.some((c) => c.type === 'modern-shelly-3em')) {
  window.customCards.push({
    type: 'modern-shelly-3em',
    name: 'Modern Shelly 3EM',
    description: 'Radiale Shelly-3EM-Energieansicht mit Live-Leistung, animiertem Energiefluss und umschaltbarem Tag/Monat/Jahr-Zähler.',
    preview: true
  });
}
