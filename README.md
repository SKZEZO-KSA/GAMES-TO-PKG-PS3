[README.md](https://github.com/user-attachments/files/36368744/README.md)
# GAMES TO PKG PS3

Browser-based and Windows toolkit for converting compatible games into PlayStation 3 PKG packages, inspecting game files and customizing XMB artwork.

[**Launch Web App**](https://skzezo-ksa.github.io/GAMES-TO-PKG-PS3/) · [**Releases**](https://github.com/SKZEZO-KSA/GAMES-TO-PKG-PS3/releases) · [**Source Code**](source/)

## Supported Platforms

| Platform | Input | Output |
| --- | --- | --- |
| PlayStation (PS1) | ISO, BIN, IMG, CUE/BIN | PS1 Classics PKG |
| PlayStation 2 (PS2) | ISO, BIN, supported CUE/BIN | PS2 Classics PKG |
| PlayStation Portable (PSP) | ISO | Data PKG only |
| NES / Famicom Disk System | NES, FDS | RetroXMB PKG |
| SNES | SFC, SMC | RetroXMB PKG |
| Game Boy / Game Boy Color / Advance | GB, GBC, GBA | RetroXMB PKG |
| Mega Drive / Genesis | MD, GEN | RetroXMB PKG |
| Master System / Game Gear | SMS, GG | RetroXMB PKG |
| PC Engine / TurboGrafx-16 | PCE | RetroXMB PKG |
| Neo Geo Pocket / Color | NGP, NGC | RetroXMB PKG |
| Virtual Boy | VB | RetroXMB PKG |
| WonderSwan / Color | WS, WSC | RetroXMB PKG |
| Atari 2600 | A26 | RetroXMB PKG |
| Arcade | ZIP (compatible ROM sets) | RetroXMB PKG |
| Doom | WAD (IWAD) | RetroXMB PKG |
| Quake | PAK | RetroXMB PKG |

## Inspection Only

| Platform or format | Extension |
| --- | --- |
| Nintendo DS | NDS |
| Atari 7800 | A78 |
| Atari Lynx | LNX |
| Existing PS3 packages | PKG |
| PlayStation portable packages | PBP |
| Generic ISO9660 discs | ISO |
| Compressed disc formats (recognition only) | CSO, CHD |

Patch and auxiliary formats recognized by the inspector: PPF, IPS, BPS, xdelta and SBI. Recognition does not imply conversion or patch application support for every format.

## Features

- Local browser processing using JavaScript and WebAssembly.
- Automatic platform detection and game metadata inspection.
- Batch PKG creation and output validation.
- PS2 compatibility CONFIG selection by disc ID.
- PS1 CUE/BIN track handling and supported multi-track layouts.
- Retro emulator core selection.
- Custom game titles, ICON0 and PIC1 artwork with XMB preview.
- Multilingual interface.

## Usage

1. Open the web app or download `index.html` and open it in a modern browser.
2. Select or drag and drop your game files, including all required companion tracks.
3. Review the detected platform, metadata and available conversion options.
4. Customize the title and artwork, then build and download the PKG.
5. Install the generated package on a compatible PS3 with CFW or HEN.

## Build from Source

The source tree includes the web application, Windows application, build scripts and upstream components.

```bat
cd source
Build-Web.cmd
```

For the Windows build, use `Build.cmd` from the same directory. See the source tree for additional setup and engine scripts.

## Compatibility Notes

- PSP output is a data package, not a directly playable PSP game on PS3.
- Some PS1 disc layouts require the Windows edition.
- PS2 conversion does not guarantee emulator compatibility; results depend on the game revision and CONFIG.
- Retro game compatibility depends on the selected emulator core and ROM format.
- Large images require sufficient local storage and browser resources.
- Use your own legally obtained game files.

## Credits

Developed by **[SKZEZO](https://github.com/SKZEZO-KSA)**.

Third-party components and acknowledgments: [LICENSE-NOTICE.md](source/LICENSE-NOTICE.md).
