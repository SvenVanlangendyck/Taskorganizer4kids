# Taskorganizer4kids

Taakjes, sterren en dagroutines voor kinderen in Home Assistant, gemaakt voor een tablet aan de muur.

- ⭐ **Taakjes en sterren:** vaste taakjes en keuzetaakjes per dagmoment. Elk kind heeft een potje met sterren.
- 🛍️ **Winkel:** sterren inruilen voor beloningen. Er kan ook een flexibele beloning bij, zoals "+15 min schermtijd" per ster.
- 😕 **Strafpuntjes:** een kind duidt zelf aan, een ouder keurt goed.
- 🧭 **Routine:**
  - ochtend- en avondroutine per kind, met uren voor weekdagen en weekend;
  - afspraken uit de agenda (zwemmen, dans, …) komen er vanzelf in;
  - herinneringen worden voorgelezen.
- 😴 **Slapen:** bedtijd en "licht uit". Optioneel gaan de lampen op de kamer vanzelf uit.
- 👪 **Oudermodus met pincode:** taakjes, winkel, routines, weg/thuis-schema (co-ouderschap) en geschiedenis.

De kaart is in het Nederlands.

## Installatie

### 1. Packages aanzetten (eenmalig)

Zet in `configuration.yaml`:

```yaml
homeassistant:
  packages: !include_dir_named packages
```

Staat er al een `packages:`-regel, laat die dan staan. Het moet wel een *map* zijn (`!include_dir_named` of `!include_dir_merge_named`), want de integratie zet haar bestanden in `packages/taskorganizer4kids/`. Herstart daarna Home Assistant.

### 2. Via HACS

1. HACS → ⋮ → **Aangepaste repositories** → `https://github.com/SvenVanlangendyck/Taskorganizer4kids`, type **Integratie**.
2. Zoek **Taskorganizer4kids** → Downloaden → herstart Home Assistant.
3. Instellingen → Apparaten & diensten → **Integratie toevoegen** → Taskorganizer4kids.

### 3. Instellen

| Veld | Uitleg |
|---|---|
| Kinderen | Naam en leeftijd: `Lotte 6, Mats 9, Nora 12`. De leeftijd bepaalt welke standaardtaakjes een kind krijgt. |
| Ouders | Bijvoorbeeld `Mama, Papa`. |
| Pad van het dashboard | Bijvoorbeeld `/kindertaken`, zie stap 4. |
| Agenda | Optioneel. Afspraken met de naam van een kind in de titel komen in de routine van dat kind. |
| Gebruiker op de tablet | Optioneel. Alleen voor die gebruiker springt de kaart vanzelf naar Routine/Slapen en toont ze meldingen. |
| HA-app op de tablet | Optioneel. `notify.mobile_app_…` van de tablet zet het scherm aan en leest herinneringen voor. |
| Tablet via ADB | Optioneel. Zet het scherm aan via de Android TV-integratie. |
| Speaker + spraakdienst | Optioneel. Herinneringen op een speaker (`tts.speak`). |

Na **Configureren** kun je ook per kind de **lampen** kiezen voor "licht uit".

Kinderen toevoegen of verwijderen gaat via Configureren. De integratie maakt dan de sensoren per kind opnieuw aan.

### 4. Dashboard

Maak een dashboard met het pad uit stap 3, bijvoorbeeld `kindertaken`, met drie tabbladen:

```yaml
views:
  - title: Taakjes
    path: taakjes
    panel: true
    cards:
      - type: custom:kindertaken-card
  - title: Routine
    path: routine
    panel: true
    cards:
      - type: custom:kindertaken-card
        scherm: routine
  - title: Slapen
    path: slapen
    panel: true
    cards:
      - type: custom:kindertaken-card
        scherm: slapen
```

De kaart wordt door de integratie zelf geladen. Je hoeft geen resource toe te voegen.

### Tablet

- Gebruik de **Home Assistant-app** op de tablet en meld je aan met een eigen gebruiker, bijvoorbeeld "Tablet". Kies die gebruiker in stap 3.
- Zet in de app **"scherm aan houden"** en de meldingscommando's aan (Instellingen → Companion-app). Dan kan HA het scherm aanzetten (`command_screen_on`) en tekst voorlezen (`TTS`).

## Wat de integratie doet

- Ze schrijft bij installatie, update en elke wijziging van de opties `packages/taskorganizer4kids/*.yaml` en `custom_templates/kindertaken.jinja`, en herlaadt die. **Pas die bestanden niet met de hand aan**: ze worden overschreven.
- Alle gegevens (taakjes, sterren, geschiedenis) staan in de sensoren `sensor.kindertaken*` en blijven bewaard bij updates.
- Verwijder je de integratie, dan verdwijnen ook de bestanden en de sensoren.

## Updates

HACS meldt een nieuwe versie. Na Downloaden en een herstart worden de bestanden vanzelf bijgewerkt.
