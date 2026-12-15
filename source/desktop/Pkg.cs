using System.Buffers.Binary;
using System.Security.Cryptography;
using System.Text;

namespace PkgViewer;

internal sealed record Entry(string Name, long Offset, long Size, uint Flags, uint Reserved = 0)
{
    public bool Directory => (Flags & 255) == 4;
}

internal sealed class Pkg : IDisposable
{
    internal const int Chunk = 1024 * 1024;
    internal static readonly UTF8Encoding Utf8 = new(false, true);
    internal static uint U32(ReadOnlySpan<byte> b, int p) => BinaryPrimitives.ReadUInt32BigEndian(b[p..]);
    internal static long I64(ReadOnlySpan<byte> b, int p) => BinaryPrimitives.ReadInt64BigEndian(b[p..]);
    internal static void W32(Span<byte> b, int p, uint n) => BinaryPrimitives.WriteUInt32BigEndian(b[p..], n);
    internal static void W64(Span<byte> b, int p, long n) => BinaryPrimitives.WriteInt64BigEndian(b[p..], n);
    internal static long Align(long n) => checked((n + 15) & ~15L);
    public readonly string PathName;
    public readonly string ContentId;
    public readonly bool Retail;
    public readonly List<Entry> Entries = [];
    public readonly Dictionary<uint, byte[]> Metadata = [];
    public IReadOnlyDictionary<string, (string Hex, string Value)> Properties { get; }
    public readonly long Length;
    private readonly FileStream input;
    private readonly Codec codec;
    private readonly long dataOffset, dataSize;

    public Pkg(string path)
    {
        PathName = Path.GetFullPath(path);
        input = new FileStream(PathName, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete, 65536, FileOptions.RandomAccess);
        try
        {
            Length = input.Length;
            var h = Raw(0, 128);
            uint kind = U32(h, 4);
            if (U32(h, 0) != 0x7f504b47 || kind is not (1 or 0x80000001))
                throw new InvalidDataException("Expected a PS3 PKG (Debug or Retail).");
            Retail = kind == 0x80000001;
            dataOffset = I64(h, 32);
            dataSize = I64(h, 40);
            CheckRange(dataOffset, dataSize, Length);
            if (dataOffset < 192 || I64(h, 24) != Length) throw new InvalidDataException("Incomplete PKG or invalid header.");
            ContentId = Encoding.ASCII.GetString(h, 48, 48).TrimEnd('\0');
            int meta = checked((int)U32(h, 8));
            uint metaCount = U32(h, 12);
            if (metaCount > 256 || meta < 192) throw new InvalidDataException("Invalid metadata.");
            byte[] footerHash = Length - dataOffset - dataSize >= 32 ? Raw(Length - 32, 20) : [];
            Properties = new Dictionary<string, (string, string)>
            {
                ["PKG type"] = (kind.ToString("X8"), Retail ? "Retail" : "Debug"),
                ["Metadata offset"] = (meta.ToString("X8"), meta.ToString("N0")),
                ["Metadata packets"] = (metaCount.ToString("X8"), metaCount.ToString("N0")),
                ["Metadata size"] = (U32(h, 16).ToString("X8"), U32(h, 16).ToString("N0") + " B"),
                ["Entry count"] = (U32(h, 20).ToString("X8"), U32(h, 20).ToString("N0")),
                ["Package size"] = (Length.ToString("X16"), Length.ToString("N0") + " B"),
                ["Data offset"] = (dataOffset.ToString("X16"), dataOffset.ToString("N0")),
                ["Data size"] = (dataSize.ToString("X16"), dataSize.ToString("N0") + " B"),
                ["QA digest"] = (Convert.ToHexString(h.AsSpan(96, 16)), ""),
                ["Stored footer SHA-1"] = (footerHash.Any(b => b != 0) ? Convert.ToHexString(footerHash) : "—", "")
            };
            for (int i = 0; i < metaCount; i++)
            {
                CheckRange(meta, 8, dataOffset);
                var tag = Raw(meta, 8);
                int size = checked((int)U32(tag, 4));
                if (size > 65536) throw new InvalidDataException("Invalid metadata packet.");
                CheckRange(meta + 8L, size, dataOffset);
                Metadata.Add(U32(tag, 0), Raw(meta + 8, size));
                meta = checked(meta + 8 + size);
            }
            codec = new Codec(Retail ? h[112..128] : h[96..112], Retail);
            uint count = U32(h, 20);
            if (count > 500000) throw new InvalidDataException("Too many PKG entries.");
            var table = Read(0, checked((int)count * 32));
            long namesEnd = table.Length;
            for (int p = 0; p < table.Length; p += 32)
            {
                long start = U32(table, p), size = U32(table, p + 4);
                if (start < table.Length || size is < 1 or > 32768) throw new InvalidDataException("Invalid entry name.");
                CheckRange(start, size, dataSize);
                namesEnd = Math.Max(namesEnd, start + size);
            }
            if (namesEnd > 64L * Chunk) throw new InvalidDataException("PKG name table is too large.");
            var names = Read(table.Length, (int)(namesEnd - table.Length));
            var unique = new HashSet<string>(StringComparer.Ordinal);
            for (int p = 0; p < table.Length; p += 32)
            {
                string name = Utf8.GetString(names, (int)U32(table, p) - table.Length, (int)U32(table, p + 4)).TrimEnd('\0');
                uint flags = U32(table, p + 24);
                var entry = new Entry(name, I64(table, p + 8), I64(table, p + 16), flags, U32(table, p + 28));
                CheckRange(entry.Offset, entry.Size, dataSize);
                if ((!entry.Directory && entry.Size > 0 && entry.Offset < namesEnd) || (entry.Directory && entry.Size != 0) || !unique.Add(name))
                    throw new InvalidDataException("Conflicting or invalid PKG entry: " + name);
                Entries.Add(entry);
            }
        }
        catch { input.Dispose(); throw; }
    }

    private static void CheckRange(long offset, long size, long limit)
    {
        if (offset < 0 || size < 0 || offset > limit || size > limit - offset)
            throw new InvalidDataException("PKG offset exceeds its data range.");
    }

    private byte[] Raw(long offset, int size)
    {
        var result = new byte[size];
        input.Position = offset;
        input.ReadExactly(result);
        return result;
    }

    private byte[] Read(long offset, int size)
    {
        CheckRange(offset, size, dataSize);
        var result = Raw(dataOffset + offset, size);
        codec.Apply(result, size, offset);
        return result;
    }

    public byte[] Preview(Entry entry, int limit)
    {
        if (entry.Directory || entry.Size > limit) throw new InvalidDataException("File exceeds the preview size limit.");
        return Read(entry.Offset, (int)entry.Size);
    }

    public byte[] PreviewIndependent(Entry entry, int limit)
    {
        if (entry.Directory || entry.Size > limit) throw new InvalidDataException("File exceeds the preview size limit.");
        CheckRange(entry.Offset, entry.Size, dataSize);
        using var reader = new FileStream(PathName, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete,
            65536, FileOptions.SequentialScan);
        var bytes = new byte[(int)entry.Size];
        reader.Position = dataOffset + entry.Offset;
        reader.ReadExactly(bytes);
        codec.Apply(bytes, bytes.Length, entry.Offset);
        return bytes;
    }

    public void Copy(Entry entry, byte[] buffer, Action<byte[], int> consume, CancellationToken cancel)
    {
        input.Position = dataOffset + entry.Offset;
        for (long pos = 0; pos < entry.Size;)
        {
            cancel.ThrowIfCancellationRequested();
            int count = (int)Math.Min(buffer.Length, entry.Size - pos);
            input.ReadExactly(buffer, 0, count);
            codec.Apply(buffer, count, entry.Offset + pos);
            consume(buffer, count);
            pos += count;
        }
    }

    public int ContentType => Metadata.TryGetValue(2, out var value) && value.Length == 4 ? (int)U32(value, 0) : 5;

    public void Extract(IEnumerable<Entry> entries, string root, CancellationToken cancel, Action<double>? progress = null,
        Func<bool>? confirmOverwrite = null)
    {
        string full = Path.GetFullPath(root);
        var checkedPaths = new HashSet<string>(StringComparer.OrdinalIgnoreCase);
        var mapped = entries.Select(e =>
        {
            string target = SafePath(full, e.Name, checkedPaths);
            return (Entry: e, Target: target, Overwrite: !e.Directory && File.Exists(target));
        }).ToList();
        var reserved = mapped.Select(x => x.Target).ToHashSet(StringComparer.OrdinalIgnoreCase);
        if (reserved.Count != mapped.Count)
            throw new InvalidDataException("Archive paths collide on Windows.");
        if (mapped.Any(item => item.Overwrite) && confirmOverwrite?.Invoke() != true)
            throw new OperationCanceledException();
        if (mapped.Any(item => !item.Entry.Directory && item.Target.Equals(PathName, StringComparison.OrdinalIgnoreCase)))
            throw new IOException("The extraction destination is the open PKG.");
        double total = mapped.Sum(x => (double)x.Entry.Size + 4096);
        double done = 0;
        var meter = new object();
        var source = input.SafeFileHandle;
        const int SmallFileLimit = 128 * 1024;
        var small = mapped.Where(x => !x.Entry.Directory && x.Entry.Size <= SmallFileLimit).ToList();
        var buffer = new byte[Chunk];
        int workers = Math.Min(4, Environment.ProcessorCount);
        if (workers > 1 && small.Count >= 128)
        {
            foreach (var folder in mapped.Where(x => x.Entry.Directory)) ExtractEntry(folder, buffer);
            try
            {
                Parallel.ForEach(small, new ParallelOptions { MaxDegreeOfParallelism = workers, CancellationToken = cancel },
                    () => new byte[SmallFileLimit], (item, _, local) => { ExtractEntry(item, local); return local; }, _ => { });
            }
            catch (AggregateException ex) when (ex.InnerExceptions.Count == 1)
            {
                System.Runtime.ExceptionServices.ExceptionDispatchInfo.Throw(ex.InnerExceptions[0]);
            }
            foreach (var large in mapped.Where(x => !x.Entry.Directory && x.Entry.Size > SmallFileLimit)) ExtractEntry(large, buffer);
        }
        else
        {
            foreach (var item in mapped) ExtractEntry(item, buffer);
        }

        void Advance(int bytes)
        {
            if (progress == null) return;
            lock (meter)
            {
                done += bytes;
                progress(done / total);
            }
        }

        void ExtractEntry((Entry Entry, string Target, bool Overwrite) item, byte[] local)
        {
            cancel.ThrowIfCancellationRequested();
            SafePath(full, item.Entry.Name);
            if (item.Entry.Directory) Directory.CreateDirectory(item.Target);
            else
            {
                Directory.CreateDirectory(Path.GetDirectoryName(item.Target)!);
                WriteFile(item.Target, item.Overwrite, output =>
                {
                    for (long pos = 0; pos < item.Entry.Size;)
                    {
                        cancel.ThrowIfCancellationRequested();
                        int count = (int)Math.Min(local.Length, item.Entry.Size - pos);
                        long offset = item.Entry.Offset + pos;
                        ReadAt(source, local.AsSpan(0, count), dataOffset + offset);
                        codec.Apply(local, count, offset);
                        output.Write(local, 0, count);
                        pos += count;
                        Advance(count);
                    }
                    cancel.ThrowIfCancellationRequested();
                }, durable: false);
            }
            Advance(4096);
        }
    }

    private static void ReadAt(Microsoft.Win32.SafeHandles.SafeFileHandle file, Span<byte> buffer, long offset)
    {
        while (!buffer.IsEmpty)
        {
            int read = RandomAccess.Read(file, buffer, offset);
            if (read == 0) throw new EndOfStreamException();
            buffer = buffer[read..];
            offset += read;
        }
    }

    private static readonly char[] InvalidFileNameCharacters = Path.GetInvalidFileNameChars();
    private static string SafePath(string root, string name, HashSet<string>? checkedPaths = null)
    {
        void Check(string candidate)
        {
            if (checkedPaths == null || checkedPaths.Add(candidate)) RejectLink(candidate);
        }
        var path = root;
        for (var ancestor = new DirectoryInfo(root); ancestor != null; ancestor = ancestor.Parent)
            Check(ancestor.FullName);
        string relative = name.TrimStart('/');
        if (relative.StartsWith("../", StringComparison.Ordinal))
        {
            int levels = 0;
            while (relative.StartsWith("../", StringComparison.Ordinal))
            {
                levels++;
                relative = relative[3..];
            }
            relative = "_PKG_UP_" + levels + "/" + relative;
        }
        foreach (var part in relative.Split('/'))
        {
            string stem = part.Split('.')[0].TrimEnd(' ').ToUpperInvariant();
            if (part.Length == 0 || part is "." or ".." || part.EndsWith(' ') || part.EndsWith('.') ||
                part.IndexOfAny(InvalidFileNameCharacters) >= 0 ||
                System.Text.RegularExpressions.Regex.IsMatch(stem, "^(CON|PRN|AUX|NUL|CONIN\\$|CONOUT\\$|COM[0-9¹²³]|LPT[0-9¹²³])$"))
                throw new InvalidDataException("Unsafe extraction path: " + name);
            path = Path.Combine(path, part);
            Check(path);
        }
        return path;
    }

    internal static void RejectLink(string path)
    {
        try
        {
            if ((File.GetAttributes(path) & FileAttributes.ReparsePoint) != 0)
                throw new IOException("Symbolic links and junctions are unsupported: " + path);
        }
        catch (FileNotFoundException) { }
        catch (DirectoryNotFoundException) { }
    }

    internal static void WriteFile(string path, bool replace, Action<FileStream> write, Action<string>? verify = null, bool durable = true)
    {
        var original = new FileInfo(path);
        if (replace && !original.Exists) throw new FileNotFoundException("The original file is missing.", path);
        if (!replace && original.Exists) throw new IOException("The destination already exists: " + path);
        long originalLength = replace ? original.Length : 0;
        DateTime originalDate = original.LastWriteTimeUtc;
        string temp = Path.Combine(Path.GetDirectoryName(Path.GetFullPath(path))!, ".pkgviewer-" + Guid.NewGuid().ToString("N"));
        try
        {
            using (var output = new FileStream(temp, FileMode.CreateNew, FileAccess.Write, FileShare.None, 65536, FileOptions.SequentialScan))
            {
                write(output);
                if (durable) output.Flush(true);
            }
            verify?.Invoke(temp);
            if (replace)
            {
                original.Refresh();
                if (!original.Exists || original.Length != originalLength || original.LastWriteTimeUtc != originalDate)
                    throw new IOException("The original changed during the operation.");
                File.Replace(temp, path, null);
            }
            else File.Move(temp, path);
        }
        finally { if (File.Exists(temp)) File.Delete(temp); }
    }

    public void Dispose() => input.Dispose();
}

internal sealed class Codec(byte[] key, bool retail)
{
    private static readonly byte[] RetailKey = Convert.FromHexString("2E7B71D7C9C9A14EA3221F188828B8F8");

    public void Apply(byte[] bytes, int length, long offset)
    {
        if (length == 0) return;
        if (retail) ApplyRetail(bytes.AsSpan(0, length), offset);
        else
        {
            const int stride = 131072;
            int first = Math.Min(length, (int)((16 - (offset & 15)) & 15));
            if (first > 0) ApplyDebug(bytes.AsSpan(0, first), (ulong)offset);
            int blocks = (length - first + stride - 1) / stride;
            if (blocks > 1)
                Parallel.For(0, blocks, new ParallelOptions { MaxDegreeOfParallelism = Math.Min(8, Environment.ProcessorCount) }, i =>
                {
                    int at = first + i * stride;
                    ApplyDebug(bytes.AsSpan(at, Math.Min(stride, length - at)), (ulong)(offset + at));
                });
            else if (blocks == 1) ApplyDebug(bytes.AsSpan(first, length - first), (ulong)(offset + first));
        }
    }

    public void ApplyDebug(Span<byte> bytes, ulong offset)
    {
        Span<byte> seed = stackalloc byte[64];
        seed.Clear();
        key.AsSpan(0, 8).CopyTo(seed);
        key.AsSpan(0, 8).CopyTo(seed[8..]);
        key.AsSpan(8, 8).CopyTo(seed[16..]);
        key.AsSpan(8, 8).CopyTo(seed[24..]);
        Span<byte> hash = stackalloc byte[20];
        ulong counter = offset >> 4;
        ApplyDebugBlocks(bytes, seed, hash, counter, (int)(offset & 15));
    }

    public byte[] DebugCounter(ulong counter, int size)
    {
        Span<byte> seed = stackalloc byte[64];
        seed.Clear();
        key.AsSpan(0, 8).CopyTo(seed);
        key.AsSpan(0, 8).CopyTo(seed[8..]);
        key.AsSpan(8, 8).CopyTo(seed[16..]);
        key.AsSpan(8, 8).CopyTo(seed[24..]);
        Span<byte> hash = stackalloc byte[20];
        var result = new byte[size];
        ApplyDebugBlocks(result, seed, hash, counter, 0);
        return result;
    }

    private static void ApplyDebugBlocks(Span<byte> bytes, Span<byte> seed, Span<byte> hash, ulong counter, int skip)
    {
        while (!bytes.IsEmpty)
        {
            if (skip == 0)
            {
                int vectorBytes = DebugKeystream.Apply(bytes, seed, counter);
                bytes = bytes[vectorBytes..];
                counter = unchecked(counter + (ulong)vectorBytes / 16);
                if (bytes.IsEmpty) break;
            }
            BinaryPrimitives.WriteUInt64BigEndian(seed[56..], counter++);
            SHA1.HashData(seed, hash);
            int n = Math.Min(16 - skip, bytes.Length);
            for (int j = 0; j < n; j++) bytes[j] ^= hash[j + skip];
            bytes = bytes[n..];
            skip = 0;
        }
    }

    private void ApplyRetail(Span<byte> bytes, long offset)
    {
        using var aes = Aes.Create();
        aes.Key = RetailKey;
        ulong high = BinaryPrimitives.ReadUInt64BigEndian(key);
        ulong low = BinaryPrimitives.ReadUInt64BigEndian(key.AsSpan(8));
        ulong counter = unchecked(low + (ulong)(offset >> 4));
        if (counter < low) high++;
        int skip = (int)(offset & 15);
        Span<byte> counters = stackalloc byte[8192];
        Span<byte> stream = stackalloc byte[8192];
        while (!bytes.IsEmpty)
        {
            int len = Math.Min(counters.Length, (bytes.Length + skip + 15) & ~15);
            for (int i = 0; i < len; i += 16)
            {
                BinaryPrimitives.WriteUInt64BigEndian(counters[i..], high);
                BinaryPrimitives.WriteUInt64BigEndian(counters[(i + 8)..], counter);
                if (++counter == 0) high++;
            }
            aes.EncryptEcb(counters[..len], stream, PaddingMode.None);
            int n = Math.Min(bytes.Length, len - skip);
            int index = 0;
            int lanes = System.Numerics.Vector<byte>.Count;
            for (; index <= n - lanes; index += lanes)
            {
                var data = new System.Numerics.Vector<byte>(bytes.Slice(index, lanes));
                var mask = new System.Numerics.Vector<byte>(stream.Slice(index + skip, lanes));
                (data ^ mask).CopyTo(bytes[index..]);
            }
            for (; index < n; index++) bytes[index] ^= stream[index + skip];
            bytes = bytes[n..];
            skip = 0;
        }
    }
}

