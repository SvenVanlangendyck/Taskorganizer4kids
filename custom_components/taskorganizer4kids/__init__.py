"""Taskorganizer4kids — taakjes, sterren en routines voor kinderen op een tablet.

De integratie schrijft bij installatie, update en elke wijziging van de opties:
  - packages/taskorganizer4kids/*.yaml   (sensoren, scripts en automatiseringen, per kind gegenereerd)
  - custom_templates/kindertaken.jinja
en laadt de kaart custom:kindertaken-card vanzelf in elk dashboard (geen resource nodig).
De gegevens van het gezin (taakjes, sterren, geschiedenis) staan in de sensoren zelf, niet in die bestanden.
"""
from __future__ import annotations

import hashlib
import logging
import shutil
from pathlib import Path

from homeassistant.components.frontend import add_extra_js_url
from homeassistant.components.http import StaticPathConfig
from homeassistant.config_entries import ConfigEntry
from homeassistant.const import EVENT_HOMEASSISTANT_STARTED
from homeassistant.core import CoreState, HomeAssistant
from homeassistant.helpers import issue_registry as ir

from .const import DOMAIN, KAART, MAP_PACKAGES, SJABLOON, URL_BASIS
from .maker import BESTANDEN, maak_pakketten

_LOGGER = logging.getLogger(__name__)


def _schrijf(config_map: str, opties: dict) -> bool:
    """Schrijft de pakketten en het sjabloon; True als er iets veranderde."""
    basis = Path(config_map)
    veranderd = False
    doel = basis / MAP_PACKAGES
    doel.mkdir(parents=True, exist_ok=True)
    nieuw = maak_pakketten(opties)
    for naam, inhoud in nieuw.items():
        f = doel / naam
        if not f.exists() or f.read_text(encoding="utf-8") != inhoud:
            f.write_text(inhoud, encoding="utf-8")
            veranderd = True
    for f in doel.glob("*.yaml"):  # oude bestanden die niet meer bestaan
        if f.name not in nieuw:
            f.unlink()
            veranderd = True
    sj = basis / SJABLOON
    sj.parent.mkdir(parents=True, exist_ok=True)
    bron = (BESTANDEN / "kindertaken.jinja").read_text(encoding="utf-8")
    if not sj.exists() or sj.read_text(encoding="utf-8") != bron:
        sj.write_text(bron, encoding="utf-8")
        veranderd = True
    return veranderd


def _packages_stand(config_map: str) -> str:
    """'ok' (!include_dir_named), 'merge' (!include_dir_merge_named: werkt niet met deze bestanden), of 'uit'."""
    try:
        tekst = (Path(config_map) / "configuration.yaml").read_text(encoding="utf-8")
    except OSError:
        return "uit"
    for r in tekst.splitlines():
        r = r.split("#", 1)[0].strip()
        if r.startswith("packages:"):
            if "!include_dir_merge_named" in r:
                return "merge"
            return "ok" if "!include_dir_named" in r else "uit"
    return "uit"


def _verwijder(config_map: str) -> None:
    basis = Path(config_map)
    shutil.rmtree(basis / MAP_PACKAGES, ignore_errors=True)
    (basis / SJABLOON).unlink(missing_ok=True)


async def _herlaad(hass: HomeAssistant) -> None:
    for domein, dienst in (
        ("homeassistant", "reload_custom_templates"),
        ("template", "reload"),
        ("script", "reload"),
        ("automation", "reload"),
    ):
        if hass.services.has_service(domein, dienst):
            try:
                await hass.services.async_call(domein, dienst, blocking=True)
            except Exception as err:  # noqa: BLE001 — herladen mag de setup niet breken
                _LOGGER.warning("Herladen %s.%s mislukt: %s", domein, dienst, err)


async def _kaart(hass: HomeAssistant) -> str:
    """Kaart serveren en in elk dashboard laden; geeft de URL (met versie tegen de cache)."""
    if not hass.data.get(f"{DOMAIN}_kaart"):
        await hass.http.async_register_static_paths([StaticPathConfig(URL_BASIS, str(BESTANDEN), False)])
        inhoud = await hass.async_add_executor_job((BESTANDEN / KAART).read_bytes)
        hass.data[f"{DOMAIN}_kaart"] = f"{URL_BASIS}/{KAART}?v={hashlib.sha1(inhoud).hexdigest()[:10]}"
        add_extra_js_url(hass, hass.data[f"{DOMAIN}_kaart"])
    return hass.data[f"{DOMAIN}_kaart"]


async def _resource(hass: HomeAssistant, url: str) -> None:
    """Kaart ook als dashboard-resource (opslagmodus): werkt ook als extra_module_url niet geladen wordt."""
    try:
        from homeassistant.components.lovelace.const import LOVELACE_DATA  # noqa: PLC0415

        data = hass.data.get(LOVELACE_DATA)
        res = getattr(data, "resources", None)
    except ImportError:  # oudere HA
        data = hass.data.get("lovelace")
        res = data.get("resources") if isinstance(data, dict) else None
    if res is None or not hasattr(res, "async_create_item"):
        return  # YAML-modus: dan volstaat extra_module_url
    try:
        if not getattr(res, "loaded", True):
            await res.async_load()
            res.loaded = True
        basis = url.split("?")[0]
        for item in res.async_items():
            if str(item.get("url", "")).split("?")[0] == basis:
                if item.get("url") != url:
                    await res.async_update_item(item["id"], {"res_type": "module", "url": url})
                return
        await res.async_create_item({"res_type": "module", "url": url})
    except Exception as err:  # noqa: BLE001
        _LOGGER.warning("Kaart niet als resource geregistreerd: %s", err)


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    opties = {**entry.data, **entry.options}
    url = await _kaart(hass)
    stand = await hass.async_add_executor_job(_packages_stand, hass.config.path())
    for sleutel in ("packages_uit", "packages_merge", "herstart_nodig"):
        ir.async_delete_issue(hass, DOMAIN, sleutel)
    if stand != "ok":
        ir.async_create_issue(
            hass, DOMAIN, "packages_merge" if stand == "merge" else "packages_uit", is_fixable=False,
            severity=ir.IssueSeverity.ERROR, translation_key="packages_merge" if stand == "merge" else "packages_uit",
            learn_more_url="https://github.com/SvenVanlangendyck/Taskorganizer4kids#installatie",
        )
        return True
    veranderd = await hass.async_add_executor_job(_schrijf, hass.config.path(), opties)

    async def _klaar(_event=None) -> None:
        await _resource(hass, url)
        # ook herladen als de bestanden er al stonden maar HA ze nog niet inlas (script ontbreekt)
        if veranderd or hass.states.get("script.kindertaken_opslaan") is None:
            await _herlaad(hass)
        if hass.states.get("script.kindertaken_opslaan") is None:
            ir.async_create_issue(
                hass, DOMAIN, "herstart_nodig", is_fixable=False, severity=ir.IssueSeverity.WARNING,
                translation_key="herstart_nodig",
            )

    if hass.state is CoreState.running:
        await _klaar()
    else:
        entry.async_on_unload(hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, _klaar))
    entry.async_on_unload(entry.add_update_listener(_opties_gewijzigd))
    return True


async def _opties_gewijzigd(hass: HomeAssistant, entry: ConfigEntry) -> None:
    await hass.config_entries.async_reload(entry.entry_id)


async def async_unload_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    return True


async def async_remove_entry(hass: HomeAssistant, entry: ConfigEntry) -> None:
    """Integratie verwijderd: bestanden weg (de sensoren met de gegevens verdwijnen na herladen)."""
    await hass.async_add_executor_job(_verwijder, hass.config.path())
    await _herlaad(hass)
