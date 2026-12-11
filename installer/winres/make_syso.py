"""Builds rsrc_windows_amd64.syso: the installer's Windows resources, which Go links into the .exe on its own.

  - the icon (resource 1): the plug-in's 53-comma circle, from icon-512.png, in the sizes Windows asks for
  - the manifest: runs without asking for admin rights, Windows 10/11, sharp on high-DPI screens, today's buttons
  - the version details Windows shows in the file's Properties and in Task Manager

A .syso is a COFF object with a .rsrc section; each data entry's address is fixed up by the linker (ADDR32NB).
Usage: python3 make_syso.py <icon-512.png> <out.syso> <version, e.g. 1.0.0>
"""
import io
import struct
import sys

from PIL import Image, ImageDraw

RT_ICON, RT_GROUP_ICON, RT_VERSION, RT_MANIFEST = 3, 14, 16, 24
LANG = 0x0409

MANIFEST = """<?xml version="1.0" encoding="UTF-8" standalone="yes"?>
<assembly xmlns="urn:schemas-microsoft-com:asm.v1" manifestVersion="1.0">
  <trustInfo xmlns="urn:schemas-microsoft-com:asm.v3">
    <security>
      <requestedPrivileges>
        <requestedExecutionLevel level="asInvoker" uiAccess="false"/>
      </requestedPrivileges>
    </security>
  </trustInfo>
  <compatibility xmlns="urn:schemas-microsoft-com:compatibility.v1">
    <application>
      <supportedOS Id="{8e0f7a12-bfb3-4fe8-b9a5-48fd50a15a9a}"/>
    </application>
  </compatibility>
  <application xmlns="urn:schemas-microsoft-com:asm.v3">
    <windowsSettings>
      <dpiAware xmlns="http://schemas.microsoft.com/SMI/2005/WindowsSettings">true/pm</dpiAware>
      <dpiAwareness xmlns="http://schemas.microsoft.com/SMI/2016/WindowsSettings">PerMonitorV2, PerMonitor</dpiAwareness>
    </windowsSettings>
  </application>
  <dependency>
    <dependentAssembly>
      <assemblyIdentity type="win32" name="Microsoft.Windows.Common-Controls" version="6.0.0.0" processorArchitecture="*" publicKeyToken="6595b64144ccf1df" language="*"/>
    </dependentAssembly>
  </dependency>
</assembly>
"""


def icons(src_path):
    """PNG images of the icon at each size (Windows reads PNG icons since Vista), corners rounded."""
    src = Image.open(src_path).convert("RGBA")
    out = []
    for size in (16, 20, 24, 32, 40, 48, 64, 96, 128, 256):
        big = size * 4
        img = src.resize((big, big), Image.LANCZOS)
        mask = Image.new("L", (big, big), 0)
        ImageDraw.Draw(mask).rounded_rectangle([0, 0, big - 1, big - 1], radius=round(big * 0.18), fill=255)
        img.putalpha(mask)
        img = img.resize((size, size), Image.LANCZOS)
        buf = io.BytesIO()
        img.save(buf, "PNG", optimize=True)
        out.append((size, buf.getvalue()))
    return out


def group_icon(images):
    data = struct.pack("<HHH", 0, 1, len(images))
    for i, (size, png) in enumerate(images):
        dim = 0 if size >= 256 else size
        data += struct.pack("<BBBBHHIH", dim, dim, 0, 0, 1, 32, len(png), i + 1)
    return data


def pad4(n):
    return (4 - n % 4) % 4


def ver_block(key, value=b"", text=False, children=(), value_len=None):
    """One VS_VERSIONINFO node: length, value length, type, key, value, then its children, each on 4 bytes."""
    k = (key + "\0").encode("utf-16-le")
    head_len = 6 + len(k)
    body = b"\0" * pad4(head_len) + value
    kids = b""
    for c in children:
        kids += b"\0" * pad4(len(kids)) + c
    if kids:
        body += b"\0" * pad4(head_len + len(body)) + kids
    if value_len is None:
        value_len = len(value) // 2 if text else len(value)
    length = head_len + len(body)
    return struct.pack("<HHH", length, value_len, 1 if text else 0) + k + body


def version_info(version):
    parts = [int(x) for x in (version.split(".") + ["0", "0", "0"])[:4]]
    ms, ls = (parts[0] << 16) | parts[1], (parts[2] << 16) | parts[3]
    fixed = struct.pack("<13I", 0xFEEF04BD, 0x00010000, ms, ls, ms, ls, 0x3F, 0, 0x00040004, 1, 0, 0, 0)
    dotted = ".".join(str(p) for p in parts)
    strings = [
        ("CompanyName", "Ahmet Can Kızılcan"),
        ("FileDescription", "Makam Tuning for MuseScore"),
        ("FileVersion", dotted),
        ("InternalName", "Makam-Tuning-MuseScore-Setup"),
        ("OriginalFilename", "Makam-Tuning-MuseScore-Setup.exe"),
        ("ProductName", "Makam Tuning"),
        ("ProductVersion", dotted),
    ]
    entries = [ver_block(k, (v + "\0").encode("utf-16-le"), text=True) for k, v in strings]
    table = ver_block("040904B0", text=True, children=entries)
    sfi = ver_block("StringFileInfo", text=True, children=[table])
    var = ver_block("Translation", struct.pack("<HH", LANG, 1200))
    vfi = ver_block("VarFileInfo", text=True, children=[var])
    return ver_block("VS_VERSION_INFO", fixed, children=[sfi, vfi])


def rsrc_section(resources):
    """resources: {type: {id: bytes}} (one language each). Returns (section bytes, offsets of the data RVAs)."""
    types = sorted(resources)
    # Sizes first: the three directory levels, then the data entries, then the data.
    dir_size = 16 + 8 * len(types)
    for t in types:
        dir_size += 16 + 8 * len(resources[t])
        dir_size += (16 + 8) * len(resources[t])
    leaves = [(t, i) for t in types for i in sorted(resources[t])]
    entries_at = dir_size
    data_at = entries_at + 16 * len(leaves)

    out = bytearray()
    out += struct.pack("<IIHHHH", 0, 0, 0, 0, 0, len(types))
    # Where each level-2 directory goes.
    l2_at, pos = {}, 16 + 8 * len(types)
    for t in types:
        l2_at[t] = pos
        pos += 16 + 8 * len(resources[t])
    l3_at = {}
    for t, i in leaves:
        l3_at[(t, i)] = pos
        pos += 16 + 8
    for t in types:
        out += struct.pack("<II", t, 0x80000000 | l2_at[t])
    for t in types:
        ids = sorted(resources[t])
        out += struct.pack("<IIHHHH", 0, 0, 0, 0, 0, len(ids))
        for i in ids:
            out += struct.pack("<II", i, 0x80000000 | l3_at[(t, i)])
    entry_of = {leaf: entries_at + 16 * n for n, leaf in enumerate(leaves)}
    for leaf in leaves:
        out += struct.pack("<IIHHHH", 0, 0, 0, 0, 0, 1)
        out += struct.pack("<II", LANG, entry_of[leaf])
    assert len(out) == entries_at
    # Data entries, then the data on 8-byte steps.
    blobs, offset = [], data_at
    for t, i in leaves:
        blob = resources[t][i]
        blobs.append((offset, blob))
        offset += len(blob) + (-len(blob)) % 8
    relocs = []
    for (offset, blob) in blobs:
        relocs.append(len(out))
        out += struct.pack("<IIII", offset, len(blob), 0, 0)
    for offset, blob in blobs:
        assert len(out) == offset
        out += blob + b"\0" * ((-len(blob)) % 8)
    return bytes(out), relocs


def coff(section, relocs):
    """A COFF object for x64 with the one .rsrc section, its fix-ups, and its section symbol."""
    header_size, section_header_size = 20, 40
    raw_at = header_size + section_header_size
    reloc_at = raw_at + len(section)
    sym_at = reloc_at + 10 * len(relocs)
    out = struct.pack("<HHIIIHH", 0x8664, 1, 0, sym_at, 1, 0, 0)
    out += struct.pack("<8sIIIIIIHHI", b".rsrc", 0, 0, len(section), raw_at, reloc_at, 0, len(relocs), 0, 0x40000040)
    out += section
    for r in relocs:
        out += struct.pack("<IIH", r, 0, 3)  # IMAGE_REL_AMD64_ADDR32NB against symbol 0 (.rsrc)
    out += struct.pack("<8sIhHBB", b".rsrc", 0, 1, 0, 3, 0)  # IMAGE_SYM_CLASS_STATIC
    out += struct.pack("<I", 4)  # empty string table
    return out


def main():
    src, dest, version = sys.argv[1], sys.argv[2], sys.argv[3]
    imgs = icons(src)
    resources = {
        RT_ICON: {n + 1: png for n, (_, png) in enumerate(imgs)},
        RT_GROUP_ICON: {1: group_icon(imgs)},
        RT_VERSION: {1: version_info(version)},
        RT_MANIFEST: {1: MANIFEST.encode("utf-8")},
    }
    section, relocs = rsrc_section(resources)
    with open(dest, "wb") as f:
        f.write(coff(section, relocs))


if __name__ == "__main__":
    main()
