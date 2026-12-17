# GAMES TO PKG PS3

Convert compatible games to PS3 packages (.pkg) in your browser or on Windows.

[Open the web app](https://skzezo-ksa.github.io/GAMES-TO-PKG-PS3/) · [Downloads](https://github.com/SKZEZO-KSA/GAMES-TO-PKG-PS3/releases) · [Source code](source/)

## Quick start

1. Open the web app or launch the Windows app.
2. Drop your game anywhere on the page or use the file picker. For a multi-track disc, select the CUE file and all referenced BIN files together.
3. Check the detected title, game ID and version when available. You can edit the title, replace or remove artwork, and preview the result on the XMB.
4. Select **Build PKG**. When conversion finishes, transfer the downloaded package to your PS3 and install it using Package Manager.

## Supported platforms

| Platform | Input formats |
| --- | --- |
| PlayStation (PS1) | ISO, BIN, IMG, CUE |
| PlayStation 2 (PS2) | ISO, BIN, CUE |
| PlayStation Portable (PSP) | ISO — data package only |
| Nintendo DS | NDS |
| NES / Famicom Disk System | NES, FDS |
| Super Nintendo (SNES) | SFC, SMC |
| Game Boy / Game Boy Color / Game Boy Advance | GB, GBC, GBA |
| Mega Drive / Genesis | MD, GEN |
| Master System / Game Gear | SMS, GG |
| PC Engine / TurboGrafx-16 | PCE |
| Neo Geo Pocket / Color | NGP, NGC |
| Virtual Boy | VB |
| WonderSwan / Color | WS, WSC |
| Atari 2600 | A26 |
| Arcade | ZIP (compatible ROM sets) |
| Doom | WAD (IWAD) |
| Quake | PAK |

### Compatibility notes

- **PS1** — A supported multi-track CUE and its BIN files are combined into one PS1 Classics package. Keep the original track filenames.
- **PS2** — The app selects a CONFIG automatically. The latest source build includes two formatted virtual memory cards. Back up existing saves before reinstalling. Compatibility and graphics can vary by game and region.
- **PSP** — The package stores the ISO. It cannot launch the game directly from the XMB.
- **Nintendo DS** — The bundled SalsaDS launcher opens the game from its installation folder. Each ROM gets a content-based installation ID. Use a decrypted NDS dump. Press **L2** to change the screen layout, **R2** for touch input, or **L3 + R3** to toggle performance statistics.

### Inspection and recognition

The app can inspect PKG and PBP files. It recognizes Atari 7800 (A78), Atari Lynx (LNX), CSO and CHD files but cannot convert them. Generic ISO9660 images must contain a supported game to be converted.

## Features

- Local processing and batch conversion
- Automatic game identification and metadata display
- Online cover lookup and custom artwork for ICON0.PNG and PIC1.PNG
- Editable game titles and an XMB preview
- Nine interface languages — English, Arabic, French, German, Spanish, Italian, Portuguese, Russian and Japanese

## Requirements and privacy

Use a modern browser on a computer or phone, or the Windows app. Large disc images require enough free storage for temporary files and the finished package. Installation requires a PS3 with CFW or HEN. Game compatibility varies.

Game files are processed locally. Automatic artwork lookup may send a game title or disc ID to online image providers.

## Credits

Developed by **[SKZEZO](https://github.com/SKZEZO-KSA)** · [Third-party credits and licenses](source/LICENSE-NOTICE.md)

