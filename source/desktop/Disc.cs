using System.Buffers.Binary;
using System.Text;
using System.Text.RegularExpressions;

namespace PkgViewer;

internal sealed record Disc(string Platform, string? Serial, string? Version, string ImagePath, int Stride)
{
    public static Disc Open(string path)
    {
        int start = 0;
        string source = path;
        if (Path.GetExtension(path).Equals(".cue", StringComparison.OrdinalIgnoreCase))
        {
            string cue = File.ReadAllText(path);
            var files = Regex.Matches(cue, @"^\s*FILE\s+(?:""([^""]+)""|(\S+))\s+BINARY\s*$", RegexOptions.Multiline | RegexOptions.IgnoreCase);
            foreach (Match f in files)
            {
                var body = cue.Substring(f.Index + f.Length);
                int next = body.IndexOf("\nFILE ", StringComparison.OrdinalIgnoreCase);
                if (next >= 0) body = body[..next];
                var index = Regex.Match(body, @"^\s*TRACK\s+\d+\s+MODE[12]/\d+\s*\r?\n(?:[^\r\n]*\r?\n)*?\s*INDEX\s+01\s+(\d+):(\d+):(\d+)", RegexOptions.Multiline | RegexOptions.IgnoreCase);
                if (!index.Success) continue;
                source = Path.Combine(Path.GetDirectoryName(path)!, Path.GetFileName(f.Groups[1].Success ? f.Groups[1].Value : f.Groups[2].Value));
                if (!File.Exists(source) && Path.GetExtension(source) == "" && File.Exists(source + ".bin")) source += ".bin";
                start = int.Parse(index.Groups[1].Value) * 4500 + int.Parse(index.Groups[2].Value) * 75 + int.Parse(index.Groups[3].Value);
                break;
            }
        }
        using var input = File.OpenRead(source);
        foreach (var (stride, header) in new[] { (2048, 0), (2352, 16), (2352, 24), (2336, 8) })
        {
            byte[] Sector(long lba)
            {
                byte[] data = new byte[2048];
                input.Position = checked((start + lba) * stride + header);
                input.ReadExactly(data);
                return data;
            }
            byte[] Extent(long lba, int size)
            {
                if (size is < 0 or > 4 * 1024 * 1024) throw new InvalidDataException("ISO metadata exceeds limit.");
                byte[] data = new byte[size];
                for (int i = 0; i < size; i += 2048)
                    Sector(lba + i / 2048).AsSpan(0, Math.Min(2048, size - i)).CopyTo(data.AsSpan(i));
                return data;
            }
            if ((start + 16L) * stride + header + 2048 > input.Length) continue;
            byte[] pvd = Sector(16);
            if (!pvd.AsSpan(1, 5).SequenceEqual("CD001"u8)) continue;
            for (int i = 17; pvd[0] is not (1 or 255) && i < 48; i++) pvd = Sector(i);
            if (pvd[0] != 1) continue;
            var root = Extent(BinaryPrimitives.ReadUInt32LittleEndian(pvd.AsSpan(158)), BinaryPrimitives.ReadInt32LittleEndian(pvd.AsSpan(166)));
            string platform = "ISO9660";
            for (int i = 0; i < root.Length;)
            {
                int length = root[i];
                if (length == 0) { i = (i / 2048 + 1) * 2048; continue; }
                if (length < 34 || i + length > root.Length || 33 + root[i + 32] > length)
                    throw new InvalidDataException("Invalid ISO directory.");
                string name = Encoding.ASCII.GetString(root, i + 33, root[i + 32]).Split(';')[0];
                if (name == "PSP_GAME") platform = "PSP";
                if (name == "PSX.EXE") platform = "PS1";
                if (name == "SYSTEM.CNF")
                {
                    string cnf = Encoding.ASCII.GetString(Extent(BinaryPrimitives.ReadUInt32LittleEndian(root.AsSpan(i + 2)), BinaryPrimitives.ReadInt32LittleEndian(root.AsSpan(i + 10))));
                    var boot = Regex.Match(cnf, @"^\s*(BOOT2?)\s*=\s*(.+)", RegexOptions.IgnoreCase | RegexOptions.Multiline);
                    var id = Regex.Match(boot.Groups[2].Value, @"([A-Z]{4})[_-](\d{3})[.](\d{2})", RegexOptions.IgnoreCase);
                    string? serial = id.Success ? (id.Groups[1].Value + "-" + id.Groups[2].Value + id.Groups[3].Value).ToUpperInvariant() : null;
                    string? version = Regex.Match(cnf, @"^\s*VER\s*=\s*(\S+)", RegexOptions.IgnoreCase | RegexOptions.Multiline).Groups[1].Value;
                    return new(boot.Groups[1].Value.Equals("BOOT2", StringComparison.OrdinalIgnoreCase) ? "PS2" : "PS1", serial, version, source, stride);
                }
                i += length;
            }
            return new(platform, null, null, source, stride);
        }
        throw new InvalidDataException("No supported ISO9660 volume found.");
    }
}

