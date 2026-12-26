#!/bin/sh
# Opens Mail Town. Whatever is missing is fetched into this folder; nothing is installed on the computer itself.
cd "$(dirname "$0")" || exit 1
stop() { echo; echo "$1"; printf 'Press Enter to close.'; read -r _; exit 1; }

if ! node -e 'process.exit(parseInt(process.versions.node)<20?1:0)' 2>/dev/null || ! command -v npm >/dev/null; then
  case "$(uname -s)-$(uname -m)" in
    Darwin-arm64) kind=darwin-arm64 ;; Darwin-x86_64) kind=darwin-x64 ;;
    Linux-x86_64) kind=linux-x64 ;; Linux-aarch64 | Linux-arm64) kind=linux-arm64 ;;
    *) stop "Mail Town cannot fetch Node.js for this computer. Get it from https://nodejs.org, then open this again." ;;
  esac
  line=$(grep -- "-$kind\.tar\.gz\$" tools/node.txt); sum=${line%% *}; file=${line##* }; name=${file%.tar.gz}
  version=${name#node-}; version=${version%%-*}
  if [ ! -x "runtime/$name/bin/node" ]; then
    echo "First time here: getting Node.js, about 50 MB. This happens once."
    rm -rf runtime/part; mkdir -p runtime/part || stop "This folder cannot be written to. Move it to your Documents and try again."
    curl -fL --proto '=https' --progress-bar -o "runtime/part/$file" "https://nodejs.org/dist/$version/$file" || stop "Node.js could not be downloaded. Check your internet connection, then open Mail Town again."
    if command -v shasum >/dev/null; then got=$(shasum -a 256 "runtime/part/$file"); else got=$(sha256sum "runtime/part/$file"); fi
    [ "${got%% *}" = "$sum" ] || { rm -rf runtime/part; stop "The download is not the file it should be, so it was thrown away."; }
    tar -xzf "runtime/part/$file" -C runtime/part && rm -rf "runtime/$name" && mv "runtime/part/$name" "runtime/$name" || stop "Node.js could not be unpacked."
    rm -rf runtime/part
  fi
  PATH="$PWD/runtime/$name/bin:$PATH"; export PATH
fi
node tools/prepare.js || stop "Mail Town did not start."
node src/server.js --open || stop "Mail Town has stopped."
