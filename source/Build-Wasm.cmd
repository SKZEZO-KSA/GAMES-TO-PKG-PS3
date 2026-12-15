@echo off
setlocal
cd /d "%~dp0"
clang --target=wasm32 -O3 -ffreestanding -fno-builtin -nostdlib -Wl,--no-entry -Wl,--export-memory -Wl,--export=buffer -Wl,--export=hash_start -Wl,--export=hash_update -Wl,--export=hash_final -Wl,--export=pkg_xor web/pkg-crypto.c -o web/pkg-crypto.wasm
if errorlevel 1 exit /b 1
clang --target=wasm32 -O3 -nostdlib -fno-builtin -Wl,--no-entry,--export=ps3_lzrc_compress,--export=ps3_lzrc_decompress,--export=__heap_base,--export-memory web/ps3lzrc.c -o web/ps3lzrc.wasm
exit /b %errorlevel%

