import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import path from "node:path";
import { promisify } from "node:util";
import sharp from "sharp";
import pngToIco from "png-to-ico";

const execFileAsync = promisify(execFile);

// Adjust this to match the exact name of the Desktop shortcut your .exe creates
const SHORTCUT_NAME = "Vital Motion Clinic.lnk";
const ICON_PREFIX = "app-icon-";

export async function updateWindowsShortcutIcon(
  logoFilePath: string,
  storageDir: string,
) {
  if (process.platform !== "win32") return;

  const resolvedLogoPath = path.resolve(logoFilePath);
  const resolvedStorageDir = path.resolve(storageDir);
  await fs.mkdir(resolvedStorageDir, { recursive: true });

  // 1. Pad the logo into a square 256x256 PNG so wide logos don't look squished
  const squarePng = await sharp(resolvedLogoPath)
    .resize(256, 256, {
      fit: "contain",
      background: { r: 255, g: 255, b: 255, alpha: 0 },
    })
    .png()
    .toBuffer();

  // 2. Convert PNG -> ICO with a unique filename so Windows Explorer doesn't serve a stale icon
  const icoBuffer = await pngToIco(squarePng);
  const icoPath = path.join(resolvedStorageDir, `${ICON_PREFIX}${Date.now()}.ico`);
  await fs.writeFile(icoPath, icoBuffer);

  // Clean up older generated icons (best-effort)
  try {
    const entries = await fs.readdir(resolvedStorageDir);
    await Promise.all(
      entries
        .filter(
          (name) =>
            name.startsWith(ICON_PREFIX) &&
            name.endsWith(".ico") &&
            path.join(resolvedStorageDir, name) !== icoPath,
        )
        .map((name) =>
          fs.unlink(path.join(resolvedStorageDir, name)).catch(() => {}),
        ),
    );
  } catch {
    // Ignore cleanup errors
  }

  // 3. Point the Desktop .lnk shortcut to the full .ico path and refresh Explorer's cache
  const escapedIcoPath = icoPath.replace(/'/g, "''");
  const escapedShortcutName = SHORTCUT_NAME.replace(/'/g, "''");

  const psScript = `
    $candidates = @(
      (Join-Path ([Environment]::GetFolderPath('Desktop')) '${escapedShortcutName}'),
      (Join-Path $env:USERPROFILE 'Desktop\\${escapedShortcutName}')
    ) | Select-Object -Unique

    $lnkPath = $candidates | Where-Object { Test-Path $_ } | Select-Object -First 1
    if ($lnkPath) {
      $ws = New-Object -ComObject WScript.Shell
      try {
        $sc = $ws.CreateShortcut($lnkPath)
        $sc.IconLocation = '${escapedIcoPath},0'
        $sc.Save()
      } finally {
        [void][System.Runtime.Interopservices.Marshal]::ReleaseComObject($ws)
      }
      Start-Process -FilePath 'ie4uinit.exe' -ArgumentList '-show' -WindowStyle Hidden -ErrorAction SilentlyContinue
    }
  `;

  await execFileAsync("powershell.exe", [
    "-NoProfile",
    "-ExecutionPolicy",
    "Bypass",
    "-Command",
    psScript,
  ]);
}