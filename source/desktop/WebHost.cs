using System.Collections.Concurrent;
using System.Net;
using System.Net.NetworkInformation;
using System.Security.Cryptography;
using System.Text;
using Microsoft.AspNetCore.Builder;
using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.WebUtilities;
using Microsoft.Extensions.FileProviders;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using Microsoft.Net.Http.Headers;

namespace PkgViewer;

internal static class WebHost
{
    private const long UploadLimit = 5L * 1024 * 1024 * 1024;

    public static async Task<int> Run(string[] args)
    {
        int port=8717;
        bool lan=false;
        string project=Converter.DefaultProject;
        string workspace=Path.GetTempPath();
        string? engine=null;
        string? configDb=null;
        for(int i=0;i<args.Length;i++)
        {
            switch(args[i])
            {
                case "--lan": lan=true; break;
                case "--port" when i+1<args.Length && int.TryParse(args[i+1],out int value) && value is >=1024 and <=65535:
                    port=value; i++; break;
                case "--project" when i+1<args.Length: project=Path.GetFullPath(args[++i]); break;
                case "--work" when i+1<args.Length: workspace=Path.GetFullPath(args[++i]); break;
                case "--pop-fe" when i+1<args.Length: engine=Path.GetFullPath(args[++i]); break;
                case "--config-db" when i+1<args.Length: configDb=Path.GetFullPath(args[++i]); break;
                default: throw new ArgumentException("Unknown or invalid web option: "+args[i]);
            }
        }
        string web=Path.Combine(AppContext.BaseDirectory,"web");
        if(!File.Exists(Path.Combine(web,"index.html"))) throw new IOException("The web files are missing.");
        string access=NewToken();
        if(!Directory.Exists(workspace))throw new DirectoryNotFoundException(workspace);
        string root=Path.Combine(workspace,"ps3web-"+NewToken()[..10]);
        Directory.CreateDirectory(root);
        var gate=new SemaphoreSlim(1);
        Job? job=null;
        var builder=WebApplication.CreateSlimBuilder();
        builder.Logging.ClearProviders();
        builder.WebHost.ConfigureKestrel(k =>
        {
            k.AddServerHeader=false;
            k.Limits.MaxRequestBodySize=UploadLimit;
            if(lan)k.ListenAnyIP(port);
            else k.Listen(IPAddress.Loopback,port);
        });
        await using var app=builder.Build();
        app.Use(async (context,next) =>
        {
            string host=context.Request.Host.Host.Trim('[',']');
            var remote=context.Connection.RemoteIpAddress;
            if(remote==null || !AllowedRemote(remote,lan) ||
                !(host.Equals("localhost",StringComparison.OrdinalIgnoreCase) || IPAddress.TryParse(host,out _)))
            {
                context.Response.StatusCode=403;
                return;
            }
            context.Response.Headers["Referrer-Policy"]="no-referrer";
            context.Response.Headers["X-Content-Type-Options"]="nosniff";
            context.Response.Headers.CacheControl="no-store";
            await next(context);
        });
        using var provider=new PhysicalFileProvider(web);
        app.UseDefaultFiles(new DefaultFilesOptions {FileProvider=provider});
        app.UseStaticFiles(new StaticFileOptions {FileProvider=provider});
        app.MapGet("/api/local",()=>Results.Json(new {ps1=true,ps2=true,limit=UploadLimit,lan}));
        bool Authorized(HttpRequest r)
        {
            string text=r.Headers["X-Studio-Key"].ToString();
            return text.Length==access.Length && CryptographicOperations.FixedTimeEquals(Encoding.ASCII.GetBytes(text),Encoding.ASCII.GetBytes(access));
        }
        app.MapPost("/api/convert",async Task<IResult> (HttpContext context) =>
        {
            if(!Authorized(context.Request))return Results.Unauthorized();
            if(!await gate.WaitAsync(0,context.RequestAborted))return Failure(409,"A job is uploading.");
            try
            {
                if(job!=null)return Failure(409,"Finish or clear the previous job first.");
                var created=new Job(Path.Combine(root,NewToken()[..10]));
                try
                {
                    var request=await Receive(context.Request,created.Folder,context.RequestAborted);
                    string platform=RetroLauncher.ReadRom(request.Source)!=null?"Retro":Disc.Open(request.Source).Platform;
                    if(platform is not ("PS1" or "PS2" or "Retro"))throw new InvalidDataException("Choose a supported disc or ROM.");
                    if(platform!="PS2" && request.Config!=null)throw new InvalidDataException("Encrypted CONFIG is for PS2 Classics.");
                    created.Title=Path.GetFileNameWithoutExtension(request.Source);
                    job=created;
                    created.Work=Task.Run(async () =>
                    {
                        try
                        {
                            await Converter.Convert(request.Source,created.Package,project,engine,configDb,request.Config,request.Art,created.Log,created.Cancel.Token,request.Title);
                            created.State="done";
                        }
                        catch(OperationCanceledException){created.State="cancelled";}
                        catch(Exception exception){created.Log(exception.Message);created.State="error";}
                    });
                }
                catch
                {
                    created.Dispose();
                    throw;
                }
                return Results.Json(new {id=created.Id},statusCode:202);
            }
            catch(Exception error) when(error is IOException or InvalidDataException or ArgumentException or BadHttpRequestException)
            {
                return Failure(400,error.Message);
            }
            finally {gate.Release();}
        });
        app.MapGet("/api/convert/current",(HttpRequest request) =>
        {
            if(!Authorized(request))return Results.Unauthorized();
            return Results.Json(new {id=job?.Id});
        });
        app.MapGet("/api/convert/{id}", (HttpRequest request,string id) =>
        {
            if(!Authorized(request))return Results.Unauthorized();
            Job? found=job;
            if(found?.Id!=id)return Results.NotFound();
            string state=found.State;
            return Results.Json(new {state,log=found.Messages.ToArray(),download=state=="done"?$"/download/{found.Ticket}":null});
        });
        app.MapDelete("/api/convert/{id}",async Task<IResult> (HttpRequest request,string id) =>
        {
            if(!Authorized(request))return Results.Unauthorized();
            await gate.WaitAsync();
            try
            {
                if(job?.Id!=id)return Results.NotFound();
                await job.Stop();
                try {job.Dispose();}
                catch(IOException) {return Failure(409,"Wait for the download to finish before clearing the job.");}
                job=null;
                return Results.NoContent();
            }
            finally {gate.Release();}
        });
        app.MapGet("/download/{ticket}",(string ticket) =>
        {
            Job? found=job;
            if(found?.State!="done" || found.Ticket!=ticket)return Results.NotFound();
            return Results.File(found.Package,"application/octet-stream",found.Title+".pkg",enableRangeProcessing:true);
        });
        try
        {
            await app.StartAsync();
            Console.WriteLine($"http://127.0.0.1:{port}/windows.html#{access}");
            if(lan)
            {
                foreach(var address in NetworkInterface.GetAllNetworkInterfaces()
                    .Where(n=>n.OperationalStatus==OperationalStatus.Up)
                    .SelectMany(n=>n.GetIPProperties().UnicastAddresses)
                    .Select(n=>n.Address).Where(a=>a.AddressFamily==System.Net.Sockets.AddressFamily.InterNetwork &&
                        !IPAddress.IsLoopback(a) && AllowedRemote(a,true)).Distinct())
                    Console.WriteLine($"http://{address}:{port}/windows.html#{access}");
            }
            Console.WriteLine("Press Ctrl+C to stop.");
            await app.WaitForShutdownAsync();
            return 0;
        }
        finally
        {
            if(job!=null){await job.Stop();job.Dispose();}
            Directory.Delete(root,true);
        }
    }

    private static IResult Failure(int status,string message) => Results.Json(new {message},statusCode:status);
    private static string NewToken()=>Convert.ToHexString(RandomNumberGenerator.GetBytes(24)).ToLowerInvariant();

    private static bool AllowedRemote(IPAddress address,bool lan)
    {
        if(address.IsIPv4MappedToIPv6)address=address.MapToIPv4();
        if(IPAddress.IsLoopback(address))return true;
        if(!lan || address.AddressFamily!=System.Net.Sockets.AddressFamily.InterNetwork)return false;
        var b=address.GetAddressBytes();
        return b[0]==10 || b[0]==192 && b[1]==168 || b[0]==172 && b[1] is >=16 and <=31;
    }

    private static async Task<(string Source,string? Config,Artwork Art,string? Title)> Receive(HttpRequest request,string folder,CancellationToken token)
    {
        if(!MediaTypeHeaderValue.TryParse(request.ContentType,out var media) ||
            !media.MediaType.Equals("multipart/form-data",StringComparison.OrdinalIgnoreCase))
            throw new InvalidDataException("Expected multipart form data.");
        string? boundary=HeaderUtilities.RemoveQuotes(media.Boundary).Value;
        if(string.IsNullOrWhiteSpace(boundary) || boundary.Length>128)throw new InvalidDataException("Invalid multipart boundary.");
        var reader=new MultipartReader(boundary,request.Body){BodyLengthLimit=UploadLimit,HeadersLengthLimit=16384};
        var files=new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var art=new Dictionary<string,string>(StringComparer.Ordinal);
        var flags=new HashSet<string>(StringComparer.Ordinal);
        string? source=null,config=null,title=null;
        long bytes=0;
        byte[] buffer=new byte[128*1024];
        while(await reader.ReadNextSectionAsync(token) is { } section)
        {
            if(!ContentDispositionHeaderValue.TryParse(section.ContentDisposition,out var disposition))
                throw new InvalidDataException("Invalid form item.");
            string? role=HeaderUtilities.RemoveQuotes(disposition.Name).Value;
            if(role=="title")
            {
                if(title!=null)throw new InvalidDataException("Duplicate title.");
                int total=0,count;
                while(total<513&&(count=await section.Body.ReadAsync(buffer.AsMemory(total,513-total),token))!=0)total+=count;
                if(total>512)throw new InvalidDataException("Title is too long.");
                title=Encoding.UTF8.GetString(buffer,0,total).Trim();
                if(title.Any(char.IsControl))throw new InvalidDataException("Invalid title.");
                continue;
            }
            if(role is "removeIcon" or "removeBackground")
            {
                if(!flags.Add(role))throw new InvalidDataException("Duplicate artwork option.");
                if(await section.Body.ReadAsync(buffer.AsMemory(0,8),token)>4)
                    throw new InvalidDataException("Invalid artwork option.");
                continue;
            }
            if(role is not ("disc" or "track" or "ps3config" or "sbi" or "icon" or "background" or "config"))
                throw new InvalidDataException("Unknown file type.");
            string? name=HeaderUtilities.RemoveQuotes(disposition.FileNameStar.HasValue?disposition.FileNameStar:disposition.FileName).Value;
            if(string.IsNullOrWhiteSpace(name) || name.Length>180 || name is "." or ".." ||
                name.IndexOfAny(Path.GetInvalidFileNameChars())>=0 || name.EndsWith('.') || name.EndsWith(' ') || !files.Add(name) || files.Count>100)
                throw new InvalidDataException("Invalid or duplicate filename.");
            string extension=Path.GetExtension(name).ToLowerInvariant();
            long limit=role switch
            {
                "disc" when extension==".cue"=>1024*1024,
                "disc" when extension is ".iso" or ".img" or ".bin"=>UploadLimit,
                "disc" when extension is ".nes" or ".fds" or ".sfc" or ".smc" or ".gb" or ".gbc" or ".gba" or ".md" or ".gen" or ".sms" or ".gg" or ".a26"=>64*1024*1024,
                "track" when extension is ".bin" or ".img" or ".wav"=>UploadLimit,
                "ps3config" when extension==".ps3config"=>1024*1024,
                "sbi" when extension==".sbi"=>1024*1024,
                "config" when extension is ".config" or ".enc" or ".bin"=>1024*1024,
                "icon" or "background" when extension is ".png" or ".jpg" or ".jpeg"=>16*1024*1024,
                _=>throw new InvalidDataException("Unexpected file extension: "+extension)
            };
            string path=Path.Combine(folder,name);
            if(role=="disc")
            {
                if(source!=null)throw new InvalidDataException("Choose one disc descriptor.");
                source=path;
            }
            if(role=="config")
            {
                if(config!=null)throw new InvalidDataException("Choose one encrypted CONFIG.");
                config=path;
            }
            if(role is "icon" or "background" && !art.TryAdd(role,path))
                throw new InvalidDataException("Choose one image per slot.");
            long fileBytes=0;
            await using var output=new FileStream(path,FileMode.CreateNew,FileAccess.Write,FileShare.None,65536,FileOptions.Asynchronous|FileOptions.SequentialScan);
            int n;
            while((n=await section.Body.ReadAsync(buffer,token))!=0)
            {
                bytes+=n;fileBytes+=n;
                if(bytes>UploadLimit || fileBytes>limit)throw new InvalidDataException("Uploaded files exceed the size limit.");
                await output.WriteAsync(buffer.AsMemory(0,n),token);
            }
            if(fileBytes==0)throw new InvalidDataException("Empty file: "+name);
        }
        return (source??throw new InvalidDataException("Choose one disc."),config,new Artwork(art.GetValueOrDefault("icon"),art.GetValueOrDefault("background"),flags.Contains("removeIcon"),flags.Contains("removeBackground")),title);
    }

    private sealed class Job : IDisposable
    {
        public readonly string Folder;
        public readonly string Id=NewToken(),Ticket=NewToken();
        public readonly CancellationTokenSource Cancel=new();
        public readonly ConcurrentQueue<string> Messages=new();
        public volatile string State="working";
        public string Title="PS1";
        public Task Work=Task.CompletedTask;
        public string Package=>Path.Combine(Folder,"result.pkg");
        public Job(string folder){Folder=folder;Directory.CreateDirectory(folder);}
        public void Log(string message)
        {
            Messages.Enqueue(message);
            while(Messages.Count>20)Messages.TryDequeue(out _);
        }
        public async Task Stop(){Cancel.Cancel();await Work;}
        public void Dispose(){Directory.Delete(Folder,true);Cancel.Dispose();}
    }
}
