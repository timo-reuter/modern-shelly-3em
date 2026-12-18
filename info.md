# Modern Shelly 3EM

Eine eigenständige Home-Assistant-Custom-Card für den Shelly 3EM: radiale Energieansicht mit Live-Leistung, animiertem Energiefluss und umschaltbarem Tag/Monat/Jahr-Zähler. Im Design-System der *Modern Temperature Chart Card*, des *Modern Mehrfach-Dimm-Schalters*, des *Modern Mehrfach-Schalters*, des *Modern Rollo-Schalters* und des *Modern Zeitplans*.

![Modern Shelly 3EM hell](https://raw.githubusercontent.com/timo-reuter/modern-shelly-3em/main/modern-shelly-hell.png)
![Modern Shelly 3EM dunkel](https://raw.githubusercontent.com/timo-reuter/modern-shelly-3em/main/modern-shelly-dunkel.png)

## Highlights

- **Radiale Ansicht:** Zentrales Shelly-3EM-SVG mit LED-Ring und sechs Messwert-Knoten (Phase A/B/C, Kosten/Leistungsfaktor, Einspeisung, Netzbezug).
- **Live-Leistung ohne Minuszeichen:** „Aus dem Netz" oder „Überschuss aus PV".
- **Animierter Energiefluss:** Rot für Netzbezug, Grün für PV-Überschuss.
- **Energie-Zähler:** Tag / Monat / Jahr, umschaltbar zwischen Bezug und Überschuss.
- **Kopfzeile:** Überlast-Status, Neustart-Button, Geräte-Switch.
- **Dark & Light Mode + UI-Editor.**

## Beispiel-Konfiguration

```yaml
type: custom:modern-shelly-3em
title: "Shelly 3EM · Panau 19"
default_counter: export
power_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_leistung
  - sensor.shellyem3_c8c9a33e244e_phase_b_leistung
  - sensor.shellyem3_c8c9a33e244e_phase_c_leistung
counters:
  import:
    day: sensor.netzbezug_tagesverbrauch
    month: sensor.netzbezug_monatsverbrauch
    year: sensor.netzbezug_jahresverbrauch
  export:
    day: sensor.netzeinspeisung_tagesverbrauch
    month: sensor.netzeinspeisung_monatsverbrauch
    year: sensor.netzeinspeisung_jahresverbrauch
overload_entity: binary_sensor.shelly_panau_19_shellyem3_c8c9a33e244e_uberlast
restart_entity: button.shelly_panau_19_shellyem3_c8c9a33e244e_neu_starten
switch_entity: switch.shelly_panau_19_shellyem3_c8c9a33e244e
```

Fehlende Listen und Entitäten fallen auf die Standardwerte zurück. Vollständige Beschreibung siehe README.
