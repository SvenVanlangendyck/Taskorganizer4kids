"""Tests: instellingenvenster, bestanden schrijven, en of HA de gegenereerde pakketten echt laadt."""
from __future__ import annotations

from pathlib import Path

from unittest.mock import AsyncMock, patch

import pytest
from homeassistant import config_entries
from homeassistant.core import HomeAssistant
from homeassistant.data_entry_flow import FlowResultType
from homeassistant.setup import async_setup_component
from pytest_homeassistant_custom_component.common import MockConfigEntry

from custom_components.taskorganizer4kids.const import DOMAIN
from custom_components.taskorganizer4kids.maker import maak_pakketten

KINDEREN = "Lotte 6, Mats 9, Zoë-Anne 11, Jules 4, Nora 13, Mats 7"


@pytest.fixture(autouse=True)
def _aangepast(enable_custom_integrations, hass):
    # frontend/http bestaan niet in de testomgeving: als geladen markeren, de kaart niet registreren
    hass.config.components.update({"frontend", "http"})
    with patch("custom_components.taskorganizer4kids._kaart", AsyncMock()):
        yield


@pytest.fixture
def expected_lingering_timers() -> bool:
    return True  # auto_off- en time_pattern-timers van de pakketten


async def test_flow_maakt_entry(hass: HomeAssistant) -> None:
    res = await hass.config_entries.flow.async_init(DOMAIN, context={"source": config_entries.SOURCE_USER})
    assert res["type"] is FlowResultType.FORM
    res = await hass.config_entries.flow.async_configure(res["flow_id"], {"kinderen": "", "ouders": "Mama", "dashboard": "/k"})
    assert res["errors"] == {"kinderen": "geen_kinderen"}
    res = await hass.config_entries.flow.async_configure(res["flow_id"], {"kinderen": KINDEREN, "ouders": "Mama, Papa", "dashboard": "/kindertaken"})
    assert res["type"] is FlowResultType.CREATE_ENTRY
    assert res["data"]["kinderen"] == KINDEREN


async def test_setup_schrijft_bestanden(hass: HomeAssistant) -> None:
    Path(hass.config.path("configuration.yaml")).write_text("homeassistant:\n  packages: !include_dir_named packages\n")
    entry = MockConfigEntry(domain=DOMAIN, data={"kinderen": KINDEREN, "ouders": "Mama, Papa", "dashboard": "/kindertaken"})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    map_ = Path(hass.config.path("packages/taskorganizer4kids"))
    namen = sorted(f.name for f in map_.glob("*.yaml"))
    assert "kindertaken_config.yaml" in namen and "kindertaken.yaml" in namen
    assert Path(hass.config.path("custom_templates/kindertaken.jinja")).exists()


async def test_ha_laadt_de_pakketten(hass: HomeAssistant) -> None:
    """De gegenereerde YAML door de echte template/script/automation-integraties halen."""
    import yaml

    pak = maak_pakketten({"kinderen": KINDEREN, "ouders": "Mama, Papa", "agenda": "calendar.gezin",
                          "kiosk_notify": "notify.mobile_app_tablet", "lampen": {"lotte": ["light.kamer_lotte"]}})
    samen: dict = {"template": [], "script": {}, "automation": []}
    for inhoud in pak.values():
        d = yaml.safe_load(inhoud)
        samen["template"] += d.get("template", [])
        samen["script"].update(d.get("script", {}))
        samen["automation"] += d.get("automation", [])
    for domein in ("template", "script", "automation"):
        assert await async_setup_component(hass, domein, {domein: samen[domein]}), domein
    await hass.async_block_till_done()
    ids = hass.states.async_entity_ids()
    for kid in ("lotte", "mats", "zoe_anne", "jules", "nora", "mats_2"):
        hass.bus.async_fire("kindertaken_punten_opslaan", {"kind": kid, "stand": {"punten": 3, "totaal": 5, "versie": 1}})
    hass.bus.async_fire("kindertaken_instellingen_opslaan", {"instellingen": {"versie": 1, "kinderen": []}})
    await hass.async_block_till_done()
    assert hass.states.get("sensor.kindertaken_punten_zoe_anne").state == "3"
    assert hass.states.get("sensor.kindertaken_punten_mats_2").state == "3"
    cfg = hass.states.get("sensor.kindertaken_config")
    assert cfg.state == "6"
    assert [k["naam"] for k in cfg.attributes["kinderen"]][2] == "Zoë-Anne"
    assert cfg.attributes["lampen"] == {"lotte": ["light.kamer_lotte"]}
    assert "script.kindertaken_zeg" in ids and "script.kindertaken_wek" in ids
    autos = [e for e in ids if e.startswith("automation.")]
    assert len(autos) >= 8, autos
    for a in autos:
        assert hass.states.get(a).state == "on", a


async def test_opties_met_lampen(hass: HomeAssistant) -> None:
    Path(hass.config.path("configuration.yaml")).write_text("homeassistant:\n  packages: !include_dir_named packages\n")
    entry = MockConfigEntry(domain=DOMAIN, data={"kinderen": "Lotte 6, Mats 9", "ouders": "Mama", "dashboard": "/kindertaken"})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    res = await hass.config_entries.options.async_init(entry.entry_id)
    assert res["step_id"] == "init"
    res = await hass.config_entries.options.async_configure(res["flow_id"], {"kinderen": "Lotte 6, Mats 9, Nora 12", "ouders": "Mama", "dashboard": "/kindertaken"})
    assert res["step_id"] == "lampen"
    res = await hass.config_entries.options.async_configure(res["flow_id"], {"lotte": ["light.kamer_lotte"]})
    assert res["type"] is FlowResultType.CREATE_ENTRY
    await hass.async_block_till_done()
    assert entry.options["lampen"] == {"lotte": ["light.kamer_lotte"]}
    cfg = Path(hass.config.path("packages/taskorganizer4kids/kindertaken_config.yaml")).read_text()
    assert "Nora" in cfg and "light.kamer_lotte" in cfg


async def test_toevoegen_terwijl_ha_draait(hass: HomeAssistant) -> None:
    """Scenario van een echte installatie: HA draait al met script/template/automation, daarna de integratie toevoegen."""
    Path(hass.config.path("configuration.yaml")).write_text(
        "homeassistant:\n  packages: !include_dir_named packages\nscript:\nautomation:\ntemplate:\n")
    for domein in ("homeassistant", "script", "automation", "template"):
        assert await async_setup_component(hass, domein, {})
    await hass.async_start()
    await hass.async_block_till_done()
    entry = MockConfigEntry(domain=DOMAIN, data={"kinderen": KINDEREN, "ouders": "Mama", "dashboard": "/kindertaken"})
    entry.add_to_hass(hass)
    assert await hass.config_entries.async_setup(entry.entry_id)
    await hass.async_block_till_done()
    assert hass.states.get("script.kindertaken_opslaan") is not None
    assert hass.states.get("script.kindertaken_instellingen_opslaan") is not None
