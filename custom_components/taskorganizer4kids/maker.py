"""Maakt de YAML-pakketten van Taskorganizer4kids uit de sjablonen in bestanden/ en de gekozen opties.

Puur Python (geen Home Assistant nodig), zodat het ook buiten HA te testen is: zie tests/test_maker.py.
"""
from __future__ import annotations

import json
import re
import unicodedata
from pathlib import Path

BESTANDEN = Path(__file__).parent / "bestanden"
PER_KIND = re.compile(r"  # @@PER_KIND[^\n]*\n(.*?)  # @@EINDE_PER_KIND\n", re.S)


def slug(tekst: str) -> str:
    """Zoals homeassistant.util.slugify: 'Zoë-Anne' → 'zoe_anne' (entity-id's volgen hieruit)."""
    t = unicodedata.normalize("NFKD", str(tekst)).encode("ascii", "ignore").decode().lower()
    t = re.sub(r"[^a-z0-9]+", "_", t).strip("_")
    return t or "kind"


def lees_kinderen(tekst: str) -> list[dict]:
    """'Lotte 6, Mats 9' → [{'id': 'lotte', 'naam': 'Lotte', 'leeftijd': 6}, ...] (leeftijd optioneel, standaard 8)."""
    uit: list[dict] = []
    for deel in re.split(r"[,;\n]+", tekst or ""):
        deel = deel.strip()
        if not deel:
            continue
        m = re.match(r"^(.*?)[\s:]+(\d{1,2})$", deel)
        naam, leeftijd = (m.group(1).strip(), int(m.group(2))) if m else (deel, 8)
        kid = slug(naam)
        basis, n = kid, 2
        while any(k["id"] == kid for k in uit):
            kid, n = f"{basis}_{n}", n + 1
        uit.append({"id": kid, "naam": naam, "leeftijd": leeftijd})
    return uit


def lees_ouders(tekst: str) -> list[str]:
    return [x.strip() for x in re.split(r"[,;&\n]+|\sen\s", tekst or "") if x.strip()]


def maak_pakketten(opties: dict) -> dict[str, str]:
    """Geeft {bestandsnaam: inhoud} voor de map packages/taskorganizer4kids/."""
    kinderen = lees_kinderen(opties.get("kinderen", ""))
    agenda = opties.get("agenda") or "calendar.geen_agenda"
    uit: dict[str, str] = {}
    for bron in sorted((BESTANDEN / "packages").glob("*.yaml")):
        s = bron.read_text(encoding="utf-8")

        def herhaal(m: re.Match) -> str:
            blok = m.group(1)
            return "".join(
                blok.replace("__ID__", k["id"]).replace("__NAAM__", k["naam"]) + "\n" for k in kinderen
            )

        s = PER_KIND.sub(herhaal, s)
        if opties.get("agenda"):
            s = s.replace("__AGENDA__", agenda)
        else:
            s = zonder_agenda(s)
        uit[bron.name] = s
    uit["kindertaken_config.yaml"] = maak_config(opties, kinderen)
    return uit


AGENDA_WEG = {"kindertaken_weg_agenda", "kindertaken_hobby", "kindertaken_agenda_vernieuwen"}
GET_EVENTS_AG = re.compile(r"      - action: calendar\.get_events\n(?:        .*\n)*?        response_variable: ag\n")


def zonder_agenda(tekst: str) -> str:
    """Geen agenda gekozen: wat enkel met een agenda zin heeft weglaten (anders fouten in het logboek).
    Blijft: alles met de agenda als optie ("stap te laat" zonder agenda = vaste uren)."""
    import yaml

    if "__AGENDA__" not in tekst and "calendar." not in tekst:
        return tekst
    tekst = GET_EVENTS_AG.sub("", tekst)  # stap te laat: geen agenda ophalen (ag niet gedefinieerd = geen afspraken)
    d = yaml.safe_load(tekst) or {}
    if isinstance(d.get("automation"), list):
        d["automation"] = [x for x in d["automation"] if x.get("id") not in AGENDA_WEG]
    if isinstance(d.get("template"), list):
        d["template"] = [x for x in d["template"] if "calendar.get_events" not in str(x)]
    d = {k: v for k, v in d.items() if v not in ([], {}, None)}
    uit = yaml.safe_dump(d, allow_unicode=True, sort_keys=False, width=4096).replace("__AGENDA__", "")
    assert "calendar." not in uit, "agenda-onderdeel vergeten"
    return "# Zonder agenda: onderdelen met een agenda weggelaten (kies een agenda via Configureren).\n" + uit


def maak_config(opties: dict, kinderen: list[dict] | None = None) -> str:
    """sensor.kindertaken_config (voor de kaart en de pakketten) + script.kindertaken_zeg en script.kindertaken_wek."""
    kinderen = kinderen if kinderen is not None else lees_kinderen(opties.get("kinderen", ""))
    dash = (opties.get("dashboard") or "/kindertaken").rstrip("/")
    if not dash.startswith("/"):
        dash = "/" + dash
    lampen = {k: v for k, v in (opties.get("lampen") or {}).items() if v}
    cfg = {
        "kinderen": kinderen,
        "ouders": lees_ouders(opties.get("ouders", "")),
        "agenda": opties.get("agenda") or "",
        "kiosk_gebruiker": opties.get("kiosk_gebruiker") or "",
        "lampen": lampen,
        "bedtijd_sensor": "binary_sensor.kindertaken_bedtijd",
        "paden": {
            "taakjes": f"{dash}/taakjes",
            "routine": f"{dash}/routine",
            "slapen": f"{dash}/slapen",
            "terug": f"{dash}/taakjes",
        },
    }
    # dict/list-attributen als JSON-tekst → in het sjabloon terug omzetten met from_json
    def waarde(v) -> str:
        if isinstance(v, (dict, list)):
            jinja = "{{ " + json.dumps(json.dumps(v, ensure_ascii=False), ensure_ascii=False) + " | from_json }}"
        else:
            jinja = str(v)
        return "'" + jinja.replace("'", "''") + "'"

    attr = "\n".join(f"          {k}: {waarde(v)}" for k, v in cfg.items())

    # 🔊 spreken: HA-app op de tablet (TTS-melding) en/of een speaker met een tts-entiteit
    zeg: list[str] = []
    if opties.get("kiosk_notify"):
        zeg.append(
            f"""      - action: {opties['kiosk_notify']}
        continue_on_error: true
        data:
          message: TTS
          data:
            tts_text: "{{{{ tekst }}}}"
            media_stream: music_stream"""
        )
    if opties.get("spreker") and opties.get("tts"):
        zeg.append(
            f"""      - action: tts.speak
        continue_on_error: true
        target:
          entity_id: {opties['tts']}
        data:
          media_player_entity_id: {opties['spreker']}
          message: "{{{{ tekst }}}}"
          cache: true"""
        )
    if not zeg:
        zeg.append('      - stop: "Geen spreker ingesteld"')

    # 📱 scherm van de tablet aanzetten
    wek: list[str] = []
    if opties.get("kiosk_notify"):
        wek.append(
            f"""      - action: {opties['kiosk_notify']}
        continue_on_error: true
        data:
          message: command_screen_on"""
        )
    if opties.get("kiosk_adb"):
        wek.append(
            f"""      - action: androidtv.adb_command
        continue_on_error: true
        target:
          entity_id: {opties['kiosk_adb']}
        data:
          command: "input keyevent 224\""""
        )
    if not wek:
        wek.append('      - stop: "Geen tablet ingesteld"')

    return f"""# Gemaakt door de integratie Taskorganizer4kids — NIET met de hand aanpassen (wordt overschreven).
# Wijzigen: Instellingen → Apparaten & diensten → Taskorganizer4kids → Configureren.
template:
  - sensor:
      - name: Kindertaken config
        unique_id: kindertaken_config
        icon: mdi:cog
        state: "{len(kinderen)}"
        attributes:
{attr}
  # 😴 bedtijd: 30 s aan bij event kindertaken_bedtijd (de tablet springt naar het tabblad Slapen)
  - triggers:
      - trigger: event
        event_type: kindertaken_bedtijd
    binary_sensor:
      - name: Kindertaken bedtijd
        unique_id: kindertaken_bedtijd
        state: "true"
        auto_off: "00:00:30"
        attributes:
          kinderen: "{{{{ trigger.event.data.kinderen | default([]) }}}}"

script:
  kindertaken_zeg:
    alias: Kindertaken zeg
    icon: mdi:account-voice
    mode: queued
    max: 5
    fields:
      tekst:
        description: Wat er gezegd wordt
        required: true
        selector:
          text:
    sequence:
{chr(10).join(zeg)}

  kindertaken_wek:
    alias: Kindertaken tablet wekken
    icon: mdi:tablet
    mode: single
    max_exceeded: silent
    sequence:
{chr(10).join(wek)}
"""
