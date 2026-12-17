# GAMES TO PKG PS3 • Developed by SKZEZO

## Licensing and redistribution

This inventory records known credits. No blanket redistribution license is granted for the collection. Original project code has no new license assigned here. Third-party terms continue to apply. A source link or hash is not permission to republish.

## Nintendo DS

[SalsaDS v0.0.5](https://github.com/ricowp81/SalsaDS/releases/tag/v0.0.5), copyright ricowp81, GPL-2.0-or-later. rsxkit and spukit use MIT. Modified 2026-12-16 for launching game.nds beside the installed executable. The modified launcher remains under GPL-2.0-or-later. Experimental, independent of upstream. No DS firmware or commercial ROM supplied.
The clean source includes upstream/SalsaDS/7573890.zip, LICENSE, adapt.py and package.cmd. Upstream package SHA-256 030991e19add9726d6fb35159fe92ec0caf768651d182135ae8a0f86f9564440. Extract the upstream EBOOT as a PPU ELF, run python adapt.py original.elf direct.elf, then package.cmd direct.elf SalsaDS.BIN from a configured scetool directory. Adaptation only accepts the exact upstream ELF. See upstream Makefile and README for the original build. Supply corresponding source with binary distributions. The shared NDS launcher reads the NU title ID from process metadata or the launch path, logs the path and opens USRDIR/game.nds. No per-game launchers. L3 + R3 toggles statistics. L2 changes layout. R2 controls touch. Saves may share a game code.

## Additional material

- PS2 Classics blank VME card template from the supplied PS3Tools PS2U10000 folder, gzip-compressed in blank-vmc.mjs. SHA-256 f522f4c4fd2c7888e68515a3b76a16d3897f16de9156e79d988c2c0c9dad8013. Distribution rights have not been established.

- RetroXMB templates, prboom.wad, PS1 launcher/data, PS2 template, configuration files, keys and embedded artwork require separate rights checks. No Sony or Nintendo license is implied. External tools and user-selected games remain under their own terms.
- Windows uses installed Edge or the default browser and .NET 10. See [Microsoft Edge terms](https://www.microsoft.com/edge/terms) and [.NET notices](https://github.com/dotnet/runtime/blob/main/THIRD-PARTY-NOTICES.TXT). Node.js is a build dependency.
- Remote cover requests use GitHub and jsDelivr. Game names or serials are sent for matching. Image copyrights remain with the respective rights holders.
- Cores are separate binaries. Consult each original distribution for its exact license and source before redistribution. Some have noncommercial restrictions. [Libretro license overview](https://docs.libretro.com/development/licenses/). Exact license and corresponding source for every supplied binary have not been established.

## Bundled web components

| File | SHA-256 |
|---|---|
| web/vendor/atracdenc.js | 93f5f0defd75593e35f45ffb4c4a7f9a6eabaaa7a0901b89e794092168df3d42 |
| web/vendor/cores/fb_alpha_libretro_ps3.SELF | 601455631bc659f0ab390ca1f124b907599dcea9bf97318de31e2f06786af93d |
| web/vendor/cores/fceumm_classic_libretro_ps3.SELF | ab4300461365757fead2a802020d26343ca5189f0ebe1ba1ccb41f42214ba5d8 |
| web/vendor/cores/fceumm_libretro_ps3.SELF | 179bf307d0dde7d25e7ca138d8b5322a60d1e5eba60f5feac8e447c53a29682d |
| web/vendor/cores/gambatte_classic_libretro_ps3.SELF | e0f8a7ea5519b2d50888a047d8691a963f17fcc3436a136c30f6a146930c6676 |
| web/vendor/cores/gambatte_libretro_ps3.SELF | 294c26558db008f8e2fbc96213cfb4c4f4335ec6d2f75597daf1f19f35d1d5a9 |
| web/vendor/cores/genesis_plus_gx_classic_libretro_ps3.SELF | 836beb55d68a0ecefa479851d202206bed2165bccc2689e45759375ba5a6fc4d |
| web/vendor/cores/genesis_plus_gx_libretro_ps3.SELF | c8e32f989f6a687ff51af4d2270aa9e98519a87cc0f42e2398c464f0578c43fd |
| web/vendor/cores/mame78_libretro_ps3.SELF | 97a39cb0c5ed38ccd7e5dd70b6896ada703944adaa08d90ac1e25b6711f1a4a8 |
| web/vendor/cores/mednafen_gba_libretro_ps3.SELF | f67ff755fcffbefac1a6909b1f00b830551c541a1bc615841055cd034d668178 |
| web/vendor/cores/mednafen_ngp_libretro_ps3.SELF | a4f8a84d2f4073946698331f554e54f8780d1aa58d63f439e6c21f202dea40d8 |
| web/vendor/cores/mednafen_pce_fast_libretro_ps3.SELF | bc654f466085a6c24dc89a6a9b0465217f0e46f3bce3a3383748fdaab7125afa |
| web/vendor/cores/mednafen_vb_libretro_ps3.SELF | 53beaede68ffeaf8838e97d63762f080597c3e14a5deb5ed15d003abc622d412 |
| web/vendor/cores/mednafen_wswan_libretro_ps3.SELF | 7bcd2c9189be22e6f4b28b210f32378ac4620ee167355cfd58f902a08c03a9cd |
| web/vendor/cores/nestopia_libretro_ps3.SELF | 3250548ffd1d984b316cd5a9d0ce5c08479d44b932ffecb1b4696094cb7e83fe |
| web/vendor/cores/prboom_libretro_ps3.SELF | 545c25c567a6782d88bc5e96b3b6b2a913f3b80ca7db158c5928dc0911d4929f |
| web/vendor/cores/quicknes_libretro_ps3.SELF | 1e50057ccc84fbf43ee4dfcca8fbe814b51dac0ff100d033ca9e8f9ad3760736 |
| web/vendor/cores/snes9x2010_libretro_ps3.SELF | a559254f78497185c1bd098b5d80bea48c1bc8554581a76d482fef906699a382 |
| web/vendor/cores/snes9x_next_libretro_ps3.SELF | 0e901af9f1cb5fb376972cb29f8c9da444e1a4180257b7651b5ceebe718e741d |
| web/vendor/cores/stella2014_libretro_ps3.SELF | 8f582761425192ee8c303efa8650d6e5237a84e5de1bc43eac34100c9f949e92 |
| web/vendor/cores/stella_libretro_ps3.SELF | b8ac6243574338b7deb12bda2b350ab430cfede96c92370aafb9671c18e231b0 |
| web/vendor/cores/tyrquake_libretro_ps3.SELF | 406ffba9abeacdc8b7d577ddde04634350ee022cf99e50b39f4211e62138ced3 |
| web/vendor/cores/vba_next_classic_libretro_ps3.SELF | 182267347aa59e80e3adc3d9037afbfa98b38e89a3d41c1f6ae48520437cbfba |
| web/vendor/cores/vba_next_libretro_ps3.SELF | 64dfe0b9e5780a994cd2625f7b4afa33b709f8c07a13c1d57a70ca665869d592 |
| web/vendor/prboom.wad | a510481b21f04e7b08ebadf7abbb2be37ae3c771b056e4706b1571c546ec0778 |
| web/vendor/Retro.PNG | f494d7c6fd5b1d6064f74261cd54abbcddc599e70146df216270e57dbc2cb30f |
| web/vendor/Retro.SFO | e16d919477186be6cd3adcdbd08dcba7e38a7be02b6f3eeaf7e9b216b0a63217 |
| web/vendor/RetroXMB-Launcher.BIN | f6ca039d178ab4be042e1787cb8ef3ca940ac29af5824ca882e13015e0b63644 |
| web/vendor/SalsaDS.BIN | 897fe5d2ca86f1d5cd271907836c0b2f0b97994a5970060fa8daf601085dbf00 |
| web/pkg-crypto.wasm | cb4a7dff28d349e5b4f324aeeb9654e23e0affe20ff94e561715c1d1f684ba1b |
| web/ps3lzrc.wasm | 2ef0b310a67220ea79646c993ed65a07d9e688c0825a33dad52979797fa16629 |

# Third-party components

The Windows package reader, SFO code, debug cipher, and package builder were adapted from the source supplied in the user's Project folder. Confirm your rights to publish that source before selecting a repository license.

The Windows application calls external engines from the user's local Project directory or from the optional upstream pop-fe release installer. The embedded PS2 preset contains the shared PS2U10000 key and two data files (PARAM.SFO and ISO.BIN.EDAT) extracted from the supplied PS2 Classics Placeholder R3 package. No game disc images, console BIOS files or CONFIG database binaries are bundled.

- [pop-fe](https://github.com/sahlberg/pop-fe) (LGPL-2.1)
- [Aldostools PS2 Classics GUI and tools](https://www.psx-place.com/resources/ps2-classics-gui.638/)
- [webMAN MOD CONFIG data](https://github.com/aldostools/webMAN-MOD/tree/master/_Projects_/updater/PS2CONFIG)


- RetroXMB launcher. The supplied Project's RetroXMB template is copied byte-for-byte from TEMPLATE/USRDIR/EBOOT.BIN. It is included for the user of that Project. See [RetroXMB Creator](https://www.psx-place.com/resources/retroxmb-creator.529/) and confirm your distribution rights for the supplied launcher before publishing it to a public repository.- Game names extracted by serial from https://github.com/PCSX2/pcsx2/blob/master/bin/resources/GameIndex.yaml and https://github.com/stenzek/duckstation/blob/master/data/resources/gamedb.yaml
- Optional online cover previews use https://github.com/xlenore/psx-covers and https://github.com/xlenore/ps2-covers by disc serial.
- PS3 SELF cores from RetroArch PSX-Place Community Edition v0.3-beta https://github.com/crystalct/RetroArch_PSX_CE/releases/tag/v0.3-beta . Source and component repositories https://github.com/crystalct/RetroArch_PSX_CE and https://github.com/crystalct/RetroArch . Individual core licenses apply.
- Automatic retro box art and screenshots use https://github.com/libretro-thumbnails by platform and game name. Custom files take priority.
- Additional PS3 cores from the supplied emulator_cores directory: mednafen_ngp, mednafen_pce_fast, mednafen_vb, mednafen_wswan. Their upstream versions are unknown.
Local bundle includes 18 emulator_cores SELF files from the supplied RetroXMB installation, six additional core builds and prboom.wad. No PS1 BIOS included. Check each component license before redistribution.
PS2 configuration data from https://github.com/aldostools/webMAN-MOD/tree/master/_Projects_/updater/PS2CONFIG/USRDIR/CONFIG/ENC and PS2CONFIG.pkg release 1.47.50. Tom and Jerry cover from https://github.com/xlenore/ps2-covers. Check distribution rights before publication.
Windows PS1 engine: pop-fe v1.33, https://github.com/sahlberg/pop-fe/releases/tag/v1.33 (source: https://github.com/sahlberg/pop-fe/tree/v1.33). psxund.exe omitted. A matching .ps3config beside the CUE overrides the PS1 database. Set POPFE_NO_LZRC=1 for legacy uncompressed output.
Browser PS1 port adapted from pop-fe v1.33 popstation.py, pop-fe.py, make_isoedat.py, sign3.py and lzrc/ps3lzrc.c (https://github.com/sahlberg/pop-fe/tree/v1.33). The browser uses a generated blank template, launcher, logo, memory card and configuration data. Source counterparts are in web/pop.mjs, web/ps3lzrc.c and upstream/pop-fe. This is a partial port.
PS1 audio uses the Web MiniDisc WebAssembly build of ATRACDEnc (https://github.com/cybercase/webminidisc/blob/master/public/atracdenc.js). Source revision per its build instructions: https://github.com/dcherednik/atracdenc/tree/e16e9c6. See upstream/atracdenc in the project source for code and build instructions.

                  GNU LESSER GENERAL PUBLIC LICENSE
                       Version 2.1, February 1999

 Copyright (C) 1991, 1999 Free Software Foundation, Inc.
 51 Franklin Street, Fifth Floor, Boston, MA 02110-1301 USA
 Everyone is permitted to copy and distribute verbatim copies
 of this license document, but changing it is not allowed.

[This is the first released version of the Lesser GPL.  It also counts
 as the successor of the GNU Library Public License, version 2, hence
 the version number 2.1.]

                            Preamble

  The licenses for most software are designed to take away your
freedom to share and change it.  By contrast, the GNU General Public
Licenses are intended to guarantee your freedom to share and change
free software--to make sure the software is free for all its users.

  This license, the Lesser General Public License, applies to some
specially designated software packages--typically libraries--of the
Free Software Foundation and other authors who decide to use it.  You
can use it too, but we suggest you first think carefully about whether
this license or the ordinary General Public License is the better
strategy to use in any particular case, based on the explanations below.

  When we speak of free software, we are referring to freedom of use,
not price.  Our General Public Licenses are designed to make sure that
you have the freedom to distribute copies of free software (and charge
for this service if you wish); that you receive source code or can get
it if you want it; that you can change the software and use pieces of
it in new free programs; and that you are informed that you can do
these things.

  To protect your rights, we need to make restrictions that forbid
distributors to deny you these rights or to ask you to surrender these
rights.  These restrictions translate to certain responsibilities for
you if you distribute copies of the library or if you modify it.

  For example, if you distribute copies of the library, whether gratis
or for a fee, you must give the recipients all the rights that we gave
you.  You must make sure that they, too, receive or can get the source
code.  If you link other code with the library, you must provide
complete object files to the recipients, so that they can relink them
with the library after making changes to the library and recompiling
it.  And you must show them these terms so they know their rights.

  We protect your rights with a two-step method: (1) we copyright the
library, and (2) we offer you this license, which gives you legal
permission to copy, distribute and/or modify the library.

  To protect each distributor, we want to make it very clear that
there is no warranty for the free library.  Also, if the library is
modified by someone else and passed on, the recipients should know
that what they have is not the original version, so that the original
author's reputation will not be affected by problems that might be
introduced by others.


  Finally, software patents pose a constant threat to the existence of
any free program.  We wish to make sure that a company cannot
effectively restrict the users of a free program by obtaining a
restrictive license from a patent holder.  Therefore, we insist that
any patent license obtained for a version of the library must be
consistent with the full freedom of use specified in this license.

  Most GNU software, including some libraries, is covered by the
ordinary GNU General Public License.  This license, the GNU Lesser
General Public License, applies to certain designated libraries, and
is quite different from the ordinary General Public License.  We use
this license for certain libraries in order to permit linking those
libraries into non-free programs.

  When a program is linked with a library, whether statically or using
a shared library, the combination of the two is legally speaking a
combined work, a derivative of the original library.  The ordinary
General Public License therefore permits such linking only if the
entire combination fits its criteria of freedom.  The Lesser General
Public License permits more lax criteria for linking other code with
the library.

  We call this license the "Lesser" General Public License because it
does Less to protect the user's freedom than the ordinary General
Public License.  It also provides other free software developers Less
of an advantage over competing non-free programs.  These disadvantages
are the reason we use the ordinary General Public License for many
libraries.  However, the Lesser license provides advantages in certain
special circumstances.

  For example, on rare occasions, there may be a special need to
encourage the widest possible use of a certain library, so that it becomes
a de-facto standard.  To achieve this, non-free programs must be
allowed to use the library.  A more frequent case is that a free
library does the same job as widely used non-free libraries.  In this
case, there is little to gain by limiting the free library to free
software only, so we use the Lesser General Public License.

  In other cases, permission to use a particular library in non-free
programs enables a greater number of people to use a large body of
free software.  For example, permission to use the GNU C Library in
non-free programs enables many more people to use the whole GNU
operating system, as well as its variant, the GNU/Linux operating
system.

  Although the Lesser General Public License is Less protective of the
users' freedom, it does ensure that the user of a program that is
linked with the Library has the freedom and the wherewithal to run
that program using a modified version of the Library.

  The precise terms and conditions for copying, distribution and
modification follow.  Pay close attention to the difference between a
"work based on the library" and a "work that uses the library".  The
former contains code derived from the library, whereas the latter must
be combined with the library in order to run.


                  GNU LESSER GENERAL PUBLIC LICENSE
   TERMS AND CONDITIONS FOR COPYING, DISTRIBUTION AND MODIFICATION

  0. This License Agreement applies to any software library or other
program which contains a notice placed by the copyright holder or
other authorized party saying it may be distributed under the terms of
this Lesser General Public License (also called "this License").
Each licensee is addressed as "you".

  A "library" means a collection of software functions and/or data
prepared so as to be conveniently linked with application programs
(which use some of those functions and data) to form executables.

  The "Library", below, refers to any such software library or work
which has been distributed under these terms.  A "work based on the
Library" means either the Library or any derivative work under
copyright law: that is to say, a work containing the Library or a
portion of it, either verbatim or with modifications and/or translated
straightforwardly into another language.  (Hereinafter, translation is
included without limitation in the term "modification".)

  "Source code" for a work means the preferred form of the work for
making modifications to it.  For a library, complete source code means
all the source code for all modules it contains, plus any associated
interface definition files, plus the scripts used to control compilation
and installation of the library.

  Activities other than copying, distribution and modification are not
covered by this License; they are outside its scope.  The act of
running a program using the Library is not restricted, and output from
such a program is covered only if its contents constitute a work based
on the Library (independent of the use of the Library in a tool for
writing it).  Whether that is true depends on what the Library does
and what the program that uses the Library does.

  1. You may copy and distribute verbatim copies of the Library's
complete source code as you receive it, in any medium, provided that
you conspicuously and appropriately publish on each copy an
appropriate copyright notice and disclaimer of warranty; keep intact
all the notices that refer to this License and to the absence of any
warranty; and distribute a copy of this License along with the
Library.

  You may charge a fee for the physical act of transferring a copy,
and you may at your option offer warranty protection in exchange for a
fee.


  2. You may modify your copy or copies of the Library or any portion
of it, thus forming a work based on the Library, and copy and
distribute such modifications or work under the terms of Section 1
above, provided that you also meet all of these conditions:

    a) The modified work must itself be a software library.

    b) You must cause the files modified to carry prominent notices
    stating that you changed the files and the date of any change.

    c) You must cause the whole of the work to be licensed at no
    charge to all third parties under the terms of this License.

    d) If a facility in the modified Library refers to a function or a
    table of data to be supplied by an application program that uses
    the facility, other than as an argument passed when the facility
    is invoked, then you must make a good faith effort to ensure that,
    in the event an application does not supply such function or
    table, the facility still operates, and performs whatever part of
    its purpose remains meaningful.

    (For example, a function in a library to compute square roots has
    a purpose that is entirely well-defined independent of the
    application.  Therefore, Subsection 2d requires that any
    application-supplied function or table used by this function must
    be optional: if the application does not supply it, the square
    root function must still compute square roots.)

These requirements apply to the modified work as a whole.  If
identifiable sections of that work are not derived from the Library,
and can be reasonably considered independent and separate works in
themselves, then this License, and its terms, do not apply to those
sections when you distribute them as separate works.  But when you
distribute the same sections as part of a whole which is a work based
on the Library, the distribution of the whole must be on the terms of
this License, whose permissions for other licensees extend to the
entire whole, and thus to each and every part regardless of who wrote
it.

Thus, it is not the intent of this section to claim rights or contest
your rights to work written entirely by you; rather, the intent is to
exercise the right to control the distribution of derivative or
collective works based on the Library.

In addition, mere aggregation of another work not based on the Library
with the Library (or with a work based on the Library) on a volume of
a storage or distribution medium does not bring the other work under
the scope of this License.

  3. You may opt to apply the terms of the ordinary GNU General Public
License instead of this License to a given copy of the Library.  To do
this, you must alter all the notices that refer to this License, so
that they refer to the ordinary GNU General Public License, version 2,
instead of to this License.  (If a newer version than version 2 of the
ordinary GNU General Public License has appeared, then you can specify
that version instead if you wish.)  Do not make any other change in
these notices.


  Once this change is made in a given copy, it is irreversible for
that copy, so the ordinary GNU General Public License applies to all
subsequent copies and derivative works made from that copy.

  This option is useful when you wish to copy part of the code of
the Library into a program that is not a library.

  4. You may copy and distribute the Library (or a portion or
derivative of it, under Section 2) in object code or executable form
under the terms of Sections 1 and 2 above provided that you accompany
it with the complete corresponding machine-readable source code, which
must be distributed under the terms of Sections 1 and 2 above on a
medium customarily used for software interchange.

  If distribution of object code is made by offering access to copy
from a designated place, then offering equivalent access to copy the
source code from the same place satisfies the requirement to
distribute the source code, even though third parties are not
compelled to copy the source along with the object code.

  5. A program that contains no derivative of any portion of the
Library, but is designed to work with the Library by being compiled or
linked with it, is called a "work that uses the Library".  Such a
work, in isolation, is not a derivative work of the Library, and
therefore falls outside the scope of this License.

  However, linking a "work that uses the Library" with the Library
creates an executable that is a derivative of the Library (because it
contains portions of the Library), rather than a "work that uses the
library".  The executable is therefore covered by this License.
Section 6 states terms for distribution of such executables.

  When a "work that uses the Library" uses material from a header file
that is part of the Library, the object code for the work may be a
derivative work of the Library even though the source code is not.
Whether this is true is especially significant if the work can be
linked without the Library, or if the work is itself a library.  The
threshold for this to be true is not precisely defined by law.

  If such an object file uses only numerical parameters, data
structure layouts and accessors, and small macros and small inline
functions (ten lines or less in length), then the use of the object
file is unrestricted, regardless of whether it is legally a derivative
work.  (Executables containing this object code plus portions of the
Library will still fall under Section 6.)

  Otherwise, if the work is a derivative of the Library, you may
distribute the object code for the work under the terms of Section 6.
Any executables containing that work also fall under Section 6,
whether or not they are linked directly with the Library itself.


  6. As an exception to the Sections above, you may also combine or
link a "work that uses the Library" with the Library to produce a
work containing portions of the Library, and distribute that work
under terms of your choice, provided that the terms permit
modification of the work for the customer's own use and reverse
engineering for debugging such modifications.

  You must give prominent notice with each copy of the work that the
Library is used in it and that the Library and its use are covered by
this License.  You must supply a copy of this License.  If the work
during execution displays copyright notices, you must include the
copyright notice for the Library among them, as well as a reference
directing the user to the copy of this License.  Also, you must do one
of these things:

    a) Accompany the work with the complete corresponding
    machine-readable source code for the Library including whatever
    changes were used in the work (which must be distributed under
    Sections 1 and 2 above); and, if the work is an executable linked
    with the Library, with the complete machine-readable "work that
    uses the Library", as object code and/or source code, so that the
    user can modify the Library and then relink to produce a modified
    executable containing the modified Library.  (It is understood
    that the user who changes the contents of definitions files in the
    Library will not necessarily be able to recompile the application
    to use the modified definitions.)

    b) Use a suitable shared library mechanism for linking with the
    Library.  A suitable mechanism is one that (1) uses at run time a
    copy of the library already present on the user's computer system,
    rather than copying library functions into the executable, and (2)
    will operate properly with a modified version of the library, if
    the user installs one, as long as the modified version is
    interface-compatible with the version that the work was made with.

    c) Accompany the work with a written offer, valid for at
    least three years, to give the same user the materials
    specified in Subsection 6a, above, for a charge no more
    than the cost of performing this distribution.

    d) If distribution of the work is made by offering access to copy
    from a designated place, offer equivalent access to copy the above
    specified materials from the same place.

    e) Verify that the user has already received a copy of these
    materials or that you have already sent this user a copy.

  For an executable, the required form of the "work that uses the
Library" must include any data and utility programs needed for
reproducing the executable from it.  However, as a special exception,
the materials to be distributed need not include anything that is
normally distributed (in either source or binary form) with the major
components (compiler, kernel, and so on) of the operating system on
which the executable runs, unless that component itself accompanies
the executable.

  It may happen that this requirement contradicts the license
restrictions of other proprietary libraries that do not normally
accompany the operating system.  Such a contradiction means you cannot
use both them and the Library together in an executable that you
distribute.


  7. You may place library facilities that are a work based on the
Library side-by-side in a single library together with other library
facilities not covered by this License, and distribute such a combined
library, provided that the separate distribution of the work based on
the Library and of the other library facilities is otherwise
permitted, and provided that you do these two things:

    a) Accompany the combined library with a copy of the same work
    based on the Library, uncombined with any other library
    facilities.  This must be distributed under the terms of the
    Sections above.

    b) Give prominent notice with the combined library of the fact
    that part of it is a work based on the Library, and explaining
    where to find the accompanying uncombined form of the same work.

  8. You may not copy, modify, sublicense, link with, or distribute
the Library except as expressly provided under this License.  Any
attempt otherwise to copy, modify, sublicense, link with, or
distribute the Library is void, and will automatically terminate your
rights under this License.  However, parties who have received copies,
or rights, from you under this License will not have their licenses
terminated so long as such parties remain in full compliance.

  9. You are not required to accept this License, since you have not
signed it.  However, nothing else grants you permission to modify or
distribute the Library or its derivative works.  These actions are
prohibited by law if you do not accept this License.  Therefore, by
modifying or distributing the Library (or any work based on the
Library), you indicate your acceptance of this License to do so, and
all its terms and conditions for copying, distributing or modifying
the Library or works based on it.

  10. Each time you redistribute the Library (or any work based on the
Library), the recipient automatically receives a license from the
original licensor to copy, distribute, link with or modify the Library
subject to these terms and conditions.  You may not impose any further
restrictions on the recipients' exercise of the rights granted herein.
You are not responsible for enforcing compliance by third parties with
this License.


  11. If, as a consequence of a court judgment or allegation of patent
infringement or for any other reason (not limited to patent issues),
conditions are imposed on you (whether by court order, agreement or
otherwise) that contradict the conditions of this License, they do not
excuse you from the conditions of this License.  If you cannot
distribute so as to satisfy simultaneously your obligations under this
License and any other pertinent obligations, then as a consequence you
may not distribute the Library at all.  For example, if a patent
license would not permit royalty-free redistribution of the Library by
all those who receive copies directly or indirectly through you, then
the only way you could satisfy both it and this License would be to
refrain entirely from distribution of the Library.

If any portion of this section is held invalid or unenforceable under any
particular circumstance, the balance of the section is intended to apply,
and the section as a whole is intended to apply in other circumstances.

It is not the purpose of this section to induce you to infringe any
patents or other property right claims or to contest validity of any
such claims; this section has the sole purpose of protecting the
integrity of the free software distribution system which is
implemented by public license practices.  Many people have made
generous contributions to the wide range of software distributed
through that system in reliance on consistent application of that
system; it is up to the author/donor to decide if he or she is willing
to distribute software through any other system and a licensee cannot
impose that choice.

This section is intended to make thoroughly clear what is believed to
be a consequence of the rest of this License.

  12. If the distribution and/or use of the Library is restricted in
certain countries either by patents or by copyrighted interfaces, the
original copyright holder who places the Library under this License may add
an explicit geographical distribution limitation excluding those countries,
so that distribution is permitted only in or among countries not thus
excluded.  In such case, this License incorporates the limitation as if
written in the body of this License.

  13. The Free Software Foundation may publish revised and/or new
versions of the Lesser General Public License from time to time.
Such new versions will be similar in spirit to the present version,
but may differ in detail to address new problems or concerns.

Each version is given a distinguishing version number.  If the Library
specifies a version number of this License which applies to it and
"any later version", you have the option of following the terms and
conditions either of that version or of any later version published by
the Free Software Foundation.  If the Library does not specify a
license version number, you may choose any version ever published by
the Free Software Foundation.


  14. If you wish to incorporate parts of the Library into other free
programs whose distribution conditions are incompatible with these,
write to the author to ask for permission.  For software which is
copyrighted by the Free Software Foundation, write to the Free
Software Foundation; we sometimes make exceptions for this.  Our
decision will be guided by the two goals of preserving the free status
of all derivatives of our free software and of promoting the sharing
and reuse of software generally.

                            NO WARRANTY

  15. BECAUSE THE LIBRARY IS LICENSED FREE OF CHARGE, THERE IS NO
WARRANTY FOR THE LIBRARY, TO THE EXTENT PERMITTED BY APPLICABLE LAW.
EXCEPT WHEN OTHERWISE STATED IN WRITING THE COPYRIGHT HOLDERS AND/OR
OTHER PARTIES PROVIDE THE LIBRARY "AS IS" WITHOUT WARRANTY OF ANY
KIND, EITHER EXPRESSED OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, THE
IMPLIED WARRANTIES OF MERCHANTABILITY AND FITNESS FOR A PARTICULAR
PURPOSE.  THE ENTIRE RISK AS TO THE QUALITY AND PERFORMANCE OF THE
LIBRARY IS WITH YOU.  SHOULD THE LIBRARY PROVE DEFECTIVE, YOU ASSUME
THE COST OF ALL NECESSARY SERVICING, REPAIR OR CORRECTION.

  16. IN NO EVENT UNLESS REQUIRED BY APPLICABLE LAW OR AGREED TO IN
WRITING WILL ANY COPYRIGHT HOLDER, OR ANY OTHER PARTY WHO MAY MODIFY
AND/OR REDISTRIBUTE THE LIBRARY AS PERMITTED ABOVE, BE LIABLE TO YOU
FOR DAMAGES, INCLUDING ANY GENERAL, SPECIAL, INCIDENTAL OR
CONSEQUENTIAL DAMAGES ARISING OUT OF THE USE OR INABILITY TO USE THE
LIBRARY (INCLUDING BUT NOT LIMITED TO LOSS OF DATA OR DATA BEING
RENDERED INACCURATE OR LOSSES SUSTAINED BY YOU OR THIRD PARTIES OR A
FAILURE OF THE LIBRARY TO OPERATE WITH ANY OTHER SOFTWARE), EVEN IF
SUCH HOLDER OR OTHER PARTY HAS BEEN ADVISED OF THE POSSIBILITY OF SUCH
DAMAGES.

                     END OF TERMS AND CONDITIONS


           How to Apply These Terms to Your New Libraries

  If you develop a new library, and you want it to be of the greatest
possible use to the public, we recommend making it free software that
everyone can redistribute and change.  You can do so by permitting
redistribution under these terms (or, alternatively, under the terms of the
ordinary General Public License).

  To apply these terms, attach the following notices to the library.  It is
safest to attach them to the start of each source file to most effectively
convey the exclusion of warranty; and each file should have at least the
"copyright" line and a pointer to where the full notice is found.

    <one line to give the library's name and a brief idea of what it does.>
    Copyright (C) <year>  <name of author>

    This library is free software; you can redistribute it and/or
    modify it under the terms of the GNU Lesser General Public
    License as published by the Free Software Foundation; either
    version 2.1 of the License, or (at your option) any later version.

    This library is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the GNU
    Lesser General Public License for more details.

    You should have received a copy of the GNU Lesser General Public
    License along with this library; if not, write to the Free Software
    Foundation, Inc., 51 Franklin Street, Fifth Floor, Boston, MA 02110-1301 USA

Also add information on how to contact you by electronic and paper mail.

You should also get your employer (if you work as a programmer) or your
school, if any, to sign a "copyright disclaimer" for the library, if
necessary.  Here is a sample; alter the names:

  Yoyodyne, Inc., hereby disclaims all copyright interest in the
  library `Frob' (a library for tweaking knobs) written by James Random Hacker.

  <signature of Ty Coon>, 1 April 1990
  Ty Coon, President of Vice

That's all there is to it!

## SalsaDS upstream notices and license texts

# Código y herramientas de terceros

Todo origen se registra aquí **antes** de copiar nada, con su licencia y la
comprobación de que es compatible con el destino. En `lib/rsxkit/` y
`lib/spukit/` (MIT) no entra código GPL. Nada de material de Nintendo o Sony:
ni ROMs comerciales, ni BIOS, firmware o claves de la DS.

SalsaDS es **GPL-2.0-or-later** (copyright de ricowp81); `lib/rsxkit/` y `lib/spukit/` son MIT.
No se copia código de melonDS ni de NooDS (GPL-3.0, incompatible con GPL-2.0-o-posterior);
de DeSmuME (GPL-2.0-o-posterior) sí se podría, registrándolo aquí antes.

## Consulta de profundidad 3D (2026-10-26)
DeSmuME, [`desmume/src/rasterize.cpp`](https://github.com/TASEmulators/desmume/blob/master/desmume/src/rasterize.cpp), GPL-2.0-or-later: consultada la comparación de igualdad con tolerancia; no se copió código. La implementación RSX y sus pruebas usan como contrato el rasterizador de referencia local (Z ±512, W ±255); sin cambio a ese contrato. Los estados genéricos de profundidad de `rsxkit` son código propio MIT.

## Consulta de niebla final (2026-10-28)

DeSmuME, el mismo `rasterize.cpp`, copyright 2009–2025 DeSmuME team,
GPL-2.0-or-later: consultadas la actualización de `isFogged` y profundidad
por fragmento y la pasada final `RenderEdgeMarkingAndFog()`. No se copió código.
Se contrastó la regla de bandera opaca/translúcida y los registros con
[GBATEK, DS 3D Toon, Edge, Fog, Alpha-Blending, Anti-Aliasing](https://problemkaputt.de/gbatek.htm#ds3dtoonedgefogalphablendingantialiasing).
El contrato de interpolación entera sigue siendo `r3d_px.h`; se conserva
su tratamiento de FOG_SHIFT 11–15. Los shaders y la repetición de pruebas
de profundidad/ID son propios, GPL-2.0-or-later. Las mezclas genéricas de
alfa mínimo y la salida de posproceso a un destino son código propio MIT
en `rsxkit`, sin reglas ni código de la DS.

## Bibliotecas propias (subtree)

| Carpeta | Origen | Licencia | Notas |
|---|---|---|---|
| `lib/rsxkit/` | github.com/ricowp81/rsxkit (`f8870f2`, 2026-10-16) | MIT | Su `THIRD_PARTY.md` registra lo que contiene (formato de fragment programs de PSL1GHT, fuente 8x13 de X11 en dominio público, Scale2x como algoritmo, contribución de imágenes del 2D con conformidad de su autor) |
| `lib/spukit/` | github.com/ricowp81/spukit (`7b01069`, 2026-10-16) | MIT | Código propio; compresión de bloques con el formato de LZ4 escrita desde la especificación |

## Código propio copiado de Salsa64

Salsa64 es del mismo autor (GPL-2.0-or-later en origen). Se copió y adaptó
(nombres, puerto, rutas) código y herramientas **propios**, no el adaptado de
terceros que Salsa64 registra en su propio `THIRD_PARTY.md`. Todos son del autor y
quedan bajo la licencia de SalsaDS (GPL-2.0-or-later).

| Archivo | Origen en Salsa64 | Notas |
|---|---|---|
| `mk/ps3.mk` | `mk/ps3.mk` | Sin las reglas de `FPO_CHECK` (llegan con la Fase 0.6 si hacen falta) |
| `src/platform/ps3/{log.c,log.h,paths.h,autotest.h}` | `src/platform/ps3/` | Puerto UDP 18195, carpeta `/dev_hdd0/salsads` |
| `tools/{build,docker-image,docker-image-ppc64,build-ppc64,qemu-ppc64,deploy-ps3}.sh`, `tools/udplog.py`, `tools/rpcs3-run.py`, `tools/rpcs3/*.yml`, `tools/spu-stack.py`, `docker/ppc64.Dockerfile` | los del mismo nombre | `rpcs3-run.py` conserva el nombre del candado de Salsa64 a propósito (RPCS3 compartido) |
| `tests/phase0/udplog/` | `tests/phase0/udplog/` | |
| `tests/phase0/jit-arm/ps3mapi.h` | `tests/phase0/jit-ppe/ps3mapi.h` (rama `jit-ps3mapi`) | Llamadas a PS3MAPI reescritas; los opcodes y el orden de argumentos se tomaron como referencia de github.com/bucanero/ps3mapi-lib (MIT) y github.com/crystalct/ps3mapidynarec (GPLv2) sin copiar su código |

## Núcleo de sonido

`src/audio/snd_voice.h` y las rutas nuevas de `src/audio/snd_mix.c` adaptan
`desmume/src/SPU.cpp` y `SPU.h` de [TASEmulators/desmume](https://github.com/TASEmulators/desmume/tree/fc504ee0bc9ac3434cafcaae7b129c025499a609),
commit `fc504ee0bc9ac3434cafcaae7b129c025499a609` (consulta 2026-10-28).
Licencia comprobada en las cabeceras: GPL-2.0-or-later.
Copyright (C) 2006 yopyop; Copyright (C) 2006 Theo Berkau;
Copyright (C) 2008-2025 DeSmuME team. Ideas borrowed from Stephane Dallongeville's SCSP core.
Se adaptan el avance por muestra, la diferencia e índice ADPCM, la restauración
del bucle, la secuencia PSG/ruido, el redondeo de volumen/paneo y la selección,
temporizador y FIFO de 16 muestras de SOUNDCAP. Las tablas IMA coinciden con las
del estándar que ya estaban en el proyecto. Sin C++, asignaciones ni dependencias
del emulador de origen; reloj entero nativo y bus LE propios. SOUNDBIAS conserva
una implementación explícita (DeSmuME lo ignora); los casos límite y diferencias
se describen en `fase2.md`. El modo anterior se conserva para comparación.

## Datos de compatibilidad de guardado

Consulta del 2026-10-26: [GBATEK, comandos SPI del cartucho infrarrojo](https://mgba-emu.github.io/gbatek/#ds-cart-infrared-cartridge-spi-commands), prefijo 00h y cambio de 1 a 4 MHz; [DeSmuME, mc.cpp](https://github.com/TASEmulators/desmume/blob/master/desmume/src/mc.cpp), GPL-2.0-o-posterior, tratamiento de 00h y RDSR. Implementación propia del paso hacia la flash, sin copiar código. JEDEC y latencias sin cambios: el fallo observado ocurre en RDSR antes de cualquier RDID.

| Archivo | Origen | Licencia | Notas |
|---|---|---|---|
| `src/core/save.c` (tabla `known[]`) | DeSmuME, `desmume/src/mc.cpp` (lista blanca por código de juego: `ASMK`, `AL3`, `AH5`, `AVH`, `AQ3` con dirección de un byte; `BDE`, `BPV` con dos; consultada el 2026-10-19) | GPL-2.0-o-posterior | Solo se tomaron los códigos y el dato (ancho de dirección), no código. La idea de deducir por el número de bytes de dirección es de su autodetección; la implementación es propia |
| `src/core/save.c` (Pokémon, Mario Kart DS, NSMB, SM64 DS) | Hechos de compatibilidad (tamaño del chip de cada juego), GBATEK y los archivos de guardado que se ven en uso | datos, no obra | DeSmuME no trae tabla de tamaños por juego (usa una base externa por CRC); no se tomó nada de melonDS ni de NooDS (GPL-3.0) |
| `src/core/save.c` (`AMH`, Metroid Prime Hunters) | Conversaciones AUXSPI observadas del respaldo propio europeo: dirección de tres bytes, escritura 0Ah y lectura 03h hasta 03DF00h; [bitácora de desarrollo de Prime Hunters](https://github.com/mstan/MetroidPrimeHuntersRecomp/blob/main/docs/BRINGUP.md), apartado 6, consultado el 2026-10-21 | Hechos de compatibilidad, no código | La bitácora declara Flash de 256 KiB para AMHE; las conversaciones de AMHP concuerdan. Solo se consulta ese documento; no se toma código, datos de ROM ni implementaciones de otros emuladores |
| `src/core/save.c` (escritura parcial Flash 0Ah) | [Micron M45PE20, revisión B, marzo de 2014](https://www.alliancememory.com/wp-content/uploads/M45PE20_rev_b.pdf), página 24, PAGE WRITE; consultada el 2026-10-21 | Hechos de hardware | Los bytes no dirigidos de una página se conservan aunque haya un borrado interno. 0Ah permite cambiar bits en ambos sentidos; 02h solo de 1 a 0. Implementación propia, sin copiar texto ni código |

## Inicialización local Wi-Fi

Consulta del 2026-10-28: [GBATEK, calibración del firmware](https://problemkaputt.de/gbatek-ds-firmware-wifi-calibration-data.htm),
[mapa de E/S](https://problemkaputt.de/gbatek.htm#dswifiiomap), control, apagado, baseband y registros no usados.
`src/core/wifi.c` y el bloque de configuración de `src/core/spi.c` son implementaciones propias de esa descripción:
longitud, CRC, máscaras, memoria local y acceso BB. Las tablas de calibración BB/RF son ceros sintéticos; no se tomó firmware,
BIOS, claves ni calibración de una consola. No hay transmisión ni recepción.

También se consultaron [DeSmuME, mc.cpp](https://github.com/TASEmulators/desmume/blob/master/desmume/src/mc.cpp)
(00h, RDSR y versión IR 08h/AAh) y
[firmware.cpp](https://github.com/TASEmulators/desmume/blob/master/desmume/src/firmware.cpp)
(longitud y CRC del bloque Wi-Fi), ambos GPL-2.0-o-posterior. Sin copiar código ni tablas; la traza de HeartGold
anterior al aviso no solicita RDID ni 08h, por lo que no se cambia AUXSPI ni su identificador Flash.

## Toolchain (no se distribuye con el repositorio)

| Herramienta | Uso | Licencia | Notas |
|---|---|---|---|
| ps3toolchain / PSL1GHT (`ps3dev`) | compilar los programas de PS3 | GPL/LGPL (GCC, binutils), MIT (PSL1GHT) | Nunca el SDK de Sony. Viene dentro de la imagen de Docker de Salsa64 |
| NVIDIA Cg Toolkit 3.1 | `cgcomp` (shaders del RSX) | Propietaria | Solo dentro de la imagen local de Docker: **la imagen no se publica** |
| Debian `gcc-powerpc64-linux-gnu`, `qemu-user-static` | pruebas big-endian en la Mac | GPL | Solo herramientas de prueba |

## ROMs de prueba y su toolchain

| Origen | Uso | Licencia | Notas |
|---|---|---|---|
| BlocksDS v1.24.0 (github.com/blocksds/sdk; imagen `skylyrac/blocksds` fijada por digest) | construir `tests/roms` | libnds y crt0 zlib; picolibc MIT/BSD; libgcc GPL-3.0 + excepción de runtime; ndstool GPL-3.0/MIT | Lo que acaba dentro de las ROMs y sus avisos: `tests/roms/homebrew/AVISOS.md` y `docs/fase0.md` (0.2) |
| melonDS 1.1 (github.com/melonDS-emu/melonDS) | emulador de referencia, solo para comparar | GPL-3.0 | Instalado fuera del repositorio; `tools/melonds-run.py` solo lo lanza y lee su memoria por GDB. **No se copia código suyo** |
| DeSmuME | referencia y adaptación del sonido | GPL-2.0-or-later | Origen fijado y avisos en «Núcleo de sonido»; no se distribuye el emulador |
| NooDS | referencia posible | GPL-3.0 | No se consulta ni se copia su código |
| gba-suite (jsmolka) | modelo para pruebas de ARMv4T | MIT | No se copió nada |
| RockWrestler, armwrestler-gba-fixed | — | sin licencia visible | **No se copian ni redistribuyen** |

Código propio: `tests/roms/src/` (marco `sds`, `hola`, `cpu9` y su modelo de
ARM, ARM7 mínimo, ícono) y `tools/melonds-run.py`.

Código propio de la Fase 1.3: `src/core/save.c`, `tests/roms/src/{ocio,carga,save}/`, `tools/{carga-gold.sh,melonds-dump.py}` y los cambios de `sched.c`, `spi.c` y `tests/phase1/nucleo/`; escrito desde GBATEK, sin código de melonDS, NooDS ni DeSmuME.

Código propio de la Fase 1.2: `src/core/` (máquina de la DS), `src/bios/` (BIOS en HLE y arranque directo), `src/host/cpurun.c`,
`tests/roms/src/{mem,irq,dma,ipc,bios,periph,demo}/` y `common/hw.h`, `tests/phase1/nucleo/`, `tools/{gen-bios-vectors,compare-image}.py`.
Escrito desde GBATEK; melonDS solo se lanza y se lee su memoria por GDB; sin código de melonDS, NooDS ni DeSmuME. Los
manejadores de IRQ de la BIOS son seis y nueve instrucciones ARM escritas para el contrato que documenta GBATEK
(ensambladas aparte con `arm-none-eabi-as`). Los datos comprimidos de las pruebas de la BIOS los generan compresores
propios (`tools/gen-bios-vectors.py`) desde la descripción de los formatos.

Código propio de la Fase 1.1: `src/cpu/` (intérpretes ARM7/ARM9), `src/host/` (corredor de ROMs, máquina mínima y banco de los intérpretes), `tests/unit/test_acore_*.c` y `acore_tm.h`, `tests/roms/src/cpuarm/` y `tests/roms/src/common/sds7.c`; `tools/cpurun.sh`. Los grupos de `tests/roms/src/cpu9/` se movieron a `groups.h` para compartirlos con `cpuarm`. Sin código de melonDS, NooDS ni DeSmuME: melonDS se usa solo como emulador de referencia (se lanza y se lee su memoria por GDB con `tools/melonds-run.py`).

Código propio de la Fase 0.5 y 0.6, escrito desde GBATEK (documentación, sin
copiar código de ningún emulador) y desde las bibliotecas MIT del proyecto:
`src/gpu2d/` (referencia, compositor SPE/host y escenas sintéticas),
`src/frontend/{dspad,layout}.{h,c}` (entrada y geometría de las pantallas),
`tests/phase0/spe-gpu2d` y `tests/phase0/dual-screen`, `tools/raw-png.py`. De la Fase 0.7: `src/jit/` (codificadores ARM y PowerPC desde los manuales públicos, traductor, intérprete de referencia) y `tests/phase0/jit-arm`; `mk/rec-cache.ld` y `tests/phase0/jit-arm/rec_cache.c` están adaptados de la caché de código y su prueba de Salsa64 (código propio del autor). El
texto en pantalla usa la fuente 8x13 de X11 (dominio público) que ya trae
`lib/rsxkit`.
## Documentación consultada (sin código)

| Fuente | Para qué | Notas |
|---|---|---|
| GBATEK (Martin Korth), páginas por tema de problemkaputt.de: mapas de memoria, control de WRAM y VRAM, interrupciones, temporizadores, DMA, IPC, teclado (EXTKEYIN), SPI, firmware (cabecera y datos de usuario), pantalla táctil, gestión de energía, RTC, cartucho (puertos, protocolo y cabecera), funciones de la BIOS (resumen, Halt, aritméticas, copia de memoria, descompresión, varias), matemáticas, control de energía, memoria del cartucho y RAM principal, modos de video y captura | `src/core` y `src/bios` (Fase 1.2): comportamiento de cada periférico, formatos de los descompresores y datos de usuario del firmware | Leído el 2026-10-17; solo hechos de hardware, nada de texto ni código. Lo que GBATEK no dice y se decidió de otra manera (valores iniciales, cola de respuesta del táctil, calibración generada) está en el encabezado del archivo que lo decide |
| GBATEK (Martin Korth), «DS Cartridge Backup» (problemkaputt.de) | `src/core/save.c` (Fase 1.3): tipos y tamaños de EEPROM, FRAM y Flash, órdenes y bytes de dirección de cada uno, registro de estado (WIP, WEL, WP, SRWD), tamaños de página, qué contestan RDSR y RDID y cómo se infieren el ancho de dirección y el tamaño | Leído el 2026-10-17; solo hechos de hardware (y los nombres de los juegos de ejemplo para la tabla de tres códigos), nada de texto ni código |
| melonDS 1.1 (GPLv3), usado como emulador de referencia | Fase 1.3: qué valores deja en la RAM compartida del arranque (segunda copia del identificador del chip, CRC16 de la cabecera y del área segura, 5835h), el tamaño del archivo de guardado que crea para New Super Mario Bros. (8192 bytes) y Mario Kart DS (262144), y sus divergencias con GBATEK en el chip de guardado (tabla de `docs/fase1.md`) | Solo se lanzó y se leyó su memoria y sus registros por el stub de GDB; sin código de melonDS |
| Fragmentos de código de los respaldos del autor (unas decenas de instrucciones del ARM9 y del ARM7 de New Super Mario Bros., volcadas de la RAM de la emulación y desensambladas con objdump) | Entender, a mano, por qué dos juegos se detenían (la rutina de apagado y la espera sobre un indicador); la causa real se confirmó con el chip de guardado y las escrituras del firmware | Solo para diagnosticar: no se guardó ni se copió nada, y lo descubierto se describe por el comportamiento del hardware que faltaba |
| Desensamblado del `crt0` de BlocksDS y de los símbolos de libnds (objdump de la imagen de Docker; ambos son zlib/MPL-2.0) | Entender el apretón de manos por IPCSYNC del arranque, dónde pone libnds su manejador de IRQ y sus banderas de IntrWait, y los registros de las SWI | Es la herramienta de las ROMs de prueba, no material de Nintendo; no se copió ni se guarda su desensamblado |

| Fuente | Para qué | Notas |
|---|---|---|
| GBATEK (Martin Korth): reglas de alineación de la CPU ARM, LDM/STM, multiplicación, excepciones, transferencia de un solo dato (LDR/STR/PLD), PSR (MRS/MSR), CP15 (ID, registro de control, TCM) | `src/cpu/` (Fase 1.1): comportamiento por versión (ARMv4T / ARMv5TE), vectores y LR de cada excepción, registro de control y regiones de TCM | Leído el 2026-10-17 en las páginas por tema de problemkaputt.de; solo se tomaron hechos de hardware, nada de texto ni código |
| ARM Architecture Reference Manual (DDI 0100I), ARM7TDMI y ARM946E-S TRM | `src/cpu/`: semántica de las instrucciones ARM y Thumb, modelo de abortos, Q y saturación, multiplicaciones de 16 bits | Referencia de la semántica; la codificación y los casos de borde se escribieron de memoria del manual y se contrastaron con la ROM `cpuarm` en melonDS. No se copió texto |
| GBATEK (Martin Korth), secciones del 3D de la DS | `tests/phase0/spe-raster3d`: campos de TEXIMAGE_PARAM y PLTT_BASE, formatos de textura (directo A1BGR5, paletas de 16 y 256 con el índice 0 transparente), expansión de 5 a 6 bits, fórmulas de modulación y de mezcla alfa | Solo la descripción del hardware; no se copió código de ningún emulador |
| Documentación del SPU (intrínsecos de spu-gcc en `spu_internals.h` del toolchain) | `r3d_vec.h`: `spu_re` es `fi(frest)`; recíproco con un paso de Newton | Parte del toolchain (ps3toolchain) |

El rasterizador de `tests/phase0/spe-raster3d` (núcleo, referencia, escena y
programa SPU) es código propio; usa `lib/spukit` como biblioteca.

| Fuente | Para qué | Notas |
|---|---|---|
| GBATEK (Martin Korth), motores 2D, fondos, OBJ, ventanas, efectos de color, DISPCNT, captura y visualización de memoria principal | `src/gpu2d/` y `src/core/video.c` (Fase 2.1) | Solo hechos de hardware; ni texto ni código |
| melonDS 1.1 (GPL-3.0), solo ejecutado | Comparar la imagen del motor A con la de las ROMs propias (`tools/gfx-compare.py`) y medir líneas y mosaico por caja negra | **No se copió ni se leyó su código**; las fórmulas de color y el mosaico salieron de ajustar el comportamiento observado. Sin NooDS ni DeSmuME |

| Fuente | Para qué | Notas |
|---|---|---|
| GBATEK (Martin Korth), sonido de la DS (canales, formatos PCM8/PCM16/IMA-ADPCM/PSG y ruido, SOUNDCNT, SOUNDBIAS, captura) y FIFO de comandos del motor de geometría (GXSTAT, GXFIFO, IRQ 21) | `src/audio/`, `src/core/sound.c`, la FIFO de `src/core/io.c` (Fase 2.2) | Solo hechos de hardware; ni texto ni código |
| IMA ADPCM (especificación pública de IMA/DVI): tabla de 89 pasos y ajuste de índice | `src/audio/snd_mix.c`, `tools/gen-snd-data.py` | Datos del estándar, de dominio público; el codificador de prueba es propio |
| melonDS 1.1 (GPL-3.0), solo ejecutado | Comparar muestra a muestra el mezclador de sonido (`tools/snd-compare.py`), las tablas de las SWI 1Ah–1Ch (`tools/gen-bios-tables.py --check`) y el comportamiento de la FIFO de geometría (ROM `gx`) | **No se copió ni se leyó su código**; las fórmulas salieron de ajustar su comportamiento (capturas de SNDCAP y valores devueltos por la BIOS libre). Las tablas **no** se copiaron: se generan con su fórmula |



MIT License

Copyright (c) 2026 ricowp81

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


MIT License

Copyright (c) 2026 ricowp81

Permission is hereby granted, free of charge, to any person obtaining a copy
of this software and associated documentation files (the "Software"), to deal
in the Software without restriction, including without limitation the rights
to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
copies of the Software, and to permit persons to whom the Software is
furnished to do so, subject to the following conditions:

The above copyright notice and this permission notice shall be included in all
copies or substantial portions of the Software.

THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
SOFTWARE.


                    GNU GENERAL PUBLIC LICENSE
                       Version 2, June 1991

 Copyright (C) 1989, 1991 Free Software Foundation, Inc.,
 <https://fsf.org/>
 Everyone is permitted to copy and distribute verbatim copies
 of this license document, but changing it is not allowed.

                            Preamble

  The licenses for most software are designed to take away your
freedom to share and change it.  By contrast, the GNU General Public
License is intended to guarantee your freedom to share and change free
software--to make sure the software is free for all its users.  This
General Public License applies to most of the Free Software
Foundation's software and to any other program whose authors commit to
using it.  (Some other Free Software Foundation software is covered by
the GNU Lesser General Public License instead.)  You can apply it to
your programs, too.

  When we speak of free software, we are referring to freedom, not
price.  Our General Public Licenses are designed to make sure that you
have the freedom to distribute copies of free software (and charge for
this service if you wish), that you receive source code or can get it
if you want it, that you can change the software or use pieces of it
in new free programs; and that you know you can do these things.

  To protect your rights, we need to make restrictions that forbid
anyone to deny you these rights or to ask you to surrender the rights.
These restrictions translate to certain responsibilities for you if you
distribute copies of the software, or if you modify it.

  For example, if you distribute copies of such a program, whether
gratis or for a fee, you must give the recipients all the rights that
you have.  You must make sure that they, too, receive or can get the
source code.  And you must show them these terms so they know their
rights.

  We protect your rights with two steps: (1) copyright the software, and
(2) offer you this license which gives you legal permission to copy,
distribute and/or modify the software.

  Also, for each author's protection and ours, we want to make certain
that everyone understands that there is no warranty for this free
software.  If the software is modified by someone else and passed on, we
want its recipients to know that what they have is not the original, so
that any problems introduced by others will not reflect on the original
authors' reputations.

  Finally, any free program is threatened constantly by software
patents.  We wish to avoid the danger that redistributors of a free
program will individually obtain patent licenses, in effect making the
program proprietary.  To prevent this, we have made it clear that any
patent must be licensed for everyone's free use or not licensed at all.

  The precise terms and conditions for copying, distribution and
modification follow.

                    GNU GENERAL PUBLIC LICENSE
   TERMS AND CONDITIONS FOR COPYING, DISTRIBUTION AND MODIFICATION

  0. This License applies to any program or other work which contains
a notice placed by the copyright holder saying it may be distributed
under the terms of this General Public License.  The "Program", below,
refers to any such program or work, and a "work based on the Program"
means either the Program or any derivative work under copyright law:
that is to say, a work containing the Program or a portion of it,
either verbatim or with modifications and/or translated into another
language.  (Hereinafter, translation is included without limitation in
the term "modification".)  Each licensee is addressed as "you".

Activities other than copying, distribution and modification are not
covered by this License; they are outside its scope.  The act of
running the Program is not restricted, and the output from the Program
is covered only if its contents constitute a work based on the
Program (independent of having been made by running the Program).
Whether that is true depends on what the Program does.

  1. You may copy and distribute verbatim copies of the Program's
source code as you receive it, in any medium, provided that you
conspicuously and appropriately publish on each copy an appropriate
copyright notice and disclaimer of warranty; keep intact all the
notices that refer to this License and to the absence of any warranty;
and give any other recipients of the Program a copy of this License
along with the Program.

You may charge a fee for the physical act of transferring a copy, and
you may at your option offer warranty protection in exchange for a fee.

  2. You may modify your copy or copies of the Program or any portion
of it, thus forming a work based on the Program, and copy and
distribute such modifications or work under the terms of Section 1
above, provided that you also meet all of these conditions:

    a) You must cause the modified files to carry prominent notices
    stating that you changed the files and the date of any change.

    b) You must cause any work that you distribute or publish, that in
    whole or in part contains or is derived from the Program or any
    part thereof, to be licensed as a whole at no charge to all third
    parties under the terms of this License.

    c) If the modified program normally reads commands interactively
    when run, you must cause it, when started running for such
    interactive use in the most ordinary way, to print or display an
    announcement including an appropriate copyright notice and a
    notice that there is no warranty (or else, saying that you provide
    a warranty) and that users may redistribute the program under
    these conditions, and telling the user how to view a copy of this
    License.  (Exception: if the Program itself is interactive but
    does not normally print such an announcement, your work based on
    the Program is not required to print an announcement.)

These requirements apply to the modified work as a whole.  If
identifiable sections of that work are not derived from the Program,
and can be reasonably considered independent and separate works in
themselves, then this License, and its terms, do not apply to those
sections when you distribute them as separate works.  But when you
distribute the same sections as part of a whole which is a work based
on the Program, the distribution of the whole must be on the terms of
this License, whose permissions for other licensees extend to the
entire whole, and thus to each and every part regardless of who wrote it.

Thus, it is not the intent of this section to claim rights or contest
your rights to work written entirely by you; rather, the intent is to
exercise the right to control the distribution of derivative or
collective works based on the Program.

In addition, mere aggregation of another work not based on the Program
with the Program (or with a work based on the Program) on a volume of
a storage or distribution medium does not bring the other work under
the scope of this License.

  3. You may copy and distribute the Program (or a work based on it,
under Section 2) in object code or executable form under the terms of
Sections 1 and 2 above provided that you also do one of the following:

    a) Accompany it with the complete corresponding machine-readable
    source code, which must be distributed under the terms of Sections
    1 and 2 above on a medium customarily used for software interchange; or,

    b) Accompany it with a written offer, valid for at least three
    years, to give any third party, for a charge no more than your
    cost of physically performing source distribution, a complete
    machine-readable copy of the corresponding source code, to be
    distributed under the terms of Sections 1 and 2 above on a medium
    customarily used for software interchange; or,

    c) Accompany it with the information you received as to the offer
    to distribute corresponding source code.  (This alternative is
    allowed only for noncommercial distribution and only if you
    received the program in object code or executable form with such
    an offer, in accord with Subsection b above.)

The source code for a work means the preferred form of the work for
making modifications to it.  For an executable work, complete source
code means all the source code for all modules it contains, plus any
associated interface definition files, plus the scripts used to
control compilation and installation of the executable.  However, as a
special exception, the source code distributed need not include
anything that is normally distributed (in either source or binary
form) with the major components (compiler, kernel, and so on) of the
operating system on which the executable runs, unless that component
itself accompanies the executable.

If distribution of executable or object code is made by offering
access to copy from a designated place, then offering equivalent
access to copy the source code from the same place counts as
distribution of the source code, even though third parties are not
compelled to copy the source along with the object code.

  4. You may not copy, modify, sublicense, or distribute the Program
except as expressly provided under this License.  Any attempt
otherwise to copy, modify, sublicense or distribute the Program is
void, and will automatically terminate your rights under this License.
However, parties who have received copies, or rights, from you under
this License will not have their licenses terminated so long as such
parties remain in full compliance.

  5. You are not required to accept this License, since you have not
signed it.  However, nothing else grants you permission to modify or
distribute the Program or its derivative works.  These actions are
prohibited by law if you do not accept this License.  Therefore, by
modifying or distributing the Program (or any work based on the
Program), you indicate your acceptance of this License to do so, and
all its terms and conditions for copying, distributing or modifying
the Program or works based on it.

  6. Each time you redistribute the Program (or any work based on the
Program), the recipient automatically receives a license from the
original licensor to copy, distribute or modify the Program subject to
these terms and conditions.  You may not impose any further
restrictions on the recipients' exercise of the rights granted herein.
You are not responsible for enforcing compliance by third parties to
this License.

  7. If, as a consequence of a court judgment or allegation of patent
infringement or for any other reason (not limited to patent issues),
conditions are imposed on you (whether by court order, agreement or
otherwise) that contradict the conditions of this License, they do not
excuse you from the conditions of this License.  If you cannot
distribute so as to satisfy simultaneously your obligations under this
License and any other pertinent obligations, then as a consequence you
may not distribute the Program at all.  For example, if a patent
license would not permit royalty-free redistribution of the Program by
all those who receive copies directly or indirectly through you, then
the only way you could satisfy both it and this License would be to
refrain entirely from distribution of the Program.

If any portion of this section is held invalid or unenforceable under
any particular circumstance, the balance of the section is intended to
apply and the section as a whole is intended to apply in other
circumstances.

It is not the purpose of this section to induce you to infringe any
patents or other property right claims or to contest validity of any
such claims; this section has the sole purpose of protecting the
integrity of the free software distribution system, which is
implemented by public license practices.  Many people have made
generous contributions to the wide range of software distributed
through that system in reliance on consistent application of that
system; it is up to the author/donor to decide if he or she is willing
to distribute software through any other system and a licensee cannot
impose that choice.

This section is intended to make thoroughly clear what is believed to
be a consequence of the rest of this License.

  8. If the distribution and/or use of the Program is restricted in
certain countries either by patents or by copyrighted interfaces, the
original copyright holder who places the Program under this License
may add an explicit geographical distribution limitation excluding
those countries, so that distribution is permitted only in or among
countries not thus excluded.  In such case, this License incorporates
the limitation as if written in the body of this License.

  9. The Free Software Foundation may publish revised and/or new versions
of the General Public License from time to time.  Such new versions will
be similar in spirit to the present version, but may differ in detail to
address new problems or concerns.

Each version is given a distinguishing version number.  If the Program
specifies a version number of this License which applies to it and "any
later version", you have the option of following the terms and conditions
either of that version or of any later version published by the Free
Software Foundation.  If the Program does not specify a version number of
this License, you may choose any version ever published by the Free Software
Foundation.

  10. If you wish to incorporate parts of the Program into other free
programs whose distribution conditions are different, write to the author
to ask for permission.  For software which is copyrighted by the Free
Software Foundation, write to the Free Software Foundation; we sometimes
make exceptions for this.  Our decision will be guided by the two goals
of preserving the free status of all derivatives of our free software and
of promoting the sharing and reuse of software generally.

                            NO WARRANTY

  11. BECAUSE THE PROGRAM IS LICENSED FREE OF CHARGE, THERE IS NO WARRANTY
FOR THE PROGRAM, TO THE EXTENT PERMITTED BY APPLICABLE LAW.  EXCEPT WHEN
OTHERWISE STATED IN WRITING THE COPYRIGHT HOLDERS AND/OR OTHER PARTIES
PROVIDE THE PROGRAM "AS IS" WITHOUT WARRANTY OF ANY KIND, EITHER EXPRESSED
OR IMPLIED, INCLUDING, BUT NOT LIMITED TO, THE IMPLIED WARRANTIES OF
MERCHANTABILITY AND FITNESS FOR A PARTICULAR PURPOSE.  THE ENTIRE RISK AS
TO THE QUALITY AND PERFORMANCE OF THE PROGRAM IS WITH YOU.  SHOULD THE
PROGRAM PROVE DEFECTIVE, YOU ASSUME THE COST OF ALL NECESSARY SERVICING,
REPAIR OR CORRECTION.

  12. IN NO EVENT UNLESS REQUIRED BY APPLICABLE LAW OR AGREED TO IN WRITING
WILL ANY COPYRIGHT HOLDER, OR ANY OTHER PARTY WHO MAY MODIFY AND/OR
REDISTRIBUTE THE PROGRAM AS PERMITTED ABOVE, BE LIABLE TO YOU FOR DAMAGES,
INCLUDING ANY GENERAL, SPECIAL, INCIDENTAL OR CONSEQUENTIAL DAMAGES ARISING
OUT OF THE USE OR INABILITY TO USE THE PROGRAM (INCLUDING BUT NOT LIMITED
TO LOSS OF DATA OR DATA BEING RENDERED INACCURATE OR LOSSES SUSTAINED BY
YOU OR THIRD PARTIES OR A FAILURE OF THE PROGRAM TO OPERATE WITH ANY OTHER
PROGRAMS), EVEN IF SUCH HOLDER OR OTHER PARTY HAS BEEN ADVISED OF THE
POSSIBILITY OF SUCH DAMAGES.

                     END OF TERMS AND CONDITIONS

            How to Apply These Terms to Your New Programs

  If you develop a new program, and you want it to be of the greatest
possible use to the public, the best way to achieve this is to make it
free software which everyone can redistribute and change under these terms.

  To do so, attach the following notices to the program.  It is safest
to attach them to the start of each source file to most effectively
convey the exclusion of warranty; and each file should have at least
the "copyright" line and a pointer to where the full notice is found.

    <one line to give the program's name and a brief idea of what it does.>
    Copyright (C) <year>  <name of author>

    This program is free software; you can redistribute it and/or modify
    it under the terms of the GNU General Public License as published by
    the Free Software Foundation; either version 2 of the License, or
    (at your option) any later version.

    This program is distributed in the hope that it will be useful,
    but WITHOUT ANY WARRANTY; without even the implied warranty of
    MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
    GNU General Public License for more details.

    You should have received a copy of the GNU General Public License along
    with this program; if not, see <https://www.gnu.org/licenses/>.

Also add information on how to contact you by electronic and paper mail.

If the program is interactive, make it output a short notice like this
when it starts in an interactive mode:

    Gnomovision version 69, Copyright (C) year name of author
    Gnomovision comes with ABSOLUTELY NO WARRANTY; for details type `show w'.
    This is free software, and you are welcome to redistribute it
    under certain conditions; type `show c' for details.

The hypothetical commands `show w' and `show c' should show the appropriate
parts of the General Public License.  Of course, the commands you use may
be called something other than `show w' and `show c'; they could even be
mouse-clicks or menu items--whatever suits your program.

You should also get your employer (if you work as a programmer) or your
school, if any, to sign a "copyright disclaimer" for the program, if
necessary.  Here is a sample; alter the names:

  Yoyodyne, Inc., hereby disclaims all copyright interest in the program
  `Gnomovision' (which makes passes at compilers) written by James Hacker.

  <signature of Moe Ghoul>, 1 April 1989
  Moe Ghoul, President of Vice

This General Public License does not permit incorporating your program into
proprietary programs.  If your program is a subroutine library, you may
consider it more useful to permit linking proprietary applications with the
library.  If this is what you want to do, use the GNU Lesser General
Public License instead of this License.