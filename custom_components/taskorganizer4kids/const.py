"""Constanten voor Taskorganizer4kids."""

DOMAIN = "taskorganizer4kids"
NAAM = "Taskorganizer4kids"

# opties (config entry)
CONF_KINDEREN = "kinderen"          # tekst: "Lotte 6, Mats 9, ..."
CONF_OUDERS = "ouders"              # tekst: "Papa, Mama"
CONF_AGENDA = "agenda"              # calendar-entiteit (optioneel)
CONF_KIOSK_GEBRUIKER = "kiosk_gebruiker"  # naam van de HA-gebruiker op de tablet (optioneel)
CONF_KIOSK_NOTIFY = "kiosk_notify"  # notify-dienst van de HA-app op de tablet, bv. notify.mobile_app_tablet (optioneel)
CONF_KIOSK_ADB = "kiosk_adb"        # media_player van de Android TV-integratie (ADB) op de tablet (optioneel)
CONF_SPREKER = "spreker"            # media_player om op te spreken (optioneel)
CONF_TTS = "tts"                    # tts-entiteit (optioneel, nodig met spreker)
CONF_DASHBOARD = "dashboard"        # pad van het dashboard, bv. /kindertaken
CONF_LAMPEN = "lampen"              # {kind-id: [entiteiten]}

# waar de bestanden komen (relatief t.o.v. /config)
MAP_PACKAGES = "packages/taskorganizer4kids"
SJABLOON = "custom_templates/kindertaken.jinja"
URL_BASIS = "/taskorganizer4kids"
KAART = "kindertaken-card.js"
