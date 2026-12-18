# Modern Shelly 3EM

Eine eigenständige Home-Assistant-Custom-Card für den Shelly 3EM: radiale Energieansicht mit Live-Leistung, animiertem Energiefluss und umschaltbarem Tag/Monat/Jahr-Zähler. Gestaltet im Design-System der *Modern Temperature Chart Card*, des *Modern Mehrfach-Dimm-Schalters*, des *Modern Mehrfach-Schalters*, des *Modern Rollo-Schalters* und des *Modern Zeitplans*.

![Modern Shelly 3EM hell](modern-shelly-hell.png)
![Modern Shelly 3EM dunkel](modern-shelly-dunkel.png)

## Funktionen

- **Radiale Ansicht:** Zentrales Shelly-3EM-SVG mit dynamischem LED-Ring und sechs Messwert-Knoten (Phase A/B/C, Kosten/Leistungsfaktor, Einspeisung, Netzbezug).
- **Live-Leistung:** Hauptfokus auf der aktuellen Leistung, ohne Minuszeichen dargestellt („Aus dem Netz" / „Überschuss aus PV").
- **Animierter Energiefluss:** Linien in Rot (Netzbezug) und Grün (PV-Überschuss).
- **Energie-Zähler:** Klickbarer Zähler für Tag / Monat / Jahr, umschaltbar zwischen Bezug und Überschuss.
- **Kopfzeile:** Überlast-Status, Neustart-Button und Geräte-Switch.
- **Dark & Light Mode:** Nutzt die Theme-Variablen von Home Assistant, ohne externe Abhängigkeiten.
- **Visueller UI-Editor:** Überlast-, Switch- und Neustart-Entität direkt in der Oberfläche; die Entity-Listen und Zähler werden im YAML-Editor gepflegt.

## Installation

### Über HACS (Empfohlen)

1. Öffne **HACS** in Home Assistant.
2. Klicke oben rechts auf das **Drei-Punkte-Menü** → **Benutzerdefinierte Repositories**.
3. Trage die Repository-URL ein:
   `https://github.com/timo-reuter/modern-shelly-3em`
4. Wähle als Kategorie **Dashboard** und klicke auf **Hinzufügen**.
5. Suche in HACS nach **Modern Shelly 3EM**, installiere die Karte und lade den Browser neu.

### Manuelle Installation

1. Lade die Datei `modern-shelly-3em.js` aus dem [neuesten Release](https://github.com/timo-reuter/modern-shelly-3em/releases) herunter.
2. Lege sie in deinem Home-Assistant-Ordner unter `/config/www/modern-shelly-3em.js` ab.
3. Füge unter **Einstellungen → Dashboards → Drei-Punkte-Menü → Ressourcen** eine neue Ressource hinzu:
   - **URL:** `/local/modern-shelly-3em.js?v=1.0`
   - **Ressourcentyp:** `JavaScript-Modul`
4. Lade das Dashboard im Browser neu (`Strg + F5` bzw. `Cmd + Shift + R`).

---

## Konfiguration

```yaml
type: custom:modern-shelly-3em
title: "Shelly 3EM · Panau 19"
subtitle: "3-Phasen-Zähler"
default_counter: export
power_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_leistung
  - sensor.shellyem3_c8c9a33e244e_phase_b_leistung
  - sensor.shellyem3_c8c9a33e244e_phase_c_leistung
voltage_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_spannung
  - sensor.shellyem3_c8c9a33e244e_phase_b_spannung
  - sensor.shellyem3_c8c9a33e244e_phase_c_spannung
current_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_stromstarke
  - sensor.shellyem3_c8c9a33e244e_phase_b_stromstarke
  - sensor.shellyem3_c8c9a33e244e_phase_c_stromstarke
pf_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_leistungsfaktor
  - sensor.shellyem3_c8c9a33e244e_phase_b_leistungsfaktor
  - sensor.shellyem3_c8c9a33e244e_phase_c_leistungsfaktor
energy_import_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_energie
  - sensor.shellyem3_c8c9a33e244e_phase_b_energie
  - sensor.shellyem3_c8c9a33e244e_phase_c_energie
energy_export_entities:
  - sensor.shellyem3_c8c9a33e244e_phase_a_energieeinspeisung
  - sensor.shellyem3_c8c9a33e244e_phase_b_energieeinspeisung
  - sensor.shellyem3_c8c9a33e244e_phase_c_energieeinspeisung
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

### Optionen

| Option | Beschreibung |
|---|---|
| `title` | Karten-Titel (Standard: `Shelly 3EM · Panau 19`) |
| `subtitle` | Untertitel (Standard: `3-Phasen-Zähler`) |
| `default_counter` | Startmodus des Zählers: `import` oder `export` (Standard: `export`) |
| `power_entities` | Drei Leistungssensoren (W) für Phase A/B/C |
| `voltage_entities` | Drei Spannungssensoren (V) |
| `current_entities` | Drei Stromsensoren (A) |
| `pf_entities` | Drei Leistungsfaktor-Sensoren |
| `energy_import_entities` | Drei Bezugszähler (kWh) |
| `energy_export_entities` | Drei Einspeisezähler (kWh) |
| `cost_entities` | Optionale Kostensensoren (EUR) |
| `counters` | Zähler für Tag/Monat/Jahr, je Bezug (`import`) und Überschuss (`export`) |
| `overload_entity` | Überlast-Binärsensor |
| `restart_entity` | Neustart-Button |
| `switch_entity` | Geräte-Switch |

Fehlende Listen und Entitäten fallen auf die Standardwerte zurück.

## Hinweise

- Die Karte liest nur Zustände und ruft ausschließlich `button.press` (Neustart) und `switch.toggle` (Geräte-Switch) auf.
- Kein Cloud-Zugriff, keine eigenen Timer, keine externen Abhängigkeiten.

## Lizenz

MIT – siehe [LICENSE](LICENSE).
