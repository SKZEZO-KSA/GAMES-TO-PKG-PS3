using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text.Json;
using System.Text;
using System.Text.RegularExpressions;

namespace PkgViewer;

internal static class RetroLauncher
{
    private static string RomExtension(string path)
    {
        string ext=Path.GetExtension(path).ToLowerInvariant();
        if(ext!=".bin" || new FileInfo(path).Length>64*1024*1024)return ext;
        using var stream=File.OpenRead(path);
        byte[] bytes=new byte[Math.Min(stream.Length,0x10200)];
        stream.ReadExactly(bytes);
        if(bytes.AsSpan().StartsWith("NES\x1a"u8))return ".nes";
        if(bytes.Length>=272 && (bytes.AsSpan(256).StartsWith("SEGA GENESIS"u8) ||
            bytes.AsSpan(256).StartsWith("SEGA MEGA DRIVE"u8)))return ".md";
        if(bytes.Length>178 && bytes[178]==150 && BinaryPrimitives.ReadUInt32BigEndian(bytes.AsSpan(4))==0x24ffae51)return ".gba";
        if(bytes.Length>323 && BinaryPrimitives.ReadUInt32BigEndian(bytes.AsSpan(260))==0xceed6666)
            return (bytes[323]&128)!=0?".gbc":".gb";
        int skip=stream.Length%1024==512?512:0;
        foreach(int pos in new[]{0x7fc0+skip,0xffc0+skip})
        {
            if(bytes.Length<pos+32 || (bytes[pos+21]&0xe0)!=32)continue;
            if((BinaryPrimitives.ReadUInt16LittleEndian(bytes.AsSpan(pos+28)) ^
                BinaryPrimitives.ReadUInt16LittleEndian(bytes.AsSpan(pos+30)))==65535)return skip==0?".sfc":".smc";
        }
        return ext;
    }

    private static string? Core(string ext) => ext switch
    {
        ".nes" or ".fds"=>"fceumm", ".sfc" or ".smc"=>"snes9x2010", ".gba"=>"vba_next",
        ".gb" or ".gbc"=>"gambatte", ".md" or ".gen" or ".sms" or ".gg"=>"genesis_plus_gx", ".a26"=>"stella2014",
        ".pce"=>"mednafen_pce_fast", ".ngp" or ".ngc"=>"mednafen_ngp", ".vb"=>"mednafen_vb",
        ".ws" or ".wsc"=>"mednafen_wswan", _=>null
    };

    public static async Task Build(string input,string output,string project,(string Platform,string Title,string? Version) rom,
        string? requestedTitle,Artwork art,Action<string> log,CancellationToken token)
    {
        string extension=RomExtension(input);
        string core=Core(extension)??throw new InvalidOperationException("No PS3 RetroArch core profile for this format.");
        if(new FileInfo(input).Length is <16 or >64*1024*1024)throw new InvalidDataException("Invalid or oversized ROM.");
        byte[] hash;
        using(var data=File.OpenRead(input))hash=SHA256.HashData(data);
        string prefix=extension switch {
            ".nes"=>"YN",".fds"=>"YF",".sfc" or ".smc"=>"YS",".gb"=>"YB",".gbc"=>"YC",
            ".gba"=>"YA",".md" or ".gen"=>"YM",".sms"=>"YT",".gg"=>"YG",".a26"=>"YV",
            ".pce"=>"YP",".ngp"=>"YK",".ngc"=>"YL",".vb"=>"YU",".ws"=>"YW",".wsc"=>"YX",
            _=>throw new InvalidDataException("Unknown platform")
        };
        string id=prefix+(char)('A'+hash[4]%26)+(char)('A'+hash[5]%26)+(BinaryPrimitives.ReadUInt32BigEndian(hash)%100000).ToString("D5");
        string cid="UP0001-"+id+"_00-RETROXMB00000001";
        string title=Converter.XmbTitle(string.IsNullOrWhiteSpace(requestedTitle)?rom.Title:requestedTitle);
        string scratch=Path.Combine(Path.GetDirectoryName(output)!,".retro-"+Guid.NewGuid().ToString("N")[..8]);
        string root=Path.Combine(scratch,"game");
        string user=Path.Combine(root,"USRDIR");
        Directory.CreateDirectory(scratch);
        try
        {
            foreach(string folder in new[]{"roms","savefiles","savestates"})Directory.CreateDirectory(Path.Combine(user,folder));
            token.ThrowIfCancellationRequested();
            string executable=Path.Combine(user,"EBOOT.BIN");
            string assets=Path.Combine(AppContext.BaseDirectory,"web","vendor");
            File.Copy(Path.Combine(assets,"RetroXMB-Launcher.BIN"),executable);
            VerifyLauncher(executable);
            var sfo=Sfo.Read(File.ReadAllBytes(Path.Combine(assets,"Retro.SFO")));
            var fields=sfo.Fields.Select(field=>field.Key switch
            {
                "TITLE"=>field.Edit(title),"TITLE_ID"=>field.Edit(id),"CATEGORY"=>field.Edit("HG"),_=>field
            }).ToList();
            File.WriteAllBytes(Path.Combine(root,"PARAM.SFO"),(sfo with {Fields=fields}).Write());
            File.Copy(Path.Combine(assets,"Retro.PNG"),Path.Combine(root,"ICON0.PNG"));
            Converter.UpdateArtwork(root,art);
            string basePath="/dev_hdd0/game/"+id+"/USRDIR";
            string coreName=core+"_libretro_ps3.SELF";
            Directory.CreateDirectory(Path.Combine(user,"cores"));
            File.Copy(Path.Combine(AppContext.BaseDirectory,"web","vendor","cores",coreName),Path.Combine(user,"cores",coreName));
            string gameName="game"+extension;
            File.Copy(input,Path.Combine(user,"roms",gameName));
            File.WriteAllText(Path.Combine(user,"retroarch.cfg"),
                $"libretro_path = \"{basePath}/cores/{coreName}\"\n"+
                $"libretro_rom_path = \"{basePath}/roms/{gameName}\"\n"+
                $"savefile_directory = \"{basePath}/savefiles\"\nsavestate_directory = \"{basePath}/savestates\"\n"+
                "video_vsync = \"true\"\naudio_sync = \"true\"\nrewind_enable = \"false\"\n");
            File.WriteAllText(Path.Combine(user,"PS3DISC.JSON"),JsonSerializer.Serialize(new {version=rom.Version}));
            BuildPkg.Folder(root,output,cid,5,token);
            log(output);
        }
        finally {Directory.Delete(scratch,true);}
    }

    private static void VerifyLauncher(string path)
    {
        using var stream = File.OpenRead(path);
        if (Convert.ToHexString(SHA256.HashData(stream)) != "F6CA039D178AB4BE042E1787CB8EF3CA940AC29AF5824CA882E13015E0B63644")
            throw new InvalidDataException("RetroXMB EBOOT checksum");
    }

    public static Task Export(string project,string output,Action<string> log)
    {
        string source=Path.Combine(AppContext.BaseDirectory,"web","vendor","RetroXMB-Launcher.BIN");
        VerifyLauncher(source);
        File.Copy(source,output);
        log(output);
        return Task.CompletedTask;
    }

    public static (string Platform,string Title,string? Version)? ReadRom(string path)
    {
        string ext=RomExtension(path);
        var platforms=new Dictionary<string,string>{
            [".nes"]="NES",[".fds"]="FDS",[".sfc"]="SNES",[".smc"]="SNES",[".gba"]="GBA",
            [".gb"]="Game Boy",[".gbc"]="GBC",[".md"]="Mega Drive",[".gen"]="Genesis",
            [".sms"]="Master System",[".gg"]="Game Gear",[".a26"]="Atari 2600",[".nds"]="Nintendo DS",
            [".pce"]="PC Engine",[".ngp"]="Neo Geo Pocket",[".ngc"]="Neo Geo Pocket Color",
            [".vb"]="Virtual Boy",[".ws"]="WonderSwan",[".wsc"]="WonderSwan Color"
        };
        if(!platforms.TryGetValue(ext,out string? platform))return null;
        string title=Regex.Replace(Path.GetFileNameWithoutExtension(path),@"^\d{4}\s*-\s*|\s+(?:(?:\([^)]*\)|\[[^\]]*\])\s*)+$","");
        using var file=File.OpenRead(path);
        string? version=null;
        int offset=ext switch { ".gba"=>0xbc, ".gb" or ".gbc"=>0x14c, ".nds"=>0x1e, _=>-1 };
        if(offset>=0 && file.Length>offset)
        {
            file.Position=offset;version=file.ReadByte().ToString();
        }
        if(ext is ".md" or ".gen" && file.Length>=0x18e)
        {
            file.Position=0x180;
            byte[] field=new byte[14];file.ReadExactly(field);
            version=Regex.Match(Encoding.ASCII.GetString(field).Trim(),@"-(\d{2})$").Groups[1].Value;
        }
        if(ext is ".sfc" or ".smc")
        {
            int skip=file.Length%1024==512?512:0;
            byte[] header=new byte[32];
            foreach(int head in new[]{0x7fc0,0xffc0,0x40ffc0})
            {
                if(file.Length<head+skip+32)continue;
                file.Position=head+skip;file.ReadExactly(header);
                if((header[21]&0xe0)==0x20 &&
                    (BinaryPrimitives.ReadUInt16LittleEndian(header.AsSpan(28))^BinaryPrimitives.ReadUInt16LittleEndian(header.AsSpan(30)))==0xffff)
                { version=header[27].ToString();break; }
            }
        }
        if(string.IsNullOrWhiteSpace(version))
        {
            var rev=Regex.Match(Path.GetFileName(path),@"\(Rev\s+([^)]+)\)",RegexOptions.IgnoreCase);
            version=rev.Success?rev.Groups[1].Value:null;
        }
        return (platform,title,version);
    }
}

