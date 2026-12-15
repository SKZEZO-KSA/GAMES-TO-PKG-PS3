using System.Buffers.Binary;
using System.Globalization;

namespace PkgViewer;

internal sealed record SfoField(string Key, ushort Type, int Capacity, byte[] Bytes)
{
    public string Display => Type switch
    {
        0x0204 => Pkg.Utf8.GetString(Bytes).TrimEnd('\0'),
        0x0404 when Bytes.Length == 4 => BinaryPrimitives.ReadUInt32LittleEndian(Bytes).ToString(CultureInfo.InvariantCulture),
        _ => Convert.ToHexString(Bytes)
    };

    public SfoField Edit(string value)
    {
        if (value == Display) return this;
        byte[] data;
        switch (Type)
        {
            case 0x0204:
                if (value.Contains('\0')) throw new FormatException("Embedded NUL is invalid.");
                data = Pkg.Utf8.GetBytes(value + "\0");
                break;
            case 0x0404:
                uint number;
                if (value.StartsWith("0x", StringComparison.OrdinalIgnoreCase))
                    number = uint.Parse(value.AsSpan(2), NumberStyles.HexNumber, CultureInfo.InvariantCulture);
                else if (value.StartsWith('-'))
                    number = unchecked((uint)int.Parse(value, CultureInfo.InvariantCulture));
                else number = uint.Parse(value, CultureInfo.InvariantCulture);
                data = new byte[4];
                BinaryPrimitives.WriteUInt32LittleEndian(data, number);
                break;
            default: data = Convert.FromHexString(string.Concat(value.Where(c => !char.IsWhiteSpace(c)))); break;
        }
        return this with { Bytes = data, Capacity = Math.Max(Capacity, (data.Length + 3) & ~3) };
    }
}

internal sealed record Sfo(uint Version, List<SfoField> Fields)
{
    private static uint U32(ReadOnlySpan<byte> b, int p) => BinaryPrimitives.ReadUInt32LittleEndian(b[p..]);
    private static ushort U16(ReadOnlySpan<byte> b, int p) => BinaryPrimitives.ReadUInt16LittleEndian(b[p..]);
    private static void W32(Span<byte> b, int p, uint n) => BinaryPrimitives.WriteUInt32LittleEndian(b[p..], n);
    private static void W16(Span<byte> b, int p, ushort n) => BinaryPrimitives.WriteUInt16LittleEndian(b[p..], n);
    public static Sfo Read(byte[] bytes)
    {
        if (bytes.Length < 20 || U32(bytes, 0) != 0x46535000) throw new InvalidDataException("Invalid PARAM.SFO.");
        int keys = checked((int)U32(bytes, 8)), values = checked((int)U32(bytes, 12)), count = checked((int)U32(bytes, 16));
        if (count > 4096 || keys < 20 + 16 * count || keys > values || values > bytes.Length)
            throw new InvalidDataException("Invalid PARAM.SFO tables.");
        var fields = new List<SfoField>();
        for (int i = 0; i < count; i++)
        {
            int at = 20 + 16 * i;
            int key = keys + U16(bytes, at);
            int len = checked((int)U32(bytes, at + 4)), cap = checked((int)U32(bytes, at + 8));
            long offset = values + (long)U32(bytes, at + 12);
            if (key >= values || len > cap || offset + cap > bytes.Length)
                throw new InvalidDataException("Invalid PARAM.SFO entry.");
            int end = Array.IndexOf(bytes, (byte)0, key, values - key);
            if (end < 0) throw new InvalidDataException("Unterminated PARAM.SFO key.");
            fields.Add(new SfoField(Pkg.Utf8.GetString(bytes, key, end - key), U16(bytes, at + 2), cap, bytes.AsSpan((int)offset, len).ToArray()));
        }
        return new Sfo(U32(bytes, 4), fields);
    }

    public byte[] Write()
    {
        var names = Fields.Select(f => Pkg.Utf8.GetBytes(f.Key + "\0")).ToList();
        int keys = checked(20 + Fields.Count * 16);
        int values = checked((keys + names.Sum(n => n.Length) + 3) & ~3);
        var bytes = new byte[checked(values + Fields.Sum(f => f.Capacity))];
        W32(bytes, 0, 0x46535000);
        W32(bytes, 4, Version);
        W32(bytes, 8, (uint)keys);
        W32(bytes, 12, (uint)values);
        W32(bytes, 16, (uint)Fields.Count);
        int key = 0, offset = 0;
        for (int i = 0; i < Fields.Count; i++)
        {
            var field = Fields[i];
            int at = 20 + i * 16;
            W16(bytes, at, checked((ushort)key));
            W16(bytes, at + 2, field.Type);
            W32(bytes, at + 4, (uint)field.Bytes.Length);
            W32(bytes, at + 8, (uint)field.Capacity);
            W32(bytes, at + 12, (uint)offset);
            names[i].CopyTo(bytes, keys + key);
            field.Bytes.CopyTo(bytes, values + offset);
            key += names[i].Length;
            offset += field.Capacity;
        }
        return bytes;
    }
}

