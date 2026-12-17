using System.Diagnostics;
using System.Text;
using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Drawing.Drawing2D;
using System.Drawing.Imaging;
using System.Text.RegularExpressions;

namespace PkgViewer;

internal sealed record Artwork(string? Icon, string? Background, bool RemoveIcon, bool RemoveBackground);

internal static class Converter
{
    public const string DefaultProject = @"C:\Users\hp\Desktop\Project";

    public static async Task Run(string program, string cwd, Action<string> log, CancellationToken token, params string[] args)
    {
        var start = new ProcessStartInfo(program) { WorkingDirectory = cwd, UseShellExecute = false, RedirectStandardOutput = true, RedirectStandardError = true, CreateNoWindow = true };
        foreach (string arg in args) start.ArgumentList.Add(arg);
        using var process = new Process { StartInfo = start };
        process.OutputDataReceived += (_, e) => { if (e.Data != null) log(e.Data); };
        process.ErrorDataReceived += (_, e) => { if (e.Data != null) log(e.Data); };
        process.Start();
        process.BeginOutputReadLine();
        process.BeginErrorReadLine();
        try { await process.WaitForExitAsync(token); }
        catch (OperationCanceledException)
        {
            if (!process.HasExited) process.Kill(entireProcessTree:true);
            await process.WaitForExitAsync();
            throw;
        }
        process.WaitForExit();
        if (process.ExitCode != 0) throw new InvalidOperationException($"{Path.GetFileName(program)} exited with code {process.ExitCode}.");
    }

    public static async Task Convert(string input, string output, string project, string? popEngine, string? configDir, string? configFile, Artwork art, Action<string> log, CancellationToken token = default, string? title = null)
    {
        token.ThrowIfCancellationRequested();
        title=string.IsNullOrWhiteSpace(title)?null:XmbTitle(title);
        input = Path.GetFullPath(input);
        output = Path.GetFullPath(output);
        if (!Path.GetExtension(output).Equals(".pkg", StringComparison.OrdinalIgnoreCase) || File.Exists(output))
            throw new IOException("Choose a new .pkg output.");
        if(RetroLauncher.ReadRom(input) is { } rom)
        {
            await RetroLauncher.Build(input,output,project,rom,title,art,log,token);
            return;
        }
        var disc = Disc.Open(input);
        var tools = Path.Combine(project, "PS1 BIN", "PS3Tools", "tools");
        var scratch = Path.Combine(Path.GetDirectoryName(output)!, ".ps3-" + Guid.NewGuid().ToString("N")[..12]);
        Directory.CreateDirectory(scratch);
        try
        {
            string made = Path.Combine(scratch, "game.pkg");
            log($"{disc.Platform} {disc.Serial} {disc.Version}");
            if (disc.Platform == "PS1")
            {
                if (Path.GetExtension(input).Equals(".bin", StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("Select the BIN's CUE to preserve track and audio layout.");
                string installed = Path.Combine(AppContext.BaseDirectory, "engines", "pop-fe");
                string? bundled = Directory.Exists(installed) ? Directory.EnumerateFiles(installed, "pop-fe.exe", SearchOption.AllDirectories).FirstOrDefault() : null;
                var engine = Path.GetFullPath(popEngine ?? bundled ?? Path.Combine(project, "PS1", "pop-fe.exe"));
                string engineDir = Path.GetDirectoryName(engine)!;
                foreach (string support in new[] { "PS3LOGO.DAT", "pkg.exe", "cue2cu2.exe", "binmerge.exe", "sign3.exe", "lcp.exe", "ffmpeg.exe" })
                {
                    string file = Path.Combine(engineDir, support);
                    if (File.Exists(file)) File.Copy(file, Path.Combine(scratch, support));
                }
                foreach (string resource in new[] { "atracdenc", "pspconfigs", "ps3configs", "themes", "libcrypt", "ppf", "lzrc" })
                {
                    string directory = Path.Combine(engineDir,resource);
                    if (Directory.Exists(directory)) CopyTemplate(directory, Path.Combine(scratch,resource));
                }
                string source = PrepareCue(input, scratch);
                bool cdda = Path.GetExtension(source).Equals(".cue",StringComparison.OrdinalIgnoreCase)
                    && Regex.IsMatch(File.ReadAllText(source), @"^\s*TRACK\s+\d+\s+AUDIO\b", RegexOptions.Multiline | RegexOptions.IgnoreCase);
                if (cdda && !File.Exists(Path.Combine(scratch,"atracdenc","src","atracdenc.exe")))
                    throw new InvalidOperationException("CD audio needs atracdenc. Install the complete Windows pop-fe distribution.");
                bool script = engine.EndsWith(".py", StringComparison.OrdinalIgnoreCase);
                string runner = script ? "py.exe" : engine;
                string[] prefix = script ? ["-3",engine] : [];
                var menu = new System.Collections.Concurrent.ConcurrentQueue<string>();
                await Run(runner,scratch,menu.Enqueue,token,[..prefix,"--help"]);
                bool HasOption(string option) => menu.Any(line=>line.Contains(option,StringComparison.Ordinal));
                var args = new List<string>(prefix) { "--ps3-pkg=" + made };
                if (HasOption("--ps3-no-lzrc") && Environment.GetEnvironmentVariable("POPFE_NO_LZRC")=="1") args.Add("--ps3-no-lzrc");
                if (HasOption("--force-no-assets")) args.Add("--force-no-assets");
                if (!string.IsNullOrWhiteSpace(title) && HasOption("--title")) args.Add("--title="+title.Trim());
                if (HasOption("--game_id") && disc.Serial is string serial && Regex.IsMatch(serial, @"^[A-Z]{4}-\d{5}$")) args.Add("--game_id="+serial.Replace("-",""));
                args.Add(source);
                int audioFailure = 0;
                await Run(runner, scratch, line =>
                {
                    if (line.Contains("without support for CDDA",StringComparison.OrdinalIgnoreCase) || line.Contains("Can not convert CDDA",StringComparison.OrdinalIgnoreCase))
                        Interlocked.Exchange(ref audioFailure, 1);
                    log(line);
                }, token,args.ToArray());
                if (cdda && audioFailure != 0) throw new InvalidOperationException("pop-fe did not encode CD audio.");
                if (!File.Exists(made)) throw new IOException("pop-fe produced no package.");
                if (art != new Artwork(null, null, false, false))
                {
                    using var pkg = new Pkg(made);
                    if (pkg.Retail) throw new InvalidOperationException("Artwork changes require a Debug PS1 package.");
                    string edited = Path.Combine(scratch, "edited");
                    pkg.Extract(pkg.Entries, edited, token);
                    UpdateArtwork(edited, art);
                    string rebuilt = Path.Combine(scratch, "edited.pkg");
                    BuildPkg.Folder(edited, rebuilt, pkg.ContentId, pkg.ContentType, token);
                    made = rebuilt;
                }
            }
            else if (disc.Platform == "PS2")
            {
                if (disc.Stride != 2048) log("PS2 CD: preserving the raw sector image. Confirm CD compatibility on the console.");
                string root = Path.Combine(scratch, "game");
                string key = Path.Combine(scratch,"ps2.key");
                string contentId = WritePs2Defaults(root,key);
                string user = Path.Combine(root, "USRDIR");
                string encName = "ISO.BIN.ENC";
                string encoded = Path.Combine(user, encName);
                string? config = Config(disc.Serial, configDir, configFile);
                byte[]? configData=null;
                if(config==null){
                    var bundled=BundledConfig(disc.Serial??string.Empty,File.ReadAllBytes(key));
                    if(bundled!=null){
                        config=Path.Combine(scratch,"auto.ENC");
                        File.WriteAllBytes(config,bundled);
                    }
                }
                if (config != null)
                {
                    byte[] data = File.ReadAllBytes(config);
                    if (data.Length < 64 || !data.AsSpan(0,4).SequenceEqual("PS2\0"u8) ||
                        !System.Text.Encoding.ASCII.GetString(data,16,36).Equals(contentId,StringComparison.Ordinal))
                        throw new InvalidDataException("CONFIG must be encrypted for this PS2 Classics placeholder.");
                    File.WriteAllBytes(Path.Combine(user,"CONFIG"), data);
                    configData=data;
                    log("CONFIG: " + config);
                }
                else log("CONFIG: no exact encrypted match selected.");
                string installId=Ps2InstallId(disc.ImagePath,configData,token);
                string installContentId="UP0000-"+installId+"_00-PS2CLASSICS00000";
                await Run(Path.Combine(tools,"ps2classic.exe"), scratch, log, token,"e", "cex", key, disc.ImagePath, encoded, encName, contentId);
                if (!File.Exists(encoded) || new FileInfo(encoded).Length <= new FileInfo(disc.ImagePath).Length)
                    throw new IOException("PS2 Classics engine did not produce a complete encrypted image.");
                string param = Path.Combine(root, "PARAM.SFO");
                var sfo = Sfo.Read(File.ReadAllBytes(param));
                File.WriteAllBytes(param, (sfo with { Fields = sfo.Fields.Select(f => f.Key switch
                {
                    "TITLE"=>f.Edit(string.IsNullOrWhiteSpace(title)?Path.GetFileNameWithoutExtension(input):title.Trim()),
                    "TITLE_ID"=>f.Edit(installId),
                    _=>f
                }).ToList() }).Write());
                File.WriteAllText(Path.Combine(user,"PS3DISC.JSON"),System.Text.Json.JsonSerializer.Serialize(new { serial = disc.Serial, version = disc.Version }));
                UpdateArtwork(root, art);
                BuildPkg.Folder(root, made, installContentId, 4, token);
            }
            else throw new InvalidOperationException("Use the PSP2PS3 or RetroXMB engine for this platform.");
            using (var verify = new Pkg(made))
            {
                if (!verify.Entries.Any(e => e.Name.EndsWith("PARAM.SFO", StringComparison.OrdinalIgnoreCase)))
                    throw new InvalidDataException("Package lacks PARAM.SFO.");
                if (disc.Platform=="PS1" && verify.ContentId.Contains("-UNKN00000_",StringComparison.OrdinalIgnoreCase))
                    throw new InvalidDataException("Unknown PS1 install ID. Check the original disc and CUE.");
                log($"{verify.ContentId} · {verify.Entries.Count} entries");
            }
            token.ThrowIfCancellationRequested();
            File.Move(made, output);
            log(output);
        }
        finally { Directory.Delete(scratch, true); }
    }

    public static string? Config(string? serial, string? folder, string? manual)
    {
        if (!string.IsNullOrWhiteSpace(manual))
        {
            if (!File.Exists(manual) || new FileInfo(manual).Length is <= 0 or > 1048576)
                throw new InvalidDataException("Invalid CONFIG file, choose a compatible encrypted PS2 Classics CONFIG.");
            return manual;
        }
        if (string.IsNullOrWhiteSpace(folder)) return null;
        if (!Directory.Exists(folder)) throw new DirectoryNotFoundException(folder);
        if (serial == null || !Regex.IsMatch(serial, @"^[A-Z]{4}-\d{5}$")) return null;
        var id = serial[..4] + "_" + serial.Substring(5,3) + "." + serial[8..];
        var directories = new[] { Path.Combine(folder,"ENC"), Path.Combine(folder,"CONFIG","ENC"), Path.Combine(folder,"USRDIR","CONFIG","ENC") };
        if (Path.GetFileName(Path.TrimEndingDirectorySeparator(folder)).Equals("ENC",StringComparison.OrdinalIgnoreCase))
            directories = [folder, ..directories];
        foreach (var dir in directories)
            foreach (var suffix in new[] { ".CONFIG", ".ENC", ".CONFIG.ENC", "" })
            {
                var match = Path.Combine(dir,id + suffix);
                if (File.Exists(match)) return Config(serial, null, match);
            }
        return null;
    }

    private static byte[]? BundledConfig(string serial,byte[] license)
    {
        using var resource=typeof(Converter).Assembly.GetManifestResourceStream("PS3DiscStudio.Configs")!;
        using var reader=new StreamReader(resource);
        string line=reader.ReadLine()!;
        using var db=System.Text.Json.JsonDocument.Parse(line[line.IndexOf('{')..^1]);
        string fallback=reader.ReadLine()!;
        using var defaults=System.Text.Json.JsonDocument.Parse(fallback[fallback.IndexOf('[')..^1]);
        if(!db.RootElement.TryGetProperty(serial,out var record))record=defaults.RootElement;
        using var compressed=new MemoryStream(System.Convert.FromBase64String(record[0].GetString()!));
        using var gzip=new System.IO.Compression.GZipStream(compressed,System.IO.Compression.CompressionMode.Decompress);
        var data=new byte[49152];gzip.ReadExactly(data);
        using var aes=Aes.Create();
        int at=16384;
        foreach(var material in new[]{"389dcba5203c8159ecf94c9393164cc9","1017823463f468c1aa41d700b140f257"}){
            aes.Key=System.Convert.FromHexString(material);
            aes.Key=aes.EncryptCbc(license,new byte[16],PaddingMode.None);
            aes.EncryptCbc(data.AsSpan(at,16384),new byte[16],PaddingMode.None).CopyTo(data,at);
            at+=16384;
        }
        using var hash=IncrementalHash.CreateHash(HashAlgorithmName.SHA1);
        hash.AppendData(Encoding.ASCII.GetBytes("blob 49152\0"));hash.AppendData(data);
        if(!System.Convert.ToHexString(hash.GetHashAndReset()).Equals(record[1].GetString(),StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("CONFIG integrity");
        return data;
    }
    private static string WritePs2Defaults(string root,string key)
    {
        using var resource=typeof(Converter).Assembly.GetManifestResourceStream("PS3DiscStudio.Ps2Defaults")
            ?? throw new InvalidDataException("Missing built-in PS2 defaults.");
        using var reader=new StreamReader(resource);
        string module=reader.ReadToEnd();
        using var document=System.Text.Json.JsonDocument.Parse(module[module.IndexOf('{')..(module.LastIndexOf('}')+1)]);
        var values=document.RootElement;
        string id=values.GetProperty("contentId").GetString()!;
        var entries=values.GetProperty("entries");
        using var cardResource=typeof(Converter).Assembly.GetManifestResourceStream("PS3DiscStudio.BlankVmc")
            ?? throw new InvalidDataException("Missing blank PS2 VMC.");
        using var cardReader=new StreamReader(cardResource);
        string cardText=cardReader.ReadToEnd();
        using var compressedCard=new MemoryStream(System.Convert.FromBase64String(cardText.Split('"')[1]));
        using var gzip=new System.IO.Compression.GZipStream(compressedCard,System.IO.Compression.CompressionMode.Decompress);
        var card=new byte[8667136];
        gzip.ReadExactly(card);
        if(gzip.ReadByte()!=-1 || System.Convert.ToHexString(System.Security.Cryptography.SHA256.HashData(card))!="F522F4C4FD2C7888E68515A3B76A16D3897F16DE9156E79D988C2C0C9DAD8013")
            throw new InvalidDataException("PS2 VMC integrity");
        var saves=Directory.CreateDirectory(Path.Combine(root,"USRDIR","SAVEDATA"));
        foreach(var slot in new[]{"SCEVMC0.VME","SCEVMC1.VME"})
            File.WriteAllBytes(Path.Combine(saves.FullName,slot),card);
        Directory.CreateDirectory(Path.Combine(root,"USRDIR"));
        File.WriteAllBytes(key,values.GetProperty("key").GetBytesFromBase64());
        File.WriteAllBytes(Path.Combine(root,"PARAM.SFO"),entries.GetProperty("PARAM.SFO").GetBytesFromBase64());
        File.WriteAllBytes(Path.Combine(root,"USRDIR","ISO.BIN.EDAT"),entries.GetProperty("USRDIR/ISO.BIN.EDAT").GetBytesFromBase64());
        return id;
    }

    private static string Ps2InstallId(string image,byte[]? config,CancellationToken token)
    {
        using var stream=File.OpenRead(image);
        using var hash=IncrementalHash.CreateHash(HashAlgorithmName.SHA1);
        byte[] buffer=new byte[4*1024*1024];
        int count;
        while((count=stream.Read(buffer))!=0)
        {
            token.ThrowIfCancellationRequested();
            hash.AppendData(buffer,0,count);
        }
        if(config!=null)hash.AppendData(config);
        byte[] result=hash.GetHashAndReset();
        return "QX"+(char)('A'+result[4]%26)+(char)('A'+result[5]%26)
            +(BinaryPrimitives.ReadUInt32BigEndian(result)%100000).ToString("D5");
    }

    private static void CopyTemplate(string source, string target)
    {
        Directory.CreateDirectory(target);
        foreach (string file in Directory.EnumerateFiles(source)) File.Copy(file, Path.Combine(target,Path.GetFileName(file)));
        foreach (string dir in Directory.EnumerateDirectories(source)) CopyTemplate(dir, Path.Combine(target,Path.GetFileName(dir)));
    }

    internal static string XmbTitle(string title)
    {
        var result=new StringBuilder();
        int length=0;
        foreach(var rune in title.Trim().EnumerateRunes())
        {
            if(Rune.IsControl(rune))continue;
            if(length+rune.Utf8SequenceLength>127)break;
            result.Append(rune.ToString());
            length+=rune.Utf8SequenceLength;
        }
        return result.ToString();
    }

    private static string PrepareCue(string input, string scratch)
    {
        if (!Path.GetExtension(input).Equals(".cue", StringComparison.OrdinalIgnoreCase)) return input;
        string folder = Path.GetDirectoryName(input)!;
        var tracks = new Dictionary<string,string>(StringComparer.OrdinalIgnoreCase);
        var layout = Regex.Replace(File.ReadAllText(input), @"^([ \t]*FILE[ \t]+)(?:""([^""]+)""|(\S+))([ \t]+\S+)[ \t]*(?=\r?$)", match =>
        {
            string reference = match.Groups[2].Success ? match.Groups[2].Value : match.Groups[3].Value;
            string file = Path.Combine(folder,Path.GetFileName(reference));
            if (!File.Exists(file) && Path.GetExtension(file)=="" && File.Exists(file+".bin")) file += ".bin";
            if (!File.Exists(file)) throw new FileNotFoundException("CUE track is missing.",file);
            if(!tracks.TryGetValue(file,out var staged))
            {
                staged="track"+(tracks.Count+1).ToString("D2")+Path.GetExtension(file).ToLowerInvariant();
                File.Copy(file,Path.Combine(scratch,staged));
                tracks.Add(file,staged);
            }
            return match.Groups[1].Value + "\"" + staged + "\"" + match.Groups[4].Value;
        }, RegexOptions.Multiline | RegexOptions.IgnoreCase);
        if (tracks.Count == 0) throw new InvalidDataException("CUE has no track files.");
        string target = Path.Combine(scratch,"disc.cue");
        File.WriteAllText(target,layout);
        string sbi = Path.ChangeExtension(input,".sbi");
        if (File.Exists(sbi)) File.Copy(sbi,Path.ChangeExtension(target,".sbi"));
        string overrideFile=Path.ChangeExtension(input,".ps3config");
        if(File.Exists(overrideFile)){
            if(new FileInfo(overrideFile).Length is <=8 or >1048576)
                throw new InvalidDataException("Invalid PS1 .ps3config size");
            File.Copy(overrideFile,Path.ChangeExtension(target,".ps3config"));
        }
        return target;
    }

    internal static void UpdateArtwork(string folder, Artwork art)
    {
        Edit("ICON0.PNG", art.Icon, art.RemoveIcon, 320, 176);
        Edit("PIC1.PNG", art.Background, art.RemoveBackground, 1920, 1080);
        void Edit(string name, string? file, bool remove, int width, int height)
        {
            string target = Path.Combine(folder,name);
            if (remove) { File.Delete(target); return; }
            if (string.IsNullOrWhiteSpace(file)) return;
            using var source = Image.FromFile(file);
            double scale = Math.Min((double)width/source.Width, (double)height/source.Height);
            int w = Math.Max(1,(int)Math.Round(source.Width * scale)), h = Math.Max(1,(int)Math.Round(source.Height * scale));
            using var canvas = new Bitmap(width,height);
            using var drawing = Graphics.FromImage(canvas);
            drawing.InterpolationMode = InterpolationMode.HighQualityBicubic;
            drawing.DrawImage(source,(width-w)/2,(height-h)/2,w,h);
            canvas.Save(target, ImageFormat.Png);
        }
    }
}



