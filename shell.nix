# Used by the lifepulse-atlas launcher on NixOS.
{ pkgs ? import <nixpkgs> {} }:
pkgs.mkShell {
  packages = [
    (pkgs.python3.withPackages (ps: [ ps.pygobject3 ]))
    pkgs.gtk3
    pkgs.gobject-introspection
    pkgs.libcanberra-gtk3
    pkgs.sound-theme-freedesktop
    pkgs.espeak-ng
  ];
  shellHook = "export XDG_DATA_DIRS=${pkgs.sound-theme-freedesktop}/share:\${XDG_DATA_DIRS:-/run/current-system/sw/share}";
}
