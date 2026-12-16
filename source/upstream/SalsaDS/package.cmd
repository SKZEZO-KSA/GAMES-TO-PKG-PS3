@echo off
scetool.exe --sce-type=SELF --compress-data=TRUE --self-type=NPDRM --self-fw-version=0003005500000000 --self-app-version=0001000000000000 --self-auth-id=1010000001000003 --self-vendor-id=01000002 --self-add-shdrs=TRUE --np-license-type=FREE --np-app-type=EXEC --np-content-id=UP0001-SLDS00009_00-0000000000000000 --np-real-fname=EBOOT.BIN --np-add-sig=TRUE --key-revision=0A -e "%~1" "%~2"
