using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;

namespace PkgViewer;

internal static class BuildPkg
{
    private sealed record Source(Entry Entry, string? File);
    public static bool ValidId(string value) => value == "2P0001-PS2U10000_00-0000111122223333" || Regex.IsMatch(value, @"^[A-Z]{2}[0-9]{4}-[A-Z]{4}[0-9]{5}_[0-9]{2}-[A-Z0-9_]{16}$");

    public static void Folder(string root, string output, string id, int type, CancellationToken token, Action<double>? progress = null)
    {
        if (!ValidId(id)) throw new InvalidDataException("Invalid PS3 Content ID.");
        root = Path.GetFullPath(root);
        if (Path.GetFullPath(output).StartsWith(Path.TrimEndingDirectorySeparator(root) + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new IOException("Choose an output outside the input folder.");
        var sources = new List<Source>();
        Visit(root);
        Build(sources, output, id, type, null, false, token, progress);

        void Visit(string dir)
        {
            Pkg.RejectLink(dir);
            foreach (var path in Directory.EnumerateFileSystemEntries(dir).OrderBy(p => p, StringComparer.Ordinal))
            {
                token.ThrowIfCancellationRequested();
                Pkg.RejectLink(path);
                string name = Path.GetRelativePath(root, path).Replace('\\', '/');
                bool folder = Directory.Exists(path);
                uint flags=folder?0x80000004u:name=="USRDIR/EBOOT.BIN"?0x80000001u:0x80000003u;
                sources.Add(new Source(new Entry(name, 0, folder ? 0 : new FileInfo(path).Length, flags), folder ? null : path));
                if (folder) Visit(path);
            }
        }
    }

    public static void Replace(Pkg pkg, Entry target, string file, CancellationToken token, Action<double>? progress = null)
    {
        if (pkg.Retail) throw new InvalidOperationException("Retail PKG is read-only. Extract it or build a new Debug PKG.");
        if (target.Directory || !pkg.Entries.Contains(target)) throw new InvalidOperationException("Select a package file.");
        var sources = pkg.Entries.Select(e => e == target ? new Source(e with { Size = new FileInfo(file).Length }, file) : new Source(e, null)).ToList();
        Build(sources, pkg.PathName, pkg.ContentId, pkg.ContentType, pkg, true, token, progress);
    }

    public static void Repack(Pkg pkg, string destination, CancellationToken token, Action<double>? progress = null)
    {
        if (pkg.Retail) throw new InvalidOperationException("Retail PKG is read-only.");
        Build(pkg.Entries.Select(e => new Source(e, null)).ToList(), destination, pkg.ContentId, pkg.ContentType, pkg, false, token, progress);
    }

    private static void Build(List<Source> sources, string path, string id, int type, Pkg? original, bool replace, CancellationToken token, Action<double>? progress)
    {
        if (sources.Count == 0 || sources.Count > 500000) throw new InvalidDataException("A PKG needs 1 to 500,000 entries.");
        var names = sources.Select(s => Pkg.Utf8.GetBytes(s.Entry.Name)).ToList();
        var offsets = new long[sources.Count];
        long tableLength = sources.Count * 32L + names.Sum(n => Pkg.Align(n.Length));
        if (tableLength > 64L * Pkg.Chunk || names.Any(n => n.Length is < 1 or > 32768))
            throw new InvalidDataException("Entry name table is too large.");
        byte[] table = new byte[(int)tableLength];
        long next = tableLength;
        int namePos = sources.Count * 32;
        for (int i = 0; i < sources.Count; i++)
        {
            var e = sources[i].Entry;
            int p = i * 32;
            offsets[i] = next;
            Pkg.W32(table, p, (uint)namePos);
            Pkg.W32(table, p + 4, (uint)names[i].Length);
            Pkg.W64(table, p + 8, next);
            Pkg.W64(table, p + 16, e.Size);
            Pkg.W32(table, p + 24, e.Flags);
            Pkg.W32(table, p + 28, e.Reserved);
            names[i].CopyTo(table, namePos);
            namePos += (int)Pkg.Align(names[i].Length);
            next = checked(next + Pkg.Align(e.Size));
        }
        byte[] header = new byte[128];
        Pkg.W32(header, 0, 0x7f504b47);
        Pkg.W32(header, 4, 1);
        Pkg.W32(header, 8, 192);
        var packets = original?.Metadata.ToDictionary(p => p.Key, p => (byte[])p.Value.Clone()) ??
            new Dictionary<uint, byte[]> { [1] = Word(3), [2] = Word((uint)type), [3] = Word(14), [4] = new byte[8], [5] = Word(0x10610000) };
        if (!packets.ContainsKey(4)) packets[4] = new byte[8];
        if (packets[4].Length != 8) throw new InvalidDataException("Unsupported PKG size packet.");
        Pkg.W64(packets[4], 0, next);
        using var metadata = new MemoryStream();
        foreach (var packet in packets)
        {
            metadata.Write(Word(packet.Key));
            metadata.Write(Word((uint)packet.Value.Length));
            metadata.Write(packet.Value);
        }
        metadata.SetLength(Pkg.Align(metadata.Length));
        byte[] meta = metadata.ToArray();
        long dataOffset = 256 + meta.Length;
        Pkg.W32(header, 12, (uint)packets.Count);
        Pkg.W32(header, 16, (uint)(meta.Length + 64));
        Pkg.W32(header, 20, (uint)sources.Count);
        Pkg.W64(header, 24, checked(next + dataOffset + 96));
        Pkg.W64(header, 32, dataOffset);
        Pkg.W64(header, 40, next);

        byte[] buffer = new byte[Pkg.Chunk];
        byte[] zeros = new byte[16];
        var hashes = new byte[sources.Count][];
        double total = sources.Sum(s => (double)s.Entry.Size + 4096) * 3;
        double done = 0;
        void Advance(int bytes)
        {
            done += bytes;
            progress?.Invoke(Math.Min(0.99, done / total));
        }
        using var qa = IncrementalHash.CreateHash(HashAlgorithmName.SHA1);
        using var entryHash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        using var writtenHash = original == null ? null : IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
        // The open package handle denies writers. Reuse decoded entries from that snapshot when they fit.
        const int cacheLimit = 128 * 1024 * 1024;
        int cacheRemaining = cacheLimit;
        var decoded = new byte[]?[sources.Count];
        for (int i = 0; i < sources.Count; i++)
        {
            var source = sources[i];
            byte[]? snapshot = source.File == null && !source.Entry.Directory && source.Entry.Size > 0 &&
                source.Entry.Size <= cacheRemaining ? new byte[(int)source.Entry.Size] : null;
            int snapshotPosition = 0;
            Copy(source, (b, n) =>
            {
                qa.AppendData(b, 0, n);
                entryHash.AppendData(b, 0, n);
                if (snapshot != null)
                {
                    b.AsSpan(0, n).CopyTo(snapshot.AsSpan(snapshotPosition));
                    snapshotPosition += n;
                }
                Advance(n);
            });
            if (snapshot != null)
            {
                decoded[i] = snapshot;
                cacheRemaining -= snapshot.Length;
            }
            hashes[i] = entryHash.GetHashAndReset();
            Advance(4096);
        }
        qa.AppendData(header);
        qa.AppendData(table);
        var seed = qa.GetHashAndReset()[..16];
        seed.CopyTo(header, 96);
        Encoding.ASCII.GetBytes(id).CopyTo(header, 48);
        var codec = new Codec(seed, false);
        codec.DebugCounter(ulong.MaxValue, 16).CopyTo(header, 112);
        byte[] headerDigest = SHA1.HashData(header)[3..19];
        byte[] metaDigest = SHA1.HashData(meta)[3..19];
        byte[] metaPad = new Codec(metaDigest, false).DebugCounter(0, 48);
        byte[] headerPad = (byte[])metaPad.Clone();
        new Codec(headerDigest, false).Apply(headerPad, 48, 0);

        Pkg.WriteFile(path, replace, output =>
        {
            void Write(ReadOnlySpan<byte> bytes)
            {
                output.Write(bytes);
                writtenHash?.AppendData(bytes);
            }
            Write(header);
            Write(headerDigest);
            Write(headerPad);
            Write(meta);
            Write(metaDigest);
            Write(metaPad);
            for (int p = 0; p < table.Length; p += buffer.Length)
            {
                token.ThrowIfCancellationRequested();
                int n = Math.Min(buffer.Length, table.Length - p);
                Array.Copy(table, p, buffer, 0, n);
                codec.Apply(buffer, n, p);
                Write(buffer.AsSpan(0, n));
            }
            for (int i = 0; i < sources.Count; i++)
            {
                long pos = offsets[i];
                void EncryptAndWrite(byte[] b, int n)
                {
                    entryHash.AppendData(b, 0, n);
                    codec.Apply(b, n, pos);
                    Write(b.AsSpan(0, n));
                    pos += n;
                    Advance(n);
                }
                if (decoded[i] is byte[] snapshot)
                {
                    for (int p = 0; p < snapshot.Length; p += buffer.Length)
                    {
                        token.ThrowIfCancellationRequested();
                        int count = Math.Min(buffer.Length, snapshot.Length - p);
                        snapshot.AsSpan(p, count).CopyTo(buffer);
                        EncryptAndWrite(buffer, count);
                    }
                    decoded[i] = null;
                }
                else Copy(sources[i], EncryptAndWrite);
                if (!entryHash.GetHashAndReset().AsSpan().SequenceEqual(hashes[i])) throw new IOException("Input changed during packing.");
                int pad = (int)(Pkg.Align(pos) - pos);
                Array.Copy(zeros, buffer, pad);
                codec.Apply(buffer, pad, pos);
                Write(buffer.AsSpan(0, pad));
                Advance(4096);
            }
            Write(new byte[96]);
        }, temp =>
        {
            using var check = new Pkg(temp);
            if (check.ContentId != id || check.Entries.Count != sources.Count) throw new IOException("PKG verification failed.");
            for (int i = 0; i < sources.Count; i++)
            {
                var actual = check.Entries[i];
                if (actual != sources[i].Entry with { Offset = offsets[i] }) throw new IOException("PKG entry verification failed.");
                if (writtenHash == null)
                {
                    check.Copy(actual, buffer, (b, n) => { entryHash.AppendData(b, 0, n); Advance(n); }, token);
                    if (!entryHash.GetHashAndReset().AsSpan().SequenceEqual(hashes[i])) throw new IOException("PKG content verification failed.");
                }
                Advance(4096);
            }
            if (writtenHash == null) { token.ThrowIfCancellationRequested(); return; }
            // A byte-for-byte hash of the committed ciphertext verifies the payload without decrypting it a third time.
            using var persisted = new FileStream(temp, FileMode.Open, FileAccess.Read, FileShare.Read, 65536, FileOptions.SequentialScan);
            using var persistedHash = IncrementalHash.CreateHash(HashAlgorithmName.SHA256);
            int length;
            while ((length = persisted.Read(buffer, 0, buffer.Length)) != 0)
            {
                token.ThrowIfCancellationRequested();
                persistedHash.AppendData(buffer, 0, length);
                Advance(length);
            }
            if (!persistedHash.GetHashAndReset().AsSpan().SequenceEqual(writtenHash.GetHashAndReset()))
                throw new IOException("PKG content verification failed.");
            token.ThrowIfCancellationRequested();
        });

        progress?.Invoke(1);

        void Copy(Source source, Action<byte[], int> consume)
        {
            token.ThrowIfCancellationRequested();
            if (source.Entry.Directory) return;
            if (source.File == null)
            {
                original!.Copy(source.Entry, buffer, consume, token);
                return;
            }
            Pkg.RejectLink(source.File);
            using var input = new FileStream(source.File, FileMode.Open, FileAccess.Read, FileShare.Read, 65536, FileOptions.SequentialScan);
            if (input.Length != source.Entry.Size) throw new IOException("Input changed: " + source.File);
            for (long left = input.Length; left > 0;)
            {
                token.ThrowIfCancellationRequested();
                int n = (int)Math.Min(left, buffer.Length);
                input.ReadExactly(buffer, 0, n);
                consume(buffer, n);
                left -= n;
            }
        }
    }

    private static byte[] Word(uint value)
    {
        var bytes = new byte[4];
        Pkg.W32(bytes, 0, value);
        return bytes;
    }
}


