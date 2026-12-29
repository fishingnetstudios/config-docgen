#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"

version=2.0.1
jar="config-configdoc-cli-$version.jar"
mkdir -p .build
if [[ ! -f ".build/$jar" ]]; then
  echo "Downloading ConfigDoc CLI $version"
  curl -fSL --retry 3 -o ".build/$jar.part" \
    "https://github.com/fishingnetstudios/config/releases/download/v$version/$jar"
  mv ".build/$jar.part" ".build/$jar"
fi

echo "Compiling Game"
rm -rf .build/classes
mkdir -p .build/classes
if [[ ${1:-} == --maven ]]; then
  shift
  # The release JAR bundles the Config libraries used by the example.
  mvn -B -ntp org.apache.maven.plugins:maven-install-plugin:3.1.4:install-file \
    -Dfile=".build/$jar" -DgroupId=example -DartifactId=configdoc-bundle \
    -Dversion="$version" -Dpackaging=jar -DgeneratePom=true \
    -Dconfig.version="$version" compile
else
  javac -encoding UTF-8 -cp ".build/$jar" -d .build/classes java/*.java
fi
# Simulate an optional plugin missing from the runtime classpath.
mv .build/classes/example/voice/VoiceChannel.class .build/
config=example/configdoc.config.ts
if [[ ${1:-} == --edge-cases || ${1:-} == --round-trip ]]; then
  mode=$1
  shift
  config=example/edges.config.ts
  separator=:
  case "$OSTYPE" in msys*|cygwin*) separator=';' ;; esac
  classpath=".build/classes${separator}.build/$jar"
  if [[ $mode == --round-trip ]]; then
    exec java -cp "$classpath" io.github.fishingnetstudios.config.example.model.RoundTrip
  fi
  java -cp "$classpath" io.github.fishingnetstudios.config.example.model.EdgeCases
else
  java -jar ".build/$jar" --config export.json
fi

if [[ ${1:-} == --model-only ]]; then
  exit 0
fi
cd ..
if [[ ! -d node_modules ]]; then
  pnpm install --frozen-lockfile
fi
pnpm build
if [[ $config == example/edges.config.ts ]]; then
  node example/inspect.mjs
fi
pnpm exec configdocgen build --config "$config"
exec pnpm exec configdocgen preview --config "$config" "$@"
