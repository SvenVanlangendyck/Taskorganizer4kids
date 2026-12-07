"""Instellingenvenster van Taskorganizer4kids."""
from __future__ import annotations

from typing import Any

import voluptuous as vol

from homeassistant.config_entries import ConfigEntry, ConfigFlow, OptionsFlow
from homeassistant.core import HomeAssistant, callback
from homeassistant.helpers import selector

from .const import (
    CONF_AGENDA, CONF_DASHBOARD, CONF_KINDEREN, CONF_KIOSK_ADB, CONF_KIOSK_GEBRUIKER, CONF_KIOSK_NOTIFY,
    CONF_LAMPEN, CONF_OUDERS, CONF_SPREKER, CONF_TTS, DOMAIN, NAAM,
)
from .maker import lees_kinderen

OPTIONEEL = [CONF_AGENDA, CONF_KIOSK_GEBRUIKER, CONF_KIOSK_NOTIFY, CONF_KIOSK_ADB, CONF_SPREKER, CONF_TTS]


def _notify_diensten(hass: HomeAssistant) -> list[str]:
    return sorted(f"notify.{d}" for d in hass.services.async_services().get("notify", {}) if d.startswith("mobile_app_"))


def _schema(hass: HomeAssistant, w: dict[str, Any], gebruikers: list[str]) -> vol.Schema:
    def opt(sleutel: str):
        return vol.Optional(sleutel, description={"suggested_value": w.get(sleutel)})

    return vol.Schema({
        vol.Required(CONF_KINDEREN, default=w.get(CONF_KINDEREN, "")): selector.TextSelector(
            selector.TextSelectorConfig(multiline=True)),
        vol.Optional(CONF_OUDERS, default=w.get(CONF_OUDERS, "Mama, Papa")): str,
        vol.Optional(CONF_DASHBOARD, default=w.get(CONF_DASHBOARD, "/kindertaken")): str,
        opt(CONF_AGENDA): selector.EntitySelector(selector.EntitySelectorConfig(domain="calendar")),
        opt(CONF_KIOSK_GEBRUIKER): selector.SelectSelector(selector.SelectSelectorConfig(
            options=gebruikers, custom_value=True, mode=selector.SelectSelectorMode.DROPDOWN)),
        opt(CONF_KIOSK_NOTIFY): selector.SelectSelector(selector.SelectSelectorConfig(
            options=_notify_diensten(hass), custom_value=True, mode=selector.SelectSelectorMode.DROPDOWN)),
        opt(CONF_KIOSK_ADB): selector.EntitySelector(selector.EntitySelectorConfig(domain="media_player", integration="androidtv")),
        opt(CONF_SPREKER): selector.EntitySelector(selector.EntitySelectorConfig(domain="media_player")),
        opt(CONF_TTS): selector.EntitySelector(selector.EntitySelectorConfig(domain="tts")),
    })


async def _gebruikersnamen(hass: HomeAssistant) -> list[str]:
    return sorted(u.name for u in await hass.auth.async_get_users() if u.name and not u.system_generated)


def _controle(invoer: dict[str, Any]) -> dict[str, str]:
    fouten: dict[str, str] = {}
    if not lees_kinderen(invoer.get(CONF_KINDEREN, "")):
        fouten[CONF_KINDEREN] = "geen_kinderen"
    if bool(invoer.get(CONF_SPREKER)) != bool(invoer.get(CONF_TTS)):
        fouten["base"] = "spreker_tts"
    return fouten


def _schoon(invoer: dict[str, Any]) -> dict[str, Any]:
    uit = dict(invoer)
    for k in OPTIONEEL:
        if not uit.get(k):
            uit.pop(k, None)
    return uit


class Taskorganizer4kidsFlow(ConfigFlow, domain=DOMAIN):
    VERSION = 1

    async def async_step_user(self, user_input: dict[str, Any] | None = None):
        if self._async_current_entries():
            return self.async_abort(reason="al_ingesteld")
        fouten: dict[str, str] = {}
        if user_input is not None:
            fouten = _controle(user_input)
            if not fouten:
                return self.async_create_entry(title=NAAM, data=_schoon(user_input))
        return self.async_show_form(
            step_id="user", errors=fouten,
            data_schema=_schema(self.hass, user_input or {}, await _gebruikersnamen(self.hass)),
        )

    @staticmethod
    @callback
    def async_get_options_flow(config_entry: ConfigEntry) -> OptionsFlow:
        return Taskorganizer4kidsOpties()


class Taskorganizer4kidsOpties(OptionsFlow):
    """Configureren: dezelfde velden, daarna (optioneel) de lampen per kind."""

    def __init__(self) -> None:
        self._nieuw: dict[str, Any] = {}

    def _huidig(self) -> dict[str, Any]:
        return {**self.config_entry.data, **self.config_entry.options}

    async def async_step_init(self, user_input: dict[str, Any] | None = None):
        fouten: dict[str, str] = {}
        if user_input is not None:
            fouten = _controle(user_input)
            if not fouten:
                self._nieuw = _schoon(user_input)
                return await self.async_step_lampen()
        return self.async_show_form(
            step_id="init", errors=fouten,
            data_schema=_schema(self.hass, user_input or self._huidig(), await _gebruikersnamen(self.hass)),
        )

    async def async_step_lampen(self, user_input: dict[str, Any] | None = None):
        kinderen = lees_kinderen(self._nieuw.get(CONF_KINDEREN, ""))
        if user_input is not None:
            lampen = {k["id"]: user_input.get(k["id"]) or [] for k in kinderen}
            return self.async_create_entry(data={**self._nieuw, CONF_LAMPEN: {k: v for k, v in lampen.items() if v}})
        oud = self._huidig().get(CONF_LAMPEN) or {}
        schema = vol.Schema({
            vol.Optional(k["id"], description={"suggested_value": oud.get(k["id"])}): selector.EntitySelector(
                selector.EntitySelectorConfig(domain=["light", "switch"], multiple=True))
            for k in kinderen
        })
        return self.async_show_form(
            step_id="lampen", data_schema=schema,
            description_placeholders={"kinderen": ", ".join(k["naam"] for k in kinderen)},
        )
