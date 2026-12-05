{
  description = "LifePulse Atlas - Accessible Real-Life World Simulator (NixOS + GTK3 + ATK/Orca)";

  inputs = {
    nixpkgs.url = "github:NixOS/nixpkgs/nixos-unstable";
  };

  outputs = { self, nixpkgs }:
    let
      supportedSystems = [ "x86_64-linux" "aarch64-linux" ];
      forAllSystems = nixpkgs.lib.genAttrs supportedSystems;
    in
    {
      packages = forAllSystems (system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
        in
        {
          default = pkgs.python3Packages.buildPythonApplication {
            pname = "lifepulse-atlas";
            version = "1.0.0";
            src = ./.;
            format = "other";

            nativeBuildInputs = [
              pkgs.wrapGAppsHook3
              pkgs.gobject-introspection
            ];

            buildInputs = [
              pkgs.gtk3
              pkgs.at-spi2-atk
              pkgs.atk
              pkgs.glib
              pkgs.libcanberra-gtk3
            ];

            propagatedBuildInputs = [
              pkgs.python3Packages.pygobject3
            ];

            installPhase = ''
              mkdir -p $out/share/lifepulse-atlas $out/bin
              cp -r core ui_gtk3 data main.py $out/share/lifepulse-atlas/
              cat > $out/bin/lifepulse-atlas <<EOF
              #!${pkgs.bash}/bin/bash
              export GTK_MODULES="gail:atk-bridge"
              export PYTHONPATH="$out/share/lifepulse-atlas:\$PYTHONPATH"
              exec ${pkgs.python3.withPackages (ps: [ ps.pygobject3 ])}/bin/python3 $out/share/lifepulse-atlas/main.py "\$@"
              EOF
              chmod +x $out/bin/lifepulse-atlas
            '';
          };
        }
      );

      devShells = forAllSystems (system:
        let
          pkgs = nixpkgs.legacyPackages.${system};
        in
        {
          default = pkgs.mkShell {
            buildInputs = with pkgs; [
              python3
              python3Packages.pygobject3
              gtk3
              gobject-introspection
              at-spi2-atk
              atk
              glib
              libcanberra-gtk3
            ];

            shellHook = ''
              export GTK_MODULES="gail:atk-bridge"
              echo "LifePulse Atlas GTK3 + ATK/Orca Environment Ready."
              echo "Run with: python3 main.py"
            '';
          };
        }
      );
    };
}
