#!/bin/sh
# Brings the other animal up to date: copies My little kitten's kitten into src/cat, or My little puppy's puppy into src/dog.
# Run it here, in this folder, with the path to the other project: sh tools/visitor.sh ../my-little-kitten
set -e; from="$1/src"
if [ -f "$from/kitten.js" ]; then to=src/cat files="skeleton sdf kitten fur rig actions mind talk voice pal"; else to=src/dog files="skeleton sdf puppy fur rig actions mind talk voice friend"; fi
mkdir -p $to; for f in $files; do cp "$from/$f.js" "$to/$f.js"; done
if [ $to = src/cat ]; then for k in ginger ragdoll gray black; do cp "$1/assets/$k.webp" assets/; done; else for k in golden beagle cavalier husky labrador; do cp "$1/assets/$k.webp" assets/; done; fi
