using System.Buffers.Binary;
using System.Runtime.Intrinsics;
using System.Runtime.Intrinsics.X86;

namespace PkgViewer;

internal static class DebugKeystream
{
    private static readonly uint[] Padding = MakePadding();
    private static readonly Vector256<uint> Lane = Vector256.Create(0u, 1u, 2u, 3u, 4u, 5u, 6u, 7u);

    private static uint[] MakePadding()
    {
        var w = new uint[80];
        w[0] = 0x80000000;
        w[15] = 512;
        for (int i = 16; i < w.Length; i++)
            w[i] = System.Numerics.BitOperations.RotateLeft(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16], 1);
        return w;
    }

    // Eight independent SHA-1 blocks in parallel. Each hash covers the 64-byte seed, then its fixed padding block.
    internal static int Apply(Span<byte> data, ReadOnlySpan<byte> seed, ulong counter)
    {
        if (!Avx2.IsSupported || data.Length < 128) return 0;
        Span<Vector256<uint>> w = stackalloc Vector256<uint>[80];
        for (int i = 0; i < 14; i++) w[i] = Vector256.Create(BinaryPrimitives.ReadUInt32BigEndian(seed[(i * 4)..]));
        Span<uint> output = stackalloc uint[32];
        int length = data.Length & ~127;
        for (int offset = 0; offset < length; offset += 128, counter = unchecked(counter + 8))
        {
            uint low = unchecked((uint)counter);
            var high = Vector256.Create((uint)(counter >> 32));
            w[15] = Vector256.Create(low) + Lane;
            w[14] = low <= uint.MaxValue - 7 ? high : high + (Vector256.LessThan(w[15], Vector256.Create(low)) & Vector256.Create(1u));
            for (int i = 16; i < 80; i++)
                w[i] = Rotate1(w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]);
            var state = new State(Vector256.Create(0x67452301u), Vector256.Create(0xefcdab89u),
                Vector256.Create(0x98badcfeu), Vector256.Create(0x10325476u), Vector256.Create(0xc3d2e1f0u));
            state = Compress(state, w, false);
            state = Compress(state, w, true);
            state.A.CopyTo(output);
            state.B.CopyTo(output[8..]);
            state.C.CopyTo(output[16..]);
            state.D.CopyTo(output[24..]);
            for (int lane = 0; lane < 8; lane++)
            {
                var destination = data[(offset + lane * 16)..];
                for (int j = 0; j < 4; j++)
                {
                    int at = j * 4;
                    uint value = BinaryPrimitives.ReadUInt32BigEndian(destination[at..]) ^ output[j * 8 + lane];
                    BinaryPrimitives.WriteUInt32BigEndian(destination[at..], value);
                }
            }
        }
        return length;
    }

    private readonly record struct State(Vector256<uint> A, Vector256<uint> B, Vector256<uint> C, Vector256<uint> D, Vector256<uint> E);

    private static State Compress(State h, ReadOnlySpan<Vector256<uint>> w, bool pad)
    {
        var (a, b, c, d, e) = h;
        var k = Vector256.Create(0x5a827999u);
        for (int i = 0; i < 20; i++) Round((b & c) | (~b & d), k, pad ? Vector256.Create(Padding[i]) : w[i], ref a, ref b, ref c, ref d, ref e);
        k = Vector256.Create(0x6ed9eba1u);
        for (int i = 20; i < 40; i++) Round(b ^ c ^ d, k, pad ? Vector256.Create(Padding[i]) : w[i], ref a, ref b, ref c, ref d, ref e);
        k = Vector256.Create(0x8f1bbcdcu);
        for (int i = 40; i < 60; i++) Round((b & c) | ((b | c) & d), k, pad ? Vector256.Create(Padding[i]) : w[i], ref a, ref b, ref c, ref d, ref e);
        k = Vector256.Create(0xca62c1d6u);
        for (int i = 60; i < 80; i++) Round(b ^ c ^ d, k, pad ? Vector256.Create(Padding[i]) : w[i], ref a, ref b, ref c, ref d, ref e);
        return new State(h.A + a, h.B + b, h.C + c, h.D + d, h.E + e);
    }

    private static Vector256<uint> Rotate1(Vector256<uint> n) => (n << 1) | (n >> 31);

    [System.Runtime.CompilerServices.MethodImpl(System.Runtime.CompilerServices.MethodImplOptions.AggressiveInlining)]
    private static void Round(Vector256<uint> f, Vector256<uint> k, Vector256<uint> word, ref Vector256<uint> a,
        ref Vector256<uint> b, ref Vector256<uint> c, ref Vector256<uint> d, ref Vector256<uint> e)
    {
        var next = ((a << 5) | (a >> 27)) + f + e + k + word;
        e = d;
        d = c;
        c = (b << 30) | (b >> 2);
        b = a;
        a = next;
    }
}

