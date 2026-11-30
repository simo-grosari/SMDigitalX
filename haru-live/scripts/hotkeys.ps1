# Global hotkeys for Haru (work even when TikTok LIVE Studio or OBS is in front).
# Prints STOP or START when the key is pressed. Started automatically by Haru.
param([string]$StopKey = "F9", [string]$StartKey = "F10")

Add-Type -TypeDefinition @"
using System;
using System.Runtime.InteropServices;
public static class HaruKeys {
  [DllImport("user32.dll")] public static extern bool RegisterHotKey(IntPtr hWnd, int id, uint mods, uint vk);
  [DllImport("user32.dll")] public static extern int GetMessage(out MSG msg, IntPtr hWnd, uint min, uint max);
  [StructLayout(LayoutKind.Sequential)] public struct MSG { public IntPtr hwnd; public uint message; public IntPtr wParam; public IntPtr lParam; public uint time; public int x; public int y; }
}
"@

function KeyCode([string]$name) { return [uint32][System.Windows.Forms.Keys]::$name }
Add-Type -AssemblyName System.Windows.Forms

$ok1 = [HaruKeys]::RegisterHotKey([IntPtr]::Zero, 1, 0x4000, (KeyCode $StopKey))
$ok2 = [HaruKeys]::RegisterHotKey([IntPtr]::Zero, 2, 0x4000, (KeyCode $StartKey))
if (-not $ok1 -or -not $ok2) { [Console]::Out.WriteLine("ERROR hotkey already used by another program"); [Console]::Out.Flush() }
[Console]::Out.WriteLine("READY"); [Console]::Out.Flush()

$msg = New-Object HaruKeys+MSG
while ([HaruKeys]::GetMessage([ref]$msg, [IntPtr]::Zero, 0, 0) -ne 0) {
  if ($msg.message -eq 0x0312) {
    if ($msg.wParam.ToInt32() -eq 1) { [Console]::Out.WriteLine("STOP") } else { [Console]::Out.WriteLine("START") }
    [Console]::Out.Flush()
  }
}
