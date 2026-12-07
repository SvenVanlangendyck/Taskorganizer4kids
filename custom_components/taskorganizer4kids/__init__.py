"""Taskorganizer4kids — taakjes, sterren en routines voor kinderen op een tablet.

De integratie schrijft bij installatie, update en elke wijziging van de opties:
  - packages/taskorganizer4kids/*.yaml   (sensoren, scripts en automatiseringen, per kind gegenereerd)
  - custom_templates/kindertaken.jinja
en laadt de kaart custom:kindertaken-card vanzelf in elk dashboard (geen resource nodig).
De gegevens van het gezin (taakjes, sterren, geschiedenis) staan in de sensoren zelf, niet in die bestanden.
"""
from __future__ import annotations

import hashlib
import json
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


def _packages_aan(config_map: str) -> bool:
    try:
        tekst = (Path(config_map) / "configuration.yaml").read_text(encoding="utf-8")
    except OSError:
        return False
    return any(r.strip().startswith("packages:") and not r.strip().startswith("#") for r in tekst.splitlines())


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


async def _kaart(hass: HomeAssistant) -> None:
    if hass.data.get(f"{DOMAIN}_kaart"):
        return
    hass.data[f"{DOMAIN}_kaart"] = True
    await hass.http.async_register_static_paths([StaticPathConfig(URL_BASIS, str(BESTANDEN), True)])
    inhoud = await hass.async_add_executor_job((BESTANDEN / KAART).read_bytes)
    add_extra_js_url(hass, f"{URL_BASIS}/{KAART}?v={hashlib.sha1(inhoud).hexdigest()[:10]}")


async def async_setup_entry(hass: HomeAssistant, entry: ConfigEntry) -> bool:
    opties = {**entry.data, **entry.options}
    await _kaart(hass)
    veranderd = await hass.async_add_executor_job(_schrijf, hass.config.path(), opties)
    if not await hass.async_add_executor_job(_packages_aan, hass.config.path()):
        ir.async_create_issue(
            hass, DOMAIN, "packages_uit", is_fixable=False, severity=ir.IssueSeverity.ERROR,
            translation_key="packages_uit", learn_more_url="https://github.com/SvenVanlangendyck/Taskorganizer4kids#installatie",
        )
    else:
        ir.async_delete_issue(hass, DOMAIN, "packages_uit")
        if veranderd:
            if hass.state is CoreState.running:
                await _herlaad(hass)
            else:
                async def _na_start(_event) -> None:
                    await _herlaad(hass)

                hass.bus.async_listen_once(EVENT_HOMEASSISTANT_STARTED, _na_start)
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
