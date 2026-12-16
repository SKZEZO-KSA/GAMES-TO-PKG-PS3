using System.Diagnostics;
using System.Runtime.InteropServices;
using System.Text;

namespace PkgViewer;

internal static class Program
{
    [STAThread]
    static int Main(string[] args)
    {
        if (args.Length == 0)
        {
            var page = Path.Combine(AppContext.BaseDirectory, "GAMES-TO-PKG-PS3.html");
            if (File.Exists(page))
            {
                var url = new Uri(page).AbsoluteUri;
                foreach (var root in new[]{Environment.SpecialFolder.ProgramFilesX86, Environment.SpecialFolder.ProgramFiles, Environment.SpecialFolder.LocalApplicationData})
                {
                    var edge = Path.Combine(Environment.GetFolderPath(root), "Microsoft", "Edge", "Application", "msedge.exe");
                    if (!File.Exists(edge)) continue;
                    Process.Start(new ProcessStartInfo(edge) { ArgumentList = { "--app=" + url } });
                    return 0;
                }
                Process.Start(new ProcessStartInfo(url) { UseShellExecute=true });
                return 0;
            }
        }
        if (args.Length == 0 || args is ["--classic"] || args.Length == 1 && File.Exists(args[0]))
        {
            ApplicationConfiguration.Initialize();
            Application.Run(new Studio(args is ["--classic"] ? null : args.FirstOrDefault()));
            return 0;
        }
        Console.OutputEncoding = Encoding.UTF8;
        try
        {
            if (args is ["web", ..])
                return WebHost.Run(args[1..]).GetAwaiter().GetResult();
            if (args is ["retro-launcher",_] or ["retro-launcher",_, "--project", _])
            {
                RetroLauncher.Export(args.Length==4?args[3]:Converter.DefaultProject,args[1],Console.WriteLine).GetAwaiter().GetResult();
                return 0;
            }
            if (args is ["inspect", var file])
            {
                if (Path.GetExtension(file).Equals(".pkg", StringComparison.OrdinalIgnoreCase))
                {
                    using var pkg = new Pkg(file);
                    Console.WriteLine($"{pkg.ContentId} / {(pkg.Retail ? "Retail" : "Debug")} / type {pkg.ContentType}");
                    foreach (var field in Studio.Fields(pkg)) Console.WriteLine($"{field.Key} = {field.Display}");
                    foreach (var field in Studio.DiscFields(pkg)) Console.WriteLine(field);
                    foreach (var entry in pkg.Entries) Console.WriteLine($"{entry.Size,12}  {entry.Name}");
                }
                else if(RetroLauncher.ReadRom(file) is { } rom)
                    Console.WriteLine($"{rom.Platform} | {rom.Title} | {rom.Version??"Not recorded"}");
                else Console.WriteLine(Disc.Open(Path.GetFullPath(file)));
                return 0;
            }
            if (args is ["config", var serial, var folder])
            {
                string? match = Converter.Config(serial, folder, null);
                Console.WriteLine(match ?? "No exact encrypted match.");
                return match == null ? 2 : 0;
            }
            if (args is ["convert", var input, var output, ..])
            {
                var flags = new Dictionary<string,string?>(StringComparer.Ordinal);
                string[] switches = ["--remove-icon","--remove-background"];
                string[] values = ["--project","--pop-fe","--config-db","--config","--icon","--background","--title"];
                for (int i=3;i<args.Length;i++)
                {
                    string flag = args[i];
                    if (switches.Contains(flag)) flags.Add(flag,null);
                    else if (values.Contains(flag) && i+1<args.Length && !args[i+1].StartsWith("--")) flags.Add(flag,args[++i]);
                    else throw new ArgumentException("Unknown or incomplete option: " + flag);
                }
                string? Get(string key) => flags.GetValueOrDefault(key);
                Converter.Convert(input,output,Get("--project") ?? Converter.DefaultProject,Get("--pop-fe"),Get("--config-db"),Get("--config"),
                    new Artwork(Get("--icon"),Get("--background"),flags.ContainsKey("--remove-icon"),flags.ContainsKey("--remove-background")),Console.WriteLine,title:Get("--title")).GetAwaiter().GetResult();
                return 0;
            }
            Console.WriteLine("""
                PS3DiscStudio inspect FILE
                PS3DiscStudio retro-launcher OUTPUT.bin [--project DIR]
                PS3DiscStudio config SERIAL DB_DIRECTORY
                PS3DiscStudio web [--port 8717] [--lan] [--project DIR] [--pop-fe EXE_OR_PY] [--work DIR] [--config-db DIR]
                PS3DiscStudio convert FILE OUTPUT.pkg [--project DIR] [--pop-fe EXE_OR_PY]
                    [--config-db DIR] [--config FILE] [--icon FILE] [--background FILE]
                    [--remove-icon] [--remove-background] [--title TITLE]
                """);
            return args[0] is "--help" or "-h" ? 0 : 2;
        }
        catch (Exception error) { Console.Error.WriteLine(error.Message); return 1; }
    }
}

internal sealed class Studio : Form
{
    readonly TextBox details = new() { Multiline=true, ScrollBars=ScrollBars.Both, Dock=DockStyle.Fill, ReadOnly=true, WordWrap=false };
    readonly PictureBox picture = new() { Width=200, Height=110, SizeMode=PictureBoxSizeMode.Zoom };
    readonly PictureBox backdrop = new() { Width=200, Height=110, SizeMode=PictureBoxSizeMode.Zoom };
    readonly Label name = new() { AutoSize=true, Margin=new Padding(10,12,0,0) };
    readonly Label titleLabel = new() { AutoSize=true };
    readonly TextBox displayTitle = new() {Width=430,MaxLength=128};
    readonly Button language = new() { AutoSize=true };
    readonly Button open = new() { AutoSize=true }, convert = new() { AutoSize=true }, settings = new() { AutoSize=true };
    readonly Button psp = new() { AutoSize=true, Text="PSP2PS3" }, retro = new() { AutoSize=true, Text="RetroXMB" };
    string project = Converter.DefaultProject;
    string? selected, pop, configDb, config, iconPath, backgroundPath;
    bool arabic = false, removeIcon, removeBackground, busy;
    public Studio(string? initial)
    {
        Text="GAMES TO PKG PS3";
        Width=1010; Height=720; MinimumSize=new Size(620,440);
        Font=new Font("Segoe UI",10);
        var controls = new FlowLayoutPanel { Dock=DockStyle.Top, AutoSize=true, Padding=new Padding(8), WrapContents=true };
        controls.Controls.AddRange([language,open,settings,convert,psp,retro,name]);
        var media = new FlowLayoutPanel { Dock=DockStyle.Top, AutoSize=true, Padding=new Padding(8) };
        media.Controls.AddRange([ArtPanel(picture,"ICON0"),ArtPanel(backdrop,"PIC1")]);
        var editor=new FlowLayoutPanel {Dock=DockStyle.Top,AutoSize=true,Padding=new Padding(8)};
        editor.Controls.AddRange([titleLabel,displayTitle]);
        Controls.Add(details); Controls.Add(media); Controls.Add(editor); Controls.Add(controls);
        language.Click += (_,_) => { arabic=!arabic; Translate(); };
        open.Click += (_,_) => { using var d=new OpenFileDialog { Filter="Game files|*.pkg;*.iso;*.bin;*.cue;*.img;*.pbp;*.cso;*.nes;*.gba;*.sfc;*.smc;*.a26|All files|*.*" }; if(d.ShowDialog()==DialogResult.OK) Inspect(d.FileName); };
        settings.Click += (_,_) => Options();
        convert.Click += async (_,_) => await Build();
        psp.Click += (_,_) => Launch(Path.Combine("PSP2PS3","ps3_minis.exe"));
        retro.Click += async (_,_) =>
        {
            using var dialog=new SaveFileDialog {Filter="PS3 launcher|*.bin",FileName="RetroXMB-Launcher.bin"};
            if(dialog.ShowDialog(this)!=DialogResult.OK)return;
            retro.Enabled=false;
            try {await RetroLauncher.Export(project,dialog.FileName,line=>BeginInvoke(()=>details.AppendText(line+Environment.NewLine)));}
            catch(Exception error){details.AppendText(error.Message+Environment.NewLine);}
            finally{retro.Enabled=true;}
        };
        AllowDrop=true; details.AllowDrop=true;
        DragEventHandler over=(_,e)=>e.Effect=!busy && e.Data?.GetDataPresent(DataFormats.FileDrop)==true ? DragDropEffects.Copy : DragDropEffects.None;
        DragEventHandler drop=(_,e)=> { if(!busy && e.Data?.GetData(DataFormats.FileDrop) is string[] { Length:>0 } paths) Inspect(paths.FirstOrDefault(x=>x.EndsWith(".cue",StringComparison.OrdinalIgnoreCase)) ?? paths[0]); };
        DragEnter+=over;details.DragEnter+=over;DragDrop+=drop;details.DragDrop+=drop;
        FormClosing += (_,e)=> { if (busy) e.Cancel=true; };
        Dark(this);
        Translate();
        if(initial!=null) Inspect(initial);
    }
    string L(string ar,string en)=>arabic?ar:en;
    void Translate()
    {
        RightToLeft=arabic?RightToLeft.Yes:RightToLeft.No;
        RightToLeftLayout=arabic;
        details.RightToLeft=RightToLeft.No;
        language.Text="Language ∑ "+L("English","«·⁄—»Ì…");
        open.Text=L("› Õ „·›","Open file");
        settings.Text=L("«·ŒÌ«—« ","Options");
        convert.Text=L("≈‰‘«¡ PKG","Build PKG");
        retro.Text=L(" ’œÌ— „‘€¯· RetroXMB","Export RetroXMB launcher");
        titleLabel.Text=L("«”„ «··⁄»… ›Ì ﬁ«∆„… PS3","Game title on the PS3");
        name.Text=selected==null?L("√”ﬁÿ ﬁ—’« √Ê Õ“„…","Drop a disc or package"):Path.GetFileName(selected);
    }
    internal static IEnumerable<SfoField> Fields(Pkg pkg)
    {
        var param=pkg.Entries.FirstOrDefault(e=>!e.Directory && Path.GetFileName(e.Name).Equals("PARAM.SFO",StringComparison.OrdinalIgnoreCase));
        return param==null ? [] : Sfo.Read(pkg.Preview(param,1024*1024)).Fields;
    }
    internal static IEnumerable<string> DiscFields(Pkg pkg)
    {
        var entry=pkg.Entries.FirstOrDefault(e=>!e.Directory && e.Size is >0 and <=4096 && e.Name.TrimStart('/').Equals("USRDIR/PS3DISC.JSON",StringComparison.OrdinalIgnoreCase));
        if(entry==null)return [];
        try
        {
            using var doc=System.Text.Json.JsonDocument.Parse(pkg.Preview(entry,4096));
            if(doc.RootElement.ValueKind!=System.Text.Json.JsonValueKind.Object)return [];
            var values=new List<string>();
            foreach(var (key,label) in new[]{("serial","DISC_ID"),("version","DISC_VERSION")})
                if(doc.RootElement.TryGetProperty(key,out var value) && value.ValueKind==System.Text.Json.JsonValueKind.String)
                    values.Add(label+" = "+value.GetString());
            return values;
        }
        catch(System.Text.Json.JsonException) { return []; }
    }
    void Inspect(string path)
    {
        selected=path;Translate();details.Clear();
        displayTitle.Text=Path.GetFileNameWithoutExtension(path);
        displayTitle.ReadOnly=Path.GetExtension(path).Equals(".pkg",StringComparison.OrdinalIgnoreCase);
        foreach(var image in new[]{picture,backdrop}) { image.Image?.Dispose();image.Image=null; }
        try
        {
            if (Path.GetExtension(path).Equals(".pkg",StringComparison.OrdinalIgnoreCase))
            {
                using var pkg=new Pkg(path);
                var rows=new List<string>{pkg.ContentId, pkg.Retail?"Retail":"Debug"};
                var fields=Fields(pkg).ToArray();
                rows.AddRange(fields.Select(x=>$"{x.Key} = {x.Display}"));
                displayTitle.Text=fields.FirstOrDefault(x=>x.Key=="TITLE")?.Display ?? displayTitle.Text;
                rows.AddRange(DiscFields(pkg));
                rows.AddRange(pkg.Entries.Select(e=>$"{e.Size,12:N0}  {e.Name}"));
                details.Lines=rows.ToArray();
                Preview(picture,"ICON0.PNG");Preview(backdrop,"PIC1.PNG");
                void Preview(PictureBox slot,string asset)
                {
                    var entry=pkg.Entries.FirstOrDefault(e=>Path.GetFileName(e.Name).Equals(asset,StringComparison.OrdinalIgnoreCase));
                    if(entry==null)return;
                    using var stream=new MemoryStream(pkg.Preview(entry,16*1024*1024));
                    using var decoded=Image.FromStream(stream);
                    slot.Image=new Bitmap(decoded);
                }
            }
            else if(RetroLauncher.ReadRom(path) is { } rom)
            {
                displayTitle.Text=rom.Title;
                details.Lines=[rom.Platform,L("«·‰”Œ…","Version")+"  "+(rom.Version??L("€Ì— „”Ã¯·…","Not recorded"))];
            }
            else
            {
                if(Path.GetExtension(path).ToLowerInvariant() is not (".iso" or ".bin" or ".cue" or ".img")){ details.Text=L("€Ì— „œ⁄Ê„","Unsupported"); return; }
                var disc=Disc.Open(path);
                details.Lines=[disc.Platform, L("«·„⁄—¯›","Disc ID")+"  "+disc.Serial, L("«·≈’œ«—","Disc version")+"  "+(string.IsNullOrWhiteSpace(disc.Version)?L("€Ì— „”Ã¯·… ›Ì «·„·›","Not recorded in this file"):disc.Version)];
            }
        }
        catch(Exception error) { details.AppendText(error.Message); }
    }
    void Options()
    {
        using var d=new Form { Text=settings.Text, Width=780, Height=490, StartPosition=FormStartPosition.CenterParent, Font=Font, RightToLeft=RightToLeft, RightToLeftLayout=RightToLeftLayout };
        using var grid=new TableLayoutPanel { Dock=DockStyle.Fill, Padding=new Padding(12), ColumnCount=3, AutoScroll=true };
        grid.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));grid.ColumnStyles.Add(new ColumnStyle(SizeType.Percent,100));grid.ColumnStyles.Add(new ColumnStyle(SizeType.AutoSize));
        TextBox Add(string label,string? value,bool folder)
        {
            int row=grid.RowCount++;
            var box=new TextBox { Text=value??"",Dock=DockStyle.Fill,RightToLeft=RightToLeft.No };
            var browse=new Button { Text=L("«Œ Ì«—","Browse"),AutoSize=true };
            browse.Click+=(_,_)=>{
                if(folder) { using var f=new FolderBrowserDialog();if(f.ShowDialog(d)==DialogResult.OK)box.Text=f.SelectedPath; }
                else { using var f=new OpenFileDialog();if(f.ShowDialog(d)==DialogResult.OK)box.Text=f.FileName; }
            };
            grid.Controls.Add(new Label {Text=label,AutoSize=true},0,row);grid.Controls.Add(box,1,row);grid.Controls.Add(browse,2,row);return box;
        }
        var p=Add(L("„Ã·œ Project","Project folder"),project,true);
        var engine=Add("pop-fe (.exe / .py)",pop,false);
        var db=Add(L("ﬁ«⁄œ… CONFIG","CONFIG database"),configDb,true);
        var cfg=Add(L("CONFIG „‘›¯— ÌœÊÌ","Manual encrypted CONFIG"),config,false);
        var i=Add("ICON0",iconPath,false);var b=Add("PIC1",backgroundPath,false);
        var ri=new CheckBox {Text=L("«Õ–› «·√ÌﬁÊ‰…","Remove icon"),Checked=removeIcon,AutoSize=true};
        var rb=new CheckBox {Text=L("«Õ–› «·Œ·›Ì…","Remove background"),Checked=removeBackground,AutoSize=true};
        grid.Controls.Add(ri,1,grid.RowCount++);grid.Controls.Add(rb,1,grid.RowCount++);
        var save=new Button {Text=L("Õ›Ÿ","Save"),DialogResult=DialogResult.OK,AutoSize=true};
        grid.Controls.Add(save,1,grid.RowCount++);d.Controls.Add(grid);d.AcceptButton=save;
        Dark(d);
        if(d.ShowDialog(this)!=DialogResult.OK)return;
        project=Value(p)??Converter.DefaultProject;pop=Value(engine);configDb=Value(db);config=Value(cfg);
        iconPath=Value(i);backgroundPath=Value(b);removeIcon=ri.Checked;removeBackground=rb.Checked;
        static string? Value(TextBox box)=>string.IsNullOrWhiteSpace(box.Text)?null:box.Text.Trim();
    }
    async Task Build()
    {
        if(selected==null || busy)return;
        using var dialog=new SaveFileDialog {Filter="PS3 PKG|*.pkg",FileName=Path.GetFileNameWithoutExtension(selected)+".pkg"};
        if(dialog.ShowDialog(this)!=DialogResult.OK)return;
        busy=true;open.Enabled=settings.Enabled=convert.Enabled=false;details.Clear();
        try
        {
            string input=selected, output=dialog.FileName, title=displayTitle.Text;
            await Task.Run(()=>Converter.Convert(input,output,project,pop,configDb,config,new(iconPath,backgroundPath,removeIcon,removeBackground),
                line=>BeginInvoke(()=>details.AppendText(line+Environment.NewLine)),title:title));
        }
        catch(Exception error) { details.AppendText(error.Message+Environment.NewLine); }
        finally {busy=false;open.Enabled=settings.Enabled=convert.Enabled=true;}
    }
    void Launch(string path)
    {
        try
        {
            string exe=Path.Combine(project,"PS1 BIN","PS3Tools","tools",path);
            Process.Start(new ProcessStartInfo(exe){WorkingDirectory=Path.GetDirectoryName(exe)!,UseShellExecute=true});
        }
        catch(Exception error) { details.AppendText(error.Message+Environment.NewLine); }
    }
    private static Control ArtPanel(PictureBox picture,string label)
    {
        var panel=new FlowLayoutPanel { AutoSize=true,WrapContents=false,FlowDirection=FlowDirection.TopDown };
        panel.Controls.AddRange([picture,new Label { Text=label,AutoSize=true }]);
        return panel;
    }

    [DllImport("dwmapi.dll")]
    private static extern int DwmSetWindowAttribute(IntPtr hwnd,int attribute,ref int value,int size);

    private static void Dark(Control control)
    {
        control.ForeColor=Color.FromArgb(234,244,255);
        control.BackColor=control is TextBoxBase or PictureBox ? Color.FromArgb(9,26,47) : Color.FromArgb(14,30,52);
        if(control is Button button)
        {
            button.FlatStyle=FlatStyle.Flat;
            button.FlatAppearance.BorderColor=Color.FromArgb(52,90,128);
            button.BackColor=Color.FromArgb(20,47,76);
        }
        if(control is Form form)
            form.HandleCreated+=(_,_)=>{int value=1;DwmSetWindowAttribute(form.Handle,20,ref value,sizeof(int));};
        foreach(Control child in control.Controls)Dark(child);
    }
}

