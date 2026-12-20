#!/usr/bin/env bash
set -euo pipefail

root="$(dirname "$(dirname "$(command -v calx)")")"
manifest="$root/toolchain.txt"
if [ ! -f "$manifest" ]; then
  echo "::error::No toolchain.txt in the Windows Calx release $CALX_RELEASE."
  exit 1
fi
file="$(sed -n '1{s/\r$//;p;}' "$manifest")"
sum="$(sed -n '2{s/\r$//;p;}' "$manifest")"
name="$(sed -n '3{s/\r$//;p;}' "$manifest")"
if [[ ! "$file" =~ ^calx-toolchain-[a-zA-Z0-9._-]+-windows-x64\.tar\.xz$ ||
      ! "$sum" =~ ^[a-f0-9]{64}$ || -z "$name" || -e "$root/toolchain" ]]; then
  echo "::error::Invalid toolchain manifest or existing toolchain for Windows Calx $CALX_RELEASE."
  exit 1
fi

work="$(mktemp -d "${RUNNER_TEMP:?}/calx-llvm.XXXXXX")"
trap 'rm -rf -- "$work"' EXIT
archive="$work/$file"
url="https://github.com/ellipog/calx/releases/download/$CALX_RELEASE/$file"
for attempt in {1..10}; do
  if curl --fail --location --silent --show-error "$url" -o "$archive" &&
      printf '%s  %s\n' "$sum" "$archive" | sha256sum -c -; then
    break
  fi
  if [ "$attempt" = 10 ]; then
    echo "::error::Couldn't download $file with SHA-256 $sum from Calx $CALX_RELEASE."
    exit 1
  fi
  sleep 30
done

# Calx selects MinGW if its sysroot is beside clang. Keep only LLVM tools and resources
# so native builds still use the runner's MSVC and Windows SDK installation.
/usr/bin/tar --force-local -xJf "$archive" -C "$root" toolchain/VERSION toolchain/bin/clang.exe toolchain/bin/ld.lld.exe toolchain/lib/clang
toolchain="$root/toolchain"
if [ "$(tr -d '\r' < "$toolchain/VERSION")" != "$name" ]; then
  echo "::error::$file unpacked a toolchain that isn't $name."
  exit 1
fi
bin="$toolchain/bin"
cp "$bin/ld.lld.exe" "$bin/lld-link.exe"
# CLX-774: the Windows archive does not yet ship the WASM linker name.
cp "$bin/ld.lld.exe" "$bin/wasm-ld.exe"
"$bin/clang.exe" --version
"$bin/wasm-ld.exe" --version
cygpath -w "$bin" >> "$GITHUB_PATH"
echo "sha256=$sum" >> "$GITHUB_OUTPUT"
