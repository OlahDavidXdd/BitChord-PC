#!/bin/sh
set -eu
cd "$(dirname "$0")"
cat BitChord-linux-x64.tar.gz.0? > BitChord-linux-x64.tar.gz
echo "e98938b11ba93535efac532ac6071e2dede2261009d20de7a0478472168b2b40  BitChord-linux-x64.tar.gz" | sha256sum -c -
tar -xzf BitChord-linux-x64.tar.gz
echo "Ready. Run ./BitChord/BitChord"
