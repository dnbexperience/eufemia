#!/bin/bash

set -e # Exit immediately if a command exits with a non-zero status.

echo 'Prebuild started ...'

yarn build:prebuild
# Emit the type definitions first: build:esm copies and transforms them
# for publishing, and must not be overwritten afterwards.
yarn build:types:esm
yarn build:esm
yarn build:lebab
yarn build:copy
rm -rf build/esm

echo 'Prebuild done!'